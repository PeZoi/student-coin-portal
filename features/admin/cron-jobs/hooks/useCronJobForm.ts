"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { CronJobFormState } from "../types";
import { parseCurlCommand } from "../utils/curlParser";

export type CronJobFormTabId = "common" | "notifications" | "advanced";

interface UseCronJobFormParams {
  initialFormState: CronJobFormState;
}

/**
 * Micro-Hook quản lý toàn bộ state và nghiệp vụ của Form Tạo / Chỉnh sửa Cronjob
 */
export function useCronJobForm({ initialFormState }: UseCronJobFormParams) {
  const [formState, setFormState] = useState<CronJobFormState>(initialFormState);
  const [activeTab, setActiveTab] = useState<CronJobFormTabId>("common");
  const [showCurlBox, setShowCurlBox] = useState(false);
  const [curlInput, setCurlInput] = useState("");
  const scheduleKey = 0;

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
    handleImportCurl,
    handleAddHeader,
    handleRemoveHeader,
    handleUpdateHeader,
  };
}
