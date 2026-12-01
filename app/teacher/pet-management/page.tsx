import { Suspense } from "react";
import { Metadata } from "next";
import { requireTeacher } from "@/lib/auth/guard";
import { PetManagementSkeleton } from "@/features/teacher/pet-management/components/PetManagementSkeleton";
import { PetManagementView } from "@/features/teacher/pet-management/components/PetManagementView";
import { getPetManagementInitialDataServer } from "@/features/teacher/pet-management/services/petManagementServerService";

export const metadata: Metadata = {
  title: "Quản lý thú cưng | Góc Giáo Viên",
  description:
    "Quản lý danh mục thú cưng, thực phẩm chăm sóc, giá mở bán xu và cấu hình mốc Level tiến hóa chung.",
};

async function PetManagementDataContainer() {
  await requireTeacher();
  const initialData = await getPetManagementInitialDataServer();
  return <PetManagementView initialData={initialData} />;
}

export default function PetManagementPage() {
  return (
    <Suspense fallback={<PetManagementSkeleton />}>
      <PetManagementDataContainer />
    </Suspense>
  );
}
