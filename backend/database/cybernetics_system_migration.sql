-- ============================================================================
-- CYBERPUNK RED BUDDY: CYBERNETICS SYSTEM MIGRATION (CORE RULEBOOK EDITION)
-- Run in Supabase Dashboard -> SQL Editor.
-- Safe to re-run (idempotent DDL + CREATE OR REPLACE functions).
-- Uses campaign_characters.character_data.inventory.cash (existing EB wallet),
-- campaign_marketplace_items (catalog), and campaign_marketplace_purchases (ledger).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Clean up deprecated installment objects if previously applied
DROP FUNCTION IF EXISTS public.pay_cybernetics_installment(uuid, uuid, integer, boolean, text);
DROP TABLE IF EXISTS public.cybernetics_payment_history;
DROP TABLE IF EXISTS public.cybernetics_installment_plans;

-- 1. Track purchased / owned / installed cybernetic hardware assets per character
CREATE TABLE IF NOT EXISTS public.character_cybernetic_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  marketplace_item_id uuid REFERENCES public.campaign_marketplace_items(id) ON DELETE SET NULL,
  item_name text NOT NULL,
  body_system text NOT NULL CHECK (
    body_system IN (
      'neuralLink',
      'cyberaudioSuite',
      'rightCybereye',
      'leftCybereye',
      'rightCyberarm',
      'leftCyberarm',
      'rightCyberleg',
      'leftCyberleg',
      'internalCyberware',
      'externalCyberware',
      'fashionware',
      'borgware'
    )
  ),
  slot_type text NOT NULL DEFAULT 'option',
  status text NOT NULL DEFAULT 'owned_ready' CHECK (
    status IN ('owned_ready', 'installed', 'removed')
  ),
  purchase_type text NOT NULL DEFAULT 'full' CHECK (
    purchase_type IN ('full', 'replacement', 'gm_grant')
  ),
  unit_price integer NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  humanity_loss integer NOT NULL DEFAULT 0 CHECK (humanity_loss >= 0),
  armor_sp integer NOT NULL DEFAULT 0 CHECK (armor_sp >= 0),
  installed_slot_id text,
  item_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Update check constraints safely and migrate any legacy rows from an earlier schema run
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'character_cybernetic_assets_body_system_check'
  ) THEN
    ALTER TABLE public.character_cybernetic_assets
      DROP CONSTRAINT character_cybernetic_assets_body_system_check;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'character_cybernetic_assets_status_check'
  ) THEN
    ALTER TABLE public.character_cybernetic_assets
      DROP CONSTRAINT character_cybernetic_assets_status_check;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'character_cybernetic_assets_purchase_type_check'
  ) THEN
    ALTER TABLE public.character_cybernetic_assets
      DROP CONSTRAINT character_cybernetic_assets_purchase_type_check;
  END IF;

  -- Migrate legacy body_system values to Cyberpunk RED Corebook module keys
  UPDATE public.character_cybernetic_assets
  SET body_system = CASE body_system
    WHEN 'frontal_cortex' THEN 'neuralLink'
    WHEN 'operating_system' THEN 'neuralLink'
    WHEN 'nervous_system' THEN 'neuralLink'
    WHEN 'face' THEN 'rightCybereye'
    WHEN 'arms' THEN 'rightCyberarm'
    WHEN 'hands' THEN 'rightCyberarm'
    WHEN 'legs' THEN 'rightCyberleg'
    WHEN 'skeleton' THEN 'borgware'
    WHEN 'circulatory_system' THEN 'internalCyberware'
    WHEN 'integumentary_system' THEN 'externalCyberware'
    ELSE 'internalCyberware'
  END
  WHERE body_system NOT IN (
    'neuralLink',
    'cyberaudioSuite',
    'rightCybereye',
    'leftCybereye',
    'rightCyberarm',
    'leftCyberarm',
    'rightCyberleg',
    'leftCyberleg',
    'internalCyberware',
    'externalCyberware',
    'fashionware',
    'borgware'
  );

  -- Migrate any legacy awaiting_payment / installment rows
  UPDATE public.character_cybernetic_assets
  SET status = 'removed'
  WHERE status NOT IN ('owned_ready', 'installed', 'removed');

  UPDATE public.character_cybernetic_assets
  SET purchase_type = 'full'
  WHERE purchase_type NOT IN ('full', 'replacement', 'gm_grant');

  ALTER TABLE public.character_cybernetic_assets
    ADD CONSTRAINT character_cybernetic_assets_body_system_check CHECK (
      body_system IN (
        'neuralLink',
        'cyberaudioSuite',
        'rightCybereye',
        'leftCybereye',
        'rightCyberarm',
        'leftCyberarm',
        'rightCyberleg',
        'leftCyberleg',
        'internalCyberware',
        'externalCyberware',
        'fashionware',
        'borgware'
      )
    );

  ALTER TABLE public.character_cybernetic_assets
    ADD CONSTRAINT character_cybernetic_assets_status_check CHECK (
      status IN ('owned_ready', 'installed', 'removed')
    );

  ALTER TABLE public.character_cybernetic_assets
    ADD CONSTRAINT character_cybernetic_assets_purchase_type_check CHECK (
      purchase_type IN ('full', 'replacement', 'gm_grant')
    );
