import {
  PetEvolutionStage,
  PetFoodItem,
  PetShopItem,
} from "@/features/student/pet-shop/types";

export type PetBagTab = "pets" | "foods";

export interface StudentOwnedPetDto {
  studentPetId: string;
  petId: string;
  currentStage: 1 | 2 | 3;
  lastSeenStage: 1 | 2 | 3;
  totalExp: number;
  isActive: boolean;
  acquiredAt: string;
  pet: PetShopItem;
}

export interface StudentBagFoodDto {
  food: PetFoodItem;
  quantity: number;
}

export type ResolvedInventoryFood = StudentBagFoodDto;

export interface LevelThresholdDto {
  evolutionStages: 1 | 2 | 3;
  level: 1 | 2 | 3;
  title: string;
  requiredExp: number;
}

export interface StudentPetBagInitialData {
  ownedPets: StudentOwnedPetDto[];
  foods: StudentBagFoodDto[];
  levelConfigs: LevelThresholdDto[];
  coinToExpRatio: number;
}

export interface ResolvedOwnedPet {
  studentPetId: string;
  pet: PetShopItem;
  currentStage: 1 | 2 | 3;
  totalExp: number;
  isActive: boolean;
  currentEvolution: PetEvolutionStage;
  currentStageExp: number;
  expNeededForNextStage: number | null;
  expRemainingToNextStage: number;
  expPercent: number;
  isMaxStage: boolean;
}

export interface FeedFeedbackState {
  id: number;
  petId: string;
  expGained: number;
  evolved: boolean;
  newStage: 1 | 2 | 3;
  newName: string;
}

export interface FeedPetApiResult {
  student_pet_id: string;
  pet_id: string;
  food_id: string;
  exp_gained: number;
  total_exp: number;
  evolved: boolean;
  previous_stage: 1 | 2 | 3;
  new_stage: 1 | 2 | 3;
  previous_name: string;
  new_name: string;
  is_max_stage: boolean;
  remaining_food_qty: number;
}

export interface UnseenEvolutionItem {
  studentPetId: string;
  petId: string;
  previousStage: 1 | 2 | 3;
  currentStage: 1 | 2 | 3;
  previousName: string;
  previousSpriteId: number;
  newName: string;
  newSpriteId: number;
}

export interface StarterGachaResult {
  student_pet_id: string;
  is_active: boolean;
  pet: {
    id: string;
    code: string;
    name: string;
    element: string;
    evolution_stages: 2 | 3;
    evolutions: {
      stage: 1 | 2 | 3;
      name: string;
      sprite_id: number;
    }[];
  };
}

export interface StudentPetOverlayEvents {
  hasCompletedOnboarding: boolean;
  shouldShowStarterGacha: boolean;
  unseenEvolutions: UnseenEvolutionItem[];
}
