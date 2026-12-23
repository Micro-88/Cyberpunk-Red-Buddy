# Reference Materials (`docs/reference/`)

Authoritative source assets and tabletop reference tables used to power and maintain **Cyberpunk RED Buddy**:

## `maps/`
- `night-city-2045-atlas-district-names.jpg` — R. Talsorian Games *Night City 2045 Atlas (District Names)* used by `pnpm run seed:night-city-map` (`scripts/seedNightCity2045Map.mjs`).
- `night-city-2077-map.png` — Night City 2077 source map used for the Edgerunners Mission Kit edition (`scripts/seedNightCity2077Map.mjs`).

## `tables/`
- `Cyberpunk-Red-Hustles-Chart.xlsx` — Source Hustle payout workbook read by `pnpm run sync:hustle-chart` (`scripts/syncHustleChartFromExcel.mjs`) to generate `frontend/data/hustleChartData.ts`.
- `cyberpunk_red_marketplace_tables.xlsx` — Reference tables for marketplace categories, price tiers, and availability logic.

## `rules/`
- `RTG-CPR-DLC-NightMarketIndexv1.1.pdf` — Night Market Index item & pricing reference used for marketplace catalog seeding (`scripts` / `marketplace_24h`).
- `Cyberpunk-Red-Street-Economy-Rulebook.pdf` — Street Economy & 24 Hour Market rules reference.
- `RTG-CPR-CharacterSheet-Fillable.pdf` — Official fillable character sheet layout reference.
