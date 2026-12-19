"use client";

import { useMemo, useRef, useCallback, useEffect } from "react";
import useSWR, { KeyedMutator } from "swr";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { InitialWheelConfigData } from "../services/wheelServerService";
import { wheelService } from "../services/wheelService";

// Import 4 Micro-Hooks chuyên trách
import { useWheelModals } from "./useWheelModals";
import { useWheelSlotsState } from "./useWheelSlotsState";
import { useWheelMutations } from "./useWheelMutations";
import { useWheelSimulator } from "./useWheelSimulator";

/**
 * Root Orchestrator Hook: Quản lý toàn bộ tính năng Cấu hình Vòng quay
 * - Đóng vai trò "Nhạc trưởng" điều phối SWR và các Micro-Hooks chuyên biệt
 */
export function useWheelConfig(initialData?: InitialWheelConfigData) {
  // 1. Quản lý dữ liệu cấu hình từ Server qua SWR (Quy tắc 9)
  const { data: swrData, mutate: rawMutate } = useSWR<InitialWheelConfigData | null>(
    CACHE_KEYS.WHEEL.CONFIG,
    () => wheelService.getConfig(),
    {
      fallbackData: initialData ?? null,
      revalidateOnMount: initialData ? false : true,
      revalidateIfStale: !initialData,
      revalidateOnFocus: false,
    }
  );

  const serverConfig = swrData ?? initialData ?? null;
  const latestConfigRef = useRef<InitialWheelConfigData | null>(serverConfig);
  useEffect(() => {
    latestConfigRef.current = serverConfig;
  }, [serverConfig]);

  // Bọc mutate để khi SWR dùng fallbackData (internal cache === undefined),
  // functional updater vẫn luôn nhận được latestConfigRef.current thay vì undefined
  const mutate: KeyedMutator<InitialWheelConfigData | null> = useCallback(
    (data, opts) => {
      if (typeof data === "function") {
        const updater = data as (
          currentData?: InitialWheelConfigData | null
        ) =>
          | Promise<InitialWheelConfigData | null | undefined>
          | InitialWheelConfigData
          | null
          | undefined;
        return rawMutate(
          (current) => updater(current ?? latestConfigRef.current),
          opts
        );
      }
      return rawMutate(data, opts);
    },
    [rawMutate]
  );

  // 2. Micro-hook: Quản lý đóng/mở & dữ liệu của các Modals
  const modals = useWheelModals();

  // 3. Micro-hook: Quản lý state danh sách ô, thiết lập kinh tế, thống kê động & kéo thả/cân bằng
  const slotsState = useWheelSlotsState({
    serverConfig,
    modals,
  });

  // 4. Micro-hook: Tương tác API lưu CSDL & đồng bộ SWR Cache
  const mutations = useWheelMutations({
    slots: slotsState.slots,
    settings: slotsState.settings,
    isBalanced: slotsState.isBalanced,
    totalWeight: slotsState.totalWeight,
    setSavedSlots: slotsState.setSavedSlots,
    setSavedSettings: slotsState.setSavedSettings,
    mutate,
  });

  // 5. Micro-hook: Quản lý tính toán & trạng thái mô phỏng vòng quay thử nghiệm trực tiếp
  const simulator = useWheelSimulator(slotsState.activeSlots);

  return useMemo(
    () => ({
      mutateConfig: mutate,
      ...modals,
      ...slotsState,
      ...mutations,
      simulator,
    }),
    [mutate, modals, slotsState, mutations, simulator]
  );
}
