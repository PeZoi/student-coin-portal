"use client";

import { memo } from "react";
import Image from "next/image";
import {
  Phone,
  KeyRound,
  History,
  CheckCircle2,
  ShieldAlert,
  Award,
  Unlock,
  Loader2,
  Ban,
} from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { TableRow, TableCell } from "@/components/ui/table";
import {
  StudentCoinsBadge,
  StudentRewardsPetsBadges,
  StudentMonthlyLeaderboardBadge,
} from "@/features/teacher/student-management/components/StudentBadges";
import { TeacherRosterStudent } from "../types";
import { calculateStudentMissionProgress } from "../utils/missionProgress";

export interface StudentRosterRowProps {
  student: TeacherRosterStudent;
  isSelected: boolean;
  isUnlocking: boolean;
  maxFailedAttempts: number;
  onToggleSelect: (id: string) => void;
  onQuickAward: (student: TeacherRosterStudent) => void;
  onResetPin: (student: TeacherRosterStudent) => void;
  onUnlockPin: (student: TeacherRosterStudent) => void;
  onViewHistory: (student: TeacherRosterStudent) => void;
  onViewRedeemedRewards: (student: TeacherRosterStudent) => void;
  onViewStudentPets: (student: TeacherRosterStudent) => void;
  onViewMissions: (student: TeacherRosterStudent) => void;
}

/**
 * Memoized Table Row: Cô lập re-render khi tick checkbox, mở khóa hoặc thưởng xu từng dòng
 */
