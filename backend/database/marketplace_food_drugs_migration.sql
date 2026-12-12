-- Supports roleplay food rows and random matching from the bundled Street Drugs table.
-- Apply after marketplace_24_hour_migration.sql.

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

REVOKE ALL ON FUNCTION public.get_or_generate_campaign_marketplace_24h(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_or_generate_campaign_marketplace_24h(uuid) TO authenticated;
