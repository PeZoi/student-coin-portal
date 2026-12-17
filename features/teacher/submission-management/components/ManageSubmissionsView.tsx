"use client";

import { useCallback, useEffect } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppRoutes } from "@/constants/routes";
import { SUBMISSION_ERROR_TEXTS } from "../constants";
import {
  ManageSubmissionsProvider,
  useManageSubmissionsContext,
} from "../contexts/ManageSubmissionsContext";
import { UseManageSubmissionsParams } from "../hooks/useManageSubmissions";
import { useSubmissionUiStore } from "../stores/useSubmissionUiStore";
import { MissionsOverviewView } from "./MissionsOverviewView";
import { MissionDetailHeader } from "./MissionDetailHeader";
import { StudentRosterView } from "./StudentRosterView";
import { StudioTopBar } from "./StudioTopBar";
import { SubmissionImageViewer } from "./SubmissionImageViewer";
import { SubmissionGradingPanel } from "./SubmissionGradingPanel";
import { UnauthorizedClassModal } from "./UnauthorizedClassModal";
import {
  SubmissionDetailSkeleton,
  SubmissionStudioSkeleton,
} from "./SubmissionsSkeleton";

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName;
  return (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    target.isContentEditable
  );
}

/**
 * Giao diện gốc của Không Gian Duyệt Bài Tập (`/teacher/submissions`)
 * - Kiến trúc 2 tầng (Level 1: Assignment Hub ↔ Level 2: Chi tiết Roster & Studio chấm bài)
 * - Hỗ trợ Chế độ chấm toàn màn hình (Fullscreen Grading Mode) giữ nguyên khi chuyển học sinh
 * - Phím tắt: `F` bật/tắt Toàn màn hình (khi ở Studio), `Esc` thoát Toàn màn hình
 */
export function ManageSubmissionsView(props: UseManageSubmissionsParams) {
  const isGradingFullscreen = useSubmissionUiStore(
    (state) => state.isGradingFullscreen
  );
  const setGradingFullscreen = useSubmissionUiStore(
    (state) => state.setGradingFullscreen
  );
  const toggleGradingFullscreen = useSubmissionUiStore(
    (state) => state.toggleGradingFullscreen
  );

  const handleExitGradingFullscreen = useCallback(() => {
    setGradingFullscreen(false);
  }, [setGradingFullscreen]);

  return (
    <ManageSubmissionsProvider
      {...props}
      isGradingFullscreen={isGradingFullscreen}
      onToggleGradingFullscreen={toggleGradingFullscreen}
      onExitGradingFullscreen={handleExitGradingFullscreen}
    >
      <ManageSubmissionsContent />
    </ManageSubmissionsProvider>
  );
}

