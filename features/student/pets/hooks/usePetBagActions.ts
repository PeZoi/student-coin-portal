"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys } from "@/lib/cache/swrCache";
import { usePetBagContext } from "../contexts/PetBagContext";
import { studentPetService } from "../services/studentPetService";
import { usePetBagData } from "./usePetBagData";

/**
 * Micro-hook xử lý các hành động trong Túi đồ: Xuất trận & Cho ăn (API + RPC)
 */
export function usePetBagActions() {
  const router = useRouter();
  const { mutate: globalMutate } = useSWRConfig();
  const {
    bagData,
    mutateBag,
    selectedFoodId,
    isBusy,
    setIsBusy,
    setLastFeedFeedback,
    closeFoodModal,
  } = usePetBagContext();

  const { resolvedPets } = usePetBagData();

  const handleDeployPet = useCallback(
    async (petId: string) => {
      if (isBusy) return;

      const target = resolvedPets.find((item) => item.pet.id === petId);
      if (!target) return;

      if (target.isActive) {
        toast.info(`${target.currentEvolution.name} đang xuất trận rồi!`);
        return;
      }

      setIsBusy(true);
      try {
        await studentPetService.deployPet(petId);
        await mutateBag(
          (prev) => {
            const base = prev ?? bagData;
            return {
              ...base,
              ownedPets: base.ownedPets.map((item) => ({
                ...item,
                isActive: item.petId === petId,
              })),
            };
          },
          { revalidate: false }
        );
        void invalidateSwrKeys(globalMutate, [CACHE_KEYS.PETS.STUDENT_SHOP]);
        router.refresh();
        toast.success(`${target.currentEvolution.name} đã sẵn sàng xuất trận!`);
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      } finally {
        setIsBusy(false);
      }
    },
    [bagData, globalMutate, isBusy, mutateBag, resolvedPets, router, setIsBusy]
  );

  const handleFeedPet = useCallback(
    async (petId: string, foodId: string) => {
      if (isBusy) return;

      const foodEntry = bagData.foods.find((item) => item.food.id === foodId);
      const qtyBefore = foodEntry?.quantity ?? 0;

      setIsBusy(true);
      try {
        const res = await studentPetService.feedPet(petId, foodId);

        await mutateBag(
          (prev) => {
            const base = prev ?? bagData;
            return {
              ...base,
              ownedPets: base.ownedPets.map((item) =>
                item.petId === petId
                  ? {
                      ...item,
                      currentStage: res.new_stage,
                      lastSeenStage: res.new_stage,
                      totalExp: res.total_exp,
                    }
                  : item
              ),
              foods: base.foods
                .map((f) =>
                  f.food.id === foodId
                    ? { ...f, quantity: res.remaining_food_qty }
                    : f
                )
                .filter((f) => f.quantity > 0),
            };
          },
          { revalidate: false }
        );

        setLastFeedFeedback({
          id: Date.now(),
          petId,
          expGained: res.exp_gained,
          evolved: res.evolved,
          newStage: res.new_stage,
          newName: res.new_name,
        });

        // Nếu đang mở QuickFeedPetModal mà vừa dùng hết món đó thì tự đóng modal
        if (selectedFoodId === foodId && qtyBefore <= 1) {
          closeFoodModal();
        }

        if (res.evolved) {
          toast.success(
            `Tuyệt vời! ${res.previous_name} đã tiến hóa lên Cấp ${res.new_stage}: ${res.new_name}!`
          );
        } else {
          toast.success(
            `${res.new_name} đã thưởng thức ngon lành (+${res.exp_gained} EXP)!`
          );
        }
        router.refresh();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      } finally {
        setIsBusy(false);
      }
    },
    [
      bagData,
      closeFoodModal,
      isBusy,
      mutateBag,
      router,
      selectedFoodId,
      setIsBusy,
      setLastFeedFeedback,
    ]
  );

  return {
    isBusy,
    handleDeployPet,
    handleFeedPet,
  };
}
