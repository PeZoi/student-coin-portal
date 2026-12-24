import {
  DEFAULT_PET_SETTING,
  DEFAULT_PET_SPRITE_ID,
  FOOD_SIZE_LABELS,
  FoodSizeEnum,
  normalizeEvolutionStages,
  normalizeSpriteTier,
  PetElementEnum,
  PetElementValue,
} from "@/constants";
import {
  FoodColorTheme,
  FoodSize,
  PetElement,
  PetEvolutionStage,
  PetFoodItem,
  PetShopItem,
  StudentPetShopInitialData,
} from "@/features/student/pet-shop/types";
import { supabase } from "@/lib/supabase/db";
import {
  LevelThresholdDto,
  StudentBagFoodDto,
  StudentOwnedPetDto,
  StudentPetBagInitialData,
  StudentPetOverlayEvents,
  UnseenEvolutionItem,
} from "../types";

interface DbEvolutionRow {
  stage: number;
  name: string;
  sprite_id: number;
  sprite_tier?: number | null;
}

interface DbPetRow {
  id: string;
  code: string;
  name: string;
  element: string;
  price_coins: number;
  evolution_stages: number;
  pet_evolutions: DbEvolutionRow[] | null;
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
}

interface DbStudentPetRow {
  id: string;
  pet_id: string;
  current_stage: number;
  last_seen_stage: number;
  total_exp: number;
  is_active: boolean;
  acquired_at: string;
  pets: DbPetRow | DbPetRow[] | null;
}

interface DbStudentFoodRow {
  quantity: number;
  pet_foods: DbFoodRow | DbFoodRow[] | null;
}

interface DbLevelConfigRow {
  evolution_stages: number;
  level: number;
  title: string;
  required_exp: number;
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

function mapPetRow(row: DbPetRow): PetShopItem {
  const evolutions: PetEvolutionStage[] = [...(row.pet_evolutions ?? [])]
    .sort((a, b) => a.stage - b.stage)
    .map((e) => ({
      stage: (e.stage === 2 || e.stage === 3 ? e.stage : 1) as 1 | 2 | 3,
      name: e.name,
      spriteId: e.sprite_id,
      spriteTier: normalizeSpriteTier(e.sprite_tier),
    }));

  return {
    id: row.id,
    code: row.code,
    spriteId: evolutions[0]?.spriteId ?? DEFAULT_PET_SPRITE_ID,
    spriteTier: evolutions[0]?.spriteTier ?? 0,
    name: row.name,
    element: row.element as PetElement,
    priceCoins: row.price_coins,
    evolutionStages: normalizeEvolutionStages(row.evolution_stages),
    evolutions,
  };
}

function mapFoodRow(row: DbFoodRow): PetFoodItem {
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
    sizeLabel: FOOD_SIZE_LABELS[safeSize],
    expGain: row.exp_gain,
    priceCoins: row.price_coins,
    description: row.description ?? "",
    colorTheme: row.color_theme as FoodColorTheme,
  };
}

export async function getStudentPetShopServer(
  studentId: string
): Promise<StudentPetShopInitialData> {
  const [petsRes, foodsRes, ownedRes, userRes] = await Promise.all([
    supabase
      .from("pets")
      .select(
        "id, code, name, element, price_coins, evolution_stages, pet_evolutions(stage, name, sprite_id, sprite_tier)"
      )
      .eq("is_active", true)
      .eq("is_deleted", false)
      .order("sort_order", { ascending: true })
      .order("price_coins", { ascending: true }),
    supabase
      .from("pet_foods")
      .select(
        "id, code, name, filename, size, exp_gain, price_coins, description, color_theme"
      )
      .eq("is_active", true)
      .eq("is_deleted", false)
      .order("sort_order", { ascending: true })
      .order("price_coins", { ascending: true }),
    supabase
      .from("student_pets")
      .select("pet_id")
      .eq("student_id", studentId),
    supabase
      .from("users")
      .select("current_coins")
      .eq("id", studentId)
      .maybeSingle(),
  ]);

  const pets = ((petsRes.data ?? []) as unknown as DbPetRow[]).map(mapPetRow);
  const foods = ((foodsRes.data ?? []) as unknown as DbFoodRow[]).map(
    mapFoodRow
  );
  const ownedPetIds = (ownedRes.data ?? []).map((item) => item.pet_id);
  const currentCoins = Number(userRes.data?.current_coins ?? 0);

  return {
    pets,
    foods,
    ownedPetIds,
    currentCoins,
  };
}

