import * as XLSX from "xlsx-js-style";
import {
  buildClassRewardsUrl,
  buildClassSubmissionsUrl,
  buildPendingRewardClassGroups,
  buildReportExcelFileName,
  buildReportExcelWorkbook,
  buildSubmissionClassGroups,
  buildSubmissionDetailUrl,
  interpolateTemplateVars,
  renderReportEmailHtml,
  ReportClassRewardGroup,
  ReportClassSubmissionGroup,
  ReportMissionStatusTone,
  ReportRewardRow,
  ReportRewardsSummary,
  ReportSubmissionRow,
  ReportSubmissionsSummary,
  resolveAbsoluteUrl,
  summarizeRewards,
  summarizeSubmissions,
} from "@/lib/reports/reportTemplateRenderer";
import { ReportEmailSettingsFormState, ReportTemplateKey } from "../types";

export {
  buildClassRewardsUrl,
  buildClassSubmissionsUrl,
  buildSubmissionDetailUrl,
  interpolateTemplateVars,
  resolveAbsoluteUrl,
};

export type SampleMissionStatusTone = ReportMissionStatusTone;
export type SampleSubmissionRow = ReportSubmissionRow;
export type SampleRewardRow = ReportRewardRow;
export type SampleClassSubmissionGroup = ReportClassSubmissionGroup;
export type SampleClassRewardGroup = ReportClassRewardGroup;
export type SampleSubmissionsSummary = ReportSubmissionsSummary;
export type SampleRewardsSummary = ReportRewardsSummary;

export const SAMPLE_REPORT_META: Record<
  ReportTemplateKey,
  {
    sampleReportName: string;
  }
> = {
  submissions: {
    sampleReportName: "Báo cáo tiến độ đầu tuần",
  },
  rewards: {
    sampleReportName: "Tổng hợp đổi quà Heo Đất",
  },
};

const SAMPLE_SUBMISSIONS_ROWS: SampleSubmissionRow[] = [
  {
    classId: "class-1a",
    className: "Lớp 1A",
    missionId: "mission-1a-1",
    missionTitle: "Viết đoạn văn tả ngôi trường của em",
    dueDateLabel: "12/12/2026 21:00",
    statusLabel: "Còn 2 ngày",
    statusTone: "active",
    assignedCount: 24,
    submittedCount: 22,
    pendingReviewCount: 4,
    unsubmittedCount: 2,
    completionRate: 92,
  },
  {
    classId: "class-1a",
    className: "Lớp 1A",
    missionId: "mission-1a-2",
    missionTitle: "Đọc hiểu & trả lời câu hỏi Tuần 14",
    dueDateLabel: "08/12/2026 20:00",
    statusLabel: "Đang nộp bù",
    statusTone: "grace",
    assignedCount: 24,
    submittedCount: 20,
    pendingReviewCount: 3,
    unsubmittedCount: 4,
    completionRate: 83,
  },
  {
    classId: "class-1a",
    className: "Lớp 1A",
    missionId: "mission-1a-3",
    missionTitle: "Luyện viết chính tả bài Quê hương",
    dueDateLabel: "13/12/2026 20:00",
    statusLabel: "Còn 3 ngày",
    statusTone: "active",
    assignedCount: 24,
    submittedCount: 21,
    pendingReviewCount: 2,
    unsubmittedCount: 3,
    completionRate: 88,
  },
  {
    classId: "class-1a",
    className: "Lớp 1A",
    missionId: "mission-1a-4",
    missionTitle: "Hoàn thành phiếu bài tập Toán cuối tuần",
    dueDateLabel: "14/12/2026 20:00",
    statusLabel: "Còn 4 ngày",
    statusTone: "active",
    assignedCount: 24,
    submittedCount: 19,
    pendingReviewCount: 1,
    unsubmittedCount: 5,
    completionRate: 79,
  },
  {
    classId: "class-2a",
    className: "Lớp 2A",
    missionId: "mission-2a-1",
    missionTitle: "Giải toán có lời văn (Phiếu số 5)",
    dueDateLabel: "11/12/2026 20:00",
    statusLabel: "Còn 1 ngày",
    statusTone: "active",
    assignedCount: 20,
    submittedCount: 18,
    pendingReviewCount: 2,
    unsubmittedCount: 2,
    completionRate: 90,
  },
  {
    classId: "class-2a",
    className: "Lớp 2A",
    missionId: "mission-2a-2",
    missionTitle: "Ôn tập bảng nhân chia phạm vi 100",
    dueDateLabel: "10/12/2026 20:00",
    statusLabel: "Còn 6 giờ 15 phút",
    statusTone: "soon",
    assignedCount: 20,
    submittedCount: 16,
    pendingReviewCount: 2,
    unsubmittedCount: 4,
    completionRate: 80,
  },
  {
    classId: "class-3a",
    className: "Lớp 3A",
    missionId: "mission-3a-1",
    missionTitle: "Luyện đọc & ghi âm đoạn hội thoại",
    dueDateLabel: "13/12/2026 21:00",
    statusLabel: "Còn 3 ngày",
    statusTone: "active",
    assignedCount: 18,
    submittedCount: 18,
    pendingReviewCount: 0,
    unsubmittedCount: 0,
    completionRate: 100,
  },
];

