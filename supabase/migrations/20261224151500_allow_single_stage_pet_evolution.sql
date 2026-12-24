ALTER TABLE public.pets
  DROP CONSTRAINT IF EXISTS pets_evolution_stages_check;

ALTER TABLE public.pets
  ADD CONSTRAINT pets_evolution_stages_check
  CHECK (evolution_stages IN (1, 2, 3));

ALTER TABLE public.pet_level_configs
  DROP CONSTRAINT IF EXISTS pet_level_configs_evolution_stages_check;

ALTER TABLE public.pet_level_configs
  ADD CONSTRAINT pet_level_configs_evolution_stages_check
  CHECK (evolution_stages IN (1, 2, 3));

INSERT INTO public.pet_level_configs (evolution_stages, level, title, required_exp, required_coins, note)
VALUES (1, 1, 'Cấp tối đa', 0, 0, 'Thú cưng 1 dạng gốc (không tiến hóa)')
ON CONFLICT (evolution_stages, level) DO NOTHING;
