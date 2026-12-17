"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { DASHBOARD_TEXTS } from "../constants";
import {
  TeacherDashboardProvider,
  useTeacherDashboardContext,
} from "../contexts/TeacherDashboardContext";
import { TeacherDashboardPayload } from "../types";
import { CoinBreakdownWidget } from "./CoinBreakdownWidget";
import { PendingRewardsWidget } from "./PendingRewardsWidget";
import { RecentSubmissionsQueue } from "./RecentSubmissionsQueue";
import { StudentsAttentionWidget } from "./StudentsAttentionWidget";
import { TeacherDashboardHeader } from "./TeacherDashboardHeader";
import { TeacherDashboardKpis } from "./TeacherDashboardKpis";
import {
  DashboardBodySkeleton,
  DashboardKpisSkeleton,
} from "./TeacherDashboardSkeleton";
import { TopStudentsMonthlyCard } from "./TopStudentsMonthlyCard";

export interface TeacherDashboardViewProps {
  initialData?: TeacherDashboardPayload;
  initialClassId?: string;
  initialHasError?: boolean;
}

function TeacherDashboardErrorBanner() {
  const { isRefreshing, handleRefresh } = useTeacherDashboardContext();

  return (
    <div
      role="alert"
      className="bg-rose-50/80 border border-rose-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
          <AlertCircle className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-rose-900">
            {DASHBOARD_TEXTS.LOAD_ERROR_TITLE}
          </h2>
          <p className="text-xs text-rose-700 mt-0.5">
            {DASHBOARD_TEXTS.LOAD_ERROR_DESCRIPTION}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void handleRefresh()}
        disabled={isRefreshing}
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors shrink-0 cursor-pointer disabled:opacity-60"
      >
        <RefreshCw className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin")} />
        <span>{isRefreshing ? "Đang tải lại..." : "Thử lại"}</span>
      </button>
    </div>
  );
}

function TeacherDashboardContent() {
  const { isLoading, isRefreshing, isError, kpis } =
    useTeacherDashboardContext();
  const hasPendingRewards = kpis.pending_rewards_count > 0;

  return (
    <div className="space-y-6">
      {/* 1. PAGE TITLE & QUICK ACTIONS */}
      <TeacherDashboardHeader />

      {isError && <TeacherDashboardErrorBanner />}

      {isLoading ? (
        <>
          <DashboardKpisSkeleton />
          <DashboardBodySkeleton />
        </>
      ) : (
        <div
          className={cn(
            "space-y-6 transition-opacity duration-200",
            isRefreshing && "opacity-70"
          )}
        >
          {/* 2. STATS KPI CARDS */}
          <TeacherDashboardKpis />

          {/* 3. MAIN BENTO GRID (2 CỘT CÂN ĐỐI) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Cột trái (2 cols): Hàng đợi duyệt bài nộp & Học sinh cần nhắc nhở */}
            <div className="lg:col-span-2 space-y-6">
              <RecentSubmissionsQueue />
              <StudentsAttentionWidget />
            </div>

            {/* Cột phải (1 col): Ưu tiên Quà chờ duyệt lên đầu khi có yêu cầu cần xử lý */}
            <div className="space-y-6">
              {hasPendingRewards && <PendingRewardsWidget />}
              <CoinBreakdownWidget />
              <TopStudentsMonthlyCard />
              {!hasPendingRewards && <PendingRewardsWidget />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * ==============================================================================
 * TEACHER DASHBOARD VIEW (BÀN LÀM VIỆC GIÁO VIÊN & QUẢN TRỊ)
 * - Áp dụng Feature Context Pattern (Quy tắc 10 AGENTS.md): 0 dòng Prop Drilling
 * - Nhận initialData từ Server Component để render tức thì 0ms
 * - Chuyển lớp mượt mà với keepPreviousData + xử lý lỗi rõ ràng thay vì hiện số 0 giả mạo
 * ==============================================================================
 */
export function TeacherDashboardView({
  initialData,
  initialClassId,
  initialHasError = false,
}: TeacherDashboardViewProps) {
  return (
    <TeacherDashboardProvider
      initialData={initialData}
      initialClassId={initialClassId}
      initialHasError={initialHasError}
    >
      <TeacherDashboardContent />
    </TeacherDashboardProvider>
  );
}
