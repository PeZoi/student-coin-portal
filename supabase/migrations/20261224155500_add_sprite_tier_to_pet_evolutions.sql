ALTER TABLE public.pet_evolutions
  ADD COLUMN IF NOT EXISTS sprite_tier smallint NOT NULL DEFAULT 0
  CHECK (sprite_tier BETWEEN 0 AND 5);

CREATE OR REPLACE FUNCTION public.upsert_pet_with_evolutions(
  p_pet_id uuid,
  p_code text,
  p_name text,
  p_element text,
  p_price_coins integer,
  p_evolution_stages smallint,
  p_is_active boolean,
  p_sort_order integer,
  p_evolutions jsonb,
  p_actor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  v_pet RECORD;
  v_pet_id uuid;
  v_evolutions jsonb;
  v_now timestamptz := CURRENT_TIMESTAMP;
BEGIN
  IF p_pet_id IS NULL THEN
    INSERT INTO public.pets (
      code, name, element, price_coins, evolution_stages, is_active, sort_order, created_by, updated_by
    )
    VALUES (
      p_code, p_name, COALESCE(p_element, 'water'), p_price_coins, p_evolution_stages, COALESCE(p_is_active, true), COALESCE(p_sort_order, 100), p_actor_id, p_actor_id
    )
    RETURNING * INTO v_pet;
    v_pet_id := v_pet.id;
  ELSE
    SELECT *
    INTO v_pet
    FROM public.pets
    WHERE id = p_pet_id AND is_deleted = false
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'PET_NOT_FOUND';
    END IF;

    IF p_evolution_stages IS NOT NULL
       AND p_evolution_stages < v_pet.evolution_stages
       AND (
         v_pet.owners_count > 0
         OR EXISTS (SELECT 1 FROM public.student_pets sp WHERE sp.pet_id = p_pet_id)
       ) THEN
      RAISE EXCEPTION 'CANNOT_REDUCE_EVOLUTION_STAGES';
    END IF;

    UPDATE public.pets
    SET
      name = COALESCE(p_name, name),
      element = COALESCE(p_element, element),
      price_coins = COALESCE(p_price_coins, price_coins),
      evolution_stages = COALESCE(p_evolution_stages, evolution_stages),
      is_active = COALESCE(p_is_active, is_active),
      updated_by = p_actor_id,
      updated_at = v_now
    WHERE id = p_pet_id
    RETURNING * INTO v_pet;
    v_pet_id := v_pet.id;
  END IF;

  IF p_evolutions IS NOT NULL AND jsonb_typeof(p_evolutions) = 'array' AND jsonb_array_length(p_evolutions) > 0 THEN
    DELETE FROM public.pet_evolutions WHERE pet_id = v_pet_id;

    INSERT INTO public.pet_evolutions (pet_id, stage, name, sprite_id, sprite_tier)
    SELECT
      v_pet_id,
      (e->>'stage')::smallint,
      trim(e->>'name'),
      (e->>'spriteId')::integer,
      LEAST(5, GREATEST(0, COALESCE((e->>'spriteTier')::smallint, 0)))
    FROM jsonb_array_elements(p_evolutions) AS e;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'stage', pe.stage,
        'name', pe.name,
        'spriteId', pe.sprite_id,
        'spriteTier', pe.sprite_tier
      ) ORDER BY pe.stage
    ),
    '[]'::jsonb
  )
  INTO v_evolutions
  FROM public.pet_evolutions pe
  WHERE pe.pet_id = v_pet_id;

  RETURN jsonb_build_object(
    'id', v_pet.id,
    'spriteId', COALESCE((v_evolutions->0->>'spriteId')::integer, 25),
    'spriteTier', COALESCE((v_evolutions->0->>'spriteTier')::smallint, 0),
    'name', v_pet.name,
    'element', v_pet.element,
    'priceCoins', v_pet.price_coins,
    'evolutionStages', v_pet.evolution_stages,
    'evolutions', v_evolutions,
    'isActive', v_pet.is_active,
    'ownersCount', v_pet.owners_count
  );
END;
$function$;
