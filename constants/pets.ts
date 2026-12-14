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
