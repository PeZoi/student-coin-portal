import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants/http";
import {
  StudentMissionStatus,
  StudentMissionStatusType,
  MissionSubmissionType,
} from "@/constants";
import { assertTeacherCanAccessStudentServer } from "@/features/teacher/student-roster/services/studentAccessServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

function resolveStatusFilter(rawStatus: string): StudentMissionStatusType | null {
  switch (rawStatus) {
    case "completed":
    case StudentMissionStatus.APPROVED:
      return StudentMissionStatus.APPROVED;
    case "pending":
    case StudentMissionStatus.SUBMITTED:
      return StudentMissionStatus.SUBMITTED;
    case "unsubmitted":
    case StudentMissionStatus.ASSIGNED:
      return StudentMissionStatus.ASSIGNED;
    case StudentMissionStatus.EXEMPT:
      return StudentMissionStatus.EXEMPT;
    case StudentMissionStatus.REJECTED:
      return StudentMissionStatus.REJECTED;
    default:
      return null;
  }
}

/**
 * GET /api/teacher/students/[id]/assigned-missions
 * Lấy danh sách bài tập đã giao phân trang SQL (ORDER BY assigned_at DESC)
 * - Chống IDOR qua assertTeacherCanAccessStudentServer
 * - Sửa lỗi summary.exempt & summary.total_earned_coins (tính đúng attempt mới nhất trên toàn bộ bài đã duyệt)
 * - Rút gọn response: bỏ object student (cắt luôn query classes thừa) và 5 field không dùng
 */
