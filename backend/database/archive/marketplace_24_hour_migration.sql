-- Campaign-scoped 24 Hour Market snapshots and source-data import.
-- Apply after marketplace_and_gm_tools, marketplace_catalog_seed, weekly_update, and cybernetics migrations.
-- The source_price backfill only records existing prices; catalog rows are not seeded here.

ALTER TABLE public.campaign_marketplace_items
  ADD COLUMN IF NOT EXISTS source_price numeric;

UPDATE public.campaign_marketplace_items
SET source_price = price
WHERE source_price IS NULL;

ALTER TABLE public.campaign_marketplace_items
  DROP CONSTRAINT IF EXISTS chk_campaign_marketplace_source_price;

ALTER TABLE public.campaign_marketplace_items
  ADD CONSTRAINT chk_campaign_marketplace_source_price
  CHECK (source_price IS NULL OR source_price >= 0);

CREATE OR REPLACE FUNCTION public._set_marketplace_source_price()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.source_price IS NULL THEN
    NEW.source_price := NEW.price;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_marketplace_source_price
  ON public.campaign_marketplace_items;
CREATE TRIGGER trg_set_marketplace_source_price
  BEFORE INSERT ON public.campaign_marketplace_items
  FOR EACH ROW EXECUTE FUNCTION public._set_marketplace_source_price();

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_source_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  source_key text NOT NULL,
  roll_min smallint NOT NULL CHECK (roll_min BETWEEN 1 AND 100),
  roll_max smallint NOT NULL CHECK (roll_max BETWEEN roll_min AND 100),
  category_key text NOT NULL CHECK (category_key IN (
    'food_drugs',
    'personal_electronics',
    'weapons_armor',
    'cyberware',
    'clothing_fashionware',
    'survival_gear'
  )),
  result_text text NOT NULL,
  match_kind text NOT NULL CHECK (match_kind IN ('specific', 'generic', 'gm_choice', 'none')),
  item_name text,
  price_min numeric,
  price_max numeric,
  match_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, source_key),
  CHECK (price_min IS NULL OR price_min >= 0),
  CHECK (price_max IS NULL OR price_max >= 0),
  CHECK (price_min IS NULL OR price_max IS NULL OR price_min <= price_max)
);

CREATE INDEX IF NOT EXISTS idx_marketplace_24h_source_rows_roll
  ON public.campaign_marketplace_24h_source_rows (campaign_id, category_key, roll_min, roll_max);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  generated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  roll_1d10 smallint NOT NULL CHECK (roll_1d10 BETWEEN 1 AND 10),
  generated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > generated_at)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_marketplace_24h_one_active_snapshot
  ON public.campaign_marketplace_24h_snapshots (campaign_id)
  WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_marketplace_24h_snapshot_history
  ON public.campaign_marketplace_24h_snapshots (campaign_id, generated_at DESC);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  snapshot_id uuid NOT NULL REFERENCES public.campaign_marketplace_24h_snapshots(id) ON DELETE CASCADE,
  merchandise_id uuid NOT NULL REFERENCES public.campaign_marketplace_items(id) ON DELETE RESTRICT,
  source_price numeric NOT NULL CHECK (source_price >= 0),
  selling_price numeric NOT NULL CHECK (selling_price >= 0),
  merchandise_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  initial_stock integer NOT NULL DEFAULT 1
    CONSTRAINT campaign_marketplace_24h_entries_initial_stock_check CHECK (initial_stock > 0),
  remaining_stock integer NOT NULL DEFAULT 1
    CONSTRAINT campaign_marketplace_24h_entries_remaining_stock_check
      CHECK (remaining_stock >= 0 AND remaining_stock <= initial_stock),
  stock_is_gm_set boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (snapshot_id, merchandise_id)
);

ALTER TABLE public.campaign_marketplace_24h_entries
  ADD COLUMN IF NOT EXISTS merchandise_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS stock_is_gm_set boolean NOT NULL DEFAULT false,
  ALTER COLUMN initial_stock TYPE integer USING initial_stock::integer,
  ALTER COLUMN remaining_stock TYPE integer USING remaining_stock::integer;

ALTER TABLE public.campaign_marketplace_24h_entries
  DROP CONSTRAINT IF EXISTS campaign_marketplace_24h_entries_initial_stock_check,
  DROP CONSTRAINT IF EXISTS campaign_marketplace_24h_entries_remaining_stock_check;

ALTER TABLE public.campaign_marketplace_24h_entries
  ADD CONSTRAINT campaign_marketplace_24h_entries_initial_stock_check
    CHECK (initial_stock > 0),
  ADD CONSTRAINT campaign_marketplace_24h_entries_remaining_stock_check
    CHECK (remaining_stock >= 0 AND remaining_stock <= initial_stock);

CREATE OR REPLACE FUNCTION public._set_campaign_marketplace_24h_entry_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_item_name text;
  v_item_type text;
  v_item_category text;
  v_rarity text;
  v_stock integer;
BEGIN
  IF NEW.stock_is_gm_set THEN
    RETURN NEW;
  END IF;

  SELECT item_name, item_type, item_data->>'category', item_data->>'rarity'
    INTO v_item_name, v_item_type, v_item_category, v_rarity
  FROM public.campaign_marketplace_items
  WHERE id = NEW.merchandise_id;

  IF lower(COALESCE(v_item_type, '')) LIKE '%exotic%'
     OR lower(COALESCE(v_item_name, '')) LIKE '%exotic%'
     OR lower(COALESCE(v_rarity, '')) LIKE '%exotic%' THEN
    v_stock := 1;
  ELSIF lower(COALESCE(v_item_type, '')) LIKE '%ammo%'
     OR lower(COALESCE(v_item_type, '')) LIKE '%ammunition%'
     OR lower(COALESCE(v_item_name, '')) LIKE '%ammo%'
     OR lower(COALESCE(v_item_name, '')) LIKE '%ammunition%'
     OR lower(COALESCE(v_item_category, '')) IN ('ammo', 'ammunition') THEN
    v_stock := floor(random() * 11)::integer + 10;
  ELSIF NEW.source_price < 50 THEN
    v_stock := floor(random() * 11)::integer + 10;
  ELSE
    v_stock := floor(random() * 8)::integer + 2;
  END IF;

  NEW.initial_stock := v_stock;
  NEW.remaining_stock := v_stock;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_campaign_marketplace_24h_entry_stock
  ON public.campaign_marketplace_24h_entries;
CREATE TRIGGER trg_set_campaign_marketplace_24h_entry_stock
  BEFORE INSERT ON public.campaign_marketplace_24h_entries
  FOR EACH ROW
  EXECUTE FUNCTION public._set_campaign_marketplace_24h_entry_stock();

