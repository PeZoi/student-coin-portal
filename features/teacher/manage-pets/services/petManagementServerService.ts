import { DEFAULT_PET_SETTING, FoodSizeEnum } from "@/constants";
import { supabase } from "@/lib/supabase/db";
import { logServerError } from "@/lib/utils";
import { PetSettingConfig } from "@/types/systemConfig";
import { FOOD_SIZE_META } from "../constants/petUiMeta";
import {
  FoodColorTheme,
  FoodSize,
  LevelStageConfig,
  ManagedFoodItem,
  ManagedPetItem,
  PetElement,
  PetEvolutionCount,
  PetEvolutionStage,
  PetLevelConfigPayload,
  PetLevelSystemConfig,
  PetManagementInitialData,
  PetManagementStats,
  PetOrdersPaginatedResponse,
  PetPurchaseHistoryItem,
  PetPurchaseItemType,
} from "../types";

interface DbPetEvolutionRow {
  stage: number;
  name: string;
  sprite_id: number;
}

interface DbPetRow {
  id: string;
  code: string;
  name: string;
  element: string;
  price_coins: number;
  evolution_stages: number;
  is_active: boolean;
  owners_count: number;
  total_revenue_coins: number;
  pet_evolutions: DbPetEvolutionRow[] | null;
}

interface DbFoodRow {
  id: string;
  code: string;
  name: string;
  filename: string;
  size: string;
  exp_gain: number;
  price_coins: number;
  description: string;
  color_theme: string;
  is_active: boolean;
  sales_count: number;
  total_revenue_coins: number;
}

interface DbLevelConfigRow {
  evolution_stages: number;
  level: number;
  title: string;
  required_exp: number;
  required_coins: number;
  note: string;
}

