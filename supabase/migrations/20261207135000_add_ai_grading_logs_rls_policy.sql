-- Bổ sung RLS policy cho bảng ai_grading_logs (đồng bộ với ai_submission_errors và ai_prompt_templates)
DROP POLICY IF EXISTS "ai_grading_logs_server_access" ON public.ai_grading_logs;
CREATE POLICY "ai_grading_logs_server_access"
  ON public.ai_grading_logs
  FOR ALL
  USING (true)
  WITH CHECK (true);
