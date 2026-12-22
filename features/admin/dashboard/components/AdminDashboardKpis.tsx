"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Bot,
  Clock,
  ShieldAlert,
  Users,
} from "lucide-react";
import { AppRoutes } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { useAdminDashboardContext } from "../contexts/AdminDashboardContext";

export function AdminDashboardKpis() {
  const { data } = useAdminDashboardContext();
  const kpis = data?.db.kpis;
  if (!kpis) return null;

  const aiSuccessRate =
    kpis.ai_total_24h > 0
      ? Math.round((kpis.ai_completed_24h / kpis.ai_total_24h) * 100)
      : null;

  const cards = [
    {
      id: "dau",
      label: "Người dùng hôm nay",
      value: kpis.dau_total_today.toLocaleString("vi-VN"),
      unit: "tài khoản",
      sub: `${kpis.dau_students_today} học sinh · ${kpis.dau_teachers_today} giáo viên`,
      href: AppRoutes.TEACHER.AUDIT_LOGS,
      icon: Users,
      iconWrapClass: "bg-blue-50 text-[#0A62D6] border-blue-200/80",
      hoverBorderClass: "hover:border-blue-300",
    },
    {
      id: "ai-health",
      label: "AI chấm bài (24h)",
      value: aiSuccessRate !== null ? `${aiSuccessRate}%` : "—",
      unit: kpis.ai_total_24h > 0 ? `${kpis.ai_total_24h} lượt` : "chưa phát sinh",
      sub:
        kpis.ai_failed_24h > 0
          ? `${kpis.ai_failed_24h} lỗi · ${kpis.ai_tokens_24h.toLocaleString("vi-VN")} tokens`
          : `${kpis.ai_completed_24h} thành công · ${kpis.ai_tokens_24h.toLocaleString("vi-VN")} tokens`,
      href: AppRoutes.TEACHER.AI_LOGS,
      icon: Bot,
      iconWrapClass:
        kpis.ai_failed_24h > 0
          ? "bg-rose-50 text-rose-600 border-rose-200/80"
          : "bg-emerald-50 text-emerald-600 border-emerald-200/80",
      hoverBorderClass:
        kpis.ai_failed_24h > 0
          ? "hover:border-rose-300"
          : "hover:border-emerald-300",
    },
    {
      id: "cron-health",
      label: "Cronjob lỗi (7 ngày)",
      value: kpis.cron_failed_7d.toLocaleString("vi-VN"),
      unit: `/ ${kpis.cron_total_7d} lượt`,
      sub:
        kpis.cron_failed_7d > 0
          ? "Cần kiểm tra lịch chạy ngay"
          : "Tất cả tác vụ đều ổn định",
      href: AppRoutes.TEACHER.CRON_JOBS,
      icon: Clock,
      iconWrapClass:
        kpis.cron_failed_7d > 0
          ? "bg-amber-50 text-amber-600 border-amber-200/80"
          : "bg-emerald-50 text-emerald-600 border-emerald-200/80",
      hoverBorderClass:
        kpis.cron_failed_7d > 0
          ? "hover:border-amber-300"
          : "hover:border-emerald-300",
    },
    {
      id: "security",
      label: "Học sinh khóa PIN",
      value: kpis.locked_students_count.toLocaleString("vi-VN"),
      unit: "học sinh",
      sub: `${kpis.failed_logins_24h} lượt đăng nhập lỗi (24h)`,
      href: AppRoutes.TEACHER.MANAGE_STUDENTS,
      icon: ShieldAlert,
      iconWrapClass:
        kpis.locked_students_count > 0 || kpis.failed_logins_24h >= 10
          ? "bg-rose-50 text-rose-600 border-rose-200/80"
          : "bg-slate-50 text-slate-600 border-slate-200",
      hoverBorderClass:
        kpis.locked_students_count > 0
          ? "hover:border-rose-300"
          : "hover:border-slate-300",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Link
            key={card.id}
            href={card.href}
            className={cn(
              "group bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs flex flex-col justify-between transition-all hover:shadow-xs",
              card.hoverBorderClass
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-sm font-semibold text-[#475569] group-hover:text-[#0F172A] transition-colors">
                {card.label}
              </span>
              <div
                className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border",
                  card.iconWrapClass
                )}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
                {card.value}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {card.unit}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500 truncate">{card.sub}</span>
              <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-[#0A62D6] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
