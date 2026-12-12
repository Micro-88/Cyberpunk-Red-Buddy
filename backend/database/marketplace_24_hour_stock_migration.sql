BEGIN;

ALTER TABLE public.campaign_marketplace_24h_entries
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
REVOKE ALL ON FUNCTION public.resolve_campaign_marketplace_24h_choice(uuid, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.resolve_campaign_marketplace_24h_choice_with_stock(uuid, uuid, uuid, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.purchase_campaign_marketplace_24h_entry(uuid, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.purchase_campaign_marketplace_24h_entry_with_stock(uuid, uuid, uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.resolve_campaign_marketplace_24h_choice(uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_campaign_marketplace_24h_choice_with_stock(uuid, uuid, uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_campaign_marketplace_24h_entry(uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_campaign_marketplace_24h_entry_with_stock(uuid, uuid, uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
