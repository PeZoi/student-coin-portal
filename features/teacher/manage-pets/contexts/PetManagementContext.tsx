"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { UserRole } from "@/constants/auth";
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

const MANAGE_ONLY_MESSAGE =
  "Chỉ Quản trị viên (Admin) hoặc Tổ trưởng chuyên môn (Super Teacher) mới có quyền thêm, chỉnh sửa hoặc xóa.";

interface PetManagementContextValue {
  initialData: PetManagementInitialData;
  canManage: boolean;
  activeTab: PetManagementTab;
  setActiveTab: (tab: PetManagementTab) => void;
  stats: PetManagementStats;
  mutateStats: () => Promise<PetManagementStats | undefined>;
  isLevelConfigDirty: boolean;
  setIsLevelConfigDirty: (dirty: boolean) => void;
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
  userRole,
  children,
}: {
  initialData: PetManagementInitialData;
  userRole: string;
  children: React.ReactNode;
}) {
  const canManage =
    userRole === UserRole.ADMIN || userRole === UserRole.SUPER_TEACHER;

  const [activeTab, setActiveTab] = useState<PetManagementTab>("pets");
  const [isLevelConfigDirty, setIsLevelConfigDirty] = useState(false);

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
    if (!canManage) {
      toast.error(MANAGE_ONLY_MESSAGE);
      return;
    }
    setPetModalState({ isOpen: true, editingPet: null });
  }, [canManage]);

  const openEditPetModal = useCallback(
    (pet: ManagedPetItem) => {
      if (!canManage) {
        toast.error(MANAGE_ONLY_MESSAGE);
        return;
      }
      setPetModalState({ isOpen: true, editingPet: pet });
    },
    [canManage]
  );

  const closePetModal = useCallback(() => {
    setPetModalState({ isOpen: false, editingPet: null });
  }, []);

  const openCreateFoodModal = useCallback(() => {
    if (!canManage) {
      toast.error(MANAGE_ONLY_MESSAGE);
      return;
    }
    setFoodModalState({ isOpen: true, editingFood: null });
  }, [canManage]);

  const openEditFoodModal = useCallback(
    (food: ManagedFoodItem) => {
      if (!canManage) {
        toast.error(MANAGE_ONLY_MESSAGE);
        return;
      }
      setFoodModalState({ isOpen: true, editingFood: food });
    },
    [canManage]
  );

  const closeFoodModal = useCallback(() => {
    setFoodModalState({ isOpen: false, editingFood: null });
  }, []);

  const contextValue = useMemo<PetManagementContextValue>(
    () => ({
      initialData,
      canManage,
      activeTab,
      setActiveTab,
      stats,
      mutateStats,
      isLevelConfigDirty,
      setIsLevelConfigDirty,
      petModalState,
      openCreatePetModal,
      openEditPetModal,
      closePetModal,
      foodModalState,
      openCreateFoodModal,
      openEditFoodModal,
      closeFoodModal,
    }),
    [
      initialData,
      canManage,
      activeTab,
      stats,
      mutateStats,
      isLevelConfigDirty,
      petModalState,
      openCreatePetModal,
      openEditPetModal,
      closePetModal,
      foodModalState,
      openCreateFoodModal,
      openEditFoodModal,
      closeFoodModal,
    ]
  );

  return (
    <PetManagementContext.Provider value={contextValue}>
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
