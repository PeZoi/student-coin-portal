"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  Sparkles,
  X,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { cn } from "@/lib/utils";
import {
  StudentFeedbackVariant,
  useStudentFeedbackStore,
} from "../stores/useStudentFeedbackStore";

const emptySubscribe = () => () => {};

const VARIANT_CONFIG: Record<
  StudentFeedbackVariant,
  {
    icon: React.ComponentType<{ className?: string }>;
    badgeClass: string;
    iconBgClass: string;
    buttonVariant: "green" | "orange" | "yellow" | "blue";
    defaultConfirmLabel: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    badgeClass: "bg-gradient-to-tr from-emerald-500 to-teal-500 text-white",
    iconBgClass: "bg-emerald-50 border-emerald-200 text-emerald-600",
    buttonVariant: "green",
    defaultConfirmLabel: "Xong rồi",
  },
  error: {
    icon: AlertCircle,
    badgeClass: "bg-gradient-to-tr from-rose-500 to-red-500 text-white",
    iconBgClass: "bg-rose-50 border-rose-200 text-rose-600",
    buttonVariant: "orange",
    defaultConfirmLabel: "Đã hiểu",
  },
  warning: {
    icon: AlertTriangle,
    badgeClass: "bg-gradient-to-tr from-amber-500 to-orange-500 text-white",
    iconBgClass: "bg-amber-50 border-amber-200 text-amber-600",
    buttonVariant: "yellow",
    defaultConfirmLabel: "Đã hiểu",
  },
  info: {
    icon: Info,
    badgeClass: "bg-gradient-to-tr from-sky-500 to-blue-600 text-white",
    iconBgClass: "bg-sky-50 border-sky-200 text-sky-600",
    buttonVariant: "blue",
    defaultConfirmLabel: "Đã hiểu",
  },
};

/**
 * Modal thông báo dùng chung toàn bộ cổng Học sinh (/student/*)
 * - Mount 1 lần duy nhất trong app/student/layout.tsx
 * - z-[60] để luôn nổi phía trên các modal nghiệp vụ (z-50) khi báo lỗi mà không mất form đang nhập
 */
export function StudentFeedbackModal() {
  const current = useStudentFeedbackStore((state) => state.current);
  const close = useStudentFeedbackStore((state) => state.close);

  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isOpen = Boolean(current);
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const callback = current?.onConfirm;
        close();
        callback?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [close, current, isOpen]);

  if (!isMounted || !current) return null;

  const config = VARIANT_CONFIG[current.variant];
  const IconComponent = config.icon;

  const handleConfirm = () => {
    const callback = current.onConfirm;
    close();
    callback?.();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-feedback-modal-title"
      onClick={handleConfirm}
      className="student-portal fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overscroll-contain animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-sm sm:max-w-md max-h-[90dvh] flex flex-col animate-in zoom-in-95 duration-200",
          STUDENT_MODAL_THEME.frame
        )}
      >
        {/* Nút đóng góc phải */}
        <button
          type="button"
          onClick={handleConfirm}
          aria-label="Đóng thông báo"
          className={cn(
            "absolute top-3.5 right-3.5 z-10",
            STUDENT_MODAL_THEME.closeButton
          )}
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* Nội dung chính */}
        <div
          className={cn(
            "px-5 sm:px-6 pt-6 pb-4 overflow-y-auto overscroll-contain flex flex-col items-center text-center space-y-3.5",
            STUDENT_MODAL_THEME.bodyBg
          )}
        >
          {current.evolution ? (
            <div className="w-full flex flex-col items-center gap-3 pt-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold border border-sky-200/80">
                <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                <span>
                  Cấp {current.evolution.previousStage} → Cấp{" "}
                  {current.evolution.newStage}
                </span>
              </div>

              <div className="flex items-center justify-center gap-3 sm:gap-5 w-full">
                {/* Thú cưng cấp cũ */}
                <div className="flex flex-col items-center gap-1.5 min-w-0">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center p-2.5">
                    <Image
                      src={current.evolution.previousSpriteUrl}
                      alt={current.evolution.previousName}
                      width={76}
                      height={76}
                      unoptimized
                      style={{ height: "auto" }}
                      className="w-16 sm:w-18 object-contain opacity-90"
                    />
                  </div>
                  <span className="text-[11px] sm:text-xs font-bold text-slate-500 max-w-24 truncate">
                    {current.evolution.previousName}
                  </span>
                </div>

                {/* Mũi tên tiến hóa */}
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-amber-100 text-amber-600 border border-amber-200/90 flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                </div>

                {/* Thú cưng cấp mới */}
                <div className="flex flex-col items-center gap-1.5 min-w-0">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-amber-50/90 border-2 border-amber-300 shadow-sm flex items-center justify-center p-2.5">
                    <Image
                      src={current.evolution.newSpriteUrl}
                      alt={current.evolution.newName}
                      width={92}
                      height={92}
                      unoptimized
                      style={{ height: "auto" }}
                      className="w-20 sm:w-22 object-contain will-change-transform animate-[floatSlow_3s_ease-in-out_infinite]"
                    />
                  </div>
                  <span className="text-xs sm:text-sm font-black text-amber-950 max-w-28 truncate">
                    {current.evolution.newName}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div
              className={cn(
                "w-14 h-14 rounded-2xl border-2 flex items-center justify-center shadow-xs",
                config.iconBgClass
              )}
            >
              <IconComponent className="w-7 h-7 stroke-[2.5]" />
            </div>
          )}

          <div className="space-y-1.5 px-2">
            <h2
              id="student-feedback-modal-title"
              className="font-heading font-black text-amber-950 text-lg sm:text-xl leading-snug"
            >
              {current.title}
            </h2>
            <p className="text-sm font-medium text-amber-900/85 leading-relaxed whitespace-pre-line">
              {current.message}
            </p>
          </div>

          {current.details && current.details.length > 0 && (
            <div className="w-full bg-amber-50/85 border border-amber-200/90 rounded-2xl px-4 py-3 text-left space-y-2">
              {current.details.map((item, idx) => (
                <div
                  key={`${item.label}-${idx}`}
                  className={cn(
                    "flex items-start justify-between gap-3 text-xs sm:text-sm font-heading",
                    idx > 0 && "pt-2 border-t border-amber-200/70"
                  )}
                >
                  <span className="font-semibold text-amber-900/80 shrink-0">
                    {item.label}
                  </span>
                  <span
                    className={cn(
                      "font-extrabold text-right break-words",
                      item.highlight ? "text-[#E65100]" : "text-amber-950"
                    )}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Nút xác nhận */}
        <div
          className={cn(
            "px-5 sm:px-6 pt-1 pb-5 flex justify-center shrink-0",
            STUDENT_MODAL_THEME.bodyBg
          )}
        >
          <Button3D
            type="button"
            variant={config.buttonVariant}
            size="md"
            fullWidth
            onClick={handleConfirm}
          >
            {current.confirmLabel ?? config.defaultConfirmLabel}
          </Button3D>
        </div>
      </div>
    </div>,
    document.body
  );
}
