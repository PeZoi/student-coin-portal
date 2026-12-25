import {
  AiGradingErrorType,
  AiGradingSeverity,
  HttpStatus,
  HttpStatusCode,
  MissionSubmissionType,
  MissionSubmissionTypeValue,
  StudentMissionStatus,
  StudentMissionStatusType,
  SubmissionApprovalStatus,
  SubmissionApprovalStatusType,
} from "@/constants";
import { supabase } from "@/lib/supabase/db";
import { MaybeArray, unwrapFirst } from "@/lib/supabase/helpers";
import { getDataRetentionConfig } from "@/lib/system/serverConfig";
import { logServerError } from "@/lib/utils";
import {
  MissionFilter,
  MissionStatus,
  StudentMissionDetailPayload,
  StudentMissionFilterCounts,
  StudentMissionItem,
  StudentMissionListItem,
  StudentMissionsPagePayload,
  StudentSubmissionSummary,
} from "../types";
import {
  matchesMissionFilterTab,
  sortMissionsForTab,
} from "../utils/missionFilterHelpers";

export const DEFAULT_STUDENT_MISSIONS_PAGE_SIZE = 15;

interface JoinedMissionListRow {
  id: string;
  title: string;
  submission_type: string;
  min_reward_coins: number;
  max_reward_coins: number;
  due_at: string;
  is_active: boolean | null;
  is_deleted: boolean;
  allow_late_submission: boolean;
  enable_ai_grading: boolean;
}

interface JoinedMissionDetailRow extends JoinedMissionListRow {
  description: string | null;
}

interface StudentMissionListQueryRow {
  mission_id: string;
  status: string;
  assigned_at: string | null;
  submitted_at: string | null;
  completed_at: string | null;
  is_late: boolean;
  missions: MaybeArray<JoinedMissionListRow>;
}

interface StudentMissionDetailQueryRow {
  mission_id: string;
  status: string;
  assigned_at: string | null;
  submitted_at: string | null;
  completed_at: string | null;
  is_late: boolean;
  missions: MaybeArray<JoinedMissionDetailRow>;
}

interface SubmissionQueryRow {
  id: string;
  mission_id: string;
  attempt_number: number;
  approval_status: string;
  proof_image_urls: unknown;
  final_coins: number | null;
  final_score: number | null;
  correct_count: number | null;
  total_questions: number | null;
  ai_raw_response: unknown;
  student_note: string | null;
  teacher_feedback: string | null;
  is_late: boolean;
  created_at: string | null;
  reviewed_at: string | null;
  is_media_purged: boolean | null;
  media_purged_at: string | null;
}

interface AiSubmissionErrorRow {
  id: string;
  submission_id: string;
  line_number: number | null;
  student_text: string;
  correction_text: string;
  error_type: string;
  severity: string;
  explanation: string | null;
}

function normalizeProofUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const urls: string[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim()) {
      urls.push(item.trim());
    }
  }
  return urls;
}

function extractSuggestedRevision(raw: unknown): string | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const val =
    typeof obj.suggested_revision === "string"
      ? obj.suggested_revision
      : typeof obj.suggestedRevision === "string"
      ? obj.suggestedRevision
      : "";
  const trimmed = val.trim();
  return trimmed ? trimmed : null;
}

function mapSubmissionSummary(
  row: SubmissionQueryRow
): StudentSubmissionSummary {
  const isApproved =
    row.approval_status === SubmissionApprovalStatus.APPROVED;
  const isMediaPurged = Boolean(row.is_media_purged);

  return {
    id: row.id,
    attemptNumber: row.attempt_number,
    approvalStatus: row.approval_status as SubmissionApprovalStatusType,
    proofImageUrls: isMediaPurged ? [] : normalizeProofUrls(row.proof_image_urls),
    finalCoins: row.final_coins,
    finalScore: row.final_score,
    correctCount: row.correct_count,
    totalQuestions: row.total_questions,
    suggestedRevision: isApproved
      ? extractSuggestedRevision(row.ai_raw_response)
      : null,
    studentNote: row.student_note,
    teacherFeedback: row.teacher_feedback,
    isLate: row.is_late,
    createdAt: row.created_at ?? new Date().toISOString(),
    reviewedAt: row.reviewed_at,
    isMediaPurged,
    mediaPurgedAt: row.media_purged_at ?? null,
    aiErrors: [],
  };
}

