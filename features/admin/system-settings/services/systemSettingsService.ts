import { http } from "@/lib/http/httpClient";
import { AppRoutes } from "@/constants/routes";
import { ApiResponse } from "@/types/api";
import type { CronExecutionLogItem } from "@/lib/cron/cronLogger";
import type {
  CleanupScope,
  DataCleanupReport,
} from "../services/dataCleanupService";
import {
  SystemSettingsFormState,
  SystemSettingsPayload,
  TestAiConnectionPayload,
  TestAiConnectionResult,
  TestTelegramConnectionPayload,
  TestTelegramConnectionResult,
} from "../types";

/**
 * Client HTTP Service cho phân hệ Cài đặt hệ thống (Admin)
 */
export const systemSettingsService = {
  async getSettings(): Promise<SystemSettingsPayload> {
    const res = await http.get<ApiResponse<SystemSettingsPayload>>(
      AppRoutes.API.ADMIN.SYSTEM_SETTINGS
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải cài đặt hệ thống.");
    }
    return res.data;
  },

  async saveSettings(
    settings: SystemSettingsFormState
  ): Promise<SystemSettingsPayload> {
    const res = await http.put<ApiResponse<SystemSettingsPayload>>(
      AppRoutes.API.ADMIN.SYSTEM_SETTINGS,
      settings
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể lưu cài đặt hệ thống.");
    }
    return res.data;
  },

  async testAiConnection(
    payload: TestAiConnectionPayload
  ): Promise<TestAiConnectionResult> {
    const res = await http.post<ApiResponse<TestAiConnectionResult>>(
      AppRoutes.API.ADMIN.SYSTEM_SETTINGS_TEST_AI,
      payload
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Kiểm tra kết nối AI thất bại.");
    }
    return res.data;
  },

  async testTelegramConnection(
    payload: TestTelegramConnectionPayload = {}
  ): Promise<TestTelegramConnectionResult> {
    const res = await http.post<ApiResponse<TestTelegramConnectionResult>>(
      AppRoutes.API.ADMIN.SYSTEM_SETTINGS_TEST_TELEGRAM,
      payload
    );
    if (!res.success || !res.data) {
      throw new Error(
        res.message || "Gửi tin nhắn thử nghiệm tới Telegram thất bại."
      );
    }
    return res.data;
  },

  async getCronExecutionLogs(limit = 10): Promise<CronExecutionLogItem[]> {
    const res = await http.get<ApiResponse<{ logs: CronExecutionLogItem[] }>>(
      `${AppRoutes.API.ADMIN.SYSTEM_SETTINGS_CLEANUP}?limit=${limit}`
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải lịch sử chạy Cron.");
    }
    return res.data.logs;
  },

  async runDataCleanup(params: {
    dryRun: boolean;
    scope?: CleanupScope;
  }): Promise<{ report: DataCleanupReport; message: string }> {
    const res = await http.post<ApiResponse<DataCleanupReport>>(
      AppRoutes.API.ADMIN.SYSTEM_SETTINGS_CLEANUP,
      params
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể thực thi dọn dẹp dữ liệu.");
    }
    return {
      report: res.data,
      message: res.message || "Hoàn tất thao tác dọn dẹp.",
    };
  },
};
