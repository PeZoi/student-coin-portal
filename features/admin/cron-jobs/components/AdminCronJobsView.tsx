"use client";

import { cn } from "@/lib/utils";
import { AlertCircle, Plus, RefreshCw } from "lucide-react";
import {
  AdminCronJobsProvider,
  useAdminCronJobsContext,
} from "../contexts/AdminCronJobsContext";
import { AdminCronJobsPayload } from "../types";
import { CronJobFormModal } from "./CronJobFormModal";
import { CronJobHistoryModal } from "./CronJobHistoryModal";
import { CronJobsKpiCards } from "./CronJobsKpiCards";
import { CronJobsTable } from "./CronJobsTable";
import { CronJobsToolbar } from "./CronJobsToolbar";
import { DeleteCronJobModal } from "./DeleteCronJobModal";

interface AdminCronJobsViewProps {
  initialData?: AdminCronJobsPayload;
}

export function AdminCronJobsView({ initialData }: AdminCronJobsViewProps) {
  return (
    <AdminCronJobsProvider initialData={initialData}>
      <AdminCronJobsContent />
    </AdminCronJobsProvider>
  );
}

function AdminCronJobsContent() {
  const {
    apiErrorMessage,
    isRefreshing,
    handleManualRefresh,
    handleOpenCreate,
  } = useAdminCronJobsContext();

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div>
            <h1 className="text-xl sm:text-2xl font-heading font-extrabold text-[#0F172A] tracking-tight">
              Quản lý Cronjob tự động
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              Tạo, điều chỉnh lịch chạy, chạy thử và theo dõi lịch sử tác vụ cron-job.org trực tiếp bằng tiếng Việt.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isRefreshing}
            onClick={handleManualRefresh}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-[#E2E8F0] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 shadow-2xs"
          >
            <RefreshCw
              className={cn("w-4 h-4 text-[#0A62D6]", isRefreshing && "animate-spin")}
            />
            <span>Đồng bộ</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#084EB0] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Cronjob</span>
          </button>
        </div>
      </div>

      {/* Cảnh báo nếu chưa cấu hình CRONJOB_ORG hoặc lỗi kết nối */}
      {apiErrorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">
              Không thể kết nối tới cron-job.org API
            </div>
            <p className="mt-0.5 text-rose-700">{apiErrorMessage}</p>
          </div>
        </div>
      )}

      {/* 2. 4 Thẻ KPI Tổng quan */}
      <CronJobsKpiCards />

      {/* 3. Bảng Danh sách & Bộ lọc */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
        <CronJobsToolbar />
        <CronJobsTable />
      </div>

      {/* 4. Các Modals */}
      <CronJobFormModal />
      <CronJobHistoryModal />
      <DeleteCronJobModal />
    </div>
  );
}
