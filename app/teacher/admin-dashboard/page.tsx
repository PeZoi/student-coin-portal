import { Metadata } from "next";
import { Suspense } from "react";
import { UserRole } from "@/constants";
import { requireAuth } from "@/lib/auth/guard";
import { AdminDashboardSkeleton } from "@/features/admin/dashboard/components/AdminDashboardSkeleton";
import { AdminDashboardView } from "@/features/admin/dashboard/components/AdminDashboardView";
import { getAdminDashboardServer } from "@/features/admin/dashboard/services/adminDashboardServerService";

export const metadata: Metadata = {
  title: "Tổng quan hệ thống | Quản trị",
  description:
    "Theo dõi sức khỏe AI chấm bài, Cronjob, kinh tế xu, đăng nhập và lưu lượng truy cập từ Vercel.",
};

async function AdminDashboardDataContainer() {
  const session = await requireAuth([UserRole.ADMIN]);
  const initialData = await getAdminDashboardServer(session);

  return <AdminDashboardView initialData={initialData} />;
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboardDataContainer />
    </Suspense>
  );
}
