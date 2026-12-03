"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { FileCode2 } from "lucide-react";
import {
  DEFAULT_AI_PROMPT_TEMPLATES,
  ORDERED_PROMPT_MISSION_TYPES,
} from "@/constants/aiPrompts";
import {
  MISSION_SUBMISSION_TYPE_LABELS,
  MissionSubmissionType,
  MissionSubmissionTypeValue,
} from "@/constants/missions";
import { cn } from "@/lib/utils";
import { useSystemSettingsContext } from "../contexts/SystemSettingsContext";
import { AiPromptTemplateEditor } from "./AiPromptTemplateEditor";

/**
 * Card Quản lý mẫu Prompt chấm bài AI theo từng loại nhiệm vụ
 * - Đọc trực tiếp từ SystemSettingsContext (Feature Context Pattern)
 */
export function AiPromptTemplatesCard() {
  const {
    formState,
    serverSettings,
    updatePromptTemplate,
    handleResetPromptTemplate,
  } = useSystemSettingsContext();

  const [selectedCode, setSelectedCode] = useState<MissionSubmissionTypeValue>(
    MissionSubmissionType.SUBJECTIVE_WRITING
  );

  const templatesMap = formState.aiPromptTemplates;
  const activeCount = useMemo(
    () =>
      ORDERED_PROMPT_MISSION_TYPES.filter(
        (code) => templatesMap[code]?.isActive
      ).length,
    [templatesMap]
  );

  const selectedTemplate = templatesMap[selectedCode];

  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
      {/* Header Card */}
      <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] border border-blue-100 flex items-center justify-center shrink-0">
            <FileCode2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              Mẫu Prompt chấm bài theo loại nhiệm vụ
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Mỗi loại bài tập có System Prompt, giới hạn token và độ sáng tạo riêng biệt để AI chấm chuẩn xác.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-bold self-start sm:self-auto shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>
            {activeCount}/{ORDERED_PROMPT_MISSION_TYPES.length} mẫu đang bật
          </span>
        </span>
      </div>

      {/* Thanh chọn loại nhiệm vụ */}
      <div className="px-6 pt-4 pb-3 border-b border-slate-100 bg-slate-50/50">
        <div
          role="tablist"
          aria-label="Chọn loại nhiệm vụ để cấu hình Prompt"
          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
        >
          {ORDERED_PROMPT_MISSION_TYPES.map((code) => {
            const isSelected = selectedCode === code;
            const currentTpl = templatesMap[code];
            const serverTpl = serverSettings.aiPromptTemplates[code];
            const meta = DEFAULT_AI_PROMPT_TEMPLATES[code];
            const label = MISSION_SUBMISSION_TYPE_LABELS[code];

            const isDirty =
              currentTpl.templateName !== serverTpl.templateName ||
              currentTpl.description !== serverTpl.description ||
              currentTpl.systemPrompt !== serverTpl.systemPrompt ||
              currentTpl.maxTokens !== serverTpl.maxTokens ||
              currentTpl.temperature !== serverTpl.temperature ||
              currentTpl.isActive !== serverTpl.isActive;

            return (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCode(code)}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer",
                  isSelected
                    ? "bg-white border-[#0A62D6] ring-2 ring-[#0A62D6]/15 shadow-2xs"
                    : "bg-white/70 border-slate-200 hover:border-slate-300 hover:bg-white"
                )}
              >
                <div
                  className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors",
                    meta.iconBgClass,
                    meta.iconBorderClass
                  )}
                >
                  <Image
                    src={meta.iconSrc}
                    alt={label}
                    width={36}
                    height={36}
                    unoptimized
                    style={{ height: "auto" }}
                    className="w-8 h-8 object-contain"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "text-xs sm:text-[13px] font-bold truncate",
                        isSelected ? "text-[#0A62D6]" : "text-[#0F172A]"
                      )}
                    >
                      {label}
                    </span>
                    {isDirty && (
                      <span
                        title="Có thay đổi chưa lưu"
                        className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0"
                      />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {meta.shortHint}
                  </p>
                </div>

                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 border",
                    currentTpl.isActive
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-500 border-slate-200"
                  )}
                >
                  {currentTpl.isActive ? "Đang bật" : "Tạm tắt"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Trình chỉnh sửa chi tiết cho mẫu đang chọn */}
      <AiPromptTemplateEditor
        key={selectedCode}
        template={selectedTemplate}
        onChange={(nextValue) => updatePromptTemplate(selectedCode, nextValue)}
        onResetDefault={() => handleResetPromptTemplate(selectedCode)}
      />
    </section>
  );
}
