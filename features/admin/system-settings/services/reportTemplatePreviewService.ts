import * as XLSX from "xlsx-js-style";
import { AppRoutes } from "@/constants/routes";
import { formatDate } from "@/lib/date";
import { ReportEmailSettingsFormState, ReportTemplateKey } from "../types";

export type SampleMissionStatusTone = "active" | "soon" | "grace";

export interface SampleSubmissionRow {
  classId: string;
  className: string;
  missionId: string;
  missionTitle: string;
  dueDateLabel: string;
  statusLabel: string;
  statusTone: SampleMissionStatusTone;
  assignedCount: number;
  submittedCount: number;
  pendingReviewCount: number;
  unsubmittedCount: number;
  completionRate: number;
}

export interface SampleRewardRow {
  studentName: string;
  classId: string;
  className: string;
  choiceType: string;
  giftDetail: string;
  coins: number;
  amountVnd: number;
  status: "pending" | "approved";
  statusLabel: string;
  requestedAt: string;
}

export const SAMPLE_REPORT_META: Record<
  ReportTemplateKey,
  {
    sampleReportName: string;
    excelSheetName: string;
  }
> = {
  submissions: {
    sampleReportName: "Báo cáo tiến độ đầu tuần",
    excelSheetName: "Tien do bai tap",
  },
  rewards: {
    sampleReportName: "Tổng hợp đổi quà Heo Đất",
    excelSheetName: "Yeu cau doi qua",
  },
};

const MAX_EMAIL_ROWS_PER_CLASS = 3;

const EXCEL_COLORS = {
  BRAND_BLUE: "0A62D6",
  WHITE: "FFFFFF",
  MUTED_SLATE: "64748B",
  TEXT_DARK: "0F172A",
  TEXT_BODY: "334155",
  GROUP_BG: "F1F5F9",
  TOTAL_BG: "EAF2FF",
  BORDER_RGB: "CBD5E1",
} as const;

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

export interface SampleClassSubmissionGroup {
  classId: string;
  className: string;
  studentCount: number;
  missions: SampleSubmissionRow[];
  totalAssigned: number;
  totalSubmitted: number;
  totalPendingReview: number;
  totalUnsubmitted: number;
  completionRate: number;
  completionRateLabel: string;
}

export interface SampleClassRewardGroup {
  classId: string;
  className: string;
  requests: SampleRewardRow[];
  totalRequests: number;
  totalCoins: number;
  totalAmountVnd: number;
}

export interface SampleRewardsSummary {
  totalPendingRequests: number;
  totalClasses: number;
  totalCoins: number;
  totalAmountVnd: number;
}

export interface SampleSubmissionsSummary {
  totalMissions: number;
  totalClasses: number;
  totalAssigned: number;
  totalSubmitted: number;
  totalPendingReview: number;
  totalUnsubmitted: number;
  overallRate: number;
  overallRateLabel: string;
}

function groupRowsByClass<T extends { className: string }>(
  rows: T[]
): Array<[string, T[]]> {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const list = map.get(row.className) ?? [];
    list.push(row);
    map.set(row.className, list);
  }
  return Array.from(map.entries());
}

export function getSampleSubmissionClassGroups(): SampleClassSubmissionGroup[] {
  return groupRowsByClass(SAMPLE_SUBMISSIONS_ROWS).map(
    ([className, missions]) => {
      const totalAssigned = missions.reduce((s, m) => s + m.assignedCount, 0);
      const totalSubmitted = missions.reduce((s, m) => s + m.submittedCount, 0);
      const totalPendingReview = missions.reduce(
        (s, m) => s + m.pendingReviewCount,
        0
      );
      const totalUnsubmitted = missions.reduce(
        (s, m) => s + m.unsubmittedCount,
        0
      );
      const completionRate =
        totalAssigned > 0
          ? Math.round((totalSubmitted / totalAssigned) * 1000) / 10
          : 0;

      return {
        classId: missions[0]?.classId ?? "",
        className,
        studentCount: missions[0]?.assignedCount ?? 0,
        missions,
        totalAssigned,
        totalSubmitted,
        totalPendingReview,
        totalUnsubmitted,
        completionRate,
        completionRateLabel: `${completionRate.toLocaleString("vi-VN")}%`,
      };
    }
  );
}

export function getSamplePendingRewardClassGroups(): SampleClassRewardGroup[] {
  const pendingRows = SAMPLE_REWARDS_ROWS.filter((r) => r.status === "pending");
  return groupRowsByClass(pendingRows).map(([className, requests]) => ({
    classId: requests[0]?.classId ?? "",
    className,
    requests,
    totalRequests: requests.length,
    totalCoins: requests.reduce((s, r) => s + r.coins, 0),
    totalAmountVnd: requests.reduce((s, r) => s + r.amountVnd, 0),
  }));
}

