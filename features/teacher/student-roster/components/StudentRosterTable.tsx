"use client";

import { memo, useMemo } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { StudentRosterSortField } from "../types";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { useStudentRosterContext } from "../contexts/StudentRosterContext";
import { StudentRosterRow } from "./StudentRosterRow";

export const StudentRosterTable = memo(function StudentRosterTable() {
  const {
    paginatedStudents: students,
    selectedIds,
    isAllSelected,
    handleToggleSelect,
    handleSelectAll,
    sortField,
    sortOrder,
    handleSortToggle: onSortToggle,
    handleQuickAward,
    handleResetPin,
    handleUnlockPin,
    unlockingId,
    handleViewHistory,
    handleViewRedeemedRewards,
    handleViewStudentPets,
    handleViewMissions,
    maxFailedAttempts,
  } = useStudentRosterContext();

  const visibleIds = useMemo(() => students.map((s) => s.id), [students]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const isAllChecked = isAllSelected(visibleIds);

  const renderSortIcon = (field: StudentRosterSortField) => {
    if (sortField !== field || sortOrder === "none") {
      return (
        <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 ml-1 shrink-0" />
      );
    }
    if (sortOrder === "asc") {
      return <ChevronUp className="w-3.5 h-3.5 text-[#0A62D6] ml-1 shrink-0" />;
    }
    return <ChevronDown className="w-3.5 h-3.5 text-[#0A62D6] ml-1 shrink-0" />;
  };

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-12 min-w-[48px] max-w-[48px] px-3 lg:px-4 lg:sticky lg:left-0 lg:z-20 bg-slate-50">
            <div className="flex items-center justify-center">
              <input
                type="checkbox"
                aria-label="Chọn tất cả học sinh trên trang"
                disabled={visibleIds.length === 0}
                checked={isAllChecked}
                onChange={() => handleSelectAll(visibleIds)}
                className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer disabled:opacity-40"
              />
            </div>
          </TableHead>

          <TableHead className="min-w-[155px] lg:min-w-[220px] lg:w-[220px] lg:sticky lg:left-12 lg:z-20 bg-slate-50 lg:shadow-[inset_-1px_0_0_#E2E8F0,4px_0_10px_-4px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              onClick={() => onSortToggle("full_name")}
              className="flex items-center font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Học sinh</span>
              {renderSortIcon("full_name")}
            </button>
          </TableHead>

          <TableHead className="min-w-[155px]">
            <button
              type="button"
              onClick={() => onSortToggle("current_coins")}
              className="flex items-center font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Số dư ví</span>
              {renderSortIcon("current_coins")}
            </button>
          </TableHead>

          <TableHead className="min-w-[190px]">
            <button
              type="button"
              onClick={() => onSortToggle("monthly_leaderboard")}
              className="flex items-center font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>BXH tháng này</span>
              {renderSortIcon("monthly_leaderboard")}
            </button>
          </TableHead>

          <TableHead className="min-w-[130px] text-center">
            <button
              type="button"
              onClick={() => onSortToggle("redeemed_rewards_count")}
              className="w-full flex items-center justify-center font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Quà &amp; Thú cưng</span>
              {renderSortIcon("redeemed_rewards_count")}
            </button>
          </TableHead>

          <TableHead className="min-w-[195px]">
            <button
              type="button"
              onClick={() => onSortToggle("completed_missions_count")}
              className="flex items-center font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none"
            >
              <span>Tiến độ bài tập</span>
              {renderSortIcon("completed_missions_count")}
            </button>
          </TableHead>

          <TableHead className="min-w-[150px]">
            <span className="font-bold text-slate-600 select-none">
              Trạng thái / PIN
            </span>
          </TableHead>

          <TableHead
            align="right"
            className="min-w-[140px] lg:min-w-[165px] lg:sticky lg:right-0 lg:z-20 bg-slate-50 lg:shadow-[inset_1px_0_0_#E2E8F0,-4px_0_10px_-4px_rgba(15,23,42,0.04)]"
          >
            <span className="font-bold text-slate-600 select-none whitespace-nowrap">
              Thao tác
            </span>
          </TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {students.length === 0 ? (
          <TableRow>
            <TableCell colSpan={8} className="py-12 text-center text-slate-500">
              <div className="flex flex-col items-center justify-center gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  Không tìm thấy học sinh nào phù hợp
                </span>
                <span className="text-xs text-slate-400">
                  Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc
                </span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          students.map((st) => (
            <StudentRosterRow
              key={st.id}
              student={st}
              isSelected={selectedSet.has(st.id)}
              isUnlocking={unlockingId === st.id}
              maxFailedAttempts={maxFailedAttempts}
              onToggleSelect={handleToggleSelect}
              onQuickAward={handleQuickAward}
              onResetPin={handleResetPin}
              onUnlockPin={handleUnlockPin}
              onViewHistory={handleViewHistory}
              onViewRedeemedRewards={handleViewRedeemedRewards}
              onViewStudentPets={handleViewStudentPets}
              onViewMissions={handleViewMissions}
            />
          ))
        )}
      </TableBody>
    </Table>
  );
});
