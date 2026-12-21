import { Suspense } from "react";
import { connection } from "next/server";
import { UserRole } from "@/constants";
import { StudentDashboardView } from "@/features/student/dashboard/components/StudentDashboardView";
import { getStudentMonthlyEarnedCoinsServer } from "@/features/student/dashboard/services/studentDashboardServerService";
import { getStudentActivePetServer } from "@/features/student/pets/services/studentPetServerService";
import { getAuthSession } from "@/lib/auth/jwt";

function StudentDashboardSkeleton() {
  return (
    <div className="relative w-full flex-1 flex flex-col justify-start lg:justify-center items-center px-3 sm:px-6 lg:px-8 pt-8 pb-8 sm:pt-10 sm:pb-10 lg:py-4 min-h-full">
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch my-auto pt-3 lg:pt-0">
        <div className="lg:col-span-5 h-[420px] rounded-3xl bg-white/15 animate-pulse" />
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-[200px] rounded-3xl bg-white/15 animate-pulse" />
          <div className="h-[200px] rounded-3xl bg-white/15 animate-pulse" />
          <div className="h-[200px] rounded-3xl bg-white/15 animate-pulse" />
          <div className="h-[200px] rounded-3xl bg-white/15 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

async function StudentDashboardDataContainer() {
  await connection();
  const session = await getAuthSession();

  const [initialActivePet, initialMonthlyEarnedCoins] =
    session?.role === UserRole.STUDENT
      ? await Promise.all([
          getStudentActivePetServer(session.userId),
          getStudentMonthlyEarnedCoinsServer(session.userId),
        ])
      : [null, 0];

  return (
    <StudentDashboardView
      initialActivePet={initialActivePet}
      initialMonthlyEarnedCoins={initialMonthlyEarnedCoins}
    />
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<StudentDashboardSkeleton />}>
      <StudentDashboardDataContainer />
    </Suspense>
  );
}
