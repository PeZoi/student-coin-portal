"use client";

import { memo } from "react";
import { Phone, Mail, Clock } from "lucide-react";
import { TeacherStaffItem } from "@/features/teacher/teacher-management/types";
import {
  RoleBadge,
  TeacherStatusBadge,
  AssignedClassesList,
} from "./TeacherBadges";
import { TeacherRowActions } from "./TeacherRowActions";
import {
  getTeacherColor,
  getTeacherInitial,
} from "@/lib/teacher/teacherAvatar";
import { useManageTeachersContext } from "@/features/teacher/teacher-management/contexts/ManageTeachersContext";

interface TeacherCardProps {
  item: TeacherStaffItem;
}

export const TeacherCard = memo(function TeacherCard({
  item,
}: TeacherCardProps) {
  const {
    canSoftDelete,
    currentUserId,
    maxFailedAttempts,
    isSelected,
    handleToggleSelect,
    handleOpenEditTeacher,
  } = useManageTeachersContext();

  const isSelf = item.id === currentUserId;
  const checked = isSelected(item.id);
  const color = getTeacherColor(item.full_name);
  const initial = getTeacherInitial(item.full_name);

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 shadow-2xs transition-colors ${
        item.is_deleted
          ? "border-rose-200 bg-rose-50/20"
          : checked
          ? "border-[#0A62D6] bg-blue-50/20"
          : "border-slate-200 bg-white"
      }`}
    >
      {/* Hàng 1: Checkbox + Avatar + Họ tên + Vai trò + Trạng thái */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {canSoftDelete && (
            <input
              type="checkbox"
              checked={checked}
              disabled={isSelf}
              onChange={() => handleToggleSelect(item.id)}
              className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] accent-[#0A62D6] cursor-pointer shrink-0 disabled:opacity-35"
            />
          )}
          <div
            style={{ backgroundColor: color.bg, color: color.text }}
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold text-xs ${
              !item.is_active || item.is_deleted ? "opacity-60" : ""
            }`}
          >
            {initial}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              {item.is_deleted ? (
                <span className="text-left font-semibold text-sm leading-snug block truncate text-slate-400 line-through">
                  {item.full_name}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOpenEditTeacher(item)}
                  className={`text-left font-semibold text-sm leading-snug transition-colors cursor-pointer hover:underline hover:text-[#0A62D6] block truncate ${
                    item.is_active ? "text-[#0F172A]" : "text-slate-500"
                  }`}
                >
                  {item.full_name}
                </button>
              )}
              {isSelf && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-700 border border-sky-200 shrink-0">
                  Bạn
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <p className="text-xs font-mono text-slate-500">
                @{item.username}
              </p>
              <RoleBadge role={item.role} />
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <TeacherStatusBadge
            isActive={item.is_active}
            isDeleted={item.is_deleted}
            lockedUntil={item.locked_until}
            lockRemainingText={item.lock_remaining_text}
            failedAttempts={item.failed_login_attempts}
            maxFailedAttempts={maxFailedAttempts}
          />
        </div>
      </div>

      {/* Hàng 2: Lớp phụ trách */}
      <div className="pt-0.5">
        <AssignedClassesList classes={item.assigned_classes} />
      </div>

      {/* Hàng 3: Liên hệ */}
      <div className="flex items-center gap-3 flex-wrap text-[13px] text-slate-600 pt-2 border-t border-slate-100">
        {item.phone_zalo ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 tabular-nums">
            <Phone className="w-3.5 h-3.5 text-slate-400" />
            <span>{item.phone_zalo}</span>
          </span>
        ) : null}
        {item.email ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Mail className="w-3.5 h-3.5 text-slate-400" />
            <span>{item.email}</span>
          </span>
        ) : null}
        {!item.phone_zalo && !item.email && (
          <span className="text-xs text-slate-400 italic">
            Chưa cập nhật liên hệ
          </span>
        )}
      </div>

      {/* Hàng 4: Đăng nhập lần cuối & Ngày tạo */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-slate-500 pt-2 border-t border-slate-100 tabular-nums">
        <div className="inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>
            Đăng nhập:{" "}
            <strong className="font-medium text-slate-700">
              {item.last_login_at || "Chưa đăng nhập"}
            </strong>
          </span>
        </div>
        <div>
          <span>Ngày tạo: {item.created_at || "-"}</span>
        </div>
      </div>

      {/* Hàng 5: Thao tác */}
      <div className="pt-2 border-t border-slate-100">
        <TeacherRowActions item={item} fullWidth />
      </div>
    </div>
  );
});
