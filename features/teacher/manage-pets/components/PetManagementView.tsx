"use client";

import { useMemo } from "react";
import { Layers, PawPrint, ReceiptText, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PetManagementProvider,
  usePetManagementContext,
} from "../contexts/PetManagementContext";
import { PetManagementInitialData, PetManagementTab } from "../types";
import { FoodsTabPanel } from "./FoodsTabPanel";
import { LevelConfigPanel } from "./LevelConfigPanel";
import { PetManagementHeader } from "./PetManagementHeader";
import { PetsTabPanel } from "./PetsTabPanel";
import { PetStatsKPI } from "./PetStatsKPI";
import { PurchaseHistoryTabPanel } from "./PurchaseHistoryTabPanel";

interface PetManagementViewProps {
  initialData: PetManagementInitialData;
  userRole: string;
}

/**
 * Giao diện chính trang Quản lý Thú cưng (Admin & Super Teacher)
 * - Phân 4 tab độc lập: Thú cưng | Thực phẩm | Cấu hình Level | Lịch sử mua
 * - Mỗi tab tự quản lý hook riêng để tránh cross-tab re-render và không fetch Lịch sử mua khi chưa mở tab
 */
export function PetManagementView({
  initialData,
  userRole,
}: PetManagementViewProps) {
  return (
    <PetManagementProvider initialData={initialData} userRole={userRole}>
      <PetManagementContent />
    </PetManagementProvider>
  );
}

function PetManagementContent() {
  const {
    canManage,
    activeTab,
    setActiveTab,
    stats,
    isLevelConfigDirty,
    openCreatePetModal,
    openCreateFoodModal,
  } = usePetManagementContext();

  const tabs = useMemo<
    {
      key: PetManagementTab;
      label: string;
      count?: number;
      icon: typeof PawPrint;
    }[]
  >(
    () => [
      {
        key: "pets",
        label: "Thú cưng",
        count: stats.totalPets,
        icon: PawPrint,
      },
      {
        key: "foods",
        label: "Thực phẩm",
        count: stats.totalFoods,
        icon: UtensilsCrossed,
      },
      {
        key: "level_config",
        label: "Cấu hình Level",
        icon: Layers,
      },
      {
        key: "purchase_history",
        label: "Lịch sử mua",
        count: stats.totalOrders,
        icon: ReceiptText,
      },
    ],
    [stats.totalPets, stats.totalFoods, stats.totalOrders]
  );

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header & CTA theo tab */}
      <PetManagementHeader
        canManage={canManage}
        activeTab={activeTab}
        onOpenCreatePet={openCreatePetModal}
        onOpenCreateFood={openCreateFoodModal}
      />

      {/* 2. 4 Thẻ KPI tổng quan */}
      <PetStatsKPI stats={stats} />

      {/* 3. Thanh chuyển Tab */}
      <div className="grid grid-cols-2 sm:inline-flex sm:flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-[#E2E8F0] shadow-2xs w-full sm:w-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "h-10 px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 transition-all cursor-pointer whitespace-nowrap",
                isActive
                  ? "bg-[#0A62D6] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#0F172A] hover:bg-slate-50"
              )}
            >
              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    "px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-extrabold tabular-nums shrink-0",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {tab.count.toLocaleString("vi-VN")}
                </span>
              )}
              {tab.key === "level_config" &&
                canManage &&
                isLevelConfigDirty && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                )}
            </button>
          );
        })}
      </div>

      {/* 4. Nội dung từng Tab (cô lập state & SWR theo tab đang mở) */}
      {activeTab === "pets" && <PetsTabPanel />}
      {activeTab === "foods" && <FoodsTabPanel />}
      {activeTab === "level_config" && <LevelConfigPanel />}
      {activeTab === "purchase_history" && <PurchaseHistoryTabPanel />}
    </div>
  );
}
