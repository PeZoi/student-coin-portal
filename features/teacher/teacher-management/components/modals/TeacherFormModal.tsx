"use client";

import { useState, useCallback } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserCog, Eye, EyeOff, Check } from "lucide-react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import {
  ManageableStaffRole,
  TeacherStaffItem,
  TeacherFormValues,
} from "@/features/teacher/teacher-management/types";
import {
  createTeacherSchema,
  updateTeacherSchema,
} from "@/features/teacher/teacher-management/schemas/teacherSchemas";
import {
  STAFF_PASSWORD_MIN_LENGTH,
  STAFF_ROLE_CONFIG,
} from "@/features/teacher/teacher-management/constants";
import { useManageTeachersContext } from "@/features/teacher/teacher-management/contexts/ManageTeachersContext";

export function TeacherFormModal() {
  const {
    isAdmin,
    isTeacherFormOpen: isOpen,
    handleCloseTeacherForm: onClose,
    editingTeacher: initialData,
    handleTeacherFormSubmit: onSubmit,
    isSubmitting,
    formKey,
  } = useManageTeachersContext();

  if (!isOpen) return null;

  return (
    <TeacherFormDialogContent
      key={initialData ? `edit-${initialData.id}` : `create-${formKey}`}
      initialData={initialData}
      isAdmin={isAdmin}
      onClose={onClose}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
    />
  );
}

interface TeacherFormDialogContentProps {
  initialData?: TeacherStaffItem | null;
  isAdmin: boolean;
  onClose: () => void;
  onSubmit: (
    data: TeacherFormValues
  ) => Promise<boolean | void> | boolean | void;
  isSubmitting: boolean;
}

