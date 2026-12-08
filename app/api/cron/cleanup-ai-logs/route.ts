import { HttpStatus } from "@/constants";
import { SYSTEM_SETTING_DB_KEYS } from "@/features/admin/system-settings/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { verifyCronAuthorization } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

const DEFAULT_AI_LOG_PAYLOAD_RETENTION_DAYS = 30;

async function handleCleanupAiLogs(req: Request) {
  try {
    const auth = verifyCronAuthorization(req);
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const rawDays = Number(searchParams.get("days"));

    let retentionDays = DEFAULT_AI_LOG_PAYLOAD_RETENTION_DAYS;
    if (Number.isFinite(rawDays) && rawDays >= 1) {
      retentionDays = Math.min(365, Math.trunc(rawDays));
    } else {
      const { data: settingRow } = await supabase
        .from("system_settings")
        .select("value")
        .eq("key", SYSTEM_SETTING_DB_KEYS.DATA_RETENTION_SETTING)
        .maybeSingle();

      const settingValue =
        settingRow?.value && typeof settingRow.value === "object"
          ? (settingRow.value as Record<string, unknown>)
          : null;

      if (settingValue?.auto_cleanup_enabled === false) {
        return apiSuccess(
          { skipped: true, purgedCount: 0 },
          "Tự động dọn dẹp dữ liệu cũ đang tắt trong Cài đặt hệ thống."
        );
      }

      const configuredDays = Number(settingValue?.ai_logs_days);
      if (Number.isFinite(configuredDays) && configuredDays >= 7) {
        retentionDays = Math.min(365, Math.trunc(configuredDays));
      }
    }

    const { data, error } = await supabase.rpc(
      "purge_expired_ai_grading_log_payloads",
      { retention_days: retentionDays }
    );

    if (error) {
      console.error("[Cron Cleanup AI Logs] Lỗi RPC:", error.message);
      return apiError(
        "Không thể dọn nội dung log AI cũ.",
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }

    const purgedCount = typeof data === "number" ? data : 0;
    return apiSuccess(
      { retentionDays, purgedCount },
      `Đã dọn nội dung chi tiết của ${purgedCount} bản ghi log AI cũ hơn ${retentionDays} ngày (vẫn giữ nguyên số liệu KPI).`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("[Cron Cleanup AI Logs] Lỗi ngoại lệ:", error.message);
    return apiError(
      "Đã xảy ra lỗi máy chủ khi dọn log AI cũ.",
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }
}

export async function GET(req: Request) {
  return handleCleanupAiLogs(req);
}

export async function POST(req: Request) {
  return handleCleanupAiLogs(req);
}
