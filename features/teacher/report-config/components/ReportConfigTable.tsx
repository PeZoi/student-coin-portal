"use client";

import { AlertCircle, Clock, Mail, Pencil, Send, Trash2 } from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { Tooltip } from "@/components/ui/tooltip";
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

const MAX_VISIBLE_BADGES = 3;

interface OverflowBadgeTooltipProps {
  items: string[];
  unitLabel: string;
  badgeClassName: string;
}

function OverflowBadgeTooltip({
  items,
  unitLabel,
  badgeClassName,
}: OverflowBadgeTooltipProps) {
  if (items.length === 0) return null;

  return (
    <Tooltip
      side="top"
      className="p-2.5"
      content={
        <div className="space-y-1.5 text-left">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            +{items.length} {unitLabel} khác
          </div>
          <ul className="space-y-1">
            {items.map((item) => (
              <li key={item} className="text-xs font-medium text-white break-all">
                {item}
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <span className={badgeClassName}>+{items.length}</span>
    </Tooltip>
  );
}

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
    togglingRuleId,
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
          Chưa có cấu hình báo cáo nào
        </p>
        <p className="text-xs text-[#64748B] mt-1 max-w-md">
          Tạo cấu hình báo cáo mới, chọn danh sách lớp học và các email nhận để hệ thống tự động tổng hợp gửi theo lịch.
        </p>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="mt-4 h-9 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-bold transition-colors cursor-pointer"
        >
          + Tạo cấu hình báo cáo
        </button>
      </div>
    );
  }

  return (
    <div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tên báo cáo &amp; Email nhận</TableHead>
            <TableHead>Các lớp tổng hợp</TableHead>
            <TableHead>Lịch gửi tự động</TableHead>
            <TableHead>Nội dung báo cáo</TableHead>
            <TableHead align="center">Bật / Tắt</TableHead>
            <TableHead align="right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedRules.map((rule) => {
            const freqMeta = REPORT_FREQUENCY_META[rule.frequency];
            const visibleEmails = rule.emails.slice(0, MAX_VISIBLE_BADGES);
            const hiddenEmails = rule.emails.slice(MAX_VISIBLE_BADGES);

            const resolvedClassNames = rule.classIds
              .map((id) => classMap.get(id)?.class_name)
              .filter((name): name is string => Boolean(name));
            const visibleClasses = resolvedClassNames.slice(0, MAX_VISIBLE_BADGES);
            const hiddenClasses = resolvedClassNames.slice(MAX_VISIBLE_BADGES);

            return (
              <TableRow
                key={rule.id}
                className={cn(!rule.enabled && "opacity-75")}
              >
                {/* 1. Tên báo cáo & Danh sách Email nhận */}
                <TableCell className="max-w-sm">
                  <div className="space-y-1.5">
                    <div className="font-bold text-[#0F172A] text-sm">
                      {rule.reportName}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {visibleEmails.map((em) => (
                        <span
                          key={em}
                          className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50/90 text-[#0A62D6] border border-blue-200/70 text-[11px] font-semibold"
                        >
                          {em}
                        </span>
                      ))}
                      <OverflowBadgeTooltip
                        items={hiddenEmails}
                        unitLabel="email"
                        badgeClassName="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200 text-[11px] font-bold cursor-default transition-colors"
                      />
                    </div>
                  </div>
                </TableCell>

                {/* 2. Các lớp tổng hợp */}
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
                    <OverflowBadgeTooltip
                      items={hiddenClasses}
                      unitLabel="lớp"
                      badgeClassName="inline-flex items-center px-2 py-0.5 rounded-lg bg-[#EAF2FF] hover:bg-blue-100 text-[#0A62D6] border border-blue-200 text-[11px] font-bold cursor-default transition-colors"
                    />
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
                        Gửi gần nhất: {formatDateTime(rule.lastSentAt)}
                      </div>
                    )}
                    {rule.lastError && (
                      <Tooltip
                        side="top"
                        className="max-w-xs p-2.5 text-left"
                        content={
                          <div className="text-xs text-white break-words">
                            {rule.lastError}
                          </div>
                        }
                      >
                        <div className="inline-flex items-center gap-1 text-[11px] text-rose-600 font-medium cursor-help">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span>Lỗi gửi gần nhất</span>
                        </div>
                      </Tooltip>
                    )}
                  </div>
                </TableCell>

                {/* 4. Nội dung báo cáo */}
                <TableCell>
                  {(() => {
                    const secMeta = REPORT_CONTENT_SECTIONS.find(
                      (s) => s.id === rule.section
                    );
                    return (
                      <div className="space-y-0.5 max-w-[220px]">
                        <span className="text-xs font-bold text-[#0F172A]">
                          {secMeta?.label ?? rule.section}
                        </span>
                        {secMeta?.description && (
                          <p className="text-[11px] text-slate-500 truncate">
                            {secMeta.description}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </TableCell>

                {/* 5. Bật / Tắt */}
                <TableCell align="center">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    disabled={togglingRuleId === rule.id}
                    onClick={() => handleToggleRuleEnabled(rule.id)}
                    title={
                      rule.enabled ? "Nhấn để tạm tắt" : "Nhấn để bật tự động"
                    }
                    className={cn(
                      "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait",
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
                      title="Xem trước & Gửi thử (Test) báo cáo"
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
