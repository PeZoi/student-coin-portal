-- Migration: Bổ sung chính sách RLS policy cho bảng monthly_leaderboard
-- Lý do: Bảng monthly_leaderboard đã bật RLS nhưng chưa có policy, khiến lệnh UPSERT snapshot bảng xếp hạng cuối tháng từ Cron/Backend bị lỗi 42501 RLS policy violation.

DROP POLICY IF EXISTS "allow_all_monthly_leaderboard" ON public.monthly_leaderboard;

CREATE POLICY "allow_all_monthly_leaderboard"
  ON public.monthly_leaderboard
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);

COMMENT ON POLICY "allow_all_monthly_leaderboard" ON public.monthly_leaderboard
  IS 'Cho phép Backend API và Cronjob đọc/lưu snapshot bảng xếp hạng tháng (phân quyền được kiểm soát ở tầng API & CRON_SECRET)';