function ManageSubmissionsContent() {
  const {
    selectedMission,
    selectedMissionId,
    viewMode,
    activeSubmission,
    isLoadingDetail,
    isRefreshingDetail,
    isDetailError,
    handleRefreshDetail,
    isGradingFullscreen,
    onToggleGradingFullscreen,
    onExitGradingFullscreen,
    isUnauthorizedClassModalOpen,
    handleDismissUnauthorizedClassModal,
  } = useManageSubmissionsContext();

  // Phím tắt Studio: `Esc` thoát toàn màn hình, `F` bật/tắt toàn màn hình (bỏ qua khi đang nhập liệu)
  useEffect(() => {
    const canToggleStudioFullscreen =
      viewMode === "studio" && Boolean(activeSubmission);
    if (!isGradingFullscreen && !canToggleStudioFullscreen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isGradingFullscreen) {
        onExitGradingFullscreen?.();
        return;
      }

      if (
        canToggleStudioFullscreen &&
        (e.key === "f" || e.key === "F") &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !isEditableElement(e.target)
      ) {
        e.preventDefault();
        onToggleGradingFullscreen?.();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    viewMode,
    activeSubmission,
    isGradingFullscreen,
    onExitGradingFullscreen,
    onToggleGradingFullscreen,
  ]);

  // LEVEL 1: Danh sách tổng quan các bài tập cần duyệt
  if (!selectedMissionId) {
    return (
      <>
        <MissionsOverviewView />
        <UnauthorizedClassModal
          isOpen={isUnauthorizedClassModalOpen}
          onClose={handleDismissUnauthorizedClassModal}
        />
      </>
    );
  }

  // Đang tải chi tiết khi chuyển lớp ở Client
  if (isLoadingDetail && !selectedMission) {
    return viewMode === "studio" ? (
      <SubmissionStudioSkeleton />
    ) : (
      <SubmissionDetailSkeleton />
    );
  }

  if (isDetailError && !selectedMission) {
    return (
      <>
        <div className="bg-white rounded-2xl border border-rose-200/90 shadow-2xs p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
            {SUBMISSION_ERROR_TEXTS.DETAIL_LOAD_TITLE}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            {SUBMISSION_ERROR_TEXTS.DETAIL_LOAD_DESC}
          </p>
          <div className="pt-2 flex items-center justify-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleRefreshDetail}
              disabled={isRefreshingDetail}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw
                className={cn("w-3.5 h-3.5", isRefreshingDetail && "animate-spin")}
              />
              <span>Thử lại</span>
            </button>
            <Link
              href={AppRoutes.TEACHER.SUBMISSIONS}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại danh sách bài tập</span>
            </Link>
          </div>
        </div>
        <UnauthorizedClassModal
          isOpen={isUnauthorizedClassModalOpen}
          onClose={handleDismissUnauthorizedClassModal}
        />
      </>
    );
  }

  if (!selectedMission) {
    return (
      <>
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
            Không tìm thấy bài tập
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Bài tập bạn đang tìm không tồn tại hoặc không thuộc lớp học đang chọn.
          </p>
          <div className="pt-2">
            <Link
              href={AppRoutes.TEACHER.SUBMISSIONS}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs font-bold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại danh sách bài tập</span>
            </Link>
          </div>
        </div>
        <UnauthorizedClassModal
          isOpen={isUnauthorizedClassModalOpen}
          onClose={handleDismissUnauthorizedClassModal}
        />
      </>
    );
  }

  const isStudioFullscreen =
    isGradingFullscreen && viewMode === "studio" && Boolean(activeSubmission);

  // LEVEL 2: Chi tiết bài tập (Header + Roster hoặc Studio 2 cột)
  return (
    <div
      className={cn(
        isStudioFullscreen
          ? "fixed inset-0 z-50 bg-slate-100 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden"
          : "space-y-5"
      )}
    >
      {!isStudioFullscreen && <MissionDetailHeader />}

      {viewMode === "roster" && <StudentRosterView key={selectedMissionId} />}

      {viewMode === "studio" && (
        <div
          className={cn(
            isStudioFullscreen
              ? "flex flex-col gap-3 flex-1 min-h-0"
              : "space-y-4"
          )}
        >
          <StudioTopBar />

          {!activeSubmission ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                Không tìm thấy bài nộp của học sinh này
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                Học sinh chưa nộp bài hoặc mã bài nộp không hợp lệ. Vui lòng quay
                lại danh sách để chọn học sinh khác.
              </p>
              <div className="pt-2">
                <Link
                  href={AppRoutes.TEACHER.SUBMISSION_DETAIL(selectedMissionId)}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Quay lại danh sách học sinh</span>
                </Link>
              </div>
            </div>
          ) : (
            <div
              className={cn(
                "grid grid-cols-1 lg:grid-cols-12 gap-4",
                isStudioFullscreen ? "flex-1 min-h-0 items-stretch" : "items-start"
              )}
            >
              <div
                className={cn(
                  "lg:col-span-7",
                  isStudioFullscreen && "h-full min-h-0"
                )}
              >
                <SubmissionImageViewer key={activeSubmission.id} />
              </div>
              <div
                className={cn(
                  "lg:col-span-5",
                  isStudioFullscreen && "h-full min-h-0"
                )}
              >
                <SubmissionGradingPanel />
              </div>
            </div>
          )}
        </div>
      )}

      <UnauthorizedClassModal
        isOpen={isUnauthorizedClassModalOpen}
        onClose={handleDismissUnauthorizedClassModal}
      />
    </div>
  );
}
