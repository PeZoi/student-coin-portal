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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* 1. Tổng cấu hình Báo cáo */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Cấu hình</span>
            <span className="hidden sm:inline">Cấu hình báo cáo</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Mail className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 sm:gap-2 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {kpiSummary.totalRules}
          </span>
          <span className="text-[10px] sm:text-xs font-bold text-[#0A62D6] bg-blue-50 px-1.5 sm:px-2 py-0.5 rounded-full border border-blue-200 tabular-nums whitespace-nowrap">
            {kpiSummary.enabledRules} bật
            <span className="hidden sm:inline"> (đang chạy)</span>
          </span>
        </div>
        <p className="hidden sm:block text-[11px] text-slate-500 mt-1.5 tabular-nums">
          Tổng <strong>{kpiSummary.uniqueEmailsCount}</strong> email nhận · Tắt:{" "}
          <strong>{kpiSummary.disabledRules}</strong>
        </p>
      </div>

      {/* 2. Độ phủ lớp học */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Lớp theo dõi</span>
            <span className="hidden sm:inline">Lớp được theo dõi</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <School className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 sm:gap-2 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {kpiSummary.coveredClassesCount}/{kpiSummary.totalClassesCount}
          </span>
          <span className="hidden sm:inline-flex text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 tabular-nums">
            {coveragePercent}% lớp
          </span>
        </div>
        <p className="hidden sm:block text-[11px] text-slate-500 mt-1.5">
          Số lớp đang có ít nhất 1 báo cáo theo dõi
        </p>
      </div>

      {/* 3. Lịch chạy chính */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Lịch gửi</span>
            <span className="hidden sm:inline">Lịch gửi tự động</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Clock className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 min-w-0">
          <span className="text-sm sm:text-lg font-heading font-extrabold text-[#0F172A] tracking-tight line-clamp-1">
            {kpiSummary.nextScheduleLabel}
          </span>
        </div>
        <p className="hidden sm:block text-[11px] text-slate-500 mt-2">
          Cronjob sẽ kiểm tra điều kiện theo khung giờ đã cài
        </p>
      </div>

      {/* 4. Trạng thái dịch vụ */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Trạng thái</span>
            <span className="hidden sm:inline">Trạng thái tự động</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-2 min-w-0">
          <span className="text-sm sm:text-lg font-heading font-extrabold text-[#0F172A] whitespace-nowrap truncate">
            {kpiSummary.enabledRules > 0 ? "Sẵn sàng" : "Chưa bật"}
          </span>
        </div>
        <p className="hidden sm:block text-[11px] text-slate-500 mt-2">
          Hỗ trợ 1 báo cáo gửi nhiều email &amp; nhiều lớp
        </p>
      </div>
    </div>
  );
});