export async function getStudentPetBagServer(
  studentId: string
): Promise<StudentPetBagInitialData> {
  const [ownedRes, foodsRes, levelsRes, settingRes] = await Promise.all([
    supabase
      .from("student_pets")
      .select(
        "id, pet_id, current_stage, last_seen_stage, total_exp, is_active, acquired_at, pets(id, code, name, element, price_coins, evolution_stages, pet_evolutions(stage, name, sprite_id, sprite_tier))"
      )
      .eq("student_id", studentId),
    supabase
      .from("student_pet_foods")
      .select(
        "quantity, pet_foods(id, code, name, filename, size, exp_gain, price_coins, description, color_theme)"
      )
      .eq("student_id", studentId)
      .gt("quantity", 0),
    supabase
      .from("pet_level_configs")
      .select("evolution_stages, level, title, required_exp")
      .order("evolution_stages", { ascending: true })
      .order("level", { ascending: true }),
    supabase
      .from("system_settings")
      .select("value")
      .eq("key", "pet_setting")
      .maybeSingle(),
  ]);

  const ownedPets: StudentOwnedPetDto[] = [];
  for (const row of (ownedRes.data ?? []) as unknown as DbStudentPetRow[]) {
    const petRow = unwrapSingle(row.pets);
    if (!petRow) continue;
    ownedPets.push({
      studentPetId: row.id,
      petId: row.pet_id,
      currentStage: (row.current_stage === 2 || row.current_stage === 3
        ? row.current_stage
        : 1) as 1 | 2 | 3,
      lastSeenStage: (row.last_seen_stage === 2 || row.last_seen_stage === 3
        ? row.last_seen_stage
        : 1) as 1 | 2 | 3,
      totalExp: row.total_exp,
      isActive: row.is_active,
      acquiredAt: row.acquired_at,
      pet: mapPetRow(petRow),
    });
  }

  const foods: StudentBagFoodDto[] = [];
  for (const row of (foodsRes.data ?? []) as unknown as DbStudentFoodRow[]) {
    const foodRow = unwrapSingle(row.pet_foods);
    if (!foodRow || row.quantity <= 0) continue;
    foods.push({
      food: mapFoodRow(foodRow),
      quantity: row.quantity,
    });
  }

  const levelConfigs: LevelThresholdDto[] = (
    (levelsRes.data ?? []) as DbLevelConfigRow[]
  ).map((r) => ({
    evolutionStages: normalizeEvolutionStages(r.evolution_stages),
    level: (r.level === 2 || r.level === 3 ? r.level : 1) as 1 | 2 | 3,
    title: r.title,
    requiredExp: r.required_exp,
  }));

  const rawSetting = (settingRes.data?.value ?? {}) as Record<string, unknown>;
  const coinToExpRatio =
    typeof rawSetting.coin_to_exp_ratio === "number" &&
    Number.isFinite(rawSetting.coin_to_exp_ratio)
      ? rawSetting.coin_to_exp_ratio
      : DEFAULT_PET_SETTING.coin_to_exp_ratio;

  return {
    ownedPets,
    foods,
    levelConfigs,
    coinToExpRatio,
  };
}

export async function getStudentPetOverlayEventsServer(
  studentId: string
): Promise<StudentPetOverlayEvents> {
  const [userRes, settingRes, petsRes] = await Promise.all([
    supabase
      .from("users")
      .select("has_claimed_starter_pet, has_completed_onboarding")
      .eq("id", studentId)
      .maybeSingle(),
    supabase
      .from("system_settings")
      .select("value")
      .eq("key", "pet_setting")
      .maybeSingle(),
    supabase
      .from("student_pets")
      .select(
        "id, pet_id, current_stage, last_seen_stage, pets(id, code, name, element, price_coins, evolution_stages, pet_evolutions(stage, name, sprite_id, sprite_tier))"
      )
      .eq("student_id", studentId),
  ]);

  const rawSetting = (settingRes.data?.value ?? {}) as Record<string, unknown>;
  const enableStarterGacha =
    typeof rawSetting.enable_starter_pet_gacha === "boolean"
      ? rawSetting.enable_starter_pet_gacha
      : DEFAULT_PET_SETTING.enable_starter_pet_gacha;

  const ownedRows = (petsRes.data ?? []) as unknown as DbStudentPetRow[];
  const hasClaimed = Boolean(userRes.data?.has_claimed_starter_pet);
  const hasCompletedOnboarding = Boolean(
    userRes.data?.has_completed_onboarding
  );
  const shouldShowStarterGacha =
    enableStarterGacha && !hasClaimed && ownedRows.length === 0;

  const unseenEvolutions: UnseenEvolutionItem[] = [];
  for (const row of ownedRows) {
    if (row.current_stage <= row.last_seen_stage) continue;
    const petRow = unwrapSingle(row.pets);
    if (!petRow) continue;

    const mapped = mapPetRow(petRow);
    const prevEvo =
      mapped.evolutions.find((e) => e.stage === row.last_seen_stage) ??
      mapped.evolutions[0];
    const newEvo =
      mapped.evolutions.find((e) => e.stage === row.current_stage) ??
      mapped.evolutions[mapped.evolutions.length - 1];

    if (!prevEvo || !newEvo) continue;

    unseenEvolutions.push({
      studentPetId: row.id,
      petId: row.pet_id,
      previousStage: (row.last_seen_stage === 2 ? 2 : 1) as 1 | 2 | 3,
      currentStage: (row.current_stage === 3 ? 3 : 2) as 1 | 2 | 3,
      previousName: prevEvo.name,
      previousSpriteId: prevEvo.spriteId,
      newName: newEvo.name,
      newSpriteId: newEvo.spriteId,
    });
  }

  return {
    hasCompletedOnboarding,
    shouldShowStarterGacha,
    unseenEvolutions,
  };
}

