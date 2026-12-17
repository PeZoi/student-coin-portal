import * as XLSX from "xlsx-js-style";
import { ExchangeExportStatus, TeacherExchangeRequestItem } from "../types";
import {
  ExchangeChoiceType,
  ExchangeRequestStatus,
  EXCHANGE_REQUEST_STATUS_LABELS,
  REWARD_EXCEL_CONFIG,
  getExchangeChoiceTypeLabel,
} from "@/constants/rewards";
import { formatDate } from "@/lib/date";
import {
  buildDefaultRewardExportBaseName,
  sanitizeRewardExcelFileName,
} from "../utils/rewardHelpers";

export interface ExportRewardsExcelOptions {
  className?: string;
  month?: number | "all";
  year?: number | "all";
  statuses?: ExchangeExportStatus[];
  isAllSelected?: boolean;
  customFileName?: string;
}

function resolveReportTitle(
  statuses: ExchangeExportStatus[],
  isAllSelected: boolean
): string {
  if (isAllSelected || statuses.length === 0 || statuses.length === 3) {
    return REWARD_EXCEL_CONFIG.REPORT_TITLES.all;
  }
  if (statuses.length === 1) {
    return REWARD_EXCEL_CONFIG.REPORT_TITLES[statuses[0]];
  }
  const labels = statuses
    .map((s) => EXCHANGE_REQUEST_STATUS_LABELS[s].toUpperCase())
    .join(" & ");
  return `DANH SÁCH YÊU CẦU ĐỔI THƯỞNG HEO ĐẤT (${labels})`;
}

/**
 * Service xuất dữ liệu Đổi quà & Trả thưởng Heo Đất sang định dạng Excel (.xlsx)
 * - Hỗ trợ xuất theo chế độ: Tất cả đang lọc / Đã duyệt / Chờ duyệt / Đã từ chối
 * - Hỗ trợ tùy biến tên file ngay tại Popup Xuất Excel
 */
