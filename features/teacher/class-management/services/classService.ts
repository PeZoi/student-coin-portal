import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import { AppRoutes } from "@/constants/routes";
import {
  TeacherClassItem,
  AvailableTeacherItem,
  ClassStudentItem,
  TeacherAssignedClassItem,
  ClassBatchAction,
} from "@/features/teacher/class-management/types";

export interface UpdatedClassPayload {
  id: string;
  class_name: string;
  is_active: boolean;
}

/**
 * Service quản lý các yêu cầu API Lớp học & Phân công giáo viên
 */
export const teacherClassService = {
  async getClasses(): Promise<TeacherClassItem[]> {
    const res = await http.get<ApiResponse<TeacherClassItem[]>>(
      AppRoutes.API.TEACHER.CLASSES
    );
    return res.data ?? [];
  },

  async createClass(payload: {
    class_name: string;
    is_active: boolean;
  }): Promise<TeacherClassItem> {
    const res = await http.post<ApiResponse<TeacherClassItem>>(
      AppRoutes.API.TEACHER.CLASSES,
      payload
    );
    if (!res.data) {
      throw new Error(res.message || "Không thể tạo lớp học.");
    }
    return res.data;
  },

  async updateClass(
    id: string,
    payload: { class_name?: string; is_active?: boolean }
  ): Promise<UpdatedClassPayload> {
    const res = await http.patch<ApiResponse<UpdatedClassPayload>>(
      AppRoutes.API.TEACHER.CLASS_DETAIL(id),
      payload
    );
    if (!res.data) {
      throw new Error(res.message || "Không thể cập nhật lớp học.");
    }
    return res.data;
  },

  async assignTeachers(
    classId: string,
    teacherIds: string[]
  ): Promise<{ teachers: string[]; teacher_ids: string[] }> {
    const res = await http.put<
      ApiResponse<{ teachers: string[]; teacher_ids: string[] }>
    >(AppRoutes.API.TEACHER.CLASS_TEACHERS(classId), {
      teacher_ids: teacherIds,
    });

    if (!res.data) {
      throw new Error(
        res.message || "Không thể cập nhật phân công giáo viên."
      );
    }
    return res.data;
  },

  async deleteClass(id: string, permanent = false): Promise<void> {
    const baseUrl = AppRoutes.API.TEACHER.CLASS_DETAIL(id);
    const url = `${baseUrl}${permanent ? "?permanent=true" : ""}`;
    const res = await http.delete<ApiResponse<null>>(url);
    if (!res.success) {
      throw new Error(res.message || "Không thể xóa lớp học.");
    }
  },

  async restoreClass(id: string): Promise<void> {
    const res = await http.post<ApiResponse<null>>(
      AppRoutes.API.TEACHER.CLASS_RESTORE(id)
    );
    if (!res.success) {
      throw new Error(res.message || "Không thể khôi phục lớp học.");
    }
  },

  async batchAction(
    ids: string[],
    action: ClassBatchAction
  ): Promise<{ count: number; action: ClassBatchAction }> {
    const res = await http.post<
      ApiResponse<{ count: number; action: ClassBatchAction }>
    >(AppRoutes.API.TEACHER.BATCH, { ids, action });
    if (!res.success) {
      throw new Error(res.message || "Không thể thực hiện thao tác hàng loạt.");
    }
    return res.data ?? { count: 0, action };
  },

  async getAvailableTeachers(): Promise<AvailableTeacherItem[]> {
    const res = await http.get<ApiResponse<AvailableTeacherItem[]>>(
      AppRoutes.API.TEACHER.TEACHERS
    );
    return res.data ?? [];
  },

  async getClassStudents(classId: string): Promise<ClassStudentItem[]> {
    const res = await http.get<ApiResponse<ClassStudentItem[]>>(
      AppRoutes.API.TEACHER.CLASS_STUDENTS(classId)
    );
    return res.data ?? [];
  },

  async getMyClasses(): Promise<TeacherAssignedClassItem[]> {
    const res = await http.get<ApiResponse<TeacherAssignedClassItem[]>>(
      AppRoutes.API.TEACHER.MY_CLASSES
    );
    return res.data ?? [];
  },
};
