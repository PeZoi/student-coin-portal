"use client";

import { createContext, useContext, ReactNode } from "react";
import { useAiLogs } from "../hooks/useAiLogs";
import { AiLogsPagePayload } from "../types";

export type AiLogsContextValue = ReturnType<typeof useAiLogs>;

const AiLogsContext = createContext<AiLogsContextValue | null>(null);

interface AiLogsProviderProps {
  initialData?: AiLogsPagePayload;
  children: ReactNode;
}

export function AiLogsProvider({
  initialData,
  children,
}: AiLogsProviderProps) {
  const value = useAiLogs(initialData);

  return (
    <AiLogsContext.Provider value={value}>{children}</AiLogsContext.Provider>
  );
}

export function useAiLogsContext(): AiLogsContextValue {
  const context = useContext(AiLogsContext);
  if (!context) {
    throw new Error(
      "useAiLogsContext phải được sử dụng bên trong AiLogsProvider"
    );
  }
  return context;
}
