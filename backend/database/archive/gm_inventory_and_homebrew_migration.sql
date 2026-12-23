-- ==============================================================================
-- CYBERPUNK RED BUDDY // GM INVENTORY MANAGEMENT, HOMEBREW & 24H PURCHASE FIXES
-- ==============================================================================
-- Safe, additive, idempotent SQL migration for Supabase PostgreSQL.
--
-- Covers:
--   1. Accurate Cyberware body_system helper + Vehicle category fix on 24h Market purchase
--   2. Safe fallback weapon stats on 24h purchase & backfill for NMI weapons
--   3. GM Give Item RPC (gm_give_marketplace_item_to_character) for PCs & NPCs
--      covering Cybernetics, Weapons, Vehicles, Armor, Gear, Clothing, Consumables
--   4. GM Remove Item RPC (gm_remove_character_item) covering Weapons, Cybernetics
--      (assets + installed slots), Vehicles, Armor (including equipped slots), Gear & Ammo
--
-- Run in Supabase Dashboard -> SQL Editor -> New Query AFTER:
--   - cybernetics_system_migration.sql
--   - marketplace_24_hour_stock_migration.sql
--   - night_market_index_catalog_migration.sql
-- ==============================================================================

CREATE OR REPLACE FUNCTION public._infer_marketplace_body_system(
  p_item_data jsonb,
  p_item_type text,
  p_item_name text
)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_explicit text := trim(COALESCE(p_item_data->>'bodySystem', ''));
  v_slot text := lower(trim(COALESCE(p_item_data->>'cyberwareSlot', p_item_type, '')));
  v_name text := lower(trim(COALESCE(p_item_name, '')));
BEGIN
  IF v_explicit IN (
    'neuralLink', 'cyberaudioSuite', 'rightCybereye', 'leftCybereye',
    'rightCyberarm', 'leftCyberarm', 'rightCyberleg', 'leftCyberleg',
    'internalCyberware', 'externalCyberware', 'fashionware', 'borgware'
  ) THEN
    RETURN v_explicit;
  END IF;

  IF v_slot ~ '(borgware|fbc)' THEN RETURN 'borgware'; END IF;
  IF v_slot ~ 'cyberaudio' THEN RETURN 'cyberaudioSuite'; END IF;
  IF v_slot ~ '(cyberoptic|cybereye)' THEN RETURN 'rightCybereye'; END IF;
  IF v_slot ~ '(neural|chipware)' THEN RETURN 'neuralLink'; END IF;
  IF v_slot ~ 'fashionware' THEN RETURN 'fashionware'; END IF;
  IF v_slot ~ 'external' THEN RETURN 'externalCyberware'; END IF;
  IF v_slot ~ '(cyberlimb|cyberarm|cyberleg|cyberfinger|enhancement|alternative)' THEN
    IF v_name ~ '(leg|foot|feet|talon|skate|web|jump|skydriver|romanova|cyberchair)' THEN
      RETURN 'rightCyberleg';
    END IF;
    RETURN 'rightCyberarm';
  END IF;
  RETURN 'internalCyberware';
END;
$$;

