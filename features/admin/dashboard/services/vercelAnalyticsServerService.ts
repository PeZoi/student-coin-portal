import { format } from "date-fns";
import { ADMIN_DASHBOARD_UNCONFIGURED_VERCEL } from "../constants";
import type {
  VercelAnalyticsSummaryPayload,
  VercelDailyVisitPoint,
  VercelDeviceItem,
  VercelTopPageItem,
  VercelWebVitalsSummary,
} from "../types";

interface VercelAggregateRow {
  timestamp?: string;
  requestPath?: string;
  deviceType?: string;
  pageviews?: number;
  visitors?: number;
  total?: number;
}

interface VercelAggregateResponse {
  data?: VercelAggregateRow[];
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

async function fetchSpeedInsightsVitals(params: {
  token: string;
  projectId: string;
  sinceISO: string;
  untilISO: string;
}): Promise<{ vitals: VercelWebVitalsSummary | null; error: string | null }> {
  try {
    const res = await fetch("https://api.vercel.com/v1/observability/metrics", {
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
 */
export async function getVercelAnalyticsSummaryServer(): Promise<VercelAnalyticsSummaryPayload> {
  const { token, projectId } = getVercelEnv();

  if (!token || !projectId) {
    return ADMIN_DASHBOARD_UNCONFIGURED_VERCEL;
  }

  const now = new Date();
  const since = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
  const sinceISO = since.toISOString();
  const untilISO = now.toISOString();

  try {
    const [dailyRows, pathRows, deviceRows, speedResult] = await Promise.all([
      fetchVercelAggregate({
        token,
        projectId,
        by: "day",
        sinceISO,
        untilISO,
      }),
      fetchVercelAggregate({
        token,
        projectId,
        by: "requestPath",
        sinceISO,
        untilISO,
        limit: 8,
      }),
      fetchVercelAggregate({
        token,
        projectId,
        by: "deviceType",
        sinceISO,
        untilISO,
        limit: 5,
      }),
      fetchSpeedInsightsVitals({
        token,
        projectId,
        sinceISO,
        untilISO,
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

    const totalPageviews14d = dailyVisits.reduce(
      (sum, item) => sum + item.pageviews,
      0
    );

    const topPages: VercelTopPageItem[] = pathRows
      .map((r) => ({
        path: r.requestPath || "/",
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
      .sort((a, b) => b.pageviews - a.pageviews);

    return {
      status: "ok",
      error_message: null,
      total_pageviews_14d: totalPageviews14d,
      daily_visits: dailyVisits,
      top_pages: topPages,
      devices,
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
