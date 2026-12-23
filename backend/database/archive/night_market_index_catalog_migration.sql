-- ==============================================================================
-- CYBERPUNK RED BUDDY // NIGHT MARKET INDEX v1.1 UNIFIED CATALOG MIGRATION
-- ==============================================================================
-- Safe, additive, idempotent SQL migration for Supabase PostgreSQL.
-- Preserves existing campaigns, items, 24 Hour Market snapshots, and purchases.
--
-- Architecture:
--   1. public.campaign_marketplace_items is the single main Marketplace table
--      storing all campaign items (Core Rulebook + RTG-CPR-DLC-NightMarketIndexv1.1
--      + GM custom items).
--   2. public.campaign_marketplace_24h_entries stores ONLY the rolled 24 Hour
--      Market selection referencing public.campaign_marketplace_items(id) based
--      on the established d100 rules in campaign_marketplace_24h_source_rows.
--
-- Run in Supabase Dashboard -> SQL Editor -> New Query AFTER:
--   - marketplace_and_gm_tools_migration.sql
--   - marketplace_catalog_seed_migration.sql
--   - marketplace_24_hour_migration.sql
--   - marketplace_food_drugs_migration.sql
--   - marketplace_24_hour_stock_migration.sql
-- ==============================================================================

COMMENT ON TABLE public.campaign_marketplace_items IS
  'Main campaign Marketplace item catalog storing all Core Rulebook, Night Market Index v1.1, and GM custom items.';

COMMENT ON TABLE public.campaign_marketplace_24h_entries IS
  'Selected subset of public.campaign_marketplace_items rolled into an active/historical 24 Hour Market snapshot.';

CREATE INDEX IF NOT EXISTS idx_campaign_marketplace_items_nmi_section
  ON public.campaign_marketplace_items (campaign_id, (item_data ->> 'nmiSection'))
  WHERE item_data ? 'nmiSection';

CREATE INDEX IF NOT EXISTS idx_campaign_marketplace_items_category_key
  ON public.campaign_marketplace_items (campaign_id, (item_data ->> 'category'));

-- Upgrade seed_campaign_marketplace_catalog batch cap from 2000 -> 5000 while keeping
-- campaign-scoped GM authorization and idempotent deduplication intact.
DROP FUNCTION IF EXISTS public.seed_campaign_marketplace_catalog(uuid, jsonb);

