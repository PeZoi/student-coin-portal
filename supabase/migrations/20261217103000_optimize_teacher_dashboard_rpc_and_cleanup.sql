-- ==============================================================================
-- Migration: Tối ưu toàn diện Trang Tổng Quan Giáo Viên (Teacher Dashboard)
-- 1. Xóa 2 RPC migration tạm còn sót có rủi ro bảo mật (SECURITY DEFINER callable by anon)
-- 2. Xóa index trùng lặp trên student_missions & dọn 2 RLS policy trùng lặp gây auth_rls_initplan
-- 3. Bổ sung Partial Indexes tối ưu cho truy vấn Dashboard (Pending / Attention / Monthly Coins)
-- 4. Tạo RPC public.get_teacher_dashboard_summary(...) gom 10 queries thành 1 round-trip duy nhất
-- ==============================================================================

-- 1. Dọn dẹp 2 hàm migration tạm thời không còn sử dụng
DROP FUNCTION IF EXISTS public.temp_drop_missions_icon_type();
DROP FUNCTION IF EXISTS public.migrate_monthly_exchange_status();

-- 2. Xóa index trùng lặp trên student_missions (trùng với idx_student_missions_student_status)
DROP INDEX IF EXISTS public.idx_student_missions_student_status_lookup;

-- 3. Dọn 2 RLS policy trùng lặp dùng auth.uid() gây cảnh báo auth_rls_initplan & multiple_permissive_policies
DROP POLICY IF EXISTS "Allow authenticated read student_missions" ON public.student_missions;
DROP POLICY IF EXISTS "Allow teachers and admins manage student_missions" ON public.student_missions;

-- 4. Partial Indexes tối ưu riêng cho truy vấn tốc độ cao của Teacher Dashboard
CREATE INDEX IF NOT EXISTS idx_homework_submissions_pending_created
  ON public.homework_submissions (created_at DESC, student_id)
  WHERE approval_status = 'pending_approval'::public.submission_approval_status;

CREATE INDEX IF NOT EXISTS idx_monthly_exchange_pending_created
  ON public.monthly_exchange_requests (created_at DESC, student_id)
  WHERE status = 'pending'::public.monthly_exchange_status;

CREATE INDEX IF NOT EXISTS idx_student_missions_attention_active
  ON public.student_missions (class_id, mission_id, student_id)
  WHERE status = ANY (ARRAY['assigned'::public.student_mission_status, 'rejected'::public.student_mission_status]);

CREATE INDEX IF NOT EXISTS idx_coin_transactions_earned_created
  ON public.coin_transactions (created_at DESC, user_id, tx_type)
  WHERE amount > 0 AND tx_type <> 'EXCHANGE_REFUND';

