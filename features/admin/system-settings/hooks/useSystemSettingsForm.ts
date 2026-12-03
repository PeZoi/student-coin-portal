"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { MissionSubmissionTypeValue } from "@/constants/missions";
import { DEFAULT_AI_PROMPT_TEMPLATES } from "@/constants/aiPrompts";
import { DEFAULT_SYSTEM_SETTINGS } from "../constants";
import {
  AiPromptTemplateFormState,
  SystemSettingsFormState,
  SystemSettingsTabId,
} from "../types";

interface UseSystemSettingsFormParams {
  serverSettings: SystemSettingsFormState;
}

/**
 * Micro-Hook 2: Quản lý trạng thái Form & Tab điều hướng
 * - Dùng pattern draftState ?? serverSettings: tuyệt đối không gọi setState đồng bộ trong useEffect (Quy tắc 8 AGENTS.md)
 */
export function useSystemSettingsForm({
  serverSettings,
}: UseSystemSettingsFormParams) {
  const [activeTab, setActiveTab] = useState<SystemSettingsTabId>("exchange");
  const [draftSettings, setDraftSettings] =
    useState<SystemSettingsFormState | null>(null);

  const formState = draftSettings ?? serverSettings;
  const hasChanges = draftSettings !== null;

  const updateSection = useCallback(
    <K extends keyof SystemSettingsFormState>(
      key: K,
      nextValue: SystemSettingsFormState[K]
    ) => {
      setDraftSettings((prev) => ({
        ...(prev ?? serverSettings),
        [key]: nextValue,
      }));
    },
    [serverSettings]
  );

  const updatePromptTemplate = useCallback(
    (
      promptCode: MissionSubmissionTypeValue,
      nextValue: AiPromptTemplateFormState
    ) => {
      setDraftSettings((prev) => {
        const base = prev ?? serverSettings;
        return {
          ...base,
          aiPromptTemplates: {
            ...base.aiPromptTemplates,
            [promptCode]: nextValue,
          },
        };
      });
    },
    [serverSettings]
  );

  const handleResetPromptTemplate = useCallback(
    (promptCode: MissionSubmissionTypeValue) => {
      const meta = DEFAULT_AI_PROMPT_TEMPLATES[promptCode];
      setDraftSettings((prev) => {
        const base = prev ?? serverSettings;
        const current = base.aiPromptTemplates[promptCode];
        return {
          ...base,
          aiPromptTemplates: {
            ...base.aiPromptTemplates,
            [promptCode]: {
              id: current?.id ?? null,
              promptCode,
              templateName: meta.templateName,
              description: meta.description,
              systemPrompt: meta.systemPrompt,
              maxTokens: meta.maxTokens,
              temperature: meta.temperature,
              isActive: meta.isActive,
              updatedAt: current?.updatedAt ?? null,
            },
          },
        };
      });
      toast.info(
        `Đã khôi phục mẫu Prompt chuẩn cho "${meta.badgeLabel}". Bấm Lưu cài đặt để áp dụng.`
      );
    },
    [serverSettings]
  );

  const handleResetToDefault = useCallback(() => {
    setDraftSettings(DEFAULT_SYSTEM_SETTINGS);
    toast.info(
      "Đã khôi phục giá trị mặc định trên biểu mẫu. Bấm Lưu cài đặt để áp dụng."
    );
  }, []);

  const clearDraft = useCallback(() => {
    setDraftSettings(null);
  }, []);

  return {
    activeTab,
    setActiveTab,
    formState,
    hasChanges,
    updateSection,
    updatePromptTemplate,
    handleResetPromptTemplate,
    handleResetToDefault,
    clearDraft,
  };
}
