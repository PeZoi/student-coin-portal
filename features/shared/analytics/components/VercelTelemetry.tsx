"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { AppRoutes } from "@/constants/routes";

/**
 * Các đường dẫn không đếm lượt xem & không đo Speed Insights để tiết kiệm event Vercel Hobby:
 * - Trang đăng nhập
 * - Dashboard học sinh (/student) — vẫn theo dõi các trang con như /student/missions, /student/wheel...
 * - Dashboard giáo viên (/teacher) — vẫn theo dõi các trang con như /teacher/missions, /teacher/submissions...
 * - Dashboard quản trị (/teacher/admin-dashboard)
 * - Trang fallback offline (/offline)
 */
const EXCLUDED_TELEMETRY_PATHS = new Set<string>([
  AppRoutes.LOGIN,
  AppRoutes.STUDENT.DASHBOARD,
  AppRoutes.TEACHER.DASHBOARD,
  AppRoutes.TEACHER.ADMIN_DASHBOARD,
  AppRoutes.TEACHER.CLASSES,
  AppRoutes.TEACHER.MANAGE_STUDENTS,
  AppRoutes.TEACHER.MANAGE_TEACHERS,
  AppRoutes.TEACHER.SYSTEM_SETTINGS,
  AppRoutes.TEACHER.WHEEL_CONFIG,
  AppRoutes.TEACHER.LEADERBOARD_CONFIG,
  AppRoutes.TEACHER.PET_MANAGEMENT,
  AppRoutes.TEACHER.REPORT_CONFIG,
  AppRoutes.TEACHER.NOTIFICATIONS,
  AppRoutes.TEACHER.AI_LOGS,
  AppRoutes.TEACHER.AUDIT_LOGS,
  AppRoutes.TEACHER.CRON_JOBS,
  "/offline",
]);

function normalizePathname(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl, "http://localhost");
    const trimmed = parsed.pathname.replace(/\/+$/, "");
    return trimmed === "" ? "/" : trimmed;
  } catch {
    return null;
  }
}

function shouldIgnoreTelemetryUrl(rawUrl: string): boolean {
  const pathname = normalizePathname(rawUrl);
  if (!pathname) return false;
  return EXCLUDED_TELEMETRY_PATHS.has(pathname);
}

/**
 * Wrapper Client Component cho Vercel Web Analytics & Speed Insights.
 * - Dùng beforeSend để lọc các route không cần đếm lượt xem
 * - Hạ sampleRate Speed Insights xuống 0.5 (50%) để tiết kiệm hạn mức event gói Hobby
 */
export function VercelTelemetry() {
  return (
    <>
      <Analytics
        beforeSend={(event) => {
          if (shouldIgnoreTelemetryUrl(event.url)) {
            return null;
          }
          return event;
        }}
      />
      <SpeedInsights
        sampleRate={0.5}
        beforeSend={(event) => {
          if (shouldIgnoreTelemetryUrl(event.url)) {
            return null;
          }
          return event;
        }}
      />
    </>
  );
}
