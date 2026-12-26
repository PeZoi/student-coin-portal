import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { supabase } from "@/lib/supabase/db";
import { MaybeArray, unwrapFirst } from "@/lib/supabase/helpers";
import { formatDate } from "@/lib/date";
import type {
  CronExecutionStatus,
  CronJobName,
  CronTriggerType,
} from "@/lib/cron/cronLogger";
import { logServerError } from "@/lib/utils";
import { AuthStatus } from "@/constants/auth";
import { getDeviceType, isLocalIpAddress } from "@/lib/auth/authLogger";
import {
  AUDIT_LOGS_DEFAULT_PAGE,
  AUDIT_LOGS_DEFAULT_PAGE_SIZE,
  AUTH_FAILURE_REASON_LABELS,
  EMPTY_AUDIT_LOGS_PAYLOAD,
  SCOPE_TO_ENTITY_TYPES,
  mapEntityTypeToScope,
} from "../constants";
import {
  ActivityLogItem,
  AuditLogsKpiStats,
  AuditLogsPagePayload,
  AuditLogsQueryParams,
  AuthLogAction,
  AuthLogItem,
  CronLogItem,
  LogDeviceType,
  LogUserRole,
} from "../types";

interface AuthLogDbRow {
  id: string;
  user_id: string | null;
  phone_zalo: string;
  role: string;
  auth_action: string;
  status: string;
  failure_reason: string | null;
  ip_address: string;
  location: string | null;
  device_type: string | null;
  created_at: string | null;
}

interface AuditLogDbRow {
  id: string;
  user_name_snapshot: string;
  role: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  description: string;
  ip_address: string | null;
  user_agent: string | null;
  location: string | null;
  device_type: string | null;
  created_at: string | null;
}

interface CronExecutionDbRow {
  id: string;
  job_name: string;
  trigger_type: string;
  status: string;
  affected_count: number;
  failed_count: number;
  summary: string;
  error_message: string | null;
  duration_ms: number;
  created_at: string;
  users: MaybeArray<{ full_name: string | null }>;
}

interface UserNameRow {
  id: string;
  full_name: string;
}

function normalizeRole(role: string): LogUserRole {
  const lowered = role.trim().toLowerCase();
  if (
    lowered === "student" ||
    lowered === "teacher" ||
    lowered === "super_teacher" ||
    lowered === "admin"
  ) {
    return lowered;
  }
  return "student";
}

function normalizeAuthAction(action: string): AuthLogAction {
  const lowered = action.trim().toLowerCase();
  if (lowered === "logout") return "logout";
  if (lowered === "register") return "register";
  return "login";
}

function normalizeDeviceType(device: string | null): LogDeviceType {
  const lowered = (device || "").trim().toLowerCase();
  if (lowered === "mobile" || lowered === "tablet") {
    return lowered;
  }
  return "desktop";
}

function formatRelativeTimeSafe(isoString: string | null): string {
  if (!isoString) return "Vừa xong";
  try {
    return formatDistanceToNow(new Date(isoString), {
      addSuffix: true,
      locale: vi,
    });
  } catch {
    return "";
  }
}

function sanitizeIlikeKeyword(raw: string): string {
  return raw.replace(/[%_,()]/g, " ").trim();
}

/**
 * Lấy 4 chỉ số KPI tổng quan bằng truy vấn đếm siêu nhẹ (head: true)
 */
async function fetchAuditLogsKpiStats(): Promise<AuditLogsKpiStats> {
  const [
    totalAuthRes,
    successAuthRes,
    failedAuthRes,
    totalActivityRes,
    totalCronRes,
  ] = await Promise.all([
    supabase.from("auth_logs").select("id", { count: "exact", head: true }),
    supabase
      .from("auth_logs")
      .select("id", { count: "exact", head: true })
      .eq("status", AuthStatus.SUCCESS),
    supabase
      .from("auth_logs")
      .select("id", { count: "exact", head: true })
      .eq("status", AuthStatus.FAILED),
    supabase.from("audit_logs").select("id", { count: "exact", head: true }),
    supabase
      .from("cron_execution_logs")
      .select("id", { count: "exact", head: true }),
  ]);

  return {
    totalAuthLogs: totalAuthRes.count ?? 0,
    successAuthCount: successAuthRes.count ?? 0,
    failedAuthCount: failedAuthRes.count ?? 0,
    totalActivityLogs: totalActivityRes.count ?? 0,
    totalCronLogs: totalCronRes.count ?? 0,
  };
}

