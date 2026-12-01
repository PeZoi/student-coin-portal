import { connection } from "next/server";
import { UserRole } from "@/constants";
import { StudentDashboardView } from "@/features/student/dashboard/components/StudentDashboardView";
import { getStudentActivePetServer } from "@/features/student/pets/services/studentPetServerService";
import { getAuthSession } from "@/lib/auth/jwt";

export default async function StudentDashboardPage() {
  await connection();
  const session = await getAuthSession();

  const initialActivePet =
    session?.role === UserRole.STUDENT
      ? await getStudentActivePetServer(session.userId)
      : null;

  return <StudentDashboardView initialActivePet={initialActivePet} />;
}
