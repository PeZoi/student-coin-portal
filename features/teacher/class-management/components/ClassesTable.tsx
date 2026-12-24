"use client";

import { memo } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { SortField } from "@/features/teacher/class-management/types";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import { useTeacherClassesContext } from "@/features/teacher/class-management/contexts/TeacherClassesContext";
import { ClassTableRow } from "./ClassTableRow";

export const ClassesTable = memo(function ClassesTable() {
  const {
    paginatedClasses: items,
    sortField,
    sortDirection,
    handleSortToggle: onSortToggle,
    handleOpenEditClass: onEdit,
    handleOpenStudentsModal: onOpenStudents,
    canSoftDelete,
    isSelected,
    isAllSelected,
    handleToggleSelect,
    handleSelectAll,
  } = useTeacherClassesContext();

  const visibleIds = items.map((i) => i.id);
  const allVisibleSelected = isAllSelected(visibleIds);

  const renderSortIcon = (field: SortField) => {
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
          {canSoftDelete && (
            <TableHead className="w-10 px-3 text-center">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={() => handleSelectAll(visibleIds)}
                className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer accent-[#0A62D6]"
              />
            </TableHead>
          )}

          <TableHead className="min-w-[170px]">
            <button
              type="button"
              onClick={() => onSortToggle("class_name")}
              className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Tên lớp học</span>
              {renderSortIcon("class_name")}
            </button>
          </TableHead>

          <TableHead align="center" className="min-w-[90px]">
            <button
              type="button"
              onClick={() => onSortToggle("student_count")}
              className="inline-flex items-center justify-center gap-1 font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Sĩ số</span>
              {renderSortIcon("student_count")}
            </button>
          </TableHead>

          <TableHead align="center" className="min-w-[100px]">
            <button
              type="button"
              onClick={() => onSortToggle("total_coins")}
              className="inline-flex items-center justify-center gap-1 font-bold text-slate-600 hover:text-[#0A62D6] transition-colors cursor-pointer select-none whitespace-nowrap"
            >
              <span>Tổng xu</span>
              {renderSortIcon("total_coins")}
            </button>
          </TableHead>

          <TableHead className="min-w-[170px] whitespace-nowrap">Giáo viên phụ trách</TableHead>
          <TableHead className="min-w-[125px] whitespace-nowrap">Trạng thái</TableHead>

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
          <ClassTableRow
            key={item.id}
            item={item}
            checked={isSelected(item.id)}
            showCheckbox={canSoftDelete}
            onToggleSelect={handleToggleSelect}
            onEdit={onEdit}
            onOpenStudents={onOpenStudents}
          />
        ))}
      </TableBody>
    </Table>
  );
});
