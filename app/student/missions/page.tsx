import { Suspense } from "react";
import type { Metadata } from "next";
import { UserRole } from "@/constants";
import { MissionsSkeleton } from "@/features/student/missions/components/MissionsSkeleton";
import { MissionsView } from "@/features/student/missions/components/MissionsView";
import { getStudentMissionsServer } from "@/features/student/missions/services/studentMissionServerService";
import { requireAuth } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Nhiệm vụ nhận xu - Student Coin Portal",
  description: "Danh sách nhiệm vụ học tập tích lũy xu thưởng",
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
  const initialData = await getStudentMissionsServer(session.userId);
  return <MissionsView initialData={initialData} />;
}

export default function MissionsPage() {
  return (
    <Suspense fallback={<MissionsSkeleton />}>
      <MissionsDataContainer />
    </Suspense>
  );
}
