"use client";

import Link from "next/link";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  XCircle,
} from "lucide-react";
import { AppRoutes } from "@/constants/routes";
import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { CRON_JOB_LABELS } from "../constants";
import { useAdminDashboardContext } from "../contexts/AdminDashboardContext";

export function AdminCronStatusCard() {
  const { data } = useAdminDashboardContext();
  const jobs = data?.db.latest_cron_jobs ?? [];

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-50 text-slate-700 border border-slate-200 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#0F172A] font-heading">
              Trạng thái Cronjob gần nhất
            </h2>
            <p className="text-[11px] text-slate-500">
              Lần chạy mới nhất của từng tác vụ tự động
            </p>
          </div>
        </div>

        <Link
          href={AppRoutes.TEACHER.CRON_JOBS}
          className="text-xs font-bold text-[#0A62D6] hover:text-[#0850B0] inline-flex items-center gap-0.5 shrink-0"
        >
          <span>Chi tiết</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {jobs.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          Chưa ghi nhận lượt chạy Cronjob nào.
        </div>
      ) : (
        <div className="space-y-2.5">
          {jobs.map((job) => {
            const isSuccess = job.status === "success";
            const label = CRON_JOB_LABELS[job.job_name] ?? job.job_name;
            const durationText =
              job.duration_ms !== null
                ? `${(job.duration_ms / 1000).toFixed(1)}s`
                : "—";

            return (
              <div
                key={job.job_name}
                className={cn(
                  "rounded-xl border p-3 flex items-start justify-between gap-3",
                  isSuccess
                    ? "bg-emerald-50/40 border-emerald-200/70"
                    : "bg-rose-50/60 border-rose-200"
                )}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {isSuccess ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0F172A] truncate">
                      {label}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                      {job.error_message || job.summary || job.job_name}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={cn(
                      "inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border",
                      isSuccess
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : "bg-rose-100 text-rose-800 border-rose-200"
                    )}
                  >
                    {isSuccess ? "Ổn định" : "Có lỗi"}
                  </span>
                  <div className="text-[10px] text-slate-400 mt-1 tabular-nums">
                    {durationText} · {formatDateTime(job.created_at)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
