"use client";

import { Layers, PawPrint, ReceiptText, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePetManagement } from "../hooks/usePetManagement";
import { PetManagementTab } from "../types";
import { FoodFormModal } from "./FoodFormModal";
import { FoodsTabPanel } from "./FoodsTabPanel";
import { LevelConfigPanel } from "./LevelConfigPanel";
import { PetFormModal } from "./PetFormModal";
import { PetManagementHeader } from "./PetManagementHeader";
import { PetStatsKPI } from "./PetStatsKPI";
import { PetsTabPanel } from "./PetsTabPanel";
import { PurchaseHistoryTabPanel } from "./PurchaseHistoryTabPanel";

/**
 * Giao diện chính trang Quản lý Thú cưng
 * - Đồng bộ Mock Data & Sprite Pokémon từ Student
 * - Phân 3 tab: Thú cưng | Thực phẩm | Cấu hình Level chung
 * - Chỉ ADMIN có quyền thêm/sửa/chỉnh giá; TEACHER & SUPER_TEACHER ở chế độ Chỉ xem
 */
export function PetManagementView() {
  const {
    isAdmin,
    activeTab,
    setActiveTab,
    stats,
    filteredPets,
    petSearch,
    setPetSearch,
    petLevelFilter,
    setPetLevelFilter,
    petStatusFilter,
    setPetStatusFilter,
    petModalState,
    openCreatePetModal,
    openEditPetModal,
    closePetModal,
    handleSavePet,
    handleQuickUpdatePetPrice,
    handleTogglePetActive,
    filteredFoods,
    foodSearch,
    setFoodSearch,
    foodSizeFilter,
    setFoodSizeFilter,
    foodStatusFilter,
    setFoodStatusFilter,
    foodModalState,
    openCreateFoodModal,
    openEditFoodModal,
    closeFoodModal,
    handleSaveFood,
    handleQuickUpdateFoodPrice,
    handleToggleFoodActive,
    draftLevelConfig,
    isLevelConfigDirty,
    levelConfigErrors,
    updateLevelStage,
    handleResetLevelConfig,
    handleSaveLevelConfig,
    // Lịch sử mua
    purchaseHistory,
    filteredHistory,
    paginatedHistory,
    historySearch,
    setHistorySearch,
    historyTypeFilter,
    setHistoryTypeFilter,
    historyPage,
    setHistoryPage,
    historyPageSize,
    setHistoryPageSize,
    totalHistoryPages,
  } = usePetManagement();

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
      count: purchaseHistory.length,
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

      {/* 2. 4 Thẻ KPI tổng quan */}
      <PetStatsKPI stats={stats} />

      {/* 3. Thanh chuyển Tab Thú cưng / Thực phẩm / Cấu hình Level */}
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
                  {tab.count}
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
          isAdmin={isAdmin}
          isDirty={isLevelConfigDirty}
          errors={levelConfigErrors}
          twoLevelPetsCount={stats.twoLevelPets}
          threeLevelPetsCount={stats.threeLevelPets}
          avgFoodExp={stats.avgFoodExp}
          onUpdateStage={updateLevelStage}
          onReset={handleResetLevelConfig}
          onSave={handleSaveLevelConfig}
        />
      )}

      {activeTab === "purchase_history" && (
        <PurchaseHistoryTabPanel
          history={paginatedHistory}
          totalItems={filteredHistory.length}
          currentPage={historyPage}
          totalPages={totalHistoryPages}
          pageSize={historyPageSize}
          searchQuery={historySearch}
          typeFilter={historyTypeFilter}
          onSearchChange={setHistorySearch}
          onTypeFilterChange={setHistoryTypeFilter}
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
          onClose={closePetModal}
          onSubmit={handleSavePet}
        />
      )}

      {isAdmin && foodModalState.isOpen && (
        <FoodFormModal
          key={foodModalState.editingFood?.id ?? "create-food"}
          isOpen={foodModalState.isOpen}
          initialData={foodModalState.editingFood}
          onClose={closeFoodModal}
          onSubmit={handleSaveFood}
        />
      )}
    </div>
  );
}
