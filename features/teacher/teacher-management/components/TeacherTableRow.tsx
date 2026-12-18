"use client";

import { memo } from "react";
import { Phone, Mail, Clock } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { TableRow, TableCell } from "@/components/ui/table";
import { TeacherStaffItem } from "@/features/teacher/teacher-management/types";
import {
  getTeacherColor,
  getTeacherInitial,
} from "@/lib/teacher/teacherAvatar";
import {
  RoleBadge,
  TeacherStatusBadge,
  AssignedClassesList,
} from "./TeacherBadges";
import { TeacherRowActions } from "./TeacherRowActions";

interface TeacherTableRowProps {
  item: TeacherStaffItem;
  checked: boolean;
  showCheckbox: boolean;
  isSelf: boolean;
  maxFailedAttempts: number;
  onToggleSelect: (id: string) => void;
  onEdit: (item: TeacherStaffItem) => void;
}

export const TeacherTableRow = memo(function TeacherTableRow({
  item,
  checked,
  showCheckbox,
  isSelf,
  maxFailedAttempts,
  onToggleSelect,
  onEdit,
}: TeacherTableRowProps) {
  const color = getTeacherColor(item.full_name);
  const initial = getTeacherInitial(item.full_name);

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
        <TableCell className="w-12 px-4">
          <div className="flex items-center justify-center">
            <input
              type="checkbox"
              checked={checked}
              disabled={isSelf}
              onChange={() => onToggleSelect(item.id)}
              title={isSelf ? "Không thể chọn hàng loạt tài khoản của chính bạn" : undefined}
              className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer accent-[#0A62D6] disabled:opacity-35 disabled:cursor-not-allowed"
            />
          </div>
        </TableCell>
      )}

      {/* 1. Giáo viên & Vai trò */}
      <TableCell>
        <div className="flex items-center gap-3">
          <div
            style={{ backgroundColor: color.bg, color: color.text }}
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 font-bold text-xs ${
              !item.is_active || item.is_deleted ? "opacity-60" : ""
            }`}
          >
            {initial}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              {item.is_deleted ? (
                <span className="text-left font-semibold text-sm block truncate text-slate-400 line-through">
                  {item.full_name}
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
                    {item.full_name}
                  </button>
                </Tooltip>
              )}
              {isSelf && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-700 border border-sky-200 shrink-0">
                  Bạn
                </span>
              )}
              <RoleBadge role={item.role} />
            </div>
            <p className="text-xs font-mono text-slate-500 mt-0.5 truncate">
              @{item.username}
            </p>
          </div>
        </div>
      </TableCell>

      {/* 2. Liên hệ */}
      <TableCell>
        <div className="space-y-1 text-xs">
          {item.phone_zalo ? (
            <div className="inline-flex items-center gap-1.5 font-medium text-slate-700 tabular-nums">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{item.phone_zalo}</span>
            </div>
          ) : null}
          {item.email ? (
            <div className="flex items-center gap-1.5 text-slate-500">
              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate max-w-[180px]">{item.email}</span>
            </div>
          ) : null}
          {!item.phone_zalo && !item.email && (
            <span className="text-slate-400 italic">Chưa cập nhật</span>
          )}
        </div>
      </TableCell>

      {/* 3. Lớp phụ trách */}
      <TableCell>
        <AssignedClassesList classes={item.assigned_classes} />
      </TableCell>

      {/* 4. Trạng thái */}
      <TableCell>
        <TeacherStatusBadge
          isActive={item.is_active}
          isDeleted={item.is_deleted}
          lockedUntil={item.locked_until}
          lockRemainingText={item.lock_remaining_text}
          failedAttempts={item.failed_login_attempts}
          maxFailedAttempts={maxFailedAttempts}
        />
      </TableCell>

      {/* 5. Lần cuối đăng nhập */}
      <TableCell className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
        {item.last_login_at ? (
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{item.last_login_at}</span>
          </span>
        ) : (
          <span className="text-slate-400 italic">Chưa đăng nhập</span>
        )}
      </TableCell>

      {/* 6. Ngày tạo */}
      <TableCell className="text-[13px] font-medium text-slate-600 tabular-nums whitespace-nowrap">
        {item.created_at || "-"}
      </TableCell>

      {/* 7. Thao tác */}
      <TableCell align="right" className="whitespace-nowrap">
        <TeacherRowActions item={item} />
      </TableCell>
    </TableRow>
  );
});
