"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { usePetInventoryStore } from "@/stores/usePetInventoryStore";
import { useUserStore } from "@/stores/useUserStore";
import { MOCK_PET_FOOD_ITEMS } from "../data/mockFoodData";
import { MOCK_PET_SHOP_ITEMS } from "../data/mockPetsData";
import { PetFoodItem, PetShopItem, PetShopTab } from "../types";

/**
 * Custom Hook quản lý Cửa hàng thú cưng & Thực phẩm bổ sung (Mock Interactive)
 * - Đồng bộ trạng thái sở hữu thú cưng và thực phẩm với Zustand store dùng chung (usePetInventoryStore)
 * - Tự động sắp xếp thú cưng chưa mua lên trước (giá tăng dần), thú cưng đã sở hữu xuống cuối danh sách
 * - Mua thú cưng & mua thực phẩm bổ sung cất vào Túi đồ
 */
export function usePetShop() {
  const { student, deductCoins } = useUserStore();
  const { ownedPets, addPet, addFood } = usePetInventoryStore();

  const [activeTab, setActiveTab] = useState<PetShopTab>("pets");
  const [selectedPet, setSelectedPet] = useState<PetShopItem | null>(null);
  const [selectedFood, setSelectedFood] = useState<PetFoodItem | null>(null);

  // Số dư xu hiện tại từ store (fallback 1200 xu nếu chưa có dữ liệu user để dễ test UI)
  const currentCoins = student?.current_coins ?? 1200;

  const ownedSet = useMemo(
    () => new Set(ownedPets.map((item) => item.petId)),
    [ownedPets]
  );

  const counts = useMemo(
    () => ({
      total: MOCK_PET_SHOP_ITEMS.length,
      owned: ownedPets.length,
      foodsCount: MOCK_PET_FOOD_ITEMS.length,
    }),
    [ownedPets.length]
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

  // Danh sách thực phẩm sắp xếp theo giá xu tăng dần
  const displayedFoods = useMemo(() => {
    return [...MOCK_PET_FOOD_ITEMS].sort((a, b) => a.priceCoins - b.priceCoins);
  }, []);

  const handleOpenPetModal = useCallback((pet: PetShopItem) => {
    setSelectedPet(pet);
  }, []);

  const handleClosePetModal = useCallback(() => {
    setSelectedPet(null);
  }, []);

  const handleOpenFoodModal = useCallback((food: PetFoodItem) => {
    setSelectedFood(food);
  }, []);

  const handleCloseFoodModal = useCallback(() => {
    setSelectedFood(null);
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

      addPet(pet.id);
      setSelectedPet(null);
      toast.success(
        `Chúc mừng! Bạn đã đón ${pet.name} về Túi đồ thành công!`
      );
    },
    [addPet, currentCoins, deductCoins, ownedSet, student]
  );

  const handleConfirmPurchaseFood = useCallback(
    (food: PetFoodItem) => {
      if (currentCoins < food.priceCoins) {
        const missing = food.priceCoins - currentCoins;
        toast.error(
          `Bạn cần thêm ${missing.toLocaleString("vi-VN")} xu để mua ${food.name}!`
        );
        return;
      }

      if (student) {
        deductCoins(food.priceCoins);
      }

      addFood(food.id, 1);
      setSelectedFood(null);
      toast.success(`Đã mua ${food.name} và cất vào Túi đồ!`);
    },
    [addFood, currentCoins, deductCoins, student]
  );

  return {
    activeTab,
    setActiveTab,
    displayedPets,
    displayedFoods,
    ownedSet,
    counts,
    currentCoins,
    selectedPet,
    selectedFood,
    handleOpenPetModal,
    handleClosePetModal,
    handleOpenFoodModal,
    handleCloseFoodModal,
    handleConfirmPurchase,
    handleConfirmPurchaseFood,
  };
}
