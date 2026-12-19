import { Suspense } from "react";
import { Metadata } from "next";
import { UserRole } from "@/constants";
import { requireAuth } from "@/lib/auth/guard";
import { WheelConfigView } from "@/features/teacher/wheel-management/components/WheelConfigView";
import { WheelConfigSkeleton } from "@/features/teacher/wheel-management/components/WheelConfigSkeleton";
import { getInitialWheelConfigServer } from "@/features/teacher/wheel-management/services/wheelServerService";

export const metadata: Metadata = {
  title: "Cấu Hình Vòng Quay | Quản Trị Tối Cao",
  description:
    "Thiết lập cơ cấu ô giải thưởng, tỷ lệ xác suất RTP và mô phỏng vòng quay may mắn",
};

async function WheelConfigDataContainer() {
  await requireAuth([UserRole.ADMIN, UserRole.SUPER_TEACHER]);
  const initialConfig = await getInitialWheelConfigServer();
  return <WheelConfigView initialData={initialConfig} />;
}

export default function WheelConfigPage() {
  return (
    <Suspense fallback={<WheelConfigSkeleton />}>
      <WheelConfigDataContainer />
    </Suspense>
  );
}
