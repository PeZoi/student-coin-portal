"use client";

import { ConfirmDeleteModal } from "@/components/ui/modal";
import { useManageMissionsContext } from "../../contexts/ManageMissionsContext";

export function DeleteMissionModal() {
  const {
    isDeleteModalOpen,
    deletingMission,
    handleCloseDeleteModal,
    handleConfirmDelete,
    isSubmitting,
  } = useManageMissionsContext();

  if (!isDeleteModalOpen || !deletingMission) return null;

  const hasSubmissions = deletingMission.submitted_count > 0;

  return (
    <ConfirmDeleteModal
      isOpen={isDeleteModalOpen}
      onClose={handleCloseDeleteModal}
      onConfirm={handleConfirmDelete}
      isSubmitting={isSubmitting}
      title={hasSubmissions ? "Chuyển bài tập vào thùng rác" : "Xóa vĩnh viễn bài tập"}
      confirmLabel={hasSubmissions ? "Chuyển thùng rác" : "Xóa vĩnh viễn"}
      warningText={
        hasSubmissions
          ? `Bài tập này đã có ${deletingMission.submitted_count} học sinh nộp bài (${deletingMission.total_coins_awarded.toLocaleString("vi-VN")} xu đã thưởng). Hệ thống sẽ chuyển bài tập vào thùng rác để bảo toàn 100% lịch sử bài nộp và số dư Heo Đất.`
          : "Bài tập này chưa có học sinh nào nộp bài nên hệ thống sẽ xóa vĩnh viễn khỏi cơ sở dữ liệu ngay lập tức (không thể khôi phục)."
      }
    >
      Bạn có chắc chắn muốn{" "}
      {hasSubmissions ? "chuyển bài tập" : "xóa vĩnh viễn bài tập"}{" "}
      <span className="font-semibold text-slate-900">
        &quot;{deletingMission.title}&quot;
      </span>{" "}
      {hasSubmissions ? "vào thùng rác không?" : "không?"}
    </ConfirmDeleteModal>
  );
}
