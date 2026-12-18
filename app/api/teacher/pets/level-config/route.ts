import { revalidatePath } from "next/cache";
import { AppRoutes } from "@/constants";
import { UserRole } from "@/constants/auth";
import { updateLevelConfigSchema } from "@/features/teacher/manage-pets/schemas/petManagementSchemas";
import { getPetLevelConfigServer } from "@/features/teacher/manage-pets/services/petManagementServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";
import { invalidateSystemSettingCache } from "@/lib/system/serverConfig";

const MANAGE_PET_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const MANAGE_LEVEL_ACCESS_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền xem cấu hình Level thú cưng.";
const MANAGE_LEVEL_MUTATE_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền thay đổi cấu hình Level.";

export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_PET_ROLES,
      MANAGE_LEVEL_ACCESS_ERR
    );
    if (!auth.success) return auth.response;

    const payload = await getPetLevelConfigServer();
    const res = apiSuccess(payload);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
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
      MANAGE_PET_ROLES,
      MANAGE_LEVEL_MUTATE_ERR
    );
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, updateLevelConfigSchema);
    if (!validation.success) return validation.response;

    const { twoLevel, threeLevel, petSetting } = validation.data;

    const rowsToUpsert = [
      ...twoLevel.stages.map((s, idx) => ({
        evolution_stages: 2,
        level: s.level,
        title: `Cấp ${s.level}`,
        required_exp: idx === 0 ? 0 : s.requiredExp,
        required_coins: idx === 0 ? 0 : s.requiredCoins,
        note: "",
      })),
      ...threeLevel.stages.map((s, idx) => ({
        evolution_stages: 3,
        level: s.level,
        title: `Cấp ${s.level}`,
        required_exp: idx === 0 ? 0 : s.requiredExp,
        required_coins: idx === 0 ? 0 : s.requiredCoins,
        note: "",
      })),
    ];

    const { error: rpcError } = await supabase.rpc(
      "update_pet_level_config_and_setting",
      {
        p_configs: rowsToUpsert,
        p_pet_setting: petSetting,
        p_actor_id: auth.session.userId,
      }
    );

    if (rpcError) {
      console.error(
        "PUT /api/teacher/pets/level-config rpc error:",
        rpcError.message
      );
      return apiError("Không thể lưu cấu hình Level & tỷ lệ quy đổi Xu → EXP.", {
        cause: rpcError,
      });
    }

    invalidateSystemSettingCache("pet_setting");
    invalidateSystemSettingCache("__all_public_configs__");

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "UPDATE_PET_LEVEL_CONFIG",
      entityType: "system_settings",
      entityId: "pet_setting",
      description: `Cập nhật cấu hình Level thú cưng & tỷ lệ quy đổi Xu → EXP (${petSetting.coin_to_exp_ratio} EXP/xu).`,
      newValues: {
        twoLevel: twoLevel.stages,
        threeLevel: threeLevel.stages,
        petSetting,
      },
      req,
    });

    revalidatePath(AppRoutes.TEACHER.PET_MANAGEMENT);
    revalidatePath(AppRoutes.STUDENT.PET_SHOP);
    revalidatePath(AppRoutes.STUDENT.PETS);
    revalidatePath(AppRoutes.STUDENT.DASHBOARD);

    return apiSuccess(
      null,
      "Đã lưu cấu hình Level & Tỷ lệ quy đổi Xu → EXP!"
    );
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("PUT /api/teacher/pets/level-config error:", err.message);
    return apiError("Không thể lưu cấu hình Level.", { cause: error });
  }
}
