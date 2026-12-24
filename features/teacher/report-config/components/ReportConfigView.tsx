"use client";

import { Plus } from "lucide-react";
import {
  ReportConfigProvider,
  useReportConfigContext,
} from "../contexts/ReportConfigContext";
import {
  ReportClassOption,
  ReportEmailPreviewMeta,
  ReportRecipientRule,
} from "../types";
import { DeleteReportRuleModal } from "./DeleteReportRuleModal";
import { ReportConfigKpiCards } from "./ReportConfigKpiCards";
import { ReportConfigTable } from "./ReportConfigTable";
import { ReportRuleFormModal } from "./ReportRuleFormModal";
import { ReportTestPreviewModal } from "./ReportTestPreviewModal";

interface ReportConfigViewProps {
  initialClasses: ReportClassOption[];
  initialRules: ReportRecipientRule[];
  emailPreviewMeta?: ReportEmailPreviewMeta;
}

export function ReportConfigView({
  initialClasses,
  initialRules,
  emailPreviewMeta,
}: ReportConfigViewProps) {
  return (
    <ReportConfigProvider
      initialClasses={initialClasses}
      initialRules={initialRules}
      emailPreviewMeta={emailPreviewMeta}
    >
      <ReportConfigContent />
    </ReportConfigProvider>
  );
}

function ReportConfigContent() {
  const {
    handleOpenCreate,
    isFormOpen,
    testingRule,
    deletingRule,
  } = useReportConfigContext();

  return (
    <div className="space-y-6">
      {/* 1. Header Trang */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-heading font-extrabold text-[#0F172A] tracking-tight">
            Cấu hình Báo cáo tự động
          </h1>
          <p className="hidden sm:block text-xs sm:text-sm text-[#475569] mt-0.5">
            Thiết lập tên báo cáo, danh sách email nhận, các lớp học cần tổng hợp và khung thời gian gửi định kỳ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={handleOpenCreate}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#084EB0] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo cấu hình báo cáo</span>
          </button>
        </div>
      </div>

      {/* 2. 4 Thẻ KPI Tổng quan */}
      <ReportConfigKpiCards />

      {/* 3. Bảng danh sách */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
        <ReportConfigTable />
      </div>

      {/* 4. Conditional Mounting: Chỉ mount Modal khi thực sự mở */}
      {isFormOpen && <ReportRuleFormModal />}
      {Boolean(testingRule) && <ReportTestPreviewModal />}
      {Boolean(deletingRule) && <DeleteReportRuleModal />}
    </div>
  );
}
