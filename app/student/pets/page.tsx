import type { Metadata } from "next";
import { PetManagementView } from "@/features/student/pets/components/PetManagementView";

export const metadata: Metadata = {
  title: "Quản lý thú cưng - Student Coin Portal",
  description: "Chăm sóc và quản lý thú cưng của học sinh",
};

export default function PetsPage() {
  return <PetManagementView />;
}
