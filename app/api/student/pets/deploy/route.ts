import { revalidatePath } from "next/cache";
import { AppRoutes } from "@/constants";
import {
  deployPetSchema,
  mapPetRpcError,
} from "@/features/student/pets/schemas/studentPetSchemas";
import { DeployPetResponse } from "@/features/student/pets/services/studentPetService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

export async function POST(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, deployPetSchema);
    if (!validation.success) return validation.response;

    const { data, error } = await supabase.rpc("deploy_student_pet", {
      p_student_id: auth.session.userId,
      p_pet_id: validation.data.petId,
    });

    if (error) {
      const mapped = mapPetRpcError(
        error.message,
        "Không thể đổi thú cưng xuất trận."
      );
      return apiError(mapped.message, mapped.status);
    }

    const result = data as DeployPetResponse;
    revalidatePath(AppRoutes.STUDENT.PETS);
    revalidatePath(AppRoutes.STUDENT.DASHBOARD);
    return apiSuccess(
      result,
      `${result.pet_name} đã sẵn sàng xuất trận đồng hành cùng con!`
    );
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("POST /api/student/pets/deploy error:", err.message);
    return apiError("Không thể đổi thú cưng xuất trận.", { cause: error });
  }
}
