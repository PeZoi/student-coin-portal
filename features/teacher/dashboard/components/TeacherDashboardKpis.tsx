"use client";

import Link from "next/link";
import {
  FileCheck2,
  BookOpen,
  Gift,
  UserX,
  ArrowUpRight,
} from "lucide-react";
import { AppRoutes } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { useTeacherDashboardContext } from "../contexts/TeacherDashboardContext";

/**
 * 4 Thẻ KPI có thể bấm điều hướng trực tiếp trên Dashboard giáo viên
 * - Đọc trực tiếp từ TeacherDashboardContext
 */
export function TeacherDashboardKpis() {
  const { kpis } = useTeacherDashboardContext();

  const cards = [
    {
      id: "pending-submissions",
      label: "Bài chờ cô duyệt",
      mobileLabel: "Chờ duyệt",
      value: kpis.pending_submissions_count,
      unit: "bài nộp",
      href: AppRoutes.TEACHER.SUBMISSIONS,
      icon: FileCheck2,
      hoverBorderClass: "hover:border-amber-300",
      iconWrapClass: "bg-amber-50 text-amber-600 border-amber-200/80",
      arrowClass: "group-hover:text-amber-600",
    },
    {
      id: "active-missions",
      label: "Bài tập đang mở",
      mobileLabel: "Bài đang mở",
      value: kpis.active_missions_count,
      unit: "bài tập",
      href: AppRoutes.TEACHER.MISSIONS,
      icon: BookOpen,
      hoverBorderClass: "hover:border-emerald-300",
      iconWrapClass: "bg-emerald-50 text-emerald-600 border-emerald-200/80",
      arrowClass: "group-hover:text-emerald-600",
    },
    {
      id: "pending-rewards",
      label: "Quà chờ duyệt",
      mobileLabel: "Quà chờ",
      value: kpis.pending_rewards_count,
      unit: "phần quà",
      href: AppRoutes.TEACHER.REWARDS,
      icon: Gift,
      hoverBorderClass: "hover:border-blue-300",
      iconWrapClass: "bg-blue-50 text-[#0A62D6] border-blue-200/80",
      arrowClass: "group-hover:text-[#0A62D6]",
    },
    {
      id: "attention-students",
      label: "Học sinh cần nhắc nhở",
      mobileLabel: "Cần nhắc",
      value: kpis.unsubmitted_students_count,
      unit: "học sinh",
      href: AppRoutes.TEACHER.STUDENTS,
      icon: UserX,
      hoverBorderClass: "hover:border-rose-300",
      iconWrapClass: "bg-rose-50 text-rose-600 border-rose-200/80",
      arrowClass: "group-hover:text-rose-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Link
            key={card.id}
            href={card.href}
            className={cn(
              "group bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left flex flex-col justify-between transition-all hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A62D6]/40 min-w-0",
              card.hoverBorderClass
            )}
          >
            <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
              <span className="text-xs sm:text-sm font-semibold text-[#475569] group-hover:text-[#0F172A] transition-colors whitespace-nowrap truncate">
                <span className="sm:hidden">{card.mobileLabel}</span>
                <span className="hidden sm:inline">{card.label}</span>
              </span>
              <div
                className={cn(
                  "w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 border",
                  card.iconWrapClass
                )}
              >
                <Icon className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
              </div>
            </div>

            <div className="mt-2 sm:mt-3 flex items-end justify-between gap-1.5 sm:gap-2 min-w-0">
              <div className="flex items-baseline gap-1.5 flex-wrap min-w-0">
                <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
                  {card.value}
                </span>
                <span className="hidden sm:inline text-sm font-semibold text-slate-500">
                  {card.unit}
                </span>
              </div>
              <ArrowUpRight
                className={cn(
                  "w-4 h-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0",
                  card.arrowClass
                )}
              />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
