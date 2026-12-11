import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { formatDateTime } from "@/lib/date";
import type { TeacherNotificationMetadata } from "@/lib/notifications/teacherNotificationDispatcher";
import { supabase } from "@/lib/supabase/db";
import { logServerError } from "@/lib/utils";
import {
  getDefaultTargetUrlForTeacherCategory,
  mapNotificationTypeToTeacherCategory,
  TEACHER_NOTIFICATIONS_PAGE_LIMIT,
  TEACHER_TYPES_BY_CATEGORY,
} from "../constants";
import {
  TeacherNotificationItem,
  TeacherNotificationPagePayload,
  TeacherNotificationsQueryParams,
} from "../types";
import { ValidatedTeacherMarkReadBody } from "../schemas/notificationSchemas";

interface NotificationDbRow {
  id: string;
  title: string;
  content: string;
  type: string;
  is_read: boolean | null;
  created_at: string;
  metadata: unknown;
}

function sanitizeIlikeKeyword(raw: string): string {
  return raw.replace(/[%_,()]/g, " ").trim();
}

function parseKeysetCursor(
  rawCursor?: string | null
): { createdAtIso: string; id: string } | null {
  if (!rawCursor) return null;
  const separatorIdx = rawCursor.lastIndexOf("::");
  if (separatorIdx <= 0) return null;

  const rawDate = rawCursor.slice(0, separatorIdx).trim();
  const id = rawCursor.slice(separatorIdx + 2).trim();
  if (!rawDate || !id) return null;

  const parsedDate = new Date(rawDate);
  if (Number.isNaN(parsedDate.getTime())) return null;

  return {
    createdAtIso: parsedDate.toISOString(),
    id,
  };
}

function formatRelativeTimeSafe(iso: string): string {
  try {
    return formatDistanceToNow(new Date(iso), {
      addSuffix: true,
      locale: vi,
    });
  } catch {
    return "";
  }
}

function mapRowToTeacherItem(row: NotificationDbRow): TeacherNotificationItem {
  const category = mapNotificationTypeToTeacherCategory(row.type);
  const meta: TeacherNotificationMetadata =
    row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
      ? (row.metadata as TeacherNotificationMetadata)
      : {};

  const targetUrl =
    typeof meta.targetUrl === "string" && meta.targetUrl.trim()
      ? meta.targetUrl.trim()
      : getDefaultTargetUrlForTeacherCategory(category);

  return {
    id: row.id,
    type: row.type,
    category,
    title: row.title,
    message: row.content,
    classId: typeof meta.classId === "string" ? meta.classId : null,
    className: typeof meta.className === "string" ? meta.className : null,
    targetUrl,
    isError: Boolean(meta.isError),
    createdAt: row.created_at,
    createdAtLabel: formatDateTime(row.created_at, "HH:mm dd/MM/yyyy", ""),
    relativeTime: formatRelativeTimeSafe(row.created_at),
    isRead: Boolean(row.is_read),
  };
}

/**
 * Đếm số lượng thông báo chưa đọc của Giáo viên / Quản trị viên (`head: true` siêu nhẹ)
 */
export async function getTeacherUnreadCountServer(
  userId: string
): Promise<number> {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  if (error) {
    logServerError("[TeacherNotifications] getTeacherUnreadCountServer:", error);
    return 0;
  }

  return count ?? 0;
}

/**
 * Truy vấn danh sách thông báo Giáo viên theo Keyset Cursor Pagination cho Infinite Scroll
 */
export async function getTeacherNotificationsPageServer(
  userId: string,
  params: Partial<TeacherNotificationsQueryParams> = {}
): Promise<TeacherNotificationPagePayload> {
  const tab = params.tab === "unread" ? "unread" : "all";
  const category = params.category ?? "all";
  const search = sanitizeIlikeKeyword(params.search ?? "");
  const limit = Math.min(
    50,
    Math.max(5, params.limit ?? TEACHER_NOTIFICATIONS_PAGE_LIMIT)
  );
  const cursor = parseKeysetCursor(params.cursor);

  let query = supabase
    .from("notifications")
    .select("id, title, content, type, is_read, created_at, metadata")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1);

  if (tab === "unread") {
    query = query.eq("is_read", false);
  }

  if (category !== "all") {
    const allowedTypes = [...TEACHER_TYPES_BY_CATEGORY[category]];
    if (category === "system") {
      const knownNonSystem = [
        ...TEACHER_TYPES_BY_CATEGORY.submission,
        ...TEACHER_TYPES_BY_CATEGORY.reward,
        ...TEACHER_TYPES_BY_CATEGORY.leaderboard,
      ];
      query = query.not("type", "in", `(${knownNonSystem.join(",")})`);
    } else {
      query = query.in("type", allowedTypes);
    }
  }

  if (search) {
    query = query.or(
      `title.ilike.%${search}%,content.ilike.%${search}%,metadata->>className.ilike.%${search}%`
    );
  }

  if (cursor) {
    query = query.or(
      `created_at.lt.${cursor.createdAtIso},and(created_at.eq.${cursor.createdAtIso},id.lt.${cursor.id})`
    );
  }

  const shouldFetchCounts = !cursor;
  const [listRes, totalCountRes, unreadCountRes] = await Promise.all([
    query,
    shouldFetchCounts
      ? supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
      : Promise.resolve({ count: 0 }),
    shouldFetchCounts
      ? supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("is_read", false)
      : Promise.resolve({ count: 0 }),
  ]);

  if (listRes.error) {
    logServerError(
      "[TeacherNotifications] getTeacherNotificationsPageServer:",
      listRes.error
    );
    return {
      items: [],
      nextCursor: null,
      hasMore: false,
      unreadCount: unreadCountRes.count ?? 0,
      totalCount: totalCountRes.count ?? 0,
    };
  }

  const rawRows = (listRes.data ?? []) as NotificationDbRow[];
  const hasMore = rawRows.length > limit;
  const sliced = hasMore ? rawRows.slice(0, limit) : rawRows;
  const items = sliced.map(mapRowToTeacherItem);
  const lastItem = items[items.length - 1];
  const nextCursor =
    hasMore && lastItem ? `${lastItem.createdAt}::${lastItem.id}` : null;

  return {
    items,
    nextCursor,
    hasMore,
    unreadCount: unreadCountRes.count ?? 0,
    totalCount: totalCountRes.count ?? 0,
  };
}

/**
 * Đánh dấu đã đọc 1 thông báo, nhiều thông báo vừa mở Popup hoặc toàn bộ
 */
export async function markTeacherNotificationsReadServer(
  userId: string,
  input: ValidatedTeacherMarkReadBody
): Promise<number> {
  const nowIso = new Date().toISOString();

  let query = supabase
    .from("notifications")
    .update({
      is_read: true,
      read_at: nowIso,
      updated_at: nowIso,
    })
    .eq("user_id", userId)
    .eq("is_read", false);

  if (!input.markAll) {
    const ids = new Set<string>();
    if (input.notificationId) ids.add(input.notificationId);
    if (input.notificationIds) {
      for (const id of input.notificationIds) {
        ids.add(id);
      }
    }
    const idList = Array.from(ids);
    if (idList.length === 1) {
      query = query.eq("id", idList[0]);
    } else if (idList.length > 1) {
      query = query.in("id", idList);
    }
  }

  const { error } = await query;
  if (error) {
    throw new Error(`Không thể cập nhật trạng thái thông báo: ${error.message}`);
  }

  return getTeacherUnreadCountServer(userId);
}