function computeMissionFlags(params: {
  studentStatus: StudentMissionStatusType;
  dueAt: string;
  isActive: boolean;
  allowLateSubmission: boolean;
  graceDays: number;
  latestSubmission?: StudentSubmissionSummary | null;
  nowMs: number;
}) {
  const {
    studentStatus,
    dueAt,
    isActive,
    allowLateSubmission,
    graceDays,
    latestSubmission,
    nowMs,
  } = params;

  const dueMs = new Date(dueAt).getTime();
  const isPastDue = Number.isFinite(dueMs) && nowMs > dueMs;
  const graceMs = graceDays * 24 * 60 * 60 * 1000;
  const isArchived = Number.isFinite(dueMs) && nowMs - dueMs > graceMs;

  const isApproved = studentStatus === StudentMissionStatus.APPROVED;
  const isSubmitted = studentStatus === StudentMissionStatus.SUBMITTED;
  const isRejected = studentStatus === StudentMissionStatus.REJECTED;
  const isCompleted = isApproved || isSubmitted;

  const isOverdue = !isCompleted && isPastDue;

  let status: MissionStatus = "pending";
  if (isCompleted) {
    status = "completed";
  } else if (isOverdue && !isRejected) {
    status = "overdue";
  }

  const canSubmit =
    isActive &&
    !isApproved &&
    !isSubmitted &&
    !isArchived &&
    (!isPastDue || allowLateSubmission);

  const isPendingApproval =
    latestSubmission !== undefined
      ? latestSubmission?.approvalStatus ===
        SubmissionApprovalStatus.PENDING_APPROVAL
      : isSubmitted;

  const canResubmit =
    isActive &&
    !isArchived &&
    ((isRejected && (!isPastDue || allowLateSubmission)) ||
      (isSubmitted && isPendingApproval && !isPastDue));

  return {
    status,
    isCompleted,
    isOverdue,
    isArchived,
    canSubmit,
    canResubmit,
  };
}

function mapMissionListItem(params: {
  row: StudentMissionListQueryRow;
  mission: JoinedMissionListRow;
  graceDays: number;
  nowMs: number;
  finalCoinsOverride?: number | null;
  latestSubmission?: StudentSubmissionSummary | null;
}): StudentMissionListItem {
  const {
    row,
    mission,
    graceDays,
    nowMs,
    finalCoinsOverride,
    latestSubmission,
  } = params;
  const isActive = mission.is_active ?? true;
  const studentStatus = row.status as StudentMissionStatusType;

  const flags = computeMissionFlags({
    studentStatus,
    dueAt: mission.due_at,
    isActive,
    allowLateSubmission: mission.allow_late_submission,
    graceDays,
    latestSubmission,
    nowMs,
  });

  const submissionType =
    (mission.submission_type as MissionSubmissionTypeValue) ||
    MissionSubmissionType.SUBJECTIVE_WRITING;

  const rewardCoins =
    studentStatus === StudentMissionStatus.APPROVED &&
    typeof finalCoinsOverride === "number"
      ? finalCoinsOverride
      : mission.max_reward_coins;

  return {
    id: mission.id,
    title: mission.title,
    submissionType,
    minRewardCoins: mission.min_reward_coins,
    maxRewardCoins: mission.max_reward_coins,
    rewardCoins,
    studentStatus,
    status: flags.status,
    assignedAt: row.assigned_at ?? mission.due_at,
    dueAt: mission.due_at,
    submittedAt: row.submitted_at,
    completedAt: row.completed_at,
    isActive,
    allowLateSubmission: mission.allow_late_submission,
    enableAiGrading: mission.enable_ai_grading ?? true,
    isLate: row.is_late,
    isOverdue: flags.isOverdue,
    isArchived: flags.isArchived,
    canSubmit: flags.canSubmit,
    canResubmit: flags.canResubmit,
    isCompleted: flags.isCompleted,
  };
}

