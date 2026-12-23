-- ==============================================================================
-- CYBERPUNK RED BUDDY // WEEKLY DEVELOPMENT UPDATE MIGRATION
-- ==============================================================================
-- Safe, additive, idempotent SQL migration for Supabase PostgreSQL.
-- Preserves all existing campaigns, memberships, character records, inventories,
-- cybernetics, and marketplace purchases.
--
-- Covers:
--  1. Duplicate Character Creation Idempotency (character_creation_requests + create_campaign_character)
--  2. GM Character Delete / Transfer / Ownership & Non-Recursive RLS Policies
--  3. Standardized 8-Tier Market Pricing + Configurable Fixer Access Progression
--  4. Stacked Fixer Haggle (10% normal / 20% upgraded) + Bulk Bonus (5 -> +1 free) + GM Overrides
--  5. Trauma Team Coverage Plans, Character Subscriptions, Exec Company Sponsorship & 4-Downtime Billing
--
-- Run in Supabase Dashboard -> SQL Editor -> New Query AFTER:
--   - marketplace_and_gm_tools_migration.sql
--   - cybernetics_system_migration.sql
--   - downtime_system_migration.sql
-- ==============================================================================

-- ============================================================================
-- SECTION 1: SAFE NON-RECURSIVE HELPERS & CAMPAIGN CHARACTER RLS
-- ============================================================================
CREATE OR REPLACE FUNCTION public._is_user_campaign_member(
  p_campaign_id uuid,
  p_user_id uuid DEFAULT auth.uid()
)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.campaign_members cm
    WHERE cm.campaign_id = p_campaign_id
      AND cm.user_id = p_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public._is_user_campaign_gm(
  p_campaign_id uuid,
  p_user_id uuid DEFAULT auth.uid()
)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.campaign_members cm
    WHERE cm.campaign_id = p_campaign_id
      AND cm.user_id = p_user_id
      AND lower(trim(COALESCE(cm.role, ''))) = 'gm'
  );
$$;

-- Ensure campaign_characters RLS allows:
-- - Campaign GM full read/write/delete within their campaign
-- - Players read own PCs (strictly character_type = 'pc' AND owner_user_id = auth.uid()), never NPCs or taken PCs
DO $$
BEGIN
  IF to_regclass('public.campaign_characters') IS NOT NULL THEN
    ALTER TABLE public.campaign_characters ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Campaign members can view campaign characters" ON public.campaign_characters;
    DROP POLICY IF EXISTS "Players view own PCs and GM views all campaign characters" ON public.campaign_characters;
    CREATE POLICY "Players view own PCs and GM views all campaign characters"
      ON public.campaign_characters FOR SELECT
      TO authenticated
      USING (
        public._is_user_campaign_gm(campaign_id, auth.uid())
        OR (
          public._is_user_campaign_member(campaign_id, auth.uid())
          AND lower(trim(COALESCE(character_type, ''))) = 'pc'
          AND owner_user_id = auth.uid()
        )
      );

    DROP POLICY IF EXISTS "Players update own PCs and GM updates all campaign characters" ON public.campaign_characters;
    CREATE POLICY "Players update own PCs and GM updates all campaign characters"
      ON public.campaign_characters FOR UPDATE
      TO authenticated
      USING (
        public._is_user_campaign_gm(campaign_id, auth.uid())
        OR (
          public._is_user_campaign_member(campaign_id, auth.uid())
          AND lower(trim(COALESCE(character_type, ''))) = 'pc'
          AND owner_user_id = auth.uid()
        )
      )
      WITH CHECK (
        public._is_user_campaign_gm(campaign_id, auth.uid())
        OR (
          public._is_user_campaign_member(campaign_id, auth.uid())
          AND lower(trim(COALESCE(character_type, ''))) = 'pc'
          AND owner_user_id = auth.uid()
        )
      );

    DROP POLICY IF EXISTS "GM can delete campaign characters and players can delete own PCs" ON public.campaign_characters;
    CREATE POLICY "GM can delete campaign characters and players can delete own PCs"
      ON public.campaign_characters FOR DELETE
      TO authenticated
      USING (
        public._is_user_campaign_gm(campaign_id, auth.uid())
        OR (
          public._is_user_campaign_member(campaign_id, auth.uid())
          AND lower(trim(COALESCE(character_type, ''))) = 'pc'
          AND owner_user_id = auth.uid()
        )
      );
  END IF;
END
$$;

