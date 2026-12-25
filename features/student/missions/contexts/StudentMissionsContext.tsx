"use client";

import { createContext, ReactNode, useContext, useMemo } from "react";
import { DEMO_TOUR_MISSION } from "@/features/student/onboarding/constants/mockTourData";
import { ONBOARDING_TOUR_STEPS } from "@/features/student/onboarding/constants/tourSteps";
import { useStudentOnboardingStore } from "@/features/student/onboarding/stores/useStudentOnboardingStore";
import { useMissionFilter } from "../hooks/useMissionFilter";
import { useStudentMissionsInfinite } from "../hooks/useStudentMissionsInfinite";
import { StudentMissionListItem, StudentMissionsPagePayload } from "../types";

function useStudentMissionsContextValue(
  initialData?: StudentMissionsPagePayload
) {
  const filter = useMissionFilter();
  const data = useStudentMissionsInfinite(filter.selectedFilter, initialData);

  const isMissionsTourActive = useStudentOnboardingStore((s) => {
    if (s.mode !== "tour") return false;
    return (
      ONBOARDING_TOUR_STEPS.find((step) => step.id === s.currentStepId)
        ?.chapterId === "missions"
    );
  });

  const shouldShowDemoMission =
    isMissionsTourActive &&
    filter.selectedFilter === "pending" &&
    !data.missions.some((m) => m.status === "pending");

  const missionsWithTourDemo = useMemo<StudentMissionListItem[]>(() => {
    if (!shouldShowDemoMission) return data.missions;
    return [DEMO_TOUR_MISSION, ...data.missions];
  }, [data.missions, shouldShowDemoMission]);

  const activeMissionPreview = useMemo<StudentMissionListItem | undefined>(
    () => {
      if (!filter.selectedMissionId) return undefined;
      return missionsWithTourDemo.find(
        (m) => m.id === filter.selectedMissionId
      );
    },
    [filter.selectedMissionId, missionsWithTourDemo]
  );

  return {
    ...data,
    missions: missionsWithTourDemo,
    activeMissionPreview,
    ...filter,
  };
}

export type StudentMissionsContextType = ReturnType<
  typeof useStudentMissionsContextValue
>;

const StudentMissionsContext = createContext<StudentMissionsContextType | null>(
  null
);

interface StudentMissionsProviderProps {
  children: ReactNode;
  initialData?: StudentMissionsPagePayload;
}

export function StudentMissionsProvider({
  children,
  initialData,
}: StudentMissionsProviderProps) {
  const value = useStudentMissionsContextValue(initialData);

  return (
    <StudentMissionsContext.Provider value={value}>
      {children}
    </StudentMissionsContext.Provider>
  );
}

export function useStudentMissionsContext(): StudentMissionsContextType {
  const context = useContext(StudentMissionsContext);
  if (!context) {
    throw new Error(
      "useStudentMissionsContext phải được gọi bên trong StudentMissionsProvider"
    );
  }
  return context;
}
