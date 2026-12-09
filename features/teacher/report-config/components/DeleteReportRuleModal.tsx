"use client";

import { AlertTriangle, Trash2 } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { useReportConfigContext } from "../contexts/ReportConfigContext";

export function DeleteReportRuleModal() {
  const { deletingRule, setDeletingRule, handleConfirmDelete } =
    useReportConfigContext();

  return (
    <Modal
      isOpen={Boolean(deletingRule)}
      onClose={() => setDeletingRule(null)}
      maxWidth="md"
    >
      <ModalHeader
        title="Xác nhận xóa cấu hình báo cáo"
        icon={<AlertTriangle className="w-5 h-5" />}
        variant="danger"
        onClose={() => setDeletingRule(null)}
      />

      <ModalBody>
        <p className="text-sm text-slate-600">
          Bạn có chắc muốn xóa cấu hình báo cáo{" "}
          <strong className="text-[#0F172A]">
            &ldquo;{deletingRule?.reportName}&rdquo;
          </strong>{" "}
          ({deletingRule?.emails.length ?? 0} email nhận) không? Các email trong
          danh sách sẽ ngừng nhận báo cáo tự động ở các chu kỳ tiếp theo.
        </p>
      </ModalBody>

      <ModalFooter>
        <button
          type="button"
          onClick={() => setDeletingRule(null)}
          className="h-9.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
        >
          Hủy bỏ
        </button>
        <button
          type="button"
          onClick={handleConfirmDelete}
          className="inline-flex items-center gap-1.5 h-9.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Xác nhận xóa</span>
        </button>
      </ModalFooter>
    </Modal>
  );
}
