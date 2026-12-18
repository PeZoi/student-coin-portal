import { Suspense } from "react";
import { Metadata } from "next";
import { UserRole } from "@/constants";
import { requireAuth } from "@/lib/auth/guard";
import { getAuthSecurityConfig } from "@/lib/system/serverConfig";
import { TeacherManageTeachersView } from "@/features/teacher/teacher-management/components/ManageTeachersView";
import { TeachersSkeleton } from "@/features/teacher/teacher-management/components/TeachersSkeleton";
import {
  getAvailableClassesForTeachersServer,
  getManageTeachersServer,
} from "@/features/teacher/teacher-management/services/teacherStaffServerService";

export const metadata: Metadata = {
  title: "Quản Lý Giáo Viên | Quản Trị Hệ Thống",
  description: "Quản lý nhân sự giáo viên, phân công lớp và phân quyền hệ thống",
};

async function TeachersDataContainer() {
  const session = await requireAuth([UserRole.SUPER_TEACHER, UserRole.ADMIN]);
  const [initialTeachers, initialClasses, authSecurity] = await Promise.all([
    getManageTeachersServer(session),
    getAvailableClassesForTeachersServer(session),
    getAuthSecurityConfig(),
  ]);

  return (
    <TeacherManageTeachersView
      initialTeachers={initialTeachers}
      initialClasses={initialClasses}
      userRole={session.role}
      currentUserId={session.userId}
      authSecurity={authSecurity}
    />
  );
}

export default function ManageTeachersPage() {
  return (
    <Suspense fallback={<TeachersSkeleton />}>
      <TeachersDataContainer />
    </Suspense>
  );
}