interface DbPetOrderRow {
  id: string;
  student_id: string;
  item_type: string;
  pet_id: string | null;
  food_id: string | null;
  item_name_snapshot: string;
  unit_price_coins: number;
  quantity: number;
  total_coins: number;
  purchased_at: string;
  users:
    | {
        full_name: string;
        phone_zalo: string | null;
        avatar_url: string | null;
        classes: { class_name: string } | { class_name: string }[] | null;
      }
    | {
        full_name: string;
        phone_zalo: string | null;
        avatar_url: string | null;
        classes: { class_name: string } | { class_name: string }[] | null;
      }[]
    | null;
  pets:
    | { pet_evolutions: { sprite_id: number; stage: number }[] | null }
    | { pet_evolutions: { sprite_id: number; stage: number }[] | null }[]
    | null;
  pet_foods: { filename: string } | { filename: string }[] | null;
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
  avg_pet_price?: number;
  avg_food_exp?: number;
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

export function mapDbPetToManagedItem(row: DbPetRow): ManagedPetItem {
  const evolutions: PetEvolutionStage[] = [...(row.pet_evolutions ?? [])]
    .sort((a, b) => a.stage - b.stage)
    .map((evo) => ({
      stage: (evo.stage === 2 || evo.stage === 3 ? evo.stage : 1) as 1 | 2 | 3,
      name: evo.name,
      spriteId: evo.sprite_id,
    }));

  const primarySpriteId = evolutions[0]?.spriteId ?? 25;

  return {
    id: row.id,
    code: row.code,
    spriteId: primarySpriteId,
    name: row.name,
    element: row.element as PetElement,
    priceCoins: row.price_coins,
    evolutionStages: (row.evolution_stages === 3 ? 3 : 2) as PetEvolutionCount,
    evolutions,
    isActive: row.is_active,
    ownersCount: row.owners_count ?? 0,
    totalRevenueCoins: Number(row.total_revenue_coins ?? 0),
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
    code: row.code,
    name: row.name,
    filename: row.filename,
    size: safeSize,
    sizeLabel: FOOD_SIZE_META[safeSize].label,
    expGain: row.exp_gain,
    priceCoins: row.price_coins,
    description: row.description ?? "",
    colorTheme: row.color_theme as FoodColorTheme,
    isActive: row.is_active,
    salesCount: row.sales_count ?? 0,
    totalRevenueCoins: Number(row.total_revenue_coins ?? 0),
  };
}

export async function getManagedPetsServer(): Promise<ManagedPetItem[]> {
  const { data, error } = await supabase
    .from("pets")
    .select(
      "id, code, name, element, price_coins, evolution_stages, is_active, owners_count, total_revenue_coins, pet_evolutions(stage, name, sprite_id)"
    )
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
      "id, code, name, filename, size, exp_gain, price_coins, description, color_theme, is_active, sales_count, total_revenue_coins"
    )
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
      .select("evolution_stages, level, title, required_exp, required_coins, note")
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
    title: row.title,
    requiredExp: row.required_exp,
    requiredCoins: row.required_coins,
    note: row.note,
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
      description:
        "Cấu hình lượng EXP và số xu cần thiết để thú cưng 2 cấp thăng tiến.",
      stages:
        twoLevelStages.length === 2
          ? twoLevelStages
          : [
              {
                level: 1,
                title: "Cấp 1",
                requiredExp: 0,
                requiredCoins: 0,
                note: "Mặc định khi nhận nuôi",
              },
              {
                level: 2,
                title: "Cấp 2 (Max)",
                requiredExp: 1000,
                requiredCoins: 750,
                note: "Tiến hóa hoàn chỉnh",
              },
            ],
    },
    threeLevel: {
      label: "Thú cưng 3 Level",
      description:
        "Cấu hình lượng EXP và số xu cần thiết cho từng mốc tiến hóa của thú cưng 3 cấp.",
      stages:
        threeLevelStages.length === 3
          ? threeLevelStages
          : [
              {
                level: 1,
                title: "Cấp 1",
                requiredExp: 0,
                requiredCoins: 0,
                note: "Mặc định khi nhận nuôi",
              },
              {
                level: 2,
                title: "Cấp 2",
                requiredExp: 1000,
                requiredCoins: 750,
                note: "Tiến hóa bậc 1",
              },
              {
                level: 3,
                title: "Cấp 3 (Max)",
                requiredExp: 3500,
                requiredCoins: 2400,
                note: "Tiến hóa tối thượng",
              },
            ],
    },
  };

  const rawSetting = (settingRes.data?.value ?? {}) as Record<string, unknown>;
  const petSetting: PetSettingConfig = {
    coin_to_exp_ratio:
      typeof rawSetting.coin_to_exp_ratio === "number" &&
      Number.isFinite(rawSetting.coin_to_exp_ratio)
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
      logServerError("Lỗi lấy thống kê Pet KPI:", error);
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
      avgPetPrice: 0,
      avgFoodExp: 0,
    };
  }

  const raw = data as DbStatsRpcRow;
  return {
    totalPets: Number(raw.total_pets ?? 0),
    activePets: Number(raw.active_pets ?? 0),
    totalPetPurchases: Number(raw.total_pet_purchases ?? 0),
    totalPetRevenueCoins: Number(raw.total_pet_revenue_coins ?? 0),
    totalFoods: Number(raw.total_foods ?? 0),
    activeFoods: Number(raw.active_foods ?? 0),
    totalFoodPurchases: Number(raw.total_food_purchases ?? 0),
    totalFoodRevenueCoins: Number(raw.total_food_revenue_coins ?? 0),
    twoLevelPets: Number(raw.two_level_pets ?? 0),
    threeLevelPets: Number(raw.three_level_pets ?? 0),
    avgPetPrice: Number(raw.avg_pet_price ?? 0),
    avgFoodExp: Number(raw.avg_food_exp ?? 0),
  };
}

