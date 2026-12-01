"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import useSWR, { KeyedMutator } from "swr";
import { CACHE_KEYS } from "@/constants";
import { studentPetService } from "../services/studentPetService";
import {
  FeedFeedbackState,
  PetBagTab,
  StudentPetBagInitialData,
} from "../types";

interface PetBagContextValue {
  bagData: StudentPetBagInitialData;
  mutateBag: KeyedMutator<StudentPetBagInitialData>;
  activeTab: PetBagTab;
  setActiveTab: (tab: PetBagTab) => void;
  selectedPetId: string | null;
  selectedFoodId: string | null;
  lastFeedFeedback: FeedFeedbackState | null;
  setLastFeedFeedback: (feedback: FeedFeedbackState | null) => void;
  isBusy: boolean;
  setIsBusy: (busy: boolean) => void;
  openPetModal: (petId: string) => void;
  closePetModal: () => void;
  openFoodModal: (foodId: string) => void;
  closeFoodModal: () => void;
}

const PetBagContext = createContext<PetBagContextValue | null>(null);

export function PetBagProvider({
  initialData,
  children,
}: {
  initialData: StudentPetBagInitialData;
  children: React.ReactNode;
}) {
  const [activeTab, setActiveTab] = useState<PetBagTab>("pets");
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [selectedFoodId, setSelectedFoodId] = useState<string | null>(null);
  const [lastFeedFeedback, setLastFeedFeedback] =
    useState<FeedFeedbackState | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const { data: bagData = initialData, mutate: mutateBag } = useSWR(
    CACHE_KEYS.PETS.STUDENT_BAG,
    () => studentPetService.getBag(),
    {
      fallbackData: initialData,
      revalidateOnMount: false,
      revalidateIfStale: false,
      revalidateOnFocus: false,
    }
  );

  const openPetModal = useCallback((petId: string) => {
    setLastFeedFeedback(null);
    setSelectedPetId(petId);
  }, []);

  const closePetModal = useCallback(() => {
    if (isBusy) return;
    setSelectedPetId(null);
    setLastFeedFeedback(null);
  }, [isBusy]);

  const openFoodModal = useCallback((foodId: string) => {
    setSelectedFoodId(foodId);
  }, []);

  const closeFoodModal = useCallback(() => {
    if (isBusy) return;
    setSelectedFoodId(null);
  }, [isBusy]);

  return (
    <PetBagContext.Provider
      value={{
        bagData,
        mutateBag,
        activeTab,
        setActiveTab,
        selectedPetId,
        selectedFoodId,
        lastFeedFeedback,
        setLastFeedFeedback,
        isBusy,
        setIsBusy,
        openPetModal,
        closePetModal,
        openFoodModal,
        closeFoodModal,
      }}
    >
      {children}
    </PetBagContext.Provider>
  );
}

export function usePetBagContext() {
  const ctx = useContext(PetBagContext);
  if (!ctx) {
    throw new Error("usePetBagContext phải được gọi bên trong PetBagProvider");
  }
  return ctx;
}
