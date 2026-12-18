import { AppRoutes } from "@/constants";
import { ApiResponse } from "@/types/api";
import {
  DeletePetItemResponse,
  ManagedFoodFormInput,
  ManagedFoodItem,
  ManagedPetFormInput,
  ManagedPetItem,
  PetLevelConfigPayload,
  PetManagementStats,
  PetOrdersPaginatedResponse,
  PetPurchaseItemType,
} from "../types";

async function parseApiJson<T>(res: Response): Promise<T> {
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success) {
    throw new Error(json.error || "Có lỗi xảy ra khi kết nối máy chủ.");
  }
  return json.data as T;
}

export const petManagementService = {
  async getPets(): Promise<ManagedPetItem[]> {
    const res = await fetch(AppRoutes.API.TEACHER.PETS, { cache: "no-store" });
    return parseApiJson<ManagedPetItem[]>(res);
  },

  async createPet(input: ManagedPetFormInput): Promise<ManagedPetItem> {
    const res = await fetch(AppRoutes.API.TEACHER.PETS, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    return parseApiJson<ManagedPetItem>(res);
  },

  async updatePet(
    petId: string,
    patch: Partial<ManagedPetFormInput>
  ): Promise<Partial<ManagedPetItem> & { id: string }> {
    const res = await fetch(AppRoutes.API.TEACHER.PET_DETAIL(petId), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    return parseApiJson<Partial<ManagedPetItem> & { id: string }>(res);
  },

  async deletePet(petId: string): Promise<DeletePetItemResponse> {
    const res = await fetch(AppRoutes.API.TEACHER.PET_DETAIL(petId), {
      method: "DELETE",
    });
    return parseApiJson<DeletePetItemResponse>(res);
  },

  async getFoods(): Promise<ManagedFoodItem[]> {
    const res = await fetch(AppRoutes.API.TEACHER.PET_FOODS, {
      cache: "no-store",
    });
    return parseApiJson<ManagedFoodItem[]>(res);
  },

  async createFood(input: ManagedFoodFormInput): Promise<ManagedFoodItem> {
    const res = await fetch(AppRoutes.API.TEACHER.PET_FOODS, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    return parseApiJson<ManagedFoodItem>(res);
  },

  async updateFood(
    foodId: string,
    patch: Partial<ManagedFoodFormInput>
  ): Promise<Partial<ManagedFoodItem> & { id: string }> {
    const res = await fetch(AppRoutes.API.TEACHER.PET_FOOD_DETAIL(foodId), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    return parseApiJson<Partial<ManagedFoodItem> & { id: string }>(res);
  },

  async deleteFood(foodId: string): Promise<DeletePetItemResponse> {
    const res = await fetch(AppRoutes.API.TEACHER.PET_FOOD_DETAIL(foodId), {
      method: "DELETE",
    });
    return parseApiJson<DeletePetItemResponse>(res);
  },

  async getLevelConfig(): Promise<PetLevelConfigPayload> {
    const res = await fetch(AppRoutes.API.TEACHER.PET_LEVEL_CONFIG, {
      cache: "no-store",
    });
    return parseApiJson<PetLevelConfigPayload>(res);
  },

  async saveLevelConfig(payload: PetLevelConfigPayload): Promise<void> {
    const res = await fetch(AppRoutes.API.TEACHER.PET_LEVEL_CONFIG, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        twoLevel: { stages: payload.levelConfig.twoLevel.stages },
        threeLevel: { stages: payload.levelConfig.threeLevel.stages },
        petSetting: payload.petSetting,
      }),
    });
    await parseApiJson<null>(res);
  },

  async getStats(): Promise<PetManagementStats> {
    const res = await fetch(AppRoutes.API.TEACHER.PET_STATS, {
      cache: "no-store",
    });
    return parseApiJson<PetManagementStats>(res);
  },

  async getOrders(params: {
    page: number;
    pageSize: number;
    itemType: "all" | PetPurchaseItemType;
    classId: string;
    search: string;
  }): Promise<PetOrdersPaginatedResponse> {
    const searchParams = new URLSearchParams({
      page: String(params.page),
      pageSize: String(params.pageSize),
      itemType: params.itemType,
      classId: params.classId,
      search: params.search,
    });
    const res = await fetch(
      `${AppRoutes.API.TEACHER.PET_ORDERS}?${searchParams.toString()}`,
      { cache: "no-store" }
    );
    return parseApiJson<PetOrdersPaginatedResponse>(res);
  },
};
