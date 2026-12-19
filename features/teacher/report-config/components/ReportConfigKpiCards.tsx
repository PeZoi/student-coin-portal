"use client";

import { memo } from "react";
import { CheckCircle2, Clock, Mail, School } from "lucide-react";
import { useReportConfigContext } from "../contexts/ReportConfigContext";

/**
 * 4 Thẻ KPI tổng quan cho trang Cấu hình Báo cáo
 */
export const ReportConfigKpiCards = memo(function ReportConfigKpiCards() {
  const { kpiSummary } = useReportConfigContext();

  const coveragePercent =
    kpiSummary.totalClassesCount > 0
      ? Math.round(
          (kpiSummary.coveredClassesCount / kpiSummary.totalClassesCount) * 100
        )
      : 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Tổng cấu hình Báo cáo */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Cấu hình báo cáo
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {kpiSummary.totalRules}
          </span>
          <span className="text-xs font-bold text-[#0A62D6] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 tabular-nums">
            {kpiSummary.enabledRules} đang bật
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
          Tổng <strong>{kpiSummary.uniqueEmailsCount}</strong> email nhận · Tắt:{" "}
          <strong>{kpiSummary.disabledRules}</strong>
        </p>
      </div>

      {/* 2. Độ phủ lớp học */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Lớp được theo dõi
          </span>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <School className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {kpiSummary.coveredClassesCount}/{kpiSummary.totalClassesCount}
          </span>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 tabular-nums">
            {coveragePercent}% lớp
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5">
          Số lớp đang có ít nhất 1 báo cáo theo dõi
        </p>
      </div>

      {/* 3. Lịch chạy chính */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Lịch gửi tự động
          </span>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3">
          <span className="text-base sm:text-lg font-heading font-extrabold text-[#0F172A] tracking-tight line-clamp-1">
            {kpiSummary.nextScheduleLabel}
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-2">
          Cronjob sẽ kiểm tra điều kiện theo khung giờ đã cài
        </p>
      </div>

      {/* 4. Trạng thái dịch vụ */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Trạng thái tự động
          </span>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-heading font-extrabold text-[#0F172A]">
            {kpiSummary.enabledRules > 0 ? "Sẵn sàng" : "Chưa kích hoạt"}
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-2">
          Hỗ trợ 1 báo cáo gửi nhiều email &amp; nhiều lớp
        </p>
      </div>
    </div>
  );
});
