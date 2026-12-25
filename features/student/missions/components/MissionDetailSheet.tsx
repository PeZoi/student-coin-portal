"use client";

import Image from "next/image";
import React, { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { StudentMissionStatus } from "@/constants/missions";
import { formatShortDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useStudentMissionsContext } from "../contexts/StudentMissionsContext";
import {
  useMissionDetailModal,
  useMissionDetailSheetLifecycle,
} from "../hooks/useMissionDetailModal";
import { useMissionSubmission } from "../hooks/useMissionSubmission";
import { useStudentMissionDetail } from "../hooks/useStudentMissionDetail";
import { StudentMissionListItem } from "../types";
import { formatDueLabel, URGENCY_STYLES } from "../utils/formatDueLabel";
import { checkIsMissionOverdue } from "../utils/missionFilterHelpers";
import { MissionSubmissionPanel } from "./MissionSubmissionPanel";
import { MissionWoodBanner } from "./MissionWoodBanner";

export interface MissionDetailSheetProps {
  missionId: string | null;
  missionPreview: StudentMissionListItem | null;
  isOpen: boolean;
  onClose: () => void;
}

const noopSubscribe = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

interface MissionDetailSheetModalProps {
  missionId: string;
  missionPreview: StudentMissionListItem | null;
  isExiting: boolean;
  onRequestClose: () => void;
}

function MissionDetailSheetModal({
  missionId,
  missionPreview,
  isExiting,
  onRequestClose,
}: MissionDetailSheetModalProps) {
  const {
    maxUploadFileSizeMb,
    maxUploadImages,
    lateSubmissionGraceDays,
    invalidateAllTabs,
  } = useStudentMissionsContext();

  const {
    detailMission,
    isLoading: isDetailLoading,
    isError: isDetailError,
    mutateDetail,
    retryDetail,
  } = useStudentMissionDetail(missionId);

  const displayMeta = detailMission ?? missionPreview;

  const {
    scrollContainerRef,
    sheetRef,
    backdropRef,
    fileInputRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  } = useMissionDetailModal({
    isExiting,
    onRequestClose,
  });

  const {
    files,
    setFiles,
    clearFiles,
    studentNote,
    setStudentNote,
    isResubmittingMode,
    handleStartResubmit,
    handleCancelResubmit,
    submissionPhase,
    isSubmitting,
    uploadProgress,
    currentFileNumber,
    totalFilesCount,
    handleSubmit,
  } = useMissionSubmission({
    mission: detailMission,
    mutateDetail,
    invalidateListTabs: invalidateAllTabs,
    fileInputRef,
    onSubmittedSuccess: () => onRequestClose(),
  });

  const isApproved =
    displayMeta?.studentStatus === StudentMissionStatus.APPROVED;
  const isSubmitted =
    displayMeta?.studentStatus === StudentMissionStatus.SUBMITTED;
  const isRejected =
    displayMeta?.studentStatus === StudentMissionStatus.REJECTED;
  const isOverdue = displayMeta ? checkIsMissionOverdue(displayMeta) : false;

  const dueInfo = displayMeta
    ? formatDueLabel(displayMeta.dueAt, {
        isCompleted: displayMeta.isCompleted,
        isArchived: displayMeta.isArchived,
        lateSubmissionGraceDays,
        status: displayMeta.status,
        studentStatus: displayMeta.studentStatus,
      })
    : null;
  const urgencyStyle = dueInfo ? URGENCY_STYLES[dueInfo.urgency] : null;
  const assignedText = displayMeta
    ? formatShortDateTime(displayMeta.assignedAt)
    : "";

  const rewardLabel = displayMeta
    ? isApproved
      ? `+${displayMeta.rewardCoins}`
      : displayMeta.minRewardCoins === displayMeta.maxRewardCoins
      ? `+${displayMeta.maxRewardCoins}`
      : `+${displayMeta.minRewardCoins}~${displayMeta.maxRewardCoins}`
    : "";

  const submitButtonLabel = isSubmitting
    ? submissionPhase === "saving"
      ? "Đang lưu bài..."
      : `Đang tải ảnh ${currentFileNumber}/${totalFilesCount}...`
    : files.length === 0
    ? "Chọn ảnh bài làm"
    : isResubmittingMode || isRejected
    ? `Nộp lại ngay! (${files.length} ảnh)`
    : isOverdue
    ? `Nộp bài bù ngay! (${files.length} ảnh)`
    : `Nộp Bài Ngay! (${files.length} ảnh)`;

  const sheetContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-sheet-title"
      className={cn(
        "student-portal fixed inset-0 z-50 flex flex-col justify-end items-center select-none",
        isExiting ? "pointer-events-none" : "pointer-events-auto"
      )}
    >
      {/* 1. BACKDROP */}
      <div
        ref={backdropRef}
        onClick={isSubmitting ? undefined : onRequestClose}
        aria-hidden="true"
        className={cn(
          "absolute inset-0 bg-black/60 backdrop-blur-xs",
          isExiting ? "animate-backdrop-exit" : "animate-backdrop-enter"
        )}
      />

      {/* 2. BOTTOM SHEET */}
      <div
        ref={sheetRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={cn(
          "relative w-full max-w-[480px] h-[85dvh] max-h-[85dvh] bg-[#FDF8EA] rounded-t-[28px]",
          "border-t-2 border-amber-900/20 shadow-[0_-12px_40px_rgba(0,0,0,0.35)]",
          "flex flex-col min-h-0 overflow-hidden z-10 touch-pan-y",
          "transform-gpu motion-reduce:transition-none",
          isExiting ? "animate-sheet-exit" : "animate-sheet-enter"
        )}
      >
        {/* HEADER */}
        <div
          data-drag-handle="true"
          className="w-full shrink-0 pt-2.5 pb-2 px-4 flex flex-col items-center bg-[#FDF8EA] border-b border-amber-900/10 cursor-grab active:cursor-grabbing"
        >
          <div className="w-12 h-1.5 rounded-full bg-amber-900/30 mb-2" />

          <div className="relative w-full flex items-center justify-center min-h-[36px]">
            <MissionWoodBanner title="CHI TIẾT BÀI TẬP" />

            <button
              type="button"
              disabled={isSubmitting}
              onClick={onRequestClose}
              aria-label="Đóng chi tiết bài tập"
              className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full bg-amber-200/60 hover:bg-amber-300/80 active:scale-95 text-amber-950 transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto overscroll-contain px-4 py-3 flex flex-col gap-3 min-h-0 [scrollbar-width:thin] [scrollbar-color:rgba(180,83,9,0.3)_transparent]"
        >
          {isDetailError && !detailMission ? (
            <div className="bg-[#FFFDF7] border border-rose-200 rounded-2xl p-6 flex flex-col items-center gap-2.5 text-center shadow-xs">
              <p className="font-heading font-bold text-rose-700 text-sm">
                Chưa tải được chi tiết bài tập này.
              </p>
              <Button3D variant="yellow" size="sm" onClick={retryDetail}>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Thử lại</span>
              </Button3D>
            </div>
          ) : (
            <>
              {/* KHỐI TIÊU ĐỀ, HẠN NỘP & XU */}
              <div className="bg-[#FFFDF7] border border-amber-300/80 rounded-2xl p-3.5 shadow-xs flex flex-col gap-2.5">
                {displayMeta ? (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <h2
                        id="mission-sheet-title"
                        className="font-heading font-black text-amber-950 text-base sm:text-lg leading-snug flex-1 min-w-0"
                      >
                        {displayMeta.title}
                      </h2>

                      <div className="shrink-0 flex items-center gap-1 bg-gradient-to-r from-amber-100 to-amber-200 border border-amber-300 rounded-full px-2.5 py-1 shadow-2xs">
                        <span className="font-heading font-black text-[#D97706] text-xs sm:text-sm leading-none whitespace-nowrap">
                          {rewardLabel}
                        </span>
                        <Image
                          src="/wheel/coin.webp"
                          alt="Xu"
                          width={16}
                          height={16}
                          unoptimized
                          style={{ height: "auto" }}
                          className="w-4 h-4 object-contain shrink-0"
                        />
                      </div>
                    </div>

                    {dueInfo && urgencyStyle && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 border-t border-amber-900/10 text-xs font-heading">
                        <span className="text-amber-950/70 font-semibold">
                          Giao:{" "}
                          <strong className="text-amber-950 font-bold">
                            {assignedText}
                          </strong>
                        </span>
                        <span className="text-amber-900/30">•</span>
                        <div
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border shadow-2xs font-bold text-xs",
                            urgencyStyle.bg,
                            urgencyStyle.text,
                            urgencyStyle.border
                          )}
                        >
                          {dueInfo.urgency === "overdue" ? (
                            <AlertTriangle className="w-3.5 h-3.5 stroke-[2.5]" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
                          )}
                          <span>{dueInfo.text}</span>
                        </div>
                      </div>
                    )}

                    {isDetailLoading ? (
                      <div className="pt-2 border-t border-amber-900/10 space-y-2 animate-pulse">
                        <div className="h-3 w-24 rounded bg-amber-950/15" />
                        <div className="h-3.5 w-full rounded bg-amber-950/10" />
                        <div className="h-3.5 w-4/5 rounded bg-amber-950/10" />
                      </div>
                    ) : detailMission?.description ? (
                      <div className="pt-2 border-t border-amber-900/10">
                        <h3 className="font-heading font-bold text-xs text-amber-900/80 uppercase tracking-wider mb-1">
                          Yêu cầu của cô:
                        </h3>
                        <p className="font-heading font-medium text-[#451A03] text-sm leading-relaxed whitespace-pre-line">
                          {detailMission.description}
                        </p>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="space-y-2.5 animate-pulse">
                    <div className="h-5 w-3/4 rounded bg-amber-950/15" />
                    <div className="h-3.5 w-1/2 rounded bg-amber-950/10" />
                    <div className="h-3.5 w-full rounded bg-amber-950/10" />
                  </div>
                )}
              </div>

              {/* KHỐI TRẠNG THÁI / NỘP BÀI */}
              <div
                data-tour="missions-submit-area"
                className="bg-[#FFFDF7] border border-amber-300/80 rounded-2xl p-3.5 shadow-xs"
              >
                {isDetailLoading || !detailMission ? (
                  <div className="space-y-2.5 animate-pulse">
                    <div className="h-4 w-1/3 rounded bg-amber-950/10" />
                    <div className="h-28 w-full rounded-xl bg-amber-100/60" />
                  </div>
                ) : (
                  <MissionSubmissionPanel
                    mission={detailMission}
                    files={files}
                    onFilesChange={setFiles}
                    studentNote={studentNote}
                    onStudentNoteChange={setStudentNote}
                    isResubmittingMode={isResubmittingMode}
                    onStartResubmit={handleStartResubmit}
                    onCancelResubmit={handleCancelResubmit}
                    submissionPhase={submissionPhase}
                    isSubmitting={isSubmitting}
                    uploadProgress={uploadProgress}
                    currentFileNumber={currentFileNumber}
                    totalFilesCount={totalFilesCount}
                    maxUploadFileSizeMb={maxUploadFileSizeMb}
                    maxUploadImages={maxUploadImages}
                    fileInputRef={fileInputRef}
                  />
                )}
              </div>
            </>
          )}
        </div>

        {/* STICKY ACTION BAR */}
        <div className="shrink-0 w-full px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#FDF8EA]/98 backdrop-blur-xs border-t border-amber-900/15 flex items-center gap-2.5 shadow-[0_-4px_16px_rgba(78,41,12,0.08)]">
          {!detailMission ? (
            <Button3D
              variant="slate"
              size="md"
              onClick={onRequestClose}
              className="w-full text-sm font-heading font-black tracking-wide py-2.5 uppercase"
            >
              <span>Đóng chi tiết</span>
            </Button3D>
          ) : isApproved ? (
            <Button3D
              variant="green"
              size="md"
              onClick={onRequestClose}
              className="w-full text-sm font-heading font-black tracking-wide py-2.5"
            >
              <CheckCircle2 className="w-4 h-4 stroke-[3]" />
              <span>ĐÓNG CHI TIẾT</span>
            </Button3D>
          ) : isSubmitted && !isResubmittingMode ? (
            <>
              {detailMission.canResubmit ? (
                <Button3D
                  variant="yellow"
                  size="md"
                  onClick={handleStartResubmit}
                  className="flex-1 text-sm font-heading font-black tracking-wide py-2.5 uppercase gap-1.5"
                >
                  <RotateCcw className="w-4 h-4 stroke-[2.5]" />
                  <span>Nộp lại bài</span>
                </Button3D>
              ) : (
                <Button3D
                  variant="slate"
                  size="md"
                  onClick={onRequestClose}
                  className="flex-1 text-sm font-heading font-black tracking-wide py-2.5 uppercase"
                >
                  <span>Đang chờ cô chấm</span>
                </Button3D>
              )}
              <Button3D
                variant="slate"
                size="md"
                onClick={onRequestClose}
                className="px-4 text-xs font-heading font-bold py-2.5 shrink-0"
              >
                Đóng
              </Button3D>
            </>
          ) : !detailMission.canSubmit && !detailMission.canResubmit ? (
            <Button3D
              variant="slate"
              size="md"
              onClick={onRequestClose}
              className="w-full text-sm font-heading font-black tracking-wide py-2.5 uppercase"
            >
              <span>Đóng chi tiết</span>
            </Button3D>
          ) : (
            <>
              <Button3D
                variant={isOverdue ? "yellow" : "green"}
                size="md"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex-1 text-sm font-heading font-black tracking-wide py-2.5 uppercase gap-1.5"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitButtonLabel}</span>
              </Button3D>

              {files.length > 0 ? (
                <Button3D
                  variant="slate"
                  size="md"
                  disabled={isSubmitting}
                  onClick={clearFiles}
                  className="px-3.5 text-xs font-heading font-bold py-2.5 shrink-0"
                >
                  <span>Xóa hết</span>
                </Button3D>
              ) : isResubmittingMode ? (
                <Button3D
                  variant="slate"
                  size="md"
                  disabled={isSubmitting}
                  onClick={handleCancelResubmit}
                  className="px-4 text-xs font-heading font-bold py-2.5 shrink-0"
                >
                  <span>Giữ bài cũ</span>
                </Button3D>
              ) : (
                <Button3D
                  variant="slate"
                  size="md"
                  disabled={isSubmitting}
                  onClick={onRequestClose}
                  className="px-4 text-xs font-heading font-bold py-2.5 shrink-0"
                >
                  <span>Để sau</span>
                </Button3D>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(sheetContent, document.body);
}

export function MissionDetailSheet({
  missionId,
  missionPreview,
  isOpen,
  onClose,
}: MissionDetailSheetProps) {
  const isMounted = useSyncExternalStore(
    noopSubscribe,
    getClientMounted,
    getServerMounted
  );

  const {
    activeMissionId,
    activePreview,
    shouldRender,
    isExiting,
    handleRequestClose,
  } = useMissionDetailSheetLifecycle(isOpen, missionId, missionPreview, onClose);

  if (!isMounted || !shouldRender || !activeMissionId) {
    return null;
  }

  return (
    <MissionDetailSheetModal
      key={activeMissionId}
      missionId={activeMissionId}
      missionPreview={activePreview}
      isExiting={isExiting}
      onRequestClose={handleRequestClose}
    />
  );
}
