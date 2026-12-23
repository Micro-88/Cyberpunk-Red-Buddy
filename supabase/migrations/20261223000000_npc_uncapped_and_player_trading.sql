-- ==============================================================================
-- PATCH v2.2: UNCAPPED NPC SUPPORT & PLAYER-TO-PLAYER TRADING (OUTSIDE DOWNTIME)
-- ==============================================================================
-- Additive migration extending baseline schema (20261222000000_baseline.sql).
-- Introduces:
--   1. campaign_audit_logs audit_domain extension ('player_trade')
--   2. public.campaign_player_trades table + indexes + RLS + Realtime publication
--   3. Safe recipient & tradeable inventory inspection RPCs (no secret sheet leaks)
--   4. Atomic create / respond (accept, decline, cancel) trade RPCs supporting:
--      - item_for_item (items <-> items)
--      - item_for_eb   (items <-> EB)
--      - eb_for_eb     (EB <-> EB)
--      - give          (one-way gift of items and/or EB, optional instant transfer)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. EXTEND AUDIT DOMAIN CHECK CONSTRAINT
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'campaign_audit_logs_audit_domain_check'
  ) THEN
    ALTER TABLE public.campaign_audit_logs
      DROP CONSTRAINT campaign_audit_logs_audit_domain_check;
  END IF;

  ALTER TABLE public.campaign_audit_logs
    ADD CONSTRAINT campaign_audit_logs_audit_domain_check CHECK (
      audit_domain IN (
        'currency',
        'healing',
        'critical_injury',
        'item_distribution',
        'quickchange',
        'player_trade'
      )
    );
END
$$;

-- ------------------------------------------------------------------------------
-- 2. CAMPAIGN PLAYER TRADES TABLE & RLS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_player_trades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  initiator_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  initiator_character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  recipient_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  trade_mode text NOT NULL CHECK (
    trade_mode IN ('item_for_item', 'item_for_eb', 'eb_for_eb', 'give')
  ),
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'accepted', 'declined', 'cancelled')
  ),
  offered_eb integer NOT NULL DEFAULT 0 CHECK (offered_eb >= 0),
  requested_eb integer NOT NULL DEFAULT 0 CHECK (requested_eb >= 0),
  offered_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  requested_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  note text NOT NULL DEFAULT '',
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT campaign_player_trades_diff_chars CHECK (
    initiator_character_id <> recipient_character_id
  ),
  CONSTRAINT campaign_player_trades_items_arrays CHECK (
    jsonb_typeof(offered_items) = 'array' AND jsonb_typeof(requested_items) = 'array'
  )
);