export const StudentRosterRow = memo(function StudentRosterRow({
  student: st,
  isSelected,
  isUnlocking,
  maxFailedAttempts,
  onToggleSelect,
  onQuickAward,
  onResetPin,
  onUnlockPin,
  onViewHistory,
  onViewRedeemedRewards,
  onViewStudentPets,
  onViewMissions,
}: StudentRosterRowProps) {
  const progress = calculateStudentMissionProgress({
    total: st.total_missions_count,
    approved: st.completed_missions_count,
    submitted: st.pending_missions_count,
    exempt: st.exempt_missions_count,
  });

  const stickyCellBg = isSelected
    ? "bg-[#F0F6FE]"
    : "bg-white group-hover:bg-[#F5F9FF]";

  const needsPinSupport =
    st.pin_status === "locked" || st.pin_status === "failed_attempts";

  return (
    <TableRow className={`group ${isSelected ? "bg-[#F0F6FE]" : ""}`}>
      {/* 1. Checkbox chọn học sinh */}
      <TableCell
        className={`w-12 min-w-[48px] max-w-[48px] px-4 sticky left-0 z-10 transition-colors ${stickyCellBg}`}
      >
        <div className="flex items-center justify-center">
          <input
            type="checkbox"
            aria-label={`Chọn học sinh ${st.full_name}`}
            checked={isSelected}
            onChange={() => onToggleSelect(st.id)}
            className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer"
          />
        </div>
      </TableCell>

      {/* 2. Thông tin Học sinh */}
      <TableCell
        className={`py-3.5 px-4 min-w-[220px] w-[220px] sticky left-12 z-10 shadow-[inset_-1px_0_0_#E2E8F0,4px_0_10px_-4px_rgba(15,23,42,0.04)] transition-colors ${stickyCellBg}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs relative">
            {st.avatar_url ? (
              <Image
                src={st.avatar_url}
                alt={st.full_name}
                width={40}
                height={40}
                unoptimized
                style={{ height: "auto" }}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs font-bold text-slate-600 uppercase">
                {st.full_name.slice(0, 2)}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div
              className="font-bold text-xs sm:text-sm text-[#0F172A] truncate"
              title={`${st.full_name} • Đăng nhập gần nhất: ${st.last_login_at}`}
            >
              {st.full_name}
            </div>
            {st.phone_zalo ? (
              <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{st.phone_zalo}</span>
              </div>
            ) : null}
          </div>
        </div>
      </TableCell>

      {/* 3. Số dư Heo Đất */}
      <TableCell className="py-3.5 px-4">
        <StudentCoinsBadge
          currentCoins={st.current_coins}
          totalEarnedCoins={st.total_earned_coins ?? st.current_coins}
          onClick={() => onViewHistory(st)}
        />
      </TableCell>

      {/* 4. BXH hiện tại trong tháng này */}
      <TableCell className="py-3.5 px-4">
        <StudentMonthlyLeaderboardBadge summary={st.monthly_leaderboard} />
      </TableCell>

      {/* 5. Quà đã đổi & Số thú cưng sở hữu */}
      <TableCell className="py-3 px-4 text-center">
        <StudentRewardsPetsBadges
          redeemedCount={st.redeemed_rewards_count}
          petsCount={st.pets_count ?? 0}
          onViewRewards={() => onViewRedeemedRewards(st)}
          onViewPets={() => onViewStudentPets(st)}
        />
      </TableCell>

      {/* 6. Tiến độ bài tập */}
      <TableCell className="py-3.5 px-4">
        <button
          type="button"
          onClick={() => onViewMissions(st)}
          className="w-full text-left p-1.5 -m-1.5 rounded-lg hover:bg-slate-100/80 active:bg-slate-200/70 transition-all cursor-pointer group"
          title="Bấm để xem danh sách bài tập đã giao của học sinh"
        >
          <div className="space-y-1.5 min-w-[155px] max-w-[185px]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#0F172A] group-hover:text-[#0A62D6] transition-colors">
                {progress.handled}/{progress.total} bài
              </span>
              <span className="text-[11px] font-bold text-emerald-600">
                {progress.progressPercent}%
              </span>
            </div>

            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60 flex">
              {progress.approvedPercent > 0 && (
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progress.approvedPercent}%` }}
                  title={`Đã duyệt: ${progress.approved} bài (${progress.approvedPercent}%)`}
                />
              )}
              {progress.submittedPercent > 0 && (
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${progress.submittedPercent}%` }}
                  title={`Chờ duyệt: ${progress.submitted} bài (${progress.submittedPercent}%)`}
                />
              )}
              {progress.exemptPercent > 0 && (
                <div
                  className="h-full bg-purple-500 transition-all duration-300"
                  style={{ width: `${progress.exemptPercent}%` }}
                  title={`Miễn làm: ${progress.exempt} bài (${progress.exemptPercent}%)`}
                />
              )}
            </div>

            {(progress.submitted > 0 || progress.unsubmitted > 0) && (
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                {progress.submitted > 0 && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200/80 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span>Chờ duyệt: {progress.submitted}</span>
                  </span>
                )}
                {progress.unsubmitted > 0 && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200/80 shrink-0">
                    <span>Chưa làm: {progress.unsubmitted}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </button>
      </TableCell>

      {/* 7. Trạng thái tài khoản & mã PIN */}
      <TableCell className="py-3.5 px-4">
        {!st.is_active ? (
          <Tooltip content="Tài khoản đang bị Quản trị viên tạm ngưng" side="top">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300 whitespace-nowrap cursor-default">
              <Ban className="w-3.5 h-3.5 text-slate-500" />
              <span>Tạm ngưng</span>
            </span>
          </Tooltip>
        ) : st.pin_status === "ok" ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Hoạt động</span>
          </span>
        ) : st.pin_status === "locked" ? (
          <Tooltip
            content={`Tài khoản tạm khóa do nhập sai PIN quá ${maxFailedAttempts} lần. Bấm Mở khóa hoặc Đặt lại PIN.`}
            side="top"
          >
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap cursor-default">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
              <span>Tạm khóa</span>
            </span>
          </Tooltip>
        ) : (
          <Tooltip
            content={`Đã nhập sai ${st.failed_login_attempts || 1}/${maxFailedAttempts} lần`}
            side="top"
          >
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap cursor-default">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>
                Sai {st.failed_login_attempts || 1}/{maxFailedAttempts} lần
              </span>
            </span>
          </Tooltip>
        )}
      </TableCell>

      {/* 8. Thao tác */}
      <TableCell
        align="right"
        className={`py-3.5 px-4 sticky right-0 z-10 shadow-[inset_1px_0_0_#E2E8F0,-4px_0_10px_-4px_rgba(15,23,42,0.04)] transition-colors ${stickyCellBg}`}
      >
        <div className="inline-flex items-center gap-1">
          <Tooltip content="Thưởng / Trừ xu & lượt quay" side="top">
            <button
              type="button"
              onClick={() => onQuickAward(st)}
              className="p-2 rounded-xl bg-slate-50 hover:bg-amber-50 hover:text-amber-700 border border-slate-200 text-slate-600 transition-colors shadow-2xs cursor-pointer active:scale-95"
            >
              <Award className="w-4 h-4" />
            </button>
          </Tooltip>

          {needsPinSupport && (
            <Tooltip content="Mở khóa PIN tức thì (giữ nguyên PIN cũ)" side="top">
              <button
                type="button"
                disabled={isUnlocking}
                onClick={() => onUnlockPin(st)}
                className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 transition-colors shadow-2xs cursor-pointer active:scale-95 disabled:opacity-60"
              >
                {isUnlocking ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Unlock className="w-4 h-4" />
                )}
              </button>
            </Tooltip>
          )}

          <Tooltip content="Cấp lại mã PIN mới cho học sinh" side="top">
            <button
              type="button"
              onClick={() => onResetPin(st)}
              className={`p-2 rounded-xl border transition-colors shadow-2xs cursor-pointer active:scale-95 ${
                st.pin_status === "locked"
                  ? "bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100"
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <KeyRound className="w-4 h-4" />
            </button>
          </Tooltip>

          <Tooltip content="Xem lịch sử sao kê xu" side="top">
            <button
              type="button"
              onClick={() => onViewHistory(st)}
              className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 transition-colors shadow-2xs cursor-pointer active:scale-95"
            >
              <History className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      </TableCell>
    </TableRow>
  );
});
