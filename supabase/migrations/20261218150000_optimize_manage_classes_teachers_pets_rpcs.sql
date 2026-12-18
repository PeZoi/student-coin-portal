-- ============================================================================
-- Migration Part 1 (ĐÃ ÁP DỤNG LIVE TRÊN SUPABASE):
--   - Bổ sung cột Soft Delete (is_deleted, deleted_at, deleted_by) cho pets & pet_foods
--   - Bổ sung Indexes (idx_users_staff_manage, idx_pets_not_deleted_sort,
--     idx_pet_foods_not_deleted_sort, idx_pet_shop_orders_item_name_trgm)
--   - Gắn Trigger updated_at cho các bảng pets & Trigger đồng bộ owners_count
--   - Tạo/cập nhật 10 RPC đọc & ghi không phá hủy cho 3 trang quản trị + Student Shop
-- ============================================================================

ALTER TABLE public.pets
  ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.pet_foods
  ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_users_staff_manage
  ON public.users (is_deleted, is_active DESC, created_at DESC)
  WHERE role IN ('teacher', 'super_teacher');

CREATE INDEX IF NOT EXISTS idx_pets_not_deleted_sort
  ON public.pets (is_active DESC, sort_order, price_coins)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_pet_foods_not_deleted_sort
  ON public.pet_foods (is_active DESC, sort_order, price_coins)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_pet_shop_orders_item_name_trgm
  ON public.pet_shop_orders USING gin (item_name_snapshot gin_trgm_ops);

CREATE OR REPLACE TRIGGER trg_pets_updated_at
  BEFORE UPDATE ON public.pets
  FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();

CREATE OR REPLACE TRIGGER trg_pet_foods_updated_at
  BEFORE UPDATE ON public.pet_foods
  FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();

CREATE OR REPLACE TRIGGER trg_pet_level_configs_updated_at
  BEFORE UPDATE ON public.pet_level_configs
  FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();

CREATE OR REPLACE TRIGGER trg_student_pets_updated_at
  BEFORE UPDATE ON public.student_pets
  FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();

CREATE OR REPLACE TRIGGER trg_student_pet_foods_updated_at
  BEFORE UPDATE ON public.student_pet_foods
  FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();

CREATE OR REPLACE FUNCTION public.fn_sync_pet_owners_count_on_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.pets
  SET owners_count = GREATEST(0, owners_count - 1)
  WHERE id = OLD.pet_id;
  RETURN OLD;
END;
$$;

CREATE OR REPLACE TRIGGER trg_sync_pet_owners_count_on_delete
  AFTER DELETE ON public.student_pets
  FOR EACH ROW EXECUTE FUNCTION public.fn_sync_pet_owners_count_on_delete();

UPDATE public.pets p
SET owners_count = COALESCE(sp.cnt, 0)
FROM (
  SELECT pet_id, COUNT(*)::integer AS cnt
  FROM public.student_pets
  GROUP BY pet_id
) sp
WHERE p.id = sp.pet_id
  AND p.owners_count <> sp.cnt;

UPDATE public.pets p
SET owners_count = 0
WHERE p.owners_count <> 0
  AND NOT EXISTS (SELECT 1 FROM public.student_pets sp WHERE sp.pet_id = p.id);

