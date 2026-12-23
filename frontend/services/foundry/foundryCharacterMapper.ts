import { evaluateCharacterCyberneticEffects } from '../../utils/cyberneticEffectProcessor';
import { FOUNDRY_TARGET_SYSTEM_ID, FOUNDRY_TARGET_VERSION, buildFoundryExportMetadata } from './foundryExportMetadata';
import { mapAllCharacterItemsToFoundry } from './foundryItemMapper';
import {
  FoundryActorExportDocument,
  FoundryValidationIssue,
  FoundryWoundState,
  LoadedFoundrySourceBundle,
} from './foundryTypes';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function htmlPara(value?: string | null): string {
  const clean = (value || '').trim();
  if (!clean) return '';
  return clean
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('\n');
}

function htmlList(items?: string[] | null): string {
  const clean = (items || []).map((s) => (s || '').trim()).filter(Boolean);
  if (clean.length === 0) return '';
  return `<ul>${clean.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>`;
}

function resolvePortraitImg(rawUrl?: string | null): { img: string; warning?: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { img: 'icons/svg/mystery-man.svg' };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return { img: trimmed };
  }
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(trimmed)) {
    if (trimmed.length <= 250_000) {
      return { img: trimmed };
    }
    return {
      img: 'icons/svg/mystery-man.svg',
      warning: 'Inline portrait data URL exceeded 250 KB; used Foundry default portrait icon to keep Actor JSON portable.',
    };
  }
  return { img: 'icons/svg/mystery-man.svg' };
}

function computeWoundState(currentHp: number, maxHp: number, seriouslyWounded: number): FoundryWoundState {
  if (currentHp <= 0) return 'mortallyWounded';
  if (currentHp < seriouslyWounded) return 'seriouslyWounded';
  if (currentHp < maxHp) return 'lightlyWounded';
  return 'notWounded';
}

function parseRentCost(rentStr?: string): number {
  const match = String(rentStr || '').replace(/,/g, '').match(/(\d+)/);
  return match ? Math.max(0, parseInt(match[1], 10)) : 1000;
}

export interface CharacterMappingResult {
  actorDocument: FoundryActorExportDocument;
  issues: FoundryValidationIssue[];
  preservedNotes: string[];
  statsMappedCount: number;
  itemCounts: ReturnType<typeof mapAllCharacterItemsToFoundry>['counts'];
}

