"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { MOCK_PET_FOOD_ITEMS } from "@/features/student/pet-shop/data/mockFoodData";
import { MOCK_PET_SHOP_ITEMS } from "@/features/student/pet-shop/data/mockPetsData";
import {
  getExpToNextStage,
  usePetInventoryStore,
} from "@/stores/usePetInventoryStore";
import {
  FeedFeedbackState,
  PetBagTab,
  ResolvedInventoryFood,
  ResolvedOwnedPet,
} from "../types";

/**
 * Custom Hook quản lý giao diện Túi đồ (Thú cưng & Thực phẩm bổ sung)
 * - Đọc dữ liệu sở hữu từ usePetInventoryStore
 * - Mỗi lần lên cấp tương ứng với một lần tiến hóa
 * - Hỗ trợ chọn thú cưng xuất trận
 */
export function usePetBag() {
  const { ownedPets, foodInventory, activePetId, setActivePet, feedPet } =
    usePetInventoryStore();

  const [activeTab, setActiveTab] = useState<PetBagTab>("pets");
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [selectedFoodId, setSelectedFoodId] = useState<string | null>(null);
  const [lastFeedFeedback, setLastFeedFeedback] =
    useState<FeedFeedbackState | null>(null);

  const resolvedPets = useMemo<ResolvedOwnedPet[]>(() => {
    const items: ResolvedOwnedPet[] = [];

    for (const owned of ownedPets) {
      const petDef = MOCK_PET_SHOP_ITEMS.find((p) => p.id === owned.petId);
      if (!petDef) continue;

      const currentEvolution =
        petDef.evolutions.find((e) => e.stage === owned.stage) ??
        petDef.evolutions[0];

      const expToNextStage = getExpToNextStage(
        owned.stage,
        petDef.evolutionStages
      );
      const isMaxStage = expToNextStage === null;
      const expPercent = isMaxStage
        ? 100
        : Math.min(100, Math.round((owned.currentExp / expToNextStage) * 100));

      items.push({
        owned,
        pet: petDef,
        currentEvolution,
        expToNextStage,
        expPercent,
        isMaxStage,
        isActive: owned.petId === activePetId,
      });
    }

    // Ưu tiên thú cưng đang xuất trận lên đầu, sau đó sắp theo cấp tiến hóa và EXP giảm dần
    return items.sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      if (b.owned.stage !== a.owned.stage) {
        return b.owned.stage - a.owned.stage;
      }
      return b.owned.currentExp - a.owned.currentExp;
    });
  }, [activePetId, ownedPets]);

  const resolvedFoods = useMemo<ResolvedInventoryFood[]>(() => {
    const items: ResolvedInventoryFood[] = [];

    for (const food of MOCK_PET_FOOD_ITEMS) {
      const quantity = foodInventory[food.id] ?? 0;
      if (quantity > 0) {
        items.push({ food, quantity });
      }
    }

    return items.sort((a, b) => a.food.expGain - b.food.expGain);
  }, [foodInventory]);

  const totalFoodCount = useMemo(
    () => resolvedFoods.reduce((sum, item) => sum + item.quantity, 0),
    [resolvedFoods]
  );

  const selectedPet = useMemo(
    () =>
      selectedPetId
        ? resolvedPets.find((item) => item.owned.petId === selectedPetId) ?? null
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

  const handleOpenPetModal = useCallback((petId: string) => {
    setLastFeedFeedback(null);
    setSelectedPetId(petId);
  }, []);

  const handleClosePetModal = useCallback(() => {
    setSelectedPetId(null);
    setLastFeedFeedback(null);
  }, []);

  const handleOpenFoodModal = useCallback((foodId: string) => {
    setSelectedFoodId(foodId);
  }, []);

  const handleCloseFoodModal = useCallback(() => {
    setSelectedFoodId(null);
  }, []);

  const handleDeployPet = useCallback(
    (petId: string) => {
      const target = resolvedPets.find((item) => item.owned.petId === petId);
      if (!target) return;

      const petName = target.currentEvolution.name;
      if (petId === activePetId) {
        toast.info(`${petName} đang xuất trận rồi!`);
        return;
      }

      setActivePet(petId);
      toast.success(`${petName} đã sẵn sàng xuất trận!`);
    },
    [activePetId, resolvedPets, setActivePet]
  );

  const handleFeedPet = useCallback(
    (petId: string, foodId: string) => {
      const currentQtyBefore = foodInventory[foodId] ?? 0;
      const result = feedPet(petId, foodId);

      if (!result.success) {
        toast.error(result.reason ?? "Không thể cho thú cưng ăn lúc này.");
        return;
      }

      setLastFeedFeedback({
        id: Date.now(),
        petId,
        expGained: result.expGained,
        evolved: result.evolved,
        newStage: result.newStage,
        newName: result.newName,
      });

      // Nếu đang mở QuickFeedPetModal mà vừa ăn hết món đó thì tự động đóng modal
      if (selectedFoodId === foodId && currentQtyBefore <= 1) {
        setSelectedFoodId(null);
      }

      if (result.evolved) {
        toast.success(
          `Tuyệt vời! ${result.previousName} đã tiến hóa lên Cấp ${result.newStage}: ${result.newName}!`
        );
      } else {
        toast.success(
          `${result.newName} đã thưởng thức ngon lành (+${result.expGained} EXP)!`
        );
      }
    },
    [feedPet, foodInventory, selectedFoodId]
  );

  return {
    activeTab,
    setActiveTab,
    resolvedPets,
    resolvedFoods,
    totalFoodCount,
    selectedPet,
    selectedFood,
    lastFeedFeedback,
    handleOpenPetModal,
    handleClosePetModal,
    handleOpenFoodModal,
    handleCloseFoodModal,
    handleDeployPet,
    handleFeedPet,
  };
}
