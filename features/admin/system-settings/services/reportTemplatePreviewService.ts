import * as XLSX from "xlsx-js-style";
import { formatDate } from "@/lib/date";
import { ReportEmailSettingsFormState, ReportTemplateKey } from "../types";

export interface SampleSubmissionRow {
  className: string;
  totalStudents: number;
  submittedCount: number;
  pendingReviewCount: number;
  overdueCount: number;
  completionRate: number;
}

export interface SampleRewardRow {
  studentName: string;
  className: string;
  choiceType: string;
  giftDetail: string;
  coins: number;
  amountVnd: number;
  statusLabel: string;
  requestedAt: string;
}

export const SAMPLE_SUBMISSIONS_ROWS: SampleSubmissionRow[] = [
  {
    className: "Lớp 1A",
    totalStudents: 24,
    submittedCount: 22,
    pendingReviewCount: 4,
    overdueCount: 2,
    completionRate: 92,
  },
  {
    className: "Lớp 2A",
    totalStudents: 20,
    submittedCount: 17,
    pendingReviewCount: 3,
    overdueCount: 3,
    completionRate: 85,
  },
  {
    className: "Lớp 3A",
    totalStudents: 18,
    submittedCount: 18,
    pendingReviewCount: 1,
    overdueCount: 0,
    completionRate: 100,
  },
];

export const SAMPLE_REWARDS_ROWS: SampleRewardRow[] = [
  {
    studentName: "Nguyễn Minh Khang",
    className: "Lớp 1A",
    choiceType: "Tiền mặt",
    giftDetail: "Đổi 10.000 xu nhận tiền mặt",
    coins: 10000,
    amountVnd: 50000,
    statusLabel: "Chờ duyệt",
    requestedAt: "09/12/2026 08:15",
  },
  {
    studentName: "Trần Gia Hân",
    className: "Lớp 1A",
    choiceType: "Quà tự chọn",
    giftDetail: "Bộ bút màu 36 màu cao cấp",
    coins: 15000,
    amountVnd: 75000,
    statusLabel: "Chờ duyệt",
    requestedAt: "09/12/2026 09:05",
  },
  {
    studentName: "Lê Hoàng Nam",
    className: "Lớp 2A",
    choiceType: "Tiền mặt",
    giftDetail: "Đổi 5.000 xu nhận tiền mặt",
    coins: 5000,
    amountVnd: 25000,
    statusLabel: "Đã duyệt",
    requestedAt: "08/12/2026 19:40",
  },
  {
    studentName: "Phạm Ngọc Ánh",
    className: "Lớp 3A",
    choiceType: "Quà tự chọn",
    giftDetail: "Sổ tay bìa cứng + Sticker",
    coins: 5000,
    amountVnd: 25000,
    statusLabel: "Chờ duyệt",
    requestedAt: "08/12/2026 20:10",
  },
];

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

