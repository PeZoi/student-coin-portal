"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_AI_PROMPT_TEMPLATES } from "@/constants/aiPrompts";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { AiPromptTemplateFormState } from "../types";
import { SettingsSectionRow } from "./SettingsSectionRow";
import { SettingsToggleRow } from "./SettingsToggleRow";

interface AiPromptTemplateEditorProps {
  template: AiPromptTemplateFormState;
  onChange: (nextValue: AiPromptTemplateFormState) => void;
  onResetDefault: () => void;
}

function getTemperatureLabel(temp: number): string {
  if (temp <= 0.05) return "Chính xác tuyệt đối (OCR)";
  if (temp <= 0.35) return "Ổn định, ít biến động";
  if (temp <= 0.8) return "Cân bằng linh hoạt";
  return "Sáng tạo cao";
}

/**
 * Trình cấu hình & soạn thảo chi tiết cho 1 mẫu AI Prompt Template theo loại nhiệm vụ
 */
export function AiPromptTemplateEditor({
  template,
  onChange,
  onResetDefault,
}: AiPromptTemplateEditorProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const meta = DEFAULT_AI_PROMPT_TEMPLATES[template.promptCode];

  const promptMetrics = useMemo(() => {
    const charCount = template.systemPrompt.length;
    const lineCount = template.systemPrompt
      ? template.systemPrompt.split("\n").length
      : 0;
    const approxTokens = Math.ceil(charCount / 4);
    return { charCount, lineCount, approxTokens };
  }, [template.systemPrompt]);

  const jsonKeyChecks = useMemo(() => {
    return meta.requiredJsonKeys.map((key) => {
      const present =
        template.systemPrompt.includes(`"${key}"`) ||
        template.systemPrompt.includes(`'${key}'`) ||
        template.systemPrompt.includes(key);
      return { key, present };
    });
  }, [meta.requiredJsonKeys, template.systemPrompt]);

  const missingJsonKeys = useMemo(
    () => jsonKeyChecks.filter((item) => !item.present),
    [jsonKeyChecks]
  );

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(template.systemPrompt);
      setCopied(true);
      toast.success("Đã sao chép nội dung System Prompt.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Không thể sao chép vào clipboard.");
    }
  };

  return (
    <div className="px-6 py-4 divide-y divide-slate-100">
      {/* 1. Trạng thái & Thông tin định danh */}
      <SettingsSectionRow
        title="Trạng thái & Định danh mẫu"
        description="Bật/tắt mẫu riêng cho loại nhiệm vụ này. Nếu tắt, hệ thống tự động dùng mẫu mặc định an toàn."
      >
        <SettingsToggleRow
          label={`Kích hoạt mẫu "${meta.badgeLabel}"`}
          description={
            template.isActive
              ? "Đang áp dụng nội dung System Prompt tùy chỉnh từ cơ sở dữ liệu."
              : "Đang tạm tắt — hệ thống sẽ tự động dùng mẫu chuẩn mặc định."
          }
          checked={template.isActive}
          onChange={(checked) => onChange({ ...template, isActive: checked })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor={`prompt-name-${template.promptCode}`}
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Tên mẫu hiển thị
            </label>
            <input
              id={`prompt-name-${template.promptCode}`}
              type="text"
              maxLength={100}
              value={template.templateName}
              onChange={(e) =>
                onChange({ ...template, templateName: e.target.value })
              }
              placeholder={meta.templateName}
              className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mã cơ chế
            </span>
            <div className="h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
              <code className="text-xs font-mono font-bold text-[#0A62D6]">
                {template.promptCode}
              </code>
              {template.updatedAt ? (
                <span className="text-[11px] text-slate-400 truncate">
                  Lưu: {formatDate(template.updatedAt, "dd/MM HH:mm")}
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">Chưa lưu DB</span>
              )}
            </div>
          </div>
        </div>
      </SettingsSectionRow>

      {/* 2. Tham số sinh văn bản */}
      <SettingsSectionRow
        title="Tham số phản hồi AI"
        description="Cân chỉnh độ dài tối đa câu trả lời và độ ổn định JSON theo từng loại bài tập."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor={`prompt-tokens-${template.promptCode}`}
                className="text-xs font-semibold text-slate-700"
              >
                Giới hạn Max Tokens
              </label>
              <span className="text-[11px] font-medium text-slate-400">
                Gợi ý: {meta.recommendedMaxTokens}
              </span>
            </div>
            <div className="relative">
              <input
                id={`prompt-tokens-${template.promptCode}`}
                type="number"
                min={100}
                max={8192}
                step={50}
                value={template.maxTokens}
                onChange={(e) =>
                  onChange({
                    ...template,
                    maxTokens: Math.max(
                      100,
                      Math.min(8192, Number(e.target.value) || meta.maxTokens)
                    ),
                  })
                }
                className="w-full h-10 pl-3.5 pr-16 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400 pointer-events-none">
                tokens
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor={`prompt-temp-${template.promptCode}`}
                className="text-xs font-semibold text-slate-700"
              >
                Temperature
              </label>
              <span className="text-[11px] font-medium text-slate-400">
                Gợi ý: {meta.recommendedTemperature.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                id={`prompt-temp-${template.promptCode}`}
                type="number"
                min={0}
                max={2}
                step={0.05}
                value={template.temperature}
                onChange={(e) => {
                  const num = Number(e.target.value);
                  onChange({
                    ...template,
                    temperature: Number.isFinite(num)
                      ? Math.max(0, Math.min(2, Math.round(num * 100) / 100))
                      : 0,
                  });
                }}
                className="w-24 h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  aria-label="Thanh trượt Temperature"
                  value={template.temperature}
                  onChange={(e) =>
                    onChange({
                      ...template,
                      temperature: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#0A62D6] cursor-pointer"
                />
                <p className="text-[11px] text-slate-500 truncate">
                  {getTemperatureLabel(template.temperature)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </SettingsSectionRow>

      {/* 3. Trình soạn thảo System Prompt (Full-width) */}
      <div className="py-5 last:pb-1 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              Nội dung System Prompt
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Chỉ thị cốt lõi hướng dẫn AI đọc ảnh, phân tích lỗi và trả về JSON đúng cấu trúc hệ thống.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-600 tabular-nums">
              {promptMetrics.charCount.toLocaleString("vi-VN")} ký tự ·{" "}
              {promptMetrics.lineCount} dòng · ~{promptMetrics.approxTokens}{" "}
              tokens
            </span>

            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>{copied ? "Đã chép" : "Sao chép"}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              {isExpanded ? (
                <Minimize2 className="w-3.5 h-3.5 text-slate-500" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>{isExpanded ? "Thu gọn" : "Mở rộng"}</span>
            </button>

            <button
              type="button"
              onClick={onResetDefault}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-xs font-bold text-amber-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi phục mẫu chuẩn</span>
            </button>
          </div>
        </div>

        <textarea
          id={`system-prompt-editor-${template.promptCode}`}
          spellCheck={false}
          value={template.systemPrompt}
          onChange={(e) =>
            onChange({ ...template, systemPrompt: e.target.value })
          }
          placeholder="Nhập nội dung System Prompt chuẩn JSON..."
          className={cn(
            "w-full p-4 rounded-xl bg-slate-950 text-slate-100 border border-slate-800 font-mono text-xs sm:text-[13px] leading-relaxed placeholder:text-slate-500 focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/25 transition-all resize-y",
            isExpanded ? "min-h-[540px]" : "min-h-[340px]"
          )}
        />

        {/* Bộ kiểm tra Khóa JSON bắt buộc (Schema Guard) */}
        <div
          className={cn(
            "p-3.5 rounded-xl border space-y-2.5 transition-colors",
            missingJsonKeys.length > 0
              ? "bg-amber-50/70 border-amber-200"
              : "bg-emerald-50/50 border-emerald-200/80"
          )}
        >
          <div className="flex items-start gap-2">
            {missingJsonKeys.length > 0 ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-xs font-bold",
                  missingJsonKeys.length > 0
                    ? "text-amber-900"
                    : "text-emerald-900"
                )}
              >
                {missingJsonKeys.length > 0
                  ? `Cảnh báo: Thiếu ${missingJsonKeys.length} khóa JSON cốt lõi trong System Prompt`
                  : "Đầy đủ toàn bộ khóa JSON đầu ra bắt buộc"}
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Hệ thống cần các khóa sau trong JSON AI trả về để tự động bóc tách điểm, lỗi sai và xu thưởng:
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {jsonKeyChecks.map(({ key, present }) => (
              <span
                key={key}
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold border",
                  present
                    ? "bg-white text-emerald-700 border-emerald-200"
                    : "bg-amber-100 text-amber-900 border-amber-300"
                )}
              >
                {present ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                )}
                <span>{key}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Ghi chú luồng ghép Prompt runtime */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#EAF2FF]/55 border border-blue-100 text-xs text-slate-600">
          <Info className="w-4 h-4 text-[#0A62D6] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold text-[#0F172A] inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#0A62D6]" />
              Thứ tự ghép Prompt khi chấm bài thật:
            </span>{" "}
            <span className="font-semibold text-[#0A62D6]">
              System Prompt (mẫu này)
            </span>{" "}
            → Giọng văn nhận xét chung → Đề bài &amp; Tiêu chí lỗi giáo viên chọn → Lời dặn riêng của bài tập (<code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-blue-100">custom_ai_prompt</code>).
          </div>
        </div>
      </div>
    </div>
  );
}
