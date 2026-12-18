-- ==============================================================================
-- Migration: Tối ưu toàn diện Trang Quản lý Học sinh (/teacher/manage-students)
-- 1. Tạo RPC get_manage_students_list: 1 round-trip SQL GROUP BY trả JSONB toàn bộ
--    hồ sơ học sinh toàn trường (tránh trần 1.000 dòng & HTTP 414 URI Too Long).
-- 2. Tạo RPC change_students_class_atomic: chuyển lớp lẻ/hàng loạt nguyên tử,
--    giữ nguyên 100% quy tắc giữ/mất dữ liệu, sửa thứ tự xóa dữ liệu cũ TRƯỚC khi
--    UPDATE class_id để Trigger DB tự giao đúng bài tập lớp mới.
-- 3. Tạo RPC batch_manage_students_action: gom thao tác hàng loạt (kích hoạt,
--    tạm ngưng, xóa mềm, khôi phục, xóa vĩnh viễn, mở khóa PIN) thành 1 round-trip.
-- 4. Xóa 2 RPC thừa safe_delete_user & restore_user; bổ sung partial index
--    idx_users_students_manage cho truy vấn danh sách học sinh.
-- ==============================================================================

-- 1. RPC lấy danh sách học sinh toàn trường
CREATE OR REPLACE FUNCTION public.get_manage_students_list(
  p_include_deleted boolean DEFAULT FALSE
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  WITH exchange_agg AS (
    SELECT
      mer.student_id,
      COUNT(*)::integer AS redeemed_rewards_count
    FROM public.monthly_exchange_requests mer
    WHERE mer.status = 'completed'::monthly_exchange_status
    GROUP BY mer.student_id
  ),
  pet_agg AS (
    SELECT
      sp.student_id,
      COUNT(*)::integer AS pets_count
    FROM public.student_pets sp
    GROUP BY sp.student_id
  )
  SELECT COALESCE(
    JSONB_AGG(
      JSONB_BUILD_OBJECT(
        'id', u.id,
        'full_name', u.full_name,
        'phone_zalo', COALESCE(u.phone_zalo, ''),
        'avatar_url', u.avatar_url,
        'class_id', u.class_id,
        'class_name', COALESCE(c.class_name, 'Chưa phân lớp'),
        'current_coins', COALESCE(u.current_coins, 0),
        'total_earned_coins', COALESCE(u.total_earned_coins, COALESCE(u.current_coins, 0)),
        'redeemed_rewards_count', COALESCE(ea.redeemed_rewards_count, 0),
        'pets_count', COALESCE(pa.pets_count, 0),
        'free_spins', COALESCE(u.free_spins, 0),
        'is_active', COALESCE(u.is_active, TRUE),
        'is_deleted', COALESCE(u.is_deleted, FALSE),
        'failed_login_attempts', COALESCE(u.failed_login_attempts, 0),
        'locked_until', u.locked_until,
        'last_login_at_iso', u.last_login_at,
        'created_at_iso', u.created_at
      )
      ORDER BY u.is_deleted ASC, u.is_active DESC, u.created_at DESC
    ),
    '[]'::jsonb
  )
  FROM public.users u
  LEFT JOIN public.classes c ON c.id = u.class_id
  LEFT JOIN exchange_agg ea ON ea.student_id = u.id
  LEFT JOIN pet_agg pa ON pa.student_id = u.id
  WHERE u.role = 'student'
    AND (p_include_deleted = TRUE OR u.is_deleted = FALSE);
$$;

-- 2. RPC chuyển lớp nguyên tử (hỗ trợ cả đơn lẻ & hàng loạt)
-- Giữ nguyên 100% quy tắc giữ/mất dữ liệu; xóa dữ liệu cũ TRƯỚC khi đổi class_id để Trigger giao chuẩn bài lớp mới
CREATE OR REPLACE FUNCTION public.change_students_class_atomic(
  p_student_ids uuid[],
  p_new_class_id uuid DEFAULT NULL::uuid,
  p_reset_progress boolean DEFAULT FALSE,
  p_actor_id uuid DEFAULT NULL::uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_now TIMESTAMPTZ := CURRENT_TIMESTAMP;
  v_target_class_name TEXT := 'Chưa phân lớp';
  v_valid_ids UUID[];
  v_student_names TEXT[];
  v_updated_count INTEGER := 0;
BEGIN
  IF p_student_ids IS NULL OR COALESCE(array_length(p_student_ids, 1), 0) = 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Vui lòng chọn ít nhất 1 học sinh để chuyển lớp.'
    );
  END IF;

  -- Kiểm tra lớp tiếp nhận nếu có chỉ định
  IF p_new_class_id IS NOT NULL THEN
    SELECT c.class_name
    INTO v_target_class_name
    FROM public.classes c
    WHERE c.id = p_new_class_id
      AND c.is_deleted = FALSE
      AND c.is_active = TRUE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'Lớp học tiếp nhận không tồn tại hoặc đang tạm ngưng hoạt động.'
      );
    END IF;
  END IF;

  -- Khóa các dòng học sinh hợp lệ (role = student, chưa xóa mềm) theo thứ tự id để chống deadlock
  SELECT
    COALESCE(array_agg(u.id ORDER BY u.id), ARRAY[]::uuid[]),
    COALESCE(array_agg(u.full_name ORDER BY u.id), ARRAY[]::text[])
  INTO v_valid_ids, v_student_names
  FROM (
    SELECT id, full_name
    FROM public.users
    WHERE id = ANY(p_student_ids)
      AND role = 'student'
      AND is_deleted = FALSE
    ORDER BY id
    FOR UPDATE
  ) u;

  v_updated_count := COALESCE(array_length(v_valid_ids, 1), 0);
  IF v_updated_count = 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Không tìm thấy hồ sơ học sinh hợp lệ để chuyển lớp.'
    );
  END IF;

  IF p_reset_progress THEN
    -- Chế độ 2 (Làm mới dữ liệu): Xóa dữ liệu tiến độ cũ TRƯỚC khi UPDATE class_id
    -- (Giữ nguyên Thú cưng, Thức ăn, Nhật ký EXP & Đơn đổi quà theo quy tắc hiện tại)
    DELETE FROM public.ai_submission_errors ase
    USING public.homework_submissions hs
    WHERE ase.submission_id = hs.id
      AND hs.student_id = ANY(v_valid_ids);

    DELETE FROM public.homework_submissions
    WHERE student_id = ANY(v_valid_ids);

    DELETE FROM public.student_missions
    WHERE student_id = ANY(v_valid_ids);

    DELETE FROM public.coin_transactions
    WHERE user_id = ANY(v_valid_ids);

    DELETE FROM public.wheel_spins
    WHERE student_id = ANY(v_valid_ids);

    DELETE FROM public.monthly_leaderboard
    WHERE student_id = ANY(v_valid_ids);

    -- Sau khi sạch dữ liệu cũ mới UPDATE class_id để trigger giao đúng bài tập đang mở của lớp mới
    UPDATE public.users
    SET
      class_id = p_new_class_id,
      current_coins = 0,
      total_earned_coins = 0,
      free_spins = 0,
      updated_at = v_now,
      updated_by = p_actor_id
    WHERE id = ANY(v_valid_ids);
  ELSE
    -- Chế độ 1 (Bảo lưu dữ liệu): Chỉ xóa các bài tập chưa làm (assigned) ở lớp cũ
    IF p_new_class_id IS NOT NULL THEN
      DELETE FROM public.student_missions
      WHERE student_id = ANY(v_valid_ids)
        AND status = 'assigned'::student_mission_status
        AND (class_id IS NULL OR class_id <> p_new_class_id);
    ELSE
      DELETE FROM public.student_missions
      WHERE student_id = ANY(v_valid_ids)
        AND status = 'assigned'::student_mission_status;
    END IF;

    UPDATE public.users
    SET
      class_id = p_new_class_id,
      updated_at = v_now,
      updated_by = p_actor_id
    WHERE id = ANY(v_valid_ids);
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'updated_count', v_updated_count,
    'new_class_id', p_new_class_id,
    'class_name', v_target_class_name,
    'student_names', to_jsonb(v_student_names)
  );
