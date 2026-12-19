-- ============================================================================
-- Migration Part 1: Tối ưu DB, Index, Trigger & RPCs cho 3 trang cấu hình:
--   1. /teacher/wheel-config
--   2. /teacher/leaderboard-config
--   3. /teacher/report-config
-- (Không chứa lệnh DROP/DELETE để áp dụng trực tiếp an toàn)
-- ============================================================================

-- 1. Composite index tie-breaker cho keyset/cursor pagination trên wheel_spins
CREATE INDEX IF NOT EXISTS idx_wheel_spins_created_id
  ON public.wheel_spins (created_at DESC, id DESC);

-- 2. Trigger tự động cập nhật updated_at cho report_email_configs
CREATE OR REPLACE TRIGGER trg_report_email_configs_updated_at
  BEFORE UPDATE ON public.report_email_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_set_updated_at();

-- 3. Tối ưu get_wheel_config_stats(): 1 lượt quét duy nhất + bỏ 4 field không dùng trên UI
CREATE OR REPLACE FUNCTION public.get_wheel_config_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH per_prize AS (
    SELECT
      prize_id,
      COUNT(*)::integer AS hit_count,
      COALESCE(SUM(reward_coins) FILTER (WHERE reward_coins > 0), 0)::bigint AS rewarded_coins,
      COALESCE(SUM(spin_cost) FILTER (WHERE spin_cost > 0), 0)::bigint AS spin_fee_collected,
      COALESCE(SUM(spin_cost + CASE WHEN reward_coins < 0 THEN ABS(reward_coins) ELSE 0 END), 0)::bigint AS total_collected
    FROM public.wheel_spins
    GROUP BY prize_id
  ),
  totals AS (
    SELECT
      COALESCE(SUM(hit_count), 0)::integer AS total_historical_spins,
      COALESCE(SUM(rewarded_coins), 0)::bigint AS all_time_rewarded_coins,
      COALESCE(SUM(spin_fee_collected), 0)::bigint AS all_time_spin_fee_collected,
      COALESCE(SUM(total_collected), 0)::bigint AS all_time_total_collected
    FROM per_prize
  )
  SELECT jsonb_build_object(
    'total_historical_spins', t.total_historical_spins,
    'all_time_rewarded_coins', t.all_time_rewarded_coins,
    'all_time_spin_fee_collected', t.all_time_spin_fee_collected,
    'all_time_total_collected', t.all_time_total_collected,
    'all_time_net_coins_flow', t.all_time_rewarded_coins - t.all_time_total_collected,
    'hit_counts', COALESCE((SELECT jsonb_object_agg(prize_id, hit_count) FROM per_prize), '{}'::jsonb)
  )
  FROM totals t;
$$;

