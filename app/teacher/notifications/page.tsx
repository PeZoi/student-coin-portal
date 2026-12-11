import { Metadata } from "next";
import { Suspense } from "react";
import { requireTeacher } from "@/lib/auth/guard";
import { TeacherNotificationsPageView } from "@/features/teacher/notifications/components/TeacherNotificationsPageView";
import { getTeacherNotificationsPageServer } from "@/features/teacher/notifications/services/teacherNotificationServerService";

export const metadata: Metadata = {
  title: "Thông Báo | Góc Giáo Viên",
  description:
    "Xem tất cả thông báo về bài nộp mới, yêu cầu đổi quà, bảng xếp hạng và hệ thống",
};

function TeacherNotificationsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-lg bg-slate-200" />
          <div className="h-4 w-80 max-w-full rounded bg-slate-100" />
        </div>
        <div className="h-10 w-48 rounded-xl bg-slate-200" />
      </div>
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 space-y-4">
        <div className="h-10 w-full rounded-xl bg-slate-100" />
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="h-20 w-full rounded-xl bg-slate-50" />
        ))}
      </div>
    </div>
  );
}

async function TeacherNotificationsContainer() {
  const session = await requireTeacher();
  const initialPage = await getTeacherNotificationsPageServer(session.userId, {
    tab: "all",
    category: "all",
    search: "",
  });

  return <TeacherNotificationsPageView initialPage={initialPage} />;
}

export default function TeacherNotificationsPage() {
  return (
    <Suspense fallback={<TeacherNotificationsSkeleton />}>
      <TeacherNotificationsContainer />
    </Suspense>
  );
}
