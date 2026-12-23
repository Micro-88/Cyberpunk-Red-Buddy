-- Additive character progression schema and transactional RPCs.
-- Apply only after reviewing against the target Supabase project.

CREATE TABLE IF NOT EXISTS public.character_progression (
  character_id uuid PRIMARY KEY
    REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL
    REFERENCES public.campaigns(id) ON DELETE CASCADE,
  available_ip integer NOT NULL DEFAULT 0 CHECK (available_ip >= 0),
  total_earned_ip integer NOT NULL DEFAULT 0 CHECK (total_earned_ip >= 0),
  total_spent_ip integer NOT NULL DEFAULT 0 CHECK (total_spent_ip >= 0),
  skill_ranks jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(skill_ranks) = 'object'),
  role_ranks jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(role_ranks) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT character_progression_balance_check
    CHECK (available_ip = total_earned_ip - total_spent_ip),
  CONSTRAINT character_progression_campaign_character_key
    UNIQUE (campaign_id, character_id)
);

CREATE TABLE IF NOT EXISTS public.character_progression_role_rules (
  role_id text PRIMARY KEY,
  role_name text NOT NULL,
  ability_name text NOT NULL
);

INSERT INTO public.character_progression_role_rules (role_id, role_name, ability_name)
VALUES
  ('rockerboy', 'Rockerboy', 'Charismatic Impact'),
  ('solo', 'Solo', 'Combat Awareness'),
  ('netrunner', 'Netrunner', 'Interface'),
  ('tech', 'Tech', 'Maker'),
  ('medtech', 'Medtech', 'Medicine'),
  ('media', 'Media', 'Credibility'),
  ('exec', 'Exec', 'Teamwork'),
  ('lawman', 'Lawman', 'Backup'),
  ('fixer', 'Fixer', 'Operator'),
  ('nomad', 'Nomad', 'Moto')
ON CONFLICT (role_id) DO UPDATE
SET role_name = EXCLUDED.role_name,
    ability_name = EXCLUDED.ability_name;

CREATE TABLE IF NOT EXISTS public.character_progression_difficult_skills (
  skill_id text PRIMARY KEY
);

INSERT INTO public.character_progression_difficult_skills (skill_id)
VALUES
  ('pilot_air_vehicle'),
  ('science'),
  ('martial_arts'),
  ('autofire'),
  ('heavy_weapons'),
  ('demolitions'),
  ('electronics_sec_tech'),
  ('paramedic')
