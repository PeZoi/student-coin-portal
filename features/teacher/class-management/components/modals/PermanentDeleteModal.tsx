"use client";

import { useCallback } from "react";
import { Trash2, AlertTriangle } from "lucide-react";
import {
	Modal,
	ModalHeader,
	ModalBody,
	ModalFooter,
} from "@/components/ui/modal";
import { useTeacherClassesContext } from "@/features/teacher/class-management/contexts/TeacherClassesContext";

/**
 * Modal xác nhận Xóa vĩnh viễn (Hard Delete - Tầng 2 dành riêng cho Admin)
 * - Tái sử dụng Modal, ModalHeader, ModalBody, ModalFooter từ @/components/ui/modal
 */
export function PermanentDeleteModal() {
	const {
		isBatchPermanentModalOpen,
		isPermanentModalOpen,
		handleCloseBatchPermanentModal,
		handleClosePermanentModal,
		permanentTargetClass: item,
		selectedIds,
		handleConfirmBatchPermanentDelete,
		handleConfirmPermanentDelete,
		isSubmitting,
	} = useTeacherClassesContext();

	const isBatch = isBatchPermanentModalOpen;
	const isOpen = isBatch ? isBatchPermanentModalOpen : isPermanentModalOpen;
	const onClose = isBatch
		? handleCloseBatchPermanentModal
		: handleClosePermanentModal;
	const count = selectedIds.length;
	const onConfirm = isBatch
		? handleConfirmBatchPermanentDelete
		: handleConfirmPermanentDelete;

	const handleClose = useCallback(() => {
		if (!isSubmitting) {
			onClose();
		}
	}, [isSubmitting, onClose]);

	if (!isOpen) return null;
	if (!isBatch && !item) return null;

	return (
		<Modal
			isOpen={isOpen}
			onClose={handleClose}
			maxWidth='md'
			disabled={isSubmitting}
		>
			<ModalHeader
				variant='danger'
				icon={<Trash2 className='w-5 h-5' />}
				title='Xác nhận xóa vĩnh viễn'
				description={
					<span className='text-rose-600 font-semibold'>
						Cảnh báo: Hành động này KHÔNG THỂ HOÀN TÁC
					</span>
				}
				onClose={handleClose}
				disabled={isSubmitting}
			/>

			<ModalBody>
				<p className='text-sm text-slate-700 leading-relaxed'>
					{isBatch ? (
						<>
							Bạn có chắc chắn muốn xóa vĩnh viễn{" "}
							<span className='font-bold text-rose-600'>
								{count} lớp học
							</span>{" "}
							đã chọn khỏi cơ sở dữ liệu không?
						</>
					) : (
						<>
							Bạn có chắc chắn muốn xóa vĩnh viễn lớp học{" "}
							<span className='font-bold text-slate-900'>
								&quot;{item?.class_name}&quot;
							</span>{" "}
							khỏi cơ sở dữ liệu không?
						</>
					)}
				</p>

				<div className='rounded-xl bg-rose-50 border border-rose-200/80 p-3.5 flex items-start gap-2.5 text-xs text-rose-800 leading-relaxed'>
					<AlertTriangle className='w-4 h-4 text-rose-600 shrink-0 mt-0.5' />
					<div className='space-y-1'>
						<p className='font-semibold text-rose-900'>
							Các tác động sau khi xóa vĩnh viễn:
						</p>
						<ul className='list-disc list-inside space-y-0.5 text-rose-700'>
							<li>
								Toàn bộ học sinh thuộc lớp sẽ chuyển về trạng thái
								&quot;Chưa phân lớp&quot; (vẫn giữ nguyên tài khoản và số dư xu).
							</li>
							<li>
								Gỡ bỏ toàn bộ phân công giáo viên và liên kết bài tập của lớp.
							</li>
							<li>
								Xóa toàn bộ tiến độ bài tập gắn với lớp học này và lịch sử Bảng xếp hạng tháng của lớp.
							</li>
						</ul>
					</div>
				</div>
			</ModalBody>

			<ModalFooter
				showCancel
				cancelLabel='Hủy bỏ'
				onCancel={handleClose}
				cancelDisabled={isSubmitting}
				showSubmit
				submitLabel='Xác nhận xóa vĩnh viễn'
				submittingLabel='Đang xóa vĩnh viễn...'
				onSubmit={() => onConfirm()}
				isSubmitting={isSubmitting}
				submitVariant='danger'
			/>
		</Modal>
	);
}
