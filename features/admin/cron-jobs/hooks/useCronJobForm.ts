"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { INTERNAL_CRON_QUICK_PRESETS } from "../constants";
import { CronJobFormState } from "../types";
import { parseCurlCommand } from "../utils/curlParser";
import { buildIntervalSchedule } from "../utils/scheduleParser";

export type CronJobFormTabId = "common" | "notifications" | "advanced";

interface UseCronJobFormParams {
  initialFormState: CronJobFormState;
  onClearTestRun: () => void;
}

/**
 * Micro-Hook quản lý toàn bộ state và nghiệp vụ của Form Tạo / Chỉnh sửa Cronjob
 */
export function useCronJobForm({
  initialFormState,
  onClearTestRun,
}: UseCronJobFormParams) {
  const [formState, setFormState] = useState<CronJobFormState>(initialFormState);
  const [activeTab, setActiveTab] = useState<CronJobFormTabId>("common");
  const [showCurlBox, setShowCurlBox] = useState(false);
  const [curlInput, setCurlInput] = useState("");
  const [scheduleKey, setScheduleKey] = useState(0);

  const applyQuickPreset = useCallback(
    (presetId: string) => {
      const preset = INTERNAL_CRON_QUICK_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;

      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const nextSchedule =
        preset.mode === "daily"
          ? {
              timezone: "Asia/Ho_Chi_Minh",
              expiresAt: 0,
              hours: [preset.dailyHour],
              minutes: [preset.dailyMinute],
              mdays: [-1],
              months: [-1],
              wdays: [-1],
            }
          : buildIntervalSchedule(preset.intervalValue, "Asia/Ho_Chi_Minh", 0);

      setFormState((prev) => ({
        ...prev,
        title: preset.title,
        url: origin ? `${origin}${preset.path}` : preset.path,
        requestMethod: preset.requestMethod,
        useSystemCronSecret: true,
        schedule: nextSchedule,
      }));
      setScheduleKey((k) => k + 1);
      onClearTestRun();
      toast.success(`Đã áp dụng mẫu "${preset.title}".`);
    },
    [onClearTestRun]
  );

  const handleImportCurl = useCallback(() => {
    const parsed = parseCurlCommand(curlInput);
    if (!parsed) {
      toast.error("Lệnh cURL chưa hợp lệ hoặc thiếu URL.");
      return;
    }

    const hasAuth = parsed.headers.some(
      (h) => h.key.toLowerCase() === "authorization"
    );

    setFormState((prev) => ({
      ...prev,
      url: parsed.url,
      requestMethod: parsed.requestMethod,
      headers: parsed.headers,
      body: parsed.body,
      useSystemCronSecret: hasAuth ? false : prev.useSystemCronSecret,
    }));
    setShowCurlBox(false);
    setCurlInput("");
    toast.success("Đã nhập thông số từ lệnh cURL thành công!");
  }, [curlInput]);

  const handleAddHeader = useCallback(() => {
    setFormState((prev) => ({
      ...prev,
      headers: [
        ...prev.headers,
        { id: `h-${Date.now()}-${prev.headers.length}`, key: "", value: "" },
      ],
    }));
  }, []);

  const handleRemoveHeader = useCallback((id: string) => {
    setFormState((prev) => ({
      ...prev,
      headers: prev.headers.filter((h) => h.id !== id),
    }));
  }, []);

  const handleUpdateHeader = useCallback(
    (id: string, field: "key" | "value", nextValue: string) => {
      setFormState((prev) => ({
        ...prev,
        headers: prev.headers.map((h) =>
          h.id === id ? { ...h, [field]: nextValue } : h
        ),
      }));
    },
    []
  );

  const toggleCurlBox = useCallback(() => {
    setShowCurlBox((prev) => !prev);
  }, []);

  return {
    formState,
    setFormState,
    activeTab,
    setActiveTab,
    showCurlBox,
    setShowCurlBox,
    toggleCurlBox,
    curlInput,
    setCurlInput,
    scheduleKey,
    applyQuickPreset,
    handleImportCurl,
    handleAddHeader,
    handleRemoveHeader,
    handleUpdateHeader,
  };
}
