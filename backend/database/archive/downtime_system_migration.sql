-- ============================================================================
-- CYBERPUNK RED BUDDY: COMPLETE DOWNTIME SYSTEM MIGRATION
-- ============================================================================
-- Safe, incremental, idempotent migration. Preserves all existing tables & data.
-- Run in Supabase Dashboard -> SQL Editor -> New Query.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. AUTHORITATIVE HUSTLE CHART TABLE (Seeded from Cyberpunk Red Hustles Chart.xlsx)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.downtime_hustle_outcomes (
  role_key text NOT NULL,
  workbook_label text NOT NULL,
  roll_number integer NOT NULL CHECK (roll_number BETWEEN 1 AND 6),
  description text NOT NULL,
  rank_1_4 integer NOT NULL CHECK (rank_1_4 >= 0),
  rank_5_7 integer NOT NULL CHECK (rank_5_7 >= 0),
  rank_8_10 integer NOT NULL CHECK (rank_8_10 >= 0),
  PRIMARY KEY (role_key, roll_number)
);

INSERT INTO public.downtime_hustle_outcomes
  (role_key, workbook_label, roll_number, description, rank_1_4, rank_5_7, rank_8_10)
VALUES
  ('rockerboy', 'ROKERBOY', 1, 'Played a small gig.', 200, 300, 600),
  ('rockerboy', 'ROKERBOY', 2, 'No gig or jobs this week.', 0, 100, 300),
  ('rockerboy', 'ROKERBOY', 3, 'Played a gig for a rich Corporate or Local Personality.', 300, 500, 800),
  ('rockerboy', 'ROKERBOY', 4, 'Got some royalties from your most reacent data pool download.', 300, 500, 800),
  ('rockerboy', 'ROKERBOY', 5, 'Openning act for a Big-Name group.', 300, 500, 800),
  ('rockerboy', 'ROKERBOY', 6, 'Personal Apperance netted you a large fee.', 200, 300, 600),
  ('solo', 'SOLO', 1, 'Bodyguard work, low-end client.', 100, 200, 500),
  ('solo', 'SOLO', 2, 'Bodyguard work, high-end client.', 200, 300, 600),
  ('solo', 'SOLO', 3, 'Difficult hit or extraction.', 200, 300, 600),
  ('solo', 'SOLO', 4, 'Hired out as muscle to a Fixer, Corp, or Gang.', 100, 200, 500),
  ('solo', 'SOLO', 5, 'Attracted undue attention, had to lay low.', 0, 100, 300),
  ('solo', 'SOLO', 6, 'Basic enforcer or hitman work for a local Corp.', 100, 200, 500),
  ('netrunner', 'NETRUNNER', 1, 'Cracked a small system and sold the data.', 100, 200, 500),
  ('netrunner', 'NETRUNNER', 2, 'Cracked a major Corporate system and sold the data.', 200, 300, 600),
  ('netrunner', 'NETRUNNER', 3, 'You got sidetracked and didn''t hack anything this week.', 0, 100, 300),
  ('netrunner', 'NETRUNNER', 4, 'Found a valuable data cache in an abandoned system and sold it.', 200, 300, 600),
  ('netrunner', 'NETRUNNER', 5, 'Brought down a major system with ransomware.', 200, 300, 600),
  ('netrunner', 'NETRUNNER', 6, 'Sabotaged or otherwise disabled a major system for a faceless client.', 200, 300, 600),
  ('tech', 'TECH', 1, 'No jobs this week', 0, 100, 300),
  ('tech', 'TECH', 2, 'Rebuilt some tech you scavenged in the Combat Zone.', 100, 200, 500),
  ('tech', 'TECH', 3, 'Helped a client break into some place or installed security systems for a client.', 200, 300, 600),
  ('tech', 'TECH', 4, 'Did some modifications or repairs to some cybertech.', 100, 200, 500),
  ('tech', 'TECH', 5, 'Did some modifications or repairs to some weapons.', 100, 200, 500),
  ('tech', 'TECH', 6, 'Sabotaged or otherwise disabled something for a client.', 100, 200, 500),
  ('medtech', 'MEDTECH', 1, 'Patched up someone after a firefight.', 100, 200, 500),
  ('medtech', 'MEDTECH', 2, 'Sold cyberware from a "failed" medical case.', 200, 300, 600),
  ('medtech', 'MEDTECH', 3, 'Helped Trauma Team on some backup work when they were overloaded.', 100, 200, 500),
  ('medtech', 'MEDTECH', 4, 'Did some minor "free clinic" work for locals. You can''t eat goodwill though.', 0, 100, 300),
  ('medtech', 'MEDTECH', 5, 'Did a major medical procedure for a very well-heeled client.', 200, 300, 600),
  ('medtech', 'MEDTECH', 6, 'Designed and delivered medicines or street drugs to a client.', 100, 200, 500),
  ('media', 'MEDIA', 1, 'Wrote an expose that covered a major topic, made a big sale.', 300, 500, 800),
  ('media', 'MEDIA', 2, 'Wrote a popular "puff piece" that got you some notice and same cash.', 200, 300, 600),
  ('media', 'MEDIA', 3, 'Did some baring ad writing to pay the bills.', 200, 300, 600),
  ('media', 'MEDIA', 4, 'Exposed a big story that got you a few enemies and some cash.', 200, 300, 600),
  ('media', 'MEDIA', 5, 'No good stories or leads this week.', 0, 100, 300),
  ('media', 'MEDIA', 6, 'Wrote an expose that blew the lid off a major topic.', 300, 500, 800),
  ('lawman', 'LAWMAN', 1, 'Made a few minor busts, business as usual.', 100, 200, 500),
  ('lawman', 'LAWMAN', 2, 'Got a reward from a grateful citizen. Or was it a bribe?', 200, 300, 600),
  ('lawman', 'LAWMAN', 3, 'Bust went bad, and it came out of your salary.', 0, 100, 300),
  ('lawman', 'LAWMAN', 4, 'Nothing much happened this week. Collected a paycheck and that was it.', 100, 200, 500),
  ('lawman', 'LAWMAN', 5, 'Pulled off a major drug or smuggling bust and gained a bonus from the boss.', 200, 300, 600),
  ('lawman', 'LAWMAN', 6, 'Took down a big gang and got some of a "civil seizure" bonus.', 200, 300, 600),
  ('exec', 'EXEC', 1, 'Landed a moderate success on a project, earned a reward bonus.', 300, 500, 800),
  ('exec', 'EXEC', 2, 'Nothing much happened, and Corporate was unimpressed. Lost a bonus.', 0, 100, 300),
  ('exec', 'EXEC', 3, 'Collected a paycheck and that was it', 200, 300, 600),
  ('exec', 'EXEC', 4, 'Got some dirt on a rival and used it to score a bonus.', 300, 500, 800),
  ('exec', 'EXEC', 5, 'Pulled off a major project success and gained a bonus from the Head Office.', 300, 500, 800),
  ('exec', 'EXEC', 6, 'Took out a legitimate target that was threatening a job and took their funding.', 200, 300, 600),
  ('fixer', 'FIXER', 1, 'Got a Media some information for a good bribe.', 200, 300, 600),
  ('fixer', 'FIXER', 2, 'Got a Rocker a good Gig for your 12% fee.', 200, 300, 600),
  ('fixer', 'FIXER', 3, 'Helped a client locate a desirable item they needed and got a cut.', 200, 300, 600),
  ('fixer', 'FIXER', 4, 'Deal went south; you''re keeping your head down till it blows over.', 0, 100, 300),
  ('fixer', 'FIXER', 5, 'Got a Solo or Netrunner a profitable "job" and took your agency fee.', 200, 300, 600),
  ('fixer', 'FIXER', 6, 'Brought in a rare, illegal, or very hard to get item for a client.', 300, 500, 800),
  ('nomad', 'NOMAD', 1, 'Made a legit shipment.', 100, 200, 500),
  ('nomad', 'NOMAD', 2, 'Protected a shipment.', 100, 200, 500),
  ('nomad', 'NOMAD', 3, 'Smuggled some contraband.', 100, 200, 500),
  ('nomad', 'NOMAD', 4, 'Smuggled a huge shipment', 200, 300, 600),
  ('nomad', 'NOMAD', 5, 'Delivered a client safely to a destination.', 100, 200, 500),
  ('nomad', 'NOMAD', 6, 'Couldn''t find work this week legit or otherwise', 0, 100, 300)
ON CONFLICT (role_key, roll_number) DO UPDATE
SET
  workbook_label = EXCLUDED.workbook_label,
  description = EXCLUDED.description,
  rank_1_4 = EXCLUDED.rank_1_4,
  rank_5_7 = EXCLUDED.rank_5_7,
  rank_8_10 = EXCLUDED.rank_8_10;

