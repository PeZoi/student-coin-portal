import { formatDate } from "@/lib/date";
import { StudentRosterStatusFilter } from "../types";

export function removeVietnameseAccents(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

const SCOPE_SUFFIX_MAP: Record<StudentRosterStatusFilter, string> = {
  all: "Tat_ca",
  active: "Dang_hoc",
  locked: "Can_ho_tro_PIN",
};

export function buildDefaultRosterExportBaseName(options: {
  className?: string;
  scope?: StudentRosterStatusFilter;
  now?: Date;
}): string {
  const { className, scope = "all", now = new Date() } = options;
  const safeClass =
    className && className !== "all"
      ? `_${removeVietnameseAccents(className.trim()).replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "")}`
      : "";
  const scopeSuffix = SCOPE_SUFFIX_MAP[scope];
  const timestamp = formatDate(now, "yyyyMMdd_HHmm");
  return `Danh_sach_hoc_sinh_${scopeSuffix}${safeClass}_${timestamp}`;
}

export function sanitizeRosterExcelFileName(
  rawName: string | undefined,
  fallbackBaseName: string
): string {
  const withoutExt = (rawName ?? "").trim().replace(/\.xlsx$/i, "").trim();
  const asciiName = removeVietnameseAccents(withoutExt);
  const sanitized = asciiName
    .replace(/[^a-zA-Z0-9._\-\s]+/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  return `${sanitized || fallbackBaseName}.xlsx`;
}
