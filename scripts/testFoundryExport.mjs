import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const viteDir = path.dirname(require.resolve('vite/package.json'));
const esbuild = require(require.resolve('esbuild', { paths: [process.cwd(), viteDir] }));

// Bundle TypeScript Foundry integration service + validation modules into an isolated temp CJS module
const tempOut = path.join(os.tmpdir(), `cpr-foundry-test-${Date.now()}.cjs`);
await esbuild.build({
  entryPoints: ['frontend/services/foundry/foundryExportService.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: tempOut,
  define: {
    'import.meta.env': JSON.stringify({}),
  },
});

const foundrySvc = require(tempOut);

// Load DEFAULT_CHARACTER cleanly via esbuild so fixtures match real website structure
const rulesOut = path.join(os.tmpdir(), `cpr-rules-test-${Date.now()}.cjs`);
await esbuild.build({
  entryPoints: ['frontend/pages/02-character-creator/characterRulesData.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: rulesOut,
});
const { DEFAULT_CHARACTER } = require(rulesOut);

const VALID_SKILL_CATS = new Set([
  'awarenessSkills',
  'bodySkills',
  'controlSkills',
  'educationSkills',
  'fightingSkills',
  'performanceSkills',
  'rangedweaponSkills',
  'socialSkills',
  'techniqueSkills',
]);
const VALID_CYBERWARE_TYPES = new Set([
  'cyberAudioSuite',
  'cyberEye',
  'cyberArm',
  'cyberLeg',
  'neuralWare',
  'cyberwareInternal',
  'cyberwareExternal',
  'fashionware',
  'borgware',
]);
const VALID_WEAPON_TYPES = new Set([
  'assaultRifle',
  'bow',
  'grenadeLauncher',
  'heavyMelee',
  'heavyPistol',
  'heavySmg',
  'lightMelee',
  'martialArts',
  'medMelee',
  'medPistol',
  'rocketLauncher',
  'shotgun',
  'smg',
  'sniperRifle',
  'thrownWeapon',
  'unarmed',
  'vHeavyMelee',
  'vHeavyPistol',
]);

function makeCloneCharacter() {
  return JSON.parse(JSON.stringify(DEFAULT_CHARACTER));
}

function makeBundle({
  id = '11111111-1111-4111-8111-111111111111',
  name = 'Vee',
  characterData,
  progression = null,
  trauma = null,
  healingState = null,
  injuries = [],
}) {
  return {
    characterRecord: {
      id,
      campaignId: '22222222-2222-4222-8222-222222222222',
      ownerUserId: '33333333-3333-4333-8333-333333333333',
      characterName: name,
      characterType: 'pc',
      characterData,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-12-22T00:00:00.000Z',
    },
    campaignName: 'Night City 2045',
    campaignEdition: 'cyberpunk_red_2040s',
    progression,
    traumaTeamSubscription: trauma,
    healingState,
    criticalInjuries: injuries,
    loadedFromSupabaseAt: '2026-12-22T12:00:00.000Z',
    supplementalLoadWarnings: [],
  };
}

function assertValidFoundrySchema(doc, label) {
  assert.equal(doc.type, 'character', `${label}: Actor type must be character`);
  assert.ok(doc.name && doc.name.trim().length > 0, `${label}: Actor name non-empty`);
  for (const statKey of ['int', 'ref', 'dex', 'tech', 'cool', 'will', 'luck', 'move', 'body', 'emp']) {
    assert.equal(typeof doc.system.stats[statKey]?.value, 'number', `${label}: missing stat ${statKey}`);
  }
  assert.equal(typeof doc.system.stats.luck.max, 'number');
  assert.equal(typeof doc.system.stats.emp.max, 'number');

  const idSet = new Set();
  for (const item of doc.items) {
    assert.match(item._id, /^[A-Za-z0-9]{16}$/, `${label}: invalid Foundry 16-char _id on ${item.name}`);
    assert.ok(!idSet.has(item._id), `${label}: duplicate _id ${item._id} (${item.name})`);
    idSet.add(item._id);
    if (item.type === 'skill') {
      assert.ok(VALID_SKILL_CATS.has(item.system.category), `${label}: bad skill category ${item.system.category}`);
    }
    if (item.type === 'cyberware') {
      assert.ok(VALID_CYBERWARE_TYPES.has(item.system.type), `${label}: bad cyberware type ${item.system.type}`);
    }
    if (item.type === 'weapon') {
      assert.ok(VALID_WEAPON_TYPES.has(item.system.weaponType), `${label}: bad weaponType ${item.system.weaponType}`);
    }
  }

  for (const instId of doc.system.installedItems.list) {
    assert.ok(idSet.has(instId), `${label}: dangling actor installedItems ref ${instId}`);
  }
  for (const item of doc.items) {
    for (const childId of item.system.installedItems?.list || []) {
      assert.ok(idSet.has(childId), `${label}: dangling child installedItems ref ${childId} inside ${item.name}`);
    }
  }
  // Core Foundry skills + 3 core cyberware containers must exist for importFromJSON safety
  const coreSkills = doc.items.filter((i) => i.type === 'skill' && i.system.core === true);
  assert.ok(coreSkills.length >= 60, `${label}: expected >= 60 core skills, got ${coreSkills.length}`);
  const coreCw = doc.items.filter((i) => i.type === 'cyberware' && i.system.core === true);
  assert.equal(coreCw.length, 3, `${label}: expected 3 core cyberware slot containers`);
}

let passed = 0;

// 1. Standard character with basic equipment
{
  const c = makeCloneCharacter();
  c.profile.name = 'Jax Mercer';
  c.profile.handle = 'ChromeJax';
  c.profile.role = 'Solo';
  c.profile.roleAbility = 'Combat Awareness';
  c.profile.roleAbilityRank = 4;
  c.stats.REF = 8;
  c.stats.BODY = 7;
  c.stats.WILL = 7;
  c.stats.EMP = 6;
  c.stats.maxHp = 45;
  c.stats.currentHp = 38;
  c.stats.humanity = 54;
  c.stats.maxHumanity = 60;
  c.skills.find((s) => s.name === 'Handgun').level = 6;
  c.armor.body = { name: 'Light Armorjack', sp: 11, penalty: 0 };
  c.armor.head = { name: 'Light Armorjack Helmet', sp: 11, penalty: 0 };
  c.weapons.push({ id: 'w1', name: 'Heavy Pistol', dmg: '3d6', ammo: 'Heavy Pistol Basic', rof: 2, notes: 'Sidearm', status: 'Equipped' });
  c.inventory.cash = 1450;
  c.inventory.ammo.push({ id: 'a1', type: 'Heavy Pistol Basic', qty: 40 });
  c.inventory.gear.push({ id: 'g1', item: 'Agent', category: 'gear', qty: 1, notes: 'Personal AI phone' });

  const res = foundrySvc.buildFoundryExportFromBundle(makeBundle({ name: 'Jax Mercer', characterData: c }));
  assert.equal(res.canDownload, true);
  assertValidFoundrySchema(res.actorJson, 'Standard');
  assert.equal(res.actorJson.system.wealth.value, 1450);
  assert.equal(res.actorJson.system.stats.emp.value, 6);
  assert.equal(res.actorJson.system.stats.emp.max, 6);
  assert.ok(res.actorJson.system.externalData.currentArmorBody.id.length === 16);
  assert.equal(res.actorJson.items.find((i) => i.type === 'skill' && i.name === 'Handgun').system.level, 6);
  passed++;
  console.log('✓ Test 1 passed: Standard character with basic equipment');
}

// 2. Extensive cybernetics + extra housings + Trauma Team + Critical Injuries
{
  const c = makeCloneCharacter();
  c.profile.name = 'Borg Queen';
  c.profile.role = 'Medtech';
  c.profile.roleAbility = 'Medicine';
  c.stats.EMP = 8;
  c.stats.humanity = 34;
  c.stats.maxHumanity = 72;
  c.cyberware.neuralLink.installed = true;
  c.cyberware.neuralLink.slots.push(
    { id: 'keren', name: 'Kerenzikov', installed: true, humanityLoss: 14, data: '+2 Init', price: 500 },
    { id: 'plugs', name: 'Interface Plugs', installed: true, humanityLoss: 7, data: 'Direct link', price: 500 }
  );
  c.cyberware.rightCyberarm.installed = true;
  c.cyberware.rightCyberarm.slots.push({ id: 'wolv', name: 'Wolvers', installed: true, humanityLoss: 14, data: '3d6 melee', price: 500 });
  c.cyberware.internalCyberware.push({ id: 'gmbl', name: 'Grafted Muscle and Bone Lace', installed: true, humanityLoss: 14, data: '+2 BODY', price: 1000 });
  c.cyberware.externalCyberware.push({ id: 'subd', name: 'Subdermal Armor', installed: true, humanityLoss: 14, data: 'SP 11', armorSp: 11, armorCoverage: 'both', price: 1000 });
  c.cyberware.fashionware.push({ id: 'techh', name: 'Techhair', installed: true, humanityLoss: 0, data: 'Glows cyan', price: 100 });
  c.cyberware.borgware.push({ id: 'frame', name: 'Linear Frame Sigma', installed: true, humanityLoss: 14, data: 'BODY 12', price: 1000 });
  c.cyberware.extraHousings = [
    {
      id: 'ex-arm',
      kind: 'cyberarm',
      name: 'Shoulder Mount Cyberarm #3',
      data: 'Extra arm',
      humanityLoss: 7,
      price: 500,
      slots: [{ id: 'pop', name: 'Popup Shield', installed: true, humanityLoss: 7, data: 'Arm shield', price: 500 }],
    },
  ];

  const res = foundrySvc.buildFoundryExportFromBundle(
    makeBundle({
      name: 'Borg Queen',
      characterData: c,
      trauma: { planName: 'Trauma Team Executive', status: 'active', isCompanySponsored: false, monthlyPriceSnapshot: 1000 },
      injuries: [
        { id: 'inj-1', campaignId: 'c', characterId: 'ch', injuryName: 'Broken Ribs', severity: 'Major', treatmentStatus: 'Untreated', requiredTreatment: 'Paramedic', recoveryStatus: 'Active', isResolved: false, resolvedAt: null, notes: '-2 to movement actions', createdAt: null, updatedAt: null },
      ],
    })
  );
  assertValidFoundrySchema(res.actorJson, 'ExtensiveCybernetics');
  assert.ok(res.validationReport.cyberwareMappedCount >= 10);
  const neural = res.actorJson.items.find((i) => i.type === 'cyberware' && i.name === 'Neural Link');
  assert.equal(neural.system.installedItems.list.length, 2);
  assert.equal(res.actorJson.items.filter((i) => i.type === 'criticalInjury').length, 1);
  assert.equal(res.actorJson.system.lifestyle.traumaTeam.cost, 1000);
  passed++;
  console.log('✓ Test 2 passed: Extensive cybernetics, housings, Trauma Team, Critical Injuries');
}

// 3. Multiple weapons with attachments and armor pieces
{
  const c = makeCloneCharacter();
  c.profile.name = 'Arsenal';
  c.profile.role = 'Nomad';
  c.weapons = [
    {
      id: 'wpn-ar',
      name: 'Militech Ronin Assault Rifle',
      dmg: '5d6',
      ammo: 'Rifle AP',
      rof: 1,
      status: 'Equipped',
      notes: 'Primary rifle',
      attachments: { optics: 'Sniping Scope', underbarrel: 'Underbarrel Shotgun', siderail: 'Smartgun Link', muzzle: 'Suppressor' },
      mods: ['Extended Magazine'],
    },
    {
      id: 'wpn-melee',
      name: 'Kendachi Mono-Three Katana',
      dmg: '4d6',
      ammo: '-',
      rof: 1,
      status: 'Stashed',
      notes: 'Very Heavy Melee',
    },
  ];
  c.armor.shield = { name: 'Bulletproof Shield', sp: 10 };
  c.inventory.gear.push({ id: 'spare-arm', item: 'Heavy Armorjack', category: 'armor', armorSlot: 'body', armorSp: 13, armorPenalty: 2, notes: 'Backup armor', qty: 1 });

  const res = foundrySvc.buildFoundryExportFromBundle(makeBundle({ name: 'Arsenal', characterData: c }));
  assertValidFoundrySchema(res.actorJson, 'WeaponsAndArmor');
  const rifle = res.actorJson.items.find((i) => i.type === 'weapon' && i.name.includes('Ronin'));
  assert.equal(rifle.system.weaponType, 'assaultRifle');
  assert.equal(rifle.system.installedItems.list.length, 5);
  assert.equal(rifle.system.installedItems.slots, 5);
  assert.equal(res.actorJson.items.filter((i) => i.type === 'itemUpgrade').length, 5);
  assert.equal(res.actorJson.items.filter((i) => i.type === 'armor').length, 2);
  passed++;
  console.log('✓ Test 3 passed: Multiple weapons, 5 upgrades linked cleanly, shield & armor');
}

// 4. Custom & homebrew items + unsupported categories preserved cleanly
{
  const c = makeCloneCharacter();
  c.profile.name = 'TechWitch';
  c.profile.role = 'Netrunner Tech Hybrid';
  c.profile.fixerHaggleUpgraded = true;
  c.cyberware.borgware.push({
    id: 'hb-cw',
    name: 'Aegis Sandevistan Mk.X',
    installed: true,
    humanityLoss: 12,
    data: '+3 REF homebrew prototype',
    price: 5000,
    isHomebrew: true,
    homebrew: {
      version: 1,
      isHomebrew: true,
      visibility: 'campaign',
      cyberneticType: 'borgware',
      bodySystem: 'borgware',
      slotCategory: 'borgware',
      manufacturer: 'Kiroshi Blackworks',
      rarity: 'Iconic',
      slotsRequired: 1,
      compatibleSystems: ['borgware'],
      requiredCybernetics: [],
      requiredAttributes: [],
      humanityConfig: { amount: 12, mode: 'standard_formula' },
      armorConfig: { grantsArmor: false, sp: 0, coverage: 'none', armorType: 'None', stacking: 'non_stacking' },
      effects: [{ id: 'eff1', type: 'attribute_modifier', target: 'REF', value: 3, stackingRule: 'stack', enabled: true }],
    },
    effects: [{ id: 'eff1', type: 'attribute_modifier', target: 'REF', value: 3, stackingRule: 'stack', enabled: true }],
  });
  c.inventory.gear.push(
    { id: 'hb-other', item: 'Arasaka Bio-Keycard', category: 'other', type: 'Access Token', notes: 'Secret vault pass', qty: 1 },
    { id: 'hb-drug', item: 'Speedheal', category: 'consumables', type: 'Pharmaceutical', notes: 'Heals BODY+WILL', qty: 2 },
    { id: 'hb-veh', item: 'Aerozep Compact', category: 'vehicles', type: 'AV', notes: 'Nomad air transport', qty: 1 }
  );

  const res = foundrySvc.buildFoundryExportFromBundle(makeBundle({ name: 'TechWitch', characterData: c }));
  assertValidFoundrySchema(res.actorJson, 'CustomHomebrew');
  assert.equal(res.validationReport.unsupportedItemsCount, 1);
  assert.ok(res.actorJson.items.some((i) => i.type === 'drug' && i.name === 'Speedheal'));
  assert.ok(res.actorJson.items.some((i) => i.type === 'vehicle' && i.name === 'Aerozep Compact'));
  assert.ok(res.actorJson.system.information.notes.includes('Fixer Haggle'));
  assert.ok(res.actorJson.system.information.notes.includes('REF +3'));
  passed++;
  console.log('✓ Test 4 passed: Homebrew cyberware, drugs, vehicles, and unsupported fallback notes');
}

// 5. Multiclass progression + IP + Skill merging
{
  const c = makeCloneCharacter();
  c.profile.name = 'MultiRunner';
  c.profile.role = 'Solo';
  c.profile.roleAbility = 'Combat Awareness';
  c.profile.roleAbilityRank = 4;
  const prog = {
    characterId: 'multi-1',
    campaignId: '22222222-2222-4222-8222-222222222222',
    availableIp: 240,
    totalEarnedIp: 500,
    totalSpentIp: 260,
    updatedAt: '2026-12-22T00:00:00.000Z',
    roleRanks: {
      solo: { roleId: 'solo', roleName: 'Solo', abilityName: 'Combat Awareness', rank: 5, acquisitionOrder: 1, acquiredAt: '2026-01-01' },
      netrunner: { roleId: 'netrunner', roleName: 'Netrunner', abilityName: 'Interface', rank: 4, acquisitionOrder: 2, acquiredAt: '2026-06-01' },
    },
    skillRanks: {
      shoulder_arms: { id: 'shoulder_arms', name: 'Shoulder Arms', stat: 'REF', category: 'Ranged Weapon', level: 8, ipMultiplier: 1, progressionOrder: 1 },
      custom_ma: { id: 'custom_ma', name: 'Martial Arts (Taekwondo)', stat: 'DEX', category: 'Fighting', level: 6, isDoubleCost: true, ipMultiplier: 2, progressionOrder: 2, isCustom: true },
    },
  };

  const res = foundrySvc.buildFoundryExportFromBundle(makeBundle({ id: 'multi-1', name: 'MultiRunner', characterData: c, progression: prog }));
  assertValidFoundrySchema(res.actorJson, 'Multiclass');
  const roles = res.actorJson.items.filter((i) => i.type === 'role');
  assert.equal(roles.length, 2);
  assert.equal(roles.find((r) => r.name === 'Solo').system.rank, 5);
  assert.equal(roles.find((r) => r.name === 'Netrunner').system.rank, 4);
  assert.equal(res.actorJson.system.improvementPoints.value, 240);
  assert.ok(res.actorJson.system.roleInfo.activeNetRole.length === 16);
  assert.equal(res.actorJson.items.find((i) => i.name === 'Shoulder Arms').system.level, 8);
  assert.ok(res.actorJson.items.some((i) => i.name === 'Martial Arts (Taekwondo)' && i.system.skillType === 'martialArt'));
  passed++;
  console.log('✓ Test 5 passed: Multiclass progression, IP ledger, Netrunner ID, custom Martial Arts');
}

// 6. Incomplete optional info succeeds; missing required name blocks export
{
  const c = makeCloneCharacter();
  c.profile.name = 'Minimalist';
  c.profile.role = 'Fixer';
  const okRes = foundrySvc.buildFoundryExportFromBundle(makeBundle({ name: 'Minimalist', characterData: c }));
  assert.equal(okRes.canDownload, true);
  assert.equal(okRes.validationReport.overallStatus, 'missing_optional_information');

  const bad = makeCloneCharacter();
  bad.profile.name = '   ';
  const badRes = foundrySvc.buildFoundryExportFromBundle(makeBundle({ name: '   ', characterData: bad }));
  assert.equal(badRes.canDownload, false);
  assert.equal(badRes.validationReport.overallStatus, 'missing_required_information');
  passed++;
  console.log('✓ Test 6 passed: Optional gaps warn softly; missing required name blocks download');
}

// 7. Large inventory (120 items) + snapshot versioning & non-mutation check
{
  const c = makeCloneCharacter();
  c.profile.name = 'Hoarder';
  c.profile.role = 'Fixer';
  for (let i = 0; i < 120; i += 1) {
    c.inventory.gear.push({
      id: `bulk-${i}`,
      item: `Street Supply Crate #${i + 1}`,
      category: i % 3 === 0 ? 'clothing' : i % 5 === 0 ? 'tools' : 'gear',
      qty: (i % 4) + 1,
      price: 20,
      notes: 'Bulk stress test item',
    });
  }
  const bundle = makeBundle({ id: 'hoard-1', name: 'Hoarder', characterData: c });
  const beforeSnapshotStr = JSON.stringify(bundle);

  const snap1 = foundrySvc.buildFoundryExportFromBundle(bundle, { snapshotVersion: 1, exportedAt: '2026-12-22T10:00:00.000Z' });
  const snap2 = foundrySvc.buildFoundryExportFromBundle(bundle, { snapshotVersion: 2, exportedAt: '2026-12-22T11:00:00.000Z' });

  assertValidFoundrySchema(snap1.actorJson, 'LargeInventory');
  assert.equal(snap1.validationReport.inventoryItemsMappedCount, 120);
  assert.equal(snap1.metadata.snapshotVersion, 1);
  assert.equal(snap2.metadata.snapshotVersion, 2);
  assert.notEqual(snap1.metadata.snapshotId, snap2.metadata.snapshotId);
  assert.equal(JSON.stringify(bundle), beforeSnapshotStr, 'Export must never mutate input character');
  passed++;
  console.log('✓ Test 7 passed: 120-item large inventory, newer snapshots, zero source mutation');
}

fs.unlinkSync(tempOut);
fs.unlinkSync(rulesOut);
console.log(`\nALL ${passed} FOUNDRY V12 EXPORT TEST SUITES PASSED!`);
