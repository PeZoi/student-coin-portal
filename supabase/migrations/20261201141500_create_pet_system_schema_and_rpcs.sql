-- ==============================================================================
-- MIGRATION 1: PET SYSTEM SCHEMA, INDEXES, RLS, ACID RPCs & EXP TRIGGER
-- - Hệ thống Cửa hàng Thú cưng, Thực phẩm bổ sung, Túi đồ & Cơ chế 1 Pet ra trận
-- - Tối ưu KPI O(1) qua Counter Cache (owners_count, sales_count, total_revenue_coins)
-- - Hỗ trợ flag tiến hóa (last_seen_stage < current_stage) để hiện popup chúc mừng khi F5
-- - Hỗ trợ Gacha nhận thú cưng khởi đầu lần đầu đăng nhập/đăng ký
-- ==============================================================================

-- 1. Mở rộng các bảng hiện có
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS has_claimed_starter_pet boolean NOT NULL DEFAULT false;

-- Mở rộng CHECK constraint cho coin_transactions (thêm PET_PURCHASE, PET_FOOD_PURCHASE & pet_shop_orders)
ALTER TABLE public.coin_transactions
  DROP CONSTRAINT IF EXISTS coin_transactions_tx_type_check;

ALTER TABLE public.coin_transactions
  ADD CONSTRAINT coin_transactions_tx_type_check
  CHECK (
    (tx_type)::text = ANY (
      ARRAY[
        'MISSION_REWARD',
        'WHEEL_SPIN_FEE',
        'WHEEL_PRIZE',
        'EXCHANGE_HOLD',
        'EXCHANGE_REFUND',
        'EXCHANGE_FULFILLED',
        'TOP_RANK_BONUS',
        'TOP_PROGRESS_BONUS',
        'MANUAL_ADJUST',
        'SPEAKING_REWARD',
        'PET_PURCHASE',
        'PET_FOOD_PURCHASE'
      ]::text[]
    )
  );

ALTER TABLE public.coin_transactions
  DROP CONSTRAINT IF EXISTS coin_transactions_reference_type_check;

ALTER TABLE public.coin_transactions
  ADD CONSTRAINT coin_transactions_reference_type_check
  CHECK (
    (reference_type)::text = ANY (
      ARRAY[
        'homework_submissions',
        'wheel_spins',
        'monthly_exchange_requests',
        'monthly_leaderboard',
        'manual_adjust',
        'pet_shop_orders'
      ]::text[]
    )
  );

-- Mở rộng CHECK constraint cho notifications (thêm pet_evolved, pet_starter_gift)
ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_type_check
  CHECK (
    (type)::text = ANY (
      ARRAY[
        'homework_approved',
        'homework_rejected',
        'daily_review_reminder',
        'wheel_reward',
        'exchange_fulfilled',
        'exchange_rejected',
        'monthly_rank',
        'security_alert',
        'system_broadcast',
        'pet_evolved',
        'pet_starter_gift'
      ]::text[]
    )
  );

-- ==============================================================================
-- 2. TẠO 8 BẢNG CỐT LÕI CỦA HỆ THỐNG THÚ CƯNG
-- ==============================================================================

-- 2.1. Danh mục Thú cưng
CREATE TABLE IF NOT EXISTS public.pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  element text NOT NULL DEFAULT 'water'
    CHECK (element IN ('grass', 'fire', 'water', 'electric', 'normal', 'fighting')),
  price_coins integer NOT NULL CHECK (price_coins >= 0),
  evolution_stages smallint NOT NULL CHECK (evolution_stages IN (2, 3)),
  is_active boolean NOT NULL DEFAULT true,
  owners_count integer NOT NULL DEFAULT 0 CHECK (owners_count >= 0),
  total_revenue_coins bigint NOT NULL DEFAULT 0 CHECK (total_revenue_coins >= 0),
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pets_active_sort
  ON public.pets(is_active, sort_order, price_coins);

-- 2.2. Các bậc tiến hóa của từng Thú cưng
CREATE TABLE IF NOT EXISTS public.pet_evolutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  stage smallint NOT NULL CHECK (stage BETWEEN 1 AND 3),
  name text NOT NULL,
  sprite_id integer NOT NULL CHECK (sprite_id > 0),
  CONSTRAINT uq_pet_evolutions_pet_stage UNIQUE (pet_id, stage)
);

CREATE INDEX IF NOT EXISTS idx_pet_evolutions_pet_id
  ON public.pet_evolutions(pet_id);

