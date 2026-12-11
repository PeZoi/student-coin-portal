"use client";

import { createContext, ReactNode, useContext } from "react";
import { useStudentNotifications } from "../hooks/useStudentNotifications";
import { StudentNotificationsInitialData } from "../types";

export type StudentNotificationsContextType = ReturnType<
  typeof useStudentNotifications
>;

const StudentNotificationsContext =
  createContext<StudentNotificationsContextType | null>(null);

interface StudentNotificationsProviderProps {
  children: ReactNode;
  initialData: StudentNotificationsInitialData;
}

export function StudentNotificationsProvider({
  children,
  initialData,
}: StudentNotificationsProviderProps) {
  const value = useStudentNotifications(initialData);

  return (
    <StudentNotificationsContext.Provider value={value}>
      {children}
    </StudentNotificationsContext.Provider>
  );
}

export function useStudentNotificationsContext(): StudentNotificationsContextType {
  const context = useContext(StudentNotificationsContext);
  if (!context) {
    throw new Error(
      "useStudentNotificationsContext phải được gọi bên trong StudentNotificationsProvider"
    );
  }
  return context;
}
