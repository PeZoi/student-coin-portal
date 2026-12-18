"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  Loader2,
  Sparkles,
  Users,
} from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import {
  removeVietnameseAccents,
  sanitizeRosterExcelFileName,
} from "@/features/teacher/student-roster/utils/rosterExportHelpers";
import { useManageStudentsContext } from "../../contexts/ManageStudentsContext";
import {
  buildDefaultManageStudentsExportBaseName,
  ManageStudentsExcelScope,
} from "../../services/manageStudentsExcelService";
import { DEFAULT_CLASS_LABEL } from "../../constants";

export function ManageStudentsExportModal() {
  const {
    isExportModalOpen,
    handleCloseExportModal,
    exportInitialSource,
    studentsList,
    filteredStudents,
    selectedIds,
    selectedClassLabel,
    exportProgress,
    handleConfirmExportExcel,
  } = useManageStudentsContext();

  if (!isExportModalOpen) return null;

  return (
    <ManageStudentsExportDialogContent
      key={`${exportInitialSource}-${selectedIds.length}-${filteredStudents.length}`}
      initialScope={
        exportInitialSource === "selected" && selectedIds.length === 0
          ? "all"
          : exportInitialSource
      }
      studentsList={studentsList}
      filteredStudents={filteredStudents}
      selectedIds={selectedIds}
      selectedClassLabel={selectedClassLabel}
      exportProgress={exportProgress}
      onClose={handleCloseExportModal}
      onConfirm={handleConfirmExportExcel}
    />
  );
}

interface ContentProps {
  initialScope: ManageStudentsExcelScope;
  studentsList: ReturnType<typeof useManageStudentsContext>["studentsList"];
  filteredStudents: ReturnType<
    typeof useManageStudentsContext
  >["filteredStudents"];
  selectedIds: string[];
  selectedClassLabel: string;
  exportProgress: ReturnType<
    typeof useManageStudentsContext
  >["exportProgress"];
  onClose: () => void;
  onConfirm: ReturnType<
    typeof useManageStudentsContext
  >["handleConfirmExportExcel"];
}

