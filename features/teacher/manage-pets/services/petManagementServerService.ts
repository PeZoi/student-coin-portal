import {
  DEFAULT_PET_SETTING,
  DEFAULT_PET_SPRITE_ID,
  FoodSizeEnum,
  normalizeEvolutionStages,
  normalizeSpriteTier,
  TABLE_PAGINATION_DEFAULTS,
} from "@/constants";
import { supabase } from "@/lib/supabase/db";
import { logServerError } from "@/lib/utils";
import { PetSettingConfig } from "@/types/systemConfig";
import {
  FoodColorTheme,
  FoodSize,
  LevelStageConfig,
  ManagedFoodItem,
  ManagedPetItem,
  PetElement,
  PetEvolutionStage,
  PetLevelConfigPayload,
  PetLevelSystemConfig,
  PetManagementInitialData,
  PetManagementStats,
  PetOrdersPaginatedResponse,
  PetPurchaseItemType
} from "../types";

interface DbPetEvolutionRow {
  stage: number;
  name: string;
  sprite_id: number;
  sprite_tier?: number | null;
}

interface DbPetRow {
  id: string;
  name: string;
  element: string;
  price_coins: number;
  evolution_stages: number;
  is_active: boolean;
  owners_count: number;
  pet_evolutions: DbPetEvolutionRow[] | null;
}

interface DbFoodRow {
  id: string;
  name: string;
  filename: string;
  size: string;
  exp_gain: number;
  price_coins: number;
  description: string;
  color_theme: string;
  is_active: boolean;
  sales_count: number;
}

interface DbLevelConfigRow {
  evolution_stages: number;
  level: number;
  required_exp: number;
  required_coins: number;
}

interface DbStatsRpcRow {
  total_pets?: number;
  active_pets?: number;
  total_pet_purchases?: number;
  total_pet_revenue_coins?: number;
  total_foods?: number;
  active_foods?: number;
  total_food_purchases?: number;
  total_food_revenue_coins?: number;
  two_level_pets?: number;
  three_level_pets?: number;
  total_orders?: number;
}

export function mapDbPetToManagedItem(row: DbPetRow): ManagedPetItem {
  const evolutions: PetEvolutionStage[] = [...(row.pet_evolutions ?? [])]
    .sort((a, b) => a.stage - b.stage)
    .map((evo) => ({
      stage: (evo.stage === 2 || evo.stage === 3 ? evo.stage : 1) as 1 | 2 | 3,
      name: evo.name,
      spriteId: evo.sprite_id,
      spriteTier: normalizeSpriteTier(evo.sprite_tier),
    }));

  const primarySpriteId = evolutions[0]?.spriteId ?? DEFAULT_PET_SPRITE_ID;
  const primarySpriteTier = evolutions[0]?.spriteTier ?? 0;

  return {
    id: row.id,
    spriteId: primarySpriteId,
    spriteTier: primarySpriteTier,
    name: row.name,
    element: row.element as PetElement,
    priceCoins: row.price_coins,
    evolutionStages: normalizeEvolutionStages(row.evolution_stages),
    evolutions,
    isActive: row.is_active,
    ownersCount: row.owners_count ?? 0,
  };
}

export function mapDbFoodToManagedItem(row: DbFoodRow): ManagedFoodItem {
  const safeSize = (
    Object.values(FoodSizeEnum).includes(row.size as FoodSize)
      ? row.size
      : FoodSizeEnum.SMALL
  ) as FoodSize;

  return {
    id: row.id,
    name: row.name,
    filename: row.filename,
    size: safeSize,
    expGain: row.exp_gain,
    priceCoins: row.price_coins,
    description: row.description ?? "",
    colorTheme: row.color_theme as FoodColorTheme,
    isActive: row.is_active,
    salesCount: row.sales_count ?? 0,
  };
}

