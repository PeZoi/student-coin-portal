"use client";

import { useMemo } from "react";
import { usePetShopContext } from "../contexts/PetShopContext";

/**
 * Micro-hook quản lý danh mục hiển thị & sắp xếp trong Cửa hàng thú cưng
 * - Tự động xếp thú cưng chưa sở hữu lên trước (giá tăng dần), thú đã mua xuống cuối
 */
export function usePetShopCatalog() {
  const { shopData } = usePetShopContext();

  const ownedSet = useMemo(
    () => new Set(shopData.ownedPetIds),
    [shopData.ownedPetIds]
  );

  const displayedPets = useMemo(() => {
    return [...shopData.pets].sort((a, b) => {
      const aOwned = ownedSet.has(a.id) ? 1 : 0;
      const bOwned = ownedSet.has(b.id) ? 1 : 0;
      if (aOwned !== bOwned) return aOwned - bOwned;
      return a.priceCoins - b.priceCoins;
    });
  }, [ownedSet, shopData.pets]);

  const displayedFoods = useMemo(() => {
    return [...shopData.foods].sort((a, b) => a.priceCoins - b.priceCoins);
  }, [shopData.foods]);

  const counts = useMemo(
    () => ({
      total: shopData.pets.length,
      owned: shopData.ownedPetIds.length,
      foodsCount: shopData.foods.length,
    }),
    [shopData.foods.length, shopData.ownedPetIds.length, shopData.pets.length]
  );

  return {
    displayedPets,
    displayedFoods,
    ownedSet,
    counts,
  };
}
