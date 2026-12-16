import { PetOrderItemTypeEnum } from "@/constants";
import { getPetPurchaseOrdersServer } from "@/features/teacher/pet-management/services/petManagementServerService";
import { PetPurchaseItemType } from "@/features/teacher/pet-management/types";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";

export async function GET(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(req);
    if (!auth.success) return auth.response;

    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(searchParams.get("pageSize") ?? "10") || 10;
    const rawType = searchParams.get("itemType") ?? "all";
    const itemType: "all" | PetPurchaseItemType =
      rawType === PetOrderItemTypeEnum.PET ||
      rawType === PetOrderItemTypeEnum.FOOD
        ? rawType
        : "all";
    const classId = searchParams.get("classId") ?? "all";
    const search = searchParams.get("search") ?? "";

    const orders = await getPetPurchaseOrdersServer({
      page,
      pageSize,
      itemType,
      classId,
      search,
    });
    return apiSuccess(orders);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("GET /api/teacher/pets/orders error:", err.message);
    return apiError("Không thể tải lịch sử mua thú cưng và thực phẩm.", { cause: error });
  }
}
