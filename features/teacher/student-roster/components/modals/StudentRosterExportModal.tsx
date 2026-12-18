"use client";

import { useState, useMemo } from "react";
import {
  FileSpreadsheet,
  Download,
  Users,
  CheckCircle2,
  ShieldAlert,
  Loader2,
  RotateCcw,
  Info,
} from "lucide-react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { useStudentRosterContext } from "../../contexts/StudentRosterContext";
import { StudentRosterStatusFilter } from "../../types";
import {
  buildDefaultRosterExportBaseName,
  sanitizeRosterExcelFileName,
} from "../../utils/rosterExportHelpers";

const EXPORT_SCOPE_OPTIONS: ReadonlyArray<{
  value: StudentRosterStatusFilter;
  title: string;
  description: string;
  icon: typeof Users;
  activeClass: string;
  iconClass: string;
  badgeClass: string;
}> = [
  {
    value: "all",
    title: "Tất cả đang lọc",
    description: "Toàn bộ học sinh đang hiển thị trong bảng",
    icon: Users,
    activeClass: "border-[#0A62D6] bg-blue-50/70 ring-2 ring-[#0A62D6]/15",
    iconClass: "bg-[#EAF2FF] text-[#0A62D6]",
    badgeClass: "bg-blue-100 text-[#0A62D6]",
  },
  {
    value: "active",
    title: "Đang hoạt động",
    description: "Học sinh có trạng thái mã PIN bình thường",
    icon: CheckCircle2,
    activeClass: "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/15",
    iconClass: "bg-emerald-100 text-emerald-700",
    badgeClass: "bg-emerald-100 text-emerald-800",
  },
  {
    value: "locked",
    title: "Cần hỗ trợ PIN",
    description: "Học sinh bị khóa PIN hoặc nhập sai nhiều lần",
    icon: ShieldAlert,
    activeClass: "border-rose-500 bg-rose-50/70 ring-2 ring-rose-500/15",
    iconClass: "bg-rose-100 text-rose-700",
    badgeClass: "bg-rose-100 text-rose-800",
  },
];

/**
 * Popup cấu hình Xuất Excel Danh sách Học sinh (chọn nhóm & đổi tên file ASCII không dấu)
 */
