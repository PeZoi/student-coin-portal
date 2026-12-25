import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import {
  DEFAULT_STUDENT_MISSIONS_PAGE_SIZE,
  getStudentMissionsPageServer,
} from "@/features/student/missions/services/studentMissionServerService";
import { MissionFilter } from "@/features/student/missions/types";

const ALLOWED_TABS: readonly MissionFilter[] = [
  "pending",
  "completed",
  "overdue",
];

function parseTabParam(raw: string | null): MissionFilter {
  if (raw && ALLOWED_TABS.includes(raw as MissionFilter)) {
    return raw as MissionFilter;
  }
  return "pending";
}

function parsePositiveInt(raw: string | null, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}

/**
 * GET /api/student/missions?tab=pending|completed|overdue&page=1&limit=15
 * Lấy danh sách bài tập rút gọn có phân trang server + counts chính xác cho 3 tab
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(req, [
      UserRole.STUDENT,
      UserRole.TEACHER,
      UserRole.SUPER_TEACHER,
      UserRole.ADMIN,
    ]);
    if (!auth.success) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const tab = parseTabParam(searchParams.get("tab"));
    const page = parsePositiveInt(searchParams.get("page"), 1);
    const limit = Math.min(
      50,
      parsePositiveInt(
        searchParams.get("limit"),
        DEFAULT_STUDENT_MISSIONS_PAGE_SIZE
      )
    );

    const payload = await getStudentMissionsPageServer(auth.session.userId, {
      tab,
      page,
      limit,
    });
    return apiSuccess(payload, "Tải danh sách bài tập thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại GET /api/student/missions:", error.message);
    return apiError(
      "Không thể tải danh sách bài tập.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { cause: err }
    );
  }
}
