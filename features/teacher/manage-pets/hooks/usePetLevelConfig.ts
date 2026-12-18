"use client";

import { useCallback, useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys } from "@/lib/cache/swrCache";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { petManagementService } from "../services/petManagementService";
import {
  LevelConfigErrors,
  LevelStageConfig,
  PetLevelConfigPayload,
} from "../types";

export function usePetLevelConfig() {
  const { mutate: globalMutate } = useSWRConfig();
  const { initialData, canManage, setIsLevelConfigDirty } =
    usePetManagementContext();

  const { data: savedPayload = initialData.levelConfigData, mutate } = useSWR(
    CACHE_KEYS.PETS.TEACHER_LEVEL_CONFIG,
    () => petManagementService.getLevelConfig(),
    {
      fallbackData: initialData.levelConfigData,
      revalidateOnMount: false,
      revalidateIfStale: false,
      revalidateOnFocus: false,
    }
  );

  const [draftOverride, setDraftOverride] =
    useState<PetLevelConfigPayload | null>(null);
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  const activePayload = draftOverride ?? savedPayload;

  const isDirty = useMemo(
    () =>
      draftOverride !== null &&
      JSON.stringify(draftOverride) !== JSON.stringify(savedPayload),
    [draftOverride, savedPayload]
  );

  const levelConfigErrors = useMemo<LevelConfigErrors>(() => {
    const errors: LevelConfigErrors = {};
    const { levelConfig, petSetting } = activePayload;

    const twoLv2 = levelConfig.twoLevel.stages[1]?.requiredExp ?? 0;
    if (twoLv2 <= 0) {
      errors.twoLevel = "Mốc EXP lên Cấp 2 của hệ 2 Level phải lớn hơn 0.";
    }

    const threeLv2 = levelConfig.threeLevel.stages[1]?.requiredExp ?? 0;
    const threeLv3 = levelConfig.threeLevel.stages[2]?.requiredExp ?? 0;
    if (threeLv2 <= 0) {
      errors.threeLevel = "Mốc EXP lên Cấp 2 của hệ 3 Level phải lớn hơn 0.";
    } else if (threeLv3 <= threeLv2) {
      errors.threeLevel =
        "Mốc EXP lên Cấp 3 phải lớn hơn mốc EXP của Cấp 2.";
    }

    if (
      !Number.isFinite(petSetting.coin_to_exp_ratio) ||
      petSetting.coin_to_exp_ratio < 0 ||
      petSetting.coin_to_exp_ratio > 10
    ) {
      errors.ratio = "Tỷ lệ quy đổi Xu → EXP phải nằm trong khoảng 0 đến 10.";
    }

    return errors;
  }, [activePayload]);

  const updateDraft = useCallback(
    (updater: (base: PetLevelConfigPayload) => PetLevelConfigPayload) => {
      setDraftOverride((prev) => {
        const next = updater(prev ?? savedPayload);
        setIsLevelConfigDirty(
          JSON.stringify(next) !== JSON.stringify(savedPayload)
        );
        return next;
      });
    },
    [savedPayload, setIsLevelConfigDirty]
  );

  const updateLevelStage = useCallback(
    <K extends keyof LevelStageConfig>(
      system: "twoLevel" | "threeLevel",
      stageIndex: number,
      field: K,
      value: LevelStageConfig[K]
    ) => {
      updateDraft((base) => {
        const targetRule = base.levelConfig[system];
        const nextStages = targetRule.stages.map((stage, idx) => {
          if (idx !== stageIndex) return stage;
          if (idx === 0 && field === "requiredExp") {
            return { ...stage, requiredExp: 0 };
          }
          return { ...stage, [field]: value };
        });

        return {
          ...base,
          levelConfig: {
            ...base.levelConfig,
            [system]: {
              ...targetRule,
              stages: nextStages,
            },
          },
        };
      });
    },
    [updateDraft]
  );

  const updateCoinToExpRatio = useCallback(
    (ratio: number) => {
      const safeRatio = Number.isFinite(ratio)
        ? Math.max(0, Math.min(10, ratio))
        : 0;
      updateDraft((base) => ({
        ...base,
        petSetting: {
          ...base.petSetting,
          coin_to_exp_ratio: safeRatio,
        },
      }));
    },
    [updateDraft]
  );

  const toggleStarterPetGacha = useCallback(() => {
    updateDraft((base) => ({
      ...base,
      petSetting: {
        ...base.petSetting,
        enable_starter_pet_gacha: !base.petSetting.enable_starter_pet_gacha,
      },
    }));
  }, [updateDraft]);

  const handleResetLevelConfig = useCallback(() => {
    setDraftOverride(null);
    setIsLevelConfigDirty(false);
    toast.info("Đã khôi phục cấu hình Level về phiên bản đã lưu.");
  }, [setIsLevelConfigDirty]);

  const handleSaveLevelConfig = useCallback(async () => {
    if (!canManage) {
      toast.error(
        "Chỉ Quản trị viên (Admin) hoặc Tổ trưởng chuyên môn mới có quyền lưu cấu hình."
      );
      return;
    }

    if (
      levelConfigErrors.twoLevel ||
      levelConfigErrors.threeLevel ||
      levelConfigErrors.ratio
    ) {
      toast.error(
        levelConfigErrors.twoLevel ||
          levelConfigErrors.threeLevel ||
          levelConfigErrors.ratio ||
          "Cấu hình Level chưa hợp lệ."
      );
      return;
    }

    setIsSavingConfig(true);
    try {
      await petManagementService.saveLevelConfig(activePayload);
      await mutate(activePayload, { revalidate: false });
      setDraftOverride(null);
      setIsLevelConfigDirty(false);
      void invalidateSwrKeys(globalMutate, [
        CACHE_KEYS.PETS.STUDENT_SHOP,
        CACHE_KEYS.PETS.STUDENT_BAG,
      ]);
      toast.success("Đã lưu cấu hình Level & Tỷ lệ quy đổi Xu → EXP!");
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast.error(err.message);
    } finally {
      setIsSavingConfig(false);
    }
  }, [
    activePayload,
    canManage,
    globalMutate,
    levelConfigErrors,
    mutate,
    setIsLevelConfigDirty,
  ]);

  return {
    draftLevelConfig: activePayload.levelConfig,
    draftPetSetting: activePayload.petSetting,
    isLevelConfigDirty: isDirty,
    isSavingConfig,
    levelConfigErrors,
    updateLevelStage,
    updateCoinToExpRatio,
    toggleStarterPetGacha,
    handleResetLevelConfig,
    handleSaveLevelConfig,
  };
}