export interface StudentActivePetPreview {
  studentPetId: string;
  petId: string;
  name: string;
  element: PetElementValue;
  spriteId: number;
  spriteTier?: number;
  currentStage: 1 | 2 | 3;
  evolutionStages: 1 | 2 | 3;
  totalExp: number;
  currentStageExp: number;
  expNeededForNextStage: number | null;
  expPercent: number;
  isMaxStage: boolean;
}

const VALID_PET_ELEMENTS = new Set<string>(Object.values(PetElementEnum));

/**
 * Lấy thông tin thú cưng đang được học sinh chọn xuất trận (hiển thị ngoài Dashboard)
 * kèm tiến độ EXP tiến hóa theo cấu hình `pet_level_configs`
 */
export async function getStudentActivePetServer(
  studentId: string
): Promise<StudentActivePetPreview | null> {
  const [petRes, levelsRes] = await Promise.all([
    supabase
      .from("student_pets")
      .select(
        "id, pet_id, current_stage, total_exp, pets(name, element, evolution_stages, pet_evolutions(stage, name, sprite_id, sprite_tier))"
      )
      .eq("student_id", studentId)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("pet_level_configs")
      .select("evolution_stages, level, required_exp")
      .order("evolution_stages", { ascending: true })
      .order("level", { ascending: true }),
  ]);

  const data = petRes.data;
  if (!data) return null;

  const row = data as unknown as {
    id: string;
    pet_id: string;
    current_stage: number;
    total_exp: number;
    pets:
      | {
          name: string;
          element: string;
          evolution_stages: number;
          pet_evolutions: { stage: number; name: string; sprite_id: number; sprite_tier?: number | null }[] | null;
        }
      | {
          name: string;
          element: string;
          evolution_stages: number;
          pet_evolutions: { stage: number; name: string; sprite_id: number; sprite_tier?: number | null }[] | null;
        }[]
      | null;
  };

  const petRow = unwrapSingle(row.pets);
  if (!petRow) return null;

  const evolutions = [...(petRow.pet_evolutions ?? [])].sort(
    (a, b) => a.stage - b.stage
  );
  const currentEvo =
    evolutions.find((e) => e.stage === row.current_stage) ?? evolutions[0];
  if (!currentEvo) return null;

  const currentStage = (
    row.current_stage === 3 ? 3 : row.current_stage === 2 ? 2 : 1
  ) as 1 | 2 | 3;

  const evolutionStages = normalizeEvolutionStages(petRow.evolution_stages);
  const totalExp = Number(row.total_exp ?? 0);
  const isMaxStage = currentStage >= evolutionStages;

  const levelRows = (
    (levelsRes.data ?? []) as {
      evolution_stages: number;
      level: number;
      required_exp: number;
    }[]
  ).filter((c) => c.evolution_stages === evolutionStages);

  const currentThreshold =
    levelRows.find((c) => c.level === currentStage)?.required_exp ?? 0;
  const nextConfig = !isMaxStage
    ? levelRows.find((c) => c.level === currentStage + 1)
    : undefined;

  let currentStageExp = totalExp;
  let expNeededForNextStage: number | null = null;
  let expPercent = 100;

  if (!isMaxStage && nextConfig) {
    expNeededForNextStage = Math.max(
      1,
      nextConfig.required_exp - currentThreshold
    );
    currentStageExp = Math.max(0, totalExp - currentThreshold);
    expPercent = Math.min(
      100,
      Math.max(0, Math.round((currentStageExp / expNeededForNextStage) * 100))
    );
  }

  const element = (
    VALID_PET_ELEMENTS.has(petRow.element)
      ? petRow.element
      : PetElementEnum.ELECTRIC
  ) as PetElementValue;

  return {
    studentPetId: row.id,
    petId: row.pet_id,
    name: currentEvo.name || petRow.name,
    element,
    spriteId: currentEvo.sprite_id,
    spriteTier: normalizeSpriteTier(currentEvo.sprite_tier),
    currentStage,
    evolutionStages,
    totalExp,
    currentStageExp,
    expNeededForNextStage,
    expPercent,
    isMaxStage: isMaxStage || !nextConfig,
  };
}
