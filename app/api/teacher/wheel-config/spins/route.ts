import { unstable_rethrow } from "next/navigation";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import {
  HttpStatus,
  UserRole,
  WHEEL_CONSTANTS,
  WHEEL_PRIZE_TYPES,
  WheelPrizeTypeValue,
} from "@/constants";
import { getWheelSpinHistoryPageServer } from "@/features/teacher/wheel-management/services/wheelServerService";

const MANAGE_WHEEL_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const VALID_PRIZE_TYPES = new Set<string>(Object.values(WHEEL_PRIZE_TYPES));

function parsePositiveInt(raw: string | null, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * GET /api/teacher/wheel-config/spins
 * Lấy lịch sử lượt quay thực tế của học sinh có phân trang cursor/offset & lọc (CHỈ ADMIN & SUPER_TEACHER)
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_WHEEL_ROLES,
      "Bạn không có quyền truy cập lịch sử vòng quay may mắn."
    );
    if (!auth.success) {
      return auth.response;
    }

    const url = new URL(req.url);
    const page = parsePositiveInt(url.searchParams.get("page"), 1);
    const limit = Math.min(
      WHEEL_CONSTANTS.MAX_SPINS_PAGE_LIMIT,
      parsePositiveInt(
        url.searchParams.get("limit"),
        WHEEL_CONSTANTS.RECENT_WINNERS_LIMIT
      )
    );
    const cursor = url.searchParams.get("cursor")?.trim() || undefined;
    const search = url.searchParams.get("search")?.trim() || undefined;
    const rawPrizeType = url.searchParams.get("prizeType")?.trim() || "all";
    const prizeType: "all" | WheelPrizeTypeValue = VALID_PRIZE_TYPES.has(
      rawPrizeType
    )
      ? (rawPrizeType as WheelPrizeTypeValue)
      : "all";

    const historyPage = await getWheelSpinHistoryPageServer({
      page,
      limit,
      cursor,
      search,
      prizeType,
    });

    const res = apiSuccess(historyPage);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại GET /api/teacher/wheel-config/spins:", error.message);
    return apiError(
      "Đã xảy ra lỗi máy chủ khi tải lịch sử vòng quay.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { cause: err }
    );
  }
}
