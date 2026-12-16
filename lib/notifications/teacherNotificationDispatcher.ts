import { AppRoutes, UserRole } from "@/constants";
import { supabase } from "@/lib/supabase/db";
import { MaybeArray, unwrapFirst } from "@/lib/supabase/helpers";
import {
  notifyTelegramAiGradingFailed,
  notifyTelegramBusinessEvent,
} from "@/lib/telegram/telegramNotifier";

export const TeacherNotificationType = {
  SUBMISSION_NEW: "teacher_submission_new",
  AI_GRADING_FAILED: "teacher_ai_grading_failed",
  REWARD_REQUEST: "teacher_reward_request",
  LEADERBOARD_CLOSED: "teacher_leaderboard_closed",
  CLASS_ASSIGNED: "teacher_class_assigned",
  ADMIN_CRON_ALERT: "admin_cron_alert",
} as const;

export type TeacherNotificationTypeValue =
  (typeof TeacherNotificationType)[keyof typeof TeacherNotificationType];

export interface TeacherNotificationMetadata {
  targetUrl?: string;
  classId?: string;
  className?: string;
  missionId?: string;
  studentId?: string;
  groupCount?: number;
  studentIds?: string[];
  isError?: boolean;
}

interface StudentClassInfo {
  studentName: string;
  classId: string;
  className: string;
}

interface ExistingCoalescedRow {
  id: string;
  user_id: string;
  metadata: unknown;
}

async function getStudentClassInfo(
  studentId: string
): Promise<StudentClassInfo | null> {
  const { data, error } = await supabase
    .from("users")
    .select("full_name, class_id, classes:class_id(class_name)")
    .eq("id", studentId)
    .maybeSingle();

  if (error || !data || !data.class_id) {
    return null;
  }

  const cls = unwrapFirst(
    data.classes as MaybeArray<{ class_name: string | null }>
  );

  return {
    studentName: data.full_name?.trim() || "Học sinh",
    classId: data.class_id,
    className: cls?.class_name?.trim() || "Lớp học",
  };
}

async function resolveRecipientsForClass(
  classId: string,
  excludeUserId?: string | null
): Promise<string[]> {
  const [assignedRes, globalManagersRes] = await Promise.all([
    supabase
      .from("teacher_classes")
      .select("teacher_id")
      .eq("class_id", classId),
    supabase
      .from("users")
      .select("id")
      .in("role", [UserRole.ADMIN, UserRole.SUPER_TEACHER])
      .eq("is_active", true)
      .eq("is_deleted", false),
  ]);

  const candidateIds = new Set<string>();

  for (const row of (globalManagersRes.data ?? []) as { id: string }[]) {
    candidateIds.add(row.id);
  }

  const teacherIds = ((assignedRes.data ?? []) as { teacher_id: string }[]).map(
    (r) => r.teacher_id
  );
  if (teacherIds.length > 0) {
    const { data: activeTeachers } = await supabase
      .from("users")
      .select("id")
      .in("id", teacherIds)
      .eq("is_active", true)
      .eq("is_deleted", false);

    for (const row of (activeTeachers ?? []) as { id: string }[]) {
      candidateIds.add(row.id);
    }
  }

  if (excludeUserId) {
    candidateIds.delete(excludeUserId);
  }

  return Array.from(candidateIds);
}

async function resolveAdminUserIds(
  excludeUserId?: string | null
): Promise<string[]> {
  const { data } = await supabase
    .from("users")
    .select("id")
    .eq("role", UserRole.ADMIN)
    .eq("is_active", true)
    .eq("is_deleted", false);

  const ids = new Set(((data ?? []) as { id: string }[]).map((r) => r.id));
  if (excludeUserId) {
    ids.delete(excludeUserId);
  }
  return Array.from(ids);
}

function asMetadataRecord(raw: unknown): TeacherNotificationMetadata {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  return raw as TeacherNotificationMetadata;
}

async function insertBatchNotifications(
  rows: Array<{
    user_id: string;
    title: string;
    content: string;
    type: TeacherNotificationTypeValue;
    icon_type: string;
    reference_type: string;
    reference_id: string;
    created_by: string | null;
    metadata: TeacherNotificationMetadata;
  }>
): Promise<void> {
  if (rows.length === 0) return;
  const { error } = await supabase.from("notifications").insert(rows);
  if (error) {
    console.error("[TeacherNotify] Lỗi chèn thông báo hàng loạt:", error.message);
  }
}

