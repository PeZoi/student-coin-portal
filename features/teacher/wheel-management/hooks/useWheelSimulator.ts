"use client";

import { useState, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { WHEEL_PRIZE_TYPES } from "@/constants/wheel";
import { wheelAudio } from "@/features/student/lucky-wheel/audio/wheelAudio";
import { WheelSlotItem } from "../types";

export interface BatchSimulationEntry {
  slotId: string;
  slotOrder: number;
  label: string;
  shortLabel: string;
  hits: number;
  actualPercent: number;
  expectedPercent: number;
}

export interface BatchSimulationResult {
  totalRuns: number;
  netCoinsPerSpin: number;
  entries: BatchSimulationEntry[];
}

/**
 * Micro-Hook quản lý trạng thái và thuật toán quay thử nghiệm trực tiếp trên trang Cấu hình
 */
export function useWheelSimulator(activeSlots: WheelSlotItem[]) {
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [lastWonSlot, setLastWonSlot] = useState<WheelSlotItem | null>(null);
  const [batchResult, setBatchResult] = useState<BatchSimulationResult | null>(
    null
  );

  const totalWeight = useMemo(
    () => activeSlots.reduce((sum, s) => sum + s.probability_weight, 0),
    [activeSlots]
  );

  // Thuật toán quay thử nghiệm ngẫu nhiên theo đúng Trọng số xác suất hiện tại
  const handleTestSpin = useCallback(() => {
    if (isSpinning || activeSlots.length === 0) return null;

    wheelAudio.unlock();
    wheelAudio.playSpinStart();
    setIsSpinning(true);
    setLastWonSlot(null);

    const safeTotalWeight = Math.max(1, totalWeight);
    const randomVal = Math.random() * safeTotalWeight;
    let accumulated = 0;
    let winningIndex = 0;

    for (let i = 0; i < activeSlots.length; i++) {
      accumulated += activeSlots[i].probability_weight;
      if (randomVal <= accumulated) {
        winningIndex = i;
        break;
      }
    }

    const wonItem = activeSlots[winningIndex];

    return Promise.resolve({
      prizeIndex: winningIndex,
      wonItem,
    });
  }, [isSpinning, activeSlots, totalWeight]);

  // Xử lý khi đĩa quay thử nghiệm kết thúc và dừng lại tại ô trúng
  const handleSimulatorComplete = useCallback(
    (payload?: {
      prizeIndex: number;
      wonItem?: unknown;
      finalAngle?: number;
    }) => {
      setIsSpinning(false);
      if (typeof payload?.finalAngle === "number") {
        setRotationAngle(payload.finalAngle);
      }
      const wonItem = payload?.wonItem as WheelSlotItem | undefined;
      if (wonItem) {
        setLastWonSlot(wonItem);
        wheelAudio.playReward();

        if (wonItem.prize_type === WHEEL_PRIZE_TYPES.COIN) {
          toast.success(
            `🎉 Quay thử trúng: ${wonItem.label}! (+${wonItem.reward_coins} xu)`
          );
        } else if (wonItem.prize_type === WHEEL_PRIZE_TYPES.DEDUCT_COIN) {
          toast.error(
            `⚠️ Quay thử trúng ô trừ: ${wonItem.label} (${wonItem.reward_coins} xu)`
          );
        } else if (wonItem.prize_type === WHEEL_PRIZE_TYPES.FREE_SPIN) {
          toast.info(`🎁 Quay thử trúng: ${wonItem.label}`);
        } else {
          toast(`✨ Quay thử trúng: ${wonItem.label}`);
        }
      }
    },
    []
  );

  // Đặt lại kim chỉ và góc quay về trạng thái 0 độ ban đầu
  const handleResetSimulator = useCallback(() => {
    if (isSpinning) return;
    setRotationAngle(0);
    setLastWonSlot(null);
    setBatchResult(null);
    toast.info("Đã đặt lại vòng quay về vị trí ban đầu!", {
      id: "reset-simulator",
    });
  }, [isSpinning]);

  // Mô phỏng nhanh N lượt quay (mặc định 100 lượt) để kiểm tra phân bổ trước khi lưu
  const handleBatchSimulate = useCallback(
    (runs = 100) => {
      if (activeSlots.length === 0 || totalWeight <= 0) return;

      const hitMap = new Map<string, number>();
      for (const slot of activeSlots) {
        hitMap.set(slot.id, 0);
      }

      let totalNetCoins = 0;
      for (let r = 0; r < runs; r++) {
        const rand = Math.random() * totalWeight;
        let acc = 0;
        let won = activeSlots[activeSlots.length - 1];
        for (const slot of activeSlots) {
          acc += slot.probability_weight;
          if (rand <= acc) {
            won = slot;
            break;
          }
        }
        hitMap.set(won.id, (hitMap.get(won.id) ?? 0) + 1);
        if (won.prize_type === WHEEL_PRIZE_TYPES.COIN) {
          totalNetCoins += Math.abs(won.reward_coins);
        } else if (won.prize_type === WHEEL_PRIZE_TYPES.DEDUCT_COIN) {
          totalNetCoins -= Math.abs(won.reward_coins);
        }
      }

      const entries: BatchSimulationEntry[] = activeSlots
        .map((slot) => {
          const hits = hitMap.get(slot.id) ?? 0;
          return {
            slotId: slot.id,
            slotOrder: slot.slot_order,
            label: slot.label,
            shortLabel: slot.short_label,
            hits,
            actualPercent: Number(((hits / runs) * 100).toFixed(1)),
            expectedPercent: Number(
              ((slot.probability_weight / totalWeight) * 100).toFixed(1)
            ),
          };
        })
        .sort((a, b) => b.hits - a.hits);

      setBatchResult({
        totalRuns: runs,
        netCoinsPerSpin: Number((totalNetCoins / runs).toFixed(1)),
        entries,
      });
    },
    [activeSlots, totalWeight]
  );

  const clearBatchResult = useCallback(() => {
    setBatchResult(null);
  }, []);

  return useMemo(
    () => ({
      activeSlots,
      isSpinning,
      rotationAngle,
      lastWonSlot,
      batchResult,
      handleTestSpin,
      handleSimulatorComplete,
      handleResetSimulator,
      handleBatchSimulate,
      clearBatchResult,
    }),
    [
      activeSlots,
      isSpinning,
      rotationAngle,
      lastWonSlot,
      batchResult,
      handleTestSpin,
      handleSimulatorComplete,
      handleResetSimulator,
      handleBatchSimulate,
      clearBatchResult,
    ]
  );
}
