"use client";

import React from "react";
import {
  AlertCircle,
  ArrowLeft,
  Backpack,
  Cookie,
  PawPrint,
  Store,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { AppRoutes } from "@/constants";
import { DashboardBackgroundDecor } from "@/features/student/dashboard/components/DashboardBackgroundDecor";
import { cn } from "@/lib/utils";
import { PetBagProvider, usePetBagContext } from "../contexts/PetBagContext";
import { usePetBagActions } from "../hooks/usePetBagActions";
import { usePetBagData } from "../hooks/usePetBagData";
import { StudentPetBagInitialData } from "../types";
import { BagFoodCard } from "./BagFoodCard";
import { BagPetCard } from "./BagPetCard";
import { PetFeedModal } from "./PetFeedModal";
import { QuickFeedPetModal } from "./QuickFeedPetModal";

interface PetBagViewProps {
  initialData: StudentPetBagInitialData;
}

export function PetBagView({ initialData }: PetBagViewProps) {
  return (
    <PetBagProvider initialData={initialData}>
      <PetBagContent />
    </PetBagProvider>
  );
}

function PetBagContent() {
  const {
    activeTab,
    setActiveTab,
    lastFeedFeedback,
    openPetModal,
    closePetModal,
    openFoodModal,
    closeFoodModal,
  } = usePetBagContext();

  const {
    resolvedPets,
    resolvedFoods,
    totalFoodCount,
    selectedPet,
    selectedFood,
    activePet,
    isActivePetMaxStage,
    hasTrainableSparePet,
  } = usePetBagData();

  const { isBusy, handleDeployPet, handleFeedPet } = usePetBagActions();

  return (
    <div className="relative w-full flex-1 flex flex-col items-center justify-start px-3 sm:px-6 lg:px-8 pt-2 pb-14 sm:pt-3 sm:pb-20 min-h-full select-none">
      {/* Background Decor đồng bộ toàn hệ thống */}
      <DashboardBackgroundDecor />

      {/* Thanh đỉnh: Nút Quay lại (Trái) & Bộ đếm + Nút Cửa hàng (Phải) */}
      <div className="relative z-30 w-full max-w-6xl flex items-center justify-between gap-2 mb-3 sm:mb-4 flex-shrink-0 pt-0.5 px-0.5 sm:px-1">
        <Button3D
          href={AppRoutes.STUDENT.DASHBOARD}
          variant="yellow"
          size="sm"
          className="h-8 sm:h-9 gap-1 sm:gap-1.5 px-3 sm:px-3.5 text-xs sm:text-sm tracking-wide flex-shrink-0 inline-flex items-center justify-center"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
          <span>Quay lại</span>
        </Button3D>

        <div className="flex items-center gap-2 flex-nowrap justify-end">
          {/* Badge tóm tắt số thú cưng & thực phẩm trong túi */}
          <div className="h-8 sm:h-9 hidden min-[420px]:inline-flex items-center gap-2.5 px-3 rounded-full bg-[#0B4899]/85 backdrop-blur-md border border-sky-300/40 shadow-[0_4px_12px_rgba(0,25,75,0.28)] text-xs sm:text-sm font-heading font-black text-white">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <PawPrint className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 flex-shrink-0" />
              <span>{resolvedPets.length}</span>
            </span>
            <span className="w-px h-3.5 bg-sky-200/35" />
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Cookie className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 flex-shrink-0" />
              <span>{totalFoodCount}</span>
            </span>
          </div>

          {/* Nút đi tới Cửa hàng thú cưng */}
          <Button3D
            href={AppRoutes.STUDENT.PET_SHOP}
            variant="blue"
            size="sm"
            className="h-8 sm:h-9 gap-1 sm:gap-1.5 px-3 sm:px-3.5 text-xs sm:text-sm tracking-wide flex-shrink-0 inline-flex items-center justify-center"
          >
            <Store className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
            <span>Cửa hàng</span>
          </Button3D>
        </div>
      </div>

      {/* Main Content */}
      <main className="relative z-10 w-full max-w-6xl flex-1 flex flex-col items-center gap-3 sm:gap-4">
        {/* Tiêu đề Túi đồ chuẩn Game UI đồng bộ Portal */}
        <header className="relative flex flex-col items-center text-center px-2 select-none w-full">
          <div className="mb-1.5 sm:mb-2 w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-b from-[#FFE84D] via-[#FFB703] to-[#F59E0B] border-2 border-white/95 shadow-[0_4px_0_#B45309,0_8px_16px_rgba(0,25,80,0.3),inset_0_1.5px_1px_rgba(255,255,255,0.85)] flex items-center justify-center text-[#451A03] flex-shrink-0">
            <Backpack className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
          </div>

          <div className="relative flex items-center justify-center gap-2 sm:gap-2.5">
            <h1 className="font-heading font-black text-xl sm:text-2xl lg:text-3xl uppercase tracking-wider text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] [text-shadow:_0_2px_0_#003E8A,_0_4px_6px_rgba(0,0,0,0.3)] whitespace-nowrap leading-tight">
              Túi Đồ
            </h1>
          </div>

          <p className="mt-1 sm:mt-1.5 font-heading font-bold text-sky-100 text-xs sm:text-[13px] lg:text-sm tracking-wide drop-shadow-[0_1.5px_2px_rgba(0,20,60,0.5)] max-w-xl">
            {activeTab === "pets"
              ? "Chỉ thú cưng xuất trận mới nhận được EXP khi làm bài tập hoặc phát biểu"
              : "Chọn thực phẩm bổ sung để bồi bổ ngay cho thú cưng của con"}
          </p>

          {/* Thanh Tab Chuyển đổi: Thú Cưng vs Thực Phẩm */}
          <div
            data-tour="pet-bag-tabs"
            className="mt-3 inline-flex p-1 rounded-2xl bg-[#07306A]/70 backdrop-blur-md border-2 border-sky-300/40 shadow-[0_6px_20px_rgba(0,20,60,0.25)]"
          >
            <button
              type="button"
              onClick={() => setActiveTab("pets")}
              className={cn(
                "flex items-center gap-2 px-4 sm:px-6 py-2 rounded-xl font-heading font-black text-xs sm:text-sm tracking-wide transition-all duration-200 cursor-pointer select-none",
                activeTab === "pets"
                  ? "bg-gradient-to-b from-[#FFE84D] via-[#FFB703] to-[#F59E0B] text-[#451A03] shadow-[0_3px_0_#B45309,0_4px_8px_rgba(0,0,0,0.25)]"
                  : "text-sky-100 hover:text-white hover:bg-white/10"
              )}
            >
              <PawPrint className="w-4 h-4 flex-shrink-0" />
              <span>Thú Cưng ({resolvedPets.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("foods")}
              className={cn(
                "flex items-center gap-2 px-4 sm:px-6 py-2 rounded-xl font-heading font-black text-xs sm:text-sm tracking-wide transition-all duration-200 cursor-pointer select-none",
                activeTab === "foods"
                  ? "bg-gradient-to-b from-[#FFE84D] via-[#FFB703] to-[#F59E0B] text-[#451A03] shadow-[0_3px_0_#B45309,0_4px_8px_rgba(0,0,0,0.25)]"
                  : "text-sky-100 hover:text-white hover:bg-white/10"
              )}
            >
              <Cookie className="w-4 h-4 flex-shrink-0" />
              <span>Thực Phẩm ({totalFoodCount})</span>
            </button>
          </div>
        </header>

        {/* Banner nhắc nhở khi Pet đang xuất trận đã đạt cấp tiến hóa tối đa */}
        {activeTab === "pets" && activePet && isActivePetMaxStage && (
          <div className="w-full rounded-2xl bg-gradient-to-r from-amber-400/95 via-amber-300/95 to-yellow-300/95 border-2 border-white/90 px-4 py-2.5 shadow-[0_8px_20px_rgba(0,25,80,0.2)] flex items-center justify-between gap-3 text-[#451A03] font-heading">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
              <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-800 flex-shrink-0" />
              <span>
                <strong>{activePet.currentEvolution.name}</strong> đang xuất
                trận đã đạt cấp tối đa nên sẽ không nhận thêm EXP.{" "}
                {hasTrainableSparePet
                  ? "Con hãy bấm Xuất trận một thú cưng khác để tiếp tục tích lũy EXP nhé!"
                  : "Con hãy ghé Cửa hàng đón thêm thú cưng mới để luyện cấp tiếp nhé!"}
              </span>
            </div>
            {!hasTrainableSparePet && (
              <Button3D
                href={AppRoutes.STUDENT.PET_SHOP}
                variant="blue"
                size="sm"
                className="h-8 px-3 text-xs flex-shrink-0"
              >
                Vào Cửa hàng
              </Button3D>
            )}
          </div>
        )}

        {/* Khung Kính Mờ chứa lưới Thú Cưng hoặc Thực Phẩm */}
        <section
          data-tour="pet-bag-content"
          className="w-full rounded-[24px] sm:rounded-[30px] p-3 sm:p-4 lg:p-5 mb-8 sm:mb-12 bg-[#1868CE]/80 backdrop-blur-md border-2 sm:border-4 border-sky-200/55 shadow-[0_16px_40px_rgba(0,25,80,0.28)]"
        >
          {activeTab === "pets" ? (
            resolvedPets.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {resolvedPets.map((item) => (
                  <BagPetCard
                    key={item.pet.id}
                    item={item}
                    isBusy={isBusy}
                    onSelect={openPetModal}
                    onDeploy={handleDeployPet}
                  />
                ))}
              </div>
            ) : (
              <EmptyBagState
                icon={<PawPrint className="w-8 h-8" />}
                title="Chưa có thú cưng nào trong túi"
                description="Hãy ghé Cửa hàng thú cưng để đón người bạn đồng hành đầu tiên nhé!"
              />
            )
          ) : resolvedFoods.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {resolvedFoods.map((item) => (
                <BagFoodCard
                  key={item.food.id}
                  item={item}
                  onSelect={openFoodModal}
                />
              ))}
            </div>
          ) : (
            <EmptyBagState
              icon={<Cookie className="w-8 h-8" />}
              title="Túi thực phẩm đang trống"
              description="Vào Cửa hàng để mua thêm trái cây, sữa tươi hoặc kẹo thần kỳ cho thú cưng ăn nhé!"
            />
          )}
        </section>
      </main>

      {/* Modal click vào Pokémon để xem cấp độ, tiến hóa & cho ăn */}
      <PetFeedModal
        selectedPet={selectedPet}
        availableFoods={resolvedFoods}
        lastFeedFeedback={lastFeedFeedback}
        isBusy={isBusy}
        onClose={closePetModal}
        onFeedPet={handleFeedPet}
        onDeploy={handleDeployPet}
      />

      {/* Modal click vào Thực phẩm để chọn nhanh thú cưng cho ăn */}
      <QuickFeedPetModal
        selectedFood={selectedFood}
        ownedPets={resolvedPets}
        isBusy={isBusy}
        onClose={closeFoodModal}
        onFeedPet={handleFeedPet}
      />
    </div>
  );
}

function EmptyBagState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="py-10 px-4 flex flex-col items-center justify-center text-center text-white font-heading">
      <div className="w-16 h-16 mb-3 rounded-2xl bg-white/15 border border-sky-200/40 flex items-center justify-center text-amber-300">
        {icon}
      </div>
      <h2 className="text-base sm:text-lg font-black">{title}</h2>
      <p className="mt-1 text-xs sm:text-sm text-sky-100/90 max-w-md mb-4">
        {description}
      </p>
      <Button3D
        href={AppRoutes.STUDENT.PET_SHOP}
        variant="yellow"
        size="md"
        className="gap-2 px-5"
      >
        <Store className="w-4 h-4" />
        <span>Đến Cửa hàng thú cưng</span>
      </Button3D>
    </div>
  );
}