-- Backfill any previously seeded NMI weapons that lacked baseline damage/rof/magazine specs
UPDATE public.campaign_marketplace_items mi
SET item_data = mi.item_data || CASE lower(COALESCE(mi.item_data->>'weaponType', mi.item_type))
  WHEN 'medium pistol' THEN '{"damage":"2D6","rof":2,"magazineCapacity":"12","range":"Medium (0-25m)"}'::jsonb
  WHEN 'heavy pistol' THEN '{"damage":"3D6","rof":2,"magazineCapacity":"8","range":"Medium (0-25m)"}'::jsonb
  WHEN 'very heavy pistol' THEN '{"damage":"4D6","rof":1,"magazineCapacity":"8","range":"Medium (0-25m)"}'::jsonb
  WHEN 'smg' THEN '{"damage":"2D6","rof":1,"magazineCapacity":"30","range":"Close (0-12m)"}'::jsonb
  WHEN 'heavy smg' THEN '{"damage":"3D6","rof":1,"magazineCapacity":"40","range":"Close (0-12m)"}'::jsonb
  WHEN 'shotgun' THEN '{"damage":"5D6","rof":1,"magazineCapacity":"4","range":"Close (0-12m)"}'::jsonb
  WHEN 'assault rifle' THEN '{"damage":"5D6","rof":1,"magazineCapacity":"25","range":"Medium (0-50m)"}'::jsonb
  WHEN 'sniper rifle' THEN '{"damage":"5D6","rof":1,"magazineCapacity":"4","range":"Long (51-400m)"}'::jsonb
  WHEN 'bows & crossbows' THEN '{"damage":"4D6","rof":1,"magazineCapacity":"1","range":"Medium (0-50m)"}'::jsonb
  WHEN 'grenade launcher' THEN '{"damage":"6D6","rof":1,"magazineCapacity":"2","range":"Long (26-100m)"}'::jsonb
  WHEN 'rocket launcher' THEN '{"damage":"8D6","rof":1,"magazineCapacity":"1","range":"Long (51-200m)"}'::jsonb
  WHEN 'light melee weapon' THEN '{"damage":"1D6","rof":2,"magazineCapacity":"N/A","range":"Melee"}'::jsonb
  WHEN 'medium melee weapon' THEN '{"damage":"2D6","rof":2,"magazineCapacity":"N/A","range":"Melee"}'::jsonb
  WHEN 'heavy melee weapon' THEN '{"damage":"3D6","rof":2,"magazineCapacity":"N/A","range":"Melee"}'::jsonb
  WHEN 'very heavy melee weapon' THEN '{"damage":"4D6","rof":1,"magazineCapacity":"N/A","range":"Melee"}'::jsonb
  WHEN 'thrown weapon' THEN '{"damage":"2D6","rof":2,"magazineCapacity":"1","range":"Close (0-25m)"}'::jsonb
  WHEN 'explosives' THEN '{"damage":"8D6","rof":1,"magazineCapacity":"1","range":"Placed"}'::jsonb
  WHEN 'grenades' THEN '{"damage":"6D6","rof":1,"magazineCapacity":"1","range":"Close (0-25m)"}'::jsonb
  ELSE '{"damage":"3D6","rof":1,"magazineCapacity":"N/A","range":"Standard"}'::jsonb
END
WHERE lower(COALESCE(mi.item_data->>'category', '')) IN ('weapon', 'weapons')
  AND COALESCE(NULLIF(mi.item_data->>'damage', ''), '') = '';

