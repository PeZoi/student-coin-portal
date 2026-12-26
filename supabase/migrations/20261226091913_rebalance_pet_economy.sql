-- ==============================================================================
-- REBALANCE PET ECONOMY (Phương án A: đồng giá pet 800 xu)
-- - Thu nhập chuẩn học sinh chăm chỉ: ~500 xu/tháng (chỉ tính bài tập + phát biểu)
-- - coin_to_exp_ratio: 0.5 -> 1.0
-- - Hệ 2 & Hệ 3 cùng Max ở 1.200 EXP (1 tháng chăm chỉ)
-- - Toàn bộ thú cưng đồng giá 800 xu (~1,6 tháng chăm chỉ)
-- - Thực phẩm cân bằng giá 20-400 xu, hiệu suất 1.00-1.45 EXP/xu
-- ==============================================================================

-- 1. Cập nhật tỷ lệ quy đổi Xu -> EXP thụ động trong system_settings
UPDATE public.system_settings
SET
  value = jsonb_set(COALESCE(value, '{}'::jsonb), '{coin_to_exp_ratio}', '1'::jsonb, true),
  updated_at = CURRENT_TIMESTAMP
WHERE key = 'pet_setting';

-- 2. Cập nhật cấu hình mốc Level (Hệ 2 & Hệ 3 cùng Max ở 1.200 EXP)
UPDATE public.pet_level_configs
SET
  required_exp = v.required_exp,
  required_coins = v.required_coins,
  updated_at = CURRENT_TIMESTAMP
FROM (
  VALUES
    (2::smallint, 1::smallint, 0,    0),
    (2::smallint, 2::smallint, 1200, 500),
    (3::smallint, 1::smallint, 0,    0),
    (3::smallint, 2::smallint, 400,  180),
    (3::smallint, 3::smallint, 1200, 500)
) AS v(evolution_stages, level, required_exp, required_coins)
WHERE public.pet_level_configs.evolution_stages = v.evolution_stages
  AND public.pet_level_configs.level = v.level;

-- 3. Cập nhật đồng giá toàn bộ thú cưng (Phương án A: 800 xu)
UPDATE public.pets
SET
  price_coins = 800,
  updated_at = CURRENT_TIMESTAMP
WHERE COALESCE(is_deleted, false) = false
  AND price_coins <> 800;

-- 4. Cập nhật giá & EXP thực phẩm bổ sung (hiệu suất 1.00 -> 1.45 EXP/xu)
UPDATE public.pet_foods
SET
  price_coins = v.price_coins,
  exp_gain = v.exp_gain,
  updated_at = CURRENT_TIMESTAMP
FROM (
  VALUES
    ('food-oran-berry',   20,  20),
    ('food-fresh-water',  30,  32),
    ('food-sweet-heart',  40,  44),
    ('food-sitrus-berry', 60,  69),
    ('food-soda-pop',     80,  96),
    ('food-lava-cookie',  100, 122),
    ('food-casteliacone', 120, 150),
    ('food-moomoo-milk',  180, 234),
    ('food-old-gateau',   240, 320),
    ('food-honey',        300, 414),
    ('food-rare-candy',   400, 580)
) AS v(code, price_coins, exp_gain)
WHERE public.pet_foods.code = v.code;
