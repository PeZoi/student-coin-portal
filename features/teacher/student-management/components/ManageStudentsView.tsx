"use client";

import dynamic from "next/dynamic";
import { Search, Loader2, AlertCircle } from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { AuthSecurityConfig } from "@/types/systemConfig";
import { AvailableClassItem } from "@/features/teacher/teacher-management/types";
import { StudentItem } from "@/features/teacher/student-management/types";
import {
  ManageStudentsProvider,
  useManageStudentsContext,
} from "@/features/teacher/student-management/contexts/ManageStudentsContext";
import { StudentsHeader } from "./StudentsHeader";
import { StudentsKpiCards } from "./StudentsKpiCards";
import { StudentsToolbar } from "./StudentsToolbar";
import { StudentsTable } from "./StudentsTable";
import { StudentsMobileList } from "./StudentsMobileList";
import { StudentsBatchBar } from "./StudentsBatchBar";

const StudentFormModal = dynamic(
  () => import("./modals/StudentFormModal").then((m) => m.StudentFormModal),
  { ssr: false }
);
const ChangeStudentClassModal = dynamic(
  () =>
    import("./modals/ChangeStudentClassModal").then(
      (m) => m.ChangeStudentClassModal
    ),
  { ssr: false }
);
const BatchChangeClassModal = dynamic(
  () =>
    import("./modals/BatchChangeClassModal").then(
      (m) => m.BatchChangeClassModal
    ),
  { ssr: false }
);
const ResetStudentPinModal = dynamic(
  () =>
    import("./modals/ResetStudentPinModal").then((m) => m.ResetStudentPinModal),
  { ssr: false }
);
const AdjustStudentCoinsModal = dynamic(
  () =>
    import("./modals/AdjustStudentCoinsModal").then(
      (m) => m.AdjustStudentCoinsModal
    ),
  { ssr: false }
);
const StudentCoinTransactionsModal = dynamic(
  () =>
    import("./modals/StudentCoinTransactionsModal").then(
      (m) => m.StudentCoinTransactionsModal
    ),
  { ssr: false }
);
const DeleteStudentModal = dynamic(
  () => import("./modals/DeleteStudentModal").then((m) => m.DeleteStudentModal),
  { ssr: false }
);
const PermanentDeleteStudentModal = dynamic(
  () =>
    import("./modals/PermanentDeleteStudentModal").then(
      (m) => m.PermanentDeleteStudentModal
    ),
  { ssr: false }
);
const ManageStudentsExportModal = dynamic(
  () =>
    import("./modals/ManageStudentsExportModal").then(
      (m) => m.ManageStudentsExportModal
    ),
  { ssr: false }
);
const ConfirmBatchActionModal = dynamic(
  () =>
    import("./modals/ConfirmBatchActionModal").then(
      (m) => m.ConfirmBatchActionModal
    ),
  { ssr: false }
);
const StudentExchangeGiftsDialog = dynamic(
  () =>
    import(
      "@/features/teacher/student-roster/components/modals/StudentExchangeGiftsModal"
    ).then((m) => m.StudentExchangeGiftsDialog),
  { ssr: false }
);
const StudentPetsBagDialog = dynamic(
  () =>
    import(
      "@/features/teacher/student-roster/components/modals/StudentPetsBagModal"
    ).then((m) => m.StudentPetsBagDialog),
  { ssr: false }
);

interface TeacherManageStudentsViewProps {
  initialStudents?: StudentItem[];
  initialClasses?: AvailableClassItem[];
  userRole?: string;
  authSecurity?: AuthSecurityConfig;
}

/**
 * Component View chính của trang Quản lý học sinh toàn trường
 * - Kết hợp SSR `initialStudents` + `initialClasses` + SWR Cache + Conditional Dynamic Modals
 */
export function TeacherManageStudentsView({
  initialStudents,
  initialClasses,
  userRole,
  authSecurity,
}: TeacherManageStudentsViewProps) {
  return (
    <ManageStudentsProvider
      initialStudents={initialStudents}
      initialClasses={initialClasses}
      userRole={userRole}
      authSecurity={authSecurity}
    >
      <ManageStudentsContent />
    </ManageStudentsProvider>
  );
}

function ManageStudentsContent() {
  const {
    isLoading,
    isError,
    studentsList,
    filteredStudents,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    handleResetFilter,
    handleRefresh,

    // Cờ kiểm soát lazy-load có điều kiện cho toàn bộ Modals
    isStudentFormOpen,
    isChangeClassOpen,
    isBatchChangeClassOpen,
    isResetPinOpen,
    isAdjustCoinsOpen,
    isTransactionsOpen,
    isDeleteModalOpen,
    isPermanentModalOpen,
    isBatchPermanentModalOpen,
    isExportModalOpen,
    confirmBatchAction,
    isRewardsModalOpen,
    rewardsStudent,
    handleCloseRewardsModal,
    isPetsModalOpen,
    petsStudent,
    handleClosePetsModal,
  } = useManageStudentsContext();

  return (
    <div className="space-y-5">
      {/* 1. Header Trang */}
      <StudentsHeader />

      {/* 2. Thẻ Thống kê KPI */}
      <StudentsKpiCards />

      {/* 3. Toolbar và Danh sách học sinh */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <StudentsToolbar />
        <div className="border-b border-slate-200" />

        {isLoading ? (
          <div className="py-20 px-4 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-[#0A62D6] animate-spin mb-3" />
            <p className="text-sm font-medium text-slate-600">
              Đang tải danh sách học sinh...
            </p>
          </div>
        ) : isError && studentsList.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              Không thể tải danh sách học sinh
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
        ) : filteredStudents.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              Không tìm thấy học sinh nào
            </h3>
            <p className="text-sm text-[#475569] mt-1">
              Thử đổi từ khóa tìm kiếm hoặc chuyển sang bộ lọc lớp học khác nhé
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
              <StudentsTable />
            </div>

            <StudentsMobileList />

            <div className="border-t border-slate-200">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={totalItems}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
                itemLabel="học sinh"
              />
            </div>
          </>
        )}
      </div>

      {/* Modals lazy-load có điều kiện (chỉ tải JS chunk & mount khi người dùng mở) */}
      {isStudentFormOpen && <StudentFormModal />}
      {isChangeClassOpen && <ChangeStudentClassModal />}
      {isBatchChangeClassOpen && <BatchChangeClassModal />}
      {isResetPinOpen && <ResetStudentPinModal />}
      {isAdjustCoinsOpen && <AdjustStudentCoinsModal />}
      {isTransactionsOpen && <StudentCoinTransactionsModal />}
      {isDeleteModalOpen && <DeleteStudentModal />}
      {(isPermanentModalOpen || isBatchPermanentModalOpen) && (
        <PermanentDeleteStudentModal />
      )}
      {isExportModalOpen && <ManageStudentsExportModal />}
      {Boolean(confirmBatchAction) && <ConfirmBatchActionModal />}
      {isRewardsModalOpen && rewardsStudent && (
        <StudentExchangeGiftsDialog
          key={rewardsStudent.id}
          student={rewardsStudent}
          isOpen={isRewardsModalOpen}
          onClose={handleCloseRewardsModal}
        />
      )}
      {isPetsModalOpen && petsStudent && (
        <StudentPetsBagDialog
          key={petsStudent.id}
          student={petsStudent}
          isOpen={isPetsModalOpen}
          onClose={handleClosePetsModal}
        />
      )}

      {/* Floating Batch Action Bar */}
      <StudentsBatchBar />
    </div>
  );
}
