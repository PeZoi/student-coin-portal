"use client";

import Image from "next/image";
import React, { useRef } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { StudentMissionStatus } from "@/constants/missions";
import { formatShortDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useStudentMissionsContext } from "../contexts/StudentMissionsContext";
import { checkIsMissionOverdue } from "../hooks/useMissionFilter";
import { useMissionSubmission } from "../hooks/useMissionSubmission";
import { MissionItem } from "../types";
import { MissionSubmissionPanel } from "./MissionSubmissionPanel";
import { MissionWoodBanner } from "./MissionWoodBanner";

interface MissionDetailSideProps {
  mission?: MissionItem;
  onBack?: () => void;
}

export function MissionDetailSide({ mission, onBack }: MissionDetailSideProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { maxUploadFileSizeMb, maxUploadImages, mutate } =
    useStudentMissionsContext();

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
    mission,
    mutate,
    fileInputRef,
  });

  if (!mission) {
    return (
      <div className="w-full flex flex-col items-center justify-center h-full select-none text-center p-4">
        {onBack && (
          <div className="w-full flex justify-start mb-2">
            <Button3D
              variant="yellow"
              size="sm"
              onClick={onBack}
              className="py-1 px-2.5 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[3]" />
              <span>Quay lại</span>
            </Button3D>
          </div>
        )}
        <div className="w-16 h-16 rounded-full bg-amber-100/70 border border-amber-300 flex items-center justify-center mb-3">
          <Clock className="w-8 h-8 text-amber-700/60 stroke-[1.5]" />
        </div>
        <h3 className="font-heading font-black text-amber-900 text-sm sm:text-base mb-1">
          Chưa chọn bài tập
        </h3>
        <p className="font-heading font-medium text-amber-800/70 text-xs max-w-xs">
          Hãy chọn một bài tập ở trang bên cạnh để xem yêu cầu và nộp bài nhé!
        </p>
      </div>
    );
  }

  const isApproved = mission.studentStatus === StudentMissionStatus.APPROVED;
  const isSubmitted = mission.studentStatus === StudentMissionStatus.SUBMITTED;
  const isRejected = mission.studentStatus === StudentMissionStatus.REJECTED;
  const isOverdue = checkIsMissionOverdue(mission);

  const assignedText = formatShortDateTime(mission.assignedAt);
  const dueText = formatShortDateTime(mission.dueAt);

  const rewardLabel = isApproved
    ? `+${mission.rewardCoins} xu`
    : mission.minRewardCoins === mission.maxRewardCoins
    ? `+${mission.maxRewardCoins} xu`
    : `+${mission.minRewardCoins}~${mission.maxRewardCoins} xu`;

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

  return (
    <div
      data-tour="missions-submit-area"
      className="w-full flex flex-col justify-between h-full select-none min-h-0"
    >
      {/* CỤM ĐỈNH: BIỂN GỖ + THÔNG TIN NHIỆM VỤ & HUY HIỆU XU */}
      <div className="flex flex-col gap-1.5 sm:gap-2 shrink-0">
        <div className="relative -mt-0.5 mb-0.5 flex items-center justify-center min-h-[36px] flex-shrink-0">
          {onBack && (
            <div className="absolute left-0 z-20">
              <Button3D
                variant="yellow"
                size="sm"
                onClick={onBack}
                aria-label="Quay lại danh sách bài tập"
                className="py-1 px-2 h-7 gap-1 text-[11px] font-heading"
                title="Quay lại danh sách"
              >
                <ArrowLeft className="w-3.5 h-3.5 stroke-[3]" />
                <span className="font-bold hidden xs:inline">Lại</span>
              </Button3D>
            </div>
          )}
          <MissionWoodBanner title="CHI TIẾT BÀI TẬP" />
        </div>

        <div className="flex items-start justify-between gap-2 lg:gap-3">
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <h3 className="font-heading font-black text-amber-950 text-xs sm:text-[13px] lg:text-[14.5px] leading-tight line-clamp-2 [text-shadow:_0_1px_1px_rgba(255,255,255,0.9),_0_1px_2px_rgba(120,53,15,0.12)]">
              {mission.title}
            </h3>

            <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] sm:text-[10px] lg:text-[11px] font-heading [text-shadow:_0_1px_0_rgba(255,255,255,0.85)]">
              <span className="text-amber-950/70 font-semibold">
                Giao:{" "}
                <strong className="text-amber-950 font-bold">
                  {assignedText}
                </strong>
              </span>
              <span className="text-amber-800/40">•</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold border shadow-2xs",
                  isApproved
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                    : isSubmitted
                    ? "bg-sky-50 text-sky-700 border-sky-300"
                    : mission.isArchived
                    ? "bg-slate-100 text-slate-600 border-slate-300"
                    : isOverdue || isRejected
                    ? "bg-rose-50 text-rose-700 border-rose-300 font-extrabold"
                    : "bg-sky-50 text-sky-700 border-sky-300"
                )}
              >
                {mission.isArchived && !mission.isCompleted ? (
                  <span>Đã lưu trữ (Đóng nhận bài)</span>
                ) : (
                  <>
                    {isOverdue && (
                      <AlertTriangle className="w-2.5 h-2.5 text-rose-600 flex-shrink-0" />
                    )}
                    <Clock className="w-2.5 h-2.5 flex-shrink-0" />
                    <span>
                      {isOverdue ? `Quá hạn: ${dueText}` : `Hạn: ${dueText}`}
                    </span>
                  </>
                )}
              </span>
            </div>

            {mission.description && (
              <p className="font-heading font-bold text-[#451A03]/90 text-[10.5px] sm:text-[11.5px] lg:text-[13px] leading-relaxed line-clamp-3 lg:line-clamp-4 mt-0.5 [text-shadow:_0_1px_1px_rgba(255,255,255,0.95),_0_0_1px_rgba(255,255,255,0.6)]">
                {mission.description}
              </p>
            )}
          </div>

          <div className="flex-shrink-0 w-18 sm:w-22 lg:w-25 bg-gradient-to-b from-[#FFF5DC] to-[#FFE8B8] rounded-xl lg:rounded-2xl border border-amber-300/80 shadow-xs p-1.5 lg:p-2 flex flex-col items-center justify-center text-center">
            <div className="font-heading font-black text-[10.5px] sm:text-xs lg:text-[13px] text-[#E65100] [text-shadow:_0_1px_0_#FFE082] leading-tight mb-0.5 whitespace-nowrap">
              {rewardLabel}
            </div>
            <div className="relative w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10 flex items-center justify-center my-0.5">
              <div className="absolute inset-0 bg-yellow-300/35 rounded-full blur-xs animate-pulse motion-reduce:animate-none pointer-events-none" />
              <Image
                src="/wheel/coin.webp"
                alt="Coin"
                fill
                sizes="(max-width: 1024px) 36px, 44px"
                unoptimized
                className="object-contain drop-shadow-[0_2px_4px_rgba(180,70,0,0.3)]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* CỤM GIỮA: TRẠNG THÁI BÀI NỘP / UPLOAD ẢNH */}
      <div className="flex-1 flex flex-col min-h-0 py-2 overflow-y-auto overscroll-contain transform-gpu [contain:layout_paint] pr-1 sm:pr-1.5">
        <div className="mt-auto">
          <div className="flex items-center justify-between mb-1.5">
            <h4 className="font-heading font-black text-amber-950 text-[11px] sm:text-[12px] lg:text-[13.5px] [text-shadow:_0_1px_1px_rgba(255,255,255,0.9)]">
              {isApproved
                ? "Kết quả bài làm"
                : isSubmitted && !isResubmittingMode
                ? "Bài đã nộp"
                : "Nộp minh chứng"}
            </h4>
            {isOverdue && !mission.isCompleted && mission.canSubmit && (
              <span className="text-[9px] sm:text-[10px] font-heading font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 shadow-2xs">
                Bài nộp muộn
              </span>
            )}
          </div>

          <MissionSubmissionPanel
            mission={mission}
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
            compact
          />
        </div>
      </div>

      {/* CỤM ĐÁY: NÚT HÀNH ĐỘNG 3D */}
      <div className="flex items-center gap-2 flex-shrink-0 pt-1">
        {isApproved ? (
          <Button3D
            variant="green"
            size="sm"
            className="flex-1 pointer-events-none opacity-90 cursor-default uppercase tracking-wider gap-1.5 text-xs sm:text-[13px] lg:text-sm py-2"
          >
            <Check className="w-4 h-4 stroke-[3.5]" />
            <span>ĐÃ HOÀN THÀNH</span>
          </Button3D>
        ) : isSubmitted && !isResubmittingMode ? (
          mission.canResubmit ? (
            <Button3D
              variant="yellow"
              size="sm"
              onClick={handleStartResubmit}
              className="flex-1 uppercase tracking-wider gap-1.5 text-xs sm:text-[13px] lg:text-sm py-2"
            >
              <RotateCcw className="w-4 h-4 stroke-[2.5]" />
              <span>Nộp lại bài làm</span>
            </Button3D>
          ) : (
            <Button3D
              variant="slate"
              size="sm"
              className="flex-1 pointer-events-none opacity-80 cursor-default uppercase tracking-wider gap-1.5 text-xs sm:text-[13px] lg:text-sm py-2"
            >
              <Clock className="w-4 h-4 stroke-[2.5]" />
              <span>ĐANG CHỜ CÔ CHẤM</span>
            </Button3D>
          )
        ) : !mission.canSubmit && !mission.canResubmit ? (
          <Button3D
            variant="slate"
            size="sm"
            className="flex-1 pointer-events-none opacity-70 cursor-not-allowed uppercase tracking-wider gap-1.5 text-xs sm:text-[13px] lg:text-sm py-2"
          >
            <span>ĐÃ ĐÓNG NHẬN BÀI</span>
          </Button3D>
        ) : (
          <Button3D
            variant={isOverdue ? "yellow" : "green"}
            size="sm"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex-1 uppercase tracking-wider text-xs sm:text-[13px] lg:text-sm py-2 gap-1.5"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitButtonLabel}</span>
          </Button3D>
        )}

        {files.length > 0 && !isSubmitting ? (
          <Button3D
            variant="slate"
            size="sm"
            onClick={clearFiles}
            className="px-3 text-xs sm:text-[13px] py-2 shrink-0"
          >
            Xóa hết
          </Button3D>
        ) : isResubmittingMode && !isSubmitting ? (
          <Button3D
            variant="slate"
            size="sm"
            onClick={handleCancelResubmit}
            className="px-3 text-xs sm:text-[13px] py-2 shrink-0"
          >
            Hủy
          </Button3D>
        ) : onBack ? (
          <Button3D
            variant="slate"
            size="sm"
            onClick={onBack}
            className="w-20 text-xs sm:text-[13px] py-2 shrink-0"
          >
            Quay lại
          </Button3D>
        ) : null}
      </div>
    </div>
  );
}
