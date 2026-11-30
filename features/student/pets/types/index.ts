import {
  PetEvolutionStage,
  PetFoodItem,
  PetShopItem,
} from "@/features/student/pet-shop/types";
import { OwnedPet } from "@/stores/usePetInventoryStore";

export type PetBagTab = "pets" | "foods";

export interface ResolvedOwnedPet {
  owned: OwnedPet;
  pet: PetShopItem;
  currentEvolution: PetEvolutionStage;
  expToNextStage: number | null;
  expPercent: number;
  isMaxStage: boolean;
  isActive: boolean;
}

export interface ResolvedInventoryFood {
  food: PetFoodItem;
  quantity: number;
}

export interface FeedFeedbackState {
  id: number;
  petId: string;
  expGained: number;
  evolved: boolean;
  newStage: 1 | 2 | 3;
  newName: string;
}
