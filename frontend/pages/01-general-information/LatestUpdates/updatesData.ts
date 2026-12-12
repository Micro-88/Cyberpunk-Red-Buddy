import { UpdateItemData } from '../../../types/cyberpunk';

export const updatesItems: UpdateItemData[] = [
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
