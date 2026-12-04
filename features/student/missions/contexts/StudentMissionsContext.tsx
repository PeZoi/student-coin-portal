"use client";

import { createContext, ReactNode, useContext } from "react";
import { useMissionFilter } from "../hooks/useMissionFilter";
import { useStudentMissionsData } from "../hooks/useStudentMissionsData";
import { StudentMissionsPayload } from "../types";

function useStudentMissionsContextValue(initialData?: StudentMissionsPayload) {
  const data = useStudentMissionsData(initialData);
  const filter = useMissionFilter(data.missions);

  return {
    ...data,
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
