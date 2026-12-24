"use client";

import { useStudentRouteTracker } from "../hooks/useStudentBackNavigation";

/**
 * Component vô hình theo dõi lịch sử điều hướng nội bộ trong cổng học sinh.
 * Gắn duy nhất tại app/student/layout.tsx.
 */
export function StudentRouteTracker() {
  useStudentRouteTracker();
  return null;
}
