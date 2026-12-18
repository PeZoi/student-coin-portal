"use client";

import { useCallback } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { School, Check } from "lucide-react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import { TeacherClassItem } from "@/features/teacher/class-management/types";
import {
  createClassSchema,
  CreateClassInput,
} from "@/features/teacher/class-management/schemas/classSchemas";
import { CLASS_NAME_MAX_LENGTH } from "@/features/teacher/class-management/constants";
import { useTeacherClassesContext } from "@/features/teacher/class-management/contexts/TeacherClassesContext";

export function ClassFormModal() {
  const {
    isClassFormOpen: isOpen,
    handleCloseClassForm: onClose,
    editingClass: initialData,
    handleClassFormSubmit: onSubmit,
    isSubmitting,
    formKey,
  } = useTeacherClassesContext();

  if (!isOpen) return null;

  return (
    <ClassFormDialogContent
      key={initialData ? `edit-${initialData.id}` : `create-${formKey}`}
      initialData={initialData}
      onClose={onClose}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
    />
  );
}

interface ClassFormDialogContentProps {
  initialData?: TeacherClassItem | null;
  onClose: () => void;
  onSubmit: (data: {
    class_name: string;
    is_active: boolean;
  }) => Promise<boolean | void> | boolean | void;
  isSubmitting: boolean;
}

function ClassFormDialogContent({
  initialData,
  onClose,
  onSubmit,
  isSubmitting,
}: ClassFormDialogContentProps) {
  const isEdit = Boolean(initialData);

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateClassInput>({
    resolver: zodResolver(createClassSchema) as never,
    defaultValues: {
      class_name: initialData?.class_name ?? "",
      is_active: initialData ? initialData.is_active : true,
    },
  });

  const isActive = useWatch({ control, name: "is_active" }) ?? true;

  const handleClose = useCallback(() => {
    if (!isSubmitting) onClose();
  }, [isSubmitting, onClose]);

  const onFormSubmit = handleSubmit(async (values) => {
    await onSubmit({
      class_name: values.class_name.trim(),
      is_active: values.is_active ?? true,
    });
  });

  return (
    <Modal maxWidth="lg" onClose={handleClose} disabled={isSubmitting}>
      <ModalHeader
        icon={<School className="w-5 h-5" />}
        title={isEdit ? "Chỉnh sửa lớp học" : "Tạo lớp học mới"}
        description={
          isEdit
            ? "Cập nhật tên lớp và trạng thái hoạt động"
            : "Thêm lớp học hoặc ca học mới vào hệ thống"
        }
        onClose={handleClose}
        disabled={isSubmitting}
      />

      <form onSubmit={onFormSubmit} noValidate>
        <ModalBody className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
              Tên lớp học / Ca học <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              maxLength={CLASS_NAME_MAX_LENGTH}
              disabled={isSubmitting}
              {...register("class_name")}
              placeholder="Ví dụ: Ca 17:30 - 19:00 (Thứ 2 - 4 - 6)"
              className={`w-full h-11 px-3.5 rounded-xl bg-white border text-sm text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:ring-2 ${
                errors.class_name
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-slate-300 focus:border-[#0A62D6] focus:ring-[#0A62D6]/20"
              }`}
            />
            {errors.class_name ? (
              <p className="text-xs text-rose-500 font-medium mt-1.5">
                {errors.class_name.message}
              </p>
            ) : (
              <p className="text-xs text-slate-500 mt-1.5">
                Tên lớp học hoặc khung giờ ca học để học sinh và giáo viên dễ
                nhận biết.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#0F172A] mb-2">
              Trạng thái hoạt động
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setValue("is_active", true)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 text-left ${
                  isActive
                    ? "border-[#0A62D6]/40 bg-[#F4F8FE] shadow-2xs"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                    isActive
                      ? "bg-[#0A62D6] text-white shadow-2xs scale-105"
                      : "border-2 border-slate-300 bg-white"
                  }`}
                >
                  {isActive && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                    <span
                      className={`text-sm font-semibold transition-colors ${
                        isActive ? "text-[#0A62D6]" : "text-[#0F172A]"
                      }`}
                    >
                      Đang hoạt động
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    Lớp mở bình thường, học sinh và giáo viên có thể tham gia.
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setValue("is_active", false)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 text-left ${
                  !isActive
                    ? "border-[#0A62D6]/40 bg-[#F4F8FE] shadow-2xs"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                    !isActive
                      ? "bg-[#0A62D6] text-white shadow-2xs scale-105"
                      : "border-2 border-slate-300 bg-white"
                  }`}
                >
                  {!isActive && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#94A3B8]" />
                    <span
                      className={`text-sm font-semibold transition-colors ${
                        !isActive ? "text-[#0A62D6]" : "text-[#0F172A]"
                      }`}
                    >
                      Tạm ẩn
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    Lớp tạm nghỉ hoặc đã kết thúc khóa, ẩn khỏi không gian làm
                    việc.
                  </p>
                </div>
              </button>
            </div>
          </div>
        </ModalBody>

        <ModalFooter
          showCancel
          cancelLabel="Hủy bỏ"
          onCancel={handleClose}
          cancelDisabled={isSubmitting}
          showSubmit
          submitType="submit"
          submitLabel={isEdit ? "Lưu thay đổi" : "Tạo lớp học"}
          submittingLabel="Đang lưu..."
          isSubmitting={isSubmitting}
        />
      </form>
    </Modal>
  );
}
