import { fetchCampaignCharacterById } from '../../../backend/campaigns/campaignCharacterService';
import { fetchCharacterProgression } from '../../../backend/campaigns/characterProgressionService';
import { fetchCharacterTraumaTeamSubscription } from '../../../backend/campaigns/traumaTeamService';
import { fetchCharacterHealthBundle } from '../../../backend/campaigns/campaignOperationsService';
import { CampaignEdition } from '../../types/campaign';
import { mapCharacterBundleToFoundryActor } from './foundryCharacterMapper';
import {
  recordDownloadedSnapshot,
  sanitizeExportFilename,
} from './foundryExportMetadata';
import {
  FoundryExportBuildResult,
  LoadedFoundrySourceBundle,
} from './foundryTypes';
import { validateFoundryActorExport } from './foundryValidationService';

export interface LoadSavedFoundryCharacterParams {
  campaignId: string;
  characterId: string;
  campaignName: string;
  campaignEdition: CampaignEdition;
}

/**
 * Loads the authoritative saved character directly from Supabase (`campaign_characters`)
 * along with saved progression (skills/roles/IP), Trauma Team coverage, and health/critical injuries.
 * Never reads transient/unsaved component state, and never mutates any Supabase table.
 */
export async function loadSavedCharacterForFoundryExport(
  params: LoadSavedFoundryCharacterParams
): Promise<{ bundle?: LoadedFoundrySourceBundle; error?: string }> {
  const { campaignId, characterId, campaignName, campaignEdition } = params;
  if (!campaignId || !characterId) {
    return { error: 'Saved campaign and character IDs are required to export.' };
  }

  const charRes = await fetchCampaignCharacterById(campaignId, characterId);
  if (charRes.error || !charRes.character) {
    return { error: charRes.error || 'Unable to load saved character from Supabase.' };
  }

  const supplementalLoadWarnings: string[] = [];

  const [progRes, traumaRes, healthRes] = await Promise.all([
    fetchCharacterProgression(campaignId, characterId).catch(() => ({
      progression: undefined,
      error: 'Progression history could not be loaded.',
    })),
    fetchCharacterTraumaTeamSubscription(campaignId, characterId).catch(() => ({
      subscription: null,
      error: 'Trauma Team subscription could not be loaded.',
    })),
    fetchCharacterHealthBundle(campaignId, characterId).catch(() => ({
      healingState: null,
      injuries: [],
      error: 'Health/critical injury records could not be loaded.',
    })),
  ]);

  if (progRes.error) {
    supplementalLoadWarnings.push(`Progression sync note: ${progRes.error}`);
  }
  if (traumaRes.error) {
    supplementalLoadWarnings.push(`Trauma Team sync note: ${traumaRes.error}`);
  }
  if (healthRes.error) {
    supplementalLoadWarnings.push(`Healing/Critical Injuries note: ${healthRes.error}`);
  }

  return {
    bundle: {
      characterRecord: charRes.character,
      campaignName,
      campaignEdition,
      progression: progRes.progression ?? null,
      traumaTeamSubscription: traumaRes.subscription ?? null,
      healingState: healthRes.healingState ?? null,
      criticalInjuries: healthRes.injuries ?? [],
      loadedFromSupabaseAt: new Date().toISOString(),
      supplementalLoadWarnings,
    },
  };
}

/**
 * Pure deterministic builder converting a loaded character bundle into
 * a Foundry VTT v12 (`cyberpunk-red-core`) JSON Actor export + validation report.
 */
export function buildFoundryExportFromBundle(
  bundle: LoadedFoundrySourceBundle,
  options?: { snapshotVersion?: number; exportedAt?: string }
): FoundryExportBuildResult {
  const mapping = mapCharacterBundleToFoundryActor(bundle, options);
  const validationReport = validateFoundryActorExport(bundle, mapping);
  const metadata = mapping.actorDocument.flags['cyberpunk-red-buddy'];
  const fileName = sanitizeExportFilename(
    validationReport.characterName,
    metadata.snapshotVersion
  );
  const jsonString = JSON.stringify(mapping.actorDocument, null, 2);

  return {
    canDownload: validationReport.canDownload,
    actorJson: mapping.actorDocument,
    jsonString,
    fileName,
    metadata,
    validationReport,
    sourceBundle: bundle,
  };
}

/**
 * Loads the latest saved character from Supabase and builds the validated Foundry export.
 */
export async function loadAndBuildFoundryExport(
  params: LoadSavedFoundryCharacterParams,
  options?: { snapshotVersion?: number; exportedAt?: string }
): Promise<{ result?: FoundryExportBuildResult; error?: string }> {
  const loaded = await loadSavedCharacterForFoundryExport(params);
  if (loaded.error || !loaded.bundle) {
    return { error: loaded.error || 'Failed loading saved character data.' };
  }
  return { result: buildFoundryExportFromBundle(loaded.bundle, options) };
}

/**
 * Triggers a browser JSON download for a validated export and logs the downloaded
 * snapshot version in local browser history (never writes back to Supabase).
 */
export function downloadFoundryExportFile(exportResult: FoundryExportBuildResult): void {
  if (!exportResult.canDownload) {
    throw new Error('Cannot download an invalid Foundry export with blocking validation errors.');
  }

  const blob = new Blob([exportResult.jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = exportResult.fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  recordDownloadedSnapshot(exportResult.metadata);
}
