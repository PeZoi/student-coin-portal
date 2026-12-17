import { cache } from "react";
import { cookies } from "next/headers";
import { supabase } from "@/lib/supabase/db";
import { AuthTokenPayload, getAuthSession } from "@/lib/auth/jwt";
import {
  getAiSystemSettingConfig,
  getDataRetentionConfig,
} from "@/lib/system/serverConfig";
import { logServerError } from "@/lib/utils";
import { TEACHER_WORKSPACE_COOKIE_NAME } from "@/stores/useTeacherWorkspaceStore";
import {
  UserRole,
  SubmissionApprovalStatus,
  AiGradingStatus,
  HttpStatus,
  HttpStatusCode,
} from "@/constants";
import { SUBMISSION_GRADING_CONFIG } from "../constants";
import {
  AiRawResponseData,
  GradingSubmissionErrorItem,
  MissionSubmissionDetailPayload,
  MissionSubmissionSummary,
  MissionSubmissionType,
  StudentRosterItem,
  TeacherGradingSubmissionItem,
} from "../types";

function normalizeClassIdParam(classId?: string | null): string | null {
  if (!classId) return null;
  const trimmed = classId.trim();
  if (
    !trimmed ||
    trimmed === "all" ||
    trimmed === "null" ||
    trimmed === "undefined"
  ) {
    return null;
  }
  return trimmed;
}

interface AuthorizedClassScope {
  authorized: boolean;
  /** `null` = toàn trường (Admin / Super Teacher không lọc lớp) */
  targetClassIds: string[] | null;
}

export interface TeacherActiveClassResolution {
  activeClassId: string | undefined;
  unauthorizedRequestedClassId: string | null;
}

export interface ServerFetchOptions {
  throwOnError?: boolean;
}

/**
 * Memoize theo từng request (React.cache - chuẩn Next.js 16.4):
 * Lấy danh sách class_id mà giáo viên được phân công phụ trách, tránh query lặp bảng `teacher_classes`.
 */
const getTeacherAssignedClassIdsCached = cache(
  async (teacherId: string): Promise<string[]> => {
    const { data, error } = await supabase
      .from("teacher_classes")
      .select("class_id")
      .eq("teacher_id", teacherId);

    if (error || !data) {
      return [];
    }

    return data.map((row) => row.class_id);
  }
);

/**
 * Memoize theo từng request: Lấy danh sách ID các lớp học đang hoạt động theo vai trò
 * - Không chạm VIEW `class_statistics` (tiết kiệm 1 query nặng trên bảng `users`)
 */
const getScopedActiveClassIdsCached = cache(
  async (userId: string, role: string): Promise<string[]> => {
    const isGlobalAccess =
      role === UserRole.ADMIN || role === UserRole.SUPER_TEACHER;

    let query = supabase
      .from("classes")
      .select("id")
      .eq("is_active", true)
      .eq("is_deleted", false)
      .order("class_name", { ascending: true });

    if (!isGlobalAccess) {
      const assignedIds = await getTeacherAssignedClassIdsCached(userId);
      if (assignedIds.length === 0) {
        return [];
      }
      query = query.in("id", assignedIds);
    }

    const { data, error } = await query;
    if (error || !data) {
      return [];
    }

    return data.map((row) => row.id);
  }
);

/**
 * Helper dùng chung cho các Server Component `page.tsx`:
 * - Ưu tiên `requestedClassId` (ví dụ từ `?classId=` trong link email) nếu hợp lệ trong danh sách lớp phụ trách.
 * - Nếu có `requestedClassId` nhưng tài khoản không phụ trách lớp đó -> trả về `unauthorizedRequestedClassId` để UI hiện popup thông báo.
 * - Tối ưu tốc độ: dùng `getScopedActiveClassIdsCached` (không query VIEW `class_statistics` nặng).
 */
export async function resolveTeacherActiveClassWithAccessServer(
  session: AuthTokenPayload,
  requestedClassId?: string | null
): Promise<TeacherActiveClassResolution> {
  const [cookieStore, activeClassIds] = await Promise.all([
    cookies(),
    getScopedActiveClassIdsCached(session.userId, session.role),
  ]);

  const cleanRequestedId = normalizeClassIdParam(requestedClassId);
  if (cleanRequestedId && activeClassIds.includes(cleanRequestedId)) {
    return {
      activeClassId: cleanRequestedId,
      unauthorizedRequestedClassId: null,
    };
  }

  const cookieClassId = cookieStore.get(TEACHER_WORKSPACE_COOKIE_NAME)?.value;
  const fallbackClassId =
    cookieClassId && activeClassIds.includes(cookieClassId)
      ? cookieClassId
      : activeClassIds[0];

  return {
    activeClassId: fallbackClassId,
    unauthorizedRequestedClassId: cleanRequestedId,
  };
}

