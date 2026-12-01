"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import { studentPetService } from "@/features/student/pets/services/studentPetService";
import { useUserStore } from "@/stores/useUserStore";
import { usePetShopContext } from "../contexts/PetShopContext";
import { PetFoodItem, PetShopItem } from "../types";

/**
 * Micro-hook xử lý nghiệp vụ mua Thú cưng và Thực phẩm bổ sung (API + RPC ACID)
 */
export function usePetShopPurchase() {
  const router = useRouter();
  const { mutate: globalMutate } = useSWRConfig();
  const setStudent = useUserStore((state) => state.setStudent);
  const {
    shopData,
    mutateShop,
    currentCoins,
    isPurchasing,
    setIsPurchasing,
    closePetModal,
    closeFoodModal,
    setPurchasedPetSuccess,
  } = usePetShopContext();

  const handleConfirmPurchasePet = useCallback(
    async (pet: PetShopItem) => {
      if (isPurchasing) return;

      if (shopData.ownedPetIds.includes(pet.id)) {
        toast.info(`Bạn đã sở hữu ${pet.name} rồi!`);
        return;
      }

      if (currentCoins < pet.priceCoins) {
        const missing = pet.priceCoins - currentCoins;
        toast.error(
          `Bé cần thêm ${missing.toLocaleString("vi-VN")} xu để đón ${pet.name} về đội!`
        );
        return;
      }

      setIsPurchasing(true);
      try {
        const res = await studentPetService.buyPet(pet.id);
        setStudent({ current_coins: res.current_coins });

        await mutateShop(
          (prev) => {
            const base = prev ?? shopData;
            return {
              ...base,
              ownedPetIds: base.ownedPetIds.includes(pet.id)
                ? base.ownedPetIds
                : [...base.ownedPetIds, pet.id],
              currentCoins: res.current_coins,
            };
          },
          { revalidate: false }
        );
        void invalidateSwrKeys(globalMutate, [
          CACHE_KEYS.PETS.STUDENT_BAG,
          CACHE_KEYS.PETS.TEACHER_STATS,
          CACHE_KEYS.PETS.TEACHER_PETS,
          matchKeyPrefix(CACHE_KEYS.PETS.TEACHER_ORDERS_PREFIX),
          matchKeyPrefix(CACHE_KEYS.STUDENTS.TRANSACTIONS_PREFIX),
          CACHE_KEYS.STUDENTS.MANAGE_ALL,
          matchKeyPrefix(CACHE_KEYS.ROSTER.STUDENTS_PREFIX),
        ]);
        router.refresh();

        setIsPurchasing(false);
        closePetModal(true);
        setPurchasedPetSuccess({ pet, isActive: res.is_active });
      } catch (error: unknown) {
        setIsPurchasing(false);
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      }
    },
    [
      closePetModal,
      currentCoins,
      globalMutate,
      isPurchasing,
      mutateShop,
      router,
      setIsPurchasing,
      setPurchasedPetSuccess,
      setStudent,
      shopData,
    ]
  );

  const handleConfirmPurchaseFood = useCallback(
    async (food: PetFoodItem, quantity: number = 1) => {
      if (isPurchasing) return;

      const safeQuantity = Math.max(1, Math.min(99, Math.trunc(quantity) || 1));
      const totalCost = food.priceCoins * safeQuantity;

      if (currentCoins < totalCost) {
        const missing = totalCost - currentCoins;
        toast.error(
          `Bé cần thêm ${missing.toLocaleString("vi-VN")} xu để mua ${safeQuantity} ${food.name}!`
        );
        return;
      }

      setIsPurchasing(true);
      try {
        const res = await studentPetService.buyFood(food.id, safeQuantity);
        setStudent({ current_coins: res.current_coins });

        await mutateShop(
          (prev) => {
            const base = prev ?? shopData;
            return {
              ...base,
              currentCoins: res.current_coins,
            };
          },
          { revalidate: false }
        );
        void invalidateSwrKeys(globalMutate, [
          CACHE_KEYS.PETS.STUDENT_BAG,
          CACHE_KEYS.PETS.TEACHER_STATS,
          CACHE_KEYS.PETS.TEACHER_FOODS,
          matchKeyPrefix(CACHE_KEYS.PETS.TEACHER_ORDERS_PREFIX),
          matchKeyPrefix(CACHE_KEYS.STUDENTS.TRANSACTIONS_PREFIX),
          CACHE_KEYS.STUDENTS.MANAGE_ALL,
          matchKeyPrefix(CACHE_KEYS.ROSTER.STUDENTS_PREFIX),
        ]);
        router.refresh();

        setIsPurchasing(false);
        closeFoodModal(true);
        toast.success(
          `Đã mua ${safeQuantity} ${food.name} và cất vào Túi đồ!`
        );
      } catch (error: unknown) {
        setIsPurchasing(false);
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      }
    },
    [
      closeFoodModal,
      currentCoins,
      globalMutate,
      isPurchasing,
      mutateShop,
      router,
      setIsPurchasing,
      setStudent,
      shopData,
    ]
  );

  return {
    isPurchasing,
    handleConfirmPurchasePet,
    handleConfirmPurchaseFood,
  };
}