export function getSampleRewardsSummary(): SampleRewardsSummary {
  const groups = getSamplePendingRewardClassGroups();
  return {
    totalPendingRequests: groups.reduce((s, g) => s + g.totalRequests, 0),
    totalClasses: groups.length,
    totalCoins: groups.reduce((s, g) => s + g.totalCoins, 0),
    totalAmountVnd: groups.reduce((s, g) => s + g.totalAmountVnd, 0),
  };
}

export function getSampleSubmissionsSummary(): SampleSubmissionsSummary {
  const groups = getSampleSubmissionClassGroups();
  const totalAssigned = groups.reduce((s, g) => s + g.totalAssigned, 0);
  const totalSubmitted = groups.reduce((s, g) => s + g.totalSubmitted, 0);
  const totalPendingReview = groups.reduce(
    (s, g) => s + g.totalPendingReview,
    0
  );
  const totalUnsubmitted = groups.reduce((s, g) => s + g.totalUnsubmitted, 0);
  const overallRate =
    totalAssigned > 0
      ? Math.round((totalSubmitted / totalAssigned) * 1000) / 10
      : 0;

  return {
    totalMissions: SAMPLE_SUBMISSIONS_ROWS.length,
    totalClasses: groups.length,
    totalAssigned,
    totalSubmitted,
    totalPendingReview,
    totalUnsubmitted,
    overallRate,
    overallRateLabel: `${overallRate.toLocaleString("vi-VN")}%`,
  };
}

export function resolveAbsoluteUrl(baseUrl: string, pathOrUrl: string): string {
  const trimmedPath = pathOrUrl.trim();
  if (!trimmedPath) return baseUrl.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmedPath)) return trimmedPath;
  const cleanBase = baseUrl.trim().replace(/\/+$/, "");
  const cleanPath = trimmedPath.startsWith("/")
    ? trimmedPath
    : `/${trimmedPath}`;
  return `${cleanBase}${cleanPath}`;
}

export function buildClassSubmissionsUrl(
  portalBaseUrl: string,
  classId: string
): string {
  const base = resolveAbsoluteUrl(portalBaseUrl, AppRoutes.TEACHER.SUBMISSIONS);
  return `${base}?classId=${encodeURIComponent(classId)}`;
}

export function buildSubmissionDetailUrl(
  portalBaseUrl: string,
  missionId: string,
  classId: string
): string {
  const base = resolveAbsoluteUrl(
    portalBaseUrl,
    AppRoutes.TEACHER.SUBMISSION_DETAIL(missionId)
  );
  return `${base}?classId=${encodeURIComponent(classId)}`;
}

export function buildClassRewardsUrl(
  portalBaseUrl: string,
  classId: string
): string {
  const base = resolveAbsoluteUrl(portalBaseUrl, AppRoutes.TEACHER.REWARDS);
  return `${base}?classId=${encodeURIComponent(classId)}`;
}

export function interpolateTemplateVars(
  rawText: string,
  vars: {
    brandName: string;
    reportName: string;
    date: string;
    classCount: number;
  }
): string {
  return rawText
    .replaceAll("{{brandName}}", vars.brandName)
    .replaceAll("{{reportName}}", vars.reportName)
    .replaceAll("{{date}}", vars.date)
    .replaceAll("{{classCount}}", String(vars.classCount));
}

export function buildSampleExcelFileName(
  prefix: string,
  date = new Date()
): string {
  const cleanPrefix =
    prefix
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "") || "bao-cao";
  return `${cleanPrefix}-${formatDate(date, "yyyy-MM-dd")}.xlsx`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatNumber(n: number): string {
  return n.toLocaleString("vi-VN");
}

function getMissionStatusEmailBadgeStyle(tone: SampleMissionStatusTone): string {
  if (tone === "soon") {
    return "background:#FFFBEB;color:#B45309;border:1px solid #FDE68A;";
  }
  if (tone === "grace") {
    return "background:#FFF1F2;color:#BE123C;border:1px solid #FECDD3;";
  }
  return "background:#ECFDF5;color:#047857;border:1px solid #A7F3D0;";
}

function buildSubmissionsKpiHtml(summary: SampleSubmissionsSummary): string {
  return `
    <td width="33%" style="padding:12px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;text-align:center;">
      <div style="font-size:11px;color:#64748B;font-weight:600;text-transform:uppercase;">Tỷ lệ nộp (${summary.totalMissions} bài tập)</div>
      <div style="font-size:20px;color:#0A62D6;font-weight:800;margin-top:4px;">${summary.overallRateLabel}</div>
      <div style="font-size:11px;color:#64748B;margin-top:2px;">${summary.totalSubmitted}/${summary.totalAssigned} lượt giao</div>
    </td>
    <td width="8"></td>
    <td width="33%" style="padding:12px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;text-align:center;">
      <div style="font-size:11px;color:#B45309;font-weight:600;text-transform:uppercase;">Bài chờ duyệt</div>
      <div style="font-size:20px;color:#D97706;font-weight:800;margin-top:4px;">${summary.totalPendingReview} bài</div>
      <div style="font-size:11px;color:#B45309;margin-top:2px;">Cần giáo viên chấm</div>
    </td>
    <td width="8"></td>
    <td width="33%" style="padding:12px;background:#FFF1F2;border:1px solid #FECDD3;border-radius:10px;text-align:center;">
      <div style="font-size:11px;color:#BE123C;font-weight:600;text-transform:uppercase;">Chưa nộp bài</div>
      <div style="font-size:20px;color:#E11D48;font-weight:800;margin-top:4px;">${summary.totalUnsubmitted} lượt</div>
      <div style="font-size:11px;color:#BE123C;margin-top:2px;">Trên ${summary.totalClasses} lớp</div>
    </td>
  `;
}

