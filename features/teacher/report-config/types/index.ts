export type ReportFrequency = "daily" | "weekly" | "monthly";

export type ReportContentSection = "submissions" | "rewards";

export interface ReportClassOption {
  id: string;
  class_name: string;
  student_count: number;
}

export interface ReportRecipientRule {
  id: string;
  reportName: string;
  emails: string[];
  classIds: string[];
  frequency: ReportFrequency;
  daysOfWeek: number[]; // 1 (Thứ 2) .. 6 (Thứ 7), 0 (Chủ nhật)
  daysOfMonth: number[]; // 1 .. 31
  includeLastDayOfMonth: boolean;
  sendHour: number; // 0 .. 23
  sendMinute: number; // 0 .. 59
  timezone: string;
  section: ReportContentSection;
  enabled: boolean;
  lastSentAt: string | null;
}

export type ReportRuleSubmitData = Omit<ReportRecipientRule, "id" | "lastSentAt">;

export interface ReportRuleFormState
  extends Omit<ReportRuleSubmitData, "section"> {
  section: ReportContentSection | null;
}

export interface ReportConfigKpiSummary {
  totalRules: number;
  enabledRules: number;
  disabledRules: number;
  uniqueEmailsCount: number;
  coveredClassesCount: number;
  totalClassesCount: number;
  nextScheduleLabel: string;
}
