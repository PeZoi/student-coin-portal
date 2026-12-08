"use client";

import { useCallback, useState } from "react";
import { KeyedMutator } from "swr";
import { toast } from "sonner";
import {
  CronJobOrgDetailed,
  CronJobOrgRequestMethod,
  CronJobOrgSummary,
} from "@/lib/cron/cronJobOrgClient";
import { DEFAULT_CRON_SCHEDULE } from "../constants";
import {
  CronJobTestRunInput,
  CronJobUpsertInput,
} from "../schemas/cronJobSchema";
import { cronJobsService } from "../services/cronJobsService";
import {
  AdminCronJobsPayload,
  CronJobFormState,
  CronJobTestRunResult,
} from "../types";

interface UseCronJobMutationsParams {
  refreshFromOrg: () => Promise<AdminCronJobsPayload | undefined>;
  mutate: KeyedMutator<AdminCronJobsPayload>;
}

export function createEmptyCronJobFormState(): CronJobFormState {
  return {
    title: "",
    url: "",
    enabled: true,
    saveResponses: true,
    schedule: { ...DEFAULT_CRON_SCHEDULE },
    requestMethod: CronJobOrgRequestMethod.POST,
    requestTimeout: 30,
    redirectSuccess: false,
    authEnable: false,
    authUser: "",
    authPassword: "",
    headers: [],
    useSystemCronSecret: true,
    body: "",
    onFailure: true,
    onFailureCount: 1,
    onSuccess: false,
    onDisable: true,
  };
}

export function mapDetailedJobToFormState(
  job: CronJobOrgDetailed
): CronJobFormState {
  const rawHeaders = job.extendedData?.headers ?? {};
  const headersList = Object.entries(rawHeaders).map(([key, value], idx) => ({
    id: `hdr-${idx}-${key}`,
    key,
    value,
  }));

  return {
    title: job.title || "",
    url: job.url || "",
    enabled: Boolean(job.enabled),
    saveResponses: Boolean(job.saveResponses),
    schedule: job.schedule ?? { ...DEFAULT_CRON_SCHEDULE },
    requestMethod: job.requestMethod ?? CronJobOrgRequestMethod.GET,
    requestTimeout: job.requestTimeout > 0 ? job.requestTimeout : 30,
    redirectSuccess: Boolean(job.redirectSuccess),
    authEnable: Boolean(job.auth?.enable),
    authUser: job.auth?.user || "",
    authPassword: job.auth?.password || "",
    headers: headersList,
    useSystemCronSecret: false,
    body: job.extendedData?.body || "",
    onFailure: Boolean(job.notification?.onFailure),
    onFailureCount:
      job.notification?.onFailureCount && job.notification.onFailureCount >= 1
        ? job.notification.onFailureCount
        : 1,
    onSuccess: Boolean(job.notification?.onSuccess),
    onDisable: Boolean(job.notification?.onDisable),
  };
}

/**
 * Micro-Hook 3: Quản lý Tạo, Sửa, Bật/Tắt nhanh, Xóa & Chạy thử Cronjob
 */