ON CONFLICT (skill_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.character_progression_requests (
  idempotency_key uuid PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  operation text NOT NULL,
  response jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.character_progression_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid REFERENCES public.character_progression_requests(idempotency_key)
    ON DELETE SET NULL,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  amount_ip integer NOT NULL CHECK (amount_ip <> 0),
  transaction_type text NOT NULL CHECK (
    transaction_type IN (
      'opening_balance',
      'ip_reward',
      'skill_improvement',
      'role_ability_improvement',
      'multiclassing',
      'gm_adjustment'
    )
  ),
  reward_category text CHECK (
    reward_category IS NULL OR reward_category IN (
      'mission_completion',
      'combat_contribution',
      'social_contribution',
      'exploration',
      'roleplaying',
      'custom_gm_reward'
    )
  ),
  description text NOT NULL,
  skill_id text,
  role_id text,
  rank_from smallint,
  rank_to smallint,
  resulting_balance integer NOT NULL CHECK (resulting_balance >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT character_progression_transaction_rank_check
    CHECK (
      (rank_from IS NULL AND rank_to IS NULL)
      OR (
        rank_from IS NOT NULL
        AND rank_to IS NOT NULL
        AND rank_from BETWEEN 0 AND 10
        AND rank_to BETWEEN 1 AND 10
      )
    )
);

CREATE INDEX IF NOT EXISTS idx_character_progression_transactions_character
  ON public.character_progression_transactions
    (campaign_id, character_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_character_progression_transactions_campaign
  ON public.character_progression_transactions
    (campaign_id, created_at DESC);

ALTER TABLE public.character_progression ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_progression_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_progression_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_progression_role_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_progression_difficult_skills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Character progression is visible to owner and campaign GM"
  ON public.character_progression;
CREATE POLICY "Character progression is visible to owner and campaign GM"
  ON public.character_progression
  FOR SELECT
  TO authenticated
  USING (
    public._is_user_campaign_member(campaign_id, auth.uid())
    AND (
      EXISTS (
        SELECT 1
        FROM public.campaign_characters cc
        WHERE cc.id = character_progression.character_id
          AND cc.campaign_id = character_progression.campaign_id
          AND cc.character_type = 'pc'
          AND cc.owner_user_id = auth.uid()
      )
      OR public._is_user_campaign_gm(campaign_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS "Progression transactions are visible to owner and campaign GM"
  ON public.character_progression_transactions;
CREATE POLICY "Progression transactions are visible to owner and campaign GM"
  ON public.character_progression_transactions
  FOR SELECT
  TO authenticated
  USING (
    public._is_user_campaign_member(campaign_id, auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.character_progression cp
      WHERE cp.character_id = character_progression_transactions.character_id
        AND cp.campaign_id = character_progression_transactions.campaign_id
    )
    AND (
      EXISTS (
        SELECT 1
        FROM public.campaign_characters cc
        WHERE cc.id = character_progression_transactions.character_id
          AND cc.campaign_id = character_progression_transactions.campaign_id
          AND cc.character_type = 'pc'
          AND cc.owner_user_id = auth.uid()
      )
      OR public._is_user_campaign_gm(
        character_progression_transactions.campaign_id,
        auth.uid()
      )
    )
  );

REVOKE ALL ON TABLE
  public.character_progression,
  public.character_progression_role_rules,
  public.character_progression_difficult_skills,
  public.character_progression_requests,
  public.character_progression_transactions
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.character_progression,
  public.character_progression_transactions
TO authenticated;

CREATE OR REPLACE FUNCTION public._initialize_character_progression(
  p_character_id uuid,
  p_import_legacy_ip boolean DEFAULT false
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_character public.campaign_characters%ROWTYPE;
  v_legacy_ip integer := 0;
  v_skill_ranks jsonb := '{}'::jsonb;
  v_role_ranks jsonb := '{}'::jsonb;
  v_skill jsonb;
  v_skill_id text;
  v_base_skill_id text;
  v_multiplier smallint;
  v_skill_order integer := 0;
  v_starting_skill_points integer := 0;
  v_role_id text;
  v_role public.character_progression_role_rules%ROWTYPE;
  v_inserted boolean := false;
  v_opening_description text;
BEGIN
  SELECT *
  INTO v_character
  FROM public.campaign_characters
  WHERE id = p_character_id;

  IF NOT FOUND OR v_character.character_type <> 'pc' THEN
    RETURN;
  END IF;

  IF p_import_legacy_ip
     AND COALESCE(v_character.character_data->'lifepath'->>'improvementPoints', '') ~ '^[0-9]{1,10}$' THEN
    v_legacy_ip := LEAST(
      (v_character.character_data->'lifepath'->>'improvementPoints')::numeric,
      2147483647
    )::integer;
  END IF;

  IF jsonb_typeof(v_character.character_data->'skills') = 'array' THEN
    FOR v_skill IN
      SELECT value
      FROM jsonb_array_elements(v_character.character_data->'skills')
    LOOP
      v_skill_id := NULLIF(v_skill->>'id', '');
      IF v_skill_id IS NULL THEN
        CONTINUE;
      END IF;
      v_skill_order := v_skill_order + 1;

      v_base_skill_id := CASE
        WHEN v_skill_id ~ '^sub_.+_[0-9]+$'
          THEN regexp_replace(v_skill_id, '^sub_(.+)_[0-9]+$', '\1')
        ELSE v_skill_id
      END;

      SELECT CASE
        WHEN EXISTS (
          SELECT 1
          FROM public.character_progression_difficult_skills ds
          WHERE ds.skill_id = v_base_skill_id
        ) THEN 2
        ELSE 1
      END
      INTO v_multiplier;

      v_skill_ranks := v_skill_ranks || jsonb_build_object(
        v_skill_id,
        (v_skill - 'progressionOrder' - 'ipMultiplier')
          || jsonb_build_object(
            'level',
            CASE
              WHEN COALESCE(v_skill->>'level', '') ~ '^-?[0-9]{1,4}$'
                THEN LEAST(10, GREATEST(0, (v_skill->>'level')::integer))
              ELSE 0
            END,
            'ipMultiplier', v_multiplier,
            'progressionOrder', v_skill_order
          )
      );
    END LOOP;
  END IF;

  IF NOT p_import_legacy_ip THEN
    SELECT COALESCE(
      SUM((skill.value->>'level')::integer * (skill.value->>'ipMultiplier')::integer),
      0
    )
    INTO v_starting_skill_points
    FROM jsonb_each(v_skill_ranks) AS skill(key, value);
    IF v_starting_skill_points > 86 THEN
      RAISE EXCEPTION 'New Player Characters cannot exceed the 86-point starting Skill budget.';
    END IF;
  END IF;

  v_role_id := btrim(
    regexp_replace(
      lower(trim(COALESCE(v_character.character_data->'profile'->>'role', ''))),
      '[^a-z0-9]+',
      '_',
      'g'
    ),
    '_'
  );

  IF v_role_id <> '' THEN
    SELECT *
    INTO v_role
    FROM public.character_progression_role_rules
    WHERE role_id = v_role_id;

    IF FOUND THEN
      v_role_ranks := jsonb_build_object(
        v_role.role_id,
        jsonb_build_object(
          'roleId', v_role.role_id,
          'roleName', v_role.role_name,
          'abilityName', v_role.ability_name,
          'rank',
          CASE
            WHEN NOT p_import_legacy_ip THEN 4
            WHEN COALESCE(v_character.character_data->'profile'->>'roleAbilityRank', '') ~ '^-?[0-9]{1,4}$'
              THEN LEAST(
                10,
                GREATEST(
                  0,
                  (v_character.character_data->'profile'->>'roleAbilityRank')::integer
                )
              )
            ELSE 4
          END,
          'acquisitionOrder', 1,
          'acquiredAt', COALESCE(v_character.created_at, now())
        )
      );
    END IF;
  END IF;

  INSERT INTO public.character_progression (
    character_id,
    campaign_id,
    available_ip,
    total_earned_ip,
    total_spent_ip,
    skill_ranks,
    role_ranks
  )
  VALUES (
    v_character.id,
    v_character.campaign_id,
    v_legacy_ip,
    v_legacy_ip,
    0,
    v_skill_ranks,
    v_role_ranks
  )
  ON CONFLICT (character_id) DO NOTHING;

  v_inserted := FOUND;
  IF NOT v_inserted THEN
    RETURN;
  END IF;

  IF v_legacy_ip > 0 THEN
    v_opening_description :=
      'Opening balance imported from the character sheet during progression setup.';

    INSERT INTO public.character_progression_transactions (
      campaign_id,
      character_id,
      amount_ip,
      transaction_type,
      description,
      resulting_balance
    )
    VALUES (
      v_character.campaign_id,
      v_character.id,
      v_legacy_ip,
      'opening_balance',
      v_opening_description,
      v_legacy_ip
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public._sync_character_progression_to_sheet()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_progress public.character_progression%ROWTYPE;
  v_primary_role jsonb;
  v_profile jsonb;
  v_lifepath jsonb;
  v_skill_array jsonb;
BEGIN
  IF NEW.character_type <> 'pc' OR NEW.character_data IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT *
  INTO v_progress
  FROM public.character_progression
  WHERE character_id = NEW.id
    AND campaign_id = NEW.campaign_id;

  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      (skill.value - 'ipMultiplier' - 'progressionOrder')
      ORDER BY COALESCE((skill.value->>'progressionOrder')::integer, 0)
    ),
    '[]'::jsonb
  )
  INTO v_skill_array
  FROM jsonb_each(v_progress.skill_ranks) AS skill(key, value);

  v_profile := CASE
    WHEN jsonb_typeof(NEW.character_data->'profile') = 'object'
      THEN NEW.character_data->'profile'
    ELSE '{}'::jsonb
  END;
  v_lifepath := CASE
    WHEN jsonb_typeof(NEW.character_data->'lifepath') = 'object'
      THEN NEW.character_data->'lifepath'
    ELSE '{}'::jsonb
  END;
  v_lifepath := jsonb_set(
    v_lifepath,
    '{improvementPoints}',
    to_jsonb(v_progress.available_ip),
    true
  );

  SELECT role.value
  INTO v_primary_role
  FROM jsonb_each(v_progress.role_ranks) AS role(key, value)
  WHERE COALESCE((role.value->>'acquisitionOrder')::integer, 0) = 1
  LIMIT 1;

  IF v_primary_role IS NOT NULL THEN
    v_profile := jsonb_set(v_profile, '{role}', to_jsonb(v_primary_role->>'roleName'), true);
    v_profile := jsonb_set(v_profile, '{roleAbility}', to_jsonb(v_primary_role->>'abilityName'), true);
    v_profile := jsonb_set(v_profile, '{roleAbilityRank}', to_jsonb((v_primary_role->>'rank')::integer), true);
  END IF;

  NEW.character_data := jsonb_set(
    NEW.character_data,
    '{profile}',
    v_profile,
    true
  );
  NEW.character_data := jsonb_set(
    NEW.character_data,
    '{lifepath}',
    v_lifepath,
    true
  );
  NEW.character_data := jsonb_set(
    NEW.character_data,
    '{skills}',
    COALESCE(v_skill_array, '[]'::jsonb),
    true
  );

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public._trg_initialize_character_progression()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_import_legacy boolean;
BEGIN
  v_import_legacy := TG_OP = 'UPDATE';
  IF NEW.character_type = 'pc' THEN
    PERFORM public._initialize_character_progression(NEW.id, v_import_legacy);
    UPDATE public.campaign_characters
    SET character_data = character_data,
        updated_at = now()
    WHERE id = NEW.id
      AND campaign_id = NEW.campaign_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public._trg_sync_character_progression_to_sheet()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.campaign_characters
  SET character_data = character_data,
      updated_at = now()
  WHERE id = NEW.character_id
    AND campaign_id = NEW.campaign_id
    AND character_type = 'pc';
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  v_character_id uuid;
BEGIN
  FOR v_character_id IN
    SELECT id
    FROM public.campaign_characters
    WHERE character_type = 'pc'
  LOOP
    PERFORM public._initialize_character_progression(v_character_id, true);
  END LOOP;
END;
$$;

DROP TRIGGER IF EXISTS trg_character_progression_sync_sheet
  ON public.campaign_characters;
CREATE TRIGGER trg_character_progression_sync_sheet
  BEFORE UPDATE OF character_data ON public.campaign_characters
  FOR EACH ROW
  EXECUTE FUNCTION public._sync_character_progression_to_sheet();

DROP TRIGGER IF EXISTS trg_character_progression_initialize
  ON public.campaign_characters;
CREATE TRIGGER trg_character_progression_initialize
  AFTER INSERT OR UPDATE OF character_type ON public.campaign_characters
  FOR EACH ROW
  EXECUTE FUNCTION public._trg_initialize_character_progression();

DROP TRIGGER IF EXISTS trg_character_progression_sync_to_sheet
  ON public.character_progression;
CREATE TRIGGER trg_character_progression_sync_to_sheet
  AFTER UPDATE OF available_ip, skill_ranks, role_ranks
  ON public.character_progression
  FOR EACH ROW
  EXECUTE FUNCTION public._trg_sync_character_progression_to_sheet();

CREATE OR REPLACE FUNCTION public.purchase_character_skill_rank(
  p_campaign_id uuid,
  p_character_id uuid,
  p_skill_id text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member_role text;
  v_progress public.character_progression%ROWTYPE;
  v_request public.character_progression_requests%ROWTYPE;
  v_skill jsonb;
  v_rank integer;
  v_multiplier integer;
  v_cost integer;
  v_response jsonb;
BEGIN
  IF v_uid IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Authentication and an idempotency key are required.';
  END IF;

  SELECT role INTO v_member_role
  FROM public.campaign_members
  WHERE campaign_id = p_campaign_id AND user_id = v_uid;

  IF NOT FOUND OR lower(trim(v_member_role)) <> 'player' THEN
    RAISE EXCEPTION 'Only a campaign player can spend IP.';
  END IF;

  INSERT INTO public.character_progression_requests (
    idempotency_key, campaign_id, actor_user_id, operation
  )
  VALUES (p_idempotency_key, p_campaign_id, v_uid, 'skill_improvement')
  ON CONFLICT (idempotency_key) DO NOTHING;

  IF NOT FOUND THEN
    SELECT * INTO v_request
    FROM public.character_progression_requests
    WHERE idempotency_key = p_idempotency_key;

    IF v_request.campaign_id <> p_campaign_id
       OR v_request.actor_user_id <> v_uid
       OR v_request.operation <> 'skill_improvement' THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different request.';
    END IF;

    IF v_request.response IS NULL THEN
      RAISE EXCEPTION 'The original request did not complete successfully.';
    END IF;
    RETURN v_request.response;
  END IF;

  PERFORM 1
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
    AND cc.character_type = 'pc'
    AND cc.owner_user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'You can only improve a Player Character you own in this campaign.';
  END IF;

  SELECT * INTO v_progress
  FROM public.character_progression
  WHERE character_id = p_character_id
    AND campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character progression has not been initialized.';
  END IF;

  v_skill := v_progress.skill_ranks->p_skill_id;
  IF v_skill IS NULL THEN
    RAISE EXCEPTION 'The requested Skill is not part of this character.';
  END IF;

  v_rank := COALESCE((v_skill->>'level')::integer, 0);
  v_multiplier := COALESCE((v_skill->>'ipMultiplier')::integer, 1);
  IF v_rank < 0 OR v_rank >= 10 OR v_multiplier NOT IN (1, 2) THEN
    RAISE EXCEPTION 'The Skill cannot be improved further.';
  END IF;

  v_cost := (v_rank + 1) * 20 * v_multiplier;
  IF v_progress.available_ip < v_cost THEN
    RAISE EXCEPTION 'Insufficient Improvement Points.';
  END IF;

  v_skill := jsonb_set(v_skill, '{level}', to_jsonb(v_rank + 1), true);
  UPDATE public.character_progression
  SET available_ip = available_ip - v_cost,
      total_spent_ip = total_spent_ip + v_cost,
      skill_ranks = jsonb_set(skill_ranks, ARRAY[p_skill_id], v_skill, false),
      updated_at = now()
  WHERE character_id = p_character_id;

  INSERT INTO public.character_progression_transactions (
    request_id, campaign_id, character_id, actor_user_id, amount_ip,
    transaction_type, description, skill_id, rank_from, rank_to, resulting_balance
  )
  VALUES (
    p_idempotency_key, p_campaign_id, p_character_id, v_uid, -v_cost,
    'skill_improvement',
    'Improved ' || COALESCE(v_skill->>'name', p_skill_id) || ' to Rank ' || (v_rank + 1),
    p_skill_id, v_rank, v_rank + 1, v_progress.available_ip - v_cost
  );

  v_response := jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'skill_id', p_skill_id,
    'rank', v_rank + 1,
    'cost_ip', v_cost,
    'available_ip', v_progress.available_ip - v_cost
  );
  UPDATE public.character_progression_requests
  SET response = v_response
  WHERE idempotency_key = p_idempotency_key;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public.purchase_character_role_rank(
  p_campaign_id uuid,
  p_character_id uuid,
  p_role_id text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member_role text;
  v_progress public.character_progression%ROWTYPE;
  v_request public.character_progression_requests%ROWTYPE;
  v_role jsonb;
  v_rank integer;
  v_cost integer;
  v_response jsonb;
BEGIN
  IF v_uid IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Authentication and an idempotency key are required.';
  END IF;

  SELECT role INTO v_member_role
  FROM public.campaign_members
  WHERE campaign_id = p_campaign_id AND user_id = v_uid;
  IF NOT FOUND OR lower(trim(v_member_role)) <> 'player' THEN
    RAISE EXCEPTION 'Only a campaign player can spend IP.';
  END IF;

  INSERT INTO public.character_progression_requests (
    idempotency_key, campaign_id, actor_user_id, operation
  )
  VALUES (p_idempotency_key, p_campaign_id, v_uid, 'role_ability_improvement')
  ON CONFLICT (idempotency_key) DO NOTHING;
  IF NOT FOUND THEN
    SELECT * INTO v_request
    FROM public.character_progression_requests
    WHERE idempotency_key = p_idempotency_key;
    IF v_request.campaign_id <> p_campaign_id
       OR v_request.actor_user_id <> v_uid
       OR v_request.operation <> 'role_ability_improvement' THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different request.';
    END IF;
    IF v_request.response IS NULL THEN
      RAISE EXCEPTION 'The original request did not complete successfully.';
    END IF;
    RETURN v_request.response;
  END IF;

  PERFORM 1
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
    AND cc.character_type = 'pc'
    AND cc.owner_user_id = v_uid
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'You can only improve a Player Character you own in this campaign.';
  END IF;

  SELECT * INTO v_progress
  FROM public.character_progression
  WHERE character_id = p_character_id
    AND campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character progression has not been initialized.';
  END IF;

  v_role := v_progress.role_ranks->p_role_id;
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'That Role has not been acquired.';
  END IF;

  v_rank := COALESCE((v_role->>'rank')::integer, 0);
  IF v_rank < 0 OR v_rank >= 10 THEN
    RAISE EXCEPTION 'The Role Ability cannot be improved further.';
  END IF;

  v_cost := (v_rank + 1) * 60;
  IF v_progress.available_ip < v_cost THEN
    RAISE EXCEPTION 'Insufficient Improvement Points.';
  END IF;

  v_role := jsonb_set(v_role, '{rank}', to_jsonb(v_rank + 1), true);
  UPDATE public.character_progression
  SET available_ip = available_ip - v_cost,
      total_spent_ip = total_spent_ip + v_cost,
      role_ranks = jsonb_set(role_ranks, ARRAY[p_role_id], v_role, false),
      updated_at = now()
  WHERE character_id = p_character_id;

  INSERT INTO public.character_progression_transactions (
    request_id, campaign_id, character_id, actor_user_id, amount_ip,
    transaction_type, description, role_id, rank_from, rank_to, resulting_balance
  )
  VALUES (
    p_idempotency_key, p_campaign_id, p_character_id, v_uid, -v_cost,
    'role_ability_improvement',
    'Improved ' || COALESCE(v_role->>'roleName', p_role_id) ||
      ' Role Ability to Rank ' || (v_rank + 1),
    p_role_id, v_rank, v_rank + 1, v_progress.available_ip - v_cost
  );

  v_response := jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'role_id', p_role_id,
    'rank', v_rank + 1,
    'cost_ip', v_cost,
    'available_ip', v_progress.available_ip - v_cost
  );
  UPDATE public.character_progression_requests
  SET response = v_response
  WHERE idempotency_key = p_idempotency_key;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public.acquire_campaign_character_role(
  p_campaign_id uuid,
  p_character_id uuid,
  p_role_id text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member_role text;
  v_progress public.character_progression%ROWTYPE;
  v_request public.character_progression_requests%ROWTYPE;
  v_new_role public.character_progression_role_rules%ROWTYPE;
  v_latest_rank integer;
  v_next_order integer;
  v_response jsonb;
BEGIN
  IF v_uid IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Authentication and an idempotency key are required.';
  END IF;

  SELECT role INTO v_member_role
  FROM public.campaign_members
  WHERE campaign_id = p_campaign_id AND user_id = v_uid;
  IF NOT FOUND OR lower(trim(v_member_role)) <> 'player' THEN
    RAISE EXCEPTION 'Only a campaign player can acquire a Role.';
  END IF;

  INSERT INTO public.character_progression_requests (
    idempotency_key, campaign_id, actor_user_id, operation
  )
  VALUES (p_idempotency_key, p_campaign_id, v_uid, 'multiclassing')
  ON CONFLICT (idempotency_key) DO NOTHING;
  IF NOT FOUND THEN
    SELECT * INTO v_request
    FROM public.character_progression_requests
    WHERE idempotency_key = p_idempotency_key;
    IF v_request.campaign_id <> p_campaign_id
       OR v_request.actor_user_id <> v_uid
       OR v_request.operation <> 'multiclassing' THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different request.';
    END IF;
    IF v_request.response IS NULL THEN
      RAISE EXCEPTION 'The original request did not complete successfully.';
    END IF;
    RETURN v_request.response;
  END IF;

  PERFORM 1
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
    AND cc.character_type = 'pc'
    AND cc.owner_user_id = v_uid
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'You can only advance a Player Character you own in this campaign.';
  END IF;

  SELECT * INTO v_progress
  FROM public.character_progression
  WHERE character_id = p_character_id
    AND campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character progression has not been initialized.';
  END IF;

  IF v_progress.role_ranks ? p_role_id THEN
    RAISE EXCEPTION 'The character already has that Role.';
  END IF;

  SELECT COALESCE((role.value->>'rank')::integer, 0)
  INTO v_latest_rank
  FROM jsonb_each(v_progress.role_ranks) AS role(key, value)
  ORDER BY COALESCE((role.value->>'acquisitionOrder')::integer, 0) DESC
  LIMIT 1;

  IF v_latest_rank IS NULL OR v_latest_rank < 4 THEN
    RAISE EXCEPTION 'Reach Rank 4 in the newest Role Ability before acquiring another Role.';
  END IF;

  SELECT * INTO v_new_role
  FROM public.character_progression_role_rules
  WHERE role_id = p_role_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown Role.';
  END IF;
  IF v_progress.available_ip < 60 THEN
    RAISE EXCEPTION 'Insufficient Improvement Points.';
  END IF;

  SELECT COALESCE(MAX((role.value->>'acquisitionOrder')::integer), 0) + 1
  INTO v_next_order
  FROM jsonb_each(v_progress.role_ranks) AS role(key, value);

  UPDATE public.character_progression
  SET available_ip = available_ip - 60,
      total_spent_ip = total_spent_ip + 60,
      role_ranks = jsonb_set(
        role_ranks,
        ARRAY[p_role_id],
        jsonb_build_object(
          'roleId', v_new_role.role_id,
          'roleName', v_new_role.role_name,
          'abilityName', v_new_role.ability_name,
          'rank', 1,
          'acquisitionOrder', v_next_order,
          'acquiredAt', now()
        ),
        true
      ),
      updated_at = now()
  WHERE character_id = p_character_id;

  INSERT INTO public.character_progression_transactions (
    request_id, campaign_id, character_id, actor_user_id, amount_ip,
    transaction_type, description, role_id, rank_from, rank_to, resulting_balance
  )
  VALUES (
    p_idempotency_key, p_campaign_id, p_character_id, v_uid, -60,
    'multiclassing',
    'Acquired ' || v_new_role.role_name || ' at Rank 1',
    p_role_id, 0, 1, v_progress.available_ip - 60
  );

  v_response := jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'role_id', p_role_id,
    'rank', 1,
    'cost_ip', 60,
    'available_ip', v_progress.available_ip - 60
  );
  UPDATE public.character_progression_requests
  SET response = v_response
  WHERE idempotency_key = p_idempotency_key;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public.gm_award_campaign_character_ip(
  p_campaign_id uuid,
  p_awards jsonb,
  p_reward_category text,
  p_description text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member_role text;
  v_request public.character_progression_requests%ROWTYPE;
  v_award jsonb;
  v_character_id uuid;
  v_amount integer;
  v_description text;
  v_balance integer;
  v_result jsonb := '[]'::jsonb;
  v_response jsonb;
BEGIN
  IF v_uid IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Authentication and an idempotency key are required.';
  END IF;

  SELECT role INTO v_member_role
  FROM public.campaign_members
  WHERE campaign_id = p_campaign_id AND user_id = v_uid;
  IF NOT FOUND OR lower(trim(v_member_role)) <> 'gm' THEN
    RAISE EXCEPTION 'Only the campaign GM can award IP.';
  END IF;

  IF p_awards IS NULL OR jsonb_typeof(p_awards) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Awards must be provided as a JSON array.';
  END IF;
  IF jsonb_array_length(p_awards) = 0
     OR jsonb_array_length(p_awards) > 100 THEN
    RAISE EXCEPTION 'Provide between one and 100 character awards.';
  END IF;
  IF p_reward_category IS NULL OR p_reward_category NOT IN (
    'mission_completion', 'combat_contribution', 'social_contribution',
    'exploration', 'roleplaying', 'custom_gm_reward'
  ) THEN
    RAISE EXCEPTION 'Invalid IP reward category.';
  END IF;
  IF length(trim(COALESCE(p_description, ''))) < 1
     OR length(p_description) > 500 THEN
    RAISE EXCEPTION 'A description between 1 and 500 characters is required.';
  END IF;

  INSERT INTO public.character_progression_requests (
    idempotency_key, campaign_id, actor_user_id, operation
  )
  VALUES (p_idempotency_key, p_campaign_id, v_uid, 'gm_award')
  ON CONFLICT (idempotency_key) DO NOTHING;
  IF NOT FOUND THEN
    SELECT * INTO v_request
    FROM public.character_progression_requests
    WHERE idempotency_key = p_idempotency_key;
    IF v_request.campaign_id <> p_campaign_id
       OR v_request.actor_user_id <> v_uid
       OR v_request.operation <> 'gm_award' THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different request.';
    END IF;
    IF v_request.response IS NULL THEN
      RAISE EXCEPTION 'The original request did not complete successfully.';
    END IF;
    RETURN v_request.response;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM (
      SELECT value->>'character_id' AS character_id, count(*) AS entry_count
      FROM jsonb_array_elements(p_awards)
      GROUP BY value->>'character_id'
    ) duplicate_awards
    WHERE duplicate_awards.entry_count > 1
  ) THEN
    RAISE EXCEPTION 'Each character may appear only once in an award request.';
  END IF;

  FOR v_award IN
    SELECT value
    FROM jsonb_array_elements(p_awards)
    ORDER BY value->>'character_id'
  LOOP
    v_character_id := (v_award->>'character_id')::uuid;
    IF COALESCE(v_award->>'amount', '') !~ '^[1-9][0-9]{0,8}$' THEN
      RAISE EXCEPTION 'Each award must be a positive whole number of IP.';
    END IF;
    v_amount := (v_award->>'amount')::integer;
    v_description := COALESCE(NULLIF(trim(v_award->>'description'), ''), trim(p_description));
    IF length(v_description) > 500 THEN
      RAISE EXCEPTION 'Each award description must be no more than 500 characters.';
    END IF;

    PERFORM 1
    FROM public.campaign_characters cc
    JOIN public.character_progression cp
      ON cp.character_id = cc.id
     AND cp.campaign_id = cc.campaign_id
    WHERE cc.id = v_character_id
      AND cc.campaign_id = p_campaign_id
      AND cc.character_type = 'pc'
    FOR UPDATE OF cp;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Every recipient must be an initialized Player Character in this campaign.';
    END IF;

    UPDATE public.character_progression
    SET available_ip = available_ip + v_amount,
        total_earned_ip = total_earned_ip + v_amount,
        updated_at = now()
    WHERE character_id = v_character_id
      AND campaign_id = p_campaign_id
    RETURNING available_ip INTO v_balance;

    INSERT INTO public.character_progression_transactions (
      request_id, campaign_id, character_id, actor_user_id, amount_ip,
      transaction_type, reward_category, description, resulting_balance
    )
    VALUES (
      p_idempotency_key, p_campaign_id, v_character_id, v_uid, v_amount,
      'ip_reward', p_reward_category, v_description, v_balance
    );

    v_result := v_result || jsonb_build_array(
      jsonb_build_object(
        'character_id', v_character_id,
        'amount_ip', v_amount,
        'available_ip', v_balance
      )
    );
  END LOOP;

  v_response := jsonb_build_object('success', true, 'awards', v_result);
  UPDATE public.character_progression_requests
  SET response = v_response
  WHERE idempotency_key = p_idempotency_key;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public.gm_adjust_character_ip(
  p_campaign_id uuid,
  p_character_id uuid,
  p_amount integer,
  p_description text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member_role text;
  v_request public.character_progression_requests%ROWTYPE;
  v_balance integer;
  v_earned_delta integer;
  v_spent_delta integer;
  v_response jsonb;
BEGIN
  IF v_uid IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Authentication and an idempotency key are required.';
  END IF;
  IF p_amount IS NULL OR p_amount = 0
     OR p_amount < -999999999 OR p_amount > 999999999
     OR length(trim(COALESCE(p_description, ''))) < 1
     OR length(p_description) > 500 THEN
    RAISE EXCEPTION 'A non-zero adjustment and a description are required.';
  END IF;

  SELECT role INTO v_member_role
  FROM public.campaign_members
  WHERE campaign_id = p_campaign_id AND user_id = v_uid;
  IF NOT FOUND OR lower(trim(v_member_role)) <> 'gm' THEN
    RAISE EXCEPTION 'Only the campaign GM can adjust IP.';
  END IF;

  INSERT INTO public.character_progression_requests (
    idempotency_key, campaign_id, actor_user_id, operation
  )
  VALUES (p_idempotency_key, p_campaign_id, v_uid, 'gm_adjustment')
  ON CONFLICT (idempotency_key) DO NOTHING;
  IF NOT FOUND THEN
    SELECT * INTO v_request
    FROM public.character_progression_requests
    WHERE idempotency_key = p_idempotency_key;
    IF v_request.campaign_id <> p_campaign_id
       OR v_request.actor_user_id <> v_uid
       OR v_request.operation <> 'gm_adjustment' THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different request.';
    END IF;
    IF v_request.response IS NULL THEN
      RAISE EXCEPTION 'The original request did not complete successfully.';
    END IF;
    RETURN v_request.response;
  END IF;

  PERFORM 1
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
    AND cc.character_type = 'pc'
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recipient must be a Player Character in this campaign.';
  END IF;

  IF p_amount > 0 THEN
    v_earned_delta := p_amount;
    v_spent_delta := 0;
  ELSE
    v_earned_delta := 0;
    v_spent_delta := -p_amount;
  END IF;

  UPDATE public.character_progression
  SET available_ip = available_ip + p_amount,
      total_earned_ip = total_earned_ip + v_earned_delta,
      total_spent_ip = total_spent_ip + v_spent_delta,
      updated_at = now()
  WHERE character_id = p_character_id
    AND campaign_id = p_campaign_id
    AND available_ip + p_amount >= 0
  RETURNING available_ip INTO v_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Progression is unavailable or the adjustment would make IP negative.';
  END IF;

  INSERT INTO public.character_progression_transactions (
    request_id, campaign_id, character_id, actor_user_id, amount_ip,
    transaction_type, description, resulting_balance
  )
  VALUES (
    p_idempotency_key, p_campaign_id, p_character_id, v_uid, p_amount,
    'gm_adjustment', trim(p_description), v_balance
  );

  v_response := jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'amount_ip', p_amount,
    'available_ip', v_balance
  );
  UPDATE public.character_progression_requests
  SET response = v_response
  WHERE idempotency_key = p_idempotency_key;
  RETURN v_response;
END;
$$;

REVOKE ALL ON FUNCTION public._initialize_character_progression(uuid, boolean)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._sync_character_progression_to_sheet()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._trg_initialize_character_progression()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._trg_sync_character_progression_to_sheet()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.purchase_character_skill_rank(uuid, uuid, text, uuid)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.purchase_character_role_rank(uuid, uuid, text, uuid)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.acquire_campaign_character_role(uuid, uuid, text, uuid)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gm_award_campaign_character_ip(uuid, jsonb, text, text, uuid)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gm_adjust_character_ip(uuid, uuid, integer, text, uuid)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.purchase_character_skill_rank(uuid, uuid, text, uuid)
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_character_role_rank(uuid, uuid, text, uuid)
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_campaign_character_role(uuid, uuid, text, uuid)
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.gm_award_campaign_character_ip(uuid, jsonb, text, text, uuid)
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.gm_adjust_character_ip(uuid, uuid, integer, text, uuid)
  TO authenticated;
