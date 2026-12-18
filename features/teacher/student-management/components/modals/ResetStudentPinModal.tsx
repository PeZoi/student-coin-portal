"use client";

import { useState, useCallback } from "react";
import { KeyRound, ShieldAlert } from "lucide-react";
import { Modal, ModalHeader, ModalBody, ModalFooter } from "@/components/ui/modal";
import { DEFAULT_AUTH_SECURITY_CONFIG } from "@/constants/system";
import { StudentItem } from "@/features/teacher/student-management/types";
import { DEFAULT_STUDENT_PIN } from "@/features/teacher/student-management/constants";
import { useOptionalManageStudentsContext } from "@/features/teacher/student-management/contexts/ManageStudentsContext";
import { useOptionalStudentRosterContext } from "@/features/teacher/student-roster/contexts/StudentRosterContext";

export function ResetStudentPinModal() {
  const manageCtx = useOptionalManageStudentsContext();
  const rosterCtx = useOptionalStudentRosterContext();

  const isOpen = manageCtx
    ? manageCtx.isResetPinOpen
    : (rosterCtx?.isResetPinModalOpen ?? false);
  const onClose = manageCtx
    ? manageCtx.handleCloseResetPin
    : (rosterCtx?.handleCloseResetPinModal ?? (() => {}));
  const studentItem = manageCtx
    ? manageCtx.resettingPinStudent
    : (rosterCtx?.toStudentItem(rosterCtx.resetPinStudent) ?? null);
  const onSubmit = manageCtx
    ? manageCtx.handleResetPinSubmit
    : rosterCtx?.handleResetPinSubmit;
  const isSubmitting = manageCtx
    ? manageCtx.isSubmitting
    : (rosterCtx?.isResetPinSubmitting ?? false);
  const maxFailedAttempts =
    manageCtx?.maxFailedAttempts ??
    rosterCtx?.maxFailedAttempts ??
    DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts;

  if (!isOpen || !studentItem || !onSubmit) return null;

  return (
    <ResetStudentPinDialogContent
      key={studentItem.id}
      studentItem={studentItem}
      maxFailedAttempts={maxFailedAttempts}
      onClose={onClose}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
    />
  );
}

interface ResetStudentPinDialogContentProps {
  studentItem: StudentItem;
  maxFailedAttempts: number;
  onClose: () => void;
  onSubmit: (
    studentId: string,
    newPin: string
  ) => Promise<boolean | void> | boolean | void;
  isSubmitting: boolean;
}

function ResetStudentPinDialogContent({
  studentItem,
  maxFailedAttempts,
  onClose,
  onSubmit,
  isSubmitting,
}: ResetStudentPinDialogContentProps) {
  const [newPin, setNewPin] = useState(DEFAULT_STUDENT_PIN);
  const [errorMessage, setErrorMessage] = useState("");

  const [isLocked] = useState(() =>
    Boolean(
      (studentItem.locked_until &&
        new Date(studentItem.locked_until).getTime() > Date.now()) ||
        studentItem.failed_login_attempts >= maxFailedAttempts
    )
  );

  const handleClose = useCallback(() => {
    if (!isSubmitting) {
      onClose();
    }
  }, [isSubmitting, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPin = newPin.trim();

    if (!trimmedPin || trimmedPin.length !== 4 || !/^\d{4}$/.test(trimmedPin)) {
      setErrorMessage("Mã PIN mới phải gồm đúng 4 chữ số (ví dụ: 0000 hoặc 1234).");
      return;
    }

    setErrorMessage("");
    await onSubmit(studentItem.id, trimmedPin);
  };

  return (
    <Modal maxWidth="md" onClose={handleClose} disabled={isSubmitting}>
      <ModalHeader
        icon={<KeyRound className="w-5 h-5 text-[#0A62D6]" />}
        title="Đặt lại mã PIN học sinh"
        description={
          <>
            Học sinh:{" "}
            <span className="font-bold text-[#0F172A]">
              {studentItem.full_name}
            </span>{" "}
            • SĐT Zalo:{" "}
            <span className="font-mono font-semibold text-[#0A62D6]">
              {studentItem.phone_zalo}
            </span>
          </>
        }
        onClose={handleClose}
        disabled={isSubmitting}
      />

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        <ModalBody>
          {/* Thông báo nếu tài khoản đang bị khóa do nhập sai nhiều lần */}
          {isLocked && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Tài khoản này đang bị khóa tạm thời</span>
                <p className="mt-0.5 text-rose-600">
                  Do nhập sai mã PIN quá {maxFailedAttempts} lần. Thao tác đặt lại mã PIN sẽ tự động mở khóa tài khoản ngay lập tức cho học sinh!
                </p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-600">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
              Nhập mã PIN mới (4 chữ số) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                maxLength={4}
                value={newPin}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  setNewPin(val);
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="0000"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-300 text-base font-mono font-bold tracking-widest text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Mã PIN mặc định là 0000 hoặc mã gồm 4 chữ số do giáo viên cấp lại cho học sinh.
            </p>
          </div>
        </ModalBody>

        <ModalFooter
          showCancel
          cancelLabel="Hủy"
          onCancel={handleClose}
          cancelDisabled={isSubmitting}
          showSubmit
          submitType="submit"
          submitLabel="Cập nhật mã PIN"
          submittingLabel="Đang xử lý..."
          isSubmitting={isSubmitting}
        />
      </form>
    </Modal>
  );
}
