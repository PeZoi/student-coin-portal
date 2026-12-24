"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Phone,
  RefreshCw,
} from "lucide-react";
import { formatDate } from "@/lib/date";
import { AiGradingStatus, SubmissionApprovalStatus } from "@/constants";
import { AppRoutes } from "@/constants/routes";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { SUBMISSION_DATE_FORMATS } from "../constants";
import { useManageSubmissionsContext } from "../contexts/ManageSubmissionsContext";
import { StudentAvatar } from "./shared/StudentAvatar";
import { SubmissionStatusBadge } from "./shared/SubmissionStatusBadge";
import { MobileStudentSwitcherSheet } from "./studio/MobileStudentSwitcherSheet";

/**
 * Thanh Top Bar Studio:
 * - Mobile (< lg): Compact 1 tầng gọn + Quick Student Switcher (3/28 ▾) + mũi tên Trước/Tiếp
 * - Desktop (>= lg): Giữ nguyên 100% layout cũ
 */
export function StudioTopBar() {
  const {
    selectedMission,
    selectedMissionId,
    submissionsList,
    activeSubmission,
    prevSubmission,
    nextPendingSubmission,
    selectStudentInStudio,
    isSubmitting,
    submittingAction,
    hasPendingDismissErrors,
    handleTriggerAiGrading,
    isGradingFullscreen,
    onToggleGradingFullscreen,
    onExitGradingFullscreen,
  } = useManageSubmissionsContext();

  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);

  if (!selectedMissionId) return null;

  const isGradingAi = submittingAction === "grade_ai";
  const canRegradeAi =
    Boolean(activeSubmission) &&
    activeSubmission?.approval_status ===
      SubmissionApprovalStatus.PENDING_APPROVAL &&
    !activeSubmission?.is_media_purged &&
    activeSubmission?.ai_grading_status === AiGradingStatus.COMPLETED;

  const currentIndex = activeSubmission
    ? submissionsList.findIndex((s) => s.id === activeSubmission.id)
    : -1;
  const totalSubmissions = submissionsList.length;

  return (
    <>
      {/* 1. MOBILE COMPACT STUDIO TOP BAR (< lg) */}
      <div className="lg:hidden bg-white px-2.5 py-2 rounded-2xl border border-[#E2E8F0] shadow-2xs flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Link
            href={AppRoutes.TEACHER.SUBMISSION_DETAIL(selectedMissionId)}
            onClick={() => onExitGradingFullscreen?.()}
            aria-label="Quay lại danh sách bài nộp"
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          {activeSubmission ? (
            <button
              type="button"
              onClick={() => setIsSwitcherOpen(true)}
              className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
            >
              <StudentAvatar
                name={activeSubmission.student_name}
                avatarUrl={activeSubmission.student_avatar}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <StudentDisplayName
                    name={activeSubmission.student_name}
                    className="font-extrabold text-sm text-[#0F172A] truncate"
                  />
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full shrink-0",
                      activeSubmission.approval_status ===
                        SubmissionApprovalStatus.APPROVED
                        ? "bg-emerald-500"
                        : activeSubmission.approval_status ===
                            SubmissionApprovalStatus.REJECTED
                          ? "bg-rose-500"
                          : "bg-amber-500"
                    )}
                  />
                </div>
                <p className="text-[11px] text-slate-500 font-medium truncate">
                  {selectedMission?.title || "Chi tiết bài tập"}
                </p>
              </div>
            </button>
          ) : (
            <span className="text-xs font-bold text-slate-600 truncate">
              {selectedMission?.title || "Studio chấm bài"}
            </span>
          )}
        </div>

        {/* Cụm chuyển học sinh nhanh */}
        {activeSubmission && (
          <div className="flex items-center gap-1 shrink-0">
            {totalSubmissions > 0 && (
              <button
                type="button"
                onClick={() => setIsSwitcherOpen(true)}
                className="h-8 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-extrabold inline-flex items-center gap-0.5 tabular-nums cursor-pointer whitespace-nowrap"
              >
                <span>
                  {currentIndex >= 0 ? currentIndex + 1 : 1}/{totalSubmissions}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}

            <button
              type="button"
              disabled={!prevSubmission}
              onClick={() =>
                prevSubmission &&
                selectStudentInStudio(prevSubmission.student_id)
              }
              aria-label="Học sinh trước"
              className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={!nextPendingSubmission}
              onClick={() =>
                nextPendingSubmission &&
                selectStudentInStudio(nextPendingSubmission.student_id)
              }
              aria-label="Học sinh chờ duyệt tiếp theo"
              className="w-8 h-8 rounded-lg bg-[#0A62D6] hover:bg-[#0850B0] text-white inline-flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:pointer-events-none shadow-2xs"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* 2. DESKTOP STUDIO TOP BAR (>= lg — GIỮ NGUYÊN 100%) */}
      <div className="hidden lg:flex bg-white p-3.5 sm:p-4 rounded-2xl border border-[#E2E8F0] shadow-2xs flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={AppRoutes.TEACHER.SUBMISSION_DETAIL(selectedMissionId)}
            onClick={() => onExitGradingFullscreen?.()}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
            <span className="hidden sm:inline">Quay lại danh sách</span>
            <span className="sm:hidden">Danh sách</span>
          </Link>

          {activeSubmission && (
            <div className="h-6 w-px bg-slate-200 hidden sm:block shrink-0" />
          )}

          {activeSubmission && (
            <div className="flex items-center gap-2.5 min-w-0">
              <StudentAvatar
                name={activeSubmission.student_name}
                avatarUrl={activeSubmission.student_avatar}
                size="sm"
              />

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-extrabold text-sm text-[#0F172A] truncate">
                    {activeSubmission.student_name}
                  </h3>
                  {activeSubmission.attempt_number > 1 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold shrink-0">
                      Lần nộp #{activeSubmission.attempt_number}
                    </span>
                  )}
                  {activeSubmission.is_late ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-bold shrink-0">
                      <AlertTriangle className="w-3 h-3 text-orange-500" />
                      Nộp muộn
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      Đúng hạn
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-slate-500 font-medium flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className="flex items-center gap-1 tabular-nums">
                    <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{activeSubmission.student_phone || "--"}</span>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1">
                    <ImageIcon className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>
                      {activeSubmission.proof_image_urls.length} ảnh bài làm
                    </span>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1 tabular-nums">
                    <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>
                      Nộp lúc:{" "}
                      {formatDate(
                        activeSubmission.created_at,
                        SUBMISSION_DATE_FORMATS.SHORT
                      )}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Phía bên phải: Chấm lại AI + Trạng thái + Fullscreen + Trước/Tiếp */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {activeSubmission && canRegradeAi && (
            <Tooltip
              content="Yêu cầu AI phân tích và chấm lại bài làm này"
              side="top"
            >
              <button
                type="button"
                disabled={isGradingAi || isSubmitting || hasPendingDismissErrors}
                onClick={() => void handleTriggerAiGrading(activeSubmission.id)}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <RefreshCw
                  className={cn("w-3.5 h-3.5 shrink-0", isGradingAi && "animate-spin")}
                />
                <span>{isGradingAi ? "Đang chấm..." : "Chấm lại AI"}</span>
              </button>
            </Tooltip>
          )}

          {activeSubmission && (
            <SubmissionStatusBadge
              status={activeSubmission.approval_status}
              variant="studio"
              approvedCoins={
                activeSubmission.final_coins ??
                activeSubmission.ai_suggested_coins
              }
            />
          )}

          {activeSubmission && onToggleGradingFullscreen && (
            <Tooltip
              content={
                isGradingFullscreen
                  ? "Thu gọn giao diện (Phím F / ESC)"
                  : "Chấm toàn màn hình (Phím F)"
              }
              side="top"
            >
              <button
                type="button"
                onClick={onToggleGradingFullscreen}
                className={cn(
                  "inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer shrink-0",
                  isGradingFullscreen
                    ? "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
                )}
              >
                {isGradingFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            </Tooltip>
          )}

          {prevSubmission && (
            <Tooltip
              content={`Quay lại bài: ${prevSubmission.student_name}`}
              side="top"
            >
              <button
                type="button"
                onClick={() => selectStudentInStudio(prevSubmission.student_id)}
                className="inline-flex items-center gap-1 h-9 px-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Trước</span>
              </button>
            </Tooltip>
          )}

          {nextPendingSubmission && (
            <Tooltip
              content={`Chấm tiếp: ${nextPendingSubmission.student_name}`}
              side="top"
            >
              <button
                type="button"
                onClick={() =>
                  selectStudentInStudio(nextPendingSubmission.student_id)
                }
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs font-bold transition-colors whitespace-nowrap shadow-2xs cursor-pointer shrink-0"
              >
                <span>Học sinh tiếp</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* Bottom Sheet chuyển nhanh học sinh trên Mobile */}
      {isSwitcherOpen && (
        <MobileStudentSwitcherSheet
          isOpen={isSwitcherOpen}
          onClose={() => setIsSwitcherOpen(false)}
          submissions={submissionsList}
          activeStudentId={activeSubmission?.student_id ?? null}
          onSelectStudent={selectStudentInStudio}
        />
      )}
    </>
  );
}
