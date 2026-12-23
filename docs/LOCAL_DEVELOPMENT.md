# Local Development Guide

This guide walks through setting up **Cyberpunk RED Buddy** locally from scratch.

## 1. Prerequisites

- **Git**
- **Node.js 20.x or 22.x** (matching GitHub Actions `deploy.yml` and `map-tiler.yml`)
- **pnpm 9.x or 10.x** (`corepack enable` or `npm install -g pnpm`)
- A **Supabase** project (see [`docs/SUPABASE_SETUP.md`](./SUPABASE_SETUP.md))

## 2. Clone & Install Dependencies

```bash
git clone <your-repo-url>
cd "Cyberpunk Red website"
pnpm install --frozen-lockfile
```

> Using `npm install` also works, but `pnpm` guarantees exact dependency versions from `pnpm-lock.yaml`.

## 3. Configure `.env`

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Set your Supabase project's public URL and anon key:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-public-key
VITE_MAINTENANCE_MODE=false
```

- Only set `SUPABASE_SERVICE_ROLE_KEY` temporarily in `.env` when running admin Node scripts (`seed:night-city-map`, `seed:night-city-2077-map`, `map:process`), and never prefix it with `VITE_`.

## 4. Initialize Supabase

Before signing up and creating cloud campaigns, complete [`docs/SUPABASE_SETUP.md`](./SUPABASE_SETUP.md):
1. Run `supabase/migrations/20261222000000_baseline.sql`.
2. Configure Auth Redirect URLs for `http://localhost:5173/Cyberpunk-Red-Buddy/`.
3. Run `pnpm run seed:night-city-map` once to upload the default 2045 map tile pyramid.

## 5. Run & Verify Locally

Start Vite dev server:

```bash
pnpm run dev
```

Open **`http://localhost:5173/Cyberpunk-Red-Buddy/`** (note the `/Cyberpunk-Red-Buddy/` base path configured in [`vite.config.ts`](../vite.config.ts)).

Stop the dev server with `Ctrl + C`.

### Verification Commands

```bash
# TypeScript type-check
pnpm run typecheck

# Foundry VTT v12 export unit tests (7 suites)
pnpm run test:foundry

# Production TypeScript + Vite build into ./dist
pnpm run build

# Locally preview ./dist production build
pnpm run preview
```

### Regenerating Derived Game Data

If you update `docs/reference/tables/Cyberpunk-Red-Hustles-Chart.xlsx` (Windows PowerShell required for `Expand-Archive`):

```bash
pnpm run sync:hustle-chart
```
