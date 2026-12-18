import { getInitials } from "@/lib/utils";

export const DEFAULT_CLASS_LABEL = "Chưa phân lớp";
export const DEFAULT_STUDENT_PIN = "0000";

/**
 * Lấy chữ cái đầu tiên làm Avatar đại diện học sinh (tái sử dụng getInitials từ @/lib/utils)
 */
export function getStudentInitial(name: string): string {
  return getInitials(name, "S");
}
