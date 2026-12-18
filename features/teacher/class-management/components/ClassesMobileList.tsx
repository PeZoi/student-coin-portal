"use client";

import { memo } from "react";
import { useTeacherClassesContext } from "@/features/teacher/class-management/contexts/TeacherClassesContext";
import { ClassCard } from "./ClassCard";

export const ClassesMobileList = memo(function ClassesMobileList() {
  const {
    paginatedClasses,
    canSoftDelete,
    isAllSelected,
    handleSelectAll,
  } = useTeacherClassesContext();

  const visibleIds = paginatedClasses.map((c) => c.id);
  const allVisibleSelected = isAllSelected(visibleIds);

  return (
    <div className="md:hidden p-4 space-y-3 bg-slate-50/50">
      {canSoftDelete && paginatedClasses.length > 0 && (
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer select-none px-1">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            onChange={() => handleSelectAll(visibleIds)}
            className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] accent-[#0A62D6] cursor-pointer"
          />
          <span>Chọn tất cả trang này ({paginatedClasses.length})</span>
        </label>
      )}
      {paginatedClasses.map((item) => (
        <ClassCard key={item.id} item={item} />
      ))}
    </div>
  );
});
