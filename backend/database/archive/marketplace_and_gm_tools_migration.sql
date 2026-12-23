-- ==============================================================================
-- CYBERPUNK RED BUDDY // MARKETPLACE & PURCHASE RPC MIGRATION
-- ==============================================================================
-- Run this script in Supabase Dashboard -> SQL Editor -> New Query.
-- This migration is idempotent and preserves existing tables, rows, and RPCs.

-- 1. Helpful indexes for marketplace listings and purchase history
CREATE INDEX IF NOT EXISTS idx_campaign_marketplace_items_lookup
  ON public.campaign_marketplace_items (campaign_id, is_available, item_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_marketplace_purchases_campaign
  ON public.campaign_marketplace_purchases (campaign_id, purchased_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_marketplace_purchases_buyer
  ON public.campaign_marketplace_purchases (buyer_user_id, campaign_id, purchased_at DESC);

-- 2. Data integrity constraints (safe if not already present)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_marketplace_item_price_non_negative'
      AND conrelid = 'public.campaign_marketplace_items'::regclass
  ) THEN
    ALTER TABLE public.campaign_marketplace_items
      ADD CONSTRAINT chk_marketplace_item_price_non_negative CHECK (price >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_marketplace_purchase_positive'
      AND conrelid = 'public.campaign_marketplace_purchases'::regclass
  ) THEN
    ALTER TABLE public.campaign_marketplace_purchases
      ADD CONSTRAINT chk_marketplace_purchase_positive
      CHECK (quantity > 0 AND unit_price >= 0 AND total_price >= 0);
  END IF;
END
$$;

-- 3. Optional Supabase Storage bucket for GM-uploaded marketplace item images
DO $$
BEGIN
  INSERT INTO storage.buckets (id, name, public)
  VALUES ('marketplace-images', 'marketplace-images', true)
  ON CONFLICT (id) DO UPDATE SET public = true;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Campaign marketplace images are publicly readable'
  ) THEN
    CREATE POLICY "Campaign marketplace images are publicly readable"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'marketplace-images');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Authenticated users can upload marketplace images'
  ) THEN
    CREATE POLICY "Authenticated users can upload marketplace images"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'marketplace-images');
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- Ignore if current role lacks storage admin privileges; frontend supports direct/compressed image URLs too.
    NULL;
END
$$;

