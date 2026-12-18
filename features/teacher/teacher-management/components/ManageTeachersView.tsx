"use client";

import dynamic from "next/dynamic";
import { Search, Loader2, AlertCircle } from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { ConfirmBatchActionModal } from "@/components/ui/ConfirmBatchActionModal";
import { TeachersHeader } from "./TeachersHeader";
import { TeachersKpiCards } from "./TeachersKpiCards";
import { TeachersToolbar } from "./TeachersToolbar";
import { TeachersTable } from "./TeachersTable";
import { TeachersMobileList } from "./TeachersMobileList";
import { TeachersBatchBar } from "./TeachersBatchBar";
import {
  AvailableClassItem,
  TeacherStaffItem,
} from "@/features/teacher/teacher-management/types";
import type { AuthSecurityConfig } from "@/types/systemConfig";
import {
  ManageTeachersProvider,
  useManageTeachersContext,
} from "@/features/teacher/teacher-management/contexts/ManageTeachersContext";

const TeacherFormModal = dynamic(
  () => import("./modals/TeacherFormModal").then((m) => m.TeacherFormModal),
  { ssr: false }
);
const AssignClassesModal = dynamic(
  () => import("./modals/AssignClassesModal").then((m) => m.AssignClassesModal),
  { ssr: false }
);
const ResetPasswordModal = dynamic(
  () => import("./modals/ResetPasswordModal").then((m) => m.ResetPasswordModal),
  { ssr: false }
);
const DeleteTeacherModal = dynamic(
  () => import("./modals/DeleteTeacherModal").then((m) => m.DeleteTeacherModal),
  { ssr: false }
);
const PermanentDeleteTeacherModal = dynamic(
  () =>
    import("./modals/PermanentDeleteTeacherModal").then(
      (m) => m.PermanentDeleteTeacherModal
    ),
  { ssr: false }
);

interface TeacherManageTeachersViewProps {
  initialTeachers?: TeacherStaffItem[];
  initialClasses?: AvailableClassItem[];
  userRole?: string;
  currentUserId?: string;
  authSecurity?: AuthSecurityConfig;
}

export function TeacherManageTeachersView({
  initialTeachers,
  initialClasses,
  userRole,
  currentUserId,
  authSecurity,
}: TeacherManageTeachersViewProps) {
  return (
    <ManageTeachersProvider
      initialTeachers={initialTeachers}
      initialClasses={initialClasses}
      userRole={userRole}
      currentUserId={currentUserId}
      authSecurity={authSecurity}
    >
      <ManageTeachersContent />
    </ManageTeachersProvider>
  );
}

function ManageTeachersContent() {
  const {
    isLoading,
    isError,
    teachersList,
    filteredTeachers,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    handleResetFilter,
    handleRefresh,
    isTeacherFormOpen,
    isAssignModalOpen,
    isResetPasswordOpen,
    isDeleteModalOpen,
    isPermanentModalOpen,
    isBatchPermanentModalOpen,
    confirmBatchAction,
    setConfirmBatchAction,
    selectedIds,
    batchActionLoading,
    handleBatchDeactivate,
    handleBatchSoftDelete,
  } = useManageTeachersContext();

  return (
    <div className="space-y-5">
      <TeachersHeader />
      <TeachersKpiCards />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <TeachersToolbar />
        <div className="border-b border-slate-200" />

        {isLoading ? (
          <div className="py-20 px-4 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-[#0A62D6] animate-spin mb-3" />
            <p className="text-sm font-medium text-slate-600">
              Đang tải danh sách giáo viên...
            </p>
          </div>
        ) : isError && teachersList.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              Không thể tải danh sách giáo viên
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
        ) : filteredTeachers.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              Không tìm thấy giáo viên nào
            </h3>
            <p className="text-sm text-[#475569] mt-1">
              Thử đổi từ khóa tìm kiếm hoặc bộ lọc vai trò / trạng thái nhé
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
              <TeachersTable />
            </div>

            <TeachersMobileList />

            <div className="border-t border-slate-200">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={totalItems}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
                itemLabel="giáo viên"
              />
            </div>
          </>
        )}
      </div>

      {/* Conditional mount toàn bộ Modals */}
      {isTeacherFormOpen && <TeacherFormModal />}
      {isAssignModalOpen && <AssignClassesModal />}
      {isResetPasswordOpen && <ResetPasswordModal />}
      {isDeleteModalOpen && <DeleteTeacherModal />}
      {(isPermanentModalOpen || isBatchPermanentModalOpen) && (
        <PermanentDeleteTeacherModal />
      )}

      {confirmBatchAction && selectedIds.length > 0 && (
        <ConfirmBatchActionModal
          isOpen
          variant={confirmBatchAction}
          count={selectedIds.length}
          entityLabel="tài khoản giáo viên"
          description={
            confirmBatchAction === "delete_soft"
              ? "Các tài khoản sẽ bị vô hiệu hóa, chuyển vào thùng rác và có thể khôi phục bởi Admin"
              : "Các tài khoản sẽ tạm thời không thể đăng nhập cho đến khi được kích hoạt lại"
          }
          bodyHighlight={`Bạn đang thao tác trên ${selectedIds.length} giáo viên đã chọn.`}
          bodyDetail={
            confirmBatchAction === "delete_soft"
              ? "Lịch sử duyệt bài, giao bài tập và phân công lớp vẫn được bảo toàn để Admin khôi phục lại khi cần."
              : "Toàn bộ thông tin hồ sơ và phân công lớp của giáo viên vẫn được giữ nguyên."
          }
          submitLabel={
            confirmBatchAction === "delete_soft"
              ? `Xác nhận chuyển (${selectedIds.length})`
              : `Xác nhận tạm khóa (${selectedIds.length})`
          }
          submittingLabel={
            confirmBatchAction === "delete_soft"
              ? "Đang chuyển..."
              : "Đang tạm khóa..."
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

      <TeachersBatchBar />
    </div>
  );
}
