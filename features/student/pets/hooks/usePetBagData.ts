"use client";

import { useMemo } from "react";
import { usePetBagContext } from "../contexts/PetBagContext";
import { ResolvedInventoryFood, ResolvedOwnedPet } from "../types";

/**
 * Micro-hook tính toán & derive dữ liệu Túi đồ từ database + cấu hình Level động
 */
export function usePetBagData() {
  const { bagData, selectedPetId, selectedFoodId } = usePetBagContext();

  const resolvedPets = useMemo<ResolvedOwnedPet[]>(() => {
    const list: ResolvedOwnedPet[] = bagData.ownedPets.map((item) => {
      const currentEvolution =
        item.pet.evolutions.find((e) => e.stage === item.currentStage) ??
        item.pet.evolutions[0];

      const isMaxStage = item.currentStage >= item.pet.evolutionStages;

      const configsForSystem = bagData.levelConfigs.filter(
        (c) => c.evolutionStages === item.pet.evolutionStages
      );
      const currentThreshold =
        configsForSystem.find((c) => c.level === item.currentStage)
          ?.requiredExp ?? 0;
      const nextConfig = !isMaxStage
        ? configsForSystem.find((c) => c.level === item.currentStage + 1)
        : undefined;

      if (isMaxStage || !nextConfig) {
        return {
          studentPetId: item.studentPetId,
          pet: item.pet,
          currentStage: item.currentStage,
          totalExp: item.totalExp,
          isActive: item.isActive,
          currentEvolution,
          currentStageExp: item.totalExp,
          expNeededForNextStage: null,
          expRemainingToNextStage: 0,
          expPercent: 100,
          isMaxStage: true,
        };
      }

      const expNeededForNextStage = Math.max(
        1,
        nextConfig.requiredExp - currentThreshold
      );
      const currentStageExp = Math.max(0, item.totalExp - currentThreshold);
      const expRemainingToNextStage = Math.max(
        0,
        nextConfig.requiredExp - item.totalExp
      );
      const expPercent = Math.min(
        100,
        Math.max(0, Math.round((currentStageExp / expNeededForNextStage) * 100))
      );

      return {
        studentPetId: item.studentPetId,
        pet: item.pet,
        currentStage: item.currentStage,
        totalExp: item.totalExp,
        isActive: item.isActive,
        currentEvolution,
        currentStageExp,
        expNeededForNextStage,
        expRemainingToNextStage,
        expPercent,
        isMaxStage: false,
      };
    });

    // Ưu tiên thú cưng đang xuất trận lên đầu, sau đó theo cấp & tổng EXP giảm dần
    return list.sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      if (b.currentStage !== a.currentStage) {
        return b.currentStage - a.currentStage;
      }
      return b.totalExp - a.totalExp;
    });
  }, [bagData.levelConfigs, bagData.ownedPets]);

  const resolvedFoods = useMemo<ResolvedInventoryFood[]>(() => {
    return bagData.foods
      .filter((item) => item.quantity > 0)
      .sort((a, b) => a.food.expGain - b.food.expGain);
  }, [bagData.foods]);

  const totalFoodCount = useMemo(
    () => resolvedFoods.reduce((sum, item) => sum + item.quantity, 0),
    [resolvedFoods]
  );

  const selectedPet = useMemo(
    () =>
      selectedPetId
        ? resolvedPets.find((item) => item.pet.id === selectedPetId) ?? null
        : null,
    [resolvedPets, selectedPetId]
  );

  const selectedFood = useMemo(
    () =>
      selectedFoodId
        ? resolvedFoods.find((item) => item.food.id === selectedFoodId) ?? null
        : null,
    [resolvedFoods, selectedFoodId]
  );

  const activePet = useMemo(
    () => resolvedPets.find((item) => item.isActive) ?? null,
    [resolvedPets]
  );

  const hasTrainableSparePet = useMemo(
    () => resolvedPets.some((item) => !item.isActive && !item.isMaxStage),
    [resolvedPets]
  );

  return {
    resolvedPets,
    resolvedFoods,
    totalFoodCount,
    selectedPet,
    selectedFood,
    activePet,
    isActivePetMaxStage: Boolean(activePet?.isMaxStage),
    hasTrainableSparePet,
    coinToExpRatio: bagData.coinToExpRatio,
  };
}
