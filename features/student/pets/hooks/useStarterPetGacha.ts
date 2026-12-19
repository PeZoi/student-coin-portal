"use client";

import { useState } from "react";
import { studentFeedback } from "@/features/student/feedback/stores/useStudentFeedbackStore";
import { PetElementEnum } from "@/constants";
import { studentPetService } from "../services/studentPetService";
import { StarterGachaResult } from "../types";

export type GachaStep = "pick" | "opening" | "revealed";

const ELEMENT_BADGE_MAP: Record<
  string,
  { label: string; className: string }
> = {
  [PetElementEnum.GRASS]: {
    label: "Hệ Cỏ",
    className: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  [PetElementEnum.FIRE]: {
    label: "Hệ Lửa",
    className: "bg-orange-100 text-orange-700 border-orange-200",
  },
  [PetElementEnum.WATER]: {
    label: "Hệ Nước",
    className: "bg-sky-100 text-sky-700 border-sky-200",
  },
  [PetElementEnum.ELECTRIC]: {
    label: "Hệ Điện",
    className: "bg-amber-100 text-amber-700 border-amber-200",
  },
  [PetElementEnum.NORMAL]: {
    label: "Hệ Thường",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  [PetElementEnum.FIGHTING]: {
    label: "Hệ Giác Đấu",
    className: "bg-rose-100 text-rose-700 border-rose-200",
  },
};

interface UseStarterPetGachaParams {
  onClaimed: (result: StarterGachaResult) => void;
}

/**
 * Custom Hook quản lý trạng thái mở hộp quà Gacha Thú cưng khởi đầu
 */
export function useStarterPetGacha({ onClaimed }: UseStarterPetGachaParams) {
  const [step, setStep] = useState<GachaStep>("pick");
  const [selectedBox, setSelectedBox] = useState<number | null>(null);
  const [claimedResult, setClaimedResult] = useState<StarterGachaResult | null>(
    null
  );

  const handleSelectBox = async (boxIndex: number) => {
    if (step !== "pick") return;
    setSelectedBox(boxIndex);
    setStep("opening");

    try {
      const [result] = await Promise.all([
        studentPetService.claimStarterGacha(),
        new Promise<void>((resolve) => {
          setTimeout(resolve, 900);
        }),
      ]);

      setClaimedResult(result);
      setStep("revealed");
      onClaimed(result);
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      studentFeedback.error({
        title: "Chưa mở được hộp quà",
        message:
          err.message || "Mạng đang hơi trục trặc. Con bấm mở lại hộp quà nhé.",
      });
      setSelectedBox(null);
      setStep("pick");
    }
  };

  const stage1Evolution = claimedResult?.pet.evolutions.find(
    (evo) => evo.stage === 1
  );
  const revealedSpriteId =
    stage1Evolution?.sprite_id ?? claimedResult?.pet.evolutions[0]?.sprite_id;
  const elementMeta = claimedResult
    ? ELEMENT_BADGE_MAP[claimedResult.pet.element] ?? {
        label: claimedResult.pet.element,
        className: "bg-slate-100 text-slate-700 border-slate-200",
      }
    : null;

  return {
    step,
    selectedBox,
    claimedResult,
    stage1Evolution,
    revealedSpriteId,
    elementMeta,
    handleSelectBox,
  };
}
