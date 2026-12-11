"use client";

import { createContext, ReactNode, useContext } from "react";
import { useTeacherNotificationsPage } from "../hooks/useTeacherNotificationsPage";
import { TeacherNotificationPagePayload } from "../types";

export type TeacherNotificationsContextType = ReturnType<
  typeof useTeacherNotificationsPage
>;

const TeacherNotificationsContext =
  createContext<TeacherNotificationsContextType | null>(null);

interface TeacherNotificationsProviderProps {
  children: ReactNode;
  initialPage: TeacherNotificationPagePayload;
}

export function TeacherNotificationsProvider({
  children,
  initialPage,
}: TeacherNotificationsProviderProps) {
  const value = useTeacherNotificationsPage(initialPage);

  return (
    <TeacherNotificationsContext.Provider value={value}>
      {children}
    </TeacherNotificationsContext.Provider>
  );
}

export function useTeacherNotificationsContext(): TeacherNotificationsContextType {
  const context = useContext(TeacherNotificationsContext);
  if (!context) {
    throw new Error(
      "useTeacherNotificationsContext phải được gọi bên trong TeacherNotificationsProvider"
    );
  }
  return context;
}
