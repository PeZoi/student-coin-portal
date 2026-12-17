import { supabase } from "@/lib/supabase/db";
import { AuthTokenPayload } from "@/lib/auth/jwt";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";
import { getDataRetentionConfig } from "@/lib/system/serverConfig";
import {
  ExchangeChoiceType,
  ExchangeChoiceTypeValue,
  ExchangeRequestStatusType,
} from "@/constants";
import { formatDate } from "@/lib/date";
import { logServerError } from "@/lib/utils";
import {
  DashboardCoinBreakdownStats,
  DashboardCoinSourceItem,
  DashboardPendingRewardItem,
  DashboardPeriod,
  DashboardRecentSubmissionItem,
  DashboardStudentAttentionItem,
  DashboardTopStudentItem,
  TeacherDashboardKpiStats,
  TeacherDashboardPayload,
} from "../types";
import {
  createEmptyDashboardPayload,
  DASHBOARD_ASSETS,
  DASHBOARD_COIN_SOURCES_META,
  DASHBOARD_DATE_FORMAT,
  DASHBOARD_LIMITS,
  DASHBOARD_TEXTS,
  getCurrentDashboardPeriod,
} from "../constants";

interface RpcRecentSubmissionRow {
  id: string;
  mission_id: string;
  mission_title: string | null;
  student_id: string;
  student_name: string | null;
  student_phone: string | null;
  student_avatar: string | null;
  proof_image_count: number;
  readable: boolean;
  is_late: boolean;
  submitted_at: string;
  ai_score: number | null;
  correct_count: number | null;
  total_questions: number | null;
  ai_suggested_coins: number;
}

interface RpcAttentionStudentRow {
  id: string;
  student_id: string;
  student_name: string | null;
  student_phone: string | null;
  student_avatar: string | null;
  attention_type: "unsubmitted" | "needs_revision";
  mission_id: string;
  mission_title: string | null;
  due_at: string;
  is_overdue: boolean;
  pending_mission_count: number;
}

interface RpcTopStudentRow {
  rank: number;
  student_id: string;
  student_name: string | null;
  avatar_url: string | null;
  monthly_coins_earned: number;
  completed_missions_count: number;
}

interface RpcPendingRewardRow {
  id: string;
  month: number;
  year: number;
  student_id: string;
  student_name: string | null;
  student_avatar: string | null;
  student_phone: string | null;
  class_id: string | null;
  class_name: string | null;
  choice_type: ExchangeChoiceTypeValue;
  coins_to_exchange: number;
  amount_vnd: number;
  shopee_product_url: string | null;
  shopee_note: string | null;
  status: ExchangeRequestStatusType;
  created_at: string;
}

interface RpcCoinStats {
  total_coins_awarded: number;
  missions_coins: number;
  wheel_coins: number;
  bonus_coins: number;
  total_wheel_spins: number;
  total_exchanged_vnd: number;
  completed_rewards_count: number;
}

interface DashboardSummaryRpcResponse {
  period?: DashboardPeriod;
  kpis?: TeacherDashboardKpiStats;
  recentSubmissions?: RpcRecentSubmissionRow[];
  attentionStudents?: RpcAttentionStudentRow[];
  topStudents?: RpcTopStudentRow[];
  pendingRewards?: RpcPendingRewardRow[];
  coinStats?: RpcCoinStats;
}

export interface GetTeacherDashboardOptions {
  /** Nếu true (dùng trong Route Handler), ném lỗi thay vì nuốt lỗi trả payload rỗng */
  throwOnError?: boolean;
}

function resolveRewardItemName(row: RpcPendingRewardRow): string {
  if (row.shopee_note && row.shopee_note.trim()) {
    return row.shopee_note.trim();
  }
  if (row.choice_type === ExchangeChoiceType.CASH) {
    return DASHBOARD_TEXTS.REWARD_CASH_NAME(row.amount_vnd);
  }
  if (row.choice_type === ExchangeChoiceType.SPIN_GIFT) {
    return DASHBOARD_TEXTS.REWARD_SPIN_GIFT_NAME;
  }
  return DASHBOARD_TEXTS.REWARD_CUSTOM_GIFT_NAME;
}

