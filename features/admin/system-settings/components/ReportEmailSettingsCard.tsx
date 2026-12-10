"use client";

import { useState } from "react";
import Image from "next/image";
import {
  FileSpreadsheet,
  FileText,
  Gift,
  Globe,
  Mail,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PORTAL_BASE_URL,
  DEFAULT_REPORT_EMAIL_SETTINGS,
  REPORT_TEMPLATE_META,
} from "../constants";
import { useSystemSettingsContext } from "../contexts/SystemSettingsContext";
import { buildSampleExcelFileName } from "../services/reportTemplatePreviewService";
import { ReportEmailTemplateConfig, ReportTemplateKey } from "../types";
import { ReportTemplatePreviewCard } from "./ReportTemplatePreviewCard";
import { SettingsSectionRow } from "./SettingsSectionRow";
import { SettingsToggleRow } from "./SettingsToggleRow";

const TEMPLATE_KEYS: ReportTemplateKey[] = ["submissions", "rewards"];

const TEMPLATE_VARIABLES = [
  { token: "{{brandName}}", label: "Tên hệ thống" },
  { token: "{{reportName}}", label: "Tên báo cáo" },
  { token: "{{date}}", label: "Ngày gửi" },
  { token: "{{classCount}}", label: "Số lớp" },
];

/**
 * Panel Cài đặt Email & Mẫu báo cáo tự động (HTML có Logo/Table/Link chi tiết + File Excel .xlsx)
 */
