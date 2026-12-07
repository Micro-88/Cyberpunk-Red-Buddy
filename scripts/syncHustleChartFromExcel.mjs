/**
 * Reads "Design Inspire/Exel files for tables/Cyberpunk Red Hustles Chart.xlsx"
 * and generates structured data at frontend/data/hustleChartData.ts without
 * altering role spellings, descriptions, or EB payout values.
 *
 * Usage: node scripts/syncHustleChartFromExcel.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const excelPath = path.join(
  projectRoot,
  'Design Inspire',
  'Exel files for tables',
  'Cyberpunk Red Hustles Chart.xlsx'
);
const outputTsPath = path.join(projectRoot, 'frontend', 'data', 'hustleChartData.ts');

if (!fs.existsSync(excelPath)) {
  console.error(`Missing Excel source workbook: ${excelPath}`);
  process.exit(1);
}

const tmpZip = path.join(process.env.TEMP || projectRoot, 'cpr_hustles_sync.zip');
const tmpDir = path.join(process.env.TEMP || projectRoot, 'cpr_hustles_sync');

fs.copyFileSync(excelPath, tmpZip);
if (fs.existsSync(tmpDir)) {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
execFileSync(
  'powershell.exe',
  [
    '-NoProfile',
    '-Command',
    `$ProgressPreference='SilentlyContinue'; Expand-Archive -Path '${tmpZip.replace(/'/g, "''")}' -DestinationPath '${tmpDir.replace(/'/g, "''")}' -Force`,
  ],
  { stdio: 'inherit' }
);

const decodeXml = (str) =>
  str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

const ssPath = path.join(tmpDir, 'xl', 'sharedStrings.xml');
const s1Path = path.join(tmpDir, 'xl', 'worksheets', 'sheet1.xml');

const ssXml = fs.existsSync(ssPath) ? fs.readFileSync(ssPath, 'utf8') : '';
const sharedStrings = [...ssXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
  decodeXml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join(''))
);

const sheetXml = fs.readFileSync(s1Path, 'utf8');
const rows = [...sheetXml.matchAll(/<row[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)];

const parsedRows = [];
for (const r of rows) {
  const rowMap = {};
  for (const c of r[2].matchAll(/<c r="([A-Z]+)\d+"([^>]*)>([\s\S]*?)<\/c>/g)) {
    const col = c[1];
    const attrs = c[2];
    const body = c[3];
    const isShared = /t="s"/.test(attrs);
    const isInline = /t="inlineStr"/.test(attrs);
    const vMatch = body.match(/<v>([\s\S]*?)<\/v>/);
    const tMatch = body.match(/<t[^>]*>([\s\S]*?)<\/t>/);
    const rawVal = isInline && tMatch
      ? decodeXml(tMatch[1])
      : isShared && vMatch
      ? sharedStrings[Number(vMatch[1])]
      : vMatch
      ? vMatch[1]
      : '';
    rowMap[col] = rawVal;
  }
  if (Object.keys(rowMap).length > 0) {
    parsedRows.push({ rowNumber: Number(r[1]), cols: rowMap });
  }
}

// Role key normalization strictly maps workbook role header -> canonical character role key,
// while preserving workbookLabel verbatim (e.g. "ROKERBOY").
const ROLE_KEY_BY_WORKBOOK = {
  ROKERBOY: 'rockerboy',
  ROCKERBOY: 'rockerboy',
  SOLO: 'solo',
  NETRUNNER: 'netrunner',
  TECH: 'tech',
  MEDTECH: 'medtech',
  MEDIA: 'media',
  LAWMAN: 'lawman',
  EXEC: 'exec',
  FIXER: 'fixer',
  NOMAD: 'nomad',
};

const tables = [];
let currentTable = null;

for (const row of parsedRows) {
  const colA = String(row.cols.A ?? '').trim();
  const colB = String(row.cols.B ?? '');
  if (!colA) continue;

  const upperA = colA.toUpperCase();
  if (ROLE_KEY_BY_WORKBOOK[upperA]) {
    if (currentTable) {
      tables.push(currentTable);
    }
    currentTable = {
      roleKey: ROLE_KEY_BY_WORKBOOK[upperA],
      workbookLabel: colA,
      diceFormula: '1d6',
      outcomes: [],
    };
    continue;
  }

  const rollNumber = Math.round(Number(colA));
  if (currentTable && Number.isFinite(rollNumber) && rollNumber >= 1 && rollNumber <= 6) {
    currentTable.outcomes.push({
      roll: rollNumber,
      description: colB,
      rank1To4: Math.round(Number(row.cols.C ?? 0)),
      rank5To7: Math.round(Number(row.cols.D ?? 0)),
      rank8To10: Math.round(Number(row.cols.E ?? 0)),
    });
  }
}
if (currentTable) {
  tables.push(currentTable);
}

if (tables.length !== 10 || tables.some((t) => t.outcomes.length !== 6)) {
  console.error('Unexpected workbook structure:', JSON.stringify(tables, null, 2));
  process.exit(1);
}

const tsContent = `// AUTO-GENERATED from Design Inspire/Exel files for tables/Cyberpunk Red Hustles Chart.xlsx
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
${tables
  .map(
    (t) => `  ${t.roleKey}: {
    roleKey: ${JSON.stringify(t.roleKey)},
    workbookLabel: ${JSON.stringify(t.workbookLabel)},
    dice: { sides: 6, count: 1, formula: '1d6' },
    outcomes: [
${t.outcomes
  .map(
    (o) =>
      `      { roll: ${o.roll}, description: ${JSON.stringify(o.description)}, rank1To4: ${o.rank1To4}, rank5To7: ${o.rank5To7}, rank8To10: ${o.rank8To10} },`
  )
  .join('\n')}
    ],
  },`
  )
  .join('\n')}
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
`;

fs.mkdirSync(path.dirname(outputTsPath), { recursive: true });
fs.writeFileSync(outputTsPath, tsContent, 'utf8');
console.log(`Generated ${outputTsPath} with ${tables.length} role tables (${tables.reduce((n, t) => n + t.outcomes.length, 0)} outcomes).`);

if (process.argv.includes('--sql')) {
  const esc = (s) => `'${String(s).replace(/'/g, "''")}'`;
  console.log('\n--- SQL SEED VALUES ---');
  for (const t of tables) {
    for (const o of t.outcomes) {
      console.log(
        `  (${esc(t.roleKey)}, ${esc(t.workbookLabel)}, ${o.roll}, ${esc(o.description)}, ${o.rank1To4}, ${o.rank5To7}, ${o.rank8To10}),`
      );
    }
  }
}
