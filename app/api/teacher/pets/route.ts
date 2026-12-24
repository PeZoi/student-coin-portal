import { revalidatePath } from "next/cache";
import {
  AppRoutes,
  DEFAULT_NEW_ITEM_SORT_ORDER,
  DEFAULT_PET_SPRITE_ID,
  HttpStatus,
  PetElementEnum,
} from "@/constants";
import { UserRole } from "@/constants/auth";
import { createOrUpdatePetSchema } from "@/features/teacher/manage-pets/schemas/petManagementSchemas";
import {
  getManagedPetsServer,
  mapDbPetToManagedItem,
} from "@/features/teacher/manage-pets/services/petManagementServerService";
import { ManagedPetItem } from "@/features/teacher/manage-pets/types";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

const MANAGE_PET_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const MANAGE_PET_ACCESS_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền truy cập dữ liệu quản lý thú cưng.";
const MANAGE_PET_MUTATE_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền thêm hoặc chỉnh sửa thú cưng.";

export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_PET_ROLES,
      MANAGE_PET_ACCESS_ERR
    );
    if (!auth.success) return auth.response;

    const pets = await getManagedPetsServer();
    const res = apiSuccess(pets);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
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
      MANAGE_PET_ROLES,
      MANAGE_PET_MUTATE_ERR
    );
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, createOrUpdatePetSchema);
    if (!validation.success) return validation.response;

    const { name, element, priceCoins, evolutionStages, evolutions, isActive } =
      validation.data;

    const trimmedName = name.trim();
    const safeElement = element ?? PetElementEnum.WATER;
    const normalizedEvolutions = evolutions
      .slice(0, evolutionStages)
      .map((evo, idx) => ({
        stage: (idx + 1) as 1 | 2 | 3,
        name: evo.name.trim() || `${trimmedName} Lv.${idx + 1}`,
        spriteId: evo.spriteId,
        spriteTier: Math.min(5, Math.max(0, evo.spriteTier ?? 0)),
      }));

    const primarySpriteId =
      normalizedEvolutions[0]?.spriteId ?? DEFAULT_PET_SPRITE_ID;
    const code = `pet-${primarySpriteId}-${Date.now()}`;

    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "upsert_pet_with_evolutions",
      {
        p_pet_id: null,
        p_code: code,
        p_name: trimmedName,
        p_element: safeElement,
        p_price_coins: priceCoins,
        p_evolution_stages: evolutionStages,
        p_is_active: isActive,
        p_sort_order: DEFAULT_NEW_ITEM_SORT_ORDER,
        p_evolutions: normalizedEvolutions,
        p_actor_id: auth.session.userId,
      }
    );

    let mapped: ManagedPetItem;

    if (!rpcError && rpcData) {
      mapped = rpcData as ManagedPetItem;
    } else if (rpcError?.code === "PGRST202") {
      // Fallback an toàn nếu migration Part 2 (upsert_pet_with_evolutions) chưa được chạy
      const { data: insertedPet, error: petError } = await supabase
        .from("pets")
        .insert({
          code,
          name: trimmedName,
          element: safeElement,
          price_coins: priceCoins,
          evolution_stages: evolutionStages,
          is_active: isActive,
          sort_order: DEFAULT_NEW_ITEM_SORT_ORDER,
          created_by: auth.session.userId,
          updated_by: auth.session.userId,
        })
        .select(
          "id, name, element, price_coins, evolution_stages, is_active, owners_count"
        )
        .single();

      if (petError || !insertedPet) {
        console.error("POST /api/teacher/pets insert error:", petError?.message);
        return apiError("Không thể thêm thú cưng mới. Vui lòng thử lại.", {
          cause: petError,
        });
      }

      const { error: evoError } = await supabase.from("pet_evolutions").insert(
        normalizedEvolutions.map((evo) => ({
          pet_id: insertedPet.id,
          stage: evo.stage,
          name: evo.name,
          sprite_id: evo.spriteId,
          sprite_tier: evo.spriteTier,
        }))
      );

      if (evoError) {
        console.error("POST /api/teacher/pets evo error:", evoError.message);
        await supabase.from("pets").delete().eq("id", insertedPet.id);
        return apiError("Không thể lưu các bậc tiến hóa cho thú cưng.", {
          cause: evoError,
        });
      }

      mapped = mapDbPetToManagedItem({
        ...insertedPet,
        pet_evolutions: normalizedEvolutions.map((evo) => ({
          stage: evo.stage,
          name: evo.name,
          sprite_id: evo.spriteId,
          sprite_tier: evo.spriteTier,
        })),
      });
    } else {
      console.error("POST /api/teacher/pets rpc error:", rpcError?.message);
      return apiError("Không thể thêm thú cưng mới. Vui lòng thử lại.", {
        cause: rpcError,
      });
    }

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
