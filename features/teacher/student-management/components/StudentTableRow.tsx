"use client";

import { memo } from "react";
import Image from "next/image";
import { Phone, Calendar, Clock } from "lucide-react";
import { TableRow, TableCell } from "@/components/ui/table";
import { Tooltip } from "@/components/ui/tooltip";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import { formatDate } from "@/lib/date";
import { getStudentInitial } from "../constants";
import { StudentItem } from "../types";
import {
  StudentStatusBadge,
  StudentClassBadge,
  StudentCoinsBadge,
  StudentRewardsPetsBadges,
  StudentMonthlyLeaderboardBadge,
} from "./StudentBadges";
import { StudentRowActions } from "./StudentRowActions";

interface StudentTableRowProps {
  student: StudentItem;
  checked: boolean;
  maxFailedAttempts: number;
  onToggleSelect: (id: string) => void;
  onEdit: (student: StudentItem) => void;
  onOpenTransactions: (student: StudentItem) => void;
  onOpenRewards: (student: StudentItem) => void;
  onOpenPets: (student: StudentItem) => void;
}

/**
 * Memoized Table Row cho bảng Quản lý học sinh toàn trường
 * - Cô lập re-render khi tick chọn hoặc thao tác từng dòng
 */
export const StudentTableRow = memo(function StudentTableRow({
  student,
  checked,
  maxFailedAttempts,
  onToggleSelect,
  onEdit,
  onOpenTransactions,
  onOpenRewards,
  onOpenPets,
}: StudentTableRowProps) {
  const avatarLetter = getStudentInitial(student.full_name);
  const stickyCellBg = checked
    ? "bg-[#EFF6FF]"
    : "bg-white group-hover:bg-[#F8FAFC]";

  return (
    <TableRow
      className={`group transition-colors ${
        checked ? "bg-[#EFF6FF] hover:bg-[#EAF2FF]" : "hover:bg-slate-50/70"
      }`}
    >
      {/* Checkbox dòng (Cố định trái trên Desktop lg+) */}
      <TableCell
        className={`w-12 min-w-[48px] max-w-[48px] px-4 lg:sticky lg:left-0 lg:z-10 transition-colors ${stickyCellBg}`}
      >
        <div className="flex items-center justify-center">
          <input
            type="checkbox"
            aria-label={`Chọn học sinh ${student.full_name}`}
            checked={checked}
            onChange={() => onToggleSelect(student.id)}
            className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer"
          />
        </div>
      </TableCell>

      {/* Tên & SĐT phụ huynh (Cố định trái trên Desktop lg+) */}
      <TableCell
        className={`min-w-[200px] lg:min-w-[220px] lg:w-[220px] lg:sticky lg:left-12 lg:z-10 lg:shadow-[inset_-1px_0_0_#E2E8F0,4px_0_10px_-4px_rgba(15,23,42,0.04)] transition-colors ${stickyCellBg}`}
      >
        <div className="flex items-center gap-3">
          {student.avatar_url ? (
            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 shadow-2xs border border-slate-200 bg-slate-100 relative">
              <Image
                src={student.avatar_url}
                alt={student.full_name}
                fill
                sizes="40px"
                unoptimized
                className="object-cover"
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
              {avatarLetter}
            </div>
          )}
          <div className="min-w-0">
            {student.is_deleted ? (
              <span className="font-bold text-xs sm:text-sm text-slate-400 line-through block truncate">
                <StudentDisplayName name={student.full_name} />
              </span>
            ) : (
              <Tooltip
                content={`Click để chỉnh sửa thông tin học sinh ${student.full_name}`}
                side="top"
              >
                <button
                  type="button"
                  onClick={() => onEdit(student)}
                  className="text-left font-bold text-xs sm:text-sm text-[#0F172A] hover:text-[#0A62D6] hover:underline transition-colors block truncate cursor-pointer"
                >
                  <StudentDisplayName name={student.full_name} />
                </button>
              </Tooltip>
            )}
            <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-0.5">
              {student.phone_zalo ? (
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{student.phone_zalo}</span>
                </div>
              ) : null}

              <StudentClassBadge className={student.class_name} size="sm" />
            </div>
          </div>
        </div>
      </TableCell>

      {/* Quà & Thú cưng */}
      <TableCell align="center">
        <StudentRewardsPetsBadges
          redeemedCount={student.redeemed_rewards_count ?? 0}
          petsCount={student.pets_count ?? 0}
          onViewRewards={() => onOpenRewards(student)}
          onViewPets={() => onOpenPets(student)}
        />
      </TableCell>

      {/* Số xu (Ví / Tổng) */}
      <TableCell align="center">
        <StudentCoinsBadge
          currentCoins={student.current_coins}
          totalEarnedCoins={student.total_earned_coins}
          onClick={() => onOpenTransactions(student)}
        />
      </TableCell>

      {/* BXH tháng này */}
      <TableCell>
        <StudentMonthlyLeaderboardBadge summary={student.monthly_leaderboard} />
      </TableCell>

      {/* Trạng thái học sinh & Bảo mật PIN */}
      <TableCell>
        <StudentStatusBadge
          isActive={student.is_active}
          isDeleted={student.is_deleted}
          failedAttempts={student.failed_login_attempts}
          maxFailedAttempts={maxFailedAttempts}
          lockedUntil={student.locked_until}
          lockRemainingText={student.lock_remaining_text}
        />
      </TableCell>

      {/* Đăng nhập lần cuối */}
      <TableCell className="whitespace-nowrap">
        {student.last_login_at ? (
          <div className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-slate-700 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{student.last_login_at}</span>
          </div>
        ) : (
          <span className="text-slate-400 text-xs italic">Chưa đăng nhập</span>
        )}
      </TableCell>

      {/* Ngày vào lớp */}
      <TableCell>
        <span className="text-xs text-[#475569] flex items-center gap-1 font-medium">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>{formatDate(student.created_at)}</span>
        </span>
      </TableCell>

      {/* Cột Hành động (Cố định phải trên Desktop lg+) */}
      <TableCell
        className={`text-right pr-6 lg:sticky lg:right-0 lg:z-10 lg:shadow-[inset_1px_0_0_#E2E8F0,-4px_0_10px_-4px_rgba(15,23,42,0.04)] transition-colors ${stickyCellBg}`}
      >
        <StudentRowActions item={student} />
      </TableCell>
    </TableRow>
  );
});
