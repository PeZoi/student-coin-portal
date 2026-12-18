-- ==============================================================================
-- Migration: Tối ưu toàn diện Trang Danh Sách Học Sinh (/teacher/students)
--            & Trang Bảng Xếp Hạng (/teacher/leaderboard)
-- 1. Tạo RPC get_live_monthly_leaderboard_raw: thay thế 4 truy vấn + 2 lần full-history
--    scan trên v_student_monthly_leaderboard bằng 1 truy vấn range-scan có index,
--    loại trừ TOP_RANK_BONUS & TOP_PROGRESS_BONUS khỏi xu học tập, không bị trần 1.000 dòng.
-- 2. Tạo RPC close_monthly_leaderboard_class: chốt sổ & phát thưởng xu nguyên tử bằng
--    pg_advisory_xact_lock + SELECT ... FOR UPDATE (triệt tiêu Double-Bonus & Lost Update).
-- 3. Tạo RPC get_unclosed_active_class_ids: khắc phục bug Cron lặp vô hạn khi >1.000 HS.
-- 4. Tạo RPC get_teacher_student_roster: gom thống kê bài tập/đổi quà/thú cưng bằng SQL GROUP BY,
--    bổ sung free_spins, không bị trần 1.000 dòng PostgREST.
-- 5. Tạo RPC adjust_student_coins_atomic: khóa dòng FOR UPDATE, hỗ trợ cả đơn lẻ & hàng loạt,
--    kiểm tra phân quyền lớp p_allowed_class_ids chống IDOR, chống Lost Update & Double-Click.
-- 6. Vá view v_student_monthly_leaderboard loại trừ TOP_RANK_BONUS / TOP_PROGRESS_BONUS.
-- 7. Xóa cột thừa monthly_leaderboard.growth_percent, RPC thừa audit_user_coin_balance,
--    và 6 index trùng lặp 100%.
-- ==============================================================================

-- 1. RPC lấy dữ liệu Bảng xếp hạng tháng thực (1 round-trip, sargable range-scan)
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
  WITH scoped_students AS (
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
      ) AS last_academic_coin_at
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
      COUNT(*)::integer AS completed_missions_count
    FROM public.student_missions sm
    INNER JOIN scoped_students ss ON ss.id = sm.student_id
    WHERE sm.status = 'approved'::student_mission_status
      AND sm.assigned_at >= p_curr_start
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
        'last_academic_coin_at', ca.last_academic_coin_at
      )
    ),
    '[]'::jsonb
  )
  FROM scoped_students ss
  LEFT JOIN coin_agg ca ON ca.student_id = ss.id
  LEFT JOIN mission_agg ma ON ma.student_id = ss.id;
$$;

