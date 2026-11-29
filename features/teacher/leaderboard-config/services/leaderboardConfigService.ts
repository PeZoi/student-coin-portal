import { http } from "@/lib/http/httpClient";
import { AppRoutes } from "@/constants/routes";
import { ApiResponse } from "@/types/api";
import {
  LeaderboardConfigFormState,
  LeaderboardConfigPayload,
} from "../types";

export const leaderboardConfigService = {
  /**
   * Tải cấu hình bảng xếp hạng hiện tại
   */
  async getConfig(): Promise<LeaderboardConfigPayload> {
    const res = await http.get<ApiResponse<LeaderboardConfigPayload>>(
      AppRoutes.API.TEACHER.LEADERBOARD_CONFIG
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải cấu hình bảng xếp hạng.");
    }
    return res.data;
  },

  /**
   * Lưu cấu hình thời gian chốt sổ & mức thưởng xu 3 bảng xếp hạng
   */
  async updateConfig(
    payload: LeaderboardConfigFormState
  ): Promise<LeaderboardConfigPayload> {
    const res = await http.put<ApiResponse<LeaderboardConfigPayload>>(
      AppRoutes.API.TEACHER.LEADERBOARD_CONFIG,
      payload
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể lưu cấu hình bảng xếp hạng.");
    }
    return res.data;
  },
};
