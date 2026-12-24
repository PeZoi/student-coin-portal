"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import {
  QUICK_REJECT_REASONS,
  SUBMISSION_GRADING_CONFIG,
} from "../../constants";

interface RejectSubmissionConfirmModalProps {
  isOpen: boolean;
  studentName: string;
  initialReason: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<boolean>;
}

/**
 * Hộp thoại xác nhận trước khi gửi Yêu cầu nộp lại bài (chống bấm nhầm ngay cạnh nút Duyệt)
 * - Khởi tạo state từ `initialReason` kết hợp `key` từ component cha (Quy tắc 8 AGENTS.md)
 */
export function RejectSubmissionConfirmModal({
  isOpen,
  studentName,
  initialReason,
  isSubmitting,
  onClose,
  onConfirm,
}: RejectSubmissionConfirmModalProps) {
  const [reason, setReason] = useState<string>(initialReason);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    await onConfirm(
      reason.trim() || SUBMISSION_GRADING_CONFIG.DEFAULT_REJECT_FEEDBACK
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      disabled={isSubmitting}
    >
      <ModalHeader
        icon={<RotateCcw className="w-5 h-5" />}
        variant="danger"
        title="Xác nhận yêu cầu nộp lại bài"
        description={`Gửi thông báo làm/chụp lại bài tới học sinh ${studentName}`}
        onClose={onClose}
        disabled={isSubmitting}
      />

      <ModalBody>
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            Lý do gửi học sinh
          </label>
          <textarea
            rows={3}
            disabled={isSubmitting}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={SUBMISSION_GRADING_CONFIG.DEFAULT_REJECT_FEEDBACK}
            className="w-full p-3 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 leading-relaxed resize-none disabled:bg-slate-50"
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-400 block">
            Chọn nhanh lý do:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REJECT_REASONS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isSubmitting}
                onClick={() => setReason(sample)}
                className="text-left px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-[11px] font-medium text-slate-600 transition-colors cursor-pointer leading-snug w-full sm:w-auto sm:max-w-full sm:truncate disabled:opacity-50"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </ModalBody>

      <ModalFooter
        showCancel
        cancelLabel="Hủy bỏ"
        onCancel={onClose}
        showSubmit
        submitLabel="Xác nhận yêu cầu nộp lại"
        submittingLabel="Đang gửi..."
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        submitVariant="danger"
      />
    </Modal>
  );
}
