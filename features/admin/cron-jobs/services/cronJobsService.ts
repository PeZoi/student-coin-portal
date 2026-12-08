import { AppRoutes } from "@/constants/routes";
import { CronJobOrgDetailed } from "@/lib/cron/cronJobOrgClient";
import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import {
  CronJobPatchInput,
  CronJobTestRunInput,
  CronJobUpsertInput,
} from "../schemas/cronJobSchema";
import {
  AdminCronJobsPayload,
  CronJobHistoryDetailItem,
  CronJobHistoryPayload,
  CronJobTestRunResult,
} from "../types";

export const cronJobsService = {
  async listJobs(refresh = false): Promise<AdminCronJobsPayload> {
    const url = refresh
      ? `${AppRoutes.API.ADMIN.CRON_JOBS}?refresh=true`
      : AppRoutes.API.ADMIN.CRON_JOBS;
    const res = await http.get<ApiResponse<AdminCronJobsPayload>>(url);
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải danh sách Cronjob.");
    }
    return res.data;
  },

  async getJobDetail(jobId: number): Promise<CronJobOrgDetailed> {
    const res = await http.get<ApiResponse<CronJobOrgDetailed>>(
      AppRoutes.API.ADMIN.CRON_JOB_DETAIL(jobId)
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải chi tiết Cronjob.");
    }
    return res.data;
  },

  async createJob(input: CronJobUpsertInput): Promise<{ jobId: number }> {
    const res = await http.put<ApiResponse<{ jobId: number }>>(
      AppRoutes.API.ADMIN.CRON_JOBS,
      input
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tạo Cronjob mới.");
    }
    return res.data;
  },

  async updateJob(jobId: number, input: CronJobPatchInput): Promise<void> {
    const res = await http.patch<ApiResponse<{ jobId: number }>>(
      AppRoutes.API.ADMIN.CRON_JOB_DETAIL(jobId),
      input
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể cập nhật Cronjob.");
    }
  },

  async deleteJob(jobId: number): Promise<void> {
    const res = await http.delete<ApiResponse<{ jobId: number }>>(
      AppRoutes.API.ADMIN.CRON_JOB_DETAIL(jobId)
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể xóa Cronjob.");
    }
  },

  async getJobHistory(jobId: number): Promise<CronJobHistoryPayload> {
    const res = await http.get<ApiResponse<CronJobHistoryPayload>>(
      AppRoutes.API.ADMIN.CRON_JOB_HISTORY(jobId)
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải lịch sử thực thi Cronjob.");
    }
    return res.data;
  },

  async getJobHistoryDetail(
    jobId: number,
    identifier: string
  ): Promise<CronJobHistoryDetailItem> {
    const res = await http.get<ApiResponse<CronJobHistoryDetailItem>>(
      AppRoutes.API.ADMIN.CRON_JOB_HISTORY_ITEM(jobId, identifier)
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải chi tiết phản hồi.");
    }
    return res.data;
  },

  async testRun(input: CronJobTestRunInput): Promise<CronJobTestRunResult> {
    const res = await http.post<ApiResponse<CronJobTestRunResult>>(
      AppRoutes.API.ADMIN.CRON_JOB_TEST_RUN,
      input
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể chạy thử Cronjob.");
    }
    return res.data;
  },
};
