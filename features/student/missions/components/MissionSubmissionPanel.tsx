"use client";

import Image from "next/image";
import { useState } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  Sparkles,
  ZoomIn,
} from "lucide-react";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import {
  MissionUploadConfig,
  StudentMissionStatus,
} from "@/constants/missions";
import { formatShortDateTime } from "@/lib/date";
import { SubmissionPhase } from "../hooks/useMissionSubmission";
import { StudentMissionItem, UploadFileProgress } from "../types";
import { EvidenceUploader } from "./EvidenceUploader";
import { StudentAiErrorsSection } from "./StudentAiErrorsSection";

interface MissionSubmissionPanelProps {
  mission: StudentMissionItem;
  files: File[];
  onFilesChange: (files: File[]) => void;
  studentNote: string;
  onStudentNoteChange: (note: string) => void;
  isResubmittingMode: boolean;
  onStartResubmit: () => void;
  onCancelResubmit: () => void;
  submissionPhase: SubmissionPhase;
  isSubmitting: boolean;
  uploadProgress: UploadFileProgress[];
  currentFileNumber: number;
  totalFilesCount: number;
  maxUploadFileSizeMb: number;
  maxUploadImages?: number;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  compact?: boolean;
}

function SubmittedImagesGrid({ urls }: { urls: string[] }) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  if (urls.length === 0) return null;

  return (
    <>
      <div className="grid grid-cols-4 gap-1.5 w-full">
        {urls.slice(0, 4).map((url, idx) => {
          const isOverflowTile = idx === 3 && urls.length > 4;
          const remainingCount = urls.length - 3;

          return (
            <button
              type="button"
              key={`${url}-${idx}`}
              onClick={() => setPreviewIndex(idx)}
              title={`Xem ảnh minh chứng ${idx + 1}`}
              className="relative aspect-square rounded-lg overflow-hidden border border-amber-300/80 bg-white group shadow-2xs cursor-zoom-in"
            >
              <Image
                src={url}
                alt={`Minh chứng ${idx + 1}`}
                fill
                sizes="120px"
                loading={idx === 0 ? "eager" : undefined}
                className="object-cover group-hover:scale-105 transition-transform"
              />
              {isOverflowTile ? (
                <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] flex flex-col items-center justify-center text-white">
                  <span className="font-heading font-black text-sm leading-none">
                    +{remainingCount}
                  </span>
                  <span className="font-heading font-semibold text-[9px] text-white/85 mt-0.5">
                    Xem tất cả
                  </span>
                </div>
              ) : (
                <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-black/55 text-white flex items-center justify-center opacity-85 group-hover:opacity-100">
                  <ZoomIn className="w-2.5 h-2.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <ImageLightbox
        images={urls.map((src, idx) => ({
          src,
          alt: `Minh chứng ${idx + 1}`,
        }))}
        initialIndex={previewIndex}
        onClose={() => setPreviewIndex(null)}
      />
    </>
  );
}

/**
 * Hiển thị thanh tiến trình nén & tải từng ảnh lên Cloudflare R2
 */
function UploadProgressBanner({
  submissionPhase,
  currentFileNumber,
  totalFilesCount,
  uploadProgress,
}: {
  submissionPhase: SubmissionPhase;
  currentFileNumber: number;
  totalFilesCount: number;
  uploadProgress: UploadFileProgress[];
}) {
  if (submissionPhase === "idle") return null;

  const doneCount = uploadProgress.filter((p) => p.stage === "done").length;
  const total = Math.max(1, totalFilesCount);
  const percent =
    submissionPhase === "saving"
      ? 95
      : Math.min(90, Math.round(((doneCount + 0.4) / total) * 90));

  const statusText =
    submissionPhase === "compressing"
      ? `Đang tối ưu ảnh ${currentFileNumber}/${total}...`
      : submissionPhase === "uploading"
      ? `Đang tải ảnh ${currentFileNumber}/${total} lên máy chủ...`
      : "Đang lưu bài làm của con...";

  return (
    <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 space-y-1.5 shadow-2xs">
      <div className="flex items-center justify-between gap-2 text-xs font-heading font-bold text-sky-900">
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          <Loader2 className="w-3.5 h-3.5 text-sky-600 animate-spin shrink-0" />
          <span className="truncate">{statusText}</span>
        </span>
        <span className="tabular-nums shrink-0 text-[11px] text-sky-700">
          {doneCount}/{total} ảnh
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-sky-100 overflow-hidden">
        <div
          style={{ width: `${percent}%` }}
          className="h-full bg-gradient-to-r from-sky-500 to-blue-600 rounded-full transition-all duration-300"
        />
      </div>
    </div>
  );
}

/**
 * Panel hiển thị trạng thái bài nộp, ảnh đã nộp, lý do sửa lại và khu vực tải ảnh lên
 * - Dùng chung cho cả Desktop (MissionDetailSide) và Mobile (MissionDetailSheet)
 */
export function MissionSubmissionPanel({
  mission,
  files,
  onFilesChange,
  studentNote,
  onStudentNoteChange,
  isResubmittingMode,
  onStartResubmit,
  onCancelResubmit,
  submissionPhase,
  isSubmitting,
  uploadProgress,
  currentFileNumber,
  totalFilesCount,
  maxUploadFileSizeMb,
  maxUploadImages = MissionUploadConfig.MAX_FILES,
  fileInputRef,
  compact = false,
}: MissionSubmissionPanelProps) {
  const isApproved = mission.studentStatus === StudentMissionStatus.APPROVED;
  const isSubmitted = mission.studentStatus === StudentMissionStatus.SUBMITTED;
  const isRejected = mission.studentStatus === StudentMissionStatus.REJECTED;
  const latest = mission.latestSubmission;

  // 1. ĐÃ DUYỆT HOÀN THÀNH
  if (isApproved) {
    return (
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-300/90 rounded-2xl p-3.5 space-y-2.5 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-400 flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-heading font-black text-emerald-950 text-xs sm:text-sm flex items-center gap-1">
              <span>Đã Hoàn Thành!</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
            </h4>
            <p className="font-heading font-semibold text-emerald-800 text-[11px] sm:text-xs">
              Con đã nhận{" "}
              <strong className="text-amber-600 font-black">
                +{mission.rewardCoins} xu
              </strong>{" "}
              vào ví!
            </p>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            {mission.completedAt && (
              <span className="text-[10px] font-heading font-bold text-emerald-700 bg-white/80 px-2 py-0.5 rounded-full border border-emerald-200">
                {formatShortDateTime(mission.completedAt)}
              </span>
            )}
            <div className="flex items-center gap-1 flex-wrap justify-end">
              {typeof latest?.correctCount === "number" &&
                typeof latest?.totalQuestions === "number" &&
                latest.totalQuestions > 0 && (
                  <span className="text-[10px] font-heading font-black text-sky-800 bg-sky-100/90 px-2 py-0.5 rounded-full border border-sky-300">
                    Đúng: {latest.correctCount}/{latest.totalQuestions} câu
                  </span>
                )}
              {typeof latest?.finalScore === "number" && (
                <span className="text-[10px] font-heading font-black text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded-full border border-amber-300">
                  Điểm: {latest.finalScore}/10
                </span>
              )}
            </div>
          </div>
        </div>

        {latest?.teacherFeedback && (
          <div className="p-2.5 rounded-xl bg-white/85 border border-emerald-200 text-xs text-emerald-950 font-heading">
            <span className="font-bold text-emerald-700">Lời cô khen: </span>
            <span>{latest.teacherFeedback}</span>
          </div>
        )}

        {latest && (latest.aiErrors.length > 0 || latest.suggestedRevision) && (
          <StudentAiErrorsSection
            errors={latest.aiErrors}
            suggestedRevision={latest.suggestedRevision}
          />
        )}

        {latest?.studentNote && (
          <div className="p-2 rounded-xl bg-white/70 border border-emerald-200/70 text-[11px] text-emerald-900 font-heading">
            <span className="font-bold">Ghi chú của con: </span>
            <span>{latest.studentNote}</span>
          </div>
        )}

        {latest && latest.isMediaPurged ? (
          <div className="p-2.5 rounded-xl bg-white/75 border border-emerald-200/80 flex items-start gap-2 text-[11px] font-heading text-emerald-900">
            <Archive className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Ảnh bài làm đã được hệ thống dọn dẹp tự động sau thời gian lưu trữ. Điểm số, nhận xét của cô và số xu thưởng vẫn được giữ nguyên.
            </span>
          </div>
        ) : (
          latest &&
          latest.proofImageUrls.length > 0 && (
            <SubmittedImagesGrid urls={latest.proofImageUrls} />
          )
        )}
      </div>
    );
  }

  // 2. ĐÃ NỘP BÀI & CHỜ CÔ CHẤM (Khi chưa bấm "Nộp lại bài")
  if (isSubmitted && !isResubmittingMode) {
    return (
      <div className="bg-sky-50/85 border border-sky-200/90 rounded-2xl p-3.5 space-y-2.5 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-full bg-sky-100 border border-sky-300 flex items-center justify-center text-sky-600 shrink-0">
              <Clock className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <h4 className="font-heading font-black text-sky-950 text-xs sm:text-sm truncate">
                Đã nộp bài · Đang chờ cô chấm
              </h4>
              <p className="text-[11px] font-heading font-medium text-sky-800/80">
                {latest
                  ? `Lần ${latest.attemptNumber} · ${formatShortDateTime(latest.createdAt)}`
                  : mission.submittedAt
                  ? formatShortDateTime(mission.submittedAt)
                  : "Vừa nộp xong"}
              </p>
            </div>
          </div>

          {mission.canResubmit && (
            <button
              type="button"
              onClick={onStartResubmit}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-sky-100 text-sky-800 border border-sky-300 text-[11px] font-heading font-bold transition-colors cursor-pointer shrink-0 shadow-2xs"
            >
              <RotateCcw className="w-3 h-3 stroke-[2.5]" />
              <span>Nộp lại bài</span>
            </button>
          )}
        </div>

        {latest?.studentNote && (
          <div className="p-2 rounded-xl bg-white/80 border border-sky-200 text-[11px] text-sky-950 font-heading">
            <span className="font-bold text-sky-800">Ghi chú của con: </span>
            <span>{latest.studentNote}</span>
          </div>
        )}

        {latest && latest.isMediaPurged ? (
          <div className="p-2.5 rounded-xl bg-white/75 border border-sky-200 flex items-start gap-2 text-[11px] font-heading text-sky-900">
            <Archive className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <span>
              Ảnh bài làm đã được hệ thống dọn dẹp sau thời gian lưu trữ.
            </span>
          </div>
        ) : (
          latest &&
          latest.proofImageUrls.length > 0 && (
            <SubmittedImagesGrid urls={latest.proofImageUrls} />
          )
        )}

        {!mission.canResubmit && (
          <p className="text-[11px] font-heading font-medium text-slate-500">
            Đã quá hạn nộp bài nên không thể thay ảnh khi bài đang chờ duyệt.
          </p>
        )}
      </div>
    );
  }

  // 3. BÀI ĐÃ ĐÓNG NHẬN BÀI (Lưu trữ hoặc hết hạn không cho nộp trễ)
  if (!mission.canSubmit && !mission.canResubmit) {
    return (
      <div className="w-full border-[1.5px] border-dashed border-slate-300 rounded-2xl p-4 bg-slate-50/90 text-center space-y-1">
        <p className="font-heading font-bold text-xs sm:text-sm text-slate-700">
          {mission.isArchived
            ? "Bài tập đã lưu trữ và đóng nhận bài"
            : !mission.isActive
            ? "Bài tập này hiện đang tạm đóng"
            : "Đã hết hạn nộp bài (không nhận nộp trễ)"}
        </p>
        <p className="font-heading font-medium text-[11px] text-slate-500">
          Không thể tải lên minh chứng cho bài tập này nữa.
        </p>
      </div>
    );
  }

  // 4. FORM UPLOAD ẢNH (Nộp mới / Nộp bù / Bị từ chối cần làm lại / Đang bấm Nộp lại)
  return (
    <div className="space-y-2.5">
      {/* Lời nhắn khi bị giáo viên yêu cầu làm lại */}
      {isRejected && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-heading font-black text-rose-800">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>Cô giáo yêu cầu nộp lại bài làm</span>
            </div>
            {latest?.teacherFeedback && (
              <p className="text-[11px] sm:text-xs font-heading font-medium text-rose-900 leading-snug">
                Góp ý: &ldquo;{latest.teacherFeedback}&rdquo;
              </p>
            )}
          </div>
          {latest && latest.aiErrors.length > 0 && (
            <StudentAiErrorsSection errors={latest.aiErrors} />
          )}
        </div>
      )}

      {/* Thanh báo đang ở chế độ nộp lại từ bài pending */}
      {isSubmitted && isResubmittingMode && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-heading">
          <span className="font-bold text-amber-900">
            Chọn ảnh mới để thay thế lần nộp trước
          </span>
          {!isSubmitting && (
            <button
              type="button"
              onClick={onCancelResubmit}
              className="text-[11px] font-bold text-amber-800 underline hover:text-amber-950 cursor-pointer shrink-0"
            >
              Giữ bài cũ
            </button>
          )}
        </div>
      )}

      {/* Thanh tiến trình tải từng ảnh */}
      <UploadProgressBanner
        submissionPhase={submissionPhase}
        currentFileNumber={currentFileNumber}
        totalFilesCount={totalFilesCount}
        uploadProgress={uploadProgress}
      />

      {/* Bộ chọn & xem trước ảnh */}
      <div data-prevent-drag="true">
        <EvidenceUploader
          files={files}
          onFilesChange={onFilesChange}
          uploadProgress={uploadProgress}
          disabled={isSubmitting}
          inputRef={fileInputRef}
          maxFiles={maxUploadImages}
          maxSizeMB={maxUploadFileSizeMb}
          compact={compact}
        />
      </div>

      {/* Ghi chú tùy chọn của học sinh (mặc định 2 dòng) */}
      <div data-prevent-drag="true" className="space-y-1">
        <label
          htmlFor={`student-note-${mission.id}`}
          className="block text-[11px] font-heading font-bold text-amber-950/85"
        >
          Ghi chú cho cô <span className="font-medium text-amber-800/65">(Tùy chọn)</span>
        </label>
        <textarea
          id={`student-note-${mission.id}`}
          rows={2}
          maxLength={500}
          disabled={isSubmitting}
          value={studentNote}
          onChange={(e) => onStudentNoteChange(e.target.value)}
          placeholder="VD: Con gửi cô bài làm trang 12, có câu 3 con hơi phân vân..."
          className="w-full px-3 py-2 rounded-xl bg-[#FFFDF7] border border-amber-300/80 text-base sm:text-xs font-heading text-amber-950 placeholder:text-amber-800/45 focus:outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 resize-none disabled:opacity-60 transition-all"
        />
      </div>
    </div>
  );
}
