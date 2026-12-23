# Cyberpunk RED Buddy // Backend Architecture

This directory contains Supabase client setup, service modules, client cache utilities, and archived historical database scripts.

## Structure
- `supabaseClient.ts`: Initializes and exports the Supabase browser client using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- `auth/AuthContext.tsx`: React Context managing Supabase Auth sessions, sign-up/sign-in, profile loading, and guest simulation mode.
- `cache/`: LocalStorage + IndexedDB stale-while-revalidate caching, invalidation, and Realtime sync hooks.
- `campaigns/`: Typed service modules and `CampaignContext` wrapping campaign RPCs and RLS-protected queries.
- `database/archive/`: Historical incremental SQL migrations preserved for auditing and existing production reference. For **all fresh installations**, use [`supabase/migrations/20261222000000_baseline.sql`](../supabase/migrations/20261222000000_baseline.sql).