export function ReportEmailSettingsCard() {
  const { formState, updateSection } = useSystemSettingsContext();
  const [activeTemplate, setActiveTemplate] =
    useState<ReportTemplateKey>("submissions");

  const value = formState.reportEmail;
  const currentTpl = value.templates[activeTemplate];

  const updateReportEmail = (
    patch: Partial<typeof value>
  ) => {
    updateSection("reportEmail", {
      ...value,
      ...patch,
    });
  };

  const updateCurrentTemplate = (
    patch: Partial<ReportEmailTemplateConfig>
  ) => {
    updateSection("reportEmail", {
      ...value,
      templates: {
        ...value.templates,
        [activeTemplate]: {
          ...currentTpl,
          ...patch,
        },
      },
    });
  };

  const handleResetActiveTemplate = () => {
    const defaultTpl = DEFAULT_REPORT_EMAIL_SETTINGS.templates[activeTemplate];
    updateCurrentTemplate(defaultTpl);
    toast.info(
      `Đã khôi phục mẫu chuẩn cho "${REPORT_TEMPLATE_META[activeTemplate].label}". Bấm Lưu cài đặt để áp dụng.`
    );
  };

  const previewLogoSrc =
    value.logoUrl.trim() || DEFAULT_REPORT_EMAIL_SETTINGS.logoUrl;

  return (
    <div className="space-y-6">
      {/* Card 1: Thông tin nhận diện thương hiệu & đường dẫn gốc */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] border border-blue-200/70 flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              Email &amp; Mẫu báo cáo tự động
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Cấu hình nhận diện đầu email (Logo, tên hệ thống), đường dẫn chi tiết và định dạng bảng HTML / tệp Excel đính kèm.
            </p>
          </div>
        </div>

        <div className="px-6 py-4 divide-y divide-slate-100">
          <SettingsSectionRow
            title="Nhận diện thương hiệu & Logo"
            description="Logo và tên đơn vị hiển thị ở phần đầu của mọi email báo cáo HTML và tiêu đề tệp Excel."
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tên hệ thống / Đơn vị
                </label>
                <input
                  type="text"
                  value={value.brandName}
                  onChange={(e) =>
                    updateReportEmail({ brandName: e.target.value })
                  }
                  placeholder={DEFAULT_REPORT_EMAIL_SETTINGS.brandName}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Đường dẫn Logo (URL hoặc /logo.webp)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={value.logoUrl}
                    onChange={(e) =>
                      updateReportEmail({ logoUrl: e.target.value })
                    }
                    placeholder={DEFAULT_REPORT_EMAIL_SETTINGS.logoUrl}
                    className="flex-1 h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
                  />
                  <div className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                    <Image
                      src={previewLogoSrc}
                      alt="Logo xem trước"
                      width={32}
                      height={32}
                      unoptimized
                      style={{ height: "auto" }}
                      className="w-8 object-contain"
                    />
                  </div>
                </div>
              </div>
            </div>
          </SettingsSectionRow>

          <SettingsSectionRow
            title="Đường dẫn gốc hệ thống"
            description="Dùng để tạo nút và đường link xem chi tiết trực tiếp trong email gửi giáo viên."
          >
            <div className="relative">
              <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                value={value.portalBaseUrl}
                onChange={(e) =>
                  updateReportEmail({ portalBaseUrl: e.target.value })
                }
                placeholder={DEFAULT_PORTAL_BASE_URL}
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
              />
            </div>
          </SettingsSectionRow>
        </div>
      </section>

      {/* Card 2: Cấu hình từng mẫu báo cáo */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none]">
            {TEMPLATE_KEYS.map((key) => {
              const meta = REPORT_TEMPLATE_META[key];
              const isActive = activeTemplate === key;
              const Icon = key === "submissions" ? FileText : Gift;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTemplate(key)}
                  className={cn(
                    "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0",
                    isActive
                      ? "bg-[#EAF2FF] text-[#0A62D6] border-blue-200 shadow-2xs"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleResetActiveTemplate}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục mẫu chuẩn</span>
          </button>
        </div>

        <div className="px-6 py-4 divide-y divide-slate-100">
          <SettingsSectionRow
            title="Tiêu đề Email & Nội dung mở đầu"
            description="Hỗ trợ chèn biến động để tiêu đề và lời chào tự động cập nhật theo ngày gửi."
          >
            <div className="space-y-3">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="text-xs font-semibold text-slate-600">
                    Tiêu đề Email (Subject)
                  </label>
                  <div className="flex flex-wrap items-center gap-1">
                    {TEMPLATE_VARIABLES.map((v) => (
                      <button
                        key={v.token}
                        type="button"
                        onClick={() =>
                          updateCurrentTemplate({
                            subjectTemplate: `${currentTpl.subjectTemplate} ${v.token}`.trim(),
                          })
                        }
                        title={`Chèn biến ${v.label}`}
                        className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-[#EAF2FF] hover:text-[#0A62D6] text-[10px] font-mono font-semibold text-slate-600 transition-colors cursor-pointer"
                      >
                        {v.token}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  value={currentTpl.subjectTemplate}
                  onChange={(e) =>
                    updateCurrentTemplate({ subjectTemplate: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tiêu đề nổi bật trong khung Email
                </label>
                <input
                  type="text"
                  value={currentTpl.heading}
                  onChange={(e) =>
                    updateCurrentTemplate({ heading: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Lời mở đầu gửi giáo viên
                </label>
                <textarea
                  rows={2}
                  value={currentTpl.introText}
                  onChange={(e) =>
                    updateCurrentTemplate({ introText: e.target.value })
                  }
                  className="w-full p-3 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 resize-y"
                />
              </div>
            </div>
          </SettingsSectionRow>

          <SettingsSectionRow
            title="Nút & Đường dẫn chi tiết"
            description="Nút bấm trong email giúp giáo viên truy cập thẳng tới màn hình xử lý tương ứng."
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Chữ trên nút xem chi tiết
                </label>
                <input
                  type="text"
                  value={currentTpl.ctaLabel}
                  onChange={(e) =>
                    updateCurrentTemplate({ ctaLabel: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Đường dẫn trang chi tiết
                </label>
                <input
                  type="text"
                  value={currentTpl.detailPath}
                  onChange={(e) =>
                    updateCurrentTemplate({ detailPath: e.target.value })
                  }
                  placeholder={REPORT_TEMPLATE_META[activeTemplate].defaultPath}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-mono font-medium text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
                />
              </div>
            </div>
          </SettingsSectionRow>

          <SettingsSectionRow
            title="Đính kèm tệp Excel (.xlsx)"
            description="Ngoài bảng tổng hợp trực tiếp trong email HTML, hệ thống có thể xuất kèm tệp Excel chi tiết."
          >
            <div className="space-y-3">
              <SettingsToggleRow
                label="Tự động đính kèm tệp Excel (.xlsx)"
                description="Tệp Excel được định dạng sẵn bảng biểu, tổng cộng và đường dẫn truy cập để giáo viên lưu trữ hoặc lọc dữ liệu."
                checked={currentTpl.attachExcel}
                onChange={(checked) =>
                  updateCurrentTemplate({ attachExcel: checked })
                }
              />

              {currentTpl.attachExcel && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tiền tố tên tệp Excel
                  </label>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="relative flex-1">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={currentTpl.excelFileNamePrefix}
                        onChange={(e) =>
                          updateCurrentTemplate({
                            excelFileNamePrefix: e.target.value,
                          })
                        }
                        className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm font-mono text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg whitespace-nowrap">
                      Tên tệp: {buildSampleExcelFileName(currentTpl.excelFileNamePrefix)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </SettingsSectionRow>

          <SettingsSectionRow
            title="Ghi chú chân trang Email"
            description="Dòng chú thích nhỏ hiển thị ở cuối email."
          >
            <textarea
              rows={2}
              value={currentTpl.footerNote}
              onChange={(e) =>
                updateCurrentTemplate({ footerNote: e.target.value })
              }
              className="w-full p-3 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 resize-y"
            />
          </SettingsSectionRow>
        </div>
      </section>

      {/* Card 3: Xem trước trực tiếp Email HTML & File Excel mẫu */}
      <ReportTemplatePreviewCard
        settings={value}
        activeTemplate={activeTemplate}
        graceDays={formState.submissionArchive.lateSubmissionGraceDays}
      />
    </div>
  );
}
