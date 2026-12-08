import { Metadata } from "next";
import { Suspense } from "react";
import { UserRole } from "@/constants";
import { AdminCronJobsView } from "@/features/admin/cron-jobs/components/AdminCronJobsView";
import { CronJobsSkeleton } from "@/features/admin/cron-jobs/components/CronJobsSkeleton";
import { getAdminCronJobsServer } from "@/features/admin/cron-jobs/services/cronJobsServerService";
import { requireAuth } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Quản Lý Cronjob | Quản Trị Hệ Thống",
  description:
    "Quản lý lịch chạy tự động, chạy thử và xem lịch sử thực thi cron-job.org trực tiếp",
};

async function CronJobsDataContainer() {
  await requireAuth([UserRole.ADMIN]);
  const initialData = await getAdminCronJobsServer();

  return <AdminCronJobsView initialData={initialData} />;
}

export default function AdminCronJobsPage() {
  return (
    <Suspense fallback={<CronJobsSkeleton />}>
      <CronJobsDataContainer />
    </Suspense>
  );
}
