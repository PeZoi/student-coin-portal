"use client";

import { useCallback, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import type { CronExecutionLogItem } from "@/lib/cron/cronLogger";
import type { DataCleanupReport } from "../services/dataCleanupService";
import { systemSettingsService } from "../services/systemSettingsService";

const CRON_LOGS_CACHE_KEY = "admin:system-settings:cron-logs";

/**
 * Micro-Hook chuyên trách kiểm tra dữ liệu quá hạn (dryRun), chạy dọn dẹp ngay
 * và hiển thị lịch sử chạy Cron gần nhất (chỉ gồm các lượt có việc/lỗi)
 */
export function useDataCleanup() {
  const [previewReport, setPreviewReport] = useState<DataCleanupReport | null>(
    null
  );
  const [isChecking, setIsChecking] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [isConfirmingRun, setIsConfirmingRun] = useState(false);

  const {
    data: cronLogs = [],
    isLoading: isLoadingLogs,
    mutate: mutateLogs,
  } = useSWR<CronExecutionLogItem[]>(
    CRON_LOGS_CACHE_KEY,
    () => systemSettingsService.getCronExecutionLogs(10),
    {
      revalidateOnFocus: false,
    }
  );

  const handleDryRunCheck = useCallback(async () => {
    if (isChecking || isCleaning) return;
    setIsChecking(true);
    setIsConfirmingRun(false);

    try {
      const { report, message } = await systemSettingsService.runDataCleanup({
        dryRun: true,
        scope: "all",
      });
      setPreviewReport(report);
      toast.info(message);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể kiểm tra dữ liệu quá hạn.");
    } finally {
      setIsChecking(false);
    }
  }, [isChecking, isCleaning]);

  const handleRunCleanupNow = useCallback(async () => {
    if (isChecking || isCleaning) return;
    setIsCleaning(true);
    setIsConfirmingRun(false);

    try {
      const { report, message } = await systemSettingsService.runDataCleanup({
        dryRun: false,
        scope: "all",
      });
      setPreviewReport(report);
      await mutateLogs();

      if (report.totalFailed > 0 && report.totalAffected > 0) {
        toast.warning(message);
      } else if (report.totalFailed > 0) {
        toast.error(message);
      } else {
        toast.success(message);
      }
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể dọn dẹp dữ liệu.");
    } finally {
      setIsCleaning(false);
    }
  }, [isChecking, isCleaning, mutateLogs]);

  return {
    previewReport,
    cronLogs,
    isChecking,
    isCleaning,
    isLoadingLogs,
    isConfirmingRun,
    setIsConfirmingRun,
    handleDryRunCheck,
    handleRunCleanupNow,
    refreshLogs: () => mutateLogs(),
  };
}
