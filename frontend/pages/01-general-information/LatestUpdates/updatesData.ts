import { UpdateItemData } from '../../../types/cyberpunk';

export const updatesItems: UpdateItemData[] = [
  {
    id: 'patch-v1.8',
    date: '2026-12-07',
    title: 'Weekly Update: Marketplace & Map Navigation, Fixer Passives, Trauma Team & 8-Tier Economy',
    summary: 'Restored top-level Marketplace & Night City Interactive Map navigation, Latest Update Logs on login, GM-assisted Marketplace purchases with explicit overrides, stacked Fixer Haggle (10%/20%) + 5+1 bulk bonus, standardized 8 market price categories (Cheap to Super Luxury 10,000+ eb) with Fixer rank gating, idempotent character creation, responsive Inventory fixes, and Trauma Team coverage with Exec Rank 6/8 sponsorship and 4-Downtime monthly billing.'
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
