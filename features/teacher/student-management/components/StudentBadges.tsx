"use client";

import { memo } from "react";
import Image from "next/image";
import {
  ShieldAlert,
  School,
  Lock,
  Gift,
  PawPrint,
  Trophy,
  Flame,
  TrendingUp,
} from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { DEFAULT_AUTH_SECURITY_CONFIG } from "@/constants/system";
import { StudentMonthlyLeaderboardSummary } from "@/features/teacher/leaderboard/types";
import { DEFAULT_CLASS_LABEL } from "../constants";
import { useMinuteTicker } from "../hooks/useMinuteTicker";

/**
 * Tính toán thời gian khóa còn lại từ timestamp `locked_until`
 * - currentMinute: Số phút hiện tại (epoch minutes) từ useMinuteTicker (0 nếu đang SSR prerender)
 */
export function calculateLockRemainingText(
  lockedUntil: string | null | undefined,
  currentMinute?: number
): string | null {
  if (!lockedUntil || !currentMinute || currentMinute <= 0) return null;
  const target = new Date(lockedUntil).getTime();
  if (isNaN(target)) return null;

  const targetMinute = Math.ceil(target / 60000);
  const remainingMinutes = targetMinute - currentMinute;

  if (remainingMinutes <= 0) return null;
  if (remainingMinutes === 1) return "còn < 1 phút";
  if (remainingMinutes < 60) return `còn ${remainingMinutes} phút`;
  const hours = Math.floor(remainingMinutes / 60);
  const minutes = remainingMinutes % 60;
  return minutes > 0 ? `còn ${hours}h ${minutes}p` : `còn ${hours} giờ`;
}

/**
 * Component lá cô lập `useMinuteTicker`:
 * - Chỉ mount cho đúng các dòng học sinh có `lockedUntil` khác null
 * - Khi phút thay đổi, chỉ badge của học sinh đó re-render, hoàn toàn không re-render bảng
 */
function PinLockCountdownBadge({
  lockedUntil,
  fallbackText,
  failedAttempts,
  maxFailedAttempts,
}: {
  lockedUntil: string;
  fallbackText?: string | null;
  failedAttempts: number;
  maxFailedAttempts: number;
}) {
  const currentMinute = useMinuteTicker();
  const liveText =
    currentMinute > 0
      ? calculateLockRemainingText(lockedUntil, currentMinute)
      : fallbackText;

  if (liveText) {
    return (
      <Tooltip
        content={`Tài khoản đang bị tạm khóa do nhập sai mã PIN quá ${maxFailedAttempts} lần. Tự động mở ${liveText}.`}
        side="top"
      >
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap cursor-default">
          <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          <span>Khóa PIN ({liveText})</span>
        </span>
      </Tooltip>
    );
  }

  if (failedAttempts >= maxFailedAttempts) {
    return (
      <Tooltip
        content={`Đã nhập sai mã PIN ${failedAttempts}/${maxFailedAttempts} lần. Vui lòng mở khóa hoặc đặt lại mã PIN mới cho học sinh.`}
        side="top"
      >
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap cursor-default">
          <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          <span>
            Sai {failedAttempts}/{maxFailedAttempts} lần
          </span>
        </span>
      </Tooltip>
    );
  }

  if (failedAttempts > 0) {
    return (
      <Tooltip
        content={`Đã nhập sai mã PIN ${failedAttempts} lần. Nếu nhập sai đủ ${maxFailedAttempts} lần tài khoản sẽ bị tạm khóa.`}
        side="top"
      >
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap cursor-default">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>
            Sai {failedAttempts}/{maxFailedAttempts} lần
          </span>
        </span>
      </Tooltip>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#15803D] border border-[#ABEFC6] whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
      <span>Đang học</span>
    </span>
  );
}

interface StudentStatusBadgeProps {
  isActive: boolean;
  isDeleted?: boolean;
  failedAttempts?: number;
  maxFailedAttempts?: number;
  lockedUntil?: string | null;
  lockRemainingText?: string | null;
}

/**
 * Huy hiệu Trạng thái học sinh thông minh (memoized, dùng chung cho Quản lý Học sinh & Sổ lớp)
 */
export const StudentStatusBadge = memo(function StudentStatusBadge({
  isActive,
  isDeleted,
  failedAttempts = 0,
  maxFailedAttempts = DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts,
  lockedUntil,
  lockRemainingText,
}: StudentStatusBadgeProps) {
  if (isDeleted) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
        <span>Đã xóa</span>
      </span>
    );
  }

  if (!isActive) {
    return (
      <Tooltip content="Tài khoản học sinh đang tạm ngưng hoạt động" side="top">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap cursor-default">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          <span>Tạm ngưng</span>
        </span>
      </Tooltip>
    );
  }

  if (lockedUntil) {
    return (
      <PinLockCountdownBadge
        lockedUntil={lockedUntil}
        fallbackText={lockRemainingText}
        failedAttempts={failedAttempts}
        maxFailedAttempts={maxFailedAttempts}
      />
    );
  }

  if (failedAttempts >= maxFailedAttempts) {
    return (
      <Tooltip
        content={`Đã nhập sai mã PIN ${failedAttempts}/${maxFailedAttempts} lần. Vui lòng mở khóa hoặc đặt lại mã PIN mới cho học sinh.`}
        side="top"
      >
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap cursor-default">
          <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          <span>
            Sai {failedAttempts}/{maxFailedAttempts} lần
          </span>
        </span>
      </Tooltip>
    );
  }

  if (failedAttempts > 0) {
    return (
      <Tooltip
        content={`Đã nhập sai mã PIN ${failedAttempts} lần. Nếu nhập sai đủ ${maxFailedAttempts} lần tài khoản sẽ bị tạm khóa.`}
        side="top"
      >
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap cursor-default">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>
            Sai {failedAttempts}/{maxFailedAttempts} lần
          </span>
        </span>
      </Tooltip>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#15803D] border border-[#ABEFC6] whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
      <span>Đang học</span>
    </span>
  );
});