-- 2.3. Danh mục Thực phẩm bổ sung
CREATE TABLE IF NOT EXISTS public.pet_foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  filename text NOT NULL,
  size text NOT NULL CHECK (size IN ('small', 'medium', 'large', 'special')),
  exp_gain integer NOT NULL CHECK (exp_gain > 0),
  price_coins integer NOT NULL CHECK (price_coins >= 0),
  description text NOT NULL DEFAULT '',
  color_theme text NOT NULL DEFAULT 'amber'
    CHECK (color_theme IN ('sky', 'amber', 'emerald', 'purple', 'rose')),
  is_active boolean NOT NULL DEFAULT true,
  sales_count integer NOT NULL DEFAULT 0 CHECK (sales_count >= 0),
  total_revenue_coins bigint NOT NULL DEFAULT 0 CHECK (total_revenue_coins >= 0),
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pet_foods_active_sort
  ON public.pet_foods(is_active, sort_order, price_coins);

-- 2.4. Cấu hình mốc Level chung (Hệ 2 Level & Hệ 3 Level)
CREATE TABLE IF NOT EXISTS public.pet_level_configs (
  evolution_stages smallint NOT NULL CHECK (evolution_stages IN (2, 3)),
  level smallint NOT NULL CHECK (level BETWEEN 1 AND 3),
  title text NOT NULL,
  required_exp integer NOT NULL CHECK (required_exp >= 0),
  required_coins integer NOT NULL DEFAULT 0 CHECK (required_coins >= 0),
  note text NOT NULL DEFAULT '',
  updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (evolution_stages, level),
  CHECK (level <= evolution_stages),
  CHECK (level > 1 OR required_exp = 0)
);

-- 2.5. Túi Thú cưng của học sinh
CREATE TABLE IF NOT EXISTS public.student_pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE RESTRICT,
  current_stage smallint NOT NULL DEFAULT 1 CHECK (current_stage BETWEEN 1 AND 3),
  last_seen_stage smallint NOT NULL DEFAULT 1 CHECK (last_seen_stage BETWEEN 1 AND 3),
  total_exp integer NOT NULL DEFAULT 0 CHECK (total_exp >= 0),
  is_active boolean NOT NULL DEFAULT false,
  acquired_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_student_pets_student_pet UNIQUE (student_id, pet_id)
);

CREATE INDEX IF NOT EXISTS idx_student_pets_student_id
  ON public.student_pets(student_id);

CREATE INDEX IF NOT EXISTS idx_student_pets_pet_id
  ON public.student_pets(pet_id);

-- Partial Unique Index: bảo chứng mỗi học sinh chỉ có tối đa 1 pet xuất trận
CREATE UNIQUE INDEX IF NOT EXISTS idx_student_pets_one_active_per_student
  ON public.student_pets(student_id)
  WHERE is_active = true;

-- Partial Index: tìm nhanh các pet vừa tiến hóa chưa được học sinh bấm xác nhận popup
CREATE INDEX IF NOT EXISTS idx_student_pets_unseen_evolution
  ON public.student_pets(student_id)
  WHERE current_stage > last_seen_stage;

-- 2.6. Túi Thực phẩm của học sinh
CREATE TABLE IF NOT EXISTS public.student_pet_foods (
  student_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  food_id uuid NOT NULL REFERENCES public.pet_foods(id) ON DELETE RESTRICT,
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, food_id)
);

CREATE INDEX IF NOT EXISTS idx_student_pet_foods_food_id
  ON public.student_pet_foods(food_id);