function buildRewardsKpiHtml(summary: SampleRewardsSummary): string {
  return `
    <td width="33%" style="padding:12px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;text-align:center;">
      <div style="font-size:11px;color:#B45309;font-weight:600;text-transform:uppercase;">Đơn chờ duyệt</div>
      <div style="font-size:20px;color:#D97706;font-weight:800;margin-top:4px;">${summary.totalPendingRequests} đơn</div>
      <div style="font-size:11px;color:#B45309;margin-top:2px;">Trên ${summary.totalClasses} lớp</div>
    </td>
    <td width="8"></td>
    <td width="33%" style="padding:12px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;text-align:center;">
      <div style="font-size:11px;color:#64748B;font-weight:600;text-transform:uppercase;">Tổng xu quy đổi</div>
      <div style="font-size:20px;color:#0A62D6;font-weight:800;margin-top:4px;">${formatNumber(summary.totalCoins)} xu</div>
      <div style="font-size:11px;color:#64748B;margin-top:2px;">Đang chờ xử lý</div>
    </td>
    <td width="8"></td>
    <td width="33%" style="padding:12px;background:#ECFDF5;border:1px solid #A7F3D0;border-radius:10px;text-align:center;">
      <div style="font-size:11px;color:#047857;font-weight:600;text-transform:uppercase;">Tổng giá trị</div>
      <div style="font-size:20px;color:#059669;font-weight:800;margin-top:4px;">${formatNumber(summary.totalAmountVnd)}đ</div>
      <div style="font-size:11px;color:#047857;margin-top:2px;">Cần đối soát trao quà</div>
    </td>
  `;
}