-- 4. RPC save_wheel_prizes_atomic(): lưu toàn bộ ô giải thưởng trong 1 transaction nguyên tử
--    (loại bỏ race condition với học sinh đang quay & loại bỏ PostgREST string filter injection)
CREATE OR REPLACE FUNCTION public.save_wheel_prizes_atomic(
  p_slots jsonb,
  p_actor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_now timestamptz := CURRENT_TIMESTAMP;
  v_slot_count integer;
  v_active_count integer;
  v_total_weight integer;
  v_unique_id_count integer;
  v_current_ids text[];
  v_deleted_count integer := 0;
BEGIN
  IF p_slots IS NULL OR jsonb_typeof(p_slots) <> 'array' THEN
    RAISE EXCEPTION 'INVALID_SLOTS_PAYLOAD';
  END IF;

  SELECT
    COUNT(*)::integer,
    COUNT(DISTINCT elem->>'id')::integer,
    COUNT(*) FILTER (WHERE COALESCE((elem->>'is_active')::boolean, true) = true)::integer,
    COALESCE(SUM(GREATEST(0, (elem->>'probability_weight')::integer)) FILTER (WHERE COALESCE((elem->>'is_active')::boolean, true) = true), 0)::integer,
    COALESCE(array_agg(elem->>'id'), ARRAY[]::text[])
  INTO v_slot_count, v_unique_id_count, v_active_count, v_total_weight, v_current_ids
  FROM jsonb_array_elements(p_slots) AS elem;

  IF v_slot_count < 4 THEN
    RAISE EXCEPTION 'MIN_SLOTS_REQUIRED';
  END IF;

  IF v_slot_count <> v_unique_id_count THEN
    RAISE EXCEPTION 'DUPLICATE_SLOT_IDS';
  END IF;

  IF v_active_count < 4 THEN
    RAISE EXCEPTION 'MIN_ACTIVE_SLOTS_REQUIRED';
  END IF;

  IF v_total_weight <> 100 THEN
    RAISE EXCEPTION 'INVALID_TOTAL_WEIGHT';
  END IF;

  INSERT INTO public.wheel_prizes (
    id,
    slot_order,
    label,
    short_label,
    prize_type,
    reward_coins,
    reward_free_spins,
    probability_weight,
    is_active,
    is_locked,
    is_deleted,
    deleted_by,
    deleted_at,
    created_by,
    updated_by,
    updated_at
  )
  SELECT
    (elem->>'id')::varchar(64),
    (elem->>'slot_order')::integer,
    (elem->>'label')::varchar(100),
    (elem->>'short_label')::varchar(20),
    (elem->>'prize_type')::varchar(30),
    COALESCE((elem->>'reward_coins')::integer, 0),
    COALESCE((elem->>'reward_free_spins')::integer, 0),
    (elem->>'probability_weight')::integer,
    COALESCE((elem->>'is_active')::boolean, true),
    COALESCE((elem->>'is_locked')::boolean, false),
    false,
    NULL,
    NULL,
    p_actor_id,
    p_actor_id,
    v_now
  FROM jsonb_array_elements(p_slots) AS elem
  ON CONFLICT (id) DO UPDATE SET
    slot_order = EXCLUDED.slot_order,
    label = EXCLUDED.label,
    short_label = EXCLUDED.short_label,
    prize_type = EXCLUDED.prize_type,
    reward_coins = EXCLUDED.reward_coins,
    reward_free_spins = EXCLUDED.reward_free_spins,
    probability_weight = EXCLUDED.probability_weight,
    is_active = EXCLUDED.is_active,
    is_locked = EXCLUDED.is_locked,
    is_deleted = false,
    deleted_by = NULL,
    deleted_at = NULL,
    updated_by = EXCLUDED.updated_by,
    updated_at = EXCLUDED.updated_at;

  UPDATE public.wheel_prizes
  SET
    is_deleted = true,
    is_active = false,
    deleted_by = p_actor_id,
    deleted_at = v_now,
    updated_by = p_actor_id,
    updated_at = v_now
  WHERE is_deleted = false
    AND NOT (id = ANY(v_current_ids));

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

  RETURN jsonb_build_object(
    'updated_count', v_slot_count,
    'deleted_count', v_deleted_count
  );
END;
$$;

-- 5. Đồng bộ c.is_active = true cho get_report_submissions_summary()
CREATE OR REPLACE FUNCTION public.get_report_submissions_summary(
  p_class_ids uuid[],
  p_grace_cutoff timestamp with time zone
)
RETURNS TABLE(
  class_id uuid,
  class_name text,
  mission_id uuid,
  mission_title text,
  due_at timestamp with time zone,
  assigned_count integer,
  submitted_count integer,
  pending_review_count integer,
  unsubmitted_count integer
)
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  WITH target_classes AS (
    SELECT c.id, c.class_name::text AS class_name
    FROM public.classes c
    WHERE c.id = ANY(p_class_ids)
      AND c.is_deleted = false
      AND c.is_active = true
  ),
  active_students AS (
    SELECT u.id AS student_id, u.class_id
    FROM public.users u
    INNER JOIN target_classes tc ON tc.id = u.class_id
    WHERE u.role = 'student'
      AND u.is_deleted = false
      AND u.is_active = true
  ),
  class_student_totals AS (
    SELECT class_id, COUNT(*)::integer AS total_students
    FROM active_students
    GROUP BY class_id
  ),
  mission_class_pairs AS (
    SELECT DISTINCT
      tc.id AS class_id,
      tc.class_name,
      m.id AS mission_id,
      m.title::text AS mission_title,
      m.due_at
    FROM public.missions m
    INNER JOIN public.mission_classes mc ON mc.mission_id = m.id
    INNER JOIN target_classes tc ON tc.id = mc.class_id
    WHERE m.is_active = true
      AND m.is_deleted = false
      AND m.due_at >= p_grace_cutoff
  ),
  sm_stats AS (
    SELECT
      mcp.mission_id,
      mcp.class_id,
      COUNT(*) FILTER (WHERE sm.status <> 'exempt')::integer AS sm_assigned_count,
      COUNT(*) FILTER (WHERE sm.status IN ('submitted', 'approved'))::integer AS sm_submitted_count
    FROM mission_class_pairs mcp
    INNER JOIN active_students st ON st.class_id = mcp.class_id
    INNER JOIN public.student_missions sm
      ON sm.mission_id = mcp.mission_id
      AND sm.student_id = st.student_id
    GROUP BY mcp.mission_id, mcp.class_id
  ),
  latest_submissions AS (
    SELECT DISTINCT ON (hs.mission_id, hs.student_id)
      hs.mission_id,
      hs.student_id,
      hs.approval_status
    FROM public.homework_submissions hs
    INNER JOIN (SELECT DISTINCT mission_id FROM mission_class_pairs) rm
      ON rm.mission_id = hs.mission_id
    INNER JOIN active_students st ON st.student_id = hs.student_id
    ORDER BY hs.mission_id, hs.student_id, hs.created_at DESC
  ),
  pending_stats AS (
    SELECT
      ls.mission_id,
      st.class_id,
      COUNT(*) FILTER (
        WHERE ls.approval_status = 'pending_approval'
          AND COALESCE(sm.status::text, '') <> 'exempt'
      )::integer AS pending_review_count
    FROM latest_submissions ls
    INNER JOIN active_students st ON st.student_id = ls.student_id
    LEFT JOIN public.student_missions sm
      ON sm.mission_id = ls.mission_id
      AND sm.student_id = ls.student_id
    GROUP BY ls.mission_id, st.class_id
  ),
  combined AS (
    SELECT
      mcp.class_id,
      mcp.class_name,
      mcp.mission_id,
      mcp.mission_title,
      mcp.due_at,
      CASE
        WHEN COALESCE(ss.sm_assigned_count, 0) > 0 THEN ss.sm_assigned_count
        ELSE COALESCE(cst.total_students, 0)
      END AS assigned_count,
      COALESCE(ss.sm_submitted_count, 0) AS submitted_count,
      COALESCE(ps.pending_review_count, 0) AS pending_review_count
    FROM mission_class_pairs mcp
    LEFT JOIN class_student_totals cst ON cst.class_id = mcp.class_id
    LEFT JOIN sm_stats ss
      ON ss.mission_id = mcp.mission_id
      AND ss.class_id = mcp.class_id
    LEFT JOIN pending_stats ps
      ON ps.mission_id = mcp.mission_id
      AND ps.class_id = mcp.class_id
  )
  SELECT
    c.class_id,
    c.class_name,
    c.mission_id,
    c.mission_title,
    c.due_at,
    c.assigned_count,
    c.submitted_count,
    c.pending_review_count,
    GREATEST(0, c.assigned_count - c.submitted_count)::integer AS unsubmitted_count
  FROM combined c
  ORDER BY c.class_name ASC, c.due_at ASC;
$$;

-- 6. RPC mới get_report_pending_rewards(): thay thế 3 query có nguy cơ vượt 1000 dòng / 414 URI Too Long
CREATE OR REPLACE FUNCTION public.get_report_pending_rewards(
  p_class_ids uuid[]
)
RETURNS TABLE(
  request_id uuid,
  class_id uuid,
  class_name text,
  student_name text,
  choice_type text,
  coins_to_exchange integer,
  amount_vnd integer,
  shopee_note text,
  shopee_product_url text,
  created_at timestamp with time zone
)
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  SELECT
    r.id AS request_id,
    c.id AS class_id,
    c.class_name::text AS class_name,
    u.full_name::text AS student_name,
    r.choice_type::text AS choice_type,
    COALESCE(r.coins_to_exchange, 0)::integer AS coins_to_exchange,
    COALESCE(r.amount_vnd, 0)::integer AS amount_vnd,
    r.shopee_note::text AS shopee_note,
    r.shopee_product_url::text AS shopee_product_url,
    r.created_at
  FROM public.monthly_exchange_requests r
  INNER JOIN public.users u
    ON u.id = r.student_id
   AND u.role = 'student'
   AND u.is_deleted = false
   AND u.is_active = true
  INNER JOIN public.classes c
    ON c.id = u.class_id
   AND c.is_deleted = false
   AND c.is_active = true
  WHERE c.id = ANY(p_class_ids)
    AND r.status = 'pending'
  ORDER BY c.class_name ASC, r.created_at ASC;
$$;

-- 7. Cập nhật get_unclosed_active_class_ids(): bỏ qua lớp active không có học sinh (tránh cron catch-up lặp vô hạn)
CREATE OR REPLACE FUNCTION public.get_unclosed_active_class_ids(
  p_month integer,
  p_year integer
)
RETURNS uuid[]
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  SELECT COALESCE(array_agg(c.id ORDER BY c.class_name ASC), ARRAY[]::uuid[])
  FROM public.classes c
  WHERE c.is_deleted = false
    AND c.is_active = true
    AND EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.class_id = c.id
        AND u.role = 'student'
        AND u.is_deleted = false
        AND u.is_active = true
    )
    AND NOT EXISTS (
      SELECT 1
      FROM public.monthly_leaderboard ml
      WHERE ml.class_id = c.id
        AND ml.month = p_month
        AND ml.year = p_year
        AND ml.closed_at IS NOT NULL
    );
$$;
