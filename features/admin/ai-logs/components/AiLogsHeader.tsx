"use client";

import Link from "next/link";
import { RefreshCw, Sliders } from "lucide-react";
import { AppRoutes } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { useAiLogsContext } from "../contexts/AiLogsContext";

/**
 * Header trang Nhật ký AI Chấm bài
 */
export function AiLogsHeader() {
  const { isRefreshing, handleRefresh } = useAiLogsContext();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading tracking-tight">
          Nhật ký AI Chấm bài
        </h1>
        <p className="text-sm sm:text-[15px] text-[#475569] mt-1">
          Theo dõi chi phí token, tốc độ phản hồi, nội dung Prompt thực tế và tỷ lệ AI bắt nhầm.
        </p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          disabled={isRefreshing}
          onClick={handleRefresh}
          className="inline-flex items-center justify-center gap-2 h-10 px-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 text-xs sm:text-sm font-semibold transition-all shadow-2xs cursor-pointer disabled:opacity-60"
        >
          <RefreshCw
            className={cn("w-4 h-4 text-[#0A62D6]", isRefreshing && "animate-spin")}
          />
          <span>Làm mới</span>
        </button>

        <Link
          href={AppRoutes.TEACHER.SYSTEM_SETTINGS}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs sm:text-sm font-bold transition-all shadow-xs"
        >
          <Sliders className="w-4 h-4" />
          <span>Chỉnh sửa Prompt AI</span>
        </Link>
      </div>
    </div>
  );
}
