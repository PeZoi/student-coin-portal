"use client";

import { ConfirmBatchActionModal as SharedConfirmBatchActionModal } from "@/components/ui/ConfirmBatchActionModal";
import { useManageStudentsContext } from "../../contexts/ManageStudentsContext";

/**
 * Hộp thoại xác nhận thao tác hàng loạt nhạy cảm cho Học sinh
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

  return (
    <SharedConfirmBatchActionModal
      isOpen
      variant={isSoftDelete ? "delete_soft" : "deactivate"}
      count={selectedIds.length}
      entityLabel="học sinh"
      description={
        isSoftDelete
          ? "Các hồ sơ sẽ bị ẩn khỏi lớp và có thể khôi phục trong tab Đã xóa"
          : "Các em tạm thời không thể đăng nhập làm bài cho đến khi được kích hoạt lại"
      }
      bodyHighlight={`Bạn đang thao tác trên ${selectedIds.length} học sinh đã chọn.`}
      bodyDetail={
        isSoftDelete
          ? "Học sinh sẽ không còn xuất hiện trong danh sách lớp và bảng xếp hạng cho đến khi Quản trị viên khôi phục lại."
          : "Dữ liệu xu, bài nộp và thú cưng của các em vẫn được giữ nguyên hoàn toàn trong thời gian tạm ngưng."
      }
      isSubmitting={Boolean(batchActionLoading)}
      onClose={() => setConfirmBatchAction(null)}
      onConfirm={isSoftDelete ? handleBatchSoftDelete : handleBatchDeactivate}
    />
  );
}
