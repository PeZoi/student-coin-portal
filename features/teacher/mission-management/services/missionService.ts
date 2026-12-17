import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import { AppRoutes } from "@/constants/routes";
import {
  TeacherMissionItem,
  MissionFormValues,
  MissionStudentProgressItem,
  MissionBatchActionType,
} from "../types";

export interface GetMissionsParams {
  classId?: string;
  status?: string;
  search?: string;
}

/**
 * Service Client quản lý các yêu cầu API Bài tập phía Giáo viên
 * - Rút gọn toàn bộ kiểu trả về khớp chính xác những trường UI sử dụng
 */
export const missionService = {
  async getMissions(params?: GetMissionsParams): Promise<TeacherMissionItem[]> {
    const searchParams = new URLSearchParams();
    if (params?.classId && params.classId !== "all") {
      searchParams.set("classId", params.classId);
    }
    if (params?.status && params.status !== "all") {
      searchParams.set("status", params.status);
    }
    if (params?.search && params.search.trim()) {
      searchParams.set("search", params.search.trim());
    }

    const queryString = searchParams.toString();
    const url = queryString
      ? `${AppRoutes.API.TEACHER.MISSIONS}?${queryString}`
      : AppRoutes.API.TEACHER.MISSIONS;

    const res = await http.get<ApiResponse<TeacherMissionItem[]>>(url);
    return res.data ?? [];
  },

  async createMission(
    payload: MissionFormValues
  ): Promise<{ ids: string[]; count: number }> {
    const res = await http.post<ApiResponse<{ ids: string[]; count: number }>>(
      AppRoutes.API.TEACHER.MISSIONS,
      payload
    );
    if (!res.data?.ids?.length) {
      throw new Error(res.message || "Không thể tạo bài tập mới.");
    }
    return res.data;
  },

  async updateMission(
    id: string,
    payload: Partial<MissionFormValues>
  ): Promise<void> {
    await http.put<ApiResponse<null>>(
      AppRoutes.API.TEACHER.MISSION_DETAIL(id),
      payload
    );
  },

  async toggleMissionStatus(id: string, isActive: boolean): Promise<void> {
    await http.patch<ApiResponse<null>>(
      AppRoutes.API.TEACHER.MISSION_STATUS(id),
      { is_active: isActive }
    );
  },

  async deleteMission(id: string): Promise<{ resultType: string }> {
    const res = await http.delete<ApiResponse<{ resultType: string }>>(
      AppRoutes.API.TEACHER.MISSION_DETAIL(id)
    );
    if (!res.data) {
      throw new Error(res.message || "Không thể xóa bài tập.");
    }
    return res.data;
  },

  async restoreMission(id: string): Promise<void> {
    await http.post<ApiResponse<null>>(
      AppRoutes.API.TEACHER.MISSION_RESTORE(id),
      {}
    );
  },

  async permanentDeleteMission(id: string): Promise<void> {
    await http.delete<ApiResponse<null>>(
      AppRoutes.API.TEACHER.MISSION_PERMANENT(id)
    );
  },

  async batchActions(
    action: MissionBatchActionType,
    ids: string[]
  ): Promise<{ affectedCount: number }> {
    const res = await http.post<ApiResponse<{ affectedCount: number }>>(
      AppRoutes.API.TEACHER.MISSION_BATCH,
      { action, ids }
    );
    if (!res.data) {
      throw new Error(res.message || "Không thể thực hiện thao tác hàng loạt.");
    }
    return res.data;
  },

  async getMissionProgress(id: string): Promise<MissionStudentProgressItem[]> {
    const res = await http.get<ApiResponse<MissionStudentProgressItem[]>>(
      AppRoutes.API.TEACHER.MISSION_PROGRESS(id)
    );
    return res.data ?? [];
  },

  async toggleExemptStudent(
    missionId: string,
    studentId: string,
    isExempt: boolean
  ): Promise<void> {
    await http.patch<ApiResponse<null>>(
      AppRoutes.API.TEACHER.MISSION_PROGRESS(missionId),
      {
        student_id: studentId,
        is_exempt: isExempt,
      }
    );
  },
};