/**
 * 1. Thông báo khi học sinh nộp bài / nộp lại bài (gộp thông minh theo bài tập + lớp khi chưa đọc)
 */
export async function notifyTeachersNewSubmission(params: {
  missionId: string;
  missionTitle: string;
  studentId: string;
  studentName?: string;
  isResubmit?: boolean;
}): Promise<void> {
  try {
    const studentInfo = await getStudentClassInfo(params.studentId);
    if (!studentInfo) return;

    const studentName = params.studentName?.trim() || studentInfo.studentName;
    const recipients = await resolveRecipientsForClass(
      studentInfo.classId,
      params.studentId
    );
    if (recipients.length === 0) return;

    const referenceId = `${params.missionId}:${studentInfo.classId}`;
    const targetUrl = `${AppRoutes.TEACHER.SUBMISSION_DETAIL(
      params.missionId
    )}?classId=${encodeURIComponent(studentInfo.classId)}`;

    const { data: existingUnread } = await supabase
      .from("notifications")
      .select("id, user_id, metadata")
      .in("user_id", recipients)
      .eq("type", TeacherNotificationType.SUBMISSION_NEW)
      .eq("reference_type", "mission_class")
      .eq("reference_id", referenceId)
      .eq("is_read", false);

    const existingMap = new Map<string, ExistingCoalescedRow>();
    for (const row of (existingUnread ?? []) as ExistingCoalescedRow[]) {
      if (!existingMap.has(row.user_id)) {
        existingMap.set(row.user_id, row);
      }
    }

    const nowIso = new Date().toISOString();
    const toInsert: Parameters<typeof insertBatchNotifications>[0] = [];
    const updatePromises: Promise<unknown>[] = [];

    for (const recipientId of recipients) {
      const existing = existingMap.get(recipientId);
      if (existing) {
        const prevMeta = asMetadataRecord(existing.metadata);
        const prevStudentIds = Array.isArray(prevMeta.studentIds)
          ? prevMeta.studentIds.filter((s): s is string => typeof s === "string")
          : [];
        const hasSameStudent = prevStudentIds.includes(params.studentId);
        const nextStudentIds = hasSameStudent
          ? prevStudentIds
          : [...prevStudentIds, params.studentId];
        const nextGroupCount = Math.max(
          nextStudentIds.length,
          (typeof prevMeta.groupCount === "number" ? prevMeta.groupCount : 1) +
            (hasSameStudent ? 0 : 1)
        );

        const title =
          nextGroupCount <= 1
            ? `${studentName} (${studentInfo.className}) ${
                params.isResubmit ? "vừa nộp lại" : "vừa nộp"
              } bài`
            : `Có ${nextGroupCount} học sinh ${studentInfo.className} vừa nộp bài`;

        const content =
          nextGroupCount <= 1
            ? `Bài tập "${params.missionTitle}" đang chờ giáo viên kiểm tra và duyệt xu.`
            : `Bài tập "${params.missionTitle}" (mới nhất: ${studentName}) đang chờ giáo viên kiểm tra và duyệt xu.`;

        const nextMeta: TeacherNotificationMetadata = {
          ...prevMeta,
          targetUrl,
          classId: studentInfo.classId,
          className: studentInfo.className,
          missionId: params.missionId,
          groupCount: nextGroupCount,
          studentIds: nextStudentIds.slice(-30),
        };

        updatePromises.push(
          Promise.resolve(
            supabase
              .from("notifications")
              .update({
                title,
                content,
                metadata: nextMeta,
                created_at: nowIso,
                updated_at: nowIso,
              })
              .eq("id", existing.id)
          )
        );
      } else {
        const title = `${studentName} (${studentInfo.className}) ${
          params.isResubmit ? "vừa nộp lại" : "vừa nộp"
        } bài`;
        const content = `Bài tập "${params.missionTitle}" đang chờ giáo viên kiểm tra và duyệt xu.`;

        toInsert.push({
          user_id: recipientId,
          title,
          content,
          type: TeacherNotificationType.SUBMISSION_NEW,
          icon_type: "submission",
          reference_type: "mission_class",
          reference_id: referenceId,
          created_by: params.studentId,
          metadata: {
            targetUrl,
            classId: studentInfo.classId,
            className: studentInfo.className,
            missionId: params.missionId,
            groupCount: 1,
            studentIds: [params.studentId],
          },
        });
      }
    }

    await Promise.all([
      insertBatchNotifications(toInsert),
      ...updatePromises,
    ]);
  } catch (err: unknown) {
    console.error("[TeacherNotify] notifyTeachersNewSubmission error:", err);
  }
}

