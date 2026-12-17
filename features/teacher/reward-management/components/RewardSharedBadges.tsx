"use client";

import {
  Banknote,
  Gift,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  AlertTriangle,
  AlertCircle,
} from "lucide-react";
import {
  ExchangeChoiceType,
  ExchangeChoiceTypeValue,
  EXCHANGE_CHOICE_TYPE_LABELS,
  ExchangeRequestStatus,
  ExchangeRequestStatusType,
} from "@/constants/rewards";
import { cn } from "@/lib/utils";
import { isSafeHttpUrl } from "../utils/rewardHelpers";

/**
 * Badge hiển thị Hình thức nhận quà (Tiền mặt / Quà tự chọn / Quà tuỳ chọn Spin)
 */
export function RewardChoiceBadge({
  choiceType,
}: {
  choiceType: ExchangeChoiceTypeValue;
}) {
  if (choiceType === ExchangeChoiceType.CASH) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-bold whitespace-nowrap">
        <Banknote className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>{EXCHANGE_CHOICE_TYPE_LABELS[ExchangeChoiceType.CASH]}</span>
      </span>
    );
  }
  if (choiceType === ExchangeChoiceType.SPIN_GIFT) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200/80 text-xs font-bold whitespace-nowrap">
        <Gift className="w-3.5 h-3.5 text-purple-600 shrink-0" />
        <span>{EXCHANGE_CHOICE_TYPE_LABELS[ExchangeChoiceType.SPIN_GIFT]}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200/80 text-xs font-bold whitespace-nowrap">
      <ShoppingBag className="w-3.5 h-3.5 text-orange-600 shrink-0" />
      <span>{EXCHANGE_CHOICE_TYPE_LABELS[ExchangeChoiceType.GIFT]}</span>
    </span>
  );
}

/**
 * Badge hiển thị Trạng thái yêu cầu đổi quà dùng chung
 */
export function RewardStatusBadge({
  status,
  variant = "table",
}: {
  status: ExchangeRequestStatusType;
  variant?: "table" | "card";
}) {
  const isCard = variant === "card";

  if (status === ExchangeRequestStatus.PENDING) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap border",
          isCard
            ? "bg-white text-amber-900 border-amber-300 shadow-2xs"
            : "bg-amber-50 text-amber-800 border-amber-200/80"
        )}
      >
        <Clock className="w-3.5 h-3.5 animate-pulse text-amber-600 shrink-0" />
        <span>Chờ cô duyệt</span>
      </span>
    );
  }

  if (status === ExchangeRequestStatus.COMPLETED) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap border",
          isCard
            ? "bg-white text-emerald-800 border-emerald-300 shadow-2xs"
            : "bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]"
        )}
      >
        <CheckCircle2
          className={cn(
            "w-3.5 h-3.5 shrink-0",
            isCard ? "text-emerald-600" : "text-[#15803D]"
          )}
        />
        <span>Đã duyệt</span>
      </span>
    );
  }

  if (status === ExchangeRequestStatus.REJECTED) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap border",
          isCard
            ? "bg-white text-rose-800 border-rose-300 shadow-2xs"
            : "bg-rose-50 text-rose-700 border-rose-200"
        )}
      >
        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
        <span>Đã từ chối</span>
      </span>
    );
  }

  return null;
}

/**
 * Hiển thị liên kết món quà an toàn (chỉ cho phép http/https) hoặc cảnh báo thiếu/lỗi link
 */
export function RewardGiftLink({
  url,
  label = "Xem link món quà",
}: {
  url?: string | null;
  label?: string;
}) {
  if (!url) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
        <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
        <span>Thiếu link quà</span>
      </span>
    );
  }

  if (!isSafeHttpUrl(url)) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-bold">
        <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />
        <span>Link không hợp lệ</span>
      </span>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 hover:underline max-w-full"
      title={url}
    >
      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
      <span className="truncate">{label}</span>
    </a>
  );
}
