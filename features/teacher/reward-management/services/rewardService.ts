import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import { AppRoutes } from "@/constants/routes";
import {
  TeacherExchangeRequestItem,
  ExchangeFilterStatus,
  ExchangeFilterChoiceType,
  RewardActionResult,
  BatchApproveResult,
} from "../types";

export interface GetRewardsParams {
  month?: number | "all";
  year?: number | "all";
  status?: ExchangeFilterStatus;
  choice_type?: ExchangeFilterChoiceType;
  class_id?: string;
  search?: string;
}

/**
 * Tầng Service Client gọi các Route Handlers của hệ thống đổi quà
 * - Sử dụng httpClient chuẩn dự án (timeout, error parsing, HttpError tiếng Việt)
 */
export const rewardService = {
  /**
   * Lấy danh sách yêu cầu đổi quà kèm bộ lọc
   */
  async getRewards(
    params?: GetRewardsParams
  ): Promise<TeacherExchangeRequestItem[]> {
    const searchParams = new URLSearchParams();
    if (params?.month !== undefined && params.month !== "all") {
      searchParams.set("month", String(params.month));
    }
    if (params?.year !== undefined && params.year !== "all") {
      searchParams.set("year", String(params.year));
    }
    if (params?.status && params.status !== "all") {
      searchParams.set("status", params.status);
    }
    if (params?.choice_type && params.choice_type !== "all") {
      searchParams.set("choice_type", params.choice_type);
    }
    if (params?.class_id && params.class_id !== "all") {
      searchParams.set("class_id", params.class_id);
    }
    if (params?.search && params.search.trim()) {
      searchParams.set("search", params.search.trim());
    }

    const query = searchParams.toString();
    const url = query
      ? `${AppRoutes.API.TEACHER.REWARDS}?${query}`
      : AppRoutes.API.TEACHER.REWARDS;

    const res = await http.get<ApiResponse<TeacherExchangeRequestItem[]>>(url);
    return res.data ?? [];
  },

  /**
   * Duyệt yêu cầu đổi quà của học sinh -> trả về thông tin người duyệt để cập nhật cache không refetch thừa
   */
  async approveReward(id: string): Promise<RewardActionResult> {
    const res = await http.post<ApiResponse<RewardActionResult>>(
      AppRoutes.API.TEACHER.REWARD_APPROVE(id)
    );
    return {
      processed_at: res.data?.processed_at ?? new Date().toISOString(),
      processor_name: res.data?.processor_name ?? null,
    };
  },

  /**
   * Duyệt hàng loạt danh sách yêu cầu đổi quà
   */
  async batchApproveRewards(
    requestIds: string[]
  ): Promise<BatchApproveResult> {
    const res = await http.post<ApiResponse<BatchApproveResult>>(
      AppRoutes.API.TEACHER.REWARD_BATCH_APPROVE,
      { requestIds }
    );
    return {
      approved_ids: res.data?.approved_ids ?? [],
      processed_at: res.data?.processed_at ?? new Date().toISOString(),
      processor_name: res.data?.processor_name ?? null,
    };
  },

  /**
   * Từ chối yêu cầu đổi quà & hoàn xu vào Heo Đất
   */
  async rejectReward(id: string, reason: string): Promise<RewardActionResult> {
    const res = await http.post<ApiResponse<RewardActionResult>>(
      AppRoutes.API.TEACHER.REWARD_REJECT(id),
      { reason }
    );
    return {
      processed_at: res.data?.processed_at ?? new Date().toISOString(),
      processor_name: res.data?.processor_name ?? null,
    };
  },
};
