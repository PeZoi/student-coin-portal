import { formatDateTime } from "@/lib/date";
import { supabase } from "@/lib/supabase/db";
import { logServerError } from "@/lib/utils";
import { getNotificationMeta } from "../constants";
import {
  StudentNotificationItem,
  StudentNotificationsInitialData,
} from "../types";

interface DbNotificationRow {
  id: string;
  title: string;
  content: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

/**
 * Truy vấn tối đa 60 thông báo mới nhất và tổng số chưa đọc của học sinh
 */
export async function getStudentNotificationsServer(
  studentId: string
): Promise<StudentNotificationsInitialData> {
  const [listRes, countRes] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, title, content, type, is_read, created_at")
      .eq("user_id", studentId)
      .order("created_at", { ascending: false })
      .limit(60),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", studentId)
      .eq("is_read", false),
  ]);

  if (listRes.error) {
    logServerError("getStudentNotificationsServer list error:", listRes.error);
  }

  const rows = (listRes.data ?? []) as DbNotificationRow[];
  const items: StudentNotificationItem[] = rows.map((row) => {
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

  const unreadCount =
    typeof countRes.count === "number"
      ? countRes.count
      : items.filter((item) => !item.isRead).length;

  return { items, unreadCount };
}
