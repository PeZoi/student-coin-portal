"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useState,
} from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { UserRole } from "@/constants/auth";
import { useUserStore } from "@/stores/useUserStore";
import { petManagementService } from "../services/petManagementService";
import {
  ManagedFoodItem,
  ManagedPetItem,
  PetManagementInitialData,
  PetManagementStats,
  PetManagementTab,
} from "../types";

export interface PetModalState {
  isOpen: boolean;
  editingPet: ManagedPetItem | null;
}

export interface FoodModalState {
  isOpen: boolean;
  editingFood: ManagedFoodItem | null;
}

const ADMIN_ONLY_MESSAGE =
  "Chỉ Quản trị viên (Admin) mới có quyền thêm, chỉnh sửa hoặc thay đổi cấu hình.";

interface PetManagementContextValue {
  initialData: PetManagementInitialData;
  isAdmin: boolean;
  activeTab: PetManagementTab;
  setActiveTab: (tab: PetManagementTab) => void;
  stats: PetManagementStats;
  mutateStats: () => Promise<PetManagementStats | undefined>;
  petModalState: PetModalState;
  openCreatePetModal: () => void;
  openEditPetModal: (pet: ManagedPetItem) => void;
  closePetModal: () => void;
  foodModalState: FoodModalState;
  openCreateFoodModal: () => void;
  openEditFoodModal: (food: ManagedFoodItem) => void;
  closeFoodModal: () => void;
}

const PetManagementContext = createContext<PetManagementContextValue | null>(
  null
);

export function PetManagementProvider({
  initialData,
  children,
}: {
  initialData: PetManagementInitialData;
  children: React.ReactNode;
}) {
  const currentRole = useUserStore((state) => state.student?.role);
  const isAdmin =
    currentRole === UserRole.ADMIN ||
    currentRole === UserRole.SUPER_TEACHER;

  const [activeTab, setActiveTab] = useState<PetManagementTab>("pets");

  const [petModalState, setPetModalState] = useState<PetModalState>({
    isOpen: false,
    editingPet: null,
  });
  const [foodModalState, setFoodModalState] = useState<FoodModalState>({
    isOpen: false,
    editingFood: null,
  });

  const { data: stats = initialData.stats, mutate: mutateStats } = useSWR(
    CACHE_KEYS.PETS.TEACHER_STATS,
    () => petManagementService.getStats(),
    {
      fallbackData: initialData.stats,
      revalidateOnMount: false,
      revalidateIfStale: false,
      revalidateOnFocus: false,
    }
  );

  const openCreatePetModal = useCallback(() => {
    if (!isAdmin) {
      toast.error(ADMIN_ONLY_MESSAGE);
      return;
    }
    setPetModalState({ isOpen: true, editingPet: null });
  }, [isAdmin]);

  const openEditPetModal = useCallback(
    (pet: ManagedPetItem) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }
      setPetModalState({ isOpen: true, editingPet: pet });
    },
    [isAdmin]
  );

  const closePetModal = useCallback(() => {
    setPetModalState({ isOpen: false, editingPet: null });
  }, []);

  const openCreateFoodModal = useCallback(() => {
    if (!isAdmin) {
      toast.error(ADMIN_ONLY_MESSAGE);
      return;
    }
    setFoodModalState({ isOpen: true, editingFood: null });
  }, [isAdmin]);

  const openEditFoodModal = useCallback(
    (food: ManagedFoodItem) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }
      setFoodModalState({ isOpen: true, editingFood: food });
    },
    [isAdmin]
  );

  const closeFoodModal = useCallback(() => {
    setFoodModalState({ isOpen: false, editingFood: null });
  }, []);

  return (
    <PetManagementContext.Provider
      value={{
        initialData,
        isAdmin,
        activeTab,
        setActiveTab,
        stats,
        mutateStats,
        petModalState,
        openCreatePetModal,
        openEditPetModal,
        closePetModal,
        foodModalState,
        openCreateFoodModal,
        openEditFoodModal,
        closeFoodModal,
      }}
    >
      {children}
    </PetManagementContext.Provider>
  );
}

export function usePetManagementContext() {
  const ctx = useContext(PetManagementContext);
  if (!ctx) {
    throw new Error(
      "usePetManagementContext phải được gọi bên trong PetManagementProvider"
    );
  }
  return ctx;
}