/**
 * Sinh chuỗi HTML Email chuẩn email client (inline styles + table layout)
 * - Có Logo, Tiêu đề, Thẻ KPI, Bảng dữ liệu chi tiết, Nút & Đường link chi tiết và thông báo tệp Excel đính kèm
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
  const sampleReportName =
    templateKey === "submissions"
      ? "Báo cáo tiến độ đầu tuần"
      : "Tổng hợp đổi quà Heo Đất";

  const vars = {
    brandName: settings.brandName.trim() || "Student Coin Portal",
    reportName: sampleReportName,
    date: dateText,
    classCount: 3,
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
      ? `
        <td width="33%" style="padding:12px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;text-align:center;">
          <div style="font-size:11px;color:#64748B;font-weight:600;text-transform:uppercase;">Tỷ lệ nộp bài</div>
          <div style="font-size:20px;color:#0A62D6;font-weight:800;margin-top:4px;">91,9%</div>
        </td>
        <td width="8"></td>
        <td width="33%" style="padding:12px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;text-align:center;">
          <div style="font-size:11px;color:#B45309;font-weight:600;text-transform:uppercase;">Bài chờ duyệt</div>
          <div style="font-size:20px;color:#D97706;font-weight:800;margin-top:4px;">8 bài</div>
        </td>
        <td width="8"></td>
        <td width="33%" style="padding:12px;background:#FFF1F2;border:1px solid #FECDD3;border-radius:10px;text-align:center;">
          <div style="font-size:11px;color:#BE123C;font-weight:600;text-transform:uppercase;">Quá hạn</div>
          <div style="font-size:20px;color:#E11D48;font-weight:800;margin-top:4px;">5 bài</div>
        </td>
      `
      : `
        <td width="33%" style="padding:12px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;text-align:center;">
          <div style="font-size:11px;color:#64748B;font-weight:600;text-transform:uppercase;">Tổng yêu cầu</div>
          <div style="font-size:20px;color:#0A62D6;font-weight:800;margin-top:4px;">4 đơn</div>
        </td>
        <td width="8"></td>
        <td width="33%" style="padding:12px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;text-align:center;">
          <div style="font-size:11px;color:#B45309;font-weight:600;text-transform:uppercase;">Đơn chờ duyệt</div>
          <div style="font-size:20px;color:#D97706;font-weight:800;margin-top:4px;">3 đơn</div>
        </td>
        <td width="8"></td>
        <td width="33%" style="padding:12px;background:#ECFDF5;border:1px solid #A7F3D0;border-radius:10px;text-align:center;">
          <div style="font-size:11px;color:#047857;font-weight:600;text-transform:uppercase;">Tổng giá trị</div>
          <div style="font-size:20px;color:#059669;font-weight:800;margin-top:4px;">175.000đ</div>
        </td>
      `;

  const tableHtml =
    templateKey === "submissions"
      ? `
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:12px;margin-top:16px;border:1px solid #E2E8F0;">
          <thead>
            <tr style="background:#0A62D6;color:#FFFFFF;">
              <th align="left" style="padding:10px 12px;font-weight:700;">Lớp học</th>
              <th align="center" style="padding:10px 8px;font-weight:700;">Sĩ số</th>
              <th align="center" style="padding:10px 8px;font-weight:700;">Đã nộp</th>
              <th align="center" style="padding:10px 8px;font-weight:700;">Chờ duyệt</th>
              <th align="center" style="padding:10px 8px;font-weight:700;">Quá hạn</th>
              <th align="right" style="padding:10px 12px;font-weight:700;">Hoàn thành</th>
            </tr>
          </thead>
          <tbody>
            ${SAMPLE_SUBMISSIONS_ROWS.map(
        (r, idx) => `
              <tr style="background:${idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC"};border-top:1px solid #E2E8F0;">
                <td style="padding:10px 12px;font-weight:700;color:#0F172A;">${escapeHtml(r.className)}</td>
                <td align="center" style="padding:10px 8px;color:#334155;">${r.totalStudents}</td>
                <td align="center" style="padding:10px 8px;color:#059669;font-weight:700;">${r.submittedCount}</td>
                <td align="center" style="padding:10px 8px;color:#D97706;font-weight:700;">${r.pendingReviewCount}</td>
                <td align="center" style="padding:10px 8px;color:${r.overdueCount > 0 ? "#E11D48" : "#64748B"};font-weight:700;">${r.overdueCount}</td>
                <td align="right" style="padding:10px 12px;font-weight:700;color:#0A62D6;">${r.completionRate}%</td>
              </tr>`
      ).join("")}
          </tbody>
        </table>
      `
      : `
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:12px;margin-top:16px;border:1px solid #E2E8F0;">
          <thead>
            <tr style="background:#0A62D6;color:#FFFFFF;">
              <th align="left" style="padding:10px 12px;font-weight:700;">Học sinh</th>
              <th align="left" style="padding:10px 8px;font-weight:700;">Lớp</th>
              <th align="left" style="padding:10px 8px;font-weight:700;">Phần quà</th>
              <th align="right" style="padding:10px 8px;font-weight:700;">Xu / Giá trị</th>
              <th align="center" style="padding:10px 12px;font-weight:700;">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            ${SAMPLE_REWARDS_ROWS.map(
        (r, idx) => `
              <tr style="background:${idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC"};border-top:1px solid #E2E8F0;">
                <td style="padding:10px 12px;font-weight:700;color:#0F172A;">${escapeHtml(r.studentName)}</td>
                <td style="padding:10px 8px;color:#334155;">${escapeHtml(r.className)}</td>
                <td style="padding:10px 8px;color:#334155;">${escapeHtml(r.giftDetail)}</td>
                <td align="right" style="padding:10px 8px;color:#0F172A;font-weight:700;white-space:nowrap;">${formatNumber(r.coins)} xu<div style="font-size:11px;color:#059669;font-weight:600;">${formatNumber(r.amountVnd)}đ</div></td>
                <td align="center" style="padding:10px 12px;">
                  <span style="display:inline-block;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;background:${r.statusLabel === "Đã duyệt" ? "#ECFDF5" : "#FFFBEB"};color:${r.statusLabel === "Đã duyệt" ? "#047857" : "#B45309"};border:1px solid ${r.statusLabel === "Đã duyệt" ? "#A7F3D0" : "#FDE68A"};">${escapeHtml(r.statusLabel)}</span>
                </td>
              </tr>`
      ).join("")}
          </tbody>
        </table>
      `;

  const excelNoticeHtml = tpl.attachExcel
    ? `
      <div style="margin-top:16px;padding:12px 14px;background:#ECFDF5;border:1px solid #A7F3D0;border-radius:10px;font-size:12px;color:#065F46;">
        <strong>Tệp Excel đính kèm:</strong> ${escapeHtml(excelFileName)} — chứa đầy đủ danh sách chi tiết từng học sinh để Thầy/Cô lọc và lưu trữ.
      </div>
    `
    : "";

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0F172A;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">
    <tr>
      <td style="padding:20px 24px;background:linear-gradient(135deg,#0A62D6 0%,#1D4ED8 100%);color:#FFFFFF;">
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
        <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#334155;">${introText}</p>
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

/**
 * Tạo và tải xuống file Excel (.xlsx) mẫu có định dạng chuyên nghiệp bằng xlsx-js-style
 */
