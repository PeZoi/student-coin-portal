"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { formatDate } from "@/lib/date";
import { REPORT_TEMPLATE_META } from "../constants";
import {
  buildReportEmailHtml,
  buildSampleExcelFileName,
  downloadSampleReportExcel,
  getSamplePendingRewardClassGroups,
  getSampleRewardsSummary,
  getSampleSubmissionClassGroups,
  getSampleSubmissionsSummary,
  interpolateTemplateVars,
  resolveAbsoluteUrl,
  SAMPLE_REPORT_META,
} from "../services/reportTemplatePreviewService";
import { ReportEmailSettingsFormState, ReportTemplateKey } from "../types";

export type PreviewMode = "html" | "excel";

interface UseReportTemplatePreviewParams {
  settings: ReportEmailSettingsFormState;
  activeTemplate: ReportTemplateKey;
  graceDays: number;
}

/**
 * Micro-Hook quản lý trạng thái và dữ liệu Live Preview của mẫu Email HTML & File Excel (.xlsx)
 */
export function useReportTemplatePreview({
  settings,
  activeTemplate,
  graceDays,
}: UseReportTemplatePreviewParams) {
  const [previewMode, setPreviewMode] = useState<PreviewMode>("html");
  const [copiedHtml, setCopiedHtml] = useState(false);

  const tpl = settings.templates[activeTemplate];
  const meta = REPORT_TEMPLATE_META[activeTemplate];
  const todayText = useMemo(() => formatDate(new Date(), "dd/MM/yyyy"), []);

  const submissionsSummary = useMemo(
    () => getSampleSubmissionsSummary(),
    []
  );
  const submissionGroups = useMemo(
    () => getSampleSubmissionClassGroups(),
    []
  );
  const rewardsSummary = useMemo(() => getSampleRewardsSummary(), []);
  const rewardGroups = useMemo(() => getSamplePendingRewardClassGroups(), []);

  const previewSubject = useMemo(
    () =>
      interpolateTemplateVars(tpl.subjectTemplate, {
        brandName: settings.brandName.trim() || "Student Coin Portal",
        reportName: SAMPLE_REPORT_META[activeTemplate].sampleReportName,
        date: todayText,
        classCount:
          activeTemplate === "submissions"
            ? submissionsSummary.totalClasses
            : rewardsSummary.totalClasses,
      }),
    [
      activeTemplate,
      rewardsSummary.totalClasses,
      settings.brandName,
      submissionsSummary.totalClasses,
      todayText,
      tpl.subjectTemplate,
    ]
  );

  const previewHtml = useMemo(
    () =>
      buildReportEmailHtml(settings, activeTemplate, {
        isLocalPreview: true,
      }),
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

  const handleCopyHtml = useCallback(async () => {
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
  }, [activeTemplate, settings]);

  const handleDownloadSampleExcel = useCallback(() => {
    try {
      const fileName = downloadSampleReportExcel(
        settings,
        activeTemplate,
        graceDays
      );
      toast.success(`Đã tải xuống tệp Excel mẫu "${fileName}".`);
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast.error(`Không thể tạo tệp Excel mẫu: ${err.message}`);
    }
  }, [activeTemplate, graceDays, settings]);

  return {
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
  };
}
