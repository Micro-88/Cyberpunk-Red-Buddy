# Foundry VTT v12 Manual Character Export Guide

Cyberpunk RED Buddy supports **manual, one-way character export** from Supabase into **Foundry VTT v12** running the **Cyberpunk RED Core (`cyberpunk-red-core`)** game system.

> **Synchronization Model:**  
> - **Supabase stays the source of truth.** Exporting never modifies your character in Cyberpunk RED Buddy.  
> - **Foundry VTT is an independent copy.** Changes made inside Foundry VTT never modify Supabase, and website edits never overwrite your Foundry world automatically.

---

## 1. How to Export a Character

You can export from two places:

1. **Character Overview (`Character Overview` → `⬇ FOUNDRY VTT EXPORT`)**
   - Works for any saved character (both new and existing).
   - Always fetches the latest saved character record, progression IP/skills/roles, Trauma Team subscription, and health/critical injury status directly from Supabase before building the export.
2. **Character Creator (`Character Creator` header → `⬇ FOUNDRY VTT EXPORT`)**
   - Remains disabled (`SAVE FIRST`) until the character has been successfully saved to Supabase.
   - If you edit fields after saving, the export modal warns you that it exports the last saved Supabase version.

## 2. Reviewing Validation & Downloading the JSON

Clicking **⬇ FOUNDRY VTT EXPORT** opens the **Foundry VTT Character Export** preview modal showing:
- Target **Foundry VTT v12** & system **`cyberpunk-red-core`**
- Compatibility status (`Successfully Mapped`, `Missing Optional Information`, `Item Conversion Warning`, `Unsupported Information Preserved`, or blocking `Missing Required Information`)
- Mapped counts for **Attributes (10)**, **Skills** (including all Foundry Core skills + sub-skills), **Roles** (including multiclass roles), **Cyberware**, **Weapons**, **Armor**, **Inventory**, and any **Unsupported Items**
- Snapshot tracking (`Snapshot v1`, timestamp, and notice if you previously downloaded an older snapshot)

Click **⬇ DOWNLOAD JSON** to save `fvtt-cpr-<character-name>-v<snapshot>.json`.

---

## 3. How to Import Into Foundry VTT v12 (First Time)

No extra Foundry module is required for importing a new character:

1. Open your **Foundry VTT v12** world running **Cyberpunk RED - CORE (`cyberpunk-red-core`)**.
2. Go to the **Actors Directory** sidebar (right pane) and click **Create Actor**.
3. Give it a temporary name, set **Type** to **`Character`**, and create it.
4. Right-click that newly created Actor in the sidebar and choose **Import Data**.
5. Select your downloaded `fvtt-cpr-*.json` file.
6. Open the character sheet — stats, skills, role abilities, HP, Humanity, Eurobucks, lifepath, weapons, attachments, armor, and nested cyberware load automatically.

---

## 4. How to Update an Existing Foundry Character With a Newer Snapshot

Because native Foundry `Import Data` replaces a sheet wholesale and creating a second blank Actor creates duplicates, use one of these two workflows:

### Option A — Native Foundry Replace (No Module Needed)
1. **Right-click the existing Character Actor** in Foundry's Actors Directory (do **not** create a new Actor).
2. Click **Import Data** and pick your newer `fvtt-cpr-*-v2.json` file.
3. Note: native `Import Data` overwrites any Foundry-only custom items/effects you added directly inside Foundry.

### Option B — Optional Companion Module (`cyberpunk-red-buddy-importer`)
This repository includes a lightweight, offline Foundry v12 module at [`foundry-module/cyberpunk-red-buddy-importer/`](../foundry-module/cyberpunk-red-buddy-importer/):
1. Copy `foundry-module/cyberpunk-red-buddy-importer` into your Foundry `Data/modules/` folder and enable **Cyberpunk RED Buddy — Safe JSON Importer** in Manage Modules.
2. Click **Buddy Import** in the Actors Directory header and pick your exported JSON file.
3. If an Actor with the matching `flags["cyberpunk-red-buddy"].sourceCharacterId` already exists, the module displays a confirmation dialog comparing the current vs incoming Snapshot version and lets you keep your existing Foundry portrait/token and Active Effects while preventing accidental duplicate Actors.

---

## 5. How Unsupported Items & Custom Mechanics Are Handled

- **Core Skills & Cyberware Containers:** Because Foundry skips auto-generating core items during JSON import, exports include all Foundry core skills and the 3 core cyberware slot containers (`Internal`, `External`, `Fashionware`) pre-linked to your installed chrome.
- **Weapon Attachments & Mods:** Exported as `itemUpgrade` documents and wired into each weapon's `installedItems.list`.
- **Cyberware Attribute / Armor Modifiers & Homebrew:** Exported as Foundry `cyberware` items, with custom Cyberpunk RED Buddy attribute bonuses, subdermal armor stacking notes, Trauma Team plans, Fixer Haggle upgrades, and Healing telemetry preserved in **Biography / Notes** so nothing is discarded.
- **Custom / `Other` Category Items:** Converted cleanly to Foundry `gear` items preserving quantity, value, and descriptions, and listed explicitly in the pre-download Validation Report.

## 6. Known Limitations

- **Foundry System Migration:** Exports target **`cyberpunk-red-core` v12 (`v12-last` / `0.92.x`)**. Newer Foundry v13+ or v14 system releases may migrate or adjust fields on import.
- **Foundry Compendium Active Effects:** Homebrew/marketplace cyberware mechanics exported from Cyberpunk RED Buddy preserve their effects summary in HTML notes rather than synthesizing Foundry Active Effect documents automatically (to avoid invalid effect key errors).
- **Large Inline Portraits:** Base64 portrait images over `250 KB` fall back to Foundry's default portrait icon (`icons/svg/mystery-man.svg`) with a validation warning so JSON files stay lightweight and portable.
