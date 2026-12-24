import {
  FoodColorThemeValue,
  FoodSizeValue,
  PetElementValue,
  PetOrderItemTypeValue,
} from "@/constants";
import { PetSettingConfig } from "@/types/systemConfig";

export type PetElement = PetElementValue;
export type FoodSize = FoodSizeValue;
export type FoodColorTheme = FoodColorThemeValue;
export type PetEvolutionCount = 1 | 2 | 3;
export type PetPurchaseItemType = PetOrderItemTypeValue;
export type PetDeleteMode = "SOFT_DELETED" | "HARD_DELETED";

export interface DeletePetItemResponse {
  id: string;
  mode: PetDeleteMode;
}

export type PetManagementTab =
  | "pets"
  | "foods"
  | "level_config"
  | "purchase_history";

export interface PetEvolutionStage {
  spriteId: number;
  spriteTier?: number;
  name: string;
  stage: 1 | 2 | 3;
}

export interface PetPurchaseHistoryItem {
  id: string;
  studentName: string;
  studentPhone?: string;
  studentAvatar?: string;
  className: string;
  itemType: PetPurchaseItemType;
  itemName: string;
  itemFilename?: string;
  itemSpriteId?: number;
  quantity: number;
  totalCoins: number;
  purchasedAt: string;
}

export interface ManagedPetItem {
  id: string;
  spriteId: number;
  spriteTier?: number;
  name: string;
  priceCoins: number;
  evolutionStages: PetEvolutionCount;
  evolutions: PetEvolutionStage[];
  isActive: boolean;
  element: PetElement;
  ownersCount: number;
}

export type ManagedPetFormInput = {
  name: string;
  element: PetElement;
  priceCoins: number;
  evolutionStages: PetEvolutionCount;
  evolutions: PetEvolutionStage[];
  isActive: boolean;
};

export interface ManagedFoodItem {
  id: string;
  name: string;
  filename: string;
  size: FoodSize;
  expGain: number;
  priceCoins: number;
  description: string;
  colorTheme: FoodColorTheme;
  isActive: boolean;
  salesCount: number;
}

export type ManagedFoodFormInput = {
  name: string;
  filename: string;
  size: FoodSize;
  expGain: number;
  priceCoins: number;
  description: string;
  colorTheme: FoodColorTheme;
  isActive: boolean;
};

export interface LevelStageConfig {
  level: number;
  requiredExp: number;
  requiredCoins: number;
}

export interface PetLevelSystemRule {
  label: string;
  stages: LevelStageConfig[];
}

export interface PetLevelSystemConfig {
  twoLevel: PetLevelSystemRule;
  threeLevel: PetLevelSystemRule;
}

export interface PetLevelConfigPayload {
  levelConfig: PetLevelSystemConfig;
  petSetting: PetSettingConfig;
}

export interface LevelConfigErrors {
  twoLevel?: string;
  threeLevel?: string;
  ratio?: string;
}

export interface PetManagementStats {
  totalPets: number;
  activePets: number;
  totalPetPurchases: number;
  totalPetRevenueCoins: number;
  totalFoods: number;
  activeFoods: number;
  totalFoodPurchases: number;
  totalFoodRevenueCoins: number;
  twoLevelPets: number;
  threeLevelPets: number;
  totalOrders: number;
}

export interface PetOrderClassOption {
  id: string;
  className: string;
}

export interface PetOrdersPaginatedResponse {
  items: PetPurchaseHistoryItem[];
  totalItems: number;
  totalCoinsSpent: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

export interface PetManagementInitialData {
  pets: ManagedPetItem[];
  foods: ManagedFoodItem[];
  stats: PetManagementStats;
  levelConfigData: PetLevelConfigPayload;
  classes: PetOrderClassOption[];
}