function buildSubmissionsTableHtml(
  groups: SampleClassSubmissionGroup[],
  summary: SampleSubmissionsSummary,
  portalBaseUrl: string
): string {
  return `
    <div style="overflow-x:auto;margin-top:16px;">
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:12px;border:1px solid #E2E8F0;">
      <thead>
        <tr style="background:#0A62D6;color:#FFFFFF;">
          <th align="left" style="padding:10px 12px;font-weight:700;">Lớp &amp; Bài tập được giao</th>
          <th align="center" style="padding:10px 8px;font-weight:700;white-space:nowrap;">Đã nộp</th>
          <th align="center" style="padding:10px 8px;font-weight:700;white-space:nowrap;">Chờ duyệt</th>
          <th align="center" style="padding:10px 8px;font-weight:700;white-space:nowrap;">Chưa nộp</th>
          <th align="right" style="padding:10px 8px;font-weight:700;white-space:nowrap;">Tiến độ</th>
          <th align="center" style="padding:10px 10px;font-weight:700;white-space:nowrap;">Chi tiết</th>
        </tr>
      </thead>
      <tbody>
        ${groups
          .map((group) => {
            const classUrl = buildClassSubmissionsUrl(
              portalBaseUrl,
              group.classId
            );
            const visibleMissions = group.missions.slice(
              0,
              MAX_EMAIL_ROWS_PER_CLASS
            );
            const hiddenCount = group.missions.length - visibleMissions.length;
            const overflowRowHtml =
              hiddenCount > 0
                ? `
          <tr style="background:#F8FAFC;border-top:1px dashed #CBD5E1;">
            <td colspan="5" style="padding:8px 12px 8px 24px;font-size:11px;color:#475569;font-style:italic;">
              ... và còn <strong style="color:#0F172A;">${hiddenCount} bài tập</strong> khác (xem đầy đủ trong file Excel đính kèm)
            </td>
            <td align="center" style="padding:8px 10px;white-space:nowrap;">
              <a href="${escapeHtml(classUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:700;color:#0A62D6;text-decoration:none;">Xem thêm →</a>
            </td>
          </tr>`
                : "";

            return `
          <tr style="background:#F1F5F9;border-top:1px solid #CBD5E1;">
            <td style="padding:9px 12px;">
              <span style="display:inline-block;padding:2px 8px;border-radius:6px;background:#0A62D6;color:#FFFFFF;font-size:11px;font-weight:700;margin-right:8px;">${escapeHtml(group.className)}</span>
              <span style="font-size:11px;font-weight:600;color:#475569;">${group.missions.length} bài tập · Sĩ số ${group.studentCount} HS</span>
            </td>
            <td align="center" style="padding:9px 8px;font-weight:800;color:#0F172A;white-space:nowrap;">${group.totalSubmitted}/${group.totalAssigned}</td>
            <td align="center" style="padding:9px 8px;font-weight:800;color:${group.totalPendingReview > 0 ? "#D97706" : "#64748B"};">${group.totalPendingReview}</td>
            <td align="center" style="padding:9px 8px;font-weight:800;color:${group.totalUnsubmitted > 0 ? "#E11D48" : "#64748B"};">${group.totalUnsubmitted}</td>
            <td align="right" style="padding:9px 8px;font-weight:800;color:#0A62D6;">${group.completionRateLabel}</td>
            <td align="center" style="padding:9px 10px;white-space:nowrap;">
              <a href="${escapeHtml(classUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:700;color:#0A62D6;text-decoration:none;">Xem lớp →</a>
            </td>
          </tr>
          ${visibleMissions
            .map((m) => {
              const missionUrl = buildSubmissionDetailUrl(
                portalBaseUrl,
                m.missionId,
                m.classId
              );
              return `
          <tr style="background:#FFFFFF;border-top:1px solid #E2E8F0;">
            <td style="padding:9px 12px 9px 24px;">
              <div style="font-weight:600;color:#0F172A;line-height:1.4;">
                <span style="color:#94A3B8;margin-right:5px;">↳</span>${escapeHtml(m.missionTitle)}
              </div>
              <div style="margin-top:3px;padding-left:14px;">
                <span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:700;margin-right:6px;${getMissionStatusEmailBadgeStyle(m.statusTone)}">${escapeHtml(m.statusLabel)}</span>
                <span style="font-size:11px;color:#64748B;">Hạn: ${escapeHtml(m.dueDateLabel)}</span>
              </div>
            </td>
            <td align="center" style="padding:9px 8px;color:#059669;font-weight:600;white-space:nowrap;">${m.submittedCount}/${m.assignedCount}</td>
            <td align="center" style="padding:9px 8px;color:${m.pendingReviewCount > 0 ? "#D97706" : "#64748B"};font-weight:600;">${m.pendingReviewCount}</td>
            <td align="center" style="padding:9px 8px;color:${m.unsubmittedCount > 0 ? "#E11D48" : "#64748B"};font-weight:600;">${m.unsubmittedCount}</td>
            <td align="right" style="padding:9px 8px;font-weight:700;color:#0A62D6;">${m.completionRate}%</td>
            <td align="center" style="padding:9px 10px;white-space:nowrap;">
              <a href="${escapeHtml(missionUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:4px 9px;border-radius:6px;background:#EAF2FF;border:1px solid #BFDBFE;color:#0A62D6;font-size:11px;font-weight:700;text-decoration:none;">Duyệt bài →</a>
            </td>
          </tr>`;
            })
            .join("")}${overflowRowHtml}`;
          })
          .join("")}
        <tr style="background:#EAF2FF;border-top:2px solid #BFDBFE;">
          <td style="padding:10px 12px;font-weight:800;color:#0F172A;">Tổng cộng (${summary.totalMissions} bài tập đang hoạt động)</td>
          <td align="center" style="padding:10px 8px;font-weight:800;color:#0F172A;white-space:nowrap;">${summary.totalSubmitted}/${summary.totalAssigned}</td>
          <td align="center" style="padding:10px 8px;font-weight:800;color:#D97706;">${summary.totalPendingReview}</td>
          <td align="center" style="padding:10px 8px;font-weight:800;color:#E11D48;">${summary.totalUnsubmitted}</td>
          <td align="right" style="padding:10px 8px;font-weight:800;color:#0A62D6;">${summary.overallRateLabel}</td>
          <td align="center" style="padding:10px 10px;">—</td>
        </tr>
      </tbody>
    </table>
    </div>
  `;
}

