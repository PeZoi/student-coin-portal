import { AppRoutes } from "@/constants/routes";
import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import {
  ReportDispatchResult,
  ReportRecipientRule,
  ReportRuleSubmitData,
} from "../types";

/**
 * Client HTTP Service cho phân hệ Cấu hình Báo cáo tự động (/teacher/report-config)
 */
export const reportConfigService = {
  async getConfigs(): Promise<ReportRecipientRule[]> {
    const res = await http.get<ApiResponse<ReportRecipientRule[]>>(
      AppRoutes.API.TEACHER.REPORT_CONFIGS
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải danh sách cấu hình báo cáo.");
    }
    return res.data;
  },

  async createConfig(
    payload: ReportRuleSubmitData
  ): Promise<ReportRecipientRule> {
    const res = await http.post<ApiResponse<ReportRecipientRule>>(
      AppRoutes.API.TEACHER.REPORT_CONFIGS,
      payload
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tạo cấu hình báo cáo.");
    }
    return res.data;
  },

  async updateConfig(
    id: string,
    payload: ReportRuleSubmitData
  ): Promise<ReportRecipientRule> {
    const res = await http.patch<ApiResponse<ReportRecipientRule>>(
      AppRoutes.API.TEACHER.REPORT_CONFIG_DETAIL(id),
      payload
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể cập nhật cấu hình báo cáo.");
    }
    return res.data;
  },

  async toggleEnabled(
    id: string,
    enabled: boolean
  ): Promise<ReportRecipientRule> {
    const res = await http.patch<ApiResponse<ReportRecipientRule>>(
      AppRoutes.API.TEACHER.REPORT_CONFIG_DETAIL(id),
      { enabled }
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể cập nhật trạng thái báo cáo.");
    }
    return res.data;
  },

  async deleteConfig(id: string): Promise<void> {
    const res = await http.delete<ApiResponse<{ deletedId: string }>>(
      AppRoutes.API.TEACHER.REPORT_CONFIG_DETAIL(id)
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể xóa cấu hình báo cáo.");
    }
  },

  async sendTestEmail(
    id: string,
    options?: {
      draft?: ReportRuleSubmitData;
      overrideTestEmail?: string;
    }
  ): Promise<{ result: ReportDispatchResult; message: string }> {
    const body: Record<string, unknown> = {};
    if (options?.draft) {
      body.draft = options.draft;
    }
    if (options?.overrideTestEmail?.trim()) {
      body.overrideTestEmail = options.overrideTestEmail.trim();
    }

    const res = await http.post<ApiResponse<ReportDispatchResult>>(
      AppRoutes.API.TEACHER.REPORT_CONFIG_TEST(id),
      body,
      { timeoutMs: 30000 }
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể gửi email test.");
    }
    return {
      result: res.data,
      message: res.message || "Hoàn tất thao tác gửi test.",
    };
  },
};
