import * as XLSX from "xlsx-js-style";
import { formatDate } from "@/lib/date";
import {
  removeVietnameseAccents,
  sanitizeRosterExcelFileName,
} from "@/features/teacher/student-roster/utils/rosterExportHelpers";
import { DEFAULT_AUTH_SECURITY_CONFIG } from "@/constants/system";
import { DEFAULT_CLASS_LABEL } from "../constants";
import { StudentItem } from "../types";
import { isStudentPinLocked } from "../hooks/useStudentFilters";

export type ManageStudentsExcelScope = "all" | "filtered" | "selected";

export interface ManageStudentsExportProgress {
  percent: number;
  stepLabel: string;
  processedSheets: number;
  totalSheets: number;
}

export interface ExportManageStudentsExcelOptions {
  scope: ManageStudentsExcelScope;
  classFilterLabel?: string;
  splitByClass?: boolean;
  customFileName?: string;
  maxFailedAttempts?: number;
  onProgress?: (progress: ManageStudentsExportProgress) => void;
}

const EXCEL_STYLE = {
  PRIMARY_HEX: "0A62D6",
  SUMMARY_HEX: "0F766E",
  HEADER_TEXT_HEX: "FFFFFF",
  TITLE_BG_HEX: "EAF2FF",
  ZEBRA_BG_HEX: "F8FAFC",
  BORDER_HEX: "CBD5E1",
  TOTAL_BG_HEX: "F1F5F9",
} as const;

const FONT_NAME = "Arial";

const cellBorder = {
  top: { style: "thin", color: { rgb: EXCEL_STYLE.BORDER_HEX } },
  bottom: { style: "thin", color: { rgb: EXCEL_STYLE.BORDER_HEX } },
  left: { style: "thin", color: { rgb: EXCEL_STYLE.BORDER_HEX } },
  right: { style: "thin", color: { rgb: EXCEL_STYLE.BORDER_HEX } },
};

const STUDENT_HEADERS = [
  "STT",
  "Họ và tên học sinh",
  "SĐT Zalo",
  "Lớp học",
  "Ví xu hiện có",
  "Tổng xu tích lũy",
  "Lượt quay may mắn",
  "Quà đã đổi",
  "Thú cưng",
  "BXH Top Xu",
  "Xu học tập tháng",
  "BXH Tiến bộ",
  "Trạng thái tài khoản",
  "Bảo mật PIN",
  "Lần cuối đăng nhập",
  "Ngày tham gia",
];

