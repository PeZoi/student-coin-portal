"use client";

import { memo } from "react";
import Image from "next/image";
import { School, Users } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { TableRow, TableCell } from "@/components/ui/table";
import { TeacherClassItem } from "@/features/teacher/class-management/types";
import { WHEEL_ASSETS } from "@/constants";
import { formatDate } from "@/lib/date";
import { StatusBadge } from "./StatusBadge";
import { TeacherList } from "./TeacherList";
import { RowActions } from "./RowActions";

interface ClassTableRowProps {
  item: TeacherClassItem;
  checked: boolean;
  showCheckbox: boolean;
  onToggleSelect: (id: string) => void;
  onEdit: (item: TeacherClassItem) => void;
  onOpenStudents: (item: TeacherClassItem) => void;
}

export const ClassTableRow = memo(function ClassTableRow({
  item,
  checked,
  showCheckbox,
  onToggleSelect,
  onEdit,
  onOpenStudents,
}: ClassTableRowProps) {
  return (
    <TableRow
      className={`transition-colors ${
        item.is_deleted
          ? "bg-rose-50/20 hover:bg-rose-50/40"
          : checked
          ? "bg-[#EAF2FF]/40 hover:bg-[#EAF2FF]/60"
          : "hover:bg-slate-50/70"
      }`}
    >
      {showCheckbox && (
        <TableCell className="w-10 px-3 text-center">
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggleSelect(item.id)}
            className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer accent-[#0A62D6]"
          />
        </TableCell>
      )}

      {/* Tên lớp */}
      <TableCell>
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-slate-200/60 font-bold ${
              item.is_deleted
                ? "bg-rose-100 text-rose-600 border-rose-200"
                : item.is_active
                ? "bg-[#F1F5F9] text-[#64748B]"
                : "bg-[#F1F5F9] text-[#94A3B8]"
            }`}
          >
            <School className="w-4 h-4" />
          </div>
          {item.is_deleted ? (
            <span className="font-semibold text-sm select-text text-slate-500 line-through">
              {item.class_name}
            </span>
          ) : (
            <Tooltip content="Click để chỉnh sửa thông tin" side="top">
              <button
                type="button"
                onClick={() => onEdit(item)}
                className={`text-left font-semibold text-sm transition-colors cursor-pointer hover:underline hover:text-[#0A62D6] block truncate ${
                  item.is_active ? "text-[#0F172A]" : "text-slate-500"
                }`}
              >
                {item.class_name}
              </button>
            </Tooltip>
          )}
        </div>
      </TableCell>

      {/* Sĩ số */}
      <TableCell align="center" className="whitespace-nowrap">
        <Tooltip
          content={`Xem danh sách ${item.student_count} học sinh của ${item.class_name}`}
          side="top"
        >
          <button
            type="button"
            onClick={() => onOpenStudents(item)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer tabular-nums shadow-2xs group ${
              item.student_count > 0
                ? "bg-blue-50/80 text-[#0A62D6] border border-blue-200/70 hover:bg-[#EAF2FF] hover:border-blue-300"
                : "bg-slate-50 text-slate-400 border border-slate-200/60 hover:bg-slate-100 hover:text-slate-600"
            }`}
          >
            <Users
              className={`w-3.5 h-3.5 transition-colors ${
                item.student_count > 0
                  ? "text-[#0A62D6]"
                  : "text-slate-400 group-hover:text-slate-600"
              }`}
            />
            <span>{item.student_count}</span>
          </button>
        </Tooltip>
      </TableCell>

      {/* Tổng xu */}
      <TableCell align="center" className="whitespace-nowrap">
        {item.total_coins && item.total_coins > 0 ? (
          <Tooltip
            content={`Tổng ${item.total_coins.toLocaleString("vi-VN")} xu của lớp ${item.class_name}`}
            side="top"
          >
            <div className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50/90 border border-amber-200/80 text-amber-900 text-xs font-bold tabular-nums shadow-2xs cursor-default">
              <Image
                src={WHEEL_ASSETS.COIN}
                alt="Xu"
                width={15}
                height={15}
                unoptimized
                className="w-3.5 h-3.5 object-contain drop-shadow-xs shrink-0"
              />
              <span>{item.total_coins.toLocaleString("vi-VN")}</span>
            </div>
          </Tooltip>
        ) : (
          <Tooltip content="Lớp chưa có xu tích lũy" side="top">
            <div className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200/60 text-slate-400 text-xs font-medium tabular-nums cursor-default">
              <Image
                src={WHEEL_ASSETS.COIN}
                alt="Xu"
                width={15}
                height={15}
                unoptimized
                className="w-3.5 h-3.5 object-contain opacity-30 grayscale shrink-0"
              />
              <span>0</span>
            </div>
          </Tooltip>
        )}
      </TableCell>

      {/* Giáo viên phụ trách */}
      <TableCell>
        <TeacherList teachers={item.teachers} />
      </TableCell>

      {/* Trạng thái */}
      <TableCell>
        <StatusBadge isActive={item.is_active} isDeleted={item.is_deleted} />
      </TableCell>

      {/* Ngày tạo */}
      <TableCell className="text-[13px] font-sans font-medium text-slate-600 tabular-nums whitespace-nowrap">
        {formatDate(item.created_at)}
      </TableCell>

      {/* Thao tác */}
      <TableCell align="right" className="whitespace-nowrap">
        <RowActions item={item} />
      </TableCell>
    </TableRow>
  );
});
