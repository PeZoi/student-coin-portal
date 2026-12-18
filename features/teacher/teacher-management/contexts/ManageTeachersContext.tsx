"use client";

import { createContext, useContext, ReactNode } from "react";
import { useManageTeachers } from "../hooks/useManageTeachers";
import {
  AvailableClassItem,
  TeacherStaffItem,
} from "@/features/teacher/teacher-management/types";
import type { AuthSecurityConfig } from "@/types/systemConfig";

export type ManageTeachersContextType = ReturnType<typeof useManageTeachers>;

const ManageTeachersContext = createContext<ManageTeachersContextType | null>(
  null
);

interface ManageTeachersProviderProps {
  children: ReactNode;
  initialTeachers?: TeacherStaffItem[];
  initialClasses?: AvailableClassItem[];
  userRole?: string;
  currentUserId?: string;
  authSecurity?: AuthSecurityConfig;
}

export function ManageTeachersProvider({
  children,
  initialTeachers,
  initialClasses,
  userRole,
  currentUserId,
  authSecurity,
}: ManageTeachersProviderProps) {
  const value = useManageTeachers({
    initialTeachers,
    initialClasses,
    userRole,
    currentUserId,
    authSecurity,
  });

  return (
    <ManageTeachersContext.Provider value={value}>
      {children}
    </ManageTeachersContext.Provider>
  );
}

export function useManageTeachersContext(): ManageTeachersContextType {
  const context = useContext(ManageTeachersContext);
  if (!context) {
    throw new Error(
      "useManageTeachersContext phải được sử dụng bên trong ManageTeachersProvider"
    );
  }
  return context;
}
