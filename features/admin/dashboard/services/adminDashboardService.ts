import { AppRoutes } from "@/constants/routes";
import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import type { AdminDashboardPayload } from "../types";

export const adminDashboardService = {
  async getSummary(): Promise<AdminDashboardPayload> {
    const res = await http.get<ApiResponse<AdminDashboardPayload>>(
      AppRoutes.API.ADMIN.DASHBOARD
    );
    if (!res.data) {
      throw new Error(
        res.message || "Không thể tải dữ liệu tổng quan hệ thống."
      );
    }
    return res.data;
  },
};
