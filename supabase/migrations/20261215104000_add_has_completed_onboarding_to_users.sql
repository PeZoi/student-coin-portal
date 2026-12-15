-- Thêm cột lưu trạng thái hoàn thành hướng dẫn tân thủ cho học sinh
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS has_completed_onboarding BOOLEAN NOT NULL DEFAULT false;

-- Backfill cho tài khoản không phải học sinh và học sinh cũ đã nhận thú cưng
UPDATE public.users u
SET has_completed_onboarding = true
WHERE u.role <> 'student'
   OR u.has_claimed_starter_pet = true
   OR EXISTS (
     SELECT 1 FROM public.student_pets sp WHERE sp.student_id = u.id
   );

COMMENT ON COLUMN public.users.has_completed_onboarding IS
  'Đánh dấu học sinh đã hoàn thành hướng dẫn tân thủ lần đầu hay chưa (điều kiện mở khóa quà thú cưng khởi đầu).';
