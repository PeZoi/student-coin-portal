"use client";

import {
  PieChart,
  RotateCw,
  Coins,
  Percent,
} from "lucide-react";
import { useWheelConfigContext } from "../contexts/WheelConfigContext";

/**
 * Thẻ KPI Thống Kê của Cấu hình vòng quay
 * - Tự truy xuất dynamicStats từ WheelConfigContext (Quy tắc 10)
 */
export function WheelConfigStatsKPI() {
  const { dynamicStats: stats } = useWheelConfigContext();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* 1. Cân bằng xác suất */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Xác suất</span>
            <span className="hidden sm:inline">Cân bằng xác suất</span>
          </span>
          <div
            className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 ${
              stats.is_weight_balanced
                ? "bg-[#ECFDF3] text-[#15803D]"
                : "bg-[#FFF1F2] text-[#E11D48]"
            }`}
          >
            <PieChart className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.total_weight}%
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">
            {stats.is_weight_balanced ? "/ 100% chuẩn" : "chưa cân bằng"}
          </span>
        </div>
      </div>

      {/* 2. Tỷ lệ hoàn trả */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Hoàn xu</span>
            <span className="hidden sm:inline">Tỷ lệ hoàn xu</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#F3E8FF] text-[#7E22CE] flex items-center justify-center shrink-0">
            <Percent className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.rtp_rate}%
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">hoàn trả</span>
        </div>
      </div>

      {/* 3. Tổng lượt quay */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Lượt quay</span>
            <span className="hidden sm:inline">Tổng lượt quay</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <RotateCw className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {(stats.total_historical_spins ?? 0).toLocaleString("vi-VN")}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">lượt</span>
        </div>
      </div>

      {/* 4. Dòng tiền xu ròng */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Xu ròng</span>
            <span className="hidden sm:inline">Dòng tiền xu ròng</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <Coins className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1 sm:gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.net_coins_flow > 0 ? "+" : ""}
            {stats.net_coins_flow.toLocaleString("vi-VN")}
          </span>
          <span className="text-xs sm:text-sm font-semibold text-slate-500">xu</span>
        </div>
      </div>
    </div>
  );
}
