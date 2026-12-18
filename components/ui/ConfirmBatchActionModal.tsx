"use client";

import { AlertTriangle, Lock, Trash2 } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";

export interface ConfirmBatchActionModalProps {
  isOpen: boolean;
  variant: "deactivate" | "delete_soft";
  count: number;
  entityLabel: string;
  title?: string;
  description: string;
  bodyHighlight: string;
  bodyDetail: string;
  submitLabel?: string;
  submittingLabel?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<unknown> | void;
}

/**
 * Hộp thoại xác nhận thao tác hàng loạt nhạy cảm dùng chung (Tạm ngưng / Chuyển thùng rác)
 */
export function ConfirmBatchActionModal({
  isOpen,
  variant,
  count,
  entityLabel,
  title,
  description,
  bodyHighlight,
  bodyDetail,
  submitLabel,
  submittingLabel,
  isSubmitting,
  onClose,
  onConfirm,
}: ConfirmBatchActionModalProps) {
  if (!isOpen || count <= 0) return null;

  const isSoftDelete = variant === "delete_soft";

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

  return (
    <Modal maxWidth="md" onClose={handleClose} disabled={isSubmitting}>
      <ModalHeader
        variant={isSoftDelete ? "danger" : "default"}
        icon={
          isSoftDelete ? (
            <Trash2 className="w-5 h-5" />
          ) : (
            <Lock className="w-5 h-5 text-amber-600" />
          )
        }
        title={
          title ??
          (isSoftDelete
            ? `Chuyển ${count} ${entityLabel} vào thùng rác`
            : `Tạm ngưng ${count} ${entityLabel}`)
        }
        description={description}
        onClose={handleClose}
        disabled={isSubmitting}
      />

      <ModalBody>
        <div
          className={`rounded-xl p-3.5 border flex items-start gap-2.5 text-xs leading-relaxed ${
            isSoftDelete
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-amber-50 border-amber-200 text-amber-900"
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">{bodyHighlight}</p>
            <p className="mt-1">{bodyDetail}</p>
          </div>
        </div>
      </ModalBody>

      <ModalFooter
        showCancel
        cancelLabel="Hủy bỏ"
        onCancel={handleClose}
        cancelDisabled={isSubmitting}
        showSubmit
        submitLabel={
          submitLabel ??
          (isSoftDelete
            ? `Xác nhận chuyển (${count})`
            : `Xác nhận tạm ngưng (${count})`)
        }
        submittingLabel={
          submittingLabel ??
          (isSoftDelete ? "Đang chuyển..." : "Đang tạm ngưng...")
        }
        onSubmit={onConfirm}
        isSubmitting={isSubmitting}
        submitVariant={isSoftDelete ? "danger" : "warning"}
      />
    </Modal>
  );
}