/**
 * 2. Thông báo khi bài nộp bị AI chấm lỗi hết lượt tự động thử lại
 */
export async function notifyTeachersAiGradingFailed(params: {
  submissionId: string;
}): Promise<void> {
  try {
    const { data, error } = await supabase
      .from("homework_submissions")
      .select(
        `
        id,
        mission_id,
        student_id,
        missions:mission_id (title),
        student:student_id (full_name, class_id, classes:class_id(class_name))
      `
      )
      .eq("id", params.submissionId)
      .maybeSingle();

    if (error || !data) return;

    const missionObj = unwrapFirst(
      data.missions as MaybeArray<{ title: string | null }>
    );
    const studentObj = unwrapFirst(
      data.student as MaybeArray<{
        full_name: string | null;
        class_id: string | null;
        classes: MaybeArray<{ class_name: string | null }>;
      }>
    );

    const classId = studentObj?.class_id;
    if (!classId) return;

    const classObj = unwrapFirst(studentObj.classes);
    const className = classObj?.class_name?.trim() || "Lớp học";
    const studentName = studentObj?.full_name?.trim() || "Học sinh";
    const missionTitle = missionObj?.title?.trim() || "Bài tập";

    const recipients = await resolveRecipientsForClass(classId, data.student_id);
    if (recipients.length === 0) return;

    const targetUrl = `${AppRoutes.TEACHER.SUBMISSION_DETAIL(
      data.mission_id
    )}?classId=${encodeURIComponent(classId)}&studentId=${encodeURIComponent(
      data.student_id
    )}`;

    await Promise.all([
      insertBatchNotifications(
        recipients.map((recipientId) => ({
          user_id: recipientId,
          title: `AI không thể chấm bài của ${studentName}`,
          content: `Bài nộp "${missionTitle}" (${className}) đã hết lượt chấm lại tự động. Giáo viên vui lòng kiểm tra và chấm tay.`,
          type: TeacherNotificationType.AI_GRADING_FAILED,
          icon_type: "submission",
          reference_type: "submission",
          reference_id: data.id,
          created_by: null,
          metadata: {
            targetUrl,
            classId,
            className,
            missionId: data.mission_id,
            studentId: data.student_id,
            isError: true,
          },
        }))
      ),
      notifyTelegramAiGradingFailed({
        studentName,
        className,
        missionTitle,
        targetUrl,
      }),
    ]);
  } catch (err: unknown) {
    console.error("[TeacherNotify] notifyTeachersAiGradingFailed error:", err);
  }
}

/**
 * 3. Thông báo khi học sinh gửi yêu cầu đổi quà Heo Đất mới
 */
