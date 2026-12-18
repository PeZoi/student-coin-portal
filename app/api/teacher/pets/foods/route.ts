import { revalidatePath } from "next/cache";
import {
  AppRoutes,
  DEFAULT_FOOD_DESCRIPTION,
  DEFAULT_NEW_ITEM_SORT_ORDER,
  HttpStatus,
} from "@/constants";
import { UserRole } from "@/constants/auth";
import { createOrUpdateFoodSchema } from "@/features/teacher/manage-pets/schemas/petManagementSchemas";
import {
  getManagedFoodsServer,
  mapDbFoodToManagedItem,
} from "@/features/teacher/manage-pets/services/petManagementServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

const MANAGE_PET_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const MANAGE_FOOD_ACCESS_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền truy cập danh sách thực phẩm thú cưng.";
const MANAGE_FOOD_MUTATE_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền thêm hoặc chỉnh sửa thực phẩm.";

export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_PET_ROLES,
      MANAGE_FOOD_ACCESS_ERR
    );
    if (!auth.success) return auth.response;

    const foods = await getManagedFoodsServer();
    const res = apiSuccess(foods);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("GET /api/teacher/pets/foods error:", err.message);
    return apiError("Không thể tải danh sách thực phẩm.", { cause: error });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_PET_ROLES,
      MANAGE_FOOD_MUTATE_ERR
    );
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, createOrUpdateFoodSchema);
    if (!validation.success) return validation.response;

    const {
      name,
      filename,
      size,
      expGain,
      priceCoins,
      description,
      colorTheme,
      isActive,
    } = validation.data;

    const code = `food-${Date.now()}`;
    const { data: inserted, error: insertErr } = await supabase
      .from("pet_foods")
      .insert({
        code,
        name: name.trim(),
        filename: filename.trim(),
        size,
        exp_gain: expGain,
        price_coins: priceCoins,
        description: description.trim() || DEFAULT_FOOD_DESCRIPTION,
        color_theme: colorTheme,
        is_active: isActive,
        sort_order: DEFAULT_NEW_ITEM_SORT_ORDER,
        created_by: auth.session.userId,
        updated_by: auth.session.userId,
      })
      .select(
        "id, name, filename, size, exp_gain, price_coins, description, color_theme, is_active, sales_count"
      )
      .single();

    if (insertErr || !inserted) {
      console.error("POST /api/teacher/pets/foods error:", insertErr?.message);
      return apiError("Không thể thêm thực phẩm mới.", { cause: insertErr });
    }

    const mapped = mapDbFoodToManagedItem(inserted);
    revalidatePath(AppRoutes.TEACHER.PET_MANAGEMENT);
    revalidatePath(AppRoutes.STUDENT.PET_SHOP);
    revalidatePath(AppRoutes.STUDENT.PETS);
    return apiSuccess(
      mapped,
      `Đã thêm thực phẩm mới "${mapped.name}".`,
      HttpStatus.CREATED
    );
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("POST /api/teacher/pets/foods error:", err.message);
    return apiError("Không thể thêm thực phẩm mới.", { cause: error });
  }
}
