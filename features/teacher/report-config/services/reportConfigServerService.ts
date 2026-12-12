import {
  ExchangeRequestStatus,
  getExchangeChoiceTypeLabel,
  UserRole,
} from "@/constants";
import { getMissionDeadlineMeta } from "@/features/teacher/mission-management/utils";
import { AuthTokenPayload } from "@/lib/auth/jwt";
import { formatDate } from "@/lib/date";
import { sendSmtpEmail } from "@/lib/email/smtpClient";
import {
  buildPendingRewardClassGroups,
  buildReportExcelBuffer,
  buildSubmissionClassGroups,
  renderReportEmailHtml,
  renderReportEmailSubject,
  ReportMissionStatusTone,
  ReportRewardRow,
  ReportSubmissionRow,
  RewardsReportDataset,
  storedReportSettingsToRenderSettings,
  SubmissionsReportDataset,
  summarizeRewards,
  summarizeSubmissions,
} from "@/lib/reports/reportTemplateRenderer";
import { supabase } from "@/lib/supabase/db";
import {
  getDataRetentionConfig,
  getReportEmailSettingConfig,
} from "@/lib/system/serverConfig";
import { ReportEmailSettingConfig } from "@/types/systemConfig";
import { logServerError } from "@/lib/utils";
import {
  ReportContentSection,
  ReportDispatchResult,
  ReportFrequency,
  ReportRecipientRule,
  ReportRuleSubmitData,
} from "../types";

interface ReportConfigDbRow {
  id: string;
  report_name: string;
  emails: string[] | null;
  class_ids: string[] | null;
  frequency: string;
  days_of_week: number[] | null;
  days_of_month: number[] | null;
  include_last_day_of_month: boolean | null;
  send_hour: number;
  send_minute: number;
  timezone: string | null;
  section: string;
  enabled: boolean | null;
  last_sent_at: string | null;
  last_dispatched_slot: string | null;
  last_error: string | null;
  retry_count: number | null;
  failed_slot: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportConfigRecord extends ReportRecipientRule {
  lastDispatchedSlot: string | null;
  retryCount: number;
  failedSlot: string | null;
}

function mapRowToRule(row: ReportConfigDbRow): ReportConfigRecord {
  const frequency: ReportFrequency =
    row.frequency === "daily" ||
    row.frequency === "weekly" ||
    row.frequency === "monthly"
      ? row.frequency
      : "weekly";

  const section: ReportContentSection =
    row.section === "rewards" ? "rewards" : "submissions";

  return {
    id: row.id,
    reportName: row.report_name,
    emails: Array.isArray(row.emails) ? row.emails : [],
    classIds: Array.isArray(row.class_ids) ? row.class_ids : [],
    frequency,
    daysOfWeek: Array.isArray(row.days_of_week) ? row.days_of_week : [1],
    daysOfMonth: Array.isArray(row.days_of_month) ? row.days_of_month : [1],
    includeLastDayOfMonth: Boolean(row.include_last_day_of_month),
    sendHour: row.send_hour,
    sendMinute: row.send_minute,
    timezone: row.timezone || "Asia/Ho_Chi_Minh",
    section,
    enabled: Boolean(row.enabled),
    lastSentAt: row.last_sent_at,
    lastError: row.last_error,
    lastDispatchedSlot: row.last_dispatched_slot,
    retryCount: row.retry_count ?? 0,
    failedSlot: row.failed_slot ?? null,
  };
}

function toPublicRule(record: ReportConfigRecord): ReportRecipientRule {
  const {
    lastDispatchedSlot: _slot,
    retryCount: _retry,
    failedSlot: _failedSlot,
    ...rest
  } = record;
  void _slot;
  void _retry;
  void _failedSlot;
  return rest;
}

function dedupeStrings(items: string[]): string[] {
  return Array.from(new Set(items.map((s) => s.trim()).filter(Boolean)));
}

function normalizeNumberArray(items: number[]): number[] {
  return Array.from(new Set(items)).sort((a, b) => a - b);
}

/**
 * Lấy danh sách toàn bộ cấu hình báo cáo tự động cho trang /teacher/report-config
 */
export async function getReportConfigsServer(
  session: AuthTokenPayload
): Promise<ReportRecipientRule[]> {
  if (
    session.role !== UserRole.ADMIN &&
    session.role !== UserRole.SUPER_TEACHER
  ) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from("report_email_configs")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      if (error) {
        logServerError("[ReportConfigServer] Lỗi đọc danh sách cấu hình:", error);
      }
      return [];
    }

