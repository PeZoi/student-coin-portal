"use client";

import {
  PawPrint,
  ShoppingBag,
  ShoppingCart,
  UtensilsCrossed,
} from "lucide-react";
import { PetManagementStats } from "../types";

interface PetStatsKPIProps {
  stats: PetManagementStats;
}

/**
 * 4 Thẻ KPI Thống kê trang Quản lý Thú cưng
 * 1. Tổng thú cưng (danh mục)
 * 2. Tổng mua thú cưng (lượt sở hữu từ học sinh)
 * 3. Thực phẩm nuôi thú (danh mục)
 * 4. Tổng mua thực phẩm (lượt mua thức ăn tích lũy)
 */
export function PetStatsKPI({ stats }: PetStatsKPIProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Tổng thú cưng */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tổng thú cưng
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <PawPrint className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.totalPets}
          </span>
          <span className="text-xs font-semibold text-slate-500">
            {stats.activePets} đang mở bán
          </span>
        </div>
      </div>

      {/* 2. Tổng mua thú cưng */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tổng mua thú cưng
          </span>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.totalPetPurchases.toLocaleString("vi-VN")}
          </span>
          <span className="text-xs font-semibold text-slate-500">
            lượt sở hữu
          </span>
        </div>
      </div>

      {/* 3. Thực phẩm nuôi thú */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Thực phẩm nuôi thú
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <UtensilsCrossed className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.totalFoods}
          </span>
          <span className="text-xs font-semibold text-slate-500">
            {stats.activeFoods} đang mở bán
          </span>
        </div>
      </div>

      {/* 4. Tổng mua thực phẩm */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tổng mua thực phẩm
          </span>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {stats.totalFoodPurchases.toLocaleString("vi-VN")}
          </span>
          <span className="text-xs font-semibold text-slate-500">
            lượt mua tích lũy
          </span>
        </div>
      </div>
    </div>
  );
}
