import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import { AppRoutes } from "@/constants/routes";
import {
  AdjustCoinsValues,
  StudentBatchAction,
  StudentCoinTransactionsData,
  StudentFormValues,
  StudentItem,
} from "@/features/teacher/student-management/types";

/**
 * Service quản lý các yêu cầu API Học sinh & Hồ sơ lớp học (Client Service)
 */
export const teacherStudentService = {
  async getManageStudents(): Promise<StudentItem[]> {
    const res = await http.get<ApiResponse<StudentItem[]>>(
      AppRoutes.API.TEACHER.STUDENTS
    );
    return res.data ?? [];
  },

  async createStudent(payload: StudentFormValues): Promise<StudentItem> {
    const res = await http.post<ApiResponse<StudentItem>>(
      AppRoutes.API.TEACHER.STUDENTS,
      payload
    );
    if (!res.data) {
      throw new Error(res.message || "Không thể tạo hồ sơ học sinh.");
    }
    return res.data;
  },

  async updateStudent(
    id: string,
    payload: Partial<StudentFormValues>
  ): Promise<StudentItem> {
    const res = await http.patch<ApiResponse<StudentItem>>(
      AppRoutes.API.TEACHER.STUDENT_DETAIL(id),
      payload
    );
    if (!res.data) {
      throw new Error(res.message || "Không thể cập nhật hồ sơ học sinh.");
    }
    return res.data;
  },

  async deleteStudent(id: string, permanent: boolean = false): Promise<string> {
    const query = permanent ? "?permanent=true" : "";
    const res = await http.delete<ApiResponse<null>>(
      `${AppRoutes.API.TEACHER.STUDENT_DETAIL(id)}${query}`
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể xóa hồ sơ học sinh.");
    }
    return res.message || "Đã xóa hồ sơ học sinh.";
  },

  async restoreStudent(id: string): Promise<string> {
    const res = await http.post<ApiResponse<null>>(
      AppRoutes.API.TEACHER.STUDENT_RESTORE(id)
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể khôi phục hồ sơ học sinh.");
    }
    return res.message || "Đã khôi phục hồ sơ học sinh.";
  },

  async changeClass(
    studentId: string,
    newClassId: string,
    resetProgress: boolean = false
  ): Promise<{ new_class_id: string | null; class_name: string }> {
    const res = await http.post<
      ApiResponse<{ new_class_id: string | null; class_name: string }>
    >(AppRoutes.API.TEACHER.STUDENT_CHANGE_CLASS(studentId), {
      new_class_id: newClassId || null,
      reset_progress: resetProgress,
    });
    if (!res.data) {
      throw new Error(res.message || "Không thể chuyển lớp học cho học sinh.");
    }
    return res.data;
  },

  async batchChangeClass(
    studentIds: string[],
    newClassId: string,
    resetProgress: boolean = false
  ): Promise<{
    updated_count: number;
    new_class_id: string | null;
    class_name: string;
  }> {
    const res = await http.post<
      ApiResponse<{
        updated_count: number;
        new_class_id: string | null;
        class_name: string;
      }>
    >(AppRoutes.API.TEACHER.STUDENT_BATCH_CHANGE_CLASS, {
      student_ids: studentIds,
      new_class_id: newClassId || null,
      reset_progress: resetProgress,
    });
    if (!res.data) {
      throw new Error(
        res.message || "Không thể chuyển lớp hàng loạt cho học sinh."
      );
    }
    return res.data;
  },

  async batchAction(
    studentIds: string[],
    action: StudentBatchAction
  ): Promise<{ affected_count: number; message: string }> {
    const res = await http.post<ApiResponse<{ affected_count: number }>>(
      AppRoutes.API.TEACHER.STUDENT_BATCH,
      {
        student_ids: studentIds,
        action,
      }
    );
    if (!res.success || !res.data) {
      throw new Error(
        res.message || "Không thể thực hiện thao tác hàng loạt."
      );
    }
    return {
      affected_count: res.data.affected_count,
      message: res.message || "Đã xử lý hàng loạt thành công!",
    };
  },

  async adjustCoins(payload: AdjustCoinsValues): Promise<{
    student_id: string;
    new_coins: number;
    new_spins: number;
    new_total_earned: number;
  }> {
    const res = await http.post<
      ApiResponse<{
        student_id: string;
        new_coins: number;
        new_spins: number;
        new_total_earned: number;
      }>
    >(AppRoutes.API.TEACHER.STUDENT_ADJUST_COINS(payload.student_id), {
      type: payload.type,
      amount: payload.amount,
      spins_change: payload.spins_change ?? 0,
      reason: payload.reason,
      tx_type: payload.tx_type,
    });
    if (!res.data) {
      throw new Error(
        res.message || "Không thể điều chỉnh xu / lượt quay cho học sinh."
      );
    }
    return res.data;
  },

  async resetPin(studentId: string, newPin: string): Promise<void> {
    const res = await http.post<ApiResponse<null>>(
      AppRoutes.API.TEACHER.STUDENT_RESET_PIN(studentId),
      { new_pin: newPin }
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể đặt lại mã PIN cho học sinh.");
    }
  },

  async toggleStatus(studentId: string, isActive: boolean): Promise<void> {
    const res = await http.patch<ApiResponse<null>>(
      AppRoutes.API.TEACHER.STUDENT_STATUS(studentId),
      { is_active: isActive }
    );
    if (!res.success) {
      throw new Error(
        res.message || "Không thể cập nhật trạng thái hoạt động."
      );
    }
  },

  async unlockStudent(
    studentId: string
  ): Promise<{ student_id: string; unlocked: boolean }> {
    const res = await http.post<
      ApiResponse<{ student_id: string; unlocked: boolean }>
    >(AppRoutes.API.TEACHER.STUDENT_UNLOCK(studentId));
    if (!res.data) {
      throw new Error(res.message || "Không thể mở khóa tài khoản học sinh.");
    }
    return res.data;
  },

  async getCoinTransactions(
    studentId: string,
    page = 1,
    limit = 15
  ): Promise<StudentCoinTransactionsData> {
    const res = await http.get<ApiResponse<StudentCoinTransactionsData>>(
      `${AppRoutes.API.TEACHER.STUDENT_COIN_TRANSACTIONS(studentId)}?page=${page}&limit=${limit}`
    );
    if (!res.data) {
      throw new Error(
        res.message || "Không thể tải lịch sử giao dịch ví xu."
      );
    }
    return res.data;
  },
};
