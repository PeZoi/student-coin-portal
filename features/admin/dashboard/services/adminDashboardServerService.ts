import { UserRole } from "@/constants";
import { AuthTokenPayload } from "@/lib/auth/jwt";
import { supabase } from "@/lib/supabase/db";
import { getAuthSecurityConfig } from "@/lib/system/serverConfig";
import { logServerError } from "@/lib/utils";
import { ADMIN_DASHBOARD_EMPTY_DB } from "../constants";
import type { AdminDashboardPayload, AdminDbSummaryPayload } from "../types";
import { getVercelAnalyticsSummaryServer } from "./vercelAnalyticsServerService";

/**
 * Server Service: Gom dữ liệu tổng quan Admin Dashboard (1 RPC DB + Vercel Analytics song song)
 */
export async function getAdminDashboardServer(
  session: AuthTokenPayload
): Promise<AdminDashboardPayload> {
  if (!session || session.role !== UserRole.ADMIN) {
    throw new Error("Chỉ quản trị viên mới có quyền truy cập trang này.");
  }

  const authSecurity = await getAuthSecurityConfig();
  const maxFailedAttempts = authSecurity.max_failed_attempts ?? 5;

  const [rpcRes, vercel] = await Promise.all([
    supabase.rpc("get_admin_dashboard_summary", {
      p_max_failed_attempts: maxFailedAttempts,
    }),
    getVercelAnalyticsSummaryServer(),
  ]);

  if (rpcRes.error || !rpcRes.data) {
    logServerError("Lỗi RPC get_admin_dashboard_summary:", rpcRes.error);
    return {
      db: ADMIN_DASHBOARD_EMPTY_DB,
      vercel,
    };
  }

  return {
    db: rpcRes.data as AdminDbSummaryPayload,
    vercel,
  };
}
