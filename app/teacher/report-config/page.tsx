import { Metadata } from "next";
import { Suspense } from "react";
import { getMyAssignedClassesServer } from "@/features/teacher/class-management/services/classServerService";
import { ReportConfigSkeleton } from "@/features/teacher/report-config/components/ReportConfigSkeleton";
import { ReportConfigView } from "@/features/teacher/report-config/components/ReportConfigView";
import { REPORT_CONFIG_ALLOWED_ROLES } from "@/features/teacher/report-config/constants";
import { getReportConfigsServer } from "@/features/teacher/report-config/services/reportConfigServerService";
import { requireAuth } from "@/lib/auth/guard";
import { formatDate } from "@/lib/date";
import { getReportEmailSettingConfig } from "@/lib/system/serverConfig";

export const metadata: Metadata = {
  title: "Cấu Hình Báo Cáo | Góc Giáo Viên",
  description:
    "Thiết lập email nhận báo cáo theo lớp học và khung thời gian gửi tự động",
};

async function ReportConfigDataContainer() {
  const session = await requireAuth(REPORT_CONFIG_ALLOWED_ROLES);
  const [assignedClasses, initialRules, reportEmailConfig] = await Promise.all([
    getMyAssignedClassesServer(session),
    getReportConfigsServer(session),
    getReportEmailSettingConfig(),
  ]);

  const initialClasses = assignedClasses.map((c) => ({
    id: c.id,
    class_name: c.class_name,
    student_count: c.student_count ?? 0,
  }));

  const emailPreviewMeta = {
    brandName: reportEmailConfig.brand_name,
    subjectTemplates: {
      submissions: reportEmailConfig.templates.submissions.subject_template,
      rewards: reportEmailConfig.templates.rewards.subject_template,
    },
    previewDateLabel: formatDate(new Date(), "dd/MM/yyyy"),
  };

  return (
    <ReportConfigView
      initialClasses={initialClasses}
      initialRules={initialRules}
      emailPreviewMeta={emailPreviewMeta}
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
