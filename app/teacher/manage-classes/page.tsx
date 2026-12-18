import { Suspense } from "react";
import { Metadata } from "next";
import { UserRole } from "@/constants";
import { requireAuth } from "@/lib/auth/guard";
import { TeacherClassesView } from "@/features/teacher/class-management/components/ClassesView";
import { ClassesSkeleton } from "@/features/teacher/class-management/components/ClassesSkeleton";
import { getTeacherClassesServer } from "@/features/teacher/class-management/services/classServerService";

export const metadata: Metadata = {
  title: "Quản Lý Lớp Học | Quản Trị Trung Tâm",
  description:
    "Quản lý danh sách ca học và phân công giáo viên phụ trách tại trung tâm",
};

async function ClassesDataContainer() {
  const session = await requireAuth([UserRole.SUPER_TEACHER, UserRole.ADMIN]);
  const initialClasses = await getTeacherClassesServer(session);
  return (
    <TeacherClassesView
      initialClasses={initialClasses}
      userRole={session.role}
    />
  );
}

export default function ClassesPage() {
  return (
    <Suspense fallback={<ClassesSkeleton />}>
      <ClassesDataContainer />
    </Suspense>
  );
}
