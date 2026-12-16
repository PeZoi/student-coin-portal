"use client";

import { useCallback, useState } from "react";
import { KeyedMutator, useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys } from "@/lib/cache/swrCache";
import { useConfigStore } from "@/stores/useConfigStore";
import { systemSettingsUpdateSchema } from "../schemas/systemSettingsSchema";
import { systemSettingsService } from "../services/systemSettingsService";
import { SystemSettingsFormState, SystemSettingsPayload } from "../types";

interface UseSystemSettingsMutationsParams {
  formState: SystemSettingsFormState;
  hasStoredAiApiKey: boolean;
  telegramEnvConfigured: boolean;
  mutate: KeyedMutator<SystemSettingsPayload>;
  clearDraft: () => void;
}

/**
 * Micro-Hook 3: Quản lý thao tác Lưu cài đặt, Kiểm tra AI & Gửi thử Telegram
 */
export function useSystemSettingsMutations({
  formState,
  hasStoredAiApiKey,
  telegramEnvConfigured,
  mutate,
  clearDraft,
}: UseSystemSettingsMutationsParams) {
  const { mutate: globalMutate } = useSWRConfig();
  const [isSaving, setIsSaving] = useState(false);
  const [isTestingAi, setIsTestingAi] = useState(false);
  const [isTestingTelegram, setIsTestingTelegram] = useState(false);

  const handleSave = useCallback(async () => {
    if (isSaving) return;

    const validation = systemSettingsUpdateSchema.safeParse(formState);
    if (!validation.success) {
      const firstIssue = validation.error.issues[0];
      toast.error(firstIssue?.message || "Vui lòng kiểm tra lại dữ liệu nhập.");
      return;
    }

    try {
      setIsSaving(true);
      const updatedPayload = await systemSettingsService.saveSettings(
        validation.data
      );

      // Cập nhật SWR cache & xóa trạng thái nháp ngay lập tức
      await mutate(updatedPayload, false);
      clearDraft();

      // Đồng bộ lại Public Config Store & SWR cache trên toàn hệ thống
      void useConfigStore.getState().fetchConfigs(true);
      void invalidateSwrKeys(globalMutate, [CACHE_KEYS.SYSTEM.CONFIG]);

      toast.success("Đã lưu cài đặt hệ thống thành công!");
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể lưu cài đặt hệ thống.");
    } finally {
      setIsSaving(false);
    }
  }, [clearDraft, formState, globalMutate, isSaving, mutate]);

  const handleTestAiConnection = useCallback(async () => {
    if (isTestingAi) return;

    const { baseUrl, apiKey, modelName, timeoutSeconds } = formState.aiGrading;

    if (!baseUrl.trim()) {
      toast.warning("Vui lòng nhập đường dẫn máy chủ AI trước khi kiểm tra.");
      return;
    }

    if (!apiKey.trim() && !hasStoredAiApiKey) {
      toast.warning("Vui lòng nhập khóa kết nối bí mật trước khi kiểm tra.");
      return;
    }

    if (!modelName.trim()) {
      toast.warning("Vui lòng nhập tên mô hình AI trước khi kiểm tra.");
      return;
    }

    try {
      setIsTestingAi(true);
      const result = await systemSettingsService.testAiConnection({
        baseUrl: baseUrl.trim(),
        apiKey: apiKey.trim(),
        modelName: modelName.trim(),
        timeoutSeconds,
      });

      toast.success(result.message);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Kiểm tra kết nối máy chủ AI thất bại.");
    } finally {
      setIsTestingAi(false);
    }
  }, [formState.aiGrading, hasStoredAiApiKey, isTestingAi]);

  const handleTestTelegramConnection = useCallback(async () => {
    if (isTestingTelegram) return;

    if (!telegramEnvConfigured) {
      toast.warning(
        "Chưa cấu hình TELEGRAM_BOT_TOKEN và TELEGRAM_CHAT_ID trong .env."
      );
      return;
    }

    try {
      setIsTestingTelegram(true);
      const result = await systemSettingsService.testTelegramConnection({
        disableNotification: formState.telegram.disableNotification,
      });

      toast.success(result.message);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(
        error.message || "Gửi tin nhắn thử nghiệm tới Telegram thất bại."
      );
    } finally {
      setIsTestingTelegram(false);
    }
  }, [
    formState.telegram.disableNotification,
    isTestingTelegram,
    telegramEnvConfigured,
  ]);

  return {
    isSaving,
    isTestingAi,
    isTestingTelegram,
    handleSave,
    handleTestAiConnection,
    handleTestTelegramConnection,
  };
}