END;
$$;

-- 3. RPC thực thi thao tác hàng loạt trên học sinh (1 round-trip, atomic, có kiểm tra quyền)
CREATE OR REPLACE FUNCTION public.batch_manage_students_action(
  p_student_ids uuid[],
  p_action text,
  p_actor_id uuid DEFAULT NULL::uuid,
  p_actor_role text DEFAULT 'super_teacher'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_now TIMESTAMPTZ := CURRENT_TIMESTAMP;
  v_affected_count INTEGER := 0;
BEGIN
  IF p_student_ids IS NULL OR COALESCE(array_length(p_student_ids, 1), 0) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Vui lòng chọn ít nhất 1 học sinh.');
  END IF;

  IF p_action NOT IN ('activate', 'deactivate', 'soft_delete', 'restore', 'permanent_delete', 'unlock_pin') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Thao tác hàng loạt không hợp lệ.');
  END IF;

  IF p_action IN ('restore', 'permanent_delete') AND p_actor_role <> 'admin' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 403,
      'error', 'Chỉ Quản trị viên tối cao (Admin) mới có quyền thực hiện thao tác này.'
    );
  END IF;

  IF p_action = 'soft_delete' AND p_actor_role NOT IN ('admin', 'super_teacher') THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 403,
      'error', 'Chỉ Tổ trưởng chuyên môn hoặc Quản trị viên mới có quyền xóa mềm học sinh.'
    );
  END IF;

  IF p_action = 'activate' THEN
    UPDATE public.users
    SET is_active = TRUE, updated_at = v_now, updated_by = p_actor_id
    WHERE id = ANY(p_student_ids) AND role = 'student' AND is_deleted = FALSE;
  ELSIF p_action = 'deactivate' THEN
    UPDATE public.users
    SET is_active = FALSE, updated_at = v_now, updated_by = p_actor_id
    WHERE id = ANY(p_student_ids) AND role = 'student' AND is_deleted = FALSE;
  ELSIF p_action = 'soft_delete' THEN
    UPDATE public.users
    SET
      is_deleted = TRUE,
      is_active = FALSE,
      deleted_at = v_now,
      deleted_by = p_actor_id,
      updated_at = v_now,
      updated_by = p_actor_id
    WHERE id = ANY(p_student_ids) AND role = 'student' AND is_deleted = FALSE;
  ELSIF p_action = 'restore' THEN
    UPDATE public.users
    SET
      is_deleted = FALSE,
      is_active = TRUE,
      deleted_at = NULL,
      deleted_by = NULL,
      updated_at = v_now,
      updated_by = p_actor_id
    WHERE id = ANY(p_student_ids) AND role = 'student' AND is_deleted = TRUE;
  ELSIF p_action = 'permanent_delete' THEN
    -- Toàn bộ 11 bảng con học sinh đều đã có ON DELETE CASCADE, chỉ cần 1 lệnh DELETE FROM users
    DELETE FROM public.users
    WHERE id = ANY(p_student_ids) AND role = 'student' AND is_deleted = TRUE;
  ELSIF p_action = 'unlock_pin' THEN
    UPDATE public.users
    SET
      failed_login_attempts = 0,
      locked_until = NULL,
      updated_at = v_now,
      updated_by = p_actor_id
    WHERE id = ANY(p_student_ids) AND role = 'student' AND is_deleted = FALSE;
  END IF;

  GET DIAGNOSTICS v_affected_count = ROW_COUNT;

  RETURN jsonb_build_object(
    'ok', true,
    'affected_count', v_affected_count
  );
END;
$$;

-- 4. Xóa 2 RPC dư thừa chưa từng được gọi trong hệ thống
DROP FUNCTION IF EXISTS public.safe_delete_user(uuid, uuid);
DROP FUNCTION IF EXISTS public.restore_user(uuid);

-- 5. Bổ sung partial index tối ưu truy vấn quản lý học sinh toàn trường
CREATE INDEX IF NOT EXISTS idx_users_students_manage
  ON public.users USING btree (is_deleted, is_active DESC, created_at DESC)
  WHERE role = 'student';
