"use client";

import { createContext, ReactNode, useContext } from "react";
import { AdminCronJobsPayload } from "../types";
import { useAdminCronJobs } from "../hooks/useAdminCronJobs";

export type AdminCronJobsContextType = ReturnType<typeof useAdminCronJobs>;

const AdminCronJobsContext = createContext<AdminCronJobsContextType | null>(
  null
);

interface AdminCronJobsProviderProps {
  children: ReactNode;
  initialData?: AdminCronJobsPayload;
}

export function AdminCronJobsProvider({
  children,
  initialData,
}: AdminCronJobsProviderProps) {
  const value = useAdminCronJobs(initialData);

  return (
    <AdminCronJobsContext.Provider value={value}>
      {children}
    </AdminCronJobsContext.Provider>
  );
}

export function useAdminCronJobsContext(): AdminCronJobsContextType {
  const context = useContext(AdminCronJobsContext);
  if (!context) {
    throw new Error(
      "useAdminCronJobsContext phải được gọi bên trong AdminCronJobsProvider"
    );
  }
  return context;
}