-- ============================================================================
-- SECTION 2: DUPLICATE CHARACTER CREATION PROTECTION
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.character_creation_requests (
  idempotency_key uuid PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_char_creation_req_lookup
  ON public.character_creation_requests (campaign_id, user_id, created_at DESC);

ALTER TABLE public.character_creation_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own character creation idempotency keys" ON public.character_creation_requests;
CREATE POLICY "Users can view own character creation idempotency keys"
  ON public.character_creation_requests FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP FUNCTION IF EXISTS public.create_campaign_character(uuid, text, jsonb);
DROP FUNCTION IF EXISTS public.create_campaign_character(uuid, text, jsonb, uuid);

CREATE OR REPLACE FUNCTION public.create_campaign_character(
  p_campaign_id uuid,
  p_character_name text,
  p_character_data jsonb,
  p_idempotency_key uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_clean_name text := trim(COALESCE(p_character_name, ''));
  v_existing_id uuid;
  v_char_id uuid;
  v_char_type text;
  v_owner_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a character.';
  END IF;
  IF p_campaign_id IS NULL THEN
    RAISE EXCEPTION 'Campaign identifier is required.';
  END IF;
  IF v_clean_name = '' THEN
    RAISE EXCEPTION 'Character Name is required.';
  END IF;

  SELECT cm.role
  INTO v_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id
    AND cm.user_id = v_uid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'You are not a member of this campaign.';
  END IF;

  -- Idempotency check prevents duplicate character creation on rapid clicks or network retries
  IF p_idempotency_key IS NOT NULL THEN
    SELECT ccr.character_id
    INTO v_existing_id
    FROM public.character_creation_requests ccr
    WHERE ccr.idempotency_key = p_idempotency_key
      AND ccr.campaign_id = p_campaign_id
      AND ccr.user_id = v_uid;

    IF v_existing_id IS NOT NULL THEN
      RETURN v_existing_id;
    END IF;
  END IF;

  IF lower(trim(COALESCE(v_role, 'player'))) = 'gm' THEN
    v_char_type := 'npc';
    v_owner_id := NULL;
  ELSE
    v_char_type := 'pc';
    v_owner_id := v_uid;
  END IF;

  INSERT INTO public.campaign_characters (
    campaign_id,
    character_type,
    owner_user_id,
    created_by,
    character_name,
    character_data
  ) VALUES (
    p_campaign_id,
    v_char_type,
    v_owner_id,
    v_uid,
    v_clean_name,
    COALESCE(p_character_data, '{}'::jsonb)
  )
  RETURNING id INTO v_char_id;

  IF p_idempotency_key IS NOT NULL THEN
    INSERT INTO public.character_creation_requests (
      idempotency_key,
      campaign_id,
      user_id,
      character_id
    ) VALUES (
      p_idempotency_key,
      p_campaign_id,
      v_uid,
      v_char_id
    )
    ON CONFLICT (idempotency_key) DO NOTHING;
  END IF;

  RETURN v_char_id;
END;
$$;

-- ============================================================================
-- SECTION 3: GM CHARACTER DELETE & TRANSFER OWNERSHIP RPCS
-- ============================================================================
DROP FUNCTION IF EXISTS public.gm_delete_campaign_character(uuid, uuid);
CREATE OR REPLACE FUNCTION public.gm_delete_campaign_character(
  p_campaign_id uuid,
  p_character_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_deleted_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  IF NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can delete characters via this action.';
  END IF;

  DELETE FROM public.campaign_member_active_characters
  WHERE campaign_id = p_campaign_id
    AND character_id = p_character_id;

  DELETE FROM public.campaign_characters
  WHERE id = p_character_id
    AND campaign_id = p_campaign_id
  RETURNING id INTO v_deleted_id;

  IF v_deleted_id IS NULL THEN
    RAISE EXCEPTION 'Character record was not found in this campaign.';
  END IF;

  RETURN jsonb_build_object('success', true, 'deleted_character_id', v_deleted_id);
END;
$$;

DROP FUNCTION IF EXISTS public.transfer_campaign_character(uuid, uuid, uuid);
CREATE OR REPLACE FUNCTION public.transfer_campaign_character(
  p_campaign_id uuid,
  p_character_id uuid,
  p_target_user_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_char public.campaign_characters%ROWTYPE;
  v_target_role text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  IF NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can transfer or reclaim characters.';
  END IF;

  SELECT *
  INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character record not found in this campaign.';
  END IF;

  IF p_target_user_id IS NOT NULL THEN
    SELECT cm.role
    INTO v_target_role
    FROM public.campaign_members cm
    WHERE cm.campaign_id = p_campaign_id
      AND cm.user_id = p_target_user_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Target player is not a member of this campaign.';
    END IF;

    -- Give NPC/character to target player while preserving created_by and all character_data
    UPDATE public.campaign_characters
    SET
      character_type = 'pc',
      owner_user_id = p_target_user_id,
      updated_at = now()
    WHERE id = p_character_id
      AND campaign_id = p_campaign_id;

    IF to_regclass('public.character_cybernetic_assets') IS NOT NULL THEN
      UPDATE public.character_cybernetic_assets
      SET owner_user_id = p_target_user_id
      WHERE character_id = p_character_id
        AND campaign_id = p_campaign_id;
    END IF;

    -- Clean active-character pointers held by previous non-owner members
    DELETE FROM public.campaign_member_active_characters ac
    WHERE ac.campaign_id = p_campaign_id
      AND ac.character_id = p_character_id
      AND ac.user_id <> p_target_user_id
      AND NOT public._is_user_campaign_gm(p_campaign_id, ac.user_id);
  ELSE
    -- Take PC from player -> convert into GM-managed NPC while preserving created_by and character_data
    UPDATE public.campaign_characters
    SET
      character_type = 'npc',
      owner_user_id = NULL,
      updated_at = now()
    WHERE id = p_character_id
      AND campaign_id = p_campaign_id;

    IF to_regclass('public.character_cybernetic_assets') IS NOT NULL THEN
      UPDATE public.character_cybernetic_assets
      SET owner_user_id = NULL
      WHERE character_id = p_character_id
        AND campaign_id = p_campaign_id;
    END IF;

    -- Immediately revoke all non-GM player active-character selections for this character
    DELETE FROM public.campaign_member_active_characters ac
    WHERE ac.campaign_id = p_campaign_id
      AND ac.character_id = p_character_id
      AND NOT public._is_user_campaign_gm(p_campaign_id, ac.user_id);
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'character_type', CASE WHEN p_target_user_id IS NOT NULL THEN 'pc' ELSE 'npc' END,
    'owner_user_id', p_target_user_id
  );
END;
$$;

-- ============================================================================
-- SECTION 4: 8-TIER PRICING, FIXER RANK PROGRESSION & STACKED PASSIVES
-- ============================================================================
DROP FUNCTION IF EXISTS public._derive_price_tier(numeric, text);
CREATE OR REPLACE FUNCTION public._derive_price_tier(p_price numeric, p_rarity text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_norm text := lower(trim(regexp_replace(COALESCE(p_rarity, ''), '\s+', ' ', 'g')));
  v_price numeric := GREATEST(0, COALESCE(p_price, 0));
BEGIN
  IF v_norm = 'cheap' THEN RETURN 'cheap'; END IF;
  IF v_norm = 'everyday' THEN RETURN 'everyday'; END IF;
  IF v_norm = 'costly' THEN RETURN 'costly'; END IF;
  IF v_norm = 'premium' THEN RETURN 'premium'; END IF;
  IF v_norm = 'expensive' THEN RETURN 'expensive'; END IF;
  IF v_norm IN ('very expensive', 'very_expensive') THEN RETURN 'very_expensive'; END IF;
  IF v_norm = 'luxury' THEN RETURN 'luxury'; END IF;
  IF v_norm IN ('super luxury', 'super_luxury') THEN RETURN 'super_luxury'; END IF;

  IF v_price <= 10 THEN RETURN 'cheap'; END IF;
  IF v_price <= 20 THEN RETURN 'everyday'; END IF;
  IF v_price <= 50 THEN RETURN 'costly'; END IF;
  IF v_price <= 100 THEN RETURN 'premium'; END IF;
  IF v_price <= 500 THEN RETURN 'expensive'; END IF;
  IF v_price <= 1000 THEN RETURN 'very_expensive'; END IF;
  IF v_price <= 5000 THEN RETURN 'luxury'; END IF;
  RETURN 'super_luxury';
END;
$$;

DROP FUNCTION IF EXISTS public._tier_haggle_dv(text);
CREATE OR REPLACE FUNCTION public._tier_haggle_dv(p_tier text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_tier
    WHEN 'cheap' THEN 9
    WHEN 'everyday' THEN 13
    WHEN 'costly' THEN 13
    WHEN 'premium' THEN 15
    WHEN 'expensive' THEN 15
    WHEN 'very_expensive' THEN 17
    WHEN 'luxury' THEN 21
    WHEN 'super_luxury' THEN 24
    ELSE 15
  END;
$$;

DROP FUNCTION IF EXISTS public._is_fixer_rank_eligible_for_tier(integer, text);
DROP FUNCTION IF EXISTS public._fixer_min_rank_for_tier(text);
CREATE OR REPLACE FUNCTION public._fixer_min_rank_for_tier(p_tier text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_tier
    WHEN 'cheap' THEN NULL
    WHEN 'everyday' THEN NULL
    WHEN 'costly' THEN NULL
    WHEN 'premium' THEN NULL
    WHEN 'expensive' THEN 3
    WHEN 'very_expensive' THEN 5
    WHEN 'luxury' THEN 7
    WHEN 'super_luxury' THEN 9
    ELSE NULL
  END;
$$;

CREATE OR REPLACE FUNCTION public._is_fixer_rank_eligible_for_tier(p_rank integer, p_tier text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN public._fixer_min_rank_for_tier(p_tier) IS NULL THEN true
    ELSE COALESCE(p_rank, 0) >= public._fixer_min_rank_for_tier(p_tier)
  END;
$$;

DROP FUNCTION IF EXISTS public._is_character_eligible_for_tier(jsonb, text);
CREATE OR REPLACE FUNCTION public._is_character_eligible_for_tier(p_char_data jsonb, p_tier text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_min_rank integer := public._fixer_min_rank_for_tier(p_tier);
  v_role text := lower(trim(COALESCE(p_char_data->'profile'->>'role', '')));
  v_rank_txt text := NULLIF(trim(COALESCE(p_char_data->'profile'->>'roleAbilityRank', '')), '');
  v_rank integer := 0;
BEGIN
  IF v_min_rank IS NULL THEN
    RETURN true;
  END IF;
  IF v_role <> 'fixer' THEN
    RETURN false;
  END IF;
  IF v_rank_txt ~ '^[0-9]+$' THEN
    v_rank := GREATEST(1, LEAST(10, v_rank_txt::integer));
  ELSE
    v_rank := 4;
  END IF;
  RETURN v_rank >= v_min_rank;
END;
$$;

-- Updated trigger allowing unrestricted tiers + eligible Fixers + GM Override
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
  IF v_uid IS NULL OR v_source = 'fixer_downtime_marketplace' OR v_tx_type = 'sell' OR v_cat = 'cyberware' THEN
    RETURN NEW;
  END IF;

  SELECT cm.role INTO v_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = NEW.campaign_id AND cm.user_id = v_uid;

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

-- Upgraded Atomic Marketplace Purchase RPC (supports GM recipient, Fixer rank gating, Haggle 10/20% + Bulk 5->+1 free, GM Override audit)
DROP FUNCTION IF EXISTS public.purchase_marketplace_item(uuid, uuid, integer);
DROP FUNCTION IF EXISTS public.purchase_marketplace_item(uuid, uuid, integer, uuid, boolean, boolean, text);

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

  -- Evaluate Fixer Rank & Access Restrictions (even for GM-assisted purchases unless explicit GM override)
  IF NOT public._is_character_eligible_for_tier(v_char_data, v_tier) THEN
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

    FOR v_idx IN 1..v_delivered_qty LOOP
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
        'rarity', v_tier,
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

    IF v_sp_text IS NOT NULL THEN v_notes := v_notes || ' [SP ' || v_sp_text || ']'; END IF;
    IF v_hl_text IS NOT NULL THEN v_notes := v_notes || ' [HL ' || v_hl_text || ']'; END IF;
    IF v_install_req IS NOT NULL THEN v_notes := v_notes || ' [Install: ' || v_install_req || ']'; END IF;
    IF v_speed_text IS NOT NULL THEN v_notes := v_notes || ' [Top Speed: ' || v_speed_text || ']'; END IF;

    v_new_gear := jsonb_build_object(
      'id', 'mkt_gear_' || replace(gen_random_uuid()::text, '-', ''),
      'item', v_item.item_name,
      'notes', v_notes,
      'category', v_gear_category,
      'type', v_item.item_type,
      'qty', v_delivered_qty,
      'weightKg', v_weight,
      'price', v_unit_price,
      'isEquipped', false,
      'rarity', v_tier,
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

  UPDATE public.campaign_characters
  SET
    character_data = v_char_data,
    updated_at = NOW()
  WHERE id = v_char.id
    AND campaign_id = p_campaign_id;

  INSERT INTO public.campaign_marketplace_purchases (
    campaign_id,
    item_id,
    character_id,
    buyer_user_id,
    item_snapshot,
    quantity,
    unit_price,
    total_price
  ) VALUES (
    p_campaign_id,
    v_item.id,
    v_char.id,
    v_user_id,
    jsonb_build_object(
      'id', v_item.id,
      'item_name', v_item.item_name,
      'item_type', v_item.item_type,
      'category', v_item.category,
      'price', v_item.price,
      'tier', v_tier,
      'character_name', v_char.character_name,
      'item_data', v_item.item_data,
      'paid_quantity', p_quantity,
      'bonus_quantity', v_bonus_qty,
      'delivered_quantity', v_delivered_qty,
      'haggle_discount_percent', ROUND(v_discount_rate * 100)::integer,
      'discount_amount', v_discount_amount,
      'gm_override', v_override_applied,
      'override_by_gm_user_id', CASE WHEN v_override_applied THEN v_user_id ELSE NULL END,
      'override_reason', CASE WHEN v_override_applied THEN NULLIF(trim(COALESCE(p_override_reason, '')), '') ELSE NULL END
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
    'new_cash', v_new_cash,
    'total_price', v_total_price,
    'is_weapon', v_is_weapon,
    'paid_quantity', p_quantity,
    'bonus_quantity', v_bonus_qty,
    'delivered_quantity', v_delivered_qty,
    'haggle_discount_percent', ROUND(v_discount_rate * 100)::integer,
    'discount_amount', v_discount_amount,
    'gm_override_used', v_override_applied
  );
END;
$function$;

-- Also align Fixer Sourcing Checkout RPC with stacked Haggle (10%/20%) + Bulk 5->+1 bonus + 8-tier progression
DROP FUNCTION IF EXISTS public.checkout_fixer_marketplace(uuid, uuid, jsonb, boolean, boolean);
CREATE OR REPLACE FUNCTION public.checkout_fixer_marketplace(
  p_campaign_id uuid,
  p_character_id uuid,
  p_cart jsonb,
  p_use_haggle boolean DEFAULT false,
  p_use_deferred boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth record;
  v_rr record;
  v_cash integer;
  v_new_cash integer;
  v_char_data jsonb;
  v_inventory jsonb;
  v_weapons_arr jsonb;
  v_gear_arr jsonb;
  v_now_iso text := to_char(timezone('UTC', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_line jsonb;
  v_item_id uuid;
  v_qty integer;
  v_bonus_qty integer;
  v_delivered_qty integer;
  v_item public.campaign_marketplace_items%ROWTYPE;
  v_tier text;
  v_line_base integer;
  v_line_final integer;
  v_line_upfront integer;
  v_line_deferred integer;
  v_discount_rate numeric := 0;
  v_upgraded_haggle boolean := false;
  v_haggle_mod integer := 0;
  v_haggle_roll integer := 0;
  v_haggle_total integer := 0;
  v_haggle_dv integer := 15;
  v_haggle_ok boolean := false;
  v_haggle_results jsonb := '[]'::jsonb;
  v_total_base integer := 0;
  v_total_final integer := 0;
  v_total_upfront integer := 0;
  v_total_deferred integer := 0;
  v_deferred_records jsonb := '[]'::jsonb;
  v_raw_cat text;
  v_is_weapon boolean;
  v_is_cyberware boolean;
  v_gear_cat text;
  v_weight numeric;
  v_rof integer;
  v_hl integer := 0;
  v_armor_sp integer := 0;
  v_digits text;
  v_body_sys text;
  v_idx integer;
  v_history_id uuid;
  v_purchased_summary text := '';
  v_def_rec record;
BEGIN
  IF p_cart IS NULL OR jsonb_typeof(p_cart) <> 'array' OR jsonb_array_length(p_cart) = 0 THEN
    RAISE EXCEPTION 'Your Fixer Sourcing cart is empty.';
  END IF;

  SELECT * INTO v_auth FROM public._authorize_downtime_character(p_campaign_id, p_character_id, true);
  IF v_auth.dt_status <> 'available' THEN
    RAISE EXCEPTION 'Downtime is currently % for this character.', v_auth.dt_status;
  END IF;

  SELECT * INTO v_rr FROM public._extract_character_role_and_rank(v_auth.character_data);
  IF v_rr.role_key <> 'fixer' THEN
    RAISE EXCEPTION 'Only Fixer characters can use the Fixer Sourcing Marketplace.';
  END IF;

  v_char_data := COALESCE(v_auth.character_data, '{}'::jsonb);
  v_inventory := COALESCE(v_char_data->'inventory', '{}'::jsonb);
  v_cash := GREATEST(0, COALESCE((v_inventory->>'cash')::integer, 0));
  v_weapons_arr := CASE WHEN jsonb_typeof(v_char_data->'weapons') = 'array' THEN v_char_data->'weapons' ELSE '[]'::jsonb END;
  v_gear_arr := CASE WHEN jsonb_typeof(v_inventory->'gear') = 'array' THEN v_inventory->'gear' ELSE '[]'::jsonb END;

  v_haggle_mod := public._extract_fixer_trading_modifier(v_char_data, v_rr.role_rank);
  v_upgraded_haggle :=
    COALESCE((v_char_data->'profile'->>'fixerHaggleUpgraded')::boolean, false)
    OR v_rr.role_rank >= 9;

  CREATE TEMP TABLE IF NOT EXISTS _tmp_fixer_lines (
    item_id uuid,
    item_name text,
    qty integer,
    unit_price integer,
    tier text,
    total_final integer,
    upfront integer,
    deferred integer
  ) ON COMMIT DROP;
  TRUNCATE TABLE _tmp_fixer_lines;

  FOR v_line IN SELECT value FROM jsonb_array_elements(p_cart) LOOP
    v_item_id := NULLIF(trim(COALESCE(v_line->>'itemId', '')), '')::uuid;
    v_qty := COALESCE((v_line->>'quantity')::integer, 0);

    IF v_item_id IS NULL OR v_qty < 1 OR v_qty > 99 THEN
      RAISE EXCEPTION 'Invalid cart item or quantity (must be 1..99).';
    END IF;

    SELECT * INTO v_item
    FROM public.campaign_marketplace_items mi
    WHERE mi.id = v_item_id AND mi.campaign_id = p_campaign_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Cart item % no longer exists in this campaign catalog.', v_item_id;
    END IF;
    IF v_item.is_available IS DISTINCT FROM true THEN
      RAISE EXCEPTION '"%" is no longer available.', v_item.item_name;
    END IF;

    v_tier := public._derive_price_tier(v_item.price, v_item.item_data->>'rarity');
    IF NOT public._is_fixer_rank_eligible_for_tier(v_rr.role_rank, v_tier) THEN
      RAISE EXCEPTION '"%" (% tier) exceeds your Fixer Rank % access.', v_item.item_name, v_tier, v_rr.role_rank;
    END IF;

    v_line_base := GREATEST(0, COALESCE(v_item.price, 0)) * v_qty;
    v_bonus_qty := CASE WHEN v_qty >= 5 THEN floor(v_qty / 5.0)::integer ELSE 0 END;
    v_delivered_qty := v_qty + v_bonus_qty;

    v_discount_rate := 0;
    IF p_use_haggle THEN
      v_haggle_roll := floor(random() * 10)::integer + 1;
      v_haggle_total := v_haggle_roll + v_haggle_mod;
      v_haggle_dv := public._tier_haggle_dv(v_tier);
      v_haggle_ok := v_haggle_total >= v_haggle_dv;
      IF v_haggle_ok THEN
        v_discount_rate := CASE WHEN v_upgraded_haggle THEN 0.20 ELSE 0.10 END;
      END IF;
      v_haggle_results := v_haggle_results || jsonb_build_array(
        jsonb_build_object(
          'itemName', v_item.item_name,
          'roll', v_haggle_roll,
          'modifier', v_haggle_mod,
          'total', v_haggle_total,
          'dv', v_haggle_dv,
          'succeeded', v_haggle_ok,
          'discountRate', v_discount_rate
        )
      );
    END IF;

    v_line_final := ROUND(v_line_base * (1.0 - v_discount_rate))::integer;

    IF p_use_deferred AND v_rr.role_rank >= 7 AND v_tier IN ('luxury', 'super_luxury') THEN
      v_line_upfront := floor(v_line_final / 2.0)::integer;
      v_line_deferred := v_line_final - v_line_upfront;
    ELSE
      v_line_upfront := v_line_final;
      v_line_deferred := 0;
    END IF;

    v_total_base := v_total_base + v_line_base;
    v_total_final := v_total_final + v_line_final;
    v_total_upfront := v_total_upfront + v_line_upfront;
    v_total_deferred := v_total_deferred + v_line_deferred;

    INSERT INTO _tmp_fixer_lines VALUES (
      v_item.id, v_item.item_name, v_delivered_qty, GREATEST(0, v_item.price), v_tier, v_line_final, v_line_upfront, v_line_deferred
    );

    v_raw_cat := lower(trim(COALESCE(v_item.item_data->>'category', v_item.item_type, 'other')));
    v_is_weapon := v_raw_cat IN ('weapon', 'weapons')
      OR lower(trim(COALESCE(v_item.item_type, ''))) IN (
        'pistol', 'smg', 'assault rifle', 'shotgun', 'sniper rifle', 'melee', 'heavy weapon', 'weapon', 'weapons'
      );
    v_is_cyberware := v_raw_cat IN ('cyberware', 'ripperdocs', 'ripperdoc');

    v_weight := CASE
      WHEN jsonb_typeof(v_item.item_data->'weightKg') = 'number' THEN (v_item.item_data->>'weightKg')::numeric
      WHEN COALESCE(v_item.item_data->>'weightKg', '') ~ '^[0-9]+(\.[0-9]+)?$' THEN (v_item.item_data->>'weightKg')::numeric
      WHEN v_is_weapon THEN 1.5
      ELSE 0.5
    END;

    IF v_is_weapon THEN
      v_rof := CASE
        WHEN COALESCE(v_item.item_data->>'rof', v_item.item_data->'specs'->>'rof', '') ~ '^[0-9]+$'
          THEN GREATEST(1, (COALESCE(v_item.item_data->>'rof', v_item.item_data->'specs'->>'rof'))::integer)
        ELSE 1
      END;
      FOR v_idx IN 1..v_delivered_qty LOOP
        v_weapons_arr := v_weapons_arr || jsonb_build_array(
          jsonb_build_object(
            'id', 'fxr_wpn_' || replace(gen_random_uuid()::text, '-', ''),
            'name', v_item.item_name,
            'dmg', COALESCE(NULLIF(v_item.item_data->>'damage', ''), NULLIF(v_item.item_data->'specs'->>'damage', ''), '3D6'),
            'ammo', COALESCE(NULLIF(v_item.item_data->>'magazineCapacity', ''), NULLIF(v_item.item_data->'specs'->>'magazine', ''), '12'),
            'rof', v_rof,
            'notes', COALESCE(NULLIF(v_item.description, ''), v_item.item_type),
            'type', COALESCE(NULLIF(v_item.item_data->>'weaponType', ''), v_item.item_type),
            'weightKg', v_weight,
            'status', 'Stashed',
            'rarity', v_tier,
            'specs', jsonb_strip_nulls(jsonb_build_object(
              'damage', COALESCE(NULLIF(v_item.item_data->>'damage', ''), v_item.item_data->'specs'->>'damage', '3D6'),
              'range', COALESCE(NULLIF(v_item.item_data->>'range', ''), v_item.item_data->'specs'->>'range', 'Medium'),
              'rof', v_rof::text,
              'magazine', COALESCE(NULLIF(v_item.item_data->>'magazineCapacity', ''), v_item.item_data->'specs'->>'magazine', '12'),
              'weight', v_weight::text || ' kg'
            )),
            'mods', CASE WHEN jsonb_typeof(v_item.item_data->'availableAttachments') = 'array' THEN v_item.item_data->'availableAttachments' ELSE '[]'::jsonb END,
            'attachments', '{}'::jsonb,
            'condition', 100
          )
        );
      END LOOP;
    ELSIF v_is_cyberware THEN
      v_hl := 0;
      v_digits := substring(COALESCE(v_item.item_data->>'humanityLoss', '0') from '^(\d+)');
      IF v_digits IS NOT NULL THEN v_hl := v_digits::integer; END IF;
      v_armor_sp := 0;
      v_digits := substring((COALESCE(v_item.item_data->>'effect', '') || ' ' || COALESCE(v_item.description, '')) from '(?i)sp\s*(\d+)');
      IF v_digits IS NOT NULL THEN v_armor_sp := v_digits::integer; END IF;
      v_body_sys := CASE lower(COALESCE(v_item.item_data->>'cyberwareSlot', ''))
        WHEN 'neuralware' THEN 'neuralLink'
        WHEN 'neurallink' THEN 'neuralLink'
        WHEN 'cyberaudio' THEN 'cyberaudioSuite'
        WHEN 'cybereye' THEN 'rightCybereye'
        WHEN 'cyberarm' THEN 'rightCyberarm'
        WHEN 'cyberleg' THEN 'rightCyberleg'
        WHEN 'fashionware' THEN 'fashionware'
        WHEN 'borgware' THEN 'borgware'
        WHEN 'external' THEN 'externalCyberware'
        ELSE 'internalCyberware'
      END;
      FOR v_idx IN 1..v_delivered_qty LOOP
        INSERT INTO public.character_cybernetic_assets (
          campaign_id, character_id, owner_user_id, marketplace_item_id,
          item_name, body_system, slot_type, status, purchase_type,
          unit_price, humanity_loss, armor_sp, item_snapshot
        ) VALUES (
          p_campaign_id, p_character_id, v_auth.owner_user_id, v_item.id,
          v_item.item_name, v_body_sys, COALESCE(v_item.item_data->>'cyberwareSlot', v_item.item_type, 'option'),
          'owned_ready', 'full', GREATEST(0, v_item.price), v_hl, v_armor_sp,
          jsonb_build_object(
            'item_name', v_item.item_name,
            'item_type', v_item.item_type,
            'description', v_item.description,
            'price', v_item.price,
            'item_data', v_item.item_data
          )
        );
      END LOOP;
    ELSE
      v_gear_cat := CASE
        WHEN v_raw_cat = 'armor' THEN 'armor'
        WHEN v_raw_cat IN ('clothing', 'fashion') THEN 'clothing'
        WHEN v_raw_cat IN ('consumable', 'consumables') THEN 'consumables'
        WHEN v_raw_cat IN ('gear', 'tool', 'tools') THEN 'tools'
        ELSE 'misc'
      END;
      v_gear_arr := v_gear_arr || jsonb_build_array(
        jsonb_build_object(
          'id', 'fxr_gear_' || replace(gen_random_uuid()::text, '-', ''),
          'item', v_item.item_name,
          'notes', COALESCE(NULLIF(trim(v_item.description), ''), v_item.item_type),
          'category', v_gear_cat,
          'type', v_item.item_type,
          'qty', v_delivered_qty,
          'weightKg', v_weight,
          'price', v_item.price,
          'isEquipped', false,
          'rarity', v_tier,
          'specs', COALESCE(v_item.item_data->'specs', '{}'::jsonb),
          'mods', '[]'::jsonb,
          'condition', 100,
          'iconType', v_gear_cat
        )
      );
    END IF;

    INSERT INTO public.campaign_marketplace_purchases (
      campaign_id, item_id, character_id, buyer_user_id,
      item_snapshot, quantity, unit_price, total_price
    ) VALUES (
      p_campaign_id, v_item.id, p_character_id, auth.uid(),
      jsonb_build_object(
        'item_name', v_item.item_name,
        'category', v_raw_cat,
        'character_name', v_auth.character_name,
        'source', 'fixer_downtime_marketplace',
        'tier', v_tier,
        'paid_quantity', v_qty,
        'bonus_quantity', v_bonus_qty,
        'delivered_quantity', v_delivered_qty,
        'deferred', v_line_deferred > 0
      ),
      v_delivered_qty, GREATEST(0, v_item.price), v_line_final
    );

    v_purchased_summary := v_purchased_summary || CASE WHEN v_purchased_summary = '' THEN '' ELSE ', ' END ||
      format('%sx %s%s', v_delivered_qty, v_item.item_name, CASE WHEN v_bonus_qty > 0 THEN format(' (%s+%s free)', v_qty, v_bonus_qty) ELSE '' END);
  END LOOP;

  IF v_cash < v_total_upfront THEN
    RAISE EXCEPTION 'Insufficient Eurobucks: requires % eb upfront, wallet has % eb.', v_total_upfront, v_cash;
  END IF;

  v_new_cash := v_cash - v_total_upfront;

  v_inventory := jsonb_set(v_inventory, '{gear}', v_gear_arr, true);
  v_inventory := jsonb_set(v_inventory, '{cash}', to_jsonb(v_new_cash), true);
  v_char_data := jsonb_set(v_char_data, '{weapons}', v_weapons_arr, true);
  v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);
  v_char_data := jsonb_set(v_char_data, '{lastModified}', to_jsonb(v_now_iso), true);

  UPDATE public.campaign_characters
  SET character_data = v_char_data, updated_at = now()
  WHERE id = p_character_id AND campaign_id = p_campaign_id;

  INSERT INTO public.downtime_activity_history (
    campaign_id, character_id, actor_user_id, cycle_number,
    activity_type, role_snapshot, rank_snapshot, result_summary,
    eb_delta, humanity_delta, metadata
  ) VALUES (
    p_campaign_id, p_character_id, auth.uid(), v_auth.dt_cycle,
    'fixer_marketplace', 'Fixer', v_rr.role_rank,
    format('Fixer Sourcing (Rank %s): %s — Paid %s eb%s',
      v_rr.role_rank, v_purchased_summary, v_total_upfront,
      CASE WHEN v_total_deferred > 0 THEN format(' (+%s eb deferred 4 cycles)', v_total_deferred) ELSE '' END
    ),
    -v_total_upfront, 0,
    jsonb_build_object(
      'items', v_purchased_summary,
      'total_base_cost', v_total_base,
      'final_cost', v_total_final,
      'paid_upfront', v_total_upfront,
      'deferred_amount', v_total_deferred,
      'haggle_results', v_haggle_results
    )
  )
  RETURNING id INTO v_history_id;

  FOR v_def_rec IN SELECT * FROM _tmp_fixer_lines WHERE deferred > 0 LOOP
    INSERT INTO public.fixer_deferred_payments (
      campaign_id, character_id, item_id, item_name, quantity,
      total_amount, paid_upfront, remaining_amount,
      purchased_at_cycle, due_at_cycle, status, history_id
    ) VALUES (
      p_campaign_id, p_character_id, v_def_rec.item_id, v_def_rec.item_name, v_def_rec.qty,
      v_def_rec.total_final, v_def_rec.upfront, v_def_rec.deferred,
      v_auth.dt_cycle, v_auth.dt_cycle + 4, 'pending', v_history_id
    );
  END LOOP;

  INSERT INTO public.gm_downtime_notifications (
    campaign_id, character_id, character_name, activity_type, message, history_id
  ) VALUES (
    p_campaign_id, p_character_id, v_auth.character_name, 'fixer_marketplace',
    format('%s sourced items via Fixer Marketplace (%s eb paid%s): %s',
      v_auth.character_name, v_total_upfront,
      CASE WHEN v_total_deferred > 0 THEN format(', %s eb deferred', v_total_deferred) ELSE '' END,
      v_purchased_summary
    ),
    v_history_id
  );

  UPDATE public.character_downtime_states
  SET
    status = 'locked',
    last_activity_type = 'fixer_marketplace',
    last_activity_summary = format('Fixer Sourcing: %s (-%s eb)', v_purchased_summary, v_total_upfront),
    last_completed_at = now()
  WHERE character_id = p_character_id;

  RETURN jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'character_name', v_auth.character_name,
    'fixer_rank', v_rr.role_rank,
    'haggle_attempted', p_use_haggle,
    'haggle_results', v_haggle_results,
    'total_base_cost', v_total_base,
    'final_cost', v_total_final,
    'paid_upfront', v_total_upfront,
    'deferred_amount', v_total_deferred,
    'previous_cash', v_cash,
    'new_cash', v_new_cash,
    'history_id', v_history_id
  );
END;
$$;

-- ============================================================================
-- SECTION 5: TRAUMA TEAM SUBSCRIPTION SYSTEM & 4-DOWNTIME MONTHLY BILLING
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.campaign_trauma_team_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  plan_key text NOT NULL,
  name text NOT NULL,
  monthly_price_eb integer NOT NULL CHECK (monthly_price_eb >= 0),
  response_time text NOT NULL DEFAULT '',
  benefits_text text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, plan_key)
);

CREATE TABLE IF NOT EXISTS public.character_trauma_team_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL UNIQUE REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  plan_key text NOT NULL,
  plan_name text NOT NULL,
  status text NOT NULL CHECK (status IN ('active', 'company_sponsored', 'canceled', 'payment_failed')),
  monthly_price_snapshot integer NOT NULL DEFAULT 0 CHECK (monthly_price_snapshot >= 0),
  is_company_sponsored boolean NOT NULL DEFAULT false,
  sponsored_reason text,
  start_cycle integer NOT NULL DEFAULT 0,
  next_billing_cycle integer NOT NULL DEFAULT 4,
  last_billed_cycle integer,
  last_billing_result text,
  last_notification_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trauma_team_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  character_name text NOT NULL DEFAULT 'Operative',
  notification_type text NOT NULL,
  message text NOT NULL,
  cycle_number integer NOT NULL DEFAULT 0,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trauma_team_billing_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES public.character_trauma_team_subscriptions(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  billing_cycle integer NOT NULL,
  amount_eb integer NOT NULL DEFAULT 0,
  outcome text NOT NULL CHECK (outcome IN ('paid', 'payment_failed', 'company_sponsored_skipped')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (subscription_id, billing_cycle)
);

CREATE INDEX IF NOT EXISTS idx_tt_subs_campaign ON public.character_trauma_team_subscriptions (campaign_id, status);
CREATE INDEX IF NOT EXISTS idx_tt_notif_char ON public.trauma_team_notifications (character_id, created_at DESC);

ALTER TABLE public.campaign_trauma_team_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_trauma_team_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trauma_team_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trauma_team_billing_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Campaign members view Trauma Team plans" ON public.campaign_trauma_team_plans;
CREATE POLICY "Campaign members view Trauma Team plans"
  ON public.campaign_trauma_team_plans FOR SELECT
  TO authenticated
  USING (public._is_user_campaign_member(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "GM manages Trauma Team plans" ON public.campaign_trauma_team_plans;
CREATE POLICY "GM manages Trauma Team plans"
  ON public.campaign_trauma_team_plans FOR ALL
  TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()))
  WITH CHECK (public._is_user_campaign_gm(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "Owners and GM view character Trauma Team subscriptions" ON public.character_trauma_team_subscriptions;
CREATE POLICY "Owners and GM view character Trauma Team subscriptions"
  ON public.character_trauma_team_subscriptions FOR SELECT
  TO authenticated
  USING (
    public._is_user_campaign_gm(campaign_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.campaign_characters cc
      WHERE cc.id = character_id AND cc.owner_user_id = auth.uid() AND cc.character_type = 'pc'
    )
  );

DROP POLICY IF EXISTS "Owners and GM view Trauma Team notifications" ON public.trauma_team_notifications;
CREATE POLICY "Owners and GM view Trauma Team notifications"
  ON public.trauma_team_notifications FOR SELECT
  TO authenticated
  USING (
    public._is_user_campaign_gm(campaign_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.campaign_characters cc
      WHERE cc.id = character_id AND cc.owner_user_id = auth.uid() AND cc.character_type = 'pc'
    )
  );

DROP POLICY IF EXISTS "Owners and GM view Trauma Team billing logs" ON public.trauma_team_billing_logs;
CREATE POLICY "Owners and GM view Trauma Team billing logs"
  ON public.trauma_team_billing_logs FOR SELECT
  TO authenticated
  USING (
    public._is_user_campaign_gm(campaign_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.campaign_characters cc
      WHERE cc.id = character_id AND cc.owner_user_id = auth.uid() AND cc.character_type = 'pc'
    )
  );

DROP FUNCTION IF EXISTS public.ensure_campaign_trauma_team_plans(uuid);
CREATE OR REPLACE FUNCTION public.ensure_campaign_trauma_team_plans(p_campaign_id uuid)
RETURNS SETOF public.campaign_trauma_team_plans
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public._is_user_campaign_member(p_campaign_id, auth.uid()) THEN
    RAISE EXCEPTION 'Campaign membership required.';
  END IF;

  INSERT INTO public.campaign_trauma_team_plans (
    campaign_id, plan_key, name, monthly_price_eb, response_time, benefits_text, summary, sort_order, is_active
  )
  VALUES
    (
      p_campaign_id, 'silver', 'Trauma Team Silver', 500, '7 Minutes (CPR p.151)',
      '24/7 armed AV-4 medical evacuation & stabilization. Patient covers ammunition, replacement cyberware, and extraordinary hospital surgery costs if any.',
      'Standard street-ops coverage (Exec Rank 6+ receives Company Sponsored free).',
      1, true
    ),
    (
      p_campaign_id, 'executive', 'Trauma Team Executive', 1000, '3 Minutes Priority (CPR p.151)',
      'Priority armored AV-4 combat extraction, full ICU stabilization, trauma surgery & basic hospital recovery covered under corporate/executive retainer.',
      'Priority corporate coverage (Exec Rank 8+ receives Company Sponsored free).',
      2, true
    )
  ON CONFLICT (campaign_id, plan_key) DO NOTHING;

  RETURN QUERY
  SELECT * FROM public.campaign_trauma_team_plans
  WHERE campaign_id = p_campaign_id
  ORDER BY sort_order ASC;
END;
$$;

DROP FUNCTION IF EXISTS public.upsert_campaign_trauma_team_plan(uuid, text, text, integer, text, text, text, integer, boolean);
CREATE OR REPLACE FUNCTION public.upsert_campaign_trauma_team_plan(
  p_campaign_id uuid,
  p_plan_key text,
  p_name text,
  p_monthly_price_eb integer,
  p_response_time text DEFAULT '',
  p_benefits_text text DEFAULT '',
  p_summary text DEFAULT '',
  p_sort_order integer DEFAULT 1,
  p_is_active boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_row public.campaign_trauma_team_plans%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, auth.uid()) THEN
    RAISE EXCEPTION 'Only the campaign GM can configure Trauma Team plans.';
  END IF;

  INSERT INTO public.campaign_trauma_team_plans (
    campaign_id, plan_key, name, monthly_price_eb, response_time, benefits_text, summary, sort_order, is_active
  ) VALUES (
    p_campaign_id,
    lower(trim(p_plan_key)),
    trim(p_name),
    GREATEST(0, COALESCE(p_monthly_price_eb, 0)),
    COALESCE(trim(p_response_time), ''),
    COALESCE(trim(p_benefits_text), ''),
    COALESCE(trim(p_summary), ''),
    GREATEST(1, COALESCE(p_sort_order, 1)),
    COALESCE(p_is_active, true)
  )
  ON CONFLICT (campaign_id, plan_key) DO UPDATE SET
    name = EXCLUDED.name,
    monthly_price_eb = EXCLUDED.monthly_price_eb,
    response_time = EXCLUDED.response_time,
    benefits_text = EXCLUDED.benefits_text,
    summary = EXCLUDED.summary,
    sort_order = EXCLUDED.sort_order,
    is_active = EXCLUDED.is_active,
    updated_at = now()
  RETURNING * INTO v_row;

  RETURN jsonb_build_object('success', true, 'plan_id', v_row.id);
END;
$$;

DROP FUNCTION IF EXISTS public.sync_exec_trauma_team_coverage(uuid, uuid);
CREATE OR REPLACE FUNCTION public.sync_exec_trauma_team_coverage(
  p_campaign_id uuid,
  p_character_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_char public.campaign_characters%ROWTYPE;
  v_role text;
  v_rank_txt text;
  v_rank integer := 0;
  v_plan_key text;
  v_plan_name text;
  v_cur_cycle integer := 0;
  v_sub public.character_trauma_team_subscriptions%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id AND cc.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'Character not found.'; END IF;

  IF NOT public._is_user_campaign_gm(p_campaign_id, v_uid)
     AND (v_char.owner_user_id IS DISTINCT FROM v_uid OR v_char.character_type <> 'pc') THEN
    RAISE EXCEPTION 'Unauthorized character access.';
  END IF;

  PERFORM public.ensure_campaign_trauma_team_plans(p_campaign_id);

  v_role := lower(trim(COALESCE(v_char.character_data->'profile'->>'role', '')));
  v_rank_txt := NULLIF(trim(COALESCE(v_char.character_data->'profile'->>'roleAbilityRank', '')), '');
  IF v_rank_txt ~ '^[0-9]+$' THEN
    v_rank := GREATEST(0, v_rank_txt::integer);
  END IF;

  SELECT COALESCE(cycle_number, 0) INTO v_cur_cycle
  FROM public.character_downtime_states WHERE character_id = p_character_id;

  IF v_role = 'exec' AND v_rank >= 6 THEN
    v_plan_key := CASE WHEN v_rank >= 8 THEN 'executive' ELSE 'silver' END;
    v_plan_name := CASE WHEN v_rank >= 8 THEN 'Trauma Team Executive' ELSE 'Trauma Team Silver' END;

    INSERT INTO public.character_trauma_team_subscriptions (
      campaign_id, character_id, plan_key, plan_name, status, monthly_price_snapshot,
      is_company_sponsored, sponsored_reason, start_cycle, next_billing_cycle,
      last_notification_message
    ) VALUES (
      p_campaign_id, p_character_id, v_plan_key, v_plan_name, 'company_sponsored', 0,
      true, format('Exec Rank %s', v_rank), v_cur_cycle, v_cur_cycle + 4,
      format('COMPANY SPONSORED – NO PERSONAL EB DEDUCTION (Exec Rank %s).', v_rank)
    )
    ON CONFLICT (character_id) DO UPDATE SET
      plan_key = EXCLUDED.plan_key,
      plan_name = EXCLUDED.plan_name,
      status = 'company_sponsored',
      monthly_price_snapshot = 0,
      is_company_sponsored = true,
      sponsored_reason = EXCLUDED.sponsored_reason,
      last_notification_message = EXCLUDED.last_notification_message,
      updated_at = now();

    RETURN jsonb_build_object('success', true, 'company_sponsored', true, 'plan_key', v_plan_key);
  ELSE
    SELECT * INTO v_sub FROM public.character_trauma_team_subscriptions WHERE character_id = p_character_id;
    IF FOUND AND v_sub.is_company_sponsored THEN
      UPDATE public.character_trauma_team_subscriptions
      SET
        status = 'canceled',
        is_company_sponsored = false,
        sponsored_reason = NULL,
        last_notification_message = 'Company-sponsored Exec coverage ended due to role/rank change.',
        updated_at = now()
      WHERE character_id = p_character_id;
    END IF;
    RETURN jsonb_build_object('success', true, 'company_sponsored', false);
  END IF;
END;
$$;

DROP FUNCTION IF EXISTS public.purchase_trauma_team_subscription(uuid, uuid, text);
CREATE OR REPLACE FUNCTION public.purchase_trauma_team_subscription(
  p_campaign_id uuid,
  p_character_id uuid,
  p_plan_key text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_char public.campaign_characters%ROWTYPE;
  v_plan public.campaign_trauma_team_plans%ROWTYPE;
  v_exec jsonb;
  v_cash integer := 0;
  v_new_cash integer;
  v_cur_cycle integer := 0;
  v_next_cycle integer;
  v_char_data jsonb;
  v_inventory jsonb;
  v_sub_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;

  v_exec := public.sync_exec_trauma_team_coverage(p_campaign_id, p_character_id);
  IF COALESCE((v_exec->>'company_sponsored')::boolean, false) THEN
    RETURN jsonb_build_object('success', true, 'company_sponsored', true);
  END IF;

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id AND cc.campaign_id = p_campaign_id
  FOR UPDATE;

  SELECT * INTO v_plan
  FROM public.campaign_trauma_team_plans pl
  WHERE pl.campaign_id = p_campaign_id
    AND pl.plan_key = lower(trim(p_plan_key))
    AND pl.is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected Trauma Team coverage plan is unavailable.';
  END IF;

  v_char_data := COALESCE(v_char.character_data, '{}'::jsonb);
  v_inventory := COALESCE(v_char_data->'inventory', '{}'::jsonb);
  v_cash := GREATEST(0, COALESCE((v_inventory->>'cash')::integer, 0));

  IF v_cash < v_plan.monthly_price_eb THEN
    RAISE EXCEPTION 'Insufficient Eurobucks: requires % eb for %, wallet has % eb.',
      v_plan.monthly_price_eb, v_plan.name, v_cash;
  END IF;

  v_new_cash := v_cash - v_plan.monthly_price_eb;
  v_inventory := jsonb_set(v_inventory, '{cash}', to_jsonb(v_new_cash), true);
  v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);

  UPDATE public.campaign_characters
  SET character_data = v_char_data, updated_at = now()
  WHERE id = p_character_id;

  SELECT COALESCE(cycle_number, 0) INTO v_cur_cycle
  FROM public.character_downtime_states WHERE character_id = p_character_id;
  v_next_cycle := v_cur_cycle + 4;

  INSERT INTO public.character_trauma_team_subscriptions (
    campaign_id, character_id, plan_key, plan_name, status, monthly_price_snapshot,
    is_company_sponsored, sponsored_reason, start_cycle, next_billing_cycle,
    last_billed_cycle, last_billing_result, last_notification_message
  ) VALUES (
    p_campaign_id, p_character_id, v_plan.plan_key, v_plan.name, 'active', v_plan.monthly_price_eb,
    false, NULL, v_cur_cycle, v_next_cycle, v_cur_cycle, 'paid',
    format('Subscribed to %s (%s eb paid). Next monthly payment due on Downtime Cycle #%s.',
      v_plan.name, v_plan.monthly_price_eb, v_next_cycle)
  )
  ON CONFLICT (character_id) DO UPDATE SET
    plan_key = EXCLUDED.plan_key,
    plan_name = EXCLUDED.plan_name,
    status = 'active',
    monthly_price_snapshot = EXCLUDED.monthly_price_snapshot,
    is_company_sponsored = false,
    sponsored_reason = NULL,
    start_cycle = v_cur_cycle,
    next_billing_cycle = v_next_cycle,
    last_billed_cycle = v_cur_cycle,
    last_billing_result = 'paid',
    last_notification_message = EXCLUDED.last_notification_message,
    updated_at = now()
  RETURNING id INTO v_sub_id;

  INSERT INTO public.trauma_team_notifications (
    campaign_id, character_id, character_name, notification_type, message, cycle_number
  ) VALUES (
    p_campaign_id, p_character_id, v_char.character_name, 'subscribed',
    format('Activated %s (-%s eb). Next billing cycle: #%s.', v_plan.name, v_plan.monthly_price_eb, v_next_cycle),
    v_cur_cycle
  );

  RETURN jsonb_build_object('success', true, 'subscription_id', v_sub_id, 'new_cash', v_new_cash);
END;
$$;

DROP FUNCTION IF EXISTS public.cancel_trauma_team_subscription(uuid, uuid);
CREATE OR REPLACE FUNCTION public.cancel_trauma_team_subscription(
  p_campaign_id uuid,
  p_character_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_char public.campaign_characters%ROWTYPE;
  v_sub public.character_trauma_team_subscriptions%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;

  SELECT * INTO v_char FROM public.campaign_characters
  WHERE id = p_character_id AND campaign_id = p_campaign_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Character not found.'; END IF;

  IF NOT public._is_user_campaign_gm(p_campaign_id, v_uid)
     AND (v_char.owner_user_id IS DISTINCT FROM v_uid OR v_char.character_type <> 'pc') THEN
    RAISE EXCEPTION 'Unauthorized to cancel this subscription.';
  END IF;

  SELECT * INTO v_sub FROM public.character_trauma_team_subscriptions
  WHERE character_id = p_character_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', true);
  END IF;

  IF v_sub.is_company_sponsored THEN
    RAISE EXCEPTION 'Company-sponsored Exec coverage cannot be manually canceled.';
  END IF;

  UPDATE public.character_trauma_team_subscriptions
  SET
    status = 'canceled',
    last_notification_message = 'Subscription canceled by operative/GM. No further recurring deductions will occur.',
    updated_at = now()
  WHERE id = v_sub.id;

  INSERT INTO public.trauma_team_notifications (
    campaign_id, character_id, character_name, notification_type, message, cycle_number
  ) VALUES (
    p_campaign_id, p_character_id, v_char.character_name, 'canceled',
    format('Canceled %s subscription. Future monthly deductions stopped.', v_sub.plan_name),
    COALESCE((SELECT cycle_number FROM public.character_downtime_states WHERE character_id = p_character_id), 0)
  );

  RETURN jsonb_build_object('success', true);
END;
$$;

-- Upgrade gm_set_downtime_status to process idempotent Trauma Team Monthly (4-Downtime) Billing
DROP FUNCTION IF EXISTS public.gm_set_downtime_status(uuid, uuid[], text);
CREATE OR REPLACE FUNCTION public.gm_set_downtime_status(
  p_campaign_id uuid,
  p_character_ids uuid[],
  p_new_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_clean_status text := lower(trim(COALESCE(p_new_status, '')));
  v_char public.campaign_characters%ROWTYPE;
  v_state public.character_downtime_states%ROWTYPE;
  v_new_cycle integer;
  v_affected integer := 0;
  v_due public.fixer_deferred_payments%ROWTYPE;
  v_settled_count integer := 0;
  v_settled_total integer := 0;
  v_cash integer;
  v_tt_sub public.character_trauma_team_subscriptions%ROWTYPE;
  v_tt_role text;
  v_tt_rank integer := 0;
  v_tt_rank_txt text;
  v_tt_price integer;
  v_tt_log_id uuid;
  v_tt_msg text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;

  SELECT cm.role INTO v_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id AND cm.user_id = v_uid;

  IF lower(trim(COALESCE(v_role, ''))) <> 'gm' THEN
    RAISE EXCEPTION 'Only the campaign GM can unlock or lock character Downtime.';
  END IF;

  IF v_clean_status NOT IN ('available', 'locked') THEN
    RAISE EXCEPTION 'Status must be "available" or "locked".';
  END IF;

  FOR v_char IN
    SELECT * FROM public.campaign_characters cc
    WHERE cc.campaign_id = p_campaign_id
      AND cc.id = ANY(COALESCE(p_character_ids, ARRAY[]::uuid[]))
      AND lower(trim(COALESCE(cc.character_type, 'pc'))) = 'pc'
    FOR UPDATE
  LOOP
    INSERT INTO public.character_downtime_states (character_id, campaign_id, status, cycle_number)
    VALUES (v_char.id, p_campaign_id, 'locked', 0)
    ON CONFLICT (character_id) DO NOTHING;

    SELECT * INTO v_state
    FROM public.character_downtime_states
    WHERE character_id = v_char.id
    FOR UPDATE;

    IF v_clean_status = 'available' THEN
      v_new_cycle := v_state.cycle_number + 1;

      UPDATE public.character_downtime_states
      SET
        status = 'available',
        cycle_number = v_new_cycle,
        last_unlocked_at = now(),
        last_unlocked_by = v_uid,
        install_changes_count = 0,
        install_started_at = NULL,
        install_notes = '[]'::jsonb
      WHERE character_id = v_char.id;

      -- 1) Auto-settle any pending Rank 7-8 Fixer deferred payments due at/before v_new_cycle
      FOR v_due IN
        SELECT * FROM public.fixer_deferred_payments dp
        WHERE dp.campaign_id = p_campaign_id
          AND dp.character_id = v_char.id
          AND dp.status = 'pending'
          AND v_new_cycle >= dp.due_at_cycle
        FOR UPDATE
      LOOP
        SELECT GREATEST(0, COALESCE((character_data->'inventory'->>'cash')::integer, 0))
        INTO v_cash
        FROM public.campaign_characters WHERE id = v_char.id;

        PERFORM public._set_character_cash(v_char.id, v_cash - v_due.remaining_amount);

        UPDATE public.fixer_deferred_payments
        SET status = 'paid', settled_at = now(), settled_cycle = v_new_cycle
        WHERE id = v_due.id AND status = 'pending';

        INSERT INTO public.gm_downtime_notifications (
          campaign_id, character_id, character_name, activity_type, message, history_id
        ) VALUES (
          p_campaign_id, v_char.id, v_char.character_name, 'fixer_marketplace',
          format('Auto-settled 4-cycle Fixer deferred payment for %s (%s): %s eb collected%s.',
            v_char.character_name, v_due.item_name, v_due.remaining_amount,
            CASE WHEN v_cash < v_due.remaining_amount THEN format(' (wallet had %s eb; floored at 0 eb)', v_cash) ELSE '' END
          ),
          v_due.history_id
        );

        v_settled_count := v_settled_count + 1;
        v_settled_total := v_settled_total + v_due.remaining_amount;
      END LOOP;

      -- 2) Sync Exec Company-Sponsored Trauma Team eligibility + Monthly (4-Downtime) Subscription Billing
      v_tt_role := lower(trim(COALESCE(v_char.character_data->'profile'->>'role', '')));
      v_tt_rank_txt := NULLIF(trim(COALESCE(v_char.character_data->'profile'->>'roleAbilityRank', '')), '');
      v_tt_rank := CASE WHEN v_tt_rank_txt ~ '^[0-9]+$' THEN GREATEST(0, v_tt_rank_txt::integer) ELSE 0 END;

      IF v_tt_role = 'exec' AND v_tt_rank >= 6 THEN
        INSERT INTO public.character_trauma_team_subscriptions (
          campaign_id, character_id, plan_key, plan_name, status, monthly_price_snapshot,
          is_company_sponsored, sponsored_reason, start_cycle, next_billing_cycle, last_notification_message
        ) VALUES (
          p_campaign_id, v_char.id,
          CASE WHEN v_tt_rank >= 8 THEN 'executive' ELSE 'silver' END,
          CASE WHEN v_tt_rank >= 8 THEN 'Trauma Team Executive' ELSE 'Trauma Team Silver' END,
          'company_sponsored', 0, true, format('Exec Rank %s', v_tt_rank),
          v_new_cycle, v_new_cycle + 4,
          format('COMPANY SPONSORED – NO PERSONAL EB DEDUCTION (Exec Rank %s).', v_tt_rank)
        )
        ON CONFLICT (character_id) DO UPDATE SET
          plan_key = EXCLUDED.plan_key,
          plan_name = EXCLUDED.plan_name,
          status = 'company_sponsored',
          monthly_price_snapshot = 0,
          is_company_sponsored = true,
          sponsored_reason = EXCLUDED.sponsored_reason,
          last_notification_message = EXCLUDED.last_notification_message,
          updated_at = now();
      ELSE
        SELECT * INTO v_tt_sub
        FROM public.character_trauma_team_subscriptions tts
        WHERE tts.character_id = v_char.id
        FOR UPDATE;

        IF FOUND AND v_tt_sub.status = 'active' AND NOT v_tt_sub.is_company_sponsored
           AND v_new_cycle >= v_tt_sub.next_billing_cycle THEN
          -- Idempotent log check ensures cycle v_new_cycle can NEVER be double-billed
          v_tt_price := GREATEST(0, COALESCE(v_tt_sub.monthly_price_snapshot, 0));

          SELECT GREATEST(0, COALESCE((character_data->'inventory'->>'cash')::integer, 0))
          INTO v_cash
          FROM public.campaign_characters WHERE id = v_char.id;

          IF v_cash >= v_tt_price THEN
            INSERT INTO public.trauma_team_billing_logs (
              subscription_id, campaign_id, character_id, billing_cycle, amount_eb, outcome
            ) VALUES (
              v_tt_sub.id, p_campaign_id, v_char.id, v_new_cycle, v_tt_price, 'paid'
            )
            ON CONFLICT (subscription_id, billing_cycle) DO NOTHING
            RETURNING id INTO v_tt_log_id;

            IF v_tt_log_id IS NOT NULL THEN
              PERFORM public._set_character_cash(v_char.id, v_cash - v_tt_price);
              v_tt_msg := format('Monthly Trauma Team %s renewal paid at Cycle #%s (-%s eb). Next due Cycle #%s.',
                v_tt_sub.plan_name, v_new_cycle, v_tt_price, v_new_cycle + 4);

              UPDATE public.character_trauma_team_subscriptions
              SET
                last_billed_cycle = v_new_cycle,
                next_billing_cycle = v_new_cycle + 4,
                last_billing_result = 'paid',
                last_notification_message = v_tt_msg,
                updated_at = now()
              WHERE id = v_tt_sub.id;

              INSERT INTO public.trauma_team_notifications (
                campaign_id, character_id, character_name, notification_type, message, cycle_number
              ) VALUES (
                p_campaign_id, v_char.id, v_char.character_name, 'billing_paid', v_tt_msg, v_new_cycle
              );
            END IF;
          ELSE
            INSERT INTO public.trauma_team_billing_logs (
              subscription_id, campaign_id, character_id, billing_cycle, amount_eb, outcome
            ) VALUES (
              v_tt_sub.id, p_campaign_id, v_char.id, v_new_cycle, 0, 'payment_failed'
            )
            ON CONFLICT (subscription_id, billing_cycle) DO NOTHING
            RETURNING id INTO v_tt_log_id;

            IF v_tt_log_id IS NOT NULL THEN
              v_tt_msg := format('Trauma Team %s payment failed at Cycle #%s (%s eb due, wallet has %s eb). Subscription canceled.',
                v_tt_sub.plan_name, v_new_cycle, v_tt_price, v_cash);

              UPDATE public.character_trauma_team_subscriptions
              SET
                status = 'payment_failed',
                last_billed_cycle = v_new_cycle,
                last_billing_result = 'payment_failed',
                last_notification_message = v_tt_msg,
                updated_at = now()
              WHERE id = v_tt_sub.id;

              INSERT INTO public.trauma_team_notifications (
                campaign_id, character_id, character_name, notification_type, message, cycle_number
              ) VALUES (
                p_campaign_id, v_char.id, v_char.character_name, 'payment_failed', v_tt_msg, v_new_cycle
              );

              INSERT INTO public.gm_downtime_notifications (
                campaign_id, character_id, character_name, activity_type, message
              ) VALUES (
                p_campaign_id, v_char.id, v_char.character_name, 'trauma_team', v_tt_msg
              );
            END IF;
          END IF;
        END IF;
      END IF;
    ELSE
      UPDATE public.character_downtime_states
      SET
        status = 'locked',
        install_changes_count = 0,
        install_started_at = NULL,
        install_notes = '[]'::jsonb
      WHERE character_id = v_char.id;
    END IF;

    v_affected := v_affected + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'affected_count', v_affected,
    'new_status', v_clean_status,
    'settled_deferred_count', v_settled_count,
    'settled_deferred_total', v_settled_total
  );
END;
$$;

-- Grants for all new tables & RPCs
GRANT SELECT ON TABLE public.character_creation_requests TO authenticated;
GRANT SELECT ON TABLE public.campaign_trauma_team_plans TO authenticated;
GRANT SELECT ON TABLE public.character_trauma_team_subscriptions TO authenticated;
GRANT SELECT ON TABLE public.trauma_team_notifications TO authenticated;
GRANT SELECT ON TABLE public.trauma_team_billing_logs TO authenticated;

-- ============================================================================
-- SECTION 6: YOUR CREW ACTIVE CHARACTER DISPLAY SUMMARY RPC
-- ============================================================================
-- Exposes ONLY read-only display summary fields (name, role, handle, portrait, HP)
-- for players' active PCs inside the "Your Crew" popup without relaxing
-- campaign_characters RLS or exposing character sheets, inventory, stats, or cash.
DROP FUNCTION IF EXISTS public.get_campaign_crew_active_characters(uuid);
CREATE OR REPLACE FUNCTION public.get_campaign_crew_active_characters(p_campaign_id uuid)
RETURNS TABLE (
  user_id uuid,
  character_id uuid,
  character_name text,
  role text,
  handle text,
  portrait_url text,
  current_hp integer,
  max_hp integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_member(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Campaign membership required to view crew active characters.';
  END IF;

  RETURN QUERY
  SELECT
    ac.user_id,
    cc.id AS character_id,
    cc.character_name,
    COALESCE(NULLIF(trim(cc.character_data->'profile'->>'role'), ''), 'Edgerunner') AS role,
    COALESCE(NULLIF(trim(cc.character_data->'profile'->>'handle'), ''), '') AS handle,
    COALESCE(NULLIF(trim(cc.character_data->'profile'->>'portraitUrl'), ''), '') AS portrait_url,
    CASE
      WHEN COALESCE(cc.character_data->'stats'->>'currentHp', '') ~ '^-?[0-9]+$'
        THEN (cc.character_data->'stats'->>'currentHp')::integer
      ELSE NULL
    END AS current_hp,
    CASE
      WHEN COALESCE(cc.character_data->'stats'->>'maxHp', '') ~ '^-?[0-9]+$'
        THEN (cc.character_data->'stats'->>'maxHp')::integer
      ELSE NULL
    END AS max_hp
  FROM public.campaign_member_active_characters ac
  JOIN public.campaign_members cm
    ON cm.campaign_id = ac.campaign_id
   AND cm.user_id = ac.user_id
  JOIN public.campaign_characters cc
    ON cc.id = ac.character_id
   AND cc.campaign_id = ac.campaign_id
  WHERE ac.campaign_id = p_campaign_id
    AND lower(trim(COALESCE(cm.role, ''))) = 'player'
    AND lower(trim(COALESCE(cc.character_type, ''))) = 'pc';
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_campaign_crew_active_characters(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_campaign_character(uuid, text, jsonb, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gm_delete_campaign_character(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transfer_campaign_character(uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_marketplace_item(uuid, uuid, integer, uuid, boolean, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.checkout_fixer_marketplace(uuid, uuid, jsonb, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_campaign_trauma_team_plans(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_campaign_trauma_team_plan(uuid, text, text, integer, text, text, text, integer, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_exec_trauma_team_coverage(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_trauma_team_subscription(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_trauma_team_subscription(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gm_set_downtime_status(uuid, uuid[], text) TO authenticated;