-- 2.7. Lịch sử mua hàng Cửa hàng Thú cưng
CREATE TABLE IF NOT EXISTS public.pet_shop_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('pet', 'food')),
  pet_id uuid REFERENCES public.pets(id) ON DELETE RESTRICT,
  food_id uuid REFERENCES public.pet_foods(id) ON DELETE RESTRICT,
  item_name_snapshot text NOT NULL,
  unit_price_coins integer NOT NULL CHECK (unit_price_coins >= 0),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  total_coins integer NOT NULL CHECK (total_coins >= 0),
  purchased_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (item_type = 'pet'  AND pet_id IS NOT NULL AND food_id IS NULL AND quantity = 1) OR
    (item_type = 'food' AND food_id IS NOT NULL AND pet_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_pet_shop_orders_student_time
  ON public.pet_shop_orders(student_id, purchased_at DESC);

CREATE INDEX IF NOT EXISTS idx_pet_shop_orders_purchased_at
  ON public.pet_shop_orders(purchased_at DESC);

CREATE INDEX IF NOT EXISTS idx_pet_shop_orders_type_time
  ON public.pet_shop_orders(item_type, purchased_at DESC);

CREATE INDEX IF NOT EXISTS idx_pet_shop_orders_pet_id
  ON public.pet_shop_orders(pet_id) WHERE pet_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pet_shop_orders_food_id
  ON public.pet_shop_orders(food_id) WHERE food_id IS NOT NULL;

-- 2.8. Sổ cái EXP của thú cưng
CREATE TABLE IF NOT EXISTS public.pet_exp_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  student_pet_id uuid NOT NULL REFERENCES public.student_pets(id) ON DELETE CASCADE,
  source_type text NOT NULL
    CHECK (source_type IN ('MISSION_REWARD', 'SPEAKING_REWARD', 'FOOD_FEED', 'ADMIN_ADJUST')),
  source_ref_id uuid,
  exp_amount integer NOT NULL CHECK (exp_amount <> 0),
  stage_before smallint NOT NULL,
  stage_after smallint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pet_exp_logs_student_pet
  ON public.pet_exp_logs(student_pet_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_pet_exp_logs_unique_coin_tx
  ON public.pet_exp_logs(source_type, source_ref_id)
  WHERE source_ref_id IS NOT NULL AND source_type IN ('MISSION_REWARD', 'SPEAKING_REWARD');

-- ==============================================================================
-- 3. BẬT RLS (Row-Level Security) ĐỒNG BỘ MÔ HÌNH DỰ ÁN
-- ==============================================================================

ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_evolutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_level_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_pet_foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_shop_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_exp_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'pets' AND policyname = 'allow_all_pets') THEN
    CREATE POLICY allow_all_pets ON public.pets FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'pet_evolutions' AND policyname = 'allow_all_pet_evolutions') THEN
    CREATE POLICY allow_all_pet_evolutions ON public.pet_evolutions FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'pet_foods' AND policyname = 'allow_all_pet_foods') THEN
    CREATE POLICY allow_all_pet_foods ON public.pet_foods FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'pet_level_configs' AND policyname = 'allow_all_pet_level_configs') THEN
    CREATE POLICY allow_all_pet_level_configs ON public.pet_level_configs FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'student_pets' AND policyname = 'allow_all_student_pets') THEN
    CREATE POLICY allow_all_student_pets ON public.student_pets FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'student_pet_foods' AND policyname = 'allow_all_student_pet_foods') THEN
    CREATE POLICY allow_all_student_pet_foods ON public.student_pet_foods FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'pet_shop_orders' AND policyname = 'allow_all_pet_shop_orders') THEN
    CREATE POLICY allow_all_pet_shop_orders ON public.pet_shop_orders FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'pet_exp_logs' AND policyname = 'allow_all_pet_exp_logs') THEN
    CREATE POLICY allow_all_pet_exp_logs ON public.pet_exp_logs FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;
END $$;

-- ==============================================================================
-- 4. HÀM HELPER & RPCs ACID TRANSACTIONS (Thứ tự Lock: users -> student_pets -> student_pet_foods)
-- ==============================================================================

-- 4.1. Tính cấp tiến hóa từ total_exp theo pet_level_configs (Giữ nguyên cấp - Không bao giờ tụt cấp)
CREATE OR REPLACE FUNCTION public.compute_pet_stage_for_exp(
  p_evolution_stages smallint,
  p_total_exp integer,
  p_current_stage smallint DEFAULT 1
)
RETURNS smallint
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT GREATEST(
    COALESCE(p_current_stage, 1::smallint),
    COALESCE(
      (
        SELECT MAX(plc.level)::smallint
        FROM public.pet_level_configs plc
        WHERE plc.evolution_stages = p_evolution_stages
          AND plc.required_exp <= GREATEST(0, COALESCE(p_total_exp, 0))
      ),
      1::smallint
    )
  )::smallint;
$function$;

