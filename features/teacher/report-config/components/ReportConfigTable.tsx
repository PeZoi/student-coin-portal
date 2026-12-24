"use client";

import { memo } from "react";
import {
  AlertCircle,
  Clock,
  Copy,
  Mail,
  Pencil,
  RotateCcw,
  Search,
  Send,
  Trash2,
} from "lucide-react";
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
import {
  ReportSectionFilter,
  ReportStatusFilter,
} from "../hooks/useReportConfigFilters";
import { ReportClassOption, ReportRecipientRule } from "../types";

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

interface ReportConfigRowProps {
  rule: ReportRecipientRule;
  classMap: Map<string, ReportClassOption>;
  isToggling: boolean;
  onToggleEnabled: (id: string) => void;
  onTest: (rule: ReportRecipientRule) => void;
  onDuplicate: (rule: ReportRecipientRule) => void;
  onEdit: (rule: ReportRecipientRule) => void;
  onDelete: (rule: ReportRecipientRule) => void;
}

const ReportConfigRow = memo(function ReportConfigRow({
  rule,
  classMap,
  isToggling,
  onToggleEnabled,
  onTest,
  onDuplicate,
  onEdit,
  onDelete,
}: ReportConfigRowProps) {
  const freqMeta = REPORT_FREQUENCY_META[rule.frequency];
  const visibleEmails = rule.emails.slice(0, MAX_VISIBLE_BADGES);
  const hiddenEmails = rule.emails.slice(MAX_VISIBLE_BADGES);

  const resolvedClassNames = rule.classIds
    .map((id) => classMap.get(id)?.class_name)
    .filter((name): name is string => Boolean(name));
  const visibleClasses = resolvedClassNames.slice(0, MAX_VISIBLE_BADGES);
  const hiddenClasses = resolvedClassNames.slice(MAX_VISIBLE_BADGES);

  const secMeta = REPORT_CONTENT_SECTIONS.find((s) => s.id === rule.section);

  return (
    <TableRow className={cn(!rule.enabled && "opacity-75")}>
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
      </TableCell>

      {/* 5. Bật / Tắt */}
      <TableCell align="center">
        <button
          type="button"
          role="switch"
          aria-label={`Bật hoặc tắt lịch gửi báo cáo ${rule.reportName}`}
          aria-checked={rule.enabled}
          disabled={isToggling}
          onClick={() => onToggleEnabled(rule.id)}
          title={rule.enabled ? "Nhấn để tạm tắt" : "Nhấn để bật tự động"}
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
            onClick={() => onTest(rule)}
            title="Xem trước & Gửi thử (Test) báo cáo"
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Test</span>
          </button>
          <button
            type="button"
            onClick={() => onDuplicate(rule)}
            title="Nhân bản cấu hình này"
            aria-label={`Nhân bản ${rule.reportName}`}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0A62D6] transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(rule)}
            title="Chỉnh sửa cấu hình"
            aria-label={`Chỉnh sửa ${rule.reportName}`}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(rule)}
            title="Xóa cấu hình"
            aria-label={`Xóa ${rule.reportName}`}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </TableCell>
    </TableRow>
  );
});

/**
 * Thẻ Cấu hình Báo cáo tối ưu cho Mobile (< md)
 */
