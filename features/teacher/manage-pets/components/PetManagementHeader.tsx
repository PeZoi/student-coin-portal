"use client";

import { memo } from "react";
import { Info, PawPrint, Plus, UtensilsCrossed } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { PetManagementTab } from "../types";

interface PetManagementHeaderProps {
  canManage: boolean;
  activeTab: PetManagementTab;
  onOpenCreatePet: () => void;
  onOpenCreateFood: () => void;
}

/**
 * Header trang Quản lý Thú cưng
 * - Chỉ hiển thị CTA Thêm mới trên tab Thú cưng và Thực phẩm
 */
export const PetManagementHeader = memo(function PetManagementHeader({
  canManage,
  activeTab,
  onOpenCreatePet,
  onOpenCreateFood,
}: PetManagementHeaderProps) {
  const showCreateButton =
    canManage && (activeTab === "pets" || activeTab === "foods");

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] border border-[#CFE1FB] flex items-center justify-center shrink-0">
            <PawPrint className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading tracking-tight">
            Quản lý thú cưng
          </h1>
          <Tooltip
            content="Quản lý danh mục thú cưng, thực phẩm chăm sóc, điều chỉnh giá xu và cấu hình mốc tiến hóa chung."
            side="bottom"
            className="max-w-xs whitespace-normal text-left leading-relaxed"
          >
            <Info
              className="w-4 h-4 text-slate-400 hover:text-[#0A62D6] transition-colors cursor-help"
              aria-hidden="true"
            />
          </Tooltip>
        </div>

        {showCreateButton && (
          <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
            {activeTab === "pets" ? (
              <button
                type="button"
                onClick={onOpenCreatePet}
                className="w-full sm:w-auto h-10 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Thêm thú cưng</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenCreateFood}
                className="w-full sm:w-auto h-10 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
                <span>Thêm thực phẩm</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
