import type { Metadata } from "next";
import { PetBagView } from "@/features/student/pets/components/PetBagView";

export const metadata: Metadata = {
  title: "Túi đồ - Student Coin Portal",
  description:
    "Quản lý thú cưng và thực phẩm bổ sung trong túi đồ của học sinh",
};

export default function PetsPage() {
  return <PetBagView />;
}
