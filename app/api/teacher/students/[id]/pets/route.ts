import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import {
  LevelThresholdDto,
  StudentBagFoodDto,
  StudentOwnedPetDto,
} from "@/features/student/pets/types";
import { PetEvolutionStage } from "@/features/student/pet-shop/types";
import {
  FoodColorThemeValue,
  FoodSizeValue,
  PetElementValue,
} from "@/constants";
import { assertTeacherCanAccessStudentServer } from "@/features/teacher/student-roster/services/studentAccessServerService";

const FOOD_SIZE_LABELS: Record<FoodSizeValue, string> = {
  small: "Gói nhỏ",
  medium: "Gói vừa",
  large: "Gói lớn",
  special: "Đặc biệt",
};

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface RawPetRow {
  id: string;
  code: string;
  name: string;
  element: string;
  price_coins: number;
  evolution_stages: number;
  pet_evolutions?: Array<{
    stage: number;
    name: string;
    sprite_id: number;
  }>;
}

interface RawStudentPetRow {
  id: string;
  pet_id: string;
  current_stage: number;
  last_seen_stage: number;
  total_exp: number;
  is_active: boolean;
  acquired_at: string;
  pets: RawPetRow | RawPetRow[] | null;
}

interface RawFoodRow {
  id: string;
  code: string;
  name: string;
  filename: string;
  size: string;
  exp_gain: number;
  price_coins: number;
  description: string | null;
  color_theme: string | null;
}

interface RawStudentFoodRow {
  quantity: number;
  pet_foods: RawFoodRow | RawFoodRow[] | null;
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

/**
 * GET /api/teacher/students/[id]/pets
 * Lấy túi đồ thú cưng của học sinh cho Modal Giáo viên
 * - Chống IDOR theo lớp phụ trách
 * - Cắt bỏ query system_settings thừa (coinToExpRatio) và object student không dùng trên UI
 */
export async function GET(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền xem túi đồ thú cưng của học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }

    const access = await assertTeacherCanAccessStudentServer(auth.session, id);
    if (!access.ok) {
      return access.response;
    }
    const studentId = access.student.id;

    const [ownedRes, foodsRes, levelsRes] = await Promise.all([
      supabase
        .from("student_pets")
        .select(
          "id, pet_id, current_stage, last_seen_stage, total_exp, is_active, acquired_at, pets(id, code, name, element, price_coins, evolution_stages, pet_evolutions(stage, name, sprite_id))"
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
    ]);

    if (ownedRes.error || foodsRes.error || levelsRes.error) {
      const cause = ownedRes.error ?? foodsRes.error ?? levelsRes.error;
      return apiError("Không thể tải túi đồ thú cưng của học sinh.", { cause });
    }

    const ownedPets: StudentOwnedPetDto[] = [];
    for (const row of (ownedRes.data ?? []) as unknown as RawStudentPetRow[]) {
      const petRow = unwrapSingle(row.pets);
      if (!petRow) continue;
      const evolutions: PetEvolutionStage[] = (petRow.pet_evolutions ?? [])
        .map((e) => ({
          stage: (e.stage === 2 || e.stage === 3 ? e.stage : 1) as 1 | 2 | 3,
          name: e.name,
          spriteId: e.sprite_id,
        }))
        .sort((a, b) => a.stage - b.stage);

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
        pet: {
          id: petRow.id,
          code: petRow.code,
          name: petRow.name,
          spriteId: evolutions[0]?.spriteId ?? 25,
          element: petRow.element as PetElementValue,
          priceCoins: petRow.price_coins,
          evolutionStages: (petRow.evolution_stages === 3 ? 3 : 2) as 2 | 3,
          evolutions,
        },
      });
    }

    const foods: StudentBagFoodDto[] = [];
    for (const row of (foodsRes.data ?? []) as unknown as RawStudentFoodRow[]) {
      const foodRow = unwrapSingle(row.pet_foods);
      if (!foodRow || row.quantity <= 0) continue;
      const size = foodRow.size as FoodSizeValue;
      foods.push({
        quantity: row.quantity,
        food: {
          id: foodRow.id,
          code: foodRow.code,
          name: foodRow.name,
          filename: foodRow.filename,
          size,
          sizeLabel: FOOD_SIZE_LABELS[size] ?? size,
          expGain: foodRow.exp_gain,
          priceCoins: foodRow.price_coins,
          description: foodRow.description ?? "",
          colorTheme: (foodRow.color_theme ?? "amber") as FoodColorThemeValue,
        },
      });
    }

    const levelConfigs: LevelThresholdDto[] = (levelsRes.data ?? []).map(
      (r) => ({
        evolutionStages: (r.evolution_stages === 3 ? 3 : 2) as 2 | 3,
        level: (r.level === 2 || r.level === 3 ? r.level : 1) as 1 | 2 | 3,
        title: r.title,
        requiredExp: r.required_exp,
      })
    );

    const response = apiSuccess({
      ownedPets,
      foods,
      levelConfigs,
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại GET student pets:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi tải túi đồ thú cưng.", {
      cause: err,
    });
  }
}
