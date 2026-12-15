-- ============================================================================
-- CYBERWARE MARKETPLACE < 500 EB RULE
-- - Enforces server-side that direct open-market Cyberware Marketplace purchases
--   (purchase_cybernetic_item and replace_character_cybernetic with
--    p_new_marketplace_item_id) reject items priced at 500 eb or higher.
-- - Preserves full support for equipping (p_new_asset_id, set_cybernetic_asset_install_state,
--   store_removed_cybernetic_asset) and selling (sell_character_cybernetic) 500 eb+ cyberware
--   already in a character's inventory, as well as 24h Market purchases and GM grants.
-- Idempotent & additive-safe.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.purchase_cybernetic_item(
  p_campaign_id uuid,
  p_character_id uuid,
  p_marketplace_item_id uuid,
  p_body_system text DEFAULT 'internalCyberware'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth record;
  v_item record;
  v_cash integer;
  v_price integer;
  v_hl integer := 0;
  v_armor_sp integer := 0;
  v_asset_id uuid;
  v_new_cash integer;
  v_hl_raw text;
  v_effect_raw text;
  v_digits text;
BEGIN
  SELECT * INTO v_auth FROM public._authorize_cybernetics_character(p_campaign_id, p_character_id);

  SELECT * INTO v_item
  FROM public.campaign_marketplace_items mi
  WHERE mi.id = p_marketplace_item_id
    AND mi.campaign_id = p_campaign_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Marketplace cyberware item not found.';
  END IF;

  IF lower(COALESCE(v_item.item_data->>'category', '')) <> 'cyberware'
     AND lower(COALESCE(v_item.item_type, '')) NOT SIMILAR TO '%(cyber|implant|optic|neural|ripper|borgware|fashionware|internal|external)%'
  THEN
    RAISE EXCEPTION 'Selected marketplace item is not cyberware.';
  END IF;

  IF NOT v_item.is_available AND NOT v_auth.is_gm THEN
    RAISE EXCEPTION 'This cyberware listing is currently unavailable.';
  END IF;

  v_price := GREATEST(0, COALESCE(v_item.price, 0));
  IF v_price >= 500 THEN
    RAISE EXCEPTION 'Cyberware priced at 500 eb or higher is not available in the Cyberware Marketplace. Acquire it from the 24 Hour Market or GM assignment.';
  END IF;

  v_cash := GREATEST(0, COALESCE((v_auth.character_data->'inventory'->>'cash')::integer, 0));

  v_hl_raw := COALESCE(v_item.item_data->>'humanityLoss', '0');
  v_digits := substring(v_hl_raw from '^(\d+)');
  IF v_digits IS NOT NULL THEN
    v_hl := v_digits::integer;
  END IF;

  v_effect_raw := COALESCE(v_item.item_data->>'effect', '') || ' ' || COALESCE(v_item.description, '');
  v_digits := substring(v_effect_raw from '(?i)sp\s*(\d+)');
  IF v_digits IS NOT NULL THEN
    v_armor_sp := v_digits::integer;
  END IF;

  IF v_cash < v_price THEN
    RAISE EXCEPTION 'Insufficient Eurobucks: requires % eb, wallet has % eb.', v_price, v_cash;
  END IF;

  v_new_cash := v_cash - v_price;
  PERFORM public._set_character_cash(p_character_id, v_new_cash);

  INSERT INTO public.character_cybernetic_assets (
    campaign_id, character_id, owner_user_id, marketplace_item_id,
    item_name, body_system, slot_type, status, purchase_type,
    unit_price, humanity_loss, armor_sp, item_snapshot
  ) VALUES (
    p_campaign_id, p_character_id, v_auth.owner_user_id, v_item.id,
    v_item.item_name, p_body_system, COALESCE(v_item.item_data->>'cyberwareSlot', v_item.item_type, 'option'),
    'owned_ready', 'full', v_price, v_hl, v_armor_sp,
    jsonb_build_object(
      'item_name', v_item.item_name,
      'item_type', v_item.item_type,
      'description', v_item.description,
      'price', v_price,
      'item_data', v_item.item_data
    )
  )
  RETURNING id INTO v_asset_id;

  INSERT INTO public.campaign_marketplace_purchases (
    campaign_id, item_id, character_id, buyer_user_id,
    item_snapshot, quantity, unit_price, total_price
  ) VALUES (
    p_campaign_id, v_item.id, p_character_id, auth.uid(),
    jsonb_build_object(
      'item_name', v_item.item_name,
      'category', 'cyberware',
      'character_name', v_auth.character_name,
      'purchase_mode', 'full'
    ),
    1, v_price, v_price
  );

  RETURN jsonb_build_object(
    'success', true,
    'asset_id', v_asset_id,
    'new_cash', v_new_cash,
    'status', 'owned_ready'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.replace_character_cybernetic(
  p_campaign_id uuid,
  p_character_id uuid,
  p_old_slot_id text,
  p_old_name text,
  p_new_marketplace_item_id uuid DEFAULT NULL,
  p_new_asset_id uuid DEFAULT NULL,
  p_body_system text DEFAULT 'internalCyberware',
  p_old_price integer DEFAULT 0,
  p_old_hl integer DEFAULT 0,
  p_old_armor_sp integer DEFAULT 0,
  p_old_description text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth record;
  v_old_asset public.character_cybernetic_assets%ROWTYPE;
  v_new_item public.campaign_marketplace_items%ROWTYPE;
  v_owned_asset public.character_cybernetic_assets%ROWTYPE;
  v_old_price integer := 0;
  v_new_price integer := 0;
  v_final_cost integer := 0;
  v_cash integer := 0;
  v_new_cash integer := 0;
  v_result_asset_id uuid;
  v_hl integer := 0;
  v_armor_sp integer := 0;
  v_digits text;
  v_hl_raw text;
  v_effect_raw text;
BEGIN
  SELECT * INTO v_auth FROM public._authorize_cybernetics_character(p_campaign_id, p_character_id);
  v_cash := GREATEST(0, COALESCE((v_auth.character_data->'inventory'->>'cash')::integer, 0));

  SELECT * INTO v_old_asset
  FROM public.character_cybernetic_assets
  WHERE campaign_id = p_campaign_id
    AND character_id = p_character_id
    AND status = 'installed'
    AND (installed_slot_id = p_old_slot_id OR lower(item_name) = lower(p_old_name))
  ORDER BY updated_at DESC
  LIMIT 1;

  IF FOUND THEN
    v_old_price := GREATEST(0, COALESCE(v_old_asset.unit_price, 0));
  ELSE
    SELECT COALESCE(mi.price, 0) INTO v_old_price
    FROM public.campaign_marketplace_items mi
    WHERE mi.campaign_id = p_campaign_id
      AND lower(mi.item_name) = lower(p_old_name)
    LIMIT 1;
    v_old_price := COALESCE(v_old_price, GREATEST(0, COALESCE(p_old_price, 0)));
  END IF;

  IF p_new_asset_id IS NOT NULL THEN
    -- Equipping/swapping an owned inventory cybernetic is always allowed (including 500 eb+ items)
    SELECT * INTO v_owned_asset
    FROM public.character_cybernetic_assets
    WHERE id = p_new_asset_id
      AND campaign_id = p_campaign_id
      AND character_id = p_character_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Replacement cyberware asset not found.';
    END IF;
    IF v_owned_asset.status <> 'owned_ready' THEN
      RAISE EXCEPTION 'Selected replacement cyberware must be stored in inventory.';
    END IF;

    v_new_price := 0;
    v_final_cost := 0;
    v_new_cash := v_cash;
    v_result_asset_id := v_owned_asset.id;

    UPDATE public.character_cybernetic_assets
    SET status = 'installed', body_system = p_body_system
    WHERE id = v_owned_asset.id;

  ELSIF p_new_marketplace_item_id IS NOT NULL THEN
    SELECT * INTO v_new_item
    FROM public.campaign_marketplace_items
    WHERE id = p_new_marketplace_item_id
      AND campaign_id = p_campaign_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Replacement marketplace cyberware not found.';
    END IF;

    v_new_price := GREATEST(0, COALESCE(v_new_item.price, 0));
    IF v_new_price >= 500 THEN
      RAISE EXCEPTION 'Cyberware priced at 500 eb or higher is not available in the Cyberware Marketplace. Acquire it from the 24 Hour Market and equip it from Owned Stock.';
    END IF;

    v_final_cost := v_new_price;

    IF v_cash < v_final_cost THEN
      RAISE EXCEPTION 'Insufficient Eurobucks for replacement: requires % eb, wallet has % eb.',
        v_final_cost, v_cash;
    END IF;

    v_new_cash := v_cash - v_final_cost;
    PERFORM public._set_character_cash(p_character_id, v_new_cash);

    v_hl_raw := COALESCE(v_new_item.item_data->>'humanityLoss', '0');
    v_digits := substring(v_hl_raw from '^(\d+)');
    IF v_digits IS NOT NULL THEN v_hl := v_digits::integer; END IF;

    v_effect_raw := COALESCE(v_new_item.item_data->>'effect', '') || ' ' || COALESCE(v_new_item.description, '');
    v_digits := substring(v_effect_raw from '(?i)sp\s*(\d+)');
    IF v_digits IS NOT NULL THEN v_armor_sp := v_digits::integer; END IF;

    INSERT INTO public.character_cybernetic_assets (
      campaign_id, character_id, owner_user_id, marketplace_item_id,
      item_name, body_system, slot_type, status, purchase_type,
      unit_price, humanity_loss, armor_sp, item_snapshot
    ) VALUES (
      p_campaign_id, p_character_id, v_auth.owner_user_id, v_new_item.id,
      v_new_item.item_name, p_body_system, COALESCE(v_new_item.item_data->>'cyberwareSlot', v_new_item.item_type, 'option'),
      'installed', 'replacement', v_new_price, v_hl, v_armor_sp,
      jsonb_build_object(
        'item_name', v_new_item.item_name,
        'description', v_new_item.description,
        'price', v_new_price,
        'replaced_item', p_old_name,
        'item_data', v_new_item.item_data
      )
    )
    RETURNING id INTO v_result_asset_id;

    INSERT INTO public.campaign_marketplace_purchases (
      campaign_id, item_id, character_id, buyer_user_id,
      item_snapshot, quantity, unit_price, total_price
    ) VALUES (
      p_campaign_id, v_new_item.id, p_character_id, auth.uid(),
      jsonb_build_object(
        'item_name', v_new_item.item_name,
        'category', 'cyberware',
        'character_name', v_auth.character_name,
        'purchase_mode', 'replacement',
        'replaced_item', p_old_name
      ),
      1, v_final_cost, v_final_cost
    );
  ELSE
    RAISE EXCEPTION 'Specify either p_new_marketplace_item_id or p_new_asset_id.';
  END IF;

  -- Store old cybernetic into character inventory ('owned_ready') instead of deleting/discarding
  IF v_old_asset.id IS NOT NULL THEN
    UPDATE public.character_cybernetic_assets
    SET status = 'owned_ready',
        installed_slot_id = NULL
    WHERE id = v_old_asset.id;
  ELSIF COALESCE(trim(p_old_name), '') <> '' THEN
    INSERT INTO public.character_cybernetic_assets (
      campaign_id, character_id, owner_user_id, marketplace_item_id,
      item_name, body_system, slot_type, status, purchase_type,
      unit_price, humanity_loss, armor_sp, installed_slot_id, item_snapshot
    ) VALUES (
      p_campaign_id, p_character_id, v_auth.owner_user_id, NULL,
      p_old_name, p_body_system, 'option', 'owned_ready', 'full',
      GREATEST(0, v_old_price), GREATEST(0, COALESCE(p_old_hl, 0)), GREATEST(0, COALESCE(p_old_armor_sp, 0)),
      NULL,
      jsonb_build_object(
        'item_name', p_old_name,
        'description', COALESCE(p_old_description, 'Unequipped cybernetic stored in inventory.'),
        'price', GREATEST(0, v_old_price),
        'humanityLoss', GREATEST(0, COALESCE(p_old_hl, 0))
      )
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'asset_id', v_result_asset_id,
    'old_stored', true,
    'old_price', v_old_price,
    'new_price', v_new_price,
    'final_cost', v_final_cost,
    'new_cash', v_new_cash
  );
END;
$$;