-- Update 24 Hour Market purchase RPC: preserve 'vehicles' category, infer body_system cleanly,
-- and provide graceful fallbacks for NMI / homebrew weapons.
DROP FUNCTION IF EXISTS public.purchase_campaign_marketplace_24h_entry(uuid, uuid, uuid);
DROP FUNCTION IF EXISTS public.purchase_campaign_marketplace_24h_entry_with_stock(uuid, uuid, uuid);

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
  v_rof integer;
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
      NULLIF(v_specs->>'single shot damage', ''),
      '3D6'
    );
    v_rof_text := COALESCE(
      NULLIF(v_entry.merchandise_snapshot->'item_data'->>'rof', ''),
      NULLIF(v_specs->>'rof', ''),
      NULLIF(v_specs->>'rate of fire', ''),
      '1'
    );
    v_rof := CASE WHEN v_rof_text ~ '^[0-9]+$' THEN GREATEST(1, v_rof_text::integer) ELSE 1 END;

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
        NULLIF(v_entry.merchandise_snapshot->'item_data'->>'magazineCapacity', ''),
        NULLIF(v_specs->>'magazine', ''),
        NULLIF(v_specs->>'standard magazine', ''),
        'N/A'
      ),
      'rof', v_rof,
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
        'rof', v_rof::text,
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
    v_body_system := public._infer_marketplace_body_system(
      COALESCE(v_entry.merchandise_snapshot->'item_data', '{}'::jsonb),
      v_entry.merchandise_snapshot->>'item_type',
      v_entry.merchandise_snapshot->>'item_name'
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
        WHEN v_category IN ('armor', 'clothing', 'consumables', 'vehicles') THEN v_category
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

REVOKE ALL ON FUNCTION public.purchase_campaign_marketplace_24h_entry(uuid, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.purchase_campaign_marketplace_24h_entry_with_stock(uuid, uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purchase_campaign_marketplace_24h_entry(uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_campaign_marketplace_24h_entry_with_stock(uuid, uuid, uuid) TO authenticated;

-- ============================================================================
-- GM GIVE ITEM TO CHARACTER (PC OR NPC, NO EB COST)
-- ============================================================================
DROP FUNCTION IF EXISTS public.gm_give_marketplace_item_to_character(uuid, uuid, uuid, integer);

CREATE OR REPLACE FUNCTION public.gm_give_marketplace_item_to_character(
  p_campaign_id uuid,
  p_character_id uuid,
  p_item_id uuid,
  p_quantity integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_qty integer := GREATEST(1, LEAST(99, COALESCE(p_quantity, 1)));
  v_char public.campaign_characters%ROWTYPE;
  v_item public.campaign_marketplace_items%ROWTYPE;
  v_char_data jsonb;
  v_inventory jsonb;
  v_weapons jsonb;
  v_gear jsonb;
  v_specs jsonb;
  v_category text;
  v_notes text;
  v_weight numeric;
  v_armor_sp integer;
  v_armor_penalty numeric;
  v_damage text;
  v_rof_text text;
  v_rof integer;
  v_hl_text text;
  v_hl integer := 0;
  v_hl_digits text;
  v_body_system text;
  v_armor_slot text;
  v_i integer;
  v_now_iso text := to_char(timezone('UTC', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can grant items to characters.'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
    INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target character not found in this campaign.';
  END IF;

  SELECT *
    INTO v_item
  FROM public.campaign_marketplace_items mi
  WHERE mi.id = p_item_id
    AND mi.campaign_id = p_campaign_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Catalog item not found in this campaign.';
  END IF;

  v_char_data := COALESCE(v_char.character_data, '{}'::jsonb);
  v_inventory := COALESCE(v_char_data->'inventory', '{}'::jsonb);
  v_weapons := CASE WHEN jsonb_typeof(v_char_data->'weapons') = 'array' THEN v_char_data->'weapons' ELSE '[]'::jsonb END;
  v_gear := CASE WHEN jsonb_typeof(v_inventory->'gear') = 'array' THEN v_inventory->'gear' ELSE '[]'::jsonb END;
  v_specs := COALESCE(v_item.item_data->'specs', '{}'::jsonb);
  v_category := lower(trim(COALESCE(v_item.item_data->>'category', 'other')));
  v_notes := COALESCE(NULLIF(v_item.description, ''), v_item.item_type, '');

  IF COALESCE(v_item.item_data->>'weightKg', '') ~ '^[0-9]+(\.[0-9]+)?$' THEN
    v_weight := (v_item.item_data->>'weightKg')::numeric;
  ELSE
    v_weight := NULL;
  END IF;

  IF v_category IN ('weapon', 'weapons') THEN
    v_damage := COALESCE(
      NULLIF(v_item.item_data->>'damage', ''),
      NULLIF(v_specs->>'damage', ''),
      NULLIF(v_specs->>'single shot damage', ''),
      '3D6'
    );
    v_rof_text := COALESCE(
      NULLIF(v_item.item_data->>'rof', ''),
      NULLIF(v_specs->>'rof', ''),
      '1'
    );
    v_rof := CASE WHEN v_rof_text ~ '^[0-9]+$' THEN GREATEST(1, v_rof_text::integer) ELSE 1 END;

    FOR v_i IN 1..v_qty LOOP
      v_weapons := v_weapons || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
        'id', 'gm_wpn_' || replace(gen_random_uuid()::text, '-', ''),
        'name', v_item.item_name,
        'dmg', v_damage,
        'ammo', COALESCE(NULLIF(v_item.item_data->>'magazineCapacity', ''), NULLIF(v_specs->>'magazine', ''), 'N/A'),
        'rof', v_rof,
        'notes', v_notes,
        'type', v_item.item_type,
        'weightKg', v_weight,
        'status', 'Stashed',
        'rarity', v_item.item_data->>'rarity',
        'specs', jsonb_strip_nulls(jsonb_build_object(
          'damage', v_damage,
          'range', COALESCE(NULLIF(v_item.item_data->>'range', ''), NULLIF(v_specs->>'range', '')),
          'rof', v_rof::text,
          'magazine', COALESCE(NULLIF(v_item.item_data->>'magazineCapacity', ''), NULLIF(v_specs->>'magazine', '')),
          'caliber', NULLIF(v_item.item_data->>'caliber', ''),
          'weight', CASE WHEN v_weight IS NULL THEN NULL ELSE v_weight::text || ' kg' END
        )),
        'mods', COALESCE(v_item.item_data->'availableAttachments', '[]'::jsonb),
        'attachments', '{}'::jsonb,
        'condition', 100
      )));
    END LOOP;
    v_char_data := jsonb_set(v_char_data, '{weapons}', v_weapons, true);

  ELSIF v_category = 'cyberware' THEN
    v_hl_text := COALESCE(v_item.item_data->>'humanityLoss', '0');
    v_hl_digits := substring(v_hl_text from '^\s*(\d+)');
    IF v_hl_digits IS NOT NULL THEN v_hl := v_hl_digits::integer; END IF;
    v_body_system := public._infer_marketplace_body_system(
      COALESCE(v_item.item_data, '{}'::jsonb),
      v_item.item_type,
      v_item.item_name
    );

    FOR v_i IN 1..v_qty LOOP
      INSERT INTO public.character_cybernetic_assets (
        campaign_id, character_id, owner_user_id, marketplace_item_id,
        item_name, body_system, slot_type, status, purchase_type,
        unit_price, humanity_loss, armor_sp, item_snapshot
      )
      VALUES (
        p_campaign_id, v_char.id, v_char.owner_user_id, v_item.id,
        v_item.item_name,
        v_body_system,
        COALESCE(NULLIF(v_item.item_data->>'cyberwareSlot', ''), NULLIF(v_item.item_type, ''), 'option'),
        'owned_ready',
        'gm_grant',
        0,
        v_hl,
        0,
        jsonb_build_object(
          'id', v_item.id,
          'item_name', v_item.item_name,
          'item_type', v_item.item_type,
          'description', COALESCE(v_item.description, ''),
          'price', v_item.price,
          'item_data', COALESCE(v_item.item_data, '{}'::jsonb)
        )
      );
    END LOOP;

  ELSE
    v_armor_sp := CASE
      WHEN COALESCE(v_item.item_data->>'stoppingPower', '') ~ '^[0-9]+$'
        THEN (v_item.item_data->>'stoppingPower')::integer
      ELSE NULL
    END;
    v_armor_penalty := CASE
      WHEN COALESCE(v_item.item_data->>'armorPenalty', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
        THEN (v_item.item_data->>'armorPenalty')::numeric
      ELSE NULL
    END;
    v_armor_slot := CASE
      WHEN v_category = 'armor' AND lower(COALESCE(v_item.item_data->>'armorType', v_item.item_name)) ~ '(head|helmet|helm)' THEN 'head'
      WHEN v_category = 'armor' AND lower(COALESCE(v_item.item_data->>'armorType', v_item.item_name)) NOT LIKE '%shield%' THEN 'body'
      ELSE NULL
    END;

    v_gear := v_gear || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'id', 'gm_gear_' || replace(gen_random_uuid()::text, '-', ''),
      'item', v_item.item_name,
      'notes', v_notes,
      'category', CASE
        WHEN v_category IN ('armor', 'clothing', 'consumables', 'vehicles') THEN v_category
        WHEN v_category IN ('gear', 'tools') THEN 'gear'
        ELSE 'misc'
      END,
      'type', v_item.item_type,
      'qty', v_qty,
      'weightKg', v_weight,
      'price', COALESCE(v_item.price, 0),
      'isEquipped', false,
      'armorSlot', v_armor_slot,
      'rarity', v_item.item_data->>'rarity',
      'armorSp', v_armor_sp,
      'armorPenalty', v_armor_penalty,
      'specs', v_specs,
      'mods', '[]'::jsonb,
      'condition', 100,
      'iconType', v_category
    )));
    v_inventory := jsonb_set(v_inventory, '{gear}', v_gear, true);
    v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);
  END IF;

  v_char_data := jsonb_set(v_char_data, '{lastModified}', to_jsonb(v_now_iso), true);
  UPDATE public.campaign_characters
  SET character_data = v_char_data, updated_at = now()
  WHERE id = v_char.id AND campaign_id = p_campaign_id;

  INSERT INTO public.campaign_marketplace_purchases (
    campaign_id, item_id, character_id, buyer_user_id,
    item_snapshot, quantity, unit_price, total_price, purchased_at
  )
  VALUES (
    p_campaign_id,
    v_item.id,
    v_char.id,
    v_uid,
    jsonb_build_object(
      'id', v_item.id,
      'item_name', v_item.item_name,
      'item_type', v_item.item_type,
      'category', v_category,
      'character_name', v_char.character_name,
      'source', 'gm_grant',
      'gm_override', true,
      'price', 0
    ),
    v_qty,
    0,
    0,
    now()
  );

  RETURN jsonb_build_object(
    'success', true,
    'character_id', v_char.id,
    'character_name', v_char.character_name,
    'item_name', v_item.item_name,
    'category', v_category,
    'quantity', v_qty
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gm_give_marketplace_item_to_character(uuid, uuid, uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gm_give_marketplace_item_to_character(uuid, uuid, uuid, integer) TO authenticated;

-- ============================================================================
-- GM REMOVE ITEM FROM CHARACTER (WEAPONS, CYBERNETICS, VEHICLES, GEAR, AMMO)
-- ============================================================================
DROP FUNCTION IF EXISTS public.gm_remove_character_item(uuid, uuid, text, text, integer);

CREATE OR REPLACE FUNCTION public.gm_remove_character_item(
  p_campaign_id uuid,
  p_character_id uuid,
  p_item_kind text,
  p_item_id text,
  p_quantity integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_kind text := lower(trim(COALESCE(p_item_kind, '')));
  v_qty integer := GREATEST(1, COALESCE(p_quantity, 1));
  v_char public.campaign_characters%ROWTYPE;
  v_char_data jsonb;
  v_inventory jsonb;
  v_arr jsonb;
  v_next_arr jsonb := '[]'::jsonb;
  v_elem jsonb;
  v_removed boolean := false;
  v_asset public.character_cybernetic_assets%ROWTYPE;
  v_cyberware jsonb;
  v_slot_arr jsonb;
  v_next_slot_arr jsonb;
  v_cur_qty integer;
  v_now_iso text := to_char(timezone('UTC', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can remove items from characters.'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
    INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target character not found in this campaign.';
  END IF;

  v_char_data := COALESCE(v_char.character_data, '{}'::jsonb);
  v_inventory := COALESCE(v_char_data->'inventory', '{}'::jsonb);

  IF v_kind = 'weapon' THEN
    v_arr := CASE WHEN jsonb_typeof(v_char_data->'weapons') = 'array' THEN v_char_data->'weapons' ELSE '[]'::jsonb END;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(v_arr) LOOP
      IF NOT v_removed AND COALESCE(v_elem->>'id', '') = p_item_id THEN
        v_removed := true;
      ELSE
        v_next_arr := v_next_arr || jsonb_build_array(v_elem);
      END IF;
    END LOOP;
    IF NOT v_removed THEN
      RAISE EXCEPTION 'Weapon record not found on character.';
    END IF;
    v_char_data := jsonb_set(v_char_data, '{weapons}', v_next_arr, true);

  ELSIF v_kind = 'gear' THEN
    v_arr := CASE WHEN jsonb_typeof(v_inventory->'gear') = 'array' THEN v_inventory->'gear' ELSE '[]'::jsonb END;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(v_arr) LOOP
      IF NOT v_removed AND COALESCE(v_elem->>'id', '') = p_item_id THEN
        v_removed := true;
        v_cur_qty := COALESCE(NULLIF(v_elem->>'qty', '')::integer, 1);
        IF v_cur_qty > v_qty THEN
          v_next_arr := v_next_arr || jsonb_build_array(
            jsonb_set(v_elem, '{qty}', to_jsonb(v_cur_qty - v_qty), true)
          );
        END IF;
      ELSE
        v_next_arr := v_next_arr || jsonb_build_array(v_elem);
      END IF;
    END LOOP;
    IF NOT v_removed THEN
      RAISE EXCEPTION 'Inventory item not found on character.';
    END IF;
    v_inventory := jsonb_set(v_inventory, '{gear}', v_next_arr, true);
    v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);

    -- If this item was equipped in armor.head or armor.body and fully removed, reset slot
    IF COALESCE(v_char_data->'armor'->'head'->>'itemId', '') = p_item_id
       AND NOT EXISTS (
         SELECT 1 FROM jsonb_array_elements(v_next_arr) e WHERE COALESCE(e->>'id', '') = p_item_id
       ) THEN
      v_char_data := jsonb_set(v_char_data, '{armor,head}', '{"name":"None","sp":0,"penalty":0}'::jsonb, true);
    END IF;
    IF COALESCE(v_char_data->'armor'->'body'->>'itemId', '') = p_item_id
       AND NOT EXISTS (
         SELECT 1 FROM jsonb_array_elements(v_next_arr) e WHERE COALESCE(e->>'id', '') = p_item_id
       ) THEN
      v_char_data := jsonb_set(v_char_data, '{armor,body}', '{"name":"None","sp":0,"penalty":0}'::jsonb, true);
    END IF;

  ELSIF v_kind = 'ammo' THEN
    v_arr := CASE WHEN jsonb_typeof(v_inventory->'ammo') = 'array' THEN v_inventory->'ammo' ELSE '[]'::jsonb END;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(v_arr) LOOP
      IF NOT v_removed AND COALESCE(v_elem->>'id', '') = p_item_id THEN
        v_removed := true;
        v_cur_qty := COALESCE(NULLIF(v_elem->>'qty', '')::integer, 1);
        IF v_cur_qty > v_qty THEN
          v_next_arr := v_next_arr || jsonb_build_array(
            jsonb_set(v_elem, '{qty}', to_jsonb(v_cur_qty - v_qty), true)
          );
        END IF;
      ELSE
        v_next_arr := v_next_arr || jsonb_build_array(v_elem);
      END IF;
    END LOOP;
    IF NOT v_removed THEN
      RAISE EXCEPTION 'Ammunition item not found on character.';
    END IF;
    v_inventory := jsonb_set(v_inventory, '{ammo}', v_next_arr, true);
    v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);

  ELSIF v_kind = 'cyberware' THEN
    SELECT *
      INTO v_asset
    FROM public.character_cybernetic_assets
    WHERE id::text = p_item_id
      AND character_id = p_character_id
      AND campaign_id = p_campaign_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Cybernetic asset not found on character.';
    END IF;

    DELETE FROM public.character_cybernetic_assets WHERE id = v_asset.id;

    v_cyberware := COALESCE(v_char_data->'cyberware', '{}'::jsonb);
    IF v_asset.installed_slot_id IS NOT NULL
       AND jsonb_typeof(v_cyberware->v_asset.body_system) = 'array' THEN
      v_slot_arr := v_cyberware->v_asset.body_system;
      v_next_slot_arr := '[]'::jsonb;
      FOR v_elem IN SELECT value FROM jsonb_array_elements(v_slot_arr) LOOP
        IF COALESCE(v_elem->>'id', '') <> v_asset.installed_slot_id THEN
          v_next_slot_arr := v_next_slot_arr || jsonb_build_array(v_elem);
        END IF;
      END LOOP;
      v_cyberware := jsonb_set(v_cyberware, ARRAY[v_asset.body_system], v_next_slot_arr, true);
      v_char_data := jsonb_set(v_char_data, '{cyberware}', v_cyberware, true);
    END IF;

  ELSE
    RAISE EXCEPTION 'Unsupported item kind for removal: %', p_item_kind;
  END IF;

  v_char_data := jsonb_set(v_char_data, '{lastModified}', to_jsonb(v_now_iso), true);
  UPDATE public.campaign_characters
  SET character_data = v_char_data, updated_at = now()
  WHERE id = v_char.id AND campaign_id = p_campaign_id;

  RETURN jsonb_build_object(
    'success', true,
    'character_id', v_char.id,
    'removed_kind', v_kind,
    'removed_id', p_item_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gm_remove_character_item(uuid, uuid, text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gm_remove_character_item(uuid, uuid, text, text, integer) TO authenticated;