/**
 * Tầng 1 (SSR & Infinite Scroll API):
 * Lấy danh sách bài tập rút gọn theo `tab` và phân trang `page`/`limit`, kèm `counts` chính xác cho 3 tab.
 * - KHÔNG tải `description`, `ai_raw_response`, `proof_image_urls`, `teacher_feedback`, `ai_submission_errors`.
 * - Chỉ truy vấn duy nhất cột `final_coins` cho các bài `approved` nằm trong trang hiện tại.
 */
export async function getStudentMissionsPageServer(
  studentId: string,
  options?: {
    tab?: MissionFilter;
    page?: number;
    limit?: number;
  }
): Promise<StudentMissionsPagePayload> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const tab: MissionFilter = options?.tab ?? "pending";
  const page = Math.max(1, Math.trunc(options?.page ?? 1));
  const limit = Math.min(
    50,
    Math.max(1, Math.trunc(options?.limit ?? DEFAULT_STUDENT_MISSIONS_PAGE_SIZE))
  );

  const emptyCounts: StudentMissionFilterCounts = {
    pending: 0,
    completed: 0,
    overdue: 0,
  };

  try {
    const [missionsRes, retentionConfig] = await Promise.all([
      supabase
        .from("student_missions")
        .select(
          `
          mission_id,
          status,
          assigned_at,
          submitted_at,
          completed_at,
          is_late,
          missions!inner (
            id,
            title,
            submission_type,
            min_reward_coins,
            max_reward_coins,
            due_at,
            is_active,
            is_deleted,
            allow_late_submission,
            enable_ai_grading
          )
        `
        )
        .eq("student_id", studentId)
        .eq("missions.is_deleted", false)
        .neq("status", StudentMissionStatus.EXEMPT),
      getDataRetentionConfig(),
    ]);

    if (missionsRes.error) {
      logServerError(
        "[StudentMissionsServer] Lỗi tải danh sách student_missions:",
        missionsRes.error
      );
      return {
        missions: [],
        counts: emptyCounts,
        pagination: { page, limit, total: 0, hasMore: false },
        tab,
        maxUploadFileSizeMb: retentionConfig.max_upload_file_size_mb,
        maxUploadImages: retentionConfig.max_upload_images,
        lateSubmissionGraceDays: retentionConfig.late_submission_grace_days,
        serverNowIso: nowIso,
      };
    }

    const allItems: StudentMissionListItem[] = [];
    const counts: StudentMissionFilterCounts = {
      pending: 0,
      completed: 0,
      overdue: 0,
    };

    for (const row of (missionsRes.data ?? []) as StudentMissionListQueryRow[]) {
      const mission = unwrapFirst(row.missions);
      if (!mission) continue;

      const isActive = mission.is_active ?? true;
      const studentStatus = row.status as StudentMissionStatusType;

      // Ẩn bài tập đang tạm đóng trừ khi học sinh đã nộp/hoàn thành trước đó
      if (
        !isActive &&
        studentStatus !== StudentMissionStatus.SUBMITTED &&
        studentStatus !== StudentMissionStatus.APPROVED
      ) {
        continue;
      }

      const item = mapMissionListItem({
        row,
        mission,
        graceDays: retentionConfig.late_submission_grace_days,
        nowMs,
      });
      allItems.push(item);

      if (matchesMissionFilterTab(item, "pending", nowMs)) counts.pending++;
      if (matchesMissionFilterTab(item, "completed", nowMs)) counts.completed++;
      if (matchesMissionFilterTab(item, "overdue", nowMs)) counts.overdue++;
    }

    const filtered = allItems.filter((item) =>
      matchesMissionFilterTab(item, tab, nowMs)
    );
    const sorted = sortMissionsForTab(filtered, tab);
    const offset = (page - 1) * limit;
    const pageItems = sorted.slice(offset, offset + limit);

    // Chỉ lấy `final_coins` cho các bài ĐÃ DUYỆT trong trang hiện tại (siêu nhẹ)
    const approvedIdsInPage = pageItems
      .filter((item) => item.studentStatus === StudentMissionStatus.APPROVED)
      .map((item) => item.id);

    if (approvedIdsInPage.length > 0) {
      const { data: coinRows, error: coinErr } = await supabase
        .from("homework_submissions")
        .select("mission_id, final_coins, attempt_number")
        .eq("student_id", studentId)
        .in("mission_id", approvedIdsInPage)
        .eq("approval_status", SubmissionApprovalStatus.APPROVED)
        .order("attempt_number", { ascending: false });

      if (coinErr) {
        logServerError(
          "[StudentMissionsServer] Lỗi tải final_coins cho danh sách:",
          coinErr
        );
      } else {
        const coinByMissionId = new Map<string, number>();
        for (const r of (coinRows ?? []) as {
          mission_id: string;
          final_coins: number | null;
        }[]) {
          if (
            r.mission_id &&
            !coinByMissionId.has(r.mission_id) &&
            typeof r.final_coins === "number"
          ) {
            coinByMissionId.set(r.mission_id, r.final_coins);
          }
        }
        for (const item of pageItems) {
          const override = coinByMissionId.get(item.id);
          if (typeof override === "number") {
            item.rewardCoins = override;
          }
        }
      }
    }

    const total = sorted.length;
    return {
      missions: pageItems,
      counts,
      pagination: {
        page,
        limit,
        total,
        hasMore: offset + pageItems.length < total,
      },
      tab,
      maxUploadFileSizeMb: retentionConfig.max_upload_file_size_mb,
      maxUploadImages: retentionConfig.max_upload_images,
      lateSubmissionGraceDays: retentionConfig.late_submission_grace_days,
      serverNowIso: nowIso,
    };
  } catch (err: unknown) {
    logServerError(
      "[StudentMissionsServer] Lỗi ngoại lệ getStudentMissionsPageServer:",
      err
    );
    return {
      missions: [],
      counts: emptyCounts,
      pagination: { page, limit, total: 0, hasMore: false },
      tab,
      maxUploadFileSizeMb: 5,
      maxUploadImages: 5,
      lateSubmissionGraceDays: 7,
      serverNowIso: nowIso,
    };
  }
}