const STUDENT_COL_WIDTHS = [
  { wch: 6 },
  { wch: 26 },
  { wch: 15 },
  { wch: 18 },
  { wch: 15 },
  { wch: 16 },
  { wch: 16 },
  { wch: 12 },
  { wch: 12 },
  { wch: 14 },
  { wch: 16 },
  { wch: 20 },
  { wch: 16 },
  { wch: 18 },
  { wch: 20 },
  { wch: 14 },
];

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.requestAnimationFrame) {
      window.requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function sanitizeSheetName(rawName: string, usedNames: Set<string>): string {
  // Excel cấm \ / ? * [ ] : và giới hạn 31 ký tự
  const cleaned = rawName
    .replace(/[\\/?*[\]:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const base = (cleaned || "Lop_hoc").slice(0, 31);

  if (!usedNames.has(base)) {
    usedNames.add(base);
    return base;
  }

  let suffix = 2;
  while (suffix < 999) {
    const tag = ` (${suffix})`;
    const candidate = `${base.slice(0, 31 - tag.length)}${tag}`;
    if (!usedNames.has(candidate)) {
      usedNames.add(candidate);
      return candidate;
    }
    suffix += 1;
  }

  const fallback = `Lop_${usedNames.size + 1}`.slice(0, 31);
  usedNames.add(fallback);
  return fallback;
}

export function buildDefaultManageStudentsExportBaseName(params: {
  scope: ManageStudentsExcelScope;
  classFilterLabel?: string;
  now?: Date;
}): string {
  const { scope, classFilterLabel, now = new Date() } = params;
  const timestamp = formatDate(now, "yyyyMMdd_HHmm");

  if (scope === "selected") {
    return `Danh_sach_Hoc_sinh_Da_chon_${timestamp}`;
  }
  if (
    scope === "filtered" &&
    classFilterLabel &&
    classFilterLabel !== "Toàn bộ lớp học"
  ) {
    const slug = removeVietnameseAccents(classFilterLabel)
      .replace(/[^A-Za-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    return `Danh_sach_Hoc_sinh_${slug || "Theo_bo_loc"}_${timestamp}`;
  }
  return `Danh_sach_Hoc_sinh_Toan_truong_${timestamp}`;
}

function resolvePinStatusLabel(
  st: StudentItem,
  maxFailedAttempts: number,
  nowMs: number
): string {
  if (isStudentPinLocked(st, maxFailedAttempts, nowMs)) {
    return st.lock_remaining_text
      ? `Khóa PIN (${st.lock_remaining_text})`
      : "Đang khóa PIN";
  }
  if ((st.failed_login_attempts ?? 0) > 0) {
    return `Sai ${st.failed_login_attempts}/${maxFailedAttempts} lần`;
  }
  return "Bình thường";
}

function resolveProgressLabel(st: StudentItem): string {
  const lb = st.monthly_leaderboard;
  if (!lb || lb.progressRank === null) return "Chưa mở";
  const groupName =
    lb.progressGroup === "leaders" ? "Dẫn đầu" : "Vươn lên";
  return `${groupName} #${lb.progressRank}`;
}

function buildStudentSheet(params: {
  students: StudentItem[];
  title: string;
  subtitle: string;
  maxFailedAttempts: number;
  nowMs: number;
}): XLSX.WorkSheet {
  const { students, title, subtitle, maxFailedAttempts, nowMs } = params;
  const aoa: (string | number)[][] = [
    [title],
    [subtitle],
    [],
    STUDENT_HEADERS,
  ];

  let totalCurrentCoins = 0;
  let totalEarnedCoins = 0;
  let totalSpins = 0;

  students.forEach((st, idx) => {
    const current = Number(st.current_coins) || 0;
    const earned = Number(st.total_earned_coins) || 0;
    const spins = Number(st.free_spins) || 0;

    totalCurrentCoins += current;
    totalEarnedCoins += earned;
    totalSpins += spins;

    const lb = st.monthly_leaderboard;
    aoa.push([
      idx + 1,
      st.full_name,
      st.phone_zalo || "-",
      st.class_name || DEFAULT_CLASS_LABEL,
      current,
      earned,
      spins,
      st.redeemed_rewards_count ?? 0,
      st.pets_count ?? 0,
      lb?.topCoinsRank ? `#${lb.topCoinsRank}` : "-",
      lb ? lb.monthlyEarnedCoins : 0,
      resolveProgressLabel(st),
      st.is_deleted
        ? "Đã xóa"
        : st.is_active
          ? "Đang học"
          : "Tạm ngưng",
      resolvePinStatusLabel(st, maxFailedAttempts, nowMs),
      st.last_login_at || "Chưa đăng nhập",
      st.created_at || "-",
    ]);
  });

  aoa.push([
    "",
    `TỔNG CỘNG (${students.length} học sinh)`,
    "",
    "",
    totalCurrentCoins,
    totalEarnedCoins,
    totalSpins,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
  ]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = STUDENT_COL_WIDTHS;
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: STUDENT_HEADERS.length - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: STUDENT_HEADERS.length - 1 } },
  ];

  const headerRowIdx = 3;
  const totalRowIdx = aoa.length - 1;
  const numCols = STUDENT_HEADERS.length;

  const titleStyle = {
    font: { name: FONT_NAME, sz: 14, bold: true, color: { rgb: EXCEL_STYLE.PRIMARY_HEX } },
    alignment: { vertical: "center", horizontal: "left" },
  };
  const subtitleStyle = {
    font: { name: FONT_NAME, sz: 10, italic: true, color: { rgb: "475569" } },
    alignment: { vertical: "center", horizontal: "left" },
  };
  const headerStyle = {
    fill: { fgColor: { rgb: EXCEL_STYLE.PRIMARY_HEX } },
    font: { name: FONT_NAME, sz: 10, bold: true, color: { rgb: EXCEL_STYLE.HEADER_TEXT_HEX } },
    alignment: { vertical: "center", horizontal: "center", wrapText: true },
    border: cellBorder,
  };

  for (let r = 0; r < aoa.length; r++) {
    for (let c = 0; c < numCols; c++) {
      const ref = XLSX.utils.encode_cell({ r, c });
      if (!ws[ref]) continue;
      if (r === 0) {
        ws[ref].s = titleStyle;
      } else if (r === 1) {
        ws[ref].s = subtitleStyle;
      } else if (r === headerRowIdx) {
        ws[ref].s = headerStyle;
      } else if (r === totalRowIdx) {
        const isNum = c >= 4 && c <= 6;
        ws[ref].s = {
          fill: { fgColor: { rgb: EXCEL_STYLE.TOTAL_BG_HEX } },
          font: { name: FONT_NAME, sz: 10, bold: true, color: { rgb: "0F172A" } },
          alignment: { vertical: "center", horizontal: isNum ? "right" : "left" },
          border: cellBorder,
          ...(isNum ? { numFmt: "#,##0" } : {}),
        };
      } else if (r > headerRowIdx) {
        const isZebra = (r - headerRowIdx) % 2 === 0;
        const isNumeric = c >= 4 && c <= 8 || c === 10;
        const isCentered = c === 0 || c === 9 || c === 12 || c === 15;
        ws[ref].s = {
          ...(isZebra ? { fill: { fgColor: { rgb: EXCEL_STYLE.ZEBRA_BG_HEX } } } : {}),
          font: { name: FONT_NAME, sz: 10, color: { rgb: "1E293B" } },
          alignment: {
            vertical: "center",
            horizontal: isNumeric ? "right" : isCentered ? "center" : "left",
          },
          border: cellBorder,
          ...(isNumeric ? { numFmt: "#,##0" } : {}),
        };
      }
    }
  }

  ws["!rows"] = [{ hpt: 26 }, { hpt: 18 }, { hpt: 8 }, { hpt: 26 }];
  return ws;
}

function buildSchoolSummarySheet(params: {
  groups: Array<{ className: string; students: StudentItem[] }>;
  exportDateStr: string;
  maxFailedAttempts: number;
  nowMs: number;
}): XLSX.WorkSheet {
  const { groups, exportDateStr, maxFailedAttempts, nowMs } = params;
  const headers = [
    "STT",
    "Tên lớp học",
    "Tổng sĩ số",
    "Đang học",
    "Tạm ngưng",
    "Đang khóa PIN",
    "Tổng ví xu hiện có",
    "Tổng xu tích lũy",
    "TB xu / học sinh",
  ];

  const aoa: (string | number)[][] = [
    ["BÁO CÁO TỔNG HỢP HỌC SINH THEO LỚP"],
    [`Ngày xuất: ${exportDateStr} • Tổng cộng ${groups.length} nhóm lớp`],
    [],
    headers,
  ];

  let grandTotal = 0;
  let grandActive = 0;
  let grandInactive = 0;
  let grandLocked = 0;
  let grandCoins = 0;
  let grandEarned = 0;

  groups.forEach((group, idx) => {
    let active = 0;
    let inactive = 0;
    let locked = 0;
    let coins = 0;
    let earned = 0;

    for (const st of group.students) {
      if (st.is_active && !st.is_deleted) active++;
      else if (!st.is_deleted) inactive++;
      if (isStudentPinLocked(st, maxFailedAttempts, nowMs)) locked++;
      coins += Number(st.current_coins) || 0;
      earned += Number(st.total_earned_coins) || 0;
    }

    const total = group.students.length;
    grandTotal += total;
    grandActive += active;
    grandInactive += inactive;
    grandLocked += locked;
    grandCoins += coins;
    grandEarned += earned;

    aoa.push([
      idx + 1,
      group.className,
      total,
      active,
      inactive,
      locked,
      coins,
      earned,
      total > 0 ? Math.round(coins / total) : 0,
    ]);
  });

  aoa.push([
    "",
    `TỔNG TOÀN TRƯỜNG (${groups.length} lớp)`,
    grandTotal,
    grandActive,
    grandInactive,
    grandLocked,
    grandCoins,
    grandEarned,
    grandTotal > 0 ? Math.round(grandCoins / grandTotal) : 0,
  ]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = [
    { wch: 6 },
    { wch: 24 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
    { wch: 15 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
  ];
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: headers.length - 1 } },
  ];

  const headerRowIdx = 3;
  const totalRowIdx = aoa.length - 1;
  for (let r = 0; r < aoa.length; r++) {
    for (let c = 0; c < headers.length; c++) {
      const ref = XLSX.utils.encode_cell({ r, c });
      if (!ws[ref]) continue;
      if (r === 0) {
        ws[ref].s = {
          font: { name: FONT_NAME, sz: 14, bold: true, color: { rgb: EXCEL_STYLE.SUMMARY_HEX } },
          alignment: { vertical: "center", horizontal: "left" },
        };
      } else if (r === 1) {
        ws[ref].s = {
          font: { name: FONT_NAME, sz: 10, italic: true, color: { rgb: "475569" } },
          alignment: { vertical: "center", horizontal: "left" },
        };
      } else if (r === headerRowIdx) {
        ws[ref].s = {
          fill: { fgColor: { rgb: EXCEL_STYLE.SUMMARY_HEX } },
          font: { name: FONT_NAME, sz: 10, bold: true, color: { rgb: "FFFFFF" } },
          alignment: { vertical: "center", horizontal: "center", wrapText: true },
          border: cellBorder,
        };
      } else if (r === totalRowIdx) {
        const isNum = c >= 2;
        ws[ref].s = {
          fill: { fgColor: { rgb: EXCEL_STYLE.TOTAL_BG_HEX } },
          font: { name: FONT_NAME, sz: 10, bold: true, color: { rgb: "0F172A" } },
          alignment: { vertical: "center", horizontal: isNum ? "right" : "left" },
          border: cellBorder,
          ...(isNum ? { numFmt: "#,##0" } : {}),
        };
      } else if (r > headerRowIdx) {
        const isNum = c >= 2;
        const isZebra = (r - headerRowIdx) % 2 === 0;
        ws[ref].s = {
          ...(isZebra ? { fill: { fgColor: { rgb: EXCEL_STYLE.ZEBRA_BG_HEX } } } : {}),
          font: { name: FONT_NAME, sz: 10, color: { rgb: "1E293B" } },
          alignment: {
            vertical: "center",
            horizontal: c === 0 ? "center" : isNum ? "right" : "left",
          },
          border: cellBorder,
          ...(isNum ? { numFmt: "#,##0" } : {}),
        };
      }
    }
  }
  ws["!rows"] = [{ hpt: 26 }, { hpt: 18 }, { hpt: 8 }, { hpt: 26 }];
  return ws;
}

/**
 * Xuất danh sách học sinh toàn trường ra file Excel (.xlsx):
 * - Nếu xuất nhiều lớp (`splitByClass`): tự động tạo Sheet `Tong_hop_Toan_truong` + tách riêng từng lớp thành 1 Sheet
 * - Cập nhật tiến trình % thực tế (`onProgress`) và nhường frame giữa các sheet để Loading Progress Bar mượt mà
 */
export async function exportManageStudentsToExcel(
  students: StudentItem[],
  options: ExportManageStudentsExcelOptions
): Promise<{ fileName: string; sheetsCount: number }> {
  if (!students || students.length === 0) {
    throw new Error("Không có dữ liệu học sinh để xuất file Excel.");
  }

  const {
    scope,
    classFilterLabel,
    splitByClass = true,
    customFileName,
    maxFailedAttempts = DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts,
    onProgress,
  } = options;

  const now = new Date();
  const nowMs = now.getTime();
  const exportDateStr = formatDate(now, "HH:mm dd/MM/yyyy");

  onProgress?.({
    percent: 10,
    stepLabel: "Đang phân loại học sinh theo từng lớp...",
    processedSheets: 0,
    totalSheets: 1,
  });
  await nextAnimationFrame();

  // Gom nhóm học sinh theo lớp học
  const groupedMap = new Map<string, StudentItem[]>();
  for (const st of students) {
    const className = st.class_name?.trim() || DEFAULT_CLASS_LABEL;
    const list = groupedMap.get(className);
    if (list) list.push(st);
    else groupedMap.set(className, [st]);
  }

  const groups = Array.from(groupedMap.entries())
    .sort(([a], [b]) => {
      if (a === DEFAULT_CLASS_LABEL) return 1;
      if (b === DEFAULT_CLASS_LABEL) return -1;
      return a.localeCompare(b, "vi");
    })
    .map(([className, list]) => ({
      className,
      students: [...list].sort((a, b) =>
        a.full_name.localeCompare(b.full_name, "vi")
      ),
    }));

  const shouldSplitSheets = splitByClass && groups.length > 1;
  const totalSheets = shouldSplitSheets ? groups.length + 1 : 1;

  const wb = XLSX.utils.book_new();
  const usedSheetNames = new Set<string>();

  if (shouldSplitSheets) {
    onProgress?.({
      percent: 20,
      stepLabel: "Đang tạo bảng Tổng hợp toàn trường...",
      processedSheets: 0,
      totalSheets,
    });
    await nextAnimationFrame();

    const summaryWs = buildSchoolSummarySheet({
      groups,
      exportDateStr,
      maxFailedAttempts,
      nowMs,
    });
    const summaryName = sanitizeSheetName("Tong_hop_Toan_truong", usedSheetNames);
    XLSX.utils.book_append_sheet(wb, summaryWs, summaryName);

    for (let i = 0; i < groups.length; i++) {
      const group = groups[i];
      const processed = i + 1;
      const percent = Math.min(88, 22 + Math.round((processed / groups.length) * 66));

      onProgress?.({
        percent,
        stepLabel: `Đang xuất ${group.className} (${processed}/${groups.length})...`,
        processedSheets: processed,
        totalSheets,
      });
      await nextAnimationFrame();

      const classWs = buildStudentSheet({
        students: group.students,
        title: `DANH SÁCH HỌC SINH — ${group.className.toUpperCase()}`,
        subtitle: `Ngày xuất: ${exportDateStr} • Sĩ số: ${group.students.length} học sinh`,
        maxFailedAttempts,
        nowMs,
      });
      const sheetName = sanitizeSheetName(group.className, usedSheetNames);
      XLSX.utils.book_append_sheet(wb, classWs, sheetName);
    }
  } else {
    onProgress?.({
      percent: 60,
      stepLabel: `Đang tạo bảng dữ liệu (${students.length} học sinh)...`,
      processedSheets: 1,
      totalSheets: 1,
    });
    await nextAnimationFrame();

    const singleLabel =
      groups.length === 1 ? groups[0].className : classFilterLabel || "Danh_sach_Hoc_sinh";
    const ws = buildStudentSheet({
      students:
        groups.length === 1
          ? groups[0].students
          : [...students].sort((a, b) => a.full_name.localeCompare(b.full_name, "vi")),
      title: `DANH SÁCH HỌC SINH — ${singleLabel.toUpperCase()}`,
      subtitle: `Ngày xuất: ${exportDateStr} • Tổng cộng: ${students.length} học sinh`,
      maxFailedAttempts,
      nowMs,
    });
    const sheetName = sanitizeSheetName(singleLabel, usedSheetNames);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  }

  onProgress?.({
    percent: 94,
    stepLabel: "Đang đóng gói & tải file Excel...",
    processedSheets: totalSheets,
    totalSheets,
  });
  await nextAnimationFrame();

  const defaultBase = buildDefaultManageStudentsExportBaseName({
    scope,
    classFilterLabel,
    now,
  });
  const fileName = sanitizeRosterExcelFileName(
    customFileName || defaultBase,
    defaultBase
  );

  XLSX.writeFile(wb, fileName);

  onProgress?.({
    percent: 100,
    stepLabel: "Xuất file Excel thành công!",
    processedSheets: totalSheets,
    totalSheets,
  });

  return { fileName, sheetsCount: totalSheets };
}
