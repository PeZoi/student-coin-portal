import { AppRoutes } from "@/constants";
import { StudentPetShopInitialData } from "@/features/student/pet-shop/types";
import { ApiResponse } from "@/types/api";
import {
  FeedPetApiResult,
  StarterGachaResult,
  StudentPetBagInitialData,
} from "../types";

async function parseStudentApi<T>(res: Response): Promise<T> {
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success) {
    throw new Error(json.error || "Mạng đang hơi trục trặc, con thử lại nhé.");
  }
  return json.data as T;
}

export interface BuyPetResponse {
  order_id: string;
  student_pet_id: string;
  pet_id: string;
  pet_name: string;
  is_active: boolean;
  price_coins: number;
  current_coins: number;
}

export interface BuyFoodResponse {
  order_id: string;
  food_id: string;
  food_name: string;
  quantity_bought: number;
  bag_quantity: number;
  total_coins: number;
  current_coins: number;
}

export interface DeployPetResponse {
  student_pet_id: string;
  pet_id: string;
  pet_name: string;
  is_active: boolean;
}

export const studentPetService = {
  async getShop(): Promise<StudentPetShopInitialData> {
    const res = await fetch(AppRoutes.API.STUDENT.PET_SHOP, {
      cache: "no-store",
    });
    return parseStudentApi<StudentPetShopInitialData>(res);
  },

  async getBag(): Promise<StudentPetBagInitialData> {
    const res = await fetch(AppRoutes.API.STUDENT.PET_BAG, {
      cache: "no-store",
    });
    return parseStudentApi<StudentPetBagInitialData>(res);
  },

  async buyPet(petId: string): Promise<BuyPetResponse> {
    const res = await fetch(AppRoutes.API.STUDENT.PET_BUY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ petId }),
    });
    return parseStudentApi<BuyPetResponse>(res);
  },

  async buyFood(foodId: string, quantity: number = 1): Promise<BuyFoodResponse> {
    const res = await fetch(AppRoutes.API.STUDENT.PET_BUY_FOOD, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ foodId, quantity }),
    });
    return parseStudentApi<BuyFoodResponse>(res);
  },

  async deployPet(petId: string): Promise<DeployPetResponse> {
    const res = await fetch(AppRoutes.API.STUDENT.PET_DEPLOY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ petId }),
    });
    return parseStudentApi<DeployPetResponse>(res);
  },

  async feedPet(petId: string, foodId: string): Promise<FeedPetApiResult> {
    const res = await fetch(AppRoutes.API.STUDENT.PET_FEED, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ petId, foodId }),
    });
    return parseStudentApi<FeedPetApiResult>(res);
  },

  async claimStarterGacha(): Promise<StarterGachaResult> {
    const res = await fetch(AppRoutes.API.STUDENT.PET_CLAIM_STARTER, {
      method: "POST",
    });
    return parseStudentApi<StarterGachaResult>(res);
  },

  async acknowledgeEvolution(studentPetId: string): Promise<void> {
    const res = await fetch(AppRoutes.API.STUDENT.PET_ACK_EVOLUTION, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentPetId }),
    });
    await parseStudentApi<unknown>(res);
  },
};
