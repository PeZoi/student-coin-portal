"use client";

import { createContext, ReactNode, useContext } from "react";
import { DEMO_TOUR_MISSION } from "@/features/student/onboarding/constants/mockTourData";
import { ONBOARDING_TOUR_STEPS } from "@/features/student/onboarding/constants/tourSteps";
import { useStudentOnboardingStore } from "@/features/student/onboarding/stores/useStudentOnboardingStore";
import { useMissionFilter } from "../hooks/useMissionFilter";
import { useStudentMissionsData } from "../hooks/useStudentMissionsData";
import { StudentMissionsPayload } from "../types";

function useStudentMissionsContextValue(initialData?: StudentMissionsPayload) {
  const data = useStudentMissionsData(initialData);
  const isMissionsTourActive = useStudentOnboardingStore((s) => {
    if (s.mode !== "tour") return false;
    return (
      ONBOARDING_TOUR_STEPS.find((step) => step.id === s.currentStepId)
        ?.chapterId === "missions"
    );
  });

  const missionsWithTourDemo =
    isMissionsTourActive && !data.missions.some((m) => m.status === "pending")
      ? [DEMO_TOUR_MISSION, ...data.missions]
      : data.missions;

  const filter = useMissionFilter(missionsWithTourDemo);

  return {
    ...data,
    missions: missionsWithTourDemo,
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
  initialData?: StudentMissionsPayload;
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
