"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Mail,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { REPORT_TEMPLATE_META } from "../constants";
import {
  buildReportEmailHtml,
  buildSampleExcelFileName,
  downloadSampleReportExcel,
  interpolateTemplateVars,
  resolveAbsoluteUrl,
  SAMPLE_REWARDS_ROWS,
  SAMPLE_SUBMISSIONS_ROWS,
} from "../services/reportTemplatePreviewService";
import { ReportEmailSettingsFormState, ReportTemplateKey } from "../types";

interface ReportTemplatePreviewCardProps {
  settings: ReportEmailSettingsFormState;
  activeTemplate: ReportTemplateKey;
}

type PreviewMode = "html" | "excel";

/**
 * Khối xem trước trực tiếp (Live Preview) cho Email HTML và cấu trúc File Excel (.xlsx)
 */
export function ReportTemplatePreviewCard({
  settings,
  activeTemplate,
}: ReportTemplatePreviewCardProps) {
  const [previewMode, setPreviewMode] = useState<PreviewMode>("html");
  const [copiedHtml, setCopiedHtml] = useState(false);

  const tpl = settings.templates[activeTemplate];
  const meta = REPORT_TEMPLATE_META[activeTemplate];

  const todayText = useMemo(() => formatDate(new Date(), "dd/MM/yyyy"), []);

  const previewSubject = useMemo(
    () =>
      interpolateTemplateVars(tpl.subjectTemplate, {
        brandName: settings.brandName.trim() || "Student Coin Portal",
        reportName:
          activeTemplate === "submissions"
            ? "Báo cáo tiến độ đầu tuần"
            : "Tổng hợp đổi quà Heo Đất",
        date: todayText,
        classCount: 3,
      }),
    [activeTemplate, settings.brandName, todayText, tpl.subjectTemplate]
  );

  const previewHtml = useMemo(
    () =>
      buildReportEmailHtml(settings, activeTemplate, { isLocalPreview: true }),
    [activeTemplate, settings]
  );

  const detailUrl = useMemo(
    () => resolveAbsoluteUrl(settings.portalBaseUrl, tpl.detailPath),
    [settings.portalBaseUrl, tpl.detailPath]
  );

  const sampleExcelName = useMemo(
    () => buildSampleExcelFileName(tpl.excelFileNamePrefix),
    [tpl.excelFileNamePrefix]
  );

  const handleCopyHtml = async () => {
    try {
      const exportHtml = buildReportEmailHtml(settings, activeTemplate, {
        isLocalPreview: false,
      });
      await navigator.clipboard.writeText(exportHtml);
      setCopiedHtml(true);
      toast.success("Đã sao chép mã HTML mẫu email.");
      setTimeout(() => setCopiedHtml(false), 1800);
    } catch {
      toast.error("Không thể sao chép vào bộ nhớ tạm.");
    }
  };

  const handleDownloadSampleExcel = () => {
    try {
      const fileName = downloadSampleReportExcel(settings, activeTemplate);
      toast.success(`Đã tải xuống tệp Excel mẫu "${fileName}".`);
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast.error(`Không thể tạo tệp Excel mẫu: ${err.message}`);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#0F172A]">
            Xem trước mẫu: {meta.label}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Hiển thị trực tiếp theo nội dung bạn đang cấu hình với dữ liệu mẫu 3 lớp học.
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
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40">
                      STT
                    </th>
                    <th className="py-2.5 px-3 text-left font-bold border-r border-blue-500/40">
                      Lớp học
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40">
                      Sĩ số
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40">
                      Đã nộp
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40">
                      Chờ duyệt
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40">
                      Quá hạn
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold">
                      Tỷ lệ hoàn thành
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {SAMPLE_SUBMISSIONS_ROWS.map((r, idx) => (
                    <tr
                      key={r.className}
                      className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                    >
                      <td className="py-2.5 px-3 text-center text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-[#0F172A]">
                        {r.className}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums">
                        {r.totalStudents}
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-emerald-700 tabular-nums">
                        {r.submittedCount}
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-amber-600 tabular-nums">
                        {r.pendingReviewCount}
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-rose-600 tabular-nums">
                        {r.overdueCount}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-[#0A62D6] tabular-nums">
                        {r.completionRate}%
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#EAF2FF] font-bold text-[#0F172A]">
                    <td className="py-2.5 px-3 text-center" />
                    <td className="py-2.5 px-3">TỔNG CỘNG</td>
                    <td className="py-2.5 px-3 text-center tabular-nums">62</td>
                    <td className="py-2.5 px-3 text-center tabular-nums">57</td>
                    <td className="py-2.5 px-3 text-center tabular-nums">8</td>
                    <td className="py-2.5 px-3 text-center tabular-nums">5</td>
                    <td className="py-2.5 px-3 text-center text-[#0A62D6] tabular-nums">
                      91,9%
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0A62D6] text-white">
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40">
                      STT
                    </th>
                    <th className="py-2.5 px-3 text-left font-bold border-r border-blue-500/40">
                      Học sinh
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold border-r border-blue-500/40">
                      Lớp
                    </th>
                    <th className="py-2.5 px-3 text-left font-bold border-r border-blue-500/40">
                      Chi tiết phần quà
                    </th>
                    <th className="py-2.5 px-3 text-right font-bold border-r border-blue-500/40">
                      Số xu
                    </th>
                    <th className="py-2.5 px-3 text-right font-bold border-r border-blue-500/40">
                      Giá trị (VNĐ)
                    </th>
                    <th className="py-2.5 px-3 text-center font-bold">
                      Trạng thái
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {SAMPLE_REWARDS_ROWS.map((r, idx) => (
                    <tr
                      key={`${r.studentName}-${idx}`}
                      className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                    >
                      <td className="py-2.5 px-3 text-center text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-[#0F172A] whitespace-nowrap">
                        {r.studentName}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        {r.className}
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
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[11px] font-bold border",
                            r.statusLabel === "Đã duyệt"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          )}
                        >
                          {r.statusLabel}
                        </span>
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#EAF2FF] font-bold text-[#0F172A]">
                    <td className="py-2.5 px-3" />
                    <td className="py-2.5 px-3">TỔNG CỘNG</td>
                    <td className="py-2.5 px-3" />
                    <td className="py-2.5 px-3">4 yêu cầu</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      35.000
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 tabular-nums">
                      175.000đ
                    </td>
                    <td className="py-2.5 px-3" />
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