export function downloadSampleReportExcel(
  settings: ReportEmailSettingsFormState,
  templateKey: ReportTemplateKey
): string {
  const tpl = settings.templates[templateKey];
  const now = new Date();
  const brand = (settings.brandName.trim() || "Student Coin Portal").toUpperCase();
  const detailUrl = resolveAbsoluteUrl(settings.portalBaseUrl, tpl.detailPath);
  const fileName = buildSampleExcelFileName(tpl.excelFileNamePrefix, now);

  const wb = XLSX.utils.book_new();
  const thinBorder = {
    top: { style: "thin", color: { rgb: "CBD5E1" } },
    bottom: { style: "thin", color: { rgb: "CBD5E1" } },
    left: { style: "thin", color: { rgb: "CBD5E1" } },
    right: { style: "thin", color: { rgb: "CBD5E1" } },
  };

  if (templateKey === "submissions") {
    const aoa: (string | number)[][] = [
      [`${brand} — BÁO CÁO TIẾN ĐỘ NỘP & CHẤM BÀI TẬP`],
      [
        `Ngày xuất: ${formatDate(now, "dd/MM/yyyy HH:mm")}  |  Xem chi tiết: ${detailUrl}`,
      ],
      [],
      [
        "STT",
        "Lớp học",
        "Sĩ số",
        "Đã nộp",
        "Chờ duyệt",
        "Quá hạn",
        "Tỷ lệ hoàn thành (%)",
      ],
      ...SAMPLE_SUBMISSIONS_ROWS.map((r, i) => [
        i + 1,
        r.className,
        r.totalStudents,
        r.submittedCount,
        r.pendingReviewCount,
        r.overdueCount,
        `${r.completionRate}%`,
      ]),
      [
        "",
        "TỔNG CỘNG",
        SAMPLE_SUBMISSIONS_ROWS.reduce((s, r) => s + r.totalStudents, 0),
        SAMPLE_SUBMISSIONS_ROWS.reduce((s, r) => s + r.submittedCount, 0),
        SAMPLE_SUBMISSIONS_ROWS.reduce((s, r) => s + r.pendingReviewCount, 0),
        SAMPLE_SUBMISSIONS_ROWS.reduce((s, r) => s + r.overdueCount, 0),
        "91,9%",
      ],
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } },
    ];
    ws["!cols"] = [
      { wch: 6 },
      { wch: 16 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 20 },
    ];

    const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1:G8");
    for (let r = range.s.r; r <= range.e.r; r++) {
      for (let c = range.s.c; c <= range.e.c; c++) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = ws[addr];
        if (!cell) continue;

        if (r === 0) {
          cell.s = {
            font: { bold: true, sz: 13, color: { rgb: "0A62D6" } },
            alignment: { horizontal: "left", vertical: "center" },
          };
        } else if (r === 1) {
          cell.s = {
            font: { italic: true, sz: 10, color: { rgb: "64748B" } },
          };
        } else if (r === 3) {
          cell.s = {
            font: { bold: true, sz: 11, color: { rgb: "FFFFFF" } },
            fill: { fgColor: { rgb: "0A62D6" } },
            alignment: { horizontal: "center", vertical: "center" },
            border: thinBorder,
          };
        } else if (r >= 4) {
          const isTotalRow = r === range.e.r;
          cell.s = {
            font: {
              bold: isTotalRow || c === 1,
              sz: 10,
              color: { rgb: isTotalRow ? "0F172A" : "334155" },
            },
            fill: isTotalRow
              ? { fgColor: { rgb: "EAF2FF" } }
              : r % 2 === 1
                ? { fgColor: { rgb: "F8FAFC" } }
                : undefined,
            alignment: {
              horizontal: c === 1 ? "left" : "center",
              vertical: "center",
            },
            border: thinBorder,
          };
        }
      }
    }

    XLSX.utils.book_append_sheet(wb, ws, "Tien do nop bai");
  } else {
    const aoa: (string | number)[][] = [
      [`${brand} — BÁO CÁO YÊU CẦU ĐỔI QUÀ & TRẢ THƯỞNG`],
      [
        `Ngày xuất: ${formatDate(now, "dd/MM/yyyy HH:mm")}  |  Xem chi tiết: ${detailUrl}`,
      ],
      [],
      [
        "STT",
        "Học sinh",
        "Lớp",
        "Hình thức",
        "Chi tiết phần quà",
        "Số xu",
        "Giá trị (VNĐ)",
        "Trạng thái",
        "Thời gian gửi",
      ],
      ...SAMPLE_REWARDS_ROWS.map((r, i) => [
        i + 1,
        r.studentName,
        r.className,
        r.choiceType,
        r.giftDetail,
        r.coins,
        r.amountVnd,
        r.statusLabel,
        r.requestedAt,
      ]),
      [
        "",
        "TỔNG CỘNG",
        "",
        "",
        `${SAMPLE_REWARDS_ROWS.length} yêu cầu`,
        SAMPLE_REWARDS_ROWS.reduce((s, r) => s + r.coins, 0),
        SAMPLE_REWARDS_ROWS.reduce((s, r) => s + r.amountVnd, 0),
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
      { wch: 6 },
      { wch: 22 },
      { wch: 10 },
      { wch: 14 },
      { wch: 28 },
      { wch: 12 },
      { wch: 15 },
      { wch: 14 },
      { wch: 18 },
    ];

    const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1:I9");
    for (let r = range.s.r; r <= range.e.r; r++) {
      for (let c = range.s.c; c <= range.e.c; c++) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = ws[addr];
        if (!cell) continue;

        if (r === 0) {
          cell.s = {
            font: { bold: true, sz: 13, color: { rgb: "0A62D6" } },
            alignment: { horizontal: "left", vertical: "center" },
          };
        } else if (r === 1) {
          cell.s = {
            font: { italic: true, sz: 10, color: { rgb: "64748B" } },
          };
        } else if (r === 3) {
          cell.s = {
            font: { bold: true, sz: 11, color: { rgb: "FFFFFF" } },
            fill: { fgColor: { rgb: "0A62D6" } },
            alignment: { horizontal: "center", vertical: "center" },
            border: thinBorder,
          };
        } else if (r >= 4) {
          const isTotalRow = r === range.e.r;
          const isNumCol = c === 5 || c === 6;
          if (isNumCol && typeof cell.v === "number") {
            cell.z = "#,##0";
          }
          cell.s = {
            font: {
              bold: isTotalRow || c === 1,
              sz: 10,
              color: { rgb: isTotalRow ? "0F172A" : "334155" },
            },
            fill: isTotalRow
              ? { fgColor: { rgb: "EAF2FF" } }
              : r % 2 === 1
                ? { fgColor: { rgb: "F8FAFC" } }
                : undefined,
            alignment: {
              horizontal: isNumCol
                ? "right"
                : c === 1 || c === 4
                  ? "left"
                  : "center",
              vertical: "center",
            },
            border: thinBorder,
          };
        }
      }
    }

    XLSX.utils.book_append_sheet(wb, ws, "Yeu cau doi qua");
  }

  XLSX.writeFile(wb, fileName);
  return fileName;
}
