-- ==============================================================================
-- Migration: Tạo RPC get_admin_dashboard_summary cho Admin Dashboard
-- - Gom toàn bộ KPI sức khỏe hệ thống, kinh tế xu 30 ngày, AI grading 14 ngày,
--   lượt đăng nhập 14 ngày, trạng thái cronjob gần nhất vào 1 round-trip duy nhất.
-- - Toàn bộ mốc ngày tính theo múi giờ Việt Nam (Asia/Ho_Chi_Minh, GMT+7).
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_admin_dashboard_summary(
  p_max_failed_attempts integer DEFAULT 5
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  WITH tz_bounds AS (
    SELECT
      (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS today_vn,
      date_trunc('day', NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'Asia/Ho_Chi_Minh' AS start_today_vn,
      (date_trunc('day', NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh') - INTERVAL '13 days') AT TIME ZONE 'Asia/Ho_Chi_Minh' AS start_14d_vn,
      (date_trunc('day', NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh') - INTERVAL '29 days') AT TIME ZONE 'Asia/Ho_Chi_Minh' AS start_30d_vn,
      NOW() - INTERVAL '24 hours' AS since_24h,
      NOW() - INTERVAL '7 days' AS since_7d
  ),
  -- 1. KPIs tức thì
  dau_agg AS (
    SELECT
      COUNT(DISTINCT al.user_id) FILTER (WHERE al.role = 'student')::integer AS dau_students,
      COUNT(DISTINCT al.user_id) FILTER (WHERE al.role IN ('teacher', 'super_teacher', 'admin'))::integer AS dau_teachers,
      COUNT(DISTINCT al.user_id)::integer AS dau_total
    FROM public.auth_logs al, tz_bounds b
    WHERE al.created_at >= b.start_today_vn
      AND al.status = 'SUCCESS'
      AND al.auth_action = 'LOGIN'
      AND al.user_id IS NOT NULL
  ),
  failed_login_24h AS (
    SELECT COUNT(*)::integer AS cnt
    FROM public.auth_logs al, tz_bounds b
    WHERE al.created_at >= b.since_24h
      AND al.status = 'FAILED'
  ),
  ai_24h AS (
    SELECT
      COUNT(*)::integer AS total_calls,
      COUNT(*) FILTER (WHERE agl.status = 'completed')::integer AS completed_calls,
      COUNT(*) FILTER (WHERE agl.status = 'failed')::integer AS failed_calls,
      COALESCE(ROUND(AVG(agl.duration_ms) FILTER (WHERE agl.duration_ms IS NOT NULL))::integer, 0) AS avg_duration_ms,
      COALESCE(SUM(agl.total_tokens), 0)::bigint AS total_tokens
    FROM public.ai_grading_logs agl, tz_bounds b
    WHERE agl.created_at >= b.since_24h
  ),
  cron_7d AS (
    SELECT
      COUNT(*)::integer AS total_runs,
      COUNT(*) FILTER (WHERE cel.status IN ('failed', 'error', 'partial'))::integer AS failed_runs
    FROM public.cron_execution_logs cel, tz_bounds b
    WHERE cel.created_at >= b.since_7d
  ),
  latest_cron_jobs AS (
    SELECT DISTINCT ON (cel.job_name)
      cel.job_name,
      cel.status,
      cel.duration_ms,
      cel.affected_count,
      cel.failed_count,
      cel.summary,
      cel.error_message,
      cel.created_at
    FROM public.cron_execution_logs cel
    ORDER BY cel.job_name, cel.created_at DESC
  ),
  locked_students AS (
    SELECT COUNT(*)::integer AS cnt
    FROM public.users u
    WHERE u.role = 'student'
      AND u.is_deleted = FALSE
      AND (
        (u.locked_until IS NOT NULL AND u.locked_until > NOW())
        OR COALESCE(u.failed_login_attempts, 0) >= p_max_failed_attempts
      )
  ),
  pending_ai_failed AS (
    SELECT COUNT(*)::integer AS cnt
    FROM public.homework_submissions hs
    WHERE hs.ai_grading_status = 'failed'
      AND hs.approval_status = 'pending_approval'
      AND hs.cancelled_at IS NULL
  ),
  pending_exchanges AS (
    SELECT COUNT(*)::integer AS cnt
    FROM public.monthly_exchange_requests mer
    WHERE mer.status = 'pending'
  ),
  -- 2. Kinh tế xu 30 ngày gần nhất (phát hành vs tiêu thụ)
  days_30 AS (
    SELECT generate_series(b.today_vn - 29, b.today_vn, INTERVAL '1 day')::date AS day
    FROM tz_bounds b
  ),
  coin_by_day AS (
    SELECT
      (ct.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day,
      COALESCE(SUM(ct.amount) FILTER (WHERE ct.amount > 0 AND ct.tx_type <> 'EXCHANGE_REFUND'), 0)::bigint AS issued,
      COALESCE(SUM(ABS(ct.amount)) FILTER (WHERE ct.amount < 0), 0)::bigint AS spent
    FROM public.coin_transactions ct, tz_bounds b
    WHERE ct.created_at >= b.start_30d_vn
    GROUP BY 1
  ),
  coin_series AS (
    SELECT COALESCE(
      JSONB_AGG(
        JSONB_BUILD_OBJECT(
          'date', to_char(d.day, 'YYYY-MM-DD'),
          'label', to_char(d.day, 'DD/MM'),
          'issued', COALESCE(c.issued, 0),
          'spent', COALESCE(c.spent, 0)
        ) ORDER BY d.day ASC
      ),
      '[]'::jsonb
    ) AS data
    FROM days_30 d
    LEFT JOIN coin_by_day c ON c.day = d.day
  ),
  -- 3. AI Grading 14 ngày gần nhất
  days_14 AS (
    SELECT generate_series(b.today_vn - 13, b.today_vn, INTERVAL '1 day')::date AS day
    FROM tz_bounds b
  ),
  ai_by_day AS (
    SELECT
      (agl.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day,
      COUNT(*) FILTER (WHERE agl.status = 'completed')::integer AS completed,
      COUNT(*) FILTER (WHERE agl.status = 'failed')::integer AS failed,
      COALESCE(SUM(agl.total_tokens), 0)::bigint AS total_tokens,
      COALESCE(ROUND(AVG(agl.duration_ms) FILTER (WHERE agl.duration_ms IS NOT NULL))::integer, 0) AS avg_duration_ms
    FROM public.ai_grading_logs agl, tz_bounds b
    WHERE agl.created_at >= b.start_14d_vn
    GROUP BY 1
  ),
  ai_series AS (
    SELECT COALESCE(
      JSONB_AGG(
        JSONB_BUILD_OBJECT(
          'date', to_char(d.day, 'YYYY-MM-DD'),
          'label', to_char(d.day, 'DD/MM'),
          'completed', COALESCE(a.completed, 0),
          'failed', COALESCE(a.failed, 0),
          'total_tokens', COALESCE(a.total_tokens, 0),
          'avg_duration_ms', COALESCE(a.avg_duration_ms, 0)
        ) ORDER BY d.day ASC
      ),
      '[]'::jsonb
    ) AS data
    FROM days_14 d
    LEFT JOIN ai_by_day a ON a.day = d.day
  ),
  -- 4. Lượt đăng nhập 14 ngày gần nhất
  auth_by_day AS (
    SELECT
      (al.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day,
      COUNT(*) FILTER (WHERE al.status = 'SUCCESS' AND al.auth_action = 'LOGIN' AND al.role = 'student')::integer AS student_logins,
      COUNT(*) FILTER (WHERE al.status = 'SUCCESS' AND al.auth_action = 'LOGIN' AND al.role IN ('teacher', 'super_teacher', 'admin'))::integer AS teacher_logins,
      COUNT(*) FILTER (WHERE al.status = 'FAILED')::integer AS failed_logins
    FROM public.auth_logs al, tz_bounds b
    WHERE al.created_at >= b.start_14d_vn
    GROUP BY 1
  ),
  auth_series AS (
    SELECT COALESCE(
      JSONB_AGG(
        JSONB_BUILD_OBJECT(
          'date', to_char(d.day, 'YYYY-MM-DD'),
          'label', to_char(d.day, 'DD/MM'),
          'student_logins', COALESCE(a.student_logins, 0),
          'teacher_logins', COALESCE(a.teacher_logins, 0),
          'failed_logins', COALESCE(a.failed_logins, 0)
        ) ORDER BY d.day ASC
      ),
      '[]'::jsonb
    ) AS data
    FROM days_14 d
    LEFT JOIN auth_by_day a ON a.day = d.day
  ),
  -- 5. Cơ cấu thiết bị 30 ngày (từ auth_logs)
  device_stats AS (
    SELECT
      COALESCE(COUNT(*) FILTER (WHERE LOWER(COALESCE(al.device_type, '')) = 'mobile'), 0)::integer AS mobile,
      COALESCE(COUNT(*) FILTER (WHERE LOWER(COALESCE(al.device_type, '')) = 'desktop'), 0)::integer AS desktop,
      COALESCE(COUNT(*) FILTER (WHERE LOWER(COALESCE(al.device_type, '')) NOT IN ('mobile', 'desktop')), 0)::integer AS other
    FROM public.auth_logs al, tz_bounds b
    WHERE al.created_at >= b.start_30d_vn
      AND al.status = 'SUCCESS'
      AND al.auth_action = 'LOGIN'
  )
  SELECT JSONB_BUILD_OBJECT(
    'generated_at', NOW(),
    'kpis', JSONB_BUILD_OBJECT(
      'dau_total_today', (SELECT dau_total FROM dau_agg),
      'dau_students_today', (SELECT dau_students FROM dau_agg),
      'dau_teachers_today', (SELECT dau_teachers FROM dau_agg),
      'failed_logins_24h', (SELECT cnt FROM failed_login_24h),
      'ai_total_24h', (SELECT total_calls FROM ai_24h),
      'ai_completed_24h', (SELECT completed_calls FROM ai_24h),
      'ai_failed_24h', (SELECT failed_calls FROM ai_24h),
      'ai_avg_duration_ms_24h', (SELECT avg_duration_ms FROM ai_24h),
      'ai_tokens_24h', (SELECT total_tokens FROM ai_24h),
      'cron_total_7d', (SELECT total_runs FROM cron_7d),
      'cron_failed_7d', (SELECT failed_runs FROM cron_7d),
      'locked_students_count', (SELECT cnt FROM locked_students),
      'pending_ai_failed_submissions', (SELECT cnt FROM pending_ai_failed),
      'pending_exchanges_count', (SELECT cnt FROM pending_exchanges)
    ),
    'coin_economy_daily', (SELECT data FROM coin_series),
    'ai_health_daily', (SELECT data FROM ai_series),
    'auth_activity_daily', (SELECT data FROM auth_series),
    'device_breakdown_30d', (
      SELECT JSONB_BUILD_OBJECT(
        'mobile', mobile,
        'desktop', desktop,
        'other', other
      ) FROM device_stats
    ),
    'latest_cron_jobs', COALESCE(
      (
        SELECT JSONB_AGG(
          JSONB_BUILD_OBJECT(
            'job_name', lj.job_name,
            'status', lj.status,
            'duration_ms', lj.duration_ms,
            'affected_count', lj.affected_count,
            'failed_count', lj.failed_count,
            'summary', lj.summary,
            'error_message', lj.error_message,
            'created_at', lj.created_at
          ) ORDER BY lj.job_name ASC
        )
        FROM latest_cron_jobs lj
      ),
      '[]'::jsonb
    )
  );
$$;