/**
 * Tầng 2 (Lazy-load Detail API & response sau khi nộp bài):
 * Lấy chi tiết đầy đủ của DUY NHẤT 1 bài tập (gồm `description`, 1 bản nộp mới nhất & lỗi AI).
 */
export async function getStudentMissionDetailServer(
  studentId: string,
  missionId: string
): Promise<StudentMissionDetailPayload | null> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  try {
    const [assignmentRes, latestSubRes, retentionConfig] = await Promise.all([
      supabase
        .from("student_missions")
        .select(
          `
          mission_id,
          status,
          assigned_at,
          submitted_at,
          completed_at,
          is_late,
          missions!inner (
            id,
            title,
            description,
            submission_type,
            min_reward_coins,
            max_reward_coins,
            due_at,
            is_active,
            is_deleted,
            allow_late_submission,
            enable_ai_grading
          )
        `
        )
        .eq("student_id", studentId)
        .eq("mission_id", missionId)
        .eq("missions.is_deleted", false)
        .neq("status", StudentMissionStatus.EXEMPT)
        .maybeSingle(),
      supabase
        .from("homework_submissions")
        .select(
          `
          id,
          mission_id,
          attempt_number,
          approval_status,
          proof_image_urls,
          final_coins,
          final_score,
          correct_count,
          total_questions,
          ai_raw_response,
          student_note,
          teacher_feedback,
          is_late,
          created_at,
          reviewed_at,
          is_media_purged,
          media_purged_at
        `
        )
        .eq("student_id", studentId)
        .eq("mission_id", missionId)
        .neq("approval_status", SubmissionApprovalStatus.CANCELLED)
        .order("attempt_number", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      getDataRetentionConfig(),
    ]);

    if (assignmentRes.error) {
      logServerError(
        "[StudentMissionsServer] Lỗi tải chi tiết student_missions:",
        assignmentRes.error
      );
      return null;
    }

    if (!assignmentRes.data) {
      return null;
    }

    const row = assignmentRes.data as StudentMissionDetailQueryRow;
    const mission = unwrapFirst(row.missions);
    if (!mission) return null;

    const isActive = mission.is_active ?? true;
    const studentStatus = row.status as StudentMissionStatusType;
    if (
      !isActive &&
      studentStatus !== StudentMissionStatus.SUBMITTED &&
      studentStatus !== StudentMissionStatus.APPROVED
    ) {
      return null;
    }

    if (latestSubRes.error) {
      logServerError(
        "[StudentMissionsServer] Lỗi tải bài nộp mới nhất:",
        latestSubRes.error
      );
    }

    const latestSubmission = latestSubRes.data
      ? mapSubmissionSummary(latestSubRes.data as SubmissionQueryRow)
      : null;

    // Chỉ lấy lỗi AI cho 1 bài nộp đã chấm xong (approved / rejected)
    if (
      latestSubmission &&
      (latestSubmission.approvalStatus === SubmissionApprovalStatus.APPROVED ||
        latestSubmission.approvalStatus === SubmissionApprovalStatus.REJECTED)
    ) {
      const { data: aiErrorRows, error: aiErrorsErr } = await supabase
        .from("ai_submission_errors")
        .select(
          "id, submission_id, line_number, student_text, correction_text, error_type, severity, explanation"
        )
        .eq("submission_id", latestSubmission.id)
        .eq("is_dismissed", false)
        .order("line_number", { ascending: true, nullsFirst: false });

      if (aiErrorsErr) {
        logServerError(
          "[StudentMissionsServer] Lỗi tải ai_submission_errors:",
          aiErrorsErr
        );
      } else {
        latestSubmission.aiErrors = (
          (aiErrorRows ?? []) as AiSubmissionErrorRow[]
        ).map((errRow) => ({
          id: errRow.id,
          lineNumber: errRow.line_number,
          studentText: errRow.student_text,
          correctionText: errRow.correction_text,
          errorType: errRow.error_type as AiGradingErrorType,
          severity: errRow.severity as AiGradingSeverity,
          explanation: errRow.explanation,
        }));
      }
    }

    const baseItem = mapMissionListItem({
      row,
      mission,
      graceDays: retentionConfig.late_submission_grace_days,
      nowMs,
      finalCoinsOverride: latestSubmission?.finalCoins ?? null,
      latestSubmission,
    });

    const detailItem: StudentMissionItem = {
      ...baseItem,
      description: mission.description?.trim() || "",
      latestSubmission,
    };

    return {
      mission: detailItem,
      maxUploadFileSizeMb: retentionConfig.max_upload_file_size_mb,
      maxUploadImages: retentionConfig.max_upload_images,
      lateSubmissionGraceDays: retentionConfig.late_submission_grace_days,
      serverNowIso: nowIso,
    };
  } catch (err: unknown) {
    logServerError(
      "[StudentMissionsServer] Lỗi ngoại lệ getStudentMissionDetailServer:",
      err
    );
    return null;
  }
}

