import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import { AppRoutes } from "@/constants/routes";
import { StudentPetBagInitialData } from "@/features/student/pets/types";
import {
  TeacherRosterStudent,
  MonthlyExchangeRequestItem,
  RosterAssignedMissionItem,
  RosterPetExpLogsPageResponse,
} from "../types";

export interface StudentPetsBagResponse extends StudentPetBagInitialData {
  student: {
    id: string;
    full_name: string;
  };
}

export interface StudentAssignedMissionsResponse {
  student: {
    id: string;
    full_name: string;
    class_id?: string;
    class_name?: string;
  };
  summary: {
    total: number;
    completed: number;
    pending: number;
    unsubmitted: number;
    total_earned_coins: number;
  };
  items: RosterAssignedMissionItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    has_more: boolean;
  };
}

export interface StudentExchangeRequestsResponse {
  student: {
    id: string;
    full_name: string;
  };
  requests: MonthlyExchangeRequestItem[];
}

/**
 * Service gọi API danh sách học sinh theo lớp, tiến độ bài tập & đổi quà (Client)
 */
export const studentRosterService = {
  /**
   * Lấy danh sách học sinh theo lớp (dùng cho SWR revalidate)
   */
  async getRosterStudents(classId?: string, search?: string): Promise<TeacherRosterStudent[]> {
    const params = new URLSearchParams();
    if (classId) params.append("classId", classId);
    if (search) params.append("search", search);

    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await http.get<ApiResponse<TeacherRosterStudent[]>>(
      `${AppRoutes.API.TEACHER.ROSTER}${qs}`
    );
    return res.data ?? [];
  },

  /**
   * Lấy danh sách bài tập đã giao phân trang của học sinh
   */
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
      throw new Error(res.message || "Không thể tải danh sách bài tập của học sinh.");
    }
    return res.data;
  },

  /**
   * Bật / tắt miễn làm một bài tập cho học sinh
   */
  async toggleExemptMission(
    studentId: string,
    missionId: string,
    isExempt: boolean
  ): Promise<{ student_id: string; mission_id: string; status: string }> {
    const res = await http.patch<
      ApiResponse<{ student_id: string; mission_id: string; status: string }>
    >(
      AppRoutes.API.TEACHER.STUDENT_ASSIGNED_MISSION_EXEMPT(studentId, missionId),
      {
        is_exempt: isExempt,
      }
    );

    if (!res.data) {
      throw new Error(res.message || "Không thể cập nhật trạng thái bài tập.");
    }
    return res.data;
  },

  /**
   * Lấy lịch sử yêu cầu đổi quà tháng của học sinh
   */
  async getStudentExchangeRequests(
    studentId: string
  ): Promise<StudentExchangeRequestsResponse> {
    const res = await http.get<ApiResponse<StudentExchangeRequestsResponse>>(
      AppRoutes.API.TEACHER.STUDENT_EXCHANGE_REQUESTS(studentId)
    );

    if (!res.data) {
      throw new Error(res.message || "Không thể tải lịch sử đổi quà của học sinh.");
    }
    return res.data;
  },

  /**
   * Lấy túi đồ thú cưng & thực phẩm của học sinh
   */
  async getStudentPetsBag(studentId: string): Promise<StudentPetsBagResponse> {
    const res = await http.get<ApiResponse<StudentPetsBagResponse>>(
      AppRoutes.API.TEACHER.STUDENT_PETS(studentId)
    );

    if (!res.data) {
      throw new Error(res.message || "Không thể tải túi đồ thú cưng của học sinh.");
    }
    return res.data;
  },

  /**
   * Lấy nhật ký nhận EXP phân trang của một thú cưng thuộc học sinh
   */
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
      throw new Error(res.message || "Không thể tải nhật ký nhận EXP của thú cưng.");
    }
    return res.data;
  },
};