CREATE OR REPLACE FUNCTION public.seed_campaign_marketplace_catalog(
  p_campaign_id uuid,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_total integer;
  v_inserted integer;
  v_imported_categories jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to seed a Marketplace catalog.'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.campaign_members cm
    WHERE cm.campaign_id = p_campaign_id
      AND cm.user_id = v_user_id
      AND lower(trim(COALESCE(cm.role, ''))) = 'gm'
  ) THEN
    RAISE EXCEPTION 'Only the GM of the selected campaign can seed its Marketplace.'
      USING ERRCODE = '42501';
  END IF;

  IF p_campaign_id IS NULL
     OR p_items IS NULL
     OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0
     OR jsonb_array_length(p_items) > 5000 THEN
    RAISE EXCEPTION 'A campaign and between 1 and 5000 catalog items are required.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items) AS item(
      "sourceId" text,
      "seedCategory" text,
      "itemName" text,
      "itemType" text,
      category text,
      description text,
      price numeric,
      "itemData" jsonb,
      "imageUrl" text,
      "isAvailable" boolean
    )
    WHERE NULLIF(trim(item."sourceId"), '') IS NULL
       OR length(item."sourceId") > 200
       OR item."seedCategory" IS NULL
       OR item."seedCategory" NOT IN (
         'weapons',
         'armor',
         'cyberware',
         'clothing_fashion',
         'gear_general',
         'ammunition_accessories',
         'medical_consumables',
         'miscellaneous'
       )
       OR NULLIF(trim(item."itemName"), '') IS NULL
       OR NULLIF(trim(item."itemType"), '') IS NULL
       OR item.category IS NULL
       OR item.category NOT IN (
         'weapons',
         'armor',
         'clothing',
         'gear',
         'cyberware',
         'consumables',
         'vehicles',
         'other'
       )
       OR item.description IS NULL
       OR item.price IS NULL
       OR item.price < 0
       OR item."itemData" IS NULL
       OR jsonb_typeof(item."itemData") <> 'object'
       OR item."isAvailable" IS NULL
  ) THEN
    RAISE EXCEPTION 'Catalog contains an item with invalid or incomplete fields.';
  END IF;

  IF (
    SELECT count(*) <> count(DISTINCT item."sourceId")
    FROM jsonb_to_recordset(p_items) AS item("sourceId" text)
  ) THEN
    RAISE EXCEPTION 'Catalog source identifiers must be unique within an import.';
  END IF;

  v_total := jsonb_array_length(p_items);

  WITH parsed AS (
    SELECT
      trim(item."sourceId") AS source_id,
      item."seedCategory" AS seed_category,
      trim(item."itemName") AS item_name,
      trim(item."itemType") AS item_type,
      item.category,
      trim(item.description) AS description,
      round(item.price)::integer AS price,
      item."itemData" AS item_data,
      NULLIF(trim(item."imageUrl"), '') AS image_url,
      item."isAvailable" AS is_available
    FROM jsonb_to_recordset(p_items) AS item(
      "sourceId" text,
      "seedCategory" text,
      "itemName" text,
      "itemType" text,
      category text,
      description text,
      price numeric,
      "itemData" jsonb,
      "imageUrl" text,
      "isAvailable" boolean
    )
  ),
  inserted AS (
    INSERT INTO public.campaign_marketplace_items (
      campaign_id,
      item_name,
      item_type,
      description,
      price,
      item_data,
      image_url,
      is_available,
      created_by
    )
    SELECT
      p_campaign_id,
      item.item_name,
      item.item_type,
      item.description,
      item.price,
      item.item_data || jsonb_build_object(
        'category', item.category,
        'catalogSourceId', item.source_id,
        'catalogSeedCategory', item.seed_category
      ),
      item.image_url,
      item.is_available,
      v_user_id
    FROM parsed item
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.campaign_marketplace_items existing
      WHERE existing.campaign_id = p_campaign_id
        AND lower(trim(existing.item_name)) = lower(trim(item.item_name))
        AND lower(COALESCE(existing.item_data ->> 'category', '')) = item.category
        AND NOT (COALESCE(existing.item_data, '{}'::jsonb) ? 'catalogSourceId')
    )
    ON CONFLICT (
      campaign_id,
      (item_data ->> 'catalogSourceId')
    )
    WHERE item_data ? 'catalogSourceId'
    DO NOTHING
    RETURNING item_data ->> 'catalogSeedCategory' AS seed_category
  ),
  inserted_summary AS (
    SELECT count(*)::integer AS inserted_count FROM inserted
  ),
  categories_summary AS (
    SELECT COALESCE(
      jsonb_agg(category ORDER BY category),
      '[]'::jsonb
    ) AS categories
    FROM (
      SELECT DISTINCT seed_category AS category
      FROM inserted
    ) imported_categories
  )
  SELECT inserted_summary.inserted_count, categories_summary.categories
    INTO v_inserted, v_imported_categories
  FROM inserted_summary
  CROSS JOIN categories_summary;

  RETURN jsonb_build_object(
    'inserted_count', v_inserted,
    'skipped_count', v_total - v_inserted,
    'failed_count', 0,
    'imported_categories', v_imported_categories
  );
END;
$$;

REVOKE ALL ON FUNCTION public.seed_campaign_marketplace_catalog(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seed_campaign_marketplace_catalog(uuid, jsonb) TO authenticated;

-- Upgrade import_campaign_marketplace_24h_source_rows batch cap (2000 -> 5000)
DROP FUNCTION IF EXISTS public.import_campaign_marketplace_24h_source_rows(uuid, jsonb, jsonb);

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
       OR jsonb_array_length(p_catalog_items) > 5000) THEN
    RAISE EXCEPTION 'Catalog items must be an array containing no more than 5000 rows.';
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

REVOKE ALL ON FUNCTION public.import_campaign_marketplace_24h_source_rows(uuid, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_campaign_marketplace_24h_source_rows(uuid, jsonb, jsonb) TO authenticated;

-- Upgrade get_or_generate_campaign_marketplace_24h so NMI items in campaign_marketplace_items
-- participate cleanly in the 6 Night Market shelf categories via marketShelfCategory.
DROP FUNCTION IF EXISTS public.get_or_generate_campaign_marketplace_24h(uuid);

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
            AND (
              v_category NOT IN ('personal_electronics', 'survival_gear')
              OR NULLIF(lower(trim(COALESCE(mi.item_data->>'marketShelfCategory', ''))), '') IS NULL
              OR lower(trim(mi.item_data->>'marketShelfCategory')) = v_category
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

REVOKE ALL ON FUNCTION public.get_or_generate_campaign_marketplace_24h(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_or_generate_campaign_marketplace_24h(uuid) TO authenticated;
