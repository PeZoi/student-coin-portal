"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  SearchX,
  XCircle,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CRON_JOB_LABELS, CRON_STATUS_META } from "../constants";
import { useAuditLogsContext } from "../contexts/AuditLogsContext";

/**
 * Bảng Lịch sử chạy Cronjob (sử dụng chuẩn component <Table /> của hệ thống)
 */
export function CronLogsTable() {
  const { paginatedCronLogs, hasActiveFilter, handleResetFilters } =
    useAuditLogsContext();

  if (paginatedCronLogs.length === 0) {
    return (
      <div className="py-14 px-4 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
          <SearchX className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold text-[#0F172A]">
          Chưa có nhật ký Cronjob nào phù hợp
        </p>
        <p className="text-xs text-[#64748B] mt-1 max-w-sm">
          Hệ thống chỉ ghi nhận các lượt chạy có dữ liệu đủ điều kiện xử lý hoặc gặp lỗi.
        </p>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 h-9 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-semibold transition-colors cursor-pointer"
          >
            Xóa bộ lọc hiện tại
          </button>
        )}
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Thời gian</TableHead>
          <TableHead>Tên Cronjob &amp; Nguồn</TableHead>
          <TableHead align="center">Trạng thái</TableHead>
          <TableHead align="center">Kết quả</TableHead>
          <TableHead>Nội dung &amp; Chi tiết lỗi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {paginatedCronLogs.map((item) => {
          const statusMeta = CRON_STATUS_META[item.status];
          return (
            <TableRow key={item.id}>
              {/* Thời gian */}
              <TableCell className="whitespace-nowrap">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-[#0F172A] tabular-nums inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{item.timestamp}</span>
                  </span>
                  <span className="text-[11px] text-[#64748B] mt-0.5 pl-5 tabular-nums">
                    {item.relativeTime} · {item.durationMs.toLocaleString("vi-VN")}ms
                  </span>
                </div>
              </TableCell>

              {/* Tên Cronjob & Nguồn chạy */}
              <TableCell className="whitespace-nowrap">
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-bold text-[#0F172A] leading-snug">
                    {CRON_JOB_LABELS[item.jobName] ?? item.jobName}
                  </span>
                  <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">
                    {item.triggerType === "manual"
                      ? `Thủ công${item.triggeredByName ? ` (${item.triggeredByName})` : ""}`
                      : "Cron tự động"}
                  </span>
                </div>
              </TableCell>

              {/* Trạng thái */}
              <TableCell align="center" className="whitespace-nowrap">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold ${
                    statusMeta?.badgeClass ??
                    "bg-slate-100 text-slate-700 border-slate-200"
                  }`}
                >
                  {item.status === "success" ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : item.status === "partial" ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{statusMeta?.label ?? item.status}</span>
                </span>
              </TableCell>

              {/* Kết quả xử lý */}
              <TableCell align="center" className="whitespace-nowrap">
                <div className="inline-flex items-center gap-2 text-xs font-semibold tabular-nums">
                  <span className="text-emerald-700">
                    +{item.affectedCount} xử lý
                  </span>
                  {item.failedCount > 0 && (
                    <span className="text-rose-600">
                      · {item.failedCount} lỗi
                    </span>
                  )}
                </div>
              </TableCell>

              {/* Nội dung & Lỗi */}
              <TableCell className="max-w-md">
                <p className="text-xs text-[#334155] leading-relaxed">
                  {item.summary}
                </p>
                {item.errorMessage && (
                  <p className="mt-1.5 text-[11px] text-rose-600 font-medium bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200/70 break-words">
                    Lỗi: {item.errorMessage}
                  </p>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
