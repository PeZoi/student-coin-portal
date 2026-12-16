import { revalidatePath } from "next/cache";
import { AppRoutes } from "@/constants";
import {
  buyPetSchema,
  mapPetRpcError,
} from "@/features/student/pets/schemas/studentPetSchemas";
import { BuyPetResponse } from "@/features/student/pets/services/studentPetService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

export async function POST(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, buyPetSchema);
    if (!validation.success) return validation.response;

    const { data, error } = await supabase.rpc("buy_pet", {
      p_student_id: auth.session.userId,
      p_pet_id: validation.data.petId,
    });

    if (error) {
      const mapped = mapPetRpcError(
        error.message,
        "Không thể mua thú cưng. Vui lòng thử lại."
      );
      return apiError(mapped.message, mapped.status);
    }

    const result = data as BuyPetResponse;
    revalidatePath(AppRoutes.STUDENT.PETS);
    revalidatePath(AppRoutes.STUDENT.PET_SHOP);
    revalidatePath(AppRoutes.STUDENT.DASHBOARD);
    return apiSuccess(
      result,
      `Chúc mừng! Bé đã đón ${result.pet_name} về Túi đồ thành công!`
    );
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("POST /api/student/pets/buy-pet error:", err.message);
    return apiError("Không thể thực hiện giao dịch mua thú cưng.", { cause: error });
  }
}