-- 2. RPC chốt sổ & trao thưởng xu BXH tháng cho 1 lớp nguyên tử (chống Double-Bonus & Lost Update)
CREATE OR REPLACE FUNCTION public.close_monthly_leaderboard_class(
  p_class_id uuid,
  p_month integer,
  p_year integer,
  p_actor_id uuid DEFAULT NULL::uuid,
  p_rows jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_now TIMESTAMPTZ := CURRENT_TIMESTAMP;
  v_padded_month TEXT := lpad(p_month::text, 2, '0');
  v_rewarded_students INTEGER := 0;
  v_awarded_coins INTEGER := 0;
  v_lb_id UUID;
  v_is_rewarded BOOLEAN;
  v_cur_coins INTEGER;
  v_cur_total_earned INTEGER;
  v_new_coins INTEGER;
  v_new_total_earned INTEGER;
  v_total_bonus INTEGER;
  v_bonus_formatted TEXT;
  rec RECORD;
BEGIN
  -- Khóa mức transaction cho cặp (class, year, month) chống 2 tiến trình chốt cùng lớp đồng thời
  PERFORM pg_advisory_xact_lock(
    hashtext('close_lb:' || p_class_id::text || ':' || p_year::text || ':' || p_month::text)
  );

  -- Idempotency check ngay bên trong advisory lock
  IF EXISTS (
    SELECT 1
    FROM public.monthly_leaderboard
    WHERE class_id = p_class_id
      AND month = p_month
      AND year = p_year
      AND closed_at IS NOT NULL
  ) THEN
    RETURN jsonb_build_object(
      'ok', true,
      'status', 'skipped',
      'rewarded_students', 0,
      'awarded_coins', 0,
      'closed_at', v_now
    );
  END IF;

  IF p_rows IS NULL OR jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) = 0 THEN
    RETURN jsonb_build_object(
      'ok', true,
      'status', 'empty',
      'rewarded_students', 0,
      'awarded_coins', 0,
      'closed_at', v_now
    );
  END IF;

  -- Duyệt theo student_id tăng dần để khóa dòng users theo thứ tự cố định, tránh deadlock
  FOR rec IN
    SELECT
      (elem->>'student_id')::uuid AS student_id,
      COALESCE((elem->>'monthly_earned_coins')::integer, 0) AS monthly_earned_coins,
      NULLIF(elem->>'rank_coins', '')::integer AS rank_coins,
      GREATEST(0, COALESCE((elem->>'bonus_rank_coins')::integer, 0)) AS bonus_rank_coins,
      COALESCE((elem->>'delta_coins')::integer, 0) AS delta_coins,
      NULLIF(elem->>'progress_group', '') AS progress_group,
      NULLIF(elem->>'rank_progress', '')::integer AS rank_progress,
      GREATEST(0, COALESCE((elem->>'bonus_progress_coins')::integer, 0)) AS bonus_progress_coins,
      COALESCE((elem->>'prev_month_coins')::integer, 0) AS prev_month_coins,
      NULLIF(elem->>'prev_month_rank', '')::integer AS prev_month_rank,
      COALESCE((elem->>'completed_missions_count')::integer, 0) AS completed_missions_count,
      COALESCE((elem->>'total_missions_count')::integer, 0) AS total_missions_count
    FROM jsonb_array_elements(p_rows) AS elem
    ORDER BY (elem->>'student_id')::uuid
  LOOP
    v_total_bonus := rec.bonus_rank_coins + rec.bonus_progress_coins;

    INSERT INTO public.monthly_leaderboard (
      month,
      year,
      class_id,
      student_id,
      monthly_earned_coins,
      rank_coins,
      bonus_rank_coins,
      delta_coins,
      progress_group,
      rank_progress,
      bonus_progress_coins,
      prev_month_coins,
      prev_month_rank,
      completed_missions_count,
      total_missions_count,
      is_rewarded,
      closed_at,
      updated_by,
      updated_at
    ) VALUES (
      p_month,
      p_year,
      p_class_id,
      rec.student_id,
      rec.monthly_earned_coins,
      rec.rank_coins,
      rec.bonus_rank_coins,
      rec.delta_coins,
      rec.progress_group,
      rec.rank_progress,
      rec.bonus_progress_coins,
      rec.prev_month_coins,
      rec.prev_month_rank,
      rec.completed_missions_count,
      rec.total_missions_count,
      (v_total_bonus = 0),
      v_now,
      p_actor_id,
      v_now
    )
    ON CONFLICT (month, year, class_id, student_id)
    DO UPDATE SET
      monthly_earned_coins = EXCLUDED.monthly_earned_coins,
      rank_coins = EXCLUDED.rank_coins,
      bonus_rank_coins = EXCLUDED.bonus_rank_coins,
      delta_coins = EXCLUDED.delta_coins,
      progress_group = EXCLUDED.progress_group,
      rank_progress = EXCLUDED.rank_progress,
      bonus_progress_coins = EXCLUDED.bonus_progress_coins,
      prev_month_coins = EXCLUDED.prev_month_coins,
      prev_month_rank = EXCLUDED.prev_month_rank,
      completed_missions_count = EXCLUDED.completed_missions_count,
      total_missions_count = EXCLUDED.total_missions_count,
      closed_at = COALESCE(public.monthly_leaderboard.closed_at, EXCLUDED.closed_at),
      updated_by = EXCLUDED.updated_by,
      updated_at = EXCLUDED.updated_at
      -- Không bao giờ ghi đè is_rewarded từ true về false
    RETURNING id, COALESCE(is_rewarded, FALSE) INTO v_lb_id, v_is_rewarded;

    IF v_total_bonus > 0 AND NOT v_is_rewarded THEN
      SELECT
        COALESCE(current_coins, 0),
        COALESCE(total_earned_coins, COALESCE(current_coins, 0))
      INTO v_cur_coins, v_cur_total_earned
      FROM public.users
      WHERE id = rec.student_id
      FOR UPDATE;

      IF FOUND THEN
        v_new_coins := v_cur_coins + v_total_bonus;
        v_new_total_earned := v_cur_total_earned + v_total_bonus;
        v_bonus_formatted := replace(trim(to_char(v_total_bonus, 'FM999G999G999')), ',', '.');

        UPDATE public.users
        SET
          current_coins = v_new_coins,
          total_earned_coins = v_new_total_earned,
          updated_at = v_now,
          updated_by = p_actor_id
        WHERE id = rec.student_id;

        INSERT INTO public.coin_transactions (
          user_id,
          amount,
          balance_before,
          balance_after,
          tx_type,
          reference_type,
          reference_id,
          description,
          created_by,
          created_at
        ) VALUES (
          rec.student_id,
          v_total_bonus,
          v_cur_coins,
          v_new_coins,
          'TOP_RANK_BONUS',
          'monthly_leaderboard',
          v_lb_id::text,
          'Thưởng Bảng xếp hạng tháng ' || v_padded_month || '/' || p_year::text,
          p_actor_id,
          v_now
        );

        INSERT INTO public.notifications (
          user_id,
          title,
          content,
          type,
          icon_type,
          reference_type,
          reference_id,
          metadata,
          created_by,
          created_at
        ) VALUES (
          rec.student_id,
          'Vinh danh Bảng xếp hạng tháng ' || v_padded_month || '/' || p_year::text || '!',
          'Chúc mừng bạn đã lọt Top Bảng vàng và nhận thưởng +' || v_bonus_formatted || ' xu vào Heo Đất!',
          'leaderboard_rewarded',
          'trophy',
          'monthly_leaderboard',
          v_lb_id::text,
          '{}'::jsonb,
          p_actor_id,
          v_now
        );

        UPDATE public.monthly_leaderboard
        SET is_rewarded = TRUE, updated_at = v_now
        WHERE id = v_lb_id;

        v_rewarded_students := v_rewarded_students + 1;
        v_awarded_coins := v_awarded_coins + v_total_bonus;
      END IF;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'status', 'closed',
    'rewarded_students', v_rewarded_students,
    'awarded_coins', v_awarded_coins,
    'closed_at', v_now
  );
