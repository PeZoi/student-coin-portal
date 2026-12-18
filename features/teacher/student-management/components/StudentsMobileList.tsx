"use client";

import { memo, useMemo } from "react";
import { useManageStudentsContext } from "@/features/teacher/student-management/contexts/ManageStudentsContext";
import { StudentCard } from "./StudentCard";

/**
 * Danh sách thẻ học sinh hiển thị trên thiết bị di động (màn hình < md)
 */
export const StudentsMobileList = memo(function StudentsMobileList() {
  const { paginatedStudents, handleSelectAll, isAllSelected } =
    useManageStudentsContext();

  const visibleIds = useMemo(
    () => paginatedStudents.map((s) => s.id),
    [paginatedStudents]
  );
  const allChecked = isAllSelected(visibleIds);

  return (
    <div className="md:hidden p-4 space-y-3 bg-slate-50/50">
      {paginatedStudents.length > 0 && (
        <label className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer select-none shadow-2xs">
          <input
            type="checkbox"
            checked={allChecked}
            onChange={() => handleSelectAll(visibleIds)}
            className="w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer"
          />
          <span>
            Chọn tất cả {paginatedStudents.length} học sinh trên trang này
          </span>
        </label>
      )}
      {paginatedStudents.map((item) => (
        <StudentCard key={item.id} item={item} />
      ))}
    </div>
  );
});