function buildRewardsTableHtml(
  groups: SampleClassRewardGroup[],
  summary: SampleRewardsSummary,
  portalBaseUrl: string
): string {
  return `
    <div style="overflow-x:auto;margin-top:16px;">
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:12px;border:1px solid #E2E8F0;">
      <thead>
        <tr style="background:#0A62D6;color:#FFFFFF;">
          <th align="left" style="padding:10px 12px;font-weight:700;">Lớp &amp; Học sinh chờ duyệt</th>
          <th align="left" style="padding:10px 8px;font-weight:700;">Phần quà</th>
          <th align="right" style="padding:10px 8px;font-weight:700;white-space:nowrap;">Xu / Giá trị</th>
          <th align="center" style="padding:10px 8px;font-weight:700;white-space:nowrap;">Trạng thái</th>
          <th align="center" style="padding:10px 10px;font-weight:700;white-space:nowrap;">Chi tiết</th>
        </tr>
      </thead>
      <tbody>
        ${groups
          .map((group) => {
            const classRewardsUrl = buildClassRewardsUrl(
              portalBaseUrl,
              group.classId
            );
            const visibleRequests = group.requests.slice(
              0,
              MAX_EMAIL_ROWS_PER_CLASS
            );
            const hiddenCount = group.requests.length - visibleRequests.length;
            const overflowRowHtml =
              hiddenCount > 0
                ? `
          <tr style="background:#F8FAFC;border-top:1px dashed #CBD5E1;">
            <td colspan="4" style="padding:8px 12px 8px 24px;font-size:11px;color:#475569;font-style:italic;">
              ... và còn <strong style="color:#0F172A;">${hiddenCount} học sinh</strong> khác đang chờ duyệt (xem đầy đủ trong file Excel đính kèm)
            </td>
            <td align="center" style="padding:8px 10px;white-space:nowrap;">
              <a href="${escapeHtml(classRewardsUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:700;color:#0A62D6;text-decoration:none;">Xem thêm →</a>
            </td>
          </tr>`
                : "";

            return `
          <tr style="background:#F1F5F9;border-top:1px solid #CBD5E1;">
            <td style="padding:9px 12px;">
              <span style="display:inline-block;padding:2px 8px;border-radius:6px;background:#0A62D6;color:#FFFFFF;font-size:11px;font-weight:700;margin-right:8px;">${escapeHtml(group.className)}</span>
              <span style="font-size:11px;font-weight:600;color:#475569;">${group.totalRequests} đơn chờ duyệt</span>
            </td>
            <td style="padding:9px 8px;font-size:11px;font-weight:600;color:#64748B;">Tổng hợp lớp</td>
            <td align="right" style="padding:9px 8px;color:#0F172A;font-weight:800;white-space:nowrap;">${formatNumber(group.totalCoins)} xu<div style="font-size:11px;color:#059669;font-weight:700;">${formatNumber(group.totalAmountVnd)}đ</div></td>
            <td align="center" style="padding:9px 8px;color:#94A3B8;">—</td>
            <td align="center" style="padding:9px 10px;white-space:nowrap;">
              <a href="${escapeHtml(classRewardsUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:4px 9px;border-radius:6px;background:#EAF2FF;border:1px solid #BFDBFE;color:#0A62D6;font-size:11px;font-weight:700;text-decoration:none;">Mở đơn →</a>
            </td>
          </tr>
          ${visibleRequests
            .map(
              (r) => `
          <tr style="background:#FFFFFF;border-top:1px solid #E2E8F0;">
            <td style="padding:9px 12px 9px 24px;">
              <div style="font-weight:700;color:#0F172A;line-height:1.4;">
                <span style="color:#94A3B8;margin-right:5px;">↳</span>${escapeHtml(r.studentName)}
              </div>
              <div style="font-size:11px;color:#64748B;margin-top:2px;padding-left:14px;">
                Gửi lúc: ${escapeHtml(r.requestedAt)}
              </div>
            </td>
            <td style="padding:9px 8px;color:#334155;">
              <div style="font-weight:600;color:#0F172A;">${escapeHtml(r.giftDetail)}</div>
              <div style="font-size:11px;color:#64748B;margin-top:2px;">${escapeHtml(r.choiceType)}</div>
            </td>
            <td align="right" style="padding:9px 8px;color:#0F172A;font-weight:700;white-space:nowrap;">${formatNumber(r.coins)} xu<div style="font-size:11px;color:#059669;font-weight:600;">${formatNumber(r.amountVnd)}đ</div></td>
            <td align="center" style="padding:9px 8px;">
              <span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700;background:#FFFBEB;color:#B45309;border:1px solid #FDE68A;">${escapeHtml(r.statusLabel)}</span>
            </td>
            <td align="center" style="padding:9px 10px;color:#94A3B8;white-space:nowrap;">—</td>
          </tr>`
            )
            .join("")}${overflowRowHtml}`;
          })
          .join("")}
        <tr style="background:#EAF2FF;border-top:2px solid #BFDBFE;">
          <td style="padding:10px 12px;font-weight:800;color:#0F172A;">Tổng cộng (${summary.totalPendingRequests} đơn chờ duyệt)</td>
          <td style="padding:10px 8px;font-size:11px;font-weight:700;color:#475569;">${summary.totalClasses} lớp học</td>
          <td align="right" style="padding:10px 8px;font-weight:800;color:#0F172A;white-space:nowrap;">${formatNumber(summary.totalCoins)} xu<div style="font-size:11px;color:#059669;font-weight:800;">${formatNumber(summary.totalAmountVnd)}đ</div></td>
          <td align="center" style="padding:10px 8px;">
            <span style="display:inline-block;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#FFFFFF;color:#0A62D6;border:1px solid #BFDBFE;">Chờ xử lý</span>
          </td>
          <td align="center" style="padding:10px 10px;">—</td>
        </tr>
      </tbody>
    </table>
    </div>
  `;
}

/**
 * Sinh chuỗi HTML Email chuẩn email client (inline styles + table layout)
 */
