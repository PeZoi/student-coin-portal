"use client";

import React, { createContext, useContext } from "react";
import { useStudentOnboardingFlow } from "../hooks/useStudentOnboardingFlow";

export type StudentOnboardingContextType = ReturnType<
  typeof useStudentOnboardingFlow
>;

const StudentOnboardingContext =
  createContext<StudentOnboardingContextType | null>(null);

export function StudentOnboardingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const value = useStudentOnboardingFlow();

  return (
    <StudentOnboardingContext.Provider value={value}>
      {children}
    </StudentOnboardingContext.Provider>
  );
}

/**
 * Truy xuất state & actions của Hướng dẫn Tân Thủ (Rule 10: Feature Context Pattern)
 */
export function useStudentOnboardingContext(): StudentOnboardingContextType {
  const ctx = useContext(StudentOnboardingContext);
  if (!ctx) {
    throw new Error(
      "useStudentOnboardingContext phải được dùng bên trong <StudentOnboardingProvider>."
    );
  }
  return ctx;
}
