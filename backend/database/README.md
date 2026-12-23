# Database Migration Archive

Fresh Supabase installations should **not** run the individual scripts in `archive/` one by one.

Instead, apply the single consolidated baseline migration:
- [`supabase/migrations/20261222000000_baseline.sql`](../../supabase/migrations/20261222000000_baseline.sql)

See [`docs/DATABASE_MIGRATIONS.md`](../../docs/DATABASE_MIGRATIONS.md) for:
- Fresh database setup via Supabase CLI (`supabase db push`) or SQL Editor
- Baseline history & schema consolidation details
- Keeping existing pre-baseline production databases synchronized