export function buildReportEmailHtml(
  settings: ReportEmailSettingsFormState,
  templateKey: ReportTemplateKey,
  options?: { isLocalPreview?: boolean }
): string {
  const tpl = settings.templates[templateKey];
  const now = new Date();
  const dateText = formatDate(now, "dd/MM/yyyy");
  const dateTimeText = formatDate(now, "dd/MM/yyyy HH:mm");

  const submissionsSummary = getSampleSubmissionsSummary();
  const submissionGroups = getSampleSubmissionClassGroups();
  const rewardsSummary = getSampleRewardsSummary();
  const rewardGroups = getSamplePendingRewardClassGroups();

  const vars = {
    brandName: settings.brandName.trim() || "Student Coin Portal",
    reportName: SAMPLE_REPORT_META[templateKey].sampleReportName,
    date: dateText,
    classCount:
      templateKey === "submissions"
        ? submissionsSummary.totalClasses
        : rewardsSummary.totalClasses,
  };

  const heading = escapeHtml(interpolateTemplateVars(tpl.heading, vars));
  const introText = escapeHtml(interpolateTemplateVars(tpl.introText, vars));
  const footerNote = escapeHtml(interpolateTemplateVars(tpl.footerNote, vars));
  const ctaLabel = escapeHtml(tpl.ctaLabel.trim() || "Xem chi tiết");
  const detailUrl = resolveAbsoluteUrl(settings.portalBaseUrl, tpl.detailPath);
  const logoSrc = options?.isLocalPreview
    ? settings.logoUrl.trim() || "/logo.webp"
    : resolveAbsoluteUrl(
        settings.portalBaseUrl,
        settings.logoUrl.trim() || "/logo.webp"
      );
  const excelFileName = buildSampleExcelFileName(tpl.excelFileNamePrefix, now);

  const kpiCardsHtml =
    templateKey === "submissions"
      ? buildSubmissionsKpiHtml(submissionsSummary)
      : buildRewardsKpiHtml(rewardsSummary);

  const tableHtml =
    templateKey === "submissions"
      ? buildSubmissionsTableHtml(
          submissionGroups,
          submissionsSummary,
          settings.portalBaseUrl
        )
      : buildRewardsTableHtml(
          rewardGroups,
          rewardsSummary,
          settings.portalBaseUrl
        );

  const excelNoticeHtml = tpl.attachExcel
    ? `
      <div style="margin-top:14px;padding:12px 14px;background:#ECFDF5;border:1px solid #A7F3D0;border-radius:10px;font-size:12px;color:#065F46;">
        <strong>Tệp Excel đính kèm:</strong> ${escapeHtml(excelFileName)} — chứa đầy đủ danh sách chi tiết từng bài tập / từng học sinh để Thầy/Cô lọc và lưu trữ.
      </div>
    `
    : "";

  const introHeaderHtml = introText.trim()
    ? `
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:680px;margin:0 auto 14px;">
    <tr>
      <td style="padding:0 4px;font-size:14px;line-height:1.6;color:#1E293B;">
        ${introText}
      </td>
    </tr>
  </table>`
    : "";

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0F172A;">
  ${introHeaderHtml}
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:680px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">
    <tr>
      <td style="padding:20px 24px;background-color:#0A62D6;background:linear-gradient(135deg,#0A62D6 0%,#1D4ED8 100%);color:#FFFFFF;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td width="48" valign="middle">
              <img src="${escapeHtml(logoSrc)}" alt="${escapeHtml(vars.brandName)}" width="40" height="40" style="display:block;border-radius:10px;background:#FFFFFF;padding:3px;object-fit:contain;" />
            </td>
            <td style="padding-left:12px;" valign="middle">
              <div style="font-size:12px;opacity:0.9;font-weight:600;letter-spacing:0.3px;">${escapeHtml(vars.brandName)}</div>
              <div style="font-size:18px;font-weight:800;margin-top:2px;">${heading}</div>
            </td>
            <td align="right" valign="middle" style="font-size:11px;opacity:0.85;white-space:nowrap;">
              ${dateTimeText}
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:22px 24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>${kpiCardsHtml}</tr>
        </table>
        ${tableHtml}
        ${excelNoticeHtml}
        <div style="margin-top:22px;text-align:center;">
          <a href="${escapeHtml(detailUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 24px;background:#0A62D6;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;border-radius:10px;">
            ${ctaLabel} →
          </a>
          <div style="margin-top:10px;font-size:11px;color:#64748B;">
            Đường dẫn trực tiếp: <a href="${escapeHtml(detailUrl)}" style="color:#0A62D6;word-break:break-all;">${escapeHtml(detailUrl)}</a>
          </div>
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:14px 24px;background:#F8FAFC;border-top:1px solid #E2E8F0;font-size:11px;line-height:1.5;color:#64748B;text-align:center;">
        ${footerNote}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

interface ExcelTreeRowMeta {
  isGroupRow: boolean;
  linkUrl?: string;
  values: (string | number)[];
}

function applyExcelReportSheetStyles(
  ws: XLSX.WorkSheet,
  options: {
    treeRows: ExcelTreeRowMeta[];
    leftAlignedCols: number[];
    numericCols: number[];
    linkCol: number;
  }
): void {
  const thinBorder = {
    top: { style: "thin", color: { rgb: EXCEL_COLORS.BORDER_RGB } },
    bottom: { style: "thin", color: { rgb: EXCEL_COLORS.BORDER_RGB } },
    left: { style: "thin", color: { rgb: EXCEL_COLORS.BORDER_RGB } },
    right: { style: "thin", color: { rgb: EXCEL_COLORS.BORDER_RGB } },
  };

  const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1:A1");
  for (let r = range.s.r; r <= range.e.r; r++) {
    const treeMeta =
      r >= 4 && r < range.e.r ? options.treeRows[r - 4] : undefined;
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = ws[addr];
      if (!cell) continue;

      if (r === 0) {
        cell.s = {
          font: { bold: true, sz: 13, color: { rgb: EXCEL_COLORS.BRAND_BLUE } },
          alignment: { horizontal: "left", vertical: "center" },
        };
      } else if (r === 1) {
        cell.s = {
          font: {
            italic: true,
            sz: 10,
            color: { rgb: EXCEL_COLORS.MUTED_SLATE },
          },
        };
      } else if (r === 3) {
        cell.s = {
          font: { bold: true, sz: 11, color: { rgb: EXCEL_COLORS.WHITE } },
          fill: { fgColor: { rgb: EXCEL_COLORS.BRAND_BLUE } },
          alignment: { horizontal: "center", vertical: "center" },
          border: thinBorder,
        };
      } else if (r >= 4) {
        const isTotalRow = r === range.e.r;
        const isGroupRow = Boolean(treeMeta?.isGroupRow);
        const isNumCol = options.numericCols.includes(c);
        const isLinkCell =
          c === options.linkCol && !isTotalRow && Boolean(treeMeta?.linkUrl);

        if (isNumCol && typeof cell.v === "number") {
          cell.z = "#,##0";
        }
        if (isLinkCell && treeMeta?.linkUrl) {
          cell.l = {
            Target: treeMeta.linkUrl,
            Tooltip: "Nhấn để mở trang duyệt chi tiết và tự động chọn lớp",
          };
        }

        cell.s = {
          font: {
            bold: isTotalRow || isGroupRow || isLinkCell,
            underline: isLinkCell,
            sz: 10,
            color: {
              rgb: isLinkCell
                ? EXCEL_COLORS.BRAND_BLUE
                : isTotalRow
                ? EXCEL_COLORS.TEXT_DARK
                : isGroupRow
                ? EXCEL_COLORS.BRAND_BLUE
                : EXCEL_COLORS.TEXT_BODY,
            },
          },
          fill: isTotalRow
            ? { fgColor: { rgb: EXCEL_COLORS.TOTAL_BG } }
            : isGroupRow
            ? { fgColor: { rgb: EXCEL_COLORS.GROUP_BG } }
            : undefined,
          alignment: {
            horizontal: isNumCol
              ? "right"
              : options.leftAlignedCols.includes(c)
              ? "left"
              : "center",
            vertical: "center",
          },
          border: thinBorder,
        };
      }
    }
  }
}

