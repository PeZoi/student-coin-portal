import { getShortStudentName } from "@/lib/utils";

interface StudentDisplayNameProps {
  name?: string | null;
  fallback?: string;
  className?: string;
}

/**
 * Hiển thị tên học sinh tối ưu theo kích thước màn hình (CSS-first, SSR-safe 100%):
 * - Mobile (< sm): chỉ lấy 2 từ cuối (VD: "Phạm Ngọc Viễn Đông" -> "Viễn Đông")
 * - Desktop (>= sm): giữ nguyên 100% họ tên đầy đủ
 */
export function StudentDisplayName({
  name,
  fallback = "Học sinh",
  className,
}: StudentDisplayNameProps) {
  const fullName = name?.trim() || fallback;
  const shortName = getShortStudentName(fullName, fallback);

  if (shortName === fullName) {
    return (
      <span className={className} title={fullName}>
        {fullName}
      </span>
    );
  }

  return (
    <span className={className} title={fullName}>
      <span className="sm:hidden">{shortName}</span>
      <span className="hidden sm:inline">{fullName}</span>
    </span>
  );
}
