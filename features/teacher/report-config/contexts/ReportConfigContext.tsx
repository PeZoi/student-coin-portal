"use client";

import { createContext, ReactNode, useContext } from "react";
import { useReportConfig } from "../hooks/useReportConfig";
import { ReportClassOption, ReportRecipientRule } from "../types";

export type ReportConfigContextType = ReturnType<typeof useReportConfig>;

const ReportConfigContext = createContext<ReportConfigContextType | null>(null);

interface ReportConfigProviderProps {
  children: ReactNode;
  initialClasses: ReportClassOption[];
  initialRules: ReportRecipientRule[];
}

export function ReportConfigProvider({
  children,
  initialClasses,
  initialRules,
}: ReportConfigProviderProps) {
  const value = useReportConfig(initialClasses, initialRules);

  return (
    <ReportConfigContext.Provider value={value}>
      {children}
    </ReportConfigContext.Provider>
  );
}

export function useReportConfigContext(): ReportConfigContextType {
  const context = useContext(ReportConfigContext);
  if (!context) {
    throw new Error(
      "useReportConfigContext phải được gọi bên trong ReportConfigProvider"
    );
  }
  return context;
}
