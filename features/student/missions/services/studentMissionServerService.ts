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
import {
  MissionStatus,
  StudentMissionItem,
  StudentMissionsPayload,
  StudentSubmissionAiErrorItem,
  StudentSubmissionSummary,
} from "../types";

interface JoinedMissionRow {
  id: string;
  title: string;
  description: string | null;
  submission_type: string;
  min_reward_coins: number;
  max_reward_coins: number;
  due_at: string;
  is_active: boolean | null;
  is_deleted: boolean;
  allow_late_submission: boolean;
  enable_ai_grading: boolean;
}

interface StudentMissionQueryRow {
  mission_id: string;
  status: string;
  assigned_at: string | null;
  submitted_at: string | null;
  completed_at: string | null;
  is_late: boolean;
  missions: MaybeArray<JoinedMissionRow>;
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
  latestSubmission: StudentSubmissionSummary | null;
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

  // Cho phép nộp bài mới khi chưa duyệt/chưa nộp, bài đang mở, chưa quá hạn lưu trữ và (chưa quá hạn hoặc cho nộp trễ)
  const canSubmit =
    isActive &&
    !isApproved &&
    !isSubmitted &&
    !isArchived &&
    (!isPastDue || allowLateSubmission);

  // Cho phép nộp lại khi bị từ chối (còn hạn hoặc cho nộp trễ) HOẶC đang chờ duyệt và CHƯA quá hạn (khớp trigger DB)
  const isPendingApproval =
    latestSubmission?.approvalStatus ===
    SubmissionApprovalStatus.PENDING_APPROVAL;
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

/**
 * Lấy toàn bộ danh sách nhiệm vụ học tập được giao cho học sinh (SSR & API)
 * - Chạy song song 2 truy vấn + 1 đọc RAM cache để tối ưu tốc độ tối đa
 */
export async function getStudentMissionsServer(
  studentId: string
): Promise<StudentMissionsPayload> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  try {
    const [missionsRes, submissionsRes, retentionConfig] = await Promise.all([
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
        .eq("missions.is_deleted", false)
        .neq("status", StudentMissionStatus.EXEMPT),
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
        .neq("approval_status", SubmissionApprovalStatus.CANCELLED)
        .order("attempt_number", { ascending: false })
        .order("created_at", { ascending: false }),
      getDataRetentionConfig(),
    ]);

    if (missionsRes.error) {
      console.error(
        "[StudentMissionsServer] Lỗi tải student_missions:",
        missionsRes.error.message
      );
      return {
        missions: [],
        maxUploadFileSizeMb: retentionConfig.max_upload_file_size_mb,
        maxUploadImages: retentionConfig.max_upload_images,
        lateSubmissionGraceDays: retentionConfig.late_submission_grace_days,
        serverNowIso: nowIso,
      };
    }

    if (submissionsRes.error) {
      console.error(
        "[StudentMissionsServer] Lỗi tải homework_submissions:",
        submissionsRes.error.message
      );
    }

    // Gom bài nộp mới nhất theo mission_id (đã sắp xếp attempt_number DESC)
    const latestSubmissionMap = new Map<string, StudentSubmissionSummary>();
    for (const row of (submissionsRes.data ?? []) as SubmissionQueryRow[]) {
      if (!row.mission_id || latestSubmissionMap.has(row.mission_id)) {
        continue;
      }
      latestSubmissionMap.set(row.mission_id, mapSubmissionSummary(row));
    }

    // Truy vấn batch các lỗi AI (chỉ lấy lỗi chưa bị giáo viên bỏ qua) cho các bài đã chấm xong
    const reviewedSubmissionIds: string[] = [];
    for (const sub of latestSubmissionMap.values()) {
      if (
        sub.approvalStatus === SubmissionApprovalStatus.APPROVED ||
        sub.approvalStatus === SubmissionApprovalStatus.REJECTED
      ) {
        reviewedSubmissionIds.push(sub.id);
      }
    }

    if (reviewedSubmissionIds.length > 0) {
      const { data: aiErrorRows, error: aiErrorsErr } = await supabase
        .from("ai_submission_errors")
        .select(
          "id, submission_id, line_number, student_text, correction_text, error_type, severity, explanation"
        )
        .in("submission_id", reviewedSubmissionIds)
        .eq("is_dismissed", false)
        .order("line_number", { ascending: true, nullsFirst: false });

      if (aiErrorsErr) {
        console.error(
          "[StudentMissionsServer] Lỗi tải ai_submission_errors:",
          aiErrorsErr.message
        );
      } else {
        const aiErrorsBySubId = new Map<string, StudentSubmissionAiErrorItem[]>();
        for (const errRow of (aiErrorRows ?? []) as AiSubmissionErrorRow[]) {
          const list = aiErrorsBySubId.get(errRow.submission_id) ?? [];
          list.push({
            id: errRow.id,
            lineNumber: errRow.line_number,
            studentText: errRow.student_text,
            correctionText: errRow.correction_text,
            errorType: errRow.error_type as AiGradingErrorType,
            severity: errRow.severity as AiGradingSeverity,
            explanation: errRow.explanation,
          });
          aiErrorsBySubId.set(errRow.submission_id, list);
        }

        for (const sub of latestSubmissionMap.values()) {
          const errors = aiErrorsBySubId.get(sub.id);
          if (errors && errors.length > 0) {
            sub.aiErrors = errors;
          }
        }
      }
    }

    const items: StudentMissionItem[] = [];
    for (const row of (missionsRes.data ?? []) as StudentMissionQueryRow[]) {
      const mission = unwrapFirst(row.missions);
      if (!mission) continue;

      const isActive = mission.is_active ?? true;
      const studentStatus = row.status as StudentMissionStatusType;
      const latestSubmission = latestSubmissionMap.get(mission.id) ?? null;

      // Ẩn bài tập đang tạm đóng trừ khi học sinh đã nộp/hoàn thành trước đó
      if (
        !isActive &&
        studentStatus !== StudentMissionStatus.SUBMITTED &&
        studentStatus !== StudentMissionStatus.APPROVED
      ) {
        continue;
      }

      const flags = computeMissionFlags({
        studentStatus,
        dueAt: mission.due_at,
        isActive,
        allowLateSubmission: mission.allow_late_submission,
        graceDays: retentionConfig.late_submission_grace_days,
        latestSubmission,
        nowMs,
      });

      const submissionType =
        (mission.submission_type as MissionSubmissionTypeValue) ||
        MissionSubmissionType.SUBJECTIVE_WRITING;

      const rewardCoins =
        studentStatus === StudentMissionStatus.APPROVED &&
        typeof latestSubmission?.finalCoins === "number"
          ? latestSubmission.finalCoins
          : mission.max_reward_coins;

      items.push({
        id: mission.id,
        title: mission.title,
        description: mission.description?.trim() || "",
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
        latestSubmission,
        isCompleted: flags.isCompleted,
      });
    }

    return {
      missions: items,
      maxUploadFileSizeMb: retentionConfig.max_upload_file_size_mb,
      maxUploadImages: retentionConfig.max_upload_images,
      lateSubmissionGraceDays: retentionConfig.late_submission_grace_days,
      serverNowIso: nowIso,
    };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "[StudentMissionsServer] Lỗi ngoại lệ getStudentMissionsServer:",
      error.message
    );
    return {
      missions: [],
      maxUploadFileSizeMb: 5,
      maxUploadImages: 5,
      lateSubmissionGraceDays: 7,
      serverNowIso: nowIso,
    };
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
      message: "Không tìm thấy bài tập được giao cho bạn.",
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
      message: "Bạn được miễn thực hiện bài tập này.",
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
