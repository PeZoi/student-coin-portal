-- Migration: Cập nhật View v_student_monthly_leaderboard đếm bài tập hoàn thành từ student_missions theo assigned_at
-- Đảm bảo tiêu chí thống kê số bài tập hoàn thành trong tháng tính theo thời điểm giao bài (assigned_at) với trạng thái 'approved'

-- 1. Index tối ưu truy vấn đếm bài tập hoàn thành theo student_id và assigned_at
CREATE INDEX IF NOT EXISTS idx_student_missions_approved_assigned
  ON public.student_missions (student_id, assigned_at)
  WHERE status = 'approved';

-- 2. Cập nhật view thống kê tháng v_student_monthly_leaderboard
CREATE OR REPLACE VIEW public.v_student_monthly_leaderboard
WITH (security_invoker = true) AS
WITH monthly_coins AS (
  SELECT
    ct.user_id AS student_id,
    EXTRACT(MONTH FROM timezone('Asia/Ho_Chi_Minh', ct.created_at))::int AS month,
    EXTRACT(YEAR FROM timezone('Asia/Ho_Chi_Minh', ct.created_at))::int AS year,
    COALESCE(SUM(ct.amount) FILTER (WHERE ct.tx_type = 'MISSION_REWARD'), 0)::int AS missions_coins,
    COALESCE(SUM(ct.amount) FILTER (WHERE ct.tx_type = 'WHEEL_PRIZE'), 0)::int AS wheel_coins,
    COALESCE(SUM(ct.amount) FILTER (WHERE ct.tx_type NOT IN ('MISSION_REWARD', 'WHEEL_PRIZE', 'EXCHANGE_REFUND')), 0)::int AS bonus_coins,
    COALESCE(SUM(ct.amount), 0)::int AS monthly_coins_earned,
    MAX(ct.created_at) FILTER (WHERE ct.tx_type NOT IN ('WHEEL_PRIZE', 'EXCHANGE_REFUND')) AS last_academic_coin_at
  FROM public.coin_transactions ct
  WHERE ct.amount > 0
    AND ct.tx_type <> 'EXCHANGE_REFUND'
  GROUP BY
    ct.user_id,
    EXTRACT(MONTH FROM timezone('Asia/Ho_Chi_Minh', ct.created_at))::int,
    EXTRACT(YEAR FROM timezone('Asia/Ho_Chi_Minh', ct.created_at))::int
),
monthly_missions AS (
  SELECT
    sm.student_id,
    EXTRACT(MONTH FROM timezone('Asia/Ho_Chi_Minh', sm.assigned_at))::int AS month,
    EXTRACT(YEAR FROM timezone('Asia/Ho_Chi_Minh', sm.assigned_at))::int AS year,
    COUNT(*)::int AS completed_missions_count
  FROM public.student_missions sm
  WHERE sm.status = 'approved'
  GROUP BY
    sm.student_id,
    EXTRACT(MONTH FROM timezone('Asia/Ho_Chi_Minh', sm.assigned_at))::int,
    EXTRACT(YEAR FROM timezone('Asia/Ho_Chi_Minh', sm.assigned_at))::int
),
combined_keys AS (
  SELECT student_id, month, year FROM monthly_coins
  UNION
  SELECT student_id, month, year FROM monthly_missions
)
SELECT
  u.id AS student_id,
  u.full_name AS student_name,
  u.avatar_url,
  u.class_id,
  COALESCE(c.class_name, '') AS class_name,
  ck.month,
  ck.year,
  COALESCE(mc.missions_coins, 0)::int AS missions_coins,
  COALESCE(mc.wheel_coins, 0)::int AS wheel_coins,
  COALESCE(mc.bonus_coins, 0)::int AS bonus_coins,
  COALESCE(mc.monthly_coins_earned, 0)::int AS monthly_coins_earned,
  COALESCE(mm.completed_missions_count, 0)::int AS completed_missions_count,
  mc.last_academic_coin_at
FROM combined_keys ck
INNER JOIN public.users u
  ON u.id = ck.student_id
  AND u.role = 'student'
  AND u.is_deleted = false
LEFT JOIN public.classes c
  ON c.id = u.class_id
  AND c.is_deleted = false
LEFT JOIN monthly_coins mc
  ON mc.student_id = ck.student_id
  AND mc.month = ck.month
  AND mc.year = ck.year
LEFT JOIN monthly_missions mm
  ON mm.student_id = ck.student_id
  AND mm.month = ck.month
  AND mm.year = ck.year;