export async function GET(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền xem bài tập của học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }

    const access = await assertTeacherCanAccessStudentServer(auth.session, id);
    if (!access.ok) {
      return access.response;
    }
    const studentId = access.student.id;

    const url = new URL(req.url);
    const rawPage = Number.parseInt(url.searchParams.get("page") || "1", 10);
    const rawLimit = Number.parseInt(url.searchParams.get("limit") || "10", 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(50, rawLimit) : 10;
    const offset = (page - 1) * limit;
    const resolvedStatus = resolveStatusFilter(
      url.searchParams.get("status") || "all"
    );

    // 1. Query trang hiện tại bằng SQL pagination + ORDER BY xác định (lấy limit + 1 để check has_more)
    let pageQuery = supabase
      .from("student_missions")
      .select(
        "id, mission_id, status, is_late, assigned_at, submitted_at",
        { count: page === 1 ? "exact" : undefined }
      )
      .eq("student_id", studentId)
      .order("assigned_at", { ascending: false, nullsFirst: false })
      .order("id", { ascending: false })
      .range(offset, offset + limit);

    if (resolvedStatus) {
      pageQuery = pageQuery.eq("status", resolvedStatus);
    }

    // 2. Chỉ tính summary & tổng xu bài tập 1 lần ở trang 1 (tránh scan lại mỗi lần cuộn)
    const [pageRes, summaryStatusRes, approvedSubsRes] = await Promise.all([
      pageQuery,
      page === 1
        ? supabase
            .from("student_missions")
            .select("status")
            .eq("student_id", studentId)
        : Promise.resolve({ data: null, error: null }),
      page === 1
        ? supabase
            .from("homework_submissions")
            .select("mission_id, final_coins, created_at")
            .eq("student_id", studentId)
            .eq("status", "approved")
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: null, error: null }),
    ]);

    if (pageRes.error) {
      console.error("Lỗi khi tải student_missions:", pageRes.error.message);
      return apiError("Không thể tải danh sách bài tập của học sinh.", {
        cause: pageRes.error,
      });
    }

    const rawPageRows = pageRes.data ?? [];
    const hasMore = rawPageRows.length > limit;
    const paginatedItems = hasMore ? rawPageRows.slice(0, limit) : rawPageRows;

    // Tính summary chính xác (kể cả exempt & total_earned_coins theo attempt mới nhất từng mission)
    let totalCount = 0;
    let completedCount = 0;
    let pendingCount = 0;
    let unsubmittedCount = 0;
    let exemptCount = 0;
    let totalEarnedFromMissions = 0;

    if (page === 1) {
      const statusRows = summaryStatusRes.data ?? [];
      totalCount = statusRows.length;
      for (const row of statusRows) {
        if (row.status === StudentMissionStatus.APPROVED) completedCount += 1;
        else if (row.status === StudentMissionStatus.SUBMITTED) pendingCount += 1;
        else if (row.status === StudentMissionStatus.ASSIGNED) unsubmittedCount += 1;
        else if (row.status === StudentMissionStatus.EXEMPT) exemptCount += 1;
      }

      const countedMissionIds = new Set<string>();
      for (const sub of approvedSubsRes.data ?? []) {
        if (countedMissionIds.has(sub.mission_id)) continue;
        countedMissionIds.add(sub.mission_id);
        totalEarnedFromMissions += sub.final_coins ?? 0;
      }
    }

    const filteredTotal = pageRes.count ?? offset + paginatedItems.length + (hasMore ? 1 : 0);

    if (paginatedItems.length === 0) {
      const emptyResponse = apiSuccess({
        summary: {
          total: totalCount,
          completed: completedCount,
          pending: pendingCount,
          unsubmitted: unsubmittedCount,
          exempt: exemptCount,
          total_earned_coins: totalEarnedFromMissions,
        },
        items: [],
        pagination: {
          total: filteredTotal,
          has_more: false,
        },
      });
      emptyResponse.headers.set("Cache-Control", "private, no-store");
      return emptyResponse;
    }

    // 3. Chạy song song lấy chi tiết missions & bài nộp mới nhất cho đúng các mission ở trang hiện tại
    const missionIds = Array.from(
      new Set(paginatedItems.map((p) => p.mission_id))
    );

    const [missionsRes, submissionsRes] = await Promise.all([
      supabase
        .from("missions")
        .select(
          "id, title, description, submission_type, min_reward_coins, max_reward_coins, due_at"
        )
        .in("id", missionIds),
      supabase
        .from("homework_submissions")
        .select("mission_id, proof_image_urls, teacher_feedback, final_coins, created_at")
        .eq("student_id", studentId)
        .in("mission_id", missionIds)
        .order("created_at", { ascending: false }),
    ]);

    const missionMap = new Map(
      (missionsRes.data ?? []).map((m) => [m.id, m])
    );

    const submissionMap = new Map<
      string,
      {
        proof_image_urls: string[];
        teacher_feedback: string | null;
        final_coins: number;
      }
    >();

    for (const sub of submissionsRes.data ?? []) {
      if (!submissionMap.has(sub.mission_id)) {
        const proofs = Array.isArray(sub.proof_image_urls)
          ? (sub.proof_image_urls as string[])
          : [];
        submissionMap.set(sub.mission_id, {
          proof_image_urls: proofs,
          teacher_feedback: sub.teacher_feedback ?? null,
          final_coins: sub.final_coins ?? 0,
        });
      }
    }

    const formattedItems = paginatedItems.map((sm) => {
      const mDetail = missionMap.get(sm.mission_id);
      const subDetail = submissionMap.get(sm.mission_id);

      return {
        id: sm.id,
        mission_id: sm.mission_id,
        title: mDetail?.title || "Bài tập rèn luyện",
        description: mDetail?.description || "",
        submission_type:
          mDetail?.submission_type || MissionSubmissionType.SUBJECTIVE_WRITING,
        reward_coins: mDetail?.max_reward_coins ?? 50,
        min_reward_coins:
          mDetail?.min_reward_coins ?? mDetail?.max_reward_coins ?? 50,
        max_reward_coins: mDetail?.max_reward_coins ?? 50,
        status: sm.status || StudentMissionStatus.ASSIGNED,
        is_late: sm.is_late ?? false,
        assigned_at: sm.assigned_at || new Date().toISOString(),
        deadline: mDetail?.due_at || undefined,
        submitted_at: sm.submitted_at || null,
        earned_coins:
          subDetail?.final_coins ??
          (sm.status === StudentMissionStatus.APPROVED
            ? (mDetail?.max_reward_coins ?? 50)
            : 0),
        teacher_feedback: subDetail?.teacher_feedback ?? null,
        proof_image_urls: subDetail?.proof_image_urls ?? [],
      };
    });

    const response = apiSuccess({
      summary: {
        total: totalCount,
        completed: completedCount,
        pending: pendingCount,
        unsubmitted: unsubmittedCount,
        exempt: exemptCount,
        total_earned_coins: totalEarnedFromMissions,
      },
      items: formattedItems,
      pagination: {
        total: filteredTotal,
        has_more: hasMore,
      },
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại GET /api/teacher/students/[id]/assigned-missions:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi máy chủ khi tải danh sách bài tập của học sinh.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { cause: err }
    );
  }
}
