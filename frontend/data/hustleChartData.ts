// AUTO-GENERATED from Design Inspire/Exel files for tables/Cyberpunk Red Hustles Chart.xlsx
// Run: node scripts/syncHustleChartFromExcel.mjs
// Do NOT rewrite descriptions or spellings; workbook content is authoritative.

export type HustleRoleKey =
  | 'rockerboy'
  | 'solo'
  | 'netrunner'
  | 'tech'
  | 'medtech'
  | 'media'
  | 'lawman'
  | 'exec'
  | 'fixer'
  | 'nomad';

export interface HustleOutcomeRow {
  roll: number;
  description: string;
  rank1To4: number;
  rank5To7: number;
  rank8To10: number;
}

export interface HustleDiceConfig {
  sides: number;
  count: number;
  formula: string;
}

export interface HustleRoleTable {
  roleKey: HustleRoleKey;
  workbookLabel: string;
  dice: HustleDiceConfig;
  outcomes: HustleOutcomeRow[];
}

export const HUSTLE_WORKBOOK_SOURCE =
  'Design Inspire/Exel files for tables/Cyberpunk Red Hustles Chart.xlsx';

export const HUSTLE_ROLE_TABLES: Record<HustleRoleKey, HustleRoleTable> = {
  rockerboy: {
    roleKey: "rockerboy",
    workbookLabel: "ROKERBOY",
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
      { roll: 1, description: "Played a small gig.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 2, description: "No gig or jobs this week.", rank1To4: 0, rank5To7: 100, rank8To10: 300 },
      { roll: 3, description: "Played a gig for a rich Corporate or Local Personality.", rank1To4: 300, rank5To7: 500, rank8To10: 800 },
      { roll: 4, description: "Got some royalties from your most reacent data pool download.", rank1To4: 300, rank5To7: 500, rank8To10: 800 },
      { roll: 5, description: "Openning act for a Big-Name group.", rank1To4: 300, rank5To7: 500, rank8To10: 800 },
      { roll: 6, description: "Personal Apperance netted you a large fee.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
    ],
  },
  solo: {
    roleKey: "solo",
    workbookLabel: "SOLO",
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
      { roll: 1, description: "Bodyguard work, low-end client.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 2, description: "Bodyguard work, high-end client.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 3, description: "Difficult hit or extraction.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 4, description: "Hired out as muscle to a Fixer, Corp, or Gang.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 5, description: "Attracted undue attention, had to lay low.", rank1To4: 0, rank5To7: 100, rank8To10: 300 },
      { roll: 6, description: "Basic enforcer or hitman work for a local Corp.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
    ],
  },
  netrunner: {
    roleKey: "netrunner",
    workbookLabel: "NETRUNNER",
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
      { roll: 1, description: "Cracked a small system and sold the data.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 2, description: "Cracked a major Corporate system and sold the data.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 3, description: "You got sidetracked and didn't hack anything this week.", rank1To4: 0, rank5To7: 100, rank8To10: 300 },
      { roll: 4, description: "Found a valuable data cache in an abandoned system and sold it.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 5, description: "Brought down a major system with ransomware.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 6, description: "Sabotaged or otherwise disabled a major system for a faceless client.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
    ],
  },
  tech: {
    roleKey: "tech",
    workbookLabel: "TECH",
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
      { roll: 1, description: "No jobs this week", rank1To4: 0, rank5To7: 100, rank8To10: 300 },
      { roll: 2, description: "Rebuilt some tech you scavenged in the Combat Zone.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 3, description: "Helped a client break into some place or installed security systems for a client.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 4, description: "Did some modifications or repairs to some cybertech.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 5, description: "Did some modifications or repairs to some weapons.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 6, description: "Sabotaged or otherwise disabled something for a client.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
    ],
  },
  medtech: {
    roleKey: "medtech",
    workbookLabel: "MEDTECH",
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
      { roll: 1, description: "Patched up someone after a firefight.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 2, description: "Sold cyberware from a \"failed\" medical case.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 3, description: "Helped Trauma Team on some backup work when they were overloaded.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 4, description: "Did some minor \"free clinic\" work for locals. You can't eat goodwill though.", rank1To4: 0, rank5To7: 100, rank8To10: 300 },
      { roll: 5, description: "Did a major medical procedure for a very well-heeled client.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 6, description: "Designed and delivered medicines or street drugs to a client.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
    ],
  },
  media: {
    roleKey: "media",
    workbookLabel: "MEDIA",
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
      { roll: 1, description: "Wrote an expose that covered a major topic, made a big sale.", rank1To4: 300, rank5To7: 500, rank8To10: 800 },
      { roll: 2, description: "Wrote a popular \"puff piece\" that got you some notice and same cash.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 3, description: "Did some baring ad writing to pay the bills.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 4, description: "Exposed a big story that got you a few enemies and some cash.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 5, description: "No good stories or leads this week.", rank1To4: 0, rank5To7: 100, rank8To10: 300 },
      { roll: 6, description: "Wrote an expose that blew the lid off a major topic.", rank1To4: 300, rank5To7: 500, rank8To10: 800 },
    ],
  },
  lawman: {
    roleKey: "lawman",
    workbookLabel: "LAWMAN",
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
      { roll: 1, description: "Made a few minor busts, business as usual.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 2, description: "Got a reward from a grateful citizen. Or was it a bribe?", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 3, description: "Bust went bad, and it came out of your salary.", rank1To4: 0, rank5To7: 100, rank8To10: 300 },
      { roll: 4, description: "Nothing much happened this week. Collected a paycheck and that was it.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 5, description: "Pulled off a major drug or smuggling bust and gained a bonus from the boss.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 6, description: "Took down a big gang and got some of a \"civil seizure\" bonus.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
    ],
  },
  exec: {
    roleKey: "exec",
    workbookLabel: "EXEC",
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
      { roll: 1, description: "Landed a moderate success on a project, earned a reward bonus.", rank1To4: 300, rank5To7: 500, rank8To10: 800 },
      { roll: 2, description: "Nothing much happened, and Corporate was unimpressed. Lost a bonus.", rank1To4: 0, rank5To7: 100, rank8To10: 300 },
      { roll: 3, description: "Collected a paycheck and that was it", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 4, description: "Got some dirt on a rival and used it to score a bonus.", rank1To4: 300, rank5To7: 500, rank8To10: 800 },
      { roll: 5, description: "Pulled off a major project success and gained a bonus from the Head Office.", rank1To4: 300, rank5To7: 500, rank8To10: 800 },
      { roll: 6, description: "Took out a legitimate target that was threatening a job and took their funding.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
    ],
  },
  fixer: {
    roleKey: "fixer",
    workbookLabel: "FIXER",
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
      { roll: 1, description: "Got a Media some information for a good bribe.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 2, description: "Got a Rocker a good Gig for your 12% fee.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 3, description: "Helped a client locate a desirable item they needed and got a cut.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 4, description: "Deal went south; you're keeping your head down till it blows over.", rank1To4: 0, rank5To7: 100, rank8To10: 300 },
      { roll: 5, description: "Got a Solo or Netrunner a profitable \"job\" and took your agency fee.", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 6, description: "Brought in a rare, illegal, or very hard to get item for a client.", rank1To4: 300, rank5To7: 500, rank8To10: 800 },
    ],
  },
  nomad: {
    roleKey: "nomad",
    workbookLabel: "NOMAD",
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
      { roll: 1, description: "Made a legit shipment.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 2, description: "Protected a shipment.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 3, description: "Smuggled some contraband.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 4, description: "Smuggled a huge shipment", rank1To4: 200, rank5To7: 300, rank8To10: 600 },
      { roll: 5, description: "Delivered a client safely to a destination.", rank1To4: 100, rank5To7: 200, rank8To10: 500 },
      { roll: 6, description: "Couldn't find work this week legit or otherwise", rank1To4: 0, rank5To7: 100, rank8To10: 300 },
    ],
  },
};

export function normalizeHustleRoleKey(roleName?: string | null): HustleRoleKey | null {
  const norm = (roleName || '').trim().toLowerCase();
  if (norm === 'rokerboy' || norm === 'rockerboy') return 'rockerboy';
  if (norm === 'solo') return 'solo';
  if (norm === 'netrunner') return 'netrunner';
  if (norm === 'tech' || norm === 'techie') return 'tech';
  if (norm === 'medtech' || norm === 'medtechie') return 'medtech';
  if (norm === 'media') return 'media';
  if (norm === 'lawman') return 'lawman';
  if (norm === 'exec') return 'exec';
  if (norm === 'fixer') return 'fixer';
  if (norm === 'nomad') return 'nomad';
  return null;
}

export function getHustleRankBand(roleRank: number): '1-4' | '5-7' | '8-10' {
  const clamped = Math.max(1, Math.min(10, Math.floor(Number(roleRank) || 1)));
  if (clamped <= 4) return '1-4';
  if (clamped <= 7) return '5-7';
  return '8-10';
}

export function lookupHustleOutcome(
  roleName: string,
  roleRank: number,
  roll: number
): {
  table: HustleRoleTable;
  outcome: HustleOutcomeRow;
  rankBand: '1-4' | '5-7' | '8-10';
  payoutEb: number;
} | null {
  const roleKey = normalizeHustleRoleKey(roleName);
  if (!roleKey) return null;
  const table = HUSTLE_ROLE_TABLES[roleKey];
  const outcome = table.outcomes.find((o) => o.roll === roll);
  if (!outcome) return null;
  const rankBand = getHustleRankBand(roleRank);
  const payoutEb =
    rankBand === '1-4'
      ? outcome.rank1To4
      : rankBand === '5-7'
      ? outcome.rank5To7
      : outcome.rank8To10;
  return { table, outcome, rankBand, payoutEb };
}
