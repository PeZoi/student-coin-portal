import { Metadata } from "next";
import { Suspense } from "react";
import { requireTeacher } from "@/lib/auth/guard";
import { ManageSubmissionsView } from "@/features/teacher/submission-management/components/ManageSubmissionsView";
import { SubmissionDetailSkeleton } from "@/features/teacher/submission-management/components/SubmissionsSkeleton";
import {
  getMissionSubmissionDetailServer,
  resolveTeacherActiveClassWithAccessServer,
} from "@/features/teacher/submission-management/services/submissionServerService";

export const metadata: Metadata = {
  title: "Danh Sách Học Sinh | Duyệt Bài Tập | Góc Giáo Viên",
  description:
    "Danh sách học sinh nộp bài, theo dõi trạng thái chấm điểm AI và duyệt thưởng xu Heo Đất theo từng bài tập",
};

interface SubmissionDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{
    studentId?: string;
    submissionId?: string;
    classId?: string;
  }>;
}

async function SubmissionDetailDataContainer({
  params,
  searchParams,
}: SubmissionDetailPageProps) {
  const [session, { id }, search] = await Promise.all([
    requireTeacher(),
    params,
    searchParams ??
      Promise.resolve(
        {} as { studentId?: string; submissionId?: string; classId?: string }
      ),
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

  const studentId = search.studentId || search.submissionId;

  return (
    <ManageSubmissionsView
      key={`${id}-${studentId || "roster"}`}
      initialMissionId={id}
      initialStudentId={studentId}
      initialViewMode={studentId ? "studio" : "roster"}
      initialDetail={initialDetail}
      initialClassId={activeClassId}
      initialHasError={initialHasError}
      unauthorizedRequestedClassId={unauthorizedRequestedClassId}
    />
  );
}

export default function SubmissionDetailPage({
  params,
  searchParams,
}: SubmissionDetailPageProps) {
  return (
    <Suspense fallback={<SubmissionDetailSkeleton />}>
      <SubmissionDetailDataContainer
        params={params}
        searchParams={searchParams}
      />
    </Suspense>
  );
}
