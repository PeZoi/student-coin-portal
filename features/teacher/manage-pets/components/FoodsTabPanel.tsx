"use client";

import { memo } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Archive,
  Loader2,
  Search,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import {
  TeacherSelect,
  TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import { getItemSpriteUrl } from "@/constants";
import { cn } from "@/lib/utils";
import { FOOD_SIZE_META } from "../constants/petUiMeta";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { useFoodCatalog } from "../hooks/useFoodCatalog";
import { FoodSize } from "../types";
import { FoodCard } from "./FoodCard";
import { FoodFormModal } from "./FoodFormModal";

const SIZE_FILTER_OPTIONS: TeacherSelectOption[] = [
  { label: "Tất cả kích cỡ", value: "all" },
  ...(Object.keys(FOOD_SIZE_META) as FoodSize[]).map((key) => ({
    label: FOOD_SIZE_META[key].label,
    value: key,
  })),
];

const STATUS_FILTER_OPTIONS: TeacherSelectOption[] = [
  { label: "Mọi trạng thái", value: "all" },
  { label: "Đang mở bán", value: "active" },
  { label: "Tạm ẩn", value: "inactive" },
];

export const FoodsTabPanel = memo(function FoodsTabPanel() {
  const {
    canManage,
    foodModalState,
    openEditFoodModal,
    closeFoodModal,
  } = usePetManagementContext();

  const {
    filteredFoods,
    foodSearch,
    setFoodSearch,
    foodSizeFilter,
    setFoodSizeFilter,
    foodStatusFilter,
    setFoodStatusFilter,
    isSavingFood,
    busyFoodIds,
    deletingFoodTarget,
    isDeletingFood,
    openDeleteFoodConfirm,
    closeDeleteFoodConfirm,
    handleConfirmDeleteFood,
    handleSaveFood,
    handleQuickUpdateFoodPrice,
    handleToggleFoodActive,
  } = useFoodCatalog();

  const willSoftDelete = (deletingFoodTarget?.salesCount ?? 0) > 0;

  return (
    <div className="space-y-5">
      {/* Thanh Tìm kiếm & Lọc */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={foodSearch}
            onChange={(e) => setFoodSearch(e.target.value)}
            placeholder="Tìm theo tên thực phẩm, mô tả, kích cỡ..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:w-[380px] shrink-0">
          <TeacherSelect
            size="sm"
            options={SIZE_FILTER_OPTIONS}
            value={foodSizeFilter}
            onChange={(val) => setFoodSizeFilter(val as "all" | FoodSize)}
          />
          <TeacherSelect
            size="sm"
            options={STATUS_FILTER_OPTIONS}
            value={foodStatusFilter}
            onChange={(val) =>
              setFoodStatusFilter(val as "all" | "active" | "inactive")
            }
          />
        </div>
      </div>

      {/* Lưới Card Thực phẩm */}
      {filteredFoods.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] py-14 px-6 text-center shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <UtensilsCrossed className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-[#0F172A]">
            Không tìm thấy thực phẩm phù hợp
          </p>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            Thử thay đổi từ khóa tìm kiếm hoặc kích cỡ thực phẩm.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredFoods.map((food) => (
            <FoodCard
              key={food.id}
              food={food}
              canManage={canManage}
              isBusy={busyFoodIds.has(food.id)}
              onEditFood={openEditFoodModal}
              onDeleteFood={openDeleteFoodConfirm}
              onQuickUpdatePrice={handleQuickUpdateFoodPrice}
              onToggleActive={handleToggleFoodActive}
            />
          ))}
        </div>
      )}

      {/* Modal Thêm / Chỉnh sửa Thực phẩm */}
      {canManage && foodModalState.isOpen && (
        <FoodFormModal
          key={foodModalState.editingFood?.id ?? "create-food"}
          isOpen={foodModalState.isOpen}
          initialData={foodModalState.editingFood}
          isSubmitting={isSavingFood}
          onClose={closeFoodModal}
          onSubmit={handleSaveFood}
        />
      )}

      {/* Modal Xác nhận xóa thực phẩm (2 chế độ: Xóa vĩnh viễn / Xóa mềm) */}
      {canManage && Boolean(deletingFoodTarget) && (
        <Modal
          isOpen={Boolean(deletingFoodTarget)}
          onClose={closeDeleteFoodConfirm}
          closeOnBackdrop={!isDeletingFood}
          maxWidth="md"
        >
          <ModalHeader
            title={
              willSoftDelete
                ? "Xác nhận xóa mềm thực phẩm"
                : "Xác nhận xóa vĩnh viễn thực phẩm"
            }
            description={
              willSoftDelete
                ? "Thực phẩm đã có học sinh mua nên sẽ được xóa mềm và ẩn khỏi cửa hàng."
                : "Thực phẩm chưa có học sinh mua, thao tác này sẽ xóa vĩnh viễn khỏi hệ thống."
            }
            icon={
              <div
                className={cn(
                  "w-10 h-10 rounded-xl border flex items-center justify-center shrink-0",
                  willSoftDelete
                    ? "bg-amber-50 border-amber-200"
                    : "bg-rose-50 border-rose-200"
                )}
              >
                {willSoftDelete ? (
                  <Archive className="w-5 h-5 text-amber-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                )}
              </div>
            }
            onClose={closeDeleteFoodConfirm}
          />
          <ModalBody>
            {deletingFoodTarget && (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="relative w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden p-1.5">
                    <Image
                      src={getItemSpriteUrl(deletingFoodTarget.filename)}
                      alt={deletingFoodTarget.name}
                      fill
                      sizes="48px"
                      unoptimized
                      className="object-contain p-1"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">
                      {deletingFoodTarget.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Giá bán:{" "}
                      {deletingFoodTarget.priceCoins.toLocaleString("vi-VN")} xu •{" "}
                      {willSoftDelete
                        ? `Đã bán ${deletingFoodTarget.salesCount.toLocaleString("vi-VN")} lượt`
                        : "Chưa có học sinh mua"}
                    </p>
                  </div>
                </div>

                {willSoftDelete && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
                    <strong>Chế độ xóa mềm:</strong> Thực phẩm sẽ biến mất khỏi
                    Cửa hàng và trang quản lý, nhưng các học sinh đã mua vẫn giữ
                    nguyên số lượng trong túi đồ và lịch sử giao dịch.
                  </p>
                )}
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <button
              type="button"
              disabled={isDeletingFood}
              onClick={closeDeleteFoodConfirm}
              className="h-10 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              disabled={isDeletingFood}
              onClick={handleConfirmDeleteFood}
              className={cn(
                "inline-flex items-center gap-2 h-10 px-4 rounded-xl text-white text-sm font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed",
                willSoftDelete
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-rose-600 hover:bg-rose-700"
              )}
            >
              {isDeletingFood ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : willSoftDelete ? (
                <Archive className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {isDeletingFood
                  ? "Đang xóa..."
                  : willSoftDelete
                    ? "Xóa mềm & Ẩn"
                    : "Xóa vĩnh viễn"}
              </span>
            </button>
          </ModalFooter>
        </Modal>
      )}
    </div>
  );
});
