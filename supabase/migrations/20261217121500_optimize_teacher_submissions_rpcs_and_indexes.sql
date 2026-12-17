-- ==============================================================================
-- Migration: Tối ưu toàn diện Phân hệ Duyệt Bài Tập (Teacher Submissions)
-- 1. Tối ưu RPC get_submission_missions_overview (bỏ correlated EXISTS/NOT EXISTS giảm buffer hits)
-- 2. Tạo RPC get_mission_submission_detail gom toàn bộ Level 2 thành 1 round-trip
-- 3. Tạo RPC toggle_ai_submission_error_dismiss gom 5 vòng DB của PATCH /errors/[errorId] thành 1 round-trip
-- 4. Cập nhật batch_approve_homework_submissions nhận tham số p_min_score (bỏ hardcode 8.0)
-- 5. Dọn 4 index thừa/trùng lặp (chạy trực tiếp bằng SQL Editor / supabase db push)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_submission_missions_overview(
  p_class_ids uuid[] DEFAULT NULL::uuid[],
  p_expired_window_days integer DEFAULT 7
)
RETURNS TABLE(
  id uuid,
  title character varying,
  description text,
  due_at timestamp with time zone,
  min_reward_coins integer,
  max_reward_coins integer,
  submission_type public.mission_submission_type,
  allow_late_submission boolean,
  grading_focus public.ai_error_type[],
  total_students integer,
  submitted_count integer,
  pending_count integer,
  approved_count integer,
  rejected_count integer,
  exempt_count integer,
  is_expired boolean
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  WITH scoped_missions AS (
    SELECT
      m.id,
      m.title,
      NULL::text AS description,
      m.due_at,
      m.min_reward_coins,
      m.max_reward_coins,
      m.submission_type,
      m.allow_late_submission,
      NULL::public.ai_error_type[] AS grading_focus,
      (m.due_at < CURRENT_TIMESTAMP) AS is_expired
    FROM public.missions m
    WHERE m.is_deleted = FALSE
      AND m.due_at >= (CURRENT_TIMESTAMP - make_interval(days => GREATEST(0, COALESCE(p_expired_window_days, 7))))
      AND (
        p_class_ids IS NULL
        OR EXISTS (
          SELECT 1
          FROM public.mission_classes mc
          WHERE mc.mission_id = m.id
            AND mc.class_id = ANY(p_class_ids)
        )
      )
  ),
  scoped_student_missions AS (
    SELECT
      sm.mission_id,
      sm.student_id,
      sm.status
    FROM public.student_missions sm
    INNER JOIN scoped_missions m ON m.id = sm.mission_id
    INNER JOIN public.users u ON u.id = sm.student_id AND u.is_deleted = FALSE
    WHERE p_class_ids IS NULL OR sm.class_id = ANY(p_class_ids)
  ),
  roster_stats AS (
    SELECT
      mission_id,
      COUNT(*) FILTER (WHERE status <> 'exempt')::integer AS active_student_count,
      COUNT(*) FILTER (WHERE status = 'exempt')::integer AS exempt_count
    FROM scoped_student_missions
    GROUP BY mission_id
  ),
  latest_submissions AS (
    SELECT DISTINCT ON (hs.mission_id, hs.student_id)
      hs.mission_id,
      hs.student_id,
      hs.approval_status
    FROM public.homework_submissions hs
    INNER JOIN scoped_missions m ON m.id = hs.mission_id
    LEFT JOIN scoped_student_missions ssm
      ON ssm.mission_id = hs.mission_id
     AND ssm.student_id = hs.student_id
    WHERE hs.approval_status <> 'cancelled'
      AND (
        (ssm.student_id IS NOT NULL AND ssm.status <> 'exempt')
        OR (p_class_ids IS NULL AND ssm.student_id IS NULL)
      )
    ORDER BY hs.mission_id, hs.student_id, hs.attempt_number DESC, hs.created_at DESC
  ),
  submission_stats AS (
    SELECT
      mission_id,
      COUNT(*)::integer AS submitted_count,
      COUNT(*) FILTER (WHERE approval_status = 'pending_approval')::integer AS pending_count,
      COUNT(*) FILTER (WHERE approval_status = 'approved')::integer AS approved_count,
      COUNT(*) FILTER (WHERE approval_status = 'rejected')::integer AS rejected_count
    FROM latest_submissions
    GROUP BY mission_id
  )
  SELECT
    m.id,
    m.title,
    m.description,
    m.due_at,
    m.min_reward_coins,
    m.max_reward_coins,
    m.submission_type,
    m.allow_late_submission,
    m.grading_focus,
    GREATEST(COALESCE(rs.active_student_count, 0), COALESCE(ss.submitted_count, 0))::integer AS total_students,
    COALESCE(ss.submitted_count, 0)::integer AS submitted_count,
    COALESCE(ss.pending_count, 0)::integer AS pending_count,
    COALESCE(ss.approved_count, 0)::integer AS approved_count,
    COALESCE(ss.rejected_count, 0)::integer AS rejected_count,
    COALESCE(rs.exempt_count, 0)::integer AS exempt_count,
    m.is_expired
  FROM scoped_missions m
  LEFT JOIN roster_stats rs ON rs.mission_id = m.id
  LEFT JOIN submission_stats ss ON ss.mission_id = m.id
  ORDER BY
    m.is_expired ASC,
    (CASE WHEN NOT m.is_expired AND COALESCE(ss.pending_count, 0) > 0 THEN 0 ELSE 1 END) ASC,
    (CASE WHEN NOT m.is_expired THEN EXTRACT(EPOCH FROM m.due_at) ELSE -EXTRACT(EPOCH FROM m.due_at) END) ASC;
$$;

CREATE OR REPLACE FUNCTION public.get_mission_submission_detail(
  p_mission_id uuid,
  p_class_ids uuid[] DEFAULT NULL::uuid[],
  p_is_teacher boolean DEFAULT FALSE
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_mission RECORD;
  v_has_access boolean := TRUE;
  v_result jsonb;
BEGIN
  SELECT
    m.id,
    m.title,
    m.description,
    m.due_at,
    m.min_reward_coins,
    m.max_reward_coins,
    m.submission_type,
    m.is_deleted
  INTO v_mission
  FROM public.missions m
  WHERE m.id = p_mission_id;

  IF NOT FOUND OR v_mission.is_deleted = TRUE THEN
    RETURN NULL;
  END IF;

  IF p_is_teacher AND p_class_ids IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.mission_classes mc
      WHERE mc.mission_id = p_mission_id
        AND mc.class_id = ANY(p_class_ids)
    ) INTO v_has_access;

    IF NOT v_has_access THEN
      RETURN NULL;
    END IF;
  END IF;

  WITH valid_students AS (
    SELECT
      sm.student_id,
      u.full_name,
      u.avatar_url,
      u.phone_zalo
    FROM public.student_missions sm
    INNER JOIN public.users u
      ON u.id = sm.student_id
     AND u.is_deleted = FALSE
    WHERE sm.mission_id = p_mission_id
      AND sm.status <> 'exempt'::public.student_mission_status
      AND (p_class_ids IS NULL OR sm.class_id = ANY(p_class_ids))
  ),
  has_valid_students AS (
    SELECT EXISTS (SELECT 1 FROM valid_students) AS flag
  ),
  latest_subs AS (
    SELECT DISTINCT ON (hs.student_id)
      hs.id,
      hs.attempt_number,
      hs.mission_id,
      hs.student_id,
      hs.submission_type,
      hs.is_late,
      hs.proof_image_urls,
      hs.readable,
      hs.unreadable_reason,
      hs.ai_raw_response,
      hs.ai_score,
      hs.correct_count,
      hs.total_questions,
      hs.ai_suggested_coins,
      hs.final_coins,
      hs.final_score,
      hs.student_note,
      hs.teacher_feedback,
      hs.approval_status,
      hs.reviewed_by,
      hs.reviewed_at,
      hs.is_media_purged,
      hs.media_purged_at,
      hs.ai_grading_status,
      hs.ai_grading_error,
      hs.ai_graded_at,
      hs.created_at,
      u_st.full_name AS student_name,
      u_st.avatar_url AS student_avatar,
      u_st.phone_zalo AS student_phone,
      u_rev.full_name AS reviewer_name
    FROM public.homework_submissions hs
    INNER JOIN public.users u_st ON u_st.id = hs.student_id
    LEFT JOIN public.users u_rev ON u_rev.id = hs.reviewed_by
    LEFT JOIN valid_students vs ON vs.student_id = hs.student_id
    CROSS JOIN has_valid_students hvs
    WHERE hs.mission_id = p_mission_id
      AND hs.approval_status <> 'cancelled'::public.submission_approval_status
      AND (
        (hvs.flag = TRUE AND vs.student_id IS NOT NULL)
        OR (hvs.flag = FALSE AND p_class_ids IS NULL)
      )
    ORDER BY hs.student_id, hs.attempt_number DESC, hs.created_at DESC
  ),
  errors_by_sub AS (
    SELECT
      e.submission_id,
      COUNT(*) FILTER (WHERE e.is_dismissed = FALSE)::integer AS active_error_count,
      jsonb_agg(
        jsonb_build_object(
          'id', e.id,
          'submission_id', e.submission_id,
          'line_number', e.line_number,
          'student_text', e.student_text,
          'correction_text', e.correction_text,
          'error_type', e.error_type,
          'severity', e.severity,
          'explanation', e.explanation,
          'is_dismissed', e.is_dismissed
        )
        ORDER BY e.line_number ASC NULLS LAST, e.created_at ASC
      ) AS errors_json
    FROM public.ai_submission_errors e
    INNER JOIN latest_subs ls ON ls.id = e.submission_id
    GROUP BY e.submission_id
  ),
  ordered_subs AS (
    SELECT
      ls.*,
      COALESCE(eb.active_error_count, 0)::integer AS active_error_count,
      COALESCE(eb.errors_json, '[]'::jsonb) AS errors_json
    FROM latest_subs ls
    LEFT JOIN errors_by_sub eb ON eb.submission_id = ls.id
    ORDER BY ls.created_at DESC
  ),
  sub_counts AS (
    SELECT
      COUNT(*)::integer AS submitted_count,
      COUNT(*) FILTER (WHERE approval_status = 'pending_approval')::integer AS pending_count,
      COUNT(*) FILTER (WHERE approval_status = 'approved')::integer AS approved_count,
      COUNT(*) FILTER (WHERE approval_status = 'rejected')::integer AS rejected_count
    FROM ordered_subs
  ),
  roster_rows AS (
    SELECT
      'ros-' || p_mission_id::text || '-' || vs.student_id::text AS id,
      vs.student_id,
      vs.full_name AS student_name,
      vs.avatar_url AS student_avatar,
      vs.phone_zalo AS student_phone,
      os.id AS submission_id,
      COALESCE(os.attempt_number, 0)::integer AS attempt_number,
      (os.id IS NOT NULL) AS has_submitted,
      os.created_at AS submitted_at,
      COALESCE(os.is_late, FALSE) AS is_late,
      CASE
        WHEN os.id IS NULL THEN 0
        WHEN jsonb_typeof(os.proof_image_urls) = 'array' THEN jsonb_array_length(os.proof_image_urls)
        ELSE 0
      END::integer AS proof_image_count,
      os.correct_count,
      os.total_questions,
      COALESCE(os.active_error_count, 0)::integer AS error_count,
      os.ai_score,
      COALESCE(os.approval_status::text, 'unsubmitted') AS approval_status,
      os.ai_suggested_coins,
      os.final_coins,
      os.final_score,
      COALESCE(os.readable, FALSE) AS readable,
      os.teacher_feedback,
      os.reviewed_by,
      CASE
        WHEN os.reviewer_name IS NOT NULL THEN os.reviewer_name
        WHEN os.approval_status = 'approved'::public.submission_approval_status AND os.reviewed_by IS NULL THEN 'AI tự động duyệt'
        ELSE NULL
      END AS reviewed_by_name,
      os.reviewed_at,
      CASE os.approval_status::text
        WHEN 'pending_approval' THEN 0
        WHEN 'rejected' THEN 1
        WHEN 'approved' THEN 2
        ELSE 3
      END AS status_order
    FROM valid_students vs
    LEFT JOIN ordered_subs os ON os.student_id = vs.student_id
  )
  SELECT jsonb_build_object(
    'mission', jsonb_build_object(
      'id', v_mission.id,
      'title', v_mission.title,
      'description', v_mission.description,
      'due_at', v_mission.due_at,
      'min_reward_coins', v_mission.min_reward_coins,
      'max_reward_coins', v_mission.max_reward_coins,
      'submission_type', v_mission.submission_type,
      'total_students', GREATEST((SELECT COUNT(*)::integer FROM roster_rows), (SELECT submitted_count FROM sub_counts)),
      'submitted_count', (SELECT submitted_count FROM sub_counts),
      'pending_count', (SELECT pending_count FROM sub_counts),
      'approved_count', (SELECT approved_count FROM sub_counts),
      'rejected_count', (SELECT rejected_count FROM sub_counts),
      'is_expired', (v_mission.due_at < CURRENT_TIMESTAMP)
    ),
    'roster', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', r.id,
            'student_id', r.student_id,
            'student_name', r.student_name,
            'student_avatar', r.student_avatar,
            'student_phone', r.student_phone,
            'submission_id', r.submission_id,
            'attempt_number', r.attempt_number,
            'has_submitted', r.has_submitted,
            'submitted_at', r.submitted_at,
            'is_late', r.is_late,
            'proof_image_count', r.proof_image_count,
            'correct_count', r.correct_count,
            'total_questions', r.total_questions,
            'error_count', r.error_count,
            'ai_score', r.ai_score,
            'approval_status', r.approval_status,
            'ai_suggested_coins', r.ai_suggested_coins,
            'final_coins', r.final_coins,
            'final_score', r.final_score,
            'readable', r.readable,
            'teacher_feedback', r.teacher_feedback,
            'reviewed_by', r.reviewed_by,
            'reviewed_by_name', r.reviewed_by_name,
            'reviewed_at', r.reviewed_at
          )
          ORDER BY r.status_order ASC, r.student_name ASC
        )
        FROM roster_rows r
      ),
      '[]'::jsonb
    ),
    'submissions', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', s.id,
            'attempt_number', s.attempt_number,
            'mission_id', s.mission_id,
            'student_id', s.student_id,
            'submission_type', s.submission_type,
            'is_late', s.is_late,
            'proof_image_urls', s.proof_image_urls,
            'readable', s.readable,
            'unreadable_reason', s.unreadable_reason,
            'ai_raw_response', s.ai_raw_response,
            'ai_score', s.ai_score,
            'correct_count', s.correct_count,
            'total_questions', s.total_questions,
            'ai_suggested_coins', s.ai_suggested_coins,
            'final_coins', s.final_coins,
            'final_score', s.final_score,
            'student_note', s.student_note,
            'teacher_feedback', s.teacher_feedback,
            'approval_status', s.approval_status,
            'reviewed_by', s.reviewed_by,
            'reviewed_by_name', CASE
              WHEN s.reviewer_name IS NOT NULL THEN s.reviewer_name
              WHEN s.approval_status = 'approved'::public.submission_approval_status AND s.reviewed_by IS NULL THEN 'AI tự động duyệt'
              ELSE NULL
            END,
            'reviewed_at', s.reviewed_at,
            'is_media_purged', s.is_media_purged,
            'media_purged_at', s.media_purged_at,
            'ai_grading_status', s.ai_grading_status,
            'ai_grading_error', s.ai_grading_error,
            'ai_graded_at', s.ai_graded_at,
            'created_at', s.created_at,
            'student_name', s.student_name,
            'student_avatar', s.student_avatar,
            'student_phone', s.student_phone,
            'min_reward_coins', v_mission.min_reward_coins,
            'max_reward_coins', v_mission.max_reward_coins,
            'errors', s.errors_json
          )
          ORDER BY s.created_at DESC
        )
        FROM ordered_subs s
      ),
      '[]'::jsonb
    )
  )
  INTO v_result;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.toggle_ai_submission_error_dismiss(
  p_submission_id uuid,
  p_error_id uuid,
  p_is_dismissed boolean,
  p_actor_id uuid,
  p_major_penalty numeric DEFAULT 1,
  p_minor_penalty numeric DEFAULT 0.5
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_sub RECORD;
  v_total_penalty numeric := 0;
  v_clamped numeric;
  v_next_score numeric;
  v_next_coins integer;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  SELECT
    hs.id,
    hs.approval_status,
    hs.submission_type,
    hs.readable,
    hs.ai_score,
    hs.ai_suggested_coins,
    m.min_reward_coins,
    m.max_reward_coins
  INTO v_sub
  FROM public.homework_submissions hs
  INNER JOIN public.missions m ON m.id = hs.mission_id
  WHERE hs.id = p_submission_id
  FOR UPDATE OF hs;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SUBMISSION_NOT_FOUND';
  END IF;

  IF v_sub.approval_status <> 'pending_approval'::public.submission_approval_status THEN
    RAISE EXCEPTION 'SUBMISSION_NOT_PENDING';
  END IF;

  UPDATE public.ai_submission_errors
  SET
    is_dismissed = p_is_dismissed,
    dismissed_by = CASE WHEN p_is_dismissed THEN p_actor_id ELSE NULL END,
    dismissed_at = CASE WHEN p_is_dismissed THEN v_now ELSE NULL END
  WHERE id = p_error_id
    AND submission_id = p_submission_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ERROR_NOT_FOUND';
  END IF;

  v_next_score := v_sub.ai_score;
  v_next_coins := COALESCE(v_sub.ai_suggested_coins, 0);

  IF v_sub.readable = TRUE
     AND v_sub.submission_type = 'subjective_writing'::public.mission_submission_type THEN
    SELECT COALESCE(
      SUM(
        CASE
          WHEN e.severity = 'major'::public.ai_error_severity THEN GREATEST(0::numeric, COALESCE(p_major_penalty, 1::numeric))
          ELSE GREATEST(0::numeric, COALESCE(p_minor_penalty, 0.5::numeric))
        END
      ),
      0::numeric
    )
    INTO v_total_penalty
    FROM public.ai_submission_errors e
    WHERE e.submission_id = p_submission_id
      AND e.is_dismissed = FALSE;

    v_clamped := LEAST(10::numeric, GREATEST(0::numeric, 10::numeric - v_total_penalty));
    v_next_score := ROUND(v_clamped * 2::numeric) / 2::numeric;
    v_next_coins := ROUND(
      v_sub.min_reward_coins::numeric
      + ((v_sub.max_reward_coins - v_sub.min_reward_coins)::numeric * v_next_score) / 10::numeric
    )::integer;

    UPDATE public.homework_submissions
    SET
      ai_score = v_next_score,
      ai_suggested_coins = v_next_coins,
      updated_at = v_now
    WHERE id = p_submission_id;
  END IF;

  RETURN jsonb_build_object(
    'ai_score', v_next_score,
    'ai_suggested_coins', v_next_coins
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.batch_approve_homework_submissions(
  p_submission_ids uuid[],
  p_reviewer_id uuid,
  p_default_feedback text DEFAULT NULL::text,
  p_min_score numeric DEFAULT 8.0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_sub RECORD;
  v_feedback TEXT;
  v_result JSONB;
  v_approved_ids UUID[] := ARRAY[]::UUID[];
  v_total_coins INTEGER := 0;
  v_min_score NUMERIC := COALESCE(p_min_score, 8.0);
BEGIN
  IF p_submission_ids IS NULL OR array_length(p_submission_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'EMPTY_SUBMISSION_IDS';
  END IF;

  v_feedback := NULLIF(TRIM(COALESCE(p_default_feedback, '')), '');
  IF v_feedback IS NULL THEN
    v_feedback := 'Bài làm đạt chuẩn, cô duyệt thưởng xu theo đề xuất của AI! 🌟';
  END IF;

  FOR v_sub IN
    SELECT
      id,
      ai_suggested_coins,
      ai_score,
      teacher_feedback,
      correct_count,
      total_questions
    FROM public.homework_submissions
    WHERE id = ANY(p_submission_ids)
      AND approval_status = 'pending_approval'
      AND readable = TRUE
      AND ai_grading_status = 'completed'
      AND ai_score IS NOT NULL
      AND ai_score >= v_min_score
    ORDER BY created_at ASC
    FOR UPDATE
  LOOP
    v_result := public.approve_homework_submission(
      p_submission_id => v_sub.id,
      p_reviewer_id => p_reviewer_id,
      p_final_coins => COALESCE(v_sub.ai_suggested_coins, 0),
      p_final_score => v_sub.ai_score,
      p_teacher_feedback => COALESCE(NULLIF(TRIM(COALESCE(v_sub.teacher_feedback, '')), ''), v_feedback),
      p_correct_count => v_sub.correct_count,
      p_total_questions => v_sub.total_questions
    );

    v_approved_ids := array_append(v_approved_ids, v_sub.id);
    v_total_coins := v_total_coins + COALESCE(v_sub.ai_suggested_coins, 0);
  END LOOP;

  RETURN jsonb_build_object(
    'approved_count', COALESCE(array_length(v_approved_ids, 1), 0),
    'approved_ids', v_approved_ids,
    'total_coins_awarded', v_total_coins
  );
END;
$$;

-- Dọn 4 index thừa & overload 3-arg cũ (đã chạy trên Supabase):
DROP INDEX IF EXISTS public.idx_student_missions_lookup;
DROP INDEX IF EXISTS public.idx_submissions_mission;
DROP INDEX IF EXISTS public.idx_submissions_status;
DROP INDEX IF EXISTS public.idx_submissions_student;
DROP FUNCTION IF EXISTS public.batch_approve_homework_submissions(uuid[], uuid, text);
