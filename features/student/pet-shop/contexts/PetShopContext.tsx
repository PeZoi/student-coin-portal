"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import useSWR, { KeyedMutator } from "swr";
import { CACHE_KEYS } from "@/constants";
import { studentPetService } from "@/features/student/pets/services/studentPetService";
import { useUserStore } from "@/stores/useUserStore";
import {
  PetFoodItem,
  PetShopItem,
  PetShopTab,
  StudentPetShopInitialData,
} from "../types";

interface PetShopContextValue {
  shopData: StudentPetShopInitialData;
  mutateShop: KeyedMutator<StudentPetShopInitialData>;
  currentCoins: number;
  activeTab: PetShopTab;
  setActiveTab: (tab: PetShopTab) => void;
  selectedPet: PetShopItem | null;
  selectedFood: PetFoodItem | null;
  isPurchasing: boolean;
  setIsPurchasing: (busy: boolean) => void;
  openPetModal: (pet: PetShopItem) => void;
  closePetModal: () => void;
  openFoodModal: (food: PetFoodItem) => void;
  closeFoodModal: () => void;
}

const PetShopContext = createContext<PetShopContextValue | null>(null);

export function PetShopProvider({
  initialData,
  children,
}: {
  initialData: StudentPetShopInitialData;
  children: React.ReactNode;
}) {
  const storeCoins = useUserStore((state) => state.student?.current_coins);

  const [activeTab, setActiveTab] = useState<PetShopTab>("pets");
  const [selectedPet, setSelectedPet] = useState<PetShopItem | null>(null);
  const [selectedFood, setSelectedFood] = useState<PetFoodItem | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);

  const { data: shopData = initialData, mutate: mutateShop } = useSWR(
    CACHE_KEYS.PETS.STUDENT_SHOP,
    () => studentPetService.getShop(),
    {
      fallbackData: initialData,
      revalidateOnMount: false,
      revalidateIfStale: false,
      revalidateOnFocus: false,
    }
  );

  const currentCoins = storeCoins ?? shopData.currentCoins;

  const openPetModal = useCallback((pet: PetShopItem) => {
    setSelectedPet(pet);
  }, []);

  const closePetModal = useCallback(() => {
    if (isPurchasing) return;
    setSelectedPet(null);
  }, [isPurchasing]);

  const openFoodModal = useCallback((food: PetFoodItem) => {
    setSelectedFood(food);
  }, []);

  const closeFoodModal = useCallback(() => {
    if (isPurchasing) return;
    setSelectedFood(null);
  }, [isPurchasing]);

  return (
    <PetShopContext.Provider
      value={{
        shopData,
        mutateShop,
        currentCoins,
        activeTab,
        setActiveTab,
        selectedPet,
        selectedFood,
        isPurchasing,
        setIsPurchasing,
        openPetModal,
        closePetModal,
        openFoodModal,
        closeFoodModal,
      }}
    >
      {children}
    </PetShopContext.Provider>
  );
}

export function usePetShopContext() {
  const ctx = useContext(PetShopContext);
  if (!ctx) {
    throw new Error(
      "usePetShopContext phải được gọi bên trong PetShopProvider"
    );
  }
  return ctx;
}
