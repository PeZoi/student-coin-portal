import { AppRoutes } from "@/constants";
import {
  ONBOARDING_CHAPTER_COPY,
  ONBOARDING_STEP_COPY,
  OnboardingStepCopy,
  OnboardingStepId,
} from "./tourCopy";

export type OnboardingChapterId =
  | "dashboard"
  | "missions"
  | "wheel"
  | "rewards"
  | "leaderboard"
  | "pet_shop"
  | "pets";

export type OnboardingPreferredSide = "top" | "bottom" | "left" | "right";
export type OnboardingViewportScope = "mobile_only" | "desktop_only";

export interface OnboardingChapterConfig {
  id: OnboardingChapterId;
  label: string;
  description: string;
  route: string;
  firstStepId: string;
  stepCount: number;
}

export interface OnboardingStepConfig extends OnboardingStepCopy {
  id: OnboardingStepId;
  chapterId: OnboardingChapterId;
  /** Đường dẫn trang cần ở; dùng "*" nếu phần tử thuộc Navbar luôn hiển thị trên mọi trang */
  route: string;
  targetSelector: string;
  preferredSide?: OnboardingPreferredSide;
  /** Chỉ hiển thị bước này trên Mobile (<768px) hoặc Desktop (>=768px) */
  viewportScope?: OnboardingViewportScope;
  /** Cho phép bé chạm/click trực tiếp vào phần tử đang được rọi sáng */
  allowTargetClick?: boolean;
  /** Tự tiến bước khi pathname chuyển sang route đích */
  autoAdvanceOnNavigateTo?: string;
  /** Tự tiến bước khi bé bấm trực tiếp vào item bên trong target */
  autoAdvanceOnTargetClick?: boolean;
  /** Bước quay thử ảo ngay trên nút QUAY giữa vòng */
  actionType?: "demo_spin";
  /** Mở sheet chi tiết bài tập trên Mobile nếu bé chưa tự chạm card để mở */
  mobileOpenMissionSheet?: boolean;
}

