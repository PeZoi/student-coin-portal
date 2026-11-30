import {
  FoodSize,
  PetElement,
  PetEvolutionCount,
  PetEvolutionStage,
  PetFoodItem,
  PetShopItem,
} from "@/features/student/pet-shop/types";

export type {
  FoodSize,
  PetElement,
  PetEvolutionCount,
  PetEvolutionStage,
  PetFoodItem,
  PetShopItem,
};

export type PetManagementTab =
  | "pets"
  | "foods"
  | "level_config"
  | "purchase_history";

export type PetPurchaseItemType = "pet" | "food";

export interface PetPurchaseHistoryItem {
  id: string;
  studentId: string;
  studentName: string;
  studentAvatar?: string;
  className: string;
  itemType: PetPurchaseItemType;
  itemId: string;
  itemName: string;
  itemFilename?: string; // Tên file sprite Dream World (dành cho thực phẩm)
  itemSpriteId?: number; // Sprite ID Gen IX (dành cho thú cưng Pokémon)
  quantity: number;
  totalCoins: number;
  purchasedAt: string; // ISO datetime string
}

export type FoodColorTheme = PetFoodItem["colorTheme"];

export interface ManagedPetItem {
  id: string;
  spriteId: number;
  name: string;
  priceCoins: number;
  evolutionStages: PetEvolutionCount;
  evolutions: PetEvolutionStage[];
  isActive: boolean;
  defaultOwned?: boolean;
  element?: PetElement;
  /** Số lượng học sinh / người dùng hiện đang sở hữu thú cưng này */
  ownersCount?: number;
}

export type ManagedPetFormInput = Omit<ManagedPetItem, "id" | "defaultOwned">;

export interface ManagedFoodItem extends PetFoodItem {
  isActive: boolean;
}

export type ManagedFoodFormInput = Omit<ManagedFoodItem, "id">;

export interface LevelStageConfig {
  level: number;
  title: string;
  /** Tổng EXP tích lũy tối thiểu để đạt tới cấp độ này (Lv.1 luôn bằng 0) */
  requiredExp: number;
  /** Số xu quy đổi / chi phí xu cần thiết để đạt mốc EXP này */
  requiredCoins?: number;
  /** Xu thưởng khuyến khích khi học sinh nuôi thú đạt mốc cấp độ này (0 = không thưởng) */
  bonusCoinsOnReach: number;
  note: string;
}

export interface PetLevelSystemRule {
  label: string;
  description: string;
  stages: LevelStageConfig[];
}

export interface PetLevelSystemConfig {
  twoLevel: PetLevelSystemRule;
  threeLevel: PetLevelSystemRule;
}

export interface PetManagementStats {
  totalPets: number;
  activePets: number;
  /** Tổng số lượt học sinh đã mua / sở hữu thú cưng */
  totalPetPurchases: number;
  totalFoods: number;
  activeFoods: number;
  /** Tổng số lượt học sinh đã mua thực phẩm */
  totalFoodPurchases: number;
  twoLevelPets: number;
  threeLevelPets: number;
  avgPetPrice: number;
  avgFoodExp: number;
}
