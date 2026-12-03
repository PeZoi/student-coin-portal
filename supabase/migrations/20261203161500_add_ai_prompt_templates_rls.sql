-- ==============================================================================
-- Migration: Bổ sung RLS Policy cho bảng ai_prompt_templates
-- Đồng bộ với cơ chế truy vấn từ Server (lib/supabase/db.ts) tương tự system_settings
-- ==============================================================================

CREATE POLICY "ai_prompt_templates_admin_all"
  ON public.ai_prompt_templates
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);
