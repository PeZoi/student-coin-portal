import { formatDateTime } from "@/lib/date";
import { supabase } from "@/lib/supabase/db";
import { logServerError } from "@/lib/utils";
import {
  getNotificationMeta,
  getStudentNotificationTypesByCategory,
  STUDENT_NOTIFICATIONS_PAGE_LIMIT,
} from "../constants";
import {
  NotificationFilterTab,
  StudentNotificationItem,
  StudentNotificationsPageData,
} from "../types";

interface DbNotificationRow {
  id: string;
  title: string;
  content: string;
  type: string;
  is_read: boolean | null;
  created_at: string;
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

/**
 * Truy vấn thông báo của Học sinh theo Keyset Cursor Pagination cho Infinite Scroll
 */
export async function getStudentNotificationsServer(
  studentId: string,
  options?: {
    tab?: NotificationFilterTab;
    cursor?: string | null;
    limit?: number;
  }
): Promise<StudentNotificationsPageData> {
  const tab: NotificationFilterTab = options?.tab ?? "all";
  const limit = Math.min(
    50,
    Math.max(5, options?.limit ?? STUDENT_NOTIFICATIONS_PAGE_LIMIT)
  );
  const cursor = parseKeysetCursor(options?.cursor);

  const homeworkTypes = getStudentNotificationTypesByCategory("homework");
  const rewardTypes = getStudentNotificationTypesByCategory("reward");
  const petTypes = getStudentNotificationTypesByCategory("pet");

  let query = supabase
    .from("notifications")
    .select("id, title, content, type, is_read, created_at")
    .eq("user_id", studentId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1);

  if (tab === "unread") {
    query = query.eq("is_read", false);
  } else if (tab === "homework" && homeworkTypes.length > 0) {
    query = query.in("type", homeworkTypes);
  } else if (tab === "reward" && rewardTypes.length > 0) {
    query = query.in("type", rewardTypes);
  } else if (tab === "pet" && petTypes.length > 0) {
    query = query.in("type", petTypes);
  }

  if (cursor) {
    query = query.or(
      `created_at.lt.${cursor.createdAtIso},and(created_at.eq.${cursor.createdAtIso},id.lt.${cursor.id})`
    );
  }

  const shouldFetchCounts = !cursor;
  const [listRes, allCountRes, unreadCountRes, hwCountRes, rwCountRes, petCountRes] =
    await Promise.all([
      query,
      shouldFetchCounts
        ? supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", studentId)
        : Promise.resolve({ count: 0 }),
      shouldFetchCounts
        ? supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", studentId)
            .eq("is_read", false)
        : Promise.resolve({ count: 0 }),
      shouldFetchCounts && homeworkTypes.length > 0
        ? supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", studentId)
            .in("type", homeworkTypes)
        : Promise.resolve({ count: 0 }),
      shouldFetchCounts && rewardTypes.length > 0
        ? supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", studentId)
            .in("type", rewardTypes)
        : Promise.resolve({ count: 0 }),
      shouldFetchCounts && petTypes.length > 0
        ? supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", studentId)
            .in("type", petTypes)
        : Promise.resolve({ count: 0 }),
    ]);

  if (listRes.error) {
    logServerError("getStudentNotificationsServer list error:", listRes.error);
  }

  const rows = (listRes.data ?? []) as DbNotificationRow[];
  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;

  const items: StudentNotificationItem[] = sliced.map((row) => {
    const meta = getNotificationMeta(row.type);
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      type: row.type,
      category: meta.category,
      isRead: Boolean(row.is_read),
      createdAt: row.created_at,
      formattedTime: formatDateTime(row.created_at, "HH:mm dd/MM/yyyy", ""),
    };
  });

  const lastItem = items[items.length - 1];
  const nextCursor =
    hasMore && lastItem ? `${lastItem.createdAt}::${lastItem.id}` : null;
  const unreadCount = unreadCountRes.count ?? 0;

  return {
    items,
    nextCursor,
    hasMore,
    unreadCount,
    counts: {
      all: allCountRes.count ?? items.length,
      unread: unreadCount,
      homework: hwCountRes.count ?? 0,
      reward: rwCountRes.count ?? 0,
      pet: petCountRes.count ?? 0,
    },
  };
}
