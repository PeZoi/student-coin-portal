import { Suspense } from "react";
import type { Metadata } from "next";
import { PetShopSkeleton } from "@/features/student/pet-shop/components/PetShopSkeleton";
import { PetShopView } from "@/features/student/pet-shop/components/PetShopView";
import { getStudentPetShopServer } from "@/features/student/pets/services/studentPetServerService";
import { requireStudent } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Cửa hàng thú cưng - Student Coin Portal",
  description: "Cửa hàng thú cưng và thực phẩm bổ sung dành cho học sinh",
};

async function PetShopDataContainer() {
  const session = await requireStudent();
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