export async function resolveTeacherActiveClassIdServer(
  session: AuthTokenPayload,
  requestedClassId?: string | null
): Promise<string | undefined> {
  const result = await resolveTeacherActiveClassWithAccessServer(
    session,
    requestedClassId
  );
  return result.activeClassId;
}

/**
 * Helper siêu nhẹ dành cho Server Component `page.tsx` khi chỉ cần xác định `activeClassId`
 */
export async function resolveTeacherActiveClassIdFastServer(
  session: AuthTokenPayload,
  requestedClassId?: string | null
): Promise<string | undefined> {
  const result = await resolveTeacherActiveClassWithAccessServer(
    session,
    requestedClassId
  );
  return result.activeClassId;
}

/**
 * Helper dùng chung xác định danh sách lớp học giáo viên được phép truy cập
 * - Tận dụng `React.cache` để không query lại `teacher_classes` trong cùng 1 request SSR
 */
export async function resolveAuthorizedClassIds(
  session: AuthTokenPayload,
  requestedClassId?: string | null
): Promise<AuthorizedClassScope> {
  const cleanClassId = normalizeClassIdParam(requestedClassId);
  const isGlobalAccess =
    session.role === UserRole.ADMIN || session.role === UserRole.SUPER_TEACHER;

  if (isGlobalAccess) {
    return {
      authorized: true,
      targetClassIds: cleanClassId ? [cleanClassId] : null,
    };
  }

  const assignedClassIds = await getTeacherAssignedClassIdsCached(
    session.userId
  );

  if (assignedClassIds.length === 0) {
    return { authorized: false, targetClassIds: [] };
  }

  if (cleanClassId) {
    if (!assignedClassIds.includes(cleanClassId)) {
      return { authorized: false, targetClassIds: [] };
    }
    return { authorized: true, targetClassIds: [cleanClassId] };
  }

  return { authorized: true, targetClassIds: assignedClassIds };
}

/**
 * Chuẩn hóa cột JSONB `proof_image_urls` thành `string[]` an toàn
 */
function normalizeProofImageUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const urls: string[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim()) {
      urls.push(item.trim());
    } else if (
      typeof item === "object" &&
      item !== null &&
      "url" in item &&
      typeof (item as { url: unknown }).url === "string"
    ) {
      const u = (item as { url: string }).url.trim();
      if (u) urls.push(u);
    }
  }
  return urls;
}

function toStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const result = value.filter(
    (item): item is string => typeof item === "string" && item.trim().length > 0
  );
  return result.length > 0 ? result : [];
}

/**
 * Chuẩn hóa `homework_submissions.ai_raw_response` sang chuẩn `snake_case`
 * - Bỏ `readable` & `unreadable_reason` trùng lặp với cột gốc
 */
export function normalizeAiRawResponse(raw: unknown): AiRawResponseData | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;

  const transcribedText =
    typeof obj.transcribed_text === "string"
      ? obj.transcribed_text
      : typeof obj.transcribedText === "string"
        ? obj.transcribedText
        : typeof obj.ocr_transcript === "string"
          ? obj.ocr_transcript
          : undefined;
  const overallComment =
    typeof obj.overall_comment === "string"
      ? obj.overall_comment
      : typeof obj.overallComment === "string"
        ? obj.overallComment
        : typeof obj.summary_comment === "string"
          ? obj.summary_comment
          : undefined;
  const suggestedRevision =
    typeof obj.suggested_revision === "string"
      ? obj.suggested_revision
      : typeof obj.suggestedRevision === "string"
        ? obj.suggestedRevision
        : undefined;

  const uncertainties = toStringArray(obj.uncertainties);

  const possiblyTruncated =
    typeof obj.possibly_truncated === "boolean"
      ? obj.possibly_truncated
      : typeof obj.possiblyTruncated === "boolean"
        ? obj.possiblyTruncated
        : false;

  if (
    !possiblyTruncated &&
    !transcribedText &&
    !overallComment &&
    !suggestedRevision &&
    (!uncertainties || uncertainties.length === 0)
  ) {
    return null;
  }

  return {
    possibly_truncated: possiblyTruncated || undefined,
    transcribed_text: transcribedText,
    overall_comment: overallComment,
    suggested_revision: suggestedRevision,
    uncertainties,
  };
}