/**
 * Truy vấn trang dữ liệu Nhật ký an ninh trực tiếp trên Server (phân trang DB .range)
 * - Dùng trực tiếp trong Server Component (0ms HTTP round-trip) và GET /api/admin/audit-logs
 */
export async function getAdminAuditLogsServer(
  params: Partial<AuditLogsQueryParams> = {}
): Promise<AuditLogsPagePayload> {
  const tab =
    params.tab === "activity" || params.tab === "cron" ? params.tab : "auth";
  const page = Math.max(1, params.page ?? AUDIT_LOGS_DEFAULT_PAGE);
  const pageSize = Math.min(
    100,
    Math.max(5, params.pageSize ?? AUDIT_LOGS_DEFAULT_PAGE_SIZE)
  );
  const search = sanitizeIlikeKeyword(params.search ?? "");
  const statusFilter = params.status ?? "all";
  const roleFilter = params.role ?? "all";
  const scopeFilter = params.scope ?? "all";
  const cronStatusFilter = params.cronStatus ?? "all";
  const cronJobFilter = params.cronJob ?? "all";

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  try {
    if (tab === "auth") {
      // Nếu có từ khóa tìm kiếm, tìm thêm user_id khớp tên để hỗ trợ tìm theo họ tên học sinh/giáo viên
      let matchingUserIds: string[] = [];
      if (search) {
        const { data: matchedUsers } = await supabase
          .from("users")
          .select("id")
          .ilike("full_name", `%${search}%`)
          .limit(50);

        matchingUserIds = (matchedUsers ?? []).map(
          (u: { id: string }) => u.id
        );
      }

      let authQuery = supabase
        .from("auth_logs")
        .select(
          "id, user_id, phone_zalo, role, auth_action, status, failure_reason, ip_address, location, device_type, created_at",
          { count: "exact" }
        )
        .order("created_at", { ascending: false });

      if (statusFilter === "success") {
        authQuery = authQuery.eq("status", AuthStatus.SUCCESS);
      } else if (statusFilter === "failed") {
        authQuery = authQuery.eq("status", AuthStatus.FAILED);
      }

      if (roleFilter !== "all") {
        authQuery = authQuery.eq("role", roleFilter);
      }

      if (search) {
        const orConditions = [
          `phone_zalo.ilike.%${search}%`,
          `ip_address.ilike.%${search}%`,
          `location.ilike.%${search}%`,
        ];
        if (matchingUserIds.length > 0) {
          orConditions.push(`user_id.in.(${matchingUserIds.join(",")})`);
        }
        authQuery = authQuery.or(orConditions.join(","));
      }

      const [kpiStats, authRes] = await Promise.all([
        fetchAuditLogsKpiStats(),
        authQuery.range(from, to),
      ]);

      if (authRes.error) {
        logServerError("[AuditLogsServer] Lỗi truy vấn auth_logs:", authRes.error);
        return { ...EMPTY_AUDIT_LOGS_PAYLOAD, tab, kpiStats };
      }

      const rows = (authRes.data ?? []) as AuthLogDbRow[];
      const totalItems = authRes.count ?? 0;
      const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

      // Batch lookup tên người dùng cho đúng trang hiện tại (0 N+1 query)
      const uniqueUserIds = Array.from(
        new Set(
          rows
            .map((r) => r.user_id)
            .filter((id): id is string => Boolean(id))
        )
      );

      const userNameMap = new Map<string, string>();
      if (uniqueUserIds.length > 0) {
        const { data: usersData } = await supabase
          .from("users")
          .select("id, full_name")
          .in("id", uniqueUserIds);

        for (const u of (usersData ?? []) as UserNameRow[]) {
          userNameMap.set(u.id, u.full_name);
        }
      }

      const authLogs: AuthLogItem[] = rows.map((row) => {
        const mappedReason = row.failure_reason
          ? AUTH_FAILURE_REASON_LABELS[row.failure_reason] ?? row.failure_reason
          : undefined;

        return {
          id: row.id,
          fullName:
            (row.user_id ? userNameMap.get(row.user_id) : undefined) ||
            "Tài khoản chưa xác định",
          accountIdentifier: row.phone_zalo || "-",
          role: normalizeRole(row.role),
          action: normalizeAuthAction(row.auth_action),
          status:
            row.status.toUpperCase() === AuthStatus.SUCCESS
              ? "success"
              : "failed",
          reasonText: mappedReason,
          ipAddress: row.ip_address || "-",
          location: row.location || "Không xác định",
          deviceType: normalizeDeviceType(row.device_type),
          timestamp: formatDate(row.created_at, "HH:mm dd/MM/yyyy"),
          relativeTime: formatRelativeTimeSafe(row.created_at),
        };
      });

      return {
        tab: "auth",
        authLogs,
        activityLogs: [],
        cronLogs: [],
        kpiStats,
        pagination: {
          page,
          pageSize,
          totalItems,
          totalPages,
        },
      };
    }

    if (tab === "cron") {
      let cronQuery = supabase
        .from("cron_execution_logs")
        .select(
          `
          id,
          job_name,
          trigger_type,
          status,
          affected_count,
          failed_count,
          summary,
          error_message,
          duration_ms,
          created_at,
          users:triggered_by (
            full_name
          )
        `,
          { count: "exact" }
        )
        .order("created_at", { ascending: false });

      if (cronStatusFilter !== "all") {
        cronQuery = cronQuery.eq("status", cronStatusFilter);
      }

      if (cronJobFilter !== "all") {
        cronQuery = cronQuery.eq("job_name", cronJobFilter);
      }

      if (search) {
        cronQuery = cronQuery.or(
          `job_name.ilike.%${search}%,summary.ilike.%${search}%,error_message.ilike.%${search}%`
        );
      }

      const [kpiStats, cronRes] = await Promise.all([
        fetchAuditLogsKpiStats(),
        cronQuery.range(from, to),
      ]);

      if (cronRes.error) {
        logServerError(
          "[AuditLogsServer] Lỗi truy vấn cron_execution_logs:",
          cronRes.error
        );
        return { ...EMPTY_AUDIT_LOGS_PAYLOAD, tab, kpiStats };
      }

      const rows = (cronRes.data ?? []) as CronExecutionDbRow[];
      const totalItems = cronRes.count ?? 0;
      const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

      const cronLogs: CronLogItem[] = rows.map((row) => {
        const actor = unwrapFirst(row.users);
        return {
          id: row.id,
          jobName: row.job_name as CronJobName,
          triggerType: (row.trigger_type === "manual"
            ? "manual"
            : "cron") as CronTriggerType,
          triggeredByName: actor?.full_name?.trim() || null,
          status: row.status as CronExecutionStatus,
          affectedCount: row.affected_count ?? 0,
          failedCount: row.failed_count ?? 0,
          summary: row.summary,
          errorMessage: row.error_message,
          durationMs: row.duration_ms ?? 0,
          timestamp: formatDate(row.created_at, "HH:mm dd/MM/yyyy"),
          relativeTime: formatRelativeTimeSafe(row.created_at),
        };
      });

      return {
        tab: "cron",
        authLogs: [],
        activityLogs: [],
        cronLogs,
        kpiStats,
        pagination: {
          page,
          pageSize,
          totalItems,
          totalPages,
        },
      };
    }

    // TAB 2: Lịch sử thao tác dữ liệu (audit_logs)
    let activityQuery = supabase
      .from("audit_logs")
      .select(
        "id, user_name_snapshot, role, action, entity_type, entity_id, old_values, new_values, description, ip_address, user_agent, location, device_type, created_at",
        { count: "exact" }
      )
      .order("created_at", { ascending: false });

    if (scopeFilter !== "all" && scopeFilter !== "other") {
      activityQuery = activityQuery.in("entity_type", [
        ...SCOPE_TO_ENTITY_TYPES[scopeFilter],
      ]);
    } else if (scopeFilter === "other") {
      const knownEntities = [
        ...SCOPE_TO_ENTITY_TYPES.account_pin,
        ...SCOPE_TO_ENTITY_TYPES.class_assignment,
        ...SCOPE_TO_ENTITY_TYPES.wheel_rewards,
        ...SCOPE_TO_ENTITY_TYPES.system_settings,
      ];
      activityQuery = activityQuery.not(
        "entity_type",
        "in",
        `(${knownEntities.join(",")})`
      );
    }

    if (search) {
      activityQuery = activityQuery.or(
        `user_name_snapshot.ilike.%${search}%,action.ilike.%${search}%,description.ilike.%${search}%,ip_address.ilike.%${search}%,location.ilike.%${search}%`
      );
    }

    const [kpiStats, activityRes] = await Promise.all([
      fetchAuditLogsKpiStats(),
      activityQuery.range(from, to),
    ]);

    if (activityRes.error) {
      logServerError("[AuditLogsServer] Lỗi truy vấn audit_logs:", activityRes.error);
      return { ...EMPTY_AUDIT_LOGS_PAYLOAD, tab, kpiStats };
    }

    const rows = (activityRes.data ?? []) as AuditLogDbRow[];
    const totalItems = activityRes.count ?? 0;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

    // Tra cứu bù vị trí từ auth_logs theo IP cho các bản ghi audit_logs cũ (bảng bất biến)
    const missingLocationIps = Array.from(
      new Set(
        rows
          .filter((r) => !r.location && r.ip_address)
          .map((r) => r.ip_address as string)
      )
    );
    const ipLocationMap = new Map<string, string>();
    if (missingLocationIps.length > 0) {
      const { data: matchedAuthLocations } = await supabase
        .from("auth_logs")
        .select("ip_address, location, created_at")
        .in("ip_address", missingLocationIps)
        .not("location", "is", null)
        .neq("location", "Không xác định")
        .order("created_at", { ascending: false })
        .limit(200);

      for (const entry of (matchedAuthLocations ?? []) as Array<{
        ip_address: string;
        location: string | null;
      }>) {
        if (
          entry.location &&
          !ipLocationMap.has(entry.ip_address)
        ) {
          ipLocationMap.set(entry.ip_address, entry.location);
        }
      }
    }

    const activityLogs: ActivityLogItem[] = rows.map((row) => {
      const ip = row.ip_address?.trim() || null;
      const resolvedLocation =
        row.location?.trim() ||
        (ip ? ipLocationMap.get(ip) : undefined) ||
        (ip && isLocalIpAddress(ip) ? "Localhost" : "Không xác định");
      const resolvedDeviceType: LogDeviceType | null = row.device_type
        ? normalizeDeviceType(row.device_type)
        : row.user_agent
        ? getDeviceType(row.user_agent)
        : null;

      return {
        id: row.id,
        actorName: row.user_name_snapshot || "Quản trị viên",
        actorRole: normalizeRole(row.role),
        actionLabel: row.action,
        scope: mapEntityTypeToScope(row.entity_type),
        entityType: row.entity_type,
        entityId: row.entity_id ?? null,
        description: row.description,
        oldValues: row.old_values ?? null,
        newValues: row.new_values ?? null,
        ipAddress: ip,
        location: resolvedLocation,
        deviceType: resolvedDeviceType,
        userAgent: row.user_agent ?? null,
        timestamp: formatDate(row.created_at, "HH:mm dd/MM/yyyy"),
        relativeTime: formatRelativeTimeSafe(row.created_at),
      };
    });

    return {
      tab: "activity",
      authLogs: [],
      activityLogs,
      cronLogs: [],
      kpiStats,
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
      },
    };
  } catch (err: unknown) {
    logServerError("[AuditLogsServer] Lỗi ngoại lệ getAdminAuditLogsServer:", err);
    return { ...EMPTY_AUDIT_LOGS_PAYLOAD, tab };
  }
}
