"use client";

import { createContext, useContext, ReactNode } from "react";
import { AuthSecurityConfig } from "@/types/systemConfig";
import { AvailableClassItem } from "@/features/teacher/teacher-management/types";
import { StudentItem } from "@/features/teacher/student-management/types";
import { useManageStudents } from "../hooks/useManageStudents";

export type ManageStudentsContextType = ReturnType<typeof useManageStudents>;

const ManageStudentsContext = createContext<ManageStudentsContextType | null>(
  null
);

interface ManageStudentsProviderProps {
  children: ReactNode;
  initialStudents?: StudentItem[];
  initialClasses?: AvailableClassItem[];
  userRole?: string;
  authSecurity?: AuthSecurityConfig;
}

/**
 * Feature Provider cho module Quản lý học sinh toàn trường
 * - Kết hợp SSR `initialStudents` + `initialClasses` + Memoized Context Value
 */
export function ManageStudentsProvider({
  children,
  initialStudents,
  initialClasses,
  userRole,
  authSecurity,
}: ManageStudentsProviderProps) {
  const value = useManageStudents(
    initialStudents,
    initialClasses,
    userRole,
    authSecurity
  );

  return (
    <ManageStudentsContext.Provider value={value}>
      {children}
    </ManageStudentsContext.Provider>
  );
}

export function useOptionalManageStudentsContext(): ManageStudentsContextType | null {
  return useContext(ManageStudentsContext);
}

export function useManageStudentsContext(): ManageStudentsContextType {
  const context = useContext(ManageStudentsContext);
  if (!context) {
    throw new Error(
      "useManageStudentsContext phải được sử dụng bên trong ManageStudentsProvider"
    );
  }
  return context;
}