export async function notifyTeachersNewRewardRequest(params: {
  requestId: string;
  studentId: string;
  choiceType: string;
  coinsToExchange: number;
  amountVnd: number;
}): Promise<void> {
  try {
    const studentInfo = await getStudentClassInfo(params.studentId);
    if (!studentInfo) return;

    const recipients = await resolveRecipientsForClass(
      studentInfo.classId,
      params.studentId
    );
    if (recipients.length === 0) return;

    const choiceLabel =
      params.choiceType === "cash" ? "nhận tiền mặt" : "chọn quà tự chọn";
    const targetUrl = `${AppRoutes.TEACHER.REWARDS}?classId=${encodeURIComponent(
      studentInfo.classId
    )}`;

    await Promise.all([
      insertBatchNotifications(
        recipients.map((recipientId) => ({
          user_id: recipientId,
          title: `Đơn đổi quà mới từ ${studentInfo.studentName}`,
          content: `${studentInfo.studentName} (${
            studentInfo.className
          }) gửi yêu cầu đổi ${params.coinsToExchange.toLocaleString(
            "vi-VN"
          )} xu ${choiceLabel} (${params.amountVnd.toLocaleString("vi-VN")}đ).`,
          type: TeacherNotificationType.REWARD_REQUEST,
          icon_type: "reward",
          reference_type: "exchange_request",
          reference_id: params.requestId || params.studentId,
          created_by: params.studentId,
          metadata: {
            targetUrl,
            classId: studentInfo.classId,
            className: studentInfo.className,
            studentId: params.studentId,
          },
        }))
      ),
      notifyTelegramBusinessEvent({
        title: "Yêu cầu đổi quà Heo Đất mới",
        lines: [
          `Học sinh: ${studentInfo.studentName} (${studentInfo.className})`,
          `Hình thức: ${choiceLabel}`,
          `Giá trị: ${params.coinsToExchange.toLocaleString("vi-VN")} xu (${params.amountVnd.toLocaleString("vi-VN")}đ)`,
        ],
        targetUrl,
        buttonText: "🔗 Mở trang Duyệt đổi quà",
      }),
    ]);
  } catch (err: unknown) {
    console.error("[TeacherNotify] notifyTeachersNewRewardRequest error:", err);
  }
}

/**
 * 4. Thông báo khi Bảng xếp hạng tháng đã chốt sổ
 */
export async function notifyTeachersLeaderboardClosed(params: {
  monthLabel: string;
  closedDetails: Array<{
    classId: string;
    className: string;
    rewardedStudents: number;
    awardedCoins: number;
  }>;
  actorUserId?: string | null;
}): Promise<void> {
  try {
    if (params.closedDetails.length === 0) return;

    const rowsToInsert: Parameters<typeof insertBatchNotifications>[0] = [];
    for (const detail of params.closedDetails) {
      const recipients = await resolveRecipientsForClass(
        detail.classId,
        params.actorUserId
      );
      if (recipients.length === 0) continue;

      const targetUrl = `${AppRoutes.TEACHER.LEADERBOARD}?classId=${encodeURIComponent(
        detail.classId
      )}`;
      const summaryText =
        detail.rewardedStudents > 0
          ? `Đã trao thưởng ${detail.awardedCoins.toLocaleString(
              "vi-VN"
            )} xu cho ${detail.rewardedStudents} học sinh dẫn đầu ${detail.className}.`
          : `Đã chốt bảng xếp hạng ${params.monthLabel} cho ${detail.className}.`;

      for (const recipientId of recipients) {
        rowsToInsert.push({
          user_id: recipientId,
          title: `Đã chốt Bảng xếp hạng ${params.monthLabel} — ${detail.className}`,
          content: summaryText,
          type: TeacherNotificationType.LEADERBOARD_CLOSED,
          icon_type: "leaderboard",
          reference_type: "leaderboard_close",
          reference_id: `${detail.classId}:${params.monthLabel}`,
          created_by: params.actorUserId ?? null,
          metadata: {
            targetUrl,
            classId: detail.classId,
            className: detail.className,
          },
        });
      }
    }

    const totalRewarded = params.closedDetails.reduce(
      (sum, d) => sum + d.rewardedStudents,
      0
    );
    const totalAwarded = params.closedDetails.reduce(
      (sum, d) => sum + d.awardedCoins,
      0
    );

    await Promise.all([
      insertBatchNotifications(rowsToInsert),
      notifyTelegramBusinessEvent({
        title: `Đã chốt Bảng xếp hạng ${params.monthLabel}`,
        lines: [
          `Số lớp đã chốt: ${params.closedDetails.length} lớp (${params.closedDetails
            .map((d) => d.className)
            .slice(0, 6)
            .join(", ")}${params.closedDetails.length > 6 ? "..." : ""})`,
          `Tổng thưởng trao: ${totalAwarded.toLocaleString("vi-VN")} xu cho ${totalRewarded} học sinh`,
        ],
        targetUrl: AppRoutes.TEACHER.LEADERBOARD,
        buttonText: "🔗 Mở Bảng xếp hạng",
      }),
    ]);
  } catch (err: unknown) {
    console.error(
      "[TeacherNotify] notifyTeachersLeaderboardClosed error:",
      err
    );
  }
}