-- ----------------------------------------------------------------------------
-- 2. CHARACTER DOWNTIME STATES (Per eligible PC, independent of player account)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.character_downtime_states (
  character_id uuid PRIMARY KEY REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'locked' CHECK (status IN ('locked', 'available', 'cybernetics_install')),
  cycle_number integer NOT NULL DEFAULT 0 CHECK (cycle_number >= 0),
  last_activity_type text,
  last_activity_summary text,
  last_completed_at timestamptz,
  last_unlocked_at timestamptz,
  last_unlocked_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  install_changes_count integer NOT NULL DEFAULT 0 CHECK (install_changes_count >= 0),
  install_started_at timestamptz,
  install_notes jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_downtime_states_campaign
  ON public.character_downtime_states (campaign_id, status);

-- ----------------------------------------------------------------------------
-- 3. TECH (MAKER) & MEDTECH (MEDICINE) ROLE ABILITY SUBMISSIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.downtime_role_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  role_name text NOT NULL CHECK (role_name IN ('Tech', 'Medtech')),
  ability_name text NOT NULL CHECK (ability_name IN ('Maker', 'Medicine')),
  role_rank integer NOT NULL CHECK (role_rank BETWEEN 1 AND 10),
  cycle_number integer NOT NULL DEFAULT 0,
  work_description text NOT NULL,
  additional_notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'changes_requested')),
  gm_response text NOT NULL DEFAULT '',
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  revision_history jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_downtime_submissions_campaign_status
  ON public.downtime_role_submissions (campaign_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_downtime_submissions_char
  ON public.downtime_role_submissions (character_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. IMMUTABLE DOWNTIME ACTIVITY HISTORY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.downtime_activity_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  cycle_number integer NOT NULL DEFAULT 0,
  activity_type text NOT NULL CHECK (
    activity_type IN (
      'hustle',
      'maker',
      'medicine',
      'fixer_marketplace',
      'fixer_haggle_gig',
      'cybernetics_install',
      'therapy'
    )
  ),
  role_snapshot text NOT NULL DEFAULT '',
  rank_snapshot integer NOT NULL DEFAULT 1,
  result_summary text NOT NULL,
  eb_delta integer NOT NULL DEFAULT 0,
  humanity_delta integer NOT NULL DEFAULT 0,
  submission_id uuid REFERENCES public.downtime_role_submissions(id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  completed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_downtime_history_campaign_time
  ON public.downtime_activity_history (campaign_id, completed_at DESC);

CREATE INDEX IF NOT EXISTS idx_downtime_history_char_time
  ON public.downtime_activity_history (character_id, completed_at DESC);

-- ----------------------------------------------------------------------------
-- 5. PERSISTENT GM DOWNTIME NOTIFICATIONS (GM-only visibility & dismissal)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gm_downtime_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  character_name text NOT NULL,
  activity_type text NOT NULL,
  message text NOT NULL,
  history_id uuid REFERENCES public.downtime_activity_history(id) ON DELETE SET NULL,
  submission_id uuid REFERENCES public.downtime_role_submissions(id) ON DELETE SET NULL,
  is_dismissed boolean NOT NULL DEFAULT false,
  dismissed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  dismissed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gm_downtime_notifications_active
  ON public.gm_downtime_notifications (campaign_id, is_dismissed, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. FIXER DEFERRED PAYMENTS (Rank 7-8: 50% upfront, 50% auto-settled after 4 cycles)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fixer_deferred_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  item_id uuid REFERENCES public.campaign_marketplace_items(id) ON DELETE SET NULL,
  item_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  total_amount integer NOT NULL CHECK (total_amount >= 0),
  paid_upfront integer NOT NULL CHECK (paid_upfront >= 0),
  remaining_amount integer NOT NULL CHECK (remaining_amount >= 0),
  purchased_at_cycle integer NOT NULL CHECK (purchased_at_cycle >= 0),
  due_at_cycle integer NOT NULL CHECK (due_at_cycle >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  settled_at timestamptz,
  settled_cycle integer,
  history_id uuid REFERENCES public.downtime_activity_history(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fixer_deferred_pending
  ON public.fixer_deferred_payments (campaign_id, character_id, status, due_at_cycle);

-- ----------------------------------------------------------------------------
-- 7. FIXER SUPER LUXURY RESTRICTION (Rank 5-6 & Rank 10: 1x per 4 cycles per PC)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fixer_super_luxury_locks (
  character_id uuid PRIMARY KEY REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  last_purchase_cycle integer NOT NULL CHECK (last_purchase_cycle >= 0),
  unlocked_at_cycle integer NOT NULL CHECK (unlocked_at_cycle >= 0),
  item_name text NOT NULL,
  purchased_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 8. FIXER FUTURE MISSIONS GIG PAYOUT BONUSES (Rank 5-6 +20% / Rank 10 +50%)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fixer_gig_bonuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  fixer_rank integer NOT NULL CHECK (fixer_rank BETWEEN 1 AND 10),
  bonus_type text NOT NULL CHECK (bonus_type IN ('gig_20', 'dangerous_gig_50')),
  bonus_percent integer NOT NULL CHECK (bonus_percent IN (20, 50)),
  haggle_roll integer NOT NULL,
  haggle_total integer NOT NULL,
  target_dv integer NOT NULL,
  status text NOT NULL DEFAULT 'ready' CHECK (status IN ('ready', 'applied', 'expired')),
  cycle_number integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  applied_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_fixer_gig_bonuses_char
  ON public.fixer_gig_bonuses (campaign_id, character_id, status, created_at DESC);

-- ============================================================================
-- UPDATED_AT TRIGGER HELPER
-- ============================================================================
CREATE OR REPLACE FUNCTION public._touch_downtime_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_downtime_states ON public.character_downtime_states;
CREATE TRIGGER trg_touch_downtime_states
  BEFORE UPDATE ON public.character_downtime_states
  FOR EACH ROW EXECUTE FUNCTION public._touch_downtime_updated_at();

DROP TRIGGER IF EXISTS trg_touch_downtime_submissions ON public.downtime_role_submissions;
CREATE TRIGGER trg_touch_downtime_submissions
  BEFORE UPDATE ON public.downtime_role_submissions
  FOR EACH ROW EXECUTE FUNCTION public._touch_downtime_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES (Reads scoped by campaign role/ownership;
-- all mutations executed only via validated SECURITY DEFINER RPCs)
-- ============================================================================
ALTER TABLE public.downtime_hustle_outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_downtime_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.downtime_role_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.downtime_activity_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gm_downtime_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fixer_deferred_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fixer_super_luxury_locks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fixer_gig_bonuses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "hustle_outcomes_select_auth" ON public.downtime_hustle_outcomes;
CREATE POLICY "hustle_outcomes_select_auth"
  ON public.downtime_hustle_outcomes FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "downtime_states_select_member" ON public.character_downtime_states;
CREATE POLICY "downtime_states_select_member"
  ON public.character_downtime_states FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = character_downtime_states.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR EXISTS (
            SELECT 1 FROM public.campaign_characters cc
            WHERE cc.id = character_downtime_states.character_id
              AND cc.owner_user_id = auth.uid()
          )
        )
    )
  );

DROP POLICY IF EXISTS "downtime_submissions_select_scope" ON public.downtime_role_submissions;
CREATE POLICY "downtime_submissions_select_scope"
  ON public.downtime_role_submissions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = downtime_role_submissions.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR downtime_role_submissions.owner_user_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.campaign_characters cc
            WHERE cc.id = downtime_role_submissions.character_id
              AND cc.owner_user_id = auth.uid()
          )
        )
    )
  );

DROP POLICY IF EXISTS "downtime_history_select_scope" ON public.downtime_activity_history;
CREATE POLICY "downtime_history_select_scope"
  ON public.downtime_activity_history FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = downtime_activity_history.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR EXISTS (
            SELECT 1 FROM public.campaign_characters cc
            WHERE cc.id = downtime_activity_history.character_id
              AND cc.owner_user_id = auth.uid()
          )
        )
    )
  );

DROP POLICY IF EXISTS "gm_downtime_notifications_gm_only" ON public.gm_downtime_notifications;
CREATE POLICY "gm_downtime_notifications_gm_only"
  ON public.gm_downtime_notifications FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = gm_downtime_notifications.campaign_id
        AND cm.user_id = auth.uid()
        AND lower(trim(cm.role)) = 'gm'
    )
  );

DROP POLICY IF EXISTS "fixer_deferred_select_scope" ON public.fixer_deferred_payments;
CREATE POLICY "fixer_deferred_select_scope"
  ON public.fixer_deferred_payments FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = fixer_deferred_payments.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR EXISTS (
            SELECT 1 FROM public.campaign_characters cc
            WHERE cc.id = fixer_deferred_payments.character_id
              AND cc.owner_user_id = auth.uid()
          )
        )
    )
  );

DROP POLICY IF EXISTS "fixer_super_lux_select_scope" ON public.fixer_super_luxury_locks;
CREATE POLICY "fixer_super_lux_select_scope"
  ON public.fixer_super_luxury_locks FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = fixer_super_luxury_locks.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR EXISTS (
            SELECT 1 FROM public.campaign_characters cc
            WHERE cc.id = fixer_super_luxury_locks.character_id
              AND cc.owner_user_id = auth.uid()
          )
        )
    )
  );

DROP POLICY IF EXISTS "fixer_gig_bonuses_select_scope" ON public.fixer_gig_bonuses;
CREATE POLICY "fixer_gig_bonuses_select_scope"
  ON public.fixer_gig_bonuses FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = fixer_gig_bonuses.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR EXISTS (
            SELECT 1 FROM public.campaign_characters cc
            WHERE cc.id = fixer_gig_bonuses.character_id
              AND cc.owner_user_id = auth.uid()
          )
        )
    )
  );

