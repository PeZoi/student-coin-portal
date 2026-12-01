"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { CACHE_KEYS } from "@/constants";
import { studentPetService } from "@/features/student/pets/services/studentPetService";
import { useUserStore } from "@/stores/useUserStore";
import { usePetShopContext } from "../contexts/PetShopContext";
import { PetFoodItem, PetShopItem } from "../types";

/**
 * Micro-hook xử lý nghiệp vụ mua Thú cưng và Thực phẩm bổ sung (API + RPC ACID)
 */
export function usePetShopPurchase() {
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
        void globalMutate(CACHE_KEYS.PETS.STUDENT_BAG);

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
      setIsPurchasing,
      setPurchasedPetSuccess,
      setStudent,
      shopData,
    ]
  );

  const handleConfirmPurchaseFood = useCallback(
    async (food: PetFoodItem) => {
      if (isPurchasing) return;

      if (currentCoins < food.priceCoins) {
        const missing = food.priceCoins - currentCoins;
        toast.error(
          `Bé cần thêm ${missing.toLocaleString("vi-VN")} xu để mua ${food.name}!`
        );
        return;
      }

      setIsPurchasing(true);
      try {
        const res = await studentPetService.buyFood(food.id, 1);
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
        void globalMutate(CACHE_KEYS.PETS.STUDENT_BAG);

        setIsPurchasing(false);
        closeFoodModal(true);
        toast.success(`Đã mua ${food.name} và cất vào Túi đồ!`);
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
