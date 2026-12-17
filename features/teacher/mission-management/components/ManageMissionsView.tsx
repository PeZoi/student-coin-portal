"use client";

import dynamic from "next/dynamic";
import {
  AlertCircle,
  Search,
  Plus,
  RefreshCw,
  Trash2,
  School,
} from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { cn } from "@/lib/utils";
import { MISSION_ERROR_TEXTS } from "../constants";
import { TeacherMissionItem, MissionAvailableClass } from "../types";
import {
  ManageMissionsProvider,
  useManageMissionsContext,
} from "../contexts/ManageMissionsContext";
import { MissionsHeader } from "./MissionsHeader";
import { MissionsKpiCards } from "./MissionsKpiCards";
import { MissionsToolbar } from "./MissionsToolbar";
import { MissionsTable } from "./MissionsTable";
import { MissionsGridList } from "./MissionsGridList";
import { MissionsBatchBar } from "./MissionsBatchBar";

const MissionFormModal = dynamic(
  () => import("./modals/MissionFormModal").then((m) => m.MissionFormModal),
  { ssr: false }
);
const DeleteMissionModal = dynamic(
  () => import("./modals/DeleteMissionModal").then((m) => m.DeleteMissionModal),
  { ssr: false }
);
const PermanentDeleteMissionModal = dynamic(
  () =>
    import("./modals/PermanentDeleteMissionModal").then(
      (m) => m.PermanentDeleteMissionModal
    ),
  { ssr: false }
);
const MissionProgressModal = dynamic(
  () =>
    import("./modals/MissionProgressModal").then((m) => m.MissionProgressModal),
  { ssr: false }
);

interface ManageMissionsViewProps {
  initialMissions?: TeacherMissionItem[];
  initialClasses?: MissionAvailableClass[];
  userRole?: string;
  initialClassId?: string;
  initialHasError?: boolean;
  lateSubmissionGraceDays?: number;
}

export function ManageMissionsView({
  initialMissions,
  initialClasses,
  userRole,
  initialClassId,
  initialHasError,
  lateSubmissionGraceDays,
}: ManageMissionsViewProps) {
  return (
    <ManageMissionsProvider
      initialMissions={initialMissions}
      initialClasses={initialClasses}
      userRole={userRole}
      initialClassId={initialClassId}
      initialHasError={initialHasError}
      lateSubmissionGraceDays={lateSubmissionGraceDays}
    >
      <ManageMissionsContent />
    </ManageMissionsProvider>
  );
}

function ManageMissionsContent() {
  const {
    filteredMissions,
    viewMode,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    statusFilter,
    handleResetFilter,
    handleOpenCreateMission,
    availableClasses,
    isAdmin,
    isLoading,
    isRefreshing,
    isError,
    handleRefresh,
  } = useManageMissionsContext();

  const isTeacherWithNoClasses = !isAdmin && availableClasses.length === 0;

  return (
    <div className="space-y-5">
      {/* 1. Header Trang */}
      <MissionsHeader />

      {/* 1b. Banner cảnh báo lỗi kết nối */}
      {isError && (
        <div className="bg-rose-50/85 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-extrabold text-rose-900">
                {MISSION_ERROR_TEXTS.LIST_LOAD_TITLE}
              </p>
              <p className="text-xs text-rose-700 mt-0.5">
                {MISSION_ERROR_TEXTS.LIST_LOAD_DESC}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer shrink-0 self-start sm:self-center"
          >
            <RefreshCw
              className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin")}
            />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* 2. Thẻ Thống kê KPI */}
      <div
        className={cn(
          "space-y-5 transition-opacity duration-150",
          isRefreshing && "opacity-70"
        )}
      >
        <MissionsKpiCards />

        {/* 3. Toolbar và Danh sách bài tập trong cùng một Card đồng bộ */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <MissionsToolbar />
          <div className="border-b border-slate-200" />

          {isTeacherWithNoClasses ? (
            <div className="py-16 px-4 text-center">
              <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
                <School className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-[#0F172A]">
                Chưa được phân công lớp học
              </h3>
              <p className="text-sm text-[#475569] mt-1 max-w-md mx-auto">
                Tài khoản giáo viên của bạn hiện chưa được phân công phụ trách
                lớp học nào. Vui lòng liên hệ Quản trị viên để được phân lớp
                trước khi giao hoặc quản lý bài tập nhé.
              </p>
            </div>
          ) : isLoading ? (
            <div className="p-4 sm:p-6 space-y-4 animate-pulse">
              {[1, 2, 3, 4, 5].map((row) => (
                <div
                  key={row}
                  className="flex items-center justify-between py-3 border-b border-slate-100 last:border-b-0 gap-4"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 shrink-0" />
                    <div className="space-y-2 flex-1 max-w-sm">
                      <div className="h-4 w-3/4 bg-slate-200 rounded-md" />
                      <div className="h-3 w-1/2 bg-slate-100 rounded-md" />
                    </div>
                  </div>

                  <div className="hidden md:block h-6 w-20 bg-slate-100 rounded-xl shrink-0" />
                  <div className="hidden lg:block h-6 w-28 bg-slate-100 rounded-lg shrink-0" />
                  <div className="h-6 w-24 bg-slate-100 rounded-full shrink-0" />
                  <div className="h-9 w-28 bg-slate-100 rounded-xl shrink-0" />
                </div>
              ))}
            </div>
          ) : filteredMissions.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                {statusFilter === "deleted" ? (
                  <Trash2 className="w-6 h-6 text-slate-400" />
                ) : (
                  <Search className="w-6 h-6" />
                )}
              </div>
              <h3 className="text-base font-semibold text-[#0F172A]">
                {statusFilter === "deleted"
                  ? "Thùng rác đang trống"
                  : "Không tìm thấy bài tập nào phù hợp"}
              </h3>
              <p className="text-sm text-[#475569] mt-1 max-w-md mx-auto">
                {statusFilter === "deleted"
                  ? "Hiện tại không có bài tập nào bị xóa trong thùng rác."
                  : "Thử đổi từ khóa tìm kiếm hoặc giao một bài tập mới cho học sinh nhé."}
              </p>
              <div className="mt-4 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleResetFilter}
                  className="inline-flex items-center justify-center h-9 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  {statusFilter === "deleted"
                    ? "Về danh sách chính"
                    : "Xóa bộ lọc"}
                </button>
                {statusFilter !== "deleted" && (
                  <button
                    type="button"
                    onClick={handleOpenCreateMission}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Giao bài tập mới</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {viewMode === "table" ? (
                <>
                  <div className="hidden md:block">
                    <MissionsTable />
                  </div>
                  <MissionsGridList mobileOnly />
                </>
              ) : (
                <MissionsGridList />
              )}

              <div className="border-t border-slate-200">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  pageSize={pageSize}
                  totalItems={totalItems}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={setPageSize}
                  itemLabel="bài tập"
                />
              </div>
            </>
          )}
        </div>
      </div>

      <MissionFormModal />
      <DeleteMissionModal />
      <PermanentDeleteMissionModal />
      <MissionProgressModal />
      <MissionsBatchBar />
    </div>
  );
}
