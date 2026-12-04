-- ==============================================================================
-- Migration: Thêm cột enable_ai_grading vào bảng missions
-- Mặc định TRUE (có dùng AI chấm nháp). Khi tắt (FALSE), giáo viên tự chấm tay.
-- ==============================================================================

ALTER TABLE public.missions
  ADD COLUMN IF NOT EXISTS enable_ai_grading BOOLEAN NOT NULL DEFAULT TRUE;

COMMENT ON COLUMN public.missions.enable_ai_grading
  IS 'Bật/tắt chế độ AI chấm nháp tự động cho bài tập này (true = AI chấm nháp, false = giáo viên tự chấm tay)';