END;
$$;

-- 3. RPC kiểm tra các lớp hoạt động chưa chốt sổ trong kỳ (không bao giờ dính trần 1.000 dòng)
CREATE OR REPLACE FUNCTION public.get_unclosed_active_class_ids(
  p_month integer,
  p_year integer
)
RETURNS uuid[]
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  SELECT COALESCE(ARRAY_AGG(c.id ORDER BY c.class_name), ARRAY[]::uuid[])
  FROM public.classes c
  WHERE c.is_active = TRUE
    AND c.is_deleted = FALSE
    AND NOT EXISTS (
      SELECT 1
      FROM public.monthly_leaderboard ml
      WHERE ml.class_id = c.id
        AND ml.month = p_month
        AND ml.year = p_year
        AND ml.closed_at IS NOT NULL
    );
$$;

-- 4. RPC lấy danh sách học sinh theo lớp kèm thống kê SQL GROUP BY (1 round-trip, không cap 1.000 dòng)
CREATE OR REPLACE FUNCTION public.get_teacher_student_roster(
  p_class_id uuid,
  p_search text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  WITH params AS (
    SELECT NULLIF(TRIM(COALESCE(p_search, '')), '') AS search_term
  ),
  target_class AS (
    SELECT id, class_name
    FROM public.classes
    WHERE id = p_class_id
  ),
  scoped_students AS (
    SELECT
      u.id,
      u.full_name,
      u.phone_zalo,
      u.avatar_url,
      u.class_id,
      COALESCE(tc.class_name, 'Lớp học') AS class_name,
      COALESCE(u.current_coins, 0) AS current_coins,
      COALESCE(u.total_earned_coins, COALESCE(u.current_coins, 0)) AS total_earned_coins,
      COALESCE(u.free_spins, 0) AS free_spins,
      COALESCE(u.is_active, TRUE) AS is_active,
      COALESCE(u.failed_login_attempts, 0) AS failed_login_attempts,
      u.locked_until,
      u.last_login_at
    FROM public.users u
    CROSS JOIN params p
    LEFT JOIN target_class tc ON tc.id = u.class_id
    WHERE u.role = 'student'
      AND u.is_deleted = FALSE
      AND u.class_id = p_class_id
      AND (
        p.search_term IS NULL
        OR u.full_name ILIKE ('%' || p.search_term || '%')
        OR COALESCE(u.phone_zalo, '') ILIKE ('%' || p.search_term || '%')
      )
  ),
  mission_stats AS (
    SELECT
      sm.student_id,
      COUNT(*)::integer AS total_missions_count,
      COUNT(*) FILTER (WHERE sm.status = 'approved'::student_mission_status)::integer AS completed_missions_count,
      COUNT(*) FILTER (WHERE sm.status = 'submitted'::student_mission_status)::integer AS pending_missions_count,
      COUNT(*) FILTER (WHERE sm.status = 'exempt'::student_mission_status)::integer AS exempt_missions_count,
      COUNT(*) FILTER (WHERE sm.is_late = TRUE)::integer AS late_missions_count
    FROM public.student_missions sm
    INNER JOIN scoped_students ss ON ss.id = sm.student_id
    GROUP BY sm.student_id
  ),
  exchange_stats AS (
    SELECT
      mer.student_id,
      COUNT(*)::integer AS redeemed_rewards_count
    FROM public.monthly_exchange_requests mer
    INNER JOIN scoped_students ss ON ss.id = mer.student_id
    WHERE mer.status = 'completed'::monthly_exchange_status
    GROUP BY mer.student_id
  ),
  pet_stats AS (
    SELECT
      sp.student_id,
      COUNT(*)::integer AS pets_count
    FROM public.student_pets sp
    INNER JOIN scoped_students ss ON ss.id = sp.student_id
    GROUP BY sp.student_id
  )
  SELECT COALESCE(
    JSONB_AGG(
      JSONB_BUILD_OBJECT(
        'id', ss.id,
        'full_name', ss.full_name,
        'avatar_url', ss.avatar_url,
        'phone_zalo', COALESCE(ss.phone_zalo, ''),
        'class_id', ss.class_id,
        'class_name', ss.class_name,
        'current_coins', ss.current_coins,
        'total_earned_coins', ss.total_earned_coins,
        'free_spins', ss.free_spins,
        'redeemed_rewards_count', COALESCE(es.redeemed_rewards_count, 0),
        'pets_count', COALESCE(ps.pets_count, 0),
        'completed_missions_count', COALESCE(ms.completed_missions_count, 0),
        'total_missions_count', COALESCE(ms.total_missions_count, 0),
        'pending_missions_count', COALESCE(ms.pending_missions_count, 0),
        'exempt_missions_count', COALESCE(ms.exempt_missions_count, 0),
        'late_missions_count', COALESCE(ms.late_missions_count, 0),
        'last_login_at_iso', ss.last_login_at,
        'failed_login_attempts', ss.failed_login_attempts,
        'locked_until', ss.locked_until,
        'is_active', ss.is_active
      )
      ORDER BY ss.current_coins DESC, ss.full_name ASC
    ),
    '[]'::jsonb
  )
  FROM scoped_students ss
  LEFT JOIN mission_stats ms ON ms.student_id = ss.id
  LEFT JOIN exchange_stats es ON es.student_id = ss.id
  LEFT JOIN pet_stats ps ON ps.student_id = ss.id;
$$;

-- 5. RPC điều chỉnh xu / lượt quay nguyên tử (1 hoặc nhiều HS, FOR UPDATE + kiểm tra IDOR lớp)
CREATE OR REPLACE FUNCTION public.adjust_student_coins_atomic(
  p_student_ids uuid[],
  p_actor_id uuid,
  p_allowed_class_ids uuid[] DEFAULT NULL::uuid[],
  p_type text DEFAULT 'add',
  p_amount integer DEFAULT 0,
  p_spins_change integer DEFAULT 0,
  p_reason text DEFAULT '',
  p_tx_type text DEFAULT 'MANUAL_ADJUST',
  p_tx_description text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_now TIMESTAMPTZ := CURRENT_TIMESTAMP;
  v_amount INTEGER := GREATEST(0, COALESCE(p_amount, 0));
  v_spins_change INTEGER := COALESCE(p_spins_change, 0);
  v_coin_diff INTEGER := CASE WHEN p_type = 'deduct' THEN -v_amount ELSE v_amount END;
  v_resolved_tx_type TEXT := CASE WHEN p_tx_type = 'SPEAKING_REWARD' THEN 'SPEAKING_REWARD' ELSE 'MANUAL_ADJUST' END;
  v_clean_reason TEXT := TRIM(COALESCE(p_reason, ''));
  v_tx_desc TEXT;
  v_unique_ids UUID[];
  v_found_count INTEGER := 0;
  v_results JSONB := '[]'::jsonb;
  v_new_coins INTEGER;
  v_new_spins INTEGER;
  v_new_total_earned INTEGER;
  v_notif_type TEXT;
  v_notif_icon TEXT;
  v_notif_title TEXT;
  v_notif_content TEXT;
  v_amount_formatted TEXT;
  rec RECORD;
BEGIN
  IF p_student_ids IS NULL OR COALESCE(array_length(p_student_ids, 1), 0) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'INVALID_IDS');
  END IF;

  IF p_type NOT IN ('add', 'deduct') THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'INVALID_TYPE');
  END IF;

  IF v_amount = 0 AND v_spins_change = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'NO_CHANGE');
  END IF;

  SELECT ARRAY_AGG(DISTINCT x ORDER BY x) INTO v_unique_ids
  FROM unnest(p_student_ids) AS x;

  IF array_length(v_unique_ids, 1) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'TOO_MANY_IDS');
  END IF;

  -- Khóa dòng theo thứ tự ID cố định để chống deadlock & validate toàn bộ trước khi ghi
  FOR rec IN
    SELECT
      id,
      full_name,
      class_id,
      COALESCE(current_coins, 0) AS current_coins,
      COALESCE(total_earned_coins, COALESCE(current_coins, 0)) AS total_earned_coins,
      COALESCE(free_spins, 0) AS free_spins,
      is_deleted
    FROM public.users
    WHERE id = ANY(v_unique_ids)
      AND role = 'student'
    ORDER BY id
    FOR UPDATE
  LOOP
    v_found_count := v_found_count + 1;

    IF rec.is_deleted THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'DELETED',
        'student_name', rec.full_name
      );
    END IF;

    IF p_allowed_class_ids IS NOT NULL
       AND (rec.class_id IS NULL OR NOT (rec.class_id = ANY(p_allowed_class_ids))) THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'FORBIDDEN',
        'student_name', rec.full_name
      );
    END IF;

    IF p_type = 'deduct' AND v_amount > rec.current_coins THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'INSUFFICIENT_COINS',
        'student_name', rec.full_name,
        'current_coins', rec.current_coins
      );
    END IF;

    IF v_spins_change < 0 AND abs(v_spins_change) > rec.free_spins THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'INSUFFICIENT_SPINS',
        'student_name', rec.full_name,
        'current_spins', rec.free_spins
      );
    END IF;
  END LOOP;

  IF v_found_count <> array_length(v_unique_ids, 1) THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'NOT_FOUND');
  END IF;

  v_tx_desc := NULLIF(TRIM(COALESCE(p_tx_description, '')), '');
  IF v_tx_desc IS NULL THEN
    v_tx_desc := COALESCE(NULLIF(v_clean_reason, ''), CASE WHEN p_type = 'add' THEN 'Thưởng xu học sinh' ELSE 'Khấu trừ xu' END);
  END IF;
  v_amount_formatted := replace(trim(to_char(v_amount, 'FM999G999G999')), ',', '.');

  -- Toàn bộ đã hợp lệ & đang giữ khóa dòng -> thực hiện cập nhật đồng loạt trong cùng transaction
  FOR rec IN
    SELECT
      id,
      full_name,
      COALESCE(current_coins, 0) AS current_coins,
      COALESCE(total_earned_coins, COALESCE(current_coins, 0)) AS total_earned_coins,
      COALESCE(free_spins, 0) AS free_spins
    FROM public.users
    WHERE id = ANY(v_unique_ids)
      AND role = 'student'
    ORDER BY id
  LOOP
    v_new_coins := GREATEST(0, rec.current_coins + v_coin_diff);
    v_new_spins := GREATEST(0, rec.free_spins + v_spins_change);
    v_new_total_earned := CASE WHEN p_type = 'add' THEN rec.total_earned_coins + v_amount ELSE rec.total_earned_coins END;

    UPDATE public.users
    SET
      current_coins = v_new_coins,
      free_spins = v_new_spins,
      total_earned_coins = v_new_total_earned,
      updated_at = v_now,
      updated_by = p_actor_id
    WHERE id = rec.id;

    IF v_amount > 0 THEN
      INSERT INTO public.coin_transactions (
        user_id,
        amount,
        balance_before,
        balance_after,
        tx_type,
        reference_type,
        reference_id,
        description,
        created_by,
        created_at
      ) VALUES (
        rec.id,
        v_coin_diff,
        rec.current_coins,
        v_new_coins,
        v_resolved_tx_type,
        'manual_adjust',
        NULL,
        v_tx_desc,
        p_actor_id,
        v_now
      );
    END IF;

    IF v_amount > 0 OR v_spins_change > 0 THEN
      IF v_amount > 0 THEN
        IF p_type = 'add' THEN
          v_notif_type := 'coin_rewarded';
          v_notif_icon := 'coins';
          v_notif_title := 'Bạn nhận được +' || v_amount_formatted || ' xu thưởng!';
        ELSE
          v_notif_type := 'coin_deducted';
          v_notif_icon := 'alert-triangle';
          v_notif_title := 'Số dư Heo Đất bị trừ -' || v_amount_formatted || ' xu';
        END IF;
      ELSE
        v_notif_type := 'free_spin_granted';
        v_notif_icon := 'sparkles';
        v_notif_title := 'Bạn nhận được +' || v_spins_change::text || ' lượt quay may mắn!';
      END IF;

      IF v_clean_reason <> '' THEN
        v_notif_content := 'Lý do: ' || v_clean_reason || '.';
      ELSIF v_notif_type = 'coin_rewarded' THEN
        v_notif_content := 'Cô giáo đã cộng thưởng vào Heo Đất của bạn.';
      ELSIF v_notif_type = 'coin_deducted' THEN
        v_notif_content := 'Cô giáo đã điều chỉnh số dư xu của bạn.';
      ELSE
        v_notif_content := 'Cô giáo đã tặng thêm lượt quay miễn phí cho bạn.';
      END IF;

      IF v_amount > 0 AND v_spins_change > 0 THEN
        v_notif_content := v_notif_content || ' Kèm thêm +' || v_spins_change::text || ' lượt quay may mắn!';
      END IF;

      INSERT INTO public.notifications (
        user_id,
        title,
        content,
        type,
        icon_type,
        reference_type,
        reference_id,
        metadata,
        created_by,
        created_at
      ) VALUES (
        rec.id,
        v_notif_title,
        v_notif_content,
        v_notif_type,
        v_notif_icon,
        'coin_transactions',
        NULL,
        '{}'::jsonb,
        p_actor_id,
        v_now
      );
    END IF;

    v_results := v_results || jsonb_build_array(
      jsonb_build_object(
        'student_id', rec.id,
        'full_name', rec.full_name,
        'old_coins', rec.current_coins,
        'new_coins', v_new_coins,
        'old_spins', rec.free_spins,
        'new_spins', v_new_spins,
        'new_total_earned', v_new_total_earned
      )
    );
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'results', v_results
  );
