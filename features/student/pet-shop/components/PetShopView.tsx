"use client";

import React from "react";
import Image from "next/image";
import { ArrowLeft, Cookie, PawPrint, Store } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { AppRoutes } from "@/constants";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { DashboardBackgroundDecor } from "@/features/student/dashboard/components/DashboardBackgroundDecor";
import { cn } from "@/lib/utils";
import { PetShopProvider, usePetShopContext } from "../contexts/PetShopContext";
import { usePetShopCatalog } from "../hooks/usePetShopCatalog";
import { usePetShopPurchase } from "../hooks/usePetShopPurchase";
import { StudentPetShopInitialData } from "../types";
import { PetFoodCard } from "./PetFoodCard";
import { PetFoodModal } from "./PetFoodModal";
import { PetPurchaseModal } from "./PetPurchaseModal";
import { PetPurchaseSuccessModal } from "./PetPurchaseSuccessModal";
import { PetShopCard } from "./PetShopCard";

interface PetShopViewProps {
  initialData: StudentPetShopInitialData;
}

export function PetShopView({ initialData }: PetShopViewProps) {
  return (
    <PetShopProvider initialData={initialData}>
      <PetShopContent />
    </PetShopProvider>
  );
}

function PetShopContent() {
  const {
    currentCoins,
    activeTab,
    setActiveTab,
    selectedPet,
    selectedFood,
    purchasedPetSuccess,
    openPetModal,
    closePetModal,
    openFoodModal,
    closeFoodModal,
    closePurchasedPetSuccess,
  } = usePetShopContext();

  const { displayedPets, displayedFoods, ownedSet, counts } =
    usePetShopCatalog();

  const {
    isPurchasing,
    handleConfirmPurchasePet,
    handleConfirmPurchaseFood,
  } = usePetShopPurchase();

  return (
    <div className="relative w-full flex-1 flex flex-col items-center justify-start px-3 sm:px-6 lg:px-8 pt-2 pb-14 sm:pt-3 sm:pb-20 min-h-full select-none">
      {/* Background Decor đồng bộ toàn hệ thống */}
      <DashboardBackgroundDecor />

      {/* Thanh đỉnh: Nút Quay lại (Trái) & Số lượng thú + Số dư xu (Phải) */}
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
          {/* Badge số thú cưng đã sở hữu */}
          <div className="h-8 sm:h-9 hidden min-[400px]:inline-flex items-center gap-1.5 px-3 rounded-full bg-[#0B4899]/85 backdrop-blur-md border border-sky-300/40 shadow-[0_4px_12px_rgba(0,25,75,0.28)] text-xs sm:text-sm font-heading font-black text-white">
            <PawPrint className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 flex-shrink-0" />
            <span className="tabular-nums">
              {counts.owned}/{counts.total}
            </span>
          </div>

          {/* Badge Số dư Heo Đất đồng bộ 100% với trang Vòng quay & Đổi quà */}
          <div className="h-8 sm:h-9 flex items-center gap-1.5 px-2.5 sm:px-3.5 rounded-full bg-gradient-to-b from-[#FFA238] via-[#FF6A00] to-[#E04F00] border-2 border-white/95 shadow-[0_3px_8px_rgba(224,79,0,0.35),0_1.5px_0_#8F2800,inset_0_1.5px_2px_rgba(255,255,255,0.85),inset_0_-1.5px_2px_rgba(143,40,0,0.4)] select-none flex-shrink-0">
            <div className="relative w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 drop-shadow-[0_1.5px_2px_rgba(100,25,0,0.45)]">
              <Image
                src={WHEEL_ASSETS.COIN}
                alt="Xu"
                width={20}
                height={20}
                unoptimized
                style={{ height: "auto" }}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex items-baseline gap-1 font-heading leading-none">
              <span className="hidden min-[460px]:inline text-[11px] sm:text-xs font-bold text-amber-100 [text-shadow:0_1px_1.5px_rgba(120,30,0,0.8)]">
                Số dư:
              </span>
              <span className="font-heading font-black text-xs sm:text-sm text-white tracking-tight drop-shadow-[0_1.5px_2px_rgba(100,20,0,0.8)] tabular-nums">
                {currentCoins.toLocaleString("vi-VN")} xu
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="relative z-10 w-full max-w-6xl flex-1 flex flex-col items-center gap-3 sm:gap-4">
        {/* Tiêu đề Cửa hàng thú cưng chuẩn Game UI đồng bộ Portal */}
        <header className="relative flex flex-col items-center text-center px-2 select-none w-full">
          <div className="mb-1.5 sm:mb-2 w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-b from-[#FFE84D] via-[#FFB703] to-[#F59E0B] border-2 border-white/95 shadow-[0_4px_0_#B45309,0_8px_16px_rgba(0,25,80,0.3),inset_0_1.5px_1px_rgba(255,255,255,0.85)] flex items-center justify-center text-[#451A03] flex-shrink-0">
            <Store className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
          </div>

          <div className="relative flex items-center justify-center gap-2 sm:gap-2.5">
            <h1 className="font-heading font-black text-xl sm:text-2xl lg:text-3xl uppercase tracking-wider text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] [text-shadow:_0_2px_0_#003E8A,_0_4px_6px_rgba(0,0,0,0.3)] whitespace-nowrap leading-tight">
              Cửa Hàng Thú Cưng
            </h1>
          </div>

          <p className="mt-1 sm:mt-1.5 font-heading font-bold text-sky-100 text-xs sm:text-[13px] lg:text-sm tracking-wide drop-shadow-[0_1.5px_2px_rgba(0,20,60,0.5)] max-w-xl">
            {activeTab === "pets"
              ? "Chọn thú cưng yêu thích và nhấn vào thẻ để xem lộ trình tiến hóa"
              : "Thực phẩm thơm ngon giúp thú cưng bổ sung năng lượng và tăng trưởng cấp độ"}
          </p>

          {/* Thanh Tab Chuyển đổi: Thú Cưng vs Thực Phẩm Bổ Sung */}
          <div
            data-tour="pet-shop-tabs"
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
              <span>Thú Cưng ({counts.total})</span>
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
              <span>Thực Phẩm ({counts.foodsCount})</span>
            </button>
          </div>
        </header>

        {/* Khung Kính Mờ chứa lưới thẻ thú cưng / thực phẩm */}
        <section
          data-tour="pet-shop-grid"
          className="w-full rounded-[24px] sm:rounded-[30px] p-3 sm:p-4 lg:p-5 mb-8 sm:mb-12 bg-[#1868CE]/80 backdrop-blur-md border-2 sm:border-4 border-sky-200/55 shadow-[0_16px_40px_rgba(0,25,80,0.28)]"
        >
          {activeTab === "pets" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {displayedPets.map((pet) => (
                <PetShopCard
                  key={pet.id}
                  pet={pet}
                  isOwned={ownedSet.has(pet.id)}
                  canAfford={currentCoins >= pet.priceCoins}
                  onSelect={openPetModal}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {displayedFoods.map((food) => (
                <PetFoodCard
                  key={food.id}
                  food={food}
                  canAfford={currentCoins >= food.priceCoins}
                  onSelect={openFoodModal}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Modal xem chi tiết lộ trình tiến hóa & xác nhận mua thú cưng */}
      <PetPurchaseModal
        pet={selectedPet}
        isOwned={selectedPet ? ownedSet.has(selectedPet.id) : false}
        currentCoins={currentCoins}
        isPurchasing={isPurchasing}
        onClose={closePetModal}
        onConfirmPurchase={handleConfirmPurchasePet}
      />

      {/* Modal xem chi tiết thực phẩm & xác nhận mua */}
      <PetFoodModal
        key={selectedFood?.id ?? "none"}
        food={selectedFood}
        currentCoins={currentCoins}
        isOpen={Boolean(selectedFood)}
        isPurchasing={isPurchasing}
        onClose={closeFoodModal}
        onConfirmPurchase={handleConfirmPurchaseFood}
      />

      {/* Popup chúc mừng mua thú cưng thành công */}
      <PetPurchaseSuccessModal
        purchasedPet={purchasedPetSuccess}
        onClose={closePurchasedPetSuccess}
      />
    </div>
  );
}
