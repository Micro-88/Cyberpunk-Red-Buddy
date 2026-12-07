import {
  CampaignCharacterRecord,
  CampaignMarketplacePurchase,
  CampaignMemberRecord,
} from '../types/campaign';
import { DowntimeActivityHistoryRecord } from '../types/downtime';
import { HybridFactionRecord } from '../types/factions';

export interface GmActivityEntry {
  id: string;
  timestamp: string;
  type: 'purchase' | 'character' | 'downtime' | 'faction' | 'member';
  title: string;
  detail: string;
  accent: string;
  routeTarget: string;
}

export interface BuildGmRecentActivityParams {
  purchases: CampaignMarketplacePurchase[];
  characters: CampaignCharacterRecord[];
  members: CampaignMemberRecord[];
  downtimeHistory: DowntimeActivityHistoryRecord[];
  factions: HybridFactionRecord[];
  limit?: number;
}

/**
 * Aggregates real, non-fabricated campaign activity from database records sorted newest first.
 */
export function buildGmRecentActivity({
  purchases,
  characters,
  members,
  downtimeHistory,
  factions,
  limit = 10,
}: BuildGmRecentActivityParams): GmActivityEntry[] {
  const entries: GmActivityEntry[] = [];

  for (const p of purchases) {
    if (!p.purchasedAt) continue;
    const itemName = p.itemSnapshot?.item_name || 'Marketplace Item';
    const actor = p.characterName || p.itemSnapshot?.character_name || p.buyerName || 'Operative';
    entries.push({
      id: `purchase-${p.id}`,
      timestamp: p.purchasedAt,
      type: 'purchase',
      title: `Purchase: ${itemName} (×${p.quantity})`,
      detail: `${actor} paid ${p.totalPrice} eb`,
      accent: '#ffb700',
      routeTarget: 'marketplace',
    });
  }

  for (const h of downtimeHistory) {
    if (!h.completedAt) continue;
    const actor = h.characterName || h.roleSnapshot || 'Operative';
    entries.push({
      id: `downtime-${h.id}`,
      timestamp: h.completedAt,
      type: 'downtime',
      title: `Downtime [${h.activityType.toUpperCase()}]: ${actor}`,
      detail: h.resultSummary || `Cycle #${h.cycleNumber}`,
      accent: '#00ff88',
      routeTarget: 'gm-roster',
    });
  }

  for (const c of characters) {
    const ts = c.updatedAt || c.createdAt;
    if (!ts) continue;
    const isUpdated = Boolean(c.updatedAt && c.createdAt && c.updatedAt !== c.createdAt);
    const kindLabel = c.characterType === 'npc' ? 'NPC' : 'PC';
    const roleLabel = c.characterData?.profile?.role || 'Edgerunner';
    entries.push({
      id: `char-${c.id}`,
      timestamp: ts,
      type: 'character',
      title: `${kindLabel} ${isUpdated ? 'Updated' : 'Created'}: ${c.characterName}`,
      detail: `${roleLabel} (Rank ${c.characterData?.profile?.roleAbilityRank ?? 4})`,
      accent: c.characterType === 'npc' ? '#00f0ff' : '#ff4d79',
      routeTarget: 'gm-roster',
    });
  }

  for (const f of factions) {
    if (f.entryKind === 'default' || f.entryKind === 'default_linked' || !f.updatedAt) continue;
    entries.push({
      id: `faction-${f.id}`,
      timestamp: f.updatedAt,
      type: 'faction',
      title: `Faction ${f.entryKind === 'customized' ? 'Customized' : 'Added'}: ${f.name}`,
      detail: `${f.type.toUpperCase()} • ${f.threatLevel} • ${f.isActiveInCampaign ? 'Active' : 'Inactive'}`,
      accent: '#b478ff',
      routeTarget: 'factions',
    });
  }

  for (const m of members) {
    const ts = m.joinedAt || m.createdAt;
    if (!ts) continue;
    const handle = m.displayName || m.username || 'Operative';
    entries.push({
      id: `member-${m.userId}`,
      timestamp: ts,
      type: 'member',
      title: `${m.role === 'gm' ? 'GM' : 'Player'} Joined: ${handle}`,
      detail: m.activeCharacter ? `Active: ${m.activeCharacter.characterName}` : 'No active character yet',
      accent: '#00f0ff',
      routeTarget: 'gm-roster',
    });
  }

  return entries
    .filter((entry) => Number.isFinite(Date.parse(entry.timestamp)))
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, Math.max(1, limit));
}

export function formatGmActivityTimestamp(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '—';
  const d = new Date(ms);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    ' ' +
    d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}
