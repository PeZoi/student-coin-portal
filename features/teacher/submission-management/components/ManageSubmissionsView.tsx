"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  RefreshCw,
  Sparkles,
} from "lucide-react";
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
import { AiEvaluationKpiBar } from "./grading/AiEvaluationKpiBar";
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

  // State chuyển tab Mobile Studio (< lg) gắn theo submissionId -> tự reset về "proof" khi chuyển học sinh (0 useEffect)
  const [mobileTabState, setMobileTabState] = useState<{
    submissionId: string | null;
    tab: "proof" | "grading";
  }>({ submissionId: null, tab: "proof" });

  const mobileStudioTab: "proof" | "grading" =
    mobileTabState.submissionId === (activeSubmission?.id ?? null)
      ? mobileTabState.tab
      : "proof";

  const handleSelectMobileStudioTab = useCallback(
    (tab: "proof" | "grading") => {
      setMobileTabState({ submissionId: activeSubmission?.id ?? null, tab });
    },
    [activeSubmission?.id]
  );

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

  const activeProofCount = activeSubmission
    ? activeSubmission.is_media_purged
      ? 0
      : activeSubmission.proof_image_urls.length
    : 0;
  const activeErrorsCount = activeSubmission
    ? activeSubmission.errors.filter((e) => !e.is_dismissed).length
    : 0;

  // LEVEL 2: Chi tiết bài tập (Header + Roster hoặc Studio 2 cột)
  return (
    <div
      className={cn(
        isStudioFullscreen
          ? "space-y-3 pb-24 lg:pb-4 lg:space-y-0 lg:fixed lg:inset-0 lg:z-50 lg:bg-slate-100 lg:flex lg:flex-col lg:p-4 lg:gap-3 lg:overflow-hidden"
          : viewMode === "studio"
            ? "space-y-3 lg:space-y-5 pb-24 lg:pb-0"
            : "space-y-5"
      )}
    >
      {!isStudioFullscreen && (
        <div className={cn(viewMode === "studio" && "hidden lg:block")}>
          <MissionDetailHeader />
        </div>
      )}

      {viewMode === "roster" && <StudentRosterView key={selectedMissionId} />}

      {viewMode === "studio" && (
        <div
          className={cn(
            isStudioFullscreen
              ? "space-y-3 lg:space-y-0 lg:flex lg:flex-col lg:gap-3 lg:flex-1 lg:min-h-0"
              : "space-y-3 lg:space-y-4"
          )}
        >
          <StudioTopBar />

          {!activeSubmission ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-8 sm:p-12 text-center space-y-3">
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
            <>
              {/* Segmented Control 2 Tab chuyên dụng cho Mobile Grading Studio (< lg) */}
              <div className="lg:hidden sticky top-[calc(4rem+env(safe-area-inset-top,0px))] z-20 bg-slate-50/95 backdrop-blur-sm h-12 flex items-center">
                <div className="w-full min-w-0 grid grid-cols-2 gap-1 p-1 bg-slate-200/80 rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
                  <button
                    type="button"
                    onClick={() => handleSelectMobileStudioTab("proof")}
                    className={cn(
                      "min-w-0 overflow-hidden h-8 px-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap",
                      mobileStudioTab === "proof"
                        ? "bg-white text-[#0A62D6] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Ảnh bài làm</span>
                    <span className="px-1 sm:px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold tabular-nums shrink-0">
                      {activeProofCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectMobileStudioTab("grading")}
                    className={cn(
                      "min-w-0 overflow-hidden h-8 px-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap",
                      mobileStudioTab === "grading"
                        ? "bg-white text-indigo-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">AI &amp; Chấm điểm</span>
                    {activeSubmission.ai_score !== null ? (
                      <span className="px-1 sm:px-1.5 py-0.2 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black tabular-nums shrink-0">
                        {activeSubmission.ai_score.toFixed(1)}đ
                      </span>
                    ) : activeErrorsCount > 0 ? (
                      <span className="px-1 sm:px-1.5 py-0.2 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold tabular-nums shrink-0">
                        {activeErrorsCount} lỗi
                      </span>
                    ) : null}
                  </button>
                </div>
              </div>

              <div
                className={cn(
                  "grid grid-cols-1 lg:grid-cols-12 gap-4",
                  isStudioFullscreen
                    ? "lg:flex-1 lg:min-h-0 lg:items-stretch"
                    : "items-start"
                )}
              >
                <div
                  className={cn(
                    "lg:col-span-7 space-y-3 lg:space-y-0",
                    mobileStudioTab !== "proof" && "hidden lg:block",
                    isStudioFullscreen && "lg:h-full lg:min-h-0"
                  )}
                >
                  <SubmissionImageViewer key={activeSubmission.id} />

                  {/* AI Quick Strip ngay dưới ảnh trên Mobile (Tab 1) để cô nắm nhanh điểm AI & nhảy sang chấm */}
                  <div className="lg:hidden bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                    <AiEvaluationKpiBar submission={activeSubmission} />
                    <button
                      type="button"
                      onClick={() => handleSelectMobileStudioTab("grading")}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-[#0A62D6] hover:bg-blue-50/50 transition-colors cursor-pointer"
                    >
                      <span>
                        {activeErrorsCount > 0
                          ? `Xem ${activeErrorsCount} lỗi AI & Chỉnh điểm / Nhận xét`
                          : "Mở chi tiết AI & Chỉnh điểm / Nhận xét"}
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                </div>

                <div
                  className={cn(
                    "lg:col-span-5",
                    mobileStudioTab !== "grading" && "hidden lg:block",
                    isStudioFullscreen && "lg:h-full lg:min-h-0"
                  )}
                >
                  <SubmissionGradingPanel />
                </div>
              </div>
            </>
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