export const ONBOARDING_TOUR_STEPS: readonly OnboardingStepConfig[] = [
  // 1. TRANG CHỦ -> GIỚI THIỆU TỔNG QUAN & MỞ BÀI TẬP
  {
    id: "dashboard-piggy",
    ...ONBOARDING_STEP_COPY["dashboard-piggy"],
    chapterId: "dashboard",
    route: AppRoutes.STUDENT.DASHBOARD,
    targetSelector: '[data-tour="student-piggy-card"]',
    preferredSide: "right",
  },
  {
    id: "dashboard-navbar",
    ...ONBOARDING_STEP_COPY["dashboard-navbar"],
    chapterId: "dashboard",
    route: AppRoutes.STUDENT.DASHBOARD,
    targetSelector: '[data-tour="student-navbar-actions"]',
    preferredSide: "bottom",
  },
  {
    id: "dashboard-go-missions",
    ...ONBOARDING_STEP_COPY["dashboard-go-missions"],
    chapterId: "dashboard",
    route: AppRoutes.STUDENT.DASHBOARD,
    targetSelector: '[data-tour="student-nav-missions"]',
    preferredSide: "left",
    allowTargetClick: true,
    autoAdvanceOnNavigateTo: AppRoutes.STUDENT.MISSIONS,
  },

  // 2. BÀI TẬP (/student/missions)
  {
    id: "missions-tabs",
    ...ONBOARDING_STEP_COPY["missions-tabs"],
    chapterId: "missions",
    route: AppRoutes.STUDENT.MISSIONS,
    targetSelector: '[data-tour="missions-filter-tabs"]',
    preferredSide: "bottom",
  },
  {
    id: "missions-list",
    ...ONBOARDING_STEP_COPY["missions-list"],
    chapterId: "missions",
    route: AppRoutes.STUDENT.MISSIONS,
    targetSelector: '[data-tour="mission-first-card"]',
    preferredSide: "right",
    allowTargetClick: true,
    autoAdvanceOnTargetClick: true,
  },
  {
    id: "missions-submit",
    ...ONBOARDING_STEP_COPY["missions-submit"],
    chapterId: "missions",
    route: AppRoutes.STUDENT.MISSIONS,
    targetSelector: '[data-tour="missions-submit-area"]',
    preferredSide: "left",
    mobileOpenMissionSheet: true,
  },

  // QUAY VỀ TRANG CHỦ -> VÀO VÒNG QUAY
  {
    id: "dashboard-go-wheel",
    ...ONBOARDING_STEP_COPY["dashboard-go-wheel"],
    chapterId: "dashboard",
    route: AppRoutes.STUDENT.DASHBOARD,
    targetSelector: '[data-tour="student-nav-wheel"]',
    preferredSide: "left",
    allowTargetClick: true,
    autoAdvanceOnNavigateTo: AppRoutes.STUDENT.WHEEL,
  },

  // 3. VÒNG QUAY (/student/wheel)
  {
    id: "wheel-balance",
    ...ONBOARDING_STEP_COPY["wheel-balance"],
    chapterId: "wheel",
    route: AppRoutes.STUDENT.WHEEL,
    targetSelector: '[data-tour="wheel-balance"]',
    preferredSide: "bottom",
  },
  {
    id: "wheel-spin",
    ...ONBOARDING_STEP_COPY["wheel-spin"],
    chapterId: "wheel",
    route: AppRoutes.STUDENT.WHEEL,
    targetSelector: '[data-tour="wheel-spin-button"]',
    preferredSide: "left",
    allowTargetClick: true,
    actionType: "demo_spin",
  },
  {
    id: "wheel-gift",
    ...ONBOARDING_STEP_COPY["wheel-gift"],
    chapterId: "wheel",
    route: AppRoutes.STUDENT.WHEEL,
    targetSelector: '[data-tour="wheel-gift-btn"]',
    preferredSide: "bottom",
  },
  {
    id: "wheel-history",
    ...ONBOARDING_STEP_COPY["wheel-history"],
    chapterId: "wheel",
    route: AppRoutes.STUDENT.WHEEL,
    targetSelector: '[data-tour="wheel-history-btn"]',
    preferredSide: "bottom",
  },

  // QUAY VỀ TRANG CHỦ -> VÀO ĐỔI QUÀ
  {
    id: "dashboard-go-rewards",
    ...ONBOARDING_STEP_COPY["dashboard-go-rewards"],
    chapterId: "dashboard",
    route: AppRoutes.STUDENT.DASHBOARD,
    targetSelector: '[data-tour="student-nav-rewards"]',
    preferredSide: "left",
    allowTargetClick: true,
    autoAdvanceOnNavigateTo: AppRoutes.STUDENT.REWARDS,
  },

  // 4. ĐỔI QUÀ (/student/rewards)
  {
    id: "rewards-banner",
    ...ONBOARDING_STEP_COPY["rewards-banner"],
    chapterId: "rewards",
    route: AppRoutes.STUDENT.REWARDS,
    targetSelector: '[data-tour="rewards-rate-banner"]',
    preferredSide: "bottom",
  },
  {
    id: "rewards-cash",
    ...ONBOARDING_STEP_COPY["rewards-cash"],
    chapterId: "rewards",
    route: AppRoutes.STUDENT.REWARDS,
    targetSelector: '[data-tour="rewards-cash-card"]',
    preferredSide: "right",
  },
  {
    id: "rewards-shopee",
    ...ONBOARDING_STEP_COPY["rewards-shopee"],
    chapterId: "rewards",
    route: AppRoutes.STUDENT.REWARDS,
    targetSelector: '[data-tour="rewards-shopee-card"]',
    preferredSide: "left",
  },
  {
    id: "rewards-schedule",
    ...ONBOARDING_STEP_COPY["rewards-schedule"],
    chapterId: "rewards",
    route: AppRoutes.STUDENT.REWARDS,
    targetSelector: '[data-tour="rewards-schedule-note"]',
    preferredSide: "top",
  },

  // QUAY VỀ TRANG CHỦ -> VÀO BẢNG XẾP HẠNG
  {
    id: "dashboard-go-leaderboard",
    ...ONBOARDING_STEP_COPY["dashboard-go-leaderboard"],
    chapterId: "dashboard",
    route: AppRoutes.STUDENT.DASHBOARD,
    targetSelector: '[data-tour="student-nav-leaderboard"]',
    preferredSide: "left",
    allowTargetClick: true,
    autoAdvanceOnNavigateTo: AppRoutes.STUDENT.LEADERBOARD,
  },

  // 5. BẢNG XẾP HẠNG (/student/leaderboard)
  {
    id: "leaderboard-period",
    ...ONBOARDING_STEP_COPY["leaderboard-period"],
    chapterId: "leaderboard",
    route: AppRoutes.STUDENT.LEADERBOARD,
    targetSelector: '[data-tour="leaderboard-period-tabs"]',
    preferredSide: "bottom",
  },
  {
    id: "leaderboard-boards",
    ...ONBOARDING_STEP_COPY["leaderboard-boards"],
    chapterId: "leaderboard",
    route: AppRoutes.STUDENT.LEADERBOARD,
    targetSelector: '[data-tour="leaderboard-board-tabs"]',
    preferredSide: "bottom",
  },
  {
    id: "leaderboard-rule",
    ...ONBOARDING_STEP_COPY["leaderboard-rule"],
    chapterId: "leaderboard",
    route: AppRoutes.STUDENT.LEADERBOARD,
    targetSelector: '[data-tour="leaderboard-rule-btn"]',
    preferredSide: "bottom",
  },

  // ĐI TỪ MENU -> CỬA HÀNG THÚ CƯNG
  {
    id: "nav-open-menu-for-shop",
    ...ONBOARDING_STEP_COPY["nav-open-menu-for-shop"],
    chapterId: "pet_shop",
    route: "*",
    targetSelector: '[data-tour="mobile-menu-toggle"]',
    preferredSide: "bottom",
    viewportScope: "mobile_only",
    allowTargetClick: true,
    autoAdvanceOnTargetClick: true,
  },
  {
    id: "nav-click-mobile-pet-shop",
    ...ONBOARDING_STEP_COPY["nav-click-mobile-pet-shop"],
    chapterId: "pet_shop",
    route: "*",
    targetSelector: '[data-tour="mobile-nav-link-pet-shop"]',
    preferredSide: "bottom",
    viewportScope: "mobile_only",
    allowTargetClick: true,
    autoAdvanceOnNavigateTo: AppRoutes.STUDENT.PET_SHOP,
  },
  {
    id: "nav-click-desktop-pet-shop",
    ...ONBOARDING_STEP_COPY["nav-click-desktop-pet-shop"],
    chapterId: "pet_shop",
    route: "*",
    targetSelector: '[data-tour="nav-link-pet-shop"]',
    preferredSide: "bottom",
    viewportScope: "desktop_only",
    allowTargetClick: true,
    autoAdvanceOnNavigateTo: AppRoutes.STUDENT.PET_SHOP,
  },

  // 6. CỬA HÀNG THÚ CƯNG (/student/pet-shop)
  {
    id: "pet-shop-tabs",
    ...ONBOARDING_STEP_COPY["pet-shop-tabs"],
    chapterId: "pet_shop",
    route: AppRoutes.STUDENT.PET_SHOP,
    targetSelector: '[data-tour="pet-shop-tabs"]',
    preferredSide: "bottom",
  },
  {
    id: "pet-shop-grid",
    ...ONBOARDING_STEP_COPY["pet-shop-grid"],
    chapterId: "pet_shop",
    route: AppRoutes.STUDENT.PET_SHOP,
    targetSelector: '[data-tour="pet-shop-grid"]',
    preferredSide: "top",
  },

  // ĐI TỪ MENU -> TÚI ĐỒ
  {
    id: "nav-open-menu-for-pets",
    ...ONBOARDING_STEP_COPY["nav-open-menu-for-pets"],
    chapterId: "pets",
    route: "*",
    targetSelector: '[data-tour="mobile-menu-toggle"]',
    preferredSide: "bottom",
    viewportScope: "mobile_only",
    allowTargetClick: true,
    autoAdvanceOnTargetClick: true,
  },
  {
    id: "nav-click-mobile-pets",
    ...ONBOARDING_STEP_COPY["nav-click-mobile-pets"],
    chapterId: "pets",
    route: "*",
    targetSelector: '[data-tour="mobile-nav-link-pets"]',
    preferredSide: "bottom",
    viewportScope: "mobile_only",
    allowTargetClick: true,
    autoAdvanceOnNavigateTo: AppRoutes.STUDENT.PETS,
  },
  {
    id: "nav-click-desktop-pets",
    ...ONBOARDING_STEP_COPY["nav-click-desktop-pets"],
    chapterId: "pets",
    route: "*",
    targetSelector: '[data-tour="nav-link-pets"]',
    preferredSide: "bottom",
    viewportScope: "desktop_only",
    allowTargetClick: true,
    autoAdvanceOnNavigateTo: AppRoutes.STUDENT.PETS,
  },

  // 7. TÚI ĐỒ (/student/pets)
  {
    id: "pet-bag-tabs",
    ...ONBOARDING_STEP_COPY["pet-bag-tabs"],
    chapterId: "pets",
    route: AppRoutes.STUDENT.PETS,
    targetSelector: '[data-tour="pet-bag-tabs"]',
    preferredSide: "bottom",
  },
  {
    id: "pet-bag-content",
    ...ONBOARDING_STEP_COPY["pet-bag-content"],
    chapterId: "pets",
    route: AppRoutes.STUDENT.PETS,
    targetSelector: '[data-tour="pet-bag-content"]',
    preferredSide: "top",
  },
];

