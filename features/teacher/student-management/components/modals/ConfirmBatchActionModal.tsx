"use client";

import { AlertTriangle, Lock, Trash2 } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { useManageStudentsContext } from "../../contexts/ManageStudentsContext";

/**
 * Hộp thoại xác nhận thao tác hàng loạt nhạy cảm (Tạm ngưng / Chuyển vào thùng rác)
 */
export function ConfirmBatchActionModal() {
  const {
    confirmBatchAction,
    setConfirmBatchAction,
    selectedIds,
    handleBatchDeactivate,
    handleBatchSoftDelete,
    batchActionLoading,
  } = useManageStudentsContext();

  if (!confirmBatchAction || selectedIds.length === 0) return null;

  const isSoftDelete = confirmBatchAction === "soft_delete";
  const isSubmitting = Boolean(batchActionLoading);

  const handleClose = () => {
    if (!isSubmitting) setConfirmBatchAction(null);
  };

  const handleConfirm = async () => {
    if (isSoftDelete) {
      await handleBatchSoftDelete();
    } else {
      await handleBatchDeactivate();
    }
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
          isSoftDelete
            ? `Chuyển ${selectedIds.length} học sinh vào thùng rác`
            : `Tạm ngưng ${selectedIds.length} học sinh`
        }
        description={
          isSoftDelete
            ? "Các hồ sơ sẽ bị ẩn khỏi lớp và có thể khôi phục trong tab Đã xóa"
            : "Các em tạm thời không thể đăng nhập làm bài cho đến khi được kích hoạt lại"
        }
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
            <p className="font-bold">
              Bạn đang thao tác trên {selectedIds.length} học sinh đã chọn.
            </p>
            <p className="mt-1">
              {isSoftDelete
                ? "Học sinh sẽ không còn xuất hiện trong danh sách lớp và bảng xếp hạng cho đến khi Quản trị viên khôi phục lại."
                : "Dữ liệu xu, bài nộp và thú cưng của các em vẫn được giữ nguyên hoàn toàn trong thời gian tạm ngưng."}
            </p>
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
          isSoftDelete
            ? `Xác nhận chuyển (${selectedIds.length})`
            : `Xác nhận tạm ngưng (${selectedIds.length})`
        }
        submittingLabel={isSoftDelete ? "Đang chuyển..." : "Đang tạm ngưng..."}
        onSubmit={handleConfirm}
        isSubmitting={isSubmitting}
        submitVariant={isSoftDelete ? "danger" : "warning"}
      />
    </Modal>
  );
}