export function mapCharacterBundleToFoundryActor(
  bundle: LoadedFoundrySourceBundle,
  options?: { snapshotVersion?: number; exportedAt?: string }
): CharacterMappingResult {
  const { characterRecord, progression, traumaTeamSubscription, healingState, criticalInjuries } = bundle;
  const char = characterRecord.characterData;
  const stats = char.stats;
  const cyberEval = evaluateCharacterCyberneticEffects(char);

  const itemMapping = mapAllCharacterItemsToFoundry({
    character: char,
    progression,
    criticalInjuries,
  });

  const issues: FoundryValidationIssue[] = [...itemMapping.issues];
  const preservedNotes: string[] = [...itemMapping.preservedNotes];

  // Effective stats including evaluated cyberware attribute modifiers
  const effectiveStat = (key: 'INT' | 'REF' | 'DEX' | 'TECH' | 'COOL' | 'WILL' | 'LUCK' | 'MOVE' | 'BODY' | 'EMP'): number => {
    const base = Math.max(0, Math.round(Number(stats[key] ?? 0)));
    const delta = cyberEval.attributeModifiers[key]?.delta ?? 0;
    return Math.max(0, base + delta);
  };

  const intVal = effectiveStat('INT');
  const refVal = effectiveStat('REF');
  const dexVal = effectiveStat('DEX');
  const techVal = effectiveStat('TECH');
  const coolVal = effectiveStat('COOL');
  const willVal = effectiveStat('WILL');
  const luckMax = effectiveStat('LUCK');
  const luckVal = Math.max(0, Math.min(luckMax, Math.round(Number(stats.currentLuck ?? luckMax))));
  const moveVal = effectiveStat('MOVE');
  const bodyVal = effectiveStat('BODY');
  const empMax = effectiveStat('EMP');

  const maxHumanity = Math.max(0, Math.round(Number(cyberEval.humanitySummary.effectiveMaxHumanity ?? stats.maxHumanity ?? empMax * 10)));
  const currentHumanity = Math.max(-100, Math.min(maxHumanity, Math.round(Number(cyberEval.humanitySummary.currentHumanity ?? stats.humanity ?? maxHumanity))));
  const effectiveEmp = Math.max(0, Math.floor(currentHumanity / 10));

  const maxHp = Math.max(1, Math.round(Number(stats.maxHp || 10 + 5 * Math.ceil((willVal + bodyVal) / 2))));
  const currentHp = Math.max(0, Math.min(maxHp, Math.round(Number(stats.currentHp ?? maxHp))));
  const seriouslyWounded = Math.max(1, Math.round(Number(stats.seriouslyWounded || Math.ceil(maxHp / 2))));
  const woundState = computeWoundState(currentHp, maxHp, seriouslyWounded);

  const unresolvedCritCount = criticalInjuries.filter((ci) => !ci.isResolved).length;
  const deathSaveTotal = Math.max(0, Math.round(Number(stats.deathSave || bodyVal)));
  const deathSavePenalty = Math.max(0, unresolvedCritCount);

  const cash = Math.max(0, Math.round(Number(char.inventory?.cash ?? 0)));
  const availableIp =
    typeof progression?.availableIp === 'number'
      ? Math.max(0, Math.round(progression.availableIp))
      : Math.max(0, Math.round(Number(char.lifepath?.improvementPoints ?? 0)));
  const reputation = Math.max(0, Math.round(Number(char.lifepath?.reputation ?? 0)));

  const { img, warning: portraitWarning } = resolvePortraitImg(char.profile?.portraitUrl);
  if (portraitWarning) {
    issues.push({
      id: 'portrait-size-fallback',
      severity: 'warning',
      status: 'item_conversion_warning',
      category: 'identity',
      message: portraitWarning,
    });
  }

  // Optional fields preservation in Foundry biography / notes
  if (char.profile?.fixerHaggleUpgraded) {
    preservedNotes.push('Fixer Haggle Passive Upgraded: 20% Haggle discount & 5+1 bulk deal unlocked.');
  }
  if (stats.addictions && stats.addictions.trim() && stats.addictions.trim().toLowerCase() !== 'none') {
    preservedNotes.push(`Addictions: ${stats.addictions.trim()}`);
  }
  if (traumaTeamSubscription) {
    preservedNotes.push(
      `Trauma Team Plan: ${traumaTeamSubscription.planName} (${traumaTeamSubscription.status}${
        traumaTeamSubscription.isCompanySponsored ? ', Company-Sponsored' : `, ${traumaTeamSubscription.monthlyPriceSnapshot} eb/cycle`
      })`
    );
  }
  if (healingState) {
    preservedNotes.push(
      `Healing Telemetry: ${healingState.isStabilized ? 'Stabilized' : 'Unstabilized'}, Rest Days: ${healingState.accumulatedRestDays}, Total Natural HP Recovered: ${healingState.totalHpRecovered}`
    );
  }
  if (char.lifepath?.reputationEvents?.trim()) {
    preservedNotes.push(`Reputation Events: ${char.lifepath.reputationEvents.trim()}`);
  }

  const combinedNotesParts: string[] = [];
  if (char.profile?.notes?.trim()) {
    combinedNotesParts.push(htmlPara(char.profile.notes));
  }
  if (preservedNotes.length > 0) {
    combinedNotesParts.push(
      `<p><strong>Cyberpunk RED Buddy Export Notes</strong></p>\n${htmlList(preservedNotes)}`
    );
  }

  const enemiesHtml =
    Array.isArray(char.lifepath?.enemies) && char.lifepath.enemies.length > 0
      ? `<ul>${char.lifepath.enemies
          .map(
            (en) =>
              `<li><strong>${escapeHtml(en.who || 'Enemy')}</strong> — Cause: ${escapeHtml(
                en.whatCausedIt || '—'
              )} | Threat: ${escapeHtml(en.whatCanTheyThrow || '—')} | Outcome: ${escapeHtml(
                en.whatsGonnaHappen || '—'
              )}</li>`
          )
          .join('')}</ul>`
      : '';

  const characterName = (char.profile?.name || characterRecord.characterName || '').trim();
  const handle = (char.profile?.handle || '').trim();
  const traumaCost = traumaTeamSubscription?.isCompanySponsored
    ? 0
    : Math.max(0, Math.round(Number(traumaTeamSubscription?.monthlyPriceSnapshot ?? 0)));

  const metadata = buildFoundryExportMetadata({
    sourceCharacterId: characterRecord.id,
    campaignId: characterRecord.campaignId,
    campaignName: bundle.campaignName,
    campaignEdition: bundle.campaignEdition,
    characterType: characterRecord.characterType,
    characterLastModified: characterRecord.updatedAt || char.lastModified || null,
    snapshotVersion: options?.snapshotVersion,
    exportedAt: options?.exportedAt,
    unsupportedItemsCount: itemMapping.counts.unsupportedItems,
    preservedInNotesCount: preservedNotes.length,
  });

  const actorDocument: FoundryActorExportDocument = {
    name: characterName || 'Unnamed Edgerunner',
    type: 'character',
    img,
    prototypeToken: {
      name: handle || characterName || 'Unnamed Edgerunner',
      actorLink: true,
      disposition: 1,
      sight: { enabled: true },
      bar1: { attribute: 'derivedStats.hp' },
    },
    system: {
      stats: {
        int: { value: intVal },
        ref: { value: refVal },
        dex: { value: dexVal },
        tech: { value: techVal },
        cool: { value: coolVal },
        will: { value: willVal },
        luck: { value: luckVal, max: luckMax },
        move: { value: moveVal },
        body: { value: bodyVal },
        emp: { value: effectiveEmp, max: empMax },
      },
      externalData: itemMapping.externalData,
      derivedStats: {
        currentWoundState: woundState,
        deathSave: {
          basePenalty: deathSavePenalty,
          penalty: Math.max(0, deathSaveTotal - deathSavePenalty),
          value: deathSaveTotal,
        },
        hp: {
          value: currentHp,
          max: maxHp,
          transactions: [],
        },
        humanity: {
          value: currentHumanity,
          max: maxHumanity,
          transactions: [],
        },
        walk: { value: moveVal * 2 },
        run: { value: moveVal * 4 },
        seriouslyWounded,
      },
      information: {
        alias: handle ? htmlPara(char.lifepath?.aliases ? `${handle} (${char.lifepath.aliases})` : handle) : htmlPara(char.lifepath?.aliases),
        description: htmlPara(
          [
            char.inventory?.fashion ? `Fashion: ${char.inventory.fashion}` : '',
            char.profile?.role ? `Role: ${char.profile.role} (${char.profile.roleAbility || 'Ability'} Rank ${char.profile.roleAbilityRank ?? 4})` : '',
          ]
            .filter(Boolean)
            .join('\n')
        ),
        history: htmlPara(char.lifepath?.lifeGoals ? `Life Goals: ${char.lifepath.lifeGoals}` : ''),
        notes: combinedNotesParts.join('\n'),
      },
      reputation: { value: reputation, transactions: [] },
      roleInfo: {
        activeNetRole:
          itemMapping.items.find((i) => i.type === 'role' && i.name.toLowerCase() === 'netrunner')?._id || '',
        activeRole: itemMapping.activeRoleName,
      },
      wealth: { value: cash, transactions: [] },
      improvementPoints: { value: availableIp, transactions: [] },
      installedItems: {
        allowed: true,
        allowedTypes: ['cyberware'],
        list: itemMapping.actorInstalledCyberwareIds,
      },
      lifepath: {
        aboutPeople: htmlPara(char.lifepath?.feelingsAboutPeople),
        affectations: htmlPara(char.lifepath?.hairstyle ? `Hairstyle: ${char.lifepath.hairstyle}` : ''),
        childhoodEnvironment: htmlPara(char.lifepath?.childhoodEnvironment),
        clothingStyle: htmlPara(char.lifepath?.clothingStyle),
        culturalOrigin: htmlPara(char.lifepath?.culturalOrigins),
        enemies: enemiesHtml,
        familyBackground: htmlPara(char.lifepath?.familyBackground),
        familyCrisis: htmlPara(char.lifepath?.familyCrisis),
        friends: htmlList(char.lifepath?.friends),
        hairStyle: htmlPara(char.lifepath?.hairstyle),
        lifeGoals: htmlPara(char.lifepath?.lifeGoals),
        personality: htmlPara(char.lifepath?.personality),
        roleLifepath: htmlPara(char.lifepath?.roleSpecificLifepath),
        tragicLoveAffairs: htmlList(char.lifepath?.tragicLoveAffairs),
        valueMost: htmlPara(char.lifepath?.valueMost),
        valuedPerson: htmlPara(char.lifepath?.mostValuedPerson),
        valuedPossession: htmlPara(char.lifepath?.mostValuedPossession),
      },
      lifestyle: {
        extras: { cost: 0, description: '' },
        fashion: { desription: htmlPara(char.inventory?.fashion) },
        housing: {
          cost: parseRentCost(char.inventory?.housingRent),
          description: htmlPara(char.inventory?.housingLocation || 'Cargo Container'),
        },
        lifeStyle: {
          cost: 100,
          description: htmlPara(char.inventory?.lifestyle || 'Kibble'),
        },
        traumaTeam: {
          cost: traumaCost,
          description: htmlPara(
            traumaTeamSubscription
              ? `${traumaTeamSubscription.planName} (${traumaTeamSubscription.status})`
              : ''
          ),
        },
      },
    },
    items: itemMapping.items,
    effects: [],
    flags: {
      'cyberpunk-red-core': {},
      'cyberpunk-red-buddy': metadata,
      exportSource: {
        world: bundle.campaignName,
        system: FOUNDRY_TARGET_SYSTEM_ID,
        coreVersion: `${FOUNDRY_TARGET_VERSION}.331`,
        systemVersion: '0.92.0',
      },
    },
  };

  return {
    actorDocument,
    issues,
    preservedNotes,
    statsMappedCount: 10,
    itemCounts: itemMapping.counts,
  };
}