const ReportConfigMobileCard = memo(function ReportConfigMobileCard({
  rule,
  classMap,
  isToggling,
  onToggleEnabled,
  onTest,
  onDuplicate,
  onEdit,
  onDelete,
}: ReportConfigRowProps) {
  const freqMeta = REPORT_FREQUENCY_META[rule.frequency];
  const resolvedClassNames = rule.classIds
    .map((id) => classMap.get(id)?.class_name)
    .filter((name): name is string => Boolean(name));
  const secMeta = REPORT_CONTENT_SECTIONS.find((s) => s.id === rule.section);

  return (
    <div className={cn("p-4 bg-white space-y-3", !rule.enabled && "opacity-75")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-bold text-[#0F172A] text-sm leading-snug">
            {rule.reportName}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold",
                freqMeta.badgeClass
              )}
            >
              {freqMeta.label}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 tabular-nums">
              <Clock className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{describeReportSchedule(rule)}</span>
            </span>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-label={`Bật hoặc tắt lịch gửi báo cáo ${rule.reportName}`}
          aria-checked={rule.enabled}
          disabled={isToggling}
          onClick={() => onToggleEnabled(rule.id)}
          className={cn(
            "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 disabled:opacity-60",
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
      </div>

      {/* Email & Lớp */}
      <div className="space-y-2 text-xs">
        <div className="flex flex-wrap gap-1">
          {rule.emails.slice(0, 2).map((em) => (
            <span
              key={em}
              className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50/90 text-[#0A62D6] border border-blue-200/70 text-[11px] font-semibold break-all"
            >
              {em}
            </span>
          ))}
          {rule.emails.length > 2 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold">
              +{rule.emails.length - 2} email
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500">
            {secMeta?.label ?? rule.section}
          </span>
          <span className="text-slate-300">·</span>
          {resolvedClassNames.slice(0, 3).map((name) => (
            <span
              key={name}
              className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200/80 text-[11px] font-semibold"
            >
              {name}
            </span>
          ))}
          {resolvedClassNames.length > 3 && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#EAF2FF] text-[#0A62D6] text-[11px] font-bold">
              +{resolvedClassNames.length - 3}
            </span>
          )}
        </div>

        {rule.lastSentAt && (
          <div className="text-[11px] text-emerald-600 font-medium tabular-nums">
            Gửi gần nhất: {formatDateTime(rule.lastSentAt)}
          </div>
        )}
        {rule.lastError && (
          <div className="flex items-start gap-1 text-[11px] text-rose-600 font-medium">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span className="line-clamp-2">{rule.lastError}</span>
          </div>
        )}
      </div>

      {/* Hành động */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onTest(rule)}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors cursor-pointer flex-1"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Gửi thử (Test)</span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onDuplicate(rule)}
            aria-label={`Nhân bản ${rule.reportName}`}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0A62D6] transition-colors cursor-pointer"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(rule)}
            aria-label={`Chỉnh sửa ${rule.reportName}`}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(rule)}
            aria-label={`Xóa ${rule.reportName}`}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
});

export function ReportConfigTable() {
  const {
    rules,
    paginatedRules,
    classMap,
    searchQuery,
    setSearchQuery,
    sectionFilter,
    setSectionFilter,
    statusFilter,
    setStatusFilter,
    hasActiveFilters,
    resetFilters,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    togglingRuleId,
    handleToggleRuleEnabled,
    handleOpenTestRule,
    handleDuplicateRule,
    handleOpenEdit,
    setDeletingRule,
    handleOpenCreate,
  } = useReportConfigContext();

  return (
    <div>
      {/* Thanh tìm kiếm & lọc */}
      {rules.length > 0 && (
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2.5 bg-slate-50/40">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên báo cáo hoặc email nhận..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#0A62D6]"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <select
              value={sectionFilter}
              onChange={(e) =>
                setSectionFilter(e.target.value as ReportSectionFilter)
              }
              aria-label="Lọc theo loại nội dung báo cáo"
              className="w-full sm:w-auto h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#0A62D6] cursor-pointer"
            >
              <option value="all">Tất cả nội dung</option>
              {REPORT_CONTENT_SECTIONS.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as ReportStatusFilter)
              }
              aria-label="Lọc theo trạng thái bật/tắt"
              className="w-full sm:w-auto h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#0A62D6] cursor-pointer"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="enabled">Đang bật</option>
              <option value="disabled">Đang tạm tắt</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Xóa lọc</span>
              </button>
            )}
          </div>
        </div>
      )}

      {paginatedRules.length === 0 ? (
        <div className="py-14 px-4 text-center flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
            <Mail className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-[#0F172A]">
            {hasActiveFilters
              ? "Không tìm thấy cấu hình báo cáo phù hợp"
              : "Chưa có cấu hình báo cáo nào"}
          </p>
          <p className="text-xs text-[#64748B] mt-1 max-w-md">
            {hasActiveFilters
              ? "Hãy thử thay đổi từ khóa tìm kiếm hoặc xóa bộ lọc để xem toàn bộ danh sách."
              : "Tạo cấu hình báo cáo mới, chọn danh sách lớp học và các email nhận để hệ thống tự động tổng hợp gửi theo lịch."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 h-9 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="mt-4 h-9 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-bold transition-colors cursor-pointer"
            >
              + Tạo cấu hình báo cáo
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Cards (< md) */}
          <div className="md:hidden divide-y divide-slate-100">
            {paginatedRules.map((rule) => (
              <ReportConfigMobileCard
                key={rule.id}
                rule={rule}
                classMap={classMap}
                isToggling={togglingRuleId === rule.id}
                onToggleEnabled={handleToggleRuleEnabled}
                onTest={handleOpenTestRule}
                onDuplicate={handleDuplicateRule}
                onEdit={handleOpenEdit}
                onDelete={setDeletingRule}
              />
            ))}
          </div>

          {/* Desktop Table (>= md — giữ nguyên 100%) */}
          <div className="hidden md:block">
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
                {paginatedRules.map((rule) => (
                  <ReportConfigRow
                    key={rule.id}
                    rule={rule}
                    classMap={classMap}
                    isToggling={togglingRuleId === rule.id}
                    onToggleEnabled={handleToggleRuleEnabled}
                    onTest={handleOpenTestRule}
                    onDuplicate={handleDuplicateRule}
                    onEdit={handleOpenEdit}
                    onDelete={setDeletingRule}
                  />
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            itemLabel="cấu hình"
          />
        </>
      )}
    </div>
  );
}
