import { supabase } from "@/lib/supabase/db";
import { getAuthSession, AuthTokenPayload } from "@/lib/auth/jwt";
import { UserRole } from "@/constants/auth";
import { logServerError } from "@/lib/utils";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";
import { TeacherExchangeRequestItem } from "@/features/teacher/reward-management/types";

export interface GetTeacherRewardRequestsOptions {
  month?: number;
  year?: number;
  status?: string;
  choiceType?: string;
  classId?: string;
  search?: string;
  throwOnError?: boolean;
}

/**
 * Service tải danh sách yêu cầu đổi quà trên máy chủ (Server Component / Route Handler)
 * - Gộp toàn bộ truy vấn phân quyền + JOIN users/classes vào 1 Postgres RPC duy nhất
 * - Loại bỏ 4 cột audit thừa (hold_tx_id, processed_by, updated_by, updated_at)
 * - Lọc is_deleted = false và phạm vi lớp trực tiếp tại SQL (chống trần 1.000 dòng PostgREST)
 */
export async function getTeacherRewardRequestsServer(
  customSession?: AuthTokenPayload | null,
  options?: GetTeacherRewardRequestsOptions
): Promise<TeacherExchangeRequestItem[]> {
  try {
    const session =
      customSession !== undefined ? customSession : await getAuthSession();

    if (
      !session ||
      (session.role !== UserRole.TEACHER &&
        session.role !== UserRole.SUPER_TEACHER &&
        session.role !== UserRole.ADMIN)
    ) {
      return [];
    }

    const access = await resolveAuthorizedClassIds(session, options?.classId);
    if (!access.authorized) {
      return [];
    }

    const { data, error } = await supabase.rpc("get_teacher_reward_requests", {
      p_class_ids: access.targetClassIds,
      p_month: options?.month ?? null,
      p_year: options?.year ?? null,
      p_status: options?.status ?? null,
      p_choice_type: options?.choiceType ?? null,
      p_search: options?.search ?? null,
    });

    if (error) {
      logServerError("Lỗi RPC get_teacher_reward_requests:", error);
      if (options?.throwOnError) {
        throw error;
      }
      return [];
    }

    if (!Array.isArray(data)) {
      return [];
    }

    return data as TeacherExchangeRequestItem[];
  } catch (err: unknown) {
    logServerError("Lỗi ngoại lệ tại getTeacherRewardRequestsServer:", err);
    if (options?.throwOnError) {
      throw err;
    }
    return [];
  }
}