    return (data as ReportConfigDbRow[]).map((row) =>
      toPublicRule(mapRowToRule(row))
    );
  } catch (err: unknown) {
    logServerError("[ReportConfigServer] Lỗi ngoại lệ getReportConfigsServer:", err);
    return [];
  }
}

export async function getEnabledReportConfigRecordsServer(): Promise<
  ReportConfigRecord[]
> {
  const { data, error } = await supabase
    .from("report_email_configs")
    .select("*")
    .eq("enabled", true)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Không thể đọc cấu hình báo cáo đang bật: ${error.message}`);
  }

  return ((data ?? []) as ReportConfigDbRow[]).map(mapRowToRule);
}

export async function getReportConfigByIdServer(
  id: string
): Promise<ReportConfigRecord | null> {
  const { data, error } = await supabase
    .from("report_email_configs")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Không thể tìm cấu hình báo cáo: ${error.message}`);
  }

  return data ? mapRowToRule(data as ReportConfigDbRow) : null;
}

export async function createReportConfigServer(
  session: AuthTokenPayload,
  input: ReportRuleSubmitData
): Promise<ReportRecipientRule> {
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from("report_email_configs")
    .insert({
      report_name: input.reportName.trim(),
      emails: dedupeStrings(input.emails.map((e) => e.toLowerCase())),
      class_ids: dedupeStrings(input.classIds),
      frequency: input.frequency,
      days_of_week: normalizeNumberArray(input.daysOfWeek),
      days_of_month: normalizeNumberArray(input.daysOfMonth),
      include_last_day_of_month: input.includeLastDayOfMonth,
      send_hour: input.sendHour,
      send_minute: input.sendMinute,
      timezone: input.timezone || "Asia/Ho_Chi_Minh",
      section: input.section,
      enabled: input.enabled,
      created_by: session.userId,
      created_at: nowIso,
      updated_at: nowIso,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(
      `Không thể tạo cấu hình báo cáo: ${error?.message ?? "Lỗi không xác định"}`
    );
  }

  return toPublicRule(mapRowToRule(data as ReportConfigDbRow));
}

export async function updateReportConfigServer(
  id: string,
  input: ReportRuleSubmitData
): Promise<ReportRecipientRule> {
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from("report_email_configs")
    .update({
      report_name: input.reportName.trim(),
      emails: dedupeStrings(input.emails.map((e) => e.toLowerCase())),
      class_ids: dedupeStrings(input.classIds),
      frequency: input.frequency,
      days_of_week: normalizeNumberArray(input.daysOfWeek),
      days_of_month: normalizeNumberArray(input.daysOfMonth),
      include_last_day_of_month: input.includeLastDayOfMonth,
      send_hour: input.sendHour,
      send_minute: input.sendMinute,
      timezone: input.timezone || "Asia/Ho_Chi_Minh",
      section: input.section,
      enabled: input.enabled,
      updated_at: nowIso,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(`Không thể cập nhật cấu hình báo cáo: ${error.message}`);
  }
  if (!data) {
    throw new Error("Không tìm thấy cấu hình báo cáo cần cập nhật.");
  }

  return toPublicRule(mapRowToRule(data as ReportConfigDbRow));
}

export async function toggleReportConfigEnabledServer(
  id: string,
  enabled: boolean
): Promise<ReportRecipientRule> {
  const { data, error } = await supabase
    .from("report_email_configs")
    .update({
      enabled,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(`Không thể cập nhật trạng thái báo cáo: ${error.message}`);
  }
  if (!data) {
    throw new Error("Không tìm thấy cấu hình báo cáo.");
  }

  return toPublicRule(mapRowToRule(data as ReportConfigDbRow));
}

export async function getReportConfigAuditSnapshotServer(
  id: string
): Promise<Record<string, unknown> | null> {
  const { data } = await supabase
    .from("report_email_configs")
    .select(
      "report_name, emails, class_ids, section, frequency, days_of_week, days_of_month, include_last_day_of_month, send_hour, enabled"
    )
    .eq("id", id)
    .maybeSingle();

  if (!data) return null;
  return {
    reportName: data.report_name,
    emails: Array.isArray(data.emails) ? data.emails : [],
    classIds: Array.isArray(data.class_ids) ? data.class_ids : [],
    section: data.section,
    frequency: data.frequency,
    daysOfWeek: Array.isArray(data.days_of_week) ? data.days_of_week : [],
    daysOfMonth: Array.isArray(data.days_of_month) ? data.days_of_month : [],
    includeLastDayOfMonth: Boolean(data.include_last_day_of_month),
    sendHour: data.send_hour,
    enabled: data.enabled,
  };
}

export async function deleteReportConfigServer(id: string): Promise<void> {
  const { error } = await supabase
    .from("report_email_configs")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(`Không thể xóa cấu hình báo cáo: ${error.message}`);
  }
}

/* ============================================================================
 * TỔNG HỢP DỮ LIỆU THẬT TỪ SUPABASE (RPC + BATCH CACHE THEO LỚP CHO CRON)
 * ============================================================================ */

interface ClassRow {
  id: string;
  class_name: string;
}

interface StudentNameClassRow {
  id: string;
  full_name: string;
  class_id: string | null;
}

interface ReportSubmissionsRpcRow {
  class_id: string;
  class_name: string;
  mission_id: string;
  mission_title: string;
  due_at: string;
  assigned_count: number;
  submitted_count: number;
  pending_review_count: number;
  unsubmitted_count: number;
}

interface RewardDbRow {
  id: string;
  student_id: string;
  choice_type: string;
  coins_to_exchange: number;
  amount_vnd: number;
  shopee_note: string | null;
  shopee_product_url: string | null;
  status: string;
  created_at: string;
}

type RetentionConfigResult = Awaited<ReturnType<typeof getDataRetentionConfig>>;

export interface ReportCronBatchContext {
  getEmailSettings: () => Promise<ReportEmailSettingConfig>;
  getRetentionConfig: () => Promise<RetentionConfigResult>;
  getSubmissionRowsForClasses: (
    classIds: string[],
    graceDays: number
  ) => Promise<ReportSubmissionRow[]>;
  getRewardRowsForClasses: (classIds: string[]) => Promise<ReportRewardRow[]>;
}

async function fetchSubmissionRowsByClassViaRpc(
  classIds: string[],
  graceDays: number
): Promise<Map<string, ReportSubmissionRow[]>> {
  const map = new Map<string, ReportSubmissionRow[]>();
  for (const cid of classIds) {
    map.set(cid, []);
  }
  if (classIds.length === 0) return map;

  const graceCutoffIso = new Date(
    Date.now() - Math.max(0, graceDays) * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data, error } = await supabase.rpc("get_report_submissions_summary", {
    p_class_ids: classIds,
    p_grace_cutoff: graceCutoffIso,
  });

  if (error) {
    throw new Error(`Lỗi truy vấn tổng hợp bài nộp (RPC): ${error.message}`);
  }

  for (const row of (data ?? []) as ReportSubmissionsRpcRow[]) {
    if (row.assigned_count <= 0) continue;

    const completionRate =
      row.assigned_count > 0
        ? Math.round((row.submitted_count / row.assigned_count) * 100)
        : 0;

    const deadlineMeta = getMissionDeadlineMeta(
      row.due_at,
      true,
      false,
      graceDays
    );

    let statusTone: ReportMissionStatusTone = "active";
    let statusLabel = deadlineMeta.relativeLabel;
    if (deadlineMeta.urgency === "soon") {
      statusTone = "soon";
    } else if (deadlineMeta.urgency === "expired") {
      statusTone = "grace";
      statusLabel = "Đang nộp bù";
    }

    const list = map.get(row.class_id) ?? [];
    list.push({
      classId: row.class_id,
      className: row.class_name,
      missionId: row.mission_id,
      missionTitle: row.mission_title,
      dueDateLabel: `${deadlineMeta.formattedDate} ${deadlineMeta.formattedTime}`,
      statusLabel,
      statusTone,
      assignedCount: row.assigned_count,
      submittedCount: row.submitted_count,
      pendingReviewCount: row.pending_review_count,
      unsubmittedCount: row.unsubmitted_count,
      completionRate,
    });
    map.set(row.class_id, list);
  }

  return map;
}

async function fetchRewardRowsByClassFromDb(
  classIds: string[]
): Promise<Map<string, ReportRewardRow[]>> {
  const map = new Map<string, ReportRewardRow[]>();
  for (const cid of classIds) {
    map.set(cid, []);
  }
  if (classIds.length === 0) return map;

  const [classesRes, studentsRes] = await Promise.all([
    supabase
      .from("classes")
      .select("id, class_name")
      .in("id", classIds)
      .eq("is_deleted", false)
      .order("class_name", { ascending: true }),
    supabase
      .from("users")
      .select("id, full_name, class_id")
      .eq("role", UserRole.STUDENT)
      .eq("is_deleted", false)
      .in("class_id", classIds),
  ]);

  if (classesRes.error) {
    throw new Error(`Lỗi truy vấn danh sách lớp: ${classesRes.error.message}`);
  }
  if (studentsRes.error) {
    throw new Error(
      `Lỗi truy vấn danh sách học sinh đổi quà: ${studentsRes.error.message}`
    );
  }

  const classMap = new Map<string, ClassRow>();
  for (const c of (classesRes.data ?? []) as ClassRow[]) {
    classMap.set(c.id, c);
  }

  const studentMap = new Map<string, StudentNameClassRow>();
  for (const s of (studentsRes.data ?? []) as StudentNameClassRow[]) {
    if (s.class_id && classMap.has(s.class_id)) {
      studentMap.set(s.id, s);
    }
  }

  const studentIds = Array.from(studentMap.keys());
  if (studentIds.length === 0) {
    return map;
  }

  const { data: requestsData, error: requestsError } = await supabase
    .from("monthly_exchange_requests")
    .select(
      "id, student_id, choice_type, coins_to_exchange, amount_vnd, shopee_note, shopee_product_url, status, created_at"
    )
    .eq("status", ExchangeRequestStatus.PENDING)
    .in("student_id", studentIds)
    .order("created_at", { ascending: false });

  if (requestsError) {
    throw new Error(
      `Lỗi truy vấn yêu cầu đổi quà: ${requestsError.message}`
    );
  }

  for (const req of (requestsData ?? []) as RewardDbRow[]) {
    const student = studentMap.get(req.student_id);
    const classId = student?.class_id;
    if (!student || !classId) continue;

    const cls = classMap.get(classId);
    if (!cls) continue;

    const choiceLabel = getExchangeChoiceTypeLabel(req.choice_type);
    const giftDetail =
      req.shopee_note?.trim() ||
      (req.shopee_product_url?.trim()
        ? `Quà tự chọn (${req.shopee_product_url.trim().slice(0, 48)})`
        : `Đổi ${req.coins_to_exchange.toLocaleString("vi-VN")} xu nhận ${choiceLabel.toLowerCase()}`);

    const list = map.get(classId) ?? [];
    list.push({
      studentName: student.full_name,
      classId,
      className: cls.class_name,
      choiceType: choiceLabel,
      giftDetail,
      coins: req.coins_to_exchange,
      amountVnd: req.amount_vnd,
      status: "pending",
      statusLabel: "Chờ duyệt",
      requestedAt: formatDate(req.created_at, "dd/MM/yyyy HH:mm"),
    });
    map.set(classId, list);
  }

  return map;
}

/**
 * Tạo bộ nhớ đệm dùng chung cho một lượt chạy Cronjob để không lặp lại query cấu hình & DB theo lớp
 */
export function createReportCronBatchContext(): ReportCronBatchContext {
  let emailSettingsPromise: Promise<ReportEmailSettingConfig> | null = null;
  let retentionConfigPromise: Promise<RetentionConfigResult> | null = null;
  const submissionCache = new Map<string, ReportSubmissionRow[]>();
  const rewardCache = new Map<string, ReportRewardRow[]>();

  return {
    getEmailSettings() {
      if (!emailSettingsPromise) {
        emailSettingsPromise = getReportEmailSettingConfig();
      }
      return emailSettingsPromise;
    },
    getRetentionConfig() {
      if (!retentionConfigPromise) {
        retentionConfigPromise = getDataRetentionConfig();
      }
      return retentionConfigPromise;
    },
    async getSubmissionRowsForClasses(classIds, graceDays) {
      const uniqueIds = dedupeStrings(classIds);
      const missingIds = uniqueIds.filter((id) => !submissionCache.has(id));
      if (missingIds.length > 0) {
        const fetched = await fetchSubmissionRowsByClassViaRpc(
          missingIds,
          graceDays
        );
        for (const [cid, rows] of fetched.entries()) {
          submissionCache.set(cid, rows);
        }
      }

      const combined: ReportSubmissionRow[] = [];
      for (const cid of uniqueIds) {
        const rows = submissionCache.get(cid);
        if (rows && rows.length > 0) {
          combined.push(...rows);
        }
      }
      return combined.sort((a, b) => a.className.localeCompare(b.className, "vi"));
    },
    async getRewardRowsForClasses(classIds) {
      const uniqueIds = dedupeStrings(classIds);
      const missingIds = uniqueIds.filter((id) => !rewardCache.has(id));
      if (missingIds.length > 0) {
        const fetched = await fetchRewardRowsByClassFromDb(missingIds);
        for (const [cid, rows] of fetched.entries()) {
          rewardCache.set(cid, rows);
        }
      }

      const combined: ReportRewardRow[] = [];
      for (const cid of uniqueIds) {
        const rows = rewardCache.get(cid);
        if (rows && rows.length > 0) {
          combined.push(...rows);
        }
      }
      return combined.sort((a, b) => a.className.localeCompare(b.className, "vi"));
    },
  };
}

async function buildLiveSubmissionsDataset(
  classIds: string[],
  graceDays: number,
  batchContext?: ReportCronBatchContext
): Promise<SubmissionsReportDataset> {
  if (classIds.length === 0) {
    return { groups: [], summary: summarizeSubmissions([]) };
  }

  let rows: ReportSubmissionRow[];
  if (batchContext) {
    rows = await batchContext.getSubmissionRowsForClasses(classIds, graceDays);
  } else {
    const map = await fetchSubmissionRowsByClassViaRpc(classIds, graceDays);
    rows = Array.from(map.values()).flat();
  }

  const groups = buildSubmissionClassGroups(rows);
  return { groups, summary: summarizeSubmissions(groups) };
}

async function buildLiveRewardsDataset(
  classIds: string[],
  batchContext?: ReportCronBatchContext
): Promise<RewardsReportDataset> {
  if (classIds.length === 0) {
    return { groups: [], summary: summarizeRewards([]) };
  }

  let rows: ReportRewardRow[];
  if (batchContext) {
    rows = await batchContext.getRewardRowsForClasses(classIds);
  } else {
    const map = await fetchRewardRowsByClassFromDb(classIds);
    rows = Array.from(map.values())
      .flat()
      .sort((a, b) => a.className.localeCompare(b.className, "vi"));
  }

  const groups = buildPendingRewardClassGroups(rows);
  return { groups, summary: summarizeRewards(groups) };
}

/**
 * Thực thi tổng hợp dữ liệu thật + dựng Email HTML/Excel + gửi qua Gmail SMTP
 */
export async function dispatchReportRuleEmailServer(
  rule: Pick<
    ReportRecipientRule,
    "id" | "reportName" | "emails" | "classIds" | "section"
  >,
  options?: {
    isTest?: boolean;
    dryRun?: boolean;
    slotKey?: string | null;
    retrySlotKey?: string | null;
    currentRetryCount?: number;
    persistStatus?: boolean;
    batchContext?: ReportCronBatchContext;
  }
): Promise<ReportDispatchResult> {
  const [storedEmailSettings, retentionConfig] = await Promise.all([
    options?.batchContext
      ? options.batchContext.getEmailSettings()
      : getReportEmailSettingConfig(),
    options?.batchContext
      ? options.batchContext.getRetentionConfig()
      : getDataRetentionConfig(),
  ]);

  const renderSettings =
    storedReportSettingsToRenderSettings(storedEmailSettings);
  const graceDays = retentionConfig.late_submission_grace_days;
  const now = new Date();
  const tpl = renderSettings.templates[rule.section];

  const submissionsData =
    rule.section === "submissions"
      ? await buildLiveSubmissionsDataset(
          rule.classIds,
          graceDays,
          options?.batchContext
        )
      : undefined;
  const rewardsData =
    rule.section === "rewards"
      ? await buildLiveRewardsDataset(rule.classIds, options?.batchContext)
      : undefined;

  const itemsCount =
    rule.section === "submissions"
      ? submissionsData?.summary.totalMissions ?? 0
      : rewardsData?.summary.totalPendingRequests ?? 0;

  const classCount =
    rule.section === "submissions"
      ? submissionsData?.summary.totalClasses ?? 0
      : rewardsData?.summary.totalClasses ?? 0;

  const subject = renderReportEmailSubject({
    settings: renderSettings,
    templateKey: rule.section,
    reportName: options?.isTest ? `[TEST] ${rule.reportName}` : rule.reportName,
    classCount: classCount || rule.classIds.length,
    now,
  });

  if (itemsCount === 0) {
    const reason =
      rule.section === "submissions"
        ? "Hiện không có bài tập nào đang hoạt động (chưa lưu trữ) trong các lớp đã chọn."
        : "Hiện không có yêu cầu đổi quà nào đang chờ duyệt trong các lớp đã chọn.";

    if (options?.persistStatus && options.retrySlotKey && rule.id !== "preview-draft") {
      await supabase
        .from("report_email_configs")
        .update({
          failed_slot: null,
          retry_count: 0,
          updated_at: new Date().toISOString(),
        })
        .eq("id", rule.id);
    }

    return {
      ruleId: rule.id,
      reportName: rule.reportName,
      section: rule.section,
      sent: false,
      skippedEmpty: true,
      recipientsCount: rule.emails.length,
      itemsCount: 0,
      attachedExcel: false,
      excelFileName: null,
      subject,
      reason,
    };
  }

  const html = renderReportEmailHtml({
    settings: renderSettings,
    templateKey: rule.section,
    reportName: rule.reportName,
    submissionsData,
    rewardsData,
    isLocalPreview: false,
    now,
  });

  const excelAttachment = tpl.attachExcel
    ? buildReportExcelBuffer({
        settings: renderSettings,
        templateKey: rule.section,
        submissionsData,
        rewardsData,
        graceDays,
        now,
      })
    : null;

  if (options?.dryRun) {
    return {
      ruleId: rule.id,
      reportName: rule.reportName,
      section: rule.section,
      sent: false,
      skippedEmpty: false,
      recipientsCount: rule.emails.length,
      itemsCount,
      attachedExcel: Boolean(excelAttachment),
      excelFileName: excelAttachment?.fileName ?? null,
      subject,
      reason: "Chế độ kiểm tra trước (dryRun): chưa gửi email thật.",
    };
  }

  try {
    const smtpRes = await sendSmtpEmail({
      to: rule.emails,
      subject,
      html,
      fromName: renderSettings.brandName,
      attachments: excelAttachment
        ? [
            {
              filename: excelAttachment.fileName,
              content: excelAttachment.buffer,
            },
          ]
        : undefined,
    });

    const sentAtIso = new Date().toISOString();

    if (options?.persistStatus && rule.id !== "preview-draft") {
      const updatePayload: Record<string, unknown> = {
        last_sent_at: sentAtIso,
        last_error: null,
        retry_count: 0,
        failed_slot: null,
        updated_at: sentAtIso,
      };
      if (options.slotKey) {
        updatePayload.last_dispatched_slot = options.slotKey;
      }

      await supabase
        .from("report_email_configs")
        .update(updatePayload)
        .eq("id", rule.id);
    }

    return {
      ruleId: rule.id,
      reportName: rule.reportName,
      section: rule.section,
      sent: true,
      skippedEmpty: false,
      recipientsCount: rule.emails.length,
      itemsCount,
      attachedExcel: Boolean(excelAttachment),
      excelFileName: excelAttachment?.fileName ?? null,
      subject,
      messageId: smtpRes.messageId,
      lastSentAt: sentAtIso,
    };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));

    if (options?.persistStatus && rule.id !== "preview-draft") {
      const errorUpdate: Record<string, unknown> = {
        last_error: error.message.slice(0, 500),
        updated_at: new Date().toISOString(),
      };
      if (options.retrySlotKey) {
        errorUpdate.failed_slot = options.retrySlotKey;
        errorUpdate.retry_count = (options.currentRetryCount ?? 0) + 1;
      }

      await supabase
        .from("report_email_configs")
        .update(errorUpdate)
        .eq("id", rule.id);
    }

    throw error;
  }
}
