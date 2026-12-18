/**
 * Bộ helper dùng chung tạo avatar chữ cái đầu và màu pastel ổn định cho giáo viên
 * Tách ra @/lib để tránh coupling chéo giữa class-management và teacher-management.
 */

export const TEACHER_AVATAR_COLORS = [
  { bg: "#DBEAFE", text: "#1E40AF" },
  { bg: "#CCFBF1", text: "#115E59" },
  { bg: "#FEF3C7", text: "#92400E" },
  { bg: "#FFE4E6", text: "#9F1239" },
  { bg: "#EDE9FE", text: "#5B21B6" },
  { bg: "#DCFCE7", text: "#166534" },
] as const;

/**
 * Lấy chữ cái đại diện từ tên giáo viên (bỏ phần ghi chú trong ngoặc đơn)
 * Ví dụ: "Cô Trần Thị Lan" -> "L", "Thầy Minh (Trợ giảng)" -> "M"
 */
export function getTeacherInitial(fullName: string): string {
  const cleaned = fullName.replace(/\(.*?\)/g, "").trim();
  if (!cleaned) return "G";
  const words = cleaned.split(/\s+/).filter(Boolean);
  const lastWord = words[words.length - 1] || cleaned;
  return lastWord.charAt(0).toUpperCase();
}

/**
 * Chọn bộ màu pastel ổn định theo tên giáo viên
 */
export function getTeacherColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % TEACHER_AVATAR_COLORS.length;
  return TEACHER_AVATAR_COLORS[index];
}