-- 4.2. Gacha nhận 1 thú cưng khởi đầu ngẫu nhiên (Dùng khi bé mới đăng ký / mở hòm quà lần đầu)
CREATE OR REPLACE FUNCTION public.claim_starter_pet_gacha(
  p_student_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user RECORD;
  v_pet RECORD;
  v_student_pet_id uuid;
  v_has_active_pet boolean;
  v_should_activate boolean;
  v_evolutions jsonb;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  -- 1. Khóa dòng học sinh chống gọi gacha trùng
  SELECT id, full_name, role, has_claimed_starter_pet, is_deleted
  INTO v_user
  FROM public.users
  WHERE id = p_student_id
  FOR UPDATE;

  IF NOT FOUND OR v_user.is_deleted = true THEN
    RAISE EXCEPTION 'STUDENT_NOT_FOUND';
  END IF;

  IF v_user.has_claimed_starter_pet = true THEN
    RAISE EXCEPTION 'STARTER_PET_ALREADY_CLAIMED';
  END IF;

  -- 2. Chọn ngẫu nhiên 1 thú cưng đang mở bán (ưu tiên con bé chưa có)
  SELECT p.*
  INTO v_pet
  FROM public.pets p
  WHERE p.is_active = true
    AND NOT EXISTS (
      SELECT 1 FROM public.student_pets sp
      WHERE sp.student_id = p_student_id AND sp.pet_id = p.id
    )
  ORDER BY random()
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NO_ACTIVE_PET_AVAILABLE';
  END IF;

  -- Kiểm tra xem bé đã có pet nào đang xuất trận chưa
  SELECT EXISTS (
    SELECT 1 FROM public.student_pets
    WHERE student_id = p_student_id AND is_active = true
  ) INTO v_has_active_pet;

  v_should_activate := NOT v_has_active_pet;

  -- 3. Đánh dấu đã nhận quà khởi đầu
  UPDATE public.users
  SET has_claimed_starter_pet = true,
      updated_at = v_now
  WHERE id = p_student_id;

  -- 4. Thêm thú cưng vào túi đồ của học sinh
  INSERT INTO public.student_pets (
    student_id, pet_id, current_stage, last_seen_stage, total_exp, is_active, acquired_at, updated_at
  )
  VALUES (
    p_student_id, v_pet.id, 1, 1, 0, v_should_activate, v_now, v_now
  )
  RETURNING id INTO v_student_pet_id;

  -- 5. Tăng bộ đếm sở hữu (không cộng doanh thu vì là quà tặng)
  UPDATE public.pets
  SET owners_count = owners_count + 1,
      updated_at = v_now
  WHERE id = v_pet.id;

  -- 6. Tạo thông báo chào mừng
  INSERT INTO public.notifications (
    user_id, title, content, type, icon_type, reference_type, reference_id
  )
  VALUES (
    p_student_id,
    'Nhận thú cưng đồng hành đầu tiên!',
    format('Chúc mừng %s đã mở hộp quà chào mừng và nhận được %s làm bạn đồng hành!', v_user.full_name, v_pet.name),
    'pet_starter_gift',
    'gift',
    'pet_shop_orders',
    v_student_pet_id::text
  );

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'stage', pe.stage,
        'name', pe.name,
        'sprite_id', pe.sprite_id
      ) ORDER BY pe.stage
    ),
    '[]'::jsonb
  )
  INTO v_evolutions
  FROM public.pet_evolutions pe
  WHERE pe.pet_id = v_pet.id;

  RETURN jsonb_build_object(
    'student_pet_id', v_student_pet_id,
    'is_active', v_should_activate,
    'pet', jsonb_build_object(
      'id', v_pet.id,
      'code', v_pet.code,
      'name', v_pet.name,
      'element', v_pet.element,
      'evolution_stages', v_pet.evolution_stages,
      'evolutions', v_evolutions
    )
  );
END;
$function$;

-- 4.3. Mua Thú cưng trong Cửa hàng (ACID)
CREATE OR REPLACE FUNCTION public.buy_pet(
  p_student_id uuid,
  p_pet_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user RECORD;
  v_pet RECORD;
  v_has_active_pet boolean;
  v_should_activate boolean;
  v_new_coins integer;
  v_order_id uuid;
  v_student_pet_id uuid;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  -- 1. Lock user
  SELECT id, full_name, current_coins, is_active, is_deleted
  INTO v_user
  FROM public.users
  WHERE id = p_student_id
  FOR UPDATE;

  IF NOT FOUND OR v_user.is_deleted = true THEN
    RAISE EXCEPTION 'STUDENT_NOT_FOUND';
  END IF;

  IF v_user.is_active = false THEN
    RAISE EXCEPTION 'STUDENT_INACTIVE';
  END IF;

  -- 2. Kiểm tra thú cưng tồn tại & đang mở bán
  SELECT *
  INTO v_pet
  FROM public.pets
  WHERE id = p_pet_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PET_NOT_FOUND';
  END IF;

  IF v_pet.is_active = false THEN
    RAISE EXCEPTION 'PET_INACTIVE';
  END IF;

  -- 3. Kiểm tra đã sở hữu chưa
  IF EXISTS (
    SELECT 1 FROM public.student_pets
    WHERE student_id = p_student_id AND pet_id = p_pet_id
  ) THEN
    RAISE EXCEPTION 'PET_ALREADY_OWNED';
  END IF;

  -- 4. Kiểm tra đủ xu
  v_user.current_coins := COALESCE(v_user.current_coins, 0);
  IF v_user.current_coins < v_pet.price_coins THEN
    RAISE EXCEPTION 'INSUFFICIENT_COINS';
  END IF;

  v_new_coins := v_user.current_coins - v_pet.price_coins;

  SELECT EXISTS (
    SELECT 1 FROM public.student_pets
    WHERE student_id = p_student_id AND is_active = true
  ) INTO v_has_active_pet;

  v_should_activate := NOT v_has_active_pet;

  -- 5. Trừ xu học sinh
  IF v_pet.price_coins > 0 THEN
    UPDATE public.users
    SET current_coins = v_new_coins,
        updated_at = v_now
    WHERE id = p_student_id;
  END IF;

  -- 6. Ghi đơn hàng lịch sử (snapshot tên & giá)
  INSERT INTO public.pet_shop_orders (
    student_id, item_type, pet_id, food_id, item_name_snapshot, unit_price_coins, quantity, total_coins, purchased_at
  )
  VALUES (
    p_student_id, 'pet', v_pet.id, NULL, v_pet.name, v_pet.price_coins, 1, v_pet.price_coins, v_now
  )
  RETURNING id INTO v_order_id;

  -- 7. Ghi sổ cái xu nếu giá > 0
  IF v_pet.price_coins > 0 THEN
    INSERT INTO public.coin_transactions (
      user_id, amount, balance_before, balance_after, tx_type, reference_type, reference_id, description, created_by
    )
    VALUES (
      p_student_id,
      -v_pet.price_coins,
      v_user.current_coins,
      v_new_coins,
      'PET_PURCHASE',
      'pet_shop_orders',
      v_order_id::text,
      format('Mua thú cưng %s tại Cửa hàng thú cưng', v_pet.name),
      p_student_id
    );
  END IF;

  -- 8. Thêm vào túi đồ học sinh
  INSERT INTO public.student_pets (
    student_id, pet_id, current_stage, last_seen_stage, total_exp, is_active, acquired_at, updated_at
  )
  VALUES (
    p_student_id, v_pet.id, 1, 1, 0, v_should_activate, v_now, v_now
  )
  RETURNING id INTO v_student_pet_id;

  -- 9. Cập nhật Counter Cache trên bảng pets
  UPDATE public.pets
  SET owners_count = owners_count + 1,
      total_revenue_coins = total_revenue_coins + v_pet.price_coins,
      updated_at = v_now
  WHERE id = v_pet.id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'student_pet_id', v_student_pet_id,
    'pet_id', v_pet.id,
    'pet_name', v_pet.name,
    'is_active', v_should_activate,
    'price_coins', v_pet.price_coins,
    'current_coins', v_new_coins
  );
