import { Suspense } from "react";
import type { Metadata } from "next";
import { UserRole } from "@/constants";
import { PetShopSkeleton } from "@/features/student/pet-shop/components/PetShopSkeleton";
import { PetShopView } from "@/features/student/pet-shop/components/PetShopView";
import { getStudentPetShopServer } from "@/features/student/pets/services/studentPetServerService";
import { requireAuth } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Cửa hàng thú cưng - Student Coin Portal",
  description: "Cửa hàng thú cưng và thực phẩm bổ sung dành cho học sinh",
};

async function PetShopDataContainer() {
  const session = await requireAuth([
    UserRole.STUDENT,
    UserRole.TEACHER,
    UserRole.SUPER_TEACHER,
    UserRole.ADMIN,
  ]);
  const initialData = await getStudentPetShopServer(session.userId);
  return <PetShopView initialData={initialData} />;
}

export default function PetShopPage() {
  return (
    <Suspense fallback={<PetShopSkeleton />}>
      <PetShopDataContainer />
    </Suspense>
  );
}
