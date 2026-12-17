import { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { requireTeacher } from "@/lib/auth/guard";
import { ManageMissionsView } from "@/features/teacher/mission-management/components/ManageMissionsView";
import { MissionsSkeleton } from "@/features/teacher/mission-management/components/MissionsSkeleton";
import {
  getMissionAvailableClassesServer,
  getTeacherMissionsServer,
} from "@/features/teacher/mission-management/services/missionServerService";
import { getDataRetentionConfig } from "@/lib/system/serverConfig";
import { TEACHER_WORKSPACE_COOKIE_NAME } from "@/stores/useTeacherWorkspaceStore";

export const metadata: Metadata = {
  title: "Giao Bài Tập | Góc Giáo Viên",
  description:
    "Quản lý, giao bài tập cho học sinh và cấu hình tiêu chí chấm bài AI",
};

/**
 * Server Container nạp dữ liệu song song trực tiếp trên máy chủ
 * - Không quét VIEW `class_statistics` nặng
 * - Tối ưu 0ms độ trễ mạng client (Quy tắc 9 AGENTS.md)
 */
async function MissionsDataContainer() {
  const [session, cookieStore] = await Promise.all([
    requireTeacher(),
    cookies(),
  ]);
  const cookieClassId = cookieStore.get(TEACHER_WORKSPACE_COOKIE_NAME)?.value;

  const [initialClasses, retentionConfig] = await Promise.all([
    getMissionAvailableClassesServer(session),
    getDataRetentionConfig(),
  ]);

  const isValidClass =
    cookieClassId && initialClasses.some((c) => c.id === cookieClassId);
  const activeClassId = isValidClass
    ? cookieClassId
    : initialClasses.length > 0
      ? initialClasses[0].id
      : undefined;

  let initialMissions;
  let initialHasError = false;

  try {
    initialMissions = await getTeacherMissionsServer(session, {
      classId: activeClassId,
      throwOnError: true,
    });
  } catch {
    initialHasError = true;
  }

  return (
    <ManageMissionsView
      initialMissions={initialMissions}
      initialClasses={initialClasses}
      userRole={session.role}
      initialClassId={activeClassId}
      initialHasError={initialHasError}
      lateSubmissionGraceDays={retentionConfig.late_submission_grace_days}
    />
  );
}

export default function MissionsPage() {
  return (
    <Suspense fallback={<MissionsSkeleton />}>
      <MissionsDataContainer />
    </Suspense>
  );
}