export const rewardExcelService = {
  exportRewardsToExcel(
    requests: TeacherExchangeRequestItem[],
    options: ExportRewardsExcelOptions = {}
  ): { exportedCount: number; fileName: string } {
    if (!requests || requests.length === 0) {
      throw new Error("Không có dữ liệu yêu cầu đổi quà để xuất file");
    }

    const statuses = options.statuses ?? [];
    const isAllSelected = Boolean(options.isAllSelected || statuses.length === 0);

    const filteredRequests = isAllSelected
      ? requests
      : requests.filter((r) =>
          statuses.includes(r.status as ExchangeExportStatus)
        );

    if (filteredRequests.length === 0) {
      throw new Error("Không có yêu cầu đổi quà nào phù hợp với lựa chọn để xuất file");
    }

    const { className, month, year, customFileName } = options;
    const now = new Date();

    const wb = XLSX.utils.book_new();

    const yearText = year === "all" || !year ? "Tất cả các năm" : `${year}`;
    const periodText =
      month === "all" || !month
        ? `Tất cả các tháng (${yearText})`
        : `Tháng ${month}/${yearText}`;

    const classText =
      className && className !== "all" ? `Lớp: ${className}` : "Tất cả các lớp";

    const reportTitle = resolveReportTitle(statuses, isAllSelected);

    const aoaData: (string | number | null)[][] = [
      [REWARD_EXCEL_CONFIG.ORG_TITLE],
      [reportTitle],
      [
        `Kỳ đổi thưởng: ${periodText}  |  ${classText}  |  Ngày xuất: ${formatDate(
          now,
          "dd/MM/yyyy HH:mm"
        )}`,
      ],
      [],
      [
        "STT",
        "Họ và tên học sinh",
        "Lớp",
        "SĐT Phụ huynh",
        "Hình thức nhận",
        "Số xu đổi",
        "Số tiền (VNĐ)",
        "Chi tiết quà / Link Shopee",
        "Trạng thái",
        "Ngày gửi / Xử lý",
        "Ghi chú / Lý do từ chối",
        "Ký nhận",
      ],
    ];

    let totalCoins = 0;
    let totalAmountVnd = 0;

    filteredRequests.forEach((req, index) => {
      totalCoins += req.coins_to_exchange || 0;
      totalAmountVnd += req.amount_vnd || 0;

      const choiceLabel = getExchangeChoiceTypeLabel(req.choice_type);
      const statusLabel =
        EXCHANGE_REQUEST_STATUS_LABELS[req.status] ?? req.status;

      const isGiftLike =
        req.choice_type === ExchangeChoiceType.GIFT ||
        req.choice_type === ExchangeChoiceType.SPIN_GIFT;

      const giftDetail = isGiftLike
        ? req.shopee_product_url
          ? `${req.shopee_product_url}${
              req.shopee_note ? ` (${req.shopee_note})` : ""
            }`
          : req.shopee_note || "Chưa có link quà"
        : req.shopee_note || "Tiền mặt tại lớp";

      const noteParts: string[] = [];
      if (req.shopee_note) noteParts.push(req.shopee_note);
      if (
        req.status === ExchangeRequestStatus.REJECTED &&
        req.rejection_reason
      ) {
        noteParts.push(`Lý do từ chối: ${req.rejection_reason}`);
      }
      const noteText = noteParts.join(" | ");

      const dateText = req.processed_at
        ? formatDate(req.processed_at, "dd/MM/yyyy HH:mm")
        : formatDate(req.created_at, "dd/MM/yyyy HH:mm");

      aoaData.push([
        index + 1,
        req.student_name || "-",
        req.class_name || (className && className !== "all" ? className : "-"),
        req.phone_zalo || "-",
        choiceLabel,
        req.coins_to_exchange || 0,
        req.amount_vnd || 0,
        giftDetail,
        statusLabel,
        dateText,
        noteText,
        "",
      ]);
    });

    const summaryRowIndex = aoaData.length;
    aoaData.push([
      "TỔNG CỘNG",
      "",
      "",
      "",
      "",
      totalCoins,
      totalAmountVnd,
      "",
      "",
      "",
      "",
      "",
    ]);

    aoaData.push([]);
    aoaData.push([]);
    const signDateRow = aoaData.length;
    aoaData.push([
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      `Ngày ..... tháng ..... năm ${now.getFullYear()}`,
    ]);
    aoaData.push([
      "",
      REWARD_EXCEL_CONFIG.SIGNER_LEFT_TITLE,
      "",
      "",
      "",
      "",
      "",
      "",
      REWARD_EXCEL_CONFIG.SIGNER_RIGHT_TITLE,
    ]);
    aoaData.push([
      "",
      "(Ký, ghi rõ họ tên)",
      "",
      "",
      "",
      "",
      "",
      "",
      "(Ký, ghi rõ họ tên)",
    ]);

    const ws = XLSX.utils.aoa_to_sheet(aoaData);

    const thinBorder = {
      top: { style: "thin", color: { rgb: "CBD5E1" } },
      bottom: { style: "thin", color: { rgb: "CBD5E1" } },
      left: { style: "thin", color: { rgb: "CBD5E1" } },
      right: { style: "thin", color: { rgb: "CBD5E1" } },
    };

    const headerStyle = {
      font: { name: "Arial", sz: 10, bold: true, color: { rgb: "FFFFFF" } },
      fill: { fgColor: { rgb: REWARD_EXCEL_CONFIG.PRIMARY_HEX } },
      alignment: { horizontal: "center", vertical: "center", wrapText: true },
      border: {
        top: { style: "thin", color: { rgb: REWARD_EXCEL_CONFIG.PRIMARY_DARK_HEX } },
        bottom: { style: "medium", color: { rgb: REWARD_EXCEL_CONFIG.PRIMARY_DARK_HEX } },
        left: { style: "thin", color: { rgb: REWARD_EXCEL_CONFIG.PRIMARY_DARK_HEX } },
        right: { style: "thin", color: { rgb: REWARD_EXCEL_CONFIG.PRIMARY_DARK_HEX } },
      },
    };

    const baseDataStyle = {
      font: { name: "Arial", sz: 9.5, color: { rgb: "0F172A" } },
      border: thinBorder,
      alignment: { vertical: "center" },
    };

    const centerDataStyle = {
      ...baseDataStyle,
      alignment: { horizontal: "center", vertical: "center" },
    };

    const rightDataStyle = {
      ...baseDataStyle,
      alignment: { horizontal: "right", vertical: "center" },
    };

    const summaryStyle = {
      font: { name: "Arial", sz: 10, bold: true, color: { rgb: "0F172A" } },
      fill: { fgColor: { rgb: "F1F5F9" } },
      border: {
        top: { style: "medium", color: { rgb: "94A3B8" } },
        bottom: { style: "double", color: { rgb: "94A3B8" } },
        left: { style: "thin", color: { rgb: "CBD5E1" } },
        right: { style: "thin", color: { rgb: "CBD5E1" } },
      },
      alignment: { vertical: "center" },
    };

    if (ws["A1"]) {
      ws["A1"].s = {
        font: { name: "Arial", sz: 10, bold: true, color: { rgb: "64748B" } },
        alignment: { horizontal: "center", vertical: "center" },
      };
    }
    if (ws["A2"]) {
      ws["A2"].s = {
        font: { name: "Arial", sz: 15, bold: true, color: { rgb: REWARD_EXCEL_CONFIG.PRIMARY_HEX } },
        alignment: { horizontal: "center", vertical: "center" },
      };
    }
    if (ws["A3"]) {
      ws["A3"].s = {
        font: { name: "Arial", sz: 9.5, italic: true, color: { rgb: "475569" } },
        alignment: { horizontal: "center", vertical: "center" },
      };
    }

    const headerCols = 12;
    for (let c = 0; c < headerCols; c++) {
      const cellAddress = XLSX.utils.encode_cell({ r: 4, c });
      if (ws[cellAddress]) {
        ws[cellAddress].s = headerStyle;
      }
    }

    const dataStartRow = 5;
    const dataEndRow = dataStartRow + filteredRequests.length;

    for (let r = dataStartRow; r < dataEndRow; r++) {
      const isZebra = r % 2 === 1;
      const zebraFill = isZebra
        ? { fgColor: { rgb: "F8FAFC" } }
        : { fgColor: { rgb: "FFFFFF" } };

      for (let c = 0; c < headerCols; c++) {
        const cellAddress = XLSX.utils.encode_cell({ r, c });
        if (!ws[cellAddress]) {
          ws[cellAddress] = { t: "s", v: "" };
        }

        let cellAlign = baseDataStyle;
        if ([0, 2, 3, 4, 8, 9, 11].includes(c)) {
          cellAlign = centerDataStyle;
        } else if ([5, 6].includes(c)) {
          cellAlign = rightDataStyle;
        }

        ws[cellAddress].s = {
          ...cellAlign,
          fill: zebraFill,
        };

        if (c === 5) {
          ws[cellAddress].z = "#,##0";
        } else if (c === 6) {
          ws[cellAddress].z = '#,##0" đ"';
        }
      }
    }

    for (let c = 0; c < headerCols; c++) {
      const cellAddress = XLSX.utils.encode_cell({ r: summaryRowIndex, c });
      if (!ws[cellAddress]) {
        ws[cellAddress] = { t: "s", v: "" };
      }

      const isRightCol = c === 5 || c === 6;
      ws[cellAddress].s = {
        ...summaryStyle,
        alignment: {
          horizontal: c === 0 ? "right" : isRightCol ? "right" : "center",
          vertical: "center",
        },
      };

      if (c === 5) {
        ws[cellAddress].z = "#,##0";
      } else if (c === 6) {
        ws[cellAddress].z = '#,##0" đ"';
        ws[cellAddress].s = {
          ...ws[cellAddress].s,
          font: { name: "Arial", sz: 10.5, bold: true, color: { rgb: REWARD_EXCEL_CONFIG.PRIMARY_HEX } },
        };
      }
    }

    const signDateAddr = XLSX.utils.encode_cell({ r: signDateRow, c: 8 });
    if (ws[signDateAddr]) {
      ws[signDateAddr].s = {
        font: { name: "Arial", sz: 9.5, italic: true, color: { rgb: "475569" } },
        alignment: { horizontal: "center", vertical: "center" },
      };
    }

    [
      { r: signDateRow + 1, c: 1 },
      { r: signDateRow + 1, c: 8 },
    ].forEach(({ r, c }) => {
      const cellAddress = XLSX.utils.encode_cell({ r, c });
      if (ws[cellAddress]) {
        ws[cellAddress].s = {
          font: { name: "Arial", sz: 10, bold: true, color: { rgb: "0F172A" } },
          alignment: { horizontal: "center", vertical: "center" },
        };
      }
    });

    [
      { r: signDateRow + 2, c: 1 },
      { r: signDateRow + 2, c: 8 },
    ].forEach(({ r, c }) => {
      const cellAddress = XLSX.utils.encode_cell({ r, c });
      if (ws[cellAddress]) {
        ws[cellAddress].s = {
          font: { name: "Arial", sz: 9, italic: true, color: { rgb: "64748B" } },
          alignment: { horizontal: "center", vertical: "center" },
        };
      }
    });

    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 11 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 11 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 11 } },
      { s: { r: summaryRowIndex, c: 0 }, e: { r: summaryRowIndex, c: 4 } },
      { s: { r: signDateRow, c: 8 }, e: { r: signDateRow, c: 11 } },
      { s: { r: signDateRow + 1, c: 1 }, e: { r: signDateRow + 1, c: 3 } },
      { s: { r: signDateRow + 1, c: 8 }, e: { r: signDateRow + 1, c: 11 } },
      { s: { r: signDateRow + 2, c: 1 }, e: { r: signDateRow + 2, c: 3 } },
      { s: { r: signDateRow + 2, c: 8 }, e: { r: signDateRow + 2, c: 11 } },
    ];

    ws["!cols"] = [
      { wch: 6 },
      { wch: 25 },
      { wch: 14 },
      { wch: 15 },
      { wch: 16 },
      { wch: 14 },
      { wch: 16 },
      { wch: 34 },
      { wch: 16 },
      { wch: 18 },
      { wch: 30 },
      { wch: 18 },
    ];

    ws["!rows"] = [
      { hpt: 20 },
      { hpt: 28 },
      { hpt: 20 },
      { hpt: 10 },
      { hpt: 28 },
    ];

    XLSX.utils.book_append_sheet(wb, ws, REWARD_EXCEL_CONFIG.SHEET_NAME);

    const fallbackBase = buildDefaultRewardExportBaseName({
      className,
      month,
      year,
      statuses,
      isAllSelected,
      now,
    });
    const fileName = sanitizeRewardExcelFileName(customFileName, fallbackBase);

    XLSX.writeFile(wb, fileName);

    return {
      exportedCount: filteredRequests.length,
      fileName,
    };
  },
};
