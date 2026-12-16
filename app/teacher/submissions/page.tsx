import { Metadata } from "next";
import { Suspense } from "react";
import { requireTeacher } from "@/lib/auth/guard";
import { getDataRetentionConfig } from "@/lib/system/serverConfig";
import { ManageSubmissionsView } from "@/features/teacher/submission-management/components/ManageSubmissionsView";
import { SubmissionsSkeleton } from "@/features/teacher/submission-management/components/SubmissionsSkeleton";
import {
  getMissionSubmissionDetailServer,
  getSubmissionMissionsOverviewServer,
  resolveTeacherActiveClassWithAccessServer,
} from "@/features/teacher/submission-management/services/submissionServerService";

export const metadata: Metadata = {
  title: "Duyệt Bài Tập | Góc Giáo Viên",
  description:
    "Không gian soi ảnh bài tập đa trang, đối chiếu kết quả AI và duyệt thưởng xu Heo Đất",
};

interface SubmissionsPageProps {
  searchParams: Promise<{ missionId?: string; classId?: string }>;
}

async function SubmissionsDataContainer({
  searchParams,
}: SubmissionsPageProps) {
  const [session, params] = await Promise.all([requireTeacher(), searchParams]);
  const { activeClassId, unauthorizedRequestedClassId } =
    await resolveTeacherActiveClassWithAccessServer(session, params?.classId);
  const missionId =
    typeof params?.missionId === "string" ? params.missionId : undefined;

  if (missionId) {
    const initialDetail = await getMissionSubmissionDetailServer(
      missionId,
      session,
      activeClassId
    );
    return (
      <ManageSubmissionsView
        key={missionId}
        initialMissionId={missionId}
        initialDetail={initialDetail}
        initialClassId={activeClassId}
        unauthorizedRequestedClassId={unauthorizedRequestedClassId}
      />
    );
  }

  const [initialMissionsOverview, retentionConfig] = await Promise.all([
    getSubmissionMissionsOverviewServer(session, activeClassId),
    getDataRetentionConfig(),
  ]);

  return (
    <ManageSubmissionsView
      key="overview"
      initialMissionsOverview={initialMissionsOverview}
      initialClassId={activeClassId}
      unauthorizedRequestedClassId={unauthorizedRequestedClassId}
      lateSubmissionGraceDays={retentionConfig.late_submission_grace_days}
    />
  );
}

export default function SubmissionsPage({ searchParams }: SubmissionsPageProps) {
  return (
    <Suspense fallback={<SubmissionsSkeleton />}>
      <SubmissionsDataContainer searchParams={searchParams} />
    </Suspense>
  );
}
