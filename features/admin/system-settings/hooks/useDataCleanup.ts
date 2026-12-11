"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { DataCleanupReport } from "../services/dataCleanupService";
import { systemSettingsService } from "../services/systemSettingsService";

/**
 * Micro-Hook chuyên trách kiểm tra dữ liệu quá hạn (dryRun) và chạy dọn dẹp ngay
 */
export function useDataCleanup() {
  const [previewReport, setPreviewReport] = useState<DataCleanupReport | null>(
    null
  );
  const [isChecking, setIsChecking] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [isConfirmingRun, setIsConfirmingRun] = useState(false);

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
  }, [isChecking, isCleaning]);

  return {
    previewReport,
    isChecking,
    isCleaning,
    isConfirmingRun,
    setIsConfirmingRun,
    handleDryRunCheck,
    handleRunCleanupNow,
  };
}
