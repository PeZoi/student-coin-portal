-- ==============================================================================
-- Migration: Thêm cột student_note (ghi chú tùy chọn của học sinh khi nộp bài)
-- ==============================================================================

ALTER TABLE public.homework_submissions
  ADD COLUMN IF NOT EXISTS student_note TEXT;

COMMENT ON COLUMN public.homework_submissions.student_note
  IS 'Ghi chú tùy chọn của học sinh gửi kèm bài làm cho giáo viên';