CREATE INDEX IF NOT EXISTS idx_campaign_player_trades_campaign_status
  ON public.campaign_player_trades (campaign_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_player_trades_initiator_char
  ON public.campaign_player_trades (initiator_character_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_player_trades_recipient_char
  ON public.campaign_player_trades (recipient_character_id, created_at DESC);

ALTER TABLE public.campaign_player_trades ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "campaign_player_trades_select_scope" ON public.campaign_player_trades;

CREATE POLICY "campaign_player_trades_select_scope"
  ON public.campaign_player_trades FOR SELECT TO authenticated
  USING (
    public._is_user_campaign_gm(campaign_id, auth.uid())
    OR initiator_user_id = auth.uid()
    OR recipient_user_id = auth.uid()
  );

REVOKE ALL ON TABLE public.campaign_player_trades FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.campaign_player_trades TO authenticated;
GRANT ALL ON TABLE public.campaign_player_trades TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.campaign_player_trades;
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;
  END IF;
END
$$;

-- ------------------------------------------------------------------------------
-- 3. INTERNAL TRADING HELPERS (NOT EXPOSED TO PUBLIC/AUTHENTICATED)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._trade_get_cash(p_char_data jsonb)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_raw text := NULLIF(trim(COALESCE(p_char_data->'inventory'->>'cash', '')), '');
BEGIN
  IF v_raw IS NOT NULL AND v_raw ~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    RETURN ROUND(v_raw::numeric)::integer;
  END IF;
  RETURN 0;
END;
$$;

CREATE OR REPLACE FUNCTION public._trade_character_has_asset(
  p_campaign_id uuid,
  p_character_id uuid,
  p_char_data jsonb,
  p_item jsonb
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_kind text := lower(trim(COALESCE(p_item->>'kind', '')));
  v_item_id text := trim(COALESCE(p_item->>'id', ''));
  v_req_qty integer := GREATEST(1, COALESCE(NULLIF(p_item->>'qty', '')::integer, 1));
  v_elem jsonb;
  v_cur_qty integer;
  v_asset_count integer := 0;
BEGIN
  IF v_item_id = '' THEN
    RETURN false;
  END IF;

  IF v_kind = 'weapon' THEN
    IF jsonb_typeof(p_char_data->'weapons') <> 'array' THEN
      RETURN false;
    END IF;
    RETURN EXISTS (
      SELECT 1
      FROM jsonb_array_elements(p_char_data->'weapons') e
      WHERE COALESCE(e->>'id', '') = v_item_id
    );

  ELSIF v_kind = 'gear' THEN
    IF jsonb_typeof(p_char_data->'inventory'->'gear') <> 'array' THEN
      RETURN false;
    END IF;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(p_char_data->'inventory'->'gear') LOOP
      IF COALESCE(v_elem->>'id', '') = v_item_id THEN
        v_cur_qty := GREATEST(1, COALESCE(NULLIF(v_elem->>'qty', '')::integer, 1));
        RETURN v_cur_qty >= v_req_qty;
      END IF;
    END LOOP;
    RETURN false;

  ELSIF v_kind = 'ammo' THEN
    IF jsonb_typeof(p_char_data->'inventory'->'ammo') <> 'array' THEN
      RETURN false;
    END IF;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(p_char_data->'inventory'->'ammo') LOOP
      IF COALESCE(v_elem->>'id', '') = v_item_id THEN
        v_cur_qty := GREATEST(1, COALESCE(NULLIF(v_elem->>'qty', '')::integer, 1));
        RETURN v_cur_qty >= v_req_qty;
      END IF;
    END LOOP;
    RETURN false;

  ELSIF v_kind = 'cyberware' THEN
    SELECT COUNT(*)
    INTO v_asset_count
    FROM public.character_cybernetic_assets ca
    WHERE ca.id::text = v_item_id
      AND ca.campaign_id = p_campaign_id
      AND ca.character_id = p_character_id
      AND ca.status IN ('owned_ready', 'removed')
      AND ca.installed_slot_id IS NULL;
    RETURN v_asset_count > 0;
  END IF;

  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public._trade_transfer_asset(
  p_campaign_id uuid,
  p_from_char_id uuid,
  p_to_char_id uuid,
  p_to_owner_id uuid,
  p_item jsonb
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_kind text := lower(trim(COALESCE(p_item->>'kind', '')));
  v_item_id text := trim(COALESCE(p_item->>'id', ''));
  v_qty integer := GREATEST(1, COALESCE(NULLIF(p_item->>'qty', '')::integer, 1));
  v_from_char public.campaign_characters%ROWTYPE;
  v_to_char public.campaign_characters%ROWTYPE;
  v_from_data jsonb;
  v_to_data jsonb;
  v_from_inv jsonb;
  v_to_inv jsonb;
  v_arr jsonb;
  v_next_arr jsonb := '[]'::jsonb;
  v_to_arr jsonb;
  v_to_next_arr jsonb := '[]'::jsonb;
  v_elem jsonb;
  v_found_elem jsonb := NULL;
  v_removed boolean := false;
  v_stacked boolean := false;
  v_cur_qty integer;
  v_item_name text := '';
  v_item_cat text := '';
  v_ammo_type text := '';
  v_asset public.character_cybernetic_assets%ROWTYPE;
  v_now_iso text := to_char(timezone('UTC', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_moved_elem jsonb;
BEGIN
  IF v_kind = 'cyberware' THEN
    SELECT *
    INTO v_asset
    FROM public.character_cybernetic_assets ca
    WHERE ca.id::text = v_item_id
      AND ca.campaign_id = p_campaign_id
      AND ca.character_id = p_from_char_id
      AND ca.status IN ('owned_ready', 'removed')
      AND ca.installed_slot_id IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Uninstalled cyberware asset "%" is no longer available to trade.', COALESCE(p_item->>'name', v_item_id);
    END IF;

    UPDATE public.character_cybernetic_assets
    SET character_id = p_to_char_id,
        owner_user_id = p_to_owner_id,
        status = 'owned_ready',
        installed_slot_id = NULL,
        updated_at = now()
    WHERE id = v_asset.id;

    RETURN v_asset.item_name;
  END IF;

  SELECT * INTO v_from_char
  FROM public.campaign_characters
  WHERE id = p_from_char_id AND campaign_id = p_campaign_id
  FOR UPDATE;

  SELECT * INTO v_to_char
  FROM public.campaign_characters
  WHERE id = p_to_char_id AND campaign_id = p_campaign_id
  FOR UPDATE;

  IF v_from_char.id IS NULL OR v_to_char.id IS NULL THEN
    RAISE EXCEPTION 'Trade character missing from campaign.';
  END IF;

  v_from_data := COALESCE(v_from_char.character_data, '{}'::jsonb);
  v_to_data := COALESCE(v_to_char.character_data, '{}'::jsonb);
  v_from_inv := COALESCE(v_from_data->'inventory', '{}'::jsonb);
  v_to_inv := COALESCE(v_to_data->'inventory', '{}'::jsonb);

  IF v_kind = 'weapon' THEN
    v_arr := CASE WHEN jsonb_typeof(v_from_data->'weapons') = 'array' THEN v_from_data->'weapons' ELSE '[]'::jsonb END;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(v_arr) LOOP
      IF NOT v_removed AND COALESCE(v_elem->>'id', '') = v_item_id THEN
        v_removed := true;
        v_found_elem := v_elem;
      ELSE
        v_next_arr := v_next_arr || jsonb_build_array(v_elem);
      END IF;
    END LOOP;

    IF NOT v_removed OR v_found_elem IS NULL THEN
      RAISE EXCEPTION 'Weapon "%" is no longer available to trade.', COALESCE(p_item->>'name', v_item_id);
    END IF;

    v_from_data := jsonb_set(v_from_data, '{weapons}', v_next_arr, true);

    v_moved_elem := jsonb_set(
      jsonb_set(v_found_elem, '{id}', to_jsonb('trd_wpn_' || replace(gen_random_uuid()::text, '-', '')), true),
      '{status}',
      '"Stashed"'::jsonb,
      true
    );
    v_to_arr := CASE WHEN jsonb_typeof(v_to_data->'weapons') = 'array' THEN v_to_data->'weapons' ELSE '[]'::jsonb END;
    v_to_data := jsonb_set(v_to_data, '{weapons}', v_to_arr || jsonb_build_array(v_moved_elem), true);
    v_item_name := COALESCE(NULLIF(v_found_elem->>'name', ''), 'Weapon');

  ELSIF v_kind = 'gear' THEN
    v_arr := CASE WHEN jsonb_typeof(v_from_inv->'gear') = 'array' THEN v_from_inv->'gear' ELSE '[]'::jsonb END;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(v_arr) LOOP
      IF NOT v_removed AND COALESCE(v_elem->>'id', '') = v_item_id THEN
        v_cur_qty := GREATEST(1, COALESCE(NULLIF(v_elem->>'qty', '')::integer, 1));
        IF v_cur_qty < v_qty THEN
          RAISE EXCEPTION 'Insufficient quantity of "%" (have %, need %).',
            COALESCE(v_elem->>'item', v_item_id), v_cur_qty, v_qty;
        END IF;
        v_removed := true;
        v_found_elem := v_elem;
        IF v_cur_qty > v_qty THEN
          v_next_arr := v_next_arr || jsonb_build_array(
            jsonb_set(v_elem, '{qty}', to_jsonb(v_cur_qty - v_qty), true)
          );
        END IF;
      ELSE
        v_next_arr := v_next_arr || jsonb_build_array(v_elem);
      END IF;
    END LOOP;

    IF NOT v_removed OR v_found_elem IS NULL THEN
      RAISE EXCEPTION 'Gear item "%" is no longer available to trade.', COALESCE(p_item->>'name', v_item_id);
    END IF;

    v_from_inv := jsonb_set(v_from_inv, '{gear}', v_next_arr, true);
    v_from_data := jsonb_set(v_from_data, '{inventory}', v_from_inv, true);

    -- Unequip head/body armor slots on sender if that exact armor stack is completely gone
    IF COALESCE(v_from_data->'armor'->'head'->>'itemId', '') = v_item_id
       AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_next_arr) e WHERE COALESCE(e->>'id', '') = v_item_id) THEN
      v_from_data := jsonb_set(v_from_data, '{armor,head}', '{"name":"None","sp":0,"penalty":0}'::jsonb, true);
    END IF;
    IF COALESCE(v_from_data->'armor'->'body'->>'itemId', '') = v_item_id
       AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_next_arr) e WHERE COALESCE(e->>'id', '') = v_item_id) THEN
      v_from_data := jsonb_set(v_from_data, '{armor,body}', '{"name":"None","sp":0,"penalty":0}'::jsonb, true);
    END IF;

    v_item_name := COALESCE(NULLIF(v_found_elem->>'item', ''), 'Gear Item');
    v_item_cat := lower(trim(COALESCE(v_found_elem->>'category', 'misc')));
    v_to_arr := CASE WHEN jsonb_typeof(v_to_inv->'gear') = 'array' THEN v_to_inv->'gear' ELSE '[]'::jsonb END;

    -- Stack onto matching unequipped non-armor/non-vehicle item if present
    IF v_item_cat NOT IN ('armor', 'vehicles') THEN
      FOR v_elem IN SELECT value FROM jsonb_array_elements(v_to_arr) LOOP
        IF NOT v_stacked
           AND lower(trim(COALESCE(v_elem->>'item', ''))) = lower(trim(v_item_name))
           AND lower(trim(COALESCE(v_elem->>'category', 'misc'))) = v_item_cat
           AND COALESCE((v_elem->>'isEquipped')::boolean, false) = false
        THEN
          v_elem := jsonb_set(
            v_elem,
            '{qty}',
            to_jsonb(GREATEST(1, COALESCE(NULLIF(v_elem->>'qty', '')::integer, 1)) + v_qty),
            true
          );
          v_stacked := true;
        END IF;
        v_to_next_arr := v_to_next_arr || jsonb_build_array(v_elem);
      END LOOP;
    END IF;

    IF v_stacked THEN
      v_to_arr := v_to_next_arr;
    ELSE
      v_moved_elem := v_found_elem - 'armorSlot';
      IF v_found_elem ? 'armorSlot' THEN
        v_moved_elem := jsonb_set(v_moved_elem, '{armorSlot}', v_found_elem->'armorSlot', true);
      END IF;
      v_moved_elem := jsonb_set(v_moved_elem, '{id}', to_jsonb('trd_gear_' || replace(gen_random_uuid()::text, '-', '')), true);
      v_moved_elem := jsonb_set(v_moved_elem, '{qty}', to_jsonb(v_qty), true);
      v_moved_elem := jsonb_set(v_moved_elem, '{isEquipped}', 'false'::jsonb, true);
      v_to_arr := v_to_arr || jsonb_build_array(v_moved_elem);
    END IF;

    v_to_inv := jsonb_set(v_to_inv, '{gear}', v_to_arr, true);
    v_to_data := jsonb_set(v_to_data, '{inventory}', v_to_inv, true);

  ELSIF v_kind = 'ammo' THEN
    v_arr := CASE WHEN jsonb_typeof(v_from_inv->'ammo') = 'array' THEN v_from_inv->'ammo' ELSE '[]'::jsonb END;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(v_arr) LOOP
      IF NOT v_removed AND COALESCE(v_elem->>'id', '') = v_item_id THEN
        v_cur_qty := GREATEST(1, COALESCE(NULLIF(v_elem->>'qty', '')::integer, 1));
        IF v_cur_qty < v_qty THEN
          RAISE EXCEPTION 'Insufficient ammunition "%" (have %, need %).',
            COALESCE(v_elem->>'type', v_item_id), v_cur_qty, v_qty;
        END IF;
        v_removed := true;
        v_found_elem := v_elem;
        IF v_cur_qty > v_qty THEN
          v_next_arr := v_next_arr || jsonb_build_array(
            jsonb_set(v_elem, '{qty}', to_jsonb(v_cur_qty - v_qty), true)
          );
        END IF;
      ELSE
        v_next_arr := v_next_arr || jsonb_build_array(v_elem);
      END IF;
    END LOOP;

    IF NOT v_removed OR v_found_elem IS NULL THEN
      RAISE EXCEPTION 'Ammunition "%" is no longer available to trade.', COALESCE(p_item->>'name', v_item_id);
    END IF;

    v_from_inv := jsonb_set(v_from_inv, '{ammo}', v_next_arr, true);
    v_from_data := jsonb_set(v_from_data, '{inventory}', v_from_inv, true);

    v_ammo_type := COALESCE(NULLIF(v_found_elem->>'type', ''), COALESCE(p_item->>'name', 'Standard Ammo'));
    v_item_name := v_ammo_type;
    v_to_arr := CASE WHEN jsonb_typeof(v_to_inv->'ammo') = 'array' THEN v_to_inv->'ammo' ELSE '[]'::jsonb END;

    FOR v_elem IN SELECT value FROM jsonb_array_elements(v_to_arr) LOOP
      IF NOT v_stacked AND lower(trim(COALESCE(v_elem->>'type', ''))) = lower(trim(v_ammo_type)) THEN
        v_elem := jsonb_set(
          v_elem,
          '{qty}',
          to_jsonb(GREATEST(0, COALESCE(NULLIF(v_elem->>'qty', '')::integer, 0)) + v_qty),
          true
        );
        v_stacked := true;
      END IF;
      v_to_next_arr := v_to_next_arr || jsonb_build_array(v_elem);
    END LOOP;

    IF v_stacked THEN
      v_to_arr := v_to_next_arr;
    ELSE
      v_moved_elem := jsonb_build_object(
        'id', 'trd_ammo_' || replace(gen_random_uuid()::text, '-', ''),
        'type', v_ammo_type,
        'qty', v_qty
      );
      v_to_arr := v_to_arr || jsonb_build_array(v_moved_elem);
    END IF;

    v_to_inv := jsonb_set(v_to_inv, '{ammo}', v_to_arr, true);
    v_to_data := jsonb_set(v_to_data, '{inventory}', v_to_inv, true);

  ELSE
    RAISE EXCEPTION 'Unsupported trade item kind: %', v_kind;
  END IF;

  v_from_data := jsonb_set(v_from_data, '{lastModified}', to_jsonb(v_now_iso), true);
  v_to_data := jsonb_set(v_to_data, '{lastModified}', to_jsonb(v_now_iso), true);

  UPDATE public.campaign_characters
  SET character_data = v_from_data, updated_at = now()
  WHERE id = p_from_char_id AND campaign_id = p_campaign_id;

  UPDATE public.campaign_characters
  SET character_data = v_to_data, updated_at = now()
  WHERE id = p_to_char_id AND campaign_id = p_campaign_id;

  RETURN v_item_name;
END;
$$;

CREATE OR REPLACE FUNCTION public._execute_campaign_player_trade(
  p_trade_id uuid,
  p_actor_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_trade public.campaign_player_trades%ROWTYPE;
  v_char_a public.campaign_characters%ROWTYPE;
  v_char_b public.campaign_characters%ROWTYPE;
  v_init_char public.campaign_characters%ROWTYPE;
  v_rec_char public.campaign_characters%ROWTYPE;
  v_init_cash integer;
  v_rec_cash integer;
  v_next_init_cash integer;
  v_next_rec_cash integer;
  v_elem jsonb;
  v_item_name text;
  v_now_iso text := to_char(timezone('UTC', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_init_data jsonb;
  v_rec_data jsonb;
BEGIN
  SELECT *
  INTO v_trade
  FROM public.campaign_player_trades t
  WHERE t.id = p_trade_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trade offer not found.';
  END IF;

  IF v_trade.status <> 'pending' THEN
    RAISE EXCEPTION 'Trade offer has already been %.', v_trade.status;
  END IF;

  -- Lock both character rows in deterministic UUID order to prevent deadlocks
  IF v_trade.initiator_character_id::text < v_trade.recipient_character_id::text THEN
    SELECT * INTO v_char_a FROM public.campaign_characters WHERE id = v_trade.initiator_character_id AND campaign_id = v_trade.campaign_id FOR UPDATE;
    SELECT * INTO v_char_b FROM public.campaign_characters WHERE id = v_trade.recipient_character_id AND campaign_id = v_trade.campaign_id FOR UPDATE;
    v_init_char := v_char_a;
    v_rec_char := v_char_b;
  ELSE
    SELECT * INTO v_char_a FROM public.campaign_characters WHERE id = v_trade.recipient_character_id AND campaign_id = v_trade.campaign_id FOR UPDATE;
    SELECT * INTO v_char_b FROM public.campaign_characters WHERE id = v_trade.initiator_character_id AND campaign_id = v_trade.campaign_id FOR UPDATE;
    v_rec_char := v_char_a;
    v_init_char := v_char_b;
  END IF;

  IF v_init_char.id IS NULL OR v_rec_char.id IS NULL THEN
    RAISE EXCEPTION 'One of the trading characters no longer exists in this campaign.';
  END IF;

  IF lower(trim(COALESCE(v_init_char.character_type, ''))) <> 'pc'
     OR lower(trim(COALESCE(v_rec_char.character_type, ''))) <> 'pc' THEN
    RAISE EXCEPTION 'Player-to-player trading is only permitted between Player Characters.';
  END IF;

  v_init_cash := public._trade_get_cash(v_init_char.character_data);
  v_rec_cash := public._trade_get_cash(v_rec_char.character_data);

  IF v_trade.offered_eb > v_init_cash THEN
    RAISE EXCEPTION '% only has % eb available (offered % eb).', v_init_char.character_name, v_init_cash, v_trade.offered_eb;
  END IF;
  IF v_trade.requested_eb > v_rec_cash THEN
    RAISE EXCEPTION '% only has % eb available (requested % eb).', v_rec_char.character_name, v_rec_cash, v_trade.requested_eb;
  END IF;

  -- Pre-verify every offered & requested asset still exists before mutating anything
  FOR v_elem IN SELECT value FROM jsonb_array_elements(v_trade.offered_items) LOOP
    IF NOT public._trade_character_has_asset(v_trade.campaign_id, v_init_char.id, v_init_char.character_data, v_elem) THEN
      RAISE EXCEPTION '% no longer possesses offered item "%".',
        v_init_char.character_name, COALESCE(v_elem->>'name', v_elem->>'id', 'Item');
    END IF;
  END LOOP;

  FOR v_elem IN SELECT value FROM jsonb_array_elements(v_trade.requested_items) LOOP
    IF NOT public._trade_character_has_asset(v_trade.campaign_id, v_rec_char.id, v_rec_char.character_data, v_elem) THEN
      RAISE EXCEPTION '% no longer possesses requested item "%".',
        v_rec_char.character_name, COALESCE(v_elem->>'name', v_elem->>'id', 'Item');
    END IF;
  END LOOP;

  -- Transfer EB atomically if needed
  IF v_trade.offered_eb > 0 OR v_trade.requested_eb > 0 THEN
    v_next_init_cash := v_init_cash - v_trade.offered_eb + v_trade.requested_eb;
    v_next_rec_cash := v_rec_cash - v_trade.requested_eb + v_trade.offered_eb;

    IF v_next_init_cash < 0 OR v_next_rec_cash < 0 THEN
      RAISE EXCEPTION 'Insufficient Eurobucks to complete this trade.';
    END IF;

    v_init_data := jsonb_set(COALESCE(v_init_char.character_data, '{}'::jsonb), '{inventory,cash}', to_jsonb(v_next_init_cash), true);
    v_init_data := jsonb_set(v_init_data, '{lastModified}', to_jsonb(v_now_iso), true);
    UPDATE public.campaign_characters
    SET character_data = v_init_data, updated_at = now()
    WHERE id = v_init_char.id AND campaign_id = v_trade.campaign_id;

    v_rec_data := jsonb_set(COALESCE(v_rec_char.character_data, '{}'::jsonb), '{inventory,cash}', to_jsonb(v_next_rec_cash), true);
    v_rec_data := jsonb_set(v_rec_data, '{lastModified}', to_jsonb(v_now_iso), true);
    UPDATE public.campaign_characters
    SET character_data = v_rec_data, updated_at = now()
    WHERE id = v_rec_char.id AND campaign_id = v_trade.campaign_id;
  END IF;

  -- Transfer offered items: initiator -> recipient
  FOR v_elem IN SELECT value FROM jsonb_array_elements(v_trade.offered_items) LOOP
    v_item_name := public._trade_transfer_asset(
      v_trade.campaign_id,
      v_init_char.id,
      v_rec_char.id,
      v_rec_char.owner_user_id,
      v_elem
    );
  END LOOP;

  -- Transfer requested items: recipient -> initiator
  FOR v_elem IN SELECT value FROM jsonb_array_elements(v_trade.requested_items) LOOP
    v_item_name := public._trade_transfer_asset(
      v_trade.campaign_id,
      v_rec_char.id,
      v_init_char.id,
      v_init_char.owner_user_id,
      v_elem
    );
  END LOOP;

  UPDATE public.campaign_player_trades
  SET status = 'accepted',
      resolved_by = p_actor_user_id,
      resolved_at = now(),
      updated_at = now()
  WHERE id = v_trade.id;

  -- Record campaign audit trail for both sides
  INSERT INTO public.campaign_audit_logs (
    campaign_id, character_id, actor_user_id, actor_role, audit_domain, action_type, summary, details
  ) VALUES (
    v_trade.campaign_id,
    v_init_char.id,
    p_actor_user_id,
    'player',
    'player_trade',
    v_trade.trade_mode,
    format(
      '%s traded (%s) with %s',
      v_init_char.character_name,
      v_trade.trade_mode,
      v_rec_char.character_name
    ),
    jsonb_build_object(
      'trade_id', v_trade.id,
      'trade_mode', v_trade.trade_mode,
      'initiator_character_id', v_init_char.id,
      'recipient_character_id', v_rec_char.id,
      'offered_eb', v_trade.offered_eb,
      'requested_eb', v_trade.requested_eb,
      'offered_items', v_trade.offered_items,
      'requested_items', v_trade.requested_items
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'trade_id', v_trade.id,
    'status', 'accepted',
    'initiator_character_id', v_init_char.id,
    'recipient_character_id', v_rec_char.id
  );
END;
$$;

REVOKE ALL ON FUNCTION public._trade_get_cash(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._trade_character_has_asset(uuid, uuid, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._trade_transfer_asset(uuid, uuid, uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._execute_campaign_player_trade(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------------------------
-- 4. PUBLIC CAMPAIGN TRADING RPCS (AVAILABLE OUTSIDE OF DOWNTIME)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_campaign_trade_recipients(p_campaign_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_rows jsonb := '[]'::jsonb;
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

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'character_id', cc.id,
        'character_name', cc.character_name,
        'character_handle', COALESCE(NULLIF(trim(cc.character_data->'profile'->>'handle'), ''), cc.character_name),
        'character_role', COALESCE(NULLIF(trim(cc.character_data->'profile'->>'role'), ''), 'Edgerunner'),
        'portrait_url', COALESCE(NULLIF(trim(cc.character_data->'profile'->>'portraitUrl'), ''), ''),
        'owner_user_id', cc.owner_user_id,
        'owner_display_name', COALESCE(NULLIF(trim(p.display_name), ''), NULLIF(trim(p.username), ''), 'Player'),
        'is_active_for_owner', (ac.character_id = cc.id),
        'is_own_character', (cc.owner_user_id = v_uid),
        'cash', public._trade_get_cash(cc.character_data)
      )
      ORDER BY
        CASE WHEN cc.owner_user_id = v_uid THEN 0 ELSE 1 END,
        CASE WHEN ac.character_id = cc.id THEN 0 ELSE 1 END,
        lower(cc.character_name)
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM public.campaign_characters cc
  LEFT JOIN public.profiles p ON p.id = cc.owner_user_id
  LEFT JOIN public.campaign_member_active_characters ac
    ON ac.campaign_id = cc.campaign_id AND ac.user_id = cc.owner_user_id
  WHERE cc.campaign_id = p_campaign_id
    AND lower(trim(COALESCE(cc.character_type, ''))) = 'pc';

  RETURN v_rows;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_campaign_trade_target_items(
  p_campaign_id uuid,
  p_target_character_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_char public.campaign_characters%ROWTYPE;
  v_weapons jsonb := '[]'::jsonb;
  v_gear jsonb := '[]'::jsonb;
  v_ammo jsonb := '[]'::jsonb;
  v_cyberware jsonb := '[]'::jsonb;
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

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_target_character_id
    AND cc.campaign_id = p_campaign_id
    AND lower(trim(COALESCE(cc.character_type, ''))) = 'pc';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trading partner character not found in this campaign.';
  END IF;

  IF jsonb_typeof(v_char.character_data->'weapons') = 'array' THEN
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'kind', 'weapon',
          'id', COALESCE(w->>'id', ''),
          'name', COALESCE(NULLIF(w->>'name', ''), 'Weapon'),
          'category', 'weapons',
          'qty', 1,
          'summary', concat_ws(' · ', NULLIF(w->>'type', ''), NULLIF(w->>'dmg', ''), NULLIF(w->>'status', ''))
        )
      ),
      '[]'::jsonb
    )
    INTO v_weapons
    FROM jsonb_array_elements(v_char.character_data->'weapons') w
    WHERE COALESCE(w->>'id', '') <> '';
  END IF;

  IF jsonb_typeof(v_char.character_data->'inventory'->'gear') = 'array' THEN
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'kind', 'gear',
          'id', COALESCE(g->>'id', ''),
          'name', COALESCE(NULLIF(g->>'item', ''), 'Gear Item'),
          'category', COALESCE(NULLIF(lower(trim(g->>'category')), ''), 'misc'),
          'qty', GREATEST(1, COALESCE(NULLIF(g->>'qty', '')::integer, 1)),
          'summary', concat_ws(' · ', NULLIF(g->>'type', ''), NULLIF(g->>'notes', ''))
        )
      ),
      '[]'::jsonb
    )
    INTO v_gear
    FROM jsonb_array_elements(v_char.character_data->'inventory'->'gear') g
    WHERE COALESCE(g->>'id', '') <> '';
  END IF;

  IF jsonb_typeof(v_char.character_data->'inventory'->'ammo') = 'array' THEN
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'kind', 'ammo',
          'id', COALESCE(a->>'id', ''),
          'name', COALESCE(NULLIF(a->>'type', ''), 'Ammunition'),
          'category', 'ammunition',
          'qty', GREATEST(1, COALESCE(NULLIF(a->>'qty', '')::integer, 1)),
          'summary', 'Ammunition'
        )
      ),
      '[]'::jsonb
    )
    INTO v_ammo
    FROM jsonb_array_elements(v_char.character_data->'inventory'->'ammo') a
    WHERE COALESCE(a->>'id', '') <> ''
      AND GREATEST(0, COALESCE(NULLIF(a->>'qty', '')::integer, 0)) > 0;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'kind', 'cyberware',
        'id', ca.id::text,
        'name', ca.item_name,
        'category', 'cyberware',
        'qty', 1,
        'summary', concat_ws(' · ', ca.body_system, ca.slot_type, 'Uninstalled')
      )
    ),
    '[]'::jsonb
  )
  INTO v_cyberware
  FROM public.character_cybernetic_assets ca
  WHERE ca.campaign_id = p_campaign_id
    AND ca.character_id = p_target_character_id
    AND ca.status IN ('owned_ready', 'removed')
    AND ca.installed_slot_id IS NULL;

  RETURN jsonb_build_object(
    'character_id', v_char.id,
    'character_name', v_char.character_name,
    'cash', public._trade_get_cash(v_char.character_data),
    'items', v_weapons || v_gear || v_ammo || v_cyberware
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.list_campaign_player_trades(
  p_campaign_id uuid,
  p_limit integer DEFAULT 60
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_gm boolean := false;
  v_lim integer := GREATEST(1, LEAST(150, COALESCE(p_limit, 60)));
  v_rows jsonb := '[]'::jsonb;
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

  v_is_gm := public._is_user_campaign_gm(p_campaign_id, v_uid);

  SELECT COALESCE(
    jsonb_agg(row_obj ORDER BY created_ts DESC),
    '[]'::jsonb
  )
  INTO v_rows
  FROM (
    SELECT
      t.created_at AS created_ts,
      jsonb_build_object(
        'id', t.id,
        'campaign_id', t.campaign_id,
        'initiator_user_id', t.initiator_user_id,
        'initiator_character_id', t.initiator_character_id,
        'initiator_character_name', COALESCE(ic.character_name, 'Deleted Character'),
        'initiator_character_handle', COALESCE(NULLIF(trim(ic.character_data->'profile'->>'handle'), ''), ic.character_name, 'Unknown'),
        'initiator_portrait_url', COALESCE(NULLIF(trim(ic.character_data->'profile'->>'portraitUrl'), ''), ''),
        'initiator_owner_name', COALESCE(NULLIF(trim(ip.display_name), ''), NULLIF(trim(ip.username), ''), 'Player'),
        'recipient_user_id', t.recipient_user_id,
        'recipient_character_id', t.recipient_character_id,
        'recipient_character_name', COALESCE(rc.character_name, 'Deleted Character'),
        'recipient_character_handle', COALESCE(NULLIF(trim(rc.character_data->'profile'->>'handle'), ''), rc.character_name, 'Unknown'),
        'recipient_portrait_url', COALESCE(NULLIF(trim(rc.character_data->'profile'->>'portraitUrl'), ''), ''),
        'recipient_owner_name', COALESCE(NULLIF(trim(rp.display_name), ''), NULLIF(trim(rp.username), ''), 'Player'),
        'trade_mode', t.trade_mode,
        'status', t.status,
        'offered_eb', t.offered_eb,
        'requested_eb', t.requested_eb,
        'offered_items', t.offered_items,
        'requested_items', t.requested_items,
        'note', t.note,
        'resolved_at', t.resolved_at,
        'created_at', t.created_at,
        'updated_at', t.updated_at
      ) AS row_obj
    FROM public.campaign_player_trades t
    LEFT JOIN public.campaign_characters ic ON ic.id = t.initiator_character_id
    LEFT JOIN public.campaign_characters rc ON rc.id = t.recipient_character_id
    LEFT JOIN public.profiles ip ON ip.id = t.initiator_user_id
    LEFT JOIN public.profiles rp ON rp.id = t.recipient_user_id
    WHERE t.campaign_id = p_campaign_id
      AND (v_is_gm OR t.initiator_user_id = v_uid OR t.recipient_user_id = v_uid)
    ORDER BY t.created_at DESC
    LIMIT v_lim
  ) sub;

  RETURN v_rows;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_campaign_player_trade(
  p_campaign_id uuid,
  p_initiator_character_id uuid,
  p_recipient_character_id uuid,
  p_trade_mode text,
  p_offered_eb integer DEFAULT 0,
  p_requested_eb integer DEFAULT 0,
  p_offered_items jsonb DEFAULT '[]'::jsonb,
  p_requested_items jsonb DEFAULT '[]'::jsonb,
  p_note text DEFAULT '',
  p_execute_immediately boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_gm boolean := false;
  v_mode text := lower(trim(COALESCE(p_trade_mode, '')));
  v_offered_eb integer := COALESCE(p_offered_eb, 0);
  v_requested_eb integer := COALESCE(p_requested_eb, 0);
  v_offered_items jsonb := CASE WHEN jsonb_typeof(p_offered_items) = 'array' THEN p_offered_items ELSE '[]'::jsonb END;
  v_requested_items jsonb := CASE WHEN jsonb_typeof(p_requested_items) = 'array' THEN p_requested_items ELSE '[]'::jsonb END;
  v_init_char public.campaign_characters%ROWTYPE;
  v_rec_char public.campaign_characters%ROWTYPE;
  v_init_cash integer;
  v_offered_cnt integer := jsonb_array_length(v_offered_items);
  v_requested_cnt integer := jsonb_array_length(v_requested_items);
  v_elem jsonb;
  v_trade_id uuid;
  v_exec_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to initiate a player trade.';
  END IF;

  IF p_campaign_id IS NULL OR p_initiator_character_id IS NULL OR p_recipient_character_id IS NULL THEN
    RAISE EXCEPTION 'Campaign, initiating character, and recipient character are required.';
  END IF;

  IF p_initiator_character_id = p_recipient_character_id THEN
    RAISE EXCEPTION 'Cannot trade with the same character.';
  END IF;

  IF v_mode NOT IN ('item_for_item', 'item_for_eb', 'eb_for_eb', 'give') THEN
    RAISE EXCEPTION 'Invalid trade mode: %.', p_trade_mode;
  END IF;

  IF v_offered_eb < 0 OR v_requested_eb < 0 THEN
    RAISE EXCEPTION 'Eurobuck amounts cannot be negative.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.campaign_members cm
    WHERE cm.campaign_id = p_campaign_id AND cm.user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'You are not a member of this campaign.';
  END IF;

  v_is_gm := public._is_user_campaign_gm(p_campaign_id, v_uid);

  SELECT * INTO v_init_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_initiator_character_id
    AND cc.campaign_id = p_campaign_id
    AND lower(trim(COALESCE(cc.character_type, ''))) = 'pc';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Initiating Player Character not found in this campaign.';
  END IF;

  IF NOT v_is_gm AND v_init_char.owner_user_id <> v_uid THEN
    RAISE EXCEPTION 'You do not own the initiating Player Character.';
  END IF;

  SELECT * INTO v_rec_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_recipient_character_id
    AND cc.campaign_id = p_campaign_id
    AND lower(trim(COALESCE(cc.character_type, ''))) = 'pc';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recipient Player Character not found in this campaign.';
  END IF;

  IF v_rec_char.owner_user_id IS NULL THEN
    RAISE EXCEPTION 'Recipient character has no owning player.';
  END IF;

  -- Validate mode-specific trade rules
  IF v_mode = 'item_for_item' THEN
    IF v_offered_eb <> 0 OR v_requested_eb <> 0 THEN
      RAISE EXCEPTION 'Items-for-Items trades cannot include Eurobucks. Use Items-for-EB instead.';
    END IF;
    IF v_offered_cnt = 0 OR v_requested_cnt = 0 THEN
      RAISE EXCEPTION 'Items-for-Items trades require at least one item offered and one item requested.';
    END IF;
  ELSIF v_mode = 'item_for_eb' THEN
    IF NOT (
      (v_offered_cnt > 0 AND v_requested_eb > 0 AND v_offered_eb = 0 AND v_requested_cnt = 0)
      OR (v_offered_eb > 0 AND v_requested_cnt > 0 AND v_offered_cnt = 0 AND v_requested_eb = 0)
    ) THEN
      RAISE EXCEPTION 'Items-for-EB trades must exchange item(s) on one side for Eurobucks on the other side.';
    END IF;
  ELSIF v_mode = 'eb_for_eb' THEN
    IF v_offered_cnt > 0 OR v_requested_cnt > 0 THEN
      RAISE EXCEPTION 'EB-for-EB exchanges cannot include inventory items.';
    END IF;
    IF v_offered_eb <= 0 OR v_requested_eb <= 0 THEN
      RAISE EXCEPTION 'EB-for-EB exchanges require positive Eurobuck amounts on both sides.';
    END IF;
  ELSIF v_mode = 'give' THEN
    IF v_requested_eb > 0 OR v_requested_cnt > 0 THEN
      RAISE EXCEPTION 'Gifts cannot request items or Eurobucks in return.';
    END IF;
    IF v_offered_eb = 0 AND v_offered_cnt = 0 THEN
      RAISE EXCEPTION 'Select at least one item or Eurobuck amount to give away.';
    END IF;
  END IF;

  -- Verify initiator balance & asset possession now
  v_init_cash := public._trade_get_cash(v_init_char.character_data);
  IF v_offered_eb > v_init_cash THEN
    RAISE EXCEPTION 'Insufficient Eurobucks (% has % eb, offered % eb).',
      v_init_char.character_name, v_init_cash, v_offered_eb;
  END IF;

  FOR v_elem IN SELECT value FROM jsonb_array_elements(v_offered_items) LOOP
    IF NOT public._trade_character_has_asset(p_campaign_id, v_init_char.id, v_init_char.character_data, v_elem) THEN
      RAISE EXCEPTION 'Offered item "%" is missing, installed, or lacks requested quantity.',
        COALESCE(v_elem->>'name', v_elem->>'id', 'Item');
    END IF;
  END LOOP;

  FOR v_elem IN SELECT value FROM jsonb_array_elements(v_requested_items) LOOP
    IF NOT public._trade_character_has_asset(p_campaign_id, v_rec_char.id, v_rec_char.character_data, v_elem) THEN
      RAISE EXCEPTION 'Requested item "%" on recipient is missing, installed, or lacks requested quantity.',
        COALESCE(v_elem->>'name', v_elem->>'id', 'Item');
    END IF;
  END LOOP;

  INSERT INTO public.campaign_player_trades (
    campaign_id,
    initiator_user_id,
    initiator_character_id,
    recipient_user_id,
    recipient_character_id,
    trade_mode,
    status,
    offered_eb,
    requested_eb,
    offered_items,
    requested_items,
    note
  ) VALUES (
    p_campaign_id,
    COALESCE(v_init_char.owner_user_id, v_uid),
    v_init_char.id,
    v_rec_char.owner_user_id,
    v_rec_char.id,
    v_mode,
    'pending',
    v_offered_eb,
    v_requested_eb,
    v_offered_items,
    v_requested_items,
    trim(COALESCE(p_note, ''))
  )
  RETURNING id INTO v_trade_id;

  -- Instant execution when giving away items/EB directly (or moving between own PCs if flagged)
  IF p_execute_immediately AND (v_mode = 'give' OR COALESCE(v_init_char.owner_user_id, v_uid) = v_rec_char.owner_user_id) THEN
    v_exec_result := public._execute_campaign_player_trade(v_trade_id, v_uid);
    RETURN v_exec_result;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'trade_id', v_trade_id,
    'status', 'pending',
    'initiator_character_id', v_init_char.id,
    'recipient_character_id', v_rec_char.id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_campaign_player_trade(
  p_campaign_id uuid,
  p_trade_id uuid,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_gm boolean := false;
  v_action text := lower(trim(COALESCE(p_action, '')));
  v_trade public.campaign_player_trades%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF v_action NOT IN ('accept', 'decline', 'cancel') THEN
    RAISE EXCEPTION 'Invalid trade action: %.', p_action;
  END IF;

  v_is_gm := public._is_user_campaign_gm(p_campaign_id, v_uid);

  SELECT * INTO v_trade
  FROM public.campaign_player_trades t
  WHERE t.id = p_trade_id
    AND t.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trade offer not found in this campaign.';
  END IF;

  IF v_trade.status <> 'pending' THEN
    RAISE EXCEPTION 'This trade has already been %.', v_trade.status;
  END IF;

  IF v_action = 'cancel' THEN
    IF NOT v_is_gm AND v_trade.initiator_user_id <> v_uid THEN
      RAISE EXCEPTION 'Only the initiating player or GM can cancel this trade offer.';
    END IF;
    UPDATE public.campaign_player_trades
    SET status = 'cancelled',
        resolved_by = v_uid,
        resolved_at = now(),
        updated_at = now()
    WHERE id = v_trade.id;

    RETURN jsonb_build_object(
      'success', true,
      'trade_id', v_trade.id,
      'status', 'cancelled',
      'initiator_character_id', v_trade.initiator_character_id,
      'recipient_character_id', v_trade.recipient_character_id
    );
  ELSIF v_action = 'decline' THEN
    IF NOT v_is_gm AND v_trade.recipient_user_id <> v_uid THEN
      RAISE EXCEPTION 'Only the recipient player or GM can decline this trade offer.';
    END IF;
    UPDATE public.campaign_player_trades
    SET status = 'declined',
        resolved_by = v_uid,
        resolved_at = now(),
        updated_at = now()
    WHERE id = v_trade.id;

    RETURN jsonb_build_object(
      'success', true,
      'trade_id', v_trade.id,
      'status', 'declined',
      'initiator_character_id', v_trade.initiator_character_id,
      'recipient_character_id', v_trade.recipient_character_id
    );
  END IF;

  -- Accept & execute atomic swap
  IF NOT v_is_gm AND v_trade.recipient_user_id <> v_uid THEN
    RAISE EXCEPTION 'Only the recipient player can accept this trade offer.';
  END IF;

  RETURN public._execute_campaign_player_trade(v_trade.id, v_uid);
END;
$$;

REVOKE ALL ON FUNCTION public.get_campaign_trade_recipients(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_campaign_trade_recipients(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_campaign_trade_target_items(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_campaign_trade_target_items(uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.list_campaign_player_trades(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_campaign_player_trades(uuid, integer) TO authenticated;

REVOKE ALL ON FUNCTION public.create_campaign_player_trade(uuid, uuid, uuid, text, integer, integer, jsonb, jsonb, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_campaign_player_trade(uuid, uuid, uuid, text, integer, integer, jsonb, jsonb, text, boolean) TO authenticated;

REVOKE ALL ON FUNCTION public.respond_campaign_player_trade(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_campaign_player_trade(uuid, uuid, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
