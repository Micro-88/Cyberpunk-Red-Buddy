# Database Migrations Guide

Cyberpunk RED Buddy uses a **consolidated baseline migration** for clean fresh-database setup, while preserving historical development migrations in [`backend/database/archive/`](../backend/database/archive/).

---

## Migration Layout

```text
supabase/migrations/
├── 20261222000000_baseline.sql                       # Complete single-file baseline for fresh Supabase setups
└── 20261223000000_npc_uncapped_and_player_trading.sql # Post-launch patch: Player-to-Player Trading RPCs

backend/database/archive/                             # 21 historical incremental scripts kept for audit & legacy reference
```

---

## 1. Fresh Supabase Installations

For any **new** Supabase project:

1. Apply [`supabase/migrations/20261222000000_baseline.sql`](../supabase/migrations/20261222000000_baseline.sql) followed by [`supabase/migrations/20261223000000_npc_uncapped_and_player_trading.sql`](../supabase/migrations/20261223000000_npc_uncapped_and_player_trading.sql) via Supabase SQL Editor or `npx supabase db push`.
2. **Do not** run the individual scripts in `backend/database/archive/`. Everything they created—including earlier missing core DDL (`campaigns`, `campaign_members`, `campaign_characters`, `campaign_member_active_characters`, `campaign_marketplace_items`, `campaign_marketplace_purchases`, `create_campaign`, `join_campaign_by_code`, `set_active_campaign_character`)—has already been consolidated into `20261222000000_baseline.sql` in topological dependency order:
   - **Phase A:** Extensions, 47 tables, foreign keys, indexes, and constraints
   - **Phase B:** Final latest version of all 100 PostgreSQL functions & RPCs (resolving intermediate historical overrides)
   - **Phase C:** Row Level Security enablement, final deduplicated RLS policies, 18 triggers, column-level security (`campaign_map_pois.gm_notes`), function execute grants, `service_role` grants, and storage buckets/policies
   - **Phase D:** Reference seed data (`downtime_hustle_outcomes`, `default_factions`, `character_progression_role_rules`, `character_progression_difficult_skills`, `default_maps`) and schema cache reload (`NOTIFY pgrst, 'reload schema'`)

---

## 2. Keeping Existing Production Installations Synchronized

If your Supabase project was already initialized earlier using the incremental scripts in `backend/database/archive/`:

- **Do not run `20261222000000_baseline.sql` blindly as a destructive reset.** While `20261222000000_baseline.sql` is written idempotently (`CREATE TABLE IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, `DROP POLICY IF EXISTS ... CREATE POLICY`), existing databases should align Supabase CLI migration history rather than re-running from scratch:
  ```bash
  # Inspect remote status first
  npx supabase migration list

  # Mark the baseline as already applied on an existing production DB without re-executing it:
  npx supabase migration repair --status applied 20261222000000
  ```
- Any future schema changes should be added as new timestamped files inside `supabase/migrations/` (e.g., `20261223120000_add_feature.sql`).

---

## 3. Historical Migrations Consolidated Into `20261222000000_baseline.sql`

Preserved in [`backend/database/archive/`](../backend/database/archive/):
1. `supabase_schema.sql` — `profiles`, `characters`, `handle_new_user()`
2. `marketplace_and_gm_tools_migration.sql` — marketplace constraints, `marketplace-images` bucket, initial purchase RPC
3. `cybernetics_system_migration.sql` — `character_cybernetic_assets`, install/replace/sell RPCs
4. `downtime_system_migration.sql` — Hustles, Therapy, Downtime submissions, Fixer market RPCs
5. `hybrid_factions_and_gm_settings_migration.sql` — `default_factions`, `campaign_factions`, `faction-images` bucket, campaign settings RPC
6. `weekly_update_migration.sql` — non-recursive `_is_user_campaign_member` / `_is_user_campaign_gm`, character creation idempotency, GM delete/transfer, Trauma Team plans & billing
7. `character_progression_migration.sql` — IP ledger, skill/role rank & multiclass RPCs, sheet sync triggers
8. `marketplace_catalog_seed_migration.sql` — idempotent catalog seeding
9. `marketplace_24_hour_migration.sql` — 24 Hour Market snapshots, rolls, entries & stock pricing
10. `marketplace_24_hour_reroll_migration.sql` — 24 Hour Market GM reroll RPC
11. `marketplace_24_hour_stock_migration.sql` — stock validation triggers & GM choice stock RPCs
12. `marketplace_food_drugs_migration.sql` — food & drug table integration
13. `night_market_index_catalog_migration.sql` — full Night Market Index catalog RPC support
14. `gm_inventory_and_homebrew_migration.sql` — GM give/remove item RPCs & weapon/body-system backfill
15. `cyberware_marketplace_price_cap_migration.sql` — 2040s 500eb+ cyberware market cap enforcement
16. `campaign_maps_migration.sql` — `default_maps`, `campaign_maps`, tiles, layers, POIs (`gm_notes` column security), drawings, map storage buckets
17. `campaign_map_gig_participants_migration.sql` — Gig player joins, roster & completion payout/IP RPCs
18. `performance_and_tour_migration.sql` — composite performance indexes, lightweight GM dashboard/summary RPCs, onboarding tour progress
19. `downtime_healing_quickchange_currency_migration.sql` — `campaign_audit_logs`, healing/critical injury tables & RPCs, Quickchange RPC, GM EB management & player cash update guard trigger
20. `campaign_editions_migration.sql` — `campaign_edition` column (`cyberpunk_red_2040s` / `cyberpunk_edgerunners_2070s`), 2077 default map seed, atomic edition switcher
21. `fix_service_role_grants.sql` — `service_role` SELECT grants on `campaign_members` & `campaigns` for Edge Functions
