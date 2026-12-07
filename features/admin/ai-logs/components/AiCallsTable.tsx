"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Clock,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  SearchX,
  Sparkles,
  Timer,
} from "lucide-react";
import {
  AiGradingLogStatus,
  MISSION_SUBMISSION_TYPE_LABELS,
  MissionSubmissionType,
} from "@/constants/missions";
import { AppRoutes } from "@/constants/routes";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AI_LOG_STATUS_META, AI_LOG_TRIGGER_SOURCE_META } from "../constants";
import { useAiLogsContext } from "../contexts/AiLogsContext";

function formatMs(ms: number): string {
  if (!ms || ms <= 0) return "--";
  return `${(ms / 1000).toFixed(1)}s`;
}

/**
 * Bảng Lịch sử gọi AI Chấm bài (phân trang Server-side)
 */
export function AiCallsTable() {
  const { calls, hasActiveFilter, handleResetFilters, setSelectedLogId } =
    useAiLogsContext();

  if (calls.length === 0) {
    return (
      <div className="py-14 px-4 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
          <SearchX className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold text-[#0F172A]">
          Chưa có nhật ký gọi AI nào khớp bộ lọc
        </p>
        <p className="text-xs text-[#64748B] mt-1 max-w-sm">
          Thử mở rộng khoảng thời gian, đổi trạng thái hoặc xóa từ khóa tìm kiếm.
        </p>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 h-9 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-semibold transition-colors cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        )}
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Thời gian &amp; Nguồn</TableHead>
          <TableHead>Học sinh &amp; Bài tập</TableHead>
          <TableHead>Model &amp; Cấu hình</TableHead>
          <TableHead>Trạng thái &amp; Kết quả</TableHead>
          <TableHead>Hiệu năng &amp; Token</TableHead>
          <TableHead align="right">Thao tác</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {calls.map((log) => {
          const statusMeta = AI_LOG_STATUS_META[log.status];
          const sourceMeta = AI_LOG_TRIGGER_SOURCE_META[log.triggerSource];
          const isPlatformProof =
            log.submissionType === MissionSubmissionType.PLATFORM_PROOF;

          return (
            <TableRow key={log.id}>
              {/* 1. Thời gian & Nguồn gọi */}
              <TableCell className="whitespace-nowrap">
                <div className="space-y-1">
                  <Tooltip content={log.relativeTime} side="top">
                    <span className="text-xs font-semibold text-[#0F172A] tabular-nums inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{log.timestamp}</span>
                    </span>
                  </Tooltip>
                  <div>
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold",
                        sourceMeta.badgeClass
                      )}
                    >
                      {sourceMeta.label}
                    </span>
                  </div>
                </div>
              </TableCell>

              {/* 2. Học sinh & Bài tập */}
              <TableCell className="max-w-[260px]">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-[#0F172A] truncate">
                      {log.studentName}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold shrink-0">
                      {isPlatformProof ? "Minh chứng" : "Tự luận"}
                    </span>
                  </div>
                  <Tooltip
                    content={`${log.missionTitle} (${MISSION_SUBMISSION_TYPE_LABELS[log.submissionType]})`}
                    side="top"
                    wrapperClassName="w-full"
                  >
                    <p className="text-[11px] text-slate-500 truncate">
                      {log.missionTitle}
                    </p>
                  </Tooltip>
                </div>
              </TableCell>

              {/* 3. Model & Cấu hình */}
              <TableCell className="whitespace-nowrap">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <code className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                      {log.modelName}
                    </code>
                    {log.attempt > 1 && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                        Lần {log.attempt}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Thinking:{" "}
                    <strong className="text-slate-700">{log.thinkingMode}</strong>
                    {log.templateName && (
                      <>
                        {" "}
                        · <span className="truncate">{log.templateName}</span>
                      </>
                    )}
                  </p>
                </div>
              </TableCell>

              {/* 4. Trạng thái & Kết quả */}
              <TableCell className="max-w-[220px]">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap",
                        statusMeta.badgeClass
                      )}
                    >
                      <span
                        className={cn(
                          "w-1.5 h-1.5 rounded-full shrink-0",
                          statusMeta.dotClass
                        )}
                      />
                      <span>{statusMeta.label}</span>
                    </span>

                    {log.autoApproved && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-bold">
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>Tự duyệt</span>
                      </span>
                    )}
                  </div>

                  {log.status === AiGradingLogStatus.COMPLETED ? (
                    <p className="text-[11px] text-slate-600 font-semibold tabular-nums">
                      {log.aiScore !== null ? `${log.aiScore}/10đ` : "--"}
                      {isPlatformProof &&
                      log.correctCount !== null &&
                      log.totalQuestions !== null
                        ? ` · ${log.correctCount}/${log.totalQuestions} câu`
                        : ` · ${log.errorsCount} lỗi`}
                    </p>
                  ) : (
                    log.errorMessage && (
                      <Tooltip
                        content={log.errorMessage}
                        side="top"
                        wrapperClassName="w-full"
                      >
                        <p className="text-[11px] text-rose-600 truncate">
                          {log.errorMessage}
                        </p>
                      </Tooltip>
                    )
                  )}
                </div>
              </TableCell>

              {/* 5. Hiệu năng & Token */}
              <TableCell className="whitespace-nowrap">
                <div className="space-y-1 text-[11px] tabular-nums">
                  <div className="flex items-center gap-2 font-bold text-[#0F172A]">
                    <span className="inline-flex items-center gap-1">
                      <Timer className="w-3 h-3 text-indigo-500 shrink-0" />
                      <span>{formatMs(log.durationMs)}</span>
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                      <ImageIcon className="w-3 h-3 text-sky-500 shrink-0" />
                      <span>{log.imageCount} ảnh</span>
                    </span>
                  </div>
                  {log.promptTokens !== null || log.completionTokens !== null ? (
                    <Tooltip
                      content={`Input: ${(log.promptTokens ?? 0).toLocaleString("vi-VN")} · Output: ${(log.completionTokens ?? 0).toLocaleString("vi-VN")}${
                        log.totalTokens !== null
                          ? ` (Tổng: ${log.totalTokens.toLocaleString("vi-VN")})`
                          : ""
                      }`}
                      side="top"
                    >
                      <div className="inline-flex items-center gap-2">
                        <span className="inline-flex items-center gap-0.5 text-amber-700 font-bold">
                          <ArrowUp className="w-3 h-3 text-amber-500 shrink-0" />
                          <span>
                            {(log.promptTokens ?? 0).toLocaleString("vi-VN")}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-indigo-700 font-bold">
                          <ArrowDown className="w-3 h-3 text-indigo-500 shrink-0" />
                          <span>
                            {(log.completionTokens ?? 0).toLocaleString("vi-VN")}
                          </span>
                        </span>
                      </div>
                    </Tooltip>
                  ) : (
                    <span className="text-slate-400">Chưa có token usage</span>
                  )}
                </div>
              </TableCell>

              {/* 6. Thao tác */}
              <TableCell align="right" className="whitespace-nowrap">
                <div className="inline-flex items-center gap-1.5">
                  <Tooltip
                    content="Xem Prompt đã gửi, Response thô & Ảnh đối chiếu"
                    side="top"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedLogId(log.id)}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#EAF2FF] hover:bg-[#0A62D6] text-[#0A62D6] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Chi tiết</span>
                    </button>
                  </Tooltip>

                  {log.missionId && log.studentId && (
                    <Tooltip
                      content="Mở bài làm này trong Studio Chấm bài"
                      side="top"
                    >
                      <Link
                        href={AppRoutes.TEACHER.STUDENT_GRADING(
                          log.missionId,
                          log.studentId
                        )}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </Tooltip>
                  )}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
