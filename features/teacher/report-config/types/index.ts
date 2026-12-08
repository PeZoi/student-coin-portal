export type ReportFrequency = "daily" | "weekly" | "monthly";

export type ReportRuleStatusFilter = "all" | "enabled" | "disabled";

export type ReportContentSection =
  | "submissions"
  | "coins"
  | "rewards"
  | "leaderboard"
  | "students_attention";

export interface ReportClassOption {
  id: string;
  class_name: string;
  student_count: number;
}

export interface ReportRecipientRule {
  id: string;
  recipientName: string;
  email: string;
  classIds: string[];
  frequency: ReportFrequency;
  dayOfWeek: number; // 1 (Thứ 2) .. 0 (Chủ nhật)
  dayOfMonth: number; // 1 .. 31
  sendHour: number; // 0 .. 23
  sendMinute: number; // 0 .. 59
  timezone: string;
  sections: ReportContentSection[];
  enabled: boolean;
  note: string;
  lastSentAt: string | null;
}

export interface ReportRuleFormState {
  recipientName: string;
  email: string;
  classIds: string[];
  frequency: ReportFrequency;
  dayOfWeek: number;
  dayOfMonth: number;
  sendHour: number;
  sendMinute: number;
  timezone: string;
  sections: ReportContentSection[];
  enabled: boolean;
  note: string;
}

export interface ReportConfigKpiSummary {
  totalRules: number;
  enabledRules: number;
  disabledRules: number;
  coveredClassesCount: number;
  totalClassesCount: number;
  nextScheduleLabel: string;
}
