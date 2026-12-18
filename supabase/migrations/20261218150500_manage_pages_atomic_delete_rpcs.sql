-- ============================================================================
-- Migration Part 2 (Chạy 1 lần trên Supabase SQL Editor):
--   Chứa các lệnh DROP / DELETE (bị chặn tự động bởi bộ lọc an toàn của MCP):
--   1. Xóa 2 RPC cũ không dùng: safe_delete_class, restore_class
--   2. Đổi FK teacher_classes_created_by_fkey sang ON DELETE SET NULL
--   3. 7 RPC atomic có thao tác DELETE:
--      - assign_class_teachers_atomic
--      - batch_manage_classes_action
--      - assign_teacher_classes_atomic
--      - batch_manage_teachers_action
--      - upsert_pet_with_evolutions
--      - safe_delete_pet
--      - safe_delete_pet_food
-- ============================================================================

DROP FUNCTION IF EXISTS public.safe_delete_class(uuid, uuid);
DROP FUNCTION IF EXISTS public.restore_class(uuid);

ALTER TABLE public.teacher_classes
  DROP CONSTRAINT IF EXISTS teacher_classes_created_by_fkey;

ALTER TABLE public.teacher_classes
  ADD CONSTRAINT teacher_classes_created_by_fkey
  FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.assign_class_teachers_atomic(
  p_class_id uuid,
  p_teacher_ids uuid[],
  p_actor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_class_name text;
  v_unique_ids uuid[];
  v_valid_count integer;
  v_current_ids uuid[];
  v_added_ids uuid[];
  v_removed_ids uuid[];
  v_teachers jsonb;
  v_teacher_ids jsonb;
BEGIN
  SELECT class_name
  INTO v_class_name
  FROM public.classes
  WHERE id = p_class_id AND is_deleted = false
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CLASS_NOT_FOUND';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT t_id), ARRAY[]::uuid[])
  INTO v_unique_ids
  FROM unnest(COALESCE(p_teacher_ids, ARRAY[]::uuid[])) AS t_id;

  IF cardinality(v_unique_ids) > 0 THEN
    SELECT COUNT(*)::integer
    INTO v_valid_count
    FROM public.users
    WHERE id = ANY(v_unique_ids)
      AND role IN ('teacher', 'super_teacher')
      AND is_deleted = false
      AND is_active = true;

    IF v_valid_count <> cardinality(v_unique_ids) THEN
      RAISE EXCEPTION 'INVALID_TEACHER_IDS';
    END IF;
  END IF;

  SELECT COALESCE(array_agg(teacher_id), ARRAY[]::uuid[])
  INTO v_current_ids
  FROM public.teacher_classes
  WHERE class_id = p_class_id;

  SELECT COALESCE(array_agg(t_id), ARRAY[]::uuid[])
  INTO v_added_ids
  FROM unnest(v_unique_ids) AS t_id
  WHERE NOT (t_id = ANY(v_current_ids));

  SELECT COALESCE(array_agg(t_id), ARRAY[]::uuid[])
  INTO v_removed_ids
  FROM unnest(v_current_ids) AS t_id
  WHERE NOT (t_id = ANY(v_unique_ids));

  IF cardinality(v_removed_ids) > 0 THEN
    DELETE FROM public.teacher_classes
    WHERE class_id = p_class_id
      AND teacher_id = ANY(v_removed_ids);
  END IF;

  IF cardinality(v_added_ids) > 0 THEN
    INSERT INTO public.teacher_classes (class_id, teacher_id, created_by)
    SELECT p_class_id, t_id, p_actor_id
    FROM unnest(v_added_ids) AS t_id
    ON CONFLICT (teacher_id, class_id) DO NOTHING;
  END IF;

  SELECT
    COALESCE(jsonb_agg(u.full_name ORDER BY u.full_name), '[]'::jsonb),
    COALESCE(jsonb_agg(u.id ORDER BY u.full_name), '[]'::jsonb)
  INTO v_teachers, v_teacher_ids
  FROM public.teacher_classes tc
  JOIN public.users u
    ON u.id = tc.teacher_id
   AND u.is_deleted = false
   AND u.is_active = true
  WHERE tc.class_id = p_class_id;

  RETURN jsonb_build_object(
    'class_id', p_class_id,
    'class_name', v_class_name,
    'teachers', v_teachers,
    'teacher_ids', v_teacher_ids,
    'added_ids', to_jsonb(v_added_ids),
    'removed_ids', to_jsonb(v_removed_ids)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.batch_manage_classes_action(
  p_class_ids uuid[],
  p_action text,
  p_actor_id uuid,
  p_actor_role text
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_unique_ids uuid[];
  v_valid_ids uuid[];
  v_affected_names text[];
  v_conflict_name text;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  IF p_actor_role NOT IN ('admin', 'super_teacher') THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  IF p_action IN ('restore', 'delete_permanent') AND p_actor_role <> 'admin' THEN
    RAISE EXCEPTION 'ADMIN_ONLY';
  END IF;

  IF p_action NOT IN ('activate', 'deactivate', 'delete_soft', 'restore', 'delete_permanent') THEN
    RAISE EXCEPTION 'INVALID_ACTION';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT c_id), ARRAY[]::uuid[])
  INTO v_unique_ids
  FROM unnest(COALESCE(p_class_ids, ARRAY[]::uuid[])) AS c_id;

  IF cardinality(v_unique_ids) = 0 THEN
    RETURN jsonb_build_object('count', 0, 'affected_ids', '[]'::jsonb, 'affected_names', '[]'::jsonb, 'action', p_action);
  END IF;

  IF p_action IN ('activate', 'deactivate', 'delete_soft') THEN
    SELECT
      COALESCE(array_agg(id), ARRAY[]::uuid[]),
      COALESCE(array_agg(class_name ORDER BY class_name), ARRAY[]::text[])
    INTO v_valid_ids, v_affected_names
    FROM public.classes
    WHERE id = ANY(v_unique_ids)
      AND is_deleted = false;

    IF cardinality(v_valid_ids) = 0 THEN
      RETURN jsonb_build_object('count', 0, 'affected_ids', '[]'::jsonb, 'affected_names', '[]'::jsonb, 'action', p_action);
    END IF;

    IF p_action = 'activate' THEN
      UPDATE public.classes
      SET is_active = true, updated_at = v_now, updated_by = p_actor_id
      WHERE id = ANY(v_valid_ids);
    ELSIF p_action = 'deactivate' THEN
      UPDATE public.classes
      SET is_active = false, updated_at = v_now, updated_by = p_actor_id
      WHERE id = ANY(v_valid_ids);
    ELSE
      UPDATE public.classes
      SET is_deleted = true,
          is_active = false,
          deleted_at = v_now,
          deleted_by = p_actor_id,
          updated_at = v_now,
          updated_by = p_actor_id
      WHERE id = ANY(v_valid_ids);
    END IF;

  ELSIF p_action = 'restore' THEN
    SELECT
      COALESCE(array_agg(id), ARRAY[]::uuid[]),
      COALESCE(array_agg(class_name ORDER BY class_name), ARRAY[]::text[])
    INTO v_valid_ids, v_affected_names
    FROM public.classes
    WHERE id = ANY(v_unique_ids)
      AND is_deleted = true;

    IF cardinality(v_valid_ids) = 0 THEN
      RETURN jsonb_build_object('count', 0, 'affected_ids', '[]'::jsonb, 'affected_names', '[]'::jsonb, 'action', p_action);
    END IF;

    SELECT del.class_name
    INTO v_conflict_name
    FROM public.classes del
    WHERE del.id = ANY(v_valid_ids)
      AND (
        EXISTS (
          SELECT 1
          FROM public.classes active_c
          WHERE active_c.is_deleted = false
            AND lower(trim(active_c.class_name)) = lower(trim(del.class_name))
        )
        OR (
          SELECT COUNT(*)
          FROM public.classes dup
          WHERE dup.id = ANY(v_valid_ids)
            AND lower(trim(dup.class_name)) = lower(trim(del.class_name))
        ) > 1
      )
    LIMIT 1;

    IF v_conflict_name IS NOT NULL THEN
      RAISE EXCEPTION 'DUPLICATE_CLASS_NAME:%', v_conflict_name;
    END IF;

    UPDATE public.classes
    SET is_deleted = false,
        is_active = true,
        deleted_at = NULL,
        deleted_by = NULL,
        updated_at = v_now,
        updated_by = p_actor_id
    WHERE id = ANY(v_valid_ids);

  ELSIF p_action = 'delete_permanent' THEN
    SELECT
      COALESCE(array_agg(id), ARRAY[]::uuid[]),
      COALESCE(array_agg(class_name ORDER BY class_name), ARRAY[]::text[])
    INTO v_valid_ids, v_affected_names
    FROM public.classes
    WHERE id = ANY(v_unique_ids)
      AND is_deleted = true;

    IF cardinality(v_valid_ids) = 0 THEN
      RETURN jsonb_build_object('count', 0, 'affected_ids', '[]'::jsonb, 'affected_names', '[]'::jsonb, 'action', p_action);
    END IF;

    UPDATE public.users
    SET class_id = NULL,
        updated_at = v_now,
        updated_by = p_actor_id
    WHERE class_id = ANY(v_valid_ids);

    DELETE FROM public.classes
    WHERE id = ANY(v_valid_ids);
  END IF;

  RETURN jsonb_build_object(
    'count', COALESCE(cardinality(v_valid_ids), 0),
    'affected_ids', to_jsonb(COALESCE(v_valid_ids, ARRAY[]::uuid[])),
    'affected_names', to_jsonb(COALESCE(v_affected_names, ARRAY[]::text[])),
    'action', p_action
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_teacher_classes_atomic(
  p_teacher_id uuid,
  p_class_ids uuid[],
  p_actor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_teacher RECORD;
  v_unique_ids uuid[];
  v_current_ids uuid[];
  v_added_ids uuid[];
  v_removed_ids uuid[];
  v_valid_new_count integer;
  v_valid_keep_count integer;
  v_keep_ids uuid[];
  v_added_names jsonb;
  v_assigned_classes jsonb;
  v_assigned_class_ids jsonb;
  v_assigned_class_items jsonb;
BEGIN
  SELECT id, full_name, role, is_deleted
  INTO v_teacher
  FROM public.users
  WHERE id = p_teacher_id
    AND role IN ('teacher', 'super_teacher')
    AND is_deleted = false
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'TEACHER_NOT_FOUND';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT c_id), ARRAY[]::uuid[])
  INTO v_unique_ids
  FROM unnest(COALESCE(p_class_ids, ARRAY[]::uuid[])) AS c_id;

  SELECT COALESCE(array_agg(tc.class_id), ARRAY[]::uuid[])
  INTO v_current_ids
  FROM public.teacher_classes tc
  JOIN public.classes c ON c.id = tc.class_id AND c.is_deleted = false
  WHERE tc.teacher_id = p_teacher_id;

  SELECT COALESCE(array_agg(c_id), ARRAY[]::uuid[])
  INTO v_added_ids
  FROM unnest(v_unique_ids) AS c_id
  WHERE NOT (c_id = ANY(v_current_ids));

  SELECT COALESCE(array_agg(c_id), ARRAY[]::uuid[])
  INTO v_keep_ids
  FROM unnest(v_unique_ids) AS c_id
  WHERE c_id = ANY(v_current_ids);

  SELECT COALESCE(array_agg(c_id), ARRAY[]::uuid[])
  INTO v_removed_ids
  FROM unnest(v_current_ids) AS c_id
  WHERE NOT (c_id = ANY(v_unique_ids));

  IF cardinality(v_added_ids) > 0 THEN
    SELECT COUNT(*)::integer
    INTO v_valid_new_count
    FROM public.classes
    WHERE id = ANY(v_added_ids)
      AND is_deleted = false
      AND is_active = true;

    IF v_valid_new_count <> cardinality(v_added_ids) THEN
      RAISE EXCEPTION 'INVALID_CLASS_IDS';
    END IF;
  END IF;

  IF cardinality(v_keep_ids) > 0 THEN
    SELECT COUNT(*)::integer
    INTO v_valid_keep_count
    FROM public.classes
    WHERE id = ANY(v_keep_ids)
      AND is_deleted = false;

    IF v_valid_keep_count <> cardinality(v_keep_ids) THEN
      RAISE EXCEPTION 'INVALID_CLASS_IDS';
    END IF;
  END IF;

  IF cardinality(v_removed_ids) > 0 THEN
    DELETE FROM public.teacher_classes
    WHERE teacher_id = p_teacher_id
      AND class_id = ANY(v_removed_ids);
  END IF;

  IF cardinality(v_added_ids) > 0 THEN
    INSERT INTO public.teacher_classes (teacher_id, class_id, created_by)
    SELECT p_teacher_id, c_id, p_actor_id
    FROM unnest(v_added_ids) AS c_id
    ON CONFLICT (teacher_id, class_id) DO NOTHING;
  END IF;

  SELECT COALESCE(jsonb_agg(class_name ORDER BY class_name), '[]'::jsonb)
  INTO v_added_names
  FROM public.classes
  WHERE id = ANY(v_added_ids);

  SELECT
    COALESCE(jsonb_agg(c.class_name ORDER BY c.class_name), '[]'::jsonb),
    COALESCE(jsonb_agg(c.id ORDER BY c.class_name), '[]'::jsonb),
    COALESCE(
      jsonb_agg(
        jsonb_build_object('id', c.id, 'class_name', c.class_name, 'is_active', c.is_active)
        ORDER BY c.class_name
      ),
      '[]'::jsonb
    )
  INTO v_assigned_classes, v_assigned_class_ids, v_assigned_class_items
  FROM public.teacher_classes tc
  JOIN public.classes c
    ON c.id = tc.class_id
   AND c.is_deleted = false
  WHERE tc.teacher_id = p_teacher_id;

  RETURN jsonb_build_object(
    'teacher_id', p_teacher_id,
    'teacher_name', v_teacher.full_name,
    'assigned_classes', v_assigned_classes,
    'assigned_class_ids', v_assigned_class_ids,
    'assigned_class_items', v_assigned_class_items,
    'added_class_ids', to_jsonb(v_added_ids),
    'added_class_names', v_added_names,
    'removed_class_ids', to_jsonb(v_removed_ids)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.batch_manage_teachers_action(
  p_teacher_ids uuid[],
  p_action text,
  p_actor_id uuid,
  p_actor_role text
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_unique_ids uuid[];
  v_valid_ids uuid[];
  v_affected_names text[];
  v_conflict_info text;
  v_blocked_teacher text;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  IF p_actor_role NOT IN ('admin', 'super_teacher') THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  IF p_action IN ('restore', 'delete_permanent') AND p_actor_role <> 'admin' THEN
    RAISE EXCEPTION 'ADMIN_ONLY';
  END IF;

  IF p_action NOT IN ('activate', 'deactivate', 'delete_soft', 'restore', 'delete_permanent', 'unlock_login') THEN
    RAISE EXCEPTION 'INVALID_ACTION';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT t_id), ARRAY[]::uuid[])
  INTO v_unique_ids
  FROM unnest(COALESCE(p_teacher_ids, ARRAY[]::uuid[])) AS t_id;

  IF cardinality(v_unique_ids) = 0 THEN
    RETURN jsonb_build_object('count', 0, 'affected_ids', '[]'::jsonb, 'affected_names', '[]'::jsonb, 'action', p_action);
  END IF;

  IF p_action IN ('activate', 'deactivate', 'delete_soft', 'unlock_login') THEN
    SELECT
      COALESCE(array_agg(id), ARRAY[]::uuid[]),
      COALESCE(array_agg(full_name ORDER BY full_name), ARRAY[]::text[])
    INTO v_valid_ids, v_affected_names
    FROM public.users
    WHERE id = ANY(v_unique_ids)
      AND role IN ('teacher', 'super_teacher')
      AND is_deleted = false
      AND (p_action NOT IN ('deactivate', 'delete_soft') OR id <> p_actor_id);

    IF cardinality(v_valid_ids) = 0 THEN
      RETURN jsonb_build_object('count', 0, 'affected_ids', '[]'::jsonb, 'affected_names', '[]'::jsonb, 'action', p_action);
    END IF;

    IF p_action = 'activate' THEN
      UPDATE public.users
      SET is_active = true,
          failed_login_attempts = 0,
          locked_until = NULL,
          updated_at = v_now,
          updated_by = p_actor_id
      WHERE id = ANY(v_valid_ids);
    ELSIF p_action = 'deactivate' THEN
      UPDATE public.users
      SET is_active = false,
          updated_at = v_now,
          updated_by = p_actor_id
      WHERE id = ANY(v_valid_ids);
    ELSIF p_action = 'unlock_login' THEN
      UPDATE public.users
      SET failed_login_attempts = 0,
          locked_until = NULL,
          updated_at = v_now,
          updated_by = p_actor_id
      WHERE id = ANY(v_valid_ids);
    ELSE
      UPDATE public.users
      SET is_deleted = true,
          is_active = false,
          deleted_at = v_now,
          deleted_by = p_actor_id,
          updated_at = v_now,
          updated_by = p_actor_id
      WHERE id = ANY(v_valid_ids);
    END IF;

  ELSIF p_action = 'restore' THEN
    SELECT
      COALESCE(array_agg(id), ARRAY[]::uuid[]),
      COALESCE(array_agg(full_name ORDER BY full_name), ARRAY[]::text[])
    INTO v_valid_ids, v_affected_names
    FROM public.users
    WHERE id = ANY(v_unique_ids)
      AND role IN ('teacher', 'super_teacher')
      AND is_deleted = true;

    IF cardinality(v_valid_ids) = 0 THEN
      RETURN jsonb_build_object('count', 0, 'affected_ids', '[]'::jsonb, 'affected_names', '[]'::jsonb, 'action', p_action);
    END IF;

    SELECT del.full_name || ' (' || COALESCE(del.username, del.phone_zalo, del.email, '') || ')'
    INTO v_conflict_info
    FROM public.users del
    WHERE del.id = ANY(v_valid_ids)
      AND EXISTS (
        SELECT 1
        FROM public.users other_u
        WHERE other_u.is_deleted = false
          AND other_u.id <> del.id
          AND (
            (del.username IS NOT NULL AND lower(other_u.username) = lower(del.username))
            OR (del.phone_zalo IS NOT NULL AND other_u.phone_zalo = del.phone_zalo)
            OR (del.email IS NOT NULL AND lower(other_u.email) = lower(del.email))
          )
      )
    LIMIT 1;

    IF v_conflict_info IS NOT NULL THEN
      RAISE EXCEPTION 'DUPLICATE_CONFLICT:%', v_conflict_info;
    END IF;

    UPDATE public.users
    SET is_deleted = false,
        is_active = true,
        failed_login_attempts = 0,
        locked_until = NULL,
        deleted_at = NULL,
        deleted_by = NULL,
        updated_at = v_now,
        updated_by = p_actor_id
    WHERE id = ANY(v_valid_ids);

  ELSIF p_action = 'delete_permanent' THEN
    SELECT
      COALESCE(array_agg(id), ARRAY[]::uuid[]),
      COALESCE(array_agg(full_name ORDER BY full_name), ARRAY[]::text[])
    INTO v_valid_ids, v_affected_names
    FROM public.users
    WHERE id = ANY(v_unique_ids)
      AND role IN ('teacher', 'super_teacher')
      AND is_deleted = true
      AND id <> p_actor_id;

    IF cardinality(v_valid_ids) = 0 THEN
      RETURN jsonb_build_object('count', 0, 'affected_ids', '[]'::jsonb, 'affected_names', '[]'::jsonb, 'action', p_action);
    END IF;

    SELECT u.full_name
    INTO v_blocked_teacher
    FROM public.users u
    WHERE u.id = ANY(v_valid_ids)
      AND EXISTS (SELECT 1 FROM public.missions m WHERE m.created_by = u.id)
    LIMIT 1;

    IF v_blocked_teacher IS NOT NULL THEN
      RAISE EXCEPTION 'HAS_MISSIONS:%', v_blocked_teacher;
    END IF;

    UPDATE public.teacher_classes
    SET created_by = NULL
    WHERE created_by = ANY(v_valid_ids);

    DELETE FROM public.users
    WHERE id = ANY(v_valid_ids);
  END IF;

  RETURN jsonb_build_object(
    'count', COALESCE(cardinality(v_valid_ids), 0),
    'affected_ids', to_jsonb(COALESCE(v_valid_ids, ARRAY[]::uuid[])),
    'affected_names', to_jsonb(COALESCE(v_affected_names, ARRAY[]::text[])),
    'action', p_action
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_pet_with_evolutions(
  p_pet_id uuid,
  p_code text,
  p_name text,
  p_element text,
  p_price_coins integer,
  p_evolution_stages smallint,
  p_is_active boolean,
  p_sort_order integer,
  p_evolutions jsonb,
  p_actor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_pet RECORD;
  v_pet_id uuid;
  v_evolutions jsonb;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  IF p_pet_id IS NULL THEN
    INSERT INTO public.pets (
      code, name, element, price_coins, evolution_stages, is_active, sort_order, created_by, updated_by
    )
    VALUES (
      p_code, p_name, COALESCE(p_element, 'water'), p_price_coins, p_evolution_stages, COALESCE(p_is_active, true), COALESCE(p_sort_order, 100), p_actor_id, p_actor_id
    )
    RETURNING * INTO v_pet;
    v_pet_id := v_pet.id;
  ELSE
    SELECT *
    INTO v_pet
    FROM public.pets
    WHERE id = p_pet_id AND is_deleted = false
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'PET_NOT_FOUND';
    END IF;

    IF p_evolution_stages IS NOT NULL
       AND p_evolution_stages < v_pet.evolution_stages
       AND (
         v_pet.owners_count > 0
         OR EXISTS (SELECT 1 FROM public.student_pets sp WHERE sp.pet_id = p_pet_id)
       ) THEN
      RAISE EXCEPTION 'CANNOT_REDUCE_EVOLUTION_STAGES';
    END IF;

    UPDATE public.pets
    SET
      name = COALESCE(p_name, name),
      element = COALESCE(p_element, element),
      price_coins = COALESCE(p_price_coins, price_coins),
      evolution_stages = COALESCE(p_evolution_stages, evolution_stages),
      is_active = COALESCE(p_is_active, is_active),
      updated_by = p_actor_id,
      updated_at = v_now
    WHERE id = p_pet_id
    RETURNING * INTO v_pet;
    v_pet_id := v_pet.id;
  END IF;

  IF p_evolutions IS NOT NULL AND jsonb_typeof(p_evolutions) = 'array' AND jsonb_array_length(p_evolutions) > 0 THEN
    DELETE FROM public.pet_evolutions WHERE pet_id = v_pet_id;

    INSERT INTO public.pet_evolutions (pet_id, stage, name, sprite_id)
    SELECT
      v_pet_id,
      (e->>'stage')::smallint,
      trim(e->>'name'),
      (e->>'spriteId')::integer
    FROM jsonb_array_elements(p_evolutions) AS e;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'stage', pe.stage,
        'name', pe.name,
        'spriteId', pe.sprite_id
      ) ORDER BY pe.stage
    ),
    '[]'::jsonb
  )
  INTO v_evolutions
  FROM public.pet_evolutions pe
  WHERE pe.pet_id = v_pet_id;

  RETURN jsonb_build_object(
    'id', v_pet.id,
    'spriteId', COALESCE((v_evolutions->0->>'spriteId')::integer, 25),
    'name', v_pet.name,
    'element', v_pet.element,
    'priceCoins', v_pet.price_coins,
    'evolutionStages', v_pet.evolution_stages,
    'evolutions', v_evolutions,
    'isActive', v_pet.is_active,
    'ownersCount', v_pet.owners_count
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.safe_delete_pet(
  p_pet_id uuid,
  p_actor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_pet RECORD;
  v_has_usage boolean;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  SELECT id, name, is_deleted
  INTO v_pet
  FROM public.pets
  WHERE id = p_pet_id
  FOR UPDATE;

  IF NOT FOUND OR v_pet.is_deleted = true THEN
    RAISE EXCEPTION 'PET_NOT_FOUND';
  END IF;

  SELECT (
    EXISTS (SELECT 1 FROM public.student_pets WHERE pet_id = p_pet_id)
    OR EXISTS (SELECT 1 FROM public.pet_shop_orders WHERE pet_id = p_pet_id)
  ) INTO v_has_usage;

  IF v_has_usage THEN
    UPDATE public.pets
    SET is_deleted = true,
        is_active = false,
        deleted_at = v_now,
        deleted_by = p_actor_id,
        updated_at = v_now,
        updated_by = p_actor_id
    WHERE id = p_pet_id;

    RETURN jsonb_build_object(
      'id', v_pet.id,
      'name', v_pet.name,
      'mode', 'SOFT_DELETED'
    );
  ELSE
    DELETE FROM public.pets
    WHERE id = p_pet_id;

    RETURN jsonb_build_object(
      'id', v_pet.id,
      'name', v_pet.name,
      'mode', 'HARD_DELETED'
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.safe_delete_pet_food(
  p_food_id uuid,
  p_actor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_food RECORD;
  v_has_usage boolean;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  SELECT id, name, is_deleted
  INTO v_food
  FROM public.pet_foods
  WHERE id = p_food_id
  FOR UPDATE;

  IF NOT FOUND OR v_food.is_deleted = true THEN
    RAISE EXCEPTION 'FOOD_NOT_FOUND';
  END IF;

  SELECT (
    EXISTS (SELECT 1 FROM public.student_pet_foods WHERE food_id = p_food_id)
    OR EXISTS (SELECT 1 FROM public.pet_shop_orders WHERE food_id = p_food_id)
  ) INTO v_has_usage;

  IF v_has_usage THEN
    UPDATE public.pet_foods
    SET is_deleted = true,
        is_active = false,
        deleted_at = v_now,
        deleted_by = p_actor_id,
        updated_at = v_now,
        updated_by = p_actor_id
    WHERE id = p_food_id;

    RETURN jsonb_build_object(
      'id', v_food.id,
      'name', v_food.name,
      'mode', 'SOFT_DELETED'
    );
  ELSE
    DELETE FROM public.pet_foods
    WHERE id = p_food_id;

    RETURN jsonb_build_object(
      'id', v_food.id,
      'name', v_food.name,
      'mode', 'HARD_DELETED'
    );
  END IF;
END;
$$;
