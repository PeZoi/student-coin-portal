import { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { requireTeacher } from "@/lib/auth/guard";
import { UserRole } from "@/constants/auth";
import { resolveTeacherActiveClassIdFastServer } from "@/features/teacher/submission-management/services/submissionServerService";
import { TEACHER_WORKSPACE_COOKIE_NAME } from "@/stores/useTeacherWorkspaceStore";
import { getTeacherLeaderboardServer } from "@/features/teacher/leaderboard/services/leaderboardServerService";
import { TeacherLeaderboardView } from "@/features/teacher/leaderboard/components/TeacherLeaderboardView";
import { LeaderboardPageSkeleton } from "@/features/teacher/leaderboard/components/LeaderboardSkeleton";

export const metadata: Metadata = {
  title: "Bảng xếp hạng thi đua | Góc Giáo Viên",
  description:
    "Bảng xếp hạng Top xu tích lũy tháng và 2 bảng xếp hạng Tiến bộ theo nhóm phong độ.",
};

/**
 * Server Container nạp trực tiếp 3 bảng xếp hạng trên máy chủ theo lớp đang chọn ở Header Workspace
 * - Khớp 100% logic chọn lớp mặc định với `useTeacherWorkspaceStore` (tránh Admin bị gọi API trùng khi chưa có cookie)
 * - Dùng `resolveTeacherActiveClassIdFastServer` siêu nhẹ (không chạm VIEW `class_statistics`)
 * - Truyền `initialUserRole` từ SSR để không bị chớp nháy nút "Chốt sổ kỳ này" khi hydrate
 */
async function LeaderboardDataContainer() {
  const session = await requireTeacher();
  const cookieStore = await cookies();
  const cookieClassId = cookieStore.get(TEACHER_WORKSPACE_COOKIE_NAME)?.value;

  const isHighPrivilege =
    session.role === UserRole.ADMIN || session.role === UserRole.SUPER_TEACHER;

  let activeClassId: string;
  if (cookieClassId === "all" && isHighPrivilege) {
    activeClassId = "all";
  } else {
    const resolvedClassId = await resolveTeacherActiveClassIdFastServer(session);
    activeClassId = resolvedClassId ?? "all";
  }

  const initialData = await getTeacherLeaderboardServer(session, {
    classId: activeClassId,
  });

  return (
    <TeacherLeaderboardView
      initialData={initialData}
      initialClassId={activeClassId}
      initialUserRole={session.role}
    />
  );
}

/**
 * Thin Page Pattern với Streaming Suspense & Pure Server Skeleton
 */
export default function LeaderboardPage() {
  return (
    <Suspense fallback={<LeaderboardPageSkeleton />}>
      <LeaderboardDataContainer />
    </Suspense>
  );
}
