"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { useUserStore } from "@/stores/useUserStore";
import { MOCK_PET_SHOP_ITEMS } from "../data/mockPetsData";
import { PetShopItem } from "../types";

/**
 * Custom Hook quản lý Cửa hàng thú cưng (Mock Interactive)
 * - Tự động sắp xếp thú cưng chưa mua lên trước (giá tăng dần), thú cưng đã sở hữu xuống cuối danh sách
 * - Mở modal xem lộ trình tiến hóa và xác nhận mua thử
 */
export function usePetShop() {
  const { student, deductCoins } = useUserStore();

  const [ownedPetIds, setOwnedPetIds] = useState<string[]>(() =>
    MOCK_PET_SHOP_ITEMS.filter((pet) => pet.defaultOwned).map((pet) => pet.id)
  );
  const [selectedPet, setSelectedPet] = useState<PetShopItem | null>(null);

  // Số dư xu hiện tại từ store (fallback 1200 xu nếu chưa có dữ liệu user để dễ test UI)
  const currentCoins = student?.current_coins ?? 1200;

  const ownedSet = useMemo(() => new Set(ownedPetIds), [ownedPetIds]);

  const counts = useMemo(
    () => ({
      total: MOCK_PET_SHOP_ITEMS.length,
      owned: ownedPetIds.length,
    }),
    [ownedPetIds]
  );

  // Tự động sort: chưa mua lên đầu (giá tăng dần), đã mua xuống cuối cùng
  const displayedPets = useMemo(() => {
    return [...MOCK_PET_SHOP_ITEMS].sort((a, b) => {
      const aOwned = ownedSet.has(a.id) ? 1 : 0;
      const bOwned = ownedSet.has(b.id) ? 1 : 0;
      if (aOwned !== bOwned) return aOwned - bOwned;
      return a.priceCoins - b.priceCoins;
    });
  }, [ownedSet]);

  const handleOpenPetModal = useCallback((pet: PetShopItem) => {
    setSelectedPet(pet);
  }, []);

  const handleClosePetModal = useCallback(() => {
    setSelectedPet(null);
  }, []);

  const handleConfirmPurchase = useCallback(
    (pet: PetShopItem) => {
      if (ownedSet.has(pet.id)) {
        toast.info(`Bạn đã sở hữu ${pet.name} rồi!`);
        return;
      }

      if (currentCoins < pet.priceCoins) {
        const missing = pet.priceCoins - currentCoins;
        toast.error(
          `Bạn cần thêm ${missing.toLocaleString("vi-VN")} xu để đón ${pet.name} về đội!`
        );
        return;
      }

      // Trừ xu trên store nếu đã đăng nhập (mock client-side)
      if (student) {
        deductCoins(pet.priceCoins);
      }

      setOwnedPetIds((prev) => [...prev, pet.id]);
      setSelectedPet(null);
      toast.success(
        `Chúc mừng! Bạn đã đón ${pet.name} về đội thú cưng thành công!`
      );
    },
    [currentCoins, deductCoins, ownedSet, student]
  );

  return {
    displayedPets,
    ownedSet,
    counts,
    currentCoins,
    selectedPet,
    handleOpenPetModal,
    handleClosePetModal,
    handleConfirmPurchase,
  };
}
