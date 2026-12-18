-- ==============================================================================
-- Migration: RPC lấy danh sách các kỳ (tháng, năm) thực tế đã có dữ liệu chốt sổ
-- trong `monthly_leaderboard` (không bị trần 1.000 dòng PostgREST)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_available_leaderboard_periods(
  p_class_ids uuid[] DEFAULT NULL::uuid[]
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  SELECT COALESCE(
    JSONB_AGG(
      JSONB_BUILD_OBJECT('month', t.month, 'year', t.year)
      ORDER BY t.year DESC, t.month DESC
    ),
    '[]'::jsonb
  )
  FROM (
    SELECT DISTINCT ml.month, ml.year
    FROM public.monthly_leaderboard ml
    WHERE ml.closed_at IS NOT NULL
      AND (
        p_class_ids IS NULL
        OR ml.class_id = ANY(p_class_ids)
      )
  ) t;
$$;