CREATE OR REPLACE FUNCTION public.get_manage_classes_list(
  p_include_deleted boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  WITH filtered_classes AS (
    SELECT c.id, c.class_name, c.is_active, c.is_deleted, c.created_at
    FROM public.classes c
    WHERE (p_include_deleted OR c.is_deleted = false)
  ),
  student_agg AS (
    SELECT
      u.class_id,
      COUNT(*)::integer AS student_count,
      COALESCE(SUM(u.current_coins), 0)::integer AS total_coins
    FROM public.users u
    WHERE u.role = 'student'
      AND u.is_deleted = false
      AND u.class_id IS NOT NULL
    GROUP BY u.class_id
  ),
  teacher_agg AS (
    SELECT
      tc.class_id,
      jsonb_agg(u.full_name ORDER BY u.full_name) AS teachers,
      jsonb_agg(u.id ORDER BY u.full_name) AS teacher_ids
    FROM public.teacher_classes tc
    JOIN public.users u
      ON u.id = tc.teacher_id
     AND u.is_deleted = false
     AND u.is_active = true
     AND u.role IN ('teacher', 'super_teacher')
    GROUP BY tc.class_id
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', fc.id,
        'class_name', fc.class_name,
        'is_active', fc.is_active,
        'is_deleted', fc.is_deleted,
        'student_count', COALESCE(sa.student_count, 0),
        'total_coins', COALESCE(sa.total_coins, 0),
        'teachers', COALESCE(ta.teachers, '[]'::jsonb),
        'teacher_ids', COALESCE(ta.teacher_ids, '[]'::jsonb),
        'created_at', fc.created_at
      )
      ORDER BY fc.is_deleted ASC, fc.is_active DESC, fc.created_at DESC
    ),
    '[]'::jsonb
  )
  FROM filtered_classes fc
  LEFT JOIN student_agg sa ON sa.class_id = fc.id
  LEFT JOIN teacher_agg ta ON ta.class_id = fc.id;
$$;

CREATE OR REPLACE FUNCTION public.get_available_teachers_for_classes()
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  WITH class_counts AS (
    SELECT
      tc.teacher_id,
      COUNT(*)::integer AS assigned_class_count
    FROM public.teacher_classes tc
    JOIN public.classes c
      ON c.id = tc.class_id
     AND c.is_deleted = false
    GROUP BY tc.teacher_id
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', u.id,
        'full_name', u.full_name,
        'role', u.role,
        'assigned_class_count', COALESCE(cc.assigned_class_count, 0)
      )
      ORDER BY u.full_name ASC
    ),
    '[]'::jsonb
  )
  FROM public.users u
  LEFT JOIN class_counts cc ON cc.teacher_id = u.id
  WHERE u.role IN ('teacher', 'super_teacher')
    AND u.is_active = true
    AND u.is_deleted = false;
$$;

CREATE OR REPLACE FUNCTION public.get_manage_teachers_list(
  p_include_deleted boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  WITH staff AS (
    SELECT
      u.id,
      u.username,
      u.full_name,
      u.email,
      u.phone_zalo,
      u.role,
      u.is_active,
      u.is_deleted,
      COALESCE(u.failed_login_attempts, 0) AS failed_login_attempts,
      u.locked_until,
      u.last_login_at,
      u.created_at
    FROM public.users u
    WHERE u.role IN ('teacher', 'super_teacher')
      AND (p_include_deleted OR u.is_deleted = false)
  ),
  class_agg AS (
    SELECT
      tc.teacher_id,
      jsonb_agg(c.class_name ORDER BY c.class_name) AS assigned_classes,
      jsonb_agg(c.id ORDER BY c.class_name) AS assigned_class_ids,
      jsonb_agg(
        jsonb_build_object(
          'id', c.id,
          'class_name', c.class_name,
          'is_active', c.is_active
        )
        ORDER BY c.class_name
      ) AS assigned_class_items
    FROM public.teacher_classes tc
    JOIN public.classes c
      ON c.id = tc.class_id
     AND c.is_deleted = false
    GROUP BY tc.teacher_id
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'username', s.username,
        'full_name', s.full_name,
        'email', s.email,
        'phone_zalo', s.phone_zalo,
        'role', s.role,
        'is_active', s.is_active,
        'is_deleted', s.is_deleted,
        'failed_login_attempts', s.failed_login_attempts,
        'locked_until', s.locked_until,
        'assigned_classes', COALESCE(ca.assigned_classes, '[]'::jsonb),
        'assigned_class_ids', COALESCE(ca.assigned_class_ids, '[]'::jsonb),
        'assigned_class_items', COALESCE(ca.assigned_class_items, '[]'::jsonb),
        'last_login_at', s.last_login_at,
        'created_at', s.created_at
      )
      ORDER BY s.is_deleted ASC, s.is_active DESC, s.created_at DESC
    ),
    '[]'::jsonb
  )
  FROM staff s
  LEFT JOIN class_agg ca ON ca.teacher_id = s.id;
