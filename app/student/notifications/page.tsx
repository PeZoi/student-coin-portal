import type { Metadata } from "next";
import { NotificationsView } from "@/features/student/notifications/components/NotificationsView";

export const metadata: Metadata = {
  title: "Thông báo - Student Coin Portal",
  description: "Thông báo mới nhất dành cho học sinh",
};

export default function NotificationsPage() {
  return <NotificationsView />;
}
