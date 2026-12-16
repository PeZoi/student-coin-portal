import { revalidatePath } from "next/cache";
import { AppRoutes, HttpStatus, PetElementEnum } from "@/constants";
import { UserRole } from "@/constants/auth";
import { createOrUpdatePetSchema } from "@/features/teacher/pet-management/schemas/petManagementSchemas";
import {
  getManagedPetsServer,
  mapDbPetToManagedItem,
} from "@/features/teacher/pet-management/services/petManagementServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeRequest, authorizeTeacherRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

const ADMIN_ONLY_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền thêm hoặc chỉnh sửa thú cưng.";

export async function GET(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(req);
    if (!auth.success) return auth.response;

    const pets = await getManagedPetsServer();
    return apiSuccess(pets);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("GET /api/teacher/pets error:", err.message);
    return apiError("Không thể tải danh sách thú cưng.", { cause: error });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN, UserRole.SUPER_TEACHER],
      ADMIN_ONLY_ERR
    );
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, createOrUpdatePetSchema);
    if (!validation.success) return validation.response;

    const { name, element, priceCoins, evolutionStages, evolutions, isActive } =
      validation.data;

    const normalizedEvolutions = evolutions
      .slice(0, evolutionStages)
      .map((evo, idx) => ({
        stage: (idx + 1) as 1 | 2 | 3,
        name: evo.name.trim() || `${name} Lv.${idx + 1}`,
        sprite_id: evo.spriteId,
      }));

    const primarySpriteId = normalizedEvolutions[0]?.sprite_id ?? 25;
    const code = `pet-${primarySpriteId}-${Date.now()}`;

    const { data: insertedPet, error: petError } = await supabase
      .from("pets")
      .insert({
        code,
        name: name.trim(),
        element: element ?? PetElementEnum.WATER,
        price_coins: priceCoins,
        evolution_stages: evolutionStages,
        is_active: isActive,
        sort_order: 100,
        created_by: auth.session.userId,
        updated_by: auth.session.userId,
      })
      .select(
        "id, code, name, element, price_coins, evolution_stages, is_active, owners_count, total_revenue_coins"
      )
      .single();

    if (petError || !insertedPet) {
      console.error("POST /api/teacher/pets insert error:", petError?.message);
      return apiError("Không thể thêm thú cưng mới. Vui lòng thử lại.", { cause: petError });
    }

    const { error: evoError } = await supabase.from("pet_evolutions").insert(
      normalizedEvolutions.map((evo) => ({
        pet_id: insertedPet.id,
        stage: evo.stage,
        name: evo.name,
        sprite_id: evo.sprite_id,
      }))
    );

    if (evoError) {
      console.error("POST /api/teacher/pets evo error:", evoError.message);
      await supabase.from("pets").delete().eq("id", insertedPet.id);
      return apiError("Không thể lưu các bậc tiến hóa cho thú cưng.", { cause: evoError });
    }

    const mapped = mapDbPetToManagedItem({
      ...insertedPet,
      pet_evolutions: normalizedEvolutions,
    });

    revalidatePath(AppRoutes.TEACHER.PET_MANAGEMENT);
    revalidatePath(AppRoutes.STUDENT.PET_SHOP);
    revalidatePath(AppRoutes.STUDENT.PETS);
    revalidatePath(AppRoutes.STUDENT.DASHBOARD);

    return apiSuccess(
      mapped,
      `Đã thêm thú cưng mới "${mapped.name}".`,
      HttpStatus.CREATED
    );
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("POST /api/teacher/pets error:", err.message);
    return apiError("Không thể thêm thú cưng mới.", { cause: error });
  }
}
