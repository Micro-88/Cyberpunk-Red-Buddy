-- ==============================================================================
-- CYBERPUNK RED BUDDY // INTERACTIVE MAP GIG PARTICIPANTS & COMPLETION REWARDS
-- Additive migration extending campaign_map_pois for:
--   1. Max Players limit on Gig POIs (`additional_data.maxPlayers`)
--   2. Active-character Gig sign-ups (`campaign_map_gig_participants`)
--   3. Player-visible crew roster (`get_campaign_map_gig_participants`)
--   4. Atomic GM Gig completion awarding promised EB + per-player IP rewards
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.campaign_map_gig_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  map_id uuid NOT NULL REFERENCES public.campaign_maps(id) ON DELETE CASCADE,
  poi_id uuid NOT NULL REFERENCES public.campaign_map_pois(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  payout_awarded_eb integer NOT NULL DEFAULT 0 CHECK (payout_awarded_eb >= 0),
  ip_awarded integer NOT NULL DEFAULT 0 CHECK (ip_awarded >= 0),
  completed_at timestamptz,
  CONSTRAINT campaign_map_gig_participants_unique_char UNIQUE (poi_id, character_id),
  CONSTRAINT campaign_map_gig_participants_unique_user UNIQUE (poi_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_campaign_map_gig_participants_map
  ON public.campaign_map_gig_participants (campaign_id, map_id, poi_id);

ALTER TABLE public.campaign_map_gig_participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "gig_participants_select_members" ON public.campaign_map_gig_participants;
CREATE POLICY "gig_participants_select_members"
  ON public.campaign_map_gig_participants FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.campaign_members cm
      JOIN public.campaign_map_pois p ON p.id = campaign_map_gig_participants.poi_id
      WHERE cm.campaign_id = campaign_map_gig_participants.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR (
            p.is_visible_to_players = true
            AND NOT (p.category = 'gig' AND lower(COALESCE(p.additional_data->>'missionStatus', '')) = 'hidden')
          )
        )
    )
  );

GRANT SELECT ON TABLE public.campaign_map_gig_participants TO authenticated;
GRANT ALL ON TABLE public.campaign_map_gig_participants TO service_role;