$$;

CREATE OR REPLACE FUNCTION public.get_available_classes_with_counts()
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  WITH counts AS (
    SELECT
      u.class_id,
      COUNT(*)::integer AS student_count
    FROM public.users u
    WHERE u.role = 'student'
      AND u.is_deleted = false
      AND u.class_id IS NOT NULL
    GROUP BY u.class_id
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'class_name', c.class_name,
        'student_count', COALESCE(cnt.student_count, 0)
      )
      ORDER BY c.class_name ASC
    ),
    '[]'::jsonb
  )
  FROM public.classes c
  LEFT JOIN counts cnt ON cnt.class_id = c.id
  WHERE c.is_deleted = false
    AND c.is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.get_pet_management_stats()
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH pet_agg AS (
    SELECT
      COUNT(*) FILTER (WHERE is_deleted = false)::integer AS total_pets,
      COUNT(*) FILTER (WHERE is_deleted = false AND is_active)::integer AS active_pets,
      COUNT(*) FILTER (WHERE is_deleted = false AND evolution_stages = 2)::integer AS two_level_pets,
      COUNT(*) FILTER (WHERE is_deleted = false AND evolution_stages = 3)::integer AS three_level_pets,
      COALESCE(SUM(owners_count), 0)::bigint AS total_pet_purchases,
      COALESCE(SUM(total_revenue_coins), 0)::bigint AS total_pet_revenue_coins
    FROM public.pets
  ),
  food_agg AS (
    SELECT
      COUNT(*) FILTER (WHERE is_deleted = false)::integer AS total_foods,
      COUNT(*) FILTER (WHERE is_deleted = false AND is_active)::integer AS active_foods,
      COALESCE(SUM(sales_count), 0)::bigint AS total_food_purchases,
      COALESCE(SUM(total_revenue_coins), 0)::bigint AS total_food_revenue_coins
    FROM public.pet_foods
  ),
  order_agg AS (
    SELECT COUNT(*)::integer AS total_orders
    FROM public.pet_shop_orders
  )
  SELECT jsonb_build_object(
    'total_pets', pet_agg.total_pets,
    'active_pets', pet_agg.active_pets,
    'two_level_pets', pet_agg.two_level_pets,
    'three_level_pets', pet_agg.three_level_pets,
    'total_pet_purchases', pet_agg.total_pet_purchases,
    'total_pet_revenue_coins', pet_agg.total_pet_revenue_coins,
    'total_foods', food_agg.total_foods,
    'active_foods', food_agg.active_foods,
    'total_food_purchases', food_agg.total_food_purchases,
    'total_food_revenue_coins', food_agg.total_food_revenue_coins,
    'total_orders', order_agg.total_orders
  )
  FROM pet_agg, food_agg, order_agg;
$$;