-- 4. Atomic Purchase RPC
-- Validates caller auth, campaign membership, active owned PC, item availability,
-- positive quantity, authoritative DB price, and authoritative character_data.inventory.cash.
-- Updates character inventory/weapons + cash AND records purchase in campaign_marketplace_purchases
-- inside a single PostgreSQL transaction.
CREATE OR REPLACE FUNCTION public.purchase_marketplace_item(
  p_campaign_id uuid,
  p_item_id uuid,
  p_quantity integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user_id uuid;
  v_member_role text;
  v_active_character_id uuid;
  v_char public.campaign_characters%ROWTYPE;
  v_item public.campaign_marketplace_items%ROWTYPE;
  v_unit_price numeric;
  v_total_price numeric;
  v_char_data jsonb;
  v_inventory jsonb;
  v_cash_text text;
  v_current_cash numeric;
  v_new_cash numeric;
  v_raw_category text;
  v_is_weapon boolean;
  v_gear_category text;
  v_weapons_arr jsonb;
  v_gear_arr jsonb;
  v_rof integer;
  v_weight numeric;
  v_notes text;
  v_sp_text text;
  v_hl_text text;
  v_install_req text;
  v_speed_text text;
  v_new_weapon jsonb;
  v_new_gear jsonb;
  v_purchase_id uuid;
  v_now_iso text;
  v_idx integer;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be logged in to make a purchase.';
  END IF;

  IF p_campaign_id IS NULL OR p_item_id IS NULL THEN
    RAISE EXCEPTION 'Campaign and Marketplace item identifiers are required.';
  END IF;

  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 99 THEN
    RAISE EXCEPTION 'Quantity must be between 1 and 99.';
  END IF;

  -- Verify campaign membership
  SELECT cm.role
  INTO v_member_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id
    AND cm.user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'You are not a member of this campaign.';
  END IF;

  -- Retrieve active character for caller in this campaign
  SELECT ac.character_id
  INTO v_active_character_id
  FROM public.campaign_member_active_characters ac
  WHERE ac.campaign_id = p_campaign_id
    AND ac.user_id = v_user_id;

  IF v_active_character_id IS NULL THEN
    RAISE EXCEPTION 'No active Player Character selected. Set an active PC in Player Characters before purchasing.';
  END IF;

  -- Lock active character row and verify campaign & strict PC ownership
  SELECT *
  INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = v_active_character_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Your active character record could not be found.';
  END IF;

  IF v_char.campaign_id <> p_campaign_id THEN
    RAISE EXCEPTION 'Active character does not belong to this campaign.';
  END IF;

  IF lower(trim(COALESCE(v_char.character_type, ''))) <> 'pc'
     OR v_char.owner_user_id IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'Purchases can only target an active Player Character owned by you.';
  END IF;

  -- Lock marketplace item row and verify campaign + availability + authoritative price
  SELECT *
  INTO v_item
  FROM public.campaign_marketplace_items mi
  WHERE mi.id = p_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Marketplace listing not found.';
  END IF;

  IF v_item.campaign_id <> p_campaign_id THEN
    RAISE EXCEPTION 'This listing does not belong to the selected campaign.';
  END IF;

  IF v_item.is_available IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'This item is currently disabled or unavailable in the Marketplace.';
  END IF;

  IF v_item.price IS NULL OR v_item.price < 0 THEN
    RAISE EXCEPTION 'Marketplace item price is invalid.';
  END IF;

  v_unit_price := v_item.price;
  v_total_price := v_unit_price * p_quantity;

  -- Authoritative cash balance from character_data.inventory.cash
  v_char_data := COALESCE(v_char.character_data, '{}'::jsonb);
  v_inventory := COALESCE(v_char_data->'inventory', '{}'::jsonb);
  v_cash_text := NULLIF(trim(COALESCE(v_inventory->>'cash', '')), '');
  v_current_cash := CASE
    WHEN v_cash_text IS NOT NULL AND v_cash_text ~ '^-?[0-9]+(\.[0-9]+)?$'
      THEN v_cash_text::numeric
    ELSE 0
  END;

  IF v_current_cash < v_total_price THEN
    RAISE EXCEPTION 'Insufficient eurobucks: % eb available, % eb required.', v_current_cash, v_total_price;
  END IF;

  v_new_cash := v_current_cash - v_total_price;
  v_now_iso := to_char(timezone('UTC', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');

  v_raw_category := lower(trim(COALESCE(v_item.item_data->>'category', v_item.item_type, 'other')));
  v_is_weapon := v_raw_category IN ('weapon', 'weapons')
    OR lower(trim(COALESCE(v_item.item_type, ''))) IN (
      'pistol', 'smg', 'assault rifle', 'shotgun', 'sniper rifle', 'melee', 'heavy weapon', 'weapon', 'weapons'
    );

  IF jsonb_typeof(v_item.item_data->'weightKg') = 'number' THEN
    v_weight := (v_item.item_data->>'weightKg')::numeric;
  ELSIF COALESCE(v_item.item_data->>'weightKg', '') ~ '^[0-9]+(\.[0-9]+)?$' THEN
    v_weight := (v_item.item_data->>'weightKg')::numeric;
  ELSE
    v_weight := CASE WHEN v_is_weapon THEN 1.5 ELSE 0.5 END;
  END IF;

  IF v_is_weapon THEN
    v_weapons_arr := CASE
      WHEN jsonb_typeof(v_char_data->'weapons') = 'array' THEN v_char_data->'weapons'
      ELSE '[]'::jsonb
    END;

    v_rof := CASE
      WHEN COALESCE(v_item.item_data->>'rof', v_item.item_data->'specs'->>'rof', '') ~ '^[0-9]+$'
        THEN GREATEST(1, (COALESCE(v_item.item_data->>'rof', v_item.item_data->'specs'->>'rof'))::integer)
      ELSE 1
    END;

    FOR v_idx IN 1..p_quantity LOOP
      v_new_weapon := jsonb_build_object(
        'id', 'mkt_wpn_' || replace(gen_random_uuid()::text, '-', ''),
        'name', v_item.item_name,
        'dmg', COALESCE(NULLIF(v_item.item_data->>'damage', ''), NULLIF(v_item.item_data->'specs'->>'damage', ''), '3D6'),
        'ammo', COALESCE(NULLIF(v_item.item_data->>'magazineCapacity', ''), NULLIF(v_item.item_data->'specs'->>'magazine', ''), '12'),
        'rof', v_rof,
        'notes', COALESCE(NULLIF(v_item.description, ''), v_item.item_type),
        'type', COALESCE(NULLIF(v_item.item_data->>'weaponType', ''), v_item.item_type),
        'weightKg', v_weight,
        'status', 'Stashed',
        'rarity', COALESCE(NULLIF(v_item.item_data->>'rarity', ''), 'Standard'),
        'specs', jsonb_strip_nulls(jsonb_build_object(
          'damage', COALESCE(NULLIF(v_item.item_data->>'damage', ''), v_item.item_data->'specs'->>'damage', '3D6'),
          'range', COALESCE(NULLIF(v_item.item_data->>'range', ''), v_item.item_data->'specs'->>'range', 'Medium'),
          'rof', COALESCE(NULLIF(v_item.item_data->>'rof', ''), v_item.item_data->'specs'->>'rof', v_rof::text),
          'magazine', COALESCE(NULLIF(v_item.item_data->>'magazineCapacity', ''), v_item.item_data->'specs'->>'magazine', '12'),
          'caliber', COALESCE(NULLIF(v_item.item_data->>'caliber', ''), v_item.item_data->'specs'->>'caliber'),
          'weight', COALESCE(NULLIF(v_item.item_data->>'weight', ''), v_item.item_data->'specs'->>'weight', v_weight::text || ' kg')
        )),
        'mods', CASE
          WHEN jsonb_typeof(v_item.item_data->'availableAttachments') = 'array' THEN v_item.item_data->'availableAttachments'
          ELSE '[]'::jsonb
        END,
        'attachments', '{}'::jsonb,
        'condition', 100
      );

      v_weapons_arr := v_weapons_arr || jsonb_build_array(v_new_weapon);
    END LOOP;

    v_inventory := jsonb_set(v_inventory, '{cash}', to_jsonb(v_new_cash), true);
    v_char_data := jsonb_set(v_char_data, '{weapons}', v_weapons_arr, true);
    v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);
    v_char_data := jsonb_set(v_char_data, '{lastModified}', to_jsonb(v_now_iso), true);
  ELSE
    v_gear_category := CASE
      WHEN v_raw_category IN ('armor') THEN 'armor'
      WHEN v_raw_category IN ('clothing', 'fashion') THEN 'clothing'
      WHEN v_raw_category IN ('cyberware', 'ripperdocs') THEN 'cyberware'
      WHEN v_raw_category IN ('consumable', 'consumables') THEN 'consumables'
      WHEN v_raw_category IN ('gear', 'tool', 'tools') THEN 'tools'
      ELSE 'misc'
    END;

    v_gear_arr := CASE
      WHEN jsonb_typeof(v_inventory->'gear') = 'array' THEN v_inventory->'gear'
      ELSE '[]'::jsonb
    END;

    v_notes := COALESCE(NULLIF(trim(v_item.description), ''), v_item.item_type);
    v_sp_text := NULLIF(trim(COALESCE(v_item.item_data->>'stoppingPower', '')), '');
    v_hl_text := NULLIF(trim(COALESCE(v_item.item_data->>'humanityLoss', '')), '');
    v_install_req := NULLIF(trim(COALESCE(v_item.item_data->>'installationRequirement', '')), '');
    v_speed_text := NULLIF(trim(COALESCE(v_item.item_data->>'topSpeed', '')), '');

    IF v_sp_text IS NOT NULL THEN
      v_notes := v_notes || ' [SP ' || v_sp_text || ']';
    END IF;
    IF v_hl_text IS NOT NULL THEN
      v_notes := v_notes || ' [HL ' || v_hl_text || ']';
    END IF;
    IF v_install_req IS NOT NULL THEN
      v_notes := v_notes || ' [Install: ' || v_install_req || ']';
    END IF;
    IF v_speed_text IS NOT NULL THEN
      v_notes := v_notes || ' [Top Speed: ' || v_speed_text || ']';
    END IF;

    v_new_gear := jsonb_build_object(
      'id', 'mkt_gear_' || replace(gen_random_uuid()::text, '-', ''),
      'item', v_item.item_name,
      'notes', v_notes,
      'category', v_gear_category,
      'type', v_item.item_type,
      'qty', p_quantity,
      'weightKg', v_weight,
      'price', v_unit_price,
      'isEquipped', false,
      'rarity', COALESCE(NULLIF(v_item.item_data->>'rarity', ''), 'Standard'),
      'specs', COALESCE(
        v_item.item_data->'specs',
        jsonb_strip_nulls(jsonb_build_object(
          'damage', COALESCE(
            CASE WHEN v_sp_text IS NOT NULL THEN 'SP ' || v_sp_text ELSE NULL END,
            CASE WHEN v_hl_text IS NOT NULL THEN 'HL ' || v_hl_text ELSE NULL END,
            NULLIF(v_item.item_data->>'effect', '')
          ),
          'range', COALESCE(v_speed_text, NULLIF(v_item.item_data->>'range', '')),
          'weight', v_weight::text || ' kg'
        ))
      ),
      'mods', '[]'::jsonb,
      'condition', 100,
      'iconType', v_gear_category
    );

    v_gear_arr := v_gear_arr || jsonb_build_array(v_new_gear);
    v_inventory := jsonb_set(v_inventory, '{gear}', v_gear_arr, true);
    v_inventory := jsonb_set(v_inventory, '{cash}', to_jsonb(v_new_cash), true);
    v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);
    v_char_data := jsonb_set(v_char_data, '{lastModified}', to_jsonb(v_now_iso), true);
  END IF;

  -- Commit character currency + inventory update
  UPDATE public.campaign_characters
  SET
    character_data = v_char_data,
    updated_at = NOW()
  WHERE id = v_char.id
    AND campaign_id = p_campaign_id;

  -- Record authoritative purchase log
  INSERT INTO public.campaign_marketplace_purchases (
    campaign_id,
    item_id,
    character_id,
    buyer_user_id,
    item_snapshot,
    quantity,
    unit_price,
    total_price,
    purchased_at
  )
  VALUES (
    p_campaign_id,
    v_item.id,
    v_char.id,
    v_user_id,
    jsonb_build_object(
      'id', v_item.id,
      'item_name', v_item.item_name,
      'item_type', v_item.item_type,
      'category', v_raw_category,
      'description', COALESCE(v_item.description, ''),
      'price', v_unit_price,
      'image_url', v_item.image_url,
      'item_data', COALESCE(v_item.item_data, '{}'::jsonb),
      'character_name', v_char.character_name
    ),
    p_quantity,
    v_unit_price,
    v_total_price,
    NOW()
  )
  RETURNING id INTO v_purchase_id;

  RETURN jsonb_build_object(
    'success', true,
    'purchase_id', v_purchase_id,
    'character_id', v_char.id,
    'character_name', v_char.character_name,
    'previous_cash', v_current_cash,
    'new_cash', v_new_cash,
    'quantity', p_quantity,
    'unit_price', v_unit_price,
    'total_price', v_total_price,
    'is_weapon', v_is_weapon
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.purchase_marketplace_item(uuid, uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purchase_marketplace_item(uuid, uuid, integer) TO authenticated;
