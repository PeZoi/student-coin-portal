"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { CronJobOrgSummary } from "@/lib/cron/cronJobOrgClient";
import { cronJobsService } from "../services/cronJobsService";
import {
  CronJobHistoryDetailItem,
  CronJobHistoryPayload,
} from "../types";

/**
 * Micro-Hook 4: Quản lý Modal Lịch sử thực thi & Lazy-load Chi tiết phản hồi của từng Cronjob
 */
export function useCronJobHistory() {
  const [historyJob, setHistoryJob] = useState<CronJobOrgSummary | null>(null);
  const [historyData, setHistoryData] = useState<CronJobHistoryPayload | null>(
    null
  );
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const [selectedDetail, setSelectedDetail] =
    useState<CronJobHistoryDetailItem | null>(null);
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);

  const handleOpenHistory = useCallback(async (job: CronJobOrgSummary) => {
    setHistoryJob(job);
    setHistoryData(null);
    setSelectedDetail(null);
    setIsLoadingHistory(true);

    try {
      const data = await cronJobsService.getJobHistory(job.jobId);
      setHistoryData(data);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể tải lịch sử chạy Cronjob.");
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  const handleRefreshHistory = useCallback(async () => {
    if (!historyJob || isLoadingHistory) return;
    setIsLoadingHistory(true);
    try {
      const data = await cronJobsService.getJobHistory(historyJob.jobId);
      setHistoryData(data);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể làm mới lịch sử.");
    } finally {
      setIsLoadingHistory(false);
    }
  }, [historyJob, isLoadingHistory]);

  const handleOpenHistoryDetail = useCallback(
    async (identifier: string) => {
      if (!historyJob || loadingDetailId) return;
      setLoadingDetailId(identifier);

      try {
        const detail = await cronJobsService.getJobHistoryDetail(
          historyJob.jobId,
          identifier
        );
        setSelectedDetail(detail);
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể tải chi tiết lần chạy.");
      } finally {
        setLoadingDetailId(null);
      }
    },
    [historyJob, loadingDetailId]
  );

  const handleCloseHistory = useCallback(() => {
    setHistoryJob(null);
    setHistoryData(null);
    setSelectedDetail(null);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedDetail(null);
  }, []);

  return {
    historyJob,
    historyData,
    isLoadingHistory,
    selectedDetail,
    loadingDetailId,
    handleOpenHistory,
    handleRefreshHistory,
    handleOpenHistoryDetail,
    handleCloseHistory,
    handleCloseDetail,
  };
}
