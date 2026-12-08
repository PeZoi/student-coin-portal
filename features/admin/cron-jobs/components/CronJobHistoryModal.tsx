"use client";

import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  History,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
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
import { CRON_JOB_STATUS_META } from "../constants";
import { useAdminCronJobsContext } from "../contexts/AdminCronJobsContext";

function formatUnixSec(unix: number): string {
  if (!unix || unix <= 0) return "-";
  return formatDateTime(new Date(unix * 1000));
}

function formatMsOrSec(ms: number): string {
  if (!ms || ms < 0) return "-";
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`;
  return `${ms}ms`;
}

function formatBodyPretty(raw?: string | null): string {
  if (!raw) return "(Không có nội dung phản hồi được lưu)";
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function CronJobHistoryModal() {
  const {
    historyJob,
    historyData,
    isLoadingHistory,
    selectedDetail,
    loadingDetailId,
    handleRefreshHistory,
    handleOpenHistoryDetail,
    handleCloseHistory,
    handleCloseDetail,
  } = useAdminCronJobsContext();

  if (!historyJob) return null;

  return (
    <Modal isOpen={Boolean(historyJob)} onClose={handleCloseHistory} maxWidth="4xl">
      <ModalHeader
        title={
          selectedDetail
            ? `Chi tiết lần chạy — ${historyJob.title || `#${historyJob.jobId}`}`
            : `Lịch sử thực thi — ${historyJob.title || `#${historyJob.jobId}`}`
        }
        description={historyJob.url}
        icon={<History className="w-5 h-5" />}
        onClose={handleCloseHistory}
      />

      <ModalBody>
        {selectedDetail ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleCloseDetail}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A62D6] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại danh sách lịch sử</span>
            </button>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-500 block">Trạng thái HTTP</span>
                <strong className="text-[#0F172A] tabular-nums">
                  {selectedDetail.httpStatus || "-"} ({selectedDetail.statusText})
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-500 block">Thời điểm chạy</span>
                <strong className="text-[#0F172A] tabular-nums">
                  {formatUnixSec(selectedDetail.date)}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-500 block">Độ lệch (Jitter)</span>
                <strong className="text-[#0F172A] tabular-nums">
                  {formatMsOrSec(selectedDetail.jitter)}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-500 block">Tổng thời lượng</span>
                <strong className="text-[#0F172A] tabular-nums">
                  {formatMsOrSec(selectedDetail.duration)}
                </strong>
              </div>
            </div>

            {selectedDetail.stats && (
              <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200/70 space-y-2">
                <div className="text-xs font-bold text-[#0F172A]">
                  Phân tích thời gian kết nối mạng
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] tabular-nums">
                  <div>
                    <span className="text-slate-500 block">Phân giải DNS</span>
                    <strong>{formatMsOrSec(selectedDetail.stats.nameLookup ?? 0)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Kết nối TCP</span>
                    <strong>{formatMsOrSec(selectedDetail.stats.connect ?? 0)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Bắt tay TLS</span>
                    <strong>{formatMsOrSec(selectedDetail.stats.appConnect ?? 0)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">TTFB (Chờ phản hồi)</span>
                    <strong>{formatMsOrSec(selectedDetail.stats.startTransfer ?? 0)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Tổng thời gian</span>
                    <strong>{formatMsOrSec(selectedDetail.stats.total ?? selectedDetail.duration)}</strong>
                  </div>
                </div>
              </div>
            )}

            {selectedDetail.headers && (
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-[#0F172A]">
                  Response Headers
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 text-[11px] overflow-x-auto max-h-44">
                  {selectedDetail.headers}
                </pre>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#0F172A]">
                Nội dung phản hồi (Response Body)
              </div>
              <pre className="p-3 rounded-xl bg-slate-900 text-emerald-300 text-[11px] overflow-x-auto max-h-64">
                {formatBodyPretty(selectedDetail.body)}
              </pre>
            </div>
          </div>
        ) : isLoadingHistory ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-[#0A62D6]" />
            <span className="text-xs font-semibold">
              Đang tải lịch sử thực thi từ cron-job.org...
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Hiển thị tối đa 3 lịch sắp chạy và các lần thực thi gần nhất.
              </span>
              <button
                type="button"
                onClick={handleRefreshHistory}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0A62D6] hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Làm mới</span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Thực thi</TableHead>
                    <TableHead>Dự kiến</TableHead>
                    <TableHead>Độ lệch (Jitter)</TableHead>
                    <TableHead>Thời lượng</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead align="right">Chi tiết</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="tabular-nums">
                  {/* Các mốc sắp chạy (predictions) */}
                  {(historyData?.predictions ?? []).map((ts, idx) => (
                    <TableRow key={`pred-${ts}-${idx}`} className="bg-slate-50/40 text-slate-500">
                      <TableCell>
                        <Clock className="w-4 h-4 text-slate-400" />
                      </TableCell>
                      <TableCell className="font-medium">
                        {formatUnixSec(ts)}
                      </TableCell>
                      <TableCell>-</TableCell>
                      <TableCell>-</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                          Đã lên lịch
                        </span>
                      </TableCell>
                      <TableCell align="right">-</TableCell>
                    </TableRow>
                  ))}

                  {/* Các lần chạy thực tế */}
                  {(historyData?.history ?? []).map((item) => {
                    const meta =
                      CRON_JOB_STATUS_META[item.status] ??
                      CRON_JOB_STATUS_META[0];
                    const isLoadingThis = loadingDetailId === item.identifier;

                    return (
                      <TableRow key={item.identifier}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {meta.isOk ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            )}
                            <span className="font-semibold text-[#0F172A]">
                              {formatUnixSec(item.date)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {formatUnixSec(item.datePlanned)}
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {formatMsOrSec(item.jitter)}
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {formatMsOrSec(item.duration)}
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-bold",
                              meta.badgeClass
                            )}
                          >
                            <span>{meta.shortLabel}</span>
                            {item.httpStatus > 0 && (
                              <span>({item.httpStatus})</span>
                            )}
                          </span>
                        </TableCell>
                        <TableCell align="right">
                          <button
                            type="button"
                            disabled={Boolean(loadingDetailId)}
                            onClick={() =>
                              handleOpenHistoryDetail(item.identifier)
                            }
                            className="inline-flex items-center gap-1 h-7.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isLoadingThis ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Eye className="w-3 h-3" />
                            )}
                            <span>Chi tiết</span>
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {(historyData?.predictions?.length ?? 0) === 0 &&
                    (historyData?.history?.length ?? 0) === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          align="center"
                          className="py-8 text-slate-400"
                        >
                          Chưa có lịch sử thực thi nào được ghi nhận.
                        </TableCell>
                      </TableRow>
                    )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </ModalBody>

      <ModalFooter>
        <button
          type="button"
          onClick={handleCloseHistory}
          className="h-9.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
        >
          Đóng
        </button>
      </ModalFooter>
    </Modal>
  );
}
