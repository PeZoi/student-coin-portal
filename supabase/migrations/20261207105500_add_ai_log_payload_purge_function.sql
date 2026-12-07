-- Thêm cờ is_payload_purged và hàm dọn payload text nặng (>30 ngày) nhưng giữ nguyên 100% số liệu KPI
ALTER TABLE public.ai_grading_logs
  ADD COLUMN IF NOT EXISTS is_payload_purged BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_ai_grading_logs_unpurged_created_at
  ON public.ai_grading_logs (created_at ASC)
  WHERE is_payload_purged = FALSE;

CREATE OR REPLACE FUNCTION public.purge_expired_ai_grading_log_payloads(
  retention_days INTEGER DEFAULT 30
)
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  effective_days INTEGER;
  purged_count INTEGER;
BEGIN
  effective_days := GREATEST(1, COALESCE(retention_days, 30));

  UPDATE public.ai_grading_logs
  SET
    prompt_sent = '[Đã dọn nội dung chi tiết để tối ưu lưu trữ]',
    raw_response_text = NULL,
    parsed_response = NULL,
    is_payload_purged = TRUE
  WHERE is_payload_purged = FALSE
    AND created_at < (CURRENT_TIMESTAMP - (effective_days || ' days')::INTERVAL);

  GET DIAGNOSTICS purged_count = ROW_COUNT;
  RETURN purged_count;
END;
$$;
