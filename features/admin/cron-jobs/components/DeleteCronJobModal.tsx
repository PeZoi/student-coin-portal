"use client";

import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { useAdminCronJobsContext } from "../contexts/AdminCronJobsContext";

export function DeleteCronJobModal() {
  const { deletingJob, setDeletingJob, isDeleting, handleConfirmDelete } =
    useAdminCronJobsContext();

  return (
    <Modal
      isOpen={Boolean(deletingJob)}
      onClose={() => {
        if (!isDeleting) setDeletingJob(null);
      }}
      maxWidth="md"
      disabled={isDeleting}
    >
      <ModalHeader
        title="Xác nhận xóa Cronjob"
        icon={<AlertTriangle className="w-5 h-5" />}
        variant="danger"
        onClose={() => {
          if (!isDeleting) setDeletingJob(null);
        }}
        disabled={isDeleting}
      />

      <ModalBody>
        <div className="space-y-3 text-sm text-slate-600">
          <p>
            Bạn có chắc chắn muốn xóa vĩnh viễn tác vụ Cronjob{" "}
            <strong className="text-[#0F172A]">
              &ldquo;{deletingJob?.title || deletingJob?.url}&rdquo;
            </strong>{" "}
            trên tài khoản <span className="font-semibold">cron-job.org</span>{" "}
            không?
          </p>
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            Hành động này sẽ dừng lịch chạy tự động ngay lập tức và xóa toàn bộ
            lịch sử lưu trên cron-job.org, không thể hoàn tác.
          </div>
        </div>
      </ModalBody>

      <ModalFooter>
        <button
          type="button"
          disabled={isDeleting}
          onClick={() => setDeletingJob(null)}
          className="h-9.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
        >
          Hủy bỏ
        </button>
        <button
          type="button"
          disabled={isDeleting}
          onClick={handleConfirmDelete}
          className="inline-flex items-center gap-1.5 h-9.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
        >
          {isDeleting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          <span>Xác nhận xóa</span>
        </button>
      </ModalFooter>
    </Modal>
  );
}
