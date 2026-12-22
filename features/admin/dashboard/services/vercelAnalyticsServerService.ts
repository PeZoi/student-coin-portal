import { format } from "date-fns";
import { ADMIN_DASHBOARD_UNCONFIGURED_VERCEL } from "../constants";
import type {
  VercelAnalyticsSummaryPayload,
  VercelBrowserItem,
  VercelDailyVisitPoint,
  VercelDeviceItem,
  VercelTopPageItem,
  VercelWebVitalsSummary,
} from "../types";

interface VercelAggregateRow {
  timestamp?: string;
  requestPath?: string;
  deviceType?: string;
  browserName?: string;
  pageviews?: number;
  visitors?: number;
  total?: number;
}

interface VercelAggregateResponse {
  data?: VercelAggregateRow[];
}

interface VercelCountResponse {
  data?: {
    visitors?: number;
    pageviews?: number;
  };
}

interface VercelProjectResponse {
  accountId?: string;
}

interface VercelMetricsResponse {
  data?: Array<Record<string, unknown>>;
  totals?: Record<string, unknown>;
}

function getVercelEnv() {
  const token = process.env.VERCEL_TOKEN?.trim() || "";
  const projectId = process.env.VERCEL_PROJECT_ID?.trim() || "";
  return { token, projectId };
}

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

async function fetchVercelAggregate(params: {
  token: string;
  projectId: string;
  by: string;
  sinceISO: string;
  untilISO: string;
  limit?: number;
}): Promise<VercelAggregateRow[]> {
  const qs = new URLSearchParams({
    projectId: params.projectId,
    by: params.by,
    since: params.sinceISO,
    until: params.untilISO,
  });
  if (params.limit !== undefined) {
    qs.set("limit", String(params.limit));
  }

  const res = await fetch(
    `https://api.vercel.com/v1/query/web-analytics/visits/aggregate?${qs.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${params.token}`,
      },
      next: { revalidate: 300 },
    }
  );

  if (!res.ok) {
    throw new Error(`Vercel Web Analytics API lỗi HTTP ${res.status}`);
  }

  const json = (await res.json()) as VercelAggregateResponse;
  return Array.isArray(json.data) ? json.data : [];
}

async function fetchVercelTotalCount(params: {
  token: string;
  projectId: string;
  sinceISO: string;
  untilISO: string;
}): Promise<{ visitors: number; pageviews: number } | null> {
  try {
    const qs = new URLSearchParams({
      projectId: params.projectId,
      since: params.sinceISO,
      until: params.untilISO,
    });
    const res = await fetch(
      `https://api.vercel.com/v1/query/web-analytics/visits/count?${qs.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${params.token}`,
        },
        next: { revalidate: 300 },
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as VercelCountResponse;
    return {
      visitors: Number(json.data?.visitors ?? 0),
      pageviews: Number(json.data?.pageviews ?? 0),
    };
  } catch {
    return null;
  }
}

async function resolveProjectAccountId(
  token: string,
  projectId: string
): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.vercel.com/v9/projects/${encodeURIComponent(projectId)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        next: { revalidate: 3600 },
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as VercelProjectResponse;
    return json.accountId || null;
  } catch {
    return null;
  }
}