CREATE INDEX IF NOT EXISTS idx_marketplace_24h_entries_campaign_snapshot
  ON public.campaign_marketplace_24h_entries (campaign_id, snapshot_id, remaining_stock);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_rolls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  snapshot_id uuid NOT NULL REFERENCES public.campaign_marketplace_24h_snapshots(id) ON DELETE CASCADE,
  source_row_id uuid REFERENCES public.campaign_marketplace_24h_source_rows(id) ON DELETE SET NULL,
  roll_index smallint NOT NULL CHECK (roll_index BETWEEN 1 AND 10),
  d100_result smallint NOT NULL CHECK (d100_result BETWEEN 1 AND 100),
  category_key text NOT NULL CHECK (category_key IN (
    'food_drugs',
    'personal_electronics',
    'weapons_armor',
    'cyberware',
    'clothing_fashionware',
    'survival_gear'
  )),
  roll_min smallint,
  roll_max smallint,
  result_text text NOT NULL,
  item_name text,
  price_min numeric,
  price_max numeric,
  match_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  outcome text NOT NULL CHECK (outcome IN (
    'matched',
    'unmatched',
    'gm_choice_pending',
    'gm_choice_resolved',
    'gm_choice_skipped'
  )),
  selected_merchandise_id uuid REFERENCES public.campaign_marketplace_items(id) ON DELETE SET NULL,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (snapshot_id, roll_index, category_key)
);

