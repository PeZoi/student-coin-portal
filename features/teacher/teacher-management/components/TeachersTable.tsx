"use client";

import { memo } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { TeacherSortField } from "@/features/teacher/teacher-management/types";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import { useManageTeachersContext } from "@/features/teacher/teacher-management/contexts/ManageTeachersContext";
import { TeacherTableRow } from "./TeacherTableRow";

export const TeachersTable = memo(function TeachersTable() {
  const {
    canSoftDelete,
    currentUserId,
    maxFailedAttempts,
    paginatedTeachers: items,
    sortField,
    sortDirection,
    handleSortToggle: onSortToggle,
    handleOpenEditTeacher: onEdit,
    handleToggleSelect,
    handleSelectAll,
    isSelected,
    isAllSelected,
  } = useManageTeachersContext();

  const selectableIds = items
    .filter((i) => i.id !== currentUserId)
    .map((i) => i.id);
  const isAllChecked =
    selectableIds.length > 0 && isAllSelected(selectableIds);

  const renderSortIcon = (field: TeacherSortField) => {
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
          {canSoftDelete && (
            <TableHead className="w-12 px-4">
              <div className="flex items-center justify-center">
                <input
                  type="checkbox"
                  checked={isAllChecked}
                  disabled={selectableIds.length === 0}
                  onChange={() => handleSelectAll(selectableIds)}
                  className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer accent-[#0A62D6] disabled:opacity-40"
                />
              </div>
            </TableHead>
          )}

          <TableHead className="min-w-[180px]">
            <button
              type="button"
              onClick={() => onSortToggle("full_name")}
              className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Giáo viên</span>
              {renderSortIcon("full_name")}
            </button>
          </TableHead>

          <TableHead className="min-w-[170px] whitespace-nowrap">Thông tin liên hệ</TableHead>

          <TableHead className="min-w-[155px]">
            <button
              type="button"
              onClick={() => onSortToggle("assigned_classes")}
              className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Lớp phụ trách</span>
              {renderSortIcon("assigned_classes")}
            </button>
          </TableHead>

          <TableHead className="min-w-[130px] whitespace-nowrap">Trạng thái</TableHead>

          <TableHead className="min-w-[155px]">
            <button
              type="button"
              onClick={() => onSortToggle("last_login_at")}
              className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Lần cuối đăng nhập</span>
              {renderSortIcon("last_login_at")}
            </button>
          </TableHead>

          <TableHead className="min-w-[120px]">
            <button
              type="button"
              onClick={() => onSortToggle("created_at")}
              className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Ngày tạo</span>
              {renderSortIcon("created_at")}
            </button>
          </TableHead>

          <TableHead align="right" className="min-w-[120px] whitespace-nowrap">Thao tác</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {items.map((item) => (
          <TeacherTableRow
            key={item.id}
            item={item}
            checked={isSelected(item.id)}
            showCheckbox={canSoftDelete}
            isSelf={item.id === currentUserId}
            maxFailedAttempts={maxFailedAttempts}
            onToggleSelect={handleToggleSelect}
            onEdit={onEdit}
          />
        ))}
      </TableBody>
    </Table>
  );
});
