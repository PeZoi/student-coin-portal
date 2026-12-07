"use client";

import { Pagination } from "@/components/ui/Pagination";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import { AiLogsProvider, useAiLogsContext } from "../contexts/AiLogsContext";
import { AiLogsPagePayload } from "../types";
import { AiCallsTable } from "./AiCallsTable";
import { AiDismissedErrorsPanel } from "./AiDismissedErrorsPanel";
import { AiLogDetailModal } from "./AiLogDetailModal";
import { AiLogsHeader } from "./AiLogsHeader";
import { AiLogsKpiCards } from "./AiLogsKpiCards";
import { AiLogsTableSkeleton } from "./AiLogsSkeleton";
import { AiLogsToolbar } from "./AiLogsToolbar";

function AdminAiLogsContent() {
  const {
    activeTab,
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    isTableLoading,
    isError,
    handleRefresh,
  } = useAiLogsContext();

  return (
    <div className="space-y-6 pb-10">
      <AiLogsHeader />

      <AiLogsKpiCards />

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
        <AiLogsToolbar />

        {isTableLoading ? (
          <AiLogsTableSkeleton rows={Math.min(pageSize, 10)} />
        ) : isError ? (
          <div className="py-12 px-4 text-center">
            <p className="text-sm font-bold text-rose-700">
              Không thể tải dữ liệu Nhật ký AI lúc này.
            </p>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-3 h-9 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-semibold transition-colors cursor-pointer"
            >
              Thử tải lại
            </button>
          </div>
        ) : activeTab === "calls" ? (
          <AiCallsTable />
        ) : (
          <AiDismissedErrorsPanel />
        )}

        {totalItems > 0 && (
          <div className="border-t border-slate-100">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={handlePageSizeChange}
              pageSizeOptions={[...TABLE_PAGINATION_DEFAULTS.PAGE_SIZE_OPTIONS]}
              itemLabel={
                activeTab === "calls" ? "lượt gọi AI" : "lỗi bị bỏ qua"
              }
            />
          </div>
        )}
      </div>

      <AiLogDetailModal />
    </div>
  );
}

interface AdminAiLogsViewProps {
  initialData?: AiLogsPagePayload;
}

/**
 * Giao diện chính trang Nhật ký AI Chấm bài (độc quyền Quản trị viên)
 */
export function AdminAiLogsView({ initialData }: AdminAiLogsViewProps = {}) {
  return (
    <AiLogsProvider initialData={initialData}>
      <AdminAiLogsContent />
    </AiLogsProvider>
  );
}
