import { revalidatePath } from "next/cache";
import { AppRoutes, HttpStatus } from "@/constants";
import { mapPetRpcError } from "@/features/student/pets/schemas/studentPetSchemas";
import { StarterGachaResult } from "@/features/student/pets/types";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";
import { getPetSettingConfig } from "@/lib/system/serverConfig";

export async function POST(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const petSetting = await getPetSettingConfig();
    if (!petSetting.enable_starter_pet_gacha) {
      return apiError(
        "Tính năng tặng thú cưng khởi đầu hiện đang tạm tắt.",
        HttpStatus.FORBIDDEN
      );
    }

    const { data, error } = await supabase.rpc("claim_starter_pet_gacha", {
      p_student_id: auth.session.userId,
    });

    if (error) {
      const mapped = mapPetRpcError(
        error.message,
        "Không thể mở quà thú cưng khởi đầu."
      );
      return apiError(mapped.message, mapped.status);
    }

    const result = data as StarterGachaResult;
    revalidatePath(AppRoutes.STUDENT.PETS);
    revalidatePath(AppRoutes.STUDENT.PET_SHOP);
    revalidatePath(AppRoutes.STUDENT.DASHBOARD);
    return apiSuccess(
      result,
      `Chúc mừng con đã nhận được ${result.pet.name}!`
    );
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("POST /api/student/pets/claim-starter error:", err.message);
    return apiError("Không thể mở hộp quà thú cưng khởi đầu.", { cause: error });
  }
}