function ManageStudentsExportDialogContent({
  initialScope,
  studentsList,
  filteredStudents,
  selectedIds,
  selectedClassLabel,
  exportProgress,
  onClose,
  onConfirm,
}: ContentProps) {
  const isExporting = Boolean(exportProgress);

  const activeAllStudents = useMemo(
    () => studentsList.filter((s) => !s.is_deleted),
    [studentsList]
  );

  const [scope, setScope] = useState<ManageStudentsExcelScope>(initialScope);
  const [splitByClass, setSplitByClass] = useState<boolean>(true);
  const [fileNameInput, setFileNameInput] = useState<string>(() =>
    buildDefaultManageStudentsExportBaseName({
      scope: initialScope,
      classFilterLabel: selectedClassLabel,
    })
  );
  const [isCustomName, setIsCustomName] = useState<boolean>(false);

  const targetStudents = useMemo(() => {
    if (scope === "selected") {
      const selectedSet = new Set(selectedIds);
      return studentsList.filter((s) => selectedSet.has(s.id));
    }
    if (scope === "filtered") return filteredStudents;
    return activeAllStudents;
  }, [scope, selectedIds, studentsList, filteredStudents, activeAllStudents]);

  const classGroupCount = useMemo(() => {
    const names = new Set<string>();
    for (const s of targetStudents) {
      names.add(s.class_name?.trim() || DEFAULT_CLASS_LABEL);
    }
    return names.size;
  }, [targetStudents]);

  const defaultBaseName = useMemo(
    () =>
      buildDefaultManageStudentsExportBaseName({
        scope,
        classFilterLabel: selectedClassLabel,
      }),
    [scope, selectedClassLabel]
  );

  const finalFileNamePreview = sanitizeRosterExcelFileName(
    fileNameInput,
    defaultBaseName
  );

  const handleScopeChange = (nextScope: ManageStudentsExcelScope) => {
    setScope(nextScope);
    if (!isCustomName) {
      setFileNameInput(
        buildDefaultManageStudentsExportBaseName({
          scope: nextScope,
          classFilterLabel: selectedClassLabel,
        })
      );
    }
  };

  const handleFileNameChange = (raw: string) => {
    const asciiSafe = removeVietnameseAccents(raw);
    setFileNameInput(asciiSafe);
    setIsCustomName(asciiSafe.trim().length > 0);
  };

  const handleClose = () => {
    if (!isExporting) onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetStudents.length === 0 || isExporting) return;
    void onConfirm({
      scope,
      splitByClass: classGroupCount > 1 ? splitByClass : false,
      customFileName: finalFileNamePreview,
    });
  };

  return (
    <Modal maxWidth="lg" onClose={handleClose} disabled={isExporting}>
      <ModalHeader
        icon={<FileSpreadsheet className="w-5 h-5 text-emerald-600" />}
        title="Xuất danh sách học sinh ra Excel"
        description="Xuất đầy đủ hồ sơ, số dư Heo Đất, BXH tháng và tự động tách sheet theo từng lớp"
        onClose={handleClose}
        disabled={isExporting}
      />

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        <ModalBody className="space-y-4">
          {/* 1. Phạm vi dữ liệu */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              1. Chọn phạm vi học sinh cần xuất
            </label>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={isExporting || activeAllStudents.length === 0}
                onClick={() => handleScopeChange("all")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 disabled:opacity-50 ${
                  scope === "all"
                    ? "bg-emerald-50/70 border-emerald-400 ring-2 ring-emerald-500/15"
                    : "bg-white border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Users
                    className={`w-4 h-4 shrink-0 ${
                      scope === "all" ? "text-emerald-600" : "text-slate-400"
                    }`}
                  />
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-[#0F172A]">
                      Toàn bộ học sinh toàn trường (đang hoạt động)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Tự động tạo Sheet Tổng hợp + tách riêng từng lớp học thành
                      từng sheet
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0 tabular-nums">
                  {activeAllStudents.length} em
                </span>
              </button>

              <button
                type="button"
                disabled={isExporting || filteredStudents.length === 0}
                onClick={() => handleScopeChange("filtered")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 disabled:opacity-50 ${
                  scope === "filtered"
                    ? "bg-emerald-50/70 border-emerald-400 ring-2 ring-emerald-500/15"
                    : "bg-white border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      scope === "filtered"
                        ? "text-emerald-600"
                        : "text-slate-400"
                    }`}
                  />
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-[#0F172A]">
                      Theo bộ lọc &amp; tìm kiếm hiện tại
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Chỉ xuất đúng danh sách đang hiển thị ({selectedClassLabel})
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0 tabular-nums">
                  {filteredStudents.length} em
                </span>
              </button>

              {selectedIds.length > 0 && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleScopeChange("selected")}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 disabled:opacity-50 ${
                    scope === "selected"
                      ? "bg-emerald-50/70 border-emerald-400 ring-2 ring-emerald-500/15"
                      : "bg-white border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles
                      className={`w-4 h-4 shrink-0 ${
                        scope === "selected"
                          ? "text-emerald-600"
                          : "text-slate-400"
                      }`}
                    />
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-[#0F172A]">
                        Các học sinh đang tick chọn
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Xuất riêng nhóm học sinh vừa chọn trên bảng
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 shrink-0 tabular-nums">
                    {selectedIds.length} em
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* 2. Tùy chọn chia Sheet theo từng lớp */}
          {classGroupCount > 1 && (
            <label
              className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none flex items-start gap-3 ${
                splitByClass
                  ? "bg-blue-50/70 border-[#0A62D6]/40 ring-2 ring-[#0A62D6]/10"
                  : "bg-slate-50 border-slate-200 hover:bg-slate-100/70"
              } ${isExporting ? "opacity-60 pointer-events-none" : ""}`}
            >
              <input
                type="checkbox"
                checked={splitByClass}
                onChange={(e) => setSplitByClass(e.target.checked)}
                disabled={isExporting}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer shrink-0"
              />
              <div className="flex-1 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                  <Layers className="w-3.5 h-3.5 text-[#0A62D6]" />
                  <span>
                    Chia riêng mỗi lớp thành 1 Sheet ({classGroupCount} lớp)
                  </span>
                </div>
                <p className="text-slate-600 mt-0.5 text-[11.5px] leading-relaxed">
                  Tạo thêm 1 Sheet{" "}
                  <strong className="text-[#0F172A]">Tong_hop_Toan_truong</strong>{" "}
                  ở đầu file và {classGroupCount} Sheet chi tiết từng lớp học.
                </p>
              </div>
            </label>
          )}

          {/* 3. Tên file Excel không dấu */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Tên file tải xuống (tự động bỏ dấu tiếng Việt)
              </label>
              {isCustomName && !isExporting && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomName(false);
                    setFileNameInput(defaultBaseName);
                  }}
                  className="text-[11px] font-semibold text-[#0A62D6] hover:underline cursor-pointer"
                >
                  Khôi phục tên mặc định
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                disabled={isExporting}
                value={fileNameInput}
                onChange={(e) => handleFileNameChange(e.target.value)}
                placeholder={defaultBaseName}
                className="w-full h-10 pl-3.5 pr-14 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm font-mono text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20 disabled:bg-slate-50"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 select-none">
                .xlsx
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              File tải về:{" "}
              <span className="font-mono font-semibold text-slate-700">
                {finalFileNamePreview}
              </span>
            </p>
          </div>

          {/* 4. Loading Progress Bar mượt mà khi đang xử lý các Sheet */}
          {exportProgress && (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/70 border border-emerald-200 space-y-2.5 shadow-2xs animate-in fade-in duration-150">
              <div className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 font-bold text-emerald-900 min-w-0">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
                  <span className="truncate">{exportProgress.stepLabel}</span>
                </div>
                <span className="font-heading font-black text-emerald-700 tabular-nums shrink-0">
                  {exportProgress.percent}%
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-white/90 border border-emerald-200/80 overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-[#0A62D6] transition-all duration-300 ease-out"
                  style={{ width: `${Math.max(6, exportProgress.percent)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-medium text-emerald-700 tabular-nums">
                <span>
                  Tiến độ sheet: {exportProgress.processedSheets}/
                  {exportProgress.totalSheets} sheet
                </span>
                <span>{targetStudents.length} học sinh</span>
              </div>
            </div>
          )}
        </ModalBody>

        <ModalFooter
          showCancel
          cancelLabel="Đóng"
          onCancel={handleClose}
          cancelDisabled={isExporting}
          showSubmit
          submitType="submit"
          submitLabel={`Xuất ${targetStudents.length} học sinh`}
          submittingLabel="Đang tạo file Excel..."
          submitVariant="emerald"
          isSubmitting={isExporting}
          submitDisabled={targetStudents.length === 0 || isExporting}
        />
      </form>
    </Modal>
  );
}
