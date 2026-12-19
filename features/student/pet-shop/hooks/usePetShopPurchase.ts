"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { studentFeedback } from "@/features/student/feedback/stores/useStudentFeedbackStore";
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
        studentFeedback.info({
          title: "Con đã có bạn này rồi",
          message: `Con đã có ${pet.name} trong Túi Thú Cưng rồi nhé.`,
        });
        return;
      }

      if (currentCoins < pet.priceCoins) {
        const missing = pet.priceCoins - currentCoins;
        studentFeedback.warning({
          title: "Chưa đủ xu rồi",
          message: `Con cần thêm ${missing.toLocaleString("vi-VN")} xu nữa để đón ${pet.name} về đội nhé.`,
        });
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
        studentFeedback.error({
          title: "Chưa đón được thú cưng",
          message:
            err.message || "Mạng đang hơi trục trặc. Con thử lại một chút nhé.",
        });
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
        studentFeedback.warning({
          title: "Chưa đủ xu rồi",
          message: `Con cần thêm ${missing.toLocaleString("vi-VN")} xu nữa để mua ${safeQuantity} ${food.name} nhé.`,
        });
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
        studentFeedback.success({
          title: "Mua đồ ăn xong rồi!",
          message: `Mình đã cất ${safeQuantity} ${food.name} vào Túi đồ rồi. Con vào cho thú cưng ăn nhé!`,
          confirmLabel: "Xong rồi",
        });
      } catch (error: unknown) {
        setIsPurchasing(false);
        const err = error instanceof Error ? error : new Error(String(error));
        studentFeedback.error({
          title: "Chưa mua được đồ ăn",
          message:
            err.message || "Mạng đang hơi trục trặc. Con thử lại một chút nhé.",
        });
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
