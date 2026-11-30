"use client";

import { Eye, Lock, PawPrint, Plus, UtensilsCrossed } from "lucide-react";
import { PetManagementTab } from "../types";

interface PetManagementHeaderProps {
  isAdmin: boolean;
  activeTab: PetManagementTab;
  onOpenCreatePet: () => void;
  onOpenCreateFood: () => void;
}

/**
 * Header trang Quản lý Thú cưng
 * - Chỉ ADMIN hiển thị các nút Thêm mới
 * - TEACHER & SUPER_TEACHER hiển thị badge & banner Chế độ Chỉ xem
 */
export function PetManagementHeader({
  isAdmin,
  activeTab,
  onOpenCreatePet,
  onOpenCreateFood,
}: PetManagementHeaderProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] border border-[#CFE1FB] flex items-center justify-center shrink-0">
              <PawPrint className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading tracking-tight">
              Quản lý thú cưng
            </h1>

            {!isAdmin && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                <Eye className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Chỉ xem</span>
              </span>
            )}
          </div>

          <p className="text-sm sm:text-[15px] text-[#475569] mt-1.5">
            Quản lý danh mục thú cưng, thực phẩm chăm sóc, điều chỉnh giá xu và cấu hình mốc tiến hóa chung.
          </p>
        </div>

        {isAdmin && activeTab !== "level_config" && (
          <div className="flex items-center gap-2.5 shrink-0">
            {activeTab === "pets" ? (
              <button
                type="button"
                onClick={onOpenCreatePet}
                className="h-10 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-sm font-bold inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Thêm thú cưng</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenCreateFood}
                className="h-10 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-sm font-bold inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
                <span>Thêm thực phẩm</span>
              </button>
            )}
          </div>
        )}
      </div>

      {!isAdmin && (
        <div className="rounded-xl bg-amber-50/80 border border-amber-200 px-4 py-3 flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-amber-900">
          <Lock
            className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0"
            aria-hidden="true"
          />
          <span>
            Bạn đang ở <strong>chế độ chỉ xem</strong>. Chỉ Quản trị viên (<strong>Admin</strong>) mới có quyền thêm mới, chỉnh sửa thông tin, điều chỉnh giá xu hoặc thay đổi cấu hình Level.
          </span>
        </div>
      )}
    </div>
  );
}
