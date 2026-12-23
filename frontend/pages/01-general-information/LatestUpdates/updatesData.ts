import { UpdateItemData } from '../../../types/cyberpunk';

export const updatesItems: UpdateItemData[] = [
  {
    id: 'patch-v2.2',
    date: '2026-12-23',
    title: 'Uncapped GM Boss / NPC Creation & Crew Player-to-Player Trading',
    summary:
      '• Uncapped GM Boss / NPC Architect: Removed Role Ability Rank, Core Attribute (2–10 / 62 pt), Skill Rank (86 pt / Rank 10), and starting Eurobuck caps whenever a GM creates or edits an NPC, while keeping standard creation rules intact for Player Characters.\n' +
      '• Player-to-Player Crew Trading (Outside Downtime): Added 24/7 Crew Trading Exchange accessible anytime outside Downtime with live Supabase Realtime sync, supporting Items ↔ Items, Items ↔ EB, EB ↔ EB, and direct one-way Gifts across weapons, gear, armor, ammo, and uninstalled cyberware.'
  },
  {
    id: 'patch-v2.1',
    date: '2026-12-22',
    title: 'Foundry VTT v12 Export, Mobile UI Overhaul & Production Repository Cleanup',
    summary:
      '• Foundry VTT v12 Manual Character Export: Added one-way Supabase → Foundry VTT (cyberpunk-red-core) Actor JSON export with snapshot versioning, schema validation report, Character Creator/Overview export buttons, and optional cyberpunk-red-buddy-importer module.\n' +
      '• Mobile UI/UX Overhaul: Replaced stacked mobile sidebars with a slide-over Mobile Navigation Drawer and one-hand thumb quick bar (<=880px), added safe-area & iOS zoom-safe responsive rules across pages, responsive Weapon Stash/Creator/Map layouts, and dvh-bounded scrollable modals.\n' +
      '• Repository Cleanup & Baseline Migration: Consolidated all 21 historical migrations and core campaign/character/marketplace DDL into a single fresh-install baseline (supabase/migrations/20261222000000_baseline.sql), organized reference assets under docs/reference/, removed unused legacy files, and published full README & docs/ guides.'
  },
  {
    id: 'patch-v2.0',
    date: '2026-12-16',
    title: 'Edgerunners (2070s) Campaign Edition, Self-Hosted 4K Map, Healing, Quickchange & Tour',
    summary:
      '• Campaign Editions (2040s RED vs 2070s Edgerunners): Added edition selection on campaign creation, the GM "Add Edgerunners Mission Kit" / switch-back controls, a 2070s Cyber-Yellow & Cyan theme, Edgerunners Neuroport Quickhacking Netrunner guide, 4K Night City 2077 default map, and unrestricted General Marketplace access.\n' +
      '• Independent Interactive Map Engine: Replaced MapGenie with an OpenSeadragon deep-zoom viewer supporting Night City 2045 & 2077 defaults, custom GM map uploads & tiling, normalized drawing tools, POIs, and Gig party signups with automated EB/IP completion payouts.\n' +
      '• Healing, Quickchange, GM Economy & Item Distribution: Added Cyberpunk RED natural BODY healing with Downtime integration and Critical Injuries, modular Cyberware Quickchange swapping, searchable GM Give Item modal, GM Eurobuck adjustments & audit ledger, locked player currency edits, Night Market Index v1.1 items, and <500 eb Cyberware counter limits.\n' +
      '• GM UI Overhaul, SWR Caching & Guided Tour: Reorganized the GM sidebar into 5 collapsible categories, streamlined the GM Control Center with lightweight summary RPCs, IndexedDB SWR caching & live Realtime sync, and added spotlight first-time campaign tours for Players and GMs.'
  },
  {
    id: 'patch-v1.9',
    date: '2026-12-12',
    title: '24 Hour Market, Character Progression (IP), Vehicles & Lifestyle & Crew Updates',
    summary:
      '• Launched the campaign-scoped 24 Hour Market with timed stock refreshes, GM rerolls, Street Drugs/food rows, and GM Core Rulebook catalog seeding.\n' +
      '• Added Character Progression for spending Improvement Points (Skills, Role Abilities, Multiclassing, IP history) plus a GM IP Management panel and Creator progression locks.\n' +
      '• Introduced Vehicles & Lifestyle management, unified Inventory/Weapon Stash gear & owned head/body armor equipping, and read-only Your Crew active PC visibility for all members.\n' +
      '• Added global navbar & breadcrumbs, scrollable sticky sidebars, restyled Latest Updates, React Query caching, lazy route splitting, map cursor throttling, and disabled maintenance mode.'
  },
  {
    id: 'patch-v1.8',
    date: '2026-12-07',
    title: 'Major UI Redesign, Downtime, Cybernetics HUD, Hybrid Factions, Trauma Team & Fixer Economy',
    summary:
      '• Complete Player & GM UI Redesign: Launched redesigned sidebars, Player & GM Command Dashboards, Getting Started onboarding, Night City Database, dedicated Character Overview/Sheet pages, 3-panel hybrid Character Creator, Campaign Settings, and login Latest Updates panel.\n' +
      '• Downtime System: Added Hustle jobs, Role Ability downtime submissions & GM approval/revision queue, Therapy & Humanity recovery, cyberware installation downtime, and GM Downtime cycle controls.\n' +
      '• Cybernetics Anatomy HUD: Built the interactive body-slot Cybernetics workstation with official/homebrew catalogs, surgical install/remove/storage, resale, and automatic stat effect processing.\n' +
      '• Hybrid Factions & Organizations: Added campaign-scoped faction management supporting global defaults, customizable campaign copies, custom-created entries, and restore-to-default.\n' +
      '• Trauma Team, 8-Tier Economy & GM Tools: Added Trauma Team plans with Exec Rank 6/8 sponsorship and 4-Downtime billing, 8 standardized price tiers with Fixer rank gating, stacked 10%/20% Haggle + 5+1 bulk bonus, GM-assisted Marketplace purchases/overrides, restored Map & Marketplace navigation, responsive Inventory fixes, and idempotent character creation.'
  },
  {
    id: 'patch-v1.7',
    date: '2026-12-01',
    title: 'Night Market Marketplace, Street Economy Catalog, GM Tools & Character Transfers',
    summary: 'Launched the campaign Night Market across all 8 categories with 125 New Street Economy items, atomic Supabase purchases syncing cash, Inventory Manager & Weapon Stash, and GM listing/purchase controls; added Active Character synchronization, GM editing of Player Characters, Give/Take character transfers, NPC search, and completed Character Creator Streetrat/Edgerunner loadouts & 1,000 eb defaults.'
  },
  {
    id: 'patch-v1.6',
    date: '2026-11-30',
    title: 'Character Creator Architecture Overhaul, Fast Builders & Modular Directory Structure',
    summary: 'Full implementation of all 12 Cyberware Architecture tables with hardware checkboxes, 1-click Streetrat & Edgerunner quick builders with official starting cyberware & 500 eb cash, strict 86 skill point cap with custom sub-skills, blank sheet defaults, and responsive layout fixes.'
  },
  {
    id: 'patch-v1.5',
    date: '2026-11-29',
    title: 'Post-Launch System Overhaul: Supabase Auth, Factions, Inventory & High-Res UI',
    summary: 'Comprehensive deployment including Supabase player account management, dedicated Factions & Gang intel dossiers, full Inventory & Weapon Stash workstations, Marketplace shop, FNFF combat systems, and fluid 15-20px typography across all screens.'
  }
];
