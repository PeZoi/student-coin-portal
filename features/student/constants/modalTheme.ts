/**
 * Chuẩn giao diện dùng chung cho mọi Modal / Popup phía Học sinh
 * (Đồng bộ theo thiết kế Lịch sử vòng quay: nền giấy kem ấm #FFFDF7, viền vàng hổ phách #D97706)
 */
export const STUDENT_MODAL_THEME = {
  frame:
    "student-portal bg-[#FFFDF7] rounded-[24px] sm:rounded-[28px] border-[3px] border-[#D97706] shadow-[0_20px_50px_rgba(0,0,0,0.4)] overflow-hidden",
  header:
    "bg-[#FFFDF7] px-4 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-amber-900/15 flex items-center justify-between gap-3 shrink-0",
  title:
    "font-heading font-black text-amber-950 text-base sm:text-lg leading-tight tracking-wide",
  subtitle: "text-xs font-medium text-amber-800/75 mt-0.5",
  closeButton:
    "w-8 h-8 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 flex items-center justify-center transition-colors shadow-xs cursor-pointer shrink-0 disabled:opacity-50",
  bodyBg: "bg-[#FFFDF7]",
  footer:
    "px-4 sm:px-6 py-3.5 bg-[#FFFDF7] border-t border-amber-900/15 flex items-center justify-end gap-2.5 shrink-0",
} as const;
