"use client";

import dynamic from "next/dynamic";
import { Search, Loader2, AlertCircle } from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { ConfirmBatchActionModal } from "@/components/ui/ConfirmBatchActionModal";
import { ClassesHeader } from "./ClassesHeader";
import { ClassesKpiCards } from "./ClassesKpiCards";
import { ClassesToolbar } from "./ClassesToolbar";
import { ClassesTable } from "./ClassesTable";
import { ClassesMobileList } from "./ClassesMobileList";
import { ClassesBatchBar } from "./ClassesBatchBar";
import { TeacherClassItem } from "@/features/teacher/class-management/types";
import {
  TeacherClassesProvider,
  useTeacherClassesContext,
} from "@/features/teacher/class-management/contexts/TeacherClassesContext";

const ClassFormModal = dynamic(
  () => import("./modals/ClassFormModal").then((m) => m.ClassFormModal),
  { ssr: false }
);
const AssignTeachersModal = dynamic(
  () =>
    import("./modals/AssignTeachersModal").then((m) => m.AssignTeachersModal),
  { ssr: false }
);
const DeleteClassModal = dynamic(
  () => import("./modals/DeleteClassModal").then((m) => m.DeleteClassModal),
  { ssr: false }
);
const PermanentDeleteModal = dynamic(
  () =>
    import("./modals/PermanentDeleteModal").then((m) => m.PermanentDeleteModal),
  { ssr: false }
);
const ClassStudentsModal = dynamic(
  () => import("./modals/ClassStudentsModal").then((m) => m.ClassStudentsModal),
  { ssr: false }
);

interface TeacherClassesViewProps {
  initialClasses?: TeacherClassItem[];
  userRole?: string;
}

export function TeacherClassesView({
  initialClasses,
  userRole,
}: TeacherClassesViewProps) {
  return (
    <TeacherClassesProvider initialClasses={initialClasses} userRole={userRole}>
      <TeacherClassesContent />
    </TeacherClassesProvider>
  );
}

function TeacherClassesContent() {
  const {
    isLoading,
    isError,
    classesList,
    filteredClasses,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    handleResetFilter,
    handleRefresh,
    isClassFormOpen,
    isAssignModalOpen,
    isDeleteModalOpen,
    isPermanentModalOpen,
    isBatchPermanentModalOpen,
    isStudentsModalOpen,
    confirmBatchAction,
    setConfirmBatchAction,
    selectedIds,
    batchActionLoading,
    handleBatchDeactivate,
    handleBatchSoftDelete,
  } = useTeacherClassesContext();

  return (
    <div className="space-y-5">
      <ClassesHeader />
      <ClassesKpiCards />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <ClassesToolbar />
        <div className="border-b border-slate-200" />

        {isLoading ? (
          <div className="py-20 px-4 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-[#0A62D6] animate-spin mb-3" />
            <p className="text-sm font-medium text-slate-600">
              Đang tải danh sách lớp học...
            </p>
          </div>
        ) : isError && classesList.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              Không thể tải danh sách lớp học
            </h3>
            <p className="text-sm text-[#475569] mt-1">
              Đã xảy ra lỗi khi kết nối với máy chủ. Vui lòng thử lại.
            </p>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-4 inline-flex items-center justify-center h-9 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Thử tải lại
            </button>
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              Không tìm thấy lớp học nào
            </h3>
            <p className="text-sm text-[#475569] mt-1">
              Thử đổi từ khóa hoặc bộ lọc nhé
            </p>
            <button
              type="button"
              onClick={handleResetFilter}
              className="mt-4 inline-flex items-center justify-center h-9 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <ClassesTable />
            </div>

            <ClassesMobileList />

            <div className="border-t border-slate-200">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={totalItems}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
                itemLabel="lớp học"
              />
            </div>
          </>
        )}
      </div>

      {/* Conditional mount toàn bộ Modals để tận dụng thực sự lazy code-splitting */}
      {isClassFormOpen && <ClassFormModal />}
      {isAssignModalOpen && <AssignTeachersModal />}
      {isDeleteModalOpen && <DeleteClassModal />}
      {(isPermanentModalOpen || isBatchPermanentModalOpen) && (
        <PermanentDeleteModal />
      )}
      {isStudentsModalOpen && <ClassStudentsModal />}

      {confirmBatchAction && selectedIds.length > 0 && (
        <ConfirmBatchActionModal
          isOpen
          variant={confirmBatchAction}
          count={selectedIds.length}
          entityLabel="lớp học"
          description={
            confirmBatchAction === "delete_soft"
              ? "Các lớp sẽ được chuyển vào thùng rác và có thể khôi phục bởi Quản trị viên"
              : "Các lớp sẽ tạm ẩn khỏi không gian làm việc cho đến khi được hiện lại"
          }
          bodyHighlight={`Bạn đang thao tác trên ${selectedIds.length} lớp học đã chọn.`}
          bodyDetail={
            confirmBatchAction === "delete_soft"
              ? "Học sinh, số xu và lịch sử bài nộp của các lớp vẫn được bảo toàn an toàn trên hệ thống."
              : "Toàn bộ dữ liệu lớp học, phân công giáo viên và học sinh vẫn được giữ nguyên."
          }
          submitLabel={
            confirmBatchAction === "delete_soft"
              ? `Xác nhận chuyển (${selectedIds.length})`
              : `Xác nhận tạm ẩn (${selectedIds.length})`
          }
          submittingLabel={
            confirmBatchAction === "delete_soft"
              ? "Đang chuyển..."
              : "Đang tạm ẩn..."
          }
          isSubmitting={Boolean(batchActionLoading)}
          onClose={() => setConfirmBatchAction(null)}
          onConfirm={
            confirmBatchAction === "delete_soft"
              ? handleBatchSoftDelete
              : handleBatchDeactivate
          }
        />
      )}

      <ClassesBatchBar />
    </div>
  );
}
