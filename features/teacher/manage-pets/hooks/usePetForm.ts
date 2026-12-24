"use client";

import { FormEvent, useState } from "react";
import { toast } from "sonner";
import {
  DEFAULT_PET_FORM_VALUES,
  DEFAULT_PET_SPRITE_ID,
  extractPetSpriteId,
  PET_ELEMENT_OPTIONS,
} from "@/constants";
import { PET_THEME_STYLES } from "../constants/petUiMeta";
import { lookupPokemonFromPokeApi } from "../services/pokeApiLookupService";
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
  const canReduceToTwoStages =
    !isEditing || !hasOwners || (initialData?.evolutionStages ?? 2) <= 2;
  const canReduceToOneStage =
    !isEditing || !hasOwners || initialData?.evolutionStages === 1;
  const canReduceEvolutionStages = canReduceToTwoStages;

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
  const [lookupQuery, setLookupQuery] = useState("");
  const [isLookingUp, setIsLookingUp] = useState(false);

  const petTheme = PET_THEME_STYLES[element] ?? PET_THEME_STYLES.water;
  const primarySpriteId = evolutions[0]?.spriteId || DEFAULT_PET_SPRITE_ID;

  const setEvolutionStages = (nextStages: PetEvolutionCount) => {
    if (
      isEditing &&
      hasOwners &&
      initialData &&
      nextStages < initialData.evolutionStages
    ) {
      setFormError(
        `Không thể giảm từ Hệ ${initialData.evolutionStages} Level xuống Hệ ${nextStages} Level vì đã có học sinh sở hữu thú cưng này.`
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
    const digitsOnly = extractPetSpriteId(raw);
    setSpriteDrafts((prev) =>
      prev.map((val, idx) => (idx === index ? digitsOnly : val))
    );
    const parsed = Number.parseInt(digitsOnly, 10);
    updateEvolutionStage(index, {
      spriteId: Number.isFinite(parsed) && parsed > 0 ? parsed : 0,
      spriteTier: undefined,
    });
    setFormError(null);
  };

  const resolveEvolutionSpriteTier = (spriteId: number, tier: number) => {
    setEvolutions((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (item.spriteId === spriteId && item.spriteTier !== tier) {
          changed = true;
          return { ...item, spriteTier: tier };
        }
        return item;
      });
      return changed ? next : prev;
    });
  };

  const handleLookupPokemon = async () => {
    const trimmed = lookupQuery.trim();
    if (!trimmed) {
      toast.error("Nhập tên tiếng Anh hoặc ID Pokémon (VD: machop hoặc 66).");
      return;
    }

    setIsLookingUp(true);
    setFormError(null);
    try {
      const result = await lookupPokemonFromPokeApi(trimmed);
      const nextStages: PetEvolutionCount =
        isEditing && hasOwners && initialData && result.evolutionStages < initialData.evolutionStages
          ? initialData.evolutionStages
          : result.evolutionStages;

      setName(result.name);
      setElement(result.element);
      setEvolutionStagesState(nextStages);
      setEvolutions(result.evolutions);
      setSpriteDrafts(result.evolutions.map((evo) => String(evo.spriteId)));

      const elementLabel =
        PET_ELEMENT_OPTIONS.find((opt) => opt.value === result.element)?.label ??
        result.element;
      const chainText = result.evolutions
        .slice(0, result.chainLength)
        .map((e) => e.name)
        .join(" → ");

      if (result.chainLength === 1) {
        toast.success(
          `Đã điền ${result.name} (${elementLabel}) — Hệ 1 Level (dạng gốc).`
        );
      } else {
        toast.success(`Đã điền ${chainText} (${elementLabel})`);
      }
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast.error(err.message);
    } finally {
      setIsLookingUp(false);
    }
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
          spriteTier: evo.spriteTier ?? 0,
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
    canReduceToOneStage,
    canReduceToTwoStages,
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
    resolveEvolutionSpriteTier,
    priceCoins,
    setPriceCoins,
    isActive,
    setIsActive,
    formError,
    setFormError,
    lookupQuery,
    setLookupQuery,
    isLookingUp,
    handleLookupPokemon,
    petTheme,
    primarySpriteId,
    handleSubmit,
  };
}