/**
 * ==============================================================================
 * LEVEL 1 SERVER SERVICE: Danh sách Tổng quan Bài tập Cần duyệt
 * - Gọi thẳng Postgres RPC `get_submission_missions_overview` (1 round-trip)
 * - Chỉ trả đúng các trường UI Level 1 sử dụng (rút gọn 4 trường thừa)
 * ==============================================================================
 */
export async function getSubmissionMissionsOverviewServer(
  customSession?: AuthTokenPayload | null,
  requestedClassId?: string | null,
  options?: ServerFetchOptions
): Promise<MissionSubmissionSummary[]> {
  try {
    const session =
      customSession !== undefined ? customSession : await getAuthSession();

    if (
      !session ||
      (session.role !== UserRole.TEACHER &&
        session.role !== UserRole.SUPER_TEACHER &&
        session.role !== UserRole.ADMIN)
    ) {
      return [];
    }

    const [scope, retentionConfig] = await Promise.all([
      resolveAuthorizedClassIds(session, requestedClassId),
      getDataRetentionConfig(),
    ]);
    if (!scope.authorized) {
      return [];
    }

    if (scope.targetClassIds !== null && scope.targetClassIds.length === 0) {
      return [];
    }

    const { data, error } = await supabase.rpc(
      "get_submission_missions_overview",
      {
        p_class_ids: scope.targetClassIds ?? undefined,
        p_expired_window_days: retentionConfig.late_submission_grace_days,
      }
    );

    if (error) {
      throw new Error(error.message);
    }

    const rows = (data ?? []) as {
      id: string;
      title: string;
      due_at: string;
      min_reward_coins: number;
      max_reward_coins: number;
      submission_type: MissionSubmissionType;
      total_students: number;
      submitted_count: number;
      pending_count: number;
      approved_count: number;
      rejected_count: number;
      is_expired: boolean;
    }[];

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      due_at: row.due_at,
      min_reward_coins: row.min_reward_coins,
      max_reward_coins: row.max_reward_coins,
      submission_type: row.submission_type as MissionSubmissionType,
      total_students: row.total_students,
      submitted_count: row.submitted_count,
      pending_count: row.pending_count,
      approved_count: row.approved_count,
      rejected_count: row.rejected_count,
      is_expired: row.is_expired,
    }));
  } catch (err: unknown) {
    logServerError("Lỗi tại getSubmissionMissionsOverviewServer:", err);
    if (options?.throwOnError) {
      throw err;
    }
    return [];
  }
}

function unwrapRelation<T>(raw: T | T[] | null | undefined): T | null {
  if (!raw) return null;
  return Array.isArray(raw) ? (raw[0] ?? null) : raw;
}

interface RpcDetailSubmissionRow {
  id: string;
  attempt_number: number;
  mission_id: string;
  student_id: string;
  submission_type: MissionSubmissionType;
  is_late: boolean;
  proof_image_urls: unknown;
  readable: boolean;
  unreadable_reason: string | null;
  ai_raw_response: unknown;
  ai_score: number | null;
  correct_count: number | null;
  total_questions: number | null;
  ai_suggested_coins: number;
  final_coins: number | null;
  final_score: number | null;
  student_note: string | null;
  teacher_feedback: string | null;
  approval_status: SubmissionApprovalStatus;
  reviewed_by: string | null;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  is_media_purged: boolean;
  media_purged_at: string | null;
  ai_grading_status: string | null;
  ai_grading_error: string | null;
  ai_graded_at: string | null;
  created_at: string | null;
  student_name: string | null;
  student_avatar: string | null;
  student_phone: string | null;
  min_reward_coins: number;
  max_reward_coins: number;
  errors: GradingSubmissionErrorItem[] | null;
}

interface RpcMissionDetailResponse {
  mission: MissionSubmissionSummary;
  roster: StudentRosterItem[];
  submissions: RpcDetailSubmissionRow[];
}

