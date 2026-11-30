import type { Metadata } from "next";
import { PetShopView } from "@/features/student/pet-shop/components/PetShopView";

export const metadata: Metadata = {
  title: "Cửa hàng thú cưng - Student Coin Portal",
  description: "Cửa hàng thú cưng dành cho học sinh",
};

export default function PetShopPage() {
  return <PetShopView />;
}