export interface ValidatedMissionSubmissionContext {
  missionId: string;
  missionTitle: string;
  submissionType: MissionSubmissionTypeValue;
  enableAiGrading: boolean;
  dueAt: string;
  isLate: boolean;
  studentName: string;
  nextAttemptNumber: number;
  activePendingSubmission: {
    id: string;
    proofImageUrls: string[];
  } | null;
}

export type ValidateMissionSubmissionResult =
  | { success: true; context: ValidatedMissionSubmissionContext }
  | { success: false; message: string; status: HttpStatusCode };

/**
 * Kiểm tra toàn bộ điều kiện hợp lệ để học sinh upload ảnh hoặc nộp/nộp lại bài tập
 * - Dùng chung cho cả API upload-proof và API submit (DRY)
 */
export async function validateStudentMissionSubmissionServer(
  studentId: string,
  missionId: string
): Promise<ValidateMissionSubmissionResult> {
  const [assignmentRes, userRes, allSubmissionsRes, retentionConfig] =
    await Promise.all([
      supabase
        .from("student_missions")
        .select(
          `
          status,
          missions!inner (
            id,
            title,
            submission_type,
            due_at,
            is_active,
            is_deleted,
            allow_late_submission,
            enable_ai_grading
          )
        `
        )
        .eq("student_id", studentId)
        .eq("mission_id", missionId)
        .maybeSingle(),
      supabase
        .from("users")
        .select("full_name")
        .eq("id", studentId)
        .maybeSingle(),
      supabase
        .from("homework_submissions")
        .select("id, attempt_number, approval_status, proof_image_urls")
        .eq("student_id", studentId)
        .eq("mission_id", missionId)
        .order("attempt_number", { ascending: false }),
      getDataRetentionConfig(),
    ]);

  if (assignmentRes.error || !assignmentRes.data) {
    return {
      success: false,
      message: "Không tìm thấy bài tập này của con.",
      status: HttpStatus.NOT_FOUND,
    };
  }

  const mission = unwrapFirst(
    assignmentRes.data.missions as MaybeArray<{
      id: string;
      title: string;
      submission_type: string;
      due_at: string;
      is_active: boolean | null;
      is_deleted: boolean;
      allow_late_submission: boolean;
      enable_ai_grading: boolean | null;
    }>
  );

  if (!mission || mission.is_deleted) {
    return {
      success: false,
      message: "Bài tập này không còn tồn tại.",
      status: HttpStatus.NOT_FOUND,
    };
  }

  const studentStatus = assignmentRes.data.status as StudentMissionStatusType;
  if (studentStatus === StudentMissionStatus.EXEMPT) {
    return {
      success: false,
      message: "Con được miễn bài tập này rồi.",
      status: HttpStatus.FORBIDDEN,
    };
  }

  if (studentStatus === StudentMissionStatus.APPROVED) {
    return {
      success: false,
      message: "Bài tập này đã được giáo viên duyệt hoàn thành.",
      status: HttpStatus.BAD_REQUEST,
    };
  }

  if (mission.is_active === false) {
    return {
      success: false,
      message: "Bài tập này hiện đang tạm đóng nhận bài.",
      status: HttpStatus.BAD_REQUEST,
    };
  }

  const nowMs = Date.now();
  const dueMs = new Date(mission.due_at).getTime();
  const isPastDue = Number.isFinite(dueMs) && nowMs > dueMs;
  const graceMs =
    retentionConfig.late_submission_grace_days * 24 * 60 * 60 * 1000;
  const isArchived = Number.isFinite(dueMs) && nowMs - dueMs > graceMs;

  if (isArchived) {
    return {
      success: false,
      message: "Bài tập đã quá thời gian lưu trữ và đóng nhận bài.",
      status: HttpStatus.BAD_REQUEST,
    };
  }

  const submissions = (allSubmissionsRes.data ?? []) as {
    id: string;
    attempt_number: number;
    approval_status: string;
    proof_image_urls: unknown;
  }[];

  const maxAttempt = submissions.reduce(
    (max, item) => Math.max(max, item.attempt_number || 0),
    0
  );

  const pendingRow =
    submissions.find(
      (s) => s.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL
    ) ?? null;

  if (pendingRow && isPastDue) {
    return {
      success: false,
      message: "Đã quá hạn nộp bài, không thể hủy bài đang chờ duyệt để nộp lại.",
      status: HttpStatus.BAD_REQUEST,
    };
  }

  if (!pendingRow && isPastDue && !mission.allow_late_submission) {
    return {
      success: false,
      message: "Bài tập này đã hết hạn và không cho phép nộp trễ.",
      status: HttpStatus.BAD_REQUEST,
    };
  }

  return {
    success: true,
    context: {
      missionId: mission.id,
      missionTitle: mission.title,
      submissionType:
        (mission.submission_type as MissionSubmissionTypeValue) ||
        MissionSubmissionType.SUBJECTIVE_WRITING,
      enableAiGrading: mission.enable_ai_grading ?? true,
      dueAt: mission.due_at,
      isLate: isPastDue,
      studentName: userRes.data?.full_name?.trim() || "hoc-sinh",
      nextAttemptNumber: maxAttempt + 1,
      activePendingSubmission: pendingRow
        ? {
            id: pendingRow.id,
            proofImageUrls: normalizeProofUrls(pendingRow.proof_image_urls),
          }
        : null,
    },
  };
}
