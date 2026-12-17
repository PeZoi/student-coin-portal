import { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireTeacher } from "@/lib/auth/guard";
import { getDataRetentionConfig } from "@/lib/system/serverConfig";
import { AppRoutes } from "@/constants/routes";
import { ManageSubmissionsView } from "@/features/teacher/submission-management/components/ManageSubmissionsView";
import { SubmissionsSkeleton } from "@/features/teacher/submission-management/components/SubmissionsSkeleton";
import {
  getSubmissionMissionsOverviewServer,
  resolveTeacherActiveClassWithAccessServer,
} from "@/features/teacher/submission-management/services/submissionServerService";

export const metadata: Metadata = {
  title: "Duyệt Bài Tập | Góc Giáo Viên",
  description:
    "Không gian soi ảnh bài tập đa trang, đối chiếu kết quả AI và duyệt thưởng xu Heo Đất",
};

interface SubmissionsPageProps {
  searchParams: Promise<{
    missionId?: string;
    studentId?: string;
    classId?: string;
  }>;
}

async function SubmissionsDataContainer({
  searchParams,
}: SubmissionsPageProps) {
  const [session, params] = await Promise.all([requireTeacher(), searchParams]);

  // Chuẩn hóa đường dẫn cũ `?missionId=...` sang URL chuẩn `/teacher/submissions/[id]`
  const missionId =
    typeof params?.missionId === "string" ? params.missionId.trim() : "";
  if (missionId) {
    const studentId =
      typeof params?.studentId === "string" ? params.studentId.trim() : "";
    const baseTarget = studentId
      ? AppRoutes.TEACHER.STUDENT_GRADING(missionId, studentId)
      : AppRoutes.TEACHER.SUBMISSION_DETAIL(missionId);
    const nextUrl = params?.classId
      ? `${baseTarget}?classId=${encodeURIComponent(params.classId)}`
      : baseTarget;
    redirect(nextUrl);
  }

  const [{ activeClassId, unauthorizedRequestedClassId }, retentionConfig] =
    await Promise.all([
      resolveTeacherActiveClassWithAccessServer(session, params?.classId),
      getDataRetentionConfig(),
    ]);

  let initialMissionsOverview;
  let initialHasError = false;

  try {
    initialMissionsOverview = await getSubmissionMissionsOverviewServer(
      session,
      activeClassId,
      { throwOnError: true }
    );
  } catch {
    initialHasError = true;
  }

  return (
    <ManageSubmissionsView
      key="overview"
      initialMissionsOverview={initialMissionsOverview}
      initialClassId={activeClassId}
      initialHasError={initialHasError}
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
