"use client";

import { memo } from "react";
import { useManageTeachersContext } from "@/features/teacher/teacher-management/contexts/ManageTeachersContext";
import { TeacherCard } from "./TeacherCard";

export const TeachersMobileList = memo(function TeachersMobileList() {
  const {
    paginatedTeachers,
    canSoftDelete,
    currentUserId,
    isAllSelected,
    handleSelectAll,
  } = useManageTeachersContext();

  const selectableIds = paginatedTeachers
    .filter((t) => t.id !== currentUserId)
    .map((t) => t.id);
  const allVisibleSelected =
    selectableIds.length > 0 && isAllSelected(selectableIds);

  return (
    <div className="md:hidden p-4 space-y-3 bg-slate-50/50">
      {canSoftDelete && selectableIds.length > 0 && (
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer select-none px-1">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            onChange={() => handleSelectAll(selectableIds)}
            className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] accent-[#0A62D6] cursor-pointer"
          />
          <span>Chọn tất cả trang này ({selectableIds.length})</span>
        </label>
      )}
      {paginatedTeachers.map((item) => (
        <TeacherCard key={item.id} item={item} />
      ))}
    </div>
  );
});
