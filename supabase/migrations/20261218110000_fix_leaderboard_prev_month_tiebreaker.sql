-- ==============================================================================
-- Migration: Khắc phục logic chia 2 nhóm Tiến bộ lệch so với Bảng Top Xu tháng trước
-- - Bổ sung `prev_completed_missions_count`, `prev_last_academic_coin_at` và
--   `prev_snapshot_rank` (từ snapshot `monthly_leaderboard` tháng trước nếu đã chốt)
--   ngay trong RPC `get_live_monthly_leaderboard_raw` (không tốn thêm round-trip).
-- - Giúp BXH tháng mới cố định đúng thứ hạng tháng trước khi chia 2 nhóm
--   Dẫn Đầu / Vươn Lên thay vì dùng xu tháng hiện tại để phá thế hòa.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_live_monthly_leaderboard_raw(
  p_curr_start timestamptz,
  p_curr_end timestamptz,
  p_prev_start timestamptz,
  p_class_ids uuid[] DEFAULT NULL::uuid[]
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  WITH prev_period AS (
    SELECT
      EXTRACT(MONTH FROM (p_prev_start AT TIME ZONE 'Asia/Ho_Chi_Minh'))::integer AS month,
      EXTRACT(YEAR FROM (p_prev_start AT TIME ZONE 'Asia/Ho_Chi_Minh'))::integer AS year
  ),
  scoped_students AS (
    SELECT
      u.id,
      u.full_name,
      u.avatar_url,
      u.class_id,
      COALESCE(c.class_name, 'Lớp học') AS class_name,
      u.created_at
    FROM public.users u
    LEFT JOIN public.classes c
      ON c.id = u.class_id
     AND c.is_deleted = FALSE
    WHERE u.role = 'student'
      AND u.is_deleted = FALSE
      AND u.is_active = TRUE
      AND u.created_at < p_curr_end
      AND (
        p_class_ids IS NULL
        OR (u.class_id IS NOT NULL AND u.class_id = ANY(p_class_ids))
      )
  ),
  coin_agg AS (
    SELECT
      ct.user_id AS student_id,
      COALESCE(
        SUM(ct.amount) FILTER (
          WHERE ct.created_at >= p_curr_start AND ct.created_at < p_curr_end
        ),
        0
      )::integer AS curr_academic_coins,
      COALESCE(
        SUM(ct.amount) FILTER (
          WHERE ct.created_at >= p_prev_start AND ct.created_at < p_curr_start
        ),
        0
      )::integer AS prev_academic_coins,
      MAX(ct.created_at) FILTER (
        WHERE ct.created_at >= p_curr_start AND ct.created_at < p_curr_end
      ) AS last_academic_coin_at,
      MAX(ct.created_at) FILTER (
        WHERE ct.created_at >= p_prev_start AND ct.created_at < p_curr_start
      ) AS prev_last_academic_coin_at
    FROM public.coin_transactions ct
    INNER JOIN scoped_students ss ON ss.id = ct.user_id
    WHERE ct.created_at >= p_prev_start
      AND ct.created_at < p_curr_end
      AND ct.amount > 0
      AND ct.tx_type NOT IN (
        'WHEEL_PRIZE',
        'EXCHANGE_REFUND',
        'TOP_RANK_BONUS',
        'TOP_PROGRESS_BONUS'
      )
    GROUP BY ct.user_id
  ),
  mission_agg AS (
    SELECT
      sm.student_id,
      COUNT(*) FILTER (
        WHERE sm.assigned_at >= p_curr_start AND sm.assigned_at < p_curr_end
      )::integer AS completed_missions_count,
      COUNT(*) FILTER (
        WHERE sm.assigned_at >= p_prev_start AND sm.assigned_at < p_curr_start
      )::integer AS prev_completed_missions_count
    FROM public.student_missions sm
    INNER JOIN scoped_students ss ON ss.id = sm.student_id
    WHERE sm.status = 'approved'::student_mission_status
      AND sm.assigned_at >= p_prev_start
      AND sm.assigned_at < p_curr_end
    GROUP BY sm.student_id
  )
  SELECT COALESCE(
    JSONB_AGG(
      JSONB_BUILD_OBJECT(
        'student_id', ss.id,
        'full_name', ss.full_name,
        'avatar_url', ss.avatar_url,
        'class_id', ss.class_id,
        'class_name', ss.class_name,
        'created_at', ss.created_at,
        'curr_academic_coins', COALESCE(ca.curr_academic_coins, 0),
        'prev_academic_coins', COALESCE(ca.prev_academic_coins, 0),
        'completed_missions_count', COALESCE(ma.completed_missions_count, 0),
        'prev_completed_missions_count', COALESCE(ml_prev.completed_missions_count, ma.prev_completed_missions_count, 0),
        'last_academic_coin_at', ca.last_academic_coin_at,
        'prev_last_academic_coin_at', ca.prev_last_academic_coin_at,
        'prev_snapshot_rank', ml_prev.rank_coins
      )
    ),
    '[]'::jsonb
  )
  FROM scoped_students ss
  CROSS JOIN prev_period pp
  LEFT JOIN coin_agg ca ON ca.student_id = ss.id
  LEFT JOIN mission_agg ma ON ma.student_id = ss.id
  LEFT JOIN public.monthly_leaderboard ml_prev
    ON ml_prev.student_id = ss.id
   AND ml_prev.class_id = ss.class_id
   AND ml_prev.month = pp.month
   AND ml_prev.year = pp.year
   AND ml_prev.closed_at IS NOT NULL;
$$;
