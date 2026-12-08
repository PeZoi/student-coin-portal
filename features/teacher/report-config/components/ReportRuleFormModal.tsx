"use client";

import {
  Check,
  Clock,
  FileText,
  Mail,
  Save,
  School,
  Search,
  Send,
} from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { TeacherSelect, TeacherSelectOption } from "@/components/ui/TeacherSelect";
import { cn } from "@/lib/utils";
import {
  describeReportSchedule,
  REPORT_CONTENT_SECTIONS,
  REPORT_FREQUENCY_META,
  REPORT_WEEKDAYS,
} from "../constants";
import { useReportConfigContext } from "../contexts/ReportConfigContext";
import { useReportRuleForm } from "../hooks/useReportRuleForm";
import {
  ReportClassOption,
  ReportFrequency,
  ReportRuleFormState,
} from "../types";

const pad2 = (n: number) => String(n).padStart(2, "0");

const FREQUENCY_OPTIONS: TeacherSelectOption[] = (
  ["daily", "weekly", "monthly"] as ReportFrequency[]
).map((f) => ({
  value: f,
  label: REPORT_FREQUENCY_META[f].label,
}));

const WEEKDAY_OPTIONS: TeacherSelectOption[] = REPORT_WEEKDAYS.map((w) => ({
  value: String(w.value),
  label: w.label,
}));

const MONTH_DAY_OPTIONS: TeacherSelectOption[] = Array.from(
  { length: 31 },
  (_, i) => ({
    value: String(i + 1),
    label: `Ngày ${i + 1}`,
  })
);

const HOUR_OPTIONS: TeacherSelectOption[] = Array.from(
  { length: 24 },
  (_, i) => ({
    value: String(i),
    label: `${pad2(i)} giờ`,
  })
);

const MINUTE_OPTIONS: TeacherSelectOption[] = [0, 15, 30, 45].map((m) => ({
  value: String(m),
  label: `${pad2(m)} phút`,
}));

export function ReportRuleFormModal() {
  const {
    isFormOpen,
    editingRuleId,
    initialFormState,
    classes,
    handleCloseForm,
    handleSaveForm,
    handleOpenTestFromForm,
  } = useReportConfigContext();

  if (!isFormOpen) return null;

  return (
    <Modal isOpen={isFormOpen} onClose={handleCloseForm} maxWidth="3xl">
      <ModalHeader
        title={
          editingRuleId
            ? "Chỉnh sửa cấu hình gửi báo cáo"
            : "Thêm email nhận báo cáo mới"
        }
        description="Thiết lập địa chỉ email, danh sách lớp phụ trách, thời gian và nội dung báo cáo tự động"
        icon={<Mail className="w-5 h-5" />}
        onClose={handleCloseForm}
      />

      <ReportRuleFormBody
        key={editingRuleId ?? "create"}
        editingRuleId={editingRuleId}
        initialFormState={initialFormState}
        classes={classes}
        onCancel={handleCloseForm}
        onSave={handleSaveForm}
        onTest={handleOpenTestFromForm}
      />
    </Modal>
  );
}

interface ReportRuleFormBodyProps {
  editingRuleId: string | null;
  initialFormState: ReportRuleFormState;
  classes: ReportClassOption[];
  onCancel: () => void;
  onSave: (form: ReportRuleFormState) => void;
  onTest: (form: ReportRuleFormState) => void;
}