/**
 * Tạo và tải xuống file Excel (.xlsx) mẫu có định dạng chuyên nghiệp bằng xlsx-js-style
 */
export function downloadSampleReportExcel(
  settings: ReportEmailSettingsFormState,
  templateKey: ReportTemplateKey,
  graceDays: number = 7
): string {
  const tpl = settings.templates[templateKey];
  const now = new Date();
  const brand = (settings.brandName.trim() || "Student Coin Portal").toUpperCase();
  const detailUrl = resolveAbsoluteUrl(settings.portalBaseUrl, tpl.detailPath);
  const fileName = buildSampleExcelFileName(tpl.excelFileNamePrefix, now);
  const wb = XLSX.utils.book_new();

  if (templateKey === "submissions") {
    const summary = getSampleSubmissionsSummary();
    const groups = getSampleSubmissionClassGroups();

    const treeRows: ExcelTreeRowMeta[] = [];
    groups.forEach((group, gIdx) => {
      const classUrl = buildClassSubmissionsUrl(
        settings.portalBaseUrl,
        group.classId
      );
      treeRows.push({
        isGroupRow: true,
        linkUrl: classUrl,
        values: [
          gIdx + 1,
          `${group.className} (${group.missions.length} bài tập · Sĩ số ${group.studentCount} HS)`,
          "",
          "Tổng hợp lớp",
          group.totalAssigned,
          group.totalSubmitted,
          group.totalPendingReview,
          group.totalUnsubmitted,
          group.completionRateLabel,
          classUrl,
        ],
      });
      group.missions.forEach((m, mIdx) => {
        const missionUrl = buildSubmissionDetailUrl(
          settings.portalBaseUrl,
          m.missionId,
          m.classId
        );
        treeRows.push({
          isGroupRow: false,
          linkUrl: missionUrl,
          values: [
            `${gIdx + 1}.${mIdx + 1}`,
            `   ↳ ${m.missionTitle}`,
            m.dueDateLabel,
            m.statusLabel,
            m.assignedCount,
            m.submittedCount,
            m.pendingReviewCount,
            m.unsubmittedCount,
            `${m.completionRate}%`,
            missionUrl,
          ],
        });
      });
    });

    const aoa: (string | number)[][] = [
      [`${brand} — BÁO CÁO CHI TIẾT TIẾN ĐỘ NỘP & CHẤM BÀI TẬP`],
      [
        `Ngày xuất: ${formatDate(now, "dd/MM/yyyy HH:mm")}  |  Điều kiện: Bài tập đang bật & trong hạn nộp bù (${graceDays} ngày), bỏ qua bài đã lưu trữ  |  Xem chi tiết: ${detailUrl}`,
      ],
      [],
      [
        "STT",
        "Lớp học / Bài tập được giao",
        "Hạn nộp",
        "Trạng thái",
        "Được giao",
        "Đã nộp",
        "Chờ duyệt",
        "Chưa nộp",
        "Hoàn thành",
        "Đường dẫn duyệt bài",
      ],
      ...treeRows.map((tr) => tr.values),
      [
        "",
        `TỔNG CỘNG (${summary.totalClasses} lớp · ${summary.totalMissions} bài tập)`,
        "",
        "",
        summary.totalAssigned,
        summary.totalSubmitted,
        summary.totalPendingReview,
        summary.totalUnsubmitted,
        summary.overallRateLabel,
        "",
      ],
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } },
    ];
    ws["!cols"] = [
      { wch: 7 },
      { wch: 44 },
      { wch: 18 },
      { wch: 24 },
      { wch: 11 },
      { wch: 10 },
      { wch: 11 },
      { wch: 11 },
      { wch: 13 },
      { wch: 52 },
    ];
    applyExcelReportSheetStyles(ws, {
      treeRows,
      leftAlignedCols: [1, 9],
      numericCols: [],
      linkCol: 9,
    });
    XLSX.utils.book_append_sheet(
      wb,
      ws,
      SAMPLE_REPORT_META.submissions.excelSheetName
    );
  } else {
    const summary = getSampleRewardsSummary();
    const groups = getSamplePendingRewardClassGroups();

    const treeRows: ExcelTreeRowMeta[] = [];
    groups.forEach((group, gIdx) => {
      const classRewardsUrl = buildClassRewardsUrl(
        settings.portalBaseUrl,
        group.classId
      );
      treeRows.push({
        isGroupRow: true,
        linkUrl: classRewardsUrl,
        values: [
          gIdx + 1,
          `${group.className} (${group.totalRequests} đơn chờ duyệt)`,
          "",
          "Tổng hợp lớp",
          group.totalCoins,
          group.totalAmountVnd,
          "",
          "",
          classRewardsUrl,
        ],
      });
      group.requests.forEach((r, rIdx) => {
        treeRows.push({
          isGroupRow: false,
          values: [
            `${gIdx + 1}.${rIdx + 1}`,
            `   ↳ ${r.studentName}`,
            r.choiceType,
            r.giftDetail,
            r.coins,
            r.amountVnd,
            r.statusLabel,
            r.requestedAt,
            "",
          ],
        });
      });
    });

    const aoa: (string | number)[][] = [
      [`${brand} — BÁO CÁO YÊU CẦU ĐỔI QUÀ CHỜ DUYỆT THEO LỚP`],
      [
        `Ngày xuất: ${formatDate(now, "dd/MM/yyyy HH:mm")}  |  Điều kiện: Chỉ liệt kê học sinh có yêu cầu đang chờ duyệt  |  Xem chi tiết: ${detailUrl}`,
      ],
      [],
      [
        "STT",
        "Lớp học / Học sinh chờ duyệt",
        "Hình thức",
        "Chi tiết phần quà",
        "Số xu",
        "Giá trị (VNĐ)",
        "Trạng thái",
        "Thời gian gửi",
        "Đường dẫn duyệt đơn",
      ],
      ...treeRows.map((tr) => tr.values),
      [
        "",
        `TỔNG CỘNG (${summary.totalClasses} lớp · ${summary.totalPendingRequests} đơn chờ duyệt)`,
        "",
        "",
        summary.totalCoins,
        summary.totalAmountVnd,
        "Chờ duyệt",
        "",
        "",
      ],
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 8 } },
    ];
    ws["!cols"] = [
      { wch: 7 },
      { wch: 34 },
      { wch: 14 },
      { wch: 30 },
      { wch: 12 },
      { wch: 15 },
      { wch: 14 },
      { wch: 18 },
      { wch: 52 },
    ];
    applyExcelReportSheetStyles(ws, {
      treeRows,
      leftAlignedCols: [1, 3, 8],
      numericCols: [4, 5],
      linkCol: 8,
    });
    XLSX.utils.book_append_sheet(
      wb,
      ws,
      SAMPLE_REPORT_META.rewards.excelSheetName
    );
  }

  XLSX.writeFile(wb, fileName);
  return fileName;
}
