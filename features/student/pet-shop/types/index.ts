import { FoodColorThemeValue, FoodSizeValue, PetElementValue } from "@/constants";

export type PetElement = PetElementValue;
export type FoodSize = FoodSizeValue;
export type FoodColorTheme = FoodColorThemeValue;
export type PetEvolutionCount = 1 | 2 | 3;
export type PetShopTab = "pets" | "foods";

export interface PetEvolutionStage {
  spriteId: number;
  spriteTier?: number;
  name: string;
  stage: 1 | 2 | 3;
}

export interface PetShopItem {
  id: string;
  code: string;
  spriteId: number;
  spriteTier?: number;
  name: string;
  element: PetElement;
  priceCoins: number;
  evolutionStages: PetEvolutionCount;
  evolutions: PetEvolutionStage[];
}

export interface PetFoodItem {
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
}

export interface StudentPetShopInitialData {
  pets: PetShopItem[];
  foods: PetFoodItem[];
  ownedPetIds: string[];
  currentCoins: number;
}
