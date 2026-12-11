import { AppRoutes } from "@/constants";
import {
  NotificationCategory,
  NotificationFilterTab,
  NotificationIconKind,
} from "../types";

export const NOTIFICATION_CATEGORY_TABS: {
  id: NotificationFilterTab;
  label: string;
}[] = [
  { id: "all", label: "Tất cả" },
  { id: "unread", label: "Chưa đọc" },
  { id: "homework", label: "Bài tập" },
  { id: "reward", label: "Thưởng & Quà" },
  { id: "pet", label: "Thú cưng" },
];

export interface NotificationVisualMeta {
  category: NotificationCategory;
  badgeLabel: string;
  iconKind: NotificationIconKind;
  iconBgClass: string;
  badgeClass: string;
  ctaLabel: string;
  ctaHref: string;
}

const META_BY_TYPE: Record<string, NotificationVisualMeta> = {
  homework_approved: {
    category: "homework",
    badgeLabel: "Bài tập được duyệt",
    iconKind: "check",
    iconBgClass: "bg-emerald-50 text-emerald-600 border-emerald-200",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    ctaLabel: "Xem bài tập",
    ctaHref: AppRoutes.STUDENT.MISSIONS,
  },
  homework_rejected: {
    category: "homework",
    badgeLabel: "Cần làm lại",
    iconKind: "alert",
    iconBgClass: "bg-amber-50 text-amber-600 border-amber-200",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    ctaLabel: "Nộp lại bài",
    ctaHref: AppRoutes.STUDENT.MISSIONS,
  },
  exchange_fulfilled: {
    category: "reward",
    badgeLabel: "Đổi quà thành công",
    iconKind: "gift",
    iconBgClass: "bg-sky-50 text-sky-600 border-sky-200",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    ctaLabel: "Xem Đổi quà",
    ctaHref: AppRoutes.STUDENT.REWARDS,
  },
  exchange_rejected: {
    category: "reward",
    badgeLabel: "Hoàn xu đổi quà",
    iconKind: "alert",
    iconBgClass: "bg-rose-50 text-rose-600 border-rose-200",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    ctaLabel: "Kiểm tra lại",
    ctaHref: AppRoutes.STUDENT.REWARDS,
  },
  pet_starter_gift: {
    category: "pet",
    badgeLabel: "Quà thú cưng mới",
    iconKind: "gift",
    iconBgClass: "bg-amber-50 text-amber-600 border-amber-200",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    ctaLabel: "Xem Túi thú cưng",
    ctaHref: AppRoutes.STUDENT.PETS,
  },
  pet_evolved: {
    category: "pet",
    badgeLabel: "Tiến hóa cấp mới",
    iconKind: "sparkles",
    iconBgClass: "bg-purple-50 text-purple-600 border-purple-200",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
    ctaLabel: "Ngắm thú cưng",
    ctaHref: AppRoutes.STUDENT.PETS,
  },
  mission_assigned: {
    category: "homework",
    badgeLabel: "Bài tập mới",
    iconKind: "book",
    iconBgClass: "bg-sky-50 text-sky-600 border-sky-200",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    ctaLabel: "Làm bài ngay",
    ctaHref: AppRoutes.STUDENT.MISSIONS,
  },
  coin_rewarded: {
    category: "reward",
    badgeLabel: "Thưởng xu",
    iconKind: "coins",
    iconBgClass: "bg-amber-50 text-amber-600 border-amber-200",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    ctaLabel: "Xem Heo Đất",
    ctaHref: AppRoutes.STUDENT.DASHBOARD,
  },
  coin_deducted: {
    category: "reward",
    badgeLabel: "Điều chỉnh xu",
    iconKind: "alert",
    iconBgClass: "bg-rose-50 text-rose-600 border-rose-200",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    ctaLabel: "Về trang chủ",
    ctaHref: AppRoutes.STUDENT.DASHBOARD,
  },
  free_spin_granted: {
    category: "reward",
    badgeLabel: "Tặng lượt quay",
    iconKind: "disc",
    iconBgClass: "bg-orange-50 text-orange-600 border-orange-200",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
    ctaLabel: "Quay thưởng ngay",
    ctaHref: AppRoutes.STUDENT.WHEEL,
  },
  leaderboard_rewarded: {
    category: "reward",
    badgeLabel: "Vinh danh BXH",
    iconKind: "trophy",
    iconBgClass: "bg-amber-50 text-amber-600 border-amber-200",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    ctaLabel: "Xem bảng vàng",
    ctaHref: AppRoutes.STUDENT.LEADERBOARD,
  },
};

const DEFAULT_NOTIFICATION_META: NotificationVisualMeta = {
  category: "system",
  badgeLabel: "Thông báo hệ thống",
  iconKind: "bell",
  iconBgClass: "bg-sky-50 text-sky-600 border-sky-200",
  badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  ctaLabel: "Về trang chủ",
  ctaHref: AppRoutes.STUDENT.DASHBOARD,
};

export const STUDENT_NOTIFICATIONS_PAGE_LIMIT = 15;

export function getStudentNotificationTypesByCategory(
  category: Exclude<NotificationCategory, "system">
): string[] {
  return Object.entries(META_BY_TYPE)
    .filter(([, meta]) => meta.category === category)
    .map(([type]) => type);
}

export function getNotificationMeta(type: string): NotificationVisualMeta {
  return META_BY_TYPE[type] ?? DEFAULT_NOTIFICATION_META;
}