async function fetchSpeedInsightsVitals(params: {
  token: string;
  projectId: string;
  sinceISO: string;
  untilISO: string;
}): Promise<{ vitals: VercelWebVitalsSummary | null; error: string | null }> {
  try {
    const accountId = await resolveProjectAccountId(
      params.token,
      params.projectId
    );
    const qs = accountId ? `?teamId=${encodeURIComponent(accountId)}` : "";

    const res = await fetch(
      `https://api.vercel.com/v1/observability/metrics${qs}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${params.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          since: params.sinceISO,
          until: params.untilISO,
          filter: `environment:production AND project:${params.projectId}`,
          metrics: {
            lcp_ms: { metric: "vercel.speed_insights.lcp_ms", aggregation: "p75" },
            inp_ms: { metric: "vercel.speed_insights.inp_ms", aggregation: "p75" },
            cls: { metric: "vercel.speed_insights.cls", aggregation: "p75" },
            fcp_ms: { metric: "vercel.speed_insights.fcp_ms", aggregation: "p75" },
            ttfb_ms: { metric: "vercel.speed_insights.ttfb_ms", aggregation: "p75" },
          },
        }),
        next: { revalidate: 300 },
      }
    );

    if (!res.ok) {
      return {
        vitals: null,
        error: `Speed Insights API chưa khả dụng (HTTP ${res.status}).`,
      };
    }

    const json = (await res.json()) as VercelMetricsResponse;
    const source = json.totals ?? json.data?.[0] ?? {};

    const vitals: VercelWebVitalsSummary = {
      lcp_ms: toFiniteNumber(source.lcp_ms),
      inp_ms: toFiniteNumber(source.inp_ms),
      cls: toFiniteNumber(source.cls),
      fcp_ms: toFiniteNumber(source.fcp_ms),
      ttfb_ms: toFiniteNumber(source.ttfb_ms),
    };

    const hasAnyValue = Object.values(vitals).some((v) => v !== null);
    return { vitals: hasAnyValue ? vitals : null, error: null };
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    return { vitals: null, error: err.message };
  }
}

/**
 * Server Service: Gọi Vercel Web Analytics & Speed Insights REST API (cache 5 phút)
 * - Tự động fallback sang trạng thái `not_configured` nếu thiếu biến môi trường
 * - Dùng `until = tomorrowUTC` cho `visits/count` để không bị cắt mất dữ liệu ngày hôm nay
 */
export async function getVercelAnalyticsSummaryServer(): Promise<VercelAnalyticsSummaryPayload> {
  const { token, projectId } = getVercelEnv();

  if (!token || !projectId) {
    return ADMIN_DASHBOARD_UNCONFIGURED_VERCEL;
  }

  const now = new Date();
  const sinceDate = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
  const sinceISO = sinceDate.toISOString();
  const untilISO = now.toISOString();
  const sinceDayUTC = `${sinceDate.toISOString().slice(0, 10)}T00:00:00.000Z`;
  const tomorrowDayUTC = `${new Date(now.getTime() + 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)}T00:00:00.000Z`;
  const since2hISO = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();

  try {
    const [
      totalCount,
      dailyRows,
      hourlyRows,
      pathRows,
      deviceRows,
      browserRows,
      speedResult,
    ] = await Promise.all([
      fetchVercelTotalCount({
        token,
        projectId,
        sinceISO: sinceDayUTC,
        untilISO: tomorrowDayUTC,
      }),
      fetchVercelAggregate({
        token,
        projectId,
        by: "day",
        sinceISO: sinceDayUTC,
        untilISO: tomorrowDayUTC,
      }),
      fetchVercelAggregate({
        token,
        projectId,
        by: "hour",
        sinceISO: since2hISO,
        untilISO,
      }),
      fetchVercelAggregate({
        token,
        projectId,
        by: "requestPath",
        sinceISO,
        untilISO,
        limit: 50,
      }),
      fetchVercelAggregate({
        token,
        projectId,
        by: "deviceType",
        sinceISO,
        untilISO,
        limit: 10,
      }),
      fetchVercelAggregate({
        token,
        projectId,
        by: "browserName",
        sinceISO,
        untilISO,
        limit: 10,
      }),
      fetchSpeedInsightsVitals({
        token,
        projectId,
        sinceISO: sinceDayUTC,
        untilISO: tomorrowDayUTC,
      }),
    ]);

    const dailyVisits: VercelDailyVisitPoint[] = dailyRows
      .filter((r) => Boolean(r.timestamp))
      .map((r) => {
        const dateObj = new Date(r.timestamp as string);
        const pageviews = Number(r.pageviews ?? r.total ?? 0);
        const visitors = Number(r.visitors ?? 0);
        return {
          date: format(dateObj, "yyyy-MM-dd"),
          label: format(dateObj, "dd/MM"),
          pageviews,
          visitors,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    const sumDailyPageviews = dailyVisits.reduce(
      (sum, item) => sum + item.pageviews,
      0
    );
    const totalPageviews14d = totalCount?.pageviews ?? sumDailyPageviews;
    const totalVisitors14d = totalCount?.visitors ?? 0;

    // Lấy số khách hoạt động trong khung giờ gần nhất có dữ liệu (2 giờ qua)
    const activeVisitors1h = hourlyRows.reduce(
      (max, row) => Math.max(max, Number(row.visitors ?? 0)),
      0
    );

    const topPages: VercelTopPageItem[] = pathRows
      .filter((r) => Boolean(r.requestPath) && r.requestPath !== "Others")
      .map((r) => ({
        path: r.requestPath as string,
        pageviews: Number(r.pageviews ?? r.total ?? 0),
        visitors: Number(r.visitors ?? 0),
      }))
      .sort((a, b) => b.pageviews - a.pageviews);

    const devices: VercelDeviceItem[] = deviceRows
      .map((r) => ({
        device: (r.deviceType || "other").toLowerCase(),
        pageviews: Number(r.pageviews ?? r.total ?? 0),
        visitors: Number(r.visitors ?? 0),
      }))
      .sort((a, b) => b.visitors - a.visitors || b.pageviews - a.pageviews);

    const browsers: VercelBrowserItem[] = browserRows
      .map((r) => ({
        browser: r.browserName || "Khác",
        pageviews: Number(r.pageviews ?? r.total ?? 0),
        visitors: Number(r.visitors ?? 0),
      }))
      .sort((a, b) => b.visitors - a.visitors || b.pageviews - a.pageviews);

    return {
      status: "ok",
      error_message: null,
      total_pageviews_14d: totalPageviews14d,
      total_visitors_14d: totalVisitors14d,
      active_visitors_1h: activeVisitors1h,
      daily_visits: dailyVisits,
      top_pages: topPages,
      devices,
      browsers,
      speed_insights: speedResult.vitals,
      speed_insights_error: speedResult.error,
    };
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("Lỗi gọi Vercel Analytics API:", err.message);
    return {
      ...ADMIN_DASHBOARD_UNCONFIGURED_VERCEL,
      status: "error",
      error_message: err.message,
    };
  }
}
