import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { ApiResponse } from "@/types/api";
import { aiLogIdParamSchema } from "@/features/admin/ai-logs/schemas/aiLogsSchema";
import { getAdminAiLogDetailServer } from "@/features/admin/ai-logs/services/aiLogsServerService";
import { AiLogDetailItem } from "@/features/admin/ai-logs/types";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/ai-logs/[id]
 * Lazy-load chi tiết Prompt đã gửi, Response thô & Ảnh bài làm của 1 lượt gọi AI
 * Yêu cầu: Chỉ dành riêng cho Quản trị viên (ADMIN)
 */
export async function GET(
  req: Request,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<AiLogDetailItem>>> {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      "Chỉ quản trị viên mới có quyền xem chi tiết nhật ký AI."
    );
    if (!auth.success) {
      return auth.response as NextResponse<ApiResponse<AiLogDetailItem>>;
    }

    const { id } = await params;
    const parsedId = aiLogIdParamSchema.safeParse(id);
    if (!parsedId.success) {
      return apiError(
        parsedId.error.issues[0]?.message || "Mã nhật ký AI không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const detail = await getAdminAiLogDetailServer(parsedId.data);
    if (!detail) {
      return apiError(
        "Không tìm thấy bản ghi nhật ký AI.",
        HttpStatus.NOT_FOUND
      );
    }

    return apiSuccess<AiLogDetailItem>(
      detail,
      "Tải chi tiết nhật ký AI thành công."
    );
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại GET /api/admin/ai-logs/[id]:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi tải chi tiết nhật ký AI.", { cause: err });
  }
}
