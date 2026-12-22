"use client";

import { useState } from "react";
import { AlertCircle, Gauge, Globe, Info, MonitorSmartphone } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import {
  ADMIN_DASHBOARD_CHART_COLORS,
  DEVICE_LABELS,
  WEB_VITALS_META,
} from "../constants";
import { useAdminDashboardContext } from "../contexts/AdminDashboardContext";

type TechTab = "devices" | "browsers";

function getVitalStatus(value: number, goodMax: number, needsMax: number) {
  if (value <= goodMax) {
    return {
      label: "Tốt",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (value <= needsMax) {
    return {
      label: "Cần cải thiện",
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    label: "Chậm",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  };
}

export function AdminVercelAnalyticsSection() {
  const { data } = useAdminDashboardContext();
  const [techTab, setTechTab] = useState<TechTab>("devices");
  const vercel = data?.vercel;
  if (!vercel) return null;

  if (vercel.status === "not_configured") {
    return (
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#0F172A] font-heading">
              Vercel Web Analytics &amp; Speed Insights
            </h2>
            <p className="text-[11px] text-slate-500">
              Component theo dõi đã được gắn sẵn trong ứng dụng — chỉ cần thêm biến môi trường để kéo biểu đồ về đây
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 p-4 text-xs text-slate-700 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-[#0A62D6]">
            <Info className="w-4 h-4 shrink-0" />
            <span>Thêm các biến sau vào file .env / Vercel Environment Variables:</span>
          </div>
          <pre className="bg-slate-900 text-slate-100 rounded-xl p-3 text-[11px] overflow-x-auto leading-relaxed">
{`VERCEL_TOKEN=vercel_...        # Settings → Tokens
VERCEL_PROJECT_ID=prj_...      # Project Settings → General`}
          </pre>
        </div>
      </section>
    );
  }

  if (vercel.status === "error") {
    return (
      <section className="bg-white rounded-2xl border border-rose-200 p-5 shadow-2xs flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
          <AlertCircle className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-rose-900 font-heading">
            Không thể tải dữ liệu từ Vercel API
          </h2>
          <p className="text-xs text-rose-700 mt-0.5">
            {vercel.error_message ||
              "Vui lòng kiểm tra lại VERCEL_TOKEN và VERCEL_PROJECT_ID."}
          </p>
        </div>
      </section>
    );
  }

  const maxPageviews = Math.max(
    1,
    ...vercel.top_pages.map((p) => p.pageviews)
  );
  const techItems =
    techTab === "devices"
      ? vercel.devices.map((d) => ({
          key: d.device,
          label: DEVICE_LABELS[d.device] ?? d.device,
          visitors: d.visitors,
          pageviews: d.pageviews,
        }))
      : vercel.browsers.map((b) => ({
          key: b.browser,
          label: b.browser,
          visitors: b.visitors,
          pageviews: b.pageviews,
        }));
  const totalTechVisitors = Math.max(
    1,
    techItems.reduce((s, it) => s + it.visitors, 0)
  );

  return (
    <section className="space-y-4">
      {/* 1. Web Analytics: Lượt truy cập + Top trang + Thiết bị / Trình duyệt */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A] font-heading">
                  Lượt truy cập trang web (14 ngày)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Nguồn: Vercel Web Analytics API (cache 5 phút)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tabular-nums">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {vercel.active_visitors_1h} gần đây (1h)
              </span>
              <span className="px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                {vercel.total_visitors_14d.toLocaleString("vi-VN")} khách
              </span>
              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#0A62D6] border border-blue-200">
                {vercel.total_pageviews_14d.toLocaleString("vi-VN")} lượt xem
              </span>
            </div>
          </div>

          <div className="w-full h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={vercel.daily_visits}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="vercelVisitsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={ADMIN_DASHBOARD_CHART_COLORS.primary}
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="95%"
                      stopColor={ADMIN_DASHBOARD_CHART_COLORS.primary}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                  axisLine={{ stroke: "#E2E8F0" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                  formatter={(value, name) => [
                    Number(value ?? 0).toLocaleString("vi-VN"),
                    name === "pageviews" ? "Lượt xem" : "Khách truy cập",
                  ]}
                  labelFormatter={(label) => `Ngày ${String(label)}`}
                />
                <Area
                  type="monotone"
                  dataKey="pageviews"
                  stroke={ADMIN_DASHBOARD_CHART_COLORS.primary}
                  strokeWidth={2}
                  fill="url(#vercelVisitsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top trang được vào nhiều nhất */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <MonitorSmartphone className="w-4 h-4 text-[#0A62D6]" />
              <h2 className="text-sm font-extrabold text-[#0F172A] font-heading">
                Trang truy cập nhiều nhất
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              {vercel.top_pages.length} trang
            </span>
          </div>

          <div className="space-y-2.5 max-h-[250px] overflow-y-auto overscroll-contain pr-1 teacher-scrollbar">
            {vercel.top_pages.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Chưa có dữ liệu trang từ Vercel.
              </p>
            ) : (
              vercel.top_pages.map((page) => {
                const widthPct = Math.max(
                  4,
                  Math.round((page.pageviews / maxPageviews) * 100)
                );
                return (
                  <div key={page.path} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-700 truncate">
                        {page.path}
                      </span>
                      <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
                        {page.pageviews.toLocaleString("vi-VN")}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0A62D6]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 2. Thiết bị / Trình duyệt (giống tab Devices | Browsers trên Vercel) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <MonitorSmartphone className="w-4 h-4 text-[#0A62D6]" />
              <h2 className="text-sm font-extrabold text-[#0F172A] font-heading">
                Thiết bị &amp; Trình duyệt
              </h2>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setTechTab("devices")}
                className={cn(
                  "px-3 py-1 rounded-lg transition-all cursor-pointer",
                  techTab === "devices"
                    ? "bg-white text-[#0A62D6] shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                Thiết bị
              </button>
              <button
                type="button"
                onClick={() => setTechTab("browsers")}
                className={cn(
                  "px-3 py-1 rounded-lg transition-all cursor-pointer",
                  techTab === "browsers"
                    ? "bg-white text-[#0A62D6] shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                Trình duyệt
              </button>
            </div>
          </div>

          {techItems.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              Chưa có dữ liệu {techTab === "devices" ? "thiết bị" : "trình duyệt"}.
            </p>
          ) : (
            <div className="space-y-3">
              {techItems.map((it) => {
                const pct = Math.round((it.visitors / totalTechVisitors) * 100);
                return (
                  <div key={it.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800">
                        {it.label}
                      </span>
                      <span className="text-slate-500 tabular-nums">
                        <strong className="text-[#0F172A]">{pct}%</strong> ·{" "}
                        {it.visitors.toLocaleString("vi-VN")} khách ·{" "}
                        {it.pageviews.toLocaleString("vi-VN")} lượt xem
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0A62D6]"
                        style={{ width: `${Math.max(3, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Speed Insights (Core Web Vitals p75) */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center shrink-0">
              <Gauge className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#0F172A] font-heading">
                Speed Insights — Core Web Vitals (p75)
              </h2>
              <p className="text-[11px] text-slate-500">
                Đo tốc độ tải &amp; độ ổn định thực tế (14 ngày)
              </p>
            </div>
          </div>

          {vercel.speed_insights ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {WEB_VITALS_META.map((meta) => {
                const rawVal = vercel.speed_insights?.[meta.key] ?? null;
                const formatted =
                  rawVal === null
                    ? "—"
                    : meta.key === "cls"
                      ? rawVal.toFixed(3)
                      : `${Math.round(rawVal).toLocaleString("vi-VN")}${meta.unit}`;
                const status =
                  rawVal !== null
                    ? getVitalStatus(rawVal, meta.goodMax, meta.needsMax)
                    : null;

                return (
                  <div
                    key={meta.key}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-slate-800">
                        {meta.label}
                      </span>
                      {status && (
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded-full text-[10px] font-bold border",
                            status.badgeClass
                          )}
                        >
                          {status.label}
                        </span>
                      )}
                    </div>
                    <div className="text-lg font-heading font-black text-[#0F172A] tabular-nums">
                      {formatted}
                    </div>
                    <div className="text-[10px] text-slate-500">{meta.desc}</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-4">
              {vercel.speed_insights_error ||
                "Chưa có đủ dữ liệu Speed Insights trong 14 ngày gần nhất."}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