export function StudentRosterExportModal() {
  const {
    isExportModalOpen: isOpen,
    handleCloseExportModal: onClose,
    exportSource,
    students,
    filteredStudents,
    selectedIds,
    statusFilter,
    currentClassName,
    isExportingExcel,
    handleConfirmExportExcel,
  } = useStudentRosterContext();

  const sourceList = useMemo(() => {
    if (exportSource === "selected") {
      const selectedSet = new Set(selectedIds);
      return students.filter((s) => selectedSet.has(s.id));
    }
    return filteredStudents;
  }, [exportSource, selectedIds, students, filteredStudents]);

  const counts = useMemo(() => {
    let active = 0;
    let locked = 0;
    for (const s of sourceList) {
      if (s.pin_status === "locked" || s.pin_status === "failed_attempts") {
        locked += 1;
      } else {
        active += 1;
      }
    }
    return { all: sourceList.length, active, locked };
  }, [sourceList]);

  const [selectedScope, setSelectedScope] = useState<StudentRosterStatusFilter>(
    () => (counts[statusFilter] > 0 ? statusFilter : "all")
  );
  const [nowSnapshot] = useState(() => new Date());

  const defaultBaseName = useMemo(
    () =>
      buildDefaultRosterExportBaseName({
        className: currentClassName,
        scope: selectedScope,
        now: nowSnapshot,
      }),
    [currentClassName, selectedScope, nowSnapshot]
  );

  const [customFileName, setCustomFileName] = useState<string>(defaultBaseName);
  const [hasEditedFileName, setHasEditedFileName] = useState(false);

  if (!isOpen) return null;

  const activeCount = counts[selectedScope];
  const previewFileName = sanitizeRosterExcelFileName(
    customFileName,
    defaultBaseName
  );

  const handleSelectScope = (nextScope: StudentRosterStatusFilter) => {
    setSelectedScope(nextScope);
    if (!hasEditedFileName) {
      setCustomFileName(
        buildDefaultRosterExportBaseName({
          className: currentClassName,
          scope: nextScope,
          now: nowSnapshot,
        })
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeCount === 0 || isExportingExcel) return;
    await handleConfirmExportExcel({
      source: exportSource,
      scope: selectedScope,
      customFileName,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="xl">
      <form onSubmit={handleSubmit}>
        <ModalHeader
          icon={
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          }
          title="Xuất Danh Sách Học Sinh (.xlsx)"
          description={
            <span>
              Nguồn:{" "}
              <strong>
                {exportSource === "selected"
                  ? `${sourceList.length} học sinh đang chọn`
                  : `${sourceList.length} học sinh đang lọc trong bảng`}
              </strong>{" "}
              • {currentClassName}
            </span>
          }
          onClose={onClose}
        />

        <ModalBody className="p-5 space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700 block">
              1. Chọn nhóm học sinh muốn xuất Excel
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {EXPORT_SCOPE_OPTIONS.map((option) => {
                const Icon = option.icon;
                const count = counts[option.value];
                const isSelected = selectedScope === option.value;
                const isDisabled = count === 0;

                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleSelectScope(option.value)}
                    className={cn(
                      "p-3 rounded-xl border text-left transition-all flex flex-col gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
                      isSelected
                        ? option.activeClass
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                          option.iconClass
                        )}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span
                        className={cn(
                          "text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0",
                          isDisabled
                            ? "bg-slate-100 text-slate-500"
                            : option.badgeClass
                        )}
                      >
                        {count} HS
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-extrabold text-[#0F172A] block">
                        {option.title}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {option.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 flex items-start gap-2.5 text-xs text-blue-950">
            <Info className="w-4 h-4 text-[#0A62D6] shrink-0 mt-0.5" />
            <p>
              File Excel bao gồm đầy đủ 16 cột thống kê: số dư xu Heo Đất, tiến độ bài tập chi tiết, quà đã đổi, trạng thái PIN và thời gian đăng nhập gần nhất.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="roster-export-filename"
                className="text-xs font-bold text-slate-700"
              >
                2. Tên file tải về (tự động chuẩn hóa không dấu)
              </label>
              {hasEditedFileName && (
                <button
                  type="button"
                  onClick={() => {
                    setHasEditedFileName(false);
                    setCustomFileName(defaultBaseName);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0A62D6] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Tên mặc định</span>
                </button>
              )}
            </div>

            <div className="flex items-stretch rounded-xl border border-slate-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#0A62D6]/20 focus-within:border-[#0A62D6] transition-all">
              <input
                id="roster-export-filename"
                type="text"
                value={customFileName}
                onChange={(e) => {
                  setHasEditedFileName(true);
                  setCustomFileName(e.target.value);
                }}
                placeholder={defaultBaseName}
                className="flex-1 min-w-0 px-3.5 py-2 text-xs font-medium text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
              />
              <span className="px-3 py-2 bg-slate-100 border-l border-slate-200 text-xs font-bold text-slate-600 flex items-center select-none shrink-0">
                .xlsx
              </span>
            </div>

            <p className="text-[11px] text-slate-500 truncate">
              File lưu về:{" "}
              <strong className="text-slate-700">{previewFileName}</strong>
            </p>
          </div>
        </ModalBody>

        <ModalFooter className="flex items-center justify-end gap-2.5 p-4 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isExportingExcel}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all border border-slate-200 cursor-pointer shadow-2xs disabled:opacity-50"
          >
            Hủy bỏ
          </button>

          <button
            type="submit"
            disabled={activeCount === 0 || isExportingExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-98 disabled:opacity-50 disabled:pointer-events-none"
          >
            {isExportingExcel ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang tạo file...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Tải xuống Excel ({activeCount} HS)</span>
              </>
            )}
          </button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
