-- ==============================================================================
-- Migration: Tối ưu toàn diện Phân hệ Đổi Quà Heo Đất (/teacher/rewards)
-- 1. Tạo RPC get_teacher_reward_requests: gộp truy vấn phân quyền/JOIN users + classes
--    thành 1 round-trip duy nhất, bỏ 4 cột thừa (hold_tx_id, processed_by, updated_by, updated_at),
--    lọc trực tiếp tại SQL (chống trần 1.000 dòng PostgREST & lọc is_deleted = false).
-- 2. Tạo RPC approve_teacher_reward_requests: khóa dòng FOR UPDATE, hỗ trợ duyệt
--    đơn lẻ & hàng loạt trong 1 transaction nguyên tử, tự tạo thông báo học sinh.
-- 3. Tạo RPC reject_teacher_reward_request: khóa dòng FOR UPDATE trên cả đơn đổi quà
--    và ví học sinh, hoàn xu / hoàn hộp quà + ghi coin_transactions + thông báo nguyên tử
--    (triệt tiêu hoàn toàn Race Condition Double-Refund & Lost Update).
-- 4. Dọn index thừa idx_exchange_requests_status và thêm idx_monthly_exchange_period_created.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_teacher_reward_requests(
  p_class_ids uuid[] DEFAULT NULL::uuid[],
  p_month integer DEFAULT NULL::integer,
  p_year integer DEFAULT NULL::integer,
  p_status text DEFAULT NULL::text,
  p_choice_type text DEFAULT NULL::text,
  p_search text DEFAULT NULL::text,
  p_limit integer DEFAULT 1000
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  WITH params AS (
    SELECT
      NULLIF(TRIM(COALESCE(p_status, '')), '') AS status_filter,
      NULLIF(TRIM(COALESCE(p_choice_type, '')), '') AS choice_filter,
      NULLIF(TRIM(COALESCE(p_search, '')), '') AS search_term,
      LEAST(GREATEST(COALESCE(p_limit, 1000), 1), 2000) AS row_limit
  ),
  matched AS (
    SELECT
      mer.id,
      mer.month,
      mer.year,
      mer.student_id,
      mer.choice_type::text AS choice_type,
      mer.coins_to_exchange,
      mer.amount_vnd,
      mer.shopee_product_url,
      mer.shopee_note,
      mer.rejection_reason,
      mer.status::text AS status,
      mer.processed_at,
      mer.created_at,
      COALESCE(stu.full_name, 'Chưa đặt tên') AS student_name,
      stu.avatar_url AS student_avatar,
      stu.class_id,
      c.class_name,
      stu.phone_zalo,
      proc.full_name AS processor_name
    FROM public.monthly_exchange_requests mer
    CROSS JOIN params p
    INNER JOIN public.users stu
      ON stu.id = mer.student_id
     AND stu.is_deleted = FALSE
    LEFT JOIN public.classes c
      ON c.id = stu.class_id
    LEFT JOIN public.users proc
      ON proc.id = mer.processed_by
    WHERE (p_month IS NULL OR mer.month = p_month)
      AND (p_year IS NULL OR mer.year = p_year)
      AND (
        p_class_ids IS NULL
        OR (stu.class_id IS NOT NULL AND stu.class_id = ANY(p_class_ids))
      )
      AND (
        CASE
          WHEN p.status_filter IS NOT NULL AND p.status_filter <> 'all'
            THEN mer.status::text = p.status_filter
          ELSE mer.status <> 'cancelled'::monthly_exchange_status
        END
      )
      AND (
        p.choice_filter IS NULL
        OR p.choice_filter = 'all'
        OR mer.choice_type::text = p.choice_filter
      )
      AND (
        p.search_term IS NULL
        OR stu.full_name ILIKE ('%' || p.search_term || '%')
        OR COALESCE(mer.shopee_note, '') ILIKE ('%' || p.search_term || '%')
        OR COALESCE(stu.phone_zalo, '') ILIKE ('%' || p.search_term || '%')
        OR COALESCE(c.class_name, '') ILIKE ('%' || p.search_term || '%')
      )
    ORDER BY mer.created_at DESC
    LIMIT (SELECT row_limit FROM params)
  )
  SELECT COALESCE(
    JSONB_AGG(
      JSONB_BUILD_OBJECT(
        'id', m.id,
        'month', m.month,
        'year', m.year,
        'student_id', m.student_id,
        'choice_type', m.choice_type,
        'coins_to_exchange', m.coins_to_exchange,
        'amount_vnd', m.amount_vnd,
        'shopee_product_url', m.shopee_product_url,
        'shopee_note', m.shopee_note,
        'rejection_reason', m.rejection_reason,
        'status', m.status,
        'processed_at', m.processed_at,
        'created_at', m.created_at,
        'student_name', m.student_name,
        'student_avatar', m.student_avatar,
        'class_id', m.class_id,
        'class_name', m.class_name,
        'phone_zalo', m.phone_zalo,
        'processor_name', m.processor_name
      )
      ORDER BY m.created_at DESC
    ),
    '[]'::jsonb
  )
  FROM matched m;
$$;

CREATE OR REPLACE FUNCTION public.approve_teacher_reward_requests(
  p_request_ids uuid[],
  p_actor_id uuid,
  p_allowed_class_ids uuid[] DEFAULT NULL::uuid[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_now TIMESTAMPTZ := CURRENT_TIMESTAMP;
  v_actor_name TEXT;
  v_total_found INTEGER := 0;
  v_authorized_count INTEGER := 0;
  v_valid_ids UUID[] := ARRAY[]::uuid[];
  v_items JSONB := '[]'::jsonb;
  rec RECORD;
BEGIN
  IF p_request_ids IS NULL OR COALESCE(array_length(p_request_ids, 1), 0) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'INVALID_IDS');
  END IF;

  IF array_length(p_request_ids, 1) > 50 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'TOO_MANY_IDS');
  END IF;

  SELECT full_name INTO v_actor_name
  FROM public.users
  WHERE id = p_actor_id;

  -- Khóa dòng theo thứ tự cố định tránh deadlock khi nhiều thao tác diễn ra đồng thời
  FOR rec IN
    SELECT
      mer.id,
      mer.student_id,
      mer.choice_type::text AS choice_type,
      mer.coins_to_exchange,
      mer.amount_vnd,
      mer.status::text AS status,
      COALESCE(stu.full_name, 'Học sinh') AS student_name,
      stu.class_id
    FROM public.monthly_exchange_requests mer
    INNER JOIN public.users stu ON stu.id = mer.student_id
    WHERE mer.id = ANY(p_request_ids)
    ORDER BY mer.id
    FOR UPDATE OF mer
  LOOP
    v_total_found := v_total_found + 1;

    IF p_allowed_class_ids IS NULL
       OR (rec.class_id IS NOT NULL AND rec.class_id = ANY(p_allowed_class_ids)) THEN
      v_authorized_count := v_authorized_count + 1;

      IF rec.status = 'pending' THEN
        v_valid_ids := array_append(v_valid_ids, rec.id);
        v_items := v_items || jsonb_build_array(
          jsonb_build_object(
            'id', rec.id,
            'student_id', rec.student_id,
            'student_name', rec.student_name,
            'choice_type', rec.choice_type,
            'coins_to_exchange', rec.coins_to_exchange,
            'amount_vnd', rec.amount_vnd
          )
        );
      END IF;
    END IF;
  END LOOP;

  IF v_total_found = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'NOT_FOUND');
  END IF;

  IF v_authorized_count = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'FORBIDDEN');
  END IF;

  IF COALESCE(array_length(v_valid_ids, 1), 0) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'NO_PENDING');
  END IF;

  UPDATE public.monthly_exchange_requests
  SET
    status = 'completed'::monthly_exchange_status,
    processed_by = p_actor_id,
    processed_at = v_now,
    updated_by = p_actor_id,
    updated_at = v_now
  WHERE id = ANY(v_valid_ids);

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
  )
  SELECT
    (item->>'student_id')::uuid,
    'Yêu cầu đổi quà đã được duyệt!',
    'Cô giáo đã duyệt ' ||
    CASE
      WHEN item->>'choice_type' = 'cash' THEN
        'tiền mặt ' || replace(trim(to_char((item->>'amount_vnd')::integer, 'FM999G999G999')), ',', '.') || ' đ'
      WHEN item->>'choice_type' = 'spin_gift' THEN
        'món quà trúng thưởng vòng quay'
      ELSE
        'món quà tặng tự chọn'
    END || ' của con. Chúc mừng con nhé!',
    'exchange_fulfilled',
    'gift',
    'monthly_exchange_requests',
    item->>'id',
    '{}'::jsonb,
    p_actor_id,
    v_now
  FROM jsonb_array_elements(v_items) AS item;

  RETURN jsonb_build_object(
    'ok', true,
    'approved_count', array_length(v_valid_ids, 1),
    'approved_ids', to_jsonb(v_valid_ids),
    'processed_at', v_now,
    'processor_name', v_actor_name,
    'items', v_items
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_teacher_reward_request(
  p_request_id uuid,
  p_actor_id uuid,
  p_reason text DEFAULT NULL::text,
  p_allowed_class_ids uuid[] DEFAULT NULL::uuid[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_now TIMESTAMPTZ := CURRENT_TIMESTAMP;
  v_reason TEXT := COALESCE(NULLIF(TRIM(p_reason), ''), 'Yêu cầu đổi quà chưa phù hợp.');
  v_actor_name TEXT;
  v_req RECORD;
  v_stu RECORD;
  v_is_spin_gift BOOLEAN;
  v_current_coins INTEGER := 0;
  v_new_coins INTEGER := 0;
  v_refund_coins INTEGER := 0;
  v_refund_gifts INTEGER := 0;
  v_notif_title TEXT;
  v_notif_content TEXT;
BEGIN
  -- 1. Khóa dòng yêu cầu đổi quà trước
  SELECT
    id,
    student_id,
    choice_type::text AS choice_type,
    coins_to_exchange,
    amount_vnd,
    status::text AS status
  INTO v_req
  FROM public.monthly_exchange_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'NOT_FOUND');
  END IF;

  IF v_req.status <> 'pending' THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'NOT_PENDING');
  END IF;

  -- 2. Khóa dòng ví học sinh để bảo vệ số dư xu / hộp quà (chống Double-Refund & Lost Update)
  SELECT
    id,
    COALESCE(full_name, 'Học sinh') AS full_name,
    class_id,
    COALESCE(current_coins, 0) AS current_coins,
    COALESCE(unclaimed_gifts, 0) AS unclaimed_gifts
  INTO v_stu
  FROM public.users
  WHERE id = v_req.student_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'STUDENT_NOT_FOUND');
  END IF;

  IF p_allowed_class_ids IS NOT NULL
     AND (v_stu.class_id IS NULL OR NOT (v_stu.class_id = ANY(p_allowed_class_ids))) THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'FORBIDDEN');
  END IF;

  SELECT full_name INTO v_actor_name
  FROM public.users
  WHERE id = p_actor_id;

  v_is_spin_gift := (v_req.choice_type = 'spin_gift');

  -- 3. Thực hiện hoàn trả xu hoặc hộp quà
  IF v_is_spin_gift THEN
    v_refund_gifts := 1;

    UPDATE public.users
    SET
      unclaimed_gifts = v_stu.unclaimed_gifts + 1,
      updated_at = v_now,
      updated_by = p_actor_id
    WHERE id = v_stu.id;

    v_notif_title := 'Yêu cầu nhận quà vòng quay chưa được chấp thuận';
    v_notif_content := 'Yêu cầu nhận quà vòng quay của con đã bị từ chối (Lý do: '
      || v_reason
      || '). Cô đã hoàn lại 1 lượt mở Hộp quà để con chọn lại món quà khác nhé!';
  ELSE
    v_current_coins := v_stu.current_coins;
    v_refund_coins := GREATEST(0, COALESCE(v_req.coins_to_exchange, 0));
    v_new_coins := v_current_coins + v_refund_coins;

    UPDATE public.users
    SET
      current_coins = v_new_coins,
      updated_at = v_now,
      updated_by = p_actor_id
    WHERE id = v_stu.id;

    IF v_refund_coins > 0 THEN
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
        v_stu.id,
        v_refund_coins,
        v_current_coins,
        v_new_coins,
        'EXCHANGE_REFUND',
        'monthly_exchange_requests',
        p_request_id::text,
        'Hoàn trả ' || replace(trim(to_char(v_refund_coins, 'FM999G999G999')), ',', '.') || ' xu Heo Đất do từ chối yêu cầu đổi quà: ' || v_reason,
        p_actor_id,
        v_now
      );
    END IF;

    v_notif_title := 'Yêu cầu đổi quà chưa được chấp thuận';
    v_notif_content := 'Yêu cầu đổi quà của con đã bị từ chối (Lý do: '
      || v_reason
      || '). Số xu (' || replace(trim(to_char(v_refund_coins, 'FM999G999G999')), ',', '.') || ' xu) đã được hoàn lại vào Heo Đất của con.';
  END IF;

  -- 4. Cập nhật trạng thái yêu cầu sang rejected
  UPDATE public.monthly_exchange_requests
  SET
    status = 'rejected'::monthly_exchange_status,
    rejection_reason = v_reason,
    processed_by = p_actor_id,
    processed_at = v_now,
    updated_by = p_actor_id,
    updated_at = v_now
  WHERE id = p_request_id;

  -- 5. Gửi thông báo cho học sinh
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
    v_stu.id,
    v_notif_title,
    v_notif_content,
    'exchange_rejected',
    'alert-triangle',
    'monthly_exchange_requests',
    p_request_id::text,
    '{}'::jsonb,
    p_actor_id,
    v_now
  );

  RETURN jsonb_build_object(
    'ok', true,
    'id', p_request_id,
    'student_name', v_stu.full_name,
    'choice_type', v_req.choice_type,
    'rejection_reason', v_reason,
    'refunded_coins', v_refund_coins,
    'refunded_gifts', v_refund_gifts,
    'processed_at', v_now,
    'processor_name', v_actor_name
  );
END;
$$;

-- 4. Dọn index thừa & thêm index tối ưu truy vấn theo kỳ
DROP INDEX IF EXISTS public.idx_exchange_requests_status;

CREATE INDEX IF NOT EXISTS idx_monthly_exchange_period_created
ON public.monthly_exchange_requests USING btree (year, month, created_at DESC);
