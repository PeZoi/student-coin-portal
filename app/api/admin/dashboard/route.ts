import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { ApiResponse } from "@/types/api";
import { getAdminDashboardServer } from "@/features/admin/dashboard/services/adminDashboardServerService";
import type { AdminDashboardPayload } from "@/features/admin/dashboard/types";

/**
 * GET /api/admin/dashboard
 * Tổng hợp KPI sức khỏe hệ thống (Postgres RPC) + Vercel Web Analytics & Speed Insights
 * Yêu cầu: Chỉ dành riêng cho Quản trị viên (ADMIN)
 */
export async function GET(
  req: Request
): Promise<NextResponse<ApiResponse<AdminDashboardPayload>>> {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      "Chỉ quản trị viên mới có quyền truy cập tổng quan hệ thống."
    );
    if (!auth.success) {
      return auth.response as NextResponse<ApiResponse<AdminDashboardPayload>>;
    }

    const payload = await getAdminDashboardServer(auth.session);
    return apiSuccess<AdminDashboardPayload>(
      payload,
      "Tải tổng quan hệ thống thành công."
    );
  } catch (err: unknown) {
    unstable_rethrow(err);
    const errObj = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại GET /api/admin/dashboard:", errObj.message);
    return apiError("Đã xảy ra lỗi máy chủ khi tải tổng quan hệ thống.", {
      cause: err,
    });
  }
}
