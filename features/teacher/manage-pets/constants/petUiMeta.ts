import { CircleDot, Droplets, Flame, Leaf, Swords, Zap } from "lucide-react";
import { FOOD_SIZE_LABELS } from "@/constants";
import { FoodColorTheme, FoodSize, PetElement } from "../types";

/**
 * Style badge & icon Pokémon Type đặc trưng cho từng hệ thú cưng
 */
export const POKEMON_TYPE_BADGE_META: Record<
  PetElement,
  {
    shortLabel: string;
    icon: typeof Droplets;
    activeClass: string;
    inactiveClass: string;
  }
> = {
  water: {
    shortLabel: "Nước",
    icon: Droplets,
    activeClass:
      "bg-linear-to-r from-[#38BDF8] to-[#2563EB] text-white border-[#1D4ED8] shadow-sm shadow-sky-200 ring-2 ring-sky-400/25",
    inactiveClass:
      "bg-sky-50/80 text-sky-700 border-sky-200/90 hover:bg-sky-100/80 hover:border-sky-300",
  },
  fire: {
    shortLabel: "Lửa",
    icon: Flame,
    activeClass:
      "bg-linear-to-r from-[#FB923C] to-[#EA580C] text-white border-[#C2410C] shadow-sm shadow-orange-200 ring-2 ring-orange-400/25",
    inactiveClass:
      "bg-orange-50/80 text-orange-700 border-orange-200/90 hover:bg-orange-100/80 hover:border-orange-300",
  },
  grass: {
    shortLabel: "Cỏ",
    icon: Leaf,
    activeClass:
      "bg-linear-to-r from-[#4ADE80] to-[#16A34A] text-white border-[#15803D] shadow-sm shadow-emerald-200 ring-2 ring-emerald-400/25",
    inactiveClass:
      "bg-emerald-50/80 text-emerald-700 border-emerald-200/90 hover:bg-emerald-100/80 hover:border-emerald-300",
  },
  electric: {
    shortLabel: "Điện",
    icon: Zap,
    activeClass:
      "bg-linear-to-r from-[#FACC15] to-[#EAB308] text-[#451A03] border-[#CA8A04] shadow-sm shadow-amber-200 ring-2 ring-yellow-400/35",
    inactiveClass:
      "bg-amber-50/85 text-amber-700 border-amber-200/90 hover:bg-amber-100/80 hover:border-amber-300",
  },
  fighting: {
    shortLabel: "Giác Đấu",
    icon: Swords,
    activeClass:
      "bg-linear-to-r from-[#FB7185] to-[#E11D48] text-white border-[#BE123C] shadow-sm shadow-rose-200 ring-2 ring-rose-400/25",
    inactiveClass:
      "bg-rose-50/80 text-rose-700 border-rose-200/90 hover:bg-rose-100/80 hover:border-rose-300",
  },
  normal: {
    shortLabel: "Thường",
    icon: CircleDot,
    activeClass:
      "bg-linear-to-r from-[#94A3B8] to-[#64748B] text-white border-[#475569] shadow-sm shadow-slate-200 ring-2 ring-slate-400/25",
    inactiveClass:
      "bg-slate-100/85 text-slate-600 border-slate-200/90 hover:bg-slate-200/70 hover:border-slate-300",
  },
};

/**
 * Tông màu nền sân khấu & vòng sáng phát sáng đặc trưng của từng hệ thú cưng
 */
export const PET_THEME_STYLES: Record<
  PetElement,
  {
    stageBg: string;
    ringColor: string;
  }
> = {
  grass: {
    stageBg: "from-emerald-50 via-teal-50/70 to-white",
    ringColor: "bg-emerald-200/45",
  },
  fire: {
    stageBg: "from-orange-50 via-amber-50/70 to-white",
    ringColor: "bg-orange-200/45",
  },
  water: {
    stageBg: "from-sky-50 via-blue-50/70 to-white",
    ringColor: "bg-sky-200/50",
  },
  electric: {
    stageBg: "from-amber-50 via-yellow-50/70 to-white",
    ringColor: "bg-amber-200/50",
  },
  fighting: {
    stageBg: "from-indigo-50 via-violet-50/70 to-white",
    ringColor: "bg-indigo-200/45",
  },
  normal: {
    stageBg: "from-stone-100 via-amber-50/50 to-white",
    ringColor: "bg-stone-200/55",
  },
};

export const FOOD_SIZE_META: Record<
  FoodSize,
  {
    label: string;
    badgeClass: string;
  }
> = {
  small: {
    label: FOOD_SIZE_LABELS.small,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  medium: {
    label: FOOD_SIZE_LABELS.medium,
    badgeClass: "bg-[#EAF2FF] text-[#0A62D6] border-[#CFE1FB]",
  },
  large: {
    label: FOOD_SIZE_LABELS.large,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  special: {
    label: FOOD_SIZE_LABELS.special,
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
};

export const FOOD_COLOR_THEME_META: Record<
  FoodColorTheme,
  {
    label: string;
    stageBg: string;
    avatarBg: string;
    avatarBorder: string;
    swatchClass: string;
  }
> = {
  sky: {
    label: "Xanh trời",
    stageBg: "from-sky-50/80 to-white",
    avatarBg: "bg-sky-100/80",
    avatarBorder: "border-sky-200",
    swatchClass: "bg-sky-500",
  },
  amber: {
    label: "Vàng ấm",
    stageBg: "from-amber-50/80 to-white",
    avatarBg: "bg-amber-100/80",
    avatarBorder: "border-amber-200",
    swatchClass: "bg-amber-500",
  },
  emerald: {
    label: "Xanh ngọc",
    stageBg: "from-emerald-50/80 to-white",
    avatarBg: "bg-emerald-100/80",
    avatarBorder: "border-emerald-200",
    swatchClass: "bg-emerald-600",
  },
  purple: {
    label: "Tím huyền bí",
    stageBg: "from-purple-50/80 to-white",
    avatarBg: "bg-purple-100/80",
    avatarBorder: "border-purple-200",
    swatchClass: "bg-purple-600",
  },
  rose: {
    label: "Hồng dâu",
    stageBg: "from-rose-50/80 to-white",
    avatarBg: "bg-rose-100/80",
    avatarBorder: "border-rose-200",
    swatchClass: "bg-rose-500",
  },
};

/**
 * Danh sách file sprite thực phẩm Dream World gợi ý khi thêm/chỉnh sửa
 */
export const FOOD_FILENAME_SUGGESTIONS = [
  { filename: "oran-berry.png", label: "Quả Mọng Oran" },
  { filename: "fresh-water.png", label: "Nước Suối Tinh Khiết" },
  { filename: "sweet-heart.png", label: "Sô-cô-la Trái Tim" },
  { filename: "sitrus-berry.png", label: "Quả Vàng Sitrus" },
  { filename: "soda-pop.png", label: "Nước Giải Khát Soda" },
  { filename: "lava-cookie.png", label: "Bánh Quy Dung Nham" },
  { filename: "casteliacone.png", label: "Kem Ốc Quế Castelia" },
  { filename: "moomoo-milk.png", label: "Sữa Tươi Moomoo" },
  { filename: "old-gateau.png", label: "Bánh Gateau Hoàng Gia" },
  { filename: "honey.png", label: "Mật Ong Rừng" },
  { filename: "rare-candy.png", label: "Kẹo Thần Kỳ" },
] as const;
