import type { Metadata } from "next";
import { OfflineView } from "@/features/shared/pwa/components/OfflineView";

export const metadata: Metadata = {
  title: "Mất kết nối mạng | Spark the Present",
};

export default function OfflinePage() {
  return <OfflineView />;
}
