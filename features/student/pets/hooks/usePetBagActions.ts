"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { studentFeedback } from "@/features/student/feedback/stores/useStudentFeedbackStore";
import { useSWRConfig } from "swr";
import { CACHE_KEYS, getPetSpriteUrl } from "@/constants";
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
        studentFeedback.info({
          title: "Bạn này đang ra trận rồi",
          message: `${target.currentEvolution.name} đang đồng hành cùng con rồi nhé.`,
        });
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
        studentFeedback.success({
          title: "Sẵn sàng xuất trận!",
          message: `${target.currentEvolution.name} đã ra trận cùng con rồi.`,
          confirmLabel: "Xong rồi",
        });
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        studentFeedback.error({
          title: "Chưa đổi thú cưng được",
          message:
            err.message || "Mạng đang hơi trục trặc. Con thử lại sau một chút nhé.",
        });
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
          const ownedPet = bagData.ownedPets.find(
            (item) => item.petId === petId
          );
          const prevEvo = ownedPet?.pet.evolutions.find(
            (e) => e.stage === res.previous_stage
          );
          const newEvo = ownedPet?.pet.evolutions.find(
            (e) => e.stage === res.new_stage
          );

          studentFeedback.success({
            title: "Thú cưng tiến hóa rồi!",
            message: `${res.previous_name} đã lên Cấp ${res.new_stage} và biến thành ${res.new_name} rồi con ơi!`,
            evolution:
              prevEvo && newEvo
                ? {
                    previousSpriteUrl: getPetSpriteUrl(prevEvo.spriteId),
                    previousName: res.previous_name,
                    previousStage: res.previous_stage,
                    newSpriteUrl: getPetSpriteUrl(newEvo.spriteId),
                    newName: res.new_name,
                    newStage: res.new_stage,
                  }
                : undefined,
            confirmLabel: "Tuyệt quá",
          });
        }
        router.refresh();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        studentFeedback.error({
          title: "Chưa cho ăn được rồi",
          message:
            err.message || "Mạng đang hơi trục trặc. Con thử lại sau một chút nhé.",
        });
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
