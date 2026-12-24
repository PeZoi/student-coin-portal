import { revalidatePath } from "next/cache";
import {
  AppRoutes,
  HttpStatus,
  normalizeEvolutionStages,
  normalizeSpriteTier,
  PostgresErrorCode,
} from "@/constants";
import { UserRole } from "@/constants/auth";
import { patchPetSchema } from "@/features/teacher/manage-pets/schemas/petManagementSchemas";
import { mapDbPetToManagedItem } from "@/features/teacher/manage-pets/services/petManagementServerService";
import {
  DeletePetItemResponse,
  ManagedPetItem,
  PetDeleteMode,
  PetElement,
} from "@/features/teacher/manage-pets/types";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const MANAGE_PET_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const MANAGE_PET_MUTATE_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền chỉnh sửa thú cưng.";
const MANAGE_PET_DELETE_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền xóa thú cưng.";

function revalidatePetPaths() {
  revalidatePath(AppRoutes.TEACHER.PET_MANAGEMENT);
  revalidatePath(AppRoutes.STUDENT.PET_SHOP);
  revalidatePath(AppRoutes.STUDENT.PETS);
  revalidatePath(AppRoutes.STUDENT.DASHBOARD);
}

export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã thú cưng không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      MANAGE_PET_ROLES,
      MANAGE_PET_MUTATE_ERR
    );
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, patchPetSchema);
    if (!validation.success) return validation.response;

    const patch = validation.data;
    const isEvolutionUpdate =
      patch.evolutions !== undefined || patch.evolutionStages !== undefined;

    // Fast path: 1 round-trip duy nhất cho toggle isActive, sửa giá inline hoặc sửa tên/nguyên tố
    if (!isEvolutionUpdate) {
      const updatePayload: Record<string, unknown> = {
        updated_by: auth.session.userId,
        updated_at: new Date().toISOString(),
      };

      if (patch.name !== undefined) updatePayload.name = patch.name.trim();
      if (patch.element !== undefined) updatePayload.element = patch.element;
      if (patch.priceCoins !== undefined) {
        updatePayload.price_coins = patch.priceCoins;
      }
      if (patch.isActive !== undefined) updatePayload.is_active = patch.isActive;

      const { data: updatedPet, error: updateErr } = await supabase
        .from("pets")
        .update(updatePayload)
        .eq("id", id)
        .eq("is_deleted", false)
        .select("id, name, element, price_coins, is_active")
        .maybeSingle();

      if (updateErr) {
        console.error("PATCH /api/teacher/pets/[id] error:", updateErr.message);
        return apiError("Không thể cập nhật thông tin thú cưng.", {
          cause: updateErr,
        });
      }

      if (!updatedPet) {
        return apiError("Không tìm thấy thú cưng yêu cầu.", HttpStatus.NOT_FOUND);
      }

      revalidatePetPaths();
      return apiSuccess(
        {
          id: updatedPet.id,
          name: updatedPet.name,
          element: updatedPet.element as PetElement,
          priceCoins: updatedPet.price_coins,
          isActive: updatedPet.is_active,
        },
        `Đã cập nhật thú cưng "${updatedPet.name}".`
      );
    }

    // Full path (có thay đổi evolutions / evolutionStages): dùng RPC transaction 1 round-trip
    const stagesCount = normalizeEvolutionStages(patch.evolutionStages);
    const normalizedEvolutions = patch.evolutions
      ? patch.evolutions.slice(0, stagesCount).map((evo, idx) => ({
          stage: (idx + 1) as 1 | 2 | 3,
          name: evo.name.trim(),
          spriteId: evo.spriteId,
          spriteTier: normalizeSpriteTier(evo.spriteTier),
        }))
      : null;

    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "upsert_pet_with_evolutions",
      {
        p_pet_id: id,
        p_code: null,
        p_name: patch.name !== undefined ? patch.name.trim() : null,
        p_element: patch.element ?? null,
        p_price_coins: patch.priceCoins ?? null,
        p_evolution_stages: patch.evolutionStages ?? null,
        p_is_active: patch.isActive ?? null,
        p_sort_order: null,
        p_evolutions: normalizedEvolutions,
        p_actor_id: auth.session.userId,
      }
    );

    let mapped: ManagedPetItem;

    if (!rpcError && rpcData) {
      mapped = rpcData as ManagedPetItem;
    } else if (rpcError?.message?.includes("PET_NOT_FOUND")) {
      return apiError("Không tìm thấy thú cưng yêu cầu.", HttpStatus.NOT_FOUND);
    } else if (rpcError?.message?.includes("CANNOT_REDUCE_EVOLUTION_STAGES")) {
      return apiError(
        "Không thể giảm số bậc tiến hóa của thú cưng đã có học sinh sở hữu.",
        HttpStatus.BAD_REQUEST
      );
    } else if (rpcError?.code === "PGRST202") {
      // Fallback an toàn nếu migration Part 2 chưa được chạy trên DB
      const { data: currentPet, error: fetchCurrentErr } = await supabase
        .from("pets")
        .select("id, name, evolution_stages, owners_count")
        .eq("id", id)
        .eq("is_deleted", false)
        .maybeSingle();

      if (fetchCurrentErr) {
        return apiError("Không thể kiểm tra thông tin thú cưng.", {
          cause: fetchCurrentErr,
        });
      }
      if (!currentPet) {
        return apiError("Không tìm thấy thú cưng yêu cầu.", HttpStatus.NOT_FOUND);
      }

      if (
        patch.evolutionStages !== undefined &&
        patch.evolutionStages < currentPet.evolution_stages
      ) {
        const { count: ownedCount } = await supabase
          .from("student_pets")
          .select("id", { count: "exact", head: true })
          .eq("pet_id", id);

        if ((currentPet.owners_count ?? 0) > 0 || (ownedCount ?? 0) > 0) {
          return apiError(
            "Không thể giảm số bậc tiến hóa của thú cưng đã có học sinh sở hữu.",
            HttpStatus.BAD_REQUEST
          );
        }
      }

      const updatePayload: Record<string, unknown> = {
        updated_by: auth.session.userId,
        updated_at: new Date().toISOString(),
      };
      if (patch.name !== undefined) updatePayload.name = patch.name.trim();
      if (patch.element !== undefined) updatePayload.element = patch.element;
      if (patch.priceCoins !== undefined) {
        updatePayload.price_coins = patch.priceCoins;
      }
      if (patch.evolutionStages !== undefined) {
        updatePayload.evolution_stages = patch.evolutionStages;
      }
      if (patch.isActive !== undefined) updatePayload.is_active = patch.isActive;

      const { data: updatedPet, error: updateErr } = await supabase
        .from("pets")
        .update(updatePayload)
        .eq("id", id)
        .eq("is_deleted", false)
        .select(
          "id, name, element, price_coins, evolution_stages, is_active, owners_count"
        )
        .maybeSingle();

      if (updateErr || !updatedPet) {
        console.error("PATCH /api/teacher/pets/[id] fallback error:", updateErr?.message);
        return apiError("Không thể cập nhật thông tin thú cưng.", {
          cause: updateErr,
        });
      }

      if (normalizedEvolutions && normalizedEvolutions.length >= 1) {
        const safeStagesCount = normalizeEvolutionStages(
          updatedPet.evolution_stages
        );
        const rowsToUpsert = normalizedEvolutions
          .slice(0, safeStagesCount)
          .map((evo) => ({
            pet_id: id,
            stage: evo.stage,
            name: evo.name || `${updatedPet.name} Lv.${evo.stage}`,
            sprite_id: evo.spriteId,
            sprite_tier: evo.spriteTier,
          }));

        const { error: upsertEvoErr } = await supabase
          .from("pet_evolutions")
          .upsert(rowsToUpsert, { onConflict: "pet_id,stage" });

        if (upsertEvoErr) {
          console.error("PATCH pet_evolutions upsert error:", upsertEvoErr.message);
          return apiError("Không thể cập nhật các bậc tiến hóa.", {
            cause: upsertEvoErr,
          });
        }

        if (safeStagesCount < 3) {
          await supabase
            .from("pet_evolutions")
            .delete()
            .eq("pet_id", id)
            .gt("stage", safeStagesCount);
        }

        mapped = mapDbPetToManagedItem({
          ...updatedPet,
          pet_evolutions: rowsToUpsert.map((row) => ({
            stage: row.stage,
            name: row.name,
            sprite_id: row.sprite_id,
            sprite_tier: row.sprite_tier,
          })),
        });
      } else {
        const { data: fullRow, error: fetchErr } = await supabase
          .from("pets")
          .select(
            "id, name, element, price_coins, evolution_stages, is_active, owners_count, pet_evolutions(stage, name, sprite_id, sprite_tier)"
          )
          .eq("id", id)
          .single();

        if (fetchErr || !fullRow) {
          return apiError(
            "Đã cập nhật nhưng không thể tải lại thông tin thú cưng.",
            { cause: fetchErr }
          );
        }

        mapped = mapDbPetToManagedItem(
          fullRow as unknown as Parameters<typeof mapDbPetToManagedItem>[0]
        );
      }
    } else {
      console.error("PATCH /api/teacher/pets/[id] rpc error:", rpcError?.message);
      return apiError("Không thể cập nhật thông tin thú cưng.", {
        cause: rpcError,
      });
    }

    revalidatePetPaths();
    return apiSuccess(mapped, `Đã cập nhật thú cưng "${mapped.name}".`);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("PATCH /api/teacher/pets/[id] error:", err.message);
    return apiError("Không thể cập nhật thú cưng.", { cause: error });
  }
}

