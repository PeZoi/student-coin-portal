import { Suspense } from "react";
import { Metadata } from "next";
import { UserRole } from "@/constants";
import { requireAuth } from "@/lib/auth/guard";
import { PetManagementSkeleton } from "@/features/teacher/manage-pets/components/PetManagementSkeleton";
import { PetManagementView } from "@/features/teacher/manage-pets/components/PetManagementView";
import { getPetManagementInitialDataServer } from "@/features/teacher/manage-pets/services/petManagementServerService";

export const metadata: Metadata = {
  title: "Quản lý thú cưng | Góc Giáo Viên",
  description:
    "Quản lý danh mục thú cưng, thực phẩm chăm sóc, giá mở bán xu và cấu hình mốc Level tiến hóa chung.",
};

async function PetManagementDataContainer() {
  const session = await requireAuth([UserRole.SUPER_TEACHER, UserRole.ADMIN]);
  const initialData = await getPetManagementInitialDataServer();
  return <PetManagementView initialData={initialData} userRole={session.role} />;
}

export default function PetManagementPage() {
  return (
    <Suspense fallback={<PetManagementSkeleton />}>
      <PetManagementDataContainer />
    </Suspense>
  );
}
