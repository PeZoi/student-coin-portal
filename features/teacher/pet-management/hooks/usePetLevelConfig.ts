"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const { mutate: globalMutate } = useSWRConfig();
  const { initialData, isAdmin } = usePetManagementContext();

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

  const updateLevelStage = useCallback(
    <K extends keyof LevelStageConfig>(
      system: "twoLevel" | "threeLevel",
      stageIndex: number,
      field: K,
      value: LevelStageConfig[K]
    ) => {
      setDraftOverride((prev) => {
        const base = prev ?? savedPayload;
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
    [savedPayload]
  );

  const updateCoinToExpRatio = useCallback(
    (ratio: number) => {
      const safeRatio = Number.isFinite(ratio)
        ? Math.max(0, Math.min(10, ratio))
        : 0;
      setDraftOverride((prev) => {
        const base = prev ?? savedPayload;
        return {
          ...base,
          petSetting: {
            ...base.petSetting,
            coin_to_exp_ratio: safeRatio,
          },
        };
      });
    },
    [savedPayload]
  );

  const toggleStarterPetGacha = useCallback(() => {
    setDraftOverride((prev) => {
      const base = prev ?? savedPayload;
      return {
        ...base,
        petSetting: {
          ...base.petSetting,
          enable_starter_pet_gacha: !base.petSetting.enable_starter_pet_gacha,
        },
      };
    });
  }, [savedPayload]);

  const handleResetLevelConfig = useCallback(() => {
    setDraftOverride(null);
    toast.info("Đã khôi phục cấu hình Level về phiên bản đã lưu.");
  }, []);

  const handleSaveLevelConfig = useCallback(async () => {
    if (!isAdmin) {
      toast.error("Chỉ Quản trị viên (Admin) mới có quyền lưu cấu hình.");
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
      const updated = await petManagementService.saveLevelConfig(activePayload);
      await mutate(updated, { revalidate: false });
      setDraftOverride(null);
      void invalidateSwrKeys(globalMutate, [
        CACHE_KEYS.PETS.STUDENT_SHOP,
        CACHE_KEYS.PETS.STUDENT_BAG,
      ]);
      router.refresh();
      toast.success("Đã lưu cấu hình Level & Tỷ lệ quy đổi Xu → EXP!");
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast.error(err.message);
    } finally {
      setIsSavingConfig(false);
    }
  }, [activePayload, globalMutate, isAdmin, levelConfigErrors, mutate, router]);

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
