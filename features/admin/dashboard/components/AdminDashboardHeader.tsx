"use client";

import { Activity, RefreshCw } from "lucide-react";
import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useAdminDashboardContext } from "../contexts/AdminDashboardContext";

export function AdminDashboardHeader() {
  const { data, isRefreshing, handleRefresh } = useAdminDashboardContext();
  const generatedAt = data?.db.generated_at;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading tracking-tight">
            Tổng quan hệ thống
          </h1>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-[#0A62D6] border border-blue-200/80 text-xs font-bold">
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span>Admin Monitor</span>
          </span>
        </div>
        <p className="text-sm sm:text-[15px] text-[#475569] mt-1">
          Theo dõi sức khỏe AI chấm bài, Cronjob, kinh tế xu và lưu lượng truy cập từ Vercel.
          {generatedAt && (
            <span className="text-xs text-slate-400 ml-2">
              • Cập nhật: {formatDateTime(generatedAt)}
            </span>
          )}
        </p>
      </div>

      <button
        type="button"
        onClick={() => void handleRefresh()}
        disabled={isRefreshing}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed self-start sm:self-center shrink-0"
      >
        <RefreshCw
          className={cn(
            "w-3.5 h-3.5 text-slate-500",
            isRefreshing && "animate-spin text-[#0A62D6]"
          )}
        />
        <span>{isRefreshing ? "Đang cập nhật..." : "Làm mới"}</span>
      </button>
    </div>
  );
}