interface StudentClassBadgeProps {
  className: string;
  size?: "sm" | "md";
}

export const StudentClassBadge = memo(function StudentClassBadge({
  className,
  size = "md",
}: StudentClassBadgeProps) {
  const isUnassigned =
    !className || className === "—" || className === DEFAULT_CLASS_LABEL;
  const isSmall = size === "sm";

  if (isUnassigned) {
    return (
      <span
        className={`text-slate-400 italic whitespace-nowrap ${
          isSmall ? "text-[11px]" : "text-[13px]"
        }`}
      >
        {DEFAULT_CLASS_LABEL}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center bg-[#EAF2FF] text-[#0A62D6] border border-[#CFE1FB] whitespace-nowrap ${
        isSmall
          ? "gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold"
          : "gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
      }`}
    >
      <School
        className={`text-[#0A62D6] shrink-0 ${
          isSmall ? "w-2.5 h-2.5" : "w-3.5 h-3.5"
        }`}
      />
      <span>{className}</span>
    </span>
  );
});

interface StudentCoinsBadgeProps {
  currentCoins: number;
  totalEarnedCoins?: number;
  onClick?: () => void;
}

export const StudentCoinsBadge = memo(function StudentCoinsBadge({
  currentCoins,
  totalEarnedCoins,
  onClick,
}: StudentCoinsBadgeProps) {
  const current = currentCoins ?? 0;
  const total = totalEarnedCoins ?? current;

  const content = (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`inline-flex flex-col items-start justify-center py-1 px-2.5 rounded-xl border shadow-2xs min-w-[110px] select-none transition-all ${
        onClick
          ? "bg-slate-50 border-slate-200/90 hover:border-amber-400 hover:bg-amber-50/70 hover:shadow-xs active:scale-98 cursor-pointer group"
          : "bg-slate-50 border-slate-200/80 cursor-default"
      }`}
    >
      <div className="inline-flex items-center gap-1.5 text-amber-900">
        <Image
          src={WHEEL_ASSETS.COIN}
          alt="Ví xu"
          width={15}
          height={15}
          unoptimized
          style={{ height: "auto" }}
          className={`w-3.5 h-3.5 object-contain shrink-0 drop-shadow-xs ${
            onClick ? "group-hover:scale-110 transition-transform" : ""
          }`}
        />
        <span className="font-heading font-black text-xs tabular-nums text-amber-950">
          {current.toLocaleString("vi-VN")}
        </span>
        <span className="text-[12px] font-bold text-amber-700">ví</span>
      </div>

      <div className="w-full h-[1px] bg-slate-200/70 my-0.5" />

      <div className="inline-flex items-center gap-1.5 text-slate-600">
        <Image
          src={WHEEL_ASSETS.COIN}
          alt="Tổng xu"
          width={14}
          height={14}
          unoptimized
          style={{ height: "auto" }}
          className="w-3.5 h-3.5 object-contain shrink-0 opacity-80"
        />
        <span className="font-heading font-bold text-xs tabular-nums text-slate-700">
          {total.toLocaleString("vi-VN")}
        </span>
        <span className="text-[12px] font-bold text-slate-500">tổng</span>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <Tooltip content="Click để xem lịch sử giao dịch ví xu Heo Đất" side="top">
        {content}
      </Tooltip>
    );
  }

  return content;
});

interface StudentRewardsPetsBadgesProps {
  redeemedCount: number;
  petsCount: number;
  onViewRewards?: () => void;
  onViewPets?: () => void;
}

export const StudentRewardsPetsBadges = memo(
  function StudentRewardsPetsBadges({
    redeemedCount,
    petsCount,
    onViewRewards,
    onViewPets,
  }: StudentRewardsPetsBadgesProps) {
    return (
      <div className="flex flex-col items-center gap-1.5">
        {redeemedCount > 0 ? (
          <Tooltip
            content="Bấm để xem chi tiết các món quà và tiền mặt đã đổi"
            side="top"
          >
            <button
              type="button"
              onClick={onViewRewards}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#EAF2FF] text-[#0A62D6] border border-[#BFDBFE] hover:bg-[#D8E8FE] hover:border-[#93C5FD] shadow-2xs active:scale-95 transition-all cursor-pointer whitespace-nowrap group"
            >
              <Gift
                className="w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform"
                aria-hidden="true"
              />
              <span>{redeemedCount} phần quà</span>
            </button>
          </Tooltip>
        ) : (
          <span className="text-xs text-slate-400 italic whitespace-nowrap">
            Chưa đổi quà
          </span>
        )}

        {petsCount > 0 ? (
          <Tooltip content="Xem túi đồ thú cưng & nhật ký EXP" side="top">
            <button
              type="button"
              onClick={onViewPets}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 hover:border-purple-300 shadow-2xs active:scale-95 transition-all cursor-pointer group"
            >
              <PawPrint
                className="w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform"
                aria-hidden="true"
              />
              <span>{petsCount} thú cưng</span>
            </button>
          </Tooltip>
        ) : (
          <span className="text-xs text-slate-400 italic whitespace-nowrap">
            Chưa có thú cưng
          </span>
        )}
      </div>
    );
  }
);

interface StudentMonthlyLeaderboardBadgeProps {
  summary?: StudentMonthlyLeaderboardSummary | null;
}

export const StudentMonthlyLeaderboardBadge = memo(
  function StudentMonthlyLeaderboardBadge({
    summary,
  }: StudentMonthlyLeaderboardBadgeProps) {
    if (!summary || summary.topCoinsRank === null) {
      return (
        <span className="text-xs text-slate-400 italic whitespace-nowrap">
          Chưa xếp hạng
        </span>
      );
    }

    const isTopThreeCoins = summary.topCoinsRank <= 3;
    const deltaText =
      summary.deltaCoins !== null
        ? ` • ${summary.deltaCoins >= 0 ? "+" : ""}${summary.deltaCoins.toLocaleString("vi-VN")} xu so với tháng trước`
        : "";

    const tooltipContent = [
      `Top Xu tháng: Hạng ${summary.topCoinsRank}/${summary.topCoinsTotal} (${summary.monthlyEarnedCoins.toLocaleString("vi-VN")} xu)`,
      summary.progressGroup === "leaders" && summary.progressRank !== null
        ? `Tiến bộ (Nhóm Dẫn Đầu): Hạng ${summary.progressRank}/${summary.progressTotal}${deltaText}`
        : summary.progressGroup === "risers" && summary.progressRank !== null
          ? `Tiến bộ (Nhóm Vươn Lên): Hạng ${summary.progressRank}/${summary.progressTotal}${deltaText}`
          : "BXH Tiến Bộ: Chưa mở",
    ].join(" | ");

    return (
      <Tooltip content={tooltipContent} side="top">
        <div className="inline-flex flex-col items-start justify-center py-1 px-2.5 rounded-xl border border-slate-200/80 bg-slate-50 shadow-2xs min-w-[152px] select-none cursor-default">
          <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Trophy
              className={`w-3.5 h-3.5 shrink-0 ${
                isTopThreeCoins ? "text-amber-500" : "text-[#0A62D6]"
              }`}
              aria-hidden="true"
            />
            <span
              className={`font-heading font-black text-xs tabular-nums ${
                isTopThreeCoins ? "text-amber-700" : "text-[#0A62D6]"
              }`}
            >
              #{summary.topCoinsRank}
            </span>
            <span className="text-slate-300 text-[11px]">•</span>
            <span className="font-heading font-bold text-xs tabular-nums text-slate-800">
              {summary.monthlyEarnedCoins.toLocaleString("vi-VN")}
            </span>
            <Image
              src={WHEEL_ASSETS.COIN}
              alt="Xu tháng"
              width={14}
              height={14}
              unoptimized
              style={{ height: "auto" }}
              className="w-3.5 h-3.5 object-contain shrink-0"
            />
          </div>

          <div className="w-full h-[1px] bg-slate-200/70 my-0.5" />

          {summary.progressGroup === "leaders" &&
          summary.progressRank !== null ? (
            <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Flame
                className="w-3.5 h-3.5 text-amber-500 shrink-0"
                aria-hidden="true"
              />
              <span className="text-[11px] font-medium text-slate-600">
                Dẫn đầu
              </span>
              <span className="font-heading font-bold text-[11px] text-slate-800 tabular-nums">
                #{summary.progressRank}
              </span>
            </div>
          ) : summary.progressGroup === "risers" &&
            summary.progressRank !== null ? (
            <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <TrendingUp
                className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                aria-hidden="true"
              />
              <span className="text-[11px] font-medium text-slate-600">
                Vươn lên
              </span>
              <span className="font-heading font-bold text-[11px] text-slate-800 tabular-nums">
                #{summary.progressRank}
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-slate-400 italic whitespace-nowrap">
              Tiến bộ: Chưa mở
            </span>
          )}
        </div>
      </Tooltip>
    );
  }
);
