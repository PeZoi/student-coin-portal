import { MissionFilter, StudentMissionListItem } from "../types";

/**
 * Kiểm tra xem một nhiệm vụ có ở trạng thái quá hạn hay không
 * Dựa trực tiếp vào trường `status` / `isOverdue` tính từ server
 */
export function checkIsMissionOverdue(
  mission: Pick<StudentMissionListItem, "isCompleted" | "status" | "isOverdue">
): boolean {
  if (mission.isCompleted || mission.status === "completed") {
    return false;
  }
  return mission.isOverdue || mission.status === "overdue";
}

/**
 * Kiểm tra xem một nhiệm vụ còn trong hạn nộp hay không (không phân biệt đã nộp hay chưa nộp).
 * Dùng mốc thời gian `serverNowMs` để đảm bảo nhất quán giữa SSR và Client.
 */
export function checkIsMissionWithinDeadline(
  mission: Pick<StudentMissionListItem, "dueAt" | "status" | "isOverdue">,
  serverNowMs: number | null
): boolean {
  if (serverNowMs === null) {
    return mission.status !== "overdue" && !mission.isOverdue;
  }
  const dueMs = new Date(mission.dueAt).getTime();
  if (!Number.isFinite(dueMs)) {
    return true;
  }
  return dueMs >= serverNowMs;
}

/**
 * Kiểm tra bài tập có thuộc tab `tab` hay không
 */
export function matchesMissionFilterTab(
  mission: Pick<
    StudentMissionListItem,
    "dueAt" | "status" | "isOverdue" | "studentStatus"
  >,
  tab: MissionFilter,
  serverNowMs: number | null
): boolean {
  if (tab === "completed") {
    return mission.status === "completed";
  }
  if (tab === "overdue") {
    return (
      mission.status === "overdue" ||
      (mission.studentStatus === "rejected" &&
        !checkIsMissionWithinDeadline(mission, serverNowMs))
    );
  }
  // Tab "Còn hạn": hiển thị mọi bài tập còn trong hạn (cả đã nộp lẫn chưa nộp)
  return checkIsMissionWithinDeadline(mission, serverNowMs);
}

/**
 * Thứ tự ưu tiên hiển thị trong tab "Còn hạn":
 * 0: Cần sửa lại -> 1: Chưa nộp -> 2: Chờ cô chấm -> 3: Đã hoàn thành
 */
export function getPendingTabPriority(
  mission: Pick<StudentMissionListItem, "studentStatus">
): number {
  if (mission.studentStatus === "rejected") return 0;
  if (mission.studentStatus === "assigned") return 1;
  if (mission.studentStatus === "submitted") return 2;
  return 3;
}

/**
 * Sắp xếp danh sách nhiệm vụ theo quy tắc của từng tab
 */
export function sortMissionsForTab<
  T extends Pick<
    StudentMissionListItem,
    "dueAt" | "completedAt" | "submittedAt" | "studentStatus"
  >
>(list: T[], tab: MissionFilter): T[] {
  return [...list].sort((a, b) => {
    const timeA = new Date(a.dueAt).getTime();
    const timeB = new Date(b.dueAt).getTime();

    if (tab === "completed") {
      const compA = new Date(
        a.completedAt || a.submittedAt || a.dueAt
      ).getTime();
      const compB = new Date(
        b.completedAt || b.submittedAt || b.dueAt
      ).getTime();
      return compB - compA;
    }
    if (tab === "pending") {
      const priorityDiff = getPendingTabPriority(a) - getPendingTabPriority(b);
      if (priorityDiff !== 0) return priorityDiff;
    }
    return timeA - timeB;
  });
}