function TeacherFormDialogContent({
  initialData,
  isAdmin,
  onClose,
  onSubmit,
  isSubmitting,
}: TeacherFormDialogContentProps) {
  const isEdit = Boolean(initialData);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<TeacherFormValues>({
    resolver: zodResolver(
      isEdit ? updateTeacherSchema : createTeacherSchema
    ) as never,
    defaultValues: {
      full_name: initialData?.full_name ?? "",
      username: initialData?.username ?? "",
      password: "",
      phone_zalo: initialData?.phone_zalo ?? "",
      email: initialData?.email ?? "",
      role: initialData?.role ?? "teacher",
    },
  });

  const selectedRole: ManageableStaffRole =
    (useWatch({ control, name: "role" }) as ManageableStaffRole | undefined) ??
    "teacher";

  const handleClose = useCallback(() => {
    if (!isSubmitting) onClose();
  }, [isSubmitting, onClose]);

  const onFormSubmit = handleSubmit(async (values) => {
    await onSubmit({
      full_name: values.full_name.trim(),
      username: isEdit
        ? initialData!.username
        : values.username.trim().toLowerCase(),
      password: isEdit ? undefined : values.password?.trim() || undefined,
      phone_zalo: values.phone_zalo.replace(/\s+/g, "").trim(),
      email: values.email.trim(),
      role: isAdmin ? selectedRole : undefined,
    });
  });

  return (
    <Modal maxWidth="lg" onClose={handleClose} disabled={isSubmitting}>
      <ModalHeader
        icon={<UserCog className="w-5 h-5" />}
        title={
          isEdit ? "Chỉnh sửa thông tin giáo viên" : "Thêm tài khoản giáo viên"
        }
        description={
          isEdit
            ? "Cập nhật họ tên, vai trò và thông tin liên hệ (tên đăng nhập không thay đổi)"
            : "Tạo tài khoản mới cho nhân sự giáo viên phụ trách lớp học"
        }
        onClose={handleClose}
        disabled={isSubmitting}
      />

      <form
        onSubmit={onFormSubmit}
        noValidate
        className="flex flex-col flex-1 min-h-0"
      >
        <ModalBody className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                Họ và tên <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                disabled={isSubmitting}
                {...register("full_name")}
                placeholder="Ví dụ: Cô Trần Thị Lan"
                className={`w-full h-11 px-3.5 rounded-xl bg-white border text-sm text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:ring-2 ${
                  errors.full_name
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-300 focus:border-[#0A62D6] focus:ring-[#0A62D6]/20"
                }`}
              />
              {errors.full_name && (
                <p className="text-xs text-rose-500 font-medium mt-1">
                  {errors.full_name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                Tên đăng nhập (Username) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                disabled={isEdit || isSubmitting}
                readOnly={isEdit}
                {...register("username")}
                placeholder="Ví dụ: teacher_lan"
                className={`w-full h-11 px-3.5 rounded-xl border text-sm font-mono placeholder-slate-400 transition-all focus:outline-none focus:ring-2 ${
                  isEdit
                    ? "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed"
                    : errors.username
                    ? "bg-white border-rose-400 text-[#0F172A] focus:border-rose-500 focus:ring-rose-500/20"
                    : "bg-white border-slate-300 text-[#0F172A] focus:border-[#0A62D6] focus:ring-[#0A62D6]/20"
                }`}
              />
              {errors.username && !isEdit && (
                <p className="text-xs text-rose-500 font-medium mt-1">
                  {errors.username.message}
                </p>
              )}
            </div>
          </div>

          {!isEdit && (
            <div>
              <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                Mật khẩu khởi tạo <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  disabled={isSubmitting}
                  {...register("password")}
                  placeholder={`Nhập mật khẩu tối thiểu ${STAFF_PASSWORD_MIN_LENGTH} ký tự...`}
                  className={`w-full h-11 pl-3.5 pr-10 rounded-xl bg-white border text-sm text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:ring-2 ${
                    errors.password
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-300 focus:border-[#0A62D6] focus:ring-[#0A62D6]/20"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="w-8 h-8 absolute right-2 top-1/2 -translate-y-1/2 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-rose-500 font-medium mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                Số điện thoại / Zalo{" "}
                {!isEdit && <span className="text-rose-500">*</span>}
              </label>
              <input
                type="tel"
                disabled={isSubmitting}
                {...register("phone_zalo")}
                placeholder="Ví dụ: 0912345678"
                className={`w-full h-11 px-3.5 rounded-xl bg-white border text-sm text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:ring-2 ${
                  errors.phone_zalo
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-300 focus:border-[#0A62D6] focus:ring-[#0A62D6]/20"
                }`}
              />
              {errors.phone_zalo && (
                <p className="text-xs text-rose-500 font-medium mt-1">
                  {errors.phone_zalo.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                Email liên hệ
              </label>
              <input
                type="email"
                disabled={isSubmitting}
                {...register("email")}
                placeholder="Ví dụ: lan.tran@center.edu.vn"
                className={`w-full h-11 px-3.5 rounded-xl bg-white border text-sm text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:ring-2 ${
                  errors.email
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-300 focus:border-[#0A62D6] focus:ring-[#0A62D6]/20"
                }`}
              />
              {errors.email && (
                <p className="text-xs text-rose-500 font-medium mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>
          </div>

          {isAdmin && (
            <div>
              <label className="block text-sm font-semibold text-[#0F172A] mb-2">
                Vai trò hệ thống
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(["teacher", "super_teacher"] as const).map((r) => {
                  const cfg = STAFF_ROLE_CONFIG[r];
                  const active = selectedRole === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setValue("role", r)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                        active
                          ? "border-[#0A62D6]/50 bg-[#F4F8FE] shadow-2xs"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          active
                            ? "bg-[#0A62D6] text-white"
                            : "border-2 border-slate-300 bg-white"
                        }`}
                      >
                        {active && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            active ? "text-[#0A62D6]" : "text-[#0F172A]"
                          }`}
                        >
                          {cfg.label}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          {cfg.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </ModalBody>

        <ModalFooter
          showCancel
          cancelLabel="Hủy bỏ"
          onCancel={handleClose}
          cancelDisabled={isSubmitting}
          showSubmit
          submitType="submit"
          submitLabel={isEdit ? "Lưu thay đổi" : "Tạo tài khoản"}
          submittingLabel="Đang lưu..."
          isSubmitting={isSubmitting}
        />
      </form>
    </Modal>
  );
}
