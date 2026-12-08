"use client";

import { Loader2, Mail, Play, Plus } from "lucide-react";
import {
  ReportConfigProvider,
  useReportConfigContext,
} from "../contexts/ReportConfigContext";
import { ReportClassOption } from "../types";
import { DeleteReportRuleModal } from "./DeleteReportRuleModal";
import { ReportConfigKpiCards } from "./ReportConfigKpiCards";
import { ReportConfigTable } from "./ReportConfigTable";
import { ReportConfigToolbar } from "./ReportConfigToolbar";
import { ReportRuleFormModal } from "./ReportRuleFormModal";
import { ReportTestPreviewModal } from "./ReportTestPreviewModal";

interface ReportConfigViewProps {
  initialClasses: ReportClassOption[];
}

export function ReportConfigView({ initialClasses }: ReportConfigViewProps) {
  return (
    <ReportConfigProvider initialClasses={initialClasses}>
      <ReportConfigContent />
    </ReportConfigProvider>
  );
}

function ReportConfigContent() {
  const { isTestingAll, handleRunTestAllEnabled, handleOpenCreate } =
    useReportConfigContext();

  return (
    <div className="space-y-6">
      {/* 1. Header Trang */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div>
            <h1 className="text-xl sm:text-2xl font-heading font-extrabold text-[#0F172A] tracking-tight">
              Cấu hình Báo cáo tự động
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              Thiết lập email nhận báo cáo theo nhiều lớp học và khung thời gian để Cronjob tự động kiểm tra, tổng hợp gửi định kỳ.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#084EB0] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm email nhận báo cáo</span>
          </button>
        </div>
      </div>

      {/* 2. 4 Thẻ KPI Tổng quan */}
      <ReportConfigKpiCards />

      {/* 3. Toolbar & Bảng danh sách */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
        <ReportConfigToolbar />
        <ReportConfigTable />
      </div>

      {/* 4. Modals */}
      <ReportRuleFormModal />
      <ReportTestPreviewModal />
      <DeleteReportRuleModal />
    </div>
  );
}
