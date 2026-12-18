"use client";

import { memo } from "react";
import Image from "next/image";
import { Phone, Calendar, Clock } from "lucide-react";
import { StudentItem } from "@/features/teacher/student-management/types";
import {
  StudentStatusBadge,
  StudentClassBadge,
  StudentCoinsBadge,
  StudentRewardsPetsBadges,
  StudentMonthlyLeaderboardBadge,
} from "@/features/teacher/student-management/components/StudentBadges";
import { StudentRowActions } from "./StudentRowActions";
import { getStudentInitial } from "@/features/teacher/student-management/constants";
import { formatDate } from "@/lib/date";
import { useManageStudentsContext } from "@/features/teacher/student-management/contexts/ManageStudentsContext";

interface StudentCardProps {
  item: StudentItem;
}

export const StudentCard = memo(function StudentCard({
  item,
}: StudentCardProps) {
  const {
    isSelected: checkSelected,
    handleToggleSelect: onToggleSelect,
    handleOpenEditStudent: onEdit,
    handleOpenTransactions: onOpenTransactions,
    handleOpenRewardsModal: onOpenRewards,
    handleOpenPetsModal: onOpenPets,
    maxFailedAttempts,
  } = useManageStudentsContext();

  const isSelected = checkSelected(item.id);
  const avatarLetter = getStudentInitial(item.full_name);

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 shadow-2xs transition-all ${
        isSelected
          ? "bg-[#EAF2FF]/30 border-[#0A62D6]/40"
          : "bg-white border-slate-200"
      }`}
    >
      {/* Hàng 1: Checkbox + Avatar + Tên + Badge Trạng thái */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <input
            type="checkbox"
            aria-label={`Chọn học sinh ${item.full_name}`}
            checked={isSelected}
            onChange={() => onToggleSelect(item.id)}
            className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer shrink-0"
          />

          {item.avatar_url ? (
            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 shadow-2xs border border-slate-200 bg-slate-100 relative">
              <Image
                src={item.avatar_url}
                alt={item.full_name}
                fill
                sizes="40px"
                className="object-cover"
                unoptimized
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
              {avatarLetter}
            </div>
          )}

          <div className="min-w-0">
            {item.is_deleted ? (
              <span className="font-bold text-sm text-slate-400 line-through block truncate">
                {item.full_name}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="text-left font-bold text-sm text-[#0F172A] hover:text-[#0A62D6] hover:underline transition-colors block truncate cursor-pointer"
              >
                {item.full_name}
              </button>
            )}
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] font-mono mt-0.5">
              <Phone className="w-3 h-3 text-slate-400" />
              <span>{item.phone_zalo || "-"}</span>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <StudentStatusBadge
            isActive={item.is_active}
            isDeleted={item.is_deleted}
            failedAttempts={item.failed_login_attempts}
            maxFailedAttempts={maxFailedAttempts}
            lockedUntil={item.locked_until}
            lockRemainingText={item.lock_remaining_text}
          />
        </div>
      </div>

      {/* Hàng 2: Lớp học & Thời gian (trái) + Heo Đất xu (phải) */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2 flex-wrap">
          <StudentClassBadge className={item.class_name} />
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{item.last_login_at || "Chưa đăng nhập"}</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{formatDate(item.created_at)}</span>
          </div>
        </div>
        <StudentCoinsBadge
          currentCoins={item.current_coins}
          totalEarnedCoins={item.total_earned_coins}
          onClick={() => onOpenTransactions(item)}
        />
      </div>

      {/* Hàng 2.5: Quà đã đổi, Thú cưng & BXH tháng (đồng bộ Desktop) */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 flex-wrap">
        <StudentRewardsPetsBadges
          redeemedCount={item.redeemed_rewards_count ?? 0}
          petsCount={item.pets_count ?? 0}
          onViewRewards={() => onOpenRewards(item)}
          onViewPets={() => onOpenPets(item)}
        />
        <StudentMonthlyLeaderboardBadge summary={item.monthly_leaderboard} />
      </div>

      {/* Hàng 3: Các nút thao tác */}
      <div className="pt-2 border-t border-slate-100">
        <StudentRowActions item={item} fullWidth />
      </div>
    </div>
  );
});
