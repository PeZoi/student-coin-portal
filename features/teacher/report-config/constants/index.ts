import {
  ReportClassOption,
  ReportContentSection,
  ReportFrequency,
  ReportRecipientRule,
  ReportRuleFormState,
} from "../types";

export const REPORT_FREQUENCY_META: Record<
  ReportFrequency,
  { label: string; badgeClass: string }
> = {
  daily: {
    label: "Hàng ngày",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  weekly: {
    label: "Hàng tuần",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  monthly: {
    label: "Hàng tháng",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
};

export const REPORT_WEEKDAYS: {
  value: number;
  label: string;
  shortLabel: string;
}[] = [
    { value: 1, label: "Thứ Hai", shortLabel: "T2" },
    { value: 2, label: "Thứ Ba", shortLabel: "T3" },
    { value: 3, label: "Thứ Tư", shortLabel: "T4" },
    { value: 4, label: "Thứ Năm", shortLabel: "T5" },
    { value: 5, label: "Thứ Sáu", shortLabel: "T6" },
    { value: 6, label: "Thứ Bảy", shortLabel: "T7" },
    { value: 0, label: "Chủ Nhật", shortLabel: "CN" },
  ];

export const REPORT_CONTENT_SECTIONS: {
  id: ReportContentSection;
  label: string;
  description: string;
}[] = [
  {
    id: "submissions",
    label: "Tiến độ nộp & chấm bài tập",
    description: "Tỷ lệ hoàn thành bài tập, bài quá hạn và bài chờ duyệt.",
  },
  {
    id: "rewards",
    label: "Yêu cầu đổi quà & trả thưởng",
    description: "Số lượt đổi quà mới và các đơn đang chờ giáo viên xác nhận.",
  },
];

export const DEFAULT_REPORT_RULE_FORM: ReportRuleFormState = {
  reportName: "",
  emails: [],
  classIds: [],
  frequency: "weekly",
  daysOfWeek: [1],
  daysOfMonth: [1],
  includeLastDayOfMonth: false,
  sendHour: 7,
  sendMinute: 30,
  timezone: "Asia/Ho_Chi_Minh",
  section: null,
  enabled: true,
};

const pad2 = (n: number) => String(n).padStart(2, "0");

export function describeReportSchedule(rule: {
  frequency: ReportFrequency;
  daysOfWeek: number[];
  daysOfMonth: number[];
  includeLastDayOfMonth?: boolean;
  sendHour: number;
  sendMinute: number;
}): string {
  const timeLabel = `${pad2(rule.sendHour)}:${pad2(rule.sendMinute)}`;
  if (rule.frequency === "daily") {
    return `Mỗi ngày lúc ${timeLabel}`;
  }
  if (rule.frequency === "weekly") {
    const ordered = REPORT_WEEKDAYS.filter((w) =>
      rule.daysOfWeek.includes(w.value)
    );
    if (ordered.length === 0) {
      return `Chưa chọn ngày trong tuần lúc ${timeLabel}`;
    }
    if (ordered.length === 7) {
      return `Mỗi ngày (T2 - CN) lúc ${timeLabel}`;
    }
    if (ordered.length === 1) {
      return `${ordered[0].label} hàng tuần lúc ${timeLabel}`;
    }
    return `${ordered.map((w) => w.shortLabel).join(", ")} hàng tuần lúc ${timeLabel}`;
  }

  const sortedDays = [...rule.daysOfMonth].sort((a, b) => a - b);
  const parts: string[] = [];
  if (sortedDays.length > 0) {
    parts.push(`Ngày ${sortedDays.join(", ")}`);
  }
  if (rule.includeLastDayOfMonth) {
    parts.push("Ngày cuối tháng");
  }
  if (parts.length === 0) {
    return `Chưa chọn ngày trong tháng lúc ${timeLabel}`;
  }
  return `${parts.join(" & ")} hàng tháng lúc ${timeLabel}`;
}

export function buildInitialMockReportRules(
  classes: ReportClassOption[]
): ReportRecipientRule[] {
  const allIds = classes.map((c) => c.id);
  const firstTwoIds = allIds.slice(0, 2);

  return [
    {
      id: "rule-demo-1",
      reportName: "Báo cáo tổng kết đầu tuần toàn trường",
      emails: ["quanly@studentcoin.edu.vn", "bgh@studentcoin.edu.vn"],
      classIds: allIds,
      frequency: "weekly",
      daysOfWeek: [1],
      daysOfMonth: [1],
      includeLastDayOfMonth: false,
      sendHour: 7,
      sendMinute: 30,
      timezone: "Asia/Ho_Chi_Minh",
      section: "submissions",
      enabled: true,
      lastSentAt: null,
    },
    ...(firstTwoIds.length > 0
      ? [
        {
          id: "rule-demo-2",
          reportName: "Nhắc tiến độ nộp bài buổi tối",
          emails: ["minhanh.gv@studentcoin.edu.vn"],
          classIds: firstTwoIds,
          frequency: "daily" as const,
          daysOfWeek: [5],
          daysOfMonth: [1],
          includeLastDayOfMonth: false,
          sendHour: 20,
          sendMinute: 0,
            timezone: "Asia/Ho_Chi_Minh",
            section: "rewards" as ReportContentSection,
            enabled: true,
          lastSentAt: null,
        },
      ]
      : []),
  ];
}
