"use client";

import Link from "next/link";
import {
  Clock,
  ExternalLink,
  Lightbulb,
  SearchX,
  UserX,
} from "lucide-react";
import { AI_ERROR_TYPE_META, AiGradingSeverity } from "@/constants";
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
import { useAiLogsContext } from "../contexts/AiLogsContext";

/**
 * Tab 2: Phân bố tỷ lệ lỗi AI bắt nhầm + Bảng chi tiết các lỗi bị giáo viên bỏ qua
 */
export function AiDismissedErrorsPanel() {
  const {
    dismissedErrors,
    dismissStatsByType,
    hasActiveFilter,
    handleResetFilters,
  } = useAiLogsContext();

  return (
    <div className="space-y-4">
      {/* 1. Thanh tỷ lệ bắt nhầm theo từng loại lỗi */}
      {dismissStatsByType.length > 0 && (
        <div className="px-4 pt-4">
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-[#0F172A] uppercase tracking-wider">
                Tỷ lệ AI bắt nhầm theo nhóm lỗi (trong khoảng lọc)
              </span>
              <span className="text-[11px] text-slate-500">
                Giúp phát hiện nhóm lỗi nào AI đang bắt quá khắt khe
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {dismissStatsByType.map((stat) => {
                const meta = AI_ERROR_TYPE_META[stat.errorType];
                const barWidth = Math.min(100, Math.round(stat.dismissRatePercent));

                return (
                  <div
                    key={stat.errorType}
                    className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-md text-[10px] font-bold border",
                          meta.badgeClass
                        )}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-black text-rose-700 tabular-nums">
                        {stat.dismissRatePercent}%
                      </span>
                    </div>

                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${barWidth}%` }}
                        className="h-full bg-rose-500 rounded-full transition-all"
                      />
                    </div>

                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Bỏ qua{" "}
                      <strong className="text-slate-700">
                        {stat.dismissedCount}
                      </strong>{" "}
                      / {stat.totalCount} lỗi
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2. Bảng các lỗi AI đã bị từ chối */}
      {dismissedErrors.length === 0 ? (
        <div className="py-14 px-4 text-center flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
            <SearchX className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-[#0F172A]">
            Chưa có lỗi AI bị từ chối nào khớp bộ lọc
          </p>
          <p className="text-xs text-[#64748B] mt-1 max-w-sm">
            Khi giáo viên bấm &ldquo;Bỏ qua lỗi&rdquo; trong lúc chấm bài, dữ liệu sẽ hiển thị tại đây để Admin tinh chỉnh Prompt.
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
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thời gian &amp; GV bỏ qua</TableHead>
              <TableHead>Học sinh &amp; Bài tập</TableHead>
              <TableHead>Loại lỗi &amp; Mức độ</TableHead>
              <TableHead>Nội dung AI bắt nhầm</TableHead>
              <TableHead align="right">Bài làm</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dismissedErrors.map((item) => {
              const typeMeta = AI_ERROR_TYPE_META[item.errorType];
              const isMajor = item.severity === AiGradingSeverity.MAJOR;

              return (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-nowrap">
                    <div className="space-y-1">
                      <Tooltip content={item.relativeTime} side="top">
                        <span className="text-xs font-semibold text-[#0F172A] tabular-nums inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{item.dismissedAtText}</span>
                        </span>
                      </Tooltip>
                      <div className="flex items-center gap-1 text-[11px] text-slate-600">
                        <UserX className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>{item.dismissedByName}</span>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="max-w-[220px]">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#0F172A] truncate">
                        {item.studentName}
                      </p>
                      <Tooltip
                        content={item.missionTitle}
                        side="top"
                        wrapperClassName="w-full"
                      >
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.missionTitle}
                        </p>
                      </Tooltip>
                    </div>
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-md text-[10px] font-bold border",
                            typeMeta.badgeClass
                          )}
                        >
                          {typeMeta.label}
                        </span>
                        {item.lineNumber !== null && (
                          <span className="text-[11px] font-bold text-slate-600">
                            Dòng {item.lineNumber}
                          </span>
                        )}
                      </div>
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded text-[10px] font-bold border",
                          isMajor
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        )}
                      >
                        {isMajor ? "Lỗi nặng" : "Lỗi nhẹ"}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="max-w-[360px]">
                    <div className="space-y-1 text-xs">
                      <p className="text-rose-600 line-through font-medium break-words">
                        {item.studentText}
                      </p>
                      <p className="text-emerald-700 font-bold break-words">
                        → {item.correctionText}
                      </p>
                      {item.explanation && (
                        <p className="text-[11px] text-slate-500 flex items-start gap-1 leading-snug">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                          <span>{item.explanation}</span>
                        </p>
                      )}
                    </div>
                  </TableCell>

                  <TableCell align="right" className="whitespace-nowrap">
                    {item.missionId && item.studentId && (
                      <Tooltip
                        content="Mở bài làm này trong Studio Chấm bài"
                        side="top"
                      >
                        <Link
                          href={AppRoutes.TEACHER.STUDENT_GRADING(
                            item.missionId,
                            item.studentId
                          )}
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                        >
                          <span>Mở bài</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