-- 5. RPC gom toàn bộ dữ liệu Teacher Dashboard trong đúng 1 round-trip PostgreSQL
CREATE OR REPLACE FUNCTION public.get_teacher_dashboard_summary(
  p_class_ids uuid[] DEFAULT NULL,
  p_expired_window_days integer DEFAULT 7,
  p_recent_submissions_limit integer DEFAULT 5,
  p_attention_students_limit integer DEFAULT 5,
  p_top_students_limit integer DEFAULT 3,
  p_pending_rewards_limit integer DEFAULT 5
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_vn_now timestamp := timezone('Asia/Ho_Chi_Minh', v_now);
  v_month integer := EXTRACT(MONTH FROM v_vn_now)::integer;
  v_year integer := EXTRACT(YEAR FROM v_vn_now)::integer;
  v_month_start timestamptz := make_timestamptz(v_year, v_month, 1, 0, 0, 0, 'Asia/Ho_Chi_Minh');
  v_month_end timestamptz := v_month_start + INTERVAL '1 month';
  v_grace_cutoff timestamptz := v_now - make_interval(days => GREATEST(0, COALESCE(p_expired_window_days, 7)));
  v_result jsonb;
BEGIN
  WITH scoped_students AS (
    SELECT
      u.id,
      u.full_name,
      u.phone_zalo,
      u.avatar_url,
      u.class_id,
      COALESCE(c.class_name, '') AS class_name
    FROM public.users u
    LEFT JOIN public.classes c
      ON c.id = u.class_id
      AND c.is_deleted = false
    WHERE u.role = 'student'
      AND u.is_deleted = false
      AND (p_class_ids IS NULL OR u.class_id = ANY(p_class_ids))
  ),
  active_missions AS (
    SELECT
      m.id,
      m.title,
      m.due_at
    FROM public.missions m
    WHERE m.is_deleted = false
      AND m.is_active = true
      AND m.due_at >= v_grace_cutoff
      AND (
        p_class_ids IS NULL
        OR EXISTS (
          SELECT 1
          FROM public.mission_classes mc
          WHERE mc.mission_id = m.id
            AND mc.class_id = ANY(p_class_ids)
        )
      )
  ),
  pending_submissions_all AS (
    SELECT
      hs.id,
      hs.mission_id,
      hs.student_id,
      hs.proof_image_urls,
      hs.readable,
      hs.is_late,
      hs.ai_score,
      hs.correct_count,
      hs.total_questions,
      hs.ai_suggested_coins,
      hs.created_at
    FROM public.homework_submissions hs
    INNER JOIN scoped_students ss ON ss.id = hs.student_id
    WHERE hs.approval_status = 'pending_approval'::public.submission_approval_status
  ),
  recent_submissions_top AS (
    SELECT
      ps.id,
      ps.mission_id,
      COALESCE(m.title, '') AS mission_title,
      ps.student_id,
      ss.full_name AS student_name,
      ss.phone_zalo AS student_phone,
      ss.avatar_url AS student_avatar,
      CASE
        WHEN jsonb_typeof(ps.proof_image_urls) = 'array' THEN (
          SELECT COUNT(*)::integer
          FROM jsonb_array_elements_text(ps.proof_image_urls) AS img_url
          WHERE length(btrim(img_url)) > 0
        )
        ELSE 0
      END AS proof_image_count,
      ps.readable,
      ps.is_late,
      ps.created_at AS submitted_at,
      ps.ai_score,
      ps.correct_count,
      ps.total_questions,
      COALESCE(ps.ai_suggested_coins, 0)::integer AS ai_suggested_coins
    FROM pending_submissions_all ps
    INNER JOIN scoped_students ss ON ss.id = ps.student_id
    LEFT JOIN public.missions m ON m.id = ps.mission_id
    ORDER BY ps.created_at DESC
    LIMIT GREATEST(1, COALESCE(p_recent_submissions_limit, 5))
  ),
  pending_rewards_all AS (
    SELECT
      r.id,
      r.month,
      r.year,
      r.student_id,
      r.choice_type,
      r.coins_to_exchange,
      r.amount_vnd,
      r.shopee_product_url,
      r.shopee_note,
      r.status,
      r.created_at
    FROM public.monthly_exchange_requests r
    INNER JOIN scoped_students ss ON ss.id = r.student_id
    WHERE r.status = 'pending'::public.monthly_exchange_status
  ),
  pending_rewards_top AS (
    SELECT
      pr.id,
      pr.month,
      pr.year,
      pr.student_id,
      ss.full_name AS student_name,
      ss.avatar_url AS student_avatar,
      ss.phone_zalo AS student_phone,
      ss.class_id,
      ss.class_name,
      pr.choice_type,
      pr.coins_to_exchange,
      pr.amount_vnd,
      pr.shopee_product_url,
      pr.shopee_note,
      pr.status,
      pr.created_at
    FROM pending_rewards_all pr
    INNER JOIN scoped_students ss ON ss.id = pr.student_id
    ORDER BY pr.created_at DESC
    LIMIT GREATEST(1, COALESCE(p_pending_rewards_limit, 5))
  ),
  attention_raw AS (
    SELECT
      sm.id,
      sm.student_id,
      sm.mission_id,
      sm.status,
      am.title AS mission_title,
      am.due_at,
      (am.due_at < v_now) AS is_overdue,
      CASE
        WHEN sm.status = 'rejected'::public.student_mission_status THEN 0
        WHEN am.due_at < v_now THEN 1
        ELSE 2
      END AS priority
    FROM public.student_missions sm
    INNER JOIN scoped_students ss ON ss.id = sm.student_id
    INNER JOIN active_missions am ON am.id = sm.mission_id
    WHERE sm.status = ANY (ARRAY['assigned'::public.student_mission_status, 'rejected'::public.student_mission_status])
  ),
  attention_per_student AS (
    SELECT
      student_id,
      COUNT(*)::integer AS pending_mission_count
    FROM attention_raw
    GROUP BY student_id
  ),
  attention_representative AS (
    SELECT DISTINCT ON (ar.student_id)
      ar.id,
      ar.student_id,
      ss.full_name AS student_name,
      ss.phone_zalo AS student_phone,
      ss.avatar_url AS student_avatar,
      CASE
        WHEN ar.status = 'rejected'::public.student_mission_status THEN 'needs_revision'
        ELSE 'unsubmitted'
      END AS attention_type,
      ar.mission_id,
      ar.mission_title,
      ar.due_at,
      ar.is_overdue,
      ar.priority,
      aps.pending_mission_count
    FROM attention_raw ar
    INNER JOIN scoped_students ss ON ss.id = ar.student_id
    INNER JOIN attention_per_student aps ON aps.student_id = ar.student_id
    ORDER BY ar.student_id, ar.priority ASC, ar.due_at ASC
  ),
  attention_top AS (
    SELECT *
    FROM attention_representative
    ORDER BY priority ASC, due_at ASC, pending_mission_count DESC, student_name ASC
    LIMIT GREATEST(1, COALESCE(p_attention_students_limit, 5))
  ),
  monthly_coins_by_student AS (
    SELECT
      ct.user_id AS student_id,
      COALESCE(SUM(ct.amount) FILTER (WHERE ct.tx_type = 'MISSION_REWARD'), 0)::integer AS missions_coins,
      COALESCE(SUM(ct.amount) FILTER (WHERE ct.tx_type = 'WHEEL_PRIZE'), 0)::integer AS wheel_coins,
      COALESCE(SUM(ct.amount) FILTER (WHERE ct.tx_type NOT IN ('MISSION_REWARD', 'WHEEL_PRIZE', 'EXCHANGE_REFUND')), 0)::integer AS bonus_coins,
      COALESCE(SUM(ct.amount), 0)::integer AS monthly_coins_earned
    FROM public.coin_transactions ct
    INNER JOIN scoped_students ss ON ss.id = ct.user_id
    WHERE ct.amount > 0
      AND ct.tx_type <> 'EXCHANGE_REFUND'
      AND ct.created_at >= v_month_start
      AND ct.created_at < v_month_end
    GROUP BY ct.user_id
  ),
  monthly_completed_missions AS (
    SELECT
      sm.student_id,
      COUNT(*)::integer AS completed_missions_count
    FROM public.student_missions sm
    INNER JOIN scoped_students ss ON ss.id = sm.student_id
    WHERE sm.status = 'approved'::public.student_mission_status
      AND sm.assigned_at >= v_month_start
      AND sm.assigned_at < v_month_end
    GROUP BY sm.student_id
  ),
  top_students_list AS (
    SELECT
      ROW_NUMBER() OVER (
        ORDER BY mc.monthly_coins_earned DESC, COALESCE(mcm.completed_missions_count, 0) DESC, ss.full_name ASC
      )::integer AS rank,
      mc.student_id,
      ss.full_name AS student_name,
      ss.avatar_url,
      mc.monthly_coins_earned,
      COALESCE(mcm.completed_missions_count, 0)::integer AS completed_missions_count
    FROM monthly_coins_by_student mc
    INNER JOIN scoped_students ss ON ss.id = mc.student_id
    LEFT JOIN monthly_completed_missions mcm ON mcm.student_id = mc.student_id
    WHERE mc.monthly_coins_earned > 0
    ORDER BY mc.monthly_coins_earned DESC, COALESCE(mcm.completed_missions_count, 0) DESC, ss.full_name ASC
    LIMIT GREATEST(1, COALESCE(p_top_students_limit, 3))
  ),
  coin_totals AS (
    SELECT
      COALESCE(SUM(missions_coins), 0)::integer AS missions_coins,
      COALESCE(SUM(wheel_coins), 0)::integer AS wheel_coins,
      COALESCE(SUM(bonus_coins), 0)::integer AS bonus_coins,
      COALESCE(SUM(monthly_coins_earned), 0)::integer AS total_coins_awarded
    FROM monthly_coins_by_student
  ),
  wheel_spins_total AS (
    SELECT COUNT(*)::integer AS total_wheel_spins
    FROM public.wheel_spins ws
    INNER JOIN scoped_students ss ON ss.id = ws.student_id
    WHERE ws.created_at >= v_month_start
      AND ws.created_at < v_month_end
  ),
  completed_exchanges_total AS (
    SELECT
      COUNT(*)::integer AS completed_rewards_count,
      COALESCE(SUM(r.amount_vnd), 0)::bigint AS total_exchanged_vnd
    FROM public.monthly_exchange_requests r
    INNER JOIN scoped_students ss ON ss.id = r.student_id
    WHERE r.status = 'completed'::public.monthly_exchange_status
      AND r.month = v_month
      AND r.year = v_year
  )
  SELECT jsonb_build_object(
    'period', jsonb_build_object(
      'month', v_month,
      'year', v_year
    ),
    'kpis', jsonb_build_object(
      'pending_submissions_count', (SELECT COUNT(*)::integer FROM pending_submissions_all),
      'active_missions_count', (SELECT COUNT(*)::integer FROM active_missions),
      'pending_rewards_count', (SELECT COUNT(*)::integer FROM pending_rewards_all),
      'unsubmitted_students_count', (SELECT COUNT(*)::integer FROM attention_per_student)
    ),
    'recentSubmissions', COALESCE(
      (SELECT jsonb_agg(to_jsonb(r) ORDER BY r.submitted_at DESC) FROM recent_submissions_top r),
      '[]'::jsonb
    ),
    'attentionStudents', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', a.id,
            'student_id', a.student_id,
            'student_name', a.student_name,
            'student_phone', a.student_phone,
            'student_avatar', a.student_avatar,
            'attention_type', a.attention_type,
            'mission_id', a.mission_id,
            'mission_title', a.mission_title,
            'due_at', a.due_at,
            'is_overdue', a.is_overdue,
            'pending_mission_count', a.pending_mission_count
          )
          ORDER BY a.priority ASC, a.due_at ASC, a.pending_mission_count DESC, a.student_name ASC
        )
        FROM attention_top a
      ),
      '[]'::jsonb
    ),
    'topStudents', COALESCE(
      (SELECT jsonb_agg(to_jsonb(t) ORDER BY t.rank ASC) FROM top_students_list t),
      '[]'::jsonb
    ),
    'pendingRewards', COALESCE(
      (SELECT jsonb_agg(to_jsonb(p) ORDER BY p.created_at DESC) FROM pending_rewards_top p),
      '[]'::jsonb
    ),
    'coinStats', jsonb_build_object(
      'total_coins_awarded', (SELECT total_coins_awarded FROM coin_totals),
      'missions_coins', (SELECT missions_coins FROM coin_totals),
      'wheel_coins', (SELECT wheel_coins FROM coin_totals),
      'bonus_coins', (SELECT bonus_coins FROM coin_totals),
      'total_wheel_spins', (SELECT total_wheel_spins FROM wheel_spins_total),
      'total_exchanged_vnd', (SELECT total_exchanged_vnd FROM completed_exchanges_total),
      'completed_rewards_count', (SELECT completed_rewards_count FROM completed_exchanges_total)
    )
  )
  INTO v_result;

  RETURN v_result;
END;
$$;

COMMENT ON FUNCTION public.get_teacher_dashboard_summary(uuid[], integer, integer, integer, integer, integer)
  IS 'Gom toàn bộ truy vấn thống kê Trang Tổng Quan Giáo Viên thành 1 round-trip Postgres duy nhất, dùng index range scan theo tháng GMT+7 và gom nhóm học sinh cần nhắc nhở.';