/**
 * ==============================================================================
 * LEVEL 2 SERVER SERVICE: Chi tiết Bài tập + Danh sách Học sinh (Roster) + Bài nộp & Lỗi AI
 * - Gọi 1 RPC Postgres duy nhất (`get_mission_submission_detail`) song song với `getAiSystemSettingConfig`
 * - Triệt tiêu hoàn toàn 4 vòng DB tuần tự, giới hạn URL `.in()` và cắt cụt 1.000 dòng PostgREST
 * ==============================================================================
 */
export async function getMissionSubmissionDetailServer(
  missionId: string,
  customSession?: AuthTokenPayload | null,
  requestedClassId?: string | null,
  options?: ServerFetchOptions
): Promise<MissionSubmissionDetailPayload | null> {
  try {
    if (!missionId || !missionId.trim()) {
      return null;
    }

    const session =
      customSession !== undefined ? customSession : await getAuthSession();

    if (
      !session ||
      (session.role !== UserRole.TEACHER &&
        session.role !== UserRole.SUPER_TEACHER &&
        session.role !== UserRole.ADMIN)
    ) {
      return null;
    }

    const [scope, aiConfig] = await Promise.all([
      resolveAuthorizedClassIds(session, requestedClassId),
      getAiSystemSettingConfig(),
    ]);

    if (!scope.authorized) {
      return null;
    }

    if (scope.targetClassIds !== null && scope.targetClassIds.length === 0) {
      return null;
    }

    const { data, error } = await supabase.rpc(
      "get_mission_submission_detail",
      {
        p_mission_id: missionId,
        p_class_ids: scope.targetClassIds,
        p_is_teacher: session.role === UserRole.TEACHER,
      }
    );

    if (error) {
      throw new Error(error.message);
    }

    if (!data || typeof data !== "object") {
      return null;
    }

    const raw = data as unknown as RpcMissionDetailResponse;
    if (!raw.mission) {
      return null;
    }

    const submissions: TeacherGradingSubmissionItem[] = (
      raw.submissions ?? []
    ).map((sub) => {
      const normalizedAiRaw = normalizeAiRawResponse(sub.ai_raw_response);
      return {
        id: sub.id,
        attempt_number: Number(sub.attempt_number ?? 1),
        mission_id: sub.mission_id,
        student_id: sub.student_id,
        submission_type: sub.submission_type,
        is_late: Boolean(sub.is_late),
        proof_image_urls: normalizeProofImageUrls(sub.proof_image_urls),
        readable: Boolean(sub.readable),
        unreadable_reason: sub.unreadable_reason ?? null,
        ai_raw_response: normalizedAiRaw,
        ai_score: sub.ai_score !== null ? Number(sub.ai_score) : null,
        correct_count: sub.correct_count ?? null,
        total_questions: sub.total_questions ?? null,
        ai_suggested_coins: Number(sub.ai_suggested_coins ?? 0),
        final_coins: sub.final_coins !== null ? Number(sub.final_coins) : null,
        final_score: sub.final_score !== null ? Number(sub.final_score) : null,
        student_note: sub.student_note ?? null,
        teacher_feedback: sub.teacher_feedback ?? null,
        approval_status: sub.approval_status,
        reviewed_by: sub.reviewed_by ?? null,
        reviewed_by_name: sub.reviewed_by_name ?? null,
        reviewed_at: sub.reviewed_at ?? null,
        is_media_purged: Boolean(sub.is_media_purged),
        media_purged_at: sub.media_purged_at ?? null,
        ai_grading_status:
          (sub.ai_grading_status as TeacherGradingSubmissionItem["ai_grading_status"]) ||
          (normalizedAiRaw ? AiGradingStatus.COMPLETED : AiGradingStatus.IDLE),
        ai_grading_error: sub.ai_grading_error ?? null,
        ai_graded_at: sub.ai_graded_at ?? null,
        created_at: sub.created_at ?? new Date().toISOString(),
        student_name:
          sub.student_name?.trim() ||
          SUBMISSION_GRADING_CONFIG.DEFAULT_STUDENT_NAME,
        student_avatar: sub.student_avatar ?? null,
        student_phone: sub.student_phone ?? null,
        min_reward_coins: Number(sub.min_reward_coins ?? 0),
        max_reward_coins: Number(sub.max_reward_coins ?? 0),
        errors: (sub.errors ?? []).map((e) => ({
          ...e,
          is_dismissed: Boolean(e.is_dismissed),
        })),
      };
    });

    const roster: StudentRosterItem[] = (raw.roster ?? []).map((r) => ({
      ...r,
      ai_score: r.ai_score !== null ? Number(r.ai_score) : null,
      final_score: r.final_score !== null ? Number(r.final_score) : null,
      final_coins: r.final_coins !== null ? Number(r.final_coins) : null,
    }));

    return {
      mission: raw.mission,
      roster,
      submissions,
      aiPenaltyConfig: {
        majorErrorPenalty: aiConfig.major_error_penalty,
        minorErrorPenalty: aiConfig.minor_error_penalty,
      },
    };
  } catch (err: unknown) {
    logServerError("Lỗi tại getMissionSubmissionDetailServer:", err);
    if (options?.throwOnError) {
      throw err;
    }
    return null;
  }
}

