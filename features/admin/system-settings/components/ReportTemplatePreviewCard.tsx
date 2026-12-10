"use client";

import { Fragment } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useReportTemplatePreview } from "../hooks/useReportTemplatePreview";
import {
  buildClassRewardsUrl,
  buildClassSubmissionsUrl,
  buildSubmissionDetailUrl,
} from "../services/reportTemplatePreviewService";
import { ReportEmailSettingsFormState, ReportTemplateKey } from "../types";

interface ReportTemplatePreviewCardProps {
  settings: ReportEmailSettingsFormState;
  activeTemplate: ReportTemplateKey;
  graceDays: number;
}

/**
 * Khối xem trước trực tiếp (Live Preview) cho Email HTML và cấu trúc File Excel (.xlsx)
 */
export function ReportTemplatePreviewCard({
  settings,
  activeTemplate,
  graceDays,
}: ReportTemplatePreviewCardProps) {
  const {
    previewMode,
    setPreviewMode,
    copiedHtml,
    tpl,
    meta,
    submissionsSummary,
    submissionGroups,
    rewardsSummary,
    rewardGroups,
    previewSubject,
    previewHtml,
    detailUrl,
    sampleExcelName,
    handleCopyHtml,
    handleDownloadSampleExcel,
  } = useReportTemplatePreview({ settings, activeTemplate, graceDays });

  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#0F172A]">
            Xem trước mẫu: {meta.label}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            {activeTemplate === "submissions"
              ? `Dữ liệu mẫu ${submissionsSummary.totalMissions} bài tập đang hoạt động của ${submissionsSummary.totalClasses} lớp (lọc trừ bài đã lưu trữ quá ${graceDays} ngày).`
              : `Dữ liệu mẫu ${rewardsSummary.totalPendingRequests} đơn đang chờ duyệt của ${rewardsSummary.totalClasses} lớp học.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setPreviewMode("html")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                previewMode === "html"
                  ? "bg-white text-[#0A62D6] shadow-2xs"
                  : "text-slate-600 hover:text-[#0F172A]"
              )}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email HTML</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode("excel")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                previewMode === "excel"
                  ? "bg-white text-emerald-700 shadow-2xs"
                  : "text-slate-600 hover:text-[#0F172A]"
              )}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>File Excel (.xlsx)</span>
            </button>
          </div>

          {previewMode === "html" ? (
            <button
              type="button"
              onClick={handleCopyHtml}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              {copiedHtml ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedHtml ? "Đã copy" : "Copy HTML"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDownloadSampleExcel}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải thử file Excel mẫu</span>
            </button>
          )}
        </div>
      </div>

      {previewMode === "html" ? (
        <div className="p-4 sm:p-6 bg-slate-50/70 space-y-3">
          <div className="rounded-xl bg-white border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <span className="text-slate-400 font-semibold">Tiêu đề email: </span>
              <strong className="text-[#0F172A] break-words">
                {previewSubject}
              </strong>
            </div>
            {tpl.attachExcel && (
              <button
                type="button"
                onClick={handleDownloadSampleExcel}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold transition-colors cursor-pointer shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{sampleExcelName}</span>
                <Download className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-xs">
            <iframe
              title={`Xem trước email mẫu ${meta.label}`}
              srcDoc={previewHtml}
              sandbox="allow-popups allow-popups-to-escape-sandbox"
              className="w-full h-[640px] border-0 bg-[#F1F5F9]"
            />
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-6 bg-slate-50/70 space-y-4">
          <div className="rounded-xl bg-white border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#0F172A] truncate">
                  {sampleExcelName}
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                  <span>Link đính kèm trong file:</span>
                  <a
                    href={detailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0A62D6] hover:underline inline-flex items-center gap-0.5 truncate"
                  >
                    <span className="truncate">{detailUrl}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              </div>
            </div>

            <span
              className={cn(
                "px-2.5 py-1 rounded-full text-[11px] font-bold border",
                tpl.attachExcel
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100 text-slate-600 border-slate-200"
              )}
            >
              {tpl.attachExcel
                ? "Đang bật đính kèm tự động"
                : "Đang tắt đính kèm"}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            {activeTemplate === "submissions" ? (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0A62D6] text-white">
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      STT
                    </th>
                    <th className="py-2.5 px-3 text-left font-bold border-r border-blue-500/40 min-w-[260px]">
                      Lớp học / Bài tập được giao
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Hạn nộp
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Trạng thái
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Được giao
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Đã nộp
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Chờ duyệt
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Chưa nộp
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Hoàn thành
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold whitespace-nowrap">
                      Đường dẫn duyệt bài
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {submissionGroups.map((group, gIdx) => {
                    const classUrl = buildClassSubmissionsUrl(
                      settings.portalBaseUrl,
                      group.classId
                    );
                    return (
                      <Fragment key={group.className}>
                        <tr className="bg-slate-100/90 font-bold">
                          <td className="py-2.5 px-3 text-center text-[#0A62D6] tabular-nums">
                            {gIdx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-[#0A62D6] text-white text-[11px] font-bold">
                                {group.className}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-600">
                                {group.missions.length} bài tập · Sĩ số{" "}
                                {group.studentCount} HS
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-400">
                            —
                          </td>
                          <td className="py-2.5 px-3 text-center text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                            Tổng hợp lớp
                          </td>
                          <td className="py-2.5 px-3 text-center text-[#0F172A] tabular-nums">
                            {group.totalAssigned}
                          </td>
                          <td className="py-2.5 px-3 text-center text-emerald-700 tabular-nums">
                            {group.totalSubmitted}
                          </td>
                          <td className="py-2.5 px-3 text-center text-amber-600 tabular-nums">
                            {group.totalPendingReview}
                          </td>
                          <td className="py-2.5 px-3 text-center text-rose-600 tabular-nums">
                            {group.totalUnsubmitted}
                          </td>
                          <td className="py-2.5 px-3 text-center text-[#0A62D6] tabular-nums">
                            {group.completionRateLabel}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <a
                              href={classUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0A62D6] hover:underline"
                            >
                              <span>Xem lớp</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </td>
                        </tr>

                        {group.missions.map((m, mIdx) => {
                          const missionUrl = buildSubmissionDetailUrl(
                            settings.portalBaseUrl,
                            m.missionId,
                            m.classId
                          );
                          return (
                            <tr
                              key={`${group.className}-${m.missionTitle}`}
                              className="bg-white hover:bg-slate-50/70"
                            >
                              <td className="py-2.5 px-3 text-center text-slate-400 tabular-nums">
                                {gIdx + 1}.{mIdx + 1}
                              </td>
                              <td className="py-2.5 pr-3 pl-7 font-semibold text-[#0F172A]">
                                <span className="text-slate-400 mr-1.5">↳</span>
                                {m.missionTitle}
                              </td>
                              <td className="py-2.5 px-3 text-center text-slate-600 tabular-nums whitespace-nowrap">
                                {m.dueDateLabel}
                              </td>
                              <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full text-[11px] font-bold border",
                                    m.statusTone === "soon"
                                      ? "bg-amber-50 text-amber-700 border-amber-200"
                                      : m.statusTone === "grace"
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  )}
                                >
                                  {m.statusLabel}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center tabular-nums">
                                {m.assignedCount}
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold text-emerald-700 tabular-nums">
                                {m.submittedCount}
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold text-amber-600 tabular-nums">
                                {m.pendingReviewCount}
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold text-rose-600 tabular-nums">
                                {m.unsubmittedCount}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-[#0A62D6] tabular-nums">
                                {m.completionRate}%
                              </td>
                              <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                <a
                                  href={missionUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EAF2FF] hover:bg-blue-100 text-[#0A62D6] border border-blue-200 text-[11px] font-bold transition-colors"
                                >
                                  <span>Duyệt bài</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </td>
                            </tr>
                          );
                        })}
                      </Fragment>
                    );
                  })}
                  <tr className="bg-[#EAF2FF] font-bold text-[#0F172A]">
                    <td className="py-2.5 px-3 text-center" />
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      TỔNG CỘNG ({submissionsSummary.totalClasses} lớp ·{" "}
                      {submissionsSummary.totalMissions} bài tập)
                    </td>
                    <td className="py-2.5 px-3" />
                    <td className="py-2.5 px-3" />
                    <td className="py-2.5 px-3 text-center tabular-nums">
                      {submissionsSummary.totalAssigned}
                    </td>
                    <td className="py-2.5 px-3 text-center tabular-nums">
                      {submissionsSummary.totalSubmitted}
                    </td>
                    <td className="py-2.5 px-3 text-center tabular-nums">
                      {submissionsSummary.totalPendingReview}
                    </td>
                    <td className="py-2.5 px-3 text-center tabular-nums">
                      {submissionsSummary.totalUnsubmitted}
                    </td>
                    <td className="py-2.5 px-3 text-center text-[#0A62D6] tabular-nums">
                      {submissionsSummary.overallRateLabel}
                    </td>
                    <td className="py-2.5 px-3 text-center text-slate-400">
                      —
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0A62D6] text-white">
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      STT
                    </th>
                    <th className="py-2.5 px-3 text-left font-bold border-r border-blue-500/40 min-w-[230px]">
                      Lớp học / Học sinh chờ duyệt
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Hình thức
                    </th>
                    <th className="py-2.5 px-3 text-left font-bold border-r border-blue-500/40 min-w-[200px]">
                      Chi tiết phần quà
                    </th>
                    <th className="py-2.5 px-3 text-right font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Số xu
                    </th>
                    <th className="py-2.5 px-3 text-right font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Giá trị (VNĐ)
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Trạng thái
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40 whitespace-nowrap">
                      Thời gian gửi
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold whitespace-nowrap">
                      Đường dẫn duyệt đơn
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rewardGroups.map((group, gIdx) => {
                    const classRewardsUrl = buildClassRewardsUrl(
                      settings.portalBaseUrl,
                      group.classId
                    );
                    return (
                      <Fragment key={group.className}>
                        <tr className="bg-slate-100/90 font-bold">
                          <td className="py-2.5 px-3 text-center text-[#0A62D6] tabular-nums">
                            {gIdx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-[#0A62D6] text-white text-[11px] font-bold">
                                {group.className}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-600">
                                {group.totalRequests} đơn chờ duyệt
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-400">
                            —
                          </td>
                          <td className="py-2.5 px-3 text-[11px] font-semibold text-slate-500">
                            Tổng hợp lớp
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#0F172A] tabular-nums whitespace-nowrap">
                            {group.totalCoins.toLocaleString("vi-VN")}
                          </td>
                          <td className="py-2.5 px-3 text-right text-emerald-700 tabular-nums whitespace-nowrap">
                            {group.totalAmountVnd.toLocaleString("vi-VN")}đ
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-400">
                            —
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-400">
                            —
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <a
                              href={classRewardsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EAF2FF] hover:bg-blue-100 text-[#0A62D6] border border-blue-200 text-[11px] font-bold transition-colors"
                            >
                              <span>Mở đơn</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </td>
                        </tr>

                        {group.requests.map((r, rIdx) => (
                          <tr
                            key={`${group.className}-${r.studentName}-${rIdx}`}
                            className="bg-white hover:bg-slate-50/70"
                          >
                            <td className="py-2.5 px-3 text-center text-slate-400 tabular-nums">
                              {gIdx + 1}.{rIdx + 1}
                            </td>
                            <td className="py-2.5 pr-3 pl-7 font-bold text-[#0F172A] whitespace-nowrap">
                              <span className="text-slate-400 mr-1.5">↳</span>
                              {r.studentName}
                            </td>
                            <td className="py-2.5 px-3 text-center text-slate-600 whitespace-nowrap">
                              {r.choiceType}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">
                              {r.giftDetail}
                            </td>
                            <td className="py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                              {r.coins.toLocaleString("vi-VN")}
                            </td>
                            <td className="py-2.5 px-3 text-right font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                              {r.amountVnd.toLocaleString("vi-VN")}đ
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-amber-50 text-amber-700 border-amber-200">
                                {r.statusLabel}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center text-slate-500 tabular-nums whitespace-nowrap">
                              {r.requestedAt}
                            </td>
                            <td className="py-2.5 px-3 text-center text-slate-400">
                              —
                            </td>
                          </tr>
                        ))}
                      </Fragment>
                    );
                  })}
                  <tr className="bg-[#EAF2FF] font-bold text-[#0F172A]">
                    <td className="py-2.5 px-3" />
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      TỔNG CỘNG ({rewardsSummary.totalClasses} lớp ·{" "}
                      {rewardsSummary.totalPendingRequests} đơn chờ duyệt)
                    </td>
                    <td className="py-2.5 px-3" />
                    <td className="py-2.5 px-3" />
                    <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                      {rewardsSummary.totalCoins.toLocaleString("vi-VN")}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 tabular-nums whitespace-nowrap">
                      {rewardsSummary.totalAmountVnd.toLocaleString("vi-VN")}đ
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold border bg-white text-[#0A62D6] border-blue-200">
                        Chờ xử lý
                      </span>
                    </td>
                    <td className="py-2.5 px-3" />
                    <td className="py-2.5 px-3 text-center text-slate-400">
                      —
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
