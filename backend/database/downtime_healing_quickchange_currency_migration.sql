-- ==============================================================================
-- CYBERPUNK RED BUDDY // DOWNTIME HEALING, QUICKCHANGE, GM EB & AUDIT MIGRATION
-- Additive, idempotent migration preserving all existing data and RPCs.
--
-- Includes:
--   1. campaign_audit_logs (Currency, Healing, Injuries, Give Item, Quickchange)
--   2. character_healing_states & character_critical_injuries + GM Healing RPCs
--   3. gm_currency_transactions & gm_adjust_character_eb + player cash update guard trigger
--   4. perform_cyberware_quickchange atomic validation & audit RPC
--   5. Upgraded gm_give_marketplace_item_to_character (smart stacking + audit logging)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. UNIFIED CAMPAIGN AUDIT LOGS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role text NOT NULL DEFAULT 'gm' CHECK (actor_role IN ('gm', 'player', 'system')),
  audit_domain text NOT NULL CHECK (
    audit_domain IN ('currency', 'healing', 'critical_injury', 'item_distribution', 'quickchange')
  ),
  action_type text NOT NULL,
  summary text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_campaign_audit_logs_lookup
  ON public.campaign_audit_logs (campaign_id, audit_domain, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_audit_logs_char
  ON public.campaign_audit_logs (character_id, created_at DESC);

ALTER TABLE public.campaign_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "campaign_audit_logs_select_scope" ON public.campaign_audit_logs;
CREATE POLICY "campaign_audit_logs_select_scope"
  ON public.campaign_audit_logs FOR SELECT TO authenticated
  USING (
    public._is_user_campaign_gm(campaign_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.campaign_characters cc
      WHERE cc.id = campaign_audit_logs.character_id
        AND cc.campaign_id = campaign_audit_logs.campaign_id
        AND lower(trim(COALESCE(cc.character_type, ''))) = 'pc'
        AND cc.owner_user_id = auth.uid()
    )
  );

GRANT SELECT ON TABLE public.campaign_audit_logs TO authenticated;
GRANT ALL ON TABLE public.campaign_audit_logs TO service_role;

-- ------------------------------------------------------------------------------
-- 2. CHARACTER NATURAL HEALING STATES & CRITICAL INJURIES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.character_healing_states (
  character_id uuid PRIMARY KEY REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  is_stabilized boolean NOT NULL DEFAULT false,
  pushed_self boolean NOT NULL DEFAULT false,
  accumulated_rest_days integer NOT NULL DEFAULT 0 CHECK (accumulated_rest_days >= 0),
  total_hp_recovered integer NOT NULL DEFAULT 0 CHECK (total_hp_recovered >= 0),
  last_cycle_processed integer NOT NULL DEFAULT 0 CHECK (last_cycle_processed >= 0),
  last_healing_summary text NOT NULL DEFAULT '',
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_character_healing_states_campaign
  ON public.character_healing_states (campaign_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.character_critical_injuries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  injury_name text NOT NULL CHECK (length(trim(injury_name)) > 0),
  severity text NOT NULL DEFAULT 'Major',
  treatment_status text NOT NULL DEFAULT 'Untreated',
  required_treatment text NOT NULL DEFAULT 'Paramedic / Surgery',
  recovery_status text NOT NULL DEFAULT 'Active',
  is_resolved boolean NOT NULL DEFAULT false,
  resolved_at timestamptz,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  notes text NOT NULL DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_character_critical_injuries_char
  ON public.character_critical_injuries (campaign_id, character_id, is_resolved, created_at DESC);

ALTER TABLE public.character_healing_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_critical_injuries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "healing_states_select_scope" ON public.character_healing_states;
CREATE POLICY "healing_states_select_scope"
  ON public.character_healing_states FOR SELECT TO authenticated
  USING (
    public._is_user_campaign_gm(campaign_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.campaign_characters cc
      WHERE cc.id = character_healing_states.character_id
        AND cc.campaign_id = character_healing_states.campaign_id
        AND lower(trim(COALESCE(cc.character_type, ''))) = 'pc'
        AND cc.owner_user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "critical_injuries_select_scope" ON public.character_critical_injuries;
CREATE POLICY "critical_injuries_select_scope"
  ON public.character_critical_injuries FOR SELECT TO authenticated
  USING (
    public._is_user_campaign_gm(campaign_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.campaign_characters cc
      WHERE cc.id = character_critical_injuries.character_id
        AND cc.campaign_id = character_critical_injuries.campaign_id
        AND lower(trim(COALESCE(cc.character_type, ''))) = 'pc'
        AND cc.owner_user_id = auth.uid()
    )
  );

GRANT SELECT ON TABLE public.character_healing_states TO authenticated;
GRANT ALL ON TABLE public.character_healing_states TO service_role;
GRANT SELECT ON TABLE public.character_critical_injuries TO authenticated;
GRANT ALL ON TABLE public.character_critical_injuries TO service_role;

-- Helper: sync unresolved critical injury names back to `character_data.stats.criticalInjuries`
CREATE OR REPLACE FUNCTION public._sync_critical_injuries_summary(p_character_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_summary text;
BEGIN
  SELECT string_agg(ci.injury_name, ', ' ORDER BY ci.created_at ASC)
  INTO v_summary
  FROM public.character_critical_injuries ci
  WHERE ci.character_id = p_character_id
    AND ci.is_resolved = false;

  UPDATE public.campaign_characters
  SET
    character_data = jsonb_set(
      jsonb_set(
        COALESCE(character_data, '{}'::jsonb),
        '{stats}',
        jsonb_set(
          COALESCE(character_data->'stats', '{}'::jsonb),
          '{criticalInjuries}',
          to_jsonb(COALESCE(NULLIF(trim(v_summary), ''), 'None')),
          true
        ),
        true
      ),
      '{lastModified}',
      to_jsonb(timezone('utc'::text, now())::text),
      true
    ),
    updated_at = timezone('utc'::text, now())
  WHERE id = p_character_id;
END;
$$;

-- Helper: safely ensure healing state row exists
CREATE OR REPLACE FUNCTION public.ensure_character_healing_state(
  p_campaign_id uuid,
  p_character_id uuid
)
RETURNS public.character_healing_states
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_char public.campaign_characters%ROWTYPE;
  v_cur_hp integer := 0;
  v_max_hp integer := 0;
  v_state public.character_healing_states%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id AND cc.campaign_id = p_campaign_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character not found in campaign.';
  END IF;

  IF NOT public._is_user_campaign_gm(p_campaign_id, v_uid)
     AND NOT (lower(trim(COALESCE(v_char.character_type, ''))) = 'pc' AND v_char.owner_user_id = v_uid)
  THEN
    RAISE EXCEPTION 'Permission denied for character healing state.';
  END IF;

  v_cur_hp := GREATEST(0, COALESCE((v_char.character_data->'stats'->>'currentHp')::integer, 0));
  v_max_hp := GREATEST(1, COALESCE((v_char.character_data->'stats'->>'maxHp')::integer, 40));

  INSERT INTO public.character_healing_states (
    character_id,
    campaign_id,
    is_stabilized
  ) VALUES (
    p_character_id,
    p_campaign_id,
    (v_cur_hp >= v_max_hp)
  )
  ON CONFLICT (character_id) DO NOTHING;

  SELECT * INTO v_state
  FROM public.character_healing_states
  WHERE character_id = p_character_id;

  RETURN v_state;
END;
$$;

-- GM-only manual HP / stabilization / override RPC
CREATE OR REPLACE FUNCTION public.gm_update_character_healing_state(
  p_campaign_id uuid,
  p_character_id uuid,
  p_current_hp integer DEFAULT NULL,
  p_is_stabilized boolean DEFAULT NULL,
  p_pushed_self boolean DEFAULT NULL,
  p_accumulated_rest_days integer DEFAULT NULL,
  p_override_reason text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_char public.campaign_characters%ROWTYPE;
  v_state public.character_healing_states%ROWTYPE;
  v_old_hp integer;
  v_max_hp integer;
  v_next_hp integer;
  v_next_stab boolean;
  v_next_push boolean;
  v_next_days integer;
  v_reason text := left(trim(COALESCE(p_override_reason, '')), 300);
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can adjust character HP or healing state.';
  END IF;

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id AND cc.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character not found in this campaign.';
  END IF;

  INSERT INTO public.character_healing_states (character_id, campaign_id, is_stabilized)
  VALUES (
    p_character_id,
    p_campaign_id,
    (COALESCE((v_char.character_data->'stats'->>'currentHp')::integer, 0) >= COALESCE((v_char.character_data->'stats'->>'maxHp')::integer, 40))
  )
  ON CONFLICT (character_id) DO NOTHING;

  SELECT * INTO v_state
  FROM public.character_healing_states
  WHERE character_id = p_character_id
  FOR UPDATE;

  v_old_hp := GREATEST(0, COALESCE((v_char.character_data->'stats'->>'currentHp')::integer, 0));
  v_max_hp := GREATEST(1, COALESCE((v_char.character_data->'stats'->>'maxHp')::integer, 40));

  v_next_hp := CASE
    WHEN p_current_hp IS NULL THEN v_old_hp
    ELSE LEAST(v_max_hp, GREATEST(0, p_current_hp))
  END;

  v_next_push := COALESCE(p_pushed_self, v_state.pushed_self);
  v_next_stab := COALESCE(p_is_stabilized, v_state.is_stabilized);
  -- Pushing oneself unstabilizes and prevents natural healing until re-stabilized
  IF p_pushed_self = true AND p_is_stabilized IS NULL THEN
    v_next_stab := false;
  END IF;
  IF v_next_stab = true AND p_pushed_self IS NULL THEN
    v_next_push := false;
  END IF;

  v_next_days := GREATEST(0, COALESCE(p_accumulated_rest_days, v_state.accumulated_rest_days));

  IF v_next_hp IS DISTINCT FROM v_old_hp THEN
    UPDATE public.campaign_characters
    SET
      character_data = jsonb_set(
        jsonb_set(
          COALESCE(character_data, '{}'::jsonb),
          '{stats}',
          jsonb_set(COALESCE(character_data->'stats', '{}'::jsonb), '{currentHp}', to_jsonb(v_next_hp), true),
          true
        ),
        '{lastModified}',
        to_jsonb(timezone('utc'::text, now())::text),
        true
      ),
      updated_at = timezone('utc'::text, now())
    WHERE id = p_character_id;
  END IF;

  UPDATE public.character_healing_states
  SET
    is_stabilized = v_next_stab,
    pushed_self = v_next_push,
    accumulated_rest_days = v_next_days,
    last_healing_summary = CASE
      WHEN v_reason <> '' THEN v_reason
      ELSE format('GM adjusted: HP %s/%s, Stabilized=%s, Rest Days=%s', v_next_hp, v_max_hp, v_next_stab, v_next_days)
    END,
    updated_by = v_uid,
    updated_at = timezone('utc'::text, now())
  WHERE character_id = p_character_id;

  INSERT INTO public.campaign_audit_logs (
    campaign_id, character_id, actor_user_id, actor_role, audit_domain, action_type, summary, details
  ) VALUES (
    p_campaign_id,
    p_character_id,
    v_uid,
    'gm',
    'healing',
    CASE
      WHEN p_is_stabilized IS DISTINCT FROM v_state.is_stabilized AND p_current_hp IS NULL THEN 'stabilization_change'
      WHEN p_current_hp IS NOT NULL THEN 'manual_hp_adjustment'
      ELSE 'healing_override'
    END,
    format(
      'GM updated %s: HP %s→%s/%s, Stabilized=%s, Rest Days=%s%s',
      v_char.character_name,
      v_old_hp,
      v_next_hp,
      v_max_hp,
      v_next_stab,
      v_next_days,
      CASE WHEN v_reason <> '' THEN ' (' || v_reason || ')' ELSE '' END
    ),
    jsonb_build_object(
      'previous_hp', v_old_hp,
      'new_hp', v_next_hp,
      'max_hp', v_max_hp,
      'is_stabilized', v_next_stab,
      'pushed_self', v_next_push,
      'accumulated_rest_days', v_next_days,
      'reason', v_reason
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'current_hp', v_next_hp,
    'max_hp', v_max_hp,
    'is_stabilized', v_next_stab,
    'pushed_self', v_next_push,
    'accumulated_rest_days', v_next_days
  );
END;
$$;

-- GM-only Downtime Natural Healing processor (never auto-removes critical injuries)
-- Cyberpunk RED rule: Stabilized characters recover BODY HP per full day of resting & light activity.
-- Pushed characters recover 0 HP and become unstabilized again.
CREATE OR REPLACE FUNCTION public.gm_apply_natural_healing_days(
  p_campaign_id uuid,
  p_character_ids uuid[],
  p_total_days integer DEFAULT 1,
  p_non_rest_days_by_char jsonb DEFAULT '{}'::jsonb,
  p_pushed_char_ids uuid[] DEFAULT ARRAY[]::uuid[],
  p_reason text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_total_days integer := GREATEST(0, COALESCE(p_total_days, 0));
  v_char public.campaign_characters%ROWTYPE;
  v_state public.character_healing_states%ROWTYPE;
  v_non_rest integer := 0;
  v_eligible_days integer := 0;
  v_body integer := 0;
  v_cur_hp integer := 0;
  v_max_hp integer := 0;
  v_raw_heal integer := 0;
  v_new_hp integer := 0;
  v_actual_heal integer := 0;
  v_pushed boolean := false;
  v_results jsonb := '[]'::jsonb;
  v_msg text;
  v_non_rest_raw text;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can advance or process Downtime Natural Healing.';
  END IF;

  IF v_total_days > 90 THEN
    RAISE EXCEPTION 'Process at most 90 downtime days per batch.';
  END IF;

  FOR v_char IN
    SELECT * FROM public.campaign_characters cc
    WHERE cc.campaign_id = p_campaign_id
      AND cc.id = ANY(COALESCE(p_character_ids, ARRAY[]::uuid[]))
    FOR UPDATE
  LOOP
    v_cur_hp := GREATEST(0, COALESCE((v_char.character_data->'stats'->>'currentHp')::integer, 0));
    v_max_hp := GREATEST(1, COALESCE((v_char.character_data->'stats'->>'maxHp')::integer, 40));
    v_body := GREATEST(0, COALESCE((v_char.character_data->'stats'->>'BODY')::integer, 0));

    INSERT INTO public.character_healing_states (character_id, campaign_id, is_stabilized)
    VALUES (v_char.id, p_campaign_id, (v_cur_hp >= v_max_hp))
    ON CONFLICT (character_id) DO NOTHING;

    SELECT * INTO v_state
    FROM public.character_healing_states
    WHERE character_id = v_char.id
    FOR UPDATE;

    v_non_rest_raw := NULLIF(trim(COALESCE(p_non_rest_days_by_char->>v_char.id::text, '')), '');
    v_non_rest := CASE
      WHEN v_non_rest_raw IS NOT NULL AND v_non_rest_raw ~ '^[0-9]+$'
        THEN LEAST(v_total_days, GREATEST(0, v_non_rest_raw::integer))
      ELSE 0
    END;

    v_pushed := (v_char.id = ANY(COALESCE(p_pushed_char_ids, ARRAY[]::uuid[])));
    v_eligible_days := GREATEST(0, v_total_days - v_non_rest);
    v_actual_heal := 0;
    v_new_hp := v_cur_hp;

    IF v_pushed THEN
      -- Character pushed themselves instead of resting: no healing & must be stabilized again
      UPDATE public.character_healing_states
      SET
        is_stabilized = false,
        pushed_self = true,
        last_healing_summary = 'Pushed self during downtime: 0 HP recovered, re-stabilization required.',
        updated_by = v_uid,
        updated_at = timezone('utc'::text, now())
      WHERE character_id = v_char.id;
      v_msg := 'Pushed self (0 HP recovered, requires stabilization).';
    ELSIF NOT v_state.is_stabilized THEN
      UPDATE public.character_healing_states
      SET
        last_healing_summary = format('Unstabilized: 0 HP recovered across %s day(s).', v_total_days),
        updated_by = v_uid,
        updated_at = timezone('utc'::text, now())
      WHERE character_id = v_char.id;
      v_msg := 'Not stabilized (0 HP recovered).';
    ELSIF v_eligible_days > 0 THEN
      v_raw_heal := v_body * v_eligible_days;
      v_new_hp := LEAST(v_max_hp, v_cur_hp + v_raw_heal);
      v_actual_heal := GREATEST(0, v_new_hp - v_cur_hp);

      IF v_actual_heal > 0 THEN
        UPDATE public.campaign_characters
        SET
          character_data = jsonb_set(
            jsonb_set(
              COALESCE(character_data, '{}'::jsonb),
              '{stats}',
              jsonb_set(COALESCE(character_data->'stats', '{}'::jsonb), '{currentHp}', to_jsonb(v_new_hp), true),
              true
            ),
            '{lastModified}',
            to_jsonb(timezone('utc'::text, now())::text),
            true
          ),
          updated_at = timezone('utc'::text, now())
        WHERE id = v_char.id;
      END IF;

      UPDATE public.character_healing_states
      SET
        pushed_self = false,
        accumulated_rest_days = accumulated_rest_days + v_eligible_days,
        total_hp_recovered = total_hp_recovered + v_actual_heal,
        last_healing_summary = format(
          'Recovered +%s HP (%s eligible rest day(s) × BODY %s; %s non-rest day(s) excluded).',
          v_actual_heal, v_eligible_days, v_body, v_non_rest
        ),
        updated_by = v_uid,
        updated_at = timezone('utc'::text, now())
      WHERE character_id = v_char.id;

      v_msg := format('Recovered +%s HP (%s/%s HP).', v_actual_heal, v_new_hp, v_max_hp);
    ELSE
      v_msg := '0 eligible rest days.';
    END IF;

    INSERT INTO public.campaign_audit_logs (
      campaign_id, character_id, actor_user_id, actor_role, audit_domain, action_type, summary, details
    ) VALUES (
      p_campaign_id,
      v_char.id,
      v_uid,
      'gm',
      'healing',
      'natural_healing_tick',
      format('%s: %s', v_char.character_name, v_msg),
      jsonb_build_object(
        'total_days', v_total_days,
        'non_rest_days', v_non_rest,
        'eligible_rest_days', v_eligible_days,
        'body_stat', v_body,
        'previous_hp', v_cur_hp,
        'new_hp', v_new_hp,
        'hp_recovered', v_actual_heal,
        'pushed', v_pushed,
        'reason', COALESCE(p_reason, '')
      )
    );

    v_results := v_results || jsonb_build_array(
      jsonb_build_object(
        'character_id', v_char.id,
        'character_name', v_char.character_name,
        'eligible_rest_days', v_eligible_days,
        'hp_recovered', v_actual_heal,
        'new_hp', v_new_hp,
        'max_hp', v_max_hp,
        'message', v_msg
      )
    );
  END LOOP;

  RETURN jsonb_build_object('success', true, 'results', v_results);
END;
$$;

-- Critical Injury management RPCs (GM only)
CREATE OR REPLACE FUNCTION public.gm_upsert_character_critical_injury(
  p_campaign_id uuid,
  p_character_id uuid,
  p_injury_id uuid DEFAULT NULL,
  p_injury_name text DEFAULT '',
  p_severity text DEFAULT 'Major',
  p_treatment_status text DEFAULT 'Untreated',
  p_required_treatment text DEFAULT 'Paramedic / Surgery',
  p_recovery_status text DEFAULT 'Active',
  p_is_resolved boolean DEFAULT false,
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_char public.campaign_characters%ROWTYPE;
  v_clean_name text := trim(COALESCE(p_injury_name, ''));
  v_id uuid;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can manage Critical Injuries.';
  END IF;

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id AND cc.campaign_id = p_campaign_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character not found in campaign.';
  END IF;

  IF p_injury_id IS NOT NULL THEN
    UPDATE public.character_critical_injuries
    SET
      injury_name = CASE WHEN v_clean_name <> '' THEN v_clean_name ELSE injury_name END,
      severity = COALESCE(NULLIF(trim(p_severity), ''), severity),
      treatment_status = COALESCE(NULLIF(trim(p_treatment_status), ''), treatment_status),
      required_treatment = COALESCE(NULLIF(trim(p_required_treatment), ''), required_treatment),
      recovery_status = COALESCE(NULLIF(trim(p_recovery_status), ''), recovery_status),
      is_resolved = COALESCE(p_is_resolved, is_resolved),
      resolved_at = CASE WHEN COALESCE(p_is_resolved, false) THEN COALESCE(resolved_at, now()) ELSE NULL END,
      resolved_by = CASE WHEN COALESCE(p_is_resolved, false) THEN v_uid ELSE NULL END,
      notes = COALESCE(p_notes, notes),
      updated_at = timezone('utc'::text, now())
    WHERE id = p_injury_id
      AND campaign_id = p_campaign_id
      AND character_id = p_character_id
    RETURNING id INTO v_id;
  ELSE
    IF v_clean_name = '' THEN
      RAISE EXCEPTION 'Injury name is required.';
    END IF;
    INSERT INTO public.character_critical_injuries (
      campaign_id, character_id, injury_name, severity, treatment_status,
      required_treatment, recovery_status, is_resolved, resolved_at, resolved_by, notes, created_by
    ) VALUES (
      p_campaign_id,
      p_character_id,
      v_clean_name,
      COALESCE(NULLIF(trim(p_severity), ''), 'Major'),
      COALESCE(NULLIF(trim(p_treatment_status), ''), 'Untreated'),
      COALESCE(NULLIF(trim(p_required_treatment), ''), 'Paramedic / Surgery'),
      COALESCE(NULLIF(trim(p_recovery_status), ''), 'Active'),
      COALESCE(p_is_resolved, false),
      CASE WHEN COALESCE(p_is_resolved, false) THEN now() ELSE NULL END,
      CASE WHEN COALESCE(p_is_resolved, false) THEN v_uid ELSE NULL END,
      COALESCE(p_notes, ''),
      v_uid
    )
    RETURNING id INTO v_id;
  END IF;

  PERFORM public._sync_critical_injuries_summary(p_character_id);

  INSERT INTO public.campaign_audit_logs (
    campaign_id, character_id, actor_user_id, actor_role, audit_domain, action_type, summary, details
  ) VALUES (
    p_campaign_id,
    p_character_id,
    v_uid,
    'gm',
    'critical_injury',
    CASE WHEN COALESCE(p_is_resolved, false) THEN 'critical_injury_resolved' ELSE 'critical_injury_updated' END,
    format('GM updated critical injury "%s" on %s (Resolved=%s)', COALESCE(NULLIF(v_clean_name, ''), p_injury_id::text), v_char.character_name, COALESCE(p_is_resolved, false)),
    jsonb_build_object(
      'injury_id', v_id,
      'injury_name', v_clean_name,
      'severity', p_severity,
      'treatment_status', p_treatment_status,
      'recovery_status', p_recovery_status,
      'is_resolved', COALESCE(p_is_resolved, false)
    )
  );

  RETURN jsonb_build_object('success', true, 'injury_id', v_id);
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. GM EUROBUCK MANAGEMENT + PLAYER DIRECT CASH TAMPER GUARD
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gm_currency_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  gm_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  previous_balance integer NOT NULL,
  adjustment_amount integer NOT NULL CHECK (adjustment_amount > 0),
  new_balance integer NOT NULL CHECK (new_balance >= 0),
  action_type text NOT NULL CHECK (action_type IN ('add', 'deduct')),
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_gm_currency_tx_lookup
  ON public.gm_currency_transactions (campaign_id, character_id, created_at DESC);

ALTER TABLE public.gm_currency_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "gm_currency_tx_select_scope" ON public.gm_currency_transactions;
CREATE POLICY "gm_currency_tx_select_scope"
  ON public.gm_currency_transactions FOR SELECT TO authenticated
  USING (
    public._is_user_campaign_gm(campaign_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.campaign_characters cc
      WHERE cc.id = gm_currency_transactions.character_id
        AND cc.campaign_id = gm_currency_transactions.campaign_id
        AND lower(trim(COALESCE(cc.character_type, ''))) = 'pc'
        AND cc.owner_user_id = auth.uid()
    )
  );

GRANT SELECT ON TABLE public.gm_currency_transactions TO authenticated;
GRANT ALL ON TABLE public.gm_currency_transactions TO service_role;

CREATE OR REPLACE FUNCTION public.gm_adjust_character_eb(
  p_campaign_id uuid,
  p_character_id uuid,
  p_action text,
  p_amount integer,
  p_reason text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_action text := lower(trim(COALESCE(p_action, '')));
  v_clean_reason text := left(trim(COALESCE(p_reason, '')), 300);
  v_char public.campaign_characters%ROWTYPE;
  v_prev_cash integer := 0;
  v_new_cash integer := 0;
  v_tx_id uuid;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can adjust character Eurobucks.';
  END IF;

  IF v_clean_action NOT IN ('add', 'deduct') THEN
    RAISE EXCEPTION 'Currency action must be "add" or "deduct".';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Currency adjustment amount must be a positive whole number.';
  END IF;

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id AND cc.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target character not found in this campaign.';
  END IF;

  v_prev_cash := GREATEST(
    0,
    CASE
      WHEN COALESCE(v_char.character_data->'inventory'->>'cash', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
        THEN ROUND((v_char.character_data->'inventory'->>'cash')::numeric)::integer
      ELSE 0
    END
  );

  IF v_clean_action = 'add' THEN
    v_new_cash := v_prev_cash + p_amount;
  ELSE
    IF v_prev_cash < p_amount THEN
      RAISE EXCEPTION 'Cannot deduct % eb: character only has % eb.', p_amount, v_prev_cash;
    END IF;
    v_new_cash := v_prev_cash - p_amount;
  END IF;

  UPDATE public.campaign_characters
  SET
    character_data = jsonb_set(
      jsonb_set(
        COALESCE(character_data, '{}'::jsonb),
        '{inventory}',
        jsonb_set(COALESCE(character_data->'inventory', '{}'::jsonb), '{cash}', to_jsonb(v_new_cash), true),
        true
      ),
      '{lastModified}',
      to_jsonb(timezone('utc'::text, now())::text),
      true
    ),
    updated_at = timezone('utc'::text, now())
  WHERE id = p_character_id AND campaign_id = p_campaign_id;

  INSERT INTO public.gm_currency_transactions (
    campaign_id, character_id, gm_user_id, previous_balance,
    adjustment_amount, new_balance, action_type, reason
  ) VALUES (
    p_campaign_id,
    p_character_id,
    v_uid,
    v_prev_cash,
    p_amount,
    v_new_cash,
    v_clean_action,
    v_clean_reason
  )
  RETURNING id INTO v_tx_id;

  INSERT INTO public.campaign_audit_logs (
    campaign_id, character_id, actor_user_id, actor_role, audit_domain, action_type, summary, details
  ) VALUES (
    p_campaign_id,
    p_character_id,
    v_uid,
    'gm',
    'currency',
    CASE WHEN v_clean_action = 'add' THEN 'gm_eb_add' ELSE 'gm_eb_deduct' END,
    format(
      'GM %s %s eb %s %s (%s eb → %s eb)%s',
      CASE WHEN v_clean_action = 'add' THEN 'added' ELSE 'deducted' END,
      p_amount,
      CASE WHEN v_clean_action = 'add' THEN 'to' ELSE 'from' END,
      v_char.character_name,
      v_prev_cash,
      v_new_cash,
      CASE WHEN v_clean_reason <> '' THEN ' — ' || v_clean_reason ELSE '' END
    ),
    jsonb_build_object(
      'tx_id', v_tx_id,
      'previous_balance', v_prev_cash,
      'adjustment_amount', p_amount,
      'new_balance', v_new_cash,
      'action', v_clean_action,
      'reason', v_clean_reason
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'tx_id', v_tx_id,
    'previous_balance', v_prev_cash,
    'new_balance', v_new_cash,
    'action', v_clean_action,
    'amount', p_amount
  );
END;
$$;

-- Server-side tamper guard: prevents non-GM players from altering `character_data.inventory.cash`
-- via direct Supabase `.update()` queries, while allowing all SECURITY DEFINER RPCs
-- (Marketplace purchases, Cybernetics sell, Downtime Hustle/Therapy, Map Gigs, GM EB adjust)
CREATE OR REPLACE FUNCTION public._guard_campaign_character_cash_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_old_raw text := NULLIF(trim(COALESCE(OLD.character_data->'inventory'->>'cash', '')), '');
  v_new_raw text := NULLIF(trim(COALESCE(NEW.character_data->'inventory'->>'cash', '')), '');
  v_old_cash numeric := 0;
  v_new_cash numeric := 0;
BEGIN
  IF v_old_raw IS NOT NULL AND v_old_raw ~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    v_old_cash := v_old_raw::numeric;
  END IF;
  IF v_new_raw IS NOT NULL AND v_new_raw ~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    v_new_cash := v_new_raw::numeric;
  END IF;

  IF v_new_cash IS DISTINCT FROM v_old_cash THEN
    IF current_user = 'authenticated' AND NOT public._is_user_campaign_gm(NEW.campaign_id, auth.uid()) THEN
      RAISE EXCEPTION 'Direct currency modification is forbidden. Use Marketplace, Downtime, or GM EB rewards.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_campaign_character_cash_update ON public.campaign_characters;
CREATE TRIGGER trg_guard_campaign_character_cash_update
  BEFORE UPDATE ON public.campaign_characters
  FOR EACH ROW EXECUTE FUNCTION public._guard_campaign_character_cash_update();

-- ------------------------------------------------------------------------------
-- 4. CYBERWARE QUICKCHANGE ATOMIC SERVER-SIDE VALIDATION & SWAP RPC
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.perform_cyberware_quickchange(
  p_campaign_id uuid,
  p_character_id uuid,
  p_action text, -- 'install' | 'remove' | 'swap'
  p_body_system text,
  p_install_asset_id uuid DEFAULT NULL,
  p_remove_asset_id uuid DEFAULT NULL,
  p_remove_slot_id text DEFAULT NULL,
  p_remove_item_name text DEFAULT '',
  p_new_cyberware_data jsonb DEFAULT NULL,
  p_new_stats jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth record;
  v_clean_action text := lower(trim(COALESCE(p_action, '')));
  v_install_asset public.character_cybernetic_assets%ROWTYPE;
  v_remove_asset public.character_cybernetic_assets%ROWTYPE;
  v_cyberware_json text;
  v_updated_data jsonb;
  v_summary text;
BEGIN
  SELECT * INTO v_auth FROM public._authorize_cybernetics_character(p_campaign_id, p_character_id);

  IF v_clean_action NOT IN ('install', 'remove', 'swap') THEN
    RAISE EXCEPTION 'Quickchange action must be install, remove, or swap.';
  END IF;

  -- Verify character actually possesses Quick Change Mount or Quick Change Faceplate Mount installed
  v_cyberware_json := lower(COALESCE(v_auth.character_data->'cyberware', '{}'::jsonb)::text);
  IF v_cyberware_json NOT LIKE '%quick change mount%'
     AND v_cyberware_json NOT LIKE '%quick change faceplate mount%'
     AND NOT EXISTS (
       SELECT 1 FROM public.character_cybernetic_assets a
       WHERE a.campaign_id = p_campaign_id
         AND a.character_id = p_character_id
         AND a.status = 'installed'
         AND (lower(a.item_name) LIKE '%quick change mount%' OR lower(a.item_name) LIKE '%quick change faceplate mount%')
     )
  THEN
    RAISE EXCEPTION 'Quickchange requires an installed Quick Change Mount or Quick Change Faceplate Mount.';
  END IF;

  IF p_install_asset_id IS NOT NULL AND p_remove_asset_id IS NOT NULL AND p_install_asset_id = p_remove_asset_id THEN
    RAISE EXCEPTION 'Cannot quickchange an item with itself.';
  END IF;

  IF v_clean_action IN ('install', 'swap') THEN
    IF p_install_asset_id IS NULL THEN
      RAISE EXCEPTION 'Select an owned modular cyberware item to quickchange in.';
    END IF;
    SELECT * INTO v_install_asset
    FROM public.character_cybernetic_assets
    WHERE id = p_install_asset_id
      AND campaign_id = p_campaign_id
      AND character_id = p_character_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Module to install is not owned by this character.';
    END IF;
    IF v_install_asset.status <> 'owned_ready' THEN
      RAISE EXCEPTION '"%" is already installed or unavailable in inventory.', v_install_asset.item_name;
    END IF;

    UPDATE public.character_cybernetic_assets
    SET
      status = 'installed',
      body_system = COALESCE(NULLIF(trim(p_body_system), ''), body_system),
      updated_at = timezone('utc'::text, now())
    WHERE id = v_install_asset.id;
  END IF;

  IF v_clean_action IN ('remove', 'swap') THEN
    IF p_remove_asset_id IS NOT NULL THEN
      SELECT * INTO v_remove_asset
      FROM public.character_cybernetic_assets
      WHERE id = p_remove_asset_id
        AND campaign_id = p_campaign_id
        AND character_id = p_character_id
        AND status = 'installed'
      FOR UPDATE;
    ELSIF COALESCE(trim(p_remove_slot_id), '') <> '' THEN
      SELECT * INTO v_remove_asset
      FROM public.character_cybernetic_assets
      WHERE campaign_id = p_campaign_id
        AND character_id = p_character_id
        AND installed_slot_id = p_remove_slot_id
        AND status = 'installed'
      LIMIT 1
      FOR UPDATE;
    END IF;

    IF v_remove_asset.id IS NOT NULL THEN
      UPDATE public.character_cybernetic_assets
      SET
        status = 'owned_ready',
        installed_slot_id = NULL,
        updated_at = timezone('utc'::text, now())
      WHERE id = v_remove_asset.id;
    END IF;
  END IF;

  -- Persist updated cyberware configuration & recalculated humanity stats
  v_updated_data := COALESCE(v_auth.character_data, '{}'::jsonb);
  IF p_new_cyberware_data IS NOT NULL THEN
    v_updated_data := jsonb_set(v_updated_data, '{cyberware}', p_new_cyberware_data, true);
  END IF;
  IF p_new_stats IS NOT NULL THEN
    v_updated_data := jsonb_set(v_updated_data, '{stats}', p_new_stats, true);
  END IF;
  v_updated_data := jsonb_set(v_updated_data, '{lastModified}', to_jsonb(timezone('utc'::text, now())::text), true);

  UPDATE public.campaign_characters
  SET character_data = v_updated_data, updated_at = timezone('utc'::text, now())
  WHERE id = p_character_id AND campaign_id = p_campaign_id;

  v_summary := CASE v_clean_action
    WHEN 'install' THEN format('Quickchange installed "%s" on %s.', v_install_asset.item_name, v_auth.character_name)
    WHEN 'remove' THEN format('Quickchange removed "%s" to inventory on %s.', COALESCE(NULLIF(v_remove_asset.item_name, ''), p_remove_item_name, 'module'), v_auth.character_name)
    ELSE format('Quickchange swapped "%s" → "%s" on %s.', COALESCE(NULLIF(v_remove_asset.item_name, ''), p_remove_item_name, 'module'), v_install_asset.item_name, v_auth.character_name)
  END;

  INSERT INTO public.campaign_audit_logs (
    campaign_id, character_id, actor_user_id, actor_role, audit_domain, action_type, summary, details
  ) VALUES (
    p_campaign_id,
    p_character_id,
    auth.uid(),
    CASE WHEN v_auth.is_gm THEN 'gm' ELSE 'player' END,
    'quickchange',
    'quickchange_' || v_clean_action,
    v_summary,
    jsonb_build_object(
      'body_system', p_body_system,
      'installed_asset_id', p_install_asset_id,
      'installed_name', v_install_asset.item_name,
      'removed_asset_id', p_remove_asset_id,
      'removed_name', COALESCE(NULLIF(v_remove_asset.item_name, ''), p_remove_item_name)
    )
  );

  RETURN jsonb_build_object('success', true, 'summary', v_summary);
END;
$$;

-- ------------------------------------------------------------------------------
-- 5. ENHANCE GM GIVE ITEM RPC WITH STACKING & AUDIT LOGS
-- ------------------------------------------------------------------------------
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
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_qty integer := GREATEST(1, COALESCE(p_quantity, 1));
  v_char public.campaign_characters%ROWTYPE;
  v_item public.campaign_marketplace_items%ROWTYPE;
  v_char_data jsonb;
  v_inventory jsonb;
  v_weapons jsonb;
  v_gear jsonb;
  v_category text;
  v_gear_cat text;
  v_notes text;
  v_weight numeric;
  v_armor_sp integer;
  v_armor_penalty numeric;
  v_armor_slot text;
  v_specs jsonb;
  v_damage text;
  v_rof integer;
  v_rof_text text;
  v_hl integer := 0;
  v_hl_text text;
  v_hl_digits text;
  v_body_system text;
  v_i integer;
  v_now_iso text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  v_stacked boolean := false;
  v_new_gear jsonb := '[]'::jsonb;
  v_elem jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can give items to characters.';
  END IF;

  IF v_qty > 99 THEN
    RAISE EXCEPTION 'Quantity cannot exceed 99 per grant.';
  END IF;

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id AND cc.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target character not found in this campaign.';
  END IF;

  SELECT * INTO v_item
  FROM public.campaign_marketplace_items mi
  WHERE mi.id = p_item_id AND mi.campaign_id = p_campaign_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Marketplace item not found in this campaign.';
  END IF;

  v_char_data := COALESCE(v_char.character_data, '{}'::jsonb);
  v_inventory := COALESCE(v_char_data->'inventory', '{}'::jsonb);
  v_weapons := COALESCE(v_char_data->'weapons', '[]'::jsonb);
  v_gear := COALESCE(v_inventory->'gear', '[]'::jsonb);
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
    -- Never auto-install gifted cyberware: only add ownership assets (`owned_ready`)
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
    v_gear_cat := CASE
      WHEN v_category IN ('armor', 'clothing', 'consumables', 'vehicles') THEN v_category
      WHEN v_category IN ('gear', 'tools') THEN 'gear'
      ELSE 'misc'
    END;

    -- Smart stack matching unequipped consumables/gear/misc/clothing instead of duplicating rows
    IF v_gear_cat NOT IN ('armor', 'vehicles') THEN
      FOR v_elem IN SELECT value FROM jsonb_array_elements(v_gear)
      LOOP
        IF NOT v_stacked
           AND lower(trim(COALESCE(v_elem->>'item', ''))) = lower(trim(v_item.item_name))
           AND lower(trim(COALESCE(v_elem->>'category', 'misc'))) = v_gear_cat
           AND COALESCE((v_elem->>'isEquipped')::boolean, false) = false
        THEN
          v_elem := jsonb_set(
            v_elem,
            '{qty}',
            to_jsonb(GREATEST(1, COALESCE((v_elem->>'qty')::integer, 1)) + v_qty),
            true
          );
          v_stacked := true;
        END IF;
        v_new_gear := v_new_gear || jsonb_build_array(v_elem);
      END LOOP;
    END IF;

    IF v_stacked THEN
      v_gear := v_new_gear;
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
        'category', v_gear_cat,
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
    END IF;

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

  INSERT INTO public.campaign_audit_logs (
    campaign_id, character_id, actor_user_id, actor_role, audit_domain, action_type, summary, details
  ) VALUES (
    p_campaign_id,
    v_char.id,
    v_uid,
    'gm',
    'item_distribution',
    'gm_give_item',
    format('GM gave %sx "%s" (%s) to %s', v_qty, v_item.item_name, v_category, v_char.character_name),
    jsonb_build_object(
      'item_id', v_item.id,
      'item_name', v_item.item_name,
      'category', v_category,
      'quantity', v_qty
    )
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
$function$;

REVOKE ALL ON FUNCTION public._sync_critical_injuries_summary(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ensure_character_healing_state(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_character_healing_state(uuid, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.gm_update_character_healing_state(uuid, uuid, integer, boolean, boolean, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gm_update_character_healing_state(uuid, uuid, integer, boolean, boolean, integer, text) TO authenticated;
REVOKE ALL ON FUNCTION public.gm_apply_natural_healing_days(uuid, uuid[], integer, jsonb, uuid[], text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gm_apply_natural_healing_days(uuid, uuid[], integer, jsonb, uuid[], text) TO authenticated;
REVOKE ALL ON FUNCTION public.gm_upsert_character_critical_injury(uuid, uuid, uuid, text, text, text, text, text, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gm_upsert_character_critical_injury(uuid, uuid, uuid, text, text, text, text, text, boolean, text) TO authenticated;
REVOKE ALL ON FUNCTION public.gm_adjust_character_eb(uuid, uuid, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gm_adjust_character_eb(uuid, uuid, text, integer, text) TO authenticated;
REVOKE ALL ON FUNCTION public.perform_cyberware_quickchange(uuid, uuid, text, text, uuid, uuid, text, text, jsonb, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.perform_cyberware_quickchange(uuid, uuid, text, text, uuid, uuid, text, text, jsonb, jsonb) TO authenticated;
REVOKE ALL ON FUNCTION public.gm_give_marketplace_item_to_character(uuid, uuid, uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gm_give_marketplace_item_to_character(uuid, uuid, uuid, integer) TO authenticated;