export const ONBOARDING_CHAPTERS: readonly OnboardingChapterConfig[] = [
  {
    id: "dashboard",
    ...ONBOARDING_CHAPTER_COPY.dashboard,
    route: AppRoutes.STUDENT.DASHBOARD,
    firstStepId: "dashboard-piggy",
    stepCount: 3,
  },
  {
    id: "missions",
    ...ONBOARDING_CHAPTER_COPY.missions,
    route: AppRoutes.STUDENT.MISSIONS,
    firstStepId: "missions-tabs",
    stepCount: 3,
  },
  {
    id: "wheel",
    ...ONBOARDING_CHAPTER_COPY.wheel,
    route: AppRoutes.STUDENT.WHEEL,
    firstStepId: "wheel-balance",
    stepCount: 4,
  },
  {
    id: "rewards",
    ...ONBOARDING_CHAPTER_COPY.rewards,
    route: AppRoutes.STUDENT.REWARDS,
    firstStepId: "rewards-banner",
    stepCount: 4,
  },
  {
    id: "leaderboard",
    ...ONBOARDING_CHAPTER_COPY.leaderboard,
    route: AppRoutes.STUDENT.LEADERBOARD,
    firstStepId: "leaderboard-period",
    stepCount: 3,
  },
  {
    id: "pet_shop",
    ...ONBOARDING_CHAPTER_COPY.pet_shop,
    route: AppRoutes.STUDENT.PET_SHOP,
    firstStepId: "pet-shop-tabs",
    stepCount: 2,
  },
  {
    id: "pets",
    ...ONBOARDING_CHAPTER_COPY.pets,
    route: AppRoutes.STUDENT.PETS,
    firstStepId: "pet-bag-tabs",
    stepCount: 2,
  },
];
