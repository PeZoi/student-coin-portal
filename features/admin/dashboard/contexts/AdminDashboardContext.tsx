"use client";

import { createContext, ReactNode, useContext } from "react";
import { useAdminDashboard } from "../hooks/useAdminDashboard";
import type { AdminDashboardPayload } from "../types";

export type AdminDashboardContextType = ReturnType<typeof useAdminDashboard>;

const AdminDashboardContext = createContext<AdminDashboardContextType | null>(
  null
);

interface AdminDashboardProviderProps {
  children: ReactNode;
  initialData?: AdminDashboardPayload;
}

export function AdminDashboardProvider({
  children,
  initialData,
}: AdminDashboardProviderProps) {
  const value = useAdminDashboard(initialData);
  return (
    <AdminDashboardContext.Provider value={value}>
      {children}
    </AdminDashboardContext.Provider>
  );
}

export function useAdminDashboardContext(): AdminDashboardContextType {
  const context = useContext(AdminDashboardContext);
  if (!context) {
    throw new Error(
      "useAdminDashboardContext phải được gọi bên trong AdminDashboardProvider"
    );
  }
  return context;
}
