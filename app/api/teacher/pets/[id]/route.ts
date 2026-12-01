import { revalidatePath } from "next/cache";
import { AppRoutes, HttpStatus } from "@/constants";
import { UserRole } from "@/constants/auth";
import { patchPetSchema } from "@/features/teacher/pet-management/schemas/petManagementSchemas";
import { mapDbPetToManagedItem } from "@/features/teacher/pet-management/services/petManagementServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const ADMIN_ONLY_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền chỉnh sửa thú cưng.";

export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã thú cưng không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN, UserRole.SUPER_TEACHER],
      ADMIN_ONLY_ERR
    );
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, patchPetSchema);
    if (!validation.success) return validation.response;

    const patch = validation.data;
    const updatePayload: Record<string, unknown> = {
      updated_by: auth.session.userId,
      updated_at: new Date().toISOString(),
    };

    if (patch.name !== undefined) updatePayload.name = patch.name.trim();
    if (patch.element !== undefined) updatePayload.element = patch.element;
    if (patch.priceCoins !== undefined)
      updatePayload.price_coins = patch.priceCoins;
    if (patch.evolutionStages !== undefined)
      updatePayload.evolution_stages = patch.evolutionStages;
    if (patch.isActive !== undefined) updatePayload.is_active = patch.isActive;

    const { data: updatedPet, error: updateErr } = await supabase
      .from("pets")
      .update(updatePayload)
      .eq("id", id)
      .select(
        "id, code, name, element, price_coins, evolution_stages, is_active, owners_count, total_revenue_coins"
      )
      .maybeSingle();

    if (updateErr) {
      console.error("PATCH /api/teacher/pets/[id] error:", updateErr.message);
      return apiError("Không thể cập nhật thông tin thú cưng.");
    }

    if (!updatedPet) {
      return apiError("Không tìm thấy thú cưng yêu cầu.", HttpStatus.NOT_FOUND);
    }

    if (patch.evolutions && patch.evolutions.length >= 2) {
      const stagesCount = updatedPet.evolution_stages === 3 ? 3 : 2;
      const normalizedEvolutions = patch.evolutions
        .slice(0, stagesCount)
        .map((evo, idx) => ({
          pet_id: id,
          stage: (idx + 1) as 1 | 2 | 3,
          name: evo.name.trim() || `${updatedPet.name} Lv.${idx + 1}`,
          sprite_id: evo.spriteId,
        }));

      await supabase.from("pet_evolutions").delete().eq("pet_id", id);
      const { error: evoErr } = await supabase
        .from("pet_evolutions")
        .insert(normalizedEvolutions);

      if (evoErr) {
        console.error(
          "PATCH /api/teacher/pets/[id] evo error:",
          evoErr.message
        );
        return apiError("Không thể cập nhật các bậc tiến hóa.");
      }
    }

    const { data: fullRow, error: fetchErr } = await supabase
      .from("pets")
      .select(
        "id, code, name, element, price_coins, evolution_stages, is_active, owners_count, total_revenue_coins, pet_evolutions(stage, name, sprite_id)"
      )
      .eq("id", id)
      .single();

    if (fetchErr || !fullRow) {
      return apiError("Đã cập nhật nhưng không thể tải lại thông tin thú cưng.");
    }

    const mapped = mapDbPetToManagedItem(
      fullRow as unknown as Parameters<typeof mapDbPetToManagedItem>[0]
    );
    revalidatePath(AppRoutes.TEACHER.PET_MANAGEMENT);
    revalidatePath(AppRoutes.STUDENT.PET_SHOP);
    revalidatePath(AppRoutes.STUDENT.PETS);
    revalidatePath(AppRoutes.STUDENT.DASHBOARD);
    return apiSuccess(mapped, `Đã cập nhật thú cưng "${mapped.name}".`);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("PATCH /api/teacher/pets/[id] error:", err.message);
    return apiError("Không thể cập nhật thú cưng.");
  }
}
