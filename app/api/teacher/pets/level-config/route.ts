import { revalidatePath } from "next/cache";
import { AppRoutes } from "@/constants";
import { UserRole } from "@/constants/auth";
import { updateLevelConfigSchema } from "@/features/teacher/pet-management/schemas/petManagementSchemas";
import { getPetLevelConfigServer } from "@/features/teacher/pet-management/services/petManagementServerService";
import { invalidateSystemSettingCache } from "@/lib/system/serverConfig";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeRequest, authorizeTeacherRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

const ADMIN_ONLY_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền thay đổi cấu hình Level.";

export async function GET(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(req);
    if (!auth.success) return auth.response;

    const payload = await getPetLevelConfigServer();
    return apiSuccess(payload);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("GET /api/teacher/pets/level-config error:", err.message);
    return apiError("Không thể tải cấu hình Level thú cưng.", { cause: error });
  }
}

export async function PUT(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN, UserRole.SUPER_TEACHER],
      ADMIN_ONLY_ERR
    );
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, updateLevelConfigSchema);
    if (!validation.success) return validation.response;

    const { twoLevel, threeLevel, petSetting } = validation.data;
    const now = new Date().toISOString();

    const rowsToUpsert = [
      ...twoLevel.stages.map((s, idx) => ({
        evolution_stages: 2,
        level: s.level,
        title: s.title,
        required_exp: idx === 0 ? 0 : s.requiredExp,
        required_coins: idx === 0 ? 0 : s.requiredCoins,
        note: s.note,
        updated_by: auth.session.userId,
        updated_at: now,
      })),
      ...threeLevel.stages.map((s, idx) => ({
        evolution_stages: 3,
        level: s.level,
        title: s.title,
        required_exp: idx === 0 ? 0 : s.requiredExp,
        required_coins: idx === 0 ? 0 : s.requiredCoins,
        note: s.note,
        updated_by: auth.session.userId,
        updated_at: now,
      })),
    ];

    const [levelsRes, settingRes] = await Promise.all([
      supabase
        .from("pet_level_configs")
        .upsert(rowsToUpsert, { onConflict: "evolution_stages,level" }),
      supabase.from("system_settings").upsert(
        {
          key: "pet_setting",
          value: petSetting,
          description:
            "Cấu hình tỷ lệ quy đổi Xu -> EXP thụ động cho thú cưng xuất trận và tính năng Gacha tặng thú cưng khởi đầu",
          is_public: true,
          updated_by: auth.session.userId,
          updated_at: now,
        },
        { onConflict: "key" }
      ),
    ]);

    if (levelsRes.error) {
      console.error(
        "PUT /api/teacher/pets/level-config levels error:",
        levelsRes.error.message
      );
      return apiError("Không thể lưu cấu hình mốc EXP tiến hóa.", { cause: levelsRes.error });
    }

    if (settingRes.error) {
      console.error(
        "PUT /api/teacher/pets/level-config setting error:",
        settingRes.error.message
      );
      return apiError("Không thể lưu cấu hình tỷ lệ quy đổi Xu → EXP.", { cause: settingRes.error });
    }

    invalidateSystemSettingCache("pet_setting");
    invalidateSystemSettingCache("__all_public_configs__");

    const updated = await getPetLevelConfigServer();
    revalidatePath(AppRoutes.TEACHER.PET_MANAGEMENT);
    revalidatePath(AppRoutes.STUDENT.PET_SHOP);
    revalidatePath(AppRoutes.STUDENT.PETS);
    revalidatePath(AppRoutes.STUDENT.DASHBOARD);
    return apiSuccess(
      updated,
      "Đã lưu cấu hình Level & Tỷ lệ quy đổi Xu → EXP!"
    );
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("PUT /api/teacher/pets/level-config error:", err.message);
    return apiError("Không thể lưu cấu hình Level.", { cause: error });
  }
}
