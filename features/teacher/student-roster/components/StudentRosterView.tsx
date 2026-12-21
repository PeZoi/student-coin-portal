"use client";

import dynamic from "next/dynamic";
import { School } from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";
import { AuthSecurityConfig } from "@/types/systemConfig";
import { TeacherRosterStudent } from "../types";
import {
  StudentRosterProvider,
  useStudentRosterContext,
} from "../contexts/StudentRosterContext";
import { StudentRosterHeader } from "./StudentRosterHeader";
import { StudentRosterKpiCards } from "./StudentRosterKpiCards";
import { StudentRosterToolbar } from "./StudentRosterToolbar";
import { StudentRosterTable } from "./StudentRosterTable";
import { StudentRosterBatchBar } from "./StudentRosterBatchBar";
import { StudentRosterTableSkeleton } from "./StudentRosterSkeleton";

const StudentExchangeGiftsModal = dynamic(
  () =>
    import("./modals/StudentExchangeGiftsModal").then(
      (m) => m.StudentExchangeGiftsModal
    ),
  { ssr: false }
);
const StudentPetsBagModal = dynamic(
  () =>
    import("./modals/StudentPetsBagModal").then((m) => m.StudentPetsBagModal),
  { ssr: false }
);
const StudentCoinTransactionsModal = dynamic(
  () =>
    import(
      "@/features/teacher/student-management/components/modals/StudentCoinTransactionsModal"
    ).then((m) => m.StudentCoinTransactionsModal),
  { ssr: false }
);
const StudentAssignedMissionsModal = dynamic(
  () =>
    import("./modals/StudentAssignedMissionsModal").then(
      (m) => m.StudentAssignedMissionsModal
    ),
  { ssr: false }
);
const AdjustStudentCoinsModal = dynamic(
  () =>
    import(
      "@/features/teacher/student-management/components/modals/AdjustStudentCoinsModal"
    ).then((m) => m.AdjustStudentCoinsModal),
  { ssr: false }
);
const ResetStudentPinModal = dynamic(
  () =>
    import(
      "@/features/teacher/student-management/components/modals/ResetStudentPinModal"
    ).then((m) => m.ResetStudentPinModal),
  { ssr: false }
);
const StudentRosterExportModal = dynamic(
  () =>
    import("./modals/StudentRosterExportModal").then(
      (m) => m.StudentRosterExportModal
    ),
  { ssr: false }
);
const InitStudentCoinsModal = dynamic(
  () =>
    import("./modals/InitStudentCoinsModal").then(
      (m) => m.InitStudentCoinsModal
    ),
  { ssr: false }
);

interface StudentRosterViewProps {
  initialStudents?: TeacherRosterStudent[];
  initialClasses?: Array<{
    id: string;
    class_name: string;
    student_count: number;
    is_active: boolean;
  }>;
  initialClassId?: string;
  userRole?: string;
  authSecurity?: AuthSecurityConfig;
}

export function StudentRosterView({
  initialStudents = [],
  initialClasses = [],
  initialClassId,
  userRole,
  authSecurity,
}: StudentRosterViewProps) {
  const selectedWorkspaceClassId = useTeacherWorkspaceStore(
    (state) => state.selectedClassId
  );
  const activeClassId = selectedWorkspaceClassId ?? initialClassId ?? null;

  return (
    <StudentRosterProvider
      key={activeClassId ?? "default"}
      initialStudents={initialStudents}
      initialClasses={initialClasses}
      initialClassId={initialClassId}
      userRole={userRole}
      authSecurity={authSecurity}
    >
      <StudentRosterContent />
    </StudentRosterProvider>
  );
}

function StudentRosterContent() {
  const {
    isTeacherWithNoClasses,
    isLoading,
    filteredStudents,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    isRewardsModalOpen,
    rewardsStudent,
    isPetsModalOpen,
    petsStudent,
    isHistoryModalOpen,
    historyStudent,
    isMissionsModalOpen,
    missionsStudent,
    isAwardModalOpen,
    awardStudent,
    isResetPinModalOpen,
    resetPinStudent,
    isExportModalOpen,
    exportModalKey,
    isInitCoinsModalOpen,
    initCoinsModalKey,
  } = useStudentRosterContext();

  return (
    <div className="space-y-5">
      <StudentRosterHeader />

      <StudentRosterKpiCards />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <StudentRosterToolbar />

        {isTeacherWithNoClasses ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
              <School className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              Chưa được phân công lớp học
            </h3>
            <p className="text-sm text-[#475569] mt-1 max-w-md mx-auto">
              Tài khoản giáo viên của bạn hiện chưa được phân công phụ trách lớp học nào. Vui lòng liên hệ Quản trị viên để được phân lớp trước khi quản lý học sinh nhé.
            </p>
          </div>
        ) : isLoading ? (
          <StudentRosterTableSkeleton rows={6} />
        ) : (
          <>
            <StudentRosterTable />

            <div className="border-t border-slate-200">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={filteredStudents.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
                itemLabel="học sinh"
              />
            </div>
          </>
        )}
      </div>

      <StudentRosterBatchBar />

      {/* Render có điều kiện -> trình duyệt chỉ tải JS chunk của từng Modal khi thực sự bấm mở */}
      {isRewardsModalOpen && rewardsStudent && (
        <StudentExchangeGiftsModal key={`rewards-${rewardsStudent.id}`} />
      )}

      {isPetsModalOpen && petsStudent && (
        <StudentPetsBagModal key={`pets-${petsStudent.id}`} />
      )}

      {isHistoryModalOpen && historyStudent && (
        <StudentCoinTransactionsModal key={`history-${historyStudent.id}`} />
      )}

      {isMissionsModalOpen && missionsStudent && (
        <StudentAssignedMissionsModal key={`missions-${missionsStudent.id}`} />
      )}

      {isAwardModalOpen && (
        <AdjustStudentCoinsModal key={`award-${awardStudent?.id ?? "batch"}`} />
      )}

      {isResetPinModalOpen && resetPinStudent && (
        <ResetStudentPinModal key={`pin-${resetPinStudent.id}`} />
      )}

      {isExportModalOpen && (
        <StudentRosterExportModal key={`export-${exportModalKey}`} />
      )}

      {isInitCoinsModalOpen && (
        <InitStudentCoinsModal key={`init-coins-${initCoinsModalKey}`} />
      )}
    </div>
  );
}
