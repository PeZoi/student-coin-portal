import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import { AppRoutes } from "@/constants/routes";
import {
  LevelThresholdDto,
  StudentBagFoodDto,
  StudentOwnedPetDto,
} from "@/features/student/pets/types";
import {
  TeacherRosterStudent,
  MonthlyExchangeRequestItem,
  RosterAssignedMissionItem,
  RosterPetExpLogsPageResponse,
  BatchAdjustCoinsPayload,
  BatchInitCoinsPayload,
  AdjustedStudentCoinItem,
} from "../types";

export interface StudentPetsBagResponse {
  ownedPets: StudentOwnedPetDto[];
  foods: StudentBagFoodDto[];
  levelConfigs: LevelThresholdDto[];
}

export interface StudentAssignedMissionsResponse {
  summary: {
    total: number;
    completed: number;
    pending: number;
    unsubmitted: number;
    exempt: number;
    total_earned_coins: number;
  };
  items: RosterAssignedMissionItem[];
  pagination: {
    total: number;
    has_more: boolean;
  };
}

export interface StudentExchangeRequestsResponse {
  requests: MonthlyExchangeRequestItem[];
}

/**
 * Service gọi API danh sách học sinh theo lớp, tiến độ bài tập, đổi quà & thú cưng (Client)
 */
export const studentRosterService = {
  async getRosterStudents(
    classId?: string,
    search?: string
  ): Promise<TeacherRosterStudent[]> {
    const params = new URLSearchParams();
    if (classId) params.append("classId", classId);
    if (search) params.append("search", search);

    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await http.get<ApiResponse<TeacherRosterStudent[]>>(
      `${AppRoutes.API.TEACHER.ROSTER}${qs}`
    );
    return res.data ?? [];
  },

  async batchAdjustCoins(
    payload: BatchAdjustCoinsPayload
  ): Promise<{ items: AdjustedStudentCoinItem[]; message?: string }> {
    const res = await http.post<ApiResponse<{ items: AdjustedStudentCoinItem[] }>>(
      AppRoutes.API.TEACHER.STUDENT_BATCH_ADJUST_COINS,
      payload
    );
    return {
      items: res.data?.items ?? [],
      message: res.message,
    };
  },

  async batchInitCoins(
    payload: BatchInitCoinsPayload
  ): Promise<{ items: AdjustedStudentCoinItem[]; message?: string }> {
    const res = await http.post<ApiResponse<{ items: AdjustedStudentCoinItem[] }>>(
      AppRoutes.API.TEACHER.STUDENT_BATCH_INIT_COINS,
      payload
    );
    return {
      items: res.data?.items ?? [],
      message: res.message,
    };
  },

  async getStudentAssignedMissions(
    studentId: string,
    page: number = 1,
    limit: number = 10,
    status: string = "all"
  ): Promise<StudentAssignedMissionsResponse> {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      status,
    });

    const res = await http.get<ApiResponse<StudentAssignedMissionsResponse>>(
      `${AppRoutes.API.TEACHER.STUDENT_ASSIGNED_MISSIONS(studentId)}?${params.toString()}`
    );

    if (!res.data) {
      throw new Error(
        res.message || "Không thể tải danh sách bài tập của học sinh."
      );
    }
    return res.data;
  },

  async toggleExemptMission(
    studentId: string,
    missionId: string,
    isExempt: boolean
  ): Promise<void> {
    await http.patch<ApiResponse<unknown>>(
      AppRoutes.API.TEACHER.STUDENT_ASSIGNED_MISSION_EXEMPT(
        studentId,
        missionId
      ),
      { is_exempt: isExempt }
    );
  },

  async getStudentExchangeRequests(
    studentId: string
  ): Promise<StudentExchangeRequestsResponse> {
    const res = await http.get<ApiResponse<StudentExchangeRequestsResponse>>(
      AppRoutes.API.TEACHER.STUDENT_EXCHANGE_REQUESTS(studentId)
    );

    if (!res.data) {
      throw new Error(
        res.message || "Không thể tải lịch sử đổi quà của học sinh."
      );
    }
    return res.data;
  },

  async getStudentPetsBag(studentId: string): Promise<StudentPetsBagResponse> {
    const res = await http.get<ApiResponse<StudentPetsBagResponse>>(
      AppRoutes.API.TEACHER.STUDENT_PETS(studentId)
    );

    if (!res.data) {
      throw new Error(
        res.message || "Không thể tải túi đồ thú cưng của học sinh."
      );
    }
    return res.data;
  },

  async getStudentPetExpLogs(
    studentId: string,
    studentPetId: string,
    page: number = 1,
    pageSize: number = 15
  ): Promise<RosterPetExpLogsPageResponse> {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });

    const res = await http.get<ApiResponse<RosterPetExpLogsPageResponse>>(
      `${AppRoutes.API.TEACHER.STUDENT_PET_EXP_LOGS(studentId, studentPetId)}?${params.toString()}`
    );

    if (!res.data) {
      throw new Error(
        res.message || "Không thể tải nhật ký nhận EXP của thú cưng."
      );
    }
    return res.data;
  },
};
