"use client";

import { Clock, Mail, Pencil, Send, Trash2 } from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import {
  describeReportSchedule,
  REPORT_CONTENT_SECTIONS,
  REPORT_FREQUENCY_META,
} from "../constants";
import { useReportConfigContext } from "../contexts/ReportConfigContext";

export function ReportConfigTable() {
  const {
    paginatedRules,
    classMap,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    handleToggleRuleEnabled,
    handleOpenTestRule,
    handleOpenEdit,
    setDeletingRule,
    handleOpenCreate,
  } = useReportConfigContext();

  if (paginatedRules.length === 0) {
    return (
      <div className="py-14 px-4 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
          <Mail className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold text-[#0F172A]">
          Chưa có cấu hình email báo cáo nào khớp bộ lọc
        </p>
        <p className="text-xs text-[#64748B] mt-1 max-w-md">
          Thêm email người nhận và chọn các lớp học để hệ thống tự động tổng hợp báo cáo gửi theo lịch.
        </p>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="mt-4 h-9 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-bold transition-colors cursor-pointer"
        >
          + Thêm email nhận báo cáo
        </button>
      </div>
    );
  }

  return (
    <div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Người nhận &amp; Email</TableHead>
            <TableHead>Các lớp nhận báo cáo</TableHead>
            <TableHead>Lịch gửi tự động</TableHead>
            <TableHead>Nội dung báo cáo</TableHead>
            <TableHead align="center">Bật / Tắt</TableHead>
            <TableHead align="right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedRules.map((rule) => {
            const freqMeta = REPORT_FREQUENCY_META[rule.frequency];
            const resolvedClassNames = rule.classIds
              .map((id) => classMap.get(id)?.class_name)
              .filter((name): name is string => Boolean(name));
            const visibleClasses = resolvedClassNames.slice(0, 3);
            const remainingClassesCount =
              resolvedClassNames.length - visibleClasses.length;

            return (
              <TableRow
                key={rule.id}
                className={cn(!rule.enabled && "opacity-75")}
              >
                {/* 1. Người nhận & Email */}
                <TableCell className="max-w-xs">
                  <div className="space-y-0.5">
                    <div className="font-bold text-[#0F172A] text-sm">
                      {rule.recipientName || "Chưa đặt tên người nhận"}
                    </div>
                    <div className="text-xs font-semibold text-[#0A62D6]">
                      {rule.email}
                    </div>
                    {rule.note && (
                      <p className="text-[11px] text-slate-400 line-clamp-1">
                        {rule.note}
                      </p>
                    )}
                  </div>
                </TableCell>

                {/* 2. Các lớp đăng ký nhận báo cáo */}
                <TableCell className="max-w-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {visibleClasses.map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80 text-[11px] font-semibold"
                      >
                        {name}
                      </span>
                    ))}
                    {remainingClassesCount > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[#EAF2FF] text-[#0A62D6] border border-blue-200 text-[11px] font-bold">
                        +{remainingClassesCount} lớp khác
                      </span>
                    )}
                    {resolvedClassNames.length === 0 && (
                      <span className="text-[11px] text-rose-600 font-medium">
                        Chưa chọn lớp
                      </span>
                    )}
                  </div>
                </TableCell>

                {/* 3. Lịch gửi tự động */}
                <TableCell className="whitespace-nowrap">
                  <div className="space-y-1">
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold",
                        freqMeta.badgeClass
                      )}
                    >
                      {freqMeta.label}
                    </span>
                    <div className="flex items-center gap-1 text-xs font-semibold text-slate-700 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{describeReportSchedule(rule)}</span>
                    </div>
                    {rule.lastSentAt && (
                      <div className="text-[11px] text-emerald-600 font-medium tabular-nums">
                        Test gần nhất: {formatDateTime(rule.lastSentAt)}
                      </div>
                    )}
                  </div>
                </TableCell>

                {/* 4. Nội dung báo cáo */}
                <TableCell>
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-[#0F172A] tabular-nums">
                      {rule.sections.length}/{REPORT_CONTENT_SECTIONS.length} mục dữ liệu
                    </span>
                    <p className="text-[11px] text-slate-500 max-w-[210px] truncate">
                      {rule.sections
                        .map(
                          (secId) =>
                            REPORT_CONTENT_SECTIONS.find((s) => s.id === secId)
                              ?.label
                        )
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                </TableCell>

                {/* 5. Bật / Tắt */}
                <TableCell align="center">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    onClick={() => handleToggleRuleEnabled(rule.id)}
                    title={
                      rule.enabled ? "Nhấn để tạm tắt" : "Nhấn để bật tự động"
                    }
                    className={cn(
                      "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                      rule.enabled ? "bg-[#0A62D6]" : "bg-slate-300"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform",
                        rule.enabled ? "translate-x-5.5" : "translate-x-1"
                      )}
                    />
                  </button>
                </TableCell>

                {/* 6. Thao tác */}
                <TableCell align="right" className="whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenTestRule(rule)}
                      title="Xem trước & Gửi thử (Test) email báo cáo"
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Test</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(rule)}
                      title="Chỉnh sửa cấu hình"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingRule(rule)}
                      title="Xóa cấu hình"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        itemLabel="cấu hình"
      />
    </div>
  );
}
