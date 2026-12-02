import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { NotificationsSkeleton } from "@/features/student/notifications/components/NotificationsSkeleton";
import { NotificationsView } from "@/features/student/notifications/components/NotificationsView";
import { getStudentNotificationsServer } from "@/features/student/notifications/services/notificationServerService";
import { requireStudent } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Thông báo - Student Coin Portal",
  description: "Thông báo mới nhất dành cho học sinh",
};

async function NotificationsDataContainer() {
  await connection();
  const session = await requireStudent();
  const initialData = await getStudentNotificationsServer(session.userId);

  return <NotificationsView initialData={initialData} />;
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<NotificationsSkeleton />}>
      <NotificationsDataContainer />
    </Suspense>
  );
}