function buildCoinBreakdown(stats?: RpcCoinStats): DashboardCoinBreakdownStats {
  const missionsCoins = Number(stats?.missions_coins ?? 0);
  const wheelCoins = Number(stats?.wheel_coins ?? 0);
  const bonusCoins = Number(stats?.bonus_coins ?? 0);
  const totalCoinsAwarded = Number(
    stats?.total_coins_awarded ?? missionsCoins + wheelCoins + bonusCoins
  );

  const calcPercent = (value: number): number => {
    if (totalCoinsAwarded <= 0) return 0;
    return Math.round((value / totalCoinsAwarded) * 100);
  };

  const coinsBySource: Record<DashboardCoinSourceItem["id"], number> = {
    missions: missionsCoins,
    wheel: wheelCoins,
    bonus: bonusCoins,
  };

  const sources: DashboardCoinSourceItem[] = DASHBOARD_COIN_SOURCES_META.map(
    (meta) => {
      const coins = coinsBySource[meta.id];
      return {
        ...meta,
        coins,
        percent: calcPercent(coins),
      };
    }
  );

  return {
    total_coins_awarded: totalCoinsAwarded,
    sources,
    total_wheel_spins: Number(stats?.total_wheel_spins ?? 0),
    total_exchanged_vnd: Number(stats?.total_exchanged_vnd ?? 0),
    completed_rewards_count: Number(stats?.completed_rewards_count ?? 0),
  };
}

function mapRpcResponseToPayload(
  raw: DashboardSummaryRpcResponse
): TeacherDashboardPayload {
  const period = raw.period ?? getCurrentDashboardPeriod();

  const recentSubmissions: DashboardRecentSubmissionItem[] = (
    raw.recentSubmissions ?? []
  ).map((sub) => {
    const incorrectCount =
      sub.total_questions !== null && sub.correct_count !== null
        ? Math.max(0, sub.total_questions - sub.correct_count)
        : null;

    return {
      id: sub.id,
      mission_id: sub.mission_id,
      mission_title:
        sub.mission_title?.trim() || DASHBOARD_TEXTS.FALLBACK_MISSION_TITLE,
      student_id: sub.student_id,
      student_name:
        sub.student_name?.trim() || DASHBOARD_TEXTS.FALLBACK_STUDENT_NAME,
      student_phone: sub.student_phone ?? undefined,
      student_avatar:
        sub.student_avatar || DASHBOARD_ASSETS.DEFAULT_STUDENT_AVATAR,
      proof_image_count: Number(sub.proof_image_count ?? 0),
      readable: Boolean(sub.readable),
      is_late: Boolean(sub.is_late),
      submitted_at: sub.submitted_at,
      ai_score: sub.ai_score !== null ? Number(sub.ai_score) : null,
      correct_count: sub.correct_count,
      incorrect_count: incorrectCount,
      ai_suggested_coins: Number(sub.ai_suggested_coins ?? 0),
    };
  });

  const attentionStudents: DashboardStudentAttentionItem[] = (
    raw.attentionStudents ?? []
  ).map((row) => {
    const isRevision = row.attention_type === "needs_revision";
    const isOverdue = Boolean(row.is_overdue);
    const dueFormatted = formatDate(row.due_at, DASHBOARD_DATE_FORMAT);

    return {
      id: row.id,
      student_id: row.student_id,
      student_name:
        row.student_name?.trim() || DASHBOARD_TEXTS.FALLBACK_STUDENT_NAME,
      student_phone: row.student_phone ?? undefined,
      student_avatar:
        row.student_avatar || DASHBOARD_ASSETS.DEFAULT_STUDENT_AVATAR,
      attention_type: row.attention_type,
      reason_badge: isRevision
        ? DASHBOARD_TEXTS.ATTENTION_BADGE.NEEDS_REVISION
        : isOverdue
          ? DASHBOARD_TEXTS.ATTENTION_BADGE.OVERDUE
          : DASHBOARD_TEXTS.ATTENTION_BADGE.UNSUBMITTED,
      mission_id: row.mission_id,
      mission_title:
        row.mission_title?.trim() || DASHBOARD_TEXTS.FALLBACK_MISSION_TITLE,
      due_label: isOverdue
        ? DASHBOARD_TEXTS.ATTENTION_DUE_LABEL.OVERDUE(dueFormatted)
        : DASHBOARD_TEXTS.ATTENTION_DUE_LABEL.UPCOMING(dueFormatted),
      is_overdue: isOverdue,
      pending_mission_count: Math.max(1, Number(row.pending_mission_count ?? 1)),
    };
  });

  const topStudents: DashboardTopStudentItem[] = (raw.topStudents ?? []).map(
    (row, idx) => ({
      rank: Number(row.rank ?? idx + 1),
      student_id: row.student_id,
      student_name:
        row.student_name?.trim() || DASHBOARD_TEXTS.FALLBACK_STUDENT_NAME,
      avatar_url: row.avatar_url || DASHBOARD_ASSETS.DEFAULT_STUDENT_AVATAR,
      monthly_coins_earned: Number(row.monthly_coins_earned ?? 0),
      completed_missions_count: Number(row.completed_missions_count ?? 0),
    })
  );

  const pendingRewards: DashboardPendingRewardItem[] = (
    raw.pendingRewards ?? []
  ).map((row) => ({
    id: row.id,
    month: Number(row.month),
    year: Number(row.year),
    student_id: row.student_id,
    student_name:
      row.student_name?.trim() || DASHBOARD_TEXTS.FALLBACK_STUDENT_NAME,
    student_avatar:
      row.student_avatar || DASHBOARD_ASSETS.DEFAULT_STUDENT_AVATAR,
    student_phone: row.student_phone ?? null,
    class_id: row.class_id ?? undefined,
    class_name: row.class_name ?? "",
    choice_type: row.choice_type,
    item_name: resolveRewardItemName(row),
    coins_to_exchange: Number(row.coins_to_exchange ?? 0),
    amount_vnd: Number(row.amount_vnd ?? 0),
    shopee_product_url: row.shopee_product_url,
    shopee_note: row.shopee_note,
    created_at: row.created_at,
    status: row.status,
  }));

  return {
    period,
    kpis: {
      pending_submissions_count: Number(
        raw.kpis?.pending_submissions_count ?? 0
      ),
      active_missions_count: Number(raw.kpis?.active_missions_count ?? 0),
      pending_rewards_count: Number(raw.kpis?.pending_rewards_count ?? 0),
      unsubmitted_students_count: Number(
        raw.kpis?.unsubmitted_students_count ?? 0
      ),
    },
    recentSubmissions,
    attentionStudents,
    topStudents,
    pendingRewards,
    coinBreakdown: buildCoinBreakdown(raw.coinStats),
  };
}

