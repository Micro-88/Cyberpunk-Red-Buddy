const MODULE_ID = 'cyberpunk-red-buddy-importer';
const FLAG_NAMESPACE = 'cyberpunk-red-buddy';

/**
 * Validates that a parsed JSON object came from Cyberpunk RED Buddy for Foundry v12.
 */
function validateIncomingJson(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Selected file is not a valid JSON object.');
  }
  if (raw.type !== 'character' || !raw.system || !Array.isArray(raw.items)) {
    throw new Error('JSON must be a Foundry VTT character Actor export with system and items.');
  }
  const buddyFlags = raw.flags?.[FLAG_NAMESPACE];
  if (!buddyFlags?.sourceCharacterId) {
    throw new Error(
      'Missing flags["cyberpunk-red-buddy"].sourceCharacterId. Please export using Cyberpunk RED Buddy.'
    );
  }
  return buddyFlags;
}

/**
 * Opens an existing Actor update confirmation dialog or creates a new Actor
 * when no existing Actor matches sourceCharacterId.
 */
async function importBuddyCharacterJson(rawText) {
  const parsed = JSON.parse(rawText);
  const incomingMeta = validateIncomingJson(parsed);
  const sourceId = incomingMeta.sourceCharacterId;

  const matchedActor = game.actors.find(
    (a) => a.type === 'character' && a.getFlag(FLAG_NAMESPACE, 'sourceCharacterId') === sourceId
  );

  if (!matchedActor) {
    const confirmed = await Dialog.confirm({
      title: 'Import New Cyberpunk RED Buddy Character',
      content: `
        <p>No existing Actor in this world matches <strong>${foundry.utils.escapeHTML(parsed.name)}</strong>.</p>
        <p>Snapshot: <strong>v${incomingMeta.snapshotVersion || 1}</strong> (${foundry.utils.escapeHTML(incomingMeta.exportedAt || '')})</p>
        <p>Create a new Character Actor in Foundry VTT?</p>
      `,
    });
    if (!confirmed) return;

    const created = await Actor.create(parsed);
    ui.notifications.info(`Imported new Cyberpunk RED Buddy character: ${created.name}`);
    created?.sheet?.render(true);
    return;
  }

  const existingVersion = matchedActor.getFlag(FLAG_NAMESPACE, 'snapshotVersion') || 0;
  const existingExportedAt = matchedActor.getFlag(FLAG_NAMESPACE, 'exportedAt') || 'Unknown';
  const incomingVersion = incomingMeta.snapshotVersion || 1;
  const isOlderOrSame = incomingVersion <= existingVersion;

  new Dialog({
    title: `Update Existing Actor: ${matchedActor.name}`,
    content: `
      <form style="display:grid;gap:8px;">
        <p>Matched existing Foundry Actor <strong>${foundry.utils.escapeHTML(matchedActor.name)}</strong> via Source ID <code>${foundry.utils.escapeHTML(sourceId)}</code>.</p>
        <div style="padding:8px;border:1px solid #666;font-size:12px;">
          <div><strong>Current Foundry Snapshot:</strong> v${existingVersion} (${foundry.utils.escapeHTML(String(existingExportedAt))})</div>
          <div><strong>Incoming File Snapshot:</strong> v${incomingVersion} (${foundry.utils.escapeHTML(String(incomingMeta.exportedAt || ''))})</div>
        </div>
        ${
          isOlderOrSame
            ? '<p style="color:#d9534f;"><strong>Warning:</strong> The incoming snapshot is not newer than the Actor currently in Foundry.</p>'
            : ''
        }
        <label style="display:flex;align-items:center;gap:6px;">
          <input type="checkbox" name="preserveTokenAndImg" checked />
          Preserve current Foundry Actor portrait &amp; Prototype Token configuration
        </label>
        <label style="display:flex;align-items:center;gap:6px;">
          <input type="checkbox" name="preserveLocalEffects" checked />
          Preserve local Foundry Active Effects
        </label>
        <p style="font-size:11px;opacity:0.8;">One-way offline import only. Nothing is ever sent back to Supabase.</p>
      </form>
    `,
    buttons: {
      update: {
        icon: '<i class="fas fa-sync"></i>',
        label: 'Replace & Update Actor',
        callback: async (html) => {
          const preserveTokenAndImg = html.find('[name="preserveTokenAndImg"]').is(':checked');
          const preserveLocalEffects = html.find('[name="preserveLocalEffects"]').is(':checked');

          const nextPayload = foundry.utils.duplicate(parsed);
          if (preserveTokenAndImg) {
            nextPayload.img = matchedActor.img;
            nextPayload.prototypeToken = matchedActor.prototypeToken.toObject();
          }
          if (preserveLocalEffects) {
            nextPayload.effects = matchedActor.effects.map((e) => e.toObject());
          }

          await matchedActor.update(
            {
              name: nextPayload.name,
              img: nextPayload.img,
              prototypeToken: nextPayload.prototypeToken,
              system: nextPayload.system,
              effects: nextPayload.effects,
              flags: {
                ...(matchedActor.flags || {}),
                ...(nextPayload.flags || {}),
              },
            },
            { recursive: false, diff: false }
          );

          const existingIds = matchedActor.items.map((i) => i.id);
          if (existingIds.length > 0) {
            await matchedActor.deleteEmbeddedDocuments('Item', existingIds, { cprIsMigrating: true });
          }
          if (nextPayload.items?.length > 0) {
            await matchedActor.createEmbeddedDocuments('Item', nextPayload.items, {
              cprIsMigrating: true,
              keepId: true,
            });
          }

          ui.notifications.info(
            `Updated "${matchedActor.name}" to Snapshot v${incomingVersion} cleanly (no duplicate Actor created).`
          );
          matchedActor.sheet?.render(true);
        },
      },
      cancel: {
        icon: '<i class="fas fa-times"></i>',
        label: 'Cancel',
      },
    },
    default: 'cancel',
  }).render(true);
}

function promptBuddyJsonFile() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBuddyCharacterJson(text);
    } catch (err) {
      console.error(`[${MODULE_ID}]`, err);
      ui.notifications.error(err?.message || 'Failed importing Cyberpunk RED Buddy JSON.');
    }
  });
  input.click();
}

Hooks.on('renderActorDirectory', (_app, html) => {
  if (!game.user?.isGM && !game.user?.can('ACTOR_CREATE')) return;
  const headerActions = html.find('.header-actions');
  if (!headerActions.length || headerActions.find('.cpr-buddy-import-btn').length) return;

  const btn = $(
    `<button type="button" class="cpr-buddy-import-btn" title="Import or safely update a character exported from Cyberpunk RED Buddy">
      <i class="fas fa-file-import"></i> Buddy Import
    </button>`
  );
  btn.on('click', () => promptBuddyJsonFile());
  headerActions.append(btn);
});