export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã thú cưng không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      MANAGE_PET_ROLES,
      MANAGE_PET_DELETE_ERR
    );
    if (!auth.success) return auth.response;

    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "safe_delete_pet",
      {
        p_pet_id: id,
        p_actor_id: auth.session.userId,
      }
    );

    let resultMode: PetDeleteMode;
    let petName = "";

    if (!rpcError && rpcData) {
      const payload = rpcData as {
        id: string;
        name: string;
        mode: PetDeleteMode;
      };
      resultMode = payload.mode;
      petName = payload.name;
    } else if (rpcError?.message?.includes("PET_NOT_FOUND")) {
      return apiError("Không tìm thấy thú cưng yêu cầu.", HttpStatus.NOT_FOUND);
    } else if (rpcError?.code === "PGRST202") {
      // Fallback 2-mode delete an toàn nếu migration Part 2 chưa được chạy
      const { data: petRow, error: petErr } = await supabase
        .from("pets")
        .select("id, name, owners_count")
        .eq("id", id)
        .eq("is_deleted", false)
        .maybeSingle();

      if (petErr) {
        return apiError("Không thể kiểm tra thông tin thú cưng.", {
          cause: petErr,
        });
      }
      if (!petRow) {
        return apiError("Không tìm thấy thú cưng yêu cầu.", HttpStatus.NOT_FOUND);
      }

      petName = petRow.name;

      const [ownedRes, ordersRes] = await Promise.all([
        supabase
          .from("student_pets")
          .select("id", { count: "exact", head: true })
          .eq("pet_id", id),
        supabase
          .from("pet_shop_orders")
          .select("id", { count: "exact", head: true })
          .eq("pet_id", id),
      ]);

      if (ownedRes.error || ordersRes.error) {
        return apiError("Không thể kiểm tra lịch sử mua của thú cưng.", {
          cause: ownedRes.error || ordersRes.error,
        });
      }

      const hasPurchases =
        (petRow.owners_count ?? 0) > 0 ||
        (ownedRes.count ?? 0) > 0 ||
        (ordersRes.count ?? 0) > 0;

      const softDeletePet = async () => {
        const now = new Date().toISOString();
        const { error: softErr } = await supabase
          .from("pets")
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
        resultMode = await softDeletePet();
      } else {
        // Không xóa pet_evolutions trước: DB đã có ON DELETE CASCADE
        const { error: deleteErr } = await supabase
          .from("pets")
          .delete()
          .eq("id", id);

        if (deleteErr) {
          // Race condition: học sinh vừa mua xong -> tự động chuyển sang xóa mềm an toàn
          if (deleteErr.code === PostgresErrorCode.FOREIGN_KEY_VIOLATION) {
            resultMode = await softDeletePet();
          } else {
            return apiError("Không thể xóa thú cưng.", { cause: deleteErr });
          }
        } else {
          resultMode = "HARD_DELETED";
        }
      }
    } else {
      console.error("DELETE /api/teacher/pets/[id] rpc error:", rpcError?.message);
      return apiError("Không thể xóa thú cưng.", { cause: rpcError });
    }

    revalidatePetPaths();

    const responseData: DeletePetItemResponse = { id, mode: resultMode };
    const message =
      resultMode === "SOFT_DELETED"
        ? `Đã ẩn và xóa mềm thú cưng "${petName}" (giữ nguyên dữ liệu học sinh đã mua).`
        : `Đã xóa vĩnh viễn thú cưng "${petName}".`;

    return apiSuccess(responseData, message);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("DELETE /api/teacher/pets/[id] error:", err.message);
    return apiError("Không thể xóa thú cưng.", { cause: error });
  }
}
