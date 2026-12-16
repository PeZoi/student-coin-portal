import { revalidatePath } from "next/cache";
import { AppRoutes, HttpStatus } from "@/constants";
import { UserRole } from "@/constants/auth";
import { patchFoodSchema } from "@/features/teacher/pet-management/schemas/petManagementSchemas";
import { mapDbFoodToManagedItem } from "@/features/teacher/pet-management/services/petManagementServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const ADMIN_ONLY_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền chỉnh sửa thực phẩm.";

export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã thực phẩm không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN, UserRole.SUPER_TEACHER],
      ADMIN_ONLY_ERR
    );
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, patchFoodSchema);
    if (!validation.success) return validation.response;

    const patch = validation.data;
    const updatePayload: Record<string, unknown> = {
      updated_by: auth.session.userId,
      updated_at: new Date().toISOString(),
    };

    if (patch.name !== undefined) updatePayload.name = patch.name.trim();
    if (patch.filename !== undefined)
      updatePayload.filename = patch.filename.trim();
    if (patch.size !== undefined) updatePayload.size = patch.size;
    if (patch.expGain !== undefined) updatePayload.exp_gain = patch.expGain;
    if (patch.priceCoins !== undefined)
      updatePayload.price_coins = patch.priceCoins;
    if (patch.description !== undefined)
      updatePayload.description = patch.description.trim();
    if (patch.colorTheme !== undefined)
      updatePayload.color_theme = patch.colorTheme;
    if (patch.isActive !== undefined) updatePayload.is_active = patch.isActive;

    const { data: updated, error: updateErr } = await supabase
      .from("pet_foods")
      .update(updatePayload)
      .eq("id", id)
      .select(
        "id, code, name, filename, size, exp_gain, price_coins, description, color_theme, is_active, sales_count, total_revenue_coins"
      )
      .maybeSingle();

    if (updateErr) {
      console.error(
        "PATCH /api/teacher/pets/foods/[id] error:",
        updateErr.message
      );
      return apiError("Không thể cập nhật thông tin thực phẩm.", { cause: updateErr });
    }

    if (!updated) {
      return apiError("Không tìm thấy thực phẩm yêu cầu.", HttpStatus.NOT_FOUND);
    }

    const mapped = mapDbFoodToManagedItem(updated);
    revalidatePath(AppRoutes.TEACHER.PET_MANAGEMENT);
    revalidatePath(AppRoutes.STUDENT.PET_SHOP);
    revalidatePath(AppRoutes.STUDENT.PETS);
    return apiSuccess(mapped, `Đã cập nhật thực phẩm "${mapped.name}".`);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("PATCH /api/teacher/pets/foods/[id] error:", err.message);
    return apiError("Không thể cập nhật thực phẩm.", { cause: error });
  }
}
