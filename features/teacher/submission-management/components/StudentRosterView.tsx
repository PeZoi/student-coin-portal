"use client";

import { useManageSubmissionsContext } from "../contexts/ManageSubmissionsContext";
import { useStudentRoster } from "../hooks/useStudentRoster";
import { StudentRosterToolbar } from "./roster/StudentRosterToolbar";
import { StudentRosterCard } from "./roster/StudentRosterCard";
import { BatchApproveConfirmModal } from "./roster/BatchApproveConfirmModal";
import { BatchAiGradeConfirmModal } from "./roster/BatchAiGradeConfirmModal";

/**
 * Giao diện Danh sách toàn bộ Học sinh của Bài tập (Student Roster View)
 * - Tách toàn bộ logic lọc/tìm kiếm/modal/copy SĐT sang Micro-Hook `useStudentRoster`
 * - Tái sử dụng trực tiếp bộ đếm từ Context, không duyệt lặp lại mảng học sinh
 */
export function StudentRosterView() {
  const {
    studentRoster,
    pendingCount,
    approvedCount,
    rejectedCount,
    selectedMission,
    selectedMissionId,
    validAiPendingCount,
    validAiPendingTotalCoins,
    batchAiGradableCount,
    isSubmitting,
    submittingAction,
    handleBatchApproveValid,
    handleBatchGradeAi,
  } = useManageSubmissionsContext();

  const roster = useStudentRoster({
    studentRoster,
    pendingCount,
    approvedCount,
    rejectedCount,
  });

  const resolvedMissionId = selectedMissionId ?? selectedMission?.id ?? "";

  return (
    <div className="space-y-4">
      <StudentRosterToolbar
        statusFilter={roster.statusFilter}
        onStatusFilterChange={roster.setStatusFilter}
        searchQuery={roster.searchQuery}
        onSearchChange={roster.setSearchQuery}
        counts={roster.counts}
        validAiPendingCount={validAiPendingCount}
        batchAiGradableCount={batchAiGradableCount}
        isSubmitting={isSubmitting}
        isBatchGradingAi={submittingAction === "batch_grade_ai"}
        onBatchApprove={() => roster.setIsBatchModalOpen(true)}
        onBatchGradeAi={() => roster.setIsBatchAiModalOpen(true)}
      />

      <BatchApproveConfirmModal
        isOpen={roster.isBatchModalOpen}
        onClose={() => roster.setIsBatchModalOpen(false)}
        onConfirm={handleBatchApproveValid}
        isSubmitting={isSubmitting}
        validCount={validAiPendingCount}
        totalEstimatedCoins={validAiPendingTotalCoins}
      />

      <BatchAiGradeConfirmModal
        isOpen={roster.isBatchAiModalOpen}
        onClose={() => roster.setIsBatchAiModalOpen(false)}
        onConfirm={handleBatchGradeAi}
        isSubmitting={submittingAction === "batch_grade_ai"}
        gradableCount={batchAiGradableCount}
      />

      {roster.filteredRoster.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-2 shadow-2xs">
          <p className="text-sm font-bold text-[#0F172A]">
            Không tìm thấy học sinh nào khớp bộ lọc
          </p>
          <button
            type="button"
            onClick={roster.handleResetFilters}
            className="text-xs text-[#0A62D6] font-bold underline cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {roster.filteredRoster.map((student) => (
            <StudentRosterCard
              key={student.id}
              student={student}
              missionId={resolvedMissionId}
              selectedMission={selectedMission}
              onCopyPhone={roster.handleCopyParentPhone}
            />
          ))}
        </div>
      )}
    </div>
  );
}
