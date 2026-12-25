import { Suspense } from "react";
import type { Metadata } from "next";
import { UserRole } from "@/constants";
import { MissionsSkeleton } from "@/features/student/missions/components/MissionsSkeleton";
import { MissionsView } from "@/features/student/missions/components/MissionsView";
import {
  DEFAULT_STUDENT_MISSIONS_PAGE_SIZE,
  getStudentMissionsPageServer,
} from "@/features/student/missions/services/studentMissionServerService";
import { requireAuth } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Bài tập nhận xu - Spark The Present",
  description: "Danh sách bài tập học tập tích lũy xu thưởng",
};

/**
 * Server Container tải trực tiếp danh sách bài tập & bài nộp từ Supabase (0ms client waterfall)
 */
async function MissionsDataContainer() {
  const session = await requireAuth([
    UserRole.STUDENT,
    UserRole.TEACHER,
    UserRole.SUPER_TEACHER,
    UserRole.ADMIN,
  ]);
  const initialData = await getStudentMissionsPageServer(session.userId, {
    tab: "pending",
    page: 1,
    limit: DEFAULT_STUDENT_MISSIONS_PAGE_SIZE,
  });
  return <MissionsView initialData={initialData} />;
}

export default function MissionsPage() {
  return (
    <Suspense fallback={<MissionsSkeleton />}>
      <MissionsDataContainer />
    </Suspense>
  );
}
