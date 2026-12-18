import {
  PetOrderItemTypeEnum,
  TABLE_PAGINATION_DEFAULTS,
  UserRole,
} from "@/constants";
import { getPetPurchaseOrdersServer } from "@/features/teacher/manage-pets/services/petManagementServerService";
import { PetPurchaseItemType } from "@/features/teacher/manage-pets/types";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";

const MANAGE_PET_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const MANAGE_ORDERS_ACCESS_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền xem lịch sử mua thú cưng.";

export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_PET_ROLES,
      MANAGE_ORDERS_ACCESS_ERR
    );
    if (!auth.success) return auth.response;

    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page") ?? "1") || 1;
    const pageSize =
      Number(
        searchParams.get("pageSize") ?? String(TABLE_PAGINATION_DEFAULTS.PAGE_SIZE)
      ) || TABLE_PAGINATION_DEFAULTS.PAGE_SIZE;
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

    const res = apiSuccess(orders);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("GET /api/teacher/pets/orders error:", err.message);
    return apiError("Không thể tải lịch sử mua thú cưng và thực phẩm.", {
      cause: error,
    });
  }
}
