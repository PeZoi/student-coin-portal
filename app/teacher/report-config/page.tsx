import { Metadata } from "next";
import { Suspense } from "react";
import { UserRole } from "@/constants";
import { getMyAssignedClassesServer } from "@/features/teacher/class-management/services/classServerService";
import { ReportConfigSkeleton } from "@/features/teacher/report-config/components/ReportConfigSkeleton";
import { ReportConfigView } from "@/features/teacher/report-config/components/ReportConfigView";
import { getReportConfigsServer } from "@/features/teacher/report-config/services/reportConfigServerService";
import { requireAuth } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Cấu Hình Báo Cáo | Góc Giáo Viên",
  description:
    "Thiết lập email nhận báo cáo theo lớp học và khung thời gian gửi tự động",
};

async function ReportConfigDataContainer() {
  const session = await requireAuth([UserRole.ADMIN, UserRole.SUPER_TEACHER]);
  const [assignedClasses, initialRules] = await Promise.all([
    getMyAssignedClassesServer(session),
    getReportConfigsServer(session),
  ]);

  const initialClasses = assignedClasses.map((c) => ({
    id: c.id,
    class_name: c.class_name,
    student_count: c.student_count ?? 0,
  }));

  return (
    <ReportConfigView
      initialClasses={initialClasses}
      initialRules={initialRules}
    />
  );
}

export default function ReportConfigPage() {
  return (
    <Suspense fallback={<ReportConfigSkeleton />}>
      <ReportConfigDataContainer />
    </Suspense>
  );
}
