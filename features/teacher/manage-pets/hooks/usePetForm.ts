"use client";

import { FormEvent, useState } from "react";
import {
  DEFAULT_PET_FORM_VALUES,
  DEFAULT_PET_SPRITE_ID,
} from "@/constants";
import { PET_THEME_STYLES } from "../constants/petUiMeta";
import {
  ManagedPetFormInput,
  ManagedPetItem,
  PetElement,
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
  const baseId = initialData?.spriteId ?? DEFAULT_PET_SPRITE_ID;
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
 * Custom Hook quản lý state, nguyên tố, các cấp tiến hóa và submit form Thú cưng
 */
export function usePetForm({ initialData, onSubmit }: UsePetFormParams) {
  const isEditing = Boolean(initialData);
  const hasOwners = (initialData?.ownersCount ?? 0) > 0;
  const canReduceEvolutionStages =
    !isEditing || !hasOwners || initialData?.evolutionStages === 2;

  const [name, setName] = useState(initialData?.name ?? "");
  const [element, setElement] = useState<PetElement>(
    initialData?.element ?? DEFAULT_PET_FORM_VALUES.element
  );
  const [evolutionStages, setEvolutionStagesState] = useState<PetEvolutionCount>(
    initialData?.evolutionStages ?? DEFAULT_PET_FORM_VALUES.evolutionStages
  );
  const [evolutions, setEvolutions] = useState<PetEvolutionStage[]>(() =>
    buildInitialEvolutions(initialData)
  );
  const [spriteDrafts, setSpriteDrafts] = useState<string[]>(() =>
    buildInitialEvolutions(initialData).map((evo) => String(evo.spriteId))
  );
  const [priceCoins, setPriceCoins] = useState(
    initialData?.priceCoins ?? DEFAULT_PET_FORM_VALUES.priceCoins
  );
  const [isActive, setIsActive] = useState(
    initialData?.isActive ?? DEFAULT_PET_FORM_VALUES.isActive
  );
  const [formError, setFormError] = useState<string | null>(null);

  const petTheme = PET_THEME_STYLES[element] ?? PET_THEME_STYLES.water;
  const primarySpriteId = evolutions[0]?.spriteId || DEFAULT_PET_SPRITE_ID;

  const setEvolutionStages = (nextStages: PetEvolutionCount) => {
    if (
      isEditing &&
      hasOwners &&
      initialData?.evolutionStages === 3 &&
      nextStages === 2
    ) {
      setFormError(
        "Không thể giảm từ Hệ 3 Level xuống Hệ 2 Level vì đã có học sinh sở hữu thú cưng này."
      );
      return;
    }
    setFormError(null);
    setEvolutionStagesState(nextStages);
  };

  const updateEvolutionStage = (
    index: number,
    patch: Partial<PetEvolutionStage>
  ) => {
    setEvolutions((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const updateSpriteDraft = (index: number, raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "");
    setSpriteDrafts((prev) =>
      prev.map((val, idx) => (idx === index ? digitsOnly : val))
    );
    const parsed = Number.parseInt(digitsOnly, 10);
    updateEvolutionStage(index, {
      spriteId: Number.isFinite(parsed) && parsed > 0 ? parsed : 0,
    });
    setFormError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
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
        name: trimmedName,
        element,
        priceCoins,
        evolutionStages,
        evolutions: activeEvos.map((evo, idx) => ({
          spriteId: evo.spriteId,
          name:
            evo.name.trim() ||
            (idx === 0 ? trimmedName : `${trimmedName} Lv.${idx + 1}`),
          stage: (idx + 1) as 1 | 2 | 3,
        })),
        isActive,
      },
      initialData?.id
    );
  };

  return {
    isEditing,
    hasOwners,
    canReduceEvolutionStages,
    name,
    setName,
    element,
    setElement,
    evolutionStages,
    setEvolutionStages,
    evolutions,
    spriteDrafts,
    updateEvolutionStage,
    updateSpriteDraft,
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
