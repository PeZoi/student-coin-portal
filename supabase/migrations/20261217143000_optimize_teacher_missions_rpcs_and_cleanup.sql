-- ==============================================================================
-- Migration: Tối ưu toàn diện Phân hệ Giao Bài Tập (Teacher Missions)
-- 1. Tạo RPC get_teacher_missions_list: gộp 4 truy vấn full-table thành 1 round-trip,
--    triệt tiêu trần 1.000 dòng PostgREST, lọc chuẩn bài cancelled, giữ nguyên
--    total_students và trả thêm exempt_count để đồng bộ thanh progress màu tím.
-- 2. Tạo RPC get_mission_student_progress: gộp 3-4 truy vấn Modal Tiến độ thành 1 round-trip,
--    rút gọn 9 cột thừa, lọc chuẩn cancelled và phạm vi lớp theo phân quyền.
-- 3. Nâng cấp restore_mission cập nhật updated_by & updated_at.
-- 4. Vá bảo mật SET search_path & lọc is_deleted/is_active cho 2 trigger phân bổ bài tập.
-- 5. Xóa index thừa idx_mission_classes_mission (trùng tiền tố mission_classes_pkey).
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_teacher_missions_list(
  p_class_ids uuid[] DEFAULT NULL::uuid[],
  p_include_deleted boolean DEFAULT FALSE,
  p_status text DEFAULT NULL::text,
  p_grace_days integer DEFAULT 7,
  p_search text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  WITH params AS (
    SELECT
      CURRENT_TIMESTAMP - make_interval(days => GREATEST(0, COALESCE(p_grace_days, 7))) AS grace_cutoff,
      NULLIF(TRIM(COALESCE(p_search, '')), '') AS search_term
  ),
  scoped_missions AS (
    SELECT
      m.id,
      m.title,
      COALESCE(m.description, '') AS description,
      m.submission_type,
      m.min_reward_coins,
      m.max_reward_coins,
      m.due_at,
      COALESCE(m.is_active, TRUE) AS is_active,
      m.is_deleted,
      COALESCE(m.created_at, CURRENT_TIMESTAMP) AS created_at,
      m.grading_focus,
      COALESCE(m.allow_late_submission, TRUE) AS allow_late_submission,
      COALESCE(m.enable_ai_grading, TRUE) AS enable_ai_grading,
      COALESCE(m.auto_approve_enabled, FALSE) AS auto_approve_enabled,
      CASE WHEN m.auto_approve_operator = 'gt' THEN 'gt' ELSE 'gte' END AS auto_approve_operator,
      COALESCE(m.auto_approve_min_score, 9.0)::numeric AS auto_approve_min_score,
      m.custom_ai_prompt,
      COALESCE(u.full_name, 'Giáo viên') AS creator_name
    FROM public.missions m
    CROSS JOIN params p
    LEFT JOIN public.users u ON u.id = m.created_by
    WHERE (
      CASE
        WHEN p_status = 'deleted' THEN p_include_deleted AND m.is_deleted = TRUE
        WHEN p_status = 'recent' THEN m.is_deleted = FALSE AND m.due_at >= p.grace_cutoff
        WHEN p_status = 'archived' THEN m.is_deleted = FALSE AND m.due_at < p.grace_cutoff
        WHEN NOT p_include_deleted THEN m.is_deleted = FALSE
        ELSE TRUE
      END
    )
      AND (
        p_class_ids IS NULL
        OR EXISTS (
          SELECT 1
          FROM public.mission_classes mc
          WHERE mc.mission_id = m.id
            AND mc.class_id = ANY(p_class_ids)
        )
      )
      AND (
        p.search_term IS NULL
        OR m.title ILIKE ('%' || p.search_term || '%')
      )
  ),
  mission_class_rows AS (
    SELECT
      mc.mission_id,
      c.id AS class_id,
      c.class_name
    FROM public.mission_classes mc
    INNER JOIN scoped_missions sm ON sm.id = mc.mission_id
    INNER JOIN public.classes c ON c.id = mc.class_id
  ),
  relevant_class_ids AS (
    SELECT DISTINCT class_id FROM mission_class_rows
  ),
  class_student_counts AS (
    SELECT
      u.class_id,
      COUNT(*)::integer AS student_count
    FROM public.users u
    INNER JOIN relevant_class_ids rci ON rci.class_id = u.class_id
    WHERE u.role = 'student'
      AND u.is_deleted = FALSE
    GROUP BY u.class_id
  ),
  mission_classes_agg AS (
    SELECT
      mcr.mission_id,
      ARRAY_AGG(mcr.class_id ORDER BY mcr.class_name) AS assigned_class_ids,
      JSONB_AGG(
        JSONB_BUILD_OBJECT(
          'id', mcr.class_id,
          'class_name', mcr.class_name,
          'student_count', COALESCE(csc.student_count, 0)
        )
        ORDER BY mcr.class_name
      ) AS assigned_classes,
      COALESCE(
        SUM(COALESCE(csc.student_count, 0)) FILTER (
          WHERE p_class_ids IS NULL OR mcr.class_id = ANY(p_class_ids)
        ),
        0
      )::integer AS fallback_student_count
    FROM mission_class_rows mcr
    LEFT JOIN class_student_counts csc ON csc.class_id = mcr.class_id
    GROUP BY mcr.mission_id
  ),
  scoped_student_missions AS (
    SELECT
      sm.mission_id,
      sm.student_id,
      sm.status,
      sm.is_late
    FROM public.student_missions sm
    INNER JOIN scoped_missions m ON m.id = sm.mission_id
    INNER JOIN public.users u ON u.id = sm.student_id AND u.is_deleted = FALSE
    WHERE p_class_ids IS NULL OR sm.class_id = ANY(p_class_ids)
  ),
  latest_submissions AS (
    SELECT DISTINCT ON (hs.mission_id, hs.student_id)
      hs.mission_id,
      hs.student_id,
      hs.approval_status,
      hs.is_late
    FROM public.homework_submissions hs
    INNER JOIN scoped_missions m ON m.id = hs.mission_id
    LEFT JOIN scoped_student_missions ssm
      ON ssm.mission_id = hs.mission_id
     AND ssm.student_id = hs.student_id
    WHERE hs.approval_status <> 'cancelled'
      AND (
        ssm.student_id IS NOT NULL
        OR p_class_ids IS NULL
      )
    ORDER BY hs.mission_id, hs.student_id, hs.attempt_number DESC, hs.created_at DESC
  ),
  approved_coins AS (
    SELECT
      hs.mission_id,
      COALESCE(SUM(COALESCE(hs.final_coins, 0)), 0)::integer AS total_coins_awarded
    FROM public.homework_submissions hs
    INNER JOIN scoped_missions m ON m.id = hs.mission_id
    LEFT JOIN scoped_student_missions ssm
      ON ssm.mission_id = hs.mission_id
     AND ssm.student_id = hs.student_id
    WHERE hs.approval_status = 'approved'
      AND (
        ssm.student_id IS NOT NULL
        OR p_class_ids IS NULL
      )
    GROUP BY hs.mission_id
  ),
  combined_submissions AS (
    SELECT
      ls.mission_id,
      ls.student_id,
      ls.approval_status::text AS effective_status,
      COALESCE(ls.is_late, FALSE) AS is_late
    FROM latest_submissions ls
    UNION ALL
    SELECT
      ssm.mission_id,
      ssm.student_id,
      CASE
        WHEN ssm.status = 'submitted' THEN 'pending_approval'
        WHEN ssm.status = 'approved' THEN 'approved'
        WHEN ssm.status = 'rejected' THEN 'rejected'
        ELSE 'pending_approval'
      END AS effective_status,
      COALESCE(ssm.is_late, FALSE) AS is_late
    FROM scoped_student_missions ssm
    LEFT JOIN latest_submissions ls
      ON ls.mission_id = ssm.mission_id
     AND ls.student_id = ssm.student_id
    WHERE ls.student_id IS NULL
      AND ssm.status IN ('submitted', 'approved', 'rejected')
  ),
  submission_stats AS (
    SELECT
      mission_id,
      COUNT(*)::integer AS submitted_count,
      COUNT(*) FILTER (WHERE effective_status = 'pending_approval')::integer AS pending_review_count,
      COUNT(*) FILTER (WHERE effective_status = 'approved')::integer AS approved_count,
      COUNT(*) FILTER (WHERE effective_status = 'rejected')::integer AS rejected_count,
      COUNT(*) FILTER (WHERE is_late)::integer AS late_count
    FROM combined_submissions
    GROUP BY mission_id
  ),
  roster_stats AS (
    SELECT
      ssm.mission_id,
      COUNT(*)::integer AS total_assigned_count,
      COUNT(*) FILTER (WHERE ssm.status = 'exempt' AND cs.student_id IS NULL)::integer AS exempt_count
    FROM scoped_student_missions ssm
    LEFT JOIN combined_submissions cs
      ON cs.mission_id = ssm.mission_id
     AND cs.student_id = ssm.student_id
    GROUP BY ssm.mission_id
  )
  SELECT COALESCE(
    JSONB_AGG(
      JSONB_BUILD_OBJECT(
        'id', m.id,
        'title', m.title,
        'description', m.description,
        'submission_type', m.submission_type,
        'min_reward_coins', m.min_reward_coins,
        'max_reward_coins', m.max_reward_coins,
        'due_at', m.due_at,
        'creator_name', m.creator_name,
        'is_active', m.is_active,
        'is_deleted', m.is_deleted,
        'created_at', m.created_at,
        'grading_focus', COALESCE(TO_JSONB(m.grading_focus), '["spelling","grammar"]'::jsonb),
        'allow_late_submission', m.allow_late_submission,
        'enable_ai_grading', m.enable_ai_grading,
        'auto_approve_enabled', m.auto_approve_enabled,
        'auto_approve_operator', m.auto_approve_operator,
        'auto_approve_min_score', m.auto_approve_min_score,
        'custom_ai_prompt', m.custom_ai_prompt,
        'assigned_class_ids', COALESCE(TO_JSONB(mca.assigned_class_ids), '[]'::jsonb),
        'assigned_classes', COALESCE(mca.assigned_classes, '[]'::jsonb),
        'total_students', CASE
          WHEN rs.total_assigned_count IS NOT NULL THEN
            GREATEST(
              rs.total_assigned_count,
              COALESCE(ss.submitted_count, 0) + COALESCE(rs.exempt_count, 0)
            )
          ELSE COALESCE(mca.fallback_student_count, 0)
        END,
        'submitted_count', COALESCE(ss.submitted_count, 0),
        'exempt_count', COALESCE(rs.exempt_count, 0),
        'pending_review_count', COALESCE(ss.pending_review_count, 0),
        'approved_count', COALESCE(ss.approved_count, 0),
        'rejected_count', COALESCE(ss.rejected_count, 0),
        'late_count', COALESCE(ss.late_count, 0),
        'total_coins_awarded', COALESCE(ac.total_coins_awarded, 0)
      )
      ORDER BY m.created_at DESC
    ),
    '[]'::jsonb
  )
  FROM scoped_missions m
  LEFT JOIN mission_classes_agg mca ON mca.mission_id = m.id
  LEFT JOIN roster_stats rs ON rs.mission_id = m.id
  LEFT JOIN submission_stats ss ON ss.mission_id = m.id
  LEFT JOIN approved_coins ac ON ac.mission_id = m.id;
$$;

CREATE OR REPLACE FUNCTION public.get_mission_student_progress(
  p_mission_id uuid,
  p_class_ids uuid[] DEFAULT NULL::uuid[]
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  WITH latest_submissions AS (
    SELECT DISTINCT ON (hs.student_id)
      hs.student_id,
      hs.is_late,
      hs.ai_score,
      hs.final_coins,
      hs.approval_status,
      hs.created_at
    FROM public.homework_submissions hs
    WHERE hs.mission_id = p_mission_id
      AND hs.approval_status <> 'cancelled'
    ORDER BY hs.student_id, hs.attempt_number DESC, hs.created_at DESC
  ),
  assigned_rows AS (
    SELECT
      u.id,
      u.full_name AS student_name,
      u.avatar_url AS student_avatar,
      u.phone_zalo AS student_phone,
      COALESCE(sm.class_id::text, '') AS class_id,
      COALESCE(c.class_name, 'Lớp học') AS class_name,
      sm.status AS sm_status,
      sm.is_late AS sm_is_late,
      sm.submitted_at AS sm_submitted_at,
      ls.student_id IS NOT NULL AS has_sub,
      ls.is_late AS sub_is_late,
      ls.ai_score,
      ls.final_coins,
      ls.approval_status AS sub_approval_status,
      ls.created_at AS sub_created_at
    FROM public.student_missions sm
    INNER JOIN public.users u
      ON u.id = sm.student_id
     AND u.is_deleted = FALSE
    LEFT JOIN public.classes c ON c.id = sm.class_id
    LEFT JOIN latest_submissions ls ON ls.student_id = sm.student_id
    WHERE sm.mission_id = p_mission_id
      AND (p_class_ids IS NULL OR sm.class_id = ANY(p_class_ids))
  ),
  has_assigned AS (
    SELECT EXISTS (SELECT 1 FROM assigned_rows) AS any_row
  ),
  fallback_rows AS (
    SELECT
      u.id,
      u.full_name AS student_name,
      u.avatar_url AS student_avatar,
      u.phone_zalo AS student_phone,
      COALESCE(u.class_id::text, '') AS class_id,
      COALESCE(c.class_name, 'Lớp học') AS class_name,
      'assigned'::public.student_mission_status AS sm_status,
      FALSE AS sm_is_late,
      NULL::timestamptz AS sm_submitted_at,
      ls.student_id IS NOT NULL AS has_sub,
      ls.is_late AS sub_is_late,
      ls.ai_score,
      ls.final_coins,
      ls.approval_status AS sub_approval_status,
      ls.created_at AS sub_created_at
    FROM public.mission_classes mc
    CROSS JOIN has_assigned ha
    INNER JOIN public.users u
      ON u.class_id = mc.class_id
     AND u.role = 'student'
     AND u.is_deleted = FALSE
    LEFT JOIN public.classes c ON c.id = u.class_id
    LEFT JOIN latest_submissions ls ON ls.student_id = u.id
    WHERE NOT ha.any_row
      AND mc.mission_id = p_mission_id
      AND (p_class_ids IS NULL OR mc.class_id = ANY(p_class_ids))
  ),
  unified AS (
    SELECT * FROM assigned_rows
    UNION ALL
    SELECT * FROM fallback_rows
  )
  SELECT COALESCE(
    JSONB_AGG(
      CASE
        WHEN u.sm_status IN ('submitted', 'approved', 'rejected') OR u.has_sub THEN
          JSONB_BUILD_OBJECT(
            'id', u.id,
            'student_name', u.student_name,
            'student_avatar', u.student_avatar,
            'student_phone', u.student_phone,
            'class_id', u.class_id,
            'class_name', u.class_name,
            'submission_status', 'submitted',
            'is_exempt', (u.sm_status = 'exempt'),
            'submitted_at', COALESCE(u.sm_submitted_at, u.sub_created_at),
            'is_late', COALESCE(u.sm_is_late, u.sub_is_late, FALSE),
            'approval_status', CASE
              WHEN u.sm_status = 'approved' OR u.sub_approval_status = 'approved' THEN 'approved'
              WHEN u.sm_status = 'rejected' OR u.sub_approval_status = 'rejected' THEN 'rejected'
              ELSE 'pending_approval'
            END,
            'ai_score', u.ai_score,
            'final_coins', u.final_coins
          )
        ELSE
          JSONB_BUILD_OBJECT(
            'id', u.id,
            'student_name', u.student_name,
            'student_avatar', u.student_avatar,
            'student_phone', u.student_phone,
            'class_id', u.class_id,
            'class_name', u.class_name,
            'submission_status', 'not_submitted',
            'is_exempt', (u.sm_status = 'exempt')
          )
      END
      ORDER BY u.student_name ASC
    ),
    '[]'::jsonb
  )
  FROM unified u;
$$;

CREATE OR REPLACE FUNCTION public.restore_mission(
  p_mission_id uuid,
  p_actor_id uuid DEFAULT NULL::uuid
)
RETURNS boolean
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.missions
  SET
    is_deleted = FALSE,
    is_active = TRUE,
    deleted_at = NULL,
    deleted_by = NULL,
    updated_by = COALESCE(p_actor_id, updated_by),
    updated_at = CURRENT_TIMESTAMP
  WHERE id = p_mission_id;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_assign_active_missions_to_new_student()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.role = 'student' AND NEW.class_id IS NOT NULL AND NEW.is_deleted = FALSE AND (
    TG_OP = 'INSERT'
    OR (TG_OP = 'UPDATE' AND (OLD.class_id IS NULL OR OLD.class_id <> NEW.class_id))
    OR (TG_OP = 'UPDATE' AND OLD.is_deleted = TRUE AND NEW.is_deleted = FALSE)
  ) THEN
    INSERT INTO public.student_missions (student_id, mission_id, class_id, status, is_late, assigned_at)
    SELECT
      NEW.id,
      mc.mission_id,
      NEW.class_id,
      'assigned',
      FALSE,
      CURRENT_TIMESTAMP
    FROM public.mission_classes mc
    INNER JOIN public.missions m ON m.id = mc.mission_id
    WHERE mc.class_id = NEW.class_id
      AND m.is_deleted = FALSE
      AND m.is_active = TRUE
      AND m.due_at > CURRENT_TIMESTAMP
    ON CONFLICT (student_id, mission_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_assign_mission_to_class_students()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.student_missions (student_id, mission_id, class_id, status, is_late, assigned_at)
  SELECT
    u.id,
    NEW.mission_id,
    NEW.class_id,
    'assigned',
    FALSE,
    CURRENT_TIMESTAMP
  FROM public.users u
  WHERE u.class_id = NEW.class_id
    AND u.role = 'student'
    AND u.is_deleted = FALSE
    AND u.is_active = TRUE
  ON CONFLICT (student_id, mission_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Xóa index trùng tiền tố trái mission_classes_pkey (mission_id, class_id) và overload restore_mission 1 tham số cũ
DROP INDEX IF EXISTS public.idx_mission_classes_mission;
DROP FUNCTION IF EXISTS public.restore_mission(uuid);
