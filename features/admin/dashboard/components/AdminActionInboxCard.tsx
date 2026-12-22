"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  Gift,
  KeyRound,
  ShieldAlert,
} from "lucide-react";
import { AppRoutes } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { useAdminDashboardContext } from "../contexts/AdminDashboardContext";

export function AdminActionInboxCard() {
  const { data } = useAdminDashboardContext();
  const kpis = data?.db.kpis;
  if (!kpis) return null;

  const items = [
    {
      id: "ai-failed",
      label: "Bài nộp lỗi AI chưa chấm lại",
      count: kpis.pending_ai_failed_submissions,
      href: AppRoutes.TEACHER.AI_LOGS,
      icon: Bot,
      severity: kpis.pending_ai_failed_submissions > 0 ? "danger" : "ok",
    },
    {
      id: "cron-failed",
      label: "Lượt Cronjob lỗi (7 ngày qua)",
      count: kpis.cron_failed_7d,
      href: AppRoutes.TEACHER.CRON_JOBS,
      icon: Clock,
      severity: kpis.cron_failed_7d > 0 ? "danger" : "ok",
    },
    {
      id: "locked-pin",
      label: "Học sinh đang bị khóa mã PIN",
      count: kpis.locked_students_count,
      href: AppRoutes.TEACHER.MANAGE_STUDENTS,
      icon: KeyRound,
      severity: kpis.locked_students_count > 0 ? "warning" : "ok",
    },
    {
      id: "failed-login",
      label: "Đăng nhập thất bại (24 giờ qua)",
      count: kpis.failed_logins_24h,
      href: AppRoutes.TEACHER.AUDIT_LOGS,
      icon: ShieldAlert,
      severity: kpis.failed_logins_24h >= 5 ? "warning" : "info",
    },
    {
      id: "pending-gifts",
      label: "Yêu cầu đổi quà đang chờ duyệt",
      count: kpis.pending_exchanges_count,
      href: AppRoutes.TEACHER.REWARDS,
      icon: Gift,
      severity: kpis.pending_exchanges_count > 0 ? "info" : "ok",
    },
  ] as const;

  const hasUrgent = items.some(
    (it) => it.severity === "danger" || (it.severity === "warning" && it.count > 0)
  );

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "w-9 h-9 rounded-xl flex items-center justify-center border shrink-0",
              hasUrgent
                ? "bg-amber-50 text-amber-600 border-amber-200"
                : "bg-emerald-50 text-emerald-600 border-emerald-200"
            )}
          >
            {hasUrgent ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#0F172A] font-heading">
              Cần kiểm tra ngay
            </h2>
            <p className="text-[11px] text-slate-500">
              Tổng hợp cảnh báo hệ thống &amp; vận hành
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2 flex-1">
        {items.map((item) => {
          const Icon = item.icon;
          const badgeClass =
            item.severity === "danger"
              ? "bg-rose-100 text-rose-700 border-rose-200"
              : item.severity === "warning"
                ? "bg-amber-100 text-amber-800 border-amber-200"
                : item.severity === "info" && item.count > 0
                  ? "bg-blue-50 text-[#0A62D6] border-blue-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200";

          return (
            <Link
              key={item.id}
              href={item.href}
              className="group flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 text-slate-400 group-hover:text-[#0A62D6] shrink-0 transition-colors" />
                <span className="text-xs font-semibold text-slate-700 truncate">
                  {item.label}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={cn(
                    "min-w-7 text-center px-2 py-0.5 rounded-full text-[11px] font-bold border tabular-nums",
                    badgeClass
                  )}
                >
                  {item.count}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 transition-colors" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
