"use client";

import { ConfirmDeleteModal } from "@/components/ui/modal";
import { useReportConfigContext } from "../contexts/ReportConfigContext";

export function DeleteReportRuleModal() {
  const { deletingRule, isDeletingRule, setDeletingRule, handleConfirmDelete } =
    useReportConfigContext();

  if (!deletingRule) return null;

  return (
    <ConfirmDeleteModal
      isOpen={Boolean(deletingRule)}
      onClose={() => {
        if (!isDeletingRule) setDeletingRule(null);
      }}
      onConfirm={handleConfirmDelete}
      isSubmitting={isDeletingRule}
      title="Xác nhận xóa cấu hình báo cáo"
      description="Các email trong danh sách sẽ ngừng nhận báo cáo tự động ở các chu kỳ tiếp theo."
    >
      <p>
        Bạn có chắc muốn xóa cấu hình báo cáo{" "}
        <strong className="text-[#0F172A]">
          &ldquo;{deletingRule.reportName}&rdquo;
        </strong>{" "}
        ({deletingRule.emails.length} email nhận) không?
      </p>
    </ConfirmDeleteModal>
  );
}
