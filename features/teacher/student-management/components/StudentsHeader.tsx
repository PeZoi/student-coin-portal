"use client";

import { memo } from "react";
import { FileSpreadsheet, Plus } from "lucide-react";
import { useManageStudentsContext } from "@/features/teacher/student-management/contexts/ManageStudentsContext";

/**
 * Header của trang Quản lý học sinh toàn trường
 * - Tích hợp nút Xuất Excel (chia sheet theo từng lớp) và nút Thêm học sinh mới
 */
export const StudentsHeader = memo(function StudentsHeader() {
  const {
    handleOpenCreateStudent: onOpenCreate,
    handleOpenExportModal,
    studentsList,
  } = useManageStudentsContext();

  const hasActiveStudents = studentsList.some((s) => !s.is_deleted);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading tracking-tight">
          Quản lý học sinh
        </h1>
        <p className="hidden sm:block text-sm sm:text-[15px] text-[#475569] mt-1">
          Danh sách học sinh, phân bổ lớp học, bảo mật mã PIN và quản lý số dư.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 shrink-0">
        {hasActiveStudents && (
          <button
            type="button"
            onClick={() => handleOpenExportModal("all")}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 h-10 px-3 sm:px-4 rounded-xl bg-white hover:bg-emerald-50/70 text-[#0F172A] hover:text-emerald-800 border border-slate-300 hover:border-emerald-300 text-xs sm:text-sm font-semibold transition-all shadow-2xs cursor-pointer shrink-0 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="sm:hidden">Excel</span>
            <span className="hidden sm:inline">Xuất Excel</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenCreate}
          className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 h-10 px-3 sm:px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer active:scale-98 shrink-0 whitespace-nowrap ${
            !hasActiveStudents ? "col-span-2 sm:col-span-1" : ""
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="sm:hidden">Thêm học sinh</span>
          <span className="hidden sm:inline">Thêm học sinh mới</span>
        </button>
      </div>
    </div>
  );
});
