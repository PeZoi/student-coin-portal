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
import { useMissionSubmission } from "../hooks/useMissionSubmission";
import { useStudentMissionDetail } from "../hooks/useStudentMissionDetail";
import { StudentMissionListItem } from "../types";
import { checkIsMissionOverdue } from "../utils/missionFilterHelpers";
import { MissionSubmissionPanel } from "./MissionSubmissionPanel";
import { MissionWoodBanner } from "./MissionWoodBanner";

interface MissionDetailSideProps {
  missionId?: string;
  missionPreview?: StudentMissionListItem;
  onBack?: () => void;
}

export function MissionDetailSide({
  missionId,
  missionPreview,
  onBack,
}: MissionDetailSideProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { maxUploadFileSizeMb, maxUploadImages, invalidateAllTabs } =
    useStudentMissionsContext();

  const {
    detailMission,
    isLoading: isDetailLoading,
    isError: isDetailError,
    mutateDetail,
    retryDetail,
  } = useStudentMissionDetail(missionId);

  // Hiển thị ngay thông tin header từ card danh sách (0ms) trong lúc lazy-load chi tiết
  const displayMeta = detailMission ?? missionPreview;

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
  });

  if (!missionId || (!displayMeta && !isDetailLoading && !isDetailError)) {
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

  const isApproved =
    displayMeta?.studentStatus === StudentMissionStatus.APPROVED;
  const isSubmitted =
    displayMeta?.studentStatus === StudentMissionStatus.SUBMITTED;
  const isRejected =
    displayMeta?.studentStatus === StudentMissionStatus.REJECTED;
  const isOverdue = displayMeta ? checkIsMissionOverdue(displayMeta) : false;

  const assignedText = displayMeta
    ? formatShortDateTime(displayMeta.assignedAt)
    : "";
  const dueText = displayMeta ? formatShortDateTime(displayMeta.dueAt) : "";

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

  return (
    <div
      data-tour="missions-submit-area"
      className="w-full flex flex-col h-full select-none min-h-0 gap-2.5 sm:gap-3"
    >
      {/* CỤM ĐỈNH: NÚT QUAY LẠI & BIỂN GỖ CĂN GIỮA CHUẨN */}
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 shrink-0 min-h-[40px]">
        <div className="w-16 sm:w-20 flex items-center justify-start">
          {onBack && (
            <Button3D
              variant="yellow"
              size="sm"
              onClick={onBack}
              aria-label="Quay lại danh sách bài tập"
              className="py-1.5 px-2.5 h-8 gap-1 text-[11.5px] font-heading"
              title="Quay lại danh sách"
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[3]" />
            </Button3D>
          )}
        </div>

        <div className="flex justify-center min-w-0">
          <MissionWoodBanner title="CHI TIẾT BÀI TẬP" />
        </div>

        <div aria-hidden="true" className="w-16 sm:w-20" />
      </div>

      {/* CỤM THÂN CUỘN ĐƯỢC: THÔNG TIN BÀI TẬP + KẾT QUẢ / NỘP MINH CHỨNG */}
      <div className="flex-1 flex flex-col gap-3 min-h-0 overflow-y-auto overscroll-contain transform-gpu [contain:layout_paint] px-0.5 pb-1">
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
            {/* Thẻ thông tin bài tập & huy hiệu xu */}
            <div className="bg-[#FFFDF7] border border-amber-300/90 rounded-2xl p-3 sm:p-3.5 shadow-xs flex items-start justify-between gap-3 shrink-0">
              {displayMeta ? (
                <>
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <h3 className="font-heading font-black text-amber-950 text-sm sm:text-[15.5px] leading-snug line-clamp-2">
                      {displayMeta.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] sm:text-[11px] font-heading">
                      <span className="text-amber-950/70 font-semibold">
                        Giao:{" "}
                        <strong className="text-amber-950 font-bold">
                          {assignedText}
                        </strong>
                      </span>
                      <span className="text-amber-800/40">•</span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold border",
                          isApproved
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                            : isSubmitted
                            ? "bg-sky-50 text-sky-700 border-sky-300"
                            : displayMeta.isArchived
                            ? "bg-slate-100 text-slate-600 border-slate-300"
                            : isOverdue || isRejected
                            ? "bg-rose-50 text-rose-700 border-rose-300 font-extrabold"
                            : "bg-sky-50 text-sky-700 border-sky-300"
                        )}
                      >
                        {displayMeta.isArchived && !displayMeta.isCompleted ? (
                          <span>Đã lưu trữ (Đóng nhận bài)</span>
                        ) : (
                          <>
                            {isOverdue && (
                              <AlertTriangle className="w-3 h-3 text-rose-600 flex-shrink-0" />
                            )}
                            <Clock className="w-3 h-3 flex-shrink-0" />
                            <span>
                              {isOverdue
                                ? `Quá hạn: ${dueText}`
                                : `Hạn: ${dueText}`}
                            </span>
                          </>
                        )}
                      </span>
                    </div>

                    {isDetailLoading ? (
                      <div className="pt-1.5 border-t border-amber-900/10 space-y-1.5 animate-pulse">
                        <div className="h-3 w-full rounded bg-amber-950/10" />
                        <div className="h-3 w-4/5 rounded bg-amber-950/10" />
                      </div>
                    ) : detailMission?.description ? (
                      <p className="font-heading font-semibold text-[#451A03]/90 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line pt-1.5 border-t border-amber-900/10">
                        {detailMission.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex-shrink-0 inline-flex items-center gap-1 bg-gradient-to-r from-amber-100 to-amber-200 border border-amber-300 rounded-full px-2.5 py-1 shadow-2xs">
                    <span className="font-heading font-black text-xs sm:text-[13px] text-[#D97706] leading-none whitespace-nowrap">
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
                </>
              ) : (
                <div className="w-full space-y-2 animate-pulse">
                  <div className="h-4 w-3/4 rounded bg-amber-950/15" />
                  <div className="h-3 w-1/2 rounded bg-amber-950/10" />
                  <div className="h-3 w-full rounded bg-amber-950/10" />
                </div>
              )}
            </div>

            {/* Thẻ trạng thái bài nộp / Upload ảnh */}
            <div className="shrink-0">
              <div className="flex items-center justify-between mb-1.5 px-0.5">
                <h4 className="font-heading font-black text-amber-950 text-xs sm:text-[13.5px]">
                  {isApproved
                    ? "Kết quả bài làm"
                    : isSubmitted && !isResubmittingMode
                    ? "Bài đã nộp"
                    : "Nộp minh chứng"}
                </h4>
                {isOverdue &&
                  displayMeta &&
                  !displayMeta.isCompleted &&
                  displayMeta.canSubmit && (
                    <span className="text-[10px] font-heading font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                      Bài nộp muộn
                    </span>
                  )}
              </div>

              {isDetailLoading || !detailMission ? (
                <div className="bg-[#FFFDF7] border border-amber-300/80 rounded-2xl p-4 space-y-2.5 animate-pulse">
                  <div className="h-4 w-1/3 rounded bg-amber-950/10" />
                  <div className="h-24 w-full rounded-xl bg-amber-100/60" />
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

      {/* CỤM ĐÁY: NÚT HÀNH ĐỘNG 3D GỌN ĐẸP, CÂN ĐỐI */}
      {detailMission && (
        <div className="flex items-center gap-2 flex-shrink-0 pt-0.5">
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
            detailMission.canResubmit ? (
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
          ) : !detailMission.canSubmit && !detailMission.canResubmit ? (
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
              className="px-3.5 text-xs sm:text-[13px] py-2 shrink-0"
            >
              Xóa hết
            </Button3D>
          ) : isResubmittingMode && !isSubmitting ? (
            <Button3D
              variant="slate"
              size="sm"
              onClick={handleCancelResubmit}
              className="px-3.5 text-xs sm:text-[13px] py-2 shrink-0"
            >
              Hủy
            </Button3D>
          ) : null}
        </div>
      )}
    </div>
  );
}
