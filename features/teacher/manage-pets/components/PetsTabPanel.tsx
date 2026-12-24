"use client";

import { memo } from "react";
import {
  AlertTriangle,
  Archive,
  Loader2,
  PawPrint,
  Search,
  Trash2,
} from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { PetSpriteImage } from "@/components/ui/PetSpriteImage";
import {
  TeacherSelect,
  TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import { cn } from "@/lib/utils";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { PetCatalogSortOption, usePetCatalog } from "../hooks/usePetCatalog";
import { PetCard } from "./PetCard";
import { PetFormModal } from "./PetFormModal";

const LEVEL_FILTER_OPTIONS: TeacherSelectOption[] = [
  { label: "Tất cả cấp tiến hóa", value: "all" },
  { label: "1 Cấp (dạng gốc)", value: "1" },
  { label: "2 Cấp tiến hóa", value: "2" },
  { label: "3 Cấp tiến hóa", value: "3" },
];

const STATUS_FILTER_OPTIONS: TeacherSelectOption[] = [
  { label: "Mọi trạng thái", value: "all" },
  { label: "Đang mở bán", value: "active" },
  { label: "Tạm ẩn", value: "inactive" },
];

const SORT_OPTIONS: TeacherSelectOption[] = [
  { label: "Sắp xếp: Mặc định", value: "default" },
  { label: "Giá cao → thấp", value: "price_desc" },
  { label: "Giá thấp → cao", value: "price_asc" },
  { label: "Sở hữu nhiều nhất", value: "owners_desc" },
];

export const PetsTabPanel = memo(function PetsTabPanel() {
  const {
    canManage,
    petModalState,
    openEditPetModal,
    closePetModal,
  } = usePetManagementContext();

  const {
    filteredPets,
    petSearch,
    setPetSearch,
    petLevelFilter,
    setPetLevelFilter,
    petStatusFilter,
    setPetStatusFilter,
    petSortBy,
    setPetSortBy,
    isSavingPet,
    busyPetIds,
    deletingPetTarget,
    isDeletingPet,
    openDeletePetConfirm,
    closeDeletePetConfirm,
    handleConfirmDeletePet,
    handleSavePet,
    handleQuickUpdatePetPrice,
    handleTogglePetActive,
  } = usePetCatalog();

  const willSoftDelete = (deletingPetTarget?.ownersCount ?? 0) > 0;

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
            value={petSearch}
            onChange={(e) => setPetSearch(e.target.value)}
            placeholder="Tìm theo tên Pokémon, dạng tiến hóa..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 lg:w-[540px] shrink-0">
          <TeacherSelect
            size="sm"
            options={LEVEL_FILTER_OPTIONS}
            value={petLevelFilter}
            onChange={(val) =>
              setPetLevelFilter(
                val === "1" || val === "2" || val === "3" ? val : "all"
              )
            }
          />
          <TeacherSelect
            size="sm"
            options={STATUS_FILTER_OPTIONS}
            value={petStatusFilter}
            onChange={(val) =>
              setPetStatusFilter(val as "all" | "active" | "inactive")
            }
          />
          <TeacherSelect
            size="sm"
            options={SORT_OPTIONS}
            value={petSortBy}
            onChange={(val) => setPetSortBy(val as PetCatalogSortOption)}
          />
        </div>
      </div>

      {/* Lưới Card Thú cưng */}
      {filteredPets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] py-14 px-6 text-center shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <PawPrint className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-[#0F172A]">
            Không tìm thấy thú cưng phù hợp
          </p>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc phía trên.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredPets.map((pet) => (
            <PetCard
              key={pet.id}
              pet={pet}
              canManage={canManage}
              isBusy={busyPetIds.has(pet.id)}
              onEditPet={openEditPetModal}
              onDeletePet={openDeletePetConfirm}
              onQuickUpdatePrice={handleQuickUpdatePetPrice}
              onToggleActive={handleTogglePetActive}
            />
          ))}
        </div>
      )}

      {/* Modal Thêm / Chỉnh sửa Thú cưng */}
      {canManage && petModalState.isOpen && (
        <PetFormModal
          key={petModalState.editingPet?.id ?? "create-pet"}
          isOpen={petModalState.isOpen}
          initialData={petModalState.editingPet}
          isSubmitting={isSavingPet}
          onClose={closePetModal}
          onSubmit={handleSavePet}
        />
      )}

      {/* Modal Xác nhận xóa thú cưng (2 chế độ: Xóa vĩnh viễn / Xóa mềm) */}
      {canManage && Boolean(deletingPetTarget) && (
        <Modal
          isOpen={Boolean(deletingPetTarget)}
          onClose={closeDeletePetConfirm}
          closeOnBackdrop={!isDeletingPet}
          maxWidth="md"
        >
          <ModalHeader
            title={
              willSoftDelete
                ? "Xác nhận xóa mềm thú cưng"
                : "Xác nhận xóa vĩnh viễn thú cưng"
            }
            description={
              willSoftDelete
                ? "Thú cưng đã có học sinh sở hữu nên sẽ được xóa mềm và ẩn khỏi cửa hàng."
                : "Thú cưng chưa có học sinh mua, thao tác này sẽ xóa vĩnh viễn khỏi hệ thống."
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
            onClose={closeDeletePetConfirm}
          />
          <ModalBody>
            {deletingPetTarget && (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 p-1">
                    <PetSpriteImage
                      spriteId={deletingPetTarget.spriteId}
                      spriteTier={
                        deletingPetTarget.spriteTier ??
                        deletingPetTarget.evolutions[0]?.spriteTier
                      }
                      alt={deletingPetTarget.name}
                      width={40}
                      height={40}
                      className="w-10 h-10 object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">
                      {deletingPetTarget.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Giá mở bán:{" "}
                      {deletingPetTarget.priceCoins.toLocaleString("vi-VN")} xu •{" "}
                      {willSoftDelete
                        ? `Đang có ${deletingPetTarget.ownersCount} học sinh sở hữu`
                        : "Chưa có học sinh sở hữu"}
                    </p>
                  </div>
                </div>

                {willSoftDelete && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
                    <strong>Chế độ xóa mềm:</strong> Thú cưng sẽ biến mất khỏi
                    Cửa hàng và trang quản lý, nhưng các học sinh đã mua vẫn giữ
                    nguyên thú cưng và lịch sử giao dịch.
                  </p>
                )}
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <button
              type="button"
              disabled={isDeletingPet}
              onClick={closeDeletePetConfirm}
              className="h-10 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              disabled={isDeletingPet}
              onClick={handleConfirmDeletePet}
              className={cn(
                "inline-flex items-center gap-2 h-10 px-4 rounded-xl text-white text-sm font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed",
                willSoftDelete
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-rose-600 hover:bg-rose-700"
              )}
            >
              {isDeletingPet ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : willSoftDelete ? (
                <Archive className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {isDeletingPet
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
