"use client";

import { AlertTriangle, CheckCircle2, Clock, Gauge } from "lucide-react";
import { formatDateTime } from "@/lib/date";
import { useAdminCronJobsContext } from "../contexts/AdminCronJobsContext";

function formatAvgDuration(ms: number): string {
  if (!ms || ms <= 0) return "0ms";
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`;
  return `${ms}ms`;
}

/**
 * 4 Thẻ KPI tổng quan cho trang Quản lý Cronjob
 */
export function CronJobsKpiCards() {
  const { kpiSummary } = useAdminCronJobsContext();

  const nextRunLabel =
    kpiSummary.nextExecutionUnix && kpiSummary.nextExecutionUnix > 0
      ? formatDateTime(new Date(kpiSummary.nextExecutionUnix * 1000))
      : "Chưa có lịch chạy";

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Tổng số Cronjob */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tổng số Cronjob
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {kpiSummary.totalJobs}
          </span>
          <span className="text-xs font-bold text-[#0A62D6] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 tabular-nums">
            {kpiSummary.enabledJobs} đang bật
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
          Đang tạm tắt: <strong>{kpiSummary.disabledJobs}</strong> tác vụ
        </p>
      </div>

      {/* 2. Hoạt động ổn định */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Chạy thành công
          </span>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {kpiSummary.healthyJobs}
          </span>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 tabular-nums">
            {kpiSummary.successRatePercent}% đạt
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5">
          Tính theo lần thực thi gần nhất (200 OK)
        </p>
      </div>

      {/* 3. Cảnh báo lỗi */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Cảnh báo lỗi
          </span>
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              kpiSummary.failingJobs > 0
                ? "bg-rose-50 text-rose-600"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span
            className={`text-3xl font-heading font-extrabold tracking-tight tabular-nums ${
              kpiSummary.failingJobs > 0 ? "text-rose-600" : "text-[#0F172A]"
            }`}
          >
            {kpiSummary.failingJobs}
          </span>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
              kpiSummary.failingJobs > 0
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            {kpiSummary.failingJobs > 0 ? "Cần kiểm tra" : "Ổn định"}
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5">
          Tác vụ gặp lỗi HTTP, Timeout hoặc DNS
        </p>
      </div>

      {/* 4. Thời gian phản hồi TB */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Phản hồi trung bình
          </span>
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <Gauge className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {formatAvgDuration(kpiSummary.avgDurationMs)}
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5 truncate" title={nextRunLabel}>
          Kế tiếp: <strong className="text-slate-700">{nextRunLabel}</strong>
        </p>
      </div>
    </div>
  );
}
