"use client";

import { memo } from "react";
import Image from "next/image";
import {
  Eye,
  Check,
  XCircle,
  Banknote,
  ShoppingBag,
  Gift,
  Calendar,
  Phone,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import {
  ExchangeChoiceType,
  ExchangeRequestStatus,
  ExchangeRequestStatusType,
  getExchangeChoiceTypeLabel,
} from "@/constants/rewards";
import { formatDate } from "@/lib/date";
import { TeacherExchangeRequestItem } from "../types";
import { isGiftChoiceType } from "../utils/rewardHelpers";
import { RewardStatusBadge, RewardGiftLink } from "./RewardSharedBadges";

const CARD_STATUS_THEMES: Record<
  ExchangeRequestStatusType,
  { cardBg: string; headerBg: string; footerBg: string; boxBg: string; noteBg: string }
> = {
  [ExchangeRequestStatus.PENDING]: {
    cardBg: "bg-[#FFFDF0] hover:bg-[#FFFCE6] border-amber-200/90 hover:border-amber-400/80 shadow-2xs hover:shadow-xs",
    headerBg: "bg-amber-100/50 border-amber-200/70",
    footerBg: "bg-amber-100/30 border-amber-200/70",
    boxBg: "bg-white border-amber-200/60 shadow-2xs",
    noteBg: "bg-white/95 border-amber-200/60 shadow-2xs",
  },
  [ExchangeRequestStatus.COMPLETED]: {
    cardBg: "bg-[#F3FAF5] hover:bg-[#EDF8F0] border-emerald-200/90 hover:border-emerald-400/80 shadow-2xs hover:shadow-xs",
    headerBg: "bg-emerald-100/50 border-emerald-200/70",
    footerBg: "bg-emerald-100/30 border-emerald-200/70",
    boxBg: "bg-white border-emerald-200/60 shadow-2xs",
    noteBg: "bg-white/95 border-emerald-200/60 shadow-2xs",
  },
  [ExchangeRequestStatus.REJECTED]: {
    cardBg: "bg-[#FFF5F5] hover:bg-[#FFEFEF] border-rose-200/90 hover:border-rose-400/80 shadow-2xs hover:shadow-xs",
    headerBg: "bg-rose-100/50 border-rose-200/70",
    footerBg: "bg-rose-100/30 border-rose-200/70",
    boxBg: "bg-white border-rose-200/60 shadow-2xs",
    noteBg: "bg-white/95 border-rose-200/60 shadow-2xs",
  },
  [ExchangeRequestStatus.CANCELLED]: {
    cardBg: "bg-white border-slate-200 shadow-2xs hover:shadow-xs",
    headerBg: "bg-slate-50/50 border-slate-100",
    footerBg: "bg-slate-50/50 border-slate-100",
    boxBg: "bg-white border-slate-200 shadow-2xs",
    noteBg: "bg-white border-slate-200 shadow-2xs",
  },
};

export interface RewardGridCardProps {
  request: TeacherExchangeRequestItem;
  checked: boolean;
  isProcessing: boolean;
  showClassName: boolean;
  onToggleSelect: (id: string) => void;
  onSelectRequest: (req: TeacherExchangeRequestItem) => void;
  onApproveAndDeliver: (req: TeacherExchangeRequestItem) => void;
  onReject: (req: TeacherExchangeRequestItem) => void;
}

/**
 * Memoized Grid Card: Cô lập re-render cho từng thẻ đổi quà
 */
export const RewardGridCard = memo(function RewardGridCard({
  request: req,
  checked,
  isProcessing,
  showClassName,
  onToggleSelect,
  onSelectRequest,
  onApproveAndDeliver,
  onReject,
}: RewardGridCardProps) {
  const isCash = req.choice_type === ExchangeChoiceType.CASH;
  const isSpinGift = req.choice_type === ExchangeChoiceType.SPIN_GIFT;
  const isGiftLike = isGiftChoiceType(req.choice_type);
  const isPending = req.status === ExchangeRequestStatus.PENDING;
  const theme =
    CARD_STATUS_THEMES[req.status] ??
    CARD_STATUS_THEMES[ExchangeRequestStatus.CANCELLED];

  return (
    <div
      className={cn(
        "rounded-2xl border transition-all flex flex-col justify-between overflow-hidden group",
        theme.cardBg
      )}
    >
      {/* 1. Header Card */}
      <div
        className={cn(
          "p-4 border-b flex items-start justify-between gap-3 transition-colors",
          theme.headerBg
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <input
            type="checkbox"
            aria-label={`Chọn yêu cầu của ${req.student_name}`}
            checked={checked}
            onChange={() => onToggleSelect(req.id)}
            className="w-4 h-4 rounded-sm border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer shrink-0"
          />
          <div className="w-10 h-10 rounded-full bg-white border border-slate-200/90 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs relative">
            {req.student_avatar ? (
              <Image
                src={req.student_avatar}
                alt={req.student_name}
                width={40}
                height={40}
                unoptimized
                style={{ height: "auto" }}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs font-bold text-slate-600 uppercase">
                {req.student_name.slice(0, 2)}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap min-w-0">
              <h3 className="font-bold text-[#0F172A] text-sm group-hover:text-[#0A62D6] transition-colors truncate">
                <StudentDisplayName name={req.student_name} />
              </h3>
              {showClassName && req.class_name && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-white/90 text-[#0A62D6] border border-blue-200/80 text-[10px] font-bold shrink-0">
                  {req.class_name}
                </span>
              )}
            </div>
            {req.phone_zalo ? (
              <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 mt-0.5 truncate">
                <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{req.phone_zalo}</span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="shrink-0">
          <RewardStatusBadge status={req.status} variant="card" />
        </div>
      </div>

      {/* 2. Body Card */}
      <div className="p-4 space-y-3 flex-1">
        <div
          className={cn(
            "p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors",
            theme.boxBg
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs border",
                isCash
                  ? "bg-emerald-50 text-emerald-600 border-emerald-200/80"
                  : isSpinGift
                    ? "bg-purple-50 text-purple-600 border-purple-200/80"
                    : "bg-orange-50 text-orange-600 border-orange-200/80"
              )}
            >
              {isCash ? (
                <Banknote className="w-5 h-5 stroke-[2.2]" />
              ) : isSpinGift ? (
                <Gift className="w-5 h-5 stroke-[2.2]" />
              ) : (
                <ShoppingBag className="w-5 h-5 stroke-[2.2]" />
              )}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider block text-slate-500">
                {getExchangeChoiceTypeLabel(req.choice_type)}
              </span>
              <span className="text-base font-black text-[#0F172A] tracking-tight truncate block">
                {req.amount_vnd.toLocaleString("vi-VN")} đ
              </span>
            </div>
          </div>

          {!isSpinGift && (
            <div className="text-right shrink-0">
              <span className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                Xu khấu trừ
              </span>
              <div className="inline-flex items-center gap-1 text-xs font-black text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200/90 shadow-2xs">
                <Image
                  src="/coin.webp"
                  alt="Xu"
                  width={13}
                  height={13}
                  unoptimized
                  style={{ height: "auto" }}
                  className="w-3.5 object-contain"
                />
                <span>-{req.coins_to_exchange.toLocaleString("vi-VN")}</span>
              </div>
            </div>
          )}
        </div>

        {isGiftLike && (
          <div
            className={cn(
              "p-3 rounded-xl border space-y-1.5 text-xs transition-colors",
              theme.noteBg
            )}
          >
            <RewardGiftLink url={req.shopee_product_url} label="Mở link món quà" />
            {req.shopee_note && (
              <p className="text-slate-600 line-clamp-2 text-xs italic leading-relaxed break-words">
                &ldquo;{req.shopee_note}&rdquo;
              </p>
            )}
          </div>
        )}

        {isCash && req.shopee_note && (
          <div
            className={cn(
              "p-3 rounded-xl border text-xs transition-colors",
              theme.noteBg
            )}
          >
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
              Ghi chú nhận tiền:
            </span>
            <p className="text-slate-700 text-xs line-clamp-2 leading-relaxed break-words">
              {req.shopee_note}
            </p>
          </div>
        )}

        {req.status === ExchangeRequestStatus.REJECTED && req.rejection_reason && (
          <div className="p-3 rounded-xl border border-rose-200/90 bg-white shadow-2xs text-xs space-y-1">
            <span className="text-[10px] font-bold text-rose-600 uppercase flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5 shrink-0" />
              Lý do từ chối:
            </span>
            <p className="text-rose-800 text-xs font-semibold leading-relaxed break-words">
              {req.rejection_reason}
            </p>
          </div>
        )}
      </div>

      {/* 3. Footer Card */}
      <div
        className={cn(
          "p-3 px-4 border-t flex items-center justify-between gap-2 transition-colors",
          theme.footerBg
        )}
      >
        <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>{formatDate(req.created_at)}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <Tooltip content="Xem chi tiết" side="top">
            <button
              type="button"
              onClick={() => onSelectRequest(req)}
              className="p-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0A62D6] border border-slate-200 transition-all shadow-2xs hover:shadow-xs cursor-pointer active:scale-95"
            >
              <Eye className="w-4 h-4" />
            </button>
          </Tooltip>

          {isPending && (
            <Tooltip content="Duyệt yêu cầu ngay" side="top">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => onApproveAndDeliver(req)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs hover:shadow-sm cursor-pointer active:scale-98 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                )}
                <span>Duyệt</span>
              </button>
            </Tooltip>
          )}

          {isPending && (
            <Tooltip
              content={
                isSpinGift ? "Từ chối (Hoàn hộp quà)" : "Từ chối (Hoàn xu)"
              }
              side="top"
            >
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => onReject(req)}
                className="p-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 border border-rose-200 transition-all shadow-2xs hover:shadow-xs cursor-pointer active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  );
});
