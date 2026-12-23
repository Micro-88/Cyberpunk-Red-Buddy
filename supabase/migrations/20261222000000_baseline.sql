-- ==============================================================================
-- CYBERPUNK RED BUDDY // CONSOLIDATED BASELINE DATABASE MIGRATION
-- ==============================================================================
-- Single-file idempotent baseline for initializing a fresh Supabase project.
-- Consolidates all core campaign tables, feature subsystems, RLS policies,
-- RPCs, triggers, indexes, reference seed data, and storage buckets cleanly.
--
-- Execution:
--   - Supabase CLI: supabase db push
--   - Dashboard:    Supabase SQL Editor -> New Query -> Paste & Run
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------------------------
-- PHASE A: CORE & SUBSYSTEM TABLES, INDEXES, CONSTRAINTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL,
  display_name text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS display_name text,
  ADD COLUMN IF NOT EXISTS avatar_url text;

CREATE TABLE IF NOT EXISTS public.characters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  handle text NOT NULL,
  role text DEFAULT 'Solo',
  stats jsonb DEFAULT '{}'::jsonb,
  skills jsonb DEFAULT '{}'::jsonb,
  lifepath jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  join_code text UNIQUE NOT NULL DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  campaign_edition text NOT NULL DEFAULT 'cyberpunk_red_2040s',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.campaign_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'player' CHECK (lower(trim(role)) IN ('gm', 'player')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.campaign_characters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_type text NOT NULL DEFAULT 'pc' CHECK (character_type IN ('pc', 'npc')),
  owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  character_name text NOT NULL,
  character_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.campaign_member_active_characters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  item_name text NOT NULL,
  item_type text NOT NULL DEFAULT 'Other',
  description text NOT NULL DEFAULT '',
  price numeric NOT NULL DEFAULT 0,
  source_price numeric,
  item_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  image_url text,
  is_available boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  item_id uuid REFERENCES public.campaign_marketplace_items(id) ON DELETE SET NULL,
  character_id uuid REFERENCES public.campaign_characters(id) ON DELETE SET NULL,
  buyer_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric NOT NULL DEFAULT 0,
  total_price numeric NOT NULL DEFAULT 0,
  purchased_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campaign_marketplace_items_lookup
  ON public.campaign_marketplace_items (campaign_id, is_available, item_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_marketplace_purchases_campaign
  ON public.campaign_marketplace_purchases (campaign_id, purchased_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_marketplace_purchases_buyer
  ON public.campaign_marketplace_purchases (buyer_user_id, campaign_id, purchased_at DESC);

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

CREATE TABLE IF NOT EXISTS public.fixer_super_luxury_locks (
  character_id uuid PRIMARY KEY REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  last_purchase_cycle integer NOT NULL CHECK (last_purchase_cycle >= 0),
  unlocked_at_cycle integer NOT NULL CHECK (unlocked_at_cycle >= 0),
  item_name text NOT NULL,
  purchased_at timestamptz NOT NULL DEFAULT now()
);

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

CREATE TABLE IF NOT EXISTS public.default_factions (
  id text PRIMARY KEY,
  name text NOT NULL,
  alias text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN ('megacorp', 'gang', 'organization', 'faction')),
  creed text NOT NULL DEFAULT '',
  threat_level text NOT NULL DEFAULT 'Moderate' CHECK (threat_level IN ('Low', 'Moderate', 'High', 'Very High', 'Extreme')),
  influence_level text NOT NULL DEFAULT '',
  reputation text NOT NULL DEFAULT '',
  territory text NOT NULL DEFAULT '',
  headquarters text NOT NULL DEFAULT '',
  leaders jsonb NOT NULL DEFAULT '[]'::jsonb,
  specialties jsonb NOT NULL DEFAULT '[]'::jsonb,
  signature_gear jsonb NOT NULL DEFAULT '[]'::jsonb,
  allies jsonb NOT NULL DEFAULT '[]'::jsonb,
  enemies jsonb NOT NULL DEFAULT '[]'::jsonb,
  affiliations text NOT NULL DEFAULT '',
  overview text NOT NULL DEFAULT '',
  history text NOT NULL DEFAULT '',
  tactical_profile text NOT NULL DEFAULT '',
  edgerunner_advisory text NOT NULL DEFAULT '',
  additional_info text NOT NULL DEFAULT '',
  image_url text,
  accent_color text NOT NULL DEFAULT '#ff003c',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.campaign_factions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  source_default_id text REFERENCES public.default_factions(id) ON DELETE SET NULL,
  entry_kind text NOT NULL DEFAULT 'custom' CHECK (entry_kind IN ('default_linked', 'customized', 'custom')),
  is_active_in_campaign boolean NOT NULL DEFAULT true,
  name text NOT NULL,
  alias text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'faction' CHECK (category IN ('megacorp', 'gang', 'organization', 'faction')),
  creed text NOT NULL DEFAULT '',
  threat_level text NOT NULL DEFAULT 'Moderate' CHECK (threat_level IN ('Low', 'Moderate', 'High', 'Very High', 'Extreme')),
  influence_level text NOT NULL DEFAULT '',
  reputation text NOT NULL DEFAULT '',
  territory text NOT NULL DEFAULT '',
  headquarters text NOT NULL DEFAULT '',
  leaders jsonb NOT NULL DEFAULT '[]'::jsonb,
  specialties jsonb NOT NULL DEFAULT '[]'::jsonb,
  signature_gear jsonb NOT NULL DEFAULT '[]'::jsonb,
  allies jsonb NOT NULL DEFAULT '[]'::jsonb,
  enemies jsonb NOT NULL DEFAULT '[]'::jsonb,
  affiliations text NOT NULL DEFAULT '',
  overview text NOT NULL DEFAULT '',
  history text NOT NULL DEFAULT '',
  tactical_profile text NOT NULL DEFAULT '',
  edgerunner_advisory text NOT NULL DEFAULT '',
  additional_info text NOT NULL DEFAULT '',
  image_url text,
  accent_color text NOT NULL DEFAULT '#ff003c',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_campaign_factions_default_link
  ON public.campaign_factions (campaign_id, source_default_id)
  WHERE source_default_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_campaign_factions_lookup
  ON public.campaign_factions (campaign_id, is_active_in_campaign, category);

CREATE TABLE IF NOT EXISTS public.character_creation_requests (
  idempotency_key uuid PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_char_creation_req_lookup
  ON public.character_creation_requests (campaign_id, user_id, created_at DESC);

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

CREATE TABLE IF NOT EXISTS public.character_progression (
  character_id uuid PRIMARY KEY
    REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL
    REFERENCES public.campaigns(id) ON DELETE CASCADE,
  available_ip integer NOT NULL DEFAULT 0 CHECK (available_ip >= 0),
  total_earned_ip integer NOT NULL DEFAULT 0 CHECK (total_earned_ip >= 0),
  total_spent_ip integer NOT NULL DEFAULT 0 CHECK (total_spent_ip >= 0),
  skill_ranks jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(skill_ranks) = 'object'),
  role_ranks jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(role_ranks) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT character_progression_balance_check
    CHECK (available_ip = total_earned_ip - total_spent_ip),
  CONSTRAINT character_progression_campaign_character_key
    UNIQUE (campaign_id, character_id)
);

CREATE TABLE IF NOT EXISTS public.character_progression_role_rules (
  role_id text PRIMARY KEY,
  role_name text NOT NULL,
  ability_name text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.character_progression_difficult_skills (
  skill_id text PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS public.character_progression_requests (
  idempotency_key uuid PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  operation text NOT NULL,
  response jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.character_progression_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid REFERENCES public.character_progression_requests(idempotency_key)
    ON DELETE SET NULL,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES public.campaign_characters(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  amount_ip integer NOT NULL CHECK (amount_ip <> 0),
  transaction_type text NOT NULL CHECK (
    transaction_type IN (
      'opening_balance',
      'ip_reward',
      'skill_improvement',
      'role_ability_improvement',
      'multiclassing',
      'gm_adjustment'
    )
  ),
  reward_category text CHECK (
    reward_category IS NULL OR reward_category IN (
      'mission_completion',
      'combat_contribution',
      'social_contribution',
      'exploration',
      'roleplaying',
      'custom_gm_reward'
    )
  ),
  description text NOT NULL,
  skill_id text,
  role_id text,
  rank_from smallint,
  rank_to smallint,
  resulting_balance integer NOT NULL CHECK (resulting_balance >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT character_progression_transaction_rank_check
    CHECK (
      (rank_from IS NULL AND rank_to IS NULL)
      OR (
        rank_from IS NOT NULL
        AND rank_to IS NOT NULL
        AND rank_from BETWEEN 0 AND 10
        AND rank_to BETWEEN 1 AND 10
      )
    )
);

CREATE INDEX IF NOT EXISTS idx_character_progression_transactions_character
  ON public.character_progression_transactions
    (campaign_id, character_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_character_progression_transactions_campaign
  ON public.character_progression_transactions
    (campaign_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_marketplace_items_catalog_source
  ON public.campaign_marketplace_items (
    campaign_id,
    (item_data ->> 'catalogSourceId')
  )
  WHERE item_data ? 'catalogSourceId';

ALTER TABLE public.campaign_marketplace_items
  ADD COLUMN IF NOT EXISTS source_price numeric;

ALTER TABLE public.campaign_marketplace_items
  DROP CONSTRAINT IF EXISTS chk_campaign_marketplace_source_price;

ALTER TABLE public.campaign_marketplace_items
  ADD CONSTRAINT chk_campaign_marketplace_source_price
  CHECK (source_price IS NULL OR source_price >= 0);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_source_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  source_key text NOT NULL,
  roll_min smallint NOT NULL CHECK (roll_min BETWEEN 1 AND 100),
  roll_max smallint NOT NULL CHECK (roll_max BETWEEN roll_min AND 100),
  category_key text NOT NULL CHECK (category_key IN (
    'food_drugs',
    'personal_electronics',
    'weapons_armor',
    'cyberware',
    'clothing_fashionware',
    'survival_gear'
  )),
  result_text text NOT NULL,
  match_kind text NOT NULL CHECK (match_kind IN ('specific', 'generic', 'gm_choice', 'none')),
  item_name text,
  price_min numeric,
  price_max numeric,
  match_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, source_key),
  CHECK (price_min IS NULL OR price_min >= 0),
  CHECK (price_max IS NULL OR price_max >= 0),
  CHECK (price_min IS NULL OR price_max IS NULL OR price_min <= price_max)
);

CREATE INDEX IF NOT EXISTS idx_marketplace_24h_source_rows_roll
  ON public.campaign_marketplace_24h_source_rows (campaign_id, category_key, roll_min, roll_max);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  generated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  roll_1d10 smallint NOT NULL CHECK (roll_1d10 BETWEEN 1 AND 10),
  generated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > generated_at)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_marketplace_24h_one_active_snapshot
  ON public.campaign_marketplace_24h_snapshots (campaign_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_marketplace_24h_snapshot_history
  ON public.campaign_marketplace_24h_snapshots (campaign_id, generated_at DESC);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  snapshot_id uuid NOT NULL REFERENCES public.campaign_marketplace_24h_snapshots(id) ON DELETE CASCADE,
  merchandise_id uuid NOT NULL REFERENCES public.campaign_marketplace_items(id) ON DELETE RESTRICT,
  source_price numeric NOT NULL CHECK (source_price >= 0),
  selling_price numeric NOT NULL CHECK (selling_price >= 0),
  merchandise_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  initial_stock integer NOT NULL DEFAULT 1
    CONSTRAINT campaign_marketplace_24h_entries_initial_stock_check CHECK (initial_stock > 0),
  remaining_stock integer NOT NULL DEFAULT 1
    CONSTRAINT campaign_marketplace_24h_entries_remaining_stock_check
      CHECK (remaining_stock >= 0 AND remaining_stock <= initial_stock),
  stock_is_gm_set boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (snapshot_id, merchandise_id)
);

ALTER TABLE public.campaign_marketplace_24h_entries
  ADD COLUMN IF NOT EXISTS merchandise_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS stock_is_gm_set boolean NOT NULL DEFAULT false,
  ALTER COLUMN initial_stock TYPE integer USING initial_stock::integer,
  ALTER COLUMN remaining_stock TYPE integer USING remaining_stock::integer;

ALTER TABLE public.campaign_marketplace_24h_entries
  DROP CONSTRAINT IF EXISTS campaign_marketplace_24h_entries_initial_stock_check,
  DROP CONSTRAINT IF EXISTS campaign_marketplace_24h_entries_remaining_stock_check;

ALTER TABLE public.campaign_marketplace_24h_entries
  ADD CONSTRAINT campaign_marketplace_24h_entries_initial_stock_check
    CHECK (initial_stock > 0),
  ADD CONSTRAINT campaign_marketplace_24h_entries_remaining_stock_check
    CHECK (remaining_stock >= 0 AND remaining_stock <= initial_stock);

CREATE INDEX IF NOT EXISTS idx_marketplace_24h_entries_campaign_snapshot
  ON public.campaign_marketplace_24h_entries (campaign_id, snapshot_id, remaining_stock);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_rolls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  snapshot_id uuid NOT NULL REFERENCES public.campaign_marketplace_24h_snapshots(id) ON DELETE CASCADE,
  source_row_id uuid REFERENCES public.campaign_marketplace_24h_source_rows(id) ON DELETE SET NULL,
  roll_index smallint NOT NULL CHECK (roll_index BETWEEN 1 AND 10),
  d100_result smallint NOT NULL CHECK (d100_result BETWEEN 1 AND 100),
  category_key text NOT NULL CHECK (category_key IN (
    'food_drugs',
    'personal_electronics',
    'weapons_armor',
    'cyberware',
    'clothing_fashionware',
    'survival_gear'
  )),
  roll_min smallint,
  roll_max smallint,
  result_text text NOT NULL,
  item_name text,
  price_min numeric,
  price_max numeric,
  match_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  outcome text NOT NULL CHECK (outcome IN (
    'matched',
    'unmatched',
    'gm_choice_pending',
    'gm_choice_resolved',
    'gm_choice_skipped'
  )),
  selected_merchandise_id uuid REFERENCES public.campaign_marketplace_items(id) ON DELETE SET NULL,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (snapshot_id, roll_index, category_key)
);

ALTER TABLE public.campaign_marketplace_24h_rolls
  ADD COLUMN IF NOT EXISTS item_name text,
  ADD COLUMN IF NOT EXISTS price_min numeric,
  ADD COLUMN IF NOT EXISTS price_max numeric,
  ADD COLUMN IF NOT EXISTS match_data jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_marketplace_24h_rolls_snapshot
  ON public.campaign_marketplace_24h_rolls (snapshot_id, roll_index, category_key);

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_roll_matches (
  roll_id uuid NOT NULL REFERENCES public.campaign_marketplace_24h_rolls(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL REFERENCES public.campaign_marketplace_24h_entries(id) ON DELETE CASCADE,
  PRIMARY KEY (roll_id, entry_id)
);

ALTER TABLE public.campaign_marketplace_purchases
  ADD COLUMN IF NOT EXISTS market_snapshot_id uuid
    REFERENCES public.campaign_marketplace_24h_snapshots(id) ON DELETE SET NULL;

ALTER TABLE public.campaign_marketplace_purchases
  ADD COLUMN IF NOT EXISTS market_entry_id uuid
    REFERENCES public.campaign_marketplace_24h_entries(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_marketplace_purchase_unique_24h_entry
  ON public.campaign_marketplace_purchases (market_entry_id)
  WHERE market_entry_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.campaign_marketplace_24h_pricing (
  campaign_id uuid PRIMARY KEY REFERENCES public.campaigns(id) ON DELETE CASCADE,
  rule_config jsonb NOT NULL DEFAULT '{"mode":"source_price"}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.campaign_marketplace_24h_entries
  ADD COLUMN IF NOT EXISTS stock_is_gm_set boolean NOT NULL DEFAULT false,
  ALTER COLUMN initial_stock TYPE integer USING initial_stock::integer,
  ALTER COLUMN remaining_stock TYPE integer USING remaining_stock::integer;

ALTER TABLE public.campaign_marketplace_24h_entries
  DROP CONSTRAINT IF EXISTS campaign_marketplace_24h_entries_initial_stock_check,
  DROP CONSTRAINT IF EXISTS campaign_marketplace_24h_entries_remaining_stock_check;

ALTER TABLE public.campaign_marketplace_24h_entries
  ADD CONSTRAINT campaign_marketplace_24h_entries_initial_stock_check
    CHECK (initial_stock > 0),
  ADD CONSTRAINT campaign_marketplace_24h_entries_remaining_stock_check
    CHECK (remaining_stock >= 0 AND remaining_stock <= initial_stock);

COMMENT ON TABLE public.campaign_marketplace_items IS
  'Main campaign Marketplace item catalog storing all Core Rulebook, Night Market Index v1.1, and GM custom items.';

COMMENT ON TABLE public.campaign_marketplace_24h_entries IS
  'Selected subset of public.campaign_marketplace_items rolled into an active/historical 24 Hour Market snapshot.';

CREATE INDEX IF NOT EXISTS idx_campaign_marketplace_items_nmi_section
  ON public.campaign_marketplace_items (campaign_id, (item_data ->> 'nmiSection'))
  WHERE item_data ? 'nmiSection';

CREATE INDEX IF NOT EXISTS idx_campaign_marketplace_items_category_key
  ON public.campaign_marketplace_items (campaign_id, (item_data ->> 'category'));

CREATE TABLE IF NOT EXISTS public.default_maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  map_name text NOT NULL,
  description text NOT NULL DEFAULT '',
  source_attribution text NOT NULL DEFAULT 'R. Talsorian Games // Night City 2045 Atlas',
  tile_storage_path text NOT NULL DEFAULT '',
  preview_image_path text NOT NULL DEFAULT '',
  image_width integer NOT NULL DEFAULT 0 CHECK (image_width >= 0),
  image_height integer NOT NULL DEFAULT 0 CHECK (image_height >= 0),
  tile_size integer NOT NULL DEFAULT 512 CHECK (tile_size IN (256, 512, 1024)),
  max_zoom_level integer NOT NULL DEFAULT 0 CHECK (max_zoom_level >= 0),
  tile_format text NOT NULL DEFAULT 'webp' CHECK (tile_format IN ('webp', 'png', 'jpg')),
  processing_status text NOT NULL DEFAULT 'PENDING'
    CHECK (processing_status IN ('PENDING', 'PROCESSING', 'READY', 'FAILED')),
  processing_error text,
  seed_version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.campaign_maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  default_map_id uuid REFERENCES public.default_maps(id) ON DELETE RESTRICT,
  map_name text NOT NULL CHECK (length(trim(map_name)) > 0),
  description text NOT NULL DEFAULT '',
  map_type text NOT NULL CHECK (map_type IN ('default', 'custom')),
  original_image_path text,
  tile_storage_path text,
  image_width integer NOT NULL DEFAULT 0 CHECK (image_width >= 0),
  image_height integer NOT NULL DEFAULT 0 CHECK (image_height >= 0),
  tile_size integer NOT NULL DEFAULT 512 CHECK (tile_size IN (256, 512, 1024)),
  max_zoom_level integer NOT NULL DEFAULT 0 CHECK (max_zoom_level >= 0),
  tile_format text NOT NULL DEFAULT 'webp' CHECK (tile_format IN ('webp', 'png', 'jpg')),
  processing_status text NOT NULL DEFAULT 'PENDING'
    CHECK (processing_status IN ('PENDING', 'PROCESSING', 'READY', 'FAILED')),
  processing_progress integer NOT NULL DEFAULT 0 CHECK (processing_progress BETWEEN 0 AND 100),
  processing_error text,
  processing_job_id text,
  processing_started_at timestamptz,
  is_active_default boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT campaign_maps_default_ref_check CHECK (
    (map_type = 'default' AND default_map_id IS NOT NULL)
    OR (map_type = 'custom' AND default_map_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_campaign_maps_campaign_created
  ON public.campaign_maps (campaign_id, created_at ASC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_maps_unique_default_per_campaign
  ON public.campaign_maps (campaign_id, default_map_id)
  WHERE default_map_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.campaign_map_tiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  map_id uuid REFERENCES public.campaign_maps(id) ON DELETE CASCADE,
  default_map_id uuid REFERENCES public.default_maps(id) ON DELETE CASCADE,
  zoom_level integer NOT NULL CHECK (zoom_level >= 0),
  tile_x integer NOT NULL CHECK (tile_x >= 0),
  tile_y integer NOT NULL CHECK (tile_y >= 0),
  storage_path text NOT NULL,
  byte_size integer NOT NULL DEFAULT 0 CHECK (byte_size >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT campaign_map_tiles_owner_check CHECK (
    (map_id IS NOT NULL AND default_map_id IS NULL)
    OR (map_id IS NULL AND default_map_id IS NOT NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_map_tiles_custom_coords
  ON public.campaign_map_tiles (map_id, zoom_level, tile_x, tile_y)
  WHERE map_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_map_tiles_default_coords
  ON public.campaign_map_tiles (default_map_id, zoom_level, tile_x, tile_y)
  WHERE default_map_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.campaign_map_layers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  map_id uuid NOT NULL REFERENCES public.campaign_maps(id) ON DELETE CASCADE,
  layer_name text NOT NULL CHECK (length(trim(layer_name)) > 0),
  layer_type text NOT NULL CHECK (
    layer_type IN (
      'rp_location',
      'gig',
      'faction_location',
      'secret_location',
      'drawings',
      'annotations',
      'custom'
    )
  ),
  is_visible_to_players boolean NOT NULL DEFAULT true,
  is_enabled boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_campaign_map_layers_map
  ON public.campaign_map_layers (campaign_id, map_id, display_order ASC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_map_layers_unique_name
  ON public.campaign_map_layers (map_id, lower(layer_name));

CREATE TABLE IF NOT EXISTS public.campaign_map_pois (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  map_id uuid NOT NULL REFERENCES public.campaign_maps(id) ON DELETE CASCADE,
  layer_id uuid REFERENCES public.campaign_map_layers(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (length(trim(name)) > 0),
  description text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (
    category IN ('rp_location', 'gig', 'faction_location', 'secret_location')
  ),
  icon text NOT NULL DEFAULT 'pin',
  x_coordinate double precision NOT NULL CHECK (x_coordinate >= 0 AND x_coordinate <= 1),
  y_coordinate double precision NOT NULL CHECK (y_coordinate >= 0 AND y_coordinate <= 1),
  is_visible_to_players boolean NOT NULL DEFAULT true,
  gm_notes text NOT NULL DEFAULT '',
  linked_mission_id uuid,
  linked_faction_id text,
  image_url text,
  additional_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_campaign_map_pois_campaign_map
  ON public.campaign_map_pois (campaign_id, map_id, category);

CREATE TABLE IF NOT EXISTS public.campaign_map_drawings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  map_id uuid NOT NULL REFERENCES public.campaign_maps(id) ON DELETE CASCADE,
  layer_id uuid REFERENCES public.campaign_map_layers(id) ON DELETE SET NULL,
  drawing_type text NOT NULL CHECK (
    drawing_type IN ('point', 'line', 'polygon', 'circle', 'rectangle', 'text')
  ),
  drawing_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  style_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  layer_name text NOT NULL DEFAULT 'Drawings',
  description text NOT NULL DEFAULT '',
  is_visible_to_players boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_campaign_map_drawings_campaign_map
  ON public.campaign_map_drawings (campaign_id, map_id);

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
-- PHASE B: CORE & SUBSYSTEM FUNCTIONS / RPCS
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_name text := COALESCE(NULLIF(trim(new.raw_user_meta_data->>'username'), ''), split_part(COALESCE(new.email, ''), '@', 1), 'Operative');
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (new.id, v_name, v_name)
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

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

CREATE OR REPLACE FUNCTION public.create_campaign(
  p_name text,
  p_description text DEFAULT ''
)
RETURNS public.campaigns
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_name text := trim(COALESCE(p_name, ''));
  v_clean_desc text := NULLIF(trim(COALESCE(p_description, '')), '');
  v_join_code text;
  v_campaign public.campaigns%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a campaign.' USING ERRCODE = '42501';
  END IF;
  IF length(v_clean_name) < 2 THEN
    RAISE EXCEPTION 'Campaign name must be at least 2 characters.';
  END IF;

  LOOP
    v_join_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.campaigns c WHERE c.join_code = v_join_code);
  END LOOP;

  INSERT INTO public.campaigns (name, description, join_code, created_by)
  VALUES (v_clean_name, v_clean_desc, v_join_code, v_uid)
  RETURNING * INTO v_campaign;

  INSERT INTO public.campaign_members (campaign_id, user_id, role)
  VALUES (v_campaign.id, v_uid, 'gm')
  ON CONFLICT (campaign_id, user_id) DO NOTHING;

  RETURN v_campaign;
END;
$$;

CREATE OR REPLACE FUNCTION public.join_campaign_by_code(
  p_join_code text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text := upper(trim(COALESCE(p_join_code, '')));
  v_campaign_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to join a campaign.' USING ERRCODE = '42501';
  END IF;
  IF v_code = '' THEN
    RAISE EXCEPTION 'Campaign invitation code is required.';
  END IF;

  SELECT c.id INTO v_campaign_id
  FROM public.campaigns c
  WHERE upper(trim(c.join_code)) = v_code
  LIMIT 1;

  IF v_campaign_id IS NULL THEN
    RAISE EXCEPTION 'Invalid invitation code. No matching campaign was found.' USING ERRCODE = 'P0002';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.campaign_members cm
    WHERE cm.campaign_id = v_campaign_id AND cm.user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'You are already a member of this campaign.' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.campaign_members (campaign_id, user_id, role)
  VALUES (v_campaign_id, v_uid, 'player');

  RETURN jsonb_build_object('success', true, 'campaign_id', v_campaign_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_active_campaign_character(
  p_campaign_id uuid,
  p_character_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_gm boolean;
  v_char public.campaign_characters%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public._is_user_campaign_member(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'You are not a member of this campaign.' USING ERRCODE = '42501';
  END IF;

  IF p_character_id IS NULL THEN
    DELETE FROM public.campaign_member_active_characters
    WHERE campaign_id = p_campaign_id AND user_id = v_uid;
    RETURN jsonb_build_object('success', true, 'character_id', NULL);
  END IF;

  SELECT * INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id AND cc.campaign_id = p_campaign_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character was not found in this campaign.';
  END IF;

  v_is_gm := public._is_user_campaign_gm(p_campaign_id, v_uid);
  IF NOT v_is_gm THEN
    IF lower(trim(COALESCE(v_char.character_type, ''))) <> 'pc' OR v_char.owner_user_id <> v_uid THEN
      RAISE EXCEPTION 'Players may only activate their own Player Characters.' USING ERRCODE = '42501';
    END IF;
  END IF;

  INSERT INTO public.campaign_member_active_characters (campaign_id, user_id, character_id, updated_at)
  VALUES (p_campaign_id, v_uid, p_character_id, now())
  ON CONFLICT (campaign_id, user_id) DO UPDATE
    SET character_id = EXCLUDED.character_id,
        updated_at = now();

  RETURN jsonb_build_object('success', true, 'character_id', p_character_id);
END;
$$;

CREATE OR REPLACE FUNCTION public._touch_cybernetics_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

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

CREATE OR REPLACE FUNCTION public._touch_downtime_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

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

CREATE OR REPLACE FUNCTION public._touch_campaign_factions_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public._require_campaign_gm(p_campaign_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_campaign_id IS NULL THEN
    RAISE EXCEPTION 'Campaign identifier is required.';
  END IF;

  SELECT cm.role INTO v_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id
    AND cm.user_id = v_uid;

  IF lower(trim(COALESCE(v_role, ''))) <> 'gm' THEN
    RAISE EXCEPTION 'Only the Game Master of this campaign can perform this action.';
  END IF;

  RETURN v_uid;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_default_faction_to_campaign(
  p_campaign_id uuid,
  p_default_id text
)
RETURNS public.campaign_factions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid;
  v_def public.default_factions%ROWTYPE;
  v_res public.campaign_factions%ROWTYPE;
BEGIN
  v_uid := public._require_campaign_gm(p_campaign_id);

  SELECT * INTO v_def
  FROM public.default_factions df
  WHERE df.id = trim(COALESCE(p_default_id, ''));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Default faction "%" not found.', p_default_id;
  END IF;

  INSERT INTO public.campaign_factions (
    campaign_id, source_default_id, entry_kind, is_active_in_campaign,
    name, alias, category, creed, threat_level, influence_level, reputation,
    territory, headquarters, leaders, specialties, signature_gear, allies, enemies,
    affiliations, overview, history, tactical_profile, edgerunner_advisory,
    additional_info, image_url, accent_color, created_by
  ) VALUES (
    p_campaign_id, v_def.id, 'default_linked', true,
    v_def.name, v_def.alias, v_def.category, v_def.creed, v_def.threat_level, v_def.influence_level, v_def.reputation,
    v_def.territory, v_def.headquarters, v_def.leaders, v_def.specialties, v_def.signature_gear, v_def.allies, v_def.enemies,
    v_def.affiliations, v_def.overview, v_def.history, v_def.tactical_profile, v_def.edgerunner_advisory,
    v_def.additional_info, v_def.image_url, v_def.accent_color, v_uid
  )
  ON CONFLICT (campaign_id, source_default_id) WHERE source_default_id IS NOT NULL
  DO UPDATE SET is_active_in_campaign = true
  RETURNING * INTO v_res;

  RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_campaign_faction_default(
  p_campaign_id uuid,
  p_faction_id uuid
)
RETURNS public.campaign_factions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_cf public.campaign_factions%ROWTYPE;
  v_def public.default_factions%ROWTYPE;
  v_res public.campaign_factions%ROWTYPE;
BEGIN
  PERFORM public._require_campaign_gm(p_campaign_id);

  SELECT * INTO v_cf
  FROM public.campaign_factions cf
  WHERE cf.id = p_faction_id AND cf.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Campaign faction entry not found.';
  END IF;

  IF v_cf.source_default_id IS NULL THEN
    RAISE EXCEPTION 'Custom-created entries have no default reference to restore.';
  END IF;

  SELECT * INTO v_def
  FROM public.default_factions df
  WHERE df.id = v_cf.source_default_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Original default faction record no longer exists.';
  END IF;

  UPDATE public.campaign_factions
  SET
    entry_kind = 'default_linked',
    is_active_in_campaign = true,
    name = v_def.name,
    alias = v_def.alias,
    category = v_def.category,
    creed = v_def.creed,
    threat_level = v_def.threat_level,
    influence_level = v_def.influence_level,
    reputation = v_def.reputation,
    territory = v_def.territory,
    headquarters = v_def.headquarters,
    leaders = v_def.leaders,
    specialties = v_def.specialties,
    signature_gear = v_def.signature_gear,
    allies = v_def.allies,
    enemies = v_def.enemies,
    affiliations = v_def.affiliations,
    overview = v_def.overview,
    history = v_def.history,
    tactical_profile = v_def.tactical_profile,
    edgerunner_advisory = v_def.edgerunner_advisory,
    additional_info = v_def.additional_info,
    image_url = v_def.image_url,
    accent_color = v_def.accent_color
  WHERE id = v_cf.id AND campaign_id = p_campaign_id
  RETURNING * INTO v_res;

  RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_campaign_settings(
  p_campaign_id uuid,
  p_name text,
  p_description text DEFAULT NULL,
  p_regenerate_join_code boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_name text := trim(COALESCE(p_name, ''));
  v_clean_desc text := NULLIF(trim(COALESCE(p_description, '')), '');
  v_new_code text;
  v_updated public.campaigns%ROWTYPE;
BEGIN
  PERFORM public._require_campaign_gm(p_campaign_id);

  IF length(v_clean_name) < 2 THEN
    RAISE EXCEPTION 'Campaign name must be at least 2 characters.';
  END IF;

  IF p_regenerate_join_code THEN
    v_new_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  END IF;

  UPDATE public.campaigns
  SET
    name = v_clean_name,
    description = COALESCE(v_clean_desc, ''),
    join_code = CASE WHEN p_regenerate_join_code THEN v_new_code ELSE join_code END
  WHERE id = p_campaign_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Campaign not found.';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'id', v_updated.id,
    'name', v_updated.name,
    'description', v_updated.description,
    'join_code', v_updated.join_code
  );
END;
$$;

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

CREATE OR REPLACE FUNCTION public._initialize_character_progression(
  p_character_id uuid,
  p_import_legacy_ip boolean DEFAULT false
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_character public.campaign_characters%ROWTYPE;
  v_legacy_ip integer := 0;
  v_skill_ranks jsonb := '{}'::jsonb;
  v_role_ranks jsonb := '{}'::jsonb;
  v_skill jsonb;
  v_skill_id text;
  v_base_skill_id text;
  v_multiplier smallint;
  v_skill_order integer := 0;
  v_starting_skill_points integer := 0;
  v_role_id text;
  v_role public.character_progression_role_rules%ROWTYPE;
  v_inserted boolean := false;
  v_opening_description text;
BEGIN
  SELECT *
  INTO v_character
  FROM public.campaign_characters
  WHERE id = p_character_id;

  IF NOT FOUND OR v_character.character_type <> 'pc' THEN
    RETURN;
  END IF;

  IF p_import_legacy_ip
     AND COALESCE(v_character.character_data->'lifepath'->>'improvementPoints', '') ~ '^[0-9]{1,10}$' THEN
    v_legacy_ip := LEAST(
      (v_character.character_data->'lifepath'->>'improvementPoints')::numeric,
      2147483647
    )::integer;
  END IF;

  IF jsonb_typeof(v_character.character_data->'skills') = 'array' THEN
    FOR v_skill IN
      SELECT value
      FROM jsonb_array_elements(v_character.character_data->'skills')
    LOOP
      v_skill_id := NULLIF(v_skill->>'id', '');
      IF v_skill_id IS NULL THEN
        CONTINUE;
      END IF;
      v_skill_order := v_skill_order + 1;

      v_base_skill_id := CASE
        WHEN v_skill_id ~ '^sub_.+_[0-9]+$'
          THEN regexp_replace(v_skill_id, '^sub_(.+)_[0-9]+$', '\1')
        ELSE v_skill_id
      END;

      SELECT CASE
        WHEN EXISTS (
          SELECT 1
          FROM public.character_progression_difficult_skills ds
          WHERE ds.skill_id = v_base_skill_id
        ) THEN 2
        ELSE 1
      END
      INTO v_multiplier;

      v_skill_ranks := v_skill_ranks || jsonb_build_object(
        v_skill_id,
        (v_skill - 'progressionOrder' - 'ipMultiplier')
          || jsonb_build_object(
            'level',
            CASE
              WHEN COALESCE(v_skill->>'level', '') ~ '^-?[0-9]{1,4}$'
                THEN LEAST(10, GREATEST(0, (v_skill->>'level')::integer))
              ELSE 0
            END,
            'ipMultiplier', v_multiplier,
            'progressionOrder', v_skill_order
          )
      );
    END LOOP;
  END IF;

  IF NOT p_import_legacy_ip THEN
    SELECT COALESCE(
      SUM((skill.value->>'level')::integer * (skill.value->>'ipMultiplier')::integer),
      0
    )
    INTO v_starting_skill_points
    FROM jsonb_each(v_skill_ranks) AS skill(key, value);
    IF v_starting_skill_points > 86 THEN
      RAISE EXCEPTION 'New Player Characters cannot exceed the 86-point starting Skill budget.';
    END IF;
  END IF;

  v_role_id := btrim(
    regexp_replace(
      lower(trim(COALESCE(v_character.character_data->'profile'->>'role', ''))),
      '[^a-z0-9]+',
      '_',
      'g'
    ),
    '_'
  );

  IF v_role_id <> '' THEN
    SELECT *
    INTO v_role
    FROM public.character_progression_role_rules
    WHERE role_id = v_role_id;

    IF FOUND THEN
      v_role_ranks := jsonb_build_object(
        v_role.role_id,
        jsonb_build_object(
          'roleId', v_role.role_id,
          'roleName', v_role.role_name,
          'abilityName', v_role.ability_name,
          'rank',
          CASE
            WHEN NOT p_import_legacy_ip THEN 4
            WHEN COALESCE(v_character.character_data->'profile'->>'roleAbilityRank', '') ~ '^-?[0-9]{1,4}$'
              THEN LEAST(
                10,
                GREATEST(
                  0,
                  (v_character.character_data->'profile'->>'roleAbilityRank')::integer
                )
              )
            ELSE 4
          END,
          'acquisitionOrder', 1,
          'acquiredAt', COALESCE(v_character.created_at, now())
        )
      );
    END IF;
  END IF;

  INSERT INTO public.character_progression (
    character_id,
    campaign_id,
    available_ip,
    total_earned_ip,
    total_spent_ip,
    skill_ranks,
    role_ranks
  )
  VALUES (
    v_character.id,
    v_character.campaign_id,
    v_legacy_ip,
    v_legacy_ip,
    0,
    v_skill_ranks,
    v_role_ranks
  )
  ON CONFLICT (character_id) DO NOTHING;

  v_inserted := FOUND;
  IF NOT v_inserted THEN
    RETURN;
  END IF;

  IF v_legacy_ip > 0 THEN
    v_opening_description :=
      'Opening balance imported from the character sheet during progression setup.';

    INSERT INTO public.character_progression_transactions (
      campaign_id,
      character_id,
      amount_ip,
      transaction_type,
      description,
      resulting_balance
    )
    VALUES (
      v_character.campaign_id,
      v_character.id,
      v_legacy_ip,
      'opening_balance',
      v_opening_description,
      v_legacy_ip
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public._sync_character_progression_to_sheet()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_progress public.character_progression%ROWTYPE;
  v_primary_role jsonb;
  v_profile jsonb;
  v_lifepath jsonb;
  v_skill_array jsonb;
BEGIN
  IF NEW.character_type <> 'pc' OR NEW.character_data IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT *
  INTO v_progress
  FROM public.character_progression
  WHERE character_id = NEW.id
    AND campaign_id = NEW.campaign_id;

  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      (skill.value - 'ipMultiplier' - 'progressionOrder')
      ORDER BY COALESCE((skill.value->>'progressionOrder')::integer, 0)
    ),
    '[]'::jsonb
  )
  INTO v_skill_array
  FROM jsonb_each(v_progress.skill_ranks) AS skill(key, value);

  v_profile := CASE
    WHEN jsonb_typeof(NEW.character_data->'profile') = 'object'
      THEN NEW.character_data->'profile'
    ELSE '{}'::jsonb
  END;
  v_lifepath := CASE
    WHEN jsonb_typeof(NEW.character_data->'lifepath') = 'object'
      THEN NEW.character_data->'lifepath'
    ELSE '{}'::jsonb
  END;
  v_lifepath := jsonb_set(
    v_lifepath,
    '{improvementPoints}',
    to_jsonb(v_progress.available_ip),
    true
  );

  SELECT role.value
  INTO v_primary_role
  FROM jsonb_each(v_progress.role_ranks) AS role(key, value)
  WHERE COALESCE((role.value->>'acquisitionOrder')::integer, 0) = 1
  LIMIT 1;

  IF v_primary_role IS NOT NULL THEN
    v_profile := jsonb_set(v_profile, '{role}', to_jsonb(v_primary_role->>'roleName'), true);
    v_profile := jsonb_set(v_profile, '{roleAbility}', to_jsonb(v_primary_role->>'abilityName'), true);
    v_profile := jsonb_set(v_profile, '{roleAbilityRank}', to_jsonb((v_primary_role->>'rank')::integer), true);
  END IF;

  NEW.character_data := jsonb_set(
    NEW.character_data,
    '{profile}',
    v_profile,
    true
  );
  NEW.character_data := jsonb_set(
    NEW.character_data,
    '{lifepath}',
    v_lifepath,
    true
  );
  NEW.character_data := jsonb_set(
    NEW.character_data,
    '{skills}',
    COALESCE(v_skill_array, '[]'::jsonb),
    true
  );

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public._trg_initialize_character_progression()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_import_legacy boolean;
BEGIN
  v_import_legacy := TG_OP = 'UPDATE';
  IF NEW.character_type = 'pc' THEN
    PERFORM public._initialize_character_progression(NEW.id, v_import_legacy);
    UPDATE public.campaign_characters
    SET character_data = character_data,
        updated_at = now()
    WHERE id = NEW.id
      AND campaign_id = NEW.campaign_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public._trg_sync_character_progression_to_sheet()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.campaign_characters
  SET character_data = character_data,
      updated_at = now()
  WHERE id = NEW.character_id
    AND campaign_id = NEW.campaign_id
    AND character_type = 'pc';
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.purchase_character_skill_rank(
  p_campaign_id uuid,
  p_character_id uuid,
  p_skill_id text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member_role text;
  v_progress public.character_progression%ROWTYPE;
  v_request public.character_progression_requests%ROWTYPE;
  v_skill jsonb;
  v_rank integer;
  v_multiplier integer;
  v_cost integer;
  v_response jsonb;
BEGIN
  IF v_uid IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Authentication and an idempotency key are required.';
  END IF;

  SELECT role INTO v_member_role
  FROM public.campaign_members
  WHERE campaign_id = p_campaign_id AND user_id = v_uid;

  IF NOT FOUND OR lower(trim(v_member_role)) <> 'player' THEN
    RAISE EXCEPTION 'Only a campaign player can spend IP.';
  END IF;

  INSERT INTO public.character_progression_requests (
    idempotency_key, campaign_id, actor_user_id, operation
  )
  VALUES (p_idempotency_key, p_campaign_id, v_uid, 'skill_improvement')
  ON CONFLICT (idempotency_key) DO NOTHING;

  IF NOT FOUND THEN
    SELECT * INTO v_request
    FROM public.character_progression_requests
    WHERE idempotency_key = p_idempotency_key;

    IF v_request.campaign_id <> p_campaign_id
       OR v_request.actor_user_id <> v_uid
       OR v_request.operation <> 'skill_improvement' THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different request.';
    END IF;

    IF v_request.response IS NULL THEN
      RAISE EXCEPTION 'The original request did not complete successfully.';
    END IF;
    RETURN v_request.response;
  END IF;

  PERFORM 1
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
    AND cc.character_type = 'pc'
    AND cc.owner_user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'You can only improve a Player Character you own in this campaign.';
  END IF;

  SELECT * INTO v_progress
  FROM public.character_progression
  WHERE character_id = p_character_id
    AND campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character progression has not been initialized.';
  END IF;

  v_skill := v_progress.skill_ranks->p_skill_id;
  IF v_skill IS NULL THEN
    RAISE EXCEPTION 'The requested Skill is not part of this character.';
  END IF;

  v_rank := COALESCE((v_skill->>'level')::integer, 0);
  v_multiplier := COALESCE((v_skill->>'ipMultiplier')::integer, 1);
  IF v_rank < 0 OR v_rank >= 10 OR v_multiplier NOT IN (1, 2) THEN
    RAISE EXCEPTION 'The Skill cannot be improved further.';
  END IF;

  v_cost := (v_rank + 1) * 20 * v_multiplier;
  IF v_progress.available_ip < v_cost THEN
    RAISE EXCEPTION 'Insufficient Improvement Points.';
  END IF;

  v_skill := jsonb_set(v_skill, '{level}', to_jsonb(v_rank + 1), true);
  UPDATE public.character_progression
  SET available_ip = available_ip - v_cost,
      total_spent_ip = total_spent_ip + v_cost,
      skill_ranks = jsonb_set(skill_ranks, ARRAY[p_skill_id], v_skill, false),
      updated_at = now()
  WHERE character_id = p_character_id;

  INSERT INTO public.character_progression_transactions (
    request_id, campaign_id, character_id, actor_user_id, amount_ip,
    transaction_type, description, skill_id, rank_from, rank_to, resulting_balance
  )
  VALUES (
    p_idempotency_key, p_campaign_id, p_character_id, v_uid, -v_cost,
    'skill_improvement',
    'Improved ' || COALESCE(v_skill->>'name', p_skill_id) || ' to Rank ' || (v_rank + 1),
    p_skill_id, v_rank, v_rank + 1, v_progress.available_ip - v_cost
  );

  v_response := jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'skill_id', p_skill_id,
    'rank', v_rank + 1,
    'cost_ip', v_cost,
    'available_ip', v_progress.available_ip - v_cost
  );
  UPDATE public.character_progression_requests
  SET response = v_response
  WHERE idempotency_key = p_idempotency_key;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public.purchase_character_role_rank(
  p_campaign_id uuid,
  p_character_id uuid,
  p_role_id text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member_role text;
  v_progress public.character_progression%ROWTYPE;
  v_request public.character_progression_requests%ROWTYPE;
  v_role jsonb;
  v_rank integer;
  v_cost integer;
  v_response jsonb;
BEGIN
  IF v_uid IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Authentication and an idempotency key are required.';
  END IF;

  SELECT role INTO v_member_role
  FROM public.campaign_members
  WHERE campaign_id = p_campaign_id AND user_id = v_uid;
  IF NOT FOUND OR lower(trim(v_member_role)) <> 'player' THEN
    RAISE EXCEPTION 'Only a campaign player can spend IP.';
  END IF;

  INSERT INTO public.character_progression_requests (
    idempotency_key, campaign_id, actor_user_id, operation
  )
  VALUES (p_idempotency_key, p_campaign_id, v_uid, 'role_ability_improvement')
  ON CONFLICT (idempotency_key) DO NOTHING;
  IF NOT FOUND THEN
    SELECT * INTO v_request
    FROM public.character_progression_requests
    WHERE idempotency_key = p_idempotency_key;
    IF v_request.campaign_id <> p_campaign_id
       OR v_request.actor_user_id <> v_uid
       OR v_request.operation <> 'role_ability_improvement' THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different request.';
    END IF;
    IF v_request.response IS NULL THEN
      RAISE EXCEPTION 'The original request did not complete successfully.';
    END IF;
    RETURN v_request.response;
  END IF;

  PERFORM 1
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
    AND cc.character_type = 'pc'
    AND cc.owner_user_id = v_uid
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'You can only improve a Player Character you own in this campaign.';
  END IF;

  SELECT * INTO v_progress
  FROM public.character_progression
  WHERE character_id = p_character_id
    AND campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character progression has not been initialized.';
  END IF;

  v_role := v_progress.role_ranks->p_role_id;
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'That Role has not been acquired.';
  END IF;

  v_rank := COALESCE((v_role->>'rank')::integer, 0);
  IF v_rank < 0 OR v_rank >= 10 THEN
    RAISE EXCEPTION 'The Role Ability cannot be improved further.';
  END IF;

  v_cost := (v_rank + 1) * 60;
  IF v_progress.available_ip < v_cost THEN
    RAISE EXCEPTION 'Insufficient Improvement Points.';
  END IF;

  v_role := jsonb_set(v_role, '{rank}', to_jsonb(v_rank + 1), true);
  UPDATE public.character_progression
  SET available_ip = available_ip - v_cost,
      total_spent_ip = total_spent_ip + v_cost,
      role_ranks = jsonb_set(role_ranks, ARRAY[p_role_id], v_role, false),
      updated_at = now()
  WHERE character_id = p_character_id;

  INSERT INTO public.character_progression_transactions (
    request_id, campaign_id, character_id, actor_user_id, amount_ip,
    transaction_type, description, role_id, rank_from, rank_to, resulting_balance
  )
  VALUES (
    p_idempotency_key, p_campaign_id, p_character_id, v_uid, -v_cost,
    'role_ability_improvement',
    'Improved ' || COALESCE(v_role->>'roleName', p_role_id) ||
      ' Role Ability to Rank ' || (v_rank + 1),
    p_role_id, v_rank, v_rank + 1, v_progress.available_ip - v_cost
  );

  v_response := jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'role_id', p_role_id,
    'rank', v_rank + 1,
    'cost_ip', v_cost,
    'available_ip', v_progress.available_ip - v_cost
  );
  UPDATE public.character_progression_requests
  SET response = v_response
  WHERE idempotency_key = p_idempotency_key;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public.acquire_campaign_character_role(
  p_campaign_id uuid,
  p_character_id uuid,
  p_role_id text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member_role text;
  v_progress public.character_progression%ROWTYPE;
  v_request public.character_progression_requests%ROWTYPE;
  v_new_role public.character_progression_role_rules%ROWTYPE;
  v_latest_rank integer;
  v_next_order integer;
  v_response jsonb;
BEGIN
  IF v_uid IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Authentication and an idempotency key are required.';
  END IF;

  SELECT role INTO v_member_role
  FROM public.campaign_members
  WHERE campaign_id = p_campaign_id AND user_id = v_uid;
  IF NOT FOUND OR lower(trim(v_member_role)) <> 'player' THEN
    RAISE EXCEPTION 'Only a campaign player can acquire a Role.';
  END IF;

  INSERT INTO public.character_progression_requests (
    idempotency_key, campaign_id, actor_user_id, operation
  )
  VALUES (p_idempotency_key, p_campaign_id, v_uid, 'multiclassing')
  ON CONFLICT (idempotency_key) DO NOTHING;
  IF NOT FOUND THEN
    SELECT * INTO v_request
    FROM public.character_progression_requests
    WHERE idempotency_key = p_idempotency_key;
    IF v_request.campaign_id <> p_campaign_id
       OR v_request.actor_user_id <> v_uid
       OR v_request.operation <> 'multiclassing' THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different request.';
    END IF;
    IF v_request.response IS NULL THEN
      RAISE EXCEPTION 'The original request did not complete successfully.';
    END IF;
    RETURN v_request.response;
  END IF;

  PERFORM 1
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
    AND cc.character_type = 'pc'
    AND cc.owner_user_id = v_uid
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'You can only advance a Player Character you own in this campaign.';
  END IF;

  SELECT * INTO v_progress
  FROM public.character_progression
  WHERE character_id = p_character_id
    AND campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Character progression has not been initialized.';
  END IF;

  IF v_progress.role_ranks ? p_role_id THEN
    RAISE EXCEPTION 'The character already has that Role.';
  END IF;

  SELECT COALESCE((role.value->>'rank')::integer, 0)
  INTO v_latest_rank
  FROM jsonb_each(v_progress.role_ranks) AS role(key, value)
  ORDER BY COALESCE((role.value->>'acquisitionOrder')::integer, 0) DESC
  LIMIT 1;

  IF v_latest_rank IS NULL OR v_latest_rank < 4 THEN
    RAISE EXCEPTION 'Reach Rank 4 in the newest Role Ability before acquiring another Role.';
  END IF;

  SELECT * INTO v_new_role
  FROM public.character_progression_role_rules
  WHERE role_id = p_role_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown Role.';
  END IF;
  IF v_progress.available_ip < 60 THEN
    RAISE EXCEPTION 'Insufficient Improvement Points.';
  END IF;

  SELECT COALESCE(MAX((role.value->>'acquisitionOrder')::integer), 0) + 1
  INTO v_next_order
  FROM jsonb_each(v_progress.role_ranks) AS role(key, value);

  UPDATE public.character_progression
  SET available_ip = available_ip - 60,
      total_spent_ip = total_spent_ip + 60,
      role_ranks = jsonb_set(
        role_ranks,
        ARRAY[p_role_id],
        jsonb_build_object(
          'roleId', v_new_role.role_id,
          'roleName', v_new_role.role_name,
          'abilityName', v_new_role.ability_name,
          'rank', 1,
          'acquisitionOrder', v_next_order,
          'acquiredAt', now()
        ),
        true
      ),
      updated_at = now()
  WHERE character_id = p_character_id;

  INSERT INTO public.character_progression_transactions (
    request_id, campaign_id, character_id, actor_user_id, amount_ip,
    transaction_type, description, role_id, rank_from, rank_to, resulting_balance
  )
  VALUES (
    p_idempotency_key, p_campaign_id, p_character_id, v_uid, -60,
    'multiclassing',
    'Acquired ' || v_new_role.role_name || ' at Rank 1',
    p_role_id, 0, 1, v_progress.available_ip - 60
  );

  v_response := jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'role_id', p_role_id,
    'rank', 1,
    'cost_ip', 60,
    'available_ip', v_progress.available_ip - 60
  );
  UPDATE public.character_progression_requests
  SET response = v_response
  WHERE idempotency_key = p_idempotency_key;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public.gm_award_campaign_character_ip(
  p_campaign_id uuid,
  p_awards jsonb,
  p_reward_category text,
  p_description text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member_role text;
  v_request public.character_progression_requests%ROWTYPE;
  v_award jsonb;
  v_character_id uuid;
  v_amount integer;
  v_description text;
  v_balance integer;
  v_result jsonb := '[]'::jsonb;
  v_response jsonb;
BEGIN
  IF v_uid IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Authentication and an idempotency key are required.';
  END IF;

  SELECT role INTO v_member_role
  FROM public.campaign_members
  WHERE campaign_id = p_campaign_id AND user_id = v_uid;
  IF NOT FOUND OR lower(trim(v_member_role)) <> 'gm' THEN
    RAISE EXCEPTION 'Only the campaign GM can award IP.';
  END IF;

  IF p_awards IS NULL OR jsonb_typeof(p_awards) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Awards must be provided as a JSON array.';
  END IF;
  IF jsonb_array_length(p_awards) = 0
     OR jsonb_array_length(p_awards) > 100 THEN
    RAISE EXCEPTION 'Provide between one and 100 character awards.';
  END IF;
  IF p_reward_category IS NULL OR p_reward_category NOT IN (
    'mission_completion', 'combat_contribution', 'social_contribution',
    'exploration', 'roleplaying', 'custom_gm_reward'
  ) THEN
    RAISE EXCEPTION 'Invalid IP reward category.';
  END IF;
  IF length(trim(COALESCE(p_description, ''))) < 1
     OR length(p_description) > 500 THEN
    RAISE EXCEPTION 'A description between 1 and 500 characters is required.';
  END IF;

  INSERT INTO public.character_progression_requests (
    idempotency_key, campaign_id, actor_user_id, operation
  )
  VALUES (p_idempotency_key, p_campaign_id, v_uid, 'gm_award')
  ON CONFLICT (idempotency_key) DO NOTHING;
  IF NOT FOUND THEN
    SELECT * INTO v_request
    FROM public.character_progression_requests
    WHERE idempotency_key = p_idempotency_key;
    IF v_request.campaign_id <> p_campaign_id
       OR v_request.actor_user_id <> v_uid
       OR v_request.operation <> 'gm_award' THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different request.';
    END IF;
    IF v_request.response IS NULL THEN
      RAISE EXCEPTION 'The original request did not complete successfully.';
    END IF;
    RETURN v_request.response;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM (
      SELECT value->>'character_id' AS character_id, count(*) AS entry_count
      FROM jsonb_array_elements(p_awards)
      GROUP BY value->>'character_id'
    ) duplicate_awards
    WHERE duplicate_awards.entry_count > 1
  ) THEN
    RAISE EXCEPTION 'Each character may appear only once in an award request.';
  END IF;

  FOR v_award IN
    SELECT value
    FROM jsonb_array_elements(p_awards)
    ORDER BY value->>'character_id'
  LOOP
    v_character_id := (v_award->>'character_id')::uuid;
    IF COALESCE(v_award->>'amount', '') !~ '^[1-9][0-9]{0,8}$' THEN
      RAISE EXCEPTION 'Each award must be a positive whole number of IP.';
    END IF;
    v_amount := (v_award->>'amount')::integer;
    v_description := COALESCE(NULLIF(trim(v_award->>'description'), ''), trim(p_description));
    IF length(v_description) > 500 THEN
      RAISE EXCEPTION 'Each award description must be no more than 500 characters.';
    END IF;

    PERFORM 1
    FROM public.campaign_characters cc
    JOIN public.character_progression cp
      ON cp.character_id = cc.id
     AND cp.campaign_id = cc.campaign_id
    WHERE cc.id = v_character_id
      AND cc.campaign_id = p_campaign_id
      AND cc.character_type = 'pc'
    FOR UPDATE OF cp;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Every recipient must be an initialized Player Character in this campaign.';
    END IF;

    UPDATE public.character_progression
    SET available_ip = available_ip + v_amount,
        total_earned_ip = total_earned_ip + v_amount,
        updated_at = now()
    WHERE character_id = v_character_id
      AND campaign_id = p_campaign_id
    RETURNING available_ip INTO v_balance;

    INSERT INTO public.character_progression_transactions (
      request_id, campaign_id, character_id, actor_user_id, amount_ip,
      transaction_type, reward_category, description, resulting_balance
    )
    VALUES (
      p_idempotency_key, p_campaign_id, v_character_id, v_uid, v_amount,
      'ip_reward', p_reward_category, v_description, v_balance
    );

    v_result := v_result || jsonb_build_array(
      jsonb_build_object(
        'character_id', v_character_id,
        'amount_ip', v_amount,
        'available_ip', v_balance
      )
    );
  END LOOP;

  v_response := jsonb_build_object('success', true, 'awards', v_result);
  UPDATE public.character_progression_requests
  SET response = v_response
  WHERE idempotency_key = p_idempotency_key;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public.gm_adjust_character_ip(
  p_campaign_id uuid,
  p_character_id uuid,
  p_amount integer,
  p_description text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member_role text;
  v_request public.character_progression_requests%ROWTYPE;
  v_balance integer;
  v_earned_delta integer;
  v_spent_delta integer;
  v_response jsonb;
BEGIN
  IF v_uid IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Authentication and an idempotency key are required.';
  END IF;
  IF p_amount IS NULL OR p_amount = 0
     OR p_amount < -999999999 OR p_amount > 999999999
     OR length(trim(COALESCE(p_description, ''))) < 1
     OR length(p_description) > 500 THEN
    RAISE EXCEPTION 'A non-zero adjustment and a description are required.';
  END IF;

  SELECT role INTO v_member_role
  FROM public.campaign_members
  WHERE campaign_id = p_campaign_id AND user_id = v_uid;
  IF NOT FOUND OR lower(trim(v_member_role)) <> 'gm' THEN
    RAISE EXCEPTION 'Only the campaign GM can adjust IP.';
  END IF;

  INSERT INTO public.character_progression_requests (
    idempotency_key, campaign_id, actor_user_id, operation
  )
  VALUES (p_idempotency_key, p_campaign_id, v_uid, 'gm_adjustment')
  ON CONFLICT (idempotency_key) DO NOTHING;
  IF NOT FOUND THEN
    SELECT * INTO v_request
    FROM public.character_progression_requests
    WHERE idempotency_key = p_idempotency_key;
    IF v_request.campaign_id <> p_campaign_id
       OR v_request.actor_user_id <> v_uid
       OR v_request.operation <> 'gm_adjustment' THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different request.';
    END IF;
    IF v_request.response IS NULL THEN
      RAISE EXCEPTION 'The original request did not complete successfully.';
    END IF;
    RETURN v_request.response;
  END IF;

  PERFORM 1
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
    AND cc.character_type = 'pc'
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recipient must be a Player Character in this campaign.';
  END IF;

  IF p_amount > 0 THEN
    v_earned_delta := p_amount;
    v_spent_delta := 0;
  ELSE
    v_earned_delta := 0;
    v_spent_delta := -p_amount;
  END IF;

  UPDATE public.character_progression
  SET available_ip = available_ip + p_amount,
      total_earned_ip = total_earned_ip + v_earned_delta,
      total_spent_ip = total_spent_ip + v_spent_delta,
      updated_at = now()
  WHERE character_id = p_character_id
    AND campaign_id = p_campaign_id
    AND available_ip + p_amount >= 0
  RETURNING available_ip INTO v_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Progression is unavailable or the adjustment would make IP negative.';
  END IF;

  INSERT INTO public.character_progression_transactions (
    request_id, campaign_id, character_id, actor_user_id, amount_ip,
    transaction_type, description, resulting_balance
  )
  VALUES (
    p_idempotency_key, p_campaign_id, p_character_id, v_uid, p_amount,
    'gm_adjustment', trim(p_description), v_balance
  );

  v_response := jsonb_build_object(
    'success', true,
    'character_id', p_character_id,
    'amount_ip', p_amount,
    'available_ip', v_balance
  );
  UPDATE public.character_progression_requests
  SET response = v_response
  WHERE idempotency_key = p_idempotency_key;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public._set_marketplace_source_price()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.source_price IS NULL THEN
    NEW.source_price := NEW.price;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.skip_campaign_marketplace_24h_choice(
  p_campaign_id uuid,
  p_roll_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_snapshot_id uuid;
BEGIN
  IF v_user_id IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_user_id) THEN
    RAISE EXCEPTION 'Only the campaign GM can skip a 24 Hour Market choice.'
      USING ERRCODE = '42501';
  END IF;

  SELECT r.snapshot_id INTO v_snapshot_id
  FROM public.campaign_marketplace_24h_rolls r
  JOIN public.campaign_marketplace_24h_snapshots s ON s.id = r.snapshot_id
  WHERE r.id = p_roll_id
    AND r.campaign_id = p_campaign_id
    AND s.status = 'active'
    AND s.expires_at > now();
  IF v_snapshot_id IS NULL THEN
    RAISE EXCEPTION 'Expired market history cannot be changed.';
  END IF;

  UPDATE public.campaign_marketplace_24h_rolls
  SET outcome = 'gm_choice_skipped',
      resolved_by = v_user_id,
      resolved_at = now()
  WHERE id = p_roll_id
    AND campaign_id = p_campaign_id
    AND outcome = 'gm_choice_pending';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This GM Choice is no longer unresolved.';
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.reroll_campaign_marketplace_24h(
  p_campaign_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL
     OR p_campaign_id IS NULL
     OR NOT COALESCE(public._is_user_campaign_gm(p_campaign_id, v_user_id), false) THEN
    RAISE EXCEPTION 'Only the selected campaign GM can reroll its 24 Hour Market.'
      USING ERRCODE = '42501';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_campaign_id::text, 24));

  UPDATE public.campaign_marketplace_24h_snapshots
  SET status = 'expired'
  WHERE campaign_id = p_campaign_id
    AND status = 'active';

  RETURN public.get_or_generate_campaign_marketplace_24h(p_campaign_id);
END;
$$;

CREATE OR REPLACE FUNCTION public._set_campaign_marketplace_24h_entry_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_item_name text;
  v_item_type text;
  v_item_category text;
  v_rarity text;
  v_stock integer;
BEGIN
  IF NEW.stock_is_gm_set THEN
    RETURN NEW;
  END IF;

  SELECT item_name, item_type, item_data->>'category', item_data->>'rarity'
    INTO v_item_name, v_item_type, v_item_category, v_rarity
  FROM public.campaign_marketplace_items
  WHERE id = NEW.merchandise_id;

  IF lower(COALESCE(v_item_type, '')) LIKE '%exotic%'
     OR lower(COALESCE(v_item_name, '')) LIKE '%exotic%'
     OR lower(COALESCE(v_rarity, '')) LIKE '%exotic%' THEN
    v_stock := 1;
  ELSIF lower(COALESCE(v_item_type, '')) LIKE '%ammo%'
     OR lower(COALESCE(v_item_type, '')) LIKE '%ammunition%'
     OR lower(COALESCE(v_item_name, '')) LIKE '%ammo%'
     OR lower(COALESCE(v_item_name, '')) LIKE '%ammunition%'
     OR lower(COALESCE(v_item_category, '')) IN ('ammo', 'ammunition') THEN
    v_stock := floor(random() * 11)::integer + 10;
  ELSIF NEW.source_price < 50 THEN
    v_stock := floor(random() * 11)::integer + 10;
  ELSE
    v_stock := floor(random() * 8)::integer + 2;
  END IF;

  NEW.initial_stock := v_stock;
  NEW.remaining_stock := v_stock;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_campaign_marketplace_24h_choice_with_stock(
  p_campaign_id uuid,
  p_roll_id uuid,
  p_merchandise_id uuid,
  p_stock_quantity integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_roll public.campaign_marketplace_24h_rolls%ROWTYPE;
  v_item public.campaign_marketplace_items%ROWTYPE;
  v_entry_id uuid;
  v_item_category text;
BEGIN
  IF v_user_id IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_user_id) THEN
    RAISE EXCEPTION 'Only the campaign GM can resolve a 24 Hour Market choice.'
      USING ERRCODE = '42501';
  END IF;
  IF p_stock_quantity IS NULL OR p_stock_quantity < 1 THEN
    RAISE EXCEPTION 'GM-selected stock quantity must be at least one.';
  END IF;

  SELECT * INTO v_roll
  FROM public.campaign_marketplace_24h_rolls
  WHERE id = p_roll_id AND campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND OR v_roll.outcome <> 'gm_choice_pending' THEN
    RAISE EXCEPTION 'This GM Choice is no longer unresolved.';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM public.campaign_marketplace_24h_snapshots s
    WHERE s.id = v_roll.snapshot_id
      AND s.campaign_id = p_campaign_id
      AND s.status = 'active'
      AND s.expires_at > now()
  ) THEN
    RAISE EXCEPTION 'Expired market history cannot be changed.';
  END IF;

  SELECT * INTO v_item
  FROM public.campaign_marketplace_items
  WHERE id = p_merchandise_id
    AND campaign_id = p_campaign_id
    AND is_available = true
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected merchandise is unavailable in this campaign.';
  END IF;

  v_item_category := CASE v_roll.category_key
    WHEN 'food_drugs' THEN 'consumables'
    WHEN 'personal_electronics' THEN 'gear'
    WHEN 'weapons_armor' THEN NULL
    WHEN 'cyberware' THEN 'cyberware'
    WHEN 'clothing_fashionware' THEN 'clothing'
    WHEN 'survival_gear' THEN 'gear'
    ELSE NULL
  END;

  IF NOT (
    (
      v_roll.category_key = 'weapons_armor'
      AND (
        lower(COALESCE(v_item.item_data->>'category', '')) IN ('weapons', 'weapon', 'armor')
        OR lower(v_item.item_type) LIKE '%attachment%'
        OR lower(v_item.item_type) LIKE '%ammunition%'
        OR lower(v_item.item_type) LIKE '%ammo%'
      )
    )
    OR (
      v_roll.category_key <> 'weapons_armor'
      AND lower(COALESCE(v_item.item_data->>'category', '')) = v_item_category
    )
  )
  OR COALESCE(v_item.source_price, v_item.price) < COALESCE(v_roll.price_min, 0)
  OR (v_roll.price_max IS NOT NULL AND COALESCE(v_item.source_price, v_item.price) > v_roll.price_max)
  OR (
    COALESCE(v_roll.match_data->>'itemType', '') <> ''
    AND lower(v_item.item_type) <> lower(v_roll.match_data->>'itemType')
  )
  OR (
    v_roll.item_name IS NOT NULL
    AND lower(trim(v_item.item_name)) <> lower(trim(v_roll.item_name))
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements_text(
        CASE
          WHEN jsonb_typeof(v_roll.match_data->'itemTypes') = 'array'
            THEN v_roll.match_data->'itemTypes'
          ELSE '[]'::jsonb
        END
      ) AS match_reference(value)
      WHERE lower(trim(match_reference.value)) IN (
        lower(trim(COALESCE(v_item.item_name, ''))),
        lower(trim(COALESCE(v_item.item_data->>'weaponType', ''))),
        lower(trim(COALESCE(v_item.item_data->'specs'->>'weapon type', ''))),
        lower(trim(COALESCE(v_item.item_data->>'style', '')))
      )
    )
  ) THEN
    RAISE EXCEPTION 'Selected merchandise does not satisfy this source result.';
  END IF;

  INSERT INTO public.campaign_marketplace_24h_entries AS existing (
    campaign_id, snapshot_id, merchandise_id, source_price, selling_price,
    initial_stock, remaining_stock, stock_is_gm_set, merchandise_snapshot
  )
  VALUES (
    p_campaign_id, v_roll.snapshot_id, v_item.id,
    COALESCE(v_item.source_price, v_item.price),
    round(COALESCE(v_item.source_price, v_item.price)),
    p_stock_quantity, p_stock_quantity, true,
    jsonb_build_object(
      'id', v_item.id,
      'item_name', v_item.item_name,
      'item_type', v_item.item_type,
      'description', COALESCE(v_item.description, ''),
      'category', v_item.item_data->>'category',
      'price', v_item.price,
      'image_url', v_item.image_url,
      'item_data', COALESCE(v_item.item_data, '{}'::jsonb)
    )
  )
  ON CONFLICT (snapshot_id, merchandise_id) DO UPDATE
  SET initial_stock = existing.initial_stock + EXCLUDED.initial_stock,
      remaining_stock = existing.remaining_stock + EXCLUDED.remaining_stock,
      stock_is_gm_set = true
  RETURNING id INTO v_entry_id;
  IF v_entry_id IS NULL THEN
    SELECT id INTO v_entry_id
    FROM public.campaign_marketplace_24h_entries
    WHERE snapshot_id = v_roll.snapshot_id AND merchandise_id = v_item.id;
  END IF;

  INSERT INTO public.campaign_marketplace_24h_roll_matches (roll_id, entry_id)
  VALUES (v_roll.id, v_entry_id)
  ON CONFLICT DO NOTHING;

  UPDATE public.campaign_marketplace_24h_rolls
  SET outcome = 'gm_choice_resolved',
      selected_merchandise_id = v_item.id,
      resolved_by = v_user_id,
      resolved_at = now()
  WHERE id = v_roll.id;

  RETURN jsonb_build_object('success', true, 'entry_id', v_entry_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_campaign_marketplace_24h_choice(
  p_campaign_id uuid,
  p_roll_id uuid,
  p_merchandise_id uuid
)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.resolve_campaign_marketplace_24h_choice_with_stock(
    p_campaign_id, p_roll_id, p_merchandise_id, 1
  );
$$;

CREATE OR REPLACE FUNCTION public.seed_campaign_marketplace_catalog(
  p_campaign_id uuid,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_total integer;
  v_inserted integer;
  v_imported_categories jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to seed a Marketplace catalog.'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.campaign_members cm
    WHERE cm.campaign_id = p_campaign_id
      AND cm.user_id = v_user_id
      AND lower(trim(COALESCE(cm.role, ''))) = 'gm'
  ) THEN
    RAISE EXCEPTION 'Only the GM of the selected campaign can seed its Marketplace.'
      USING ERRCODE = '42501';
  END IF;

  IF p_campaign_id IS NULL
     OR p_items IS NULL
     OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0
     OR jsonb_array_length(p_items) > 5000 THEN
    RAISE EXCEPTION 'A campaign and between 1 and 5000 catalog items are required.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items) AS item(
      "sourceId" text,
      "seedCategory" text,
      "itemName" text,
      "itemType" text,
      category text,
      description text,
      price numeric,
      "itemData" jsonb,
      "imageUrl" text,
      "isAvailable" boolean
    )
    WHERE NULLIF(trim(item."sourceId"), '') IS NULL
       OR length(item."sourceId") > 200
       OR item."seedCategory" IS NULL
       OR item."seedCategory" NOT IN (
         'weapons',
         'armor',
         'cyberware',
         'clothing_fashion',
         'gear_general',
         'ammunition_accessories',
         'medical_consumables',
         'miscellaneous'
       )
       OR NULLIF(trim(item."itemName"), '') IS NULL
       OR NULLIF(trim(item."itemType"), '') IS NULL
       OR item.category IS NULL
       OR item.category NOT IN (
         'weapons',
         'armor',
         'clothing',
         'gear',
         'cyberware',
         'consumables',
         'vehicles',
         'other'
       )
       OR item.description IS NULL
       OR item.price IS NULL
       OR item.price < 0
       OR item."itemData" IS NULL
       OR jsonb_typeof(item."itemData") <> 'object'
       OR item."isAvailable" IS NULL
  ) THEN
    RAISE EXCEPTION 'Catalog contains an item with invalid or incomplete fields.';
  END IF;

  IF (
    SELECT count(*) <> count(DISTINCT item."sourceId")
    FROM jsonb_to_recordset(p_items) AS item("sourceId" text)
  ) THEN
    RAISE EXCEPTION 'Catalog source identifiers must be unique within an import.';
  END IF;

  v_total := jsonb_array_length(p_items);

  WITH parsed AS (
    SELECT
      trim(item."sourceId") AS source_id,
      item."seedCategory" AS seed_category,
      trim(item."itemName") AS item_name,
      trim(item."itemType") AS item_type,
      item.category,
      trim(item.description) AS description,
      round(item.price)::integer AS price,
      item."itemData" AS item_data,
      NULLIF(trim(item."imageUrl"), '') AS image_url,
      item."isAvailable" AS is_available
    FROM jsonb_to_recordset(p_items) AS item(
      "sourceId" text,
      "seedCategory" text,
      "itemName" text,
      "itemType" text,
      category text,
      description text,
      price numeric,
      "itemData" jsonb,
      "imageUrl" text,
      "isAvailable" boolean
    )
  ),
  inserted AS (
    INSERT INTO public.campaign_marketplace_items (
      campaign_id,
      item_name,
      item_type,
      description,
      price,
      item_data,
      image_url,
      is_available,
      created_by
    )
    SELECT
      p_campaign_id,
      item.item_name,
      item.item_type,
      item.description,
      item.price,
      item.item_data || jsonb_build_object(
        'category', item.category,
        'catalogSourceId', item.source_id,
        'catalogSeedCategory', item.seed_category
      ),
      item.image_url,
      item.is_available,
      v_user_id
    FROM parsed item
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.campaign_marketplace_items existing
      WHERE existing.campaign_id = p_campaign_id
        AND lower(trim(existing.item_name)) = lower(trim(item.item_name))
        AND lower(COALESCE(existing.item_data ->> 'category', '')) = item.category
        AND NOT (COALESCE(existing.item_data, '{}'::jsonb) ? 'catalogSourceId')
    )
    ON CONFLICT (
      campaign_id,
      (item_data ->> 'catalogSourceId')
    )
    WHERE item_data ? 'catalogSourceId'
    DO NOTHING
    RETURNING item_data ->> 'catalogSeedCategory' AS seed_category
  ),
  inserted_summary AS (
    SELECT count(*)::integer AS inserted_count FROM inserted
  ),
  categories_summary AS (
    SELECT COALESCE(
      jsonb_agg(category ORDER BY category),
      '[]'::jsonb
    ) AS categories
    FROM (
      SELECT DISTINCT seed_category AS category
      FROM inserted
    ) imported_categories
  )
  SELECT inserted_summary.inserted_count, categories_summary.categories
    INTO v_inserted, v_imported_categories
  FROM inserted_summary
  CROSS JOIN categories_summary;

  RETURN jsonb_build_object(
    'inserted_count', v_inserted,
    'skipped_count', v_total - v_inserted,
    'failed_count', 0,
    'imported_categories', v_imported_categories
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.import_campaign_marketplace_24h_source_rows(
  p_campaign_id uuid,
  p_catalog_items jsonb,
  p_rows jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_count integer;
  v_inserted integer;
  v_catalog_result jsonb := '{}'::jsonb;
  v_category_count integer;
BEGIN
  IF v_user_id IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_user_id) THEN
    RAISE EXCEPTION 'Only the selected campaign GM can import 24 Hour Market source rows.'
      USING ERRCODE = '42501';
  END IF;
  IF p_rows IS NULL OR jsonb_typeof(p_rows) <> 'array'
     OR jsonb_array_length(p_rows) < 1 OR jsonb_array_length(p_rows) > 5000 THEN
    RAISE EXCEPTION 'A source-row array containing 1 to 5000 rows is required.';
  END IF;
  IF p_catalog_items IS NOT NULL
     AND (jsonb_typeof(p_catalog_items) <> 'array'
       OR jsonb_array_length(p_catalog_items) > 5000) THEN
    RAISE EXCEPTION 'Catalog items must be an array containing no more than 5000 rows.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_rows) AS r(
      "sourceKey" text,
      "rollMin" integer,
      "rollMax" integer,
      category text,
      "resultText" text,
      "matchKind" text,
      "itemName" text,
      "priceMin" numeric,
      "priceMax" numeric,
      "matchData" jsonb
    )
    WHERE NULLIF(trim(r."sourceKey"), '') IS NULL
       OR r."rollMin" NOT BETWEEN 1 AND 100
       OR r."rollMax" NOT BETWEEN r."rollMin" AND 100
       OR r.category NOT IN (
         'food_drugs', 'personal_electronics', 'weapons_armor',
         'cyberware', 'clothing_fashionware', 'survival_gear'
       )
       OR NULLIF(trim(r."resultText"), '') IS NULL
       OR r."matchKind" NOT IN ('specific', 'generic', 'gm_choice', 'none')
       OR (r."priceMin" IS NOT NULL AND r."priceMin" < 0)
       OR (r."priceMax" IS NOT NULL AND r."priceMax" < 0)
       OR (r."priceMin" IS NOT NULL AND r."priceMax" IS NOT NULL
           AND r."priceMin" > r."priceMax")
       OR (r."matchKind" = 'specific' AND NULLIF(trim(r."itemName"), '') IS NULL)
       OR (r."matchData" IS NOT NULL AND jsonb_typeof(r."matchData") <> 'object')
  ) THEN
    RAISE EXCEPTION 'Source rows contain invalid ranges, categories, or match data.';
  END IF;

  IF (
    SELECT count(*) <> count(DISTINCT r."sourceKey")
    FROM jsonb_to_recordset(p_rows) AS r("sourceKey" text)
  ) THEN
    RAISE EXCEPTION 'Source keys must be unique within an import.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_rows) AS incoming(
      "sourceKey" text,
      "rollMin" integer,
      "rollMax" integer,
      category text
    )
    JOIN jsonb_to_recordset(p_rows) AS other(
      "sourceKey" text,
      "rollMin" integer,
      "rollMax" integer,
      category text
    )
      ON incoming.category = other.category
     AND incoming."sourceKey" < other."sourceKey"
     AND int4range(incoming."rollMin", incoming."rollMax", '[]')
         && int4range(other."rollMin", other."rollMax", '[]')
  ) THEN
    RAISE EXCEPTION 'Source rows contain overlapping d100 ranges for a category.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_rows) AS incoming(
      "sourceKey" text,
      "rollMin" integer,
      "rollMax" integer,
      category text
    )
    JOIN public.campaign_marketplace_24h_source_rows existing
      ON existing.campaign_id = p_campaign_id
     AND existing.category_key = incoming.category
     AND existing.source_key <> incoming."sourceKey"
     AND int4range(existing.roll_min, existing.roll_max, '[]')
         && int4range(incoming."rollMin", incoming."rollMax", '[]')
    WHERE existing.source_key NOT IN (
      SELECT r."sourceKey"
      FROM jsonb_to_recordset(p_rows) AS r("sourceKey" text)
    )
  ) THEN
    RAISE EXCEPTION 'Imported source ranges overlap existing campaign data.';
  END IF;

  IF p_catalog_items IS NOT NULL AND jsonb_array_length(p_catalog_items) > 0 THEN
    v_catalog_result := public.seed_campaign_marketplace_catalog(
      p_campaign_id,
      p_catalog_items
    );
  END IF;

  v_count := jsonb_array_length(p_rows);
  WITH parsed AS (
    SELECT
      trim(r."sourceKey") AS source_key,
      r."rollMin"::smallint AS roll_min,
      r."rollMax"::smallint AS roll_max,
      r.category AS category_key,
      trim(r."resultText") AS result_text,
      r."matchKind" AS match_kind,
      NULLIF(trim(r."itemName"), '') AS item_name,
      r."priceMin" AS price_min,
      r."priceMax" AS price_max,
      COALESCE(r."matchData", '{}'::jsonb) AS match_data
    FROM jsonb_to_recordset(p_rows) AS r(
      "sourceKey" text,
      "rollMin" integer,
      "rollMax" integer,
      category text,
      "resultText" text,
      "matchKind" text,
      "itemName" text,
      "priceMin" numeric,
      "priceMax" numeric,
      "matchData" jsonb
    )
  ),
  upserted AS (
    INSERT INTO public.campaign_marketplace_24h_source_rows (
      campaign_id, source_key, roll_min, roll_max, category_key,
      result_text, match_kind, item_name, price_min, price_max,
      match_data, created_by
    )
    SELECT
      p_campaign_id, source_key, roll_min, roll_max, category_key,
      result_text, match_kind, item_name, price_min, price_max,
      match_data, v_user_id
    FROM parsed
    ON CONFLICT (campaign_id, source_key) DO UPDATE
    SET roll_min = EXCLUDED.roll_min,
        roll_max = EXCLUDED.roll_max,
        category_key = EXCLUDED.category_key,
        result_text = EXCLUDED.result_text,
        match_kind = EXCLUDED.match_kind,
        item_name = EXCLUDED.item_name,
        price_min = EXCLUDED.price_min,
        price_max = EXCLUDED.price_max,
        match_data = EXCLUDED.match_data,
        created_by = EXCLUDED.created_by
    RETURNING 1
  )
  SELECT count(*)::integer INTO v_inserted FROM upserted;

  SELECT count(DISTINCT category_key)::integer
    INTO v_category_count
  FROM public.campaign_marketplace_24h_source_rows
  WHERE campaign_id = p_campaign_id;

  IF v_category_count <> 6 OR EXISTS (
    SELECT category_key
    FROM public.campaign_marketplace_24h_source_rows
    WHERE campaign_id = p_campaign_id
    GROUP BY category_key
    HAVING min(roll_min) <> 1
        OR max(roll_max) <> 100
        OR sum(roll_max - roll_min + 1) <> 100
  ) THEN
    RAISE EXCEPTION 'Each market category must cover every d100 result from 1 through 100 exactly once.';
  END IF;

  RETURN jsonb_build_object(
    'processed_count', v_count,
    'stored_count', v_inserted,
    'catalog_import', v_catalog_result
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_or_generate_campaign_marketplace_24h(
  p_campaign_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_snapshot public.campaign_marketplace_24h_snapshots%ROWTYPE;
  v_roll_count integer;
  v_d100 integer;
  v_roll_index integer;
  v_rule public.campaign_marketplace_24h_source_rows%ROWTYPE;
  v_item public.campaign_marketplace_items%ROWTYPE;
  v_entry_id uuid;
  v_roll_id uuid;
  v_matches integer;
  v_category_keys text[] := ARRAY[
    'food_drugs', 'personal_electronics', 'weapons_armor',
    'cyberware', 'clothing_fashionware', 'survival_gear'
  ];
  v_category text;
  v_item_category text;
  v_has_rules boolean;
  v_is_gm boolean;
BEGIN
  IF v_user_id IS NULL OR NOT public._is_user_campaign_member(p_campaign_id, v_user_id) THEN
    RAISE EXCEPTION 'You must be a campaign member to access this 24 Hour Market.'
      USING ERRCODE = '42501';
  END IF;
  v_is_gm := public._is_user_campaign_gm(p_campaign_id, v_user_id);

  PERFORM pg_advisory_xact_lock(hashtextextended(p_campaign_id::text, 24));

  SELECT *
  INTO v_snapshot
  FROM public.campaign_marketplace_24h_snapshots
  WHERE campaign_id = p_campaign_id AND status = 'active'
  ORDER BY generated_at DESC
  LIMIT 1
  FOR UPDATE;

  IF FOUND AND v_snapshot.expires_at <= now() THEN
    UPDATE public.campaign_marketplace_24h_snapshots
    SET status = 'expired'
    WHERE id = v_snapshot.id;
    v_snapshot := NULL;
  END IF;

  IF v_snapshot.id IS NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.campaign_marketplace_24h_source_rows
      WHERE campaign_id = p_campaign_id
    ) INTO v_has_rules;
    IF NOT v_has_rules THEN
      RAISE EXCEPTION 'The GM must import the campaign 24 Hour Market source table before stock can be generated.';
    END IF;

    v_roll_count := floor(random() * 10)::integer + 1;
    INSERT INTO public.campaign_marketplace_24h_snapshots (
      campaign_id, generated_by, roll_1d10, generated_at, expires_at, status
    )
    VALUES (p_campaign_id, v_user_id, v_roll_count, now(), now() + interval '24 hours', 'active')
    RETURNING * INTO v_snapshot;

    FOR v_roll_index IN 1..v_roll_count LOOP
      v_d100 := floor(random() * 100)::integer + 1;
      FOREACH v_category IN ARRAY v_category_keys LOOP
        SELECT *
        INTO v_rule
        FROM public.campaign_marketplace_24h_source_rows
        WHERE campaign_id = p_campaign_id
          AND category_key = v_category
          AND v_d100 BETWEEN roll_min AND roll_max
        LIMIT 1;

        IF NOT FOUND THEN
          INSERT INTO public.campaign_marketplace_24h_rolls (
            campaign_id, snapshot_id, roll_index, d100_result,
            category_key, result_text, outcome
          )
          VALUES (
            p_campaign_id, v_snapshot.id, v_roll_index, v_d100,
            v_category, 'No source row for this result', 'unmatched'
          );
          CONTINUE;
        END IF;

        v_matches := 0;
        v_roll_id := NULL;
        INSERT INTO public.campaign_marketplace_24h_rolls (
          campaign_id, snapshot_id, source_row_id, roll_index,
          d100_result, category_key, roll_min, roll_max,
          result_text, item_name, price_min, price_max, match_data, outcome
        )
        VALUES (
          p_campaign_id, v_snapshot.id, v_rule.id, v_roll_index,
          v_d100, v_category, v_rule.roll_min, v_rule.roll_max,
          v_rule.result_text, v_rule.item_name, v_rule.price_min,
          v_rule.price_max, v_rule.match_data,
          CASE v_rule.match_kind
            WHEN 'gm_choice' THEN 'gm_choice_pending'
            WHEN 'none' THEN 'unmatched'
            ELSE 'unmatched'
          END
        )
        RETURNING id INTO v_roll_id;

        IF v_rule.match_kind = 'gm_choice' OR v_rule.match_kind = 'none' THEN
          CONTINUE;
        END IF;

        v_item_category := CASE v_category
          WHEN 'food_drugs' THEN 'consumables'
          WHEN 'personal_electronics' THEN 'gear'
          WHEN 'weapons_armor' THEN NULL
          WHEN 'cyberware' THEN 'cyberware'
          WHEN 'clothing_fashionware' THEN 'clothing'
          WHEN 'survival_gear' THEN 'gear'
          ELSE NULL
        END;

        FOR v_item IN
          SELECT mi.*
          FROM public.campaign_marketplace_items mi
          WHERE mi.campaign_id = p_campaign_id
            AND mi.is_available = true
            AND (
              (v_category = 'weapons_armor'
                AND (
                  lower(COALESCE(mi.item_data->>'category', '')) IN ('weapons', 'weapon', 'armor')
                  OR lower(mi.item_type) LIKE '%attachment%'
                  OR lower(mi.item_type) LIKE '%ammunition%'
                  OR lower(mi.item_type) LIKE '%ammo%'
                ))
              OR
              (v_category <> 'weapons_armor'
                AND (
                  lower(COALESCE(mi.item_data->>'category', '')) = v_item_category
                  OR EXISTS (
                    SELECT 1
                    FROM jsonb_array_elements_text(
                      CASE
                        WHEN jsonb_typeof(v_rule.match_data->'itemCategories') = 'array'
                          THEN v_rule.match_data->'itemCategories'
                        ELSE '[]'::jsonb
                      END
                    ) AS match_category(value)
                    WHERE lower(trim(match_category.value)) =
                      lower(COALESCE(mi.item_data->>'category', ''))
                  )
                ))
            )
            AND (
              v_category NOT IN ('personal_electronics', 'survival_gear')
              OR NULLIF(lower(trim(COALESCE(mi.item_data->>'marketShelfCategory', ''))), '') IS NULL
              OR lower(trim(mi.item_data->>'marketShelfCategory')) = v_category
            )
            AND COALESCE(mi.source_price, mi.price) >= COALESCE(v_rule.price_min, 0)
            AND (v_rule.price_max IS NULL OR COALESCE(mi.source_price, mi.price) <= v_rule.price_max)
            AND (
              COALESCE(v_rule.match_data->>'itemType', '') = ''
              OR lower(mi.item_type) = lower(v_rule.match_data->>'itemType')
            )
            AND (
              COALESCE(v_rule.match_data->>'sourceIdPrefix', '') = ''
              OR left(
                COALESCE(mi.item_data->>'catalogSourceId', ''),
                length(v_rule.match_data->>'sourceIdPrefix')
              ) = v_rule.match_data->>'sourceIdPrefix'
            )
            AND (
              (v_rule.match_kind = 'specific'
                AND (
                  lower(trim(mi.item_name)) = lower(trim(v_rule.item_name))
                  OR EXISTS (
                    SELECT 1
                    FROM jsonb_array_elements_text(
                      CASE
                        WHEN jsonb_typeof(v_rule.match_data->'itemTypes') = 'array'
                          THEN v_rule.match_data->'itemTypes'
                        ELSE '[]'::jsonb
                      END
                    ) AS match_reference(value)
                    WHERE lower(trim(match_reference.value)) IN (
                      lower(trim(COALESCE(mi.item_name, ''))),
                      lower(trim(COALESCE(mi.item_data->>'weaponType', ''))),
                      lower(trim(COALESCE(mi.item_data->'specs'->>'weapon type', ''))),
                      lower(trim(COALESCE(mi.item_data->>'style', '')))
                    )
                  )
                ))
              OR
              v_rule.match_kind = 'generic'
            )
          ORDER BY CASE
            WHEN v_rule.match_data->>'randomSingleMatch' = 'true' THEN random()
            ELSE 0::double precision
          END
          LIMIT CASE
            WHEN v_rule.match_data->>'randomSingleMatch' = 'true' THEN 1
            ELSE 2147483647
          END
        LOOP
          INSERT INTO public.campaign_marketplace_24h_entries (
            campaign_id, snapshot_id, merchandise_id, source_price, selling_price,
            merchandise_snapshot
          )
          VALUES (
            p_campaign_id,
            v_snapshot.id,
            v_item.id,
            COALESCE(v_item.source_price, v_item.price),
            round(COALESCE(v_item.source_price, v_item.price)),
            jsonb_build_object(
              'id', v_item.id,
              'item_name', v_item.item_name,
              'item_type', v_item.item_type,
              'description', COALESCE(v_item.description, ''),
              'category', v_item.item_data->>'category',
              'price', v_item.price,
              'image_url', v_item.image_url,
              'item_data', COALESCE(v_item.item_data, '{}'::jsonb)
            )
          )
          ON CONFLICT (snapshot_id, merchandise_id) DO NOTHING
          RETURNING id INTO v_entry_id;

          IF v_entry_id IS NULL THEN
            SELECT id INTO v_entry_id
            FROM public.campaign_marketplace_24h_entries
            WHERE snapshot_id = v_snapshot.id
              AND merchandise_id = v_item.id;
          END IF;

          INSERT INTO public.campaign_marketplace_24h_roll_matches (roll_id, entry_id)
          VALUES (v_roll_id, v_entry_id)
          ON CONFLICT DO NOTHING;
          v_matches := v_matches + 1;
          v_entry_id := NULL;
        END LOOP;

        IF v_matches > 0 THEN
          UPDATE public.campaign_marketplace_24h_rolls
          SET outcome = 'matched'
          WHERE id = v_roll_id;
        END IF;
      END LOOP;
    END LOOP;
  END IF;

  RETURN jsonb_build_object(
    'snapshot', CASE
      WHEN v_is_gm THEN to_jsonb(v_snapshot)
      ELSE to_jsonb(v_snapshot) - 'roll_1d10'
    END,
    'entries', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'entry', to_jsonb(e),
          'merchandise', e.merchandise_snapshot
        ) ORDER BY e.merchandise_snapshot->>'item_name'
      )
      FROM public.campaign_marketplace_24h_entries e
      WHERE e.snapshot_id = v_snapshot.id
    ), '[]'::jsonb),
    'rolls', CASE WHEN v_is_gm THEN COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'roll', to_jsonb(r),
            'matches', COALESCE((
              SELECT jsonb_agg(jsonb_build_object(
                'entry_id', rm.entry_id,
                'item_id', e.merchandise_id,
                'item_name', e.merchandise_snapshot->>'item_name'
              ) ORDER BY e.merchandise_snapshot->>'item_name')
              FROM public.campaign_marketplace_24h_roll_matches rm
              JOIN public.campaign_marketplace_24h_entries e ON e.id = rm.entry_id
              WHERE rm.roll_id = r.id
            ), '[]'::jsonb)
          ) ORDER BY r.roll_index, r.category_key
        )
        FROM public.campaign_marketplace_24h_rolls r
        WHERE r.snapshot_id = v_snapshot.id
      ), '[]'::jsonb)
      ELSE '[]'::jsonb
    END
  );
END;
$$;

CREATE OR REPLACE FUNCTION public._infer_marketplace_body_system(
  p_item_data jsonb,
  p_item_type text,
  p_item_name text
)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_explicit text := trim(COALESCE(p_item_data->>'bodySystem', ''));
  v_slot text := lower(trim(COALESCE(p_item_data->>'cyberwareSlot', p_item_type, '')));
  v_name text := lower(trim(COALESCE(p_item_name, '')));
BEGIN
  IF v_explicit IN (
    'neuralLink', 'cyberaudioSuite', 'rightCybereye', 'leftCybereye',
    'rightCyberarm', 'leftCyberarm', 'rightCyberleg', 'leftCyberleg',
    'internalCyberware', 'externalCyberware', 'fashionware', 'borgware'
  ) THEN
    RETURN v_explicit;
  END IF;

  IF v_slot ~ '(borgware|fbc)' THEN RETURN 'borgware'; END IF;
  IF v_slot ~ 'cyberaudio' THEN RETURN 'cyberaudioSuite'; END IF;
  IF v_slot ~ '(cyberoptic|cybereye)' THEN RETURN 'rightCybereye'; END IF;
  IF v_slot ~ '(neural|chipware)' THEN RETURN 'neuralLink'; END IF;
  IF v_slot ~ 'fashionware' THEN RETURN 'fashionware'; END IF;
  IF v_slot ~ 'external' THEN RETURN 'externalCyberware'; END IF;
  IF v_slot ~ '(cyberlimb|cyberarm|cyberleg|cyberfinger|enhancement|alternative)' THEN
    IF v_name ~ '(leg|foot|feet|talon|skate|web|jump|skydriver|romanova|cyberchair)' THEN
      RETURN 'rightCyberleg';
    END IF;
    RETURN 'rightCyberarm';
  END IF;
  RETURN 'internalCyberware';
END;
$$;

CREATE OR REPLACE FUNCTION public.purchase_campaign_marketplace_24h_entry_with_stock(
  p_campaign_id uuid,
  p_entry_id uuid,
  p_target_character_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_member_role text;
  v_is_gm boolean := false;
  v_character_id uuid;
  v_char public.campaign_characters%ROWTYPE;
  v_entry public.campaign_marketplace_24h_entries%ROWTYPE;
  v_snapshot public.campaign_marketplace_24h_snapshots%ROWTYPE;
  v_char_data jsonb;
  v_inventory jsonb;
  v_cash_text text;
  v_current_cash numeric;
  v_new_cash numeric;
  v_price integer;
  v_category text;
  v_is_weapon boolean;
  v_weapon_data jsonb;
  v_gear_data jsonb;
  v_weapons jsonb;
  v_gear jsonb;
  v_specs jsonb;
  v_notes text;
  v_weight numeric;
  v_armor_sp integer;
  v_armor_penalty numeric;
  v_damage text;
  v_rof_text text;
  v_rof integer;
  v_hl_text text;
  v_hl integer := 0;
  v_hl_digits text;
  v_body_system text;
  v_purchase_snapshot jsonb;
  v_purchase_id uuid;
  v_remaining_stock integer;
  v_now_iso text;
BEGIN
  IF v_user_id IS NULL OR NOT public._is_user_campaign_member(p_campaign_id, v_user_id) THEN
    RAISE EXCEPTION 'You must be a campaign member to purchase from this market.'
      USING ERRCODE = '42501';
  END IF;

  SELECT cm.role
    INTO v_member_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id
    AND cm.user_id = v_user_id;
  v_is_gm := lower(trim(COALESCE(v_member_role, ''))) = 'gm';

  IF p_target_character_id IS NOT NULL THEN
    IF NOT v_is_gm THEN
      RAISE EXCEPTION 'Only the campaign GM can choose a purchase recipient.'
        USING ERRCODE = '42501';
    END IF;
    v_character_id := p_target_character_id;
  ELSE
    IF v_is_gm THEN
      RAISE EXCEPTION 'GMs must select a Player Character recipient.';
    END IF;
    SELECT ac.character_id
      INTO v_character_id
    FROM public.campaign_member_active_characters ac
    WHERE ac.campaign_id = p_campaign_id
      AND ac.user_id = v_user_id
    FOR UPDATE;
    IF v_character_id IS NULL THEN
      RAISE EXCEPTION 'Select an active Player Character before purchasing.';
    END IF;
  END IF;

  SELECT *
    INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = v_character_id
    AND cc.campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The selected Player Character is not in this campaign.';
  END IF;
  IF lower(trim(COALESCE(v_char.character_type, ''))) <> 'pc' THEN
    RAISE EXCEPTION 'Marketplace purchases can only target Player Characters.';
  END IF;
  IF NOT v_is_gm AND v_char.owner_user_id IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'You can only purchase for a Player Character that you own.'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_entry
  FROM public.campaign_marketplace_24h_entries
  WHERE id = p_entry_id AND campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND OR v_entry.remaining_stock <= 0 THEN
    RAISE EXCEPTION 'This item is sold out or unavailable.';
  END IF;

  SELECT * INTO v_snapshot
  FROM public.campaign_marketplace_24h_snapshots
  WHERE id = v_entry.snapshot_id
    AND campaign_id = p_campaign_id
    AND status = 'active'
    AND expires_at > now()
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This market snapshot has expired.';
  END IF;

  IF jsonb_typeof(v_entry.merchandise_snapshot) <> 'object'
     OR NULLIF(trim(v_entry.merchandise_snapshot->>'item_name'), '') IS NULL THEN
    RAISE EXCEPTION 'This market entry has incomplete item data and cannot be purchased.';
  END IF;

  v_price := round(v_entry.selling_price)::integer;
  v_char_data := COALESCE(v_char.character_data, '{}'::jsonb);
  IF jsonb_typeof(v_char_data) <> 'object' THEN
    RAISE EXCEPTION 'The selected character data is malformed; no purchase was made.';
  END IF;
  IF v_char_data ? 'inventory'
     AND jsonb_typeof(v_char_data->'inventory') <> 'object' THEN
    RAISE EXCEPTION 'The selected character has malformed inventory data; no purchase was made.';
  END IF;
  IF v_char_data ? 'weapons'
     AND jsonb_typeof(v_char_data->'weapons') <> 'array' THEN
    RAISE EXCEPTION 'The selected character has malformed weapon data; no purchase was made.';
  END IF;
  v_inventory := COALESCE(v_char_data->'inventory', '{}'::jsonb);
  v_cash_text := NULLIF(trim(COALESCE(v_inventory->>'cash', '')), '');
  IF v_cash_text IS NOT NULL AND v_cash_text !~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    RAISE EXCEPTION 'The selected character has an invalid eurobucks balance; no purchase was made.';
  END IF;
  v_current_cash := CASE
    WHEN v_cash_text IS NOT NULL AND v_cash_text ~ '^-?[0-9]+(\.[0-9]+)?$'
      THEN v_cash_text::numeric
    ELSE 0
  END;
  IF v_current_cash < v_price THEN
    RAISE EXCEPTION 'Insufficient eurobucks: % eb available, % eb required.', v_current_cash, v_price;
  END IF;
  v_new_cash := v_current_cash - v_price;
  v_now_iso := to_char(timezone('UTC', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');

  v_category := lower(trim(COALESCE(
    v_entry.merchandise_snapshot->>'category',
    v_entry.merchandise_snapshot->'item_data'->>'category',
    'other'
  )));
  v_specs := COALESCE(v_entry.merchandise_snapshot->'item_data'->'specs', '{}'::jsonb);
  v_notes := COALESCE(
    NULLIF(v_entry.merchandise_snapshot->>'description', ''),
    v_entry.merchandise_snapshot->>'item_type',
    ''
  );
  v_weapons := CASE
    WHEN jsonb_typeof(v_char_data->'weapons') = 'array' THEN v_char_data->'weapons'
    ELSE '[]'::jsonb
  END;
  v_gear := CASE
    WHEN jsonb_typeof(v_inventory->'gear') = 'array' THEN v_inventory->'gear'
    ELSE '[]'::jsonb
  END;
  IF v_inventory ? 'gear'
     AND jsonb_typeof(v_inventory->'gear') <> 'array' THEN
    RAISE EXCEPTION 'The selected character has malformed gear data; no purchase was made.';
  END IF;

  v_is_weapon := v_category IN ('weapon', 'weapons');
  IF v_is_weapon THEN
    v_damage := COALESCE(
      NULLIF(v_entry.merchandise_snapshot->'item_data'->>'damage', ''),
      NULLIF(v_specs->>'damage', ''),
      NULLIF(v_specs->>'single shot damage', ''),
      '3D6'
    );
    v_rof_text := COALESCE(
      NULLIF(v_entry.merchandise_snapshot->'item_data'->>'rof', ''),
      NULLIF(v_specs->>'rof', ''),
      NULLIF(v_specs->>'rate of fire', ''),
      '1'
    );
    v_rof := CASE WHEN v_rof_text ~ '^[0-9]+$' THEN GREATEST(1, v_rof_text::integer) ELSE 1 END;

    IF COALESCE(v_entry.merchandise_snapshot->'item_data'->>'weightKg', '') ~ '^[0-9]+(\.[0-9]+)?$' THEN
      v_weight := (v_entry.merchandise_snapshot->'item_data'->>'weightKg')::numeric;
    ELSE
      v_weight := NULL;
    END IF;

    v_weapon_data := jsonb_strip_nulls(jsonb_build_object(
      'id', 'mkt_24h_wpn_' || replace(gen_random_uuid()::text, '-', ''),
      'name', v_entry.merchandise_snapshot->>'item_name',
      'dmg', v_damage,
      'ammo', COALESCE(
        NULLIF(v_entry.merchandise_snapshot->'item_data'->>'magazineCapacity', ''),
        NULLIF(v_specs->>'magazine', ''),
        NULLIF(v_specs->>'standard magazine', ''),
        'N/A'
      ),
      'rof', v_rof,
      'notes', v_notes,
      'type', v_entry.merchandise_snapshot->>'item_type',
      'weightKg', v_weight,
      'status', 'Stashed',
      'rarity', v_entry.merchandise_snapshot->'item_data'->>'rarity',
      'specs', jsonb_strip_nulls(jsonb_build_object(
        'damage', v_damage,
        'range', COALESCE(
          NULLIF(v_entry.merchandise_snapshot->'item_data'->>'range', ''),
          NULLIF(v_specs->>'range', '')
        ),
        'rof', v_rof::text,
        'magazine', COALESCE(
          NULLIF(v_entry.merchandise_snapshot->'item_data'->>'magazineCapacity', ''),
          NULLIF(v_specs->>'magazine', ''),
          NULLIF(v_specs->>'standard magazine', '')
        ),
        'caliber', NULLIF(v_entry.merchandise_snapshot->'item_data'->>'caliber', ''),
        'weight', CASE WHEN v_weight IS NULL THEN NULL ELSE v_weight::text || ' kg' END
      )),
      'mods', COALESCE(v_entry.merchandise_snapshot->'item_data'->'availableAttachments', '[]'::jsonb),
      'attachments', '{}'::jsonb,
      'condition', 100
    ));
    v_weapons := v_weapons || jsonb_build_array(v_weapon_data);
    v_char_data := jsonb_set(v_char_data, '{weapons}', v_weapons, true);
  ELSIF v_category = 'cyberware' THEN
    v_hl_text := COALESCE(v_entry.merchandise_snapshot->'item_data'->>'humanityLoss', '0');
    v_hl_digits := substring(v_hl_text from '^\s*(\d+)');
    IF v_hl_digits IS NOT NULL THEN
      v_hl := v_hl_digits::integer;
    END IF;
    v_body_system := public._infer_marketplace_body_system(
      COALESCE(v_entry.merchandise_snapshot->'item_data', '{}'::jsonb),
      v_entry.merchandise_snapshot->>'item_type',
      v_entry.merchandise_snapshot->>'item_name'
    );
    INSERT INTO public.character_cybernetic_assets (
      campaign_id, character_id, owner_user_id, marketplace_item_id,
      item_name, body_system, slot_type, status, purchase_type,
      unit_price, humanity_loss, armor_sp, item_snapshot
    )
    VALUES (
      p_campaign_id, v_char.id, v_char.owner_user_id, v_entry.merchandise_id,
      v_entry.merchandise_snapshot->>'item_name',
      v_body_system,
      COALESCE(
        NULLIF(v_entry.merchandise_snapshot->'item_data'->>'cyberwareSlot', ''),
        NULLIF(v_entry.merchandise_snapshot->>'item_type', ''),
        'option'
      ),
      'owned_ready',
      'full',
      v_price,
      v_hl,
      0,
      v_entry.merchandise_snapshot || jsonb_build_object('price', v_price)
    );
  ELSE
    IF COALESCE(v_entry.merchandise_snapshot->'item_data'->>'weightKg', '') ~ '^[0-9]+(\.[0-9]+)?$' THEN
      v_weight := (v_entry.merchandise_snapshot->'item_data'->>'weightKg')::numeric;
    ELSE
      v_weight := NULL;
    END IF;

    v_armor_sp := CASE
      WHEN COALESCE(v_entry.merchandise_snapshot->'item_data'->>'stoppingPower', '') ~ '^[0-9]+$'
        THEN (v_entry.merchandise_snapshot->'item_data'->>'stoppingPower')::integer
      ELSE NULL
    END;
    v_armor_penalty := CASE
      WHEN COALESCE(v_entry.merchandise_snapshot->'item_data'->>'armorPenalty', '') ~ '^-?[0-9]+(\.[0-9]+)?$'
        THEN (v_entry.merchandise_snapshot->'item_data'->>'armorPenalty')::numeric
      ELSE NULL
    END;

    v_gear_data := jsonb_strip_nulls(jsonb_build_object(
      'id', 'mkt_24h_gear_' || replace(gen_random_uuid()::text, '-', ''),
      'item', v_entry.merchandise_snapshot->>'item_name',
      'notes', v_notes,
      'category', CASE
        WHEN v_category IN ('armor', 'clothing', 'consumables', 'vehicles') THEN v_category
        WHEN v_category IN ('gear', 'tools') THEN 'tools'
        ELSE 'misc'
      END,
      'type', v_entry.merchandise_snapshot->>'item_type',
      'qty', 1,
      'weightKg', v_weight,
      'price', v_price,
      'isEquipped', false,
      'rarity', v_entry.merchandise_snapshot->'item_data'->>'rarity',
      'armorSp', v_armor_sp,
      'armorPenalty', v_armor_penalty,
      'specs', v_specs,
      'mods', '[]'::jsonb,
      'condition', 100,
      'iconType', v_category
    ));
    v_gear := v_gear || jsonb_build_array(v_gear_data);
    v_inventory := jsonb_set(v_inventory, '{gear}', v_gear, true);
  END IF;

  v_inventory := jsonb_set(v_inventory, '{cash}', to_jsonb(v_new_cash), true);
  v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);
  v_char_data := jsonb_set(v_char_data, '{lastModified}', to_jsonb(v_now_iso), true);
  UPDATE public.campaign_characters
  SET character_data = v_char_data, updated_at = now()
  WHERE id = v_char.id AND campaign_id = p_campaign_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The selected character could not be updated.';
  END IF;

  UPDATE public.campaign_marketplace_24h_entries
  SET remaining_stock = remaining_stock - 1
  WHERE id = v_entry.id AND remaining_stock > 0
  RETURNING remaining_stock INTO v_remaining_stock;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This item was purchased by another campaign member.';
  END IF;

  v_purchase_snapshot := v_entry.merchandise_snapshot || jsonb_build_object(
    'character_name', v_char.character_name,
    'source', '24_hour_market',
    'source_price', v_entry.source_price,
    'price', v_price,
    'market_selling_price', v_price,
    'remaining_stock', v_remaining_stock
  );
  INSERT INTO public.campaign_marketplace_purchases (
    campaign_id, item_id, character_id, buyer_user_id,
    item_snapshot, quantity, unit_price, total_price,
    market_snapshot_id, market_entry_id, purchased_at
  )
  VALUES (
    p_campaign_id, v_entry.merchandise_id, v_char.id, v_user_id,
    v_purchase_snapshot, 1, v_price, v_price,
    v_entry.snapshot_id, v_entry.id, now()
  )
  RETURNING id INTO v_purchase_id;

  RETURN jsonb_build_object(
    'success', true,
    'purchase_id', v_purchase_id,
    'character_id', v_char.id,
    'character_name', v_char.character_name,
    'total_price', v_price,
    'market_snapshot_id', v_entry.snapshot_id,
    'market_entry_id', v_entry.id,
    'remaining_stock', v_remaining_stock
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.purchase_campaign_marketplace_24h_entry(
  p_campaign_id uuid,
  p_entry_id uuid,
  p_target_character_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.purchase_campaign_marketplace_24h_entry_with_stock(
    p_campaign_id, p_entry_id, p_target_character_id
  );
$$;

CREATE OR REPLACE FUNCTION public.gm_remove_character_item(
  p_campaign_id uuid,
  p_character_id uuid,
  p_item_kind text,
  p_item_id text,
  p_quantity integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_kind text := lower(trim(COALESCE(p_item_kind, '')));
  v_qty integer := GREATEST(1, COALESCE(p_quantity, 1));
  v_char public.campaign_characters%ROWTYPE;
  v_char_data jsonb;
  v_inventory jsonb;
  v_arr jsonb;
  v_next_arr jsonb := '[]'::jsonb;
  v_elem jsonb;
  v_removed boolean := false;
  v_asset public.character_cybernetic_assets%ROWTYPE;
  v_cyberware jsonb;
  v_slot_arr jsonb;
  v_next_slot_arr jsonb;
  v_cur_qty integer;
  v_now_iso text := to_char(timezone('UTC', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only the campaign GM can remove items from characters.'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
    INTO v_char
  FROM public.campaign_characters cc
  WHERE cc.id = p_character_id
    AND cc.campaign_id = p_campaign_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target character not found in this campaign.';
  END IF;

  v_char_data := COALESCE(v_char.character_data, '{}'::jsonb);
  v_inventory := COALESCE(v_char_data->'inventory', '{}'::jsonb);

  IF v_kind = 'weapon' THEN
    v_arr := CASE WHEN jsonb_typeof(v_char_data->'weapons') = 'array' THEN v_char_data->'weapons' ELSE '[]'::jsonb END;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(v_arr) LOOP
      IF NOT v_removed AND COALESCE(v_elem->>'id', '') = p_item_id THEN
        v_removed := true;
      ELSE
        v_next_arr := v_next_arr || jsonb_build_array(v_elem);
      END IF;
    END LOOP;
    IF NOT v_removed THEN
      RAISE EXCEPTION 'Weapon record not found on character.';
    END IF;
    v_char_data := jsonb_set(v_char_data, '{weapons}', v_next_arr, true);

  ELSIF v_kind = 'gear' THEN
    v_arr := CASE WHEN jsonb_typeof(v_inventory->'gear') = 'array' THEN v_inventory->'gear' ELSE '[]'::jsonb END;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(v_arr) LOOP
      IF NOT v_removed AND COALESCE(v_elem->>'id', '') = p_item_id THEN
        v_removed := true;
        v_cur_qty := COALESCE(NULLIF(v_elem->>'qty', '')::integer, 1);
        IF v_cur_qty > v_qty THEN
          v_next_arr := v_next_arr || jsonb_build_array(
            jsonb_set(v_elem, '{qty}', to_jsonb(v_cur_qty - v_qty), true)
          );
        END IF;
      ELSE
        v_next_arr := v_next_arr || jsonb_build_array(v_elem);
      END IF;
    END LOOP;
    IF NOT v_removed THEN
      RAISE EXCEPTION 'Inventory item not found on character.';
    END IF;
    v_inventory := jsonb_set(v_inventory, '{gear}', v_next_arr, true);
    v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);

    -- If this item was equipped in armor.head or armor.body and fully removed, reset slot
    IF COALESCE(v_char_data->'armor'->'head'->>'itemId', '') = p_item_id
       AND NOT EXISTS (
         SELECT 1 FROM jsonb_array_elements(v_next_arr) e WHERE COALESCE(e->>'id', '') = p_item_id
       ) THEN
      v_char_data := jsonb_set(v_char_data, '{armor,head}', '{"name":"None","sp":0,"penalty":0}'::jsonb, true);
    END IF;
    IF COALESCE(v_char_data->'armor'->'body'->>'itemId', '') = p_item_id
       AND NOT EXISTS (
         SELECT 1 FROM jsonb_array_elements(v_next_arr) e WHERE COALESCE(e->>'id', '') = p_item_id
       ) THEN
      v_char_data := jsonb_set(v_char_data, '{armor,body}', '{"name":"None","sp":0,"penalty":0}'::jsonb, true);
    END IF;

  ELSIF v_kind = 'ammo' THEN
    v_arr := CASE WHEN jsonb_typeof(v_inventory->'ammo') = 'array' THEN v_inventory->'ammo' ELSE '[]'::jsonb END;
    FOR v_elem IN SELECT value FROM jsonb_array_elements(v_arr) LOOP
      IF NOT v_removed AND COALESCE(v_elem->>'id', '') = p_item_id THEN
        v_removed := true;
        v_cur_qty := COALESCE(NULLIF(v_elem->>'qty', '')::integer, 1);
        IF v_cur_qty > v_qty THEN
          v_next_arr := v_next_arr || jsonb_build_array(
            jsonb_set(v_elem, '{qty}', to_jsonb(v_cur_qty - v_qty), true)
          );
        END IF;
      ELSE
        v_next_arr := v_next_arr || jsonb_build_array(v_elem);
      END IF;
    END LOOP;
    IF NOT v_removed THEN
      RAISE EXCEPTION 'Ammunition item not found on character.';
    END IF;
    v_inventory := jsonb_set(v_inventory, '{ammo}', v_next_arr, true);
    v_char_data := jsonb_set(v_char_data, '{inventory}', v_inventory, true);

  ELSIF v_kind = 'cyberware' THEN
    SELECT *
      INTO v_asset
    FROM public.character_cybernetic_assets
    WHERE id::text = p_item_id
      AND character_id = p_character_id
      AND campaign_id = p_campaign_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Cybernetic asset not found on character.';
    END IF;

    DELETE FROM public.character_cybernetic_assets WHERE id = v_asset.id;

    v_cyberware := COALESCE(v_char_data->'cyberware', '{}'::jsonb);
    IF v_asset.installed_slot_id IS NOT NULL
       AND jsonb_typeof(v_cyberware->v_asset.body_system) = 'array' THEN
      v_slot_arr := v_cyberware->v_asset.body_system;
      v_next_slot_arr := '[]'::jsonb;
      FOR v_elem IN SELECT value FROM jsonb_array_elements(v_slot_arr) LOOP
        IF COALESCE(v_elem->>'id', '') <> v_asset.installed_slot_id THEN
          v_next_slot_arr := v_next_slot_arr || jsonb_build_array(v_elem);
        END IF;
      END LOOP;
      v_cyberware := jsonb_set(v_cyberware, ARRAY[v_asset.body_system], v_next_slot_arr, true);
      v_char_data := jsonb_set(v_char_data, '{cyberware}', v_cyberware, true);
    END IF;

  ELSE
    RAISE EXCEPTION 'Unsupported item kind for removal: %', p_item_kind;
  END IF;

  v_char_data := jsonb_set(v_char_data, '{lastModified}', to_jsonb(v_now_iso), true);
  UPDATE public.campaign_characters
  SET character_data = v_char_data, updated_at = now()
  WHERE id = v_char.id AND campaign_id = p_campaign_id;

  RETURN jsonb_build_object(
    'success', true,
    'character_id', v_char.id,
    'removed_kind', v_kind,
    'removed_id', p_item_id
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

CREATE OR REPLACE FUNCTION public._touch_campaign_map_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.ensure_custom_map_default_layers(p_campaign_id uuid, p_map_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only campaign GMs can initialize map layers.';
  END IF;

  INSERT INTO public.campaign_map_layers (campaign_id, map_id, layer_name, layer_type, is_visible_to_players, is_enabled, display_order)
  VALUES
    (p_campaign_id, p_map_id, 'RP Locations', 'rp_location', true, true, 10),
    (p_campaign_id, p_map_id, 'Gigs', 'gig', true, true, 20),
    (p_campaign_id, p_map_id, 'Faction Locations', 'faction_location', true, true, 30),
    (p_campaign_id, p_map_id, 'Secret Locations', 'secret_location', false, true, 40),
    (p_campaign_id, p_map_id, 'Drawings', 'drawings', true, true, 50),
    (p_campaign_id, p_map_id, 'Custom Annotations', 'annotations', true, true, 60)
  ON CONFLICT (map_id, lower(layer_name)) DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_campaign_map_pois(
  p_campaign_id uuid,
  p_map_id uuid
)
RETURNS TABLE (
  id uuid,
  campaign_id uuid,
  map_id uuid,
  layer_id uuid,
  name text,
  description text,
  category text,
  icon text,
  x_coordinate double precision,
  y_coordinate double precision,
  is_visible_to_players boolean,
  gm_notes text,
  linked_mission_id uuid,
  linked_faction_id text,
  image_url text,
  additional_data jsonb,
  created_by uuid,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
    p.id,
    p.campaign_id,
    p.map_id,
    p.layer_id,
    p.name,
    p.description,
    p.category,
    p.icon,
    p.x_coordinate,
    p.y_coordinate,
    p.is_visible_to_players,
    CASE WHEN v_is_gm THEN p.gm_notes ELSE ''::text END AS gm_notes,
    p.linked_mission_id,
    p.linked_faction_id,
    p.image_url,
    CASE
      WHEN v_is_gm THEN p.additional_data
      ELSE (
        (p.additional_data - 'gmOnly' - 'secretDetails' - 'hiddenNotes')
        || CASE
             WHEN p.category = 'gig' AND COALESCE((p.additional_data->>'rewardRevealed')::boolean, true) = false
             THEN jsonb_build_object('rewardEb', NULL)
             ELSE '{}'::jsonb
           END
      )
    END AS additional_data,
    p.created_by,
    p.created_at,
    p.updated_at
  FROM public.campaign_map_pois p
  LEFT JOIN public.campaign_map_layers l ON l.id = p.layer_id
  WHERE p.campaign_id = p_campaign_id
    AND p.map_id = p_map_id
    AND (
      v_is_gm
      OR (
        p.is_visible_to_players = true
        AND (p.layer_id IS NULL OR l.is_visible_to_players = true)
        AND NOT (p.category = 'gig' AND lower(COALESCE(p.additional_data->>'missionStatus', '')) = 'hidden')
      )
    )
  ORDER BY p.created_at ASC;
END;
$$;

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

-- ------------------------------------------------------------------------------
-- PHASE C: RLS POLICIES, TRIGGERS, GRANTS & STORAGE BUCKETS
-- ------------------------------------------------------------------------------

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone"
  ON public.profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);

ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own characters" ON public.characters;
CREATE POLICY "Users can view their own characters"
  ON public.characters FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own characters" ON public.characters;
CREATE POLICY "Users can insert their own characters"
  ON public.characters FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own characters" ON public.characters;
CREATE POLICY "Users can update their own characters"
  ON public.characters FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own characters" ON public.characters;
CREATE POLICY "Users can delete their own characters"
  ON public.characters FOR DELETE USING (auth.uid() = user_id);

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Campaign members view their campaigns" ON public.campaigns;
CREATE POLICY "Campaign members view their campaigns"
  ON public.campaigns FOR SELECT TO authenticated
  USING (public._is_user_campaign_member(id, auth.uid()));

ALTER TABLE public.campaign_members ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Campaign members view fellow members" ON public.campaign_members;
CREATE POLICY "Campaign members view fellow members"
  ON public.campaign_members FOR SELECT TO authenticated
  USING (public._is_user_campaign_member(campaign_id, auth.uid()));

ALTER TABLE public.campaign_member_active_characters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members view active characters in own campaigns" ON public.campaign_member_active_characters;
CREATE POLICY "Members view active characters in own campaigns"
  ON public.campaign_member_active_characters FOR SELECT TO authenticated
  USING (public._is_user_campaign_member(campaign_id, auth.uid()));
DROP POLICY IF EXISTS "Members manage own active character" ON public.campaign_member_active_characters;
CREATE POLICY "Members manage own active character"
  ON public.campaign_member_active_characters FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public._is_user_campaign_member(campaign_id, auth.uid()))
  WITH CHECK (user_id = auth.uid() AND public._is_user_campaign_member(campaign_id, auth.uid()));

ALTER TABLE public.campaign_marketplace_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Campaign members view marketplace items" ON public.campaign_marketplace_items;
CREATE POLICY "Campaign members view marketplace items"
  ON public.campaign_marketplace_items FOR SELECT TO authenticated
  USING (public._is_user_campaign_member(campaign_id, auth.uid()));
DROP POLICY IF EXISTS "Campaign GM manages marketplace items" ON public.campaign_marketplace_items;
CREATE POLICY "Campaign GM manages marketplace items"
  ON public.campaign_marketplace_items FOR ALL TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()))
  WITH CHECK (public._is_user_campaign_gm(campaign_id, auth.uid()));

ALTER TABLE public.campaign_marketplace_purchases ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Campaign members view marketplace purchases" ON public.campaign_marketplace_purchases;
CREATE POLICY "Campaign members view marketplace purchases"
  ON public.campaign_marketplace_purchases FOR SELECT TO authenticated
  USING (public._is_user_campaign_member(campaign_id, auth.uid()));

GRANT SELECT ON TABLE public.campaigns TO authenticated, service_role;
GRANT SELECT ON TABLE public.campaign_members TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_characters TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_member_active_characters TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_marketplace_items TO authenticated;
GRANT SELECT ON TABLE public.campaign_marketplace_purchases TO authenticated;

REVOKE ALL ON FUNCTION public.create_campaign(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_campaign(text, text) TO authenticated;
REVOKE ALL ON FUNCTION public.join_campaign_by_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_campaign_by_code(text) TO authenticated;
REVOKE ALL ON FUNCTION public.set_active_campaign_character(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_active_campaign_character(uuid, uuid) TO authenticated;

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

DROP TRIGGER IF EXISTS trg_touch_cybernetic_assets ON public.character_cybernetic_assets;

CREATE TRIGGER trg_touch_cybernetic_assets
  BEFORE UPDATE ON public.character_cybernetic_assets
  FOR EACH ROW EXECUTE FUNCTION public._touch_cybernetics_updated_at();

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

GRANT SELECT ON TABLE public.character_cybernetic_assets TO authenticated;

GRANT ALL ON TABLE public.character_cybernetic_assets TO service_role;

REVOKE ALL ON FUNCTION public._authorize_cybernetics_character(uuid, uuid) FROM PUBLIC;

REVOKE ALL ON FUNCTION public._set_character_cash(uuid, integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.set_cybernetic_asset_install_state(uuid, uuid, uuid, text, text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.save_character_cybernetics_sheet(uuid, uuid, jsonb, jsonb, jsonb) TO authenticated;

GRANT EXECUTE ON FUNCTION public.store_removed_cybernetic_asset(uuid, uuid, uuid, text, text, text, integer, integer, integer, text) TO authenticated;

DROP TRIGGER IF EXISTS trg_touch_downtime_states ON public.character_downtime_states;

CREATE TRIGGER trg_touch_downtime_states
  BEFORE UPDATE ON public.character_downtime_states
  FOR EACH ROW EXECUTE FUNCTION public._touch_downtime_updated_at();

DROP TRIGGER IF EXISTS trg_touch_downtime_submissions ON public.downtime_role_submissions;

CREATE TRIGGER trg_touch_downtime_submissions
  BEFORE UPDATE ON public.downtime_role_submissions
  FOR EACH ROW EXECUTE FUNCTION public._touch_downtime_updated_at();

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

DROP TRIGGER IF EXISTS trg_cyber_asset_downtime_track ON public.character_cybernetic_assets;

CREATE TRIGGER trg_cyber_asset_downtime_track
  AFTER INSERT OR UPDATE ON public.character_cybernetic_assets
  FOR EACH ROW EXECUTE FUNCTION public._trg_cyber_asset_downtime_track();

DROP TRIGGER IF EXISTS trg_char_cyberware_downtime_track ON public.campaign_characters;

CREATE TRIGGER trg_char_cyberware_downtime_track
  AFTER UPDATE ON public.campaign_characters
  FOR EACH ROW EXECUTE FUNCTION public._trg_char_cyberware_downtime_track();

DROP TRIGGER IF EXISTS trg_enforce_regular_marketplace_tier ON public.campaign_marketplace_purchases;

CREATE TRIGGER trg_enforce_regular_marketplace_tier
  BEFORE INSERT ON public.campaign_marketplace_purchases
  FOR EACH ROW EXECUTE FUNCTION public._enforce_regular_marketplace_tier_cap();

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

GRANT EXECUTE ON FUNCTION public.perform_fixer_gig_haggle(uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.enter_cybernetics_downtime(uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.finish_or_cancel_cybernetics_downtime(uuid, uuid, text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.sell_character_cybernetic(uuid, uuid, uuid, text, text, integer, boolean) TO authenticated;

GRANT EXECUTE ON FUNCTION public.perform_downtime_therapy(uuid, uuid, text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.gm_bulk_set_all_downtime_status(uuid, text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.gm_dismiss_downtime_notification(uuid, uuid) TO authenticated;

DROP TRIGGER IF EXISTS trg_touch_campaign_factions ON public.campaign_factions;

CREATE TRIGGER trg_touch_campaign_factions
  BEFORE UPDATE ON public.campaign_factions
  FOR EACH ROW EXECUTE FUNCTION public._touch_campaign_factions_updated_at();

DO $$
BEGIN
  INSERT INTO storage.buckets (id, name, public)
  VALUES ('faction-images', 'faction-images', true)
  ON CONFLICT (id) DO UPDATE SET public = true;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Campaign faction images are publicly readable'
  ) THEN
    CREATE POLICY "Campaign faction images are publicly readable"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'faction-images');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Authenticated users can upload faction images'
  ) THEN
    CREATE POLICY "Authenticated users can upload faction images"
      ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'faction-images');
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    NULL;
END $$;

ALTER TABLE public.default_factions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_factions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "default_factions_read_authenticated" ON public.default_factions;

CREATE POLICY "default_factions_read_authenticated"
  ON public.default_factions FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "campaign_factions_select_members" ON public.campaign_factions;

CREATE POLICY "campaign_factions_select_members"
  ON public.campaign_factions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_factions.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR campaign_factions.is_active_in_campaign = true
        )
    )
  );

DROP POLICY IF EXISTS "campaign_factions_insert_gm_only" ON public.campaign_factions;

CREATE POLICY "campaign_factions_insert_gm_only"
  ON public.campaign_factions FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_factions.campaign_id
        AND cm.user_id = auth.uid()
        AND lower(trim(cm.role)) = 'gm'
    )
  );

DROP POLICY IF EXISTS "campaign_factions_update_gm_only" ON public.campaign_factions;

CREATE POLICY "campaign_factions_update_gm_only"
  ON public.campaign_factions FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_factions.campaign_id
        AND cm.user_id = auth.uid()
        AND lower(trim(cm.role)) = 'gm'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_factions.campaign_id
        AND cm.user_id = auth.uid()
        AND lower(trim(cm.role)) = 'gm'
    )
  );

DROP POLICY IF EXISTS "campaign_factions_delete_gm_only" ON public.campaign_factions;

CREATE POLICY "campaign_factions_delete_gm_only"
  ON public.campaign_factions FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_factions.campaign_id
        AND cm.user_id = auth.uid()
        AND lower(trim(cm.role)) = 'gm'
    )
  );

GRANT SELECT ON TABLE public.default_factions TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_factions TO authenticated;

REVOKE ALL ON FUNCTION public._require_campaign_gm(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.add_default_faction_to_campaign(uuid, text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.restore_campaign_faction_default(uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.update_campaign_settings(uuid, text, text, boolean) TO authenticated;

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

ALTER TABLE public.character_creation_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own character creation idempotency keys" ON public.character_creation_requests;

CREATE POLICY "Users can view own character creation idempotency keys"
  ON public.character_creation_requests FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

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

GRANT SELECT ON TABLE public.character_creation_requests TO authenticated;

GRANT SELECT ON TABLE public.campaign_trauma_team_plans TO authenticated;

GRANT SELECT ON TABLE public.character_trauma_team_subscriptions TO authenticated;

GRANT SELECT ON TABLE public.trauma_team_notifications TO authenticated;

GRANT SELECT ON TABLE public.trauma_team_billing_logs TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_campaign_crew_active_characters(uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_campaign_character(uuid, text, jsonb, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.gm_delete_campaign_character(uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.transfer_campaign_character(uuid, uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.checkout_fixer_marketplace(uuid, uuid, jsonb, boolean, boolean) TO authenticated;

GRANT EXECUTE ON FUNCTION public.ensure_campaign_trauma_team_plans(uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.upsert_campaign_trauma_team_plan(uuid, text, text, integer, text, text, text, integer, boolean) TO authenticated;

GRANT EXECUTE ON FUNCTION public.sync_exec_trauma_team_coverage(uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.purchase_trauma_team_subscription(uuid, uuid, text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.cancel_trauma_team_subscription(uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.gm_set_downtime_status(uuid, uuid[], text) TO authenticated;

ALTER TABLE public.character_progression ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.character_progression_requests ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.character_progression_transactions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.character_progression_role_rules ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.character_progression_difficult_skills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Character progression is visible to owner and campaign GM"
  ON public.character_progression;

CREATE POLICY "Character progression is visible to owner and campaign GM"
  ON public.character_progression
  FOR SELECT
  TO authenticated
  USING (
    public._is_user_campaign_member(campaign_id, auth.uid())
    AND (
      EXISTS (
        SELECT 1
        FROM public.campaign_characters cc
        WHERE cc.id = character_progression.character_id
          AND cc.campaign_id = character_progression.campaign_id
          AND cc.character_type = 'pc'
          AND cc.owner_user_id = auth.uid()
      )
      OR public._is_user_campaign_gm(campaign_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS "Progression transactions are visible to owner and campaign GM"
  ON public.character_progression_transactions;

CREATE POLICY "Progression transactions are visible to owner and campaign GM"
  ON public.character_progression_transactions
  FOR SELECT
  TO authenticated
  USING (
    public._is_user_campaign_member(campaign_id, auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.character_progression cp
      WHERE cp.character_id = character_progression_transactions.character_id
        AND cp.campaign_id = character_progression_transactions.campaign_id
    )
    AND (
      EXISTS (
        SELECT 1
        FROM public.campaign_characters cc
        WHERE cc.id = character_progression_transactions.character_id
          AND cc.campaign_id = character_progression_transactions.campaign_id
          AND cc.character_type = 'pc'
          AND cc.owner_user_id = auth.uid()
      )
      OR public._is_user_campaign_gm(
        character_progression_transactions.campaign_id,
        auth.uid()
      )
    )
  );

REVOKE ALL ON TABLE
  public.character_progression,
  public.character_progression_role_rules,
  public.character_progression_difficult_skills,
  public.character_progression_requests,
  public.character_progression_transactions
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.character_progression,
  public.character_progression_transactions
TO authenticated;

DROP TRIGGER IF EXISTS trg_character_progression_sync_sheet
  ON public.campaign_characters;

CREATE TRIGGER trg_character_progression_sync_sheet
  BEFORE UPDATE OF character_data ON public.campaign_characters
  FOR EACH ROW
  EXECUTE FUNCTION public._sync_character_progression_to_sheet();

DROP TRIGGER IF EXISTS trg_character_progression_initialize
  ON public.campaign_characters;

CREATE TRIGGER trg_character_progression_initialize
  AFTER INSERT OR UPDATE OF character_type ON public.campaign_characters
  FOR EACH ROW
  EXECUTE FUNCTION public._trg_initialize_character_progression();

DROP TRIGGER IF EXISTS trg_character_progression_sync_to_sheet
  ON public.character_progression;

CREATE TRIGGER trg_character_progression_sync_to_sheet
  AFTER UPDATE OF available_ip, skill_ranks, role_ranks
  ON public.character_progression
  FOR EACH ROW
  EXECUTE FUNCTION public._trg_sync_character_progression_to_sheet();

REVOKE ALL ON FUNCTION public._initialize_character_progression(uuid, boolean)
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public._sync_character_progression_to_sheet()
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public._trg_initialize_character_progression()
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public._trg_sync_character_progression_to_sheet()
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.purchase_character_skill_rank(uuid, uuid, text, uuid)
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.purchase_character_role_rank(uuid, uuid, text, uuid)
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.acquire_campaign_character_role(uuid, uuid, text, uuid)
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.gm_award_campaign_character_ip(uuid, jsonb, text, text, uuid)
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.gm_adjust_character_ip(uuid, uuid, integer, text, uuid)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.purchase_character_skill_rank(uuid, uuid, text, uuid)
  TO authenticated;

GRANT EXECUTE ON FUNCTION public.purchase_character_role_rank(uuid, uuid, text, uuid)
  TO authenticated;

GRANT EXECUTE ON FUNCTION public.acquire_campaign_character_role(uuid, uuid, text, uuid)
  TO authenticated;

GRANT EXECUTE ON FUNCTION public.gm_award_campaign_character_ip(uuid, jsonb, text, text, uuid)
  TO authenticated;

GRANT EXECUTE ON FUNCTION public.gm_adjust_character_ip(uuid, uuid, integer, text, uuid)
  TO authenticated;

DROP TRIGGER IF EXISTS trg_set_marketplace_source_price
  ON public.campaign_marketplace_items;

CREATE TRIGGER trg_set_marketplace_source_price
  BEFORE INSERT ON public.campaign_marketplace_items
  FOR EACH ROW EXECUTE FUNCTION public._set_marketplace_source_price();

ALTER TABLE public.campaign_marketplace_24h_source_rows ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_marketplace_24h_snapshots ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_marketplace_24h_entries ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_marketplace_24h_rolls ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_marketplace_24h_roll_matches ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_marketplace_24h_pricing ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Campaign members read 24h source rows"
  ON public.campaign_marketplace_24h_source_rows;

DROP POLICY IF EXISTS "Campaign GMs read 24h source rows"
  ON public.campaign_marketplace_24h_source_rows;

CREATE POLICY "Campaign GMs read 24h source rows"
  ON public.campaign_marketplace_24h_source_rows
  FOR SELECT TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "Campaign members read 24h snapshots"
  ON public.campaign_marketplace_24h_snapshots;

DROP POLICY IF EXISTS "Campaign GMs read 24h snapshots"
  ON public.campaign_marketplace_24h_snapshots;

CREATE POLICY "Campaign GMs read 24h snapshots"
  ON public.campaign_marketplace_24h_snapshots
  FOR SELECT TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "Campaign members read 24h entries"
  ON public.campaign_marketplace_24h_entries;

CREATE POLICY "Campaign members read 24h entries"
  ON public.campaign_marketplace_24h_entries
  FOR SELECT TO authenticated
  USING (public._is_user_campaign_member(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "Campaign members read 24h rolls"
  ON public.campaign_marketplace_24h_rolls;

DROP POLICY IF EXISTS "Campaign GMs read 24h rolls"
  ON public.campaign_marketplace_24h_rolls;

CREATE POLICY "Campaign GMs read 24h rolls"
  ON public.campaign_marketplace_24h_rolls
  FOR SELECT TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "Campaign members read 24h roll matches"
  ON public.campaign_marketplace_24h_roll_matches;

CREATE POLICY "Campaign members read 24h roll matches"
  ON public.campaign_marketplace_24h_roll_matches
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.campaign_marketplace_24h_rolls r
      WHERE r.id = campaign_marketplace_24h_roll_matches.roll_id
        AND public._is_user_campaign_gm(r.campaign_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS "Campaign members read 24h pricing"
  ON public.campaign_marketplace_24h_pricing;

CREATE POLICY "Campaign members read 24h pricing"
  ON public.campaign_marketplace_24h_pricing
  FOR SELECT TO authenticated
  USING (public._is_user_campaign_member(campaign_id, auth.uid()));

GRANT SELECT ON public.campaign_marketplace_24h_source_rows,
  public.campaign_marketplace_24h_snapshots,
  public.campaign_marketplace_24h_entries,
  public.campaign_marketplace_24h_rolls,
  public.campaign_marketplace_24h_roll_matches,
  public.campaign_marketplace_24h_pricing
TO authenticated;

REVOKE ALL ON FUNCTION public.skip_campaign_marketplace_24h_choice(uuid, uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.skip_campaign_marketplace_24h_choice(uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.reroll_campaign_marketplace_24h(uuid)
  FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.reroll_campaign_marketplace_24h(uuid)
  TO authenticated;

DROP TRIGGER IF EXISTS trg_set_campaign_marketplace_24h_entry_stock
  ON public.campaign_marketplace_24h_entries;

CREATE TRIGGER trg_set_campaign_marketplace_24h_entry_stock
  BEFORE INSERT ON public.campaign_marketplace_24h_entries
  FOR EACH ROW
  EXECUTE FUNCTION public._set_campaign_marketplace_24h_entry_stock();

REVOKE ALL ON FUNCTION public._set_campaign_marketplace_24h_entry_stock() FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.resolve_campaign_marketplace_24h_choice(uuid, uuid, uuid) FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.resolve_campaign_marketplace_24h_choice_with_stock(uuid, uuid, uuid, integer) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.resolve_campaign_marketplace_24h_choice(uuid, uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.resolve_campaign_marketplace_24h_choice_with_stock(uuid, uuid, uuid, integer) TO authenticated;

REVOKE ALL ON FUNCTION public.seed_campaign_marketplace_catalog(uuid, jsonb) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.seed_campaign_marketplace_catalog(uuid, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.import_campaign_marketplace_24h_source_rows(uuid, jsonb, jsonb) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.import_campaign_marketplace_24h_source_rows(uuid, jsonb, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.get_or_generate_campaign_marketplace_24h(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_or_generate_campaign_marketplace_24h(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.purchase_campaign_marketplace_24h_entry(uuid, uuid, uuid) FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.purchase_campaign_marketplace_24h_entry_with_stock(uuid, uuid, uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.purchase_campaign_marketplace_24h_entry(uuid, uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.purchase_campaign_marketplace_24h_entry_with_stock(uuid, uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.gm_remove_character_item(uuid, uuid, text, text, integer) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.gm_remove_character_item(uuid, uuid, text, text, integer) TO authenticated;

DROP TRIGGER IF EXISTS trg_touch_default_maps ON public.default_maps;

CREATE TRIGGER trg_touch_default_maps
  BEFORE UPDATE ON public.default_maps
  FOR EACH ROW EXECUTE FUNCTION public._touch_campaign_map_updated_at();

DROP TRIGGER IF EXISTS trg_touch_campaign_maps ON public.campaign_maps;

CREATE TRIGGER trg_touch_campaign_maps
  BEFORE UPDATE ON public.campaign_maps
  FOR EACH ROW EXECUTE FUNCTION public._touch_campaign_map_updated_at();

DROP TRIGGER IF EXISTS trg_touch_campaign_map_pois ON public.campaign_map_pois;

CREATE TRIGGER trg_touch_campaign_map_pois
  BEFORE UPDATE ON public.campaign_map_pois
  FOR EACH ROW EXECUTE FUNCTION public._touch_campaign_map_updated_at();

DROP TRIGGER IF EXISTS trg_touch_campaign_map_drawings ON public.campaign_map_drawings;

CREATE TRIGGER trg_touch_campaign_map_drawings
  BEFORE UPDATE ON public.campaign_map_drawings
  FOR EACH ROW EXECUTE FUNCTION public._touch_campaign_map_updated_at();

ALTER TABLE public.default_maps ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_maps ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_map_tiles ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_map_layers ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_map_pois ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.campaign_map_drawings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "default_maps_select_authenticated" ON public.default_maps;

CREATE POLICY "default_maps_select_authenticated"
  ON public.default_maps FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "campaign_maps_select_members" ON public.campaign_maps;

CREATE POLICY "campaign_maps_select_members"
  ON public.campaign_maps FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_maps.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR campaign_maps.processing_status = 'READY'
        )
    )
  );

DROP POLICY IF EXISTS "campaign_maps_insert_gm_only" ON public.campaign_maps;

CREATE POLICY "campaign_maps_insert_gm_only"
  ON public.campaign_maps FOR INSERT TO authenticated
  WITH CHECK (
    map_type = 'custom'
    AND default_map_id IS NULL
    AND public._is_user_campaign_gm(campaign_id, auth.uid())
  );

DROP POLICY IF EXISTS "campaign_maps_update_gm_only" ON public.campaign_maps;

CREATE POLICY "campaign_maps_update_gm_only"
  ON public.campaign_maps FOR UPDATE TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()))
  WITH CHECK (public._is_user_campaign_gm(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "campaign_maps_delete_gm_custom_only" ON public.campaign_maps;

CREATE POLICY "campaign_maps_delete_gm_custom_only"
  ON public.campaign_maps FOR DELETE TO authenticated
  USING (
    map_type = 'custom'
    AND default_map_id IS NULL
    AND public._is_user_campaign_gm(campaign_id, auth.uid())
  );

DROP POLICY IF EXISTS "campaign_map_tiles_select_members" ON public.campaign_map_tiles;

CREATE POLICY "campaign_map_tiles_select_members"
  ON public.campaign_map_tiles FOR SELECT TO authenticated
  USING (
    default_map_id IS NOT NULL
    OR EXISTS (
      SELECT 1 FROM public.campaign_maps m
      JOIN public.campaign_members cm ON cm.campaign_id = m.campaign_id
      WHERE m.id = campaign_map_tiles.map_id
        AND cm.user_id = auth.uid()
        AND (lower(trim(cm.role)) = 'gm' OR m.processing_status = 'READY')
    )
  );

DROP POLICY IF EXISTS "campaign_map_layers_select_members" ON public.campaign_map_layers;

CREATE POLICY "campaign_map_layers_select_members"
  ON public.campaign_map_layers FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      JOIN public.campaign_maps m ON m.id = campaign_map_layers.map_id
      WHERE cm.campaign_id = campaign_map_layers.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR (
            m.processing_status = 'READY'
            AND campaign_map_layers.is_visible_to_players = true
          )
        )
    )
  );

DROP POLICY IF EXISTS "campaign_map_layers_write_gm_only" ON public.campaign_map_layers;

CREATE POLICY "campaign_map_layers_write_gm_only"
  ON public.campaign_map_layers FOR ALL TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()))
  WITH CHECK (public._is_user_campaign_gm(campaign_id, auth.uid()));

REVOKE SELECT ON public.campaign_map_pois FROM authenticated;

GRANT SELECT (
  id, campaign_id, map_id, layer_id, name, description, category, icon,
  x_coordinate, y_coordinate, is_visible_to_players, linked_mission_id,
  linked_faction_id, image_url, additional_data, created_by, created_at, updated_at
) ON public.campaign_map_pois TO authenticated;

GRANT INSERT, UPDATE, DELETE ON public.campaign_map_pois TO authenticated;

DROP POLICY IF EXISTS "campaign_map_pois_select_members" ON public.campaign_map_pois;

CREATE POLICY "campaign_map_pois_select_members"
  ON public.campaign_map_pois FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      JOIN public.campaign_maps m ON m.id = campaign_map_pois.map_id
      LEFT JOIN public.campaign_map_layers l ON l.id = campaign_map_pois.layer_id
      WHERE cm.campaign_id = campaign_map_pois.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR (
            m.processing_status = 'READY'
            AND campaign_map_pois.is_visible_to_players = true
            AND (campaign_map_pois.layer_id IS NULL OR l.is_visible_to_players = true)
            AND NOT (
              campaign_map_pois.category = 'gig'
              AND lower(COALESCE(campaign_map_pois.additional_data->>'missionStatus', '')) = 'hidden'
            )
          )
        )
    )
  );

DROP POLICY IF EXISTS "campaign_map_pois_write_gm_only" ON public.campaign_map_pois;

CREATE POLICY "campaign_map_pois_write_gm_only"
  ON public.campaign_map_pois FOR ALL TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()))
  WITH CHECK (public._is_user_campaign_gm(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "campaign_map_drawings_select_members" ON public.campaign_map_drawings;

CREATE POLICY "campaign_map_drawings_select_members"
  ON public.campaign_map_drawings FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      JOIN public.campaign_maps m ON m.id = campaign_map_drawings.map_id
      LEFT JOIN public.campaign_map_layers l ON l.id = campaign_map_drawings.layer_id
      WHERE cm.campaign_id = campaign_map_drawings.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR (
            m.processing_status = 'READY'
            AND campaign_map_drawings.is_visible_to_players = true
            AND (campaign_map_drawings.layer_id IS NULL OR l.is_visible_to_players = true)
          )
        )
    )
  );

DROP POLICY IF EXISTS "campaign_map_drawings_write_gm_only" ON public.campaign_map_drawings;

CREATE POLICY "campaign_map_drawings_write_gm_only"
  ON public.campaign_map_drawings FOR ALL TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()))
  WITH CHECK (public._is_user_campaign_gm(campaign_id, auth.uid()));

GRANT SELECT ON TABLE public.default_maps TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_maps TO authenticated;

GRANT SELECT ON TABLE public.campaign_map_tiles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_map_layers TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_map_drawings TO authenticated;

GRANT ALL ON TABLE public.default_maps TO service_role;

GRANT ALL ON TABLE public.campaign_maps TO service_role;

GRANT ALL ON TABLE public.campaign_map_tiles TO service_role;

GRANT ALL ON TABLE public.campaign_map_layers TO service_role;

GRANT ALL ON TABLE public.campaign_map_pois TO service_role;

GRANT ALL ON TABLE public.campaign_map_drawings TO service_role;

REVOKE ALL ON FUNCTION public.ensure_custom_map_default_layers(uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.ensure_custom_map_default_layers(uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_campaign_map_pois(uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_campaign_map_pois(uuid, uuid) TO authenticated;

DO $$
BEGIN
  -- 1) map-originals (private bucket: GMs only)
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES (
    'map-originals',
    'map-originals',
    false,
    52428800,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
  ON CONFLICT (id) DO UPDATE
    SET public = false,
        file_size_limit = 52428800,
        allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp'];

  -- 2) map-tiles (authenticated member read via signed/authenticated URL or public cached CDN tiles)
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES (
    'map-tiles',
    'map-tiles',
    true,
    5242880,
    ARRAY['image/webp', 'image/png', 'image/jpeg']
  )
  ON CONFLICT (id) DO UPDATE
    SET public = true,
        file_size_limit = 5242880,
        allowed_mime_types = ARRAY['image/webp', 'image/png', 'image/jpeg'];

  -- 3) map-poi-images
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES (
    'map-poi-images',
    'map-poi-images',
    true,
    10485760,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
  ON CONFLICT (id) DO UPDATE
    SET public = true,
        file_size_limit = 10485760,
        allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp'];

  -- Storage RLS Policies for map-originals (strict GM read/write/delete inside campaign folder)
  DROP POLICY IF EXISTS "map_originals_gm_select" ON storage.objects;
  CREATE POLICY "map_originals_gm_select"
    ON storage.objects FOR SELECT TO authenticated
    USING (
      bucket_id = 'map-originals'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );

  DROP POLICY IF EXISTS "map_originals_gm_insert" ON storage.objects;
  CREATE POLICY "map_originals_gm_insert"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id = 'map-originals'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );

  DROP POLICY IF EXISTS "map_originals_gm_update" ON storage.objects;
  CREATE POLICY "map_originals_gm_update"
    ON storage.objects FOR UPDATE TO authenticated
    USING (
      bucket_id = 'map-originals'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );

  DROP POLICY IF EXISTS "map_originals_gm_delete" ON storage.objects;
  CREATE POLICY "map_originals_gm_delete"
    ON storage.objects FOR DELETE TO authenticated
    USING (
      bucket_id = 'map-originals'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );

  -- Storage RLS Policies for map-tiles (campaign members can read; only GMs / service_role can mutate)
  DROP POLICY IF EXISTS "map_tiles_member_or_default_select" ON storage.objects;
  CREATE POLICY "map_tiles_member_or_default_select"
    ON storage.objects FOR SELECT
    USING (
      bucket_id = 'map-tiles'
      AND (
        split_part(name, '/', 1) = 'default'
        OR (
          split_part(name, '/', 1) = 'campaigns'
          AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
        )
      )
    );

  DROP POLICY IF EXISTS "map_tiles_gm_write" ON storage.objects;
  CREATE POLICY "map_tiles_gm_write"
    ON storage.objects FOR ALL TO authenticated
    USING (
      bucket_id = 'map-tiles'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    )
    WITH CHECK (
      bucket_id = 'map-tiles'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );

  -- Storage RLS Policies for map-poi-images
  DROP POLICY IF EXISTS "map_poi_images_public_select" ON storage.objects;
  CREATE POLICY "map_poi_images_public_select"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'map-poi-images');

  DROP POLICY IF EXISTS "map_poi_images_gm_write" ON storage.objects;
  CREATE POLICY "map_poi_images_gm_write"
    ON storage.objects FOR ALL TO authenticated
    USING (
      bucket_id = 'map-poi-images'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    )
    WITH CHECK (
      bucket_id = 'map-poi-images'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );
EXCEPTION
  WHEN OTHERS THEN
    NULL;
END $$;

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

REVOKE ALL ON FUNCTION public.get_campaign_map_gig_participants(uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_campaign_map_gig_participants(uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.join_campaign_map_gig(uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.join_campaign_map_gig(uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.leave_campaign_map_gig(uuid, uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.leave_campaign_map_gig(uuid, uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.complete_campaign_map_gig(uuid, uuid, jsonb) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.complete_campaign_map_gig(uuid, uuid, jsonb) TO authenticated;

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

DROP TRIGGER IF EXISTS trg_guard_campaign_character_cash_update ON public.campaign_characters;

CREATE TRIGGER trg_guard_campaign_character_cash_update
  BEFORE UPDATE ON public.campaign_characters
  FOR EACH ROW EXECUTE FUNCTION public._guard_campaign_character_cash_update();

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

REVOKE ALL ON FUNCTION public.gm_set_campaign_edition(uuid, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.gm_set_campaign_edition(uuid, text) TO authenticated;

GRANT SELECT ON TABLE public.campaign_members TO service_role;

GRANT SELECT ON TABLE public.campaigns TO service_role;

-- ------------------------------------------------------------------------------
-- PHASE D: REFERENCE SEED DATA & IDEMPOTENT BACKFILLS
-- ------------------------------------------------------------------------------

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

INSERT INTO public.default_factions (
  id, name, alias, category, creed, threat_level, influence_level, reputation,
  territory, headquarters, leaders, specialties, signature_gear, allies, enemies,
  affiliations, overview, history, tactical_profile, edgerunner_advisory,
  additional_info, image_url, accent_color
)
VALUES
  ('arasaka', 'ARASAKA CORPORATION', 'The Black Dragon // Corporate Hegemon', 'megacorp', 'Security, Honor, and Absolute Corporate Dominion.', 'Extreme', 'Global Superpower', '', 'Corporate Plaza, City Center, Arasaka Waterfront', 'Tokyo, Japan (Arasaka Tower, Night City)', '["Saburo Arasaka (Emperor)","Hanako Arasaka","Yorinobu Arasaka","Goro Takemura"]'::jsonb, '["Corporate Security","Banking & Asset Management","Wetware & Relic Tech","Private Military Forces"]'::jsonb, '["Arasaka 1204 Pistol","Arasaka Tamayura","Subdermal Black-ICE Plating","Jinguji Nanoweave Suits"]'::jsonb, '["Tyger Claws (Clandestine proxy)","NCPD (Financial donor)"]'::jsonb, '["Militech","Kang-Tao","Maelstrom"]'::jsonb, '', 'Founded in the late 19th century and steered to global dominance by the ruthless centenarian Saburo Arasaka, Arasaka Corporation is the most feared defense contractor, security provider, and financial conglomerate on Earth. Their armed black-ops operatives guard megacorporate elites across all continents.', 'After the cataclysmic detonation of Arasaka Tower during the 4th Corporate War in 2023, Arasaka was banned from American soil. In 2070, Mayor Lucius Rhyne invited them back to protect Night City from NUSA reunification, cementing their stranglehold over the City Center.', 'Arasaka security details deploy disciplined corporate samurai equipped with top-tier reflex boosters, internal cyberdecks with military-grade counter-ICE, and heavy smart-targeting submachine guns. They fight in coordinated fireteams supported by autonomous gunships.', 'Never cross an Arasaka executive without a clean exit route and off-grid burner identity. Their internal counter-intelligence division will trace contract payments down to the penny.', '', NULL, '#ff003c'),
  ('militech', 'MILITECH ARMS INTERNATIONAL', 'The War Machine // NUSA Hammer', 'megacorp', 'Peace Through Superior Firepower.', 'Extreme', 'Global Superpower', '', 'Heywood, Militech Proving Grounds, Santo Domingo Borders', 'Washington D.C., NUSA (Militech Tower, Night City)', '["Donald Lundee (CEO)","Rosalind Myers (NUSA President / Former CEO)","Meredith Stout"]'::jsonb, '["Heavy Military Hardware","Armored Combat Vehicles","Small Arms Manufacturing","Government PMC Contracts"]'::jsonb, '["Militech M-10AF Lexington","Militech Crusher Shotgun","Basilisk Hovertank","Titan Exoskeleton"]'::jsonb, '["New United States of America (NUSA)","6th Street (Covert armaments distributor)"]'::jsonb, '["Arasaka","Kang-Tao","Maelstrom","Wraiths"]'::jsonb, '', 'Militech is the premier arms manufacturer and military supplier in the Western Hemisphere. Functioning virtually as the standing army of the New United States of America, Militech produces everything from standard 9mm service pistols to planetary combat hovertanks and orbital drop pods.', 'A fierce adversary of Arasaka throughout the brutal 4th Corporate War, Militech suffered heavy losses but consolidated massive power over the NUSA federal government. In Night City, they wage a ceaseless cold war against Arasaka influence across the Pacific Rim.', 'Militech infantry favor relentless frontal suppression: heavy ballistic armor, drone strike support, high-caliber assault rifles, and cybernetically reinforced shock troopers. They do not negotiate once tactical engagement parameters are authorized.', 'Militech pays well for corporate espionage against Arasaka, but treats independent contractors as disposable collateral. Clear your operational trails immediately.', '', NULL, '#0088ff'),
  ('kang-tao', 'KANG-TAO', 'The Smart Weapon Pioneers', 'megacorp', 'Targeting Perfection via Autonomous Computation.', 'Very High', 'Global Tech Giant', '', 'Charter Hill, Pacific Outposts, High-Tech Industrial Hubs', 'Shenyang, China (Charter Hill Complex, Night City)', '["Zhiming Xu (Chief Executive)","Hellman (Former Arasaka Relic Scientist)"]'::jsonb, '["Smart-Targeting Microchips","Guided Gyrojet Munitions","Advanced Kinetic Batteries","Biometric Net Security"]'::jsonb, '["Kang-Tao G-58 Dian SMG","Kang-Tao L-69 Zhuo Smart Shotgun","Smart-Link Cyberware Grips"]'::jsonb, '["Far East Trade League"]'::jsonb, '["Arasaka","Militech","Tyger Claws"]'::jsonb, '', 'A newly ascended Asian corporate powerhouse that underwent explosive growth in the 2060s. Kang-Tao revolutionized urban warfare by inventing self-guiding smart weapons that curve bullets around cover to strike enemy vitals with computer-calculated lethal accuracy.', 'Formerly a stagnant state-backed defense firm, Kang-Tao underwent aggressive restructuring and poached top engineers from across the globe. Their cutting-edge smart weaponry forced Militech and Arasaka to scramble to match their computational tracking patents.', 'Kang-Tao operatives rarely aim down physical sights; their weapons calculate enemy coordinates through cover and deploy trajectory-correcting micro-thruster bullets. Engaging them in open ground is suicide.', 'If hunting or escorting high-value Kang-Tao assets, carry electromagnetic jammer grenades or signal-scrambling cyberware to break smart bullet trajectory locks.', '', NULL, '#ffb700'),
  ('trauma-team', 'TRAUMA TEAM INTERNATIONAL', 'The 3-Minute Life Savers // Combat Medics', 'megacorp', 'From Distress Call to Extraction in Under 180 Seconds.', 'Very High', 'Dominant Medical Monopoly', '', 'All Night City Sectors (Airborne AV Patrols & Medical Centers)', 'Los Angeles, California (Night City Medical Center)', '["Field Commander Vance","Chief Medical Officer Sterling"]'::jsonb, '["Paramedic Extraction","Combat Trauma Surgery","Rapid Aerodyne Insertion","Biomonitor Life-Tracking"]'::jsonb, '["Trauma Aerodyne AV-4","Hemostatic Spray Foam","Automated Defibrillators","Smart Submachine Guns"]'::jsonb, '["Any subscriber in good standing (Platinum Plan)"]'::jsonb, '["Anyone impeding medical evacuation or aiming weapons at rescue personnel"]'::jsonb, '', 'Trauma Team is a private paramedical and armed rapid-response service. When a paid subscriber suffers trauma or critical life drops, biometric telemetry dispatches an armored AV-4 staffed by armed paramedics who will shoot through any warzone to retrieve the client.', 'Formed during the violent collapse of public healthcare in the late 20th century, Trauma Team turned medical survival into a luxury subscription tier. Their reputation for relentless extraction at gunpoint is unmatched in urban history.', 'Paramedics deploy in teams of four: two combat surgeons and two heavy suppression guards wielding submachine guns and tactical shotguns. Any combatant within 10 meters who fails to lay face down with weapons holstered is eliminated on sight.', 'When Trauma Team lands, step back 20 paces and keep your hands visible. They will not ask questions before neutralizing perceived obstacles to their client.', '', NULL, '#00e5ff'),
  ('biotechnica', 'BIOTECHNICA', 'The Bio-Architects // Masters of CHOOH2', 'megacorp', 'Re-engineering Nature for Humanity’s Tomorrow.', 'High', 'Global Agricultural & Genetic Monopoly', '', 'Southern Badlands Protein Farms, Regional Biotechnology Labs', 'Rome, Italy (Night City Regional Office, City Center)', '["Nicolo Loggagia (Founder / Geneticist)","Joanne Koch (R&D Director)"]'::jsonb, '["CHOOH2 Synthetic Fuel","Cloning & Organ Printing","Genetically Modified Protein","Synthetic Pathogens"]'::jsonb, '["Bio-Sensors","Synthetic Wheat Hybrids","Immuno-Regenerative Cyberware","Genetic Sequencers"]'::jsonb, '["Petrochem (Distribution partner)","NCPD"]'::jsonb, '["Eco-terrorists","Nomads (over farmland disputes)","Valentinos"]'::jsonb, '', 'Biotechnica is the architect of modern survival. When global fossil fuels vanished and ecological collapse destroyed arable soil, Biotechnica patented synthetic genetically modified wheat (Triticum Vulgaris) that produces CHOOH2, the synthetic grain alcohol powering every engine on the planet.', 'Holding the exclusive worldwide patent on CHOOH2 granted Biotechnica immortal financial royalty. Beneath their clean agricultural facade, however, whistleblowers allege dangerous cloning labs, unauthorized human trials, and synthetic virus weaponization.', 'Biotechnica relies on private contracted security and automated drone perimeters. In high-stakes operations, they deploy corporate fixers and specialized wetware hitmen to erase loose ends without a trace.', 'Contracting for Biotechnica involves handling classified biological canisters and toxic compounds. Never open the cargo without containment seals verified.', '', NULL, '#00ff66'),
  ('petrochem', 'PETROCHEM', 'The Fuel Barons // Petrochemical Powerhouse', 'megacorp', 'Fueling Global Industry at Any Cost.', 'High', 'Global Energy Giant', '', 'Night City Refinery Complex, Industrial District, Badlands Wells', 'Dallas, Texas (Night City Industrial Terminal)', '["CEO Douglas Hunt","VP of Security Karen Cross"]'::jsonb, '["CHOOH2 Refining","Plastics & Synthetic Polymers","Agrochemicals","Pipeline Infrastructure"]'::jsonb, '["Industrial Hazmat Suits","Refinery Defense Drones","High-Temp Thermal Cannons"]'::jsonb, '["Biotechnica (Fuel production agreement)"]'::jsonb, '["SovOil","Aldecaldos (Fuel hijacking skirmishes)"]'::jsonb, '', 'Petroleum Chemicals (Petrochem) is the largest refiner and supplier of synthetic fuel on the planet. Owning millions of acres of farmland across the American Midwest and colossal coastal refineries, Petrochem fuels every automobile, AV, factory, and generator in Night City.', 'Petrochem fought the savage 2nd Corporate War against SovOil over oceanic oilfields and refinery monopolies. The war leveled vast regions of the South Pacific and solidified their cutthroat corporate security doctrines.', 'Refinery security forces are armed for hazardous and flammable combat environments: fire-suppression gear, non-sparking shotguns, ballistic barricades, and heavy automated perimeter turrets.', 'Stealing fuel tankers from Petrochem offers huge black-market payouts, but their pursuit squads track encrypted telemetry beacons across hundreds of miles of highway.', '', NULL, '#ff7700'),
  ('night-corp', 'NIGHT CORP', 'The Ghost of Richard Night // The City Builders', 'megacorp', 'Building and Protecting the Metropolis of the Free.', 'Very High', 'Local Municipal Infrastructure Controller', '', 'Delamain Networks, Maglev Rail, Municipal Power & Water Grids', 'Night City (Night Corp Tower, Center)', '["Miriam Night (Chairwoman)","Clandestine AI Directorate"]'::jsonb, '["Civil Engineering","Subway & Maglev Transit","Public Utilities","Subconscious Mind-Control Netware"]'::jsonb, '["Infrastructure Master-Keys","Netwatch-Evading Data Nodes","Clandestine AI Relays"]'::jsonb, '["Night City Council","Mayor Office"]'::jsonb, '["Netwatch (Suspicious of AI tampering)","Arasaka (Underground corporate struggle)"]'::jsonb, '', 'Founded by Miriam Night following the tragic assassination of city architect Richard Night, Night Corp manages the foundational public works of Night City: power grids, water purification, maglev transit, and civil construction. Beneath their benign municipal public image lies the most secretive research division in the world.', 'While mega-powers wage wars in the streets, Night Corp quietly embeds sensors, fiber-optic surveillance, and classified cognitive behavioral modulators into every skyscraper and transit tunnel built in the city.', 'Night Corp rarely deploys visible armed soldiers; they control the environment itself. Blast doors seal shut, automated defense turrets activate, and target identities are flagged across NCPD networks before intruders even realize they are trapped.', 'If a fixer offers a gig involving Night Corp subway junctions or server nodes, expect ghost-tier Black-ICE and untraceable mental manipulation software.', '', NULL, '#9933ff'),
  ('zetatech', 'ZETATECH', 'The Neural Engineers', 'megacorp', 'Elevating the Neural Interface Beyond Flesh.', 'Moderate', 'Major Tech Innovator', '', 'Arroyo, Charter Hill, Tech Parks', 'Cupertino, California (Night City Tech Center)', '["Dr. Arthur Vance","Elena Vance"]'::jsonb, '["Operating System Sandevistans","Neural Processors","Cyberdecks","Combat Drones"]'::jsonb, '["Zetatech Berserk Mk.4","Zetatech Cyberdeck","Scout Surveillance Quadcopters"]'::jsonb, '["Tech Fixers","Independent Ripperdocs"]'::jsonb, '["Militech (Commercial rivals in drone tech)"]'::jsonb, '', 'Zetatech is an American high-tech computing and wetware hardware firm specializing in neural coprocessors, drone flight computers, and consumer cyberdecks. They hold a massive share of the mid-tier edgerunner and street netrunner market.', 'Formed during the silicon revolution of Northern California, Zetatech carved out a market niche by releasing open-architecture cyberdecks that edgerunners could customize and overclock without voiding factory kernel signatures.', 'Zetatech relies on drone swarms and remote netrunning sentinels. Their security officers use fast reflex cyberware and tactical stun weapons to capture industrial spies alive for counter-interrogation.', 'Ripperdocs swear by Zetatech neural processors for stability. If you want high performance without corporate telemetry phone-home backdoors, Zetatech is a reliable pick.', '', NULL, '#00ddbb'),
  ('kendachi', 'KENDACHI', 'Kenshiri-Adachi // Masters of the Razor', 'megacorp', 'Precision Cutting for the Modern Samurai.', 'High', 'Specialized Weapon Powerhouse', '', 'Watson Industrial Sector, High-End Armories', 'Tokyo, Japan (Night City Showroom)', '["Chairman Adachi","Master Bladesmith Kenjiro"]'::jsonb, '["Monofilament Wire","Vibro-Blades & Katanas","Thermal Particle Weaponry","Exotic Melee Cyberware"]'::jsonb, '["Kendachi Monocutter","Kendachi Dragonvibro Katana","Mantis Blade Upgrades"]'::jsonb, '["Arasaka (Historic component supplier)","Tyger Claws"]'::jsonb, '["Kang-Tao (Market friction)"]'::jsonb, '', 'Kenshiri-Adachi, widely known as Kendachi, is the world’s preeminent manufacturer of high-tech melee weapons, mono-molecular cutting tools, and specialized cyber-enhancements. If an assassin needs a blade that can slice clean through reinforced chassis steel, they purchase Kendachi.', 'With origins dating back to feudal Japanese blacksmithing clans, Kendachi mechanized its master bladecraft in the 21st century by bonding monofilament wire to high-tensile carbon blades under magnetic containment fields.', 'Bodyguards and enforcers wielding Kendachi hardware specialize in blinding close-quarters melee ambushes, utilizing sub-second reflex boosters to dismember foes before firearms can be drawn.', 'Never parry a Kendachi monoblade with ordinary steel or bare cyberarms; the molecular edge will cleave through standard armor plates effortlessly.', '', NULL, '#e60000'),
  ('kiroshi-optics', 'KIROSHI OPTICS', 'The Eyes of Night City', 'megacorp', 'See Tomorrow with Total Clarity.', 'Moderate', 'Global Optical & Cyber-eye Monopoly', '', 'Kabuki, Little China, Japantown Clinics', 'Nagano, Japan (Night City Clinic Towers)', '["CEO Ryoko Kiroshi","Director Matsuoka"]'::jsonb, '["Cyber-eyes & Neural HUDs","Thermal & Threat Sensors","Facial Recognition Systems","Optical Camouflage"]'::jsonb, '["Kiroshi Optics Mk.1 / Mk.2 / Mk.3","Threat Detector Firmware","Target Analysis Shard"]'::jsonb, '["NCPD (Facial database supplier)","Virtually every Ripperdoc clinic"]'::jsonb, '["Scavengers (black-market counterfeiters)"]'::jsonb, '', 'Kiroshi Optics controls an overwhelming monopoly over ocular cyberware and sensory HUD systems. Nearly every citizen, mercenary, and corporate executive in Night City sees the world through Kiroshi glass lenses and biometric retinal displays.', 'Kiroshi rose to market dominance by offering pristine optical clarity with zero surgical rejection rates. Their firmware updates seamlessly overlay city transit maps, weapon reticles, and caller ID feeds directly into the human visual cortex.', 'Kiroshi’s direct security footprint is limited, but their surveillance reach is ubiquitous. Retinal scanners at every door, alleyway camera, and weapon sight report telemetry back to their encrypted servers.', 'Make sure your Kiroshi eye firmware has privacy scamblers installed; unverified firmware updates have been known to feed telemetry directly to NCPD warrant databases.', '', NULL, '#00ffff'),
  ('sovoil', 'SOVOIL', 'The Siberian Colossus', 'megacorp', 'Industrial Dominance Through Raw Petrochemical Might.', 'High', 'Eurasian Energy Sovereign', '', 'Port of Night City Docks, Tanker Terminals', 'Moscow, Neo-Soviet Union', '["Anatoly Tarasov","General Sidorov"]'::jsonb, '["Siberian Oil Extraction","Heavy Diesel Locomotives","Super-Tanker Fleets","Heavy Body Modification"]'::jsonb, '["SovOil Heavy Breaker Shotgun","Synthetic Lubricants","Cyrillic Sub-Processors"]'::jsonb, '["Neo-Soviet Trade Bureau","Russian Fixers"]'::jsonb, '["Petrochem","Militech"]'::jsonb, '', 'SovOil is the colossal state-backed energy and petrochemical conglomerate of the Neo-Soviet Union. Holding immense natural petroleum and shale reserves across Siberia and the Arctic shelf, SovOil conducts aggressive oceanic trade across the globe.', 'SovOil emerged victorious from the Second Corporate War by devastating Petrochem’s offshore drilling platforms, retaining an uncontested energy monopoly across Europe and Northern Asia.', 'SovOil security personnel are heavily built Soviet veterans outfitted with reinforced titanium bone lacing, industrial shock padding, and heavy-caliber automatic shotguns built for blizzard survival.', 'SovOil pays for contracts in gold-backed Eurodollars or raw fuel allotments. They do not tolerate double-agents or corporate leaks.', '', NULL, '#cc0022'),
  ('orbital-air', 'ORBITAL AIR', 'The Gateway to the Stars', 'megacorp', 'Bridging Earth and Low-Orbit Colonies.', 'High', 'Global Aerospace & Orbital Transport Monopoly', '', 'Night City Spaceport, Coastal Launch Facilities', 'Nairobi, Kenya (Night City Spaceport Island)', '["Director Paul Ochieng","Station Commander Dubois"]'::jsonb, '["Suborbital Shuttles","Spaceport Security","Cargo Launch Railguns","Zero-G Cyberware"]'::jsonb, '["Orbital EVA Suits","Recoilless Micro-Jets","Sub-Orbital Ticket Passes"]'::jsonb, '["Highrider Orbital Confederation","Eurobank"]'::jsonb, '["Smugglers","Militech (Airspace jurisdiction disputes)"]'::jsonb, '', 'Orbital Air operates the world’s spaceports, suborbital transport shuttles, and cargo mass-drivers connecting Earth to the Moon colonies, Crystal Palace, and low-orbit manufacturing stations. In Night City, they control the heavily fortified spaceport island off the coast.', 'Headquartered in Kenya along the Earth’s equator for optimal rocket trajectory physics, Orbital Air maintained strict neutrality during the Corporate Wars, ensuring their spaceports remained untouchable neutral zones.', 'Spaceport perimeters are fortified with automated surface-to-air missile batteries, thermal imaging sweeps, and zero-G trained tactical rapid-response squads with magnetic boots and EMP rifles.', 'Entering the Orbital Air spaceport requires genuine corporate credentials or an authentic forged bio-passport. Do not bring unauthorized firearms through the transit security gates.', '', NULL, '#3366ff'),
  ('maelstrom', 'MAELSTROM', 'The Metal-Heads // Cyberpsycho Syndicate', 'gang', 'Strip Away the Weakness of Human Flesh.', 'Extreme', 'Dominant North Watson Warlords', '', 'Northside Industrial District (NID), Kabuki, Totentanz Club', 'All Foods Meatpacking Plant / Totentanz Club', '["Royce (Simon Randall)","Dum Dum","Brick (Former Boss)"]'::jsonb, '["Extreme Cybernetic Modification","Illegal Black-Market Combat Tech","Sub-Machinegun Autofire","Illegal Braindance Snuff"]'::jsonb, '["Custom Optics Clusters (All-Face Implants)","Tech Shotguns","Mantis Blades","Reflex Boosters"]'::jsonb, '["Corrupt Scavenger Rings (Arms deals)"]'::jsonb, '["The Mox","Tyger Claws","Valentinos","NCPD / MaxTac"]'::jsonb, '', 'Maelstrom is an ultra-violent boostergang obsessed with cyberware modification, body transhumanism, and ritualistic cyberpsychosis. Members replace large portions of their skulls with multi-eyed crimson optical clusters and inject combat stims directly into their spinal cords.', 'Forged from the shattered remnants of the Iron Sights and Red Chrome Legion after the 4th Corporate War, Maelstrom carved out a brutal fiefdom in the abandoned factory complexes of Northside Watson. They operate the infamous death-metal meat club, the Totentanz.', 'Maelstromers attack with reckless adrenaline-fueled ferocity. They charge through gunfire with armored dermal plates, wielding heavy tech shotguns and submachine guns while flashing blinding strobe implants to disorient their targets.', 'Never negotiate with Maelstrom without an armed escort. Their mood can swing from calm business to homicidal cyberpsychosis over a single word.', '', NULL, '#ff003c'),
  ('valentinos', 'VALENTINOS', 'Los Valentinos // The Kings of Heywood', 'gang', 'Family, Honor, Faith, and Santa Muerte.', 'High', 'Largest Street Gang in Night City (~6,000 members)', '', 'Heywood (The Glen, Vista Del Rey), Wellsprings', 'El Pinche Pollo / Barrio Chapels of Vista Del Rey', '["Padre (Sebastian Ibarra - Fixer)","Gustavo Orta","Jackie Welles (Former)"]'::jsonb, '["Arms Smuggling","Illegal Street Racing","Lowrider Modification","Protection & Neighborhood Rackets"]'::jsonb, '["Gold-Plated Revolvers","Embroidered Leather Jackets","Santa Muerte Talismans","Reinforced Cyber-Fists"]'::jsonb, '["Heywood Community","Local Street Fixers"]'::jsonb, '["6th Street","Maelstrom","Militech"]'::jsonb, '', 'The Valentinos are one of the oldest and largest street gangs in Night City, commanding thousands of loyal members across Heywood. Deeply rooted in Chicano heritage and devotion to Santa Muerte, they are fiercely protective of their neighborhoods and families.', 'Beginning as a collection of smooth-talking street casanovas in the 2020s, the Valentinos hardened into a formidable criminal syndicate over decades of street wars against corporate encroachment and rival gangs.', 'Valentinos value honor, marksmanship, and close-quarters hand-to-hand combat. They wield high-caliber customized pistols, chrome cyber-limbs with custom gold filigree, and fight with fearless passion for their brothers.', 'If you respect their neighborhood codes and avoid disrespecting their elders or faith, the Valentinos can be trustworthy allies. Disrespect them, and the entire barrio will hunt you down.', '', NULL, '#ffb700'),
  ('sixth-street', '6TH STREET', 'The Patriotic Militia // Red, White & Boom', 'gang', 'Defending the American Dream with Lead and Fire.', 'High', 'Dominant Power in Santo Domingo', '', 'Santo Domingo (Arroyo, Rancho Coronado)', 'Rancho Coronado Warehouse Depot', '["Gunner (Will Hicks)","Rick (Tech Sergeant)"]'::jsonb, '["Military Weapon Modding","Vigilante Protection","Chop Shops & Vehicle Theft","Bootleg Alcohol Stills"]'::jsonb, '["Militech Surplus Assault Rifles","Patriotic Cyberware Camo","Heavy Combat Shotguns"]'::jsonb, '["Militech (Unofficial weapons pipeline)"]'::jsonb, '["Valentinos","Scavengers","NCPD (Jurisdictional friction)"]'::jsonb, '', '6th Street was formed fifty years ago by patriotic war veterans of the 4th Corporate War who took up arms to protect their neighborhoods from local street gangs. Today, however, their noble vigilante ideals have largely degenerated into extortion, racketeering, and illegal gun-running.', 'Tired of police corruption and corporate abandonment, veteran soldiers in Santo Domingo formed neighborhood watch patrols that swelled into an organized paramilitary gang draped in flags, tactical camo, and military surplus.', '6th Street operates like regular army infantry: designated marksmen, heavy suppression machine gunners, tactical cover fire, and defensive perimeter ambushes. They fight with military discipline and battlefield coordination.', 'Do not insult the New United States flag or question their service medals when drinking in Santo Domingo bars. Keep your business strictly professional.', '', NULL, '#3388ff'),
  ('tyger-claws', 'TYGER CLAWS', 'The Yakuza of Japantown', 'gang', 'Discipline, Profit, and Total Control of the Night.', 'Very High', 'Overlords of Night City Nightlife (~5,500 members)', '', 'Westbrook (Japantown, Charter Hill), Little China', 'Clouds (Megabuilding H8) / Clouds Management', '["Hiromi Sato","Jotaro Shobo","Maiko Maeda"]'::jsonb, '["Nightclubs & Brothels","Illegal Braindance Distribution","High-Speed Motorcycle Gangs","Human Trafficking"]'::jsonb, '["Kendachi Katanas & Wakizashis","Tattooed Dermal Armor","Yaiba Kusanagi Sportbikes","Smart Pistols"]'::jsonb, '["Arasaka (Clandestine corporate sponsors)"]'::jsonb, '["The Mox","Maelstrom","Valentinos","Steel Dragons"]'::jsonb, '', 'The Tyger Claws are a ruthless Japanese syndicate controlling the lucrative vice, entertainment, and nightlife districts of Westbrook and Japantown. Easily recognized by their luminous light-emitting cyber-tattoos and racing motorcycles, they maintain close back-channel ties to Arasaka.', 'Originally established in the 2010s as a community defense group for Japanese immigrants in Watson, the Tyger Claws received covert financial and technological backing from Arasaka executives, transforming them into a citywide criminal empire.', 'Tyger Claws strike with blinding speed: motorcycle drive-bys, high-frequency monomolecular katanas, and smart pistols. They prioritize fast evasion cyberware and stealth reflexes over brute armor.', 'Crossing a Tyger Claw lieutenant in Japantown brings the wrath of both the gang and Arasaka corporate security. Tread with extreme discretion in Clouds or Megabuilding H8.', '', NULL, '#00f0ff'),
  ('voodoo-boys', 'VOODOO BOYS', 'The Deep-Net Cryptographers // Blackwall Divers', 'gang', 'Transcend the Blackwall and Survive the Digital Apocalypse.', 'Extreme', 'Supreme Netrunner Enclave in Pacifica', '', 'Pacifica (Coastview, West Wind Estate, Batty’s Hotel)', 'Batty’s Hotel / Pacifica Mall Deep Bunker', '["Maman Brigitte","Placide","Ti Neptune"]'::jsonb, '["Deep-Net Hacking","Blackwall Infiltration","Military Icebreaking","Subdermal Cryogenic Net-Suits"]'::jsonb, '["Military Grade Cyberdecks","Liquid-Nitrogen Cooling Rigs","Autonomous Daemons","Data Shards"]'::jsonb, '["Haitian Diaspora in Pacifica"]'::jsonb, '["Netwatch","Animals","All Corporate Entities"]'::jsonb, '', 'The Voodoo Boys are a secretive, insular netrunner faction composed primarily of Haitian refugees who settled in Pacifica following the climate catastrophe in the Caribbean. Their primary goal is piercing the Blackwall to make contact with rogue autonomous AIs beyond the digital frontier.', 'When corporate investors abandoned Pacifica during the financial crash, the Haitian community established a sovereign off-grid society. The Voodoo Boys turned Pacifica into an impenetrable digital fortress untamed by Netwatch.', 'The Voodoo Boys fight predominantly through the Net. Within seconds of visual contact, their netrunners upload deadly combat daemons—Short Circuit, Synapse Burnout, and Cyberware Malfunction—frying enemies from inside their own nervous systems.', 'The Voodoo Boys view outsiders ("ranyon") purely as disposable pawns to be discarded after use. Never connect to their subnet without isolated personal ICE.', '', NULL, '#9900ff'),
  ('the-mox', 'THE MOX', 'The Protectors of Lizzie’s // Dolls & Outcasts', 'gang', 'Never Again Will We Suffer in Silence.', 'Moderate', 'Regional Protectors of Sex Workers & Marginalized', '', 'Watson (Lizzie’s Bar, Kabuki Outskirts)', 'Lizzie’s Bar, Kabuki', '["Judy Alvarez (Tech Specialist)","Susie Q (Leader)"]'::jsonb, '["Dollhouse Protection","Braindance Editing","Shotgun Ambush Defense","Neon Body Modification"]'::jsonb, '["Modified Carnage Shotguns","Baseball Bats with Razor Wire","Neon Cybernetic Skin"]'::jsonb, '["Independent Joytoys","Mercenaries of Watson"]'::jsonb, '["Tyger Claws","Scavengers","Corrupt Fixers"]'::jsonb, '', 'The Mox are a defensive, self-governing gang formed in memory of Elizabeth "Lizzie" Borden, a strip club owner who fought back against abusive clients. Composed of sex workers, dolls, bouncers, and queer outcasts, they protect marginalized workers from predatory gangs and corporate exploitation.', 'Following the brutal murder of a worker and Lizzie’s subsequent retaliation and death in 2067, street riots broke out. Those inspired by her bravery banded together to ensure street workers would never again face violence alone.', 'The Mox do not seek expansionist turf wars; they defend Lizzie’s Bar with fanatical loyalty. Their combatants wield modified high-impact shotguns, electro-shock clubs, and deploy tactical flashbangs to neutralize aggressors.', 'Lizzie’s Bar is one of the few places in Night City where an edgerunner can relax with a drink without fearing a back-alley shakedown. Treat their staff with respect.', '', NULL, '#ff00aa'),
  ('animals', 'ANIMALS', 'The Meat-Heads // The Juice Beasts', 'gang', 'Raw Biological Prowess Over Cybernetic Crutches.', 'High', 'Bouncers & Pit Fighters Across Night City', '', 'Pacifica (Grand Imperial Mall), Westbrook Gyms, City Docks', 'Grand Imperial Mall, Pacifica', '["Sasquatch (Matilda K. Rose)","Razor Hughes (Champion Boxer)"]'::jsonb, '["Extreme Biosculpting","The \"Juice\" Combat Steroids","Heavy Melee & Boxing","Bouncer & Enforcer Hire"]'::jsonb, '["Giant Kinetic Sledgehammers","Internal Hydraulic Muscle Grafts","Ultra-Heavy LMGs"]'::jsonb, '["Netwatch (Tactical alliance in Pacifica)"]'::jsonb, '["Voodoo Boys","Maelstrom","Scavengers"]'::jsonb, '', 'The Animals reject traditional digital cyberware, neural cyberdecks, and reflex chips, viewing them as crutches for the weak. Instead, they sculpt their human bodies into towering behemoths of bone and muscle through synthetic gene therapy, animal DNA grafting, and experimental steroids called "Juice."', 'Formed in the fighting rings and underground gyms of Night City, the Animals established a hierarchy governed strictly by physical dominance. The strongest fighter commands the pack.', 'Animals charge like freight trains. Their natural dermal density deflects small arms fire, and a single blow from their cybernetically enhanced hydraulic fists or massive sledgehammers can shatter power armor.', 'Do not attempt to grapple or fist-fight an Animal unless you have gorilla arms calibrated to industrial specs. Keep distance and use high-caliber armor-piercing rounds.', '', NULL, '#ff3300'),
  ('scavengers', 'SCAVENGERS', 'The Scavs // Organ & Chrome Harvesters', 'gang', 'Your Chrome Belongs to the Butcher Block.', 'Very High', 'Underground Predators Throughout Night City', '', 'Abandoned Basements, Slums of Watson, Arroyo Garages', 'Mobile Chop-Shops & Butcher Dens', '["Local Cell Butchers (Decentralized Ring)"]'::jsonb, '["Abduction & Human Butchery","Black-Market Cyberware Stripping","Unlicensed Net-Trapping","Russian Military Surplus"]'::jsonb, '["Defibrillator Shocks","Bone Saws & Surgical Scalpels","Rostovic DB-4 Igla Shotgun"]'::jsonb, '["Black-Market Ripperdocs","Corrupt Maelstrom Traders"]'::jsonb, '["Everyone in Night City (Universal enemy of humanity)"]'::jsonb, '', 'The Scavengers are the most reviled group in Night City. Operating in decentralized cells, they kidnap unsuspecting citizens, tourists, and wounded mercenaries to violently slice out their valuable implants and organs for resale on the black market.', 'Originating from organized Russian human-trafficking syndicates, the Scavs proliferated across Night City’s lawless outskirts. They have no ideology, no honor code, and no political aspirations—only brutal financial greed.', 'Scavs prefer ambush tactics: EMP traps, tranquilizer darts, and sudden overwhelm. Once engaged, they fight dirtily with flash grenades, serrated surgical blades, and rusty Soviet-era automatic weapons.', 'If captured by Scavengers, you have minutes before the surgical tools arrive. Carry hidden panic beacon cyberware and never travel alone through unlit alleys in Kabuki.', '', NULL, '#aa0000'),
  ('barghest', 'BARGHEST', 'The Dogs of Hansen // Dogtown Military Dictatorship', 'gang', 'In Dogtown, Colonel Hansen Is Law.', 'Extreme', 'Absolute Rulers of Dogtown (Pacifica Enclave)', '', 'Dogtown (EBM Petrochem Stadium, Black Sapphire)', 'Black Sapphire / Luxor High Wellness Resort', '["Colonel Kurt Hansen","Bennett","Jago"]'::jsonb, '["Black-Market Military Hardware","Artillery & Heavy Anti-Air Defense","Contraband Smuggling","Urban Warfare"]'::jsonb, '["Modified Militech Lexington","Barghest Camo Plate Armor","Autonomous Attack Drones"]'::jsonb, '["International Arms Cartels"]'::jsonb, '["NUSA","Militech","Arasaka","Pacifica Gangs"]'::jsonb, '', 'BARGHEST is a private military junta commanding the walled-off combat zone of Dogtown. Founded by rogue Militech officer Colonel Kurt Hansen after the Unification War, BARGHEST operates as both the despotic government and military police of the most dangerous district in North America.', 'During the Unification War, Hansen refused to surrender his Pacifica enclave when the peace treaty was signed. He sealed the perimeter with concrete blast walls and anti-aircraft cannons, declaring Dogtown a tax-free haven for black-market arms dealers and corporate defectors.', 'BARGHEST troops are seasoned professional soldiers equipped with customized military-grade rifles, heavy kinetic barriers, combat exoskeletons, and heavily armed gunships. They operate with brutal tactical precision.', 'Dogtown has no NCPD jurisdiction and no corporate laws. If you run afoul of BARGHEST checkpoints, your body will end up dumped in the Pacifica ditch before sunrise.', '', NULL, '#00cc66'),
  ('aldecaldos', 'ALDECALDOS', 'The Nomad Family // Badlands Freeborn', 'gang', 'Family Above All Else.', 'Moderate', 'Leading Nomad Nation in the Southwest Badlands', '', 'Southern Badlands, Rocky Ridge, Highway 101', 'Mobile Camp (Rocky Ridge / Badlands Windmills)', '["Saul Bright","Panam Palmer","Cassidy"]'::jsonb, '["Long-Haul Smuggling","Custom Off-Road Vehicle Fabrication","Sniper Reconnaissance","Heavy Transports"]'::jsonb, '["Overwatch Sniper Rifle","Heavy Off-Road Buggies","Kevlar Duster Coats","Nomad Comm-Rigs"]'::jsonb, '["Nomad Nation Bakkers","Independent Smugglers"]'::jsonb, '["Wraiths (Raffen Shiv)","Petrochem","Militech Patrols"]'::jsonb, '', 'The Aldecaldos are one of the founding clans of the Nomad Nation, boasting tens of thousands of members roaming the North American highways. Bound by unbreakable family loyalty, they run transport convoys, salvage operations, and high-stakes smuggling runs through the Badlands.', 'Founded in Los Angeles by Juan Aldecaldo during the economic collapse of the late 20th century, the family led dispossessed urban refugees into the deserts to forge an independent lifestyle free from corporate tyranny.', 'Nomads are master marksmen and motorized combat veterans. They use long-range sniper rifles, coordinated vehicular flanking maneuvers, and vehicle-mounted machine gun turrets with supreme desert agility.', 'The Aldecaldos are honest folk who live by their word. If you earn the trust of their leaders, they will back you with armored convoys and sniper cover until the bitter end.', '', NULL, '#ff8800'),
  ('wraiths', 'WRAITHS', 'Raffen Shiv // The Badlands Butchers', 'gang', 'No Clan. No Law. Take What You Kill.', 'Very High', 'Desert Highway Ambushers', '', 'Northern Badlands, Abandoned Mines, Toxic Waste Flats', 'Old Regional Mine Complex, Northern Badlands', '["Nash (Ghost)","Outcast Warlords"]'::jsonb, '["Highway Piracy","Convoys Ambush","Custom V8 Armored Death-Machines","Desert Guerrilla Raids"]'::jsonb, '["Spiked Off-Road Trucks","Heavy Tech Sniper Rifles","Barbed Wire Armor"]'::jsonb, '["Corrupt Fixers (Ghost shipments)"]'::jsonb, '["Aldecaldos","Militech","All Highway Travelers"]'::jsonb, '', 'The Wraiths are Raffen Shiv—outcasts, murderers, and criminals who were cast out of the legitimate Nomad clans for violating the tribal honor codes. They roam the desolate Badlands in heavily armed spiked death-vehicles, ambushing supply convoys and slaughtering travelers.', 'As the Nomad nations grew, those who committed unforgivable atrocities—rape, betrayal, and murder—were stripped of their clan name and exiled into the radioactive desert. These rejects banded together to form the Wraiths.', 'Wraiths attack in swarms of high-speed armored buggies armed with mounted machine guns and rocket tubes. They encircle their prey, disabling engines before executing all survivors without mercy.', 'Never break down on Highway 101 at night. If you spot dust clouds on the horizon accompanied by modified V8 engine roars, chamber your heaviest rounds immediately.', '', NULL, '#aa2200'),
  ('nc-police-maxtac', 'NCPD & MAXTAC', 'Night City Law Enforcement // Maximum Force Tactical Division', 'gang', 'To Protect and Serve (Subject to Corporate Budget Allocations).', 'Extreme', 'Official Municipal Enforcers', '', 'All Night City Districts (Precincts 1 through 12)', 'NCPD Headquarters, Downtown', '["Commissioner Sullivan","Captain Melissa Rory (MaxTac Prime)"]'::jsonb, '["Cyberpsycho Containment","Riot Suppression","Armored SWAT Insertion","Heavy Shock Weaponry"]'::jsonb, '["MaxTac Thermal Mantis Blades","NCPD Heavy Enforcer Armor","EMP Grenades","NCPD Cruiser AVs"]'::jsonb, '["City Council","Arasaka (Contract patrons)"]'::jsonb, '["All Street Gangs","Cyberpsychos","Scavengers"]'::jsonb, '', 'The Night City Police Department is chronically underfunded, overworked, and deeply corrupt. However, when an individual succumbs to cyberpsychosis and goes on a rampage, the city unleashes MaxTac (Maximum Force Tactical Division), an elite squad composed largely of rehabilitated, lethal cyberpsychos.', 'Privatized and subjected to corporate budget cuts throughout the 2000s, ordinary beat cops rarely intervene in gang shootouts unless civilian casualties threaten corporate property. MaxTac, by contrast, responds with catastrophic, unrestrained lethal force.', 'Standard beat cops flee heavy fire, but MaxTac deploys in armored AVs equipped with military Sandevistan reflex warps, thermal mantis blades, and EMP cannons. They do not take prisoners.', 'If your bounty triggers a 4-star warrant and MaxTac AV sirens echo in the sky, do not attempt to stand your ground. Find an underground access hatch or off-grid safehouse immediately.', '', NULL, '#0066ff')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  alias = EXCLUDED.alias,
  category = EXCLUDED.category,
  creed = EXCLUDED.creed,
  threat_level = EXCLUDED.threat_level,
  influence_level = EXCLUDED.influence_level,
  territory = EXCLUDED.territory,
  headquarters = EXCLUDED.headquarters,
  leaders = EXCLUDED.leaders,
  specialties = EXCLUDED.specialties,
  signature_gear = EXCLUDED.signature_gear,
  allies = EXCLUDED.allies,
  enemies = EXCLUDED.enemies,
  overview = EXCLUDED.overview,
  history = EXCLUDED.history,
  tactical_profile = EXCLUDED.tactical_profile,
  edgerunner_advisory = EXCLUDED.edgerunner_advisory,
  accent_color = EXCLUDED.accent_color;

INSERT INTO public.character_progression_role_rules (role_id, role_name, ability_name)
VALUES
  ('rockerboy', 'Rockerboy', 'Charismatic Impact'),
  ('solo', 'Solo', 'Combat Awareness'),
  ('netrunner', 'Netrunner', 'Interface'),
  ('tech', 'Tech', 'Maker'),
  ('medtech', 'Medtech', 'Medicine'),
  ('media', 'Media', 'Credibility'),
  ('exec', 'Exec', 'Teamwork'),
  ('lawman', 'Lawman', 'Backup'),
  ('fixer', 'Fixer', 'Operator'),
  ('nomad', 'Nomad', 'Moto')
ON CONFLICT (role_id) DO UPDATE
SET role_name = EXCLUDED.role_name,
    ability_name = EXCLUDED.ability_name;

INSERT INTO public.character_progression_difficult_skills (skill_id)
VALUES
  ('pilot_air_vehicle'),
  ('science'),
  ('martial_arts'),
  ('autofire'),
  ('heavy_weapons'),
  ('demolitions'),
  ('electronics_sec_tech'),
  ('paramedic')
ON CONFLICT (skill_id) DO NOTHING;

DO $$
DECLARE
  v_character_id uuid;
BEGIN
  FOR v_character_id IN
    SELECT id
    FROM public.campaign_characters
    WHERE character_type = 'pc'
  LOOP
    PERFORM public._initialize_character_progression(v_character_id, true);
  END LOOP;
END;
$$;

UPDATE public.campaign_marketplace_items
SET source_price = price
WHERE source_price IS NULL;

UPDATE public.campaign_marketplace_items mi
SET item_data = mi.item_data || CASE lower(COALESCE(mi.item_data->>'weaponType', mi.item_type))
  WHEN 'medium pistol' THEN '{"damage":"2D6","rof":2,"magazineCapacity":"12","range":"Medium (0-25m)"}'::jsonb
  WHEN 'heavy pistol' THEN '{"damage":"3D6","rof":2,"magazineCapacity":"8","range":"Medium (0-25m)"}'::jsonb
  WHEN 'very heavy pistol' THEN '{"damage":"4D6","rof":1,"magazineCapacity":"8","range":"Medium (0-25m)"}'::jsonb
  WHEN 'smg' THEN '{"damage":"2D6","rof":1,"magazineCapacity":"30","range":"Close (0-12m)"}'::jsonb
  WHEN 'heavy smg' THEN '{"damage":"3D6","rof":1,"magazineCapacity":"40","range":"Close (0-12m)"}'::jsonb
  WHEN 'shotgun' THEN '{"damage":"5D6","rof":1,"magazineCapacity":"4","range":"Close (0-12m)"}'::jsonb
  WHEN 'assault rifle' THEN '{"damage":"5D6","rof":1,"magazineCapacity":"25","range":"Medium (0-50m)"}'::jsonb
  WHEN 'sniper rifle' THEN '{"damage":"5D6","rof":1,"magazineCapacity":"4","range":"Long (51-400m)"}'::jsonb
  WHEN 'bows & crossbows' THEN '{"damage":"4D6","rof":1,"magazineCapacity":"1","range":"Medium (0-50m)"}'::jsonb
  WHEN 'grenade launcher' THEN '{"damage":"6D6","rof":1,"magazineCapacity":"2","range":"Long (26-100m)"}'::jsonb
  WHEN 'rocket launcher' THEN '{"damage":"8D6","rof":1,"magazineCapacity":"1","range":"Long (51-200m)"}'::jsonb
  WHEN 'light melee weapon' THEN '{"damage":"1D6","rof":2,"magazineCapacity":"N/A","range":"Melee"}'::jsonb
  WHEN 'medium melee weapon' THEN '{"damage":"2D6","rof":2,"magazineCapacity":"N/A","range":"Melee"}'::jsonb
  WHEN 'heavy melee weapon' THEN '{"damage":"3D6","rof":2,"magazineCapacity":"N/A","range":"Melee"}'::jsonb
  WHEN 'very heavy melee weapon' THEN '{"damage":"4D6","rof":1,"magazineCapacity":"N/A","range":"Melee"}'::jsonb
  WHEN 'thrown weapon' THEN '{"damage":"2D6","rof":2,"magazineCapacity":"1","range":"Close (0-25m)"}'::jsonb
  WHEN 'explosives' THEN '{"damage":"8D6","rof":1,"magazineCapacity":"1","range":"Placed"}'::jsonb
  WHEN 'grenades' THEN '{"damage":"6D6","rof":1,"magazineCapacity":"1","range":"Close (0-25m)"}'::jsonb
  ELSE '{"damage":"3D6","rof":1,"magazineCapacity":"N/A","range":"Standard"}'::jsonb
END
WHERE lower(COALESCE(mi.item_data->>'category', '')) IN ('weapon', 'weapons')
  AND COALESCE(NULLIF(mi.item_data->>'damage', ''), '') = '';

INSERT INTO public.default_maps (
  slug,
  map_name,
  description,
  source_attribution,
  tile_storage_path,
  tile_size,
  tile_format,
  processing_status
)
VALUES (
  'night-city-2045',
  'Night City 2045 Atlas',
  'Official R. Talsorian Games Night City 2045 Atlas map with district names, shared across all Cyberpunk RED campaigns.',
  'R. Talsorian Games // Night City 2045 Atlas v1.01 (District Names)',
  'default/night-city-2045',
  512,
  'webp',
  'PENDING'
)
ON CONFLICT (slug) DO NOTHING;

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

NOTIFY pgrst, 'reload schema';
