import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import { AppRoutes } from "@/constants/routes";
import {
  TeacherStaffItem,
  AvailableClassItem,
  TeacherFormValues,
  TeacherBatchAction,
  ManageableStaffRole,
  TeacherAssignedClassMeta,
} from "@/features/teacher/teacher-management/types";

export interface UpdatedTeacherPayload {
  id: string;
  full_name: string;
  email: string | null;
  phone_zalo: string | null;
  role: ManageableStaffRole;
  is_active: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
}

export interface AssignedTeacherClassesResult {
  assigned_classes: string[];
  assigned_class_ids: string[];
  assigned_class_items?: TeacherAssignedClassMeta[];
}

/**
 * Service quản lý các yêu cầu API Nhân sự Giáo viên & Phân công
 */
export const teacherStaffService = {
  async getManageTeachers(): Promise<TeacherStaffItem[]> {
    const res = await http.get<ApiResponse<TeacherStaffItem[]>>(
      `${AppRoutes.API.TEACHER.STAFF}?scope=manage`
    );
    return res.data ?? [];
  },

  async getAvailableClasses(): Promise<AvailableClassItem[]> {
    const res = await http.get<ApiResponse<AvailableClassItem[]>>(
      AppRoutes.API.TEACHER.STAFF_AVAILABLE_CLASSES
    );
    return res.data ?? [];
  },

  async createTeacher(payload: TeacherFormValues): Promise<TeacherStaffItem> {
    const res = await http.post<ApiResponse<TeacherStaffItem>>(
      AppRoutes.API.TEACHER.STAFF,
      payload
    );
    if (!res.data) {
      throw new Error(res.message || "Không thể tạo tài khoản giáo viên.");
    }
    return res.data;
  },

  async updateTeacher(
    id: string,
    payload: Partial<Omit<TeacherFormValues, "username" | "password">> & {
      is_active?: boolean;
      role?: ManageableStaffRole;
    }
  ): Promise<UpdatedTeacherPayload> {
    const res = await http.patch<ApiResponse<UpdatedTeacherPayload>>(
      AppRoutes.API.TEACHER.STAFF_DETAIL(id),
      payload
    );
    if (!res.data) {
      throw new Error(res.message || "Không thể cập nhật thông tin giáo viên.");
    }
    return res.data;
  },

  async assignClasses(
    teacherId: string,
    classIds: string[]
  ): Promise<AssignedTeacherClassesResult> {
    const res = await http.put<ApiResponse<AssignedTeacherClassesResult>>(
      AppRoutes.API.TEACHER.STAFF_CLASSES(teacherId),
      { class_ids: classIds }
    );
    if (!res.data) {
      throw new Error(res.message || "Không thể cập nhật phân công lớp học.");
    }
    return res.data;
  },

  async resetPassword(teacherId: string, newPassword: string): Promise<void> {
    const res = await http.post<ApiResponse<null>>(
      AppRoutes.API.TEACHER.STAFF_RESET_PASSWORD(teacherId),
      { new_password: newPassword }
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể đặt lại mật khẩu.");
    }
  },

  async unlockTeacher(teacherId: string): Promise<void> {
    const res = await http.post<ApiResponse<null>>(
      AppRoutes.API.TEACHER.STAFF_UNLOCK(teacherId)
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể mở khóa đăng nhập.");
    }
  },

  async deleteTeacher(id: string, permanent = false): Promise<void> {
    const baseUrl = AppRoutes.API.TEACHER.STAFF_DETAIL(id);
    const url = `${baseUrl}${permanent ? "?permanent=true" : ""}`;
    const res = await http.delete<ApiResponse<null>>(url);
    if (!res.success) {
      throw new Error(res.message || "Không thể xóa tài khoản giáo viên.");
    }
  },

  async restoreTeacher(id: string): Promise<void> {
    const res = await http.post<ApiResponse<null>>(
      AppRoutes.API.TEACHER.STAFF_RESTORE(id)
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể khôi phục tài khoản giáo viên.");
    }
  },

  async batchAction(
    ids: string[],
    action: TeacherBatchAction
  ): Promise<{ count: number; action: TeacherBatchAction }> {
    const res = await http.post<
      ApiResponse<{ count: number; action: TeacherBatchAction }>
    >(AppRoutes.API.TEACHER.STAFF_BATCH, { ids, action });
    if (!res.success) {
      throw new Error(
        res.message || "Không thể thực hiện thao tác hàng loạt."
      );
    }
    return res.data ?? { count: 0, action };
  },
};
