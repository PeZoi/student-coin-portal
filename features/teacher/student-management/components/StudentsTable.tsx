"use client";

import { memo, useMemo } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { StudentSortField } from "@/features/teacher/student-management/types";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import { useManageStudentsContext } from "@/features/teacher/student-management/contexts/ManageStudentsContext";
import { StudentTableRow } from "./StudentTableRow";

export const StudentsTable = memo(function StudentsTable() {
  const {
    paginatedStudents: items,
    sortField,
    sortDirection,
    handleSortToggle: onSortToggle,
    handleOpenEditStudent: onEdit,
    handleOpenTransactions: onOpenTransactions,
    handleOpenRewardsModal: onOpenRewards,
    handleOpenPetsModal: onOpenPets,
    selectedIds,
    handleToggleSelect,
    handleSelectAll,
    isAllSelected,
    maxFailedAttempts,
  } = useManageStudentsContext();

  const allVisibleIds = useMemo(() => items.map((i) => i.id), [items]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const isAllChecked = isAllSelected(allVisibleIds);

  const renderSortIcon = (field: StudentSortField) => {
    if (sortField !== field || sortDirection === "none") {
      return (
        <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 ml-1 shrink-0" />
      );
    }
    if (sortDirection === "asc") {
      return (
        <ChevronUp className="w-3.5 h-3.5 text-[#0A62D6] ml-1 shrink-0" />
      );
    }
    return (
      <ChevronDown className="w-3.5 h-3.5 text-[#0A62D6] ml-1 shrink-0" />
    );
  };

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-12 min-w-[48px] max-w-[48px] px-4 sticky left-0 z-20 bg-slate-50">
            <div className="flex items-center justify-center">
              <input
                type="checkbox"
                aria-label="Chọn tất cả học sinh trang này"
                checked={isAllChecked}
                onChange={() => handleSelectAll(allVisibleIds)}
                className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer"
              />
            </div>
          </TableHead>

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

          <TableHead className="min-w-[140px]">
            <button
              type="button"
              onClick={() => onSortToggle("pin_status")}
              className="flex items-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Trạng thái</span>
              {renderSortIcon("pin_status")}
            </button>
          </TableHead>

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

          <TableHead className="w-24 min-w-[96px] text-right pr-6 sticky right-0 z-20 bg-slate-50 shadow-[inset_1px_0_0_#E2E8F0,-4px_0_10px_-4px_rgba(15,23,42,0.04)]">
            <span className="text-xs font-bold text-slate-700 select-none whitespace-nowrap">
              Thao tác
            </span>
          </TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {items.map((student) => (
          <StudentTableRow
            key={student.id}
            student={student}
            checked={selectedSet.has(student.id)}
            maxFailedAttempts={maxFailedAttempts}
            onToggleSelect={handleToggleSelect}
            onEdit={onEdit}
            onOpenTransactions={onOpenTransactions}
            onOpenRewards={onOpenRewards}
            onOpenPets={onOpenPets}
          />
        ))}
      </TableBody>
    </Table>
  );
});