END;
$$;

-- 6. Vá View v_student_monthly_leaderboard: loại trừ TOP_RANK_BONUS & TOP_PROGRESS_BONUS khỏi xu học tập
CREATE OR REPLACE VIEW public.v_student_monthly_leaderboard AS
WITH monthly_coins AS (
  SELECT
    ct.user_id AS student_id,
    EXTRACT(MONTH FROM timezone('Asia/Ho_Chi_Minh'::text, ct.created_at))::integer AS month,
    EXTRACT(YEAR FROM timezone('Asia/Ho_Chi_Minh'::text, ct.created_at))::integer AS year,
    COALESCE(SUM(ct.amount) FILTER (WHERE ct.tx_type::text = 'MISSION_REWARD'::text), 0::bigint)::integer AS missions_coins,
    COALESCE(SUM(ct.amount) FILTER (WHERE ct.tx_type::text = 'WHEEL_PRIZE'::text), 0::bigint)::integer AS wheel_coins,
    COALESCE(
      SUM(ct.amount) FILTER (
        WHERE ct.tx_type::text <> ALL (
          ARRAY[
            'MISSION_REWARD'::text,
            'WHEEL_PRIZE'::text,
            'EXCHANGE_REFUND'::text,
            'TOP_RANK_BONUS'::text,
            'TOP_PROGRESS_BONUS'::text
          ]
        )
      ),
      0::bigint
    )::integer AS bonus_coins,
    COALESCE(
      SUM(ct.amount) FILTER (
        WHERE ct.tx_type::text <> ALL (
          ARRAY[
            'EXCHANGE_REFUND'::text,
            'TOP_RANK_BONUS'::text,
            'TOP_PROGRESS_BONUS'::text
          ]
        )
      ),
      0::bigint
    )::integer AS monthly_coins_earned,
    MAX(ct.created_at) FILTER (
      WHERE ct.tx_type::text <> ALL (
        ARRAY[
          'WHEEL_PRIZE'::text,
          'EXCHANGE_REFUND'::text,
          'TOP_RANK_BONUS'::text,
          'TOP_PROGRESS_BONUS'::text
        ]
      )
    ) AS last_academic_coin_at
  FROM public.coin_transactions ct
  WHERE ct.amount > 0
    AND ct.tx_type::text <> 'EXCHANGE_REFUND'::text
  GROUP BY
    ct.user_id,
    (EXTRACT(MONTH FROM timezone('Asia/Ho_Chi_Minh'::text, ct.created_at))::integer),
    (EXTRACT(YEAR FROM timezone('Asia/Ho_Chi_Minh'::text, ct.created_at))::integer)
),
monthly_missions AS (
  SELECT
    sm.student_id,
    EXTRACT(MONTH FROM timezone('Asia/Ho_Chi_Minh'::text, sm.assigned_at))::integer AS month,
    EXTRACT(YEAR FROM timezone('Asia/Ho_Chi_Minh'::text, sm.assigned_at))::integer AS year,
    COUNT(*)::integer AS completed_missions_count
  FROM public.student_missions sm
  WHERE sm.status = 'approved'::student_mission_status
  GROUP BY
    sm.student_id,
    (EXTRACT(MONTH FROM timezone('Asia/Ho_Chi_Minh'::text, sm.assigned_at))::integer),
    (EXTRACT(YEAR FROM timezone('Asia/Ho_Chi_Minh'::text, sm.assigned_at))::integer)
),
combined_keys AS (
  SELECT student_id, month, year FROM monthly_coins
  UNION
  SELECT student_id, month, year FROM monthly_missions
)
SELECT
  u.id AS student_id,
  u.full_name AS student_name,
  u.avatar_url,
  u.class_id,
  COALESCE(c.class_name, ''::character varying) AS class_name,
  ck.month,
  ck.year,
  COALESCE(mc.missions_coins, 0) AS missions_coins,
  COALESCE(mc.wheel_coins, 0) AS wheel_coins,
  COALESCE(mc.bonus_coins, 0) AS bonus_coins,
  COALESCE(mc.monthly_coins_earned, 0) AS monthly_coins_earned,
  COALESCE(mm.completed_missions_count, 0) AS completed_missions_count,
  mc.last_academic_coin_at
FROM combined_keys ck
JOIN public.users u
  ON u.id = ck.student_id
 AND u.role::text = 'student'::text
 AND u.is_deleted = FALSE
LEFT JOIN public.classes c
  ON c.id = u.class_id
 AND c.is_deleted = FALSE
LEFT JOIN monthly_coins mc
  ON mc.student_id = ck.student_id
 AND mc.month = ck.month
 AND mc.year = ck.year
LEFT JOIN monthly_missions mm
  ON mm.student_id = ck.student_id
 AND mm.month = ck.month
 AND mm.year = ck.year;

-- 7. Dọn dẹp cột thừa, RPC thừa & 6 Index trùng lặp 100%
ALTER TABLE public.monthly_leaderboard
  DROP COLUMN IF EXISTS growth_percent;

DROP FUNCTION IF EXISTS public.audit_user_coin_balance(uuid);

DROP INDEX IF EXISTS public.idx_leaderboard_period;
DROP INDEX IF EXISTS public.idx_coin_tx_user;
DROP INDEX IF EXISTS public.idx_student_pets_student_id;
DROP INDEX IF EXISTS public.idx_users_email;
DROP INDEX IF EXISTS public.idx_users_phone;
DROP INDEX IF EXISTS public.idx_users_username;
