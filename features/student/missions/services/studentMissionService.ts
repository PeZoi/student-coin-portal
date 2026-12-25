import { AppRoutes } from "@/constants/routes";
import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import {
  MissionFilter,
  StudentMissionDetailPayload,
  StudentMissionsPagePayload,
} from "../types";

export interface UploadProofResult {
  key: string;
  url: string;
}

export interface SubmitMissionResult {
  detailPayload: StudentMissionDetailPayload;
  message: string;
}

/**
 * Client HTTP Service cho phân hệ Nhiệm vụ học tập của Học sinh
 * - List phân trang server (siêu nhẹ) + Detail lazy-load riêng theo `missionId`
 */
export const studentMissionService = {
  async getMissionsPage(params: {
    tab: MissionFilter;
    page: number;
    limit: number;
  }): Promise<StudentMissionsPagePayload> {
    const query = new URLSearchParams({
      tab: params.tab,
      page: String(params.page),
      limit: String(params.limit),
    });
    const res = await http.get<ApiResponse<StudentMissionsPagePayload>>(
      `${AppRoutes.API.STUDENT.MISSIONS}?${query.toString()}`
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải danh sách bài tập.");
    }
    return res.data;
  },

  async getMissionDetail(
    missionId: string
  ): Promise<StudentMissionDetailPayload> {
    const res = await http.get<ApiResponse<StudentMissionDetailPayload>>(
      AppRoutes.API.STUDENT.MISSION_DETAIL(missionId)
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải chi tiết bài tập.");
    }
    return res.data;
  },

  async uploadProofImage(
    missionId: string,
    file: File,
    fileIndex: number
  ): Promise<UploadProofResult> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileIndex", String(fileIndex));

    const res = await http.post<ApiResponse<UploadProofResult>>(
      AppRoutes.API.STUDENT.MISSION_UPLOAD_PROOF(missionId),
      undefined,
      {
        body: formData,
        timeoutMs: 45_000,
      }
    );

    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải ảnh minh chứng lên.");
    }
    return res.data;
  },

  async submitMission(
    missionId: string,
    proofImageUrls: string[],
    studentNote?: string
  ): Promise<SubmitMissionResult> {
    const res = await http.post<ApiResponse<StudentMissionDetailPayload>>(
      AppRoutes.API.STUDENT.MISSION_SUBMIT(missionId),
      {
        proofImageUrls,
        studentNote: studentNote?.trim() || "",
      },
      { timeoutMs: 30_000 }
    );

    if (!res.success || !res.data) {
      throw new Error(res.message || "Chưa lưu được bài làm. Con thử lại nhé.");
    }

    return {
      detailPayload: res.data,
      message: res.message || "Nộp bài tập thành công!",
    };
  },
};
