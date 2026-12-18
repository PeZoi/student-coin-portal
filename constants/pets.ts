/**
 * ==============================================================================
 * PET SYSTEM CONSTANTS
 * - Tập trung toàn bộ URL hình ảnh, Enum & cấu hình mặc định của hệ thống Thú cưng.
 * - Sau này nếu tải sprite về thư mục public local, chỉ cần cập nhật 2 hằng số Base URL dưới đây.
 * ==============================================================================
 */

export const PET_SPRITE_CDN_BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-ix/scarlet-violet";

export const PET_STATIC_SPRITE_CDN_BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home";

export const ITEM_SPRITE_CDN_BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dream-world";

export function getPetSpriteUrl(spriteId: number): string {
  return `${PET_SPRITE_CDN_BASE}/${spriteId}.webp`;
}

export function getPetStaticSpriteUrl(spriteId: number): string {
  return `${PET_STATIC_SPRITE_CDN_BASE}/${spriteId}.png`;
}

export function getItemSpriteUrl(filename: string): string {
  return `${ITEM_SPRITE_CDN_BASE}/${filename}`;
}

export const PetElementEnum = {
  GRASS: "grass",
  FIRE: "fire",
  WATER: "water",
  ELECTRIC: "electric",
  NORMAL: "normal",
  FIGHTING: "fighting",
} as const;

export type PetElementValue =
  (typeof PetElementEnum)[keyof typeof PetElementEnum];

export const FoodSizeEnum = {
  SMALL: "small",
  MEDIUM: "medium",
  LARGE: "large",
  SPECIAL: "special",
} as const;

export type FoodSizeValue = (typeof FoodSizeEnum)[keyof typeof FoodSizeEnum];

export const FoodColorThemeEnum = {
  SKY: "sky",
  AMBER: "amber",
  EMERALD: "emerald",
  PURPLE: "purple",
  ROSE: "rose",
} as const;

export type FoodColorThemeValue =
  (typeof FoodColorThemeEnum)[keyof typeof FoodColorThemeEnum];

export const PetExpSourceEnum = {
  MISSION_REWARD: "MISSION_REWARD",
  SPEAKING_REWARD: "SPEAKING_REWARD",
  FOOD_FEED: "FOOD_FEED",
  ADMIN_ADJUST: "ADMIN_ADJUST",
} as const;

export type PetExpSourceValue =
  (typeof PetExpSourceEnum)[keyof typeof PetExpSourceEnum];

export const PetOrderItemTypeEnum = {
  PET: "pet",
  FOOD: "food",
} as const;

export type PetOrderItemTypeValue =
  (typeof PetOrderItemTypeEnum)[keyof typeof PetOrderItemTypeEnum];

export const DEFAULT_PET_SETTING = {
  coin_to_exp_ratio: 0.5,
  enable_starter_pet_gacha: true,
} as const;

export const DEFAULT_PET_SPRITE_ID = 25;
export const DEFAULT_NEW_ITEM_SORT_ORDER = 100;
export const DEFAULT_FOOD_DESCRIPTION =
  "Thực phẩm bổ dưỡng giúp thú cưng mau lớn và nhanh tiến hóa.";

export const DEFAULT_PET_FORM_VALUES = {
  spriteId: DEFAULT_PET_SPRITE_ID,
  element: PetElementEnum.WATER,
  priceCoins: 300,
  evolutionStages: 2 as 2 | 3,
  isActive: true as boolean,
} as const;

export const DEFAULT_FOOD_FORM_VALUES = {
  filename: "oran-berry.png",
  size: FoodSizeEnum.SMALL,
  colorTheme: FoodColorThemeEnum.AMBER,
  priceCoins: 40,
  expGain: 60,
  isActive: true as boolean,
} as const;

/**
 * Nhãn kích cỡ thực phẩm dùng chung toàn dự án (SSOT cho Teacher & Student)
 */
export const FOOD_SIZE_LABELS: Record<FoodSizeValue, string> = {
  small: "Nhỏ",
  medium: "Vừa",
  large: "Lớn",
  special: "Đặc biệt",
};

/**
 * Metadata Hệ nguyên tố của thú cưng dùng chung cho Selector & Badge
 */
export const PET_ELEMENT_OPTIONS: ReadonlyArray<{
  value: PetElementValue;
  label: string;
  dotClass: string;
  badgeClass: string;
}> = [
  {
    value: PetElementEnum.WATER,
    label: "Hệ Nước",
    dotClass: "bg-sky-500",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    value: PetElementEnum.FIRE,
    label: "Hệ Lửa",
    dotClass: "bg-orange-500",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
  },
  {
    value: PetElementEnum.GRASS,
    label: "Hệ Cỏ",
    dotClass: "bg-emerald-500",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    value: PetElementEnum.ELECTRIC,
    label: "Hệ Điện",
    dotClass: "bg-amber-400",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    value: PetElementEnum.FIGHTING,
    label: "Hệ Giác Đấu",
    dotClass: "bg-indigo-500",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    value: PetElementEnum.NORMAL,
    label: "Hệ Thường",
    dotClass: "bg-stone-500",
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
  },
];
