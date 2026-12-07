-- Bảng lưu nhật ký chi tiết từng lượt gọi AI chấm bài (append-only, phục vụ Admin giám sát chi phí, prompt & độ ổn định)
CREATE TABLE IF NOT EXISTS public.ai_grading_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID REFERENCES public.homework_submissions(id) ON DELETE SET NULL,
  mission_id UUID REFERENCES public.missions(id) ON DELETE SET NULL,
  student_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  triggered_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  student_name_snapshot TEXT,
  mission_title_snapshot TEXT,
  trigger_source TEXT NOT NULL DEFAULT 'student_submit_after'
    CHECK (trigger_source IN ('student_submit_after', 'teacher_manual', 'teacher_batch', 'cron_retry')),
  submission_type public.mission_submission_type NOT NULL,
  status TEXT NOT NULL
    CHECK (status IN ('completed', 'unreadable', 'failed')),
  model_name TEXT NOT NULL,
  thinking_mode TEXT NOT NULL DEFAULT 'off',
  temperature NUMERIC(3,2),
  max_tokens INTEGER,
  prompt_template_id UUID REFERENCES public.ai_prompt_templates(id) ON DELETE SET NULL,
  template_name_snapshot TEXT,
  prompt_sent TEXT NOT NULL,
  image_count SMALLINT NOT NULL DEFAULT 0,
  proof_image_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  http_status INTEGER,
  attempt SMALLINT NOT NULL DEFAULT 1,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  total_tokens INTEGER,
  readable BOOLEAN,
  ai_score NUMERIC(4,2),
  correct_count INTEGER,
  total_questions INTEGER,
  errors_count SMALLINT NOT NULL DEFAULT 0,
  auto_approved BOOLEAN NOT NULL DEFAULT FALSE,
  error_message TEXT,
  raw_response_text TEXT,
  parsed_response JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_grading_logs_created_at
  ON public.ai_grading_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_grading_logs_status_created_at
  ON public.ai_grading_logs (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_grading_logs_trigger_created_at
  ON public.ai_grading_logs (trigger_source, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_grading_logs_submission_id
  ON public.ai_grading_logs (submission_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_submission_errors_dismissed
  ON public.ai_submission_errors (dismissed_at DESC NULLS LAST, created_at DESC)
  WHERE is_dismissed = TRUE;

ALTER TABLE public.ai_grading_logs ENABLE ROW LEVEL SECURITY;
