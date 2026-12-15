import { OnboardingChapterId } from "./tourSteps";

export interface OnboardingChapterTheme {
  cardClass: string;
  iconBoxClass: string;
  titleClass: string;
  badgeClass: string;
  pillClass: string;
  imageSrc?: string;
}

export const ONBOARDING_CHAPTER_THEMES: Record<
  OnboardingChapterId,
  OnboardingChapterTheme
> = {
  dashboard: {
    cardClass:
      "bg-gradient-to-br from-sky-50/90 to-white border-sky-200 hover:border-sky-400 hover:bg-sky-50",
    iconBoxClass: "bg-sky-100 text-sky-600 border border-sky-200/80",
    titleClass: "text-sky-950",
    badgeClass: "bg-sky-100 text-sky-700 border border-sky-200",
    pillClass: "bg-sky-500 text-white",
  },
  missions: {
    cardClass:
      "bg-gradient-to-br from-blue-50/90 to-white border-blue-200 hover:border-blue-400 hover:bg-blue-50",
    iconBoxClass: "bg-blue-100 text-blue-600 border border-blue-200/80",
    titleClass: "text-blue-950",
    badgeClass: "bg-blue-100 text-blue-700 border border-blue-200",
    pillClass: "bg-blue-600 text-white",
    imageSrc: "/navigation/mission.webp",
  },
  wheel: {
    cardClass:
      "bg-gradient-to-br from-orange-50/90 to-white border-orange-200 hover:border-orange-400 hover:bg-orange-50",
    iconBoxClass: "bg-orange-100 text-orange-600 border border-orange-200/80",
    titleClass: "text-orange-950",
    badgeClass: "bg-orange-100 text-orange-700 border border-orange-200",
    pillClass: "bg-orange-500 text-white",
    imageSrc: "/navigation/spinner.webp",
  },
  rewards: {
    cardClass:
      "bg-gradient-to-br from-emerald-50/90 to-white border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50",
    iconBoxClass: "bg-emerald-100 text-emerald-600 border border-emerald-200/80",
    titleClass: "text-emerald-950",
    badgeClass: "bg-emerald-100 text-emerald-700 border border-emerald-200",
    pillClass: "bg-emerald-600 text-white",
    imageSrc: "/navigation/reward.webp",
  },
  leaderboard: {
    cardClass:
      "bg-gradient-to-br from-purple-50/90 to-white border-purple-200 hover:border-purple-400 hover:bg-purple-50",
    iconBoxClass: "bg-purple-100 text-purple-600 border border-purple-200/80",
    titleClass: "text-purple-950",
    badgeClass: "bg-purple-100 text-purple-700 border border-purple-200",
    pillClass: "bg-purple-600 text-white",
    imageSrc: "/navigation/rank.webp",
  },
  pet_shop: {
    cardClass:
      "bg-gradient-to-br from-rose-50/90 to-white border-rose-200 hover:border-rose-400 hover:bg-rose-50",
    iconBoxClass: "bg-rose-100 text-rose-600 border border-rose-200/80",
    titleClass: "text-rose-950",
    badgeClass: "bg-rose-100 text-rose-700 border border-rose-200",
    pillClass: "bg-rose-500 text-white",
  },
  pets: {
    cardClass:
      "bg-gradient-to-br from-teal-50/90 to-white border-teal-200 hover:border-teal-400 hover:bg-teal-50",
    iconBoxClass: "bg-teal-100 text-teal-600 border border-teal-200/80",
    titleClass: "text-teal-950",
    badgeClass: "bg-teal-100 text-teal-700 border border-teal-200",
    pillClass: "bg-teal-600 text-white",
  },
};
