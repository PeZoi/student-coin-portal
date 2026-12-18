"use client";

import Image from "next/image";
import {
  AlertTriangle,
  Layers,
  Loader2,
  PawPrint,
  ReceiptText,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { getPetSpriteUrl } from "@/constants";
import { cn } from "@/lib/utils";
import {
  PetManagementProvider,
  usePetManagementContext,
} from "../contexts/PetManagementContext";
import { useFoodCatalog } from "../hooks/useFoodCatalog";
import { usePetCatalog } from "../hooks/usePetCatalog";
import { usePetLevelConfig } from "../hooks/usePetLevelConfig";
import { usePetPurchaseHistory } from "../hooks/usePetPurchaseHistory";
import { PetManagementInitialData, PetManagementTab } from "../types";
import { FoodFormModal } from "./FoodFormModal";
import { FoodsTabPanel } from "./FoodsTabPanel";
import { LevelConfigPanel } from "./LevelConfigPanel";
import { PetFormModal } from "./PetFormModal";
import { PetManagementHeader } from "./PetManagementHeader";
import { PetsTabPanel } from "./PetsTabPanel";
import { PetStatsKPI } from "./PetStatsKPI";
import { PurchaseHistoryTabPanel } from "./PurchaseHistoryTabPanel";

interface PetManagementViewProps {
  initialData: PetManagementInitialData;
}

/**
 * Giao diện chính trang Quản lý Thú cưng
 * - Kết nối dữ liệu thật từ Supabase thông qua Server Component + SWR + Micro-hooks & Context
 * - Phân 4 tab: Thú cưng | Thực phẩm | Cấu hình Level | Lịch sử mua
 * - Chỉ ADMIN có quyền thêm/sửa/chỉnh giá; TEACHER & SUPER_TEACHER ở chế độ Chỉ xem
 */
export function PetManagementView({ initialData }: PetManagementViewProps) {
  return (
    <PetManagementProvider initialData={initialData}>
      <PetManagementContent />
    </PetManagementProvider>
  );
}

function PetManagementContent() {
  const {
    isAdmin,
    activeTab,
    setActiveTab,
    stats,
    petModalState,
    openCreatePetModal,
    openEditPetModal,
    closePetModal,
    foodModalState,
    openCreateFoodModal,
    openEditFoodModal,
    closeFoodModal,
  } = usePetManagementContext();

  const {
    filteredPets,
    petSearch,
    setPetSearch,
    petLevelFilter,
    setPetLevelFilter,
    petStatusFilter,
    setPetStatusFilter,
    isSavingPet,
    deletingPetTarget,
    isDeletingPet,
    openDeletePetConfirm,
    closeDeletePetConfirm,
    handleConfirmDeletePet,
    handleSavePet,
    handleQuickUpdatePetPrice,
    handleTogglePetActive,
  } = usePetCatalog();

  const {
    filteredFoods,
    foodSearch,
    setFoodSearch,
    foodSizeFilter,
    setFoodSizeFilter,
    foodStatusFilter,
    setFoodStatusFilter,
    isSavingFood,
    handleSaveFood,
    handleQuickUpdateFoodPrice,
    handleToggleFoodActive,
  } = useFoodCatalog();

  const {
    draftLevelConfig,
    draftPetSetting,
    isLevelConfigDirty,
    isSavingConfig,
    levelConfigErrors,
    updateLevelStage,
    updateCoinToExpRatio,
    toggleStarterPetGacha,
    handleResetLevelConfig,
    handleSaveLevelConfig,
  } = usePetLevelConfig();

  const {
    paginatedHistory,
    totalItems,
    totalHistoryPages,
    historyPage,
    setHistoryPage,
    historyPageSize,
    setHistoryPageSize,
    historySearch,
    setHistorySearch,
    historyTypeFilter,
    setHistoryTypeFilter,
    historyClassFilter,
    setHistoryClassFilter,
    classOptions,
  } = usePetPurchaseHistory();

  const totalOrderPurchases =
    stats.totalPetPurchases + stats.totalFoodPurchases;

  const tabs: {
    key: PetManagementTab;
    label: string;
    count?: number;
    icon: typeof PawPrint;
  }[] = [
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
      count: totalOrderPurchases,
      icon: ReceiptText,
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header & Banner phân quyền */}
      <PetManagementHeader
        isAdmin={isAdmin}
        activeTab={activeTab}
        onOpenCreatePet={openCreatePetModal}
        onOpenCreateFood={openCreateFoodModal}
      />

      {/* 2. 4 Thẻ KPI tổng quan (bao gồm tổng xu đã mua) */}
      <PetStatsKPI stats={stats} />

      {/* 3. Thanh chuyển Tab Thú cưng / Thực phẩm / Cấu hình Level / Lịch sử mua */}
      <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-[#E2E8F0] shadow-2xs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "h-10 px-4 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-all cursor-pointer",
                isActive
                  ? "bg-[#0A62D6] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#0F172A] hover:bg-slate-50"
              )}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {tab.count.toLocaleString("vi-VN")}
                </span>
              )}
              {tab.key === "level_config" && isAdmin && isLevelConfigDirty && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              )}
            </button>
          );
        })}
      </div>

      {/* 4. Nội dung từng Tab */}
      {activeTab === "pets" && (
        <PetsTabPanel
          pets={filteredPets}
          isAdmin={isAdmin}
          searchQuery={petSearch}
          onSearchChange={setPetSearch}
          levelFilter={petLevelFilter}
          onLevelFilterChange={setPetLevelFilter}
          statusFilter={petStatusFilter}
          onStatusFilterChange={setPetStatusFilter}
          onEditPet={openEditPetModal}
          onDeletePet={openDeletePetConfirm}
          onQuickUpdatePrice={handleQuickUpdatePetPrice}
          onToggleActive={handleTogglePetActive}
        />
      )}

      {activeTab === "foods" && (
        <FoodsTabPanel
          foods={filteredFoods}
          isAdmin={isAdmin}
          searchQuery={foodSearch}
          onSearchChange={setFoodSearch}
          sizeFilter={foodSizeFilter}
          onSizeFilterChange={setFoodSizeFilter}
          statusFilter={foodStatusFilter}
          onStatusFilterChange={setFoodStatusFilter}
          onEditFood={openEditFoodModal}
          onQuickUpdatePrice={handleQuickUpdateFoodPrice}
          onToggleActive={handleToggleFoodActive}
        />
      )}

      {activeTab === "level_config" && (
        <LevelConfigPanel
          config={draftLevelConfig}
          petSetting={draftPetSetting}
          isAdmin={isAdmin}
          isDirty={isLevelConfigDirty}
          isSaving={isSavingConfig}
          errors={levelConfigErrors}
          twoLevelPetsCount={stats.twoLevelPets}
          threeLevelPetsCount={stats.threeLevelPets}
          onUpdateStage={updateLevelStage}
          onUpdateRatio={updateCoinToExpRatio}
          onToggleStarterGacha={toggleStarterPetGacha}
          onReset={handleResetLevelConfig}
          onSave={handleSaveLevelConfig}
        />
      )}

      {activeTab === "purchase_history" && (
        <PurchaseHistoryTabPanel
          history={paginatedHistory}
          totalItems={totalItems}
          currentPage={historyPage}
          totalPages={totalHistoryPages}
          pageSize={historyPageSize}
          searchQuery={historySearch}
          typeFilter={historyTypeFilter}
          classFilter={historyClassFilter}
          classOptions={classOptions}
          onSearchChange={setHistorySearch}
          onTypeFilterChange={setHistoryTypeFilter}
          onClassFilterChange={setHistoryClassFilter}
          onPageChange={setHistoryPage}
          onPageSizeChange={setHistoryPageSize}
        />
      )}

      {/* 5. Modals Thêm / Chỉnh sửa (Chỉ render khi là ADMIN) */}
      {isAdmin && petModalState.isOpen && (
        <PetFormModal
          key={petModalState.editingPet?.id ?? "create-pet"}
          isOpen={petModalState.isOpen}
          initialData={petModalState.editingPet}
          isSubmitting={isSavingPet}
          onClose={closePetModal}
          onSubmit={handleSavePet}
        />
      )}

      {isAdmin && foodModalState.isOpen && (
        <FoodFormModal
          key={foodModalState.editingFood?.id ?? "create-food"}
          isOpen={foodModalState.isOpen}
          initialData={foodModalState.editingFood}
          isSubmitting={isSavingFood}
          onClose={closeFoodModal}
          onSubmit={handleSaveFood}
        />
      )}

      {/* 6. Modal Xác nhận xóa thú cưng (Chỉ Admin, khi chưa có học sinh mua) */}
      {isAdmin && (
        <Modal
          isOpen={Boolean(deletingPetTarget)}
          onClose={closeDeletePetConfirm}
          closeOnBackdrop={!isDeletingPet}
          maxWidth="md"
        >
          <ModalHeader
            title="Xác nhận xóa thú cưng"
            description="Thao tác này sẽ xóa vĩnh viễn thú cưng khỏi cửa hàng."
            icon={
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
            }
            onClose={closeDeletePetConfirm}
          />
          <ModalBody>
            {deletingPetTarget && (
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 p-1">
                  <Image
                    src={getPetSpriteUrl(deletingPetTarget.spriteId)}
                    alt={deletingPetTarget.name}
                    width={40}
                    height={40}
                    unoptimized
                    style={{ height: "auto" }}
                    className="object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 truncate">
                    {deletingPetTarget.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Giá mở bán: {deletingPetTarget.priceCoins.toLocaleString("vi-VN")} xu • Chưa có học sinh sở hữu
                  </p>
                </div>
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
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isDeletingPet ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isDeletingPet ? "Đang xóa..." : "Xóa thú cưng"}</span>
            </button>
          </ModalFooter>
        </Modal>
      )}
    </div>
  );
}
