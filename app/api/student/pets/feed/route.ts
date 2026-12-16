import { revalidatePath } from "next/cache";
import { AppRoutes } from "@/constants";
import {
  feedPetSchema,
  mapPetRpcError,
} from "@/features/student/pets/schemas/studentPetSchemas";
import { FeedPetApiResult } from "@/features/student/pets/types";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

export async function POST(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, feedPetSchema);
    if (!validation.success) return validation.response;

    const { data, error } = await supabase.rpc("feed_student_pet", {
      p_student_id: auth.session.userId,
      p_pet_id: validation.data.petId,
      p_food_id: validation.data.foodId,
    });

    if (error) {
      const mapped = mapPetRpcError(
        error.message,
        "Không thể cho thú cưng ăn lúc này."
      );
      return apiError(mapped.message, mapped.status);
    }

    const result = data as FeedPetApiResult;

    if (result.evolved) {
      const { error: notifErr } = await supabase.from("notifications").insert({
        user_id: auth.session.userId,
        title: `${result.previous_name} đã tiến hóa lên Cấp ${result.new_stage}!`,
        content: `Nhờ được bạn chăm sóc chu đáo, ${result.previous_name} đã tiến hóa thành ${result.new_name}!`,
        type: "pet_evolved",
        icon_type: "sparkles",
        reference_type: "student_pets",
        reference_id: validation.data.petId,
      });

      if (notifErr) {
        console.error(
          "POST /api/student/pets/feed notification error:",
          notifErr.message
        );
      }
    }

    revalidatePath(AppRoutes.STUDENT.PETS);
    revalidatePath(AppRoutes.STUDENT.DASHBOARD);
    return apiSuccess(result);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("POST /api/student/pets/feed error:", err.message);
    return apiError("Không thể cho thú cưng ăn.", { cause: error });
  }
}
