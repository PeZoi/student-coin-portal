"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, KeyRound, X } from "lucide-react";
import { studentFeedback } from "@/features/student/feedback/stores/useStudentFeedbackStore";
import { Button3D } from "@/components/ui/Button3D";
import { Modal, ModalBody } from "@/components/ui/modal";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { cn } from "@/lib/utils";
import {
  ChangePinFormValues,
  changePinSchema,
} from "@/features/shared/auth/schemas/authSchemas";
import { accountSecurityService } from "@/features/shared/auth/services/accountSecurityService";

interface ChangePinModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ChangePinModal({ isOpen, onClose }: ChangePinModalProps) {
  if (!isOpen) return null;
  return <ChangePinModalInner onClose={onClose} />;
}

function ChangePinModalInner({ onClose }: { onClose: () => void }) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ChangePinFormValues>({
    resolver: zodResolver(changePinSchema),
    defaultValues: {
      currentPin: "",
      newPin: "",
      confirmNewPin: "",
    },
  });

  const handleDigitOnlyChange =
    (field: keyof ChangePinFormValues) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 4);
      e.target.value = digitsOnly;
      setValue(field, digitsOnly, { shouldValidate: Boolean(errors[field]) });
    };

  const onSubmit = async (values: ChangePinFormValues) => {
    try {
      await accountSecurityService.changePin(values);
      onClose();
      studentFeedback.success({
        title: "Đổi mã PIN xong rồi!",
        message: "Con nhớ kỹ mã PIN mới để lần sau đăng nhập nhé.",
        confirmLabel: "Nhớ rồi",
      });
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      studentFeedback.error({
        title: "Chưa đổi được mã PIN",
        message:
          error.message || "Con kiểm tra lại mã PIN cũ rồi thử lại nhé.",
      });
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      maxWidth="md"
      disabled={isSubmitting}
      className={STUDENT_MODAL_THEME.frame}
    >
      {/* Header phong cách học sinh đồng bộ */}
      <div className={STUDENT_MODAL_THEME.header}>
        <div className="min-w-0 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center shrink-0 shadow-xs text-white">
            <KeyRound className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className={cn(STUDENT_MODAL_THEME.title, "uppercase truncate")}>
              Đổi mã PIN bí mật
            </h2>
            <p className={cn(STUDENT_MODAL_THEME.subtitle, "truncate")}>
              Nhập mã PIN 4 chữ số hiện tại và mã PIN mới của con.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Đóng cửa sổ"
          className={STUDENT_MODAL_THEME.closeButton}
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <ModalBody className={cn("space-y-4", STUDENT_MODAL_THEME.bodyBg)}>
          {/* Mã PIN hiện tại */}
          <div>
            <label className="block text-xs font-heading font-extrabold text-amber-950 mb-1.5">
              Mã PIN hiện tại (4 số) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                inputMode="numeric"
                maxLength={4}
                disabled={isSubmitting}
                placeholder="••••"
                {...register("currentPin", {
                  onChange: handleDigitOnlyChange("currentPin"),
                })}
                className="w-full h-11 pl-3.5 pr-10 rounded-2xl bg-white border-2 border-amber-200/90 text-base sm:text-sm font-bold tracking-[0.35em] text-[#0F172A] placeholder-slate-400 focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-[#D97706]/20 disabled:bg-slate-50 transition-colors"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowCurrent((p) => !p)}
                className="w-8 h-8 absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer"
              >
                {showCurrent ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {errors.currentPin && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {errors.currentPin.message}
              </p>
            )}
          </div>

          {/* Mã PIN mới */}
          <div>
            <label className="block text-xs font-heading font-extrabold text-amber-950 mb-1.5">
              Mã PIN mới (4 số) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                inputMode="numeric"
                maxLength={4}
                disabled={isSubmitting}
                placeholder="••••"
                {...register("newPin", {
                  onChange: handleDigitOnlyChange("newPin"),
                })}
                className="w-full h-11 pl-3.5 pr-10 rounded-2xl bg-white border-2 border-amber-200/90 text-base sm:text-sm font-bold tracking-[0.35em] text-[#0F172A] placeholder-slate-400 focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-[#D97706]/20 disabled:bg-slate-50 transition-colors"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowNew((p) => !p)}
                className="w-8 h-8 absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer"
              >
                {showNew ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {errors.newPin && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {errors.newPin.message}
              </p>
            )}
          </div>

          {/* Xác nhận mã PIN mới */}
          <div>
            <label className="block text-xs font-heading font-extrabold text-amber-950 mb-1.5">
              Nhập lại mã PIN mới <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                inputMode="numeric"
                maxLength={4}
                disabled={isSubmitting}
                placeholder="••••"
                {...register("confirmNewPin", {
                  onChange: handleDigitOnlyChange("confirmNewPin"),
                })}
                className="w-full h-11 pl-3.5 pr-10 rounded-2xl bg-white border-2 border-amber-200/90 text-base sm:text-sm font-bold tracking-[0.35em] text-[#0F172A] placeholder-slate-400 focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-[#D97706]/20 disabled:bg-slate-50 transition-colors"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowConfirm((p) => !p)}
                className="w-8 h-8 absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer"
              >
                {showConfirm ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {errors.confirmNewPin && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {errors.confirmNewPin.message}
              </p>
            )}
          </div>
        </ModalBody>

        <div className={STUDENT_MODAL_THEME.footer}>
          <Button3D
            type="button"
            variant="slate"
            size="sm"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-5"
          >
            Đóng
          </Button3D>
          <Button3D
            type="submit"
            variant="yellow"
            size="sm"
            loading={isSubmitting}
            disabled={isSubmitting}
            className="px-5 gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{isSubmitting ? "Đang lưu..." : "Lưu mã PIN mới"}</span>
          </Button3D>
        </div>
      </form>
    </Modal>
  );
}
