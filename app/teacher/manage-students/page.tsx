import { Metadata } from "next";
import { Suspense } from "react";
import { requireAuth } from "@/lib/auth/guard";
import { UserRole } from "@/constants/auth";
import { TeacherManageStudentsView } from "@/features/teacher/student-management/components/ManageStudentsView";
import { StudentsSkeleton } from "@/features/teacher/student-management/components/StudentsSkeleton";
import { getManageStudentsServer } from "@/features/teacher/student-management/services/studentServerService";
import { getAvailableClassesForTeachersServer } from "@/features/teacher/teacher-management/services/teacherStaffServerService";
import { getAuthSecurityConfig } from "@/lib/system/serverConfig";

export const metadata: Metadata = {
  title: "Quản Lý Học Sinh Toàn Trường | Quản Trị Trường",
  description: "Tra cứu học sinh, quản lý mã PIN và phân bổ chuyển lớp",
};

const MANAGE_STUDENTS_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];

async function StudentsDataContainer() {
  const session = await requireAuth(MANAGE_STUDENTS_ROLES);
  const [initialStudents, initialClasses, authSecurity] = await Promise.all([
    getManageStudentsServer(session),
    getAvailableClassesForTeachersServer(session),
    getAuthSecurityConfig(),
  ]);

  return (
    <TeacherManageStudentsView
      initialStudents={initialStudents}
      initialClasses={initialClasses}
      userRole={session.role}
      authSecurity={authSecurity}
    />
  );
}

export default function ManageStudentsPage() {
  return (
    <Suspense fallback={<StudentsSkeleton />}>
      <StudentsDataContainer />
    </Suspense>
  );
}