END;
$function$;

-- 4.4. Mua Thực phẩm bổ sung trong Cửa hàng (ACID)
CREATE OR REPLACE FUNCTION public.buy_pet_food(
  p_student_id uuid,
  p_food_id uuid,
  p_quantity integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user RECORD;
  v_food RECORD;
  v_total_coins integer;
  v_new_coins integer;
  v_order_id uuid;
  v_new_qty integer;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 OR p_quantity > 99 THEN
    RAISE EXCEPTION 'INVALID_QUANTITY';
  END IF;

  -- 1. Lock user
  SELECT id, current_coins, is_active, is_deleted
  INTO v_user
  FROM public.users
  WHERE id = p_student_id
  FOR UPDATE;

  IF NOT FOUND OR v_user.is_deleted = true THEN
    RAISE EXCEPTION 'STUDENT_NOT_FOUND';
  END IF;

  IF v_user.is_active = false THEN
    RAISE EXCEPTION 'STUDENT_INACTIVE';
  END IF;

  -- 2. Lock food
  SELECT *
  INTO v_food
  FROM public.pet_foods
  WHERE id = p_food_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FOOD_NOT_FOUND';
  END IF;

  IF v_food.is_active = false THEN
    RAISE EXCEPTION 'FOOD_INACTIVE';
  END IF;

  v_total_coins := v_food.price_coins * p_quantity;
  v_user.current_coins := COALESCE(v_user.current_coins, 0);

  IF v_user.current_coins < v_total_coins THEN
    RAISE EXCEPTION 'INSUFFICIENT_COINS';
  END IF;

  v_new_coins := v_user.current_coins - v_total_coins;

  -- 3. Trừ xu học sinh
  IF v_total_coins > 0 THEN
    UPDATE public.users
    SET current_coins = v_new_coins,
        updated_at = v_now
    WHERE id = p_student_id;
  END IF;

  -- 4. Ghi đơn hàng lịch sử
  INSERT INTO public.pet_shop_orders (
    student_id, item_type, pet_id, food_id, item_name_snapshot, unit_price_coins, quantity, total_coins, purchased_at
  )
  VALUES (
    p_student_id, 'food', NULL, v_food.id, v_food.name, v_food.price_coins, p_quantity, v_total_coins, v_now
  )
  RETURNING id INTO v_order_id;

  -- 5. Ghi sổ cái xu
  IF v_total_coins > 0 THEN
    INSERT INTO public.coin_transactions (
      user_id, amount, balance_before, balance_after, tx_type, reference_type, reference_id, description, created_by
    )
    VALUES (
      p_student_id,
      -v_total_coins,
      v_user.current_coins,
      v_new_coins,
      'PET_FOOD_PURCHASE',
      'pet_shop_orders',
      v_order_id::text,
      format('Mua %s x%s tại Cửa hàng thú cưng', v_food.name, p_quantity),
      p_student_id
    );
  END IF;

  -- 6. Cộng dồn vào túi thực phẩm
  INSERT INTO public.student_pet_foods (student_id, food_id, quantity, updated_at)
  VALUES (p_student_id, v_food.id, p_quantity, v_now)
  ON CONFLICT (student_id, food_id)
  DO UPDATE SET
    quantity = public.student_pet_foods.quantity + EXCLUDED.quantity,
    updated_at = v_now
  RETURNING quantity INTO v_new_qty;

  -- 7. Cập nhật Counter Cache trên bảng pet_foods
  UPDATE public.pet_foods
  SET sales_count = sales_count + p_quantity,
      total_revenue_coins = total_revenue_coins + v_total_coins,
      updated_at = v_now
  WHERE id = v_food.id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'food_id', v_food.id,
    'food_name', v_food.name,
    'quantity_bought', p_quantity,
    'bag_quantity', v_new_qty,
    'total_coins', v_total_coins,
    'current_coins', v_new_coins
  );
