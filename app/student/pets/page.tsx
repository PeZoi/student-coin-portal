import { Suspense } from "react";
import type { Metadata } from "next";
import { PetBagSkeleton } from "@/features/student/pets/components/PetBagSkeleton";
import { PetBagView } from "@/features/student/pets/components/PetBagView";
import { getStudentPetBagServer } from "@/features/student/pets/services/studentPetServerService";
import { requireStudent } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Túi đồ - Student Coin Portal",
  description:
    "Quản lý thú cưng và thực phẩm bổ sung trong túi đồ của học sinh",
};

async function PetBagDataContainer() {
  const session = await requireStudent();
  const initialData = await getStudentPetBagServer(session.userId);
  return <PetBagView initialData={initialData} />;
}

export default function PetsPage() {
  return (
    <Suspense fallback={<PetBagSkeleton />}>
      <PetBagDataContainer />
    </Suspense>
  );
}
