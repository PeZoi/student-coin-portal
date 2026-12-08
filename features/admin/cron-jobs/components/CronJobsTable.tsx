"use client";

import {
  Clock,
  ExternalLink,
  History,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import {
  CRON_HTTP_METHOD_NAMES,
  CRON_JOB_STATUS_META,
} from "../constants";
import { useAdminCronJobsContext } from "../contexts/AdminCronJobsContext";
import { describeCronScheduleVi } from "../utils/scheduleParser";

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return "--";
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`;
  return `${ms}ms`;
}

function formatUnixSec(unix: number | null | undefined): string {
  if (!unix || unix <= 0) return "Chưa có";
  return formatDateTime(new Date(unix * 1000));
}

export function CronJobsTable() {
  const {
    paginatedJobs,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    togglingJobId,
    handleToggleEnabled,
    handleOpenHistory,
    handleOpenEdit,
    setDeletingJob,
  } = useAdminCronJobsContext();

  if (paginatedJobs.length === 0) {
    return (
      <div className="py-14 px-4 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
          <Clock className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold text-[#0F172A]">
          Không tìm thấy Cronjob nào phù hợp
        </p>
        <p className="text-xs text-[#64748B] mt-1 max-w-sm">
          Hãy thử thay đổi bộ lọc tìm kiếm hoặc bấm &ldquo;Tạo Cronjob&rdquo; để thêm tác vụ mới.
        </p>
      </div>
    );
  }

  return (
    <div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tác vụ &amp; Đường dẫn</TableHead>
            <TableHead>Lịch chạy</TableHead>
            <TableHead>Lần chạy cuối</TableHead>
            <TableHead>Lần chạy kế tiếp</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead align="center">Bật / Tắt</TableHead>
            <TableHead align="right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedJobs.map((job) => {
            const statusMeta =
              CRON_JOB_STATUS_META[job.lastStatus] ?? CRON_JOB_STATUS_META[0];
            const methodName =
              CRON_HTTP_METHOD_NAMES[job.requestMethod] ?? "GET";
            const isToggling = togglingJobId === job.jobId;

            return (
              <TableRow
                key={job.jobId}
                className={cn(!job.enabled && "opacity-75")}
              >
                {/* 1. Tiêu đề & URL */}
                <TableCell className="max-w-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[#0F172A] text-sm">
                        {job.title || `Cronjob #${job.jobId}`}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {methodName}
                      </span>
                    </div>
                    <a
                      href={job.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#0A62D6] truncate max-w-[280px]"
                      title={job.url}
                    >
                      <span className="truncate">{job.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                </TableCell>

                {/* 2. Lịch chạy */}
                <TableCell className="whitespace-nowrap">
                  <div className="font-semibold text-slate-700 text-xs">
                    {describeCronScheduleVi(job.schedule)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {job.schedule.timezone}
                  </div>
                </TableCell>

                {/* 3. Lần chạy cuối & Thời lượng */}
                <TableCell className="whitespace-nowrap tabular-nums">
                  <div className="font-medium text-slate-700 text-xs">
                    {formatUnixSec(job.lastExecution)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Thời lượng: {formatDuration(job.lastDuration)}
                  </div>
                </TableCell>

                {/* 4. Lần chạy kế tiếp */}
                <TableCell className="whitespace-nowrap tabular-nums">
                  <span className="text-slate-700 font-medium text-xs">
                    {job.enabled
                      ? formatUnixSec(job.nextExecution)
                      : "Đang tạm dừng"}
                  </span>
                </TableCell>

                {/* 5. Trạng thái */}
                <TableCell className="whitespace-nowrap">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold",
                      statusMeta.badgeClass
                    )}
                  >
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        statusMeta.dotClass
                      )}
                    />
                    <span>{statusMeta.shortLabel}</span>
                  </span>
                </TableCell>

                {/* 6. Bật / Tắt */}
                <TableCell align="center">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={job.enabled}
                    disabled={isToggling}
                    onClick={() => handleToggleEnabled(job)}
                    title={job.enabled ? "Nhấn để tạm tắt" : "Nhấn để kích hoạt"}
                    className={cn(
                      "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60",
                      job.enabled ? "bg-[#0A62D6]" : "bg-slate-300"
                    )}
                  >
                    {isToggling ? (
                      <Loader2 className="w-3.5 h-3.5 text-white animate-spin mx-auto" />
                    ) : (
                      <span
                        className={cn(
                          "inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform",
                          job.enabled ? "translate-x-5.5" : "translate-x-1"
                        )}
                      />
                    )}
                  </button>
                </TableCell>

                {/* 7. Thao tác */}
                <TableCell align="right" className="whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenHistory(job)}
                      title="Xem lịch sử chạy & phản hồi"
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>Lịch sử</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(job)}
                      title="Chỉnh sửa Cronjob"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingJob(job)}
                      title="Xóa Cronjob"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        itemLabel="cronjob"
      />
    </div>
  );
}