export async function getManagedPetsServer(): Promise<ManagedPetItem[]> {
  const { data, error } = await supabase
    .from("pets")
    .select(
      "id, name, element, price_coins, evolution_stages, is_active, owners_count, pet_evolutions(stage, name, sprite_id, sprite_tier)"
    )
    .eq("is_deleted", false)
    .order("sort_order", { ascending: true })
    .order("price_coins", { ascending: true });

  if (error) {
    logServerError("Lỗi tải danh mục thú cưng:", error);
    return [];
  }

  return ((data ?? []) as unknown as DbPetRow[]).map(mapDbPetToManagedItem);
}

export async function getManagedFoodsServer(): Promise<ManagedFoodItem[]> {
  const { data, error } = await supabase
    .from("pet_foods")
    .select(
      "id, name, filename, size, exp_gain, price_coins, description, color_theme, is_active, sales_count"
    )
    .eq("is_deleted", false)
    .order("sort_order", { ascending: true })
    .order("price_coins", { ascending: true });

  if (error) {
    logServerError("Lỗi tải danh mục thực phẩm:", error);
    return [];
  }

  return ((data ?? []) as unknown as DbFoodRow[]).map(mapDbFoodToManagedItem);
}

export async function getPetLevelConfigServer(): Promise<PetLevelConfigPayload> {
  const [levelsRes, settingRes] = await Promise.all([
    supabase
      .from("pet_level_configs")
      .select("evolution_stages, level, required_exp, required_coins")
      .order("evolution_stages", { ascending: true })
      .order("level", { ascending: true }),
    supabase
      .from("system_settings")
      .select("value")
      .eq("key", "pet_setting")
      .maybeSingle(),
  ]);

  const rows = (levelsRes.data ?? []) as DbLevelConfigRow[];
  const mapStage = (row: DbLevelConfigRow): LevelStageConfig => ({
    level: row.level,
    requiredExp: row.required_exp,
    requiredCoins: row.required_coins,
  });

  const twoLevelStages = rows
    .filter((r) => r.evolution_stages === 2)
    .map(mapStage);
  const threeLevelStages = rows
    .filter((r) => r.evolution_stages === 3)
    .map(mapStage);

  const levelConfig: PetLevelSystemConfig = {
    twoLevel: {
      label: "Thú cưng 2 Level",
      stages:
        twoLevelStages.length === 2
          ? twoLevelStages
          : [
              { level: 1, requiredExp: 0, requiredCoins: 0 },
              { level: 2, requiredExp: 1000, requiredCoins: 750 },
            ],
    },
    threeLevel: {
      label: "Thú cưng 3 Level",
      stages:
        threeLevelStages.length === 3
          ? threeLevelStages
          : [
              { level: 1, requiredExp: 0, requiredCoins: 0 },
              { level: 2, requiredExp: 1000, requiredCoins: 750 },
              { level: 3, requiredExp: 3500, requiredCoins: 2400 },
            ],
    },
  };

  const rawSetting = (settingRes.data?.value ?? {}) as Record<string, unknown>;
  const petSetting: PetSettingConfig = {
    coin_to_exp_ratio:
      typeof rawSetting.coin_to_exp_ratio === "number"
        ? rawSetting.coin_to_exp_ratio
        : DEFAULT_PET_SETTING.coin_to_exp_ratio,
    enable_starter_pet_gacha:
      typeof rawSetting.enable_starter_pet_gacha === "boolean"
        ? rawSetting.enable_starter_pet_gacha
        : DEFAULT_PET_SETTING.enable_starter_pet_gacha,
  };

  return { levelConfig, petSetting };
}