END $$;

CREATE INDEX IF NOT EXISTS idx_cybernetic_assets_campaign_char
  ON public.character_cybernetic_assets(campaign_id, character_id);

-- ============================================================================
-- UPDATED_AT TRIGGER HELPER
-- ============================================================================
CREATE OR REPLACE FUNCTION public._touch_cybernetics_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_cybernetic_assets ON public.character_cybernetic_assets;
CREATE TRIGGER trg_touch_cybernetic_assets
  BEFORE UPDATE ON public.character_cybernetic_assets
  FOR EACH ROW EXECUTE FUNCTION public._touch_cybernetics_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.character_cybernetic_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cybernetic_assets_select_campaign_member" ON public.character_cybernetic_assets;
CREATE POLICY "cybernetic_assets_select_campaign_member"
  ON public.character_cybernetic_assets
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = character_cybernetic_assets.campaign_id
        AND cm.user_id = auth.uid()
    )
  );

-- ============================================================================
-- AUTHORIZATION HELPER (GM can manage any PC or NPC; Players only own PCs)
-- ============================================================================
DROP FUNCTION IF EXISTS public._authorize_cybernetics_character(uuid, uuid);
CREATE OR REPLACE FUNCTION public._authorize_cybernetics_character(
  p_campaign_id uuid,
  p_character_id uuid
)
RETURNS TABLE (
  is_gm boolean,
  character_type text,
  owner_user_id uuid,
  character_name text,
  character_data jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_char record;
  v_is_gm boolean := false;
  v_char_type text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT cm.role INTO v_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id
    AND cm.user_id = v_uid;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'You are not a member of this campaign.';
  END IF;

  v_is_gm := lower(trim(v_role)) = 'gm';

  SELECT cc.* INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target character not found in this campaign.';
  END IF;

  v_char_type := COALESCE(
    lower(trim(v_char.character_type)),
    CASE
      WHEN EXISTS (
        SELECT 1 FROM public.campaign_members cm2
        WHERE cm2.campaign_id = p_campaign_id
          AND cm2.user_id = v_char.owner_user_id
          AND lower(trim(cm2.role)) = 'gm'
      ) THEN 'npc'
      ELSE 'pc'
    END
  );

  IF NOT v_is_gm THEN
    IF v_char_type = 'npc' THEN
      RAISE EXCEPTION 'Players cannot modify NPC cyberware.';
    END IF;
    IF v_char.owner_user_id <> v_uid THEN
      RAISE EXCEPTION 'Players can only manage cyberware on their own characters.';
    END IF;
  END IF;

  RETURN QUERY SELECT v_is_gm, v_char_type, v_char.owner_user_id, v_char.character_name, v_char.character_data;
END;
$$;

-- ============================================================================
-- HELPER: Extract & Update character EB wallet cleanly
-- ============================================================================
DROP FUNCTION IF EXISTS public._set_character_cash(uuid, integer);
CREATE OR REPLACE FUNCTION public._set_character_cash(
  p_character_id uuid,
  p_new_cash integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_data jsonb;
  v_inv jsonb;
BEGIN
  SELECT character_data INTO v_data
  FROM public.campaign_characters
  WHERE id = p_character_id;

  v_inv := COALESCE(v_data->'inventory', '{}'::jsonb);
  v_inv := jsonb_set(v_inv, '{cash}', to_jsonb(GREATEST(0, p_new_cash)), true);
  v_data := jsonb_set(COALESCE(v_data, '{}'::jsonb), '{inventory}', v_inv, true);
  v_data := jsonb_set(v_data, '{lastModified}', to_jsonb(now()::text), true);

  UPDATE public.campaign_characters
  SET character_data = v_data
  WHERE id = p_character_id;
END;
$$;

-- ============================================================================
-- RPC 1: Purchase cybernetic item in full (atomic EB deduction + asset creation)
-- ============================================================================
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT oid::regprocedure AS sig
    FROM pg_proc
    WHERE proname IN (
      'purchase_cybernetic_item',
      'replace_character_cybernetic',
      'set_cybernetic_asset_install_state',
      'save_character_cybernetics_sheet',
      'store_removed_cybernetic_asset',
      'sell_character_cybernetic'
    )
      AND pronamespace = 'public'::regnamespace
  LOOP
    EXECUTE 'DROP FUNCTION IF EXISTS ' || r.sig;
  END LOOP;
END $$;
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

-- ============================================================================
-- RPC 2: Replace existing cybernetic & store old equipped item in inventory
-- Old cybernetic is preserved as status='owned_ready' so player can re-equip or sell (50%).
-- ============================================================================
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

-- ============================================================================
-- RPC 3: Mark asset installed or removed safely (without deleting ledger)
-- ============================================================================
DROP FUNCTION IF EXISTS public.set_cybernetic_asset_install_state(uuid, uuid, uuid, text, text);
CREATE OR REPLACE FUNCTION public.set_cybernetic_asset_install_state(
  p_campaign_id uuid,
  p_character_id uuid,
  p_asset_id uuid DEFAULT NULL,
  p_installed_slot_id text DEFAULT NULL,
  p_new_status text DEFAULT 'installed'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth record;
BEGIN
  SELECT * INTO v_auth FROM public._authorize_cybernetics_character(p_campaign_id, p_character_id);

  IF p_new_status NOT IN ('installed', 'removed', 'owned_ready') THEN
    RAISE EXCEPTION 'Invalid asset state transition.';
  END IF;

  IF p_asset_id IS NOT NULL THEN
    UPDATE public.character_cybernetic_assets
    SET status = p_new_status,
        installed_slot_id = CASE WHEN p_new_status = 'installed' THEN COALESCE(p_installed_slot_id, installed_slot_id) ELSE NULL END
    WHERE id = p_asset_id
      AND campaign_id = p_campaign_id
      AND character_id = p_character_id;
  ELSIF p_installed_slot_id IS NOT NULL THEN
    UPDATE public.character_cybernetic_assets
    SET status = p_new_status,
        installed_slot_id = CASE WHEN p_new_status = 'installed' THEN installed_slot_id ELSE NULL END
    WHERE installed_slot_id = p_installed_slot_id
      AND campaign_id = p_campaign_id
      AND character_id = p_character_id;
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

-- ============================================================================
-- RPC 4: Save synchronized cyberware / stats / armor onto character sheet
-- Allows both owning Players (for their PCs) and GMs (for any PC or NPC)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.save_character_cybernetics_sheet(
  p_campaign_id uuid,
  p_character_id uuid,
  p_cyberware jsonb,
  p_stats jsonb,
  p_armor jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth record;
  v_data jsonb;
  v_updated public.campaign_characters%ROWTYPE;
BEGIN
  SELECT * INTO v_auth FROM public._authorize_cybernetics_character(p_campaign_id, p_character_id);

  v_data := COALESCE(v_auth.character_data, '{}'::jsonb);
  v_data := jsonb_set(v_data, '{cyberware}', COALESCE(p_cyberware, '{}'::jsonb), true);
  v_data := jsonb_set(v_data, '{stats}', COALESCE(p_stats, '{}'::jsonb), true);
  v_data := jsonb_set(v_data, '{armor}', COALESCE(p_armor, '{}'::jsonb), true);
  v_data := jsonb_set(v_data, '{lastModified}', to_jsonb(now()::text), true);

  UPDATE public.campaign_characters
  SET character_data = v_data,
      updated_at = now()
  WHERE id = p_character_id
    AND campaign_id = p_campaign_id
  RETURNING * INTO v_updated;

  RETURN jsonb_build_object(
    'success', true,
    'id', v_updated.id,
    'campaign_id', v_updated.campaign_id,
    'owner_user_id', v_updated.owner_user_id,
    'character_name', v_updated.character_name,
    'character_type', COALESCE(v_auth.character_type, 'pc'),
    'created_at', v_updated.created_at,
    'updated_at', v_updated.updated_at
  );
END;
$$;

-- ============================================================================
-- RPC 5: Store unequipped / removed cybernetic into inventory ('owned_ready')
-- Handles both tracked assets and unlinked sheet cyberware (e.g. Character Creator).
-- ============================================================================
CREATE OR REPLACE FUNCTION public.store_removed_cybernetic_asset(
  p_campaign_id uuid,
  p_character_id uuid,
  p_asset_id uuid DEFAULT NULL,
  p_installed_slot_id text DEFAULT NULL,
  p_item_name text DEFAULT '',
  p_body_system text DEFAULT 'internalCyberware',
  p_unit_price integer DEFAULT 0,
  p_humanity_loss integer DEFAULT 0,
  p_armor_sp integer DEFAULT 0,
  p_description text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth record;
  v_resolved_price integer := GREATEST(0, COALESCE(p_unit_price, 0));
  v_mkt public.campaign_marketplace_items%ROWTYPE;
  v_stored_id uuid;
BEGIN
  SELECT * INTO v_auth FROM public._authorize_cybernetics_character(p_campaign_id, p_character_id);

  IF p_asset_id IS NOT NULL THEN
    UPDATE public.character_cybernetic_assets
    SET status = 'owned_ready',
        installed_slot_id = NULL
    WHERE id = p_asset_id
      AND campaign_id = p_campaign_id
      AND character_id = p_character_id
    RETURNING id INTO v_stored_id;
  ELSIF p_installed_slot_id IS NOT NULL THEN
    UPDATE public.character_cybernetic_assets
    SET status = 'owned_ready',
        installed_slot_id = NULL
    WHERE installed_slot_id = p_installed_slot_id
      AND campaign_id = p_campaign_id
      AND character_id = p_character_id
    RETURNING id INTO v_stored_id;
  END IF;

  IF v_stored_id IS NULL AND COALESCE(trim(p_item_name), '') <> '' THEN
    SELECT * INTO v_mkt
    FROM public.campaign_marketplace_items mi
    WHERE mi.campaign_id = p_campaign_id
      AND lower(mi.item_name) = lower(p_item_name)
    LIMIT 1;
    IF v_resolved_price = 0 AND v_mkt.id IS NOT NULL THEN
      v_resolved_price := GREATEST(0, COALESCE(v_mkt.price, 0));
    END IF;

    INSERT INTO public.character_cybernetic_assets (
      campaign_id, character_id, owner_user_id, marketplace_item_id,
      item_name, body_system, slot_type, status, purchase_type,
      unit_price, humanity_loss, armor_sp, installed_slot_id, item_snapshot
    ) VALUES (
      p_campaign_id, p_character_id, v_auth.owner_user_id, v_mkt.id,
      p_item_name, p_body_system, 'option', 'owned_ready', 'full',
      v_resolved_price, GREATEST(0, COALESCE(p_humanity_loss, 0)), GREATEST(0, COALESCE(p_armor_sp, 0)),
      NULL,
      jsonb_build_object(
        'item_name', p_item_name,
        'description', COALESCE(NULLIF(p_description, ''), 'Stored in cybernetic inventory.'),
        'price', v_resolved_price,
        'humanityLoss', GREATEST(0, COALESCE(p_humanity_loss, 0)),
        'item_data', COALESCE(v_mkt.item_data, '{}'::jsonb)
      )
    )
    RETURNING id INTO v_stored_id;
  END IF;

  RETURN jsonb_build_object('success', true, 'asset_id', v_stored_id);
END;
$$;

-- ============================================================================
-- RPC 6: Sell equipped or stored cybernetic for 50% of its cost in Eurobucks
-- ============================================================================
CREATE OR REPLACE FUNCTION public.sell_character_cybernetic(
  p_campaign_id uuid,
  p_character_id uuid,
  p_asset_id uuid DEFAULT NULL,
  p_installed_slot_id text DEFAULT NULL,
  p_item_name text DEFAULT '',
  p_fallback_price integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth record;
  v_asset public.character_cybernetic_assets%ROWTYPE;
  v_unit_price integer := 0;
  v_refund integer := 0;
  v_cash integer := 0;
  v_new_cash integer := 0;
  v_sold_name text := COALESCE(p_item_name, 'Cyberware');
BEGIN
  SELECT * INTO v_auth FROM public._authorize_cybernetics_character(p_campaign_id, p_character_id);
  v_cash := GREATEST(0, COALESCE((v_auth.character_data->'inventory'->>'cash')::integer, 0));

  IF p_asset_id IS NOT NULL THEN
    SELECT * INTO v_asset
    FROM public.character_cybernetic_assets
    WHERE id = p_asset_id
      AND campaign_id = p_campaign_id
      AND character_id = p_character_id
      AND status IN ('owned_ready', 'installed')
    FOR UPDATE;
  ELSIF p_installed_slot_id IS NOT NULL THEN
    SELECT * INTO v_asset
    FROM public.character_cybernetic_assets
    WHERE installed_slot_id = p_installed_slot_id
      AND campaign_id = p_campaign_id
      AND character_id = p_character_id
      AND status IN ('owned_ready', 'installed')
    ORDER BY updated_at DESC
    LIMIT 1
    FOR UPDATE;
  END IF;

  IF v_asset.id IS NOT NULL THEN
    v_unit_price := GREATEST(0, COALESCE(v_asset.unit_price, 0));
    v_sold_name := v_asset.item_name;

    UPDATE public.character_cybernetic_assets
    SET status = 'removed',
        installed_slot_id = NULL
    WHERE id = v_asset.id;
  END IF;

  IF v_unit_price = 0 THEN
    v_unit_price := GREATEST(0, COALESCE(p_fallback_price, 0));
  END IF;

  IF v_unit_price = 0 AND COALESCE(trim(v_sold_name), '') <> '' THEN
    SELECT COALESCE(mi.price, 0) INTO v_unit_price
    FROM public.campaign_marketplace_items mi
    WHERE mi.campaign_id = p_campaign_id
      AND lower(mi.item_name) = lower(v_sold_name)
    LIMIT 1;
    v_unit_price := COALESCE(v_unit_price, 0);
  END IF;

  v_refund := ROUND(v_unit_price * 0.50)::integer;
  v_new_cash := v_cash + v_refund;
  PERFORM public._set_character_cash(p_character_id, v_new_cash);

  INSERT INTO public.campaign_marketplace_purchases (
    campaign_id, item_id, character_id, buyer_user_id,
    item_snapshot, quantity, unit_price, total_price
  ) VALUES (
    p_campaign_id, v_asset.marketplace_item_id, p_character_id, auth.uid(),
    jsonb_build_object(
      'item_name', v_sold_name,
      'category', 'cyberware',
      'character_name', v_auth.character_name,
      'transaction_type', 'sell',
      'original_price', v_unit_price,
      'refund_amount', v_refund
    ),
    1, 0, 0
  );

  RETURN jsonb_build_object(
    'success', true,
    'sold_name', v_sold_name,
    'original_price', v_unit_price,
    'refund_amount', v_refund,
    'new_cash', v_new_cash
  );
END;
$$;

GRANT SELECT ON TABLE public.character_cybernetic_assets TO authenticated;
GRANT ALL ON TABLE public.character_cybernetic_assets TO service_role;

REVOKE ALL ON FUNCTION public._authorize_cybernetics_character(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public._set_character_cash(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purchase_cybernetic_item(uuid, uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.replace_character_cybernetic(uuid, uuid, text, text, uuid, uuid, text, integer, integer, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_cybernetic_asset_install_state(uuid, uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_character_cybernetics_sheet(uuid, uuid, jsonb, jsonb, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.store_removed_cybernetic_asset(uuid, uuid, uuid, text, text, text, integer, integer, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sell_character_cybernetic(uuid, uuid, uuid, text, text, integer) TO authenticated;
