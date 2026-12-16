-- Migration: Đồng bộ thực thi cấu hình hệ thống (Xóa daily_free_spins, siết cờ enable_starter_pet_gacha & p_allow_free_spin)

-- 1. Loại bỏ trường thừa `daily_free_spins` khỏi cấu hình `wheel_setting`
UPDATE public.system_settings
SET
  value = value - 'daily_free_spins',
  updated_at = CURRENT_TIMESTAMP
WHERE key = 'wheel_setting'
  AND value ? 'daily_free_spins';

-- 2. Siết kiểm tra cờ `enable_starter_pet_gacha` trực tiếp trong RPC `claim_starter_pet_gacha`
CREATE OR REPLACE FUNCTION public.claim_starter_pet_gacha(p_student_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user RECORD;
  v_pet RECORD;
  v_pet_setting jsonb;
  v_enable_starter_gacha boolean := true;
  v_student_pet_id uuid;
  v_has_active_pet boolean;
  v_should_activate boolean;
  v_evolutions jsonb;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  -- 0. Kiểm tra cấu hình cho phép Gacha thú cưng khởi đầu trong system_settings
  SELECT value
  INTO v_pet_setting
  FROM public.system_settings
  WHERE key = 'pet_setting';

  IF v_pet_setting IS NOT NULL AND (v_pet_setting ? 'enable_starter_pet_gacha') THEN
    v_enable_starter_gacha := COALESCE((v_pet_setting->>'enable_starter_pet_gacha')::boolean, true);
  END IF;

  IF v_enable_starter_gacha = false THEN
    RAISE EXCEPTION 'STARTER_PET_GACHA_DISABLED';
  END IF;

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

-- 3. Áp dụng thực tế tham số `p_allow_free_spin` trong RPC `execute_wheel_spin`
CREATE OR REPLACE FUNCTION public.execute_wheel_spin(
  p_student_id uuid,
  p_prize_id character varying,
  p_prize_label character varying,
  p_prize_short_label character varying,
  p_prize_type character varying,
  p_reward_coins integer,
  p_reward_free_spins integer,
  p_spin_cost integer,
  p_allow_free_spin boolean,
  p_fee_description text,
  p_prize_description text
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  v_current_coins INTEGER;
  v_total_earned INTEGER;
  v_free_spins INTEGER;
  v_unclaimed_gifts INTEGER;
  v_is_active BOOLEAN;
  v_is_deleted BOOLEAN;
  v_is_free_spin BOOLEAN;
  v_actual_spin_cost INTEGER;
  v_spins_after_fee INTEGER;
  v_coins_after_fee INTEGER;
  v_deduct_amount INTEGER;
  v_actual_reward_coins INTEGER := 0;
  v_actual_reward_spins INTEGER := 0;
  v_final_coins INTEGER;
  v_final_total_earned INTEGER;
  v_final_spins INTEGER;
  v_final_unclaimed_gifts INTEGER;
  v_spin_id UUID;
  v_created_at TIMESTAMPTZ;
BEGIN
  -- 1. Khóa dòng (Row-level Lock) chống Race Condition / Spam Click
  SELECT current_coins, total_earned_coins, free_spins, unclaimed_gifts, is_active, is_deleted
  INTO v_current_coins, v_total_earned, v_free_spins, v_unclaimed_gifts, v_is_active, v_is_deleted
  FROM public.users
  WHERE id = p_student_id
  FOR UPDATE;

  IF NOT FOUND OR v_is_deleted = true OR v_is_active = false THEN
    RAISE EXCEPTION 'STUDENT_NOT_ACTIVE';
  END IF;

  v_current_coins := COALESCE(v_current_coins, 0);
  v_total_earned := COALESCE(v_total_earned, 0);
  v_free_spins := COALESCE(v_free_spins, 0);
  v_unclaimed_gifts := COALESCE(v_unclaimed_gifts, 0);

  -- 2. Ưu tiên sử dụng lượt quay miễn phí nếu cấu hình cho phép và học sinh đang có (v_free_spins > 0)
  IF COALESCE(p_allow_free_spin, true) AND v_free_spins > 0 THEN
    v_is_free_spin := true;
    v_actual_spin_cost := 0;
    v_spins_after_fee := v_free_spins - 1;
    v_coins_after_fee := v_current_coins;
  ELSE
    v_is_free_spin := false;
    v_actual_spin_cost := GREATEST(0, COALESCE(p_spin_cost, 0));

    IF v_current_coins < v_actual_spin_cost THEN
      RAISE EXCEPTION 'INSUFFICIENT_COINS';
    END IF;

    v_spins_after_fee := v_free_spins;
    v_coins_after_fee := v_current_coins - v_actual_spin_cost;
  END IF;

  -- 3. Áp dụng phần thưởng hoặc hình phạt từ ô trúng
  v_final_unclaimed_gifts := v_unclaimed_gifts;

  IF p_prize_type = 'coin' AND COALESCE(p_reward_coins, 0) > 0 THEN
    v_actual_reward_coins := ABS(p_reward_coins);
    v_final_coins := v_coins_after_fee + v_actual_reward_coins;
    v_final_total_earned := v_total_earned + v_actual_reward_coins;
    v_final_spins := v_spins_after_fee;
  ELSIF p_prize_type = 'deduct_coin' AND COALESCE(p_reward_coins, 0) <> 0 THEN
    v_deduct_amount := LEAST(v_coins_after_fee, ABS(p_reward_coins));
    v_actual_reward_coins := -v_deduct_amount;
    v_final_coins := v_coins_after_fee - v_deduct_amount;
    v_final_total_earned := v_total_earned;
    v_final_spins := v_spins_after_fee;
  ELSIF p_prize_type = 'free_spin' AND COALESCE(p_reward_free_spins, 0) > 0 THEN
    v_actual_reward_spins := GREATEST(1, p_reward_free_spins);
    v_final_coins := v_coins_after_fee;
    v_final_total_earned := v_total_earned;
    v_final_spins := v_spins_after_fee + v_actual_reward_spins;
  ELSIF p_prize_type = 'gift' THEN
    v_final_coins := v_coins_after_fee;
    v_final_total_earned := v_total_earned;
    v_final_spins := v_spins_after_fee;
    v_final_unclaimed_gifts := v_unclaimed_gifts + 1;
  ELSE
    v_final_coins := v_coins_after_fee;
    v_final_total_earned := v_total_earned;
    v_final_spins := v_spins_after_fee;
  END IF;

  -- 4. Ghi log lịch sử quay (Immutable Snapshot)
  INSERT INTO public.wheel_spins (
    student_id,
    prize_id,
    prize_label_snapshot,
    prize_short_label_snapshot,
    prize_type_snapshot,
    spin_cost,
    reward_coins,
    reward_free_spins,
    is_free_spin
  ) VALUES (
    p_student_id,
    p_prize_id,
    p_prize_label,
    p_prize_short_label,
    p_prize_type,
    v_actual_spin_cost,
    v_actual_reward_coins,
    v_actual_reward_spins,
    v_is_free_spin
  )
  RETURNING id, created_at INTO v_spin_id, v_created_at;

  -- 5. Cập nhật số dư xu, lượt quay và hộp quà chưa mở của học sinh
  UPDATE public.users
  SET
    current_coins = v_final_coins,
    total_earned_coins = v_final_total_earned,
    free_spins = v_final_spins,
    unclaimed_gifts = v_final_unclaimed_gifts,
    updated_at = CURRENT_TIMESTAMP
  WHERE id = p_student_id;

  -- 6. Ghi sổ cái coin_transactions cho phí quay (nếu mất xu)
  IF v_is_free_spin = false AND v_actual_spin_cost > 0 THEN
    INSERT INTO public.coin_transactions (
      user_id,
      tx_type,
      amount,
      balance_before,
      balance_after,
      reference_type,
      reference_id,
      description,
      created_by
    ) VALUES (
      p_student_id,
      'WHEEL_SPIN_FEE',
      -v_actual_spin_cost,
      v_current_coins,
      v_coins_after_fee,
      'wheel_spins',
      v_spin_id,
      p_fee_description,
      p_student_id
    );
  END IF;

  -- 7. Ghi sổ cái coin_transactions cho phần thưởng / phạt xu (nếu khác 0)
  IF v_actual_reward_coins <> 0 THEN
    INSERT INTO public.coin_transactions (
      user_id,
      tx_type,
      amount,
      balance_before,
      balance_after,
      reference_type,
      reference_id,
      description,
      created_by
    ) VALUES (
      p_student_id,
      'WHEEL_PRIZE',
      v_actual_reward_coins,
      v_coins_after_fee,
      v_final_coins,
      'wheel_spins',
      v_spin_id,
      p_prize_description,
      p_student_id
    );
  END IF;

  RETURN jsonb_build_object(
    'spin_id', v_spin_id,
    'created_at', v_created_at,
    'is_free_spin', v_is_free_spin,
    'spin_cost', v_actual_spin_cost,
    'actual_reward_coins', v_actual_reward_coins,
    'actual_reward_free_spins', v_actual_reward_spins,
    'current_coins', v_final_coins,
    'total_earned_coins', v_final_total_earned,
    'free_spins', v_final_spins,
    'unclaimed_gifts', v_final_unclaimed_gifts
  );
END;
$function$;
