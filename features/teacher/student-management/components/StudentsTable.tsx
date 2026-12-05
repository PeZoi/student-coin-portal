import Image from "next/image";
import {
  Phone,
  Calendar,
  Clock,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
} from "lucide-react";
import { StudentSortField } from "@/features/teacher/student-management/types";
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
import { Tooltip } from "@/components/ui/tooltip";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { useManageStudentsContext } from "@/features/teacher/student-management/contexts/ManageStudentsContext";

export function StudentsTable() {
  const {
    paginatedStudents: items,
    sortField,
    sortDirection,
    handleSortToggle: onSortToggle,
    handleOpenEditStudent: onEdit,
    handleOpenTransactions: onOpenTransactions,
    handleOpenRewardsModal: onOpenRewards,
    handleOpenPetsModal: onOpenPets,
    handleToggleSelect,
    handleSelectAll,
    isSelected,
    isAllSelected,
    maxFailedAttempts,
  } = useManageStudentsContext();

  const allVisibleIds = items.map((i) => i.id);
  const isAllChecked = isAllSelected(allVisibleIds);

  const renderSortIcon = (field: StudentSortField) => {
    if (sortField !== field || sortDirection === "none") {
      return (
        <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 ml-1 shrink-0" />
      );
    }
    if (sortDirection === "asc") {
      return <ChevronUp className="w-3.5 h-3.5 text-[#0A62D6] ml-1 shrink-0" />;
    }
    return <ChevronDown className="w-3.5 h-3.5 text-[#0A62D6] ml-1 shrink-0" />;
  };

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {/* Cột Checkbox chọn tất cả (Cố định trái) */}
          <TableHead className="w-12 min-w-[48px] max-w-[48px] px-4 sticky left-0 z-20 bg-slate-50">
            <div className="flex items-center justify-center">
              <input
                type="checkbox"
                checked={isAllChecked}
                onChange={() => handleSelectAll(allVisibleIds)}
                className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer"
              />
            </div>
          </TableHead>

          {/* Cột Học sinh & SĐT phụ huynh (Cố định trái) */}
          <TableHead className="min-w-[220px] w-[220px] sticky left-12 z-20 bg-slate-50 shadow-[inset_-1px_0_0_#E2E8F0,4px_0_10px_-4px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              onClick={() => onSortToggle("full_name")}
              className="flex items-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Học sinh</span>
              {renderSortIcon("full_name")}
            </button>
          </TableHead>

          {/* Cột Quà & Thú cưng (Thay thế cột Lớp học) */}
          <TableHead className="min-w-[145px]" align="center">
            <button
              type="button"
              onClick={() => onSortToggle("redeemed_rewards_count")}
              className="flex items-center justify-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none mx-auto"
            >
              <span>Quà &amp; Thú cưng</span>
              {renderSortIcon("redeemed_rewards_count")}
            </button>
          </TableHead>

          {/* Cột Số xu (Ví / Tổng) */}
          <TableHead className="min-w-[145px]" align="center">
            <button
              type="button"
              onClick={() => onSortToggle("current_coins")}
              className="flex items-center justify-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none mx-auto whitespace-nowrap"
            >
              <span>Số xu (Ví / Tổng)</span>
              {renderSortIcon("current_coins")}
            </button>
          </TableHead>

          {/* Cột BXH tháng này */}
          <TableHead className="min-w-[190px]">
            <button
              type="button"
              onClick={() => onSortToggle("monthly_leaderboard")}
              className="flex items-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>BXH tháng này</span>
              {renderSortIcon("monthly_leaderboard")}
            </button>
          </TableHead>

          {/* Cột Trạng thái tài khoản & Bảo mật PIN (Đã gộp) */}
          <TableHead className="min-w-[140px]">
            <span className="text-xs font-bold text-slate-700 select-none">
              Trạng thái
            </span>
          </TableHead>

          {/* Cột Đăng nhập lần cuối */}
          <TableHead className="min-w-[150px]">
            <button
              type="button"
              onClick={() => onSortToggle("last_login_at")}
              className="flex items-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none"
            >
              <span>Lần cuối đăng nhập</span>
              {renderSortIcon("last_login_at")}
            </button>
          </TableHead>

          {/* Cột Ngày tham gia */}
          <TableHead className="min-w-[110px]">
            <button
              type="button"
              onClick={() => onSortToggle("created_at")}
              className="flex items-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none"
            >
              <span>Ngày vào lớp</span>
              {renderSortIcon("created_at")}
            </button>
          </TableHead>

          {/* Cột Thao tác (Cố định phải) */}
          <TableHead className="w-20 min-w-[84px] text-right pr-6 sticky right-0 z-20 bg-slate-50 shadow-[inset_1px_0_0_#E2E8F0,-4px_0_10px_-4px_rgba(15,23,42,0.04)]">
            <span className="text-xs font-bold text-slate-700 select-none whitespace-nowrap">
              Thao tác
            </span>
          </TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {items.map((student) => {
          const checked = isSelected(student.id);
          const avatarLetter = getStudentInitial(student.full_name);
          const stickyCellBg = checked
            ? "bg-[#EFF6FF]"
            : "bg-white group-hover:bg-[#F8FAFC]";

          return (
            <TableRow
              key={student.id}
              className={`group transition-colors ${
                checked
                  ? "bg-[#EFF6FF] hover:bg-[#EAF2FF]"
                  : "hover:bg-slate-50/70"
              }`}
            >
              {/* Checkbox dòng (Cố định trái) */}
              <TableCell
                className={`w-12 min-w-[48px] max-w-[48px] px-4 sticky left-0 z-10 transition-colors ${stickyCellBg}`}
              >
                <div className="flex items-center justify-center">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleSelect(student.id)}
                    className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer"
                  />
                </div>
              </TableCell>

              {/* Tên & SĐT phụ huynh (Cố định trái) */}
              <TableCell
                className={`min-w-[220px] w-[220px] sticky left-12 z-10 shadow-[inset_-1px_0_0_#E2E8F0,4px_0_10px_-4px_rgba(15,23,42,0.04)] transition-colors ${stickyCellBg}`}
              >
                <div className="flex items-center gap-3">
                  {student.avatar_url ? (
                    <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 shadow-2xs border border-slate-200 bg-slate-100 flex items-center justify-center relative">
                      <Image
                        src={student.avatar_url}
                        alt={student.full_name}
                        width={40}
                        height={40}
                        unoptimized
                        style={{ height: "auto" }}
                        className="w-full h-full object-cover"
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
                        {student.full_name}
                      </span>
                    ) : (
                      <Tooltip content={`Click để chỉnh sửa thông tin học sinh ${student.full_name}`} side="top">
                        <button
                          type="button"
                          onClick={() => onEdit?.(student)}
                          className="text-left font-bold text-xs sm:text-sm text-[#0F172A] hover:text-[#0A62D6] hover:underline transition-colors block truncate cursor-pointer"
                        >
                          {student.full_name}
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
                  onViewRewards={() => onOpenRewards?.(student)}
                  onViewPets={() => onOpenPets?.(student)}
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

              {/* Trạng thái học sinh (Gộp trạng thái tài khoản & Bảo mật PIN) */}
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
                  <span className="text-slate-400 text-xs italic">
                    Chưa đăng nhập
                  </span>
                )}
              </TableCell>

              {/* Ngày vào lớp */}
              <TableCell>
                <span className="text-xs text-[#475569] flex items-center gap-1 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>{formatDate(student.created_at)}</span>
                </span>
              </TableCell>

              {/* Cột Hành động (Cố định phải) */}
              <TableCell
                className={`text-right pr-6 sticky right-0 z-10 shadow-[inset_1px_0_0_#E2E8F0,-4px_0_10px_-4px_rgba(15,23,42,0.04)] transition-colors ${stickyCellBg}`}
              >
                <StudentRowActions item={student} />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

