-- ==============================================================================
-- CYBERPUNK RED BUDDY // CAMPAIGN EDITIONS MIGRATION
-- Supports switching between:
--   - cyberpunk_red_2040s (Default Cyberpunk RED 2040s experience)
--   - cyberpunk_edgerunners_2070s (Cyberpunk Edgerunners Mission Kit / 2077 era)
--
-- Additive, idempotent migration preserving all existing campaigns, characters,
-- inventories, purchases, factions, custom maps, POIs, drawings, and history.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. ADD CAMPAIGN EDITION SETTING TO public.campaigns
-- ------------------------------------------------------------------------------
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS campaign_edition text NOT NULL DEFAULT 'cyberpunk_red_2040s';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'campaigns_edition_check'
      AND conrelid = 'public.campaigns'::regclass
  ) THEN
    ALTER TABLE public.campaigns
      ADD CONSTRAINT campaigns_edition_check
      CHECK (campaign_edition IN ('cyberpunk_red_2040s', 'cyberpunk_edgerunners_2070s'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_campaigns_edition
  ON public.campaigns (campaign_edition);

-- ------------------------------------------------------------------------------
-- 2. REGISTER SHARED 2077 NIGHT CITY DEFAULT MAP IN public.default_maps
--    Uses optimized 3840x2160 WebP (`local:/images/night-city-2077-map.webp`) derived
--    from `Design Inspire/2077 map.png` immediately out of the box, while preserving
--    any Deep Zoom `default/night-city-2077` tile pyramid if seeded via script.
-- ------------------------------------------------------------------------------
INSERT INTO public.default_maps (
  slug,
  map_name,
  description,
  source_attribution,
  tile_storage_path,
  preview_image_path,
  image_width,
  image_height,
  tile_size,
  max_zoom_level,
  tile_format,
  processing_status
)
VALUES (
  'night-city-2077',
  'Night City 2077 (Edgerunners)',
  '2070s Night City 4K tactical sector map for Cyberpunk Edgerunners campaigns.',
  'Night City 2077 // Edgerunners Mission Kit Era Map',
  'local:/images/night-city-2077-map.webp',
  '/images/night-city-2077-map.webp',
  3840,
  2160,
  512,
  3,
  'webp',
  'READY'
)
ON CONFLICT (slug) DO UPDATE SET
  map_name = EXCLUDED.map_name,
  description = EXCLUDED.description,
  tile_storage_path = CASE
    WHEN public.default_maps.tile_storage_path LIKE 'default/%' AND public.default_maps.image_width >= 3840
      THEN public.default_maps.tile_storage_path
    ELSE EXCLUDED.tile_storage_path
  END,
  preview_image_path = EXCLUDED.preview_image_path,
  image_width = EXCLUDED.image_width,
  image_height = EXCLUDED.image_height,
  max_zoom_level = GREATEST(public.default_maps.max_zoom_level, EXCLUDED.max_zoom_level),
  tile_format = EXCLUDED.tile_format,
  processing_status = 'READY';

-- ------------------------------------------------------------------------------
-- 3. EDITION-AWARE DEFAULT MAP INITIALIZER & SWITCHER
--    Never overwrites or deletes custom GM maps, custom POIs, or drawings.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ensure_campaign_default_map(p_campaign_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_edition text := 'cyberpunk_red_2040s';
  v_target_slug text := 'night-city-2045';
  v_def public.default_maps%ROWTYPE;
  v_map_id uuid;
  v_rp_layer_id uuid;
  v_gig_layer_id uuid;
  v_fac_layer_id uuid;
  v_sec_layer_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.campaign_members cm
    WHERE cm.campaign_id = p_campaign_id AND cm.user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'You are not a member of this campaign.';
  END IF;

  SELECT COALESCE(NULLIF(trim(c.campaign_edition), ''), 'cyberpunk_red_2040s')
  INTO v_edition
  FROM public.campaigns c
  WHERE c.id = p_campaign_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Campaign not found.';
  END IF;

  v_target_slug := CASE
    WHEN v_edition = 'cyberpunk_edgerunners_2070s' THEN 'night-city-2077'
    ELSE 'night-city-2045'
  END;

  SELECT * INTO v_def
  FROM public.default_maps
  WHERE slug = v_target_slug
  LIMIT 1;

  -- Safe fallback if night-city-2077 wasn't seeded yet
  IF NOT FOUND AND v_target_slug = 'night-city-2077' THEN
    SELECT * INTO v_def
    FROM public.default_maps
    WHERE slug = 'night-city-2045'
    LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shared default map asset (%) is not registered.', v_target_slug;
  END IF;

  -- Mark any other default maps for this campaign inactive without touching custom maps
  UPDATE public.campaign_maps
  SET is_active_default = false
  WHERE campaign_id = p_campaign_id
    AND map_type = 'default'
    AND default_map_id IS DISTINCT FROM v_def.id
    AND is_active_default = true;

  SELECT id INTO v_map_id
  FROM public.campaign_maps
  WHERE campaign_id = p_campaign_id
    AND default_map_id = v_def.id
  LIMIT 1;

  IF v_map_id IS NULL THEN
    INSERT INTO public.campaign_maps (
      campaign_id,
      default_map_id,
      map_name,
      description,
      map_type,
      tile_storage_path,
      image_width,
      image_height,
      tile_size,
      max_zoom_level,
      tile_format,
      processing_status,
      processing_progress,
      processing_error,
      is_active_default
    ) VALUES (
      p_campaign_id,
      v_def.id,
      v_def.map_name,
      v_def.description,
      'default',
      v_def.tile_storage_path,
      v_def.image_width,
      v_def.image_height,
      v_def.tile_size,
      v_def.max_zoom_level,
      v_def.tile_format,
      v_def.processing_status,
      CASE WHEN v_def.processing_status = 'READY' THEN 100 ELSE 0 END,
      v_def.processing_error,
      true
    )
    ON CONFLICT (campaign_id, default_map_id) WHERE default_map_id IS NOT NULL
    DO UPDATE SET
      map_name = EXCLUDED.map_name,
      description = EXCLUDED.description,
      tile_storage_path = EXCLUDED.tile_storage_path,
      image_width = EXCLUDED.image_width,
      image_height = EXCLUDED.image_height,
      tile_size = EXCLUDED.tile_size,
      max_zoom_level = EXCLUDED.max_zoom_level,
      tile_format = EXCLUDED.tile_format,
      processing_status = EXCLUDED.processing_status,
      processing_progress = CASE WHEN EXCLUDED.processing_status = 'READY' THEN 100 ELSE campaign_maps.processing_progress END,
      processing_error = EXCLUDED.processing_error,
      is_active_default = true
    RETURNING id INTO v_map_id;
  ELSE
    UPDATE public.campaign_maps
    SET
      map_name = v_def.map_name,
      description = v_def.description,
      tile_storage_path = v_def.tile_storage_path,
      image_width = v_def.image_width,
      image_height = v_def.image_height,
      tile_size = v_def.tile_size,
      max_zoom_level = v_def.max_zoom_level,
      tile_format = v_def.tile_format,
      processing_status = v_def.processing_status,
      processing_progress = CASE WHEN v_def.processing_status = 'READY' THEN 100 ELSE processing_progress END,
      processing_error = v_def.processing_error,
      is_active_default = true
    WHERE id = v_map_id;
  END IF;

  INSERT INTO public.campaign_map_layers (campaign_id, map_id, layer_name, layer_type, is_visible_to_players, is_enabled, display_order)
  VALUES
    (p_campaign_id, v_map_id, 'RP Locations', 'rp_location', true, true, 10),
    (p_campaign_id, v_map_id, 'Gigs', 'gig', true, true, 20),
    (p_campaign_id, v_map_id, 'Faction Locations', 'faction_location', true, true, 30),
    (p_campaign_id, v_map_id, 'Secret Locations', 'secret_location', false, true, 40),
    (p_campaign_id, v_map_id, 'Drawings', 'drawings', true, true, 50),
    (p_campaign_id, v_map_id, 'Custom Annotations', 'annotations', true, true, 60)
  ON CONFLICT (map_id, lower(layer_name)) DO NOTHING;

  -- Seed starter landmarks if this map has no POIs yet
  IF NOT EXISTS (
    SELECT 1 FROM public.campaign_map_pois WHERE map_id = v_map_id
  ) THEN
    SELECT id INTO v_rp_layer_id FROM public.campaign_map_layers WHERE map_id = v_map_id AND layer_type = 'rp_location' LIMIT 1;
    SELECT id INTO v_fac_layer_id FROM public.campaign_map_layers WHERE map_id = v_map_id AND layer_type = 'faction_location' LIMIT 1;
    SELECT id INTO v_gig_layer_id FROM public.campaign_map_layers WHERE map_id = v_map_id AND layer_type = 'gig' LIMIT 1;
    SELECT id INTO v_sec_layer_id FROM public.campaign_map_layers WHERE map_id = v_map_id AND layer_type = 'secret_location' LIMIT 1;

    IF v_def.slug = 'night-city-2077' THEN
      INSERT INTO public.campaign_map_pois (
        campaign_id, map_id, layer_id, name, description, category, icon,
        x_coordinate, y_coordinate, is_visible_to_players, additional_data
      ) VALUES
        (
          p_campaign_id, v_map_id, v_rp_layer_id,
          'The Afterlife (2077)',
          'Night City''s premier solo & fixer haunt in Watson, under Rogue Amendiares''s command.',
          'rp_location', 'bar', 0.45, 0.30, true,
          jsonb_build_object('district', 'Watson / Kabuki', 'subCategory', 'Legendary Bar')
        ),
        (
          p_campaign_id, v_map_id, v_rp_layer_id,
          'Lizzie''s Bar',
          'Moxes stronghold in Kabuki known for neon braindance lounges and tight chrome security.',
          'rp_location', 'club', 0.43, 0.27, true,
          jsonb_build_object('district', 'Watson / Kabuki', 'subCategory', 'Nightclub')
        ),
        (
          p_campaign_id, v_map_id, v_fac_layer_id,
          'Arasaka Tower (Corpo Plaza)',
          'Fortified 2077 megacorp citadel towering over Corpo Plaza with Orbital Air transit links.',
          'faction_location', 'corp', 0.44, 0.49, true,
          jsonb_build_object('district', 'City Center', 'factionName', 'Arasaka')
        ),
        (
          p_campaign_id, v_map_id, v_fac_layer_id,
          'NCX Orbital Air Spaceport',
          'Morro Rock launch complex off the western coast connecting Night City to Crystal Palace & Luna.',
          'faction_location', 'corp', 0.23, 0.39, true,
          jsonb_build_object('district', 'Morro Rock / Bay', 'factionName', 'Orbital Air')
        ),
        (
          p_campaign_id, v_map_id, v_rp_layer_id,
          'El Coyote Cojo',
          'Mama Welles''s Heywood neighborhood bar serving Valentinos crews and street-level fixers.',
          'rp_location', 'bar', 0.46, 0.60, true,
          jsonb_build_object('district', 'Heywood', 'subCategory', 'Bar & Fixer Meet')
        ),
        (
          p_campaign_id, v_map_id, v_fac_layer_id,
          'Pacifica Stadium / Dogtown',
          'Half-finished mega-stadium combat sector and Voodoo Boys / Barghest stronghold.',
          'faction_location', 'danger', 0.45, 0.76, true,
          jsonb_build_object('district', 'Pacifica', 'factionName', 'Voodoo Boys & Barghest')
        );
    ELSE
      INSERT INTO public.campaign_map_pois (
        campaign_id, map_id, layer_id, name, description, category, icon,
        x_coordinate, y_coordinate, is_visible_to_players, additional_data
      ) VALUES
        (
          p_campaign_id, v_map_id, v_rp_layer_id,
          'The Afterlife',
          'Legendary edgerunner bar & fixer hub nestled beneath old morgue vaults. Drinks named after fallen legends.',
          'rp_location', 'bar', 0.47, 0.29, true,
          jsonb_build_object('district', 'Watson / Little China', 'subCategory', 'Bar & Fixer Hub')
        ),
        (
          p_campaign_id, v_map_id, v_fac_layer_id,
          'Heywood Industrial Corridor',
          'Dense residential blocks, booster turfs, and armored cargo avenues south of the Hot Zone.',
          'faction_location', 'corp', 0.49, 0.59, true,
          jsonb_build_object('district', 'Heywood', 'factionName', 'Valentinos')
        ),
        (
          p_campaign_id, v_map_id, v_rp_layer_id,
          'Totentanz Nightclub',
          'High-volume cybermetal fortress perched high above Maelstrom territory.',
          'rp_location', 'club', 0.45, 0.21, true,
          jsonb_build_object('district', 'Watson Northside', 'subCategory', 'Maelstrom Nightclub')
        );
    END IF;
  END IF;

  RETURN v_map_id;
END;
$$;

-- ------------------------------------------------------------------------------
-- 4. ATOMIC GM EDITION SWITCHER RPC ("Add Edgerunners Mission Kit" / Switch Back)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.gm_set_campaign_edition(
  p_campaign_id uuid,
  p_edition text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_edition text := lower(trim(COALESCE(p_edition, '')));
  v_default_map_id uuid;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can change the campaign edition.';
  END IF;

  IF v_clean_edition NOT IN ('cyberpunk_red_2040s', 'cyberpunk_edgerunners_2070s') THEN
    RAISE EXCEPTION 'Invalid campaign edition "%". Expected cyberpunk_red_2040s or cyberpunk_edgerunners_2070s.', p_edition;
  END IF;

  UPDATE public.campaigns
  SET campaign_edition = v_clean_edition
  WHERE id = p_campaign_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Campaign not found.';
  END IF;

  -- Switch active default map atomically within the same transaction
  v_default_map_id := public.ensure_campaign_default_map(p_campaign_id);

  RETURN jsonb_build_object(
    'success', true,
    'campaign_id', p_campaign_id,
    'campaign_edition', v_clean_edition,
    'active_default_map_id', v_default_map_id
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 5. EDITION-AWARE MARKETPLACE PURCHASE VALIDATION
--    In cyberpunk_edgerunners_2070s (General Marketplace):
--      - Disable Fixer Rank price-tier restrictions & regular <=100 eb cap trigger.
--      - Disable 500 eb+ cyberware marketplace purchase restriction.
--    In cyberpunk_red_2040s:
--      - Keep all original Fixer Rank progression & 24 Hour Market rules intact.
--    In BOTH editions:
--      - Preserve ownership validation, EB balance check, Haggle/bulk math, and history.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._enforce_regular_marketplace_tier_cap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_edition text := 'cyberpunk_red_2040s';
  v_source text := lower(trim(COALESCE(NEW.item_snapshot->>'source', '')));
  v_tx_type text := lower(trim(COALESCE(NEW.item_snapshot->>'transaction_type', '')));
  v_cat text := lower(trim(COALESCE(NEW.item_snapshot->>'category', '')));
  v_price numeric := COALESCE((NEW.item_snapshot->>'price')::numeric, NEW.unit_price, 0);
  v_rarity text := NEW.item_snapshot->'item_data'->>'rarity';
  v_tier text;
BEGIN
  IF v_uid IS NULL OR v_source = 'fixer_downtime_marketplace' OR v_tx_type = 'sell' OR v_cat = 'cyberware' THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(NULLIF(trim(c.campaign_edition), ''), 'cyberpunk_red_2040s')
  INTO v_edition
  FROM public.campaigns c
  WHERE c.id = NEW.campaign_id;

  -- Edgerunners (2070s) General Marketplace removes 24h / regular tier caps
  IF v_edition = 'cyberpunk_edgerunners_2070s' THEN
    RETURN NEW;
  END IF;

  SELECT cm.role INTO v_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = NEW.campaign_id AND cm.user_id = v_uid;

  IF lower(trim(COALESCE(v_role, ''))) = 'gm' THEN
    RETURN NEW;
  END IF;

  v_tier := public._derive_price_tier(v_price, v_rarity);
  IF v_tier NOT IN ('cheap', 'everyday') THEN
    RAISE EXCEPTION 'Regular Marketplace is restricted to Cheap & Everyday items (<=100 eb). Higher tiers require a Fixer Sourcing Marketplace during Downtime.';
  END IF;

  RETURN NEW;
END;
$$;

-- Update purchase_marketplace_item so Edgerunners 2070s allows all available items without Fixer tier lock
CREATE OR REPLACE FUNCTION public.purchase_marketplace_item(
  p_campaign_id uuid,
  p_item_id uuid,
  p_quantity integer DEFAULT 1,
  p_target_character_id uuid DEFAULT NULL,
  p_use_haggle boolean DEFAULT false,
  p_gm_override boolean DEFAULT false,
  p_override_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user_id uuid;
  v_member_role text;
  v_is_gm boolean := false;
  v_edition text := 'cyberpunk_red_2040s';
  v_target_char_id uuid;
  v_char public.campaign_characters%ROWTYPE;
  v_item public.campaign_marketplace_items%ROWTYPE;
  v_unit_price numeric;
  v_char_data jsonb;
  v_inventory jsonb;
  v_cash_text text;
  v_current_cash numeric;
  v_new_cash numeric;
  v_tier text;
  v_min_rank integer;
  v_is_fixer boolean := false;
  v_fixer_rank integer := 0;
  v_is_upgraded_haggle boolean := false;
  v_discount_rate numeric := 0;
  v_original_price numeric := 0;
  v_discount_amount numeric := 0;
  v_total_price numeric := 0;
  v_bonus_qty integer := 0;
  v_delivered_qty integer := 1;
  v_override_applied boolean := false;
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

  SELECT cm.role
  INTO v_member_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id
    AND cm.user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'You are not a member of this campaign.';
  END IF;

  SELECT COALESCE(NULLIF(trim(c.campaign_edition), ''), 'cyberpunk_red_2040s')
  INTO v_edition
  FROM public.campaigns c
  WHERE c.id = p_campaign_id;

  v_is_gm := lower(trim(COALESCE(v_member_role, ''))) = 'gm';

  IF p_target_character_id IS NOT NULL THEN
    IF NOT v_is_gm THEN
      RAISE EXCEPTION 'Only the campaign GM can specify another character recipient.';
    END IF;
    v_target_char_id := p_target_character_id;
  ELSE
    IF v_is_gm THEN
      RAISE EXCEPTION 'GM-assisted purchases must select an explicit Player Character recipient.';
    END IF;

    SELECT ac.character_id
    INTO v_target_char_id
    FROM public.campaign_member_active_characters ac
    WHERE ac.campaign_id = p_campaign_id
      AND ac.user_id = v_user_id;

    IF v_target_char_id IS NULL THEN
      RAISE EXCEPTION 'No active Player Character selected. Set an active PC in Player Characters before purchasing.';
    END IF;
  END IF;

  SELECT *
  INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = v_target_char_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Purchasing character record could not be found.';
  END IF;

  IF v_char.campaign_id <> p_campaign_id THEN
    RAISE EXCEPTION 'Target character does not belong to this campaign.';
  END IF;

  IF lower(trim(COALESCE(v_char.character_type, ''))) <> 'pc' THEN
    RAISE EXCEPTION 'Marketplace purchases can only target a Player Character.';
  END IF;

  IF NOT v_is_gm AND v_char.owner_user_id IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'Purchases can only target an active Player Character owned by you.';
  END IF;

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

  v_char_data := COALESCE(v_char.character_data, '{}'::jsonb);
  v_tier := public._derive_price_tier(v_item.price, v_item.item_data->>'rarity');
  v_min_rank := public._fixer_min_rank_for_tier(v_tier);

  -- Enforce Fixer rank restriction in 2040s Cyberpunk RED; General Marketplace in Edgerunners (2070s) unlocks all available tiers
  IF v_edition <> 'cyberpunk_edgerunners_2070s'
     AND NOT public._is_character_eligible_for_tier(v_char_data, v_tier) THEN
    IF v_is_gm AND p_gm_override THEN
      v_override_applied := true;
    ELSE
      RAISE EXCEPTION 'Restricted tier (%): recipient "%" requires Fixer Rank %+% (or explicit GM Override).',
        v_tier, v_char.character_name, COALESCE(v_min_rank, 3), '';
    END IF;
  END IF;

  -- Evaluate Fixer Passives (Haggle 10%/20% + Bulk 5 -> +1 free item)
  v_is_fixer := lower(trim(COALESCE(v_char_data->'profile'->>'role', ''))) = 'fixer';
  IF v_is_fixer THEN
    IF COALESCE(v_char_data->'profile'->>'roleAbilityRank', '') ~ '^[0-9]+$' THEN
      v_fixer_rank := GREATEST(1, LEAST(10, (v_char_data->'profile'->>'roleAbilityRank')::integer));
    ELSE
      v_fixer_rank := 4;
    END IF;
    v_is_upgraded_haggle :=
      COALESCE((v_char_data->'profile'->>'fixerHaggleUpgraded')::boolean, false)
      OR v_fixer_rank >= 9;

    IF p_use_haggle THEN
      v_discount_rate := CASE WHEN v_is_upgraded_haggle THEN 0.20 ELSE 0.10 END;
    END IF;

    IF p_quantity >= 5 THEN
      v_bonus_qty := floor(p_quantity / 5.0)::integer;
    END IF;
  END IF;

  v_unit_price := v_item.price;
  v_original_price := v_unit_price * p_quantity;
  v_discount_amount := ROUND(v_original_price * v_discount_rate)::numeric;
  v_total_price := GREATEST(0, v_original_price - v_discount_amount);
  v_delivered_qty := p_quantity + v_bonus_qty;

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

  v_raw_category := lower(trim(COALESCE(v_item.item_data->>'category', 'other')));
  v_is_weapon := v_raw_category = 'weapons';
  v_notes := COALESCE(NULLIF(trim(COALESCE(v_item.description, '')), ''), v_item.item_type);

  IF (v_item.item_data->>'weightKg') IS NOT NULL AND (v_item.item_data->>'weightKg') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    v_weight := (v_item.item_data->>'weightKg')::numeric;
  ELSE
    v_weight := NULL;
  END IF;

  IF v_is_weapon THEN
    v_weapons_arr := COALESCE(v_char_data->'weapons', '[]'::jsonb);
    IF (v_item.item_data->>'rof') IS NOT NULL AND (v_item.item_data->>'rof') ~ '^[0-9]+$' THEN
      v_rof := GREATEST(1, (v_item.item_data->>'rof')::integer);
    ELSE
      v_rof := 1;
    END IF;

    FOR v_idx IN 1..v_delivered_qty LOOP
      v_new_weapon := jsonb_build_object(
        'id', 'mkt_wpn_' || gen_random_uuid()::text,
        'name', v_item.item_name,
        'dmg', COALESCE(NULLIF(v_item.item_data->>'damage', ''), '2d6'),
        'ammo', COALESCE((v_item.item_data->>'magazineCapacity')::text, '12'),
        'rof', v_rof,
        'notes', v_notes,
        'type', v_item.item_type,
        'weightKg', COALESCE(v_weight, 1),
        'status', 'Stashed',
        'rarity', v_item.item_data->>'rarity',
        'specs', jsonb_strip_nulls(jsonb_build_object(
          'damage', v_item.item_data->>'damage',
          'range', v_item.item_data->>'range',
          'rof', v_rof::text,
          'magazine', (v_item.item_data->>'magazineCapacity')::text,
          'caliber', v_item.item_data->>'caliber',
          'weight', CASE WHEN v_weight IS NOT NULL THEN v_weight::text || ' kg' ELSE NULL END
        )),
        'mods', COALESCE(v_item.item_data->'availableAttachments', '[]'::jsonb),
        'attachments', '{}'::jsonb,
        'condition', 100
      );
      v_weapons_arr := v_weapons_arr || jsonb_build_array(v_new_weapon);
    END LOOP;

    v_char_data := jsonb_set(v_char_data, '{weapons}', v_weapons_arr, true);
  ELSE
    v_gear_category := CASE
      WHEN v_raw_category IN ('armor', 'clothing', 'consumables', 'vehicles', 'cyberware', 'gear') THEN v_raw_category
      ELSE 'misc'
    END;

    v_gear_arr := COALESCE(v_inventory->'gear', '[]'::jsonb);
    v_sp_text := NULLIF(trim(COALESCE((v_item.item_data->>'stoppingPower')::text, '')), '');
    v_hl_text := NULLIF(trim(COALESCE(v_item.item_data->>'humanityLoss', '')), '');
    v_install_req := NULLIF(trim(COALESCE(v_item.item_data->>'installationRequirement', '')), '');
    v_speed_text := NULLIF(trim(COALESCE(v_item.item_data->>'speed', '')), '');

    v_new_gear := jsonb_build_object(
      'id', 'mkt_' || gen_random_uuid()::text,
      'item', v_item.item_name,
      'notes', v_notes,
      'category', v_gear_category,
      'type', v_item.item_type,
      'qty', v_delivered_qty,
      'weightKg', COALESCE(v_weight, 0.5),
      'price', v_unit_price,
      'isEquipped', false,
      'rarity', v_item.item_data->>'rarity',
      'armorSp', CASE WHEN v_sp_text ~ '^[0-9]+$' THEN v_sp_text::integer ELSE NULL END,
      'specs', jsonb_strip_nulls(jsonb_build_object(
        'sp', v_sp_text,
        'armorPenalty', (v_item.item_data->>'armorPenalty')::text,
        'armorType', v_item.item_data->>'armorType',
        'cyberwareSlot', v_item.item_data->>'cyberwareSlot',
        'humanityLoss', v_hl_text,
        'install', v_install_req,
        'effect', v_item.item_data->>'effect',
        'speed', v_speed_text,
        'seats', (v_item.item_data->>'seats')::text,
        'sdp', (v_item.item_data->>'sdp')::text,
        'duration', v_item.item_data->>'duration',
        'size', v_item.item_data->>'size',
        'style', v_item.item_data->>'style'
      ))
    );

    v_gear_arr := v_gear_arr || jsonb_build_array(v_new_gear);
    v_inventory := jsonb_set(v_inventory, '{gear}', v_gear_arr, true);
  END IF;

  v_inventory := jsonb_set(v_inventory, '{cash}', to_jsonb(v_new_cash), true);
  v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);
  v_char_data := jsonb_set(v_char_data, '{lastModified}', to_jsonb(v_now_iso), true);

  UPDATE public.campaign_characters
  SET character_data = v_char_data,
      updated_at = now()
  WHERE id = v_char.id;

  INSERT INTO public.campaign_marketplace_purchases (
    campaign_id,
    item_id,
    character_id,
    buyer_user_id,
    item_snapshot,
    quantity,
    unit_price,
    total_price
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
      'price', v_unit_price,
      'tier', v_tier,
      'campaign_edition', v_edition,
      'description', COALESCE(v_item.description, ''),
      'image_url', v_item.image_url,
      'character_name', v_char.character_name,
      'paid_qty', p_quantity,
      'bonus_qty', v_bonus_qty,
      'delivered_qty', v_delivered_qty,
      'haggle_used', (v_discount_rate > 0),
      'discount_rate', v_discount_rate,
      'discount_amount', v_discount_amount,
      'gm_override', v_override_applied,
      'gm_override_by', CASE WHEN v_override_applied THEN v_user_id ELSE NULL END,
      'override_reason', COALESCE(NULLIF(trim(p_override_reason), ''), NULL),
      'source', CASE WHEN v_edition = 'cyberpunk_edgerunners_2070s' THEN 'edgerunners_general_marketplace' ELSE 'marketplace' END
    ),
    v_delivered_qty,
    v_unit_price,
    v_total_price
  )
  RETURNING id INTO v_purchase_id;

  RETURN jsonb_build_object(
    'success', true,
    'purchase_id', v_purchase_id,
    'character_id', v_char.id,
    'character_name', v_char.character_name,
    'item_name', v_item.item_name,
    'paid_quantity', p_quantity,
    'bonus_quantity', v_bonus_qty,
    'delivered_quantity', v_delivered_qty,
    'original_price', v_original_price,
    'discount_rate', v_discount_rate,
    'discount_amount', v_discount_amount,
    'total_price', v_total_price,
    'new_cash', v_new_cash,
    'gm_override', v_override_applied
  );
END;
$function$;

-- Also relax the 500 eb Cyberware Marketplace purchase cap ONLY in Edgerunners 2070s campaigns
CREATE OR REPLACE FUNCTION public.purchase_cybernetic_item(
  p_campaign_id uuid,
  p_character_id uuid,
  p_marketplace_item_id uuid,
  p_body_system text DEFAULT 'internalCyberware'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth record;
  v_item record;
  v_edition text := 'cyberpunk_red_2040s';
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

  SELECT COALESCE(NULLIF(trim(c.campaign_edition), ''), 'cyberpunk_red_2040s')
  INTO v_edition
  FROM public.campaigns c
  WHERE c.id = p_campaign_id;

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
  IF v_edition <> 'cyberpunk_edgerunners_2070s' AND v_price >= 500 THEN
    RAISE EXCEPTION 'Cyberware priced at 500 eb or higher is not available in the Cyberware Marketplace. Acquire it from the 24 Hour Market or GM assignment.';
  END IF;

  v_cash := GREATEST(0, COALESCE(
    CASE
      WHEN COALESCE(v_auth.character_data->'inventory'->>'cash', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
        THEN ROUND((v_auth.character_data->'inventory'->>'cash')::numeric)::integer
      ELSE 0
    END, 0
  ));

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

REVOKE ALL ON FUNCTION public.gm_set_campaign_edition(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gm_set_campaign_edition(uuid, text) TO authenticated;
