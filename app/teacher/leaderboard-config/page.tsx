import { Suspense } from "react";
import { Metadata } from "next";
import { requireAuth } from "@/lib/auth/guard";
import { UserRole } from "@/constants";
import { LeaderboardConfigView } from "@/features/teacher/leaderboard-config/components/LeaderboardConfigView";
import { LeaderboardConfigSkeleton } from "@/features/teacher/leaderboard-config/components/LeaderboardConfigSkeleton";
import { getLeaderboardConfigServer } from "@/features/teacher/leaderboard-config/services/leaderboardConfigServerService";

export const metadata: Metadata = {
  title: "Cấu hình Bảng xếp hạng | Góc Giáo Viên",
  description:
    "Thiết lập thời gian chốt sổ cuối kỳ và cơ cấu thưởng xu Top 1, 2, 3 cho cả 3 bảng xếp hạng thi đua.",
};

async function LeaderboardConfigDataContainer() {
  await requireAuth([UserRole.ADMIN, UserRole.SUPER_TEACHER]);
  const initialData = await getLeaderboardConfigServer();
  return <LeaderboardConfigView initialData={initialData} />;
}

export default function LeaderboardConfigPage() {
  return (
    <Suspense fallback={<LeaderboardConfigSkeleton />}>
      <LeaderboardConfigDataContainer />
    </Suspense>
  );
}