END;
$function$;

-- 4.5. Đổi Thú cưng Xuất trận (1 Transaction - Tắt cũ bật mới)
CREATE OR REPLACE FUNCTION public.deploy_student_pet(
  p_student_id uuid,
  p_pet_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_target RECORD;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  -- Lock tất cả pet của học sinh theo thứ tự ID để tránh deadlock
  PERFORM id
  FROM public.student_pets
  WHERE student_id = p_student_id
  ORDER BY id
  FOR UPDATE;

  SELECT sp.id, sp.pet_id, sp.is_active, p.name
  INTO v_target
  FROM public.student_pets sp
  JOIN public.pets p ON p.id = sp.pet_id
  WHERE sp.student_id = p_student_id
    AND sp.pet_id = p_pet_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'STUDENT_PET_NOT_FOUND';
  END IF;

  IF v_target.is_active = false THEN
    UPDATE public.student_pets
    SET is_active = false,
        updated_at = v_now
    WHERE student_id = p_student_id
      AND is_active = true;

    UPDATE public.student_pets
    SET is_active = true,
        updated_at = v_now
    WHERE id = v_target.id;
  END IF;

  RETURN jsonb_build_object(
    'student_pet_id', v_target.id,
    'pet_id', v_target.pet_id,
    'pet_name', v_target.name,
    'is_active', true
  );
END;
$function$;

-- 4.6. Cho Thú cưng ăn Thực phẩm bổ sung (ACID)
CREATE OR REPLACE FUNCTION public.feed_student_pet(
  p_student_id uuid,
  p_pet_id uuid,
  p_food_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_sp RECORD;
  v_food RECORD;
  v_bag_qty integer;
  v_new_total_exp integer;
  v_new_stage smallint;
  v_prev_name text;
  v_new_name text;
  v_is_max boolean;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  -- 1. Lock dòng thú cưng trong túi của học sinh
  SELECT sp.*, p.evolution_stages, p.name AS base_name
  INTO v_sp
  FROM public.student_pets sp
  JOIN public.pets p ON p.id = sp.pet_id
  WHERE sp.student_id = p_student_id
    AND sp.pet_id = p_pet_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'STUDENT_PET_NOT_FOUND';
  END IF;

  SELECT name INTO v_prev_name
  FROM public.pet_evolutions
  WHERE pet_id = p_pet_id AND stage = v_sp.current_stage;
  v_prev_name := COALESCE(v_prev_name, v_sp.base_name);

  IF v_sp.current_stage >= v_sp.evolution_stages THEN
    RAISE EXCEPTION 'PET_ALREADY_MAX_STAGE';
  END IF;

  -- 2. Lock tồn kho thực phẩm
  SELECT quantity
  INTO v_bag_qty
  FROM public.student_pet_foods
  WHERE student_id = p_student_id
    AND food_id = p_food_id
  FOR UPDATE;

  IF NOT FOUND OR COALESCE(v_bag_qty, 0) < 1 THEN
    RAISE EXCEPTION 'FOOD_OUT_OF_STOCK';
  END IF;

  SELECT * INTO v_food
  FROM public.pet_foods
  WHERE id = p_food_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FOOD_NOT_FOUND';
  END IF;

  -- 3. Trừ 1 món trong túi đồ
  UPDATE public.student_pet_foods
  SET quantity = quantity - 1,
      updated_at = v_now
  WHERE student_id = p_student_id
    AND food_id = p_food_id
  RETURNING quantity INTO v_bag_qty;

  -- 4. Cộng tổng EXP và tính lại cấp tiến hóa mới (không bao giờ tụt cấp)
  v_new_total_exp := v_sp.total_exp + v_food.exp_gain;
  v_new_stage := public.compute_pet_stage_for_exp(
    v_sp.evolution_stages,
    v_new_total_exp,
    v_sp.current_stage
  );
  v_is_max := v_new_stage >= v_sp.evolution_stages;

  -- Vì bé trực tiếp cho ăn trên UI nên đồng bộ luôn last_seen_stage = v_new_stage
  UPDATE public.student_pets
  SET total_exp = v_new_total_exp,
      current_stage = v_new_stage,
      last_seen_stage = v_new_stage,
      updated_at = v_now
  WHERE id = v_sp.id;

  SELECT name INTO v_new_name
  FROM public.pet_evolutions
  WHERE pet_id = p_pet_id AND stage = v_new_stage;
  v_new_name := COALESCE(v_new_name, v_sp.base_name);

  -- 5. Ghi sổ cái EXP
  INSERT INTO public.pet_exp_logs (
    student_id, student_pet_id, source_type, source_ref_id, exp_amount, stage_before, stage_after, created_at
  )
  VALUES (
    p_student_id, v_sp.id, 'FOOD_FEED', v_food.id, v_food.exp_gain, v_sp.current_stage, v_new_stage, v_now
  );

  RETURN jsonb_build_object(
    'student_pet_id', v_sp.id,
    'pet_id', p_pet_id,
    'food_id', p_food_id,
    'exp_gained', v_food.exp_gain,
    'total_exp', v_new_total_exp,
    'evolved', (v_new_stage > v_sp.current_stage),
    'previous_stage', v_sp.current_stage,
    'new_stage', v_new_stage,
    'previous_name', v_prev_name,
    'new_name', v_new_name,
    'is_max_stage', v_is_max,
    'remaining_food_qty', v_bag_qty
  );
END;
$function$;

-- 4.7. Xác nhận đã xem Popup chúc mừng tiến hóa (sau khi F5 / vào lại từ EXP bài tập/phát biểu)
CREATE OR REPLACE FUNCTION public.acknowledge_pet_evolution(
  p_student_id uuid,
  p_student_pet_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_updated_stage smallint;
BEGIN
  UPDATE public.student_pets
  SET last_seen_stage = current_stage,
      updated_at = CURRENT_TIMESTAMP
  WHERE id = p_student_pet_id
    AND student_id = p_student_id
    AND current_stage > last_seen_stage
  RETURNING current_stage INTO v_updated_stage;

  RETURN jsonb_build_object(
    'acknowledged', FOUND,
    'last_seen_stage', v_updated_stage
  );
END;
$function$;

-- 4.8. Lấy KPI Tổng quan Quản trị (Tối ưu O(1) từ Counter Cache trên bảng danh mục)
CREATE OR REPLACE FUNCTION public.get_pet_management_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH pet_agg AS (
    SELECT
      COUNT(*)::integer AS total_pets,
      COUNT(*) FILTER (WHERE is_active)::integer AS active_pets,
      COUNT(*) FILTER (WHERE evolution_stages = 2)::integer AS two_level_pets,
      COUNT(*) FILTER (WHERE evolution_stages = 3)::integer AS three_level_pets,
      COALESCE(ROUND(AVG(price_coins)), 0)::integer AS avg_pet_price,
      COALESCE(SUM(owners_count), 0)::bigint AS total_pet_purchases,
      COALESCE(SUM(total_revenue_coins), 0)::bigint AS total_pet_revenue_coins
    FROM public.pets
  ),
  food_agg AS (
    SELECT
      COUNT(*)::integer AS total_foods,
      COUNT(*) FILTER (WHERE is_active)::integer AS active_foods,
      COALESCE(ROUND(AVG(exp_gain)), 0)::integer AS avg_food_exp,
      COALESCE(SUM(sales_count), 0)::bigint AS total_food_purchases,
      COALESCE(SUM(total_revenue_coins), 0)::bigint AS total_food_revenue_coins
    FROM public.pet_foods
  )
  SELECT jsonb_build_object(
    'total_pets', pet_agg.total_pets,
    'active_pets', pet_agg.active_pets,
    'two_level_pets', pet_agg.two_level_pets,
    'three_level_pets', pet_agg.three_level_pets,
    'avg_pet_price', pet_agg.avg_pet_price,
    'total_pet_purchases', pet_agg.total_pet_purchases,
    'total_pet_revenue_coins', pet_agg.total_pet_revenue_coins,
    'total_foods', food_agg.total_foods,
    'active_foods', food_agg.active_foods,
    'avg_food_exp', food_agg.avg_food_exp,
    'total_food_purchases', food_agg.total_food_purchases,
    'total_food_revenue_coins', food_agg.total_food_revenue_coins
  )
  FROM pet_agg, food_agg;
$function$;

-- ==============================================================================
-- 5. TRIGGER TỰ ĐỘNG CỘNG EXP CHO PET ĐANG XUẤT TRẬN KHI NHẬN XU BÀI TẬP / PHÁT BIỂU
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.fn_grant_active_pet_exp_from_coin_tx()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_ratio numeric := 0.5;
  v_setting jsonb;
  v_exp_amount integer;
  v_sp RECORD;
  v_new_total_exp integer;
  v_new_stage smallint;
  v_old_name text;
  v_new_name text;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  -- Chỉ kích hoạt khi cộng xu dương từ Bài tập hoặc Phát biểu
  IF NEW.amount IS NULL OR NEW.amount <= 0 THEN
    RETURN NEW;
  END IF;

  IF NEW.tx_type NOT IN ('MISSION_REWARD', 'SPEAKING_REWARD') THEN
    RETURN NEW;
  END IF;

  -- Đọc tỷ lệ quy đổi Xu -> EXP từ system_settings (không hardcode)
  SELECT value INTO v_setting
  FROM public.system_settings
  WHERE key = 'pet_setting';

  IF v_setting IS NOT NULL AND (v_setting ? 'coin_to_exp_ratio') THEN
    v_ratio := GREATEST(0::numeric, COALESCE((v_setting->>'coin_to_exp_ratio')::numeric, 0.5));
  END IF;

  v_exp_amount := FLOOR(NEW.amount::numeric * v_ratio)::integer;
  IF v_exp_amount <= 0 THEN
    RETURN NEW;
  END IF;

  -- Tìm duy nhất thú cưng đang xuất trận của học sinh
  SELECT sp.*, p.evolution_stages, p.name AS base_name
  INTO v_sp
  FROM public.student_pets sp
  JOIN public.pets p ON p.id = sp.pet_id
  WHERE sp.student_id = NEW.user_id
    AND sp.is_active = true
  FOR UPDATE OF sp;

  -- Chưa có pet xuất trận hoặc đã đạt cấp tối đa -> bỏ qua nhẹ nhàng, không làm lỗi transaction gốc
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  IF v_sp.current_stage >= v_sp.evolution_stages THEN
    RETURN NEW;
  END IF;

  v_new_total_exp := v_sp.total_exp + v_exp_amount;
  v_new_stage := public.compute_pet_stage_for_exp(
    v_sp.evolution_stages,
    v_new_total_exp,
    v_sp.current_stage
  );

  -- Không cập nhật last_seen_stage để khi học sinh vào lại / F5 sẽ thấy Popup chúc mừng tiến hóa!
  UPDATE public.student_pets
  SET total_exp = v_new_total_exp,
      current_stage = v_new_stage,
      updated_at = v_now
  WHERE id = v_sp.id;

  -- Ghi log EXP (chống trùng theo source_type + coin_tx.id)
  INSERT INTO public.pet_exp_logs (
    student_id, student_pet_id, source_type, source_ref_id, exp_amount, stage_before, stage_after, created_at
  )
  VALUES (
    NEW.user_id, v_sp.id, NEW.tx_type, NEW.id, v_exp_amount, v_sp.current_stage, v_new_stage, v_now
  )
  ON CONFLICT DO NOTHING;

  -- Nếu thú cưng vừa tiến hóa -> ghi thông báo cho học sinh
  IF v_new_stage > v_sp.current_stage THEN
    SELECT name INTO v_old_name
    FROM public.pet_evolutions
    WHERE pet_id = v_sp.pet_id AND stage = v_sp.current_stage;

    SELECT name INTO v_new_name
    FROM public.pet_evolutions
    WHERE pet_id = v_sp.pet_id AND stage = v_new_stage;

    INSERT INTO public.notifications (
      user_id, title, content, type, icon_type, reference_type, reference_id
    )
    VALUES (
      NEW.user_id,
      format('%s đã tiến hóa lên Cấp %s!', COALESCE(v_old_name, v_sp.base_name), v_new_stage),
      format('Nhờ chăm chỉ tích lũy EXP, %s đã tiến hóa thành %s! Hãy vào Túi đồ để chúc mừng nhé.', COALESCE(v_old_name, v_sp.base_name), COALESCE(v_new_name, v_sp.base_name)),
      'pet_evolved',
      'sparkles',
      'pet_shop_orders',
      v_sp.id::text
    );
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_coin_tx_grant_active_pet_exp ON public.coin_transactions;

CREATE TRIGGER trg_coin_tx_grant_active_pet_exp
  AFTER INSERT ON public.coin_transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_grant_active_pet_exp_from_coin_tx();
