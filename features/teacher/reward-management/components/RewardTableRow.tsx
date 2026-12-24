"use client";

import { memo } from "react";
import Image from "next/image";
import {
  Eye,
  Check,
  XCircle,
  MessageSquareQuote,
  Phone,
  Copy,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Tooltip } from "@/components/ui/tooltip";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import { cn } from "@/lib/utils";
import { TableRow, TableCell } from "@/components/ui/table";
import { TeacherExchangeRequestItem } from "../types";
import { ExchangeChoiceType, ExchangeRequestStatus } from "@/constants/rewards";
import { formatDate } from "@/lib/date";
import { isGiftChoiceType } from "../utils/rewardHelpers";
import {
  RewardChoiceBadge,
  RewardStatusBadge,
  RewardGiftLink,
} from "./RewardSharedBadges";

export interface RewardTableRowProps {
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
 * Memoized Table Row: Cô lập re-render khi tick checkbox, lọc hoặc duyệt từng dòng
 */
export const RewardTableRow = memo(function RewardTableRow({
  request: req,
  checked,
  isProcessing,
  showClassName,
  onToggleSelect,
  onSelectRequest,
  onApproveAndDeliver,
  onReject,
}: RewardTableRowProps) {
  const isSpinGift = req.choice_type === ExchangeChoiceType.SPIN_GIFT;
  const isGiftLike = isGiftChoiceType(req.choice_type);
  const isPending = req.status === ExchangeRequestStatus.PENDING;

  const handleCopyPhone = () => {
    if (!req.phone_zalo) return;
    void navigator.clipboard.writeText(req.phone_zalo);
    toast.success(`Đã sao chép SĐT ${req.phone_zalo}`);
  };

  return (
    <TableRow
      className={cn(
        "group transition-colors",
        checked ? "bg-[#EAF2FF]/50 hover:bg-[#EAF2FF]/70" : "hover:bg-slate-50/70"
      )}
    >
      {/* Cột 0: Checkbox chọn dòng */}
      <TableCell className="py-3 px-3 text-center">
        <input
          type="checkbox"
          aria-label={`Chọn yêu cầu của học sinh ${req.student_name}`}
          checked={checked}
          onChange={() => onToggleSelect(req.id)}
          className="w-4 h-4 rounded-sm border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer"
        />
      </TableCell>

      {/* Cột 1: Thông tin học sinh + SĐT + Tên lớp (khi xem nhiều lớp) */}
      <TableCell className="py-3 px-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs relative">
            {req.student_avatar ? (
              <Image
                src={req.student_avatar}
                alt={req.student_name}
                width={36}
                height={36}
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
            <div className="flex items-center gap-1.5 min-w-0">
              <StudentDisplayName
                name={req.student_name}
                className="font-bold text-xs sm:text-sm text-[#0F172A] group-hover:text-[#0A62D6] transition-colors truncate"
              />
              {showClassName && req.class_name && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-blue-50 text-[#0A62D6] border border-blue-200/80 text-[10px] font-bold shrink-0">
                  {req.class_name}
                </span>
              )}
            </div>
            {req.phone_zalo ? (
              <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 mt-0.5 truncate">
                <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{req.phone_zalo}</span>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  title="Sao chép SĐT"
                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-[#0A62D6] transition-opacity p-0.5 rounded cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </TableCell>

      {/* Cột 2: Hình thức đổi quà */}
      <TableCell className="py-3 px-3">
        <RewardChoiceBadge choiceType={req.choice_type} />
      </TableCell>

      {/* Cột 3: Xu quy đổi & Số tiền */}
      <TableCell className="py-3 px-3">
        <div className="font-extrabold text-[#0F172A] text-xs sm:text-sm tabular-nums truncate">
          {req.amount_vnd.toLocaleString("vi-VN")} đ
        </div>
        {!isSpinGift && (
          <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 mt-0.5 tabular-nums">
            <Image
              src="/coin.webp"
              alt="Xu"
              width={14}
              height={14}
              unoptimized
              style={{ height: "auto" }}
              className="w-3.5 h-3.5 object-contain shrink-0"
            />
            <span>-{req.coins_to_exchange.toLocaleString("vi-VN")}</span>
          </div>
        )}
      </TableCell>

      {/* Cột 4: Chi tiết / Link món quà */}
      <TableCell className="py-3 px-3">
        {isGiftLike ? (
          <div className="space-y-1.5 min-w-0">
            <RewardGiftLink url={req.shopee_product_url} />
            {req.shopee_note && (
              <p
                className="text-xs text-slate-600 leading-relaxed italic break-words"
                title={req.shopee_note}
              >
                &ldquo;{req.shopee_note}&rdquo;
              </p>
            )}
            {req.rejection_reason && (
              <div className="flex items-start gap-1 text-[11px] text-rose-600 font-semibold bg-rose-50/80 p-1.5 rounded-md border border-rose-200/70">
                <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-500" />
                <span>Từ chối: {req.rejection_reason}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="min-w-0 space-y-1">
            {req.shopee_note ? (
              <div
                className="flex items-start gap-1.5 text-xs text-slate-600 leading-relaxed break-words"
                title={req.shopee_note}
              >
                <MessageSquareQuote className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>{req.shopee_note}</span>
              </div>
            ) : (
              <span className="text-xs text-slate-400 italic">
                Tiền mặt tại lớp
              </span>
            )}
            {req.rejection_reason && (
              <div className="flex items-start gap-1 text-[11px] text-rose-600 font-semibold bg-rose-50/80 p-1.5 rounded-md border border-rose-200/70">
                <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-500" />
                <span>Từ chối: {req.rejection_reason}</span>
              </div>
            )}
          </div>
        )}
      </TableCell>

      {/* Cột 5: Trạng thái */}
      <TableCell className="py-3 px-3 text-center">
        <RewardStatusBadge status={req.status} variant="table" />
      </TableCell>

      {/* Cột 6: Thời gian */}
      <TableCell className="py-3 px-3">
        <div className="text-xs font-medium text-slate-700 truncate">
          {formatDate(req.created_at)}
        </div>
        {req.processor_name && (
          <div
            className="text-[11px] text-slate-400 truncate mt-0.5"
            title={`Bởi ${req.processor_name}`}
          >
            bởi {req.processor_name}
          </div>
        )}
      </TableCell>

      {/* Cột 7: Thao tác */}
      <TableCell align="right" className="py-3 pr-4 pl-2 text-right">
        <div className="inline-flex items-center justify-end gap-1.5">
          <Tooltip content="Xem chi tiết yêu cầu" side="top">
            <button
              type="button"
              onClick={() => onSelectRequest(req)}
              className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors cursor-pointer shrink-0 shadow-2xs flex items-center justify-center active:scale-95"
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
                className="w-8 h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shrink-0 shadow-xs flex items-center justify-center active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4 stroke-[2.5]" />
                )}
              </button>
            </Tooltip>
          )}

          {isPending && (
            <Tooltip
              content={
                isSpinGift
                  ? "Từ chối yêu cầu (Hoàn hộp quà)"
                  : "Từ chối yêu cầu (Hoàn xu)"
              }
              side="top"
            >
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => onReject(req)}
                className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer shrink-0 shadow-2xs flex items-center justify-center active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </Tooltip>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
});
