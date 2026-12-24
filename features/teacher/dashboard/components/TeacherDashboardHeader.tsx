"use client";

import { RefreshCw, School } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTeacherDashboardContext } from "../contexts/TeacherDashboardContext";

/**
 * Header của trang Teacher Dashboard
 * - Hiển thị tên lớp đang theo dõi và nút Làm mới tức thì
 */
export function TeacherDashboardHeader() {
  const { activeClassName, isRefreshing, handleRefresh } =
    useTeacherDashboardContext();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading tracking-tight">
            Tổng quan
          </h1>
          {activeClassName && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-[#0A62D6] border border-blue-200/80 text-xs font-bold">
              <School className="w-3.5 h-3.5 shrink-0" />
              <span>{activeClassName}</span>
            </span>
          )}
        </div>
        <p className="hidden sm:block text-sm sm:text-[15px] text-[#475569] mt-1">
          Theo dõi tiến độ nộp bài tập, yêu cầu đổi quà và bảng xếp hạng thi đua tích xu.
        </p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={isRefreshing}
          title="Làm mới số liệu tổng quan"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <RefreshCw
            className={cn("w-3.5 h-3.5 text-slate-500", isRefreshing && "animate-spin text-[#0A62D6]")}
          />
          <span>{isRefreshing ? "Đang cập nhật..." : "Làm mới"}</span>
        </button>
      </div>
    </div>
  );
}
