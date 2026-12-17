"use client";

import { ReactNode } from "react";
import Image from "next/image";
import {
  Check,
  Copy,
  Plus,
  Pencil,
  Sparkles,
  GraduationCap,
  Bot,
  Send,
  Clock,
  UserCheck,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import { TeacherSelect } from "@/components/ui/TeacherSelect";
import {
  MissionSubmissionType,
  DEFAULT_MISSION_FORM_VALUES,
} from "@/constants";
import {
  TeacherMissionItem,
  MissionFormValues,
  MissionAvailableClass,
} from "../../types";
import {
  SUBMISSION_TYPE_OPTIONS,
  AI_GRADING_FOCUS_OPTIONS,
  AUTO_APPROVE_OPERATOR_OPTIONS,
} from "../../constants";
import { useManageMissionsContext } from "../../contexts/ManageMissionsContext";
import { useMissionForm } from "../../hooks/useMissionForm";
import { MissionDateTimePicker } from "./MissionDateTimePicker";

export function MissionFormModal() {
  const {
    isMissionFormOpen,
    editingMission,
    duplicatingMission,
    formKey,
    handleCloseMissionForm,
    handleMissionFormSubmit,
    isSubmitting,
    availableClasses,
  } = useManageMissionsContext();

  if (!isMissionFormOpen) return null;

  const modalKey = editingMission
    ? `${editingMission.id}-edit-${formKey}`
    : duplicatingMission
      ? `${duplicatingMission.id}-dup-${formKey}`
      : `create-new-mission-${formKey}`;

  return (
    <MissionFormDialogContent
      key={modalKey}
      editingMission={editingMission}
      duplicatingMission={duplicatingMission}
      availableClasses={availableClasses}
      onClose={handleCloseMissionForm}
      onSubmit={handleMissionFormSubmit}
      isSubmitting={isSubmitting}
    />
  );
}

interface MissionFormDialogContentProps {
  editingMission: TeacherMissionItem | null;
  duplicatingMission: TeacherMissionItem | null;
  availableClasses: MissionAvailableClass[];
  onClose: () => void;
  onSubmit: (values: MissionFormValues) => Promise<boolean>;
  isSubmitting: boolean;
}

function MissionFormDialogContent({
  editingMission,
  duplicatingMission,
  availableClasses,
  onClose,
  onSubmit,
  isSubmitting,
}: MissionFormDialogContentProps) {
  const {
    targetClass,
    activeWorkspaceClassId,
    formValues,
    errorMsg,
    updateField,
    handleToggleAssignedClass,
    handleSelectAllClasses,
    handleSelectOnlyCurrentClass,
    handleToggleGradingFocus,
    handleFormSubmit,
  } = useMissionForm({
    editingMission,
    duplicatingMission,
    availableClasses,
    onSubmit,
  });

  const isMultiClassSelectionAvailable =
    !editingMission && availableClasses.length > 1;
  const selectedClassCount = formValues.assigned_class_ids.length;
  const allClassesSelected =
    availableClasses.length > 0 &&
    selectedClassCount === availableClasses.length;
  const totalSelectedStudents = availableClasses
    .filter((c) => formValues.assigned_class_ids.includes(c.id))
    .reduce((sum, c) => sum + c.student_count, 0);

  const modalTitle = editingMission
    ? "Chỉnh sửa bài tập"
    : duplicatingMission
      ? "Nhân bản bài tập mới"
      : "Giao bài tập mới cho học sinh";

  return (
    <Modal maxWidth="2xl" onClose={onClose} disabled={isSubmitting}>
      <ModalHeader
        icon={
          editingMission ? (
            <Pencil className="w-5 h-5" />
          ) : duplicatingMission ? (
            <Copy className="w-5 h-5" />
          ) : (
            <Plus className="w-5 h-5" />
          )
        }
        title={modalTitle}
        description="Thiết lập nội dung bài tập, mức thưởng xu Heo Đất và hạn chót nộp bài"
        onClose={onClose}
        disabled={isSubmitting}
      />

      <ModalBody className="max-h-[75dvh] overflow-y-auto space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}

        {/* Thông tin lớp học nhận bài tập: Tạo/Nhân bản hỗ trợ tick chọn nhiều lớp (mỗi lớp 1 bài độc lập) */}
        {isMultiClassSelectionAvailable ? (
          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#0A62D6] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4.5 h-4.5" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-blue-700 block uppercase tracking-wider">
                    Chọn lớp học nhận bài ({selectedClassCount}/
                    {availableClasses.length} lớp • {totalSelectedStudents} HS)
                  </span>
                  <span className="text-[11px] text-slate-600 block">
                    Mỗi lớp được chọn sẽ tạo 1 bài tập riêng biệt để dễ chỉnh
                    hạn nộp và quản lý độc lập.
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!allClassesSelected && (
                  <button
                    type="button"
                    onClick={handleSelectAllClasses}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-100/70 text-[#0A62D6] border border-blue-200 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Chọn tất cả
                  </button>
                )}
                {selectedClassCount > 1 && activeWorkspaceClassId && (
                  <button
                    type="button"
                    onClick={handleSelectOnlyCurrentClass}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    Chỉ lớp hiện tại
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {availableClasses.map((cls) => {
                const isSelected = formValues.assigned_class_ids.includes(
                  cls.id
                );
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => handleToggleAssignedClass(cls.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                      isSelected
                        ? "bg-[#0A62D6] text-white border-[#0A62D6] shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-white"
                    )}
                  >
                    <span
                      className={cn(
                        "w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors",
                        isSelected
                          ? "bg-white/20 border-white/40 text-white"
                          : "bg-slate-50 border-slate-300 text-transparent"
                      )}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                    <span>{cls.class_name}</span>
                    <span
                      className={cn(
                        "text-[11px] font-medium tabular-nums",
                        isSelected ? "text-blue-100" : "text-slate-400"
                      )}
                    >
                      ({cls.student_count} HS)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-100 text-[#0A62D6] flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-blue-600 block uppercase tracking-wider">
                  Lớp học nhận bài tập
                </span>
                <span className="text-sm font-bold text-slate-800 truncate block">
                  {targetClass
                    ? `${targetClass.class_name} (${targetClass.student_count} học sinh)`
                    : "Chưa có lớp học được chọn"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 1. Hình thức nộp bài */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Hình thức nộp bài <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SUBMISSION_TYPE_OPTIONS.map((opt) => {
              const active = formValues.submission_type === opt.type;
              return (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => updateField("submission_type", opt.type)}
                  className={cn(
                    "p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer text-left",
                    active
                      ? "bg-[#F0F6FE] border-[#0A62D6] ring-2 ring-[#0A62D6]/20 shadow-2xs"
                      : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  )}
                >
                  <div
                    className={cn(
                      "w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border",
                      opt.bgClass,
                      opt.borderClass
                    )}
                  >
                    <Image
                      src={opt.iconSrc}
                      alt={opt.label}
                      width={36}
                      height={36}
                      unoptimized
                      style={{ height: "auto" }}
                      className="w-8 h-8 object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "text-xs font-bold block",
                        active ? "text-[#0A62D6]" : "text-slate-800"
                      )}
                    >
                      {opt.label}
                    </span>
                    <span className="text-[11px] text-slate-500 line-clamp-1 block mt-0.5">
                      {opt.description}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Tên bài tập */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Tên bài tập <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={formValues.title}
            onChange={(e) => updateField("title", e.target.value)}
            placeholder="VD: Viết đoạn văn (5-7 câu) miêu tả hoạt động cuối tuần"
            className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
          />
        </div>

        {/* 3. Hướng dẫn làm bài */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Hướng dẫn làm bài cho học sinh (Tùy chọn)
          </label>
          <textarea
            rows={3}
            value={formValues.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Mô tả các bước thực hiện và yêu cầu chụp ảnh trang vở hoặc kết quả để học sinh dễ làm..."
            className="w-full p-3 rounded-xl bg-white border border-slate-300 text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20 resize-none leading-relaxed"
          />
        </div>

        {/* 4. Mức thưởng Xu Heo Đất */}
        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2.5">
          <label className="block text-xs font-bold text-amber-900 uppercase tracking-wider">
            Khung thưởng Heo Đất (Số xu học sinh nhận được)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-amber-900 mb-1">
                Xu tối thiểu
              </label>
              <input
                type="number"
                min={0}
                max={formValues.max_reward_coins}
                value={formValues.min_reward_coins}
                onChange={(e) =>
                  updateField(
                    "min_reward_coins",
                    Math.max(0, Number(e.target.value) || 0)
                  )
                }
                className="w-full h-9 px-3 rounded-xl bg-white border border-amber-300 text-sm font-bold text-amber-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-amber-900 mb-1">
                Xu tối đa
              </label>
              <input
                type="number"
                min={1}
                value={formValues.max_reward_coins}
                onChange={(e) =>
                  updateField(
                    "max_reward_coins",
                    Math.max(0, Number(e.target.value) || 0)
                  )
                }
                className="w-full h-9 px-3 rounded-xl bg-white border border-amber-300 text-sm font-bold text-amber-900 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* 5. Hạn chót nộp bài */}
        <MissionDateTimePicker
          value={formValues.due_at}
          onChange={(newValue) => updateField("due_at", newValue)}
        />

        {/* 6. Trợ lý AI chấm bài */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <MissionToggleCard
            icon={<Bot className="w-4 h-4" />}
            title="Dùng AI chấm nháp tự động"
            description={
              formValues.enable_ai_grading
                ? "AI tự động đọc ảnh, bắt lỗi & gợi ý xu để giáo viên duyệt nhanh"
                : "Tắt AI — Giáo viên trực tiếp xem bài nộp và tự chấm tay"
            }
            checked={formValues.enable_ai_grading}
            onChange={(next) => updateField("enable_ai_grading", next)}
            accent="indigo"
          />

          {formValues.enable_ai_grading ? (
            <div className="space-y-2.5 pl-1">
              <label className="text-xs font-bold text-indigo-700 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tiêu chí AI hỗ trợ chấm bài</span>
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Các lỗi AI tập trung bắt:
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {AI_GRADING_FOCUS_OPTIONS.map((focusOpt) => {
                    const active = formValues.grading_focus.includes(
                      focusOpt.id
                    );
                    return (
                      <button
                        key={focusOpt.id}
                        type="button"
                        onClick={() => handleToggleGradingFocus(focusOpt.id)}
                        className={cn(
                          "px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer",
                          active
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        )}
                      >
                        {focusOpt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lời dặn riêng cho AI khi chấm bài này (Tùy chọn)
                </label>
                <textarea
                  rows={2}
                  value={formValues.custom_ai_prompt}
                  onChange={(e) =>
                    updateField("custom_ai_prompt", e.target.value)
                  }
                  placeholder="VD: Học sinh lớp 3 mới học bài này, không trừ điểm lỗi thì quá khứ. Hãy khen ngợi các câu học sinh viết sáng tạo và giải thích lỗi bằng tiếng Việt dễ hiểu..."
                  className="w-full p-2.5 rounded-xl bg-white border border-slate-300 text-xs text-[#0F172A] placeholder-slate-400 focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20 resize-none leading-relaxed"
                />
              </div>

              {formValues.submission_type ===
                MissionSubmissionType.PLATFORM_PROOF && (
                <div className="pt-1 space-y-2.5">
                  <MissionToggleCard
                    icon={<CheckCircle2 className="w-4 h-4" />}
                    title="Tự động duyệt bài khi đạt mốc điểm"
                    description="Nếu học sinh không để lại ghi chú và ảnh rõ nét đạt mốc, hệ thống tự duyệt & cộng xu ngay"
                    checked={Boolean(formValues.auto_approve_enabled)}
                    onChange={(next) =>
                      updateField("auto_approve_enabled", next)
                    }
                    accent="blue"
                  />

                  {formValues.auto_approve_enabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[#EAF2FF]/50 border border-blue-200/80">
                      <TeacherSelect
                        label="Điều kiện so sánh"
                        size="sm"
                        searchable={false}
                        options={AUTO_APPROVE_OPERATOR_OPTIONS}
                        value={
                          formValues.auto_approve_operator ??
                          DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_OPERATOR
                        }
                        onChange={(val) =>
                          updateField(
                            "auto_approve_operator",
                            val === "gt" ? "gt" : "gte"
                          )
                        }
                      />

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Mốc điểm tự duyệt (Thang 10)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={10}
                          step={0.5}
                          value={
                            formValues.auto_approve_min_score ??
                            DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_MIN_SCORE
                          }
                          onChange={(e) => {
                            const parsed = Number(e.target.value);
                            const clamped = Number.isFinite(parsed)
                              ? Math.max(0, Math.min(10, parsed))
                              : DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_MIN_SCORE;
                            updateField("auto_approve_min_score", clamped);
                          }}
                          className="w-full h-9 px-3 rounded-xl bg-white border border-slate-300 text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
                        />
                      </div>

                      <p className="sm:col-span-2 text-[11px] text-slate-600 leading-relaxed">
                        Lưu ý: Nếu học sinh có nhập{" "}
                        <strong>ghi chú cho cô</strong>, bài vẫn được giữ ở
                        trạng thái chờ duyệt để cô đọc ghi chú trước khi cộng
                        xu.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
              <UserCheck className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <span className="font-semibold text-slate-800">
                  Chế độ giáo viên tự chấm:
                </span>{" "}
                Học sinh vẫn tải ảnh minh chứng bình thường, hệ thống sẽ không
                gọi AI và chuyển thẳng sang danh sách chờ cô duyệt tay.
              </p>
            </div>
          )}
        </div>

        {/* 7. Tùy chọn cài đặt */}
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <MissionToggleCard
            icon={<Send className="w-4 h-4" />}
            title="Mở nhận bài ngay"
            description="Học sinh nhìn thấy và nộp bài ngay sau khi lưu"
            checked={formValues.is_active}
            onChange={(next) => updateField("is_active", next)}
          />

          <MissionToggleCard
            icon={<Clock className="w-4 h-4" />}
            title="Cho phép nộp trễ hạn"
            description="Vẫn tiếp nhận bài nộp sau thời điểm hết hạn"
            checked={formValues.allow_late_submission}
            onChange={(next) => updateField("allow_late_submission", next)}
          />
        </div>
      </ModalBody>

      <ModalFooter
        showCancel
        cancelLabel="Hủy bỏ"
        onCancel={onClose}
        cancelDisabled={isSubmitting}
        showSubmit
        submitLabel={
          editingMission
            ? "Lưu thay đổi"
            : selectedClassCount > 1
              ? `Giao bài tập (${selectedClassCount} lớp)`
              : "Giao bài tập ngay"
        }
        submittingLabel="Đang lưu..."
        onSubmit={handleFormSubmit}
        isSubmitting={isSubmitting}
      />
    </Modal>
  );
}

interface MissionToggleCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (nextValue: boolean) => void;
  accent?: "blue" | "indigo";
}

function MissionToggleCard({
  icon,
  title,
  description,
  checked,
  onChange,
  accent = "blue",
}: MissionToggleCardProps) {
  const isIndigo = accent === "indigo";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer",
        checked
          ? isIndigo
            ? "bg-indigo-50/70 border-indigo-200/90 hover:bg-indigo-50"
            : "bg-[#EAF2FF]/55 border-blue-200/90 hover:bg-[#EAF2FF]/80"
          : "bg-slate-50/80 border-slate-200/80 hover:bg-slate-100/70"
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <div
          className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors",
            checked
              ? isIndigo
                ? "bg-white text-indigo-600 border-indigo-200 shadow-2xs"
                : "bg-white text-[#0A62D6] border-blue-200 shadow-2xs"
              : "bg-white text-slate-400 border-slate-200"
          )}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <span
            className={cn(
              "block text-xs font-bold leading-snug",
              checked ? "text-[#0F172A]" : "text-slate-600"
            )}
          >
            {title}
          </span>
          <span className="block text-[11px] text-slate-500 leading-snug mt-0.5">
            {description}
          </span>
        </div>
      </div>

      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full border-2 border-transparent transition-colors duration-200",
          checked
            ? isIndigo
              ? "bg-indigo-600"
              : "bg-[#0A62D6]"
            : "bg-slate-300"
        )}
      >
        <span
          className={cn(
            "pointer-events-none inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform duration-200",
            checked ? "translate-x-4.5" : "translate-x-0"
          )}
        />
      </span>
    </button>
  );
}
