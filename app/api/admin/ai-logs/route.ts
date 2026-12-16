import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { ApiResponse } from "@/types/api";
import { aiLogsQuerySchema } from "@/features/admin/ai-logs/schemas/aiLogsSchema";
import { getAdminAiLogsServer } from "@/features/admin/ai-logs/services/aiLogsServerService";
import { AiLogsPagePayload } from "@/features/admin/ai-logs/types";

/**
 * GET /api/admin/ai-logs
 * Lấy danh sách Nhật ký AI Chấm bài & Thống kê lỗi AI bắt nhầm (phân trang trên Server)
 * Yêu cầu: Chỉ dành riêng cho Quản trị viên (ADMIN)
 */
export async function GET(
  req: Request
): Promise<NextResponse<ApiResponse<AiLogsPagePayload>>> {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      "Chỉ quản trị viên mới có quyền truy cập nhật ký AI."
    );
    if (!auth.success) {
      return auth.response as NextResponse<ApiResponse<AiLogsPagePayload>>;
    }

    const { searchParams } = new URL(req.url);
    const parsed = aiLogsQuerySchema.safeParse({
      tab: searchParams.get("tab") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      submissionType: searchParams.get("submissionType") ?? undefined,
      triggerSource: searchParams.get("triggerSource") ?? undefined,
      range: searchParams.get("range") ?? undefined,
      errorType: searchParams.get("errorType") ?? undefined,
      severity: searchParams.get("severity") ?? undefined,
    });

    if (!parsed.success) {
      return apiError(
        "Tham số truy vấn nhật ký AI không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const payload = await getAdminAiLogsServer(parsed.data);
    return apiSuccess<AiLogsPagePayload>(
      payload,
      "Tải nhật ký AI chấm bài thành công."
    );
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại GET /api/admin/ai-logs:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi tải nhật ký AI.", { cause: err });
  }
}
