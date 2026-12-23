# Cyberpunk RED Buddy

A full-featured web companion for **Cyberpunk RED (2040s)** and **Cyberpunk Edgerunners (2070s)** tabletop RPG campaigns, built with **React**, **TypeScript**, **Vite**, and **Supabase**, and designed for desktop and mobile play.

> **Disclaimer:** Cyberpunk RED Buddy is an unofficial fan/tabletop campaign companion. *Cyberpunk RED* and *Cyberpunk Edgerunners Mission Kit* are trademarks of R. Talsorian Games Inc. / CD PROJEKT RED.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Implemented Features](#implemented-features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start (Local Development)](#quick-start-local-development)
- [Environment Variables](#environment-variables)
- [Supabase Setup](#supabase-setup)
- [Deployment (GitHub Pages & Map Tiler)](#deployment-github-pages--map-tiler)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Security Notice](#security-notice)

Detailed guides live in [`docs/`](./docs/):
- [Local Development Guide](./docs/LOCAL_DEVELOPMENT.md)
- [Supabase Setup Guide](./docs/SUPABASE_SETUP.md)
- [Database Migrations Guide](./docs/DATABASE_MIGRATIONS.md)
- [Deployment Guide](./docs/DEPLOYMENT.md)
- [Project Structure](./docs/PROJECT_STRUCTURE.md)
- [Foundry VTT Export Guide](./docs/FOUNDRY_VTT_EXPORT_GUIDE.md)
- [Game & Map Reference Assets](./docs/reference/README.md)

---

## Project Overview

Cyberpunk RED Buddy organizes campaign state for both **Game Masters (GMs)** and **Players** inside campaign-scoped workspaces protected by Supabase Authentication and Row Level Security (RLS):

- **Players** manage their own Player Characters (`PC`s), track HP/healing/Humanity, equip weapons and cyberware, browse markets, roll Hustles or Therapy in Downtime, join Gigs on the Night City map, and export sheets to Foundry VTT v12.
- **Game Masters** create campaigns with invite codes, switch editions (`2040s` vs `2070s`), manage Players & NPCs (including transferring NPCs/PCs), adjust Eurobucks and Improvement Points (IP), configure Trauma Team plans, distribute items or create homebrew catalog listings, draw tactical layers/POIs on interactive maps, and advance campaign Downtime.

---

## Implemented Features

### Campaigns, Editions & Onboarding
- **Campaign Creation & Invite Codes:** GMs create campaigns and distribute auto-generated 8-character invite codes; players join via `join_campaign_by_code`.
- **Two Selectable Campaign Editions:**
  - **Cyberpunk RED (2040s):** Red/black visual theme, 24 Hour Market rules, Night City 2045 default Atlas map, and core Netrunner guide.
  - **Cyberpunk Edgerunners (2070s / Mission Kit):** Yellow/cyan/green/black visual theme, unrestricted General Marketplace, 2077 Night City default map, and Edgerunners Mission Kit Netrunner Role Ability reference. GMs can toggle editions non-destructively in **Campaign Settings**.
- **Interactive First-Time Tours & Crew Popup:** Role-specific guided onboarding tour (`CampaignTourOverlay`) plus a global **Your Crew** popup showing fellow campaign members and players' active PCs.
- **Mobile & Desktop Responsive UI:** Collapsible slide-over navigation drawer and bottom quick bar below `880px`, `dvh`-bounded modals, touch-friendly controls, and desktop sidebar navigation.

### Characters, Progression & Foundry VTT Export
- **Character Creator & Management:** Multi-step creator supporting Complete Package / Streetrats / Edgerunners methods, 10 roles, skills + sub-skills, lifepath generator, armor/weapons, cyberware, portrait URLs, and server-side idempotent save protection against duplicate submissions.
- **Active Character Persistence:** Per-user, per-campaign active character selection stored in Supabase (`campaign_member_active_characters`).
- **IP Progression & Multiclassing:** Spend Improvement Points (IP) on standard and difficult (`x2`) skills, role ranks, or multiclass roles with atomic validation and transaction history.
- **Health, Natural Healing & Critical Injuries:** Stabilization tracking, resting day counters, BODY-based natural HP recovery during Downtime, and separate Critical Injury records.
- **GM Roster Controls:** Searchable PC/NPC roster, Transfer NPC → Player, Take PC → NPC, Delete Character, GM EB adjustment with audit logs, and GM IP awards.
- **Manual One-Way Foundry VTT v12 Export:** Downloads a validated `cyberpunk-red-core` Actor JSON (`Snapshot vN`) from Character Creator or Character Overview without modifying Supabase, plus an optional [`foundry-module/cyberpunk-red-buddy-importer/`](./foundry-module/cyberpunk-red-buddy-importer/) safe updater.

### Equipment, Economy & Cybernetics
- **Inventory Manager & Weapon Stash:** Track gear, ammo, armor SP, weapons, weapon attachments, equipped status, and GM item distribution/removal + custom homebrew items.
- **Cybernetics & Quickchange:** 12 body-system slot tracking, automatic Humanity Loss & SP recalculation, owned removed cyberware storage, selling cyberware, and Quickchange modular swapping for eligible systems.
- **24 Hour Market (2040s) & General Marketplace (2070s):** 24h roll/snapshot market following Night Market Index & Street Economy price-tier rules alongside a catalog-wide General Marketplace with 500eb+ Fixer gating, Fixer Haggle/Bulk Checkout, and GM override purchases on behalf of players.
- **Downtime, Hustles & Trauma Team:** Workbook-synced 1d6 Hustle tables, Therapy (Standard & Extreme Humanity restoration), Cyberware installation cycles, Role Ability downtime submissions with GM review, and configurable Trauma Team subscriptions with 4-cycle billing.
- **Vehicles & Lifestyle:** Manage character vehicles, rent/housing, lifestyle tier, and Trauma Team perks.

### Tactical Maps & Lore
- **Independent Interactive Map Engine:** Deep Zoom `OpenSeadragon` viewer supporting shared Night City 2045 / 2077 default maps and GM-uploaded custom maps (`PNG`/`JPG`/`WebP`) tiled via `sharp` + GitHub Actions (`map-tiler.yml`) into Supabase Storage (`map-originals` & `map-tiles`).
- **GM Drawing & POI System:** Normalized-coordinate vector overlays (point, line, polygon, circle, rectangle, text, eraser), independent player/GM visibility layers, RP/Faction/Secret/Gig POIs, player Gig joining with character avatars, and one-click Gig completion with EB/IP rewards.
- **Hybrid Factions & Night City Database:** Global reference factions with campaign-isolated customizations or original GM-created factions, plus searchable in-app rules, combat DV tables, lifepaths, classes, and lore.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | React 18, TypeScript 5.5, Vite 5 |
| State & Client Caching | TanStack React Query v5, LocalStorage + IndexedDB (`backend/cache/`), Supabase Realtime |
| Map Viewer & Tiling | OpenSeadragon 6, `sharp` (Node tile generator) |
| Backend & Database | Supabase (PostgreSQL, Auth, Row Level Security, Storage, Deno Edge Functions) |
| Automation & Hosting | GitHub Actions (`deploy.yml` for GitHub Pages, `map-tiler.yml` for custom map DZI tiling) |
| Package Manager | `pnpm` (`pnpm-lock.yaml` committed; `npm` also supported) |

---

## Project Structure

```text
.
├── .github/workflows/       # GitHub Pages deploy & custom map DZI tiling workflows
├── backend/
│   ├── auth/                # AuthContext (Supabase Auth + Guest simulation)
│   ├── cache/               # Stale-while-revalidate caching & Realtime invalidation
│   ├── campaigns/           # Typed Supabase service layer & CampaignContext
│   └── database/
│       └── archive/         # Historical incremental SQL migrations (reference only)
├── docs/
│   ├── reference/           # Preserved reference maps, Excel hustle/market tables, & PDFs
│   ├── LOCAL_DEVELOPMENT.md
│   ├── SUPABASE_SETUP.md
│   ├── DATABASE_MIGRATIONS.md
│   ├── DEPLOYMENT.md
│   ├── PROJECT_STRUCTURE.md
│   └── FOUNDRY_VTT_EXPORT_GUIDE.md
├── foundry-module/          # Optional Foundry VTT v12 companion JSON importer module
├── frontend/
│   ├── audio/               # UI WebAudio hover/click SFX hook
│   ├── data/                # Hustle tables & static game definitions
│   ├── pages/               # Feature pages (Landing, Dashboard, Creator, Map, Market, etc.)
│   ├── router/              # Client hash/state router & role-guarded views
│   ├── services/foundry/    # Foundry VTT v12 Actor/Item mapper & validator
│   ├── styles/              # CSS variables, global base, Edgerunners theme, responsive system
│   ├── types/               # TypeScript domain definitions
│   ├── ui-elements/         # Reusable navigation, drawer, modals, character cards & tour
│   └── utils/               # Rules calculators (cybernetics, economy, downtime, editions)
├── public/images/           # Runtime brand logos, hero banners & fallback 2077 webp map
├── scripts/                 # Node admin utilities (map seeding, map tiling, Foundry tests)
├── supabase/
│   ├── config.toml          # Edge function JWT verification settings
│   ├── functions/           # Supabase Edge Functions (`process-campaign-map`)
│   └── migrations/          # Consolidated fresh-install baseline migration
├── .env.example             # Environment variable template
├── package.json
└── vite.config.ts
```

For deeper details, see [docs/PROJECT_STRUCTURE.md](./docs/PROJECT_STRUCTURE.md).

---

## Prerequisites

- **Git**
- **Node.js `20.x` or `22.x`** (`sharp` and GitHub workflows run on Node 20/22)
- **pnpm `9.x`+** (recommended to match `pnpm-lock.yaml`; install via `npm install -g pnpm` or `corepack enable`)
- A **Supabase** account and project ([supabase.com](https://supabase.com))
- **Supabase CLI** (optional for local CLI workflow: `npx supabase ...` or global install)

---

## Quick Start (Local Development)

1. **Clone the repository and install dependencies:**
   ```bash
   git clone <your-fork-or-repo-url>
   cd "Cyberpunk Red website"
   pnpm install --frozen-lockfile
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your Supabase URL and public anon key:
   ```bash
   cp .env.example .env
   ```

3. **Initialize Supabase:**
   Apply the single baseline migration [`supabase/migrations/20261222000000_baseline.sql`](./supabase/migrations/20261222000000_baseline.sql) in your Supabase SQL Editor (or via `supabase db push`), then deploy `process-campaign-map` if you want custom map tiling. Full details are in [docs/SUPABASE_SETUP.md](./docs/SUPABASE_SETUP.md).

4. **Start the development server:**
   ```bash
   pnpm run dev
   ```
   Open **`http://localhost:5173/Cyberpunk-Red-Buddy/`** in your browser.
   *(Note: If you launch without Supabase credentials, you can still inspect the UI via **Guest / Local Simulation Mode**, though cloud campaign creation requires Supabase.)*

5. **Available npm/pnpm scripts:**
   - `pnpm run dev` — Start Vite dev server
   - `pnpm run build` — Run `tsc` and build production bundle into `dist/`
   - `pnpm run typecheck` — Run `tsc --noEmit`
   - `pnpm run preview` — Preview production build locally
   - `pnpm run test:foundry` — Run Foundry VTT v12 export verification suite
   - `pnpm run seed:night-city-map` — Generate & upload Night City 2045 Deep Zoom tiles to `map-tiles`
   - `pnpm run seed:night-city-2077-map` — Generate & upload Night City 2077 Deep Zoom tiles to `map-tiles`
   - `pnpm run map:process` — Run a single custom campaign map tiling job locally
   - `pnpm run sync:hustle-chart` — Regenerate `frontend/data/hustleChartData.ts` from the reference Excel chart

See [docs/LOCAL_DEVELOPMENT.md](./docs/LOCAL_DEVELOPMENT.md) for the complete walkthrough.

---

## Environment Variables

| Variable | Required | Exposure | Purpose | Where to Obtain |
| :--- | :--- | :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | **Yes** | Public frontend (`import.meta.env`) | Your Supabase project REST/Auth endpoint (`https://<ref>.supabase.co`) | Supabase Dashboard → **Project Settings → API** |
| `VITE_SUPABASE_ANON_KEY` | **Yes** | Public frontend (`import.meta.env`) | Supabase `anon` / `sb_publishable_` key (safe under RLS) | Supabase Dashboard → **Project Settings → API** |
| `VITE_MAINTENANCE_MODE` | No | Public frontend (`import.meta.env`) | Set `'true'` to show the maintenance screen instead of the app | Local `.env` or CI workflow |
| `SUPABASE_SERVICE_ROLE_KEY` | Only for map scripts / CI tiling | **PRIVATE — Server/CI only** | Bypasses RLS for `seed:night-city-map`, `seed:night-city-2077-map`, `map:process`, and `.github/workflows/map-tiler.yml` | Supabase Dashboard → **Project Settings → API** (`service_role` secret) |

Edge Function secrets (configured inside Supabase Edge Functions, **never** in `.env` or frontend code):
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (provided automatically or set in Edge Function secrets)
- `GITHUB_PAT` (fine-grained PAT with `Actions: Read & Write` + `Contents: Read` on your fork)
- `GITHUB_REPOSITORY` (`owner/repo-name`)
- `GITHUB_REF` (`main` or target branch)

---

## Supabase Setup

Summary of required steps on a fresh Supabase project (full walkthrough in [docs/SUPABASE_SETUP.md](./docs/SUPABASE_SETUP.md) & [docs/DATABASE_MIGRATIONS.md](./docs/DATABASE_MIGRATIONS.md)):

1. **Apply Baseline Database Schema:** Run [`supabase/migrations/20261222000000_baseline.sql`](./supabase/migrations/20261222000000_baseline.sql) once. It creates all **47 tables**, **100 functions/RPCs**, **61 RLS policies**, **18 triggers**, indexes, reference seed data, and storage buckets (`marketplace-images`, `faction-images`, `map-originals`, `map-tiles`, `map-poi-images`).
2. **Authentication:** Enable Email/Password authentication in Supabase Auth. Configure your **Site URL** and **Redirect URLs** (`http://localhost:5173/Cyberpunk-Red-Buddy/` and your deployed GitHub Pages URL).
3. **Seed Shared 2045 Map Tiles (Recommended):** Add `SUPABASE_SERVICE_ROLE_KEY` temporarily to `.env` (or export in your shell) and run `pnpm run seed:night-city-map` to upload the Deep Zoom Night City 2045 Atlas tile pyramid to Supabase Storage (`map-tiles`). The 2077 Edgerunners default map works immediately from `public/images/night-city-2077-map.webp` and can optionally be Deep Zoom tiled via `pnpm run seed:night-city-2077-map`.
4. **Deploy Edge Function (`process-campaign-map`):** Required only for GM custom map uploads via GitHub Actions (`verify_jwt = false` is already configured in [`supabase/config.toml`](./supabase/config.toml)).

---

## Deployment (GitHub Pages & Map Tiler)

The repository ships two GitHub Actions workflows:

1. **[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)** — Builds with Vite and deploys `./dist` to GitHub Pages on pushes to `main`.
   - Update `base` in [`vite.config.ts`](./vite.config.ts) if your GitHub repository name is not `Cyberpunk-Red-Buddy`.
   - Enable **Settings → Pages → Source: GitHub Actions**.
   - Add repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. **[`.github/workflows/map-tiler.yml`](./.github/workflows/map-tiler.yml)** — Triggered via `workflow_dispatch` by the `process-campaign-map` Edge Function whenever a GM uploads a custom campaign map.
   - Add repository secrets `VITE_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for full details.

---

## Troubleshooting

- **Missing env vars / "Local Simulation Mode":** Verify `.env` sits in the repository root with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then restart `pnpm run dev`.
- **Blank page or broken assets on GitHub Pages:** Ensure `base` in [`vite.config.ts`](./vite.config.ts) matches `/<your-repo-name>/`.
- **"Table/RPC not found" errors:** Run [`supabase/migrations/20261222000000_baseline.sql`](./supabase/migrations/20261222000000_baseline.sql) in the Supabase SQL Editor and wait a few seconds for `NOTIFY pgrst, 'reload schema'` to refresh PostgREST.
- **403 / RLS errors or Edge Function "Only the campaign GM can process campaign maps":** Ensure the baseline grants (`GRANT SELECT ON TABLE public.campaign_members, public.campaigns TO authenticated, service_role`) are applied and that `verify_jwt = false` in [`supabase/config.toml`](./supabase/config.toml) was preserved when deploying `process-campaign-map`.
- **2045 Default Map shows "tiles have not been published yet":** Run `pnpm run seed:night-city-map` with `SUPABASE_SERVICE_ROLE_KEY` set in your local environment.

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feat/my-change`).
2. Follow [docs/LOCAL_DEVELOPMENT.md](./docs/LOCAL_DEVELOPMENT.md) to connect your own test Supabase project.
3. Keep database changes additive by adding a new timestamped migration under `supabase/migrations/` rather than editing historical files.
4. Run `pnpm run typecheck`, `pnpm run test:foundry`, and `pnpm run build` before opening a Pull Request.

---

## Security Notice

- **Never commit `.env`**, API keys, database passwords, or `SUPABASE_SERVICE_ROLE_KEY`.
- **Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `VITE_`** — any `VITE_` variable is bundled directly into public browser JavaScript.
- **Always use your own Supabase project** for development, testing, and self-hosting.
- **Review RLS policies before deploying** if you customize tables or add new RPCs. Every campaign table uses helper functions (`_is_user_campaign_member`, `_is_user_campaign_gm`) with explicit `search_path` hardening.