/**
 * Server Service tải toàn bộ dữ liệu trang Tổng quan Giáo viên trong 1 round-trip PostgreSQL duy nhất
 * - Chạy trực tiếp trên Server Component (0ms HTTP round-trip) hoặc qua GET /api/teacher/dashboard
 * - Tự động kiểm tra phân quyền theo vai trò & lớp học (đã memoize bằng React.cache)
 * - Gọi RPC `public.get_teacher_dashboard_summary` tránh hoàn toàn URL `.in()` overflow & `max_rows = 1000`
 */
export async function getTeacherDashboardServer(
  session: AuthTokenPayload,
  requestedClassId?: string | null,
  options?: GetTeacherDashboardOptions
): Promise<TeacherDashboardPayload> {
  const emptyPayload = createEmptyDashboardPayload();

  try {
    const [scope, retentionConfig] = await Promise.all([
      resolveAuthorizedClassIds(session, requestedClassId),
      getDataRetentionConfig(),
    ]);
    if (!scope.authorized) {
      return emptyPayload;
    }

    const { data, error } = await supabase.rpc(
      "get_teacher_dashboard_summary",
      {
        p_class_ids: scope.targetClassIds,
        p_expired_window_days: retentionConfig.late_submission_grace_days,
        p_recent_submissions_limit: DASHBOARD_LIMITS.RECENT_SUBMISSIONS,
        p_attention_students_limit: DASHBOARD_LIMITS.ATTENTION_STUDENTS,
        p_top_students_limit: DASHBOARD_LIMITS.TOP_STUDENTS,
        p_pending_rewards_limit: DASHBOARD_LIMITS.PENDING_REWARDS,
      }
    );

    if (error) {
      throw new Error(error.message);
    }

    if (!data || typeof data !== "object") {
      return emptyPayload;
    }

    return mapRpcResponseToPayload(data as DashboardSummaryRpcResponse);
  } catch (err: unknown) {
    logServerError("Lỗi máy chủ tại getTeacherDashboardServer:", err);
    if (options?.throwOnError) {
      throw err;
    }
    return emptyPayload;
  }
}
