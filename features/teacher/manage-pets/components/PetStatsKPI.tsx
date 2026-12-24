"use client";

import { memo } from "react";
import Image from "next/image";
import {
  PawPrint,
  ShoppingBag,
  ShoppingCart,
  UtensilsCrossed,
} from "lucide-react";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { PetManagementStats } from "../types";

interface PetStatsKPIProps {
  stats: PetManagementStats;
}

/**
 * 4 Thẻ KPI Thống kê trang Quản lý Thú cưng
 */
export const PetStatsKPI = memo(function PetStatsKPI({
  stats,
}: PetStatsKPIProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* 1. Tổng thú cưng */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Thú cưng</span>
            <span className="hidden sm:inline">Tổng thú cưng</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <PawPrint className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 sm:gap-2 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.totalPets}
          </span>
          <span className="hidden sm:inline text-xs font-semibold text-slate-500">
            {stats.activePets} đang mở bán
          </span>
        </div>
      </div>

      {/* 2. Tổng mua thú cưng & Tổng xu đã thu */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Mua thú</span>
            <span className="hidden sm:inline">Tổng mua thú cưng</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 sm:gap-2 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.totalPetPurchases.toLocaleString("vi-VN")}
          </span>
          <span className="hidden sm:inline text-xs font-semibold text-slate-500">
            lượt sở hữu
          </span>
        </div>
        <div className="mt-1.5 sm:mt-2 pt-1.5 sm:pt-2 border-t border-slate-100 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-bold text-amber-700 tabular-nums min-w-0">
          <Image
            src={WHEEL_ASSETS.COIN}
            alt="Xu"
            width={16}
            height={16}
            unoptimized
            className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 object-contain"
          />
          <span className="truncate">
            <span className="hidden sm:inline">Tổng xu: </span>
            {stats.totalPetRevenueCoins.toLocaleString("vi-VN")} xu
          </span>
        </div>
      </div>

      {/* 3. Thực phẩm nuôi thú */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Thực phẩm</span>
            <span className="hidden sm:inline">Thực phẩm nuôi thú</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <UtensilsCrossed className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 sm:gap-2 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.totalFoods}
          </span>
          <span className="hidden sm:inline text-xs font-semibold text-slate-500">
            {stats.activeFoods} đang mở bán
          </span>
        </div>
      </div>

      {/* 4. Tổng mua thực phẩm & Tổng xu đã thu */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Mua TP</span>
            <span className="hidden sm:inline">Tổng mua thực phẩm</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 sm:gap-2 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.totalFoodPurchases.toLocaleString("vi-VN")}
          </span>
          <span className="hidden sm:inline text-xs font-semibold text-slate-500">
            lượt mua tích lũy
          </span>
        </div>
        <div className="mt-1.5 sm:mt-2 pt-1.5 sm:pt-2 border-t border-slate-100 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-bold text-amber-700 tabular-nums min-w-0">
          <Image
            src={WHEEL_ASSETS.COIN}
            alt="Xu"
            width={16}
            height={16}
            unoptimized
            className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 object-contain"
          />
          <span className="truncate">
            <span className="hidden sm:inline">Tổng xu: </span>
            {stats.totalFoodRevenueCoins.toLocaleString("vi-VN")} xu
          </span>
        </div>
      </div>
    </div>
  );
});
