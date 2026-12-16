import { revalidatePath } from "next/cache";
import { AppRoutes } from "@/constants";
import {
  ackEvolutionSchema,
  mapPetRpcError,
} from "@/features/student/pets/schemas/studentPetSchemas";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

export async function POST(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, ackEvolutionSchema);
    if (!validation.success) return validation.response;

    const { data, error } = await supabase.rpc("acknowledge_pet_evolution", {
      p_student_id: auth.session.userId,
      p_student_pet_id: validation.data.studentPetId,
    });

    if (error) {
      const mapped = mapPetRpcError(
        error.message,
        "Không thể xác nhận thông báo tiến hóa."
      );
      return apiError(mapped.message, mapped.status);
    }

    revalidatePath(AppRoutes.STUDENT.PETS);
    revalidatePath(AppRoutes.STUDENT.PET_SHOP);
    revalidatePath(AppRoutes.STUDENT.DASHBOARD);
    return apiSuccess(data);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("POST /api/student/pets/ack-evolution error:", err.message);
    return apiError("Không thể xác nhận tiến hóa.", { cause: error });
  }
}
