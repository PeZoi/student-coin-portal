"use client";

import { FormEvent, useState } from "react";
import { PET_THEME_STYLES } from "../constants/petUiMeta";
import {
  ManagedPetFormInput,
  ManagedPetItem,
  PetEvolutionCount,
  PetEvolutionStage,
} from "../types";

interface UsePetFormParams {
  initialData: ManagedPetItem | null;
  onSubmit: (data: ManagedPetFormInput, editingId?: string) => void;
}

function buildInitialEvolutions(
  initialData: ManagedPetItem | null
): PetEvolutionStage[] {
  const baseId = initialData?.spriteId ?? 25;
  return [
    initialData?.evolutions[0] ?? {
      spriteId: baseId,
      name: initialData?.name ?? "",
      stage: 1,
    },
    initialData?.evolutions[1] ?? {
      spriteId: baseId + 1,
      name: "",
      stage: 2,
    },
    initialData?.evolutions[2] ?? {
      spriteId: baseId + 2,
      name: "",
      stage: 3,
    },
  ];
}

/**
 * Custom Hook quản lý state, các cấp tiến hóa và submit form Thú cưng (Admin)
 */
export function usePetForm({ initialData, onSubmit }: UsePetFormParams) {
  const isEditing = Boolean(initialData);

  const [name, setName] = useState(initialData?.name ?? "");
  const [evolutionStages, setEvolutionStages] = useState<PetEvolutionCount>(
    initialData?.evolutionStages ?? 2
  );
  const [evolutions, setEvolutions] = useState<PetEvolutionStage[]>(() =>
    buildInitialEvolutions(initialData)
  );
  const [priceCoins, setPriceCoins] = useState(initialData?.priceCoins ?? 300);
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);
  const [formError, setFormError] = useState<string | null>(null);

  const petTheme =
    (initialData?.element && PET_THEME_STYLES[initialData.element]) ||
    PET_THEME_STYLES.water;

  const primarySpriteId = evolutions[0]?.spriteId || 25;

  const updateEvolutionStage = (
    index: number,
    patch: Partial<PetEvolutionStage>
  ) => {
    setEvolutions((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError("Vui lòng nhập tên thú cưng.");
      return;
    }

    const activeEvos = evolutions.slice(0, evolutionStages);
    if (activeEvos.some((evo) => !evo.spriteId || evo.spriteId <= 0)) {
      setFormError("Sprite ID của các cấp tiến hóa phải là số dương hợp lệ.");
      return;
    }

    setFormError(null);
    onSubmit(
      {
        spriteId: activeEvos[0].spriteId,
        name: name.trim(),
        priceCoins,
        evolutionStages,
        evolutions: activeEvos.map((evo, idx) => ({
          spriteId: evo.spriteId,
          name:
            evo.name.trim() ||
            (idx === 0 ? name.trim() : `${name.trim()} Lv.${idx + 1}`),
          stage: (idx + 1) as 1 | 2 | 3,
        })),
        isActive,
        element: initialData?.element,
      },
      initialData?.id
    );
  };

  return {
    isEditing,
    name,
    setName,
    evolutionStages,
    setEvolutionStages,
    evolutions,
    updateEvolutionStage,
    priceCoins,
    setPriceCoins,
    isActive,
    setIsActive,
    formError,
    setFormError,
    petTheme,
    primarySpriteId,
    handleSubmit,
  };
}
