import { NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/supabase/db";
import { AuthTokenPayload } from "@/lib/auth/jwt";
import { apiError } from "@/lib/api/response";
import { HttpStatus, UserRole } from "@/constants";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";

export const uuidParamSchema = z.string().trim().min(1, "Mã định danh không hợp lệ.");

export interface AccessibleStudentRecord {
  id: string;
  full_name: string;
  class_id: string | null;
  is_deleted: boolean;
  failed_login_attempts: number | null;
  locked_until: string | null;
}

export type StudentAccessResult =
  | { ok: true; student: AccessibleStudentRecord; allowedClassIds: string[] | null }
  | { ok: false; response: NextResponse };

/**
 * Helper chống IDOR dùng chung cho toàn bộ các API thao tác trên hồ sơ 1 học sinh
 * - Xác thực định danh studentId không rỗng
 * - Chạy song song kiểm tra phạm vi lớp được phân công (React.cache) & hồ sơ học sinh
 * - Giáo viên thường (TEACHER) chỉ được truy cập học sinh thuộc lớp mình phụ trách
 */
export async function assertTeacherCanAccessStudentServer(
  session: AuthTokenPayload,
  studentId: string
): Promise<StudentAccessResult> {
  const parsed = uuidParamSchema.safeParse(studentId);
  if (!parsed.success) {
    return {
      ok: false,
      response: apiError("Mã học sinh không hợp lệ.", HttpStatus.BAD_REQUEST),
    };
  }

  const [access, studentRes] = await Promise.all([
    resolveAuthorizedClassIds(session),
    supabase
      .from("users")
      .select("id, full_name, class_id, is_deleted, failed_login_attempts, locked_until")
      .eq("id", parsed.data)
      .eq("role", UserRole.STUDENT)
      .maybeSingle(),
  ]);

  if (studentRes.error || !studentRes.data) {
    return {
      ok: false,
      response: apiError("Không tìm thấy thông tin học sinh.", HttpStatus.NOT_FOUND),
    };
  }

  const student = studentRes.data as AccessibleStudentRecord;

  if (session.role === UserRole.TEACHER) {
    if (
      !access.authorized ||
      !student.class_id ||
      !access.targetClassIds?.includes(student.class_id)
    ) {
      return {
        ok: false,
        response: apiError(
          "Bạn không được phân công phụ trách lớp của học sinh này.",
          HttpStatus.FORBIDDEN
        ),
      };
    }
  }

  return {
    ok: true,
    student,
    allowedClassIds: access.targetClassIds,
  };
}