export function useCronJobMutations({
  refreshFromOrg,
  mutate,
}: UseCronJobMutationsParams) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<number | null>(null);
  const [initialFormState, setInitialFormState] = useState<CronJobFormState>(
    createEmptyCronJobFormState
  );
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [togglingJobId, setTogglingJobId] = useState<number | null>(null);
  const [deletingJob, setDeletingJob] = useState<CronJobOrgSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isTestingRun, setIsTestingRun] = useState(false);
  const [testRunResult, setTestRunResult] =
    useState<CronJobTestRunResult | null>(null);

  const handleOpenCreate = useCallback(() => {
    setEditingJobId(null);
    setInitialFormState(createEmptyCronJobFormState());
    setTestRunResult(null);
    setIsFormOpen(true);
  }, []);

  const handleOpenEdit = useCallback(async (job: CronJobOrgSummary) => {
    setEditingJobId(job.jobId);
    setTestRunResult(null);
    setIsLoadingDetail(true);
    setIsFormOpen(true);

    try {
      const detail = await cronJobsService.getJobDetail(job.jobId);
      setInitialFormState(mapDetailedJobToFormState(detail));
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể tải chi tiết Cronjob.");
      setIsFormOpen(false);
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  const handleCloseForm = useCallback(() => {
    if (isSaving) return;
    setIsFormOpen(false);
    setTestRunResult(null);
  }, [isSaving]);

  const handleSaveJob = useCallback(
    async (formState: CronJobFormState): Promise<boolean> => {
      if (isSaving) return false;
      setIsSaving(true);

      const payload: CronJobUpsertInput = {
        title: formState.title,
        url: formState.url,
        enabled: formState.enabled,
        saveResponses: formState.saveResponses,
        requestMethod: formState.requestMethod,
        requestTimeout: formState.requestTimeout,
        redirectSuccess: formState.redirectSuccess,
        schedule: formState.schedule,
        authEnable: formState.authEnable,
        authUser: formState.authUser,
        authPassword: formState.authPassword,
        headers: formState.headers.map((h) => ({ key: h.key, value: h.value })),
        useSystemCronSecret: formState.useSystemCronSecret,
        body: formState.body,
        onFailure: formState.onFailure,
        onFailureCount: formState.onFailureCount,
        onSuccess: formState.onSuccess,
        onDisable: formState.onDisable,
      };

      try {
        if (editingJobId) {
          await cronJobsService.updateJob(editingJobId, payload);
          toast.success("Đã cập nhật Cronjob trên cron-job.org!");
        } else {
          await cronJobsService.createJob(payload);
          toast.success("Đã tạo Cronjob mới trên cron-job.org!");
        }
        await refreshFromOrg();
        setIsFormOpen(false);
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể lưu Cronjob.");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [editingJobId, isSaving, refreshFromOrg]
  );

  const handleToggleEnabled = useCallback(
    async (job: CronJobOrgSummary) => {
      if (togglingJobId !== null) return;
      const nextEnabled = !job.enabled;
      setTogglingJobId(job.jobId);

      try {
        await cronJobsService.updateJob(job.jobId, { enabled: nextEnabled });
        await mutate((prev) => {
          if (!prev) return prev;
          const nextJobs = prev.jobs.map((j) =>
            j.jobId === job.jobId ? { ...j, enabled: nextEnabled } : j
          );
          return {
            ...prev,
            jobs: nextJobs,
            kpiSummary: {
              ...prev.kpiSummary,
              enabledJobs: nextJobs.filter((j) => j.enabled).length,
              disabledJobs: nextJobs.filter((j) => !j.enabled).length,
            },
          };
        }, false);
        toast.success(
          nextEnabled
            ? `Đã bật "${job.title || job.url}".`
            : `Đã tạm tắt "${job.title || job.url}".`
        );
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể thay đổi trạng thái Cronjob.");
      } finally {
        setTogglingJobId(null);
      }
    },
    [mutate, togglingJobId]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingJob || isDeleting) return;
    setIsDeleting(true);

    try {
      await cronJobsService.deleteJob(deletingJob.jobId);
      toast.success(`Đã xóa Cronjob "${deletingJob.title || deletingJob.url}".`);
      setDeletingJob(null);
      await refreshFromOrg();
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể xóa Cronjob.");
    } finally {
      setIsDeleting(false);
    }
  }, [deletingJob, isDeleting, refreshFromOrg]);

  const handleTestRun = useCallback(
    async (formState: CronJobFormState) => {
      if (isTestingRun) return;
      setIsTestingRun(true);
      setTestRunResult(null);

      const payload: CronJobTestRunInput = {
        url: formState.url,
        requestMethod: formState.requestMethod,
        requestTimeout: formState.requestTimeout,
        redirectSuccess: formState.redirectSuccess,
        authEnable: formState.authEnable,
        authUser: formState.authUser,
        authPassword: formState.authPassword,
        headers: formState.headers.map((h) => ({ key: h.key, value: h.value })),
        useSystemCronSecret: formState.useSystemCronSecret,
        body: formState.body,
      };

      try {
        const res = await cronJobsService.testRun(payload);
        setTestRunResult(res);
        if (res.ok) {
          toast.success(`Chạy thử thành công (HTTP ${res.httpStatus} · ${res.durationMs}ms).`);
        } else {
          toast.warning(
            res.errorMessage || `Chạy thử trả về mã HTTP ${res.httpStatus}.`
          );
        }
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể chạy thử URL này.");
      } finally {
        setIsTestingRun(false);
      }
    },
    [isTestingRun]
  );

  return {
    isFormOpen,
    editingJobId,
    initialFormState,
    isLoadingDetail,
    isSaving,
    togglingJobId,
    deletingJob,
    setDeletingJob,
    isDeleting,
    isTestingRun,
    testRunResult,
    setTestRunResult,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseForm,
    handleSaveJob,
    handleToggleEnabled,
    handleConfirmDelete,
    handleTestRun,
  };
}
