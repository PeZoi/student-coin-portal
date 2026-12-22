"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AdminDashboardProvider,
  useAdminDashboardContext,
} from "../contexts/AdminDashboardContext";
import type { AdminDashboardPayload } from "../types";
import { AdminActionInboxCard } from "./AdminActionInboxCard";
import { AdminAiHealthChart } from "./AdminAiHealthChart";
import { AdminAuthTrafficChart } from "./AdminAuthTrafficChart";
import { AdminCoinEconomyChart } from "./AdminCoinEconomyChart";
import { AdminCronStatusCard } from "./AdminCronStatusCard";
import { AdminDashboardHeader } from "./AdminDashboardHeader";
import { AdminDashboardKpis } from "./AdminDashboardKpis";
import { AdminDashboardSkeleton } from "./AdminDashboardSkeleton";
import { AdminVercelAnalyticsSection } from "./AdminVercelAnalyticsSection";

interface AdminDashboardViewProps {
  initialData?: AdminDashboardPayload;
}

function AdminDashboardContent() {
  const { isLoading, isRefreshing, isError, handleRefresh } =
    useAdminDashboardContext();

  return (
    <div className="space-y-6">
      <AdminDashboardHeader />

      {isError && (
        <div
          role="alert"
          className="bg-rose-50/80 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-rose-800 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Không thể làm mới dữ liệu tổng quan hệ thống.</span>
          </div>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin")}
            />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {isLoading ? (
        <AdminDashboardSkeleton />
      ) : (
        <div
          className={cn(
            "space-y-6 transition-opacity duration-200",
            isRefreshing && "opacity-75"
          )}
        >
          {/* 1. 4 thẻ trạng thái nhanh */}
          <AdminDashboardKpis />

          {/* 2. Vercel Web Analytics & Speed Insights */}
          <AdminVercelAnalyticsSection />

          {/* 3. Kinh tế xu 30 ngày + Hộp cảnh báo cần kiểm tra */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            <div className="lg:col-span-2">
              <AdminCoinEconomyChart />
            </div>
            <AdminActionInboxCard />
          </div>

          {/* 4. AI chấm bài & Hoạt động đăng nhập 14 ngày */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AdminAiHealthChart />
            <AdminAuthTrafficChart />
          </div>

          {/* 5. Trạng thái từng Cronjob gần nhất */}
          <AdminCronStatusCard />
        </div>
      )}
    </div>
  );
}

export function AdminDashboardView({ initialData }: AdminDashboardViewProps) {
  return (
    <AdminDashboardProvider initialData={initialData}>
      <AdminDashboardContent />
    </AdminDashboardProvider>
  );
}
