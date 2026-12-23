-- Xóa các view và bảng không còn sử dụng trong schema public
-- Đã đối chiếu toàn bộ mã nguồn (879 files), toàn bộ RPC functions và FK references (0 phụ thuộc).

DROP VIEW IF EXISTS public.class_statistics;
DROP VIEW IF EXISTS public.v_student_monthly_leaderboard;
DROP TABLE IF EXISTS public.monthly_class_reports;
