-- ==============================================================================
-- CYBERPUNK RED BUDDY // PERFORMANCE INDEXES, LIGHTWEIGHT SUMMARY RPCs & TOUR STATE
-- Additive, idempotent migration preserving all existing tables, RPCs, and RLS.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. PERFORMANCE INDEXES FOR HOT CAMPAIGN QUERIES
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_campaign_characters_campaign_type_updated
  ON public.campaign_characters (campaign_id, character_type, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_characters_owner_lookup
  ON public.campaign_characters (campaign_id, owner_user_id);

CREATE INDEX IF NOT EXISTS idx_campaign_members_campaign_user
  ON public.campaign_members (campaign_id, user_id);

CREATE INDEX IF NOT EXISTS idx_marketplace_purchases_campaign_date
  ON public.campaign_marketplace_purchases (campaign_id, purchased_at DESC);

CREATE INDEX IF NOT EXISTS idx_downtime_history_campaign_date
  ON public.downtime_activity_history (campaign_id, completed_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_factions_active_lookup
  ON public.campaign_factions (campaign_id, is_active_in_campaign, entry_kind);

CREATE INDEX IF NOT EXISTS idx_campaign_active_chars_campaign
  ON public.campaign_member_active_characters (campaign_id, user_id);

-- ------------------------------------------------------------------------------
-- 2. LIGHTWEIGHT GM SUMMARY & ON-DEMAND CHARACTER RPCs
--    Avoids downloading complete JSONB sheets for every PC/NPC on Dashboard
--    and list views until a character is specifically inspected or managed.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_gm_dashboard_summary(p_campaign_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_players_count integer := 0;
  v_pcs_count integer := 0;
  v_npcs_count integer := 0;
  v_active_chars_count integer := 0;
  v_total_factions integer := 0;
  v_active_factions integer := 0;
  v_custom_factions integer := 0;
  v_pending_downtime integer := 0;
  v_unstabilized_injured integer := 0;
  v_members jsonb := '[]'::jsonb;
  v_npc_previews jsonb := '[]'::jsonb;
  v_activity jsonb := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can access GM dashboard summary.';
  END IF;

  SELECT COUNT(*) FILTER (WHERE lower(trim(COALESCE(role, ''))) = 'player')
  INTO v_players_count
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id;

  SELECT
    COUNT(*) FILTER (WHERE lower(trim(COALESCE(character_type, ''))) = 'pc'),
    COUNT(*) FILTER (WHERE lower(trim(COALESCE(character_type, ''))) = 'npc')
  INTO v_pcs_count, v_npcs_count
  FROM public.campaign_characters cc
  WHERE cc.campaign_id = p_campaign_id;

  SELECT COUNT(*)
  INTO v_active_chars_count
  FROM public.campaign_member_active_characters ac
  WHERE ac.campaign_id = p_campaign_id
    AND ac.character_id IS NOT NULL;

  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE is_active_in_campaign IS TRUE),
    COUNT(*) FILTER (WHERE entry_kind IN ('customized', 'custom'))
  INTO v_total_factions, v_active_factions, v_custom_factions
  FROM public.campaign_factions cf
  WHERE cf.campaign_id = p_campaign_id;

  SELECT COUNT(*)
  INTO v_pending_downtime
  FROM public.character_downtime_states cds
  WHERE cds.campaign_id = p_campaign_id
    AND cds.status = 'available';

  SELECT COUNT(*)
  INTO v_unstabilized_injured
  FROM public.campaign_characters cc
  LEFT JOIN public.character_healing_states chs ON chs.character_id = cc.id
  WHERE cc.campaign_id = p_campaign_id
    AND lower(trim(COALESCE(cc.character_type, ''))) = 'pc'
    AND CASE
      WHEN COALESCE(cc.character_data->'stats'->>'currentHp', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
        THEN (cc.character_data->'stats'->>'currentHp')::numeric
      ELSE 40
    END < CASE
      WHEN COALESCE(cc.character_data->'stats'->>'maxHp', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
        THEN (cc.character_data->'stats'->>'maxHp')::numeric
      ELSE 40
    END
    AND COALESCE(chs.is_stabilized, false) = false;

  -- Compact member + active character list
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'user_id', cm.user_id,
        'role', cm.role,
        'username', COALESCE(NULLIF(trim(p.username), ''), NULLIF(trim(p.display_name), ''), 'Operative'),
        'display_name', NULLIF(trim(p.display_name), ''),
        'avatar_url', NULLIF(trim(p.avatar_url), ''),
        'joined_at', COALESCE(cm.joined_at, cm.created_at),
        'owned_pc_count', (
          SELECT COUNT(*)
          FROM public.campaign_characters pc
          WHERE pc.campaign_id = p_campaign_id
            AND pc.owner_user_id = cm.user_id
            AND lower(trim(COALESCE(pc.character_type, ''))) = 'pc'
        ),
        'active_character_id', ac.character_id,
        'active_character_name', act_char.character_name,
        'active_character_type', act_char.character_type,
        'active_character_role', NULLIF(trim(act_char.character_data->'profile'->>'role'), ''),
        'active_character_cash', CASE
          WHEN COALESCE(act_char.character_data->'inventory'->>'cash', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
            THEN ROUND((act_char.character_data->'inventory'->>'cash')::numeric)::integer
          ELSE 0
        END
      )
      ORDER BY CASE WHEN lower(trim(COALESCE(cm.role, ''))) = 'gm' THEN 0 ELSE 1 END,
               lower(COALESCE(p.display_name, p.username, ''))
    ),
    '[]'::jsonb
  )
  INTO v_members
  FROM public.campaign_members cm
  LEFT JOIN public.profiles p ON p.id = cm.user_id
  LEFT JOIN public.campaign_member_active_characters ac
    ON ac.campaign_id = cm.campaign_id AND ac.user_id = cm.user_id
  LEFT JOIN public.campaign_characters act_char
    ON act_char.id = ac.character_id AND act_char.campaign_id = p_campaign_id
  WHERE cm.campaign_id = p_campaign_id;

  -- Compact NPC preview cards (newest 8)
  SELECT COALESCE(
    jsonb_agg(row_obj ORDER BY row_ts DESC),
    '[]'::jsonb
  )
  INTO v_npc_previews
  FROM (
    SELECT
      COALESCE(cc.updated_at, cc.created_at) AS row_ts,
      jsonb_build_object(
        'id', cc.id,
        'character_name', cc.character_name,
        'character_type', cc.character_type,
        'role', COALESCE(NULLIF(trim(cc.character_data->'profile'->>'role'), ''), 'NPC'),
        'role_rank', CASE
          WHEN COALESCE(cc.character_data->'profile'->>'roleAbilityRank', '') ~ '^[0-9]+$'
            THEN (cc.character_data->'profile'->>'roleAbilityRank')::integer
          ELSE 4
        END,
        'cash', CASE
          WHEN COALESCE(cc.character_data->'inventory'->>'cash', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
            THEN ROUND((cc.character_data->'inventory'->>'cash')::numeric)::integer
          ELSE 0
        END,
        'current_hp', CASE
          WHEN COALESCE(cc.character_data->'stats'->>'currentHp', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
            THEN ROUND((cc.character_data->'stats'->>'currentHp')::numeric)::integer
          ELSE 40
        END,
        'max_hp', CASE
          WHEN COALESCE(cc.character_data->'stats'->>'maxHp', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
            THEN ROUND((cc.character_data->'stats'->>'maxHp')::numeric)::integer
          ELSE 40
        END,
        'updated_at', COALESCE(cc.updated_at, cc.created_at)
      ) AS row_obj
    FROM public.campaign_characters cc
    WHERE cc.campaign_id = p_campaign_id
      AND lower(trim(COALESCE(cc.character_type, ''))) = 'npc'
    ORDER BY COALESCE(cc.updated_at, cc.created_at) DESC NULLS LAST
    LIMIT 8
  ) sub_npc;

  -- Combined Recent Activity (top 14 newest events across audit logs, purchases, downtime, characters, factions)
  SELECT COALESCE(
    jsonb_agg(ev_obj ORDER BY ev_ts DESC),
    '[]'::jsonb
  )
  INTO v_activity
  FROM (
    (
      SELECT
        cal.created_at AS ev_ts,
        jsonb_build_object(
          'id', 'audit-' || cal.id::text,
          'timestamp', cal.created_at,
          'type', cal.audit_domain,
          'title', cal.summary,
          'detail', upper(replace(cal.audit_domain, '_', ' ')),
          'accent', CASE cal.audit_domain
            WHEN 'currency' THEN '#ffb700'
            WHEN 'healing' THEN '#00ff88'
            WHEN 'critical_injury' THEN '#ff4d79'
            WHEN 'quickchange' THEN '#00f0ff'
            ELSE '#b478ff'
          END,
          'routeTarget', CASE cal.audit_domain
            WHEN 'currency' THEN 'inventory'
            WHEN 'item_distribution' THEN 'inventory'
            WHEN 'quickchange' THEN 'cybernetics'
            ELSE 'gm-roster'
          END
        ) AS ev_obj
      FROM public.campaign_audit_logs cal
      WHERE cal.campaign_id = p_campaign_id
      ORDER BY cal.created_at DESC
      LIMIT 8
    )
    UNION ALL
    (
      SELECT
        cmp.purchased_at AS ev_ts,
        jsonb_build_object(
          'id', 'purchase-' || cmp.id::text,
          'timestamp', cmp.purchased_at,
          'type', 'purchase',
          'title', 'Market: ' || COALESCE(NULLIF(cmp.item_snapshot->>'item_name', ''), 'Item') || ' (×' || cmp.quantity::text || ')',
          'detail', COALESCE(NULLIF(cmp.item_snapshot->>'character_name', ''), 'Operative') || ' • ' || COALESCE(cmp.total_price, 0)::text || ' eb',
          'accent', '#ffb700',
          'routeTarget', 'marketplace'
        ) AS ev_obj
      FROM public.campaign_marketplace_purchases cmp
      WHERE cmp.campaign_id = p_campaign_id
      ORDER BY cmp.purchased_at DESC
      LIMIT 6
    )
    UNION ALL
    (
      SELECT
        dah.completed_at AS ev_ts,
        jsonb_build_object(
          'id', 'downtime-' || dah.id::text,
          'timestamp', dah.completed_at,
          'type', 'downtime',
          'title', 'Downtime [' || upper(COALESCE(dah.activity_type, 'activity')) || ']: ' || COALESCE(dah.role_snapshot, 'Operative'),
          'detail', COALESCE(NULLIF(dah.result_summary, ''), 'Cycle #' || COALESCE(dah.cycle_number, 1)::text),
          'accent', '#00ff88',
          'routeTarget', 'gm-roster'
        ) AS ev_obj
      FROM public.downtime_activity_history dah
      WHERE dah.campaign_id = p_campaign_id
      ORDER BY dah.completed_at DESC
      LIMIT 6
    )
    UNION ALL
    (
      SELECT
        COALESCE(cc.updated_at, cc.created_at) AS ev_ts,
        jsonb_build_object(
          'id', 'char-' || cc.id::text,
          'timestamp', COALESCE(cc.updated_at, cc.created_at),
          'type', 'character',
          'title', upper(COALESCE(cc.character_type, 'pc')) || ': ' || cc.character_name,
          'detail', COALESCE(NULLIF(cc.character_data->'profile'->>'role', ''), 'Edgerunner') || ' • Rank ' || COALESCE(cc.character_data->'profile'->>'roleAbilityRank', '4'),
          'accent', CASE WHEN lower(COALESCE(cc.character_type, '')) = 'npc' THEN '#00f0ff' ELSE '#ff4d79' END,
          'routeTarget', 'gm-roster'
        ) AS ev_obj
      FROM public.campaign_characters cc
      WHERE cc.campaign_id = p_campaign_id
      ORDER BY COALESCE(cc.updated_at, cc.created_at) DESC NULLS LAST
      LIMIT 6
    )
  ) combined
  WHERE ev_ts IS NOT NULL
  ORDER BY ev_ts DESC
  LIMIT 14;

  RETURN jsonb_build_object(
    'counts', jsonb_build_object(
      'players', v_players_count,
      'pcs', v_pcs_count,
      'npcs', v_npcs_count,
      'active_characters', v_active_chars_count,
      'total_factions', v_total_factions,
      'active_factions', v_active_factions,
      'custom_factions', v_custom_factions,
      'pending_downtime', v_pending_downtime,
      'unstabilized_injured', v_unstabilized_injured
    ),
    'members', v_members,
    'npc_previews', v_npc_previews,
    'recent_activity', v_activity
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_gm_character_summaries(p_campaign_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_rows jsonb := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can list all character summaries.';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', cc.id,
        'campaign_id', cc.campaign_id,
        'owner_user_id', cc.owner_user_id,
        'character_name', cc.character_name,
        'character_type', cc.character_type,
        'handle', COALESCE(cc.character_data->'profile'->>'handle', ''),
        'role', COALESCE(NULLIF(trim(cc.character_data->'profile'->>'role'), ''), 'Edgerunner'),
        'role_ability_rank', CASE
          WHEN COALESCE(cc.character_data->'profile'->>'roleAbilityRank', '') ~ '^[0-9]+$'
            THEN (cc.character_data->'profile'->>'roleAbilityRank')::integer
          ELSE 4
        END,
        'portrait_url', COALESCE(cc.character_data->'profile'->>'portraitUrl', ''),
        'current_hp', CASE
          WHEN COALESCE(cc.character_data->'stats'->>'currentHp', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
            THEN ROUND((cc.character_data->'stats'->>'currentHp')::numeric)::integer
          ELSE 40
        END,
        'max_hp', CASE
          WHEN COALESCE(cc.character_data->'stats'->>'maxHp', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
            THEN ROUND((cc.character_data->'stats'->>'maxHp')::numeric)::integer
          ELSE 40
        END,
        'cash', CASE
          WHEN COALESCE(cc.character_data->'inventory'->>'cash', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
            THEN ROUND((cc.character_data->'inventory'->>'cash')::numeric)::integer
          ELSE 0
        END,
        'created_at', cc.created_at,
        'updated_at', cc.updated_at
      )
      ORDER BY cc.character_type ASC, cc.character_name ASC
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM public.campaign_characters cc
  WHERE cc.campaign_id = p_campaign_id;

  RETURN jsonb_build_object('characters', v_rows);
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. FIRST-TIME CAMPAIGN TOUR PERSISTENCE (PER USER, CAMPAIGN & ROLE)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_tour_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  role_type text NOT NULL CHECK (role_type IN ('player', 'gm')),
  current_step integer NOT NULL DEFAULT 0 CHECK (current_step >= 0),
  completed_steps integer[] NOT NULL DEFAULT '{}'::integer[],
  is_completed boolean NOT NULL DEFAULT false,
  skipped boolean NOT NULL DEFAULT false,
  started_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE (user_id, campaign_id, role_type)
);

CREATE INDEX IF NOT EXISTS idx_campaign_tour_progress_lookup
  ON public.campaign_tour_progress (user_id, campaign_id, role_type);

ALTER TABLE public.campaign_tour_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "campaign_tour_select_own" ON public.campaign_tour_progress;
CREATE POLICY "campaign_tour_select_own"
  ON public.campaign_tour_progress FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    AND public._is_user_campaign_member(campaign_id, auth.uid())
  );

DROP POLICY IF EXISTS "campaign_tour_insert_own" ON public.campaign_tour_progress;
CREATE POLICY "campaign_tour_insert_own"
  ON public.campaign_tour_progress FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public._is_user_campaign_member(campaign_id, auth.uid())
  );

DROP POLICY IF EXISTS "campaign_tour_update_own" ON public.campaign_tour_progress;
CREATE POLICY "campaign_tour_update_own"
  ON public.campaign_tour_progress FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    AND public._is_user_campaign_member(campaign_id, auth.uid())
  )
  WITH CHECK (
    auth.uid() = user_id
    AND public._is_user_campaign_member(campaign_id, auth.uid())
  );

GRANT SELECT, INSERT, UPDATE ON TABLE public.campaign_tour_progress TO authenticated;
GRANT ALL ON TABLE public.campaign_tour_progress TO service_role;

CREATE OR REPLACE FUNCTION public.get_campaign_tour_progress(
  p_campaign_id uuid,
  p_role_type text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := lower(trim(COALESCE(p_role_type, 'player')));
  v_row public.campaign_tour_progress%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_member(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only campaign members can access tutorial state.';
  END IF;

  IF v_role NOT IN ('player', 'gm') THEN
    RAISE EXCEPTION 'Invalid tutorial role type.';
  END IF;

  SELECT * INTO v_row
  FROM public.campaign_tour_progress
  WHERE user_id = v_uid
    AND campaign_id = p_campaign_id
    AND role_type = v_role;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'exists', false,
      'user_id', v_uid,
      'campaign_id', p_campaign_id,
      'role_type', v_role,
      'current_step', 0,
      'completed_steps', '[]'::jsonb,
      'is_completed', false,
      'skipped', false,
      'completed_at', null
    );
  END IF;

  RETURN jsonb_build_object(
    'exists', true,
    'id', v_row.id,
    'user_id', v_row.user_id,
    'campaign_id', v_row.campaign_id,
    'role_type', v_row.role_type,
    'current_step', v_row.current_step,
    'completed_steps', to_jsonb(v_row.completed_steps),
    'is_completed', v_row.is_completed,
    'skipped', v_row.skipped,
    'started_at', v_row.started_at,
    'completed_at', v_row.completed_at,
    'updated_at', v_row.updated_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.save_campaign_tour_progress(
  p_campaign_id uuid,
  p_role_type text,
  p_current_step integer,
  p_completed_step integer DEFAULT NULL,
  p_is_completed boolean DEFAULT false,
  p_skipped boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := lower(trim(COALESCE(p_role_type, 'player')));
  v_step integer := GREATEST(0, COALESCE(p_current_step, 0));
  v_done boolean := COALESCE(p_is_completed, false) OR COALESCE(p_skipped, false);
  v_row public.campaign_tour_progress%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_member(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only campaign members can save tutorial progress.';
  END IF;

  IF v_role NOT IN ('player', 'gm') THEN
    RAISE EXCEPTION 'Invalid tutorial role type.';
  END IF;

  INSERT INTO public.campaign_tour_progress (
    user_id, campaign_id, role_type, current_step, completed_steps, is_completed, skipped, completed_at
  )
  VALUES (
    v_uid,
    p_campaign_id,
    v_role,
    v_step,
    CASE WHEN p_completed_step IS NOT NULL THEN ARRAY[p_completed_step] ELSE '{}'::integer[] END,
    v_done,
    COALESCE(p_skipped, false),
    CASE WHEN v_done THEN timezone('utc'::text, now()) ELSE NULL END
  )
  ON CONFLICT (user_id, campaign_id, role_type)
  DO UPDATE SET
    current_step = v_step,
    completed_steps = CASE
      WHEN p_completed_step IS NOT NULL AND NOT (public.campaign_tour_progress.completed_steps @> ARRAY[p_completed_step])
        THEN array_append(public.campaign_tour_progress.completed_steps, p_completed_step)
      ELSE public.campaign_tour_progress.completed_steps
    END,
    is_completed = v_done,
    skipped = COALESCE(p_skipped, false),
    completed_at = CASE
      WHEN v_done THEN COALESCE(public.campaign_tour_progress.completed_at, timezone('utc'::text, now()))
      ELSE NULL
    END,
    updated_at = timezone('utc'::text, now())
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'exists', true,
    'id', v_row.id,
    'user_id', v_row.user_id,
    'campaign_id', v_row.campaign_id,
    'role_type', v_row.role_type,
    'current_step', v_row.current_step,
    'completed_steps', to_jsonb(v_row.completed_steps),
    'is_completed', v_row.is_completed,
    'skipped', v_row.skipped,
    'completed_at', v_row.completed_at,
    'updated_at', v_row.updated_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_campaign_tour_progress(
  p_campaign_id uuid,
  p_role_type text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := lower(trim(COALESCE(p_role_type, 'player')));
  v_row public.campaign_tour_progress%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_member(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only campaign members can reset tutorial progress.';
  END IF;

  IF v_role NOT IN ('player', 'gm') THEN
    RAISE EXCEPTION 'Invalid tutorial role type.';
  END IF;

  INSERT INTO public.campaign_tour_progress (
    user_id, campaign_id, role_type, current_step, completed_steps, is_completed, skipped, completed_at
  )
  VALUES (v_uid, p_campaign_id, v_role, 0, '{}'::integer[], false, false, NULL)
  ON CONFLICT (user_id, campaign_id, role_type)
  DO UPDATE SET
    current_step = 0,
    completed_steps = '{}'::integer[],
    is_completed = false,
    skipped = false,
    completed_at = NULL,
    updated_at = timezone('utc'::text, now())
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'exists', true,
    'user_id', v_row.user_id,
    'campaign_id', v_row.campaign_id,
    'role_type', v_row.role_type,
    'current_step', 0,
    'completed_steps', '[]'::jsonb,
    'is_completed', false,
    'skipped', false,
    'completed_at', NULL
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_gm_dashboard_summary(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_gm_dashboard_summary(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.get_gm_character_summaries(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_gm_character_summaries(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.get_campaign_tour_progress(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_campaign_tour_progress(uuid, text) TO authenticated;
REVOKE ALL ON FUNCTION public.save_campaign_tour_progress(uuid, text, integer, integer, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_campaign_tour_progress(uuid, text, integer, integer, boolean, boolean) TO authenticated;
REVOKE ALL ON FUNCTION public.reset_campaign_tour_progress(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_campaign_tour_progress(uuid, text) TO authenticated;
