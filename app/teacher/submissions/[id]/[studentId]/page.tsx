import { Metadata } from "next";
import { Suspense } from "react";
import { requireTeacher } from "@/lib/auth/guard";
import { ManageSubmissionsView } from "@/features/teacher/submission-management/components/ManageSubmissionsView";
import { SubmissionStudioSkeleton } from "@/features/teacher/submission-management/components/SubmissionsSkeleton";
import {
  getMissionSubmissionDetailServer,
  resolveTeacherActiveClassWithAccessServer,
} from "@/features/teacher/submission-management/services/submissionServerService";

export const metadata: Metadata = {
  title: "Studio Chấm Bài Học Sinh | Duyệt Bài Tập | Góc Giáo Viên",
  description:
    "Chấm điểm AI, soi ảnh bài làm và thưởng xu Heo Đất cho học sinh theo từng bài tập",
};

interface StudentGradingPageProps {
  params: Promise<{ id: string; studentId: string }>;
  searchParams?: Promise<{ classId?: string }>;
}

async function StudentGradingDataContainer({
  params,
  searchParams,
}: StudentGradingPageProps) {
  const [session, { id, studentId }, search] = await Promise.all([
    requireTeacher(),
    params,
    searchParams ?? Promise.resolve({} as { classId?: string }),
  ]);
  const { activeClassId, unauthorizedRequestedClassId } =
    await resolveTeacherActiveClassWithAccessServer(session, search.classId);

  let initialDetail = null;
  let initialHasError = false;

  try {
    initialDetail = await getMissionSubmissionDetailServer(
      id,
      session,
      activeClassId,
      { throwOnError: true }
    );
  } catch {
    initialHasError = true;
  }

  return (
    <ManageSubmissionsView
      key={id}
      initialMissionId={id}
      initialStudentId={studentId}
      initialViewMode="studio"
      initialDetail={initialDetail}
      initialClassId={activeClassId}
      initialHasError={initialHasError}
      unauthorizedRequestedClassId={unauthorizedRequestedClassId}
    />
  );
}

export default function StudentGradingPage({
  params,
  searchParams,
}: StudentGradingPageProps) {
  return (
    <Suspense fallback={<SubmissionStudioSkeleton />}>
      <StudentGradingDataContainer
        params={params}
        searchParams={searchParams}
      />
    </Suspense>
  );
}
