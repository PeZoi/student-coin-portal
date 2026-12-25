import { StudentMissionStatus } from "@/constants/missions";
import { cn } from "@/lib/utils";
import { DueLabelResult, URGENCY_STYLES } from "./formatDueLabel";

export interface MissionCardStyles {
  cardClass: string;
  titleClass: string;
  dueBadgeClass: string;
  chevronClass: string;
}

/**
 * Bảng style thống nhất cho từng trạng thái thẻ bài tập (dùng chung cho Desktop & Mobile)
 * - Dùng các màu đặc chuẩn Tailwind (emerald, sky, orange, rose, amber, slate) để vừa đẹp rõ ràng
 *   trên nền giấy sách kem, vừa tối ưu tốc độ cuộn (không alpha blending / không filter nặng)
 * - Viền 3D nhẹ (`border-[1.5px] border-b-[3px]`) đồng bộ phong cách nút bấm 3D của cổng học sinh
 * - Dùng `ring-2` khi chọn để không bị nhảy kích thước (layout shift)
 */
export function getMissionCardStyles(params: {
  studentStatus: string;
  isOverdueItem: boolean;
  isArchived: boolean;
  isSelected: boolean;
  dueInfo: DueLabelResult;
}): MissionCardStyles {
  const { studentStatus, isOverdueItem, isArchived, isSelected, dueInfo } =
    params;

  const isApproved = studentStatus === StudentMissionStatus.APPROVED;
  const isSubmitted = studentStatus === StudentMissionStatus.SUBMITTED;
  const isRejected = studentStatus === StudentMissionStatus.REJECTED;
  const urgencyStyle = URGENCY_STYLES[dueInfo.urgency];

  let baseCardClass =
    "bg-white hover:bg-amber-50 border-amber-300 border-b-amber-400";
  let titleClass = "text-amber-950";
  let isBoldDueBadge = false;

  if (isApproved) {
    baseCardClass =
      "bg-emerald-50 hover:bg-emerald-100 border-emerald-400 border-b-emerald-500";
    titleClass = "text-emerald-950";
  } else if (isSubmitted) {
    baseCardClass =
      "bg-sky-50 hover:bg-sky-100 border-sky-400 border-b-sky-500";
    titleClass = "text-sky-950";
  } else if (isRejected) {
    baseCardClass =
      "bg-orange-50 hover:bg-orange-100 border-orange-400 border-b-orange-500";
    titleClass = "text-orange-950";
    isBoldDueBadge = true;
  } else if (isArchived) {
    baseCardClass =
      "bg-slate-100 hover:bg-slate-50 border-slate-300 border-b-slate-400";
    titleClass = "text-slate-700";
  } else if (isOverdueItem) {
    baseCardClass =
      "bg-rose-50 hover:bg-rose-100 border-rose-400 border-b-rose-500";
    titleClass = "text-rose-950";
    isBoldDueBadge = true;
  }

  const cardClass = cn(
    "border-[1.5px] border-b-[3px]",
    isSelected
      ? "bg-amber-50 border-amber-500 border-b-amber-600 ring-2 ring-amber-400/60 shadow-[0_2px_10px_rgba(217,119,6,0.22)]"
      : baseCardClass
  );

  const dueBadgeClass = cn(
    urgencyStyle.bg,
    urgencyStyle.text,
    urgencyStyle.border,
    isBoldDueBadge && "font-extrabold"
  );

  const chevronClass = isSelected
    ? "stroke-[2.5] text-amber-600"
    : isApproved
    ? "text-emerald-600/65"
    : isSubmitted
    ? "text-sky-600/65"
    : isRejected
    ? "text-orange-600/70"
    : isOverdueItem
    ? "text-rose-600/70"
    : isArchived
    ? "text-slate-500/70"
    : "text-amber-700/50";

  return {
    cardClass,
    titleClass: isSelected ? "text-amber-950" : titleClass,
    dueBadgeClass,
    chevronClass,
  };
}
