"use client";

import { ShieldAlert } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";

interface UnauthorizedClassModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UnauthorizedClassModal({
  isOpen,
  onClose,
}: UnauthorizedClassModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="md">
      <ModalHeader
        title="Không có quyền truy cập lớp học"
        icon={<ShieldAlert className="w-5 h-5" />}
        variant="danger"
        onClose={onClose}
      />

      <ModalBody>
        <div className="space-y-2 text-sm text-slate-600 leading-relaxed">
          <p>
            Hiện tại tài khoản của bạn{" "}
            <strong className="text-[#0F172A]">
              không phụ trách lớp học này
            </strong>{" "}
            hoặc đường dẫn lớp học không tồn tại trong hệ thống.
          </p>
          <p className="text-xs text-slate-500">
            Hệ thống đã tự động chuyển về lớp học bạn đang quản lý. Nếu cần
            quyền phụ trách lớp này, vui lòng liên hệ Quản trị viên hoặc Giáo
            viên trưởng.
          </p>
        </div>
      </ModalBody>

      <ModalFooter className="flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="h-9.5 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#084EB0] text-white text-xs font-bold transition-colors cursor-pointer"
        >
          Đã hiểu &amp; Về lớp của tôi
        </button>
      </ModalFooter>
    </Modal>
  );
}
