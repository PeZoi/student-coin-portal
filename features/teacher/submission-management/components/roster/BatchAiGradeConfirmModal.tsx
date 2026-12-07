"use client";

import { AlertTriangle, Loader2, Sparkles } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { SUBMISSION_GRADING_CONFIG } from "../../constants";

interface BatchAiGradeConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<boolean>;
  isSubmitting: boolean;
  gradableCount: number;
}

/**
 * Hộp thoại xác nhận trước khi chạy Chấm AI hàng loạt cho các bài bị lỗi / chưa chấm AI
 */
export function BatchAiGradeConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting,
  gradableCount,
}: BatchAiGradeConfirmModalProps) {
  if (!isOpen) return null;

  const maxBatch = SUBMISSION_GRADING_CONFIG.MAX_BATCH_AI_GRADE_COUNT;
  const targetCount = Math.min(gradableCount, maxBatch);
  const hasRemainder = gradableCount > maxBatch;

  const handleConfirm = async () => {
    const ok = await onConfirm();
    if (ok) {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      disabled={isSubmitting}
    >
      <ModalHeader
        icon={<Sparkles className="w-5 h-5 text-indigo-600" />}
        title="Chấm nháp AI hàng loạt"
        description={`Xử lý ${targetCount} bài nộp chưa chấm hoặc chấm AI bị lỗi`}
        onClose={onClose}
        disabled={isSubmitting}
      />

      <ModalBody>
        <p className="text-sm text-slate-600 leading-relaxed">
          Hệ thống sẽ tuần tự gửi{" "}
          <strong className="text-[#0F172A]">{targetCount} bài nộp</strong> đang
          chờ duyệt (trạng thái lỗi AI hoặc chưa chấm) sang AI Vision để phân
          tích và tính điểm đề xuất.
        </p>

        {hasRemainder && (
          <div className="rounded-xl bg-indigo-50/80 border border-indigo-200 p-3 text-xs text-indigo-900 leading-relaxed">
            Hiện có <strong>{gradableCount} bài</strong> cần chấm bù. Để đảm bảo
            ổn định và tránh nghẽn mạng, mỗi lượt sẽ chấm tối đa{" "}
            <strong>{maxBatch} bài đầu tiên</strong>; sau khi xong cô có thể bấm
            thêm lượt tiếp theo.
          </div>
        )}

        <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-3 flex items-start gap-2 text-xs text-amber-900 leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Quá trình này có thể mất từ 15–60 giây tùy số lượng ảnh. Vui lòng giữ
            cửa sổ cho tới khi hoàn tất.
          </span>
        </div>
      </ModalBody>

      <ModalFooter>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-slate-600 transition-colors cursor-pointer disabled:opacity-50"
        >
          Hủy bỏ
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isSubmitting || targetCount === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs sm:text-sm font-bold transition-colors shadow-xs cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang chấm AI...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Bắt đầu chấm {targetCount} bài</span>
            </>
          )}
        </button>
      </ModalFooter>
    </Modal>
  );
}
