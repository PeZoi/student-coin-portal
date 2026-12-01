"use client";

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
 * 1. Tổng thú cưng (danh mục)
 * 2. Tổng mua thú cưng (lượt sở hữu + tổng xu đã mua)
 * 3. Thực phẩm nuôi thú (danh mục)
 * 4. Tổng mua thực phẩm (lượt mua tích lũy + tổng xu đã mua)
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

      {/* 2. Tổng mua thú cưng & Tổng xu đã thu */}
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
        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center gap-1.5 text-xs font-bold text-amber-700 tabular-nums">
          <Image
            src={WHEEL_ASSETS.COIN}
            alt="Xu"
            width={16}
            height={16}
            unoptimized
            style={{ height: "auto" }}
            className="w-4 shrink-0 object-contain"
          />
          <span>
            Tổng xu: {stats.totalPetRevenueCoins.toLocaleString("vi-VN")} xu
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

      {/* 4. Tổng mua thực phẩm & Tổng xu đã thu */}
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
        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center gap-1.5 text-xs font-bold text-amber-700 tabular-nums">
          <Image
            src={WHEEL_ASSETS.COIN}
            alt="Xu"
            width={16}
            height={16}
            unoptimized
            style={{ height: "auto" }}
            className="w-4 shrink-0 object-contain"
          />
          <span>
            Tổng xu: {stats.totalFoodRevenueCoins.toLocaleString("vi-VN")} xu
          </span>
        </div>
      </div>
    </div>
  );
}
