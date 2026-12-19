import { useState, useRef, useCallback, useMemo } from "react";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "sonner";
import { useUserStore } from "@/stores/useUserStore";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import {
  WHEEL_CONSTANTS,
  WHEEL_PRIZE_TYPES,
  WHEEL_ASSETS,
} from "@/constants/wheel";
import {
  WheelPrize,
  WheelWinner,
  WheelConfig,
  StudentWheelInitialData,
  SpinWheelPayload,
} from "../types";
import {
  defaultWheelConfig,
} from "../data/wheelData";
import { wheelAudio } from "../audio/wheelAudio";
import { luckyWheelService } from "../services/luckyWheelService";

export function useLuckyWheel(
  initialData?: StudentWheelInitialData,
  customConfig?: Partial<WheelConfig>
) {
  const { student, setStudent } = useUserStore();
  const { mutate: globalMutate } = useSWRConfig();

  const { data: swrData, mutate } = useSWR(
    CACHE_KEYS.WHEEL.STUDENT_DATA,
    () => luckyWheelService.getWheelData(),
    {
      fallbackData: initialData ?? null,
      revalidateOnMount: initialData ? false : true,
      revalidateIfStale: !initialData,
      revalidateOnFocus: false,
    }
  );

  const wheelData = swrData ?? initialData;

  const config: WheelConfig = useMemo(() => {
    const baseCfg = wheelData?.config || defaultWheelConfig;
    return {
      ...baseCfg,
      ...customConfig,
      prizes: customConfig?.prizes || baseCfg.prizes || [],
    };
  }, [wheelData?.config, customConfig]);

  const [rotation, setRotation] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [winningPrize, setWinningPrize] = useState<WheelPrize | null>(null);
  const [showPrizeModal, setShowPrizeModal] = useState<boolean>(false);

  const [localFreeSpins, setLocalFreeSpins] = useState<number | null>(null);
  const [localUnclaimedGifts, setLocalUnclaimedGifts] = useState<number | null>(
    null
  );
  const [showGiftClaimModal, setShowGiftClaimModal] = useState<boolean>(false);
  const [isClaimingGift, setIsClaimingGift] = useState<boolean>(false);
  const [localWinners, setLocalWinners] = useState<WheelWinner[]>([]);
  const [localMyHistory, setLocalMyHistory] = useState<WheelWinner[]>([]);

  const freeSpinsLeft =
    localFreeSpins !== null
      ? localFreeSpins
      : (wheelData?.free_spins ?? 0);

  const unclaimedGiftsLeft =
    localUnclaimedGifts !== null
      ? localUnclaimedGifts
      : (wheelData?.unclaimed_gifts ?? 0);

  const winners = useMemo(() => {
    const serverWinners = wheelData?.allWinners || [];
    const existingIds = new Set(localWinners.map((w) => w.id));
    return [
      ...localWinners,
      ...serverWinners.filter((w) => !existingIds.has(w.id)),
    ];
  }, [localWinners, wheelData?.allWinners]);

  const myHistory = useMemo(() => {
    const serverHistory = wheelData?.myHistory || [];
    const existingIds = new Set(localMyHistory.map((w) => w.id));
    return [
      ...localMyHistory,
      ...serverHistory.filter((w) => !existingIds.has(w.id)),
    ];
  }, [localMyHistory, wheelData?.myHistory]);

  const currentCoins =
    student?.current_coins ?? wheelData?.current_coins ?? 0;

  const currentRotationRef = useRef<number>(0);
  const isProcessingSpinRef = useRef<boolean>(false);

  // Xử lý bắt đầu quay: Khởi động tức thì (0ms Latency) và gọi Server API ngầm
  const handleSpin = useCallback(async (): Promise<SpinWheelPayload | null> => {
    if (isSpinning || isProcessingSpinRef.current) return null;

    if (config.is_maintenance) {
      wheelAudio.playError();
      toast.error(
        "Vòng quay may mắn hiện đang tạm dừng bảo trì. Bé vui lòng quay lại sau nhé!"
      );
      return null;
    }

    if (config.prizes.length < WHEEL_CONSTANTS.MIN_SLOTS) {
      wheelAudio.playError();
      toast.error(
        "Vòng quay hiện đang được giáo viên cập nhật phần thưởng. Bé vui lòng quay lại sau nhé!"
      );
      return null;
    }

    const isFree = Boolean(config.allow_free_spin) && freeSpinsLeft > 0;
    if (!isFree && currentCoins < config.spin_cost) {
      wheelAudio.playError();
      toast.error(
        `Bạn cần ít nhất ${config.spin_cost.toLocaleString("vi-VN")} xu để quay lượt này! Hãy làm bài tập để tích lũy thêm xu nhé!`
      );
      return null;
    }

    // 1. Phản hồi tức thì ngay tại millisecond đầu tiên (0ms Latency)
    isProcessingSpinRef.current = true;
    wheelAudio.unlock();
    wheelAudio.playSpinStart();
    setIsSpinning(true);
    setWinningPrize(null);

    // 2. Trừ số dư hiển thị tức thì (Optimistic UI)
    if (isFree) {
      setLocalFreeSpins(Math.max(0, freeSpinsLeft - 1));
    } else {
      setStudent({
        current_coins: Math.max(0, currentCoins - config.spin_cost),
      });
    }

    try {
      // 3. Gọi Server API ngầm trong lúc đĩa quay đang tăng tốc
      const clientSlotIds = config.prizes.map((p) => p.id);
      const clientFingerprint = `${config.spin_cost}|${config.allow_free_spin ? 1 : 0}|${config.prizes
        .map((p) => `${p.id}:${p.prize_type}:${p.reward_coins}:${p.short_label}`)
        .join("|")}`;
      const response = await luckyWheelService.spinWheel(
        clientSlotIds,
        clientFingerprint
      );

      // Nếu giáo viên vừa thay đổi cơ cấu giải thưởng trong lúc học sinh đang mở trang
      if (response.config_changed && response.updated_data) {
        isProcessingSpinRef.current = false;
        setIsSpinning(false);
        await mutate(response.updated_data, false);
        toast.info(
          "Giáo viên vừa cập nhật cơ cấu giải thưởng mới! Đĩa quay đã được làm mới, bé hãy bấm quay lại nhé!"
        );
        return { prizeIndex: 0, configChanged: true };
      }

      const prizeIndex = response.prize_index ?? 0;
      const selectedPrize =
        response.winning_prize || config.prizes[prizeIndex];
      const spinResult = response.spin_result;

      if (!selectedPrize || !spinResult) {
        throw new Error("Không thể lấy kết quả vòng quay. Vui lòng thử lại!");
      }

      return {
        prizeIndex,
        winningPrize: selectedPrize,
        spinResult,
      };
    } catch (err: unknown) {
      isProcessingSpinRef.current = false;
      setIsSpinning(false);
      wheelAudio.playError();
      // Hoàn trả số dư optimistic nếu xảy ra lỗi
      if (isFree) {
        setLocalFreeSpins(freeSpinsLeft);
      } else {
        setStudent({ current_coins: currentCoins });
      }
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể thực hiện lượt quay lúc này.");
      throw error;
    }
  }, [
    isSpinning,
    config,
    freeSpinsLeft,
    currentCoins,
    setStudent,
    mutate,
  ]);

  // Xử lý khi đĩa quay đã hãm phanh dừng lại chính xác tại ô trúng thưởng
  const handleSpinComplete = useCallback(
    (payload?: SpinWheelPayload) => {
      setIsSpinning(false);
      isProcessingSpinRef.current = false;

      // Giữ nguyên góc quay tại vị trí ô trúng thưởng
      if (typeof payload?.finalAngle === "number") {
        currentRotationRef.current = payload.finalAngle;
        setRotation(payload.finalAngle);
      }

      if (!payload || !payload.winningPrize || !payload.spinResult) {
        return;
      }

      const { winningPrize: selectedPrize, spinResult } = payload;
      setWinningPrize(selectedPrize);
      setShowPrizeModal(true);

      // Đồng bộ số dư xu, lượt quay và hộp quà cuối cùng từ CSDL
      setStudent({
        current_coins: spinResult.current_coins,
      });
      setLocalFreeSpins(spinResult.free_spins);
      if (typeof spinResult.unclaimed_gifts === "number") {
        setLocalUnclaimedGifts(spinResult.unclaimed_gifts);
      }

      if (wheelData) {
        mutate(
          {
            ...wheelData,
            current_coins: spinResult.current_coins,
            free_spins: spinResult.free_spins,
            unclaimed_gifts:
              typeof spinResult.unclaimed_gifts === "number"
                ? spinResult.unclaimed_gifts
                : wheelData.unclaimed_gifts,
          },
          false
        );
      }

      // Thông báo toast theo loại giải thưởng
      if (selectedPrize.prize_type === WHEEL_PRIZE_TYPES.LUCK) {
        toast.info(
          "Lần này may mắn chưa mỉm cười, chúc bạn may mắn ở lượt tiếp theo nhé!"
        );
      } else if (selectedPrize.prize_type === WHEEL_PRIZE_TYPES.DEDUCT_COIN) {
        toast.warning(`Ôi tiếc quá! Bạn quay vào ô "${selectedPrize.label}".`);
      } else {
        toast.success(`🎉 Chúc mừng bạn đã trúng ${selectedPrize.label}!`);
      }

      const newWinner: WheelWinner = {
        id: spinResult.spin_id,
        student_name: student?.display_name || "Bạn",
        class_name: student?.class_name || "Lớp học",
        avatar_url: student?.avatar_url || WHEEL_ASSETS.DEFAULT_AVATAR,
        prize_label_snapshot: selectedPrize.label,
        prize_type_snapshot: selectedPrize.prize_type,
        reward_coins: spinResult.actual_reward_coins,
        reward_free_spins: spinResult.actual_reward_free_spins,
        created_at: "Vừa xong",
      };

      setLocalWinners((prev) => [newWinner, ...prev]);
      setLocalMyHistory((prev) => [newWinner, ...prev]);
      void invalidateSwrKeys(globalMutate, [
        CACHE_KEYS.PETS.STUDENT_SHOP,
        matchKeyPrefix(CACHE_KEYS.WHEEL.STUDENT_HISTORY_PREFIX),
        matchKeyPrefix(CACHE_KEYS.WHEEL.SPIN_HISTORY_PREFIX),
        matchKeyPrefix(CACHE_KEYS.LEADERBOARD.STUDENT_PREFIX),
        matchKeyPrefix(CACHE_KEYS.LEADERBOARD.MONTHLY_PREFIX),
        matchKeyPrefix(CACHE_KEYS.STUDENTS.TRANSACTIONS_PREFIX),
      ]);
    },
    [globalMutate, student, setStudent, mutate, wheelData]
  );

  const handleClosePrizeModal = useCallback(() => {
    wheelAudio.stopReward();
    setShowPrizeModal(false);
  }, []);

  const handleOpenGiftClaimModal = useCallback(() => {
    setShowGiftClaimModal(true);
  }, []);

  const handleCloseGiftClaimModal = useCallback(() => {
    if (isClaimingGift) return;
    setShowGiftClaimModal(false);
  }, [isClaimingGift]);

  const handleOpenGiftClaimFromPrizeModal = useCallback(() => {
    wheelAudio.stopReward();
    setShowPrizeModal(false);
    setShowGiftClaimModal(true);
  }, []);

  const handleConfirmClaimGift = useCallback(
    async (link: string, note: string, priceVnd: number): Promise<boolean> => {
      if (isClaimingGift) return false;
      setIsClaimingGift(true);
      try {
        const result = await luckyWheelService.claimGiftBox({
          link,
          priceVnd,
          note,
        });

        setLocalUnclaimedGifts(result.unclaimed_gifts);
        if (wheelData) {
          mutate(
            {
              ...wheelData,
              unclaimed_gifts: result.unclaimed_gifts,
            },
            false
          );
        }

        toast.success(
          "🎉 Đã gửi link món quà thành công! Cô sẽ kiểm tra và trao quà cho con nhé!"
        );
        void invalidateSwrKeys(globalMutate, [
          matchKeyPrefix(CACHE_KEYS.REWARDS.LIST_PREFIX),
          matchKeyPrefix(CACHE_KEYS.SIDEBAR.TEACHER_BADGES_PREFIX),
          matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
        ]);
        setShowGiftClaimModal(false);
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể gửi yêu cầu nhận quà lúc này.");
        return false;
      } finally {
        setIsClaimingGift(false);
      }
    },
    [globalMutate, isClaimingGift, wheelData, mutate]
  );

  return {
    config,
    prizes: config.prizes,
    spinCost: config.spin_cost,
    allowFreeSpin: config.allow_free_spin,
    isMaintenance: Boolean(config.is_maintenance),
    rotation,
    isSpinning,
    winningPrize,
    showPrizeModal,
    freeSpinsLeft,
    unclaimedGiftsLeft,
    showGiftClaimModal,
    isClaimingGift,
    winners,
    myHistory,
    currentCoins,
    handleSpin,
    handleSpinComplete,
    handleClosePrizeModal,
    handleOpenGiftClaimModal,
    handleCloseGiftClaimModal,
    handleOpenGiftClaimFromPrizeModal,
    handleConfirmClaimGift,
  };
}
