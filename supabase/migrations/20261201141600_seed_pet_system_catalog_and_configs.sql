-- ==============================================================================
-- MIGRATION 2: SEED PET SYSTEM CATALOG, LEVEL CONFIGS & BALANCED FOOD ECONOMY
-- - Idempotent: có thể chạy lại an toàn không trùng dữ liệu
-- - Cân bằng lại tỷ lệ EXP/Xu của Thực phẩm chống lạm phát tốc độ lên cấp
-- ==============================================================================

-- 1. Seed cấu hình mặc định trong system_settings
INSERT INTO public.system_settings (key, value, description, is_public)
VALUES (
  'pet_setting',
  '{"coin_to_exp_ratio": 0.5, "enable_starter_pet_gacha": true}'::jsonb,
  'Cấu hình tỷ lệ quy đổi Xu -> EXP thụ động cho thú cưng xuất trận và tính năng Gacha tặng thú cưng khởi đầu',
  true
)
ON CONFLICT (key) DO NOTHING;

-- 2. Seed cấu hình Level chung (Hệ 2 Level & Hệ 3 Level)
INSERT INTO public.pet_level_configs (evolution_stages, level, title, required_exp, required_coins, note)
VALUES
  (2, 1, 'Cấp 1', 0, 0, 'Mặc định khi nhận nuôi'),
  (2, 2, 'Cấp 2 (Max)', 1000, 750, 'Tiến hóa hoàn chỉnh'),
  (3, 1, 'Cấp 1', 0, 0, 'Mặc định khi nhận nuôi'),
  (3, 2, 'Cấp 2', 1000, 750, 'Tiến hóa bậc 1'),
  (3, 3, 'Cấp 3 (Max)', 3500, 2400, 'Tiến hóa tối thượng')
ON CONFLICT (evolution_stages, level) DO NOTHING;

-- 3. Seed 16 Thú cưng & 45 dạng tiến hóa
WITH inserted_pets AS (
  INSERT INTO public.pets (code, name, element, price_coins, evolution_stages, is_active, sort_order)
  VALUES
    ('pet-133', 'Eevee', 'normal', 280, 2, true, 1),
    ('pet-25', 'Pikachu', 'electric', 300, 2, true, 2),
    ('pet-152', 'Chikorita', 'grass', 320, 3, true, 3),
    ('pet-158', 'Totodile', 'water', 340, 3, true, 4),
    ('pet-1', 'Bulbasaur', 'grass', 350, 3, true, 5),
    ('pet-7', 'Squirtle', 'water', 360, 3, true, 6),
    ('pet-722', 'Rowlet', 'grass', 360, 3, true, 7),
    ('pet-258', 'Mudkip', 'water', 370, 3, true, 8),
    ('pet-155', 'Cyndaquil', 'fire', 380, 3, true, 9),
    ('pet-252', 'Treecko', 'grass', 390, 3, true, 10),
    ('pet-912', 'Quaxly', 'water', 390, 3, true, 11),
    ('pet-255', 'Torchic', 'fire', 400, 3, true, 12),
    ('pet-906', 'Sprigatito', 'grass', 410, 3, true, 13),
    ('pet-4', 'Charmander', 'fire', 420, 3, true, 14),
    ('pet-909', 'Fuecoco', 'fire', 430, 3, true, 15),
    ('pet-447', 'Riolu', 'fighting', 450, 2, true, 16)
  ON CONFLICT (code) DO NOTHING
  RETURNING id, code
),
all_pets AS (
  SELECT id, code FROM inserted_pets
  UNION
  SELECT id, code FROM public.pets
  WHERE code IN (
    'pet-1','pet-4','pet-7','pet-25','pet-133','pet-152','pet-155','pet-158',
    'pet-252','pet-255','pet-258','pet-447','pet-722','pet-906','pet-909','pet-912'
  )
)
INSERT INTO public.pet_evolutions (pet_id, stage, name, sprite_id)
SELECT p.id, v.stage, v.name, v.sprite_id
FROM all_pets p
JOIN (
  VALUES
    ('pet-1', 1, 'Bulbasaur', 1),
    ('pet-1', 2, 'Ivysaur', 2),
    ('pet-1', 3, 'Venusaur', 3),
    ('pet-4', 1, 'Charmander', 4),
    ('pet-4', 2, 'Charmeleon', 5),
    ('pet-4', 3, 'Charizard', 6),
    ('pet-7', 1, 'Squirtle', 7),
    ('pet-7', 2, 'Wartortle', 8),
    ('pet-7', 3, 'Blastoise', 9),
    ('pet-25', 1, 'Pikachu', 25),
    ('pet-25', 2, 'Raichu', 26),
    ('pet-133', 1, 'Eevee', 133),
    ('pet-133', 2, 'Vaporeon', 134),
    ('pet-152', 1, 'Chikorita', 152),
    ('pet-152', 2, 'Bayleef', 153),
    ('pet-152', 3, 'Meganium', 154),
    ('pet-155', 1, 'Cyndaquil', 155),
    ('pet-155', 2, 'Quilava', 156),
    ('pet-155', 3, 'Typhlosion', 157),
    ('pet-158', 1, 'Totodile', 158),
    ('pet-158', 2, 'Croconaw', 159),
    ('pet-158', 3, 'Feraligatr', 160),
    ('pet-252', 1, 'Treecko', 252),
    ('pet-252', 2, 'Grovyle', 253),
    ('pet-252', 3, 'Sceptile', 254),
    ('pet-255', 1, 'Torchic', 255),
    ('pet-255', 2, 'Combusken', 256),
    ('pet-255', 3, 'Blaziken', 257),
    ('pet-258', 1, 'Mudkip', 258),
    ('pet-258', 2, 'Marshtomp', 259),
    ('pet-258', 3, 'Swampert', 260),
    ('pet-447', 1, 'Riolu', 447),
    ('pet-447', 2, 'Lucario', 448),
    ('pet-722', 1, 'Rowlet', 722),
    ('pet-722', 2, 'Dartrix', 723),
    ('pet-722', 3, 'Decidueye', 724),
    ('pet-906', 1, 'Sprigatito', 906),
    ('pet-906', 2, 'Floragato', 907),
    ('pet-906', 3, 'Meowscarada', 908),
    ('pet-909', 1, 'Fuecoco', 909),
    ('pet-909', 2, 'Crocalor', 910),
    ('pet-909', 3, 'Skeledirge', 911),
    ('pet-912', 1, 'Quaxly', 912),
    ('pet-912', 2, 'Quaxwell', 913),
    ('pet-912', 3, 'Quaquaval', 914)
) AS v(code, stage, name, sprite_id) ON v.code = p.code
ON CONFLICT (pet_id, stage) DO NOTHING;

