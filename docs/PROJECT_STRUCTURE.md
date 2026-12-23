# Project Structure

Overview of top-level directories and major modules in Cyberpunk RED Buddy.

---

## Root Files

- [`index.html`](../index.html) — SPA entry HTML with mobile viewport (`viewport-fit=cover`) and Google Fonts (`Orbitron`, `Rajdhani`, `Chakra Petch`, `Share Tech Mono`).
- [`package.json`](../package.json) — Dependencies (`react`, `openseadragon`, `@supabase/supabase-js`, `@tanstack/react-query`, `sharp`) and npm/pnpm scripts.
- [`vite.config.ts`](../vite.config.ts) — Vite + React build config (`base: '/Cyberpunk-Red-Buddy/'`).
- [`tsconfig.json`](../tsconfig.json) — TypeScript configuration covering `frontend/` and `backend/`.
- [`.env.example`](../.env.example) — Safe placeholder environment variable template.

---

## `frontend/`

| Directory | Responsibility |
| :--- | :--- |
| `frontend/audio/` | WebAudio synthesizer hook (`useCyberAudio.ts`) for UI feedback SFX |
| `frontend/data/` | Authoritative Hustle chart data generated from the reference Excel table |
| `frontend/pages/00-landing-page/` | Login/Signup gateway, Guest bypass, & Latest Updates panel |
| `frontend/pages/00-campaign-dashboard/` | Campaign list, Create Campaign (with Edition choice), & Join via code |
| `frontend/pages/01-general-information/` | Campaign Home, Player/GM Dashboards, Night City Database, & Knowledge Modals |
| `frontend/pages/02-character-creator/` | 3-method Character Creator, skill/stat allocators, lifepath, & save flow |
| `frontend/pages/03-night-city-map/` | OpenSeadragon interactive map, GM drawing overlay, POIs, & Gig completion |
| `frontend/pages/04-factions/` | Hybrid global + campaign-custom Factions & Organizations system |
| `frontend/pages/05-inventory-manager/` | Gear/ammo/armor management & GM Give Item modal |
| `frontend/pages/06-weapon-stash/` | Weapon stats, attachments, equipping, & damage/ROF details |
| `frontend/pages/07-marketplace/` | 24 Hour Market (2040s), General Marketplace (2070s), & GM catalog seeding/homebrew |
| `frontend/pages/08-player-characters/` | PC switcher, Character Overview, Character Sheet Viewer, & IP Progression |
| `frontend/pages/09-gm-roster/` | GM Crew Roster, PC/NPC transfer, Healing/Injury controls, EB tools, & Downtime manager |
| `frontend/pages/10-cybernetics/` | 12-system Cyberware bay, install/replace/sell, homebrew creator, & Quickchange |
| `frontend/pages/11-settings/` | Player & GM Campaign Settings (including Edition switching & onboarding tour replay) |
| `frontend/pages/12-downtime/` | Hustles, Therapy, Cyberware installation downtime, & Fixer Marketplace/Gig Haggle |
| `frontend/pages/13-trauma-team/` | Trauma Team plan configuration, subscriptions, & 4-cycle billing |
| `frontend/pages/14-vehicles-lifestyle/` | Vehicles, housing/rent, & lifestyle tracker |
| `frontend/router/` | `AppRouter.tsx` role-aware hash routing & lazy-loaded page boundaries |
| `frontend/services/foundry/` | Pure TypeScript mapper, item converter, validator & exporter for Foundry VTT v12 |
| `frontend/styles/` | CSS variables, base styles, Edgerunners theme, & responsive/mobile drawer rules |
| `frontend/ui-elements/` | Shared navbar, sidebars, mobile drawer/quickbar, modals, character cards & tour |

---

## `backend/`

| Directory / File | Responsibility |
| :--- | :--- |
| `backend/supabaseClient.ts` | Singleton Supabase browser client + configuration check |
| `backend/auth/` | Auth session provider & guest simulation fallback |
| `backend/cache/` | LocalStorage/IndexedDB cache store, invalidation helpers, & Realtime sync |
| `backend/campaigns/` | Service modules for campaigns, characters, inventory, cyberware, maps, market, downtime, progression, factions & Trauma Team |
| `backend/database/archive/` | Historical incremental SQL migrations archived for legacy reference |

---

## `supabase/`, `scripts/`, `foundry-module/`, `docs/`

- `supabase/migrations/` — Consolidated baseline schema (`20261222000000_baseline.sql`) for fresh database setups.
- `supabase/functions/process-campaign-map/` — Deno Edge Function that authenticates GMs and dispatches GitHub Actions map tiling.
- `scripts/` — Node scripts for seeding default map pyramids, local map tiling, Excel Hustle sync, and running Foundry export tests.
- `foundry-module/` — Optional Foundry VTT v12 companion module for safe snapshot updates without duplicating Actors.
- `docs/reference/` — Preserved Cyberpunk RED rules PDFs, Hustle/Marketplace Excel charts, and default source map images.