-- ============================================================================
-- INTERNAL HELPERS
-- ============================================================================
DROP FUNCTION IF EXISTS public._authorize_downtime_character(uuid, uuid, boolean);
CREATE OR REPLACE FUNCTION public._authorize_downtime_character(
  p_campaign_id uuid,
  p_character_id uuid,
  p_require_active boolean DEFAULT true
)
RETURNS TABLE (
  is_gm boolean,
  owner_user_id uuid,
  character_name text,
  character_data jsonb,
  dt_status text,
  dt_cycle integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_is_gm boolean := false;
  v_char public.campaign_characters%ROWTYPE;
  v_char_type text;
  v_active_id uuid;
  v_dt public.character_downtime_states%ROWTYPE;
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

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character not found in this campaign.';
  END IF;

  v_char_type := lower(trim(COALESCE(v_char.character_type, 'pc')));
  IF v_char_type <> 'pc' THEN
    RAISE EXCEPTION 'NPCs cannot use Downtime. Convert this NPC to a Player Character first.';
  END IF;

  IF NOT v_is_gm THEN
    IF v_char.owner_user_id IS DISTINCT FROM v_uid THEN
      RAISE EXCEPTION 'You can only perform downtime activities with your own Player Character.';
    END IF;
  END IF;

  IF p_require_active THEN
    SELECT ac.character_id INTO v_active_id
    FROM public.campaign_member_active_characters ac
    WHERE ac.campaign_id = p_campaign_id
      AND ac.user_id = v_uid;

    IF v_active_id IS NULL OR v_active_id <> p_character_id THEN
      RAISE EXCEPTION 'Select this Player Character as your Active Character before performing Downtime.';
    END IF;
  END IF;

  -- Ensure a state row exists for this eligible PC (starts locked until GM unlocks)
  INSERT INTO public.character_downtime_states (character_id, campaign_id, status, cycle_number)
  VALUES (p_character_id, p_campaign_id, 'locked', 0)
  ON CONFLICT (character_id) DO NOTHING;

  SELECT * INTO v_dt
  FROM public.character_downtime_states
  WHERE character_id = p_character_id
  FOR UPDATE;

  RETURN QUERY SELECT v_is_gm, v_char.owner_user_id, v_char.character_name, v_char.character_data, v_dt.status, v_dt.cycle_number;
END;
$$;

DROP FUNCTION IF EXISTS public._extract_character_role_and_rank(jsonb);
CREATE OR REPLACE FUNCTION public._extract_character_role_and_rank(p_data jsonb)
RETURNS TABLE (
  role_label text,
  role_key text,
  role_rank integer
)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_raw_role text := trim(COALESCE(p_data->'profile'->>'role', 'Solo'));
  v_lower text := lower(v_raw_role);
  v_norm_key text;
  v_rank_txt text := NULLIF(trim(COALESCE(p_data->'profile'->>'roleAbilityRank', '')), '');
  v_rank integer := 4;
BEGIN
  v_norm_key := CASE
    WHEN v_lower IN ('rokerboy', 'rockerboy') THEN 'rockerboy'
    WHEN v_lower = 'solo' THEN 'solo'
    WHEN v_lower = 'netrunner' THEN 'netrunner'
    WHEN v_lower IN ('tech', 'techie') THEN 'tech'
    WHEN v_lower IN ('medtech', 'medtechie') THEN 'medtech'
    WHEN v_lower = 'media' THEN 'media'
    WHEN v_lower = 'lawman' THEN 'lawman'
    WHEN v_lower = 'exec' THEN 'exec'
    WHEN v_lower = 'fixer' THEN 'fixer'
    WHEN v_lower = 'nomad' THEN 'nomad'
    ELSE v_lower
  END;

  IF v_rank_txt IS NOT NULL AND v_rank_txt ~ '^-?[0-9]+$' THEN
    v_rank := LEAST(10, GREATEST(1, v_rank_txt::integer));
  END IF;

  RETURN QUERY SELECT v_raw_role, v_norm_key, v_rank;
END;
$$;

DROP FUNCTION IF EXISTS public._derive_price_tier(numeric, text);
CREATE OR REPLACE FUNCTION public._derive_price_tier(p_price numeric, p_rarity text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_norm text := lower(trim(COALESCE(p_rarity, '')));
  v_price numeric := GREATEST(0, COALESCE(p_price, 0));
BEGIN
  IF v_norm = 'cheap' THEN RETURN 'cheap'; END IF;
  IF v_norm = 'everyday' THEN RETURN 'everyday'; END IF;
  IF v_norm = 'expensive' THEN RETURN 'expensive'; END IF;
  IF v_norm IN ('very expensive', 'very_expensive') THEN RETURN 'very_expensive'; END IF;
  IF v_norm = 'luxury' THEN RETURN 'luxury'; END IF;
  IF v_norm IN ('super luxury', 'super_luxury') THEN RETURN 'super_luxury'; END IF;

  IF v_price <= 10 THEN RETURN 'cheap'; END IF;
  IF v_price <= 100 THEN RETURN 'everyday'; END IF;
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
    WHEN 'expensive' THEN 15
    WHEN 'very_expensive' THEN 17
    WHEN 'luxury' THEN 21
    WHEN 'super_luxury' THEN 24
    ELSE 15
  END;
$$;

DROP FUNCTION IF EXISTS public._is_fixer_rank_eligible_for_tier(integer, text);
CREATE OR REPLACE FUNCTION public._is_fixer_rank_eligible_for_tier(p_rank integer, p_tier text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_rank <= 2 THEN p_tier IN ('cheap', 'everyday')
    WHEN p_rank <= 4 THEN p_tier IN ('cheap', 'everyday', 'expensive')
    WHEN p_rank <= 6 THEN p_tier IN ('cheap', 'everyday', 'expensive', 'super_luxury')
    WHEN p_rank <= 8 THEN p_tier IN ('cheap', 'everyday', 'expensive', 'very_expensive')
    WHEN p_rank = 9 THEN p_tier IN ('cheap', 'everyday', 'expensive', 'very_expensive', 'luxury')
    ELSE p_tier IN ('cheap', 'everyday', 'expensive', 'very_expensive', 'luxury', 'super_luxury')
  END;
$$;

DROP FUNCTION IF EXISTS public._extract_fixer_trading_modifier(jsonb, integer);
CREATE OR REPLACE FUNCTION public._extract_fixer_trading_modifier(p_data jsonb, p_fixer_rank integer)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_cool_txt text := NULLIF(trim(COALESCE(p_data->'stats'->>'COOL', '')), '');
  v_cool integer := 0;
  v_trading integer := 0;
  v_elem jsonb;
  v_lvl_txt text;
BEGIN
  IF v_cool_txt IS NOT NULL AND v_cool_txt ~ '^-?[0-9]+$' THEN
    v_cool := GREATEST(0, v_cool_txt::integer);
  END IF;

  IF jsonb_typeof(p_data->'skills') = 'array' THEN
    FOR v_elem IN SELECT value FROM jsonb_array_elements(p_data->'skills') LOOP
      IF lower(trim(COALESCE(v_elem->>'id', ''))) = 'trading'
         OR lower(trim(COALESCE(v_elem->>'name', ''))) = 'trading' THEN
        v_lvl_txt := NULLIF(trim(COALESCE(v_elem->>'level', '')), '');
        IF v_lvl_txt IS NOT NULL AND v_lvl_txt ~ '^-?[0-9]+$' THEN
          v_trading := GREATEST(0, v_lvl_txt::integer);
        END IF;
        EXIT;
      END IF;
    END LOOP;
  END IF;

  RETURN v_cool + v_trading + GREATEST(0, p_fixer_rank);
END;
$$;

-- ============================================================================
-- RPC 1: HUSTLE (Atomic 1d6 roll, Excel chart lookup, EB credit, history, GM notif, lock)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.perform_downtime_hustle(
  p_campaign_id uuid,
  p_character_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth record;
  v_rr record;
  v_outcome public.downtime_hustle_outcomes%ROWTYPE;
  v_roll integer;
  v_rank_band text;
  v_payout integer := 0;
  v_cash integer := 0;
  v_new_cash integer := 0;
  v_history_id uuid;
  v_summary text;
BEGIN
  SELECT * INTO v_auth FROM public._authorize_downtime_character(p_campaign_id, p_character_id, true);

  IF v_auth.dt_status <> 'available' THEN
    RAISE EXCEPTION 'Downtime is currently % for this character.', v_auth.dt_status;
  END IF;

  SELECT * INTO v_rr FROM public._extract_character_role_and_rank(v_auth.character_data);

  -- Server-authoritative 1d6 roll (1..6)
  v_roll := floor(random() * 6)::integer + 1;

  SELECT * INTO v_outcome
  FROM public.downtime_hustle_outcomes ho
  WHERE ho.role_key = v_rr.role_key
    AND ho.roll_number = v_roll;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No Hustle table found for role "%".', v_rr.role_label;
  END IF;

  IF v_rr.role_rank <= 4 THEN
    v_rank_band := '1-4';
    v_payout := v_outcome.rank_1_4;
  ELSIF v_rr.role_rank <= 7 THEN
    v_rank_band := '5-7';
    v_payout := v_outcome.rank_5_7;
  ELSE
    v_rank_band := '8-10';
    v_payout := v_outcome.rank_8_10;
  END IF;

  v_cash := GREATEST(0, COALESCE((v_auth.character_data->'inventory'->>'cash')::integer, 0));
  v_new_cash := v_cash + v_payout;
  PERFORM public._set_character_cash(p_character_id, v_new_cash);

  v_summary := format(
    'Hustle (%s Rank %s, 1d6 = %s): %s (+%s eb)',
    v_outcome.workbook_label, v_rr.role_rank, v_roll, v_outcome.description, v_payout
  );

  INSERT INTO public.downtime_activity_history (
    campaign_id, character_id, actor_user_id, cycle_number,
    activity_type, role_snapshot, rank_snapshot, result_summary,
    eb_delta, humanity_delta, metadata
  ) VALUES (
    p_campaign_id, p_character_id, auth.uid(), v_auth.dt_cycle,
    'hustle', v_rr.role_label, v_rr.role_rank, v_summary,
    v_payout, 0,
    jsonb_build_object(
      'workbook_label', v_outcome.workbook_label,
      'dice_formula', '1d6',
      'roll', v_roll,
      'rank_band', v_rank_band,
      'description', v_outcome.description,
      'payout_eb', v_payout,
      'previous_cash', v_cash,
      'new_cash', v_new_cash
    )
  )
  RETURNING id INTO v_history_id;

  INSERT INTO public.gm_downtime_notifications (
    campaign_id, character_id, character_name, activity_type, message, history_id
  ) VALUES (
    p_campaign_id, p_character_id, v_auth.character_name, 'hustle',
    format('%s completed Hustle: rolled %s (%s) — earned %s eb.', v_auth.character_name, v_roll, v_outcome.description, v_payout),
    v_history_id
  );

  UPDATE public.character_downtime_states
  SET
    status = 'locked',
    last_activity_type = 'hustle',
    last_activity_summary = v_summary,
    last_completed_at = now()
  WHERE character_id = p_character_id;

  RETURN jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'character_name', v_auth.character_name,
    'role_snapshot', v_rr.role_label,
    'rank_snapshot', v_rr.role_rank,
    'rank_band', v_rank_band,
    'dice_formula', '1d6',
    'roll', v_roll,
    'outcome_description', v_outcome.description,
    'payout_eb', v_payout,
    'previous_cash', v_cash,
    'new_cash', v_new_cash,
    'history_id', v_history_id
  );
END;
$$;

-- ============================================================================
-- RPC 2A: TECH (MAKER) & MEDTECH (MEDICINE) SUBMISSION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.submit_downtime_role_ability(
  p_campaign_id uuid,
  p_character_id uuid,
  p_work_description text,
  p_additional_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth record;
  v_rr record;
  v_role_name text;
  v_ability_name text;
  v_act_type text;
  v_clean_work text := trim(COALESCE(p_work_description, ''));
  v_clean_notes text := trim(COALESCE(p_additional_notes, ''));
  v_submission_id uuid;
  v_history_id uuid;
  v_rev jsonb;
  v_summary text;
BEGIN
  IF length(v_clean_work) < 3 THEN
    RAISE EXCEPTION 'Please provide a clear description of the work to perform.';
  END IF;

  SELECT * INTO v_auth FROM public._authorize_downtime_character(p_campaign_id, p_character_id, true);
  IF v_auth.dt_status <> 'available' THEN
    RAISE EXCEPTION 'Downtime is currently % for this character.', v_auth.dt_status;
  END IF;

  SELECT * INTO v_rr FROM public._extract_character_role_and_rank(v_auth.character_data);
  IF v_rr.role_key = 'tech' THEN
    v_role_name := 'Tech';
    v_ability_name := 'Maker';
    v_act_type := 'maker';
  ELSIF v_rr.role_key = 'medtech' THEN
    v_role_name := 'Medtech';
    v_ability_name := 'Medicine';
    v_act_type := 'medicine';
  ELSE
    RAISE EXCEPTION 'Only Tech (Maker) and Medtech (Medicine) characters can submit Role Ability work requests.';
  END IF;

  v_rev := jsonb_build_array(
    jsonb_build_object(
      'at', now()::text,
      'actor', 'player',
      'action', 'submitted',
      'workDescription', v_clean_work,
      'additionalNotes', v_clean_notes
    )
  );

  INSERT INTO public.downtime_role_submissions (
    campaign_id, character_id, owner_user_id, role_name, ability_name,
    role_rank, cycle_number, work_description, additional_notes, status, revision_history
  ) VALUES (
    p_campaign_id, p_character_id, v_auth.owner_user_id, v_role_name, v_ability_name,
    v_rr.role_rank, v_auth.dt_cycle, v_clean_work, v_clean_notes, 'pending', v_rev
  )
  RETURNING id INTO v_submission_id;

  v_summary := format('%s (%s Rank %s) request submitted: %s', v_ability_name, v_role_name, v_rr.role_rank, left(v_clean_work, 140));

  INSERT INTO public.downtime_activity_history (
    campaign_id, character_id, actor_user_id, cycle_number,
    activity_type, role_snapshot, rank_snapshot, result_summary,
    submission_id, metadata
  ) VALUES (
    p_campaign_id, p_character_id, auth.uid(), v_auth.dt_cycle,
    v_act_type, v_role_name, v_rr.role_rank, v_summary,
    v_submission_id,
    jsonb_build_object(
      'ability_name', v_ability_name,
      'work_description', v_clean_work,
      'additional_notes', v_clean_notes,
      'status', 'pending'
    )
  )
  RETURNING id INTO v_history_id;

  INSERT INTO public.gm_downtime_notifications (
    campaign_id, character_id, character_name, activity_type, message, history_id, submission_id
  ) VALUES (
    p_campaign_id, p_character_id, v_auth.character_name, v_act_type,
    format('%s submitted a %s (Rank %s) request for GM review.', v_auth.character_name, v_ability_name, v_rr.role_rank),
    v_history_id, v_submission_id
  );

  UPDATE public.character_downtime_states
  SET
    status = 'locked',
    last_activity_type = v_act_type,
    last_activity_summary = v_summary,
    last_completed_at = now()
  WHERE character_id = p_character_id;

  RETURN jsonb_build_object(
    'success', true,
    'submission_id', v_submission_id,
    'history_id', v_history_id
  );
END;
$$;

-- ============================================================================
-- RPC 2B: REVISE SUBMISSION WHEN GM REQUESTED CHANGES (NO EXTRA DOWNTIME)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.revise_downtime_role_submission(
  p_campaign_id uuid,
  p_submission_id uuid,
  p_work_description text,
  p_additional_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_sub public.downtime_role_submissions%ROWTYPE;
  v_auth record;
  v_clean_work text := trim(COALESCE(p_work_description, ''));
  v_clean_notes text := trim(COALESCE(p_additional_notes, ''));
  v_new_rev jsonb;
  v_act_type text;
  v_history_id uuid;
BEGIN
  IF length(v_clean_work) < 3 THEN
    RAISE EXCEPTION 'Revised work description is required.';
  END IF;

  SELECT * INTO v_sub
  FROM public.downtime_role_submissions s
  WHERE s.id = p_submission_id
    AND s.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Submission not found.';
  END IF;

  SELECT * INTO v_auth FROM public._authorize_downtime_character(p_campaign_id, v_sub.character_id, false);

  IF v_sub.status <> 'changes_requested' THEN
    RAISE EXCEPTION 'Only submissions marked "Changes Requested" can be revised.';
  END IF;

  v_new_rev := COALESCE(v_sub.revision_history, '[]'::jsonb) || jsonb_build_array(
    jsonb_build_object(
      'at', now()::text,
      'actor', 'player',
      'action', 'revised',
      'workDescription', v_clean_work,
      'additionalNotes', v_clean_notes
    )
  );

  UPDATE public.downtime_role_submissions
  SET
    work_description = v_clean_work,
    additional_notes = v_clean_notes,
    status = 'pending',
    revision_history = v_new_rev
  WHERE id = v_sub.id;

  v_act_type := CASE WHEN v_sub.ability_name = 'Maker' THEN 'maker' ELSE 'medicine' END;

  INSERT INTO public.downtime_activity_history (
    campaign_id, character_id, actor_user_id, cycle_number,
    activity_type, role_snapshot, rank_snapshot, result_summary,
    submission_id, metadata
  ) VALUES (
    p_campaign_id, v_sub.character_id, auth.uid(), v_sub.cycle_number,
    v_act_type, v_sub.role_name, v_sub.role_rank,
    format('%s revision submitted (no downtime consumed): %s', v_sub.ability_name, left(v_clean_work, 140)),
    v_sub.id,
    jsonb_build_object('action', 'revised', 'work_description', v_clean_work, 'additional_notes', v_clean_notes)
  )
  RETURNING id INTO v_history_id;

  INSERT INTO public.gm_downtime_notifications (
    campaign_id, character_id, character_name, activity_type, message, history_id, submission_id
  ) VALUES (
    p_campaign_id, v_sub.character_id, v_auth.character_name, v_act_type,
    format('%s revised their %s request following your feedback.', v_auth.character_name, v_sub.ability_name),
    v_history_id, v_sub.id
  );

  RETURN jsonb_build_object('success', true, 'submission_id', v_sub.id);
END;
$$;

-- ============================================================================
-- RPC 2C: GM REVIEW MAKER / MEDICINE SUBMISSION (GM-ONLY)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.gm_review_downtime_submission(
  p_campaign_id uuid,
  p_submission_id uuid,
  p_decision text,
  p_gm_response text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_sub public.downtime_role_submissions%ROWTYPE;
  v_clean_decision text := lower(trim(COALESCE(p_decision, '')));
  v_clean_resp text := trim(COALESCE(p_gm_response, ''));
  v_rev jsonb;
  v_act_type text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;

  SELECT cm.role INTO v_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id AND cm.user_id = v_uid;

  IF lower(trim(COALESCE(v_role, ''))) <> 'gm' THEN
    RAISE EXCEPTION 'Only the campaign GM can review Maker or Medicine submissions.';
  END IF;

  IF v_clean_decision NOT IN ('approved', 'rejected', 'changes_requested') THEN
    RAISE EXCEPTION 'Invalid GM review decision: %', p_decision;
  END IF;

  SELECT * INTO v_sub
  FROM public.downtime_role_submissions s
  WHERE s.id = p_submission_id AND s.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Submission not found.';
  END IF;

  v_rev := COALESCE(v_sub.revision_history, '[]'::jsonb) || jsonb_build_array(
    jsonb_build_object(
      'at', now()::text,
      'actor', 'gm',
      'action', v_clean_decision,
      'gmResponse', v_clean_resp
    )
  );

  UPDATE public.downtime_role_submissions
  SET
    status = v_clean_decision,
    gm_response = v_clean_resp,
    reviewed_by = v_uid,
    reviewed_at = now(),
    revision_history = v_rev
  WHERE id = v_sub.id;

  v_act_type := CASE WHEN v_sub.ability_name = 'Maker' THEN 'maker' ELSE 'medicine' END;

  INSERT INTO public.downtime_activity_history (
    campaign_id, character_id, actor_user_id, cycle_number,
    activity_type, role_snapshot, rank_snapshot, result_summary,
    submission_id, metadata
  ) VALUES (
    p_campaign_id, v_sub.character_id, v_uid, v_sub.cycle_number,
    v_act_type, v_sub.role_name, v_sub.role_rank,
    format('GM marked %s submission as %s%s',
      v_sub.ability_name,
      upper(replace(v_clean_decision, '_', ' ')),
      CASE WHEN v_clean_resp <> '' THEN ': ' || left(v_clean_resp, 120) ELSE '' END
    ),
    v_sub.id,
    jsonb_build_object('gm_decision', v_clean_decision, 'gm_response', v_clean_resp)
  );

  RETURN jsonb_build_object('success', true, 'submission_id', v_sub.id, 'status', v_clean_decision);
END;
$$;

-- ============================================================================
-- RPC 3A: FIXER SOURCING MARKETPLACE TRANSACTIONAL CHECKOUT
-- ============================================================================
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
  v_item public.campaign_marketplace_items%ROWTYPE;
  v_tier text;
  v_free_qty integer;
  v_billable_qty integer;
  v_line_base integer;
  v_line_after_free integer;
  v_line_final integer;
  v_line_upfront integer;
  v_line_deferred integer;
  v_discount_rate numeric := 0;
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
  v_super_lux_count integer := 0;
  v_super_lux_name text := '';
  v_lux_lock public.fixer_super_luxury_locks%ROWTYPE;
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

  -- Create temporary staging table inside transaction for validated cart lines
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

    IF v_tier = 'super_luxury' THEN
      v_super_lux_count := v_super_lux_count + v_qty;
      v_super_lux_name := v_item.item_name;
    END IF;

    v_line_base := GREATEST(0, COALESCE(v_item.price, 0)) * v_qty;
    v_free_qty := CASE WHEN v_rr.role_rank BETWEEN 3 AND 4 AND v_qty >= 5 THEN 1 ELSE 0 END;
    v_billable_qty := GREATEST(0, v_qty - v_free_qty);
    v_line_after_free := GREATEST(0, COALESCE(v_item.price, 0)) * v_billable_qty;

    -- Rank 1-2 (-10%) / Rank 9 (-20%) Haggle discount via 1d10 + COOL + Trading + Rank >= Tier DV
    v_discount_rate := 0;
    IF p_use_haggle AND ((v_rr.role_rank BETWEEN 1 AND 2) OR v_rr.role_rank = 9) THEN
      v_haggle_roll := floor(random() * 10)::integer + 1;
      v_haggle_total := v_haggle_roll + v_haggle_mod;
      v_haggle_dv := public._tier_haggle_dv(v_tier);
      v_haggle_ok := v_haggle_total >= v_haggle_dv;
      IF v_haggle_ok THEN
        v_discount_rate := CASE WHEN v_rr.role_rank = 9 THEN 0.20 ELSE 0.10 END;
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

    v_line_final := ROUND(v_line_after_free * (1.0 - v_discount_rate))::integer;

    IF p_use_deferred AND (v_rr.role_rank BETWEEN 7 AND 8) AND v_tier IN ('luxury', 'super_luxury') THEN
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
      v_item.id, v_item.item_name, v_qty, GREATEST(0, v_item.price), v_tier, v_line_final, v_line_upfront, v_line_deferred
    );

    -- Grant item to appropriate existing storage (Weapons / Cybernetics / Gear)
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
      FOR v_idx IN 1..v_qty LOOP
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
      FOR v_idx IN 1..v_qty LOOP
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
          'qty', v_qty,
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
        'deferred', v_line_deferred > 0
      ),
      v_qty, GREATEST(0, v_item.price), v_line_final
    );

    v_purchased_summary := v_purchased_summary || CASE WHEN v_purchased_summary = '' THEN '' ELSE ', ' END || format('%sx %s', v_qty, v_item.item_name);
  END LOOP;

  -- Enforce Super Luxury restriction: max 1 Super Luxury purchase per 4 downtime cycles (Rank 5-6 and Rank 10)
  IF v_super_lux_count > 0 AND (v_rr.role_rank IN (5, 6, 10)) THEN
    SELECT * INTO v_lux_lock
    FROM public.fixer_super_luxury_locks fl
    WHERE fl.character_id = p_character_id
    FOR UPDATE;

    IF FOUND AND v_auth.dt_cycle < v_lux_lock.unlocked_at_cycle THEN
      RAISE EXCEPTION 'Super Luxury monthly limit active: wait % more downtime cycle(s) (unlocks at cycle %).',
        (v_lux_lock.unlocked_at_cycle - v_auth.dt_cycle), v_lux_lock.unlocked_at_cycle;
    END IF;

    IF v_super_lux_count > 1 THEN
      RAISE EXCEPTION 'Only 1 Super Luxury item can be purchased per monthly allowance (once every 4 downtime cycles).';
    END IF;

    INSERT INTO public.fixer_super_luxury_locks (
      character_id, campaign_id, last_purchase_cycle, unlocked_at_cycle, item_name
    ) VALUES (
      p_character_id, p_campaign_id, v_auth.dt_cycle, v_auth.dt_cycle + 4, v_super_lux_name
    )
    ON CONFLICT (character_id) DO UPDATE
    SET
      last_purchase_cycle = EXCLUDED.last_purchase_cycle,
      unlocked_at_cycle = EXCLUDED.unlocked_at_cycle,
      item_name = EXCLUDED.item_name,
      purchased_at = now();
  END IF;

  -- Validate authoritative cash upfront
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
-- RPC 3B: FIXER GIG PAYOUT HAGGLE BONUS (Rank 5-6 +20% / Rank 10 +50%)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.perform_fixer_gig_haggle(
  p_campaign_id uuid,
  p_character_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth record;
  v_rr record;
  v_mod integer;
  v_roll integer;
  v_total integer;
  v_dv integer;
  v_ok boolean;
  v_bonus_type text;
  v_bonus_pct integer;
  v_history_id uuid;
  v_summary text;
BEGIN
  SELECT * INTO v_auth FROM public._authorize_downtime_character(p_campaign_id, p_character_id, true);
  IF v_auth.dt_status <> 'available' THEN
    RAISE EXCEPTION 'Downtime is currently % for this character.', v_auth.dt_status;
  END IF;

  SELECT * INTO v_rr FROM public._extract_character_role_and_rank(v_auth.character_data);
  IF v_rr.role_key <> 'fixer' OR (v_rr.role_rank NOT IN (5, 6, 10)) THEN
    RAISE EXCEPTION 'Gig Haggle negotiation during downtime is exclusive to Fixer Rank 5-6 and Rank 10.';
  END IF;

  IF v_rr.role_rank = 10 THEN
    v_bonus_type := 'dangerous_gig_50';
    v_bonus_pct := 50;
    v_dv := 21;
  ELSE
    v_bonus_type := 'gig_20';
    v_bonus_pct := 20;
    v_dv := 17;
  END IF;

  v_mod := public._extract_fixer_trading_modifier(v_auth.character_data, v_rr.role_rank);
  v_roll := floor(random() * 10)::integer + 1;
  v_total := v_roll + v_mod;
  v_ok := v_total >= v_dv;

  IF v_ok THEN
    INSERT INTO public.fixer_gig_bonuses (
      campaign_id, character_id, fixer_rank, bonus_type, bonus_percent,
      haggle_roll, haggle_total, target_dv, status, cycle_number
    ) VALUES (
      p_campaign_id, p_character_id, v_rr.role_rank, v_bonus_type, v_bonus_pct,
      v_roll, v_total, v_dv, 'ready', v_auth.dt_cycle
    );
  END IF;

  v_summary := CASE
    WHEN v_ok THEN format('Gig Haggle Succeeded (1d10 %s + %s = %s vs DV %s): +%s%% payout bonus queued for Missions.', v_roll, v_mod, v_total, v_dv, v_bonus_pct)
    ELSE format('Gig Haggle Failed (1d10 %s + %s = %s vs DV %s): no Mission bonus unlocked this cycle.', v_roll, v_mod, v_total, v_dv)
  END;

  INSERT INTO public.downtime_activity_history (
    campaign_id, character_id, actor_user_id, cycle_number,
    activity_type, role_snapshot, rank_snapshot, result_summary,
    metadata
  ) VALUES (
    p_campaign_id, p_character_id, auth.uid(), v_auth.dt_cycle,
    'fixer_haggle_gig', 'Fixer', v_rr.role_rank, v_summary,
    jsonb_build_object(
      'succeeded', v_ok, 'roll', v_roll, 'modifier', v_mod, 'total', v_total, 'dv', v_dv,
      'bonus_type', v_bonus_type, 'bonus_percent', CASE WHEN v_ok THEN v_bonus_pct ELSE 0 END
    )
  )
  RETURNING id INTO v_history_id;

  INSERT INTO public.gm_downtime_notifications (
    campaign_id, character_id, character_name, activity_type, message, history_id
  ) VALUES (
    p_campaign_id, p_character_id, v_auth.character_name, 'fixer_haggle_gig',
    format('%s: %s', v_auth.character_name, v_summary),
    v_history_id
  );

  UPDATE public.character_downtime_states
  SET
    status = 'locked',
    last_activity_type = 'fixer_haggle_gig',
    last_activity_summary = v_summary,
    last_completed_at = now()
  WHERE character_id = p_character_id;

  RETURN jsonb_build_object(
    'success', true,
    'haggle_succeeded', v_ok,
    'roll', v_roll,
    'modifier', v_mod,
    'total', v_total,
    'dv', v_dv,
    'bonus_type', v_bonus_type,
    'bonus_percent', CASE WHEN v_ok THEN v_bonus_pct ELSE 0 END,
    'summary', v_summary,
    'history_id', v_history_id
  );
END;
$$;

-- ============================================================================
-- RPC 4: CYBERNETICS INSTALLATION MODE (Start / Track Change / Finish / Cancel)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.enter_cybernetics_downtime(
  p_campaign_id uuid,
  p_character_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth record;
BEGIN
  SELECT * INTO v_auth FROM public._authorize_downtime_character(p_campaign_id, p_character_id, true);
  IF v_auth.dt_status <> 'available' THEN
    RAISE EXCEPTION 'Downtime must be Available before entering Cybernetics Installation Mode.';
  END IF;

  UPDATE public.character_downtime_states
  SET
    status = 'cybernetics_install',
    install_changes_count = 0,
    install_started_at = now(),
    install_notes = '[]'::jsonb
  WHERE character_id = p_character_id;

  RETURN jsonb_build_object('success', true, 'status', 'cybernetics_install');
END;
$$;

CREATE OR REPLACE FUNCTION public.finish_or_cancel_cybernetics_downtime(
  p_campaign_id uuid,
  p_character_id uuid,
  p_mode text DEFAULT 'finish'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth record;
  v_dt public.character_downtime_states%ROWTYPE;
  v_rr record;
  v_clean_mode text := lower(trim(COALESCE(p_mode, 'finish')));
  v_history_id uuid;
  v_notes_count integer := 0;
  v_summary text;
BEGIN
  SELECT * INTO v_auth FROM public._authorize_downtime_character(p_campaign_id, p_character_id, true);
  IF v_auth.dt_status <> 'cybernetics_install' THEN
    RAISE EXCEPTION 'Character is not currently in Cybernetics Installation Mode.';
  END IF;

  SELECT * INTO v_dt FROM public.character_downtime_states WHERE character_id = p_character_id FOR UPDATE;
  SELECT * INTO v_rr FROM public._extract_character_role_and_rank(v_auth.character_data);

  IF v_clean_mode = 'cancel' THEN
    IF v_dt.install_changes_count > 0 THEN
      RAISE EXCEPTION 'Cannot cancel: % cybernetic change(s) have already been performed. Click Finish Installation to lock this downtime cycle.', v_dt.install_changes_count;
    END IF;

    UPDATE public.character_downtime_states
    SET
      status = 'available',
      install_changes_count = 0,
      install_started_at = NULL,
      install_notes = '[]'::jsonb
    WHERE character_id = p_character_id;

    RETURN jsonb_build_object('success', true, 'status', 'available', 'cancelled', true);
  END IF;

  v_notes_count := jsonb_array_length(COALESCE(v_dt.install_notes, '[]'::jsonb));
  v_summary := format(
    'Cybernetics Installation completed (%s operation(s) recorded).',
    GREATEST(v_dt.install_changes_count, v_notes_count)
  );

  INSERT INTO public.downtime_activity_history (
    campaign_id, character_id, actor_user_id, cycle_number,
    activity_type, role_snapshot, rank_snapshot, result_summary,
    metadata
  ) VALUES (
    p_campaign_id, p_character_id, auth.uid(), v_dt.cycle_number,
    'cybernetics_install', v_rr.role_label, v_rr.role_rank, v_summary,
    jsonb_build_object(
      'changes_count', v_dt.install_changes_count,
      'operations', COALESCE(v_dt.install_notes, '[]'::jsonb)
    )
  )
  RETURNING id INTO v_history_id;

  INSERT INTO public.gm_downtime_notifications (
    campaign_id, character_id, character_name, activity_type, message, history_id
  ) VALUES (
    p_campaign_id, p_character_id, v_auth.character_name, 'cybernetics_install',
    format('%s completed Cybernetics Installation (%s change(s)).', v_auth.character_name, v_dt.install_changes_count),
    v_history_id
  );

  UPDATE public.character_downtime_states
  SET
    status = 'locked',
    last_activity_type = 'cybernetics_install',
    last_activity_summary = v_summary,
    last_completed_at = now(),
    install_changes_count = 0,
    install_started_at = NULL,
    install_notes = '[]'::jsonb
  WHERE character_id = p_character_id;

  RETURN jsonb_build_object('success', true, 'status', 'locked', 'history_id', v_history_id);
END;
$$;

-- Helper called automatically by existing Cybernetics RPCs when active PC is in install mode
CREATE OR REPLACE FUNCTION public._track_cybernetics_downtime_op(
  p_character_id uuid,
  p_note text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.character_downtime_states
  SET
    install_changes_count = install_changes_count + 1,
    install_notes = COALESCE(install_notes, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object('at', now()::text, 'note', COALESCE(p_note, 'Cyberware modification'))
    )
  WHERE character_id = p_character_id
    AND status = 'cybernetics_install';
END;
$$;

-- Hook existing Cybernetics mutation RPCs so changes while in Install Mode increment install_changes_count
-- AND add optional Fixer Rank 1-2 (+10%) / Rank 9 (+20%) Haggle sell bonus to sell_character_cybernetic
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT oid::regprocedure AS sig
    FROM pg_proc
    WHERE proname = 'sell_character_cybernetic'
      AND pronamespace = 'public'::regnamespace
  LOOP
    EXECUTE 'DROP FUNCTION IF EXISTS ' || r.sig;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.sell_character_cybernetic(
  p_campaign_id uuid,
  p_character_id uuid,
  p_asset_id uuid DEFAULT NULL,
  p_installed_slot_id text DEFAULT NULL,
  p_item_name text DEFAULT '',
  p_fallback_price integer DEFAULT 0,
  p_use_fixer_haggle boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth record;
  v_rr record;
  v_asset public.character_cybernetic_assets%ROWTYPE;
  v_unit_price integer := 0;
  v_base_refund integer := 0;
  v_refund integer := 0;
  v_cash integer := 0;
  v_new_cash integer := 0;
  v_sold_name text := COALESCE(p_item_name, 'Cyberware');
  v_mod integer := 0;
  v_roll integer := 0;
  v_total integer := 0;
  v_dv integer := 13;
  v_haggle_ok boolean := false;
  v_bonus_rate numeric := 0;
  v_tier text;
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

  v_base_refund := ROUND(v_unit_price * 0.50)::integer;
  v_refund := v_base_refund;

  IF p_use_fixer_haggle THEN
    SELECT * INTO v_rr FROM public._extract_character_role_and_rank(v_auth.character_data);
    IF v_rr.role_key = 'fixer' AND ((v_rr.role_rank BETWEEN 1 AND 2) OR v_rr.role_rank = 9) THEN
      v_tier := public._derive_price_tier(v_unit_price, NULL);
      v_dv := public._tier_haggle_dv(v_tier);
      v_mod := public._extract_fixer_trading_modifier(v_auth.character_data, v_rr.role_rank);
      v_roll := floor(random() * 10)::integer + 1;
      v_total := v_roll + v_mod;
      v_haggle_ok := v_total >= v_dv;
      IF v_haggle_ok THEN
        v_bonus_rate := CASE WHEN v_rr.role_rank = 9 THEN 0.20 ELSE 0.10 END;
        v_refund := ROUND(v_base_refund * (1.0 + v_bonus_rate))::integer;
      END IF;
    END IF;
  END IF;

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
      'refund_amount', v_refund,
      'fixer_haggle_bonus_rate', v_bonus_rate
    ),
    1, 0, 0
  );

  RETURN jsonb_build_object(
    'success', true,
    'sold_name', v_sold_name,
    'original_price', v_unit_price,
    'base_refund_amount', v_base_refund,
    'refund_amount', v_refund,
    'new_cash', v_new_cash,
    'haggle_attempted', p_use_fixer_haggle,
    'haggle_succeeded', v_haggle_ok,
    'haggle_roll', v_roll,
    'haggle_modifier', v_mod,
    'haggle_total', v_total,
    'haggle_dv', v_dv,
    'haggle_bonus_rate', v_bonus_rate
  );
END;
$$;

-- Trigger on character_cybernetic_assets & cyberware changes while character is in cybernetics_install mode
CREATE OR REPLACE FUNCTION public._trg_cyber_asset_downtime_track()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'installed' THEN
    PERFORM public._track_cybernetics_downtime_op(NEW.character_id, 'Purchased/installed ' || NEW.item_name);
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'installed' THEN
    PERFORM public._track_cybernetics_downtime_op(NEW.character_id, 'Installed ' || NEW.item_name);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cyber_asset_downtime_track ON public.character_cybernetic_assets;
CREATE TRIGGER trg_cyber_asset_downtime_track
  AFTER INSERT OR UPDATE ON public.character_cybernetic_assets
  FOR EACH ROW EXECUTE FUNCTION public._trg_cyber_asset_downtime_track();

CREATE OR REPLACE FUNCTION public._trg_char_cyberware_downtime_track()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (OLD.character_data->'cyberware') IS DISTINCT FROM (NEW.character_data->'cyberware') THEN
    PERFORM public._track_cybernetics_downtime_op(NEW.id, 'Modified installed cyberware configuration');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_char_cyberware_downtime_track ON public.campaign_characters;
CREATE TRIGGER trg_char_cyberware_downtime_track
  AFTER UPDATE ON public.campaign_characters
  FOR EACH ROW EXECUTE FUNCTION public._trg_char_cyberware_downtime_track();

-- ============================================================================
-- RPC 5: THERAPY (Cyberpunk RED Corebook: Standard 500eb +2D6 / Extreme 1000eb +4D6)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.perform_downtime_therapy(
  p_campaign_id uuid,
  p_character_id uuid,
  p_therapy_type text DEFAULT 'standard'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth record;
  v_rr record;
  v_clean_type text := lower(trim(COALESCE(p_therapy_type, 'standard')));
  v_cost integer;
  v_dice_count integer;
  v_rolls integer[] := '{}';
  v_roll integer;
  v_rolled_sum integer := 0;
  v_i integer;
  v_char_data jsonb;
  v_stats jsonb;
  v_inv jsonb;
  v_cw jsonb;
  v_emp integer;
  v_base_max integer;
  v_total_hl integer := 0;
  v_max_red integer := 0;
  v_fkey text;
  v_fobj jsonb;
  v_slot jsonb;
  v_item_hl integer;
  v_hmode text;
  v_custom_pen text;
  v_key text;
  v_is_borg boolean;
  v_housing jsonb;
  v_prev_rec integer := 0;
  v_eff_max integer;
  v_hum_before integer;
  v_hum_after integer;
  v_applied_rec integer;
  v_new_rec integer;
  v_cash integer;
  v_new_cash integer;
  v_history_id uuid;
  v_summary text;
BEGIN
  IF v_clean_type NOT IN ('standard', 'extreme') THEN
    RAISE EXCEPTION 'Invalid Therapy option. Choose Standard (500 eb) or Extreme (1,000 eb).';
  END IF;

  SELECT * INTO v_auth FROM public._authorize_downtime_character(p_campaign_id, p_character_id, true);
  IF v_auth.dt_status <> 'available' THEN
    RAISE EXCEPTION 'Downtime is currently % for this character.', v_auth.dt_status;
  END IF;

  SELECT * INTO v_rr FROM public._extract_character_role_and_rank(v_auth.character_data);

  v_cost := CASE WHEN v_clean_type = 'extreme' THEN 1000 ELSE 500 END;
  v_dice_count := CASE WHEN v_clean_type = 'extreme' THEN 4 ELSE 2 END;

  v_char_data := COALESCE(v_auth.character_data, '{}'::jsonb);
  v_stats := COALESCE(v_char_data->'stats', '{}'::jsonb);
  v_inv := COALESCE(v_char_data->'inventory', '{}'::jsonb);
  v_cw := COALESCE(v_char_data->'cyberware', '{}'::jsonb);

  v_cash := GREATEST(0, COALESCE((v_inv->>'cash')::integer, 0));
  IF v_cash < v_cost THEN
    RAISE EXCEPTION 'Insufficient Eurobucks for % Therapy: requires % eb, wallet has % eb.', v_clean_type, v_cost, v_cash;
  END IF;

  v_emp := GREATEST(0, COALESCE((v_stats->>'EMP')::integer, 0));
  v_base_max := CASE WHEN v_emp > 0 THEN v_emp * 10 ELSE GREATEST(0, COALESCE((v_stats->>'maxHumanity')::integer, 0)) END;
  v_prev_rec := GREATEST(0, COALESCE((v_stats->>'therapyRecovered')::integer, 0));

  -- Mirror evaluateCharacterCyberneticEffects HL + permanent max Humanity reduction
  FOREACH v_fkey IN ARRAY ARRAY[
    'cyberaudioSuite','neuralLink','rightCybereye','leftCybereye',
    'rightCyberarm','leftCyberarm','rightCyberleg','leftCyberleg'
  ] LOOP
    v_fobj := v_cw->v_fkey;
    IF jsonb_typeof(v_fobj) = 'object' THEN
      IF COALESCE((v_fobj->>'installed')::boolean, false) THEN
        v_item_hl := GREATEST(0, COALESCE((v_fobj->>'humanityLoss')::integer,
          CASE WHEN v_fkey IN ('rightCyberleg','leftCyberleg') THEN 3 ELSE 7 END));
        v_hmode := COALESCE(v_fobj->>'humanityMode', 'standard_formula');
        v_total_hl := v_total_hl + v_item_hl;
        IF v_item_hl > 0 AND v_hmode <> 'fixed' THEN
          v_max_red := v_max_red + 2;
        END IF;
      END IF;
      IF jsonb_typeof(v_fobj->'slots') = 'array' THEN
        FOR v_slot IN SELECT value FROM jsonb_array_elements(v_fobj->'slots') LOOP
          v_item_hl := GREATEST(0, COALESCE((v_slot->>'humanityLoss')::integer, 0));
          v_hmode := COALESCE(v_slot->>'humanityMode', v_slot->'homebrew'->'humanityConfig'->>'mode', 'standard_formula');
          v_custom_pen := v_slot->'homebrew'->'humanityConfig'->>'customMaxPenalty';
          v_total_hl := v_total_hl + v_item_hl;
          IF v_item_hl > 0 AND v_hmode <> 'fixed' THEN
            IF v_custom_pen IS NOT NULL AND v_custom_pen ~ '^[0-9]+$' THEN
              v_max_red := v_max_red + GREATEST(0, v_custom_pen::integer);
            ELSE
              v_max_red := v_max_red + 2;
            END IF;
          END IF;
        END LOOP;
      END IF;
    END IF;
  END LOOP;

  FOREACH v_key IN ARRAY ARRAY['internalCyberware','externalCyberware','fashionware','borgware'] LOOP
    IF jsonb_typeof(v_cw->v_key) = 'array' THEN
      FOR v_slot IN SELECT value FROM jsonb_array_elements(v_cw->v_key) LOOP
        v_item_hl := GREATEST(0, COALESCE((v_slot->>'humanityLoss')::integer, 0));
        v_hmode := COALESCE(v_slot->>'humanityMode', v_slot->'homebrew'->'humanityConfig'->>'mode', 'standard_formula');
        v_custom_pen := v_slot->'homebrew'->'humanityConfig'->>'customMaxPenalty';
        v_is_borg := (v_key = 'borgware') OR (v_slot->'homebrew'->>'cyberneticType' = 'borgware');
        v_total_hl := v_total_hl + v_item_hl;
        IF v_item_hl > 0 AND v_hmode <> 'fixed' THEN
          IF v_custom_pen IS NOT NULL AND v_custom_pen ~ '^[0-9]+$' THEN
            v_max_red := v_max_red + GREATEST(0, v_custom_pen::integer);
          ELSE
            v_max_red := v_max_red + CASE WHEN v_is_borg THEN 4 ELSE 2 END;
          END IF;
        END IF;
      END LOOP;
    END IF;
  END LOOP;

  IF jsonb_typeof(v_cw->'extraHousings') = 'array' THEN
    FOR v_housing IN SELECT value FROM jsonb_array_elements(v_cw->'extraHousings') LOOP
      v_item_hl := GREATEST(0, COALESCE((v_housing->>'humanityLoss')::integer, 0));
      v_hmode := COALESCE(v_housing->>'humanityMode', 'standard_formula');
      v_total_hl := v_total_hl + v_item_hl;
      IF v_item_hl > 0 AND v_hmode <> 'fixed' THEN
        v_max_red := v_max_red + 2;
      END IF;
    END LOOP;
  END IF;

  v_eff_max := GREATEST(0, v_base_max - v_max_red);
  v_hum_before := GREATEST(0, LEAST(v_eff_max, v_base_max - v_total_hl + v_prev_rec));

  IF v_hum_before >= v_eff_max THEN
    RAISE EXCEPTION 'Character is already at maximum valid Humanity (% / %). Permanent cyberware loss cannot be recovered without removing chrome.', v_hum_before, v_eff_max;
  END IF;

  FOR v_i IN 1..v_dice_count LOOP
    v_roll := floor(random() * 6)::integer + 1;
    v_rolls := array_append(v_rolls, v_roll);
    v_rolled_sum := v_rolled_sum + v_roll;
  END LOOP;

  v_hum_after := LEAST(v_eff_max, v_hum_before + v_rolled_sum);
  v_applied_rec := GREATEST(0, v_hum_after - v_hum_before);
  v_new_rec := LEAST(v_total_hl, v_prev_rec + v_applied_rec);

  v_new_cash := v_cash - v_cost;
  v_stats := jsonb_set(v_stats, '{humanity}', to_jsonb(v_hum_after), true);
  v_stats := jsonb_set(v_stats, '{maxHumanity}', to_jsonb(v_base_max), true);
  v_stats := jsonb_set(v_stats, '{therapyRecovered}', to_jsonb(v_new_rec), true);
  v_inv := jsonb_set(v_inv, '{cash}', to_jsonb(v_new_cash), true);
  v_char_data := jsonb_set(v_char_data, '{stats}', v_stats, true);
  v_char_data := jsonb_set(v_char_data, '{inventory}', v_inv, true);
  v_char_data := jsonb_set(v_char_data, '{lastModified}', to_jsonb(now()::text), true);

  UPDATE public.campaign_characters
  SET character_data = v_char_data, updated_at = now()
  WHERE id = p_character_id AND campaign_id = p_campaign_id;

  v_summary := format(
    '%s Therapy (-%s eb, %sD6 = %s): Humanity %s -> %s / %s (+%s applied)',
    initcap(v_clean_type), v_cost, v_dice_count, v_rolled_sum, v_hum_before, v_hum_after, v_eff_max, v_applied_rec
  );

  INSERT INTO public.downtime_activity_history (
    campaign_id, character_id, actor_user_id, cycle_number,
    activity_type, role_snapshot, rank_snapshot, result_summary,
    eb_delta, humanity_delta, metadata
  ) VALUES (
    p_campaign_id, p_character_id, auth.uid(), v_auth.dt_cycle,
    'therapy', v_rr.role_label, v_rr.role_rank, v_summary,
    -v_cost, v_applied_rec,
    jsonb_build_object(
      'therapy_type', v_clean_type,
      'cost_eb', v_cost,
      'dice_formula', v_dice_count::text || 'D6',
      'dice_rolls', to_jsonb(v_rolls),
      'rolled_recovery', v_rolled_sum,
      'applied_recovery', v_applied_rec,
      'humanity_before', v_hum_before,
      'humanity_after', v_hum_after,
      'effective_max_humanity', v_eff_max
    )
  )
  RETURNING id INTO v_history_id;

  INSERT INTO public.gm_downtime_notifications (
    campaign_id, character_id, character_name, activity_type, message, history_id
  ) VALUES (
    p_campaign_id, p_character_id, v_auth.character_name, 'therapy',
    format('%s completed %s Therapy: recovered +%s Humanity (%s/%s) for %s eb.',
      v_auth.character_name, initcap(v_clean_type), v_applied_rec, v_hum_after, v_eff_max, v_cost),
    v_history_id
  );

  UPDATE public.character_downtime_states
  SET
    status = 'locked',
    last_activity_type = 'therapy',
    last_activity_summary = v_summary,
    last_completed_at = now()
  WHERE character_id = p_character_id;

  RETURN jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'character_name', v_auth.character_name,
    'therapy_type', v_clean_type,
    'cost_eb', v_cost,
    'dice_formula', v_dice_count::text || 'D6',
    'dice_rolls', to_jsonb(v_rolls),
    'rolled_recovery', v_rolled_sum,
    'applied_recovery', v_applied_rec,
    'humanity_before', v_hum_before,
    'humanity_after', v_hum_after,
    'effective_max_humanity', v_eff_max,
    'previous_cash', v_cash,
    'new_cash', v_new_cash,
    'history_id', v_history_id
  );
END;
$$;

-- ============================================================================
-- RPC 6: GM LOCK / UNLOCK & DEFERRED FIXER SETTLEMENT & NOTIFICATION DISMISS
-- ============================================================================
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
  v_collected integer;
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

      -- Auto-settle any pending Rank 7-8 Fixer deferred payments due at/before v_new_cycle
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

        v_collected := LEAST(v_cash, v_due.remaining_amount);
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

CREATE OR REPLACE FUNCTION public.gm_bulk_set_all_downtime_status(
  p_campaign_id uuid,
  p_new_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_pc_ids uuid[];
BEGIN
  SELECT array_agg(cc.id)
  INTO v_pc_ids
  FROM public.campaign_characters cc
  WHERE cc.campaign_id = p_campaign_id
    AND lower(trim(COALESCE(cc.character_type, 'pc'))) = 'pc';

  RETURN public.gm_set_downtime_status(p_campaign_id, COALESCE(v_pc_ids, ARRAY[]::uuid[]), p_new_status);
END;
$$;

CREATE OR REPLACE FUNCTION public.gm_dismiss_downtime_notification(
  p_campaign_id uuid,
  p_notification_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;

  SELECT cm.role INTO v_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id AND cm.user_id = v_uid;

  IF lower(trim(COALESCE(v_role, ''))) <> 'gm' THEN
    RAISE EXCEPTION 'Only the campaign GM can dismiss Downtime notifications.';
  END IF;

  IF p_notification_id IS NOT NULL THEN
    UPDATE public.gm_downtime_notifications
    SET is_dismissed = true, dismissed_by = v_uid, dismissed_at = now()
    WHERE id = p_notification_id AND campaign_id = p_campaign_id;
  ELSE
    UPDATE public.gm_downtime_notifications
    SET is_dismissed = true, dismissed_by = v_uid, dismissed_at = now()
    WHERE campaign_id = p_campaign_id AND is_dismissed = false;
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

-- ============================================================================
-- SERVER GUARD: Enforce Regular Marketplace Cheap/Everyday (<=100 eb) cap for Players
-- (Does not affect GM purchases, Cybernetics purchases, or Fixer Sourcing Checkout)
-- ============================================================================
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
BEGIN
  IF v_uid IS NULL OR v_source = 'fixer_downtime_marketplace' OR v_tx_type = 'sell' OR v_cat = 'cyberware' THEN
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

DROP TRIGGER IF EXISTS trg_enforce_regular_marketplace_tier ON public.campaign_marketplace_purchases;
CREATE TRIGGER trg_enforce_regular_marketplace_tier
  BEFORE INSERT ON public.campaign_marketplace_purchases
  FOR EACH ROW EXECUTE FUNCTION public._enforce_regular_marketplace_tier_cap();

-- Grants & Revocations
GRANT SELECT ON TABLE public.downtime_hustle_outcomes TO authenticated;
GRANT SELECT ON TABLE public.character_downtime_states TO authenticated;
GRANT SELECT ON TABLE public.downtime_role_submissions TO authenticated;
GRANT SELECT ON TABLE public.downtime_activity_history TO authenticated;
GRANT SELECT ON TABLE public.gm_downtime_notifications TO authenticated;
GRANT SELECT ON TABLE public.fixer_deferred_payments TO authenticated;
GRANT SELECT ON TABLE public.fixer_super_luxury_locks TO authenticated;
GRANT SELECT ON TABLE public.fixer_gig_bonuses TO authenticated;

REVOKE ALL ON FUNCTION public._authorize_downtime_character(uuid, uuid, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public._track_cybernetics_downtime_op(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public._trg_cyber_asset_downtime_track() FROM PUBLIC;
REVOKE ALL ON FUNCTION public._trg_char_cyberware_downtime_track() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.perform_downtime_hustle(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_downtime_role_ability(uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revise_downtime_role_submission(uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gm_review_downtime_submission(uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.checkout_fixer_marketplace(uuid, uuid, jsonb, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.perform_fixer_gig_haggle(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.enter_cybernetics_downtime(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.finish_or_cancel_cybernetics_downtime(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sell_character_cybernetic(uuid, uuid, uuid, text, text, integer, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.perform_downtime_therapy(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gm_set_downtime_status(uuid, uuid[], text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gm_bulk_set_all_downtime_status(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gm_dismiss_downtime_notification(uuid, uuid) TO authenticated;
