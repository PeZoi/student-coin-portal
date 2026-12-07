-- Đồng bộ ai_grading_status = 'completed' cho các bài nộp cũ/seed đã có sẵn điểm AI (ai_score hoặc ai_raw_response)
UPDATE public.homework_submissions
SET
  ai_grading_status = 'completed',
  ai_graded_at = COALESCE(ai_graded_at, updated_at, created_at)
WHERE ai_grading_status = 'idle'
  AND (ai_score IS NOT NULL OR ai_raw_response IS NOT NULL);