const SAMPLE_REWARDS_ROWS: SampleRewardRow[] = [
  {
    studentName: "Nguyễn Minh Khang",
    classId: "class-1a",
    className: "Lớp 1A",
    choiceType: "Tiền mặt",
    giftDetail: "Đổi 10.000 xu nhận tiền mặt",
    coins: 10000,
    amountVnd: 50000,
    status: "pending",
    statusLabel: "Chờ duyệt",
    requestedAt: "09/12/2026 08:15",
  },
  {
    studentName: "Trần Gia Hân",
    classId: "class-1a",
    className: "Lớp 1A",
    choiceType: "Quà tự chọn",
    giftDetail: "Bộ bút màu 36 màu cao cấp",
    coins: 15000,
    amountVnd: 75000,
    status: "pending",
    statusLabel: "Chờ duyệt",
    requestedAt: "09/12/2026 09:05",
  },
  {
    studentName: "Đỗ Minh Quân",
    classId: "class-1a",
    className: "Lớp 1A",
    choiceType: "Tiền mặt",
    giftDetail: "Đổi 5.000 xu nhận tiền mặt",
    coins: 5000,
    amountVnd: 25000,
    status: "pending",
    statusLabel: "Chờ duyệt",
    requestedAt: "09/12/2026 11:20",
  },
  {
    studentName: "Hoàng Thảo Vy",
    classId: "class-1a",
    className: "Lớp 1A",
    choiceType: "Quà tự chọn",
    giftDetail: "Hộp bút hình phi hành gia",
    coins: 10000,
    amountVnd: 50000,
    status: "pending",
    statusLabel: "Chờ duyệt",
    requestedAt: "10/12/2026 08:05",
  },
  {
    studentName: "Lê Hoàng Nam",
    classId: "class-2a",
    className: "Lớp 2A",
    choiceType: "Tiền mặt",
    giftDetail: "Đổi 5.000 xu nhận tiền mặt",
    coins: 5000,
    amountVnd: 25000,
    status: "approved",
    statusLabel: "Đã duyệt",
    requestedAt: "08/12/2026 19:40",
  },
  {
    studentName: "Vũ Bảo Ngọc",
    classId: "class-2a",
    className: "Lớp 2A",
    choiceType: "Quà tự chọn",
    giftDetail: "Bình giữ nhiệt hình gấu",
    coins: 10000,
    amountVnd: 50000,
    status: "pending",
    statusLabel: "Chờ duyệt",
    requestedAt: "10/12/2026 07:50",
  },
  {
    studentName: "Phạm Ngọc Ánh",
    classId: "class-3a",
    className: "Lớp 3A",
    choiceType: "Quà tự chọn",
    giftDetail: "Sổ tay bìa cứng + Sticker",
    coins: 5000,
    amountVnd: 25000,
    status: "pending",
    statusLabel: "Chờ duyệt",
    requestedAt: "08/12/2026 20:10",
  },
];

export function getSampleSubmissionClassGroups(): SampleClassSubmissionGroup[] {
  return buildSubmissionClassGroups(SAMPLE_SUBMISSIONS_ROWS);
}

export function getSampleSubmissionsSummary(): SampleSubmissionsSummary {
  return summarizeSubmissions(getSampleSubmissionClassGroups());
}

export function getSamplePendingRewardClassGroups(): SampleClassRewardGroup[] {
  return buildPendingRewardClassGroups(SAMPLE_REWARDS_ROWS);
}

export function getSampleRewardsSummary(): SampleRewardsSummary {
  return summarizeRewards(getSamplePendingRewardClassGroups());
}

export function buildSampleExcelFileName(
  prefix: string,
  date = new Date()
): string {
  return buildReportExcelFileName(prefix, date);
}

export function buildReportEmailHtml(
  settings: ReportEmailSettingsFormState,
  templateKey: ReportTemplateKey,
  options?: { isLocalPreview?: boolean }
): string {
  const submissionGroups = getSampleSubmissionClassGroups();
  const rewardGroups = getSamplePendingRewardClassGroups();

  return renderReportEmailHtml({
    settings,
    templateKey,
    reportName: SAMPLE_REPORT_META[templateKey].sampleReportName,
    submissionsData: {
      groups: submissionGroups,
      summary: summarizeSubmissions(submissionGroups),
    },
    rewardsData: {
      groups: rewardGroups,
      summary: summarizeRewards(rewardGroups),
    },
    isLocalPreview: options?.isLocalPreview,
  });
}

export function downloadSampleReportExcel(
  settings: ReportEmailSettingsFormState,
  templateKey: ReportTemplateKey,
  graceDays: number = 7
): string {
  const submissionGroups = getSampleSubmissionClassGroups();
  const rewardGroups = getSamplePendingRewardClassGroups();

  const { workbook, fileName } = buildReportExcelWorkbook({
    settings,
    templateKey,
    submissionsData: {
      groups: submissionGroups,
      summary: summarizeSubmissions(submissionGroups),
    },
    rewardsData: {
      groups: rewardGroups,
      summary: summarizeRewards(rewardGroups),
    },
    graceDays,
  });

  XLSX.writeFile(workbook, fileName);
  return fileName;
}
