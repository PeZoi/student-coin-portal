import { AppRoutes } from "@/constants/routes";
import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import {
  AiLogDetailItem,
  AiLogsPagePayload,
  AiLogsQueryParams,
} from "../types";

/**
 * Client HTTP Service cho Nhật ký AI Chấm bài (`/api/admin/ai-logs`)
 */
export const aiLogsService = {
  async getAiLogs(params: AiLogsQueryParams): Promise<AiLogsPagePayload> {
    const res = await http.get<ApiResponse<AiLogsPagePayload>>(
      AppRoutes.API.ADMIN.AI_LOGS,
      {
        params: {
          tab: params.tab,
          page: params.page,
          pageSize: params.pageSize,
          search: params.search || undefined,
          status: params.status,
          submissionType: params.submissionType,
          triggerSource: params.triggerSource,
          range: params.range,
          errorType: params.errorType,
          severity: params.severity,
        },
      }
    );

    if (!res.data) {
      throw new Error(res.message || "Không thể tải dữ liệu Nhật ký AI.");
    }
    return res.data;
  },

  async getAiLogDetail(id: string): Promise<AiLogDetailItem> {
    const res = await http.get<ApiResponse<AiLogDetailItem>>(
      AppRoutes.API.ADMIN.AI_LOG_DETAIL(id)
    );
    if (!res.data) {
      throw new Error(res.message || "Không tìm thấy chi tiết nhật ký AI.");
    }
    return res.data;
  },
};
