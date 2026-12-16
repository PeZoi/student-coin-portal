import { revalidatePath } from "next/cache";
import { AppRoutes } from "@/constants";
import {
  buyFoodSchema,
  mapPetRpcError,
} from "@/features/student/pets/schemas/studentPetSchemas";
import { BuyFoodResponse } from "@/features/student/pets/services/studentPetService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

export async function POST(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, buyFoodSchema);
    if (!validation.success) return validation.response;

    const { data, error } = await supabase.rpc("buy_pet_food", {
      p_student_id: auth.session.userId,
      p_food_id: validation.data.foodId,
      p_quantity: validation.data.quantity,
    });

    if (error) {
      const mapped = mapPetRpcError(
        error.message,
        "Không thể mua thực phẩm. Vui lòng thử lại."
      );
      return apiError(mapped.message, mapped.status);
    }

    const result = data as BuyFoodResponse;
    revalidatePath(AppRoutes.STUDENT.PETS);
    revalidatePath(AppRoutes.STUDENT.PET_SHOP);
    revalidatePath(AppRoutes.STUDENT.DASHBOARD);
    return apiSuccess(
      result,
      `Đã mua ${result.food_name} và cất vào Túi đồ!`
    );
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("POST /api/student/pets/buy-food error:", err.message);
    return apiError("Không thể thực hiện giao dịch mua thực phẩm.", { cause: error });
  }
}
