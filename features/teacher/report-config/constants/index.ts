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

export const REPORT_WEEKDAYS: { value: number; label: string }[] = [
  { value: 1, label: "Thứ Hai" },
  { value: 2, label: "Thứ Ba" },
  { value: 3, label: "Thứ Tư" },
  { value: 4, label: "Thứ Năm" },
  { value: 5, label: "Thứ Sáu" },
  { value: 6, label: "Thứ Bảy" },
  { value: 0, label: "Chủ Nhật" },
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
    id: "coins",
    label: "Tổng kết xu Heo Đất",
    description: "Tổng xu thưởng trong kỳ và các lượt thưởng/trừ xu nổi bật.",
  },
  {
    id: "rewards",
    label: "Yêu cầu đổi quà & trả thưởng",
    description: "Số lượt đổi quà mới và các đơn đang chờ giáo viên xác nhận.",
  },
  {
    id: "leaderboard",
    label: "Top bảng xếp hạng thi đua",
    description: "Học sinh dẫn đầu xu tháng và nhóm tiến bộ vượt bậc.",
  },
  {
    id: "students_attention",
    label: "Học sinh cần lưu ý",
    description: "Danh sách học sinh bỏ lỡ nhiều bài hoặc tài khoản bị khóa PIN.",
  },
];

export const DEFAULT_REPORT_RULE_FORM: ReportRuleFormState = {
  recipientName: "",
  email: "",
  classIds: [],
  frequency: "weekly",
  dayOfWeek: 1,
  dayOfMonth: 1,
  sendHour: 7,
  sendMinute: 30,
  timezone: "Asia/Ho_Chi_Minh",
  sections: ["submissions", "coins", "rewards", "students_attention"],
  enabled: true,
  note: "",
};

const pad2 = (n: number) => String(n).padStart(2, "0");

export function describeReportSchedule(rule: {
  frequency: ReportFrequency;
  dayOfWeek: number;
  dayOfMonth: number;
  sendHour: number;
  sendMinute: number;
}): string {
  const timeLabel = `${pad2(rule.sendHour)}:${pad2(rule.sendMinute)}`;
  if (rule.frequency === "daily") {
    return `Mỗi ngày lúc ${timeLabel}`;
  }
  if (rule.frequency === "weekly") {
    const weekday =
      REPORT_WEEKDAYS.find((w) => w.value === rule.dayOfWeek)?.label ??
      "Thứ Hai";
    return `${weekday} hàng tuần lúc ${timeLabel}`;
  }
  return `Ngày ${rule.dayOfMonth} hàng tháng lúc ${timeLabel}`;
}

export function buildInitialMockReportRules(
  classes: ReportClassOption[]
): ReportRecipientRule[] {
  const allIds = classes.map((c) => c.id);
  const firstTwoIds = allIds.slice(0, 2);

  return [
    {
      id: "rule-demo-1",
      recipientName: "Ban Giám Hiệu / Quản lý cơ sở",
      email: "quanly@studentcoin.edu.vn",
      classIds: allIds,
      frequency: "weekly",
      dayOfWeek: 1,
      dayOfMonth: 1,
      sendHour: 7,
      sendMinute: 30,
      timezone: "Asia/Ho_Chi_Minh",
      sections: [
        "submissions",
        "coins",
        "rewards",
        "leaderboard",
        "students_attention",
      ],
      enabled: true,
      note: "Báo cáo tổng hợp toàn bộ các lớp đầu tuần.",
      lastSentAt: null,
    },
    ...(firstTwoIds.length > 0
      ? [
          {
            id: "rule-demo-2",
            recipientName: "Cô Nguyễn Minh Anh (Chủ nhiệm)",
            email: "minhanh.gv@studentcoin.edu.vn",
            classIds: firstTwoIds,
            frequency: "daily" as const,
            dayOfWeek: 5,
            dayOfMonth: 1,
            sendHour: 20,
            sendMinute: 0,
            timezone: "Asia/Ho_Chi_Minh",
            sections: ["submissions", "students_attention"] as ReportContentSection[],
            enabled: true,
            note: "Nhắc tiến độ nộp bài buổi tối cuối ngày.",
            lastSentAt: null,
          },
        ]
      : []),
  ];
}
