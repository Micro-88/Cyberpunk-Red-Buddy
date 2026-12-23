# Supabase Setup Guide

Follow these steps to provision a fresh Supabase backend for **Cyberpunk RED Buddy**.

## 1. Create a Supabase Project

1. Sign in at [supabase.com](https://supabase.com) and create a new project.
2. Open **Project Settings → API** and record:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / publishable public key** → `VITE_SUPABASE_ANON_KEY`
   - **service_role secret key** → `SUPABASE_SERVICE_ROLE_KEY` (admin scripts & GitHub Actions only)

## 2. Initialize the Database Schema

Apply the single consolidated baseline migration [`supabase/migrations/20261222000000_baseline.sql`](../supabase/migrations/20261222000000_baseline.sql):

- **Option A — Supabase Dashboard SQL Editor (easiest):**
  1. Open **SQL Editor → New query**.
  2. Paste the contents of `supabase/migrations/20261222000000_baseline.sql` and click **Run**.
  3. Confirm completion (creates all 47 tables, 100 functions/RPCs, 61 RLS policies, 18 triggers, seed data, and storage buckets).
- **Option B — Supabase CLI:**
  ```bash
  npx supabase login
  npx supabase link --project-ref <your-project-ref>
  npx supabase db push
  ```

See [`docs/DATABASE_MIGRATIONS.md`](./DATABASE_MIGRATIONS.md) for migration details and upgrading existing deployments.

## 3. Configure Authentication

1. Go to **Authentication → Providers → Email** and ensure Email sign-in is enabled.
   - Note: The frontend supports username-style login/signup in [`LandingPage.tsx`](../frontend/pages/00-landing-page/LandingPage.tsx) & [`AuthContext.tsx`](../backend/auth/AuthContext.tsx). If you require instant signup during local testing without email verification, toggle **Confirm email** off under **Authentication → Sign In / Providers** for development projects.
2. Under **Authentication → URL Configuration**, set:
   - **Site URL:** `http://localhost:5173/Cyberpunk-Red-Buddy/` (or your production GitHub Pages URL)
   - **Redirect URLs:**
     - `http://localhost:5173/Cyberpunk-Red-Buddy/**`
     - `https://<your-github-username>.github.io/<your-repo-name>/**`

## 4. Verify Storage Buckets

The baseline migration automatically creates 5 storage buckets in `storage.buckets`:

| Bucket | Public | Purpose |
| :--- | :--- | :--- |
| `marketplace-images` | Yes | GM-uploaded item images |
| `faction-images` | Yes | Custom faction logos/artwork |
| `map-originals` | No | GM-uploaded raw high-res map images (up to 50 MB) |
| `map-tiles` | Yes | Generated Deep Zoom `.webp` map pyramids |
| `map-poi-images` | Yes | POI marker photos |

If your Postgres role lacked permission to insert into `storage.buckets` during SQL execution, create those buckets manually in **Storage → New bucket** with the visibility settings above.

## 5. Seed the Default Interactive Map Tiles

Run the Night City 2045 seed script once with `SUPABASE_SERVICE_ROLE_KEY` set in `.env`:

```bash
pnpm run seed:night-city-map
```

This reads [`docs/reference/maps/night-city-2045-atlas-district-names.jpg`](./reference/maps/night-city-2045-atlas-district-names.jpg), generates WebP Deep Zoom tiles via `sharp`, uploads them to `map-tiles/default/night-city-2045/`, and marks `default_maps` as `READY`.

*(Optional)* For high-res Deep Zoom tiling of the Edgerunners 2077 map (which already renders locally out of the box via `/images/night-city-2077-map.webp`):

```bash
pnpm run seed:night-city-2077-map
```

## 6. Deploy the Custom Map Processing Edge Function (Optional for Custom Map Uploads)

Custom GM map uploads trigger [`supabase/functions/process-campaign-map/index.ts`](../supabase/functions/process-campaign-map/index.ts), which validates GM membership and dispatches [`.github/workflows/map-tiler.yml`](../.github/workflows/map-tiler.yml).

1. **Deploy the function** (keeping `verify_jwt = false` from [`supabase/config.toml`](../supabase/config.toml) so `sb_publishable_` / asymmetric user tokens authenticate cleanly inside the function):
   ```bash
   npx supabase functions deploy process-campaign-map --no-verify-jwt
   ```
2. **Set Edge Function Secrets** (Supabase Dashboard → **Edge Functions → process-campaign-map → Secrets**, or CLI `supabase secrets set`):
   - `GITHUB_PAT`: Fine-grained GitHub Personal Access Token with **Actions (Read and write)** and **Contents (Read)** on your repository
   - `GITHUB_REPOSITORY`: e.g. `your-username/Cyberpunk-Red-Buddy`
   - `GITHUB_REF`: branch name containing `.github/workflows/map-tiler.yml` (e.g. `main`)
   - (`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically by Supabase, or can be verified in Edge Function secrets.)

## 7. Realtime Recommendations

Ensure `campaign_characters`, `campaign_maps`, `campaign_map_pois`, and `campaign_downtime_states` work cleanly if you enable Supabase Realtime replication in **Database → Replication**; the client [`useCampaignRealtimeSync.ts`](../backend/cache/useCampaignRealtimeSync.ts) also safely falls back to stale-while-revalidate refreshes.
