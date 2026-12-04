import { AppRoutes } from "@/constants/routes";
import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import { StudentMissionsPayload } from "../types";

export interface UploadProofResult {
  key: string;
  url: string;
}

export interface SubmitMissionResult {
  payload: StudentMissionsPayload;
  message: string;
}

/**
 * Client HTTP Service cho phân hệ Nhiệm vụ học tập của Học sinh
 */
export const studentMissionService = {
  async getMissions(): Promise<StudentMissionsPayload> {
    const res = await http.get<ApiResponse<StudentMissionsPayload>>(
      AppRoutes.API.STUDENT.MISSIONS
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải danh sách nhiệm vụ.");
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
    const res = await http.post<ApiResponse<StudentMissionsPayload>>(
      AppRoutes.API.STUDENT.MISSION_SUBMIT(missionId),
      {
        proofImageUrls,
        studentNote: studentNote?.trim() || "",
      },
      { timeoutMs: 30_000 }
    );

    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể lưu bài nộp. Vui lòng thử lại.");
    }

    return {
      payload: res.data,
      message: res.message || "Nộp bài tập thành công!",
    };
  },
};
