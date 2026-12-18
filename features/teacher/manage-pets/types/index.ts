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
export type PetEvolutionCount = 2 | 3;
export type PetPurchaseItemType = PetOrderItemTypeValue;

export type PetManagementTab =
  | "pets"
  | "foods"
  | "level_config"
  | "purchase_history";

export interface PetEvolutionStage {
  spriteId: number;
  name: string;
  stage: 1 | 2 | 3;
}

export interface PetPurchaseHistoryItem {
  id: string;
  studentId: string;
  studentName: string;
  studentPhone?: string;
  studentAvatar?: string;
  className: string;
  itemType: PetPurchaseItemType;
  itemId: string;
  itemName: string;
  itemFilename?: string;
  itemSpriteId?: number;
  quantity: number;
  totalCoins: number;
  purchasedAt: string;
}

export interface ManagedPetItem {
  id: string;
  code: string;
  spriteId: number;
  name: string;
  priceCoins: number;
  evolutionStages: PetEvolutionCount;
  evolutions: PetEvolutionStage[];
  isActive: boolean;
  element: PetElement;
  ownersCount: number;
  totalRevenueCoins: number;
}

export type ManagedPetFormInput = {
  spriteId: number;
  name: string;
  priceCoins: number;
  evolutionStages: PetEvolutionCount;
  evolutions: PetEvolutionStage[];
  isActive: boolean;
  element?: PetElement;
};

export interface ManagedFoodItem {
  id: string;
  code: string;
  name: string;
  filename: string;
  size: FoodSize;
  sizeLabel: string;
  expGain: number;
  priceCoins: number;
  description: string;
  colorTheme: FoodColorTheme;
  isActive: boolean;
  salesCount: number;
  totalRevenueCoins: number;
}

export type ManagedFoodFormInput = {
  name: string;
  filename: string;
  size: FoodSize;
  sizeLabel: string;
  expGain: number;
  priceCoins: number;
  description: string;
  colorTheme: FoodColorTheme;
  isActive: boolean;
};

export interface LevelStageConfig {
  level: number;
  title: string;
  requiredExp: number;
  requiredCoins: number;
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
  avgPetPrice: number;
  avgFoodExp: number;
}

export interface PetOrderClassOption {
  id: string;
  className: string;
}

export interface PetOrdersPaginatedResponse {
  items: PetPurchaseHistoryItem[];
  totalItems: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

export interface PetManagementInitialData {
  pets: ManagedPetItem[];
  foods: ManagedFoodItem[];
  stats: PetManagementStats;
  levelConfigData: PetLevelConfigPayload;
  initialOrders: PetOrdersPaginatedResponse;
  classes: PetOrderClassOption[];
}
