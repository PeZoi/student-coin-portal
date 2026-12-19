import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import { AppRoutes } from "@/constants/routes";
import { WHEEL_CONSTANTS } from "@/constants/wheel";
import {
  WheelSlotItem,
  WheelGeneralSettings,
  WheelPrizeType,
  WheelSpinHistoryPageData,
} from "../types";
import { InitialWheelConfigData } from "./wheelServerService";

export interface GetSpinHistoryClientParams {
  page?: number;
  limit?: number;
  cursor?: string | null;
  search?: string;
  prizeType?: "all" | WheelPrizeType;
}

/**
 * Client Service: Gọi các API quản lý cấu hình và lịch sử vòng quay
 */
export const wheelService = {
  async getConfig(): Promise<InitialWheelConfigData | null> {
    const res = await http.get<ApiResponse<InitialWheelConfigData>>(
      AppRoutes.API.TEACHER.WHEEL_CONFIG
    );
    return res.data ?? null;
  },

  async saveSlots(slots: WheelSlotItem[]): Promise<boolean> {
    const res = await http.post<ApiResponse<null>>(
      AppRoutes.API.TEACHER.WHEEL_CONFIG,
      { slots }
    );
    return res.success;
  },

  async saveEconomy(settings: WheelGeneralSettings): Promise<boolean> {
    const res = await http.put<ApiResponse<null>>(
      AppRoutes.API.TEACHER.WHEEL_CONFIG,
      settings
    );
    return res.success;
  },

  async getSpinHistory(
    params: GetSpinHistoryClientParams = {}
  ): Promise<WheelSpinHistoryPageData> {
    const searchParams = new URLSearchParams();
    searchParams.set("page", String(params.page ?? 1));
    searchParams.set(
      "limit",
      String(params.limit ?? WHEEL_CONSTANTS.RECENT_WINNERS_LIMIT)
    );
    if (params.cursor) searchParams.set("cursor", params.cursor);
    if (params.search?.trim()) searchParams.set("search", params.search.trim());
    if (params.prizeType && params.prizeType !== "all") {
      searchParams.set("prizeType", params.prizeType);
    }

    const res = await http.get<ApiResponse<WheelSpinHistoryPageData>>(
      `${AppRoutes.API.TEACHER.WHEEL_SPINS_HISTORY}?${searchParams.toString()}`
    );
    if (!res.data) {
      throw new Error(
        res.message || "Không thể tải danh sách lịch sử vòng quay."
      );
    }
    return res.data;
  },
};
