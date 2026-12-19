"use client";

import { useUserStore } from "@/stores/useUserStore";
import { useConfigStore } from "@/stores/useConfigStore";
import { useCallback, useMemo, useState } from "react";
import { studentFeedback } from "@/features/student/feedback/stores/useStudentFeedbackStore";
import {
  COIN_STEP,
  VND_PER_STEP,
  ExchangeChoiceType,
} from "@/constants/rewards";
import {
  calculateFirstValidCashCoins,
  evaluateExchangeEligibility,
  normalizeExchangeConfig,
} from "@/lib/system/exchangeRules";
import { ExchangeSettingConfig } from "@/types/systemConfig";
import { rewardExchangeService } from "../services/rewardExchangeService";

export { COIN_STEP, VND_PER_STEP };

interface UseRewardExchangeOptions {
  initialExchangeConfig?: ExchangeSettingConfig;
  currentVietnamDay?: number;
}

export function useRewardExchange(options: UseRewardExchangeOptions = {}) {
  const { initialExchangeConfig, currentVietnamDay } = options;
  const { student, setStudent } = useUserStore();
  const { configs } = useConfigStore();

  // Ưu tiên cấu hình tươi từ SSR, fallback sang client store nếu render không qua SSR
  const exchangeConfig = useMemo(
    () =>
      normalizeExchangeConfig(
        initialExchangeConfig ?? configs?.exchange_setting
      ),
    [initialExchangeConfig, configs?.exchange_setting]
  );

  const {
    step_coins: stepCoins,
    vnd_per_step: vndPerStep,
    min_exchange_coins: minExchangeCoins,
  } = exchangeConfig;

  const firstValidCashCoins = useMemo(
    () => calculateFirstValidCashCoins(exchangeConfig),
    [exchangeConfig]
  );

  // State điều khiển mở popup / modal
  const [isCashModalOpen, setIsCashModalOpen] = useState(false);
  const [isShopeeModalOpen, setIsShopeeModalOpen] = useState(false);

  // Trạng thái đang gửi yêu cầu
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Đánh giá toàn diện điều kiện mở cổng đổi quà (khung ngày + số xu tối thiểu)
  const currentCoins = student?.current_coins ?? 0;
  const eligibility = useMemo(
    () =>
      evaluateExchangeEligibility(
        exchangeConfig,
        currentCoins,
        currentVietnamDay
      ),
    [exchangeConfig, currentCoins, currentVietnamDay]
  );

  // Điều kiện riêng cho đổi tiền mặt: cần đạt mốc bội số hợp lệ đầu tiên
  const canExchangeCash =
    eligibility.canExchange && currentCoins >= firstValidCashCoins;

  // Xác nhận đổi tiền mặt trong popup
  const handleConfirmCashExchange = useCallback(
    async (coinsToExchange: number) => {
      if (!eligibility.isWindowOpen) {
        studentFeedback.warning({
          title: "Cổng đổi quà đang đóng",
          message:
            eligibility.blockReason || "Cổng đổi quà hiện đang tạm đóng. Con quay lại sau nhé.",
        });
        return false;
      }

      if (currentCoins < minExchangeCoins || coinsToExchange < minExchangeCoins) {
        studentFeedback.warning({
          title: "Chưa đủ xu tối thiểu",
          message: `Con cần có ít nhất ${minExchangeCoins.toLocaleString("vi-VN")} xu để đổi quà nhé.`,
        });
        return false;
      }

      if (coinsToExchange % stepCoins !== 0) {
        studentFeedback.warning({
          title: "Số xu chưa đúng mốc",
          message: `Số xu đổi tiền mặt cần chia hết cho ${stepCoins.toLocaleString("vi-VN")} xu. Con chọn lại nhé.`,
        });
        return false;
      }

      if (currentCoins < coinsToExchange) {
        studentFeedback.warning({
          title: "Chưa đủ xu rồi",
          message: `Con đang có ${currentCoins.toLocaleString("vi-VN")} xu, chưa đủ ${coinsToExchange.toLocaleString("vi-VN")} xu để đổi mốc này.`,
        });
        return false;
      }

      setIsSubmitting(true);
      try {
        const result = await rewardExchangeService.submitExchange({
          choiceType: ExchangeChoiceType.CASH,
          coinsToExchange,
        });

        setStudent({ current_coins: result.current_coins });

        setIsCashModalOpen(false);
        studentFeedback.success({
          title: "Gửi yêu cầu đổi quà rồi!",
          message:
            "Cô đã nhận được yêu cầu của con. Con đợi cô kiểm tra và trao tiền mặt sớm nhé.",
          details: [
            {
              label: "Số xu đã đổi",
              value: `-${coinsToExchange.toLocaleString("vi-VN")} xu`,
              highlight: true,
            },
            {
              label: "Tiền mặt nhận được",
              value: `${result.amount_vnd.toLocaleString("vi-VN")}đ`,
            },
            {
              label: "Trạng thái",
              value: "Chờ cô trao",
            },
          ],
          confirmLabel: "Xong rồi",
        });
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        studentFeedback.error({
          title: "Chưa gửi được yêu cầu",
          message:
            error.message || "Mạng đang hơi trục trặc. Con thử gửi lại một lần nữa nhé.",
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      currentCoins,
      eligibility.blockReason,
      eligibility.isWindowOpen,
      minExchangeCoins,
      setStudent,
      stepCoins,
    ]
  );

  // Xác nhận đổi quà tự chọn trong popup (tự động tính số xu theo tỷ giá động)
  const handleConfirmShopeeExchange = useCallback(
    async (
      link: string,
      giftNote: string = "",
      itemPriceVnd?: number,
      coinsToExchange?: number
    ) => {
      if (!eligibility.isWindowOpen) {
        studentFeedback.warning({
          title: "Cổng đổi quà đang đóng",
          message:
            eligibility.blockReason || "Cổng đổi quà hiện đang tạm đóng. Con quay lại sau nhé.",
        });
        return false;
      }

      if (!eligibility.hasEnoughCoins) {
        studentFeedback.warning({
          title: "Chưa đủ xu tối thiểu",
          message:
            eligibility.blockReason ||
            `Con cần có ít nhất ${minExchangeCoins.toLocaleString("vi-VN")} xu để mở cổng đổi quà nhé.`,
        });
        return false;
      }

      const trimmedLink = link.trim();

      if (!trimmedLink) {
        studentFeedback.warning({
          title: "Con quên dán link rồi",
          message: "Con dán link món quà mình thích rồi gửi lại nhé.",
        });
        return false;
      }

      if (!itemPriceVnd || itemPriceVnd <= 0) {
        studentFeedback.warning({
          title: "Giá tiền chưa đúng",
          message: "Con nhập giá tiền của món quà để mình tính số xu nhé.",
        });
        return false;
      }

      // Tính số xu cần chính xác theo tỷ giá (không làm tròn theo mốc tiền mặt)
      const coinsNeeded =
        coinsToExchange && coinsToExchange > 0
          ? coinsToExchange
          : Math.ceil((itemPriceVnd * stepCoins) / vndPerStep);

      if (currentCoins < coinsNeeded) {
        studentFeedback.warning({
          title: "Chưa đủ xu rồi",
          message: `Con đang có ${currentCoins.toLocaleString("vi-VN")} xu, chưa đủ ${coinsNeeded.toLocaleString("vi-VN")} xu để đổi món quà này.`,
        });
        return false;
      }

      setIsSubmitting(true);
      try {
        const trimmedNote = giftNote.trim();
        const result = await rewardExchangeService.submitExchange({
          choiceType: ExchangeChoiceType.GIFT,
          link: trimmedLink,
          priceVnd: Math.round(itemPriceVnd),
          note: trimmedNote || undefined,
        });

        setStudent({ current_coins: result.current_coins });

        const details = [
          {
            label: "Số xu đã đổi",
            value: `-${result.coins_to_exchange.toLocaleString("vi-VN")} xu`,
            highlight: true,
          },
          {
            label: "Giá trị món quà",
            value: `${result.amount_vnd.toLocaleString("vi-VN")}đ`,
          },
          ...(trimmedNote
            ? [{ label: "Ghi chú của con", value: trimmedNote }]
            : []),
          {
            label: "Trạng thái",
            value: "Chờ cô xem quà",
          },
        ];

        setIsShopeeModalOpen(false);
        studentFeedback.success({
          title: "Gửi link quà xong rồi!",
          message:
            "Cô đã nhận được link món quà con thích. Cô sẽ xem qua và chuẩn bị trao quà cho con nhé.",
          details,
          confirmLabel: "Xong rồi",
        });
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        studentFeedback.error({
          title: "Chưa gửi được yêu cầu",
          message:
            error.message || "Mạng đang hơi trục trặc. Con thử gửi lại một lần nữa nhé.",
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      currentCoins,
      eligibility.blockReason,
      eligibility.hasEnoughCoins,
      eligibility.isWindowOpen,
      minExchangeCoins,
      setStudent,
      stepCoins,
      vndPerStep,
    ]
  );

  return {
    student,
    exchangeConfig,
    canExchange: eligibility.canExchange,
    canExchangeCash,
    isWindowOpen: eligibility.isWindowOpen,
    hasEnoughCoins: eligibility.hasEnoughCoins,
    missingCoins: eligibility.missingCoins,
    windowLabel: eligibility.windowLabel,
    blockReason: eligibility.blockReason,
    firstValidCashCoins,
    isSubmitting,
    isCashModalOpen,
    setIsCashModalOpen,
    isShopeeModalOpen,
    setIsShopeeModalOpen,
    handleConfirmCashExchange,
    handleConfirmShopeeExchange,
    coinStep: stepCoins,
    vndPerStep,
    minExchangeCoins,
  };
}
