"use client";

import dynamic from "next/dynamic";
import { Pagination } from "@/components/ui/Pagination";
import { TeacherExchangeRequestItem } from "../types";
import { TeacherRewardsHeader } from "./TeacherRewardsHeader";
import { TeacherRewardsKpiCards } from "./TeacherRewardsKpiCards";
import { TeacherRewardsToolbar } from "./TeacherRewardsToolbar";
import { TeacherRewardsTable } from "./TeacherRewardsTable";
import { TeacherRewardsGrid } from "./TeacherRewardsGrid";
import { TeacherRewardsBatchBar } from "./TeacherRewardsBatchBar";
import {
  RewardsKpiSkeleton,
  RewardsListSkeleton,
} from "./RewardsSkeleton";
import {
  TeacherRewardsProvider,
  useTeacherRewardsContext,
} from "../contexts/TeacherRewardsContext";

const TeacherRewardDetailModal = dynamic(
  () =>
    import("./TeacherRewardDetailModal").then(
      (m) => m.TeacherRewardDetailModal
    ),
  { ssr: false }
);

const TeacherRewardRejectModal = dynamic(
  () =>
    import("./TeacherRewardRejectModal").then(
      (m) => m.TeacherRewardRejectModal
    ),
  { ssr: false }
);

const TeacherRewardExportModal = dynamic(
  () =>
    import("./TeacherRewardExportModal").then(
      (m) => m.TeacherRewardExportModal
    ),
  { ssr: false }
);

export interface TeacherRewardsViewProps {
  initialRequests?: TeacherExchangeRequestItem[];
  initialMonth?: number | "all";
  initialYear?: number | "all";
  initialClassId?: string;
}

/**
 * Component View chính của trang Đổi quà (Góc giáo viên)
 * - Lazy-load có điều kiện cả 2 Modal (chỉ tải JS chunk khi giáo viên mở modal)
 */
export function TeacherRewardsView({
  initialRequests,
  initialMonth,
  initialYear,
  initialClassId,
}: TeacherRewardsViewProps) {
  return (
    <TeacherRewardsProvider
      initialRequests={initialRequests}
      initialMonth={initialMonth}
      initialYear={initialYear}
      initialClassId={initialClassId}
    >
      <TeacherRewardsContent />
    </TeacherRewardsProvider>
  );
}

function TeacherRewardsContent() {
  const {
    isLoading,
    viewMode,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    isDetailModalOpen,
    selectedRequest,
    isRejectModalOpen,
    rejectModalRequest,
    isExportModalOpen,
    exportModalKey,
  } = useTeacherRewardsContext();

  return (
    <div className="space-y-5">
      <TeacherRewardsHeader />

      {isLoading ? <RewardsKpiSkeleton /> : <TeacherRewardsKpiCards />}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <TeacherRewardsToolbar />

        {isLoading ? (
          <RewardsListSkeleton viewMode={viewMode} />
        ) : viewMode === "table" ? (
          <>
            <div className="hidden md:block">
              <TeacherRewardsTable />
            </div>
            <div className="md:hidden">
              <TeacherRewardsGrid />
            </div>
          </>
        ) : (
          <TeacherRewardsGrid />
        )}

        {!isLoading && totalItems > 0 && (
          <div className="border-t border-slate-200">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              itemLabel="yêu cầu"
            />
          </div>
        )}
      </div>

      {/* Render có điều kiện -> trình duyệt chỉ tải chunk Modal khi thực sự bấm mở */}
      {isDetailModalOpen && selectedRequest && (
        <TeacherRewardDetailModal key={selectedRequest.id} />
      )}

      {isRejectModalOpen && rejectModalRequest && (
        <TeacherRewardRejectModal key={rejectModalRequest.id} />
      )}

      {isExportModalOpen && (
        <TeacherRewardExportModal key={`export-${exportModalKey}`} />
      )}

      <TeacherRewardsBatchBar />
    </div>
  );
}