/**
 * Helper kiểm tra phân quyền giáo viên đối với danh sách bài nộp trước khi gọi RPC Duyệt / Từ chối / Chấm AI
 * - Tái sử dụng `getTeacherAssignedClassIdsCached` (React.cache)
 */
export async function assertTeacherCanGradeSubmissionsServer(
  session: AuthTokenPayload,
  submissionIds: string[]
): Promise<
  | { ok: true }
  | { ok: false; status: HttpStatusCode; message: string }
> {
  const validIds = submissionIds
    .map((id) => (typeof id === "string" ? id.trim() : ""))
    .filter((id) => id.length > 0);
  if (validIds.length === 0 || validIds.length !== submissionIds.length) {
    return {
      ok: false,
      status: HttpStatus.BAD_REQUEST,
      message: "Mã bài nộp không hợp lệ.",
    };
  }

  const { data: subRows, error } = await supabase
    .from("homework_submissions")
    .select(
      `
      id,
      mission_id,
      student_id,
      student:users!homework_submissions_student_id_fkey (
        id,
        class_id
      )
    `
    )
    .in("id", validIds);

  if (error || !subRows || subRows.length === 0) {
    return {
      ok: false,
      status: HttpStatus.NOT_FOUND,
      message: "Không tìm thấy bài nộp trong hệ thống.",
    };
  }

  if (subRows.length !== validIds.length) {
    return {
      ok: false,
      status: HttpStatus.NOT_FOUND,
      message: "Một số bài nộp không tồn tại trong hệ thống.",
    };
  }

  if (session.role === UserRole.TEACHER) {
    const missionIds = Array.from(new Set(subRows.map((r) => r.mission_id)));
    const studentIds = Array.from(new Set(subRows.map((r) => r.student_id)));

    const [assignedClassIds, studentMissionsRes] = await Promise.all([
      getTeacherAssignedClassIdsCached(session.userId),
      supabase
        .from("student_missions")
        .select("mission_id, student_id, class_id")
        .in("mission_id", missionIds)
        .in("student_id", studentIds),
    ]);

    if (assignedClassIds.length === 0) {
      return {
        ok: false,
        status: HttpStatus.FORBIDDEN,
        message: "Bạn chưa được phân công phụ trách lớp học nào.",
      };
    }

    const assignedSet = new Set(assignedClassIds);
    const smClassMap = new Map<string, string>();
    for (const sm of studentMissionsRes.data ?? []) {
      smClassMap.set(`${sm.mission_id}::${sm.student_id}`, sm.class_id);
    }

    for (const row of subRows) {
      const assignedClassAtMission = smClassMap.get(
        `${row.mission_id}::${row.student_id}`
      );
      const studentObj = unwrapRelation(
        row.student as
          | { id: string; class_id: string | null }
          | { id: string; class_id: string | null }[]
          | null
      );
      const currentStudentClassId = studentObj?.class_id;

      const hasPermission =
        (assignedClassAtMission && assignedSet.has(assignedClassAtMission)) ||
        (currentStudentClassId && assignedSet.has(currentStudentClassId));

      if (!hasPermission) {
        return {
          ok: false,
          status: HttpStatus.FORBIDDEN,
          message:
            "Bạn không được phân công phụ trách lớp của học sinh có bài nộp này.",
        };
      }
    }
  }

  return { ok: true };
}
