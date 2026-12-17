import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { batchMissionActionSchema } from "@/features/teacher/mission-management/schemas/missionSchemas";
import {
  assertTeacherCanManageMissionsServer,
  safeDeleteMissionServer,
} from "@/features/teacher/mission-management/services/missionServerService";

/**
 * POST /api/teacher/missions/batch
 * Thao tác hàng loạt bài tập (Kích hoạt, Tạm đóng, Xóa mềm, Khôi phục, Xóa vĩnh viễn)
 * - Kiểm tra phân quyền sở hữu lớp cho toàn bộ danh sách `ids` (Chống IDOR)
 * - Chạy song song `safe_delete_mission` bằng `Promise.allSettled`
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền thực hiện thao tác hàng loạt trên bài tập."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, batchMissionActionSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { action, ids } = validation.data;

    if (action === "delete_permanent") {
      if (session.role !== UserRole.ADMIN) {
        return apiError(
          "Chỉ Quản trị viên tối cao mới có quyền xóa vĩnh viễn hàng loạt.",
          HttpStatus.FORBIDDEN
        );
      }

      const { error: subError } = await supabase
        .from("homework_submissions")
        .delete()
        .in("mission_id", ids);

      if (subError) {
        return apiError(
          "Không thể xóa bài nộp liên quan trước khi xóa vĩnh viễn bài tập.",
          { cause: subError }
        );
      }

      const { error } = await supabase.from("missions").delete().in("id", ids);
      if (error) {
        return apiError("Không thể xóa vĩnh viễn bài tập hàng loạt.", {
          cause: error,
        });
      }

      return apiSuccess(
        { affectedCount: ids.length },
        `Đã xóa vĩnh viễn ${ids.length} bài tập khỏi hệ thống.`
      );
    }

    const access = await assertTeacherCanManageMissionsServer(session, ids);
    if (!access.allowed) {
      return apiError(
        access.message ||
          "Bạn không có quyền thao tác hàng loạt trên bài tập của lớp khác.",
        access.status || HttpStatus.FORBIDDEN
      );
    }

    const nowIso = new Date().toISOString();

    if (action === "activate") {
      const { error } = await supabase
        .from("missions")
        .update({
          is_active: true,
          updated_by: session.userId,
          updated_at: nowIso,
        })
        .in("id", ids);

      if (error) {
        return apiError("Không thể kích hoạt bài tập hàng loạt.", {
          cause: error,
        });
      }
      return apiSuccess(
        { affectedCount: ids.length },
        `Đã mở nhận bài cho ${ids.length} bài tập!`
      );
    }

    if (action === "deactivate") {
      const { error } = await supabase
        .from("missions")
        .update({
          is_active: false,
          updated_by: session.userId,
          updated_at: nowIso,
        })
        .in("id", ids);

      if (error) {
        return apiError("Không thể tạm đóng bài tập hàng loạt.", {
          cause: error,
        });
      }
      return apiSuccess(
        { affectedCount: ids.length },
        `Đã tạm đóng ${ids.length} bài tập.`
      );
    }

    if (action === "delete_soft") {
      const settled = await Promise.allSettled(
        ids.map((id) => safeDeleteMissionServer(id, session.userId))
      );
      const successCount = settled.filter(
        (r) => r.status === "fulfilled"
      ).length;

      return apiSuccess(
        { affectedCount: successCount },
        `Đã xử lý xóa ${successCount} bài tập.`
      );
    }

    if (action === "restore") {
      const { error } = await supabase
        .from("missions")
        .update({
          is_deleted: false,
          is_active: true,
          deleted_at: null,
          deleted_by: null,
          updated_by: session.userId,
          updated_at: nowIso,
        })
        .in("id", ids);

      if (error) {
        return apiError("Không thể khôi phục bài tập hàng loạt.", {
          cause: error,
        });
      }
      return apiSuccess(
        { affectedCount: ids.length },
        `Đã khôi phục ${ids.length} bài tập!`
      );
    }

    return apiError("Hành động không hợp lệ.", HttpStatus.BAD_REQUEST);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/missions/batch:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi xử lý thao tác hàng loạt.", {
      cause: err,
    });
  }
}
