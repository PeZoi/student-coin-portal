"use client";

import { DashboardBackgroundDecor } from "@/features/student/dashboard/components/DashboardBackgroundDecor";
import { StudentBackButton } from "@/features/student/shared/components/StudentBackButton";
import { StudentMissionsProvider } from "../contexts/StudentMissionsContext";
import { StudentMissionsPagePayload } from "../types";
import { MissionBook } from "./MissionBook";

interface MissionsViewProps {
  initialData?: StudentMissionsPagePayload;
}

export function MissionsView({ initialData }: MissionsViewProps) {
  return (
    <StudentMissionsProvider initialData={initialData}>
      <div className="relative w-full h-full flex-1 flex flex-col items-center justify-start px-2 sm:px-4 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] min-h-0 overflow-hidden select-none">
        <DashboardBackgroundDecor />

        <div className="relative z-30 w-full max-w-5xl flex items-center justify-between gap-2 mb-1 sm:mb-2 flex-shrink-0 pt-0.5 px-1 sm:px-2">
          <StudentBackButton />
        </div>

        <div className="relative z-10 w-full flex-1 flex flex-col items-center justify-center min-h-0 overflow-hidden">
          <MissionBook />
        </div>
      </div>
    </StudentMissionsProvider>
  );
}
