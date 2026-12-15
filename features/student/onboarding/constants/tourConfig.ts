import type { CSSProperties } from "react";

/**
 * Ngưỡng kích thước màn hình dùng chung cho toàn bộ hệ thống Onboarding
 */
export const ONBOARDING_BREAKPOINTS = {
  DESKTOP_NAV_MIN_WIDTH: 768,
  MOBILE_VIEWPORT_MAX_WIDTH: 640,
} as const;

/**
 * Các mốc thời gian điều phối chuyển bước & đo DOM (ms)
 */
export const ONBOARDING_TIMING = {
  WELCOME_DELAY_MS: 250,
  NAVIGATE_ADVANCE_DELAY_MS: 50,
  TARGET_CLICK_ADVANCE_DELAY_MS: 120,
  DEMO_SPIN_ADVANCE_DELAY_MS: 1100,
  SPOTLIGHT_INITIAL_DELAY_MS: 60,
  SPOTLIGHT_SCROLL_SETTLE_MS: 320,
  SPOTLIGHT_FALLBACK_TIMEOUT_MS: 2800,
} as const;

/**
 * Kích thước & khoảng cách chuẩn cho Coachmark Tooltip
 */
export const COACHMARK_LAYOUT = {
  MOBILE_MAX_WIDTH: 380,
  DESKTOP_MAX_WIDTH: 390,
  MOBILE_MARGIN: 12,
  DESKTOP_MARGIN: 16,
  MOBILE_SAFE_INSET: 16,
  DEFAULT_HEIGHT: 235,
  BASE_GAP: 14,
  INTERACTIVE_BADGE_GAP: 44,
  INTERACTIVE_BADGE_THRESHOLD: 46,
  ARROW_EDGE_PADDING: 24,
  ARROW_HALF_SIZE: 8,
  HEIGHT_DIFF_EPSILON_PX: 2,
} as const;

/**
 * Tham số chuẩn cho khung Spotlight cắt lỗ SVG
 */
export const SPOTLIGHT_LAYOUT = {
  DEFAULT_PADDING: 8,
  MIN_CLAMPED_SIZE: 32,
  EDGE_PADDING: 4,
  DIFF_EPSILON_PX: 1,
  CORNER_RADIUS: 20,
  BADGE_AUTO_TOP_THRESHOLD: 48,
  BACKDROP_FILL: "rgba(7, 25, 58, 0.72)",
} as const;

/**
 * Bộ chọn DOM đặc biệt dùng trong điều phối Tour
 */
export const ONBOARDING_SPECIAL_SELECTORS = {
  WHEEL_SPINNER_FULL: '[data-tour="wheel-spinner-full"]',
  MOBILE_MENU_TOGGLE: '[data-tour="mobile-menu-toggle"]',
  CLICKABLE_ELEMENTS: "button, [role='button'], a",
} as const;

/**
 * Token giao diện riêng của thẻ hướng dẫn Coachmark (tái sử dụng đồng bộ)
 */
export const COACHMARK_UI_TOKENS = {
  headerClass:
    "flex items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3 bg-[#FFF9E6] border-b border-amber-200/80",
  footerClass:
    "flex items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 bg-[#FFFBF2] border-t border-amber-100",
  closeButtonClass:
    "w-7 h-7 rounded-full bg-[#FEF3C7] hover:bg-amber-200 text-[#92400E] flex items-center justify-center transition-colors cursor-pointer shrink-0",
} as const;

export type ArrowSide = "top" | "bottom" | "left" | "right";

export const COACHMARK_ARROW_CONFIG: Record<
  ArrowSide,
  {
    className: string;
    getStyle: (arrowOffset: number) => CSSProperties;
  }
> = {
  bottom: {
    className:
      "absolute -top-2.5 w-4 h-4 rotate-45 bg-[#FFF9E6] border-l-[3px] border-t-[3px] border-[#D97706] pointer-events-none",
    getStyle: (offset) => ({
      left: `${offset - COACHMARK_LAYOUT.ARROW_HALF_SIZE}px`,
    }),
  },
  top: {
    className:
      "absolute -bottom-2.5 w-4 h-4 rotate-45 bg-[#FFFBF2] border-r-[3px] border-b-[3px] border-[#D97706] pointer-events-none",
    getStyle: (offset) => ({
      left: `${offset - COACHMARK_LAYOUT.ARROW_HALF_SIZE}px`,
    }),
  },
  right: {
    className:
      "absolute -left-2.5 w-4 h-4 rotate-45 bg-[#FFFDF7] border-l-[3px] border-b-[3px] border-[#D97706] pointer-events-none",
    getStyle: (offset) => ({
      top: `${offset - COACHMARK_LAYOUT.ARROW_HALF_SIZE}px`,
    }),
  },
  left: {
    className:
      "absolute -right-2.5 w-4 h-4 rotate-45 bg-[#FFFDF7] border-r-[3px] border-t-[3px] border-[#D97706] pointer-events-none",
    getStyle: (offset) => ({
      top: `${offset - COACHMARK_LAYOUT.ARROW_HALF_SIZE}px`,
    }),
  },
};

/**
 * Tính chiều rộng Coachmark thống nhất cho Mobile & Desktop (DRY)
 */
export function getCoachmarkCardWidth(viewportWidth: number): number {
  const isMobile =
    viewportWidth < ONBOARDING_BREAKPOINTS.MOBILE_VIEWPORT_MAX_WIDTH;
  if (isMobile) {
    return Math.min(
      COACHMARK_LAYOUT.MOBILE_MAX_WIDTH,
      viewportWidth - COACHMARK_LAYOUT.MOBILE_MARGIN * 2
    );
  }
  return Math.min(
    COACHMARK_LAYOUT.DESKTOP_MAX_WIDTH,
    viewportWidth - COACHMARK_LAYOUT.DESKTOP_MARGIN * 2
  );
}
