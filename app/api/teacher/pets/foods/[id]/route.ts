import { revalidatePath } from "next/cache";
import { AppRoutes, HttpStatus, PostgresErrorCode } from "@/constants";
import { UserRole } from "@/constants/auth";
import { patchFoodSchema } from "@/features/teacher/manage-pets/schemas/petManagementSchemas";
import { mapDbFoodToManagedItem } from "@/features/teacher/manage-pets/services/petManagementServerService";
import {
  DeletePetItemResponse,
  PetDeleteMode,
} from "@/features/teacher/manage-pets/types";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const MANAGE_PET_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const MANAGE_FOOD_MUTATE_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền chỉnh sửa thực phẩm.";
const MANAGE_FOOD_DELETE_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền xóa thực phẩm.";

function revalidateFoodPaths() {
  revalidatePath(AppRoutes.TEACHER.PET_MANAGEMENT);
  revalidatePath(AppRoutes.STUDENT.PET_SHOP);
  revalidatePath(AppRoutes.STUDENT.PETS);
}

export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã thực phẩm không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      MANAGE_PET_ROLES,
      MANAGE_FOOD_MUTATE_ERR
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
    if (patch.filename !== undefined) {
      updatePayload.filename = patch.filename.trim();
    }
    if (patch.size !== undefined) updatePayload.size = patch.size;
    if (patch.expGain !== undefined) updatePayload.exp_gain = patch.expGain;
    if (patch.priceCoins !== undefined) {
      updatePayload.price_coins = patch.priceCoins;
    }
    if (patch.description !== undefined) {
      updatePayload.description = patch.description.trim();
    }
    if (patch.colorTheme !== undefined) {
      updatePayload.color_theme = patch.colorTheme;
    }
    if (patch.isActive !== undefined) updatePayload.is_active = patch.isActive;

    const { data: updated, error: updateErr } = await supabase
      .from("pet_foods")
      .update(updatePayload)
      .eq("id", id)
      .eq("is_deleted", false)
      .select(
        "id, name, filename, size, exp_gain, price_coins, description, color_theme, is_active, sales_count"
      )
      .maybeSingle();

    if (updateErr) {
      console.error(
        "PATCH /api/teacher/pets/foods/[id] error:",
        updateErr.message
      );
      return apiError("Không thể cập nhật thông tin thực phẩm.", {
        cause: updateErr,
      });
    }

    if (!updated) {
      return apiError("Không tìm thấy thực phẩm yêu cầu.", HttpStatus.NOT_FOUND);
    }

    const mapped = mapDbFoodToManagedItem(updated);
    revalidateFoodPaths();
    return apiSuccess(mapped, `Đã cập nhật thực phẩm "${mapped.name}".`);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("PATCH /api/teacher/pets/foods/[id] error:", err.message);
    return apiError("Không thể cập nhật thực phẩm.", { cause: error });
  }
}

export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã thực phẩm không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      MANAGE_PET_ROLES,
      MANAGE_FOOD_DELETE_ERR
    );
    if (!auth.success) return auth.response;

    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "safe_delete_pet_food",
      {
        p_food_id: id,
        p_actor_id: auth.session.userId,
      }
    );

    let resultMode: PetDeleteMode;
    let foodName = "";

    if (!rpcError && rpcData) {
      const payload = rpcData as {
        id: string;
        name: string;
        mode: PetDeleteMode;
      };
      resultMode = payload.mode;
      foodName = payload.name;
    } else if (rpcError?.message?.includes("FOOD_NOT_FOUND")) {
      return apiError("Không tìm thấy thực phẩm yêu cầu.", HttpStatus.NOT_FOUND);
    } else if (rpcError?.code === "PGRST202") {
      // Fallback 2-mode delete an toàn nếu migration Part 2 chưa được chạy
      const { data: foodRow, error: foodErr } = await supabase
        .from("pet_foods")
        .select("id, name, sales_count")
        .eq("id", id)
        .eq("is_deleted", false)
        .maybeSingle();

      if (foodErr) {
        return apiError("Không thể kiểm tra thông tin thực phẩm.", {
          cause: foodErr,
        });
      }
      if (!foodRow) {
        return apiError(
          "Không tìm thấy thực phẩm yêu cầu.",
          HttpStatus.NOT_FOUND
        );
      }

      foodName = foodRow.name;

      const [bagRes, ordersRes] = await Promise.all([
        supabase
          .from("student_pet_foods")
          .select("id", { count: "exact", head: true })
          .eq("food_id", id),
        supabase
          .from("pet_shop_orders")
          .select("id", { count: "exact", head: true })
          .eq("food_id", id),
      ]);

      if (bagRes.error || ordersRes.error) {
        return apiError("Không thể kiểm tra lịch sử mua của thực phẩm.", {
          cause: bagRes.error || ordersRes.error,
        });
      }

      const hasPurchases =
        (foodRow.sales_count ?? 0) > 0 ||
        (bagRes.count ?? 0) > 0 ||
        (ordersRes.count ?? 0) > 0;

      const softDeleteFood = async () => {
        const now = new Date().toISOString();
        const { error: softErr } = await supabase
          .from("pet_foods")
          .update({
            is_deleted: true,
            is_active: false,
            deleted_at: now,
            deleted_by: auth.session.userId,
            updated_at: now,
            updated_by: auth.session.userId,
          })
          .eq("id", id);

        if (softErr) throw softErr;
        return "SOFT_DELETED" as const;
      };

      if (hasPurchases) {
        resultMode = await softDeleteFood();
      } else {
        const { error: deleteErr } = await supabase
          .from("pet_foods")
          .delete()
          .eq("id", id);

        if (deleteErr) {
          if (deleteErr.code === PostgresErrorCode.FOREIGN_KEY_VIOLATION) {
            resultMode = await softDeleteFood();
          } else {
            return apiError("Không thể xóa thực phẩm.", { cause: deleteErr });
          }
        } else {
          resultMode = "HARD_DELETED";
        }
      }
    } else {
      console.error(
        "DELETE /api/teacher/pets/foods/[id] rpc error:",
        rpcError?.message
      );
      return apiError("Không thể xóa thực phẩm.", { cause: rpcError });
    }

    revalidateFoodPaths();

    const responseData: DeletePetItemResponse = { id, mode: resultMode };
    const message =
      resultMode === "SOFT_DELETED"
        ? `Đã ẩn và xóa mềm thực phẩm "${foodName}" (giữ nguyên túi đồ học sinh đã mua).`
        : `Đã xóa vĩnh viễn thực phẩm "${foodName}".`;

    return apiSuccess(responseData, message);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("DELETE /api/teacher/pets/foods/[id] error:", err.message);
    return apiError("Không thể xóa thực phẩm.", { cause: error });
  }
}
