import { AppRoutes } from "@/constants/routes";
import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import type { StudentCoinHistoryPageData } from "@/app/api/student/coin-transactions/route";

export type { StudentCoinHistoryPageData };

export const studentCoinHistoryService = {
  async getHistoryPage(
    page: number,
    limit = 15
  ): Promise<StudentCoinHistoryPageData> {
    const res = await http.get<ApiResponse<StudentCoinHistoryPageData>>(
      AppRoutes.API.STUDENT.COIN_TRANSACTIONS,
      { params: { page, limit } }
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải nhật ký xu Heo Đất.");
    }
    return res.data;
  },
};
