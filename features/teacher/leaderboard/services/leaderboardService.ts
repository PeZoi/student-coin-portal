import { http } from "@/lib/http/httpClient";
import { AppRoutes } from "@/constants/routes";
import { ApiResponse } from "@/types/api";
import { CloseLeaderboardSummary } from "@/features/shared/leaderboard/services/leaderboardCloseService";
import { TeacherLeaderboardApiPayload } from "../types";

export interface FetchLeaderboardParams {
  classId?: string | null;
  month?: number;
  year?: number;
}

export interface CloseLeaderboardParams {
  classId: string;
  month: number;
  year: number;
}

/**
 * Client HTTP Service cho trang Bảng xếp hạng thi đua
 */
export const leaderboardService = {
  async getLeaderboard(
    params: FetchLeaderboardParams
  ): Promise<TeacherLeaderboardApiPayload> {
    const query = new URLSearchParams();
    if (params.classId) {
      query.set("classId", params.classId);
    }
    if (params.month !== undefined) {
      query.set("month", String(params.month));
    }
    if (params.year !== undefined) {
      query.set("year", String(params.year));
    }

    const qs = query.toString();
    const url = `${AppRoutes.API.TEACHER.LEADERBOARD}${qs ? `?${qs}` : ""}`;
    const res = await http.get<ApiResponse<TeacherLeaderboardApiPayload>>(url);

    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải bảng xếp hạng thi đua.");
    }

    return res.data;
  },

  async closeLeaderboard(
    params: CloseLeaderboardParams
  ): Promise<{ summary: CloseLeaderboardSummary; message: string }> {
    const res = await http.post<ApiResponse<CloseLeaderboardSummary>>(
      AppRoutes.API.TEACHER.LEADERBOARD_CLOSE,
      params
    );

    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể chốt sổ bảng xếp hạng.");
    }

    return {
      summary: res.data,
      message: res.message || "Đã chốt sổ bảng xếp hạng thành công.",
    };
  },
};