/**
 * 5. Thông báo khi giáo viên được phân công phụ trách thêm lớp học mới
 */
export async function notifyTeacherClassAssigned(params: {
  teacherId: string;
  addedClassIds: string[];
  addedClassNames: string[];
  assignedByUserId?: string | null;
}): Promise<void> {
  try {
    if (
      params.addedClassIds.length === 0 ||
      params.teacherId === params.assignedByUserId
    ) {
      return;
    }

    const firstClassId = params.addedClassIds[0];
    const firstClassName = params.addedClassNames[0] || "Lớp học mới";
    const classNamesText = params.addedClassNames.join(", ");
    const targetUrl = `${AppRoutes.TEACHER.DASHBOARD}?classId=${encodeURIComponent(
      firstClassId
    )}`;

    await insertBatchNotifications([
      {
        user_id: params.teacherId,
        title:
          params.addedClassIds.length === 1
            ? `Bạn được phân công phụ trách ${firstClassName}`
            : `Bạn được phân công phụ trách ${params.addedClassIds.length} lớp học mới`,
        content: `Danh sách lớp vừa được giao: ${classNamesText}. Bấm để chuyển sang không gian lớp học mới.`,
        type: TeacherNotificationType.CLASS_ASSIGNED,
        icon_type: "system",
        reference_type: "teacher_classes",
        reference_id: firstClassId,
        created_by: params.assignedByUserId ?? null,
        metadata: {
          targetUrl,
          classId: firstClassId,
          className:
            params.addedClassIds.length === 1
              ? firstClassName
              : `${params.addedClassIds.length} lớp mới`,
        },
      },
    ]);
  } catch (err: unknown) {
    console.error("[TeacherNotify] notifyTeacherClassAssigned error:", err);
  }
}

const CRON_LABEL_MAP: Record<string, string> = {
  "cleanup-data": "Dọn dữ liệu cũ",
  "cleanup-ai-logs": "Dọn log AI cũ",
  "retry-ai-grading": "Chấm lại AI lỗi",
  "close-leaderboard": "Chốt sổ Bảng xếp hạng",
  "send-scheduled-reports": "Gửi báo cáo email tự động",
};

/**
 * 6. Thông báo riêng cho Quản trị viên (Admin) khi Cronjob gặp lỗi hoặc Dọn dẹp định kỳ hoàn tất
 */
export async function notifyAdminsCronEvent(params: {
  jobName: string;
  status: "success" | "partial" | "failed";
  summary: string;
  errorMessage?: string | null;
  affectedCount: number;
  triggeredBy?: string | null;
}): Promise<void> {
  try {
    const isError = params.status === "failed" || params.status === "partial";
    const isCleanupSuccess =
      params.jobName === "cleanup-data" &&
      params.status === "success" &&
      params.affectedCount > 0;

    if (!isError && !isCleanupSuccess) {
      return;
    }

    const adminIds = await resolveAdminUserIds(params.triggeredBy);
    if (adminIds.length === 0) return;

    const jobLabel = CRON_LABEL_MAP[params.jobName] ?? params.jobName;
    const title = isError
      ? `Cảnh báo: Cron "${jobLabel}" gặp sự cố`
      : `Hoàn tất dọn dẹp dữ liệu định kỳ`;
    const content = params.errorMessage
      ? `${params.summary} (${params.errorMessage})`
      : params.summary;

    await insertBatchNotifications(
      adminIds.map((adminId) => ({
        user_id: adminId,
        title,
        content,
        type: TeacherNotificationType.ADMIN_CRON_ALERT,
        icon_type: "system",
        reference_type: "cron_job",
        reference_id: params.jobName,
        created_by: params.triggeredBy ?? null,
        metadata: {
          targetUrl: AppRoutes.TEACHER.AUDIT_LOGS,
          isError,
        },
      }))
    );
  } catch (err: unknown) {
    console.error("[TeacherNotify] notifyAdminsCronEvent error:", err);
  }
}