function ReportRuleFormBody({
  editingRuleId,
  initialFormState,
  classes,
  onCancel,
  onSave,
  onTest,
}: ReportRuleFormBodyProps) {
  const {
    formState,
    setFormState,
    classSearchQuery,
    setClassSearchQuery,
    filteredClasses,
    formError,
    toggleClassId,
    selectAllClasses,
    clearAllClasses,
    toggleSection,
    validateForm,
  } = useReportRuleForm({ initialFormState, classes });

  const handleSubmitClick = () => {
    if (!validateForm()) return;
    onSave({
      ...formState,
      email: formState.email.trim(),
      recipientName: formState.recipientName.trim(),
      note: formState.note.trim(),
    });
  };

  const handleTestClick = () => {
    if (!validateForm()) return;
    onTest(formState);
  };

  return (
    <>
      <ModalBody className="space-y-5">
        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {formError}
          </div>
        )}

        {/* Khối 1: Thông tin người nhận & Email */}
        <div className="rounded-2xl border border-slate-200 p-4 space-y-3.5 bg-slate-50/40">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-[#0A62D6]" />
              <span>1. Thông tin người nhận</span>
            </h3>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.enabled}
                onChange={(e) =>
                  setFormState({ ...formState, enabled: e.target.checked })
                }
                className="w-4 h-4 accent-[#0A62D6] cursor-pointer"
              />
              <span>Kích hoạt gửi tự động</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tên người nhận / Vai trò
              </label>
              <input
                type="text"
                value={formState.recipientName}
                onChange={(e) =>
                  setFormState({ ...formState, recipientName: e.target.value })
                }
                placeholder="VD: Cô Nguyễn Minh Anh hoặc Ban Giám Hiệu"
                className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Địa chỉ Email nhận báo cáo <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={formState.email}
                onChange={(e) =>
                  setFormState({ ...formState, email: e.target.value })
                }
                placeholder="VD: giaovien@truong.edu.vn"
                className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ghi chú (tùy chọn)
            </label>
            <input
              type="text"
              value={formState.note}
              onChange={(e) =>
                setFormState({ ...formState, note: e.target.value })
              }
              placeholder="VD: Gửi tổng kết đầu tuần cho khối tiểu học..."
              className="w-full h-9.5 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#0A62D6]"
            />
          </div>
        </div>

        {/* Khối 2: Chọn nhiều lớp học cho email này */}
        <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <School className="w-4 h-4 text-[#0A62D6]" />
              <span>
                2. Các lớp nhận báo cáo ({formState.classIds.length}/{classes.length})
              </span>
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={selectAllClasses}
                className="px-2.5 py-1 rounded-lg bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] font-bold cursor-pointer"
              >
                Chọn tất cả
              </button>
              <button
                type="button"
                onClick={clearAllClasses}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold cursor-pointer"
              >
                Bỏ chọn
              </button>
            </div>
          </div>

          {classes.length > 6 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={classSearchQuery}
                onChange={(e) => setClassSearchQuery(e.target.value)}
                placeholder="Tìm nhanh tên lớp..."
                className="w-full h-9 pl-8 pr-3 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:border-[#0A62D6]"
              />
            </div>
          )}

          {filteredClasses.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              Không có lớp học nào phù hợp.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
              {filteredClasses.map((cls) => {
                const isSelected = formState.classIds.includes(cls.id);
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => toggleClassId(cls.id)}
                    className={cn(
                      "flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer",
                      isSelected
                        ? "bg-[#EAF2FF] border-[#0A62D6]/50 text-[#0A62D6] shadow-2xs"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        {cls.class_name}
                      </div>
                      <div className="text-[10px] text-slate-500 tabular-nums">
                        {cls.student_count} học sinh
                      </div>
                    </div>
                    <span
                      className={cn(
                        "w-4.5 h-4.5 rounded-md flex items-center justify-center border shrink-0",
                        isSelected
                          ? "bg-[#0A62D6] border-[#0A62D6] text-white"
                          : "bg-white border-slate-300"
                      )}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Khối 3: Thời gian gửi tự động & Nội dung báo cáo */}
        <div className="rounded-2xl border border-slate-200 p-4 space-y-4 bg-slate-50/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#0A62D6]" />
              <span>3. Thời gian Cronjob kiểm tra &amp; gửi</span>
            </h3>
            <span className="text-[11px] font-bold text-[#0A62D6] bg-[#EAF2FF] px-2.5 py-1 rounded-full">
              {describeReportSchedule(formState)} (GMT+7)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <TeacherSelect
              label="Tần suất"
              size="sm"
              value={formState.frequency}
              onChange={(val) =>
                setFormState({
                  ...formState,
                  frequency: val as ReportFrequency,
                })
              }
              options={FREQUENCY_OPTIONS}
            />

            {formState.frequency === "weekly" && (
              <TeacherSelect
                label="Ngày trong tuần"
                size="sm"
                value={String(formState.dayOfWeek)}
                onChange={(val) =>
                  setFormState({ ...formState, dayOfWeek: Number(val) })
                }
                options={WEEKDAY_OPTIONS}
              />
            )}

            {formState.frequency === "monthly" && (
              <TeacherSelect
                label="Ngày trong tháng"
                size="sm"
                value={String(formState.dayOfMonth)}
                onChange={(val) =>
                  setFormState({ ...formState, dayOfMonth: Number(val) })
                }
                options={MONTH_DAY_OPTIONS}
              />
            )}

            <TeacherSelect
              label="Giờ gửi"
              size="sm"
              value={String(formState.sendHour)}
              onChange={(val) =>
                setFormState({ ...formState, sendHour: Number(val) })
              }
              options={HOUR_OPTIONS}
            />

            <TeacherSelect
              label="Phút"
              size="sm"
              value={String(formState.sendMinute)}
              onChange={(val) =>
                setFormState({ ...formState, sendMinute: Number(val) })
              }
              options={MINUTE_OPTIONS}
            />
          </div>

          {/* Nội dung báo cáo đính kèm */}
          <div className="pt-2 border-t border-slate-200/80 space-y-2.5">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#0A62D6]" />
              <span>Nội dung tổng hợp trong Email báo cáo</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {REPORT_CONTENT_SECTIONS.map((sec) => {
                const checked = formState.sections.includes(sec.id);
                return (
                  <label
                    key={sec.id}
                    className={cn(
                      "flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors",
                      checked
                        ? "bg-white border-[#0A62D6]/40"
                        : "bg-white/60 border-slate-200 hover:bg-white"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSection(sec.id)}
                      className="mt-0.5 w-4 h-4 accent-[#0A62D6] cursor-pointer shrink-0"
                    />
                    <div>
                      <div className="text-xs font-bold text-[#0F172A]">
                        {sec.label}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {sec.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </ModalBody>

      <ModalFooter className="justify-between flex-wrap gap-2">
        <button
          type="button"
          onClick={handleTestClick}
          className="inline-flex items-center gap-1.5 h-9.5 px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Xem trước &amp; Test gửi thử</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-9.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleSubmitClick}
            className="inline-flex items-center gap-1.5 h-9.5 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#084EB0] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{editingRuleId ? "Lưu thay đổi" : "Lưu cấu hình"}</span>
          </button>
        </div>
      </ModalFooter>
    </>
  );
}