-- ------------------------------------------------------------------------------
-- 1. SAFE PUBLIC ROSTER QUERY (Returns PFP, handle, character name & player name)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_campaign_map_gig_participants(uuid, uuid);
CREATE OR REPLACE FUNCTION public.get_campaign_map_gig_participants(
  p_campaign_id uuid,
  p_map_id uuid
)
RETURNS TABLE (
  id uuid,
  poi_id uuid,
  user_id uuid,
  player_name text,
  character_id uuid,
  character_name text,
  handle text,
  portrait_url text,
  joined_at timestamptz,
  payout_awarded_eb integer,
  ip_awarded integer,
  completed_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_gm boolean := false;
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

  RETURN QUERY
  SELECT
    gp.id,
    gp.poi_id,
    gp.user_id,
    COALESCE(NULLIF(trim(prof.username), ''), 'Player') AS player_name,
    cc.id AS character_id,
    cc.character_name,
    COALESCE(NULLIF(trim(cc.character_data->'profile'->>'handle'), ''), cc.character_name) AS handle,
    COALESCE(NULLIF(trim(cc.character_data->'profile'->>'portraitUrl'), ''), '') AS portrait_url,
    gp.joined_at,
    gp.payout_awarded_eb,
    gp.ip_awarded,
    gp.completed_at
  FROM public.campaign_map_gig_participants gp
  JOIN public.campaign_map_pois p ON p.id = gp.poi_id
  JOIN public.campaign_characters cc ON cc.id = gp.character_id
  LEFT JOIN public.profiles prof ON prof.id = gp.user_id
  LEFT JOIN public.campaign_map_layers l ON l.id = p.layer_id
  WHERE gp.campaign_id = p_campaign_id
    AND gp.map_id = p_map_id
    AND (
      v_is_gm
      OR (
        p.is_visible_to_players = true
        AND (p.layer_id IS NULL OR l.is_visible_to_players = true)
        AND NOT (p.category = 'gig' AND lower(COALESCE(p.additional_data->>'missionStatus', '')) = 'hidden')
      )
    )
  ORDER BY gp.joined_at ASC;
END;
$$;

-- ------------------------------------------------------------------------------
-- 2. JOIN GIG AS CURRENT ACTIVE CHARACTER
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.join_campaign_map_gig(uuid, uuid);
CREATE OR REPLACE FUNCTION public.join_campaign_map_gig(
  p_campaign_id uuid,
  p_poi_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_gm boolean := false;
  v_poi public.campaign_map_pois%ROWTYPE;
  v_active_char_id uuid;
  v_char public.campaign_characters%ROWTYPE;
  v_status text;
  v_max_raw text;
  v_max_players integer := 0;
  v_current_count integer := 0;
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

  SELECT * INTO v_poi
  FROM public.campaign_map_pois
  WHERE id = p_poi_id
    AND campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Gig POI not found.';
  END IF;
  IF v_poi.category <> 'gig' THEN
    RAISE EXCEPTION 'Only Gig POIs allow joining missions.';
  END IF;

  v_status := lower(COALESCE(v_poi.additional_data->>'missionStatus', 'available'));
  IF NOT v_is_gm AND (v_poi.is_visible_to_players = false OR v_status = 'hidden') THEN
    RAISE EXCEPTION 'This Gig is not currently available.';
  END IF;
  IF v_status IN ('completed', 'failed') THEN
    RAISE EXCEPTION 'This Gig has already ended.';
  END IF;

  SELECT ac.character_id INTO v_active_char_id
  FROM public.campaign_member_active_characters ac
  WHERE ac.campaign_id = p_campaign_id
    AND ac.user_id = v_uid;

  IF v_active_char_id IS NULL THEN
    RAISE EXCEPTION 'Select an active character before joining a Gig.';
  END IF;

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = v_active_char_id
    AND cc.campaign_id = p_campaign_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Your active character was not found in this campaign.';
  END IF;

  IF NOT v_is_gm AND (v_char.character_type <> 'pc' OR v_char.owner_user_id <> v_uid) THEN
    RAISE EXCEPTION 'Players must join Gigs with their own active Player Character.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.campaign_map_gig_participants gp
    WHERE gp.poi_id = p_poi_id
      AND (gp.user_id = v_uid OR gp.character_id = v_char.id)
  ) THEN
    RAISE EXCEPTION 'You have already joined this Gig.';
  END IF;

  v_max_raw := NULLIF(trim(COALESCE(v_poi.additional_data->>'maxPlayers', '')), '');
  IF v_max_raw IS NOT NULL AND v_max_raw ~ '^[0-9]+$' THEN
    v_max_players := v_max_raw::integer;
  END IF;

  IF v_max_players > 0 THEN
    SELECT count(*)::integer INTO v_current_count
    FROM public.campaign_map_gig_participants gp
    WHERE gp.poi_id = p_poi_id;

    IF v_current_count >= v_max_players THEN
      RAISE EXCEPTION 'This Gig is full (% / % players).', v_current_count, v_max_players;
    END IF;
  END IF;

  INSERT INTO public.campaign_map_gig_participants (
    campaign_id, map_id, poi_id, user_id, character_id
  ) VALUES (
    p_campaign_id, v_poi.map_id, p_poi_id, v_uid, v_char.id
  );

  RETURN jsonb_build_object(
    'success', true,
    'character_id', v_char.id,
    'character_name', v_char.character_name
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. LEAVE GIG (Player leaves own slot, or GM removes a participant)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.leave_campaign_map_gig(uuid, uuid, uuid);
CREATE OR REPLACE FUNCTION public.leave_campaign_map_gig(
  p_campaign_id uuid,
  p_poi_id uuid,
  p_character_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_gm boolean := false;
  v_poi public.campaign_map_pois%ROWTYPE;
  v_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  v_is_gm := public._is_user_campaign_gm(p_campaign_id, v_uid);

  SELECT * INTO v_poi
  FROM public.campaign_map_pois
  WHERE id = p_poi_id AND campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Gig POI not found.';
  END IF;

  v_status := lower(COALESCE(v_poi.additional_data->>'missionStatus', 'available'));
  IF v_status = 'completed' THEN
    RAISE EXCEPTION 'Participants cannot be removed after a Gig is completed.';
  END IF;

  IF p_character_id IS NOT NULL THEN
    IF NOT v_is_gm AND NOT EXISTS (
      SELECT 1 FROM public.campaign_map_gig_participants gp
      WHERE gp.poi_id = p_poi_id AND gp.character_id = p_character_id AND gp.user_id = v_uid
    ) THEN
      RAISE EXCEPTION 'Only the participant or campaign GM can remove another character.';
    END IF;

    DELETE FROM public.campaign_map_gig_participants
    WHERE poi_id = p_poi_id
      AND campaign_id = p_campaign_id
      AND character_id = p_character_id;
  ELSE
    DELETE FROM public.campaign_map_gig_participants
    WHERE poi_id = p_poi_id
      AND campaign_id = p_campaign_id
      AND user_id = v_uid;
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

-- ------------------------------------------------------------------------------
-- 4. GM COMPLETE GIG (Marks Completed + Pays Promised EB + Awards Custom IP)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.complete_campaign_map_gig(uuid, uuid, jsonb);
CREATE OR REPLACE FUNCTION public.complete_campaign_map_gig(
  p_campaign_id uuid,
  p_poi_id uuid,
  p_ip_awards jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_poi public.campaign_map_pois%ROWTYPE;
  v_status text;
  v_reward_eb integer := 0;
  v_reward_raw text;
  v_mission_title text;
  v_part record;
  v_award_entry jsonb;
  v_ip_amount integer;
  v_curr_cash integer;
  v_new_cash integer;
  v_new_ip integer;
  v_results jsonb := '[]'::jsonb;
  v_req_id uuid;
  v_desc text;
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can complete Gigs and distribute rewards.';
  END IF;

  SELECT * INTO v_poi
  FROM public.campaign_map_pois
  WHERE id = p_poi_id
    AND campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Gig POI not found.';
  END IF;
  IF v_poi.category <> 'gig' THEN
    RAISE EXCEPTION 'Selected POI is not a Gig.';
  END IF;

  v_status := lower(COALESCE(v_poi.additional_data->>'missionStatus', 'available'));
  IF v_status = 'completed' THEN
    RAISE EXCEPTION 'This Gig has already been marked completed.';
  END IF;

  v_reward_raw := NULLIF(trim(COALESCE(v_poi.additional_data->>'rewardEb', '')), '');
  IF v_reward_raw IS NOT NULL AND v_reward_raw ~ '^[0-9]+$' THEN
    v_reward_eb := GREATEST(0, v_reward_raw::integer);
  END IF;

  v_mission_title := COALESCE(
    NULLIF(trim(v_poi.additional_data->>'missionTitle'), ''),
    v_poi.name
  );

  UPDATE public.campaign_map_pois
  SET additional_data = COALESCE(additional_data, '{}'::jsonb) || jsonb_build_object(
    'missionStatus', 'completed',
    'completedAt', timezone('utc'::text, now())::text
  )
  WHERE id = p_poi_id
    AND campaign_id = p_campaign_id;

  FOR v_part IN
    SELECT
      gp.id AS participant_id,
      gp.character_id,
      gp.user_id,
      cc.character_name,
      cc.character_data
    FROM public.campaign_map_gig_participants gp
    JOIN public.campaign_characters cc ON cc.id = gp.character_id
    WHERE gp.poi_id = p_poi_id
      AND gp.campaign_id = p_campaign_id
    ORDER BY gp.joined_at ASC
    FOR UPDATE OF gp, cc
  LOOP
    -- Resolve IP award for this participant
    v_ip_amount := 0;
    IF p_ip_awards IS NOT NULL AND jsonb_typeof(p_ip_awards) = 'array' THEN
      SELECT elem INTO v_award_entry
      FROM jsonb_array_elements(p_ip_awards) elem
      WHERE elem->>'character_id' = v_part.character_id::text
      LIMIT 1;

      IF v_award_entry IS NOT NULL
         AND COALESCE(v_award_entry->>'amount_ip', '') ~ '^[0-9]{1,8}$' THEN
        v_ip_amount := GREATEST(0, (v_award_entry->>'amount_ip')::integer);
      END IF;
    END IF;

    -- Award promised EB directly to participant's character wallet
    v_curr_cash := GREATEST(0, COALESCE((v_part.character_data->'inventory'->>'cash')::integer, 0));
    v_new_cash := v_curr_cash + v_reward_eb;
    IF v_reward_eb > 0 THEN
      UPDATE public.campaign_characters
      SET
        character_data = jsonb_set(
          jsonb_set(
            COALESCE(character_data, '{}'::jsonb),
            '{inventory}',
            jsonb_set(
              COALESCE(character_data->'inventory', '{}'::jsonb),
              '{cash}',
              to_jsonb(v_new_cash),
              true
            ),
            true
          ),
          '{lastModified}',
          to_jsonb(timezone('utc'::text, now())::text),
          true
        ),
        updated_at = timezone('utc'::text, now())
      WHERE id = v_part.character_id
        AND campaign_id = p_campaign_id;
    END IF;

    -- Award Improvement Points via existing progression engine when > 0
    v_new_ip := NULL;
    IF v_ip_amount > 0 THEN
      IF to_regprocedure('public._initialize_character_progression(uuid)') IS NOT NULL THEN
        PERFORM public._initialize_character_progression(v_part.character_id);

        UPDATE public.character_progression
        SET available_ip = available_ip + v_ip_amount,
            total_earned_ip = total_earned_ip + v_ip_amount,
            updated_at = now()
        WHERE character_id = v_part.character_id
          AND campaign_id = p_campaign_id
        RETURNING available_ip INTO v_new_ip;

        IF FOUND THEN
          v_req_id := gen_random_uuid();
          v_desc := left('Completed Gig: ' || v_mission_title, 500);
          INSERT INTO public.character_progression_transactions (
            request_id,
            campaign_id,
            character_id,
            actor_user_id,
            amount_ip,
            transaction_type,
            reward_category,
            description,
            resulting_balance
          ) VALUES (
            v_req_id,
            p_campaign_id,
            v_part.character_id,
            v_uid,
            v_ip_amount,
            'ip_reward',
            'mission_completion',
            v_desc,
            v_new_ip
          );
        END IF;
      END IF;
    END IF;

    UPDATE public.campaign_map_gig_participants
    SET
      payout_awarded_eb = v_reward_eb,
      ip_awarded = v_ip_amount,
      completed_at = timezone('utc'::text, now())
    WHERE id = v_part.participant_id;

    v_results := v_results || jsonb_build_array(
      jsonb_build_object(
        'character_id', v_part.character_id,
        'character_name', v_part.character_name,
        'reward_eb', v_reward_eb,
        'new_cash', v_new_cash,
        'ip_awarded', v_ip_amount,
        'available_ip', v_new_ip
      )
    );
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'poi_id', p_poi_id,
    'mission_title', v_mission_title,
    'reward_eb', v_reward_eb,
    'participant_count', jsonb_array_length(v_results),
    'participants', v_results
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_campaign_map_gig_participants(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_campaign_map_gig_participants(uuid, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.join_campaign_map_gig(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_campaign_map_gig(uuid, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.leave_campaign_map_gig(uuid, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.leave_campaign_map_gig(uuid, uuid, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.complete_campaign_map_gig(uuid, uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_campaign_map_gig(uuid, uuid, jsonb) TO authenticated;