export async function getPetPurchaseOrdersServer(params: {
  page?: number;
  pageSize?: number;
  itemType?: "all" | PetPurchaseItemType;
  classId?: string;
  search?: string;
}): Promise<PetOrdersPaginatedResponse> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(5, params.pageSize ?? 10));
  const itemType = params.itemType ?? "all";
  const classId = (params.classId ?? "all").trim();
  const search = (params.search ?? "").trim();

  let classStudentIds: string[] | null = null;
  if (classId && classId !== "all") {
    const { data: classStudents } = await supabase
      .from("users")
      .select("id")
      .eq("class_id", classId)
      .limit(500);
    classStudentIds = (classStudents ?? []).map((u) => u.id);
    if (classStudentIds.length === 0) {
      return { items: [], totalItems: 0, totalPages: 1, page, pageSize };
    }
  }

  let matchedStudentIds: string[] = [];
  if (search) {
    const safePattern = `%${search.replace(/[%_]/g, "\\$&")}%`;
    const [studentsRes, classesRes] = await Promise.all([
      supabase
        .from("users")
        .select("id")
        .or(`full_name.ilike.${safePattern},phone_zalo.ilike.${safePattern}`)
        .limit(100),
      supabase
        .from("classes")
        .select("id")
        .ilike("class_name", safePattern)
        .limit(50),
    ]);

    const classIds = (classesRes.data ?? []).map((c) => c.id);
    const studentIdSet = new Set((studentsRes.data ?? []).map((u) => u.id));

    if (classIds.length > 0) {
      const { data: classStudents } = await supabase
        .from("users")
        .select("id")
        .in("class_id", classIds)
        .limit(200);
      for (const s of classStudents ?? []) {
        studentIdSet.add(s.id);
      }
    }
    matchedStudentIds = Array.from(studentIdSet);
  }

  let query = supabase
    .from("pet_shop_orders")
    .select(
      "id, student_id, item_type, pet_id, food_id, item_name_snapshot, unit_price_coins, quantity, total_coins, purchased_at, users!pet_shop_orders_student_id_fkey(full_name, phone_zalo, avatar_url, classes!users_class_id_fkey(class_name)), pets(pet_evolutions(sprite_id, stage)), pet_foods(filename)",
      { count: "exact" }
    );

  if (itemType !== "all") {
    query = query.eq("item_type", itemType);
  }

  if (classStudentIds) {
    query = query.in("student_id", classStudentIds);
  }

  if (search) {
    const safePattern = `%${search.replace(/[%_,()]/g, "")}%`;
    if (matchedStudentIds.length > 0) {
      query = query.or(
        `item_name_snapshot.ilike.${safePattern},student_id.in.(${matchedStudentIds.join(",")})`
      );
    } else {
      query = query.ilike("item_name_snapshot", safePattern);
    }
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await query
    .order("purchased_at", { ascending: false })
    .range(from, to);

  if (error) {
    logServerError("Lỗi lấy lịch sử mua hàng Pet Shop:", error);
    return { items: [], totalItems: 0, totalPages: 1, page, pageSize };
  }

  const rows = (data ?? []) as unknown as DbPetOrderRow[];
  const items: PetPurchaseHistoryItem[] = rows.map((row) => {
    const userObj = unwrapSingle(row.users);
    const classObj = unwrapSingle(userObj?.classes);
    const petObj = unwrapSingle(row.pets);
    const foodObj = unwrapSingle(row.pet_foods);
    const stage1Evo = petObj?.pet_evolutions?.find((e) => e.stage === 1);

    return {
      id: row.id,
      studentId: row.student_id,
      studentName: userObj?.full_name ?? "Học sinh",
      studentPhone: userObj?.phone_zalo ?? "",
      studentAvatar: userObj?.avatar_url ?? undefined,
      className: classObj?.class_name ?? "—",
      itemType: row.item_type === "food" ? "food" : "pet",
      itemId: (row.item_type === "food" ? row.food_id : row.pet_id) ?? row.id,
      itemName: row.item_name_snapshot,
      itemFilename: foodObj?.filename,
      itemSpriteId: stage1Evo?.sprite_id,
      quantity: row.quantity,
      totalCoins: row.total_coins,
      purchasedAt: row.purchased_at,
    };
  });

  const totalItems = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  return {
    items,
    totalItems,
    totalPages,
    page,
    pageSize,
  };
}

export async function getPetManagementInitialDataServer(): Promise<PetManagementInitialData> {
  const [pets, foods, stats, levelConfigData, initialOrders, classesRes] =
    await Promise.all([
      getManagedPetsServer(),
      getManagedFoodsServer(),
      getPetManagementStatsServer(),
      getPetLevelConfigServer(),
      getPetPurchaseOrdersServer({ page: 1, pageSize: 10, itemType: "all" }),
      supabase
        .from("classes")
        .select("id, class_name")
        .eq("is_deleted", false)
        .eq("is_active", true)
        .order("class_name", { ascending: true }),
    ]);

  const classes = (classesRes.data ?? []).map((c) => ({
    id: c.id as string,
    className: c.class_name as string,
  }));

  return {
    pets,
    foods,
    stats,
    levelConfigData,
    initialOrders,
    classes,
  };
}
