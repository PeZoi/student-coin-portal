"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Disc3,
  Gift,
  Sparkles,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getNotificationMeta } from "../constants";
import { NotificationIconKind, StudentNotificationItem } from "../types";

interface NotificationCardProps {
  item: StudentNotificationItem;
  isMarking: boolean;
  onMarkAsRead: (id: string) => void;
}

function renderNotificationIcon(kind: NotificationIconKind) {
  switch (kind) {
    case "check":
      return <CheckCircle2 className="w-5 h-5" />;
    case "alert":
      return <AlertTriangle className="w-5 h-5" />;
    case "gift":
      return <Gift className="w-5 h-5" />;
    case "sparkles":
      return <Sparkles className="w-5 h-5" />;
    case "book":
      return <BookOpen className="w-5 h-5" />;
    case "coins":
      return <Coins className="w-5 h-5" />;
    case "trophy":
      return <Trophy className="w-5 h-5" />;
    case "disc":
      return <Disc3 className="w-5 h-5" />;
    default:
      return <Bell className="w-5 h-5" />;
  }
}

export function NotificationCard({
  item,
  isMarking,
  onMarkAsRead,
}: NotificationCardProps) {
  const meta = getNotificationMeta(item.type);

  return (
    <article
      className={cn(
        "relative rounded-2xl border p-4 sm:p-5 transition-all duration-200",
        item.isRead
          ? "bg-white/95 border-slate-200/80 shadow-xs"
          : "bg-white border-sky-300 ring-2 ring-sky-200/50 shadow-[0_8px_22px_rgba(14,116,244,0.12)]"
      )}
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        {/* Icon danh mục pastel dịu mắt */}
        <div
          className={cn(
            "w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border flex items-center justify-center shrink-0",
            meta.iconBgClass
          )}
        >
          {renderNotificationIcon(meta.iconKind)}
        </div>

        {/* Nội dung chính */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                  meta.badgeClass
                )}
              >
                {meta.badgeLabel}
              </span>
              {!item.isRead && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black uppercase tracking-wider">
                  Mới
                </span>
              )}
            </div>

            {item.formattedTime && (
              <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-slate-400">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{item.formattedTime}</span>
              </span>
            )}
          </div>

          <h3
            className={cn(
              "font-heading text-sm sm:text-base leading-snug",
              item.isRead
                ? "font-bold text-slate-700"
                : "font-black text-slate-900"
            )}
          >
            {item.title}
          </h3>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {item.content}
          </p>

          {/* Footer hành động */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 mt-2">
            <Link
              href={meta.ctaHref}
              onClick={() => {
                if (!item.isRead) {
                  onMarkAsRead(item.id);
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#0A62D6] hover:text-[#084FA6] transition-colors"
            >
              <span>{meta.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            {!item.isRead && (
              <button
                type="button"
                disabled={isMarking}
                onClick={() => onMarkAsRead(item.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0A62D6] text-[11px] sm:text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isMarking ? "Đang lưu..." : "Đánh dấu đã đọc"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