CREATE OR REPLACE FUNCTION public.get_pet_shop_orders_paginated(
  p_page integer DEFAULT 1,
  p_page_size integer DEFAULT 5,
  p_item_type text DEFAULT 'all',
  p_class_id uuid DEFAULT NULL,
  p_search text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH params AS (
    SELECT
      GREATEST(1, COALESCE(p_page, 1)) AS safe_page,
      LEAST(50, GREATEST(1, COALESCE(p_page_size, 5))) AS safe_size,
      NULLIF(trim(COALESCE(p_search, '')), '') AS search_term
  ),
  filtered AS (
    SELECT
      o.id,
      o.item_type,
      o.item_name_snapshot,
      o.quantity,
      o.total_coins,
      o.purchased_at,
      u.full_name AS student_name,
      u.phone_zalo AS student_phone,
      u.avatar_url AS student_avatar,
      COALESCE(c.class_name, 'Chưa phân lớp') AS class_name,
      pe.sprite_id AS pet_sprite_id,
      pf.filename AS food_filename
    FROM public.pet_shop_orders o
    JOIN public.users u ON u.id = o.student_id
    LEFT JOIN public.classes c ON c.id = u.class_id
    LEFT JOIN public.pet_evolutions pe ON pe.pet_id = o.pet_id AND pe.stage = 1
    LEFT JOIN public.pet_foods pf ON pf.id = o.food_id
    CROSS JOIN params p
    WHERE (p_item_type IS NULL OR p_item_type = 'all' OR o.item_type = p_item_type)
      AND (p_class_id IS NULL OR u.class_id = p_class_id)
      AND (
        p.search_term IS NULL
        OR o.item_name_snapshot ILIKE ('%' || p.search_term || '%')
        OR u.full_name ILIKE ('%' || p.search_term || '%')
        OR COALESCE(u.phone_zalo, '') ILIKE ('%' || p.search_term || '%')
        OR COALESCE(c.class_name, '') ILIKE ('%' || p.search_term || '%')
      )
  ),
  totals AS (
    SELECT
      COUNT(*)::integer AS total_items,
      COALESCE(SUM(total_coins), 0)::bigint AS total_coins_spent
    FROM filtered
  ),
  paged AS (
    SELECT f.*
    FROM filtered f
    CROSS JOIN params p
    ORDER BY f.purchased_at DESC
    LIMIT (SELECT safe_size FROM params)
    OFFSET ((SELECT safe_page FROM params) - 1) * (SELECT safe_size FROM params)
  )
  SELECT jsonb_build_object(
    'items', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', pg.id,
            'studentName', pg.student_name,
            'studentPhone', pg.student_phone,
            'studentAvatar', pg.student_avatar,
            'className', pg.class_name,
            'itemType', pg.item_type,
            'itemName', pg.item_name_snapshot,
            'itemSpriteId', pg.pet_sprite_id,
            'itemFilename', pg.food_filename,
            'quantity', pg.quantity,
            'totalCoins', pg.total_coins,
            'purchasedAt', pg.purchased_at
          )
          ORDER BY pg.purchased_at DESC
        )
        FROM paged pg
      ),
      '[]'::jsonb
    ),
    'totalItems', (SELECT total_items FROM totals),
    'totalCoinsSpent', (SELECT total_coins_spent FROM totals),
    'totalPages', GREATEST(1, CEIL((SELECT total_items FROM totals)::numeric / (SELECT safe_size FROM params))::integer),
    'page', (SELECT safe_page FROM params),
    'pageSize', (SELECT safe_size FROM params)
  );
$$;

CREATE OR REPLACE FUNCTION public.update_pet_level_config_and_setting(
  p_configs jsonb,
  p_pet_setting jsonb,
  p_actor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  INSERT INTO public.pet_level_configs (
    evolution_stages, level, title, required_exp, required_coins, note, updated_by, updated_at
  )
  SELECT
    (c->>'evolution_stages')::smallint,
    (c->>'level')::smallint,
    COALESCE(c->>'title', ''),
    (c->>'required_exp')::integer,
    COALESCE((c->>'required_coins')::integer, 0),
    COALESCE(c->>'note', ''),
    p_actor_id,
    v_now
  FROM jsonb_array_elements(p_configs) AS c
  ON CONFLICT (evolution_stages, level)
  DO UPDATE SET
    required_exp = EXCLUDED.required_exp,
    required_coins = EXCLUDED.required_coins,
    updated_by = EXCLUDED.updated_by,
    updated_at = EXCLUDED.updated_at;

  INSERT INTO public.system_settings (key, value, description, is_public, updated_by, updated_at)
  VALUES (
    'pet_setting',
    p_pet_setting,
    'Cấu hình tỷ lệ quy đổi Xu -> EXP thú cưng và bật/tắt hộp quà thú cưng khởi đầu',
    true,
    p_actor_id,
    v_now
  )
  ON CONFLICT (key)
  DO UPDATE SET
    value = EXCLUDED.value,
    updated_by = EXCLUDED.updated_by,
    updated_at = EXCLUDED.updated_at;

  RETURN jsonb_build_object('ok', true);
END;
$$;
