import { create } from "zustand";
import { MOCK_PET_FOOD_ITEMS } from "@/features/student/pet-shop/data/mockFoodData";
import { MOCK_PET_SHOP_ITEMS } from "@/features/student/pet-shop/data/mockPetsData";
import { PetEvolutionCount } from "@/features/student/pet-shop/types";

export interface OwnedPet {
  petId: string;
  stage: 1 | 2 | 3;
  currentExp: number;
}

export interface FeedPetResult {
  success: boolean;
  expGained: number;
  evolved: boolean;
  previousStage: 1 | 2 | 3;
  newStage: 1 | 2 | 3;
  previousName: string;
  newName: string;
  isMaxStage: boolean;
  reason?: string;
}

interface PetInventoryState {
  ownedPets: OwnedPet[];
  foodInventory: Record<string, number>;
  activePetId: string | null;
  addPet: (petId: string) => void;
  addFood: (foodId: string, quantity?: number) => void;
  setActivePet: (petId: string) => void;
  feedPet: (petId: string, foodId: string) => FeedPetResult;
}

/**
 * Lượng EXP cần thiết để tăng từ cấp hiện tại lên cấp tiến hóa kế tiếp
 * - Cấp 1 -> Cấp 2: 1.000 EXP
 * - Cấp 2 -> Cấp 3: 2.500 EXP
 * - Đã đạt cấp tối đa -> null
 */
export function getExpToNextStage(
  currentStage: 1 | 2 | 3,
  maxStages: PetEvolutionCount
): number | null {
  if (currentStage >= maxStages) return null;
  if (currentStage === 1) return 1000;
  if (currentStage === 2) return 2500;
  return null;
}

const INITIAL_OWNED_PETS: OwnedPet[] = [
  // Squirtle Cấp 1 (880/1.000 EXP): chỉ cần thêm 120 EXP để lên Cấp 2 & tiến hóa thành Wartortle
  { petId: "pet-7", stage: 1, currentExp: 880 },
  // Pikachu Cấp 1 (tối đa 2 cấp)
  { petId: "pet-25", stage: 1, currentExp: 350 },
  // Ivysaur Cấp 2 (đã tiến hóa từ Bulbasaur, đang tích lũy lên Cấp 3)
  { petId: "pet-1", stage: 2, currentExp: 900 },
];

const INITIAL_FOOD_INVENTORY: Record<string, number> = {
  "food-oran-berry": 5,
  "food-fresh-water": 3,
  "food-sitrus-berry": 4,
  "food-casteliacone": 2,
  "food-moomoo-milk": 2,
  "food-rare-candy": 1,
};

function createFailedFeedResult(reason: string): FeedPetResult {
  return {
    success: false,
    expGained: 0,
    evolved: false,
    previousStage: 1,
    newStage: 1,
    previousName: "",
    newName: "",
    isMaxStage: false,
    reason,
  };
}

export const usePetInventoryStore = create<PetInventoryState>()((set, get) => ({
  ownedPets: INITIAL_OWNED_PETS,
  foodInventory: INITIAL_FOOD_INVENTORY,
  activePetId: "pet-7",

  addPet: (petId: string) => {
    set((state) => {
      if (state.ownedPets.some((item) => item.petId === petId)) {
        return state;
      }
      return {
        ownedPets: [
          ...state.ownedPets,
          { petId, stage: 1, currentExp: 0 },
        ],
      };
    });
  },

  addFood: (foodId: string, quantity: number = 1) => {
    if (quantity <= 0) return;
    set((state) => ({
      foodInventory: {
        ...state.foodInventory,
        [foodId]: (state.foodInventory[foodId] ?? 0) + quantity,
      },
    }));
  },

  setActivePet: (petId: string) => {
    set((state) => {
      if (!state.ownedPets.some((item) => item.petId === petId)) {
        return state;
      }
      return { activePetId: petId };
    });
  },

  feedPet: (petId: string, foodId: string): FeedPetResult => {
    const { ownedPets, foodInventory } = get();
    const targetPet = ownedPets.find((item) => item.petId === petId);
    if (!targetPet) {
      return createFailedFeedResult("Không tìm thấy thú cưng trong túi đồ.");
    }

    const petDef = MOCK_PET_SHOP_ITEMS.find((p) => p.id === petId);
    const foodDef = MOCK_PET_FOOD_ITEMS.find((f) => f.id === foodId);
    if (!petDef || !foodDef) {
      return createFailedFeedResult("Dữ liệu thú cưng hoặc thực phẩm không hợp lệ.");
    }

    const previousStage = targetPet.stage;
    const previousEvo =
      petDef.evolutions.find((e) => e.stage === previousStage) ??
      petDef.evolutions[0];

    if (previousStage >= petDef.evolutionStages) {
      return createFailedFeedResult(
        `${previousEvo.name} đã đạt cấp tiến hóa tối đa!`
      );
    }

    const currentFoodQty = foodInventory[foodId] ?? 0;
    if (currentFoodQty <= 0) {
      return createFailedFeedResult("Thực phẩm này trong túi đồ đã hết.");
    }

    let nextStage: 1 | 2 | 3 = previousStage;
    let nextExp = targetPet.currentExp + foodDef.expGain;

    while (nextStage < petDef.evolutionStages) {
      const needed = getExpToNextStage(nextStage, petDef.evolutionStages);
      if (needed === null || nextExp < needed) break;
      nextExp -= needed;
      nextStage = (nextStage + 1) as 1 | 2 | 3;
    }

    const isMaxStage = nextStage >= petDef.evolutionStages;
    if (isMaxStage) {
      nextExp = 0;
    }

    const nextEvo =
      petDef.evolutions.find((e) => e.stage === nextStage) ??
      petDef.evolutions[petDef.evolutions.length - 1];

    const updatedFoodQty = currentFoodQty - 1;
    const nextFoodInventory = { ...foodInventory };
    if (updatedFoodQty > 0) {
      nextFoodInventory[foodId] = updatedFoodQty;
    } else {
      delete nextFoodInventory[foodId];
    }

    set({
      ownedPets: ownedPets.map((item) =>
        item.petId === petId
          ? {
              ...item,
              stage: nextStage,
              currentExp: nextExp,
            }
          : item
      ),
      foodInventory: nextFoodInventory,
    });

    return {
      success: true,
      expGained: foodDef.expGain,
      evolved: nextStage > previousStage,
      previousStage,
      newStage: nextStage,
      previousName: previousEvo.name,
      newName: nextEvo.name,
      isMaxStage,
    };
  },
}));