ALTER TABLE public.campaign_marketplace_24h_rolls
  ADD COLUMN IF NOT EXISTS item_name text,
  ADD COLUMN IF NOT EXISTS price_min numeric,
  ADD COLUMN IF NOT EXISTS price_max numeric,
  ADD COLUMN IF NOT EXISTS match_data jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_marketplace_24h_rolls_snapshot
  ON public.campaign_marketplace_24h_rolls (snapshot_id, roll_index, category_key);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_roll_matches (
  roll_id uuid NOT NULL REFERENCES public.campaign_marketplace_24h_rolls(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL REFERENCES public.campaign_marketplace_24h_entries(id) ON DELETE CASCADE,
  PRIMARY KEY (roll_id, entry_id)
);

ALTER TABLE public.campaign_marketplace_purchases
  ADD COLUMN IF NOT EXISTS market_snapshot_id uuid
    REFERENCES public.campaign_marketplace_24h_snapshots(id) ON DELETE SET NULL;
ALTER TABLE public.campaign_marketplace_purchases
  ADD COLUMN IF NOT EXISTS market_entry_id uuid
    REFERENCES public.campaign_marketplace_24h_entries(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_marketplace_purchase_unique_24h_entry
  ON public.campaign_marketplace_purchases (market_entry_id)
  WHERE market_entry_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_pricing (
  campaign_id uuid PRIMARY KEY REFERENCES public.campaigns(id) ON DELETE CASCADE,
  rule_config jsonb NOT NULL DEFAULT '{"mode":"source_price"}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public._enforce_regular_marketplace_tier_cap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_source text := lower(trim(COALESCE(NEW.item_snapshot->>'source', '')));
  v_tx_type text := lower(trim(COALESCE(NEW.item_snapshot->>'transaction_type', '')));
  v_cat text := lower(trim(COALESCE(NEW.item_snapshot->>'category', '')));
  v_price numeric := COALESCE((NEW.item_snapshot->>'price')::numeric, NEW.unit_price, 0);
  v_rarity text := NEW.item_snapshot->'item_data'->>'rarity';
  v_tier text;
  v_gm_override boolean := COALESCE((NEW.item_snapshot->>'gm_override')::boolean, false);
  v_char_data jsonb;
BEGIN
  IF v_uid IS NULL
     OR v_source IN ('fixer_downtime_marketplace', '24_hour_market')
     OR v_tx_type = 'sell'
     OR v_cat = 'cyberware' THEN
    RETURN NEW;
  END IF;

  SELECT cm.role INTO v_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = NEW.campaign_id
    AND cm.user_id = v_uid;

  IF lower(trim(COALESCE(v_role, ''))) = 'gm' AND v_gm_override THEN
    RETURN NEW;
  END IF;

  v_tier := public._derive_price_tier(v_price, v_rarity);
  IF public._fixer_min_rank_for_tier(v_tier) IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT cc.character_data INTO v_char_data
  FROM public.campaign_characters cc
  WHERE cc.id = NEW.character_id;

  IF NOT public._is_character_eligible_for_tier(COALESCE(v_char_data, '{}'::jsonb), v_tier) THEN
    RAISE EXCEPTION 'Restricted market tier (%): requires Fixer Role Ability Rank %+ or explicit GM Override.',
      v_tier, public._fixer_min_rank_for_tier(v_tier);
  END IF;

  RETURN NEW;
END;
$$;

ALTER TABLE public.campaign_marketplace_24h_source_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_marketplace_24h_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_marketplace_24h_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_marketplace_24h_rolls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_marketplace_24h_roll_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_marketplace_24h_pricing ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Campaign members read 24h source rows"
  ON public.campaign_marketplace_24h_source_rows;
DROP POLICY IF EXISTS "Campaign GMs read 24h source rows"
  ON public.campaign_marketplace_24h_source_rows;
CREATE POLICY "Campaign GMs read 24h source rows"
  ON public.campaign_marketplace_24h_source_rows
  FOR SELECT TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "Campaign members read 24h snapshots"
  ON public.campaign_marketplace_24h_snapshots;
DROP POLICY IF EXISTS "Campaign GMs read 24h snapshots"
  ON public.campaign_marketplace_24h_snapshots;
CREATE POLICY "Campaign GMs read 24h snapshots"
  ON public.campaign_marketplace_24h_snapshots
  FOR SELECT TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "Campaign members read 24h entries"
  ON public.campaign_marketplace_24h_entries;
CREATE POLICY "Campaign members read 24h entries"
  ON public.campaign_marketplace_24h_entries
  FOR SELECT TO authenticated
  USING (public._is_user_campaign_member(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "Campaign members read 24h rolls"
  ON public.campaign_marketplace_24h_rolls;
DROP POLICY IF EXISTS "Campaign GMs read 24h rolls"
  ON public.campaign_marketplace_24h_rolls;
CREATE POLICY "Campaign GMs read 24h rolls"
  ON public.campaign_marketplace_24h_rolls
  FOR SELECT TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "Campaign members read 24h roll matches"
  ON public.campaign_marketplace_24h_roll_matches;
CREATE POLICY "Campaign members read 24h roll matches"
  ON public.campaign_marketplace_24h_roll_matches
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.campaign_marketplace_24h_rolls r
      WHERE r.id = campaign_marketplace_24h_roll_matches.roll_id
        AND public._is_user_campaign_gm(r.campaign_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS "Campaign members read 24h pricing"
  ON public.campaign_marketplace_24h_pricing;
CREATE POLICY "Campaign members read 24h pricing"
  ON public.campaign_marketplace_24h_pricing
  FOR SELECT TO authenticated
  USING (public._is_user_campaign_member(campaign_id, auth.uid()));

GRANT SELECT ON public.campaign_marketplace_24h_source_rows,
  public.campaign_marketplace_24h_snapshots,
  public.campaign_marketplace_24h_entries,
  public.campaign_marketplace_24h_rolls,
  public.campaign_marketplace_24h_roll_matches,
  public.campaign_marketplace_24h_pricing
TO authenticated;

CREATE OR REPLACE FUNCTION public.import_campaign_marketplace_24h_source_rows(
  p_campaign_id uuid,
  p_catalog_items jsonb,
  p_rows jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_count integer;
  v_inserted integer;
  v_catalog_result jsonb := '{}'::jsonb;
  v_category_count integer;
BEGIN
  IF v_user_id IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_user_id) THEN
    RAISE EXCEPTION 'Only the selected campaign GM can import 24 Hour Market source rows.'
      USING ERRCODE = '42501';
  END IF;
  IF p_rows IS NULL OR jsonb_typeof(p_rows) <> 'array'
     OR jsonb_array_length(p_rows) < 1 OR jsonb_array_length(p_rows) > 5000 THEN
    RAISE EXCEPTION 'A source-row array containing 1 to 5000 rows is required.';
  END IF;
  IF p_catalog_items IS NOT NULL
     AND (jsonb_typeof(p_catalog_items) <> 'array'
       OR jsonb_array_length(p_catalog_items) > 2000) THEN
    RAISE EXCEPTION 'Catalog items must be an array containing no more than 2000 rows.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_rows) AS r(
      "sourceKey" text,
      "rollMin" integer,
      "rollMax" integer,
      category text,
      "resultText" text,
      "matchKind" text,
      "itemName" text,
      "priceMin" numeric,
      "priceMax" numeric,
      "matchData" jsonb
    )
    WHERE NULLIF(trim(r."sourceKey"), '') IS NULL
       OR r."rollMin" NOT BETWEEN 1 AND 100
       OR r."rollMax" NOT BETWEEN r."rollMin" AND 100
       OR r.category NOT IN (
         'food_drugs', 'personal_electronics', 'weapons_armor',
         'cyberware', 'clothing_fashionware', 'survival_gear'
       )
       OR NULLIF(trim(r."resultText"), '') IS NULL
       OR r."matchKind" NOT IN ('specific', 'generic', 'gm_choice', 'none')
       OR (r."priceMin" IS NOT NULL AND r."priceMin" < 0)
       OR (r."priceMax" IS NOT NULL AND r."priceMax" < 0)
       OR (r."priceMin" IS NOT NULL AND r."priceMax" IS NOT NULL
           AND r."priceMin" > r."priceMax")
       OR (r."matchKind" = 'specific' AND NULLIF(trim(r."itemName"), '') IS NULL)
       OR (r."matchData" IS NOT NULL AND jsonb_typeof(r."matchData") <> 'object')
  ) THEN
    RAISE EXCEPTION 'Source rows contain invalid ranges, categories, or match data.';
  END IF;

  IF (
    SELECT count(*) <> count(DISTINCT r."sourceKey")
    FROM jsonb_to_recordset(p_rows) AS r("sourceKey" text)
  ) THEN
    RAISE EXCEPTION 'Source keys must be unique within an import.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_rows) AS incoming(
      "sourceKey" text,
      "rollMin" integer,
      "rollMax" integer,
      category text
    )
    JOIN jsonb_to_recordset(p_rows) AS other(
      "sourceKey" text,
      "rollMin" integer,
      "rollMax" integer,
      category text
    )
      ON incoming.category = other.category
     AND incoming."sourceKey" < other."sourceKey"
     AND int4range(incoming."rollMin", incoming."rollMax", '[]')
         && int4range(other."rollMin", other."rollMax", '[]')
  ) THEN
    RAISE EXCEPTION 'Source rows contain overlapping d100 ranges for a category.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_rows) AS incoming(
      "sourceKey" text,
      "rollMin" integer,
      "rollMax" integer,
      category text
    )
    JOIN public.campaign_marketplace_24h_source_rows existing
      ON existing.campaign_id = p_campaign_id
     AND existing.category_key = incoming.category
     AND existing.source_key <> incoming."sourceKey"
     AND int4range(existing.roll_min, existing.roll_max, '[]')
         && int4range(incoming."rollMin", incoming."rollMax", '[]')
    WHERE existing.source_key NOT IN (
      SELECT r."sourceKey"
      FROM jsonb_to_recordset(p_rows) AS r("sourceKey" text)
    )
  ) THEN
    RAISE EXCEPTION 'Imported source ranges overlap existing campaign data.';
  END IF;

  IF p_catalog_items IS NOT NULL AND jsonb_array_length(p_catalog_items) > 0 THEN
    v_catalog_result := public.seed_campaign_marketplace_catalog(
      p_campaign_id,
      p_catalog_items
    );
  END IF;

  v_count := jsonb_array_length(p_rows);
  WITH parsed AS (
    SELECT
      trim(r."sourceKey") AS source_key,
      r."rollMin"::smallint AS roll_min,
      r."rollMax"::smallint AS roll_max,
      r.category AS category_key,
      trim(r."resultText") AS result_text,
      r."matchKind" AS match_kind,
      NULLIF(trim(r."itemName"), '') AS item_name,
      r."priceMin" AS price_min,
      r."priceMax" AS price_max,
      COALESCE(r."matchData", '{}'::jsonb) AS match_data
    FROM jsonb_to_recordset(p_rows) AS r(
      "sourceKey" text,
      "rollMin" integer,
      "rollMax" integer,
      category text,
      "resultText" text,
      "matchKind" text,
      "itemName" text,
      "priceMin" numeric,
      "priceMax" numeric,
      "matchData" jsonb
    )
  ),
  upserted AS (
    INSERT INTO public.campaign_marketplace_24h_source_rows (
      campaign_id, source_key, roll_min, roll_max, category_key,
      result_text, match_kind, item_name, price_min, price_max,
      match_data, created_by
    )
    SELECT
      p_campaign_id, source_key, roll_min, roll_max, category_key,
      result_text, match_kind, item_name, price_min, price_max,
      match_data, v_user_id
    FROM parsed
    ON CONFLICT (campaign_id, source_key) DO UPDATE
    SET roll_min = EXCLUDED.roll_min,
        roll_max = EXCLUDED.roll_max,
        category_key = EXCLUDED.category_key,
        result_text = EXCLUDED.result_text,
        match_kind = EXCLUDED.match_kind,
        item_name = EXCLUDED.item_name,
        price_min = EXCLUDED.price_min,
        price_max = EXCLUDED.price_max,
        match_data = EXCLUDED.match_data,
        created_by = EXCLUDED.created_by
    RETURNING 1
  )
  SELECT count(*)::integer INTO v_inserted FROM upserted;

  SELECT count(DISTINCT category_key)::integer
    INTO v_category_count
  FROM public.campaign_marketplace_24h_source_rows
  WHERE campaign_id = p_campaign_id;

  IF v_category_count <> 6 OR EXISTS (
    SELECT category_key
    FROM public.campaign_marketplace_24h_source_rows
    WHERE campaign_id = p_campaign_id
    GROUP BY category_key
    HAVING min(roll_min) <> 1
        OR max(roll_max) <> 100
        OR sum(roll_max - roll_min + 1) <> 100
  ) THEN
    RAISE EXCEPTION 'Each market category must cover every d100 result from 1 through 100 exactly once.';
  END IF;

  RETURN jsonb_build_object(
    'processed_count', v_count,
    'stored_count', v_inserted,
    'catalog_import', v_catalog_result
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_or_generate_campaign_marketplace_24h(
  p_campaign_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_snapshot public.campaign_marketplace_24h_snapshots%ROWTYPE;
  v_roll_count integer;
  v_d100 integer;
  v_roll_index integer;
  v_rule public.campaign_marketplace_24h_source_rows%ROWTYPE;
  v_item public.campaign_marketplace_items%ROWTYPE;
  v_entry_id uuid;
  v_roll_id uuid;
  v_matches integer;
  v_category_keys text[] := ARRAY[
    'food_drugs', 'personal_electronics', 'weapons_armor',
    'cyberware', 'clothing_fashionware', 'survival_gear'
  ];
  v_category text;
  v_item_category text;
  v_has_rules boolean;
  v_is_gm boolean;
BEGIN
  IF v_user_id IS NULL OR NOT public._is_user_campaign_member(p_campaign_id, v_user_id) THEN
    RAISE EXCEPTION 'You must be a campaign member to access this 24 Hour Market.'
      USING ERRCODE = '42501';
  END IF;
  v_is_gm := public._is_user_campaign_gm(p_campaign_id, v_user_id);

  PERFORM pg_advisory_xact_lock(hashtextextended(p_campaign_id::text, 24));

  SELECT *
  INTO v_snapshot
  FROM public.campaign_marketplace_24h_snapshots
  WHERE campaign_id = p_campaign_id AND status = 'active'
  ORDER BY generated_at DESC
  LIMIT 1
  FOR UPDATE;

  IF FOUND AND v_snapshot.expires_at <= now() THEN
    UPDATE public.campaign_marketplace_24h_snapshots
    SET status = 'expired'
    WHERE id = v_snapshot.id;
    v_snapshot := NULL;
  END IF;

  IF v_snapshot.id IS NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.campaign_marketplace_24h_source_rows
      WHERE campaign_id = p_campaign_id
    ) INTO v_has_rules;
    IF NOT v_has_rules THEN
      RAISE EXCEPTION 'The GM must import the campaign 24 Hour Market source table before stock can be generated.';
    END IF;

    v_roll_count := floor(random() * 10)::integer + 1;
    INSERT INTO public.campaign_marketplace_24h_snapshots (
      campaign_id, generated_by, roll_1d10, generated_at, expires_at, status
    )
    VALUES (p_campaign_id, v_user_id, v_roll_count, now(), now() + interval '24 hours', 'active')
    RETURNING * INTO v_snapshot;

    FOR v_roll_index IN 1..v_roll_count LOOP
      v_d100 := floor(random() * 100)::integer + 1;
      FOREACH v_category IN ARRAY v_category_keys LOOP
        SELECT *
        INTO v_rule
        FROM public.campaign_marketplace_24h_source_rows
        WHERE campaign_id = p_campaign_id
          AND category_key = v_category
          AND v_d100 BETWEEN roll_min AND roll_max
        LIMIT 1;

        IF NOT FOUND THEN
          INSERT INTO public.campaign_marketplace_24h_rolls (
            campaign_id, snapshot_id, roll_index, d100_result,
            category_key, result_text, outcome
          )
          VALUES (
            p_campaign_id, v_snapshot.id, v_roll_index, v_d100,
            v_category, 'No source row for this result', 'unmatched'
          );
          CONTINUE;
        END IF;

        v_matches := 0;
        v_roll_id := NULL;
        INSERT INTO public.campaign_marketplace_24h_rolls (
          campaign_id, snapshot_id, source_row_id, roll_index,
          d100_result, category_key, roll_min, roll_max,
          result_text, item_name, price_min, price_max, match_data, outcome
        )
        VALUES (
          p_campaign_id, v_snapshot.id, v_rule.id, v_roll_index,
          v_d100, v_category, v_rule.roll_min, v_rule.roll_max,
          v_rule.result_text, v_rule.item_name, v_rule.price_min,
          v_rule.price_max, v_rule.match_data,
          CASE v_rule.match_kind
            WHEN 'gm_choice' THEN 'gm_choice_pending'
            WHEN 'none' THEN 'unmatched'
            ELSE 'unmatched'
          END
        )
        RETURNING id INTO v_roll_id;

        IF v_rule.match_kind = 'gm_choice' OR v_rule.match_kind = 'none' THEN
          CONTINUE;
        END IF;

        v_item_category := CASE v_category
          WHEN 'food_drugs' THEN 'consumables'
          WHEN 'personal_electronics' THEN 'gear'
          WHEN 'weapons_armor' THEN NULL
          WHEN 'cyberware' THEN 'cyberware'
          WHEN 'clothing_fashionware' THEN 'clothing'
          WHEN 'survival_gear' THEN 'gear'
          ELSE NULL
        END;

        FOR v_item IN
          SELECT mi.*
          FROM public.campaign_marketplace_items mi
          WHERE mi.campaign_id = p_campaign_id
            AND mi.is_available = true
            AND (
              (v_category = 'weapons_armor'
                AND (
                  lower(COALESCE(mi.item_data->>'category', '')) IN ('weapons', 'weapon', 'armor')
                  OR lower(mi.item_type) LIKE '%attachment%'
                  OR lower(mi.item_type) LIKE '%ammunition%'
                  OR lower(mi.item_type) LIKE '%ammo%'
                ))
              OR
              (v_category <> 'weapons_armor'
                AND (
                  lower(COALESCE(mi.item_data->>'category', '')) = v_item_category
                  OR EXISTS (
                    SELECT 1
                    FROM jsonb_array_elements_text(
                      CASE
                        WHEN jsonb_typeof(v_rule.match_data->'itemCategories') = 'array'
                          THEN v_rule.match_data->'itemCategories'
                        ELSE '[]'::jsonb
                      END
                    ) AS match_category(value)
                    WHERE lower(trim(match_category.value)) =
                      lower(COALESCE(mi.item_data->>'category', ''))
                  )
                ))
            )
            AND COALESCE(mi.source_price, mi.price) >= COALESCE(v_rule.price_min, 0)
            AND (v_rule.price_max IS NULL OR COALESCE(mi.source_price, mi.price) <= v_rule.price_max)
            AND (
              COALESCE(v_rule.match_data->>'itemType', '') = ''
              OR lower(mi.item_type) = lower(v_rule.match_data->>'itemType')
            )
            AND (
              COALESCE(v_rule.match_data->>'sourceIdPrefix', '') = ''
              OR left(
                COALESCE(mi.item_data->>'catalogSourceId', ''),
                length(v_rule.match_data->>'sourceIdPrefix')
              ) = v_rule.match_data->>'sourceIdPrefix'
            )
            AND (
              (v_rule.match_kind = 'specific'
                AND (
                  lower(trim(mi.item_name)) = lower(trim(v_rule.item_name))
                  OR EXISTS (
                    SELECT 1
                    FROM jsonb_array_elements_text(
                      CASE
                        WHEN jsonb_typeof(v_rule.match_data->'itemTypes') = 'array'
                          THEN v_rule.match_data->'itemTypes'
                        ELSE '[]'::jsonb
                      END
                    ) AS match_reference(value)
                    WHERE lower(trim(match_reference.value)) IN (
                      lower(trim(COALESCE(mi.item_name, ''))),
                      lower(trim(COALESCE(mi.item_data->>'weaponType', ''))),
                      lower(trim(COALESCE(mi.item_data->'specs'->>'weapon type', ''))),
                      lower(trim(COALESCE(mi.item_data->>'style', '')))
                    )
                  )
                ))
              OR
              v_rule.match_kind = 'generic'
            )
          ORDER BY CASE
            WHEN v_rule.match_data->>'randomSingleMatch' = 'true' THEN random()
            ELSE 0::double precision
          END
          LIMIT CASE
            WHEN v_rule.match_data->>'randomSingleMatch' = 'true' THEN 1
            ELSE 2147483647
          END
        LOOP
          INSERT INTO public.campaign_marketplace_24h_entries (
            campaign_id, snapshot_id, merchandise_id, source_price, selling_price,
            merchandise_snapshot
          )
          VALUES (
            p_campaign_id,
            v_snapshot.id,
            v_item.id,
            COALESCE(v_item.source_price, v_item.price),
            round(COALESCE(v_item.source_price, v_item.price)),
            jsonb_build_object(
              'id', v_item.id,
              'item_name', v_item.item_name,
              'item_type', v_item.item_type,
              'description', COALESCE(v_item.description, ''),
              'category', v_item.item_data->>'category',
              'price', v_item.price,
              'image_url', v_item.image_url,
              'item_data', COALESCE(v_item.item_data, '{}'::jsonb)
            )
          )
          ON CONFLICT (snapshot_id, merchandise_id) DO NOTHING
          RETURNING id INTO v_entry_id;

          IF v_entry_id IS NULL THEN
            SELECT id INTO v_entry_id
            FROM public.campaign_marketplace_24h_entries
            WHERE snapshot_id = v_snapshot.id
              AND merchandise_id = v_item.id;
          END IF;

          INSERT INTO public.campaign_marketplace_24h_roll_matches (roll_id, entry_id)
          VALUES (v_roll_id, v_entry_id)
          ON CONFLICT DO NOTHING;
          v_matches := v_matches + 1;
          v_entry_id := NULL;
        END LOOP;

        IF v_matches > 0 THEN
          UPDATE public.campaign_marketplace_24h_rolls
          SET outcome = 'matched'
          WHERE id = v_roll_id;
        END IF;
      END LOOP;
    END LOOP;
  END IF;

  RETURN jsonb_build_object(
    'snapshot', CASE
      WHEN v_is_gm THEN to_jsonb(v_snapshot)
      ELSE to_jsonb(v_snapshot) - 'roll_1d10'
    END,
    'entries', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'entry', to_jsonb(e),
          'merchandise', e.merchandise_snapshot
        ) ORDER BY e.merchandise_snapshot->>'item_name'
      )
      FROM public.campaign_marketplace_24h_entries e
      WHERE e.snapshot_id = v_snapshot.id
    ), '[]'::jsonb),
    'rolls', CASE WHEN v_is_gm THEN COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'roll', to_jsonb(r),
            'matches', COALESCE((
              SELECT jsonb_agg(jsonb_build_object(
                'entry_id', rm.entry_id,
                'item_id', e.merchandise_id,
                'item_name', e.merchandise_snapshot->>'item_name'
              ) ORDER BY e.merchandise_snapshot->>'item_name')
              FROM public.campaign_marketplace_24h_roll_matches rm
              JOIN public.campaign_marketplace_24h_entries e ON e.id = rm.entry_id
              WHERE rm.roll_id = r.id
            ), '[]'::jsonb)
          ) ORDER BY r.roll_index, r.category_key
        )
        FROM public.campaign_marketplace_24h_rolls r
        WHERE r.snapshot_id = v_snapshot.id
      ), '[]'::jsonb)
      ELSE '[]'::jsonb
    END
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_campaign_marketplace_24h_choice_with_stock(
  p_campaign_id uuid,
  p_roll_id uuid,
  p_merchandise_id uuid,
  p_stock_quantity integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_roll public.campaign_marketplace_24h_rolls%ROWTYPE;
  v_item public.campaign_marketplace_items%ROWTYPE;
  v_entry_id uuid;
  v_item_category text;
BEGIN
  IF v_user_id IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_user_id) THEN
    RAISE EXCEPTION 'Only the campaign GM can resolve a 24 Hour Market choice.'
      USING ERRCODE = '42501';
  END IF;
  IF p_stock_quantity IS NULL OR p_stock_quantity < 1 THEN
    RAISE EXCEPTION 'GM-selected stock quantity must be at least one.';
  END IF;

  SELECT * INTO v_roll
  FROM public.campaign_marketplace_24h_rolls
  WHERE id = p_roll_id AND campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND OR v_roll.outcome <> 'gm_choice_pending' THEN
    RAISE EXCEPTION 'This GM Choice is no longer unresolved.';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM public.campaign_marketplace_24h_snapshots s
    WHERE s.id = v_roll.snapshot_id
      AND s.campaign_id = p_campaign_id
      AND s.status = 'active'
      AND s.expires_at > now()
  ) THEN
    RAISE EXCEPTION 'Expired market history cannot be changed.';
  END IF;

  SELECT * INTO v_item
  FROM public.campaign_marketplace_items
  WHERE id = p_merchandise_id
    AND campaign_id = p_campaign_id
    AND is_available = true
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected merchandise is unavailable in this campaign.';
  END IF;

  v_item_category := CASE v_roll.category_key
    WHEN 'food_drugs' THEN 'consumables'
    WHEN 'personal_electronics' THEN 'gear'
    WHEN 'weapons_armor' THEN NULL
    WHEN 'cyberware' THEN 'cyberware'
    WHEN 'clothing_fashionware' THEN 'clothing'
    WHEN 'survival_gear' THEN 'gear'
    ELSE NULL
  END;

  IF NOT (
    (
      v_roll.category_key = 'weapons_armor'
      AND (
        lower(COALESCE(v_item.item_data->>'category', '')) IN ('weapons', 'weapon', 'armor')
        OR lower(v_item.item_type) LIKE '%attachment%'
        OR lower(v_item.item_type) LIKE '%ammunition%'
        OR lower(v_item.item_type) LIKE '%ammo%'
      )
    )
    OR (
      v_roll.category_key <> 'weapons_armor'
      AND lower(COALESCE(v_item.item_data->>'category', '')) = v_item_category
    )
  )
  OR COALESCE(v_item.source_price, v_item.price) < COALESCE(v_roll.price_min, 0)
  OR (v_roll.price_max IS NOT NULL AND COALESCE(v_item.source_price, v_item.price) > v_roll.price_max)
  OR (
    COALESCE(v_roll.match_data->>'itemType', '') <> ''
    AND lower(v_item.item_type) <> lower(v_roll.match_data->>'itemType')
  )
  OR (
    v_roll.item_name IS NOT NULL
    AND lower(trim(v_item.item_name)) <> lower(trim(v_roll.item_name))
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements_text(
        CASE
          WHEN jsonb_typeof(v_roll.match_data->'itemTypes') = 'array'
            THEN v_roll.match_data->'itemTypes'
          ELSE '[]'::jsonb
        END
      ) AS match_reference(value)
      WHERE lower(trim(match_reference.value)) IN (
        lower(trim(COALESCE(v_item.item_name, ''))),
        lower(trim(COALESCE(v_item.item_data->>'weaponType', ''))),
        lower(trim(COALESCE(v_item.item_data->'specs'->>'weapon type', ''))),
        lower(trim(COALESCE(v_item.item_data->>'style', '')))
      )
    )
  ) THEN
    RAISE EXCEPTION 'Selected merchandise does not satisfy this source result.';
  END IF;

  INSERT INTO public.campaign_marketplace_24h_entries AS existing (
    campaign_id, snapshot_id, merchandise_id, source_price, selling_price,
    initial_stock, remaining_stock, stock_is_gm_set, merchandise_snapshot
  )
  VALUES (
    p_campaign_id, v_roll.snapshot_id, v_item.id,
    COALESCE(v_item.source_price, v_item.price),
    round(COALESCE(v_item.source_price, v_item.price)),
    p_stock_quantity, p_stock_quantity, true,
    jsonb_build_object(
      'id', v_item.id,
      'item_name', v_item.item_name,
      'item_type', v_item.item_type,
      'description', COALESCE(v_item.description, ''),
      'category', v_item.item_data->>'category',
      'price', v_item.price,
      'image_url', v_item.image_url,
      'item_data', COALESCE(v_item.item_data, '{}'::jsonb)
    )
  )
  ON CONFLICT (snapshot_id, merchandise_id) DO UPDATE
  SET initial_stock = existing.initial_stock + EXCLUDED.initial_stock,
      remaining_stock = existing.remaining_stock + EXCLUDED.remaining_stock,
      stock_is_gm_set = true
  RETURNING id INTO v_entry_id;
  IF v_entry_id IS NULL THEN
    SELECT id INTO v_entry_id
    FROM public.campaign_marketplace_24h_entries
    WHERE snapshot_id = v_roll.snapshot_id AND merchandise_id = v_item.id;
  END IF;

  INSERT INTO public.campaign_marketplace_24h_roll_matches (roll_id, entry_id)
  VALUES (v_roll.id, v_entry_id)
  ON CONFLICT DO NOTHING;

  UPDATE public.campaign_marketplace_24h_rolls
  SET outcome = 'gm_choice_resolved',
      selected_merchandise_id = v_item.id,
      resolved_by = v_user_id,
      resolved_at = now()
  WHERE id = v_roll.id;

  RETURN jsonb_build_object('success', true, 'entry_id', v_entry_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_campaign_marketplace_24h_choice(
  p_campaign_id uuid,
  p_roll_id uuid,
  p_merchandise_id uuid
)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.resolve_campaign_marketplace_24h_choice_with_stock(
    p_campaign_id, p_roll_id, p_merchandise_id, 1
  );
$$;

CREATE OR REPLACE FUNCTION public.skip_campaign_marketplace_24h_choice(
  p_campaign_id uuid,
  p_roll_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_snapshot_id uuid;
BEGIN
  IF v_user_id IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_user_id) THEN
    RAISE EXCEPTION 'Only the campaign GM can skip a 24 Hour Market choice.'
      USING ERRCODE = '42501';
  END IF;

  SELECT r.snapshot_id INTO v_snapshot_id
  FROM public.campaign_marketplace_24h_rolls r
  JOIN public.campaign_marketplace_24h_snapshots s ON s.id = r.snapshot_id
  WHERE r.id = p_roll_id
    AND r.campaign_id = p_campaign_id
    AND s.status = 'active'
    AND s.expires_at > now();
  IF v_snapshot_id IS NULL THEN
    RAISE EXCEPTION 'Expired market history cannot be changed.';
  END IF;

  UPDATE public.campaign_marketplace_24h_rolls
  SET outcome = 'gm_choice_skipped',
      resolved_by = v_user_id,
      resolved_at = now()
  WHERE id = p_roll_id
    AND campaign_id = p_campaign_id
    AND outcome = 'gm_choice_pending';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This GM Choice is no longer unresolved.';
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.purchase_campaign_marketplace_24h_entry_with_stock(
  p_campaign_id uuid,
  p_entry_id uuid,
  p_target_character_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_member_role text;
  v_is_gm boolean := false;
  v_character_id uuid;
  v_char public.campaign_characters%ROWTYPE;
  v_entry public.campaign_marketplace_24h_entries%ROWTYPE;
  v_snapshot public.campaign_marketplace_24h_snapshots%ROWTYPE;
  v_char_data jsonb;
  v_inventory jsonb;
  v_cash_text text;
  v_current_cash numeric;
  v_new_cash numeric;
  v_price integer;
  v_category text;
  v_is_weapon boolean;
  v_weapon_data jsonb;
  v_gear_data jsonb;
  v_weapons jsonb;
  v_gear jsonb;
  v_specs jsonb;
  v_notes text;
  v_weight numeric;
  v_armor_sp integer;
  v_armor_penalty numeric;
  v_damage text;
  v_rof_text text;
  v_hl_text text;
  v_hl integer := 0;
  v_hl_digits text;
  v_body_system text;
  v_purchase_snapshot jsonb;
  v_purchase_id uuid;
  v_remaining_stock integer;
  v_now_iso text;
BEGIN
  IF v_user_id IS NULL OR NOT public._is_user_campaign_member(p_campaign_id, v_user_id) THEN
    RAISE EXCEPTION 'You must be a campaign member to purchase from this market.'
      USING ERRCODE = '42501';
  END IF;

  SELECT cm.role
    INTO v_member_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id
    AND cm.user_id = v_user_id;
  v_is_gm := lower(trim(COALESCE(v_member_role, ''))) = 'gm';

  IF p_target_character_id IS NOT NULL THEN
    IF NOT v_is_gm THEN
      RAISE EXCEPTION 'Only the campaign GM can choose a purchase recipient.'
        USING ERRCODE = '42501';
    END IF;
    v_character_id := p_target_character_id;
  ELSE
    IF v_is_gm THEN
      RAISE EXCEPTION 'GMs must select a Player Character recipient.';
    END IF;
    SELECT ac.character_id
      INTO v_character_id
    FROM public.campaign_member_active_characters ac
    WHERE ac.campaign_id = p_campaign_id
      AND ac.user_id = v_user_id
    FOR UPDATE;
    IF v_character_id IS NULL THEN
      RAISE EXCEPTION 'Select an active Player Character before purchasing.';
    END IF;
  END IF;

  SELECT *
    INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = v_character_id
    AND cc.campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The selected Player Character is not in this campaign.';
  END IF;
  IF lower(trim(COALESCE(v_char.character_type, ''))) <> 'pc' THEN
    RAISE EXCEPTION 'Marketplace purchases can only target Player Characters.';
  END IF;
  IF NOT v_is_gm AND v_char.owner_user_id IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'You can only purchase for a Player Character that you own.'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_entry
  FROM public.campaign_marketplace_24h_entries
  WHERE id = p_entry_id AND campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND OR v_entry.remaining_stock <= 0 THEN
    RAISE EXCEPTION 'This item is sold out or unavailable.';
  END IF;

  SELECT * INTO v_snapshot
  FROM public.campaign_marketplace_24h_snapshots
  WHERE id = v_entry.snapshot_id
    AND campaign_id = p_campaign_id
    AND status = 'active'
    AND expires_at > now()
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This market snapshot has expired.';
  END IF;

  IF jsonb_typeof(v_entry.merchandise_snapshot) <> 'object'
     OR NULLIF(trim(v_entry.merchandise_snapshot->>'item_name'), '') IS NULL THEN
    RAISE EXCEPTION 'This market entry has incomplete item data and cannot be purchased.';
  END IF;

  v_price := round(v_entry.selling_price)::integer;
  v_char_data := COALESCE(v_char.character_data, '{}'::jsonb);
  IF jsonb_typeof(v_char_data) <> 'object' THEN
    RAISE EXCEPTION 'The selected character data is malformed; no purchase was made.';
  END IF;
  IF v_char_data ? 'inventory'
     AND jsonb_typeof(v_char_data->'inventory') <> 'object' THEN
    RAISE EXCEPTION 'The selected character has malformed inventory data; no purchase was made.';
  END IF;
  IF v_char_data ? 'weapons'
     AND jsonb_typeof(v_char_data->'weapons') <> 'array' THEN
    RAISE EXCEPTION 'The selected character has malformed weapon data; no purchase was made.';
  END IF;
  v_inventory := COALESCE(v_char_data->'inventory', '{}'::jsonb);
  v_cash_text := NULLIF(trim(COALESCE(v_inventory->>'cash', '')), '');
  IF v_cash_text IS NOT NULL AND v_cash_text !~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    RAISE EXCEPTION 'The selected character has an invalid eurobucks balance; no purchase was made.';
  END IF;
  v_current_cash := CASE
    WHEN v_cash_text IS NOT NULL AND v_cash_text ~ '^-?[0-9]+(\.[0-9]+)?$'
      THEN v_cash_text::numeric
    ELSE 0
  END;
  IF v_current_cash < v_price THEN
    RAISE EXCEPTION 'Insufficient eurobucks: % eb available, % eb required.', v_current_cash, v_price;
  END IF;
  v_new_cash := v_current_cash - v_price;
  v_now_iso := to_char(timezone('UTC', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');

  v_category := lower(trim(COALESCE(
    v_entry.merchandise_snapshot->>'category',
    v_entry.merchandise_snapshot->'item_data'->>'category',
    'other'
  )));
  v_specs := COALESCE(v_entry.merchandise_snapshot->'item_data'->'specs', '{}'::jsonb);
  v_notes := COALESCE(
    NULLIF(v_entry.merchandise_snapshot->>'description', ''),
    v_entry.merchandise_snapshot->>'item_type',
    ''
  );
  v_weapons := CASE
    WHEN jsonb_typeof(v_char_data->'weapons') = 'array' THEN v_char_data->'weapons'
    ELSE '[]'::jsonb
  END;
  v_gear := CASE
    WHEN jsonb_typeof(v_inventory->'gear') = 'array' THEN v_inventory->'gear'
    ELSE '[]'::jsonb
  END;
  IF v_inventory ? 'gear'
     AND jsonb_typeof(v_inventory->'gear') <> 'array' THEN
    RAISE EXCEPTION 'The selected character has malformed gear data; no purchase was made.';
  END IF;

  v_is_weapon := v_category IN ('weapon', 'weapons');
  IF v_is_weapon THEN
    v_damage := COALESCE(
      NULLIF(v_entry.merchandise_snapshot->'item_data'->>'damage', ''),
      NULLIF(v_specs->>'damage', ''),
      NULLIF(v_specs->>'single shot damage', '')
    );
    v_rof_text := COALESCE(
      NULLIF(v_entry.merchandise_snapshot->'item_data'->>'rof', ''),
      NULLIF(v_specs->>'rof', ''),
      NULLIF(v_specs->>'rate of fire', '')
    );
    IF v_damage IS NULL OR v_rof_text IS NULL OR v_rof_text !~ '^[0-9]+$' THEN
      RAISE EXCEPTION 'Weapon data is incomplete; the GM must correct its source catalog record before it can be purchased.';
    END IF;

    IF COALESCE(v_specs->>'magazine', v_specs->>'standard magazine', '') = ''
       AND lower(COALESCE(v_entry.merchandise_snapshot->>'item_type', '')) NOT LIKE '%melee%' THEN
      RAISE EXCEPTION 'Weapon magazine data is incomplete; the GM must correct its source catalog record before it can be purchased.';
    END IF;

    IF COALESCE(v_entry.merchandise_snapshot->'item_data'->>'weightKg', '') ~ '^[0-9]+(\.[0-9]+)?$' THEN
      v_weight := (v_entry.merchandise_snapshot->'item_data'->>'weightKg')::numeric;
    ELSE
      v_weight := NULL;
    END IF;

    v_weapon_data := jsonb_strip_nulls(jsonb_build_object(
      'id', 'mkt_24h_wpn_' || replace(gen_random_uuid()::text, '-', ''),
      'name', v_entry.merchandise_snapshot->>'item_name',
      'dmg', v_damage,
      'ammo', COALESCE(
        v_entry.merchandise_snapshot->'item_data'->>'magazineCapacity',
        v_specs->>'magazine',
        v_specs->>'standard magazine',
        'N/A'
      ),
      'rof', v_rof_text::integer,
      'notes', v_notes,
      'type', v_entry.merchandise_snapshot->>'item_type',
      'weightKg', v_weight,
      'status', 'Stashed',
      'rarity', v_entry.merchandise_snapshot->'item_data'->>'rarity',
      'specs', jsonb_strip_nulls(jsonb_build_object(
        'damage', v_damage,
        'range', COALESCE(
          NULLIF(v_entry.merchandise_snapshot->'item_data'->>'range', ''),
          NULLIF(v_specs->>'range', '')
        ),
        'rof', v_rof_text,
        'magazine', COALESCE(
          NULLIF(v_entry.merchandise_snapshot->'item_data'->>'magazineCapacity', ''),
          NULLIF(v_specs->>'magazine', ''),
          NULLIF(v_specs->>'standard magazine', '')
        ),
        'caliber', NULLIF(v_entry.merchandise_snapshot->'item_data'->>'caliber', ''),
        'weight', CASE WHEN v_weight IS NULL THEN NULL ELSE v_weight::text || ' kg' END
      )),
      'mods', COALESCE(v_entry.merchandise_snapshot->'item_data'->'availableAttachments', '[]'::jsonb),
      'attachments', '{}'::jsonb,
      'condition', 100
    ));
    v_weapons := v_weapons || jsonb_build_array(v_weapon_data);
    v_char_data := jsonb_set(v_char_data, '{weapons}', v_weapons, true);
  ELSIF v_category = 'cyberware' THEN
    v_hl_text := COALESCE(v_entry.merchandise_snapshot->'item_data'->>'humanityLoss', '0');
    v_hl_digits := substring(v_hl_text from '^\s*(\d+)');
    IF v_hl_digits IS NOT NULL THEN
      v_hl := v_hl_digits::integer;
    END IF;
    v_body_system := COALESCE(
      NULLIF(v_entry.merchandise_snapshot->'item_data'->>'bodySystem', ''),
      'internalCyberware'
    );
    INSERT INTO public.character_cybernetic_assets (
      campaign_id, character_id, owner_user_id, marketplace_item_id,
      item_name, body_system, slot_type, status, purchase_type,
      unit_price, humanity_loss, armor_sp, item_snapshot
    )
    VALUES (
      p_campaign_id, v_char.id, v_char.owner_user_id, v_entry.merchandise_id,
      v_entry.merchandise_snapshot->>'item_name',
      v_body_system,
      COALESCE(
        NULLIF(v_entry.merchandise_snapshot->'item_data'->>'cyberwareSlot', ''),
        NULLIF(v_entry.merchandise_snapshot->>'item_type', ''),
        'option'
      ),
      'owned_ready',
      'full',
      v_price,
      v_hl,
      0,
      v_entry.merchandise_snapshot || jsonb_build_object('price', v_price)
    );
  ELSE
    IF COALESCE(v_entry.merchandise_snapshot->'item_data'->>'weightKg', '') ~ '^[0-9]+(\.[0-9]+)?$' THEN
      v_weight := (v_entry.merchandise_snapshot->'item_data'->>'weightKg')::numeric;
    ELSE
      v_weight := NULL;
    END IF;

    v_armor_sp := CASE
      WHEN COALESCE(v_entry.merchandise_snapshot->'item_data'->>'stoppingPower', '') ~ '^[0-9]+$'
        THEN (v_entry.merchandise_snapshot->'item_data'->>'stoppingPower')::integer
      ELSE NULL
    END;
    v_armor_penalty := CASE
      WHEN COALESCE(v_entry.merchandise_snapshot->'item_data'->>'armorPenalty', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
        THEN (v_entry.merchandise_snapshot->'item_data'->>'armorPenalty')::numeric
      ELSE NULL
    END;

    v_gear_data := jsonb_strip_nulls(jsonb_build_object(
      'id', 'mkt_24h_gear_' || replace(gen_random_uuid()::text, '-', ''),
      'item', v_entry.merchandise_snapshot->>'item_name',
      'notes', v_notes,
      'category', CASE
        WHEN v_category IN ('armor', 'clothing', 'consumables') THEN v_category
        WHEN v_category IN ('gear', 'tools') THEN 'tools'
        ELSE 'misc'
      END,
      'type', v_entry.merchandise_snapshot->>'item_type',
      'qty', 1,
      'weightKg', v_weight,
      'price', v_price,
      'isEquipped', false,
      'rarity', v_entry.merchandise_snapshot->'item_data'->>'rarity',
      'armorSp', v_armor_sp,
      'armorPenalty', v_armor_penalty,
      'specs', v_specs,
      'mods', '[]'::jsonb,
      'condition', 100,
      'iconType', v_category
    ));
    v_gear := v_gear || jsonb_build_array(v_gear_data);
    v_inventory := jsonb_set(v_inventory, '{gear}', v_gear, true);
  END IF;

  v_inventory := jsonb_set(v_inventory, '{cash}', to_jsonb(v_new_cash), true);
  v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);
  v_char_data := jsonb_set(v_char_data, '{lastModified}', to_jsonb(v_now_iso), true);
  UPDATE public.campaign_characters
  SET character_data = v_char_data, updated_at = now()
  WHERE id = v_char.id AND campaign_id = p_campaign_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The selected character could not be updated.';
  END IF;

  UPDATE public.campaign_marketplace_24h_entries
  SET remaining_stock = remaining_stock - 1
  WHERE id = v_entry.id AND remaining_stock > 0
  RETURNING remaining_stock INTO v_remaining_stock;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This item was purchased by another campaign member.';
  END IF;

  v_purchase_snapshot := v_entry.merchandise_snapshot || jsonb_build_object(
    'character_name', v_char.character_name,
    'source', '24_hour_market',
    'source_price', v_entry.source_price,
    'price', v_price,
    'market_selling_price', v_price,
    'remaining_stock', v_remaining_stock
  );
  INSERT INTO public.campaign_marketplace_purchases (
    campaign_id, item_id, character_id, buyer_user_id,
    item_snapshot, quantity, unit_price, total_price,
    market_snapshot_id, market_entry_id, purchased_at
  )
  VALUES (
    p_campaign_id, v_entry.merchandise_id, v_char.id, v_user_id,
    v_purchase_snapshot, 1, v_price, v_price,
    v_entry.snapshot_id, v_entry.id, now()
  )
  RETURNING id INTO v_purchase_id;

  RETURN jsonb_build_object(
    'success', true,
    'purchase_id', v_purchase_id,
    'character_id', v_char.id,
    'character_name', v_char.character_name,
    'total_price', v_price,
    'market_snapshot_id', v_entry.snapshot_id,
    'market_entry_id', v_entry.id,
    'remaining_stock', v_remaining_stock
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.purchase_campaign_marketplace_24h_entry(
  p_campaign_id uuid,
  p_entry_id uuid,
  p_target_character_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.purchase_campaign_marketplace_24h_entry_with_stock(
    p_campaign_id, p_entry_id, p_target_character_id
  );
$$;

REVOKE ALL ON FUNCTION public._set_campaign_marketplace_24h_entry_stock() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.import_campaign_marketplace_24h_source_rows(uuid, jsonb, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_or_generate_campaign_marketplace_24h(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.resolve_campaign_marketplace_24h_choice(uuid, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.resolve_campaign_marketplace_24h_choice_with_stock(uuid, uuid, uuid, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.skip_campaign_marketplace_24h_choice(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.purchase_campaign_marketplace_24h_entry(uuid, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.purchase_campaign_marketplace_24h_entry_with_stock(uuid, uuid, uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.import_campaign_marketplace_24h_source_rows(uuid, jsonb, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_or_generate_campaign_marketplace_24h(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_campaign_marketplace_24h_choice(uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_campaign_marketplace_24h_choice_with_stock(uuid, uuid, uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.skip_campaign_marketplace_24h_choice(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_campaign_marketplace_24h_entry(uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_campaign_marketplace_24h_entry_with_stock(uuid, uuid, uuid) TO authenticated;
