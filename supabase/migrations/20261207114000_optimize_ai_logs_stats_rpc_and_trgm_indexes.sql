-- 1. Bật pg_trgm và tạo GIN Trigram Index cho tìm kiếm ilike %...% trên ai_grading_logs & ai_submission_errors
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_ai_grading_logs_student_trgm
  ON public.ai_grading_logs USING GIN (student_name_snapshot gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_ai_grading_logs_mission_trgm
  ON public.ai_grading_logs USING GIN (mission_title_snapshot gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_ai_grading_logs_model_trgm
  ON public.ai_grading_logs USING GIN (model_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_ai_grading_logs_error_trgm
  ON public.ai_grading_logs USING GIN (error_message gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_ai_submission_errors_student_text_trgm
  ON public.ai_submission_errors USING GIN (student_text gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_ai_submission_errors_correction_text_trgm
  ON public.ai_submission_errors USING GIN (correction_text gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_ai_submission_errors_explanation_trgm
  ON public.ai_submission_errors USING GIN (explanation gin_trgm_ops);

-- 2. RPC tính KPI & tỷ lệ AI bắt nhầm trực tiếp bằng SQL Aggregate (không giới hạn 1.000 dòng)
CREATE OR REPLACE FUNCTION public.get_admin_ai_logs_stats(
  p_since TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  v_total_calls INTEGER := 0;
  v_completed_calls INTEGER := 0;
  v_unreadable_calls INTEGER := 0;
  v_failed_calls INTEGER := 0;
  v_total_duration_ms BIGINT := 0;
  v_max_duration_ms INTEGER := 0;
  v_total_prompt_tokens BIGINT := 0;
  v_total_completion_tokens BIGINT := 0;
  v_total_tokens BIGINT := 0;
  v_total_detected_errors INTEGER := 0;
  v_total_dismissed_errors INTEGER := 0;
  v_by_type JSONB := '[]'::jsonb;
BEGIN
  SELECT
    COUNT(*)::INTEGER,
    COUNT(*) FILTER (WHERE status = 'completed')::INTEGER,
    COUNT(*) FILTER (WHERE status = 'unreadable')::INTEGER,
    COUNT(*) FILTER (WHERE status = 'failed')::INTEGER,
    COALESCE(SUM(COALESCE(duration_ms, 0)), 0)::BIGINT,
    COALESCE(MAX(COALESCE(duration_ms, 0)), 0)::INTEGER,
    COALESCE(SUM(COALESCE(prompt_tokens, 0)), 0)::BIGINT,
    COALESCE(SUM(COALESCE(completion_tokens, 0)), 0)::BIGINT,
    COALESCE(SUM(COALESCE(total_tokens, COALESCE(prompt_tokens, 0) + COALESCE(completion_tokens, 0))), 0)::BIGINT
  INTO
    v_total_calls,
    v_completed_calls,
    v_unreadable_calls,
    v_failed_calls,
    v_total_duration_ms,
    v_max_duration_ms,
    v_total_prompt_tokens,
    v_total_completion_tokens,
    v_total_tokens
  FROM public.ai_grading_logs
  WHERE p_since IS NULL OR created_at >= p_since;

  SELECT
    COUNT(*)::INTEGER,
    COUNT(*) FILTER (WHERE is_dismissed IS TRUE)::INTEGER
  INTO
    v_total_detected_errors,
    v_total_dismissed_errors
  FROM public.ai_submission_errors
  WHERE p_since IS NULL OR created_at >= p_since;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'error_type', agg.error_type::text,
        'total_count', agg.total_count,
        'dismissed_count', agg.dismissed_count
      )
    ),
    '[]'::jsonb
  )
  INTO v_by_type
  FROM (
    SELECT
      error_type,
      COUNT(*)::INTEGER AS total_count,
      COUNT(*) FILTER (WHERE is_dismissed IS TRUE)::INTEGER AS dismissed_count
    FROM public.ai_submission_errors
    WHERE p_since IS NULL OR created_at >= p_since
    GROUP BY error_type
  ) AS agg;

  RETURN jsonb_build_object(
    'total_calls', v_total_calls,
    'completed_calls', v_completed_calls,
    'unreadable_calls', v_unreadable_calls,
    'failed_calls', v_failed_calls,
    'avg_duration_ms', CASE WHEN v_total_calls > 0 THEN ROUND(v_total_duration_ms::numeric / v_total_calls)::INTEGER ELSE 0 END,
    'max_duration_ms', v_max_duration_ms,
    'total_prompt_tokens', v_total_prompt_tokens,
    'total_completion_tokens', v_total_completion_tokens,
    'total_tokens', v_total_tokens,
    'avg_tokens_per_call', CASE WHEN v_total_calls > 0 THEN ROUND(v_total_tokens::numeric / v_total_calls)::INTEGER ELSE 0 END,
    'total_detected_errors', v_total_detected_errors,
    'total_dismissed_errors', v_total_dismissed_errors,
    'by_type', v_by_type
  );
END;
$$;