export async function getPetManagementStatsServer(): Promise<PetManagementStats> {
  const { data, error } = await supabase.rpc("get_pet_management_stats");

  if (error || !data) {
    if (error) {
      logServerError("Lỗi gọi RPC get_pet_management_stats:", error);
    }
    return {
      totalPets: 0,
      activePets: 0,
      totalPetPurchases: 0,
      totalPetRevenueCoins: 0,
      totalFoods: 0,
      activeFoods: 0,
      totalFoodPurchases: 0,
      totalFoodRevenueCoins: 0,
      twoLevelPets: 0,
      threeLevelPets: 0,
      totalOrders: 0,
    };
  }

  const row = data as unknown as DbStatsRpcRow;
  return {
    totalPets: Number(row.total_pets ?? 0),
    activePets: Number(row.active_pets ?? 0),
    totalPetPurchases: Number(row.total_pet_purchases ?? 0),
    totalPetRevenueCoins: Number(row.total_pet_revenue_coins ?? 0),
    totalFoods: Number(row.total_foods ?? 0),
    activeFoods: Number(row.active_foods ?? 0),
    totalFoodPurchases: Number(row.total_food_purchases ?? 0),
    totalFoodRevenueCoins: Number(row.total_food_revenue_coins ?? 0),
    twoLevelPets: Number(row.two_level_pets ?? 0),
    threeLevelPets: Number(row.three_level_pets ?? 0),
    totalOrders: Number(row.total_orders ?? 0),
  };
}

/**
 * Tải lịch sử mua sắm có phân trang qua 1 round-trip RPC `get_pet_shop_orders_paginated`
 * - Tránh lỗi HTTP 414 URI Too Long khi lớp đông
 * - Trả về chính xác `totalCoinsSpent` trên toàn bộ tập kết quả khớp bộ lọc
 */
export async function getPetPurchaseOrdersServer(params?: {
  page?: number;
  pageSize?: number;
  itemType?: "all" | PetPurchaseItemType;
  classId?: string;
  search?: string;
}): Promise<PetOrdersPaginatedResponse> {
  const page = Math.max(1, Number(params?.page ?? 1));
  const pageSize = Math.min(
    50,
    Math.max(1, Number(params?.pageSize ?? TABLE_PAGINATION_DEFAULTS.PAGE_SIZE))
  );
  const itemType = params?.itemType ?? "all";
  const classId =
    params?.classId && params.classId !== "all" ? params.classId : null;
  const search = params?.search?.trim() || null;

  const { data, error } = await supabase.rpc("get_pet_shop_orders_paginated", {
    p_page: page,
    p_page_size: pageSize,
    p_item_type: itemType,
    p_class_id: classId,
    p_search: search,
  });

  if (error || !data) {
    if (error) {
      logServerError("Lỗi gọi RPC get_pet_shop_orders_paginated:", error);
    }
    return {
      items: [],
      totalItems: 0,
      totalCoinsSpent: 0,
      totalPages: 1,
      page,
      pageSize,
    };
  }

  const parsed = data as unknown as PetOrdersPaginatedResponse;
  return {
    items: Array.isArray(parsed.items) ? parsed.items : [],
    totalItems: Number(parsed.totalItems ?? 0),
    totalCoinsSpent: Number(parsed.totalCoinsSpent ?? 0),
    totalPages: Math.max(1, Number(parsed.totalPages ?? 1)),
    page: Number(parsed.page ?? page),
    pageSize: Number(parsed.pageSize ?? pageSize),
  };
}

/**
 * Prefetch SSR cho /teacher/manage-pets:
 * - Bỏ prefetch bảng `pet_shop_orders` lúc vào trang (tab mặc định là "pets" -> giảm TTFB & xóa duplicate fetch!)
 */
export async function getPetManagementInitialDataServer(): Promise<PetManagementInitialData> {
  const [pets, foods, stats, levelConfigData, classesRes] = await Promise.all([
    getManagedPetsServer(),
    getManagedFoodsServer(),
    getPetManagementStatsServer(),
    getPetLevelConfigServer(),
    supabase
      .from("classes")
      .select("id, class_name")
      .eq("is_deleted", false)
      .eq("is_active", true)
      .order("class_name", { ascending: true }),
  ]);

  const classes = (classesRes.data ?? []).map((c) => ({
    id: c.id,
    className: c.class_name,
  }));

  return {
    pets,
    foods,
    stats,
    levelConfigData,
    classes,
  };
}