-- 4. Seed 11 Thực phẩm bổ sung (Đã cân bằng tỷ lệ EXP/Xu chống lạm phát)
INSERT INTO public.pet_foods (code, name, filename, size, exp_gain, price_coins, description, color_theme, is_active, sort_order)
VALUES
  ('food-oran-berry', 'Quả Mọng Oran', 'oran-berry.png', 'small', 30, 30, 'Quả mọng màu xanh mọng nước, vị ngọt thanh giúp thú cưng hồi phục năng lượng và vui vẻ.', 'sky', true, 1),
  ('food-fresh-water', 'Nước Suối Tinh Khiết', 'fresh-water.png', 'small', 42, 40, 'Nguồn nước suối khoáng tự nhiên mát lạnh, giúp giải khát và tăng cường sức đề kháng.', 'sky', true, 2),
  ('food-sweet-heart', 'Sô-cô-la Trái Tim', 'sweet-heart.png', 'small', 55, 50, 'Viên kẹo sô-cô-la ngọt ngào hình trái tim giúp gắn kết tình cảm với người nuôi.', 'rose', true, 3),
  ('food-sitrus-berry', 'Quả Vàng Sitrus', 'sitrus-berry.png', 'medium', 105, 90, 'Quả mọng vàng giàu vitamin, cung cấp lượng dinh dưỡng dồi dào cho thú cưng đang lớn.', 'amber', true, 4),
  ('food-soda-pop', 'Nước Giải Khát Soda', 'soda-pop.png', 'medium', 130, 110, 'Đồ uống sủi bọt mát lành sảng khoái, kích thích tinh thần học tập và tập luyện hăng say.', 'sky', true, 5),
  ('food-lava-cookie', 'Bánh Quy Dung Nham', 'lava-cookie.png', 'medium', 155, 130, 'Món bánh quy nướng giòn rụm từ vùng núi lửa, hương vị ấm áp béo ngậy.', 'amber', true, 6),
  ('food-casteliacone', 'Kem Ốc Quế Castelia', 'casteliacone.png', 'medium', 185, 150, 'Món kem ốc quế mát lạnh nổi tiếng xoa dịu mọi mệt mỏi và tăng cường thể lực.', 'emerald', true, 7),
  ('food-moomoo-milk', 'Sữa Tươi Moomoo', 'moomoo-milk.png', 'large', 310, 240, 'Sữa bò tươi thượng hạng nguyên chất cực kỳ giàu canxi giúp thú cưng lớn nhanh như thổi.', 'amber', true, 8),
  ('food-old-gateau', 'Bánh Gateau Hoàng Gia', 'old-gateau.png', 'large', 405, 300, 'Bánh kem cổ điển thơm lừng theo công thức bí truyền hoàng gia, đậm đặc tinh hoa dinh dưỡng.', 'purple', true, 9),
  ('food-honey', 'Mật Ong Rừng Thơm Ngọt', 'honey.png', 'large', 490, 350, 'Mật ong rừng vàng óng ngọt lịm từ ngàn hoa, bổ sung sinh lực tức thì cho thú cưng.', 'amber', true, 10),
  ('food-rare-candy', 'Kẹo Thần Kỳ', 'rare-candy.png', 'special', 975, 650, 'Viên kẹo ánh cầu vồng huyền thoại chứa nguồn ma thuật vô tận, giúp thú cưng thăng cấp vượt bậc!', 'purple', true, 11)
ON CONFLICT (code) DO NOTHING;
