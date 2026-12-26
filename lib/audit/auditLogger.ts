import { after } from "next/server";
import {
  getClientIp,
  getClientLocation,
  getDeviceType,
} from "@/lib/auth/authLogger";
import { supabase } from "@/lib/supabase/db";

export type AuditEntityType =
  | "classes"
  | "missions"
  | "homework_submissions"
  | "monthly_exchange_requests"
  | "users"
  | "wheel_spins"
  | "wheel_configs"
  | "wheel_prizes"
  | "monthly_reward_configs"
  | "monthly_leaderboard"
  | "exchange_configs"
  | "coin_transactions"
  | "ai_system_configs"
  | "ai_prompt_templates"
  | "notifications"
  | "data_retention_configs"
  | "system_settings"
  | "teacher_classes"
  | "report_email_configs"
  | "cron_jobs";

export type AuditActorRole =
  | "student"
  | "teacher"
  | "super_teacher"
  | "admin"
  | "system";

export interface AuditLogInput {
  userId?: string | null;
  actorName?: string | null;
  role: string;
  action: string;
  entityType: AuditEntityType;
  entityId?: string | null;
  description: string;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  req?: Request;
}

interface InternalAuditLogPayload extends AuditLogInput {
  ipAddress: string | null;
  location: string | null;
  userAgent: string | null;
  deviceType: string | null;
}

const VALID_ROLES = new Set<AuditActorRole>([
  "student",
  "teacher",
  "super_teacher",
  "admin",
  "system",
]);

const SENSITIVE_KEY_FRAGMENTS = [
  "password",
  "pin",
  "hash",
  "token",
  "secret",
];

const ACTOR_NAME_CACHE_TTL_MS = 5 * 60 * 1000;
const ACTOR_NAME_CACHE_MAX_SIZE = 500;
const actorNameCache = new Map<
  string,
  { name: string; expiresAt: number }
>();

function normalizeRole(role: string): AuditActorRole {
  const normalized = role.trim().toLowerCase() as AuditActorRole;
  return VALID_ROLES.has(normalized) ? normalized : "system";
}

function sanitizeJsonSnapshot(
  raw: Record<string, unknown> | null | undefined
): Record<string, unknown> | null {
  if (!raw) return null;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    const lowerKey = key.toLowerCase();
    if (SENSITIVE_KEY_FRAGMENTS.some((frag) => lowerKey.includes(frag))) {
      continue;
    }
    cleaned[key] = value;
  }
  return Object.keys(cleaned).length > 0 ? cleaned : null;
}

async function resolveActorName(
  userId: string | null | undefined,
  explicitName: string | null | undefined
): Promise<string> {
  const trimmedExplicit = explicitName?.trim();
  if (trimmedExplicit) return trimmedExplicit;

  if (!userId) return "Hệ thống";

  const now = Date.now();
  const cached = actorNameCache.get(userId);
  if (cached && cached.expiresAt > now) {
    return cached.name;
  }

  try {
    const { data } = await supabase
      .from("users")
      .select("full_name")
      .eq("id", userId)
      .maybeSingle();

    const resolvedName =
      typeof data?.full_name === "string" && data.full_name.trim()
        ? data.full_name.trim()
        : "Người dùng hệ thống";

    if (actorNameCache.size >= ACTOR_NAME_CACHE_MAX_SIZE) {
      actorNameCache.clear();
    }
    actorNameCache.set(userId, {
      name: resolvedName,
      expiresAt: now + ACTOR_NAME_CACHE_TTL_MS,
    });
    return resolvedName;
  } catch {
    return "Người dùng hệ thống";
  }
}

async function writeAuditLogNow(
  payload: InternalAuditLogPayload
): Promise<void> {
  try {
    const description = payload.description.trim();
    if (!description) return;

    const userNameSnapshot = await resolveActorName(
      payload.userId,
      payload.actorName
    );

    const { error } = await supabase.from("audit_logs").insert({
      user_id: payload.userId ?? null,
      user_name_snapshot: userNameSnapshot.slice(0, 255),
      role: normalizeRole(payload.role),
      action: payload.action.trim().slice(0, 100),
      entity_type: payload.entityType,
      entity_id: payload.entityId ?? null,
      old_values: sanitizeJsonSnapshot(payload.oldValues),
      new_values: sanitizeJsonSnapshot(payload.newValues),
      description: description.slice(0, 1000),
      ip_address: payload.ipAddress,
      location: payload.location,
      user_agent: payload.userAgent,
      device_type: payload.deviceType,
    });

    if (error) {
      console.error(
        `[AuditLogger] Lỗi lưu nhật ký [${payload.action}]:`,
        error.message
      );
    }
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      `[AuditLogger] Ngoại lệ khi lưu nhật ký [${payload.action}]:`,
      error.message
    );
  }
}

/**
 * Lên lịch ghi nhật ký thao tác dữ liệu chạy nền bằng `after()` của Next.js.
 * - Không chặn HTTP response trả về client (0ms độ trễ cho API).
 * - Tự trích xuất IP, vị trí, User-Agent & loại thiết bị trước khi rời khỏi vòng đời Request.
 */
export function scheduleAuditLog(input: AuditLogInput): void {
  const ipAddress = input.req ? getClientIp(input.req) : null;
  const location = input.req ? getClientLocation(input.req) : null;
  const userAgent =
    input.req?.headers.get("user-agent")?.slice(0, 500) ?? null;
  const deviceType = input.req ? getDeviceType(userAgent) : null;

  after(async () => {
    await writeAuditLogNow({
      ...input,
      ipAddress,
      location,
      userAgent,
      deviceType,
    });
  });
}
