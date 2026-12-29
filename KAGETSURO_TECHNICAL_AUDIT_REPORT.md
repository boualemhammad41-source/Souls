# Kagetsuro (`طريق الظلام`) — Complete Technical Audit & Deep Bug Detection Report

> **Audit Mode:** Strictly **read-only inspection**. Zero project files were modified, created, deleted, or refactored.  
> **Ground Truth:** Actual codebase in workspace + approved Arabic protocol documents in `/public/assets/aistudio/01..10*.md`.  
> **Note on Runtime Verification:** No live browser, WebGL profiler, audio output device, or physical Android/emulator runtime was available in this environment. All findings are strictly code-verified; live gameplay/visual/audio/Android runtime items are explicitly listed in **Section O**.

---

## A. Executive Summary

- **Build & Static Health:** The project compiles and passes all automated checks cleanly (`compile_applet`, `lint_applet`, `tsc --noEmit --strict`, and `191/191` unit tests across `36` suites with `0` failures and `0` skips).
- **Overall Technical State:** The architecture is impressively ambitious—featuring 10 Main Bosses with dedicated `*AI.ts` modules, 30 Mini-Bosses (20 base + 10 post-boss), 11 prosthetic tools, 3 ninjutsu arts, Combat Arts, adaptive boss AI, status effects, save slots, and Capacitor Android packaging—but **automated tests mask several real gameplay, state-transition, input, AI, and bundle-hygiene bugs** inside the `14,768`-line monolith `src/game/engine.ts`.
- **Headline Risks:**
  1. **Direct `u.hp -= ...` mutations bypass `dmg()` and phase-transition checks** on all 10 Main Bosses' special-windup armor, Kurogane's Iron Fortress, shielded enemies, and Sabimaru piercing damage.
  2. **Broken repeated Sweep Jump Counters** (`me.lastSweepAtk` is never reset).
  3. **Wall-clock `setTimeout` (`later()`) fires gameplay events while paused/reset**, including Suigetsu's blink strike attack start and delayed projectile spawns.
  4. **Boss AI & Combat Defects:** Single-retry perilous cooldown + `lastComboId` overwrite across bosses, strict anti-repeat missing for 4 of 10 bosses, recovery cooldown truncation clipping Kurogane's values, Divine Abduction reflecting Kurogane's pistol bullets for `42` posture damage, Firecrackers bypassing `onBossInterrupt`/defensive state cleanup, Shogun Kage firing sky bolts without a Phase 2+ gate, and `getEnemyAttackStatus` overriding custom `perilKind === 4` lightning status amounts.
  5. **Asset & Packaging Bloat:** `2.9 MB` of internal design documents (including a `2.28 MB` PDF) live inside `/public/assets/aistudio/` and are bundled into `dist/` and Android APKs; 4 unused runtime dependencies remain in `package.json`.

---

## B. Project Structure & Technical Health

### Codebase Composition
- **`src/game/` (43 TypeScript modules):** Dominated by `src/game/engine.ts` (`14,768` lines / `608 KB`), which couples WebGL scene orchestration, player/enemy physics, input, audio, HUD updates, all 10 boss runtime loops, prosthetics, and world progression.
- **Dedicated Boss AI Modules (10):** `takeshiAI.ts` (`874`), `goroAI.ts` (`857`), `kuroganeAI.ts` (`1,209`), `suigetsuAI.ts` (`814`), `kaienAI.ts` (`632`), `shinobuAI.ts` (`796`), `homuraAI.ts` (`769`), `hayateAI.ts` (`783`), `oboroAI.ts` (`886`), `kageAI.ts` (`859`).
- **Mini-Bosses:** `src/game/miniBosses.ts` (`1,875` lines, 20 base mini-bosses + `buildMiniBossModel`) and `src/game/postBossEncounters.ts` (`1,029` lines, 10 post-boss mini-bosses).
- **UI & Styling:** `src/App.tsx` (`1,176` lines), `src/index.css` (`66.7 KB`), plus imperative HTML-template modules (`dojoUI.ts`, `uiModals.ts`, `upgradePanels.ts`, `mapAndNpcs.ts`).
- **Documentation & Assets in `/public/assets/aistudio/` (`14` files, `~2.9 MB`):**
  - 10 Markdown boss protocol files (`01`–`10`, `28–33 KB` each, `~299 KB` total).
  - `Kurogane_Boss_Design_Arabic_a3722615.pdf` (**`2,283.9 KB`**).
  - `Gmail_-_________30287631.pdf` (`148.1 KB`).
  - `Goro_Design_Document_Arabic_VERBATIM_4b4c2877.pdf` (`119.1 KB`).
  - `_____________1__6b82efcf.html` (`97.7 KB`).
  - All `14` files are copied verbatim into production `dist/` and Capacitor Android builds.

### Structural & Config Findings
- **Unused dependencies in `package.json`:** Zero imports found in `src/` or `tests/` for `@google/genai`, `express`, `dotenv`, or `lucide-react`. `.env.example` declares `GEMINI_API_KEY` and `APP_URL`, and `metadata.json` declares `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`, but no `server.ts` exists.
- **TypeScript config gap:** `package.json` specifies TypeScript `7.0.2`, while `tsconfig.json` omits `"strict": true` (though running `npx tsc --noEmit --strict` currently passes with exit code `0`).
- **Dead code:**
  - `src/game/bossCombatAI.ts:696-1003` (`buildMainBossCombos`): ~307 lines of unused legacy combo builder (all 10 Main Bosses now use bespoke `*AI.ts` modules at `1129-1149`).
  - `src/game/statusEffects.ts:270-277`: `case 'boss':` in `getEnemyAttackStatus` is unreachable because `'boss'` is in `MAIN_BOSS_MAP` and returns at lines `237-244`.
  - `src/game/statusEffects.ts:209`: redundant ternary `s.buildup = kind === 'terror' ? 0 : 0;`.
  - `src/App.tsx:234-240`: duplicate `if`/`else` branches execute identical code (`setPendingStartAfterMount('intro'); setSessionKey((k) => k + 1);`).
- **Outdated docs & metadata mismatch:**
  - `README.md:3,41` still reports **"20 Mini-Boss"**, omitting the 10 post-boss mini-bosses.
  - `capacitor.config.json` sets `"appName": "Kagetsuro"`, while `metadata.json`, `index.html`, and CI workflow use `"طريق الظلام"`.
- **Imperative `innerHTML` usage (`38` occurrences):** `dojoUI.ts` (`13`), `engine.ts` (`11`, incl. `panel()` at `3648`), `uiModals.ts` (`9`), `upgradePanels.ts` (`5`). Currently fed by internal strings, but no HTML escaping helper is enforced if user-controlled or dynamic strings are ever interpolated.

---

## C. Critical Bugs (P0 — Confirmed Gameplay / Logic Defects)

| # | Bug | Location | Impact |
|---|---|---|---|
| **C1** | **Direct `u.hp -= ...` bypasses `dmg()` and phase transitions** | `src/game/engine.ts:6742` (Kurogane Iron Fortress), `6776` (Takeshi special), `6805` (Goro special), `6835` (Kurogane special), `6864` (Suigetsu special), `6893` (Kaien special), `6922` (Shinobu special), `6951` (Homura special), `6980` (Hayate special), `7009` (Oboro special), `7038` (Kage special), `7062` (shield frontal block), `10922` (Sabimaru Improved/Lapis piercing) | Reducing HP below `phase2HpPct`/`phase3HpPct` via light frontal hits during special windup, Iron Fortress, shields, or Sabimaru piercing **skips or delays phase transitions** until the next normal `dmg()` call (or bypasses them on a posture break). |
| **C2** | **`me.lastSweepAtk` is never reset** | `src/game/engine.ts:1053, 6467-6468, 8792-8793` | Boss combos reuse the same `MoveKey` object references. Jumping over a specific sweep `MoveKey` a **second time** fails `me.lastSweepAtk !== k`, denying `sweepReady` kick counter and posture damage until a different sweep `MoveKey` is jumped. |
| **C3** | **Wall-clock `setTimeout` (`later()`) drives gameplay while paused/reset** | `src/game/engine.ts:592-600, 3837-3884, 8497-8503, 8526-8532, 9703, 9749-9755, 9779, 9944, 10834` | `paused || externalPause` stops `loop()` (`13835`), yet `later()` still fires: **Suigetsu `sp_blink_strike` attack start (`9749-9755`)** can start attacks during pause or after reset/deathblow; Oboro/Suigetsu P3 delayed orbs can still spawn; boss win modal (`3837`) can trigger while paused and hijack `externalPause`. |
| **C4** | **Divine Abduction reflects Kurogane's `pistol` bullets for massive posture damage** | `src/game/engine.ts:10759-10765`, `src/game/specialHazards.ts:467-474` | Unlike Perfect Deflect (`specialHazards.ts:489-491, 521-527`), which correctly dissipates `'pistol'` without raising Kurogane's posture, Divine Abduction marks *any* `foeShot` (including `'pistol'`) as `reflected = true`, dealing `s.dmg * 2.2` HP and **`42` posture damage** to Kurogane. |

---

## D. Major & Minor Bugs (P1–P3)

### Major Bugs (P1)
1. **Perilous cooldown single-retry bug & `lastComboId` overwrite across bosses** (`src/game/engine.ts:9423, 9537, 9664, 9766, 9839, 9954, 10016, 10070, 10146, 10230`): When `(u.<boss>PerilCd || 0) > 0 && chosen.firstMove.peril`, the code writes the *rejected* combo ID to `u.bossAI.lastComboId` and retries `chooseBossCombo` **only once**. Consequences:
   - Second roll can still select another combo whose opener is perilous.
   - Combos with `peril` at step `2+` bypass the check entirely.
   - Overwriting `lastComboId` erases the *actual* previous combo from anti-repeat history, enabling back-to-back repeats.
   - Same single-retry `lastComboId` overwrite hits Kurogane `fivefold`/`wavePistolBlocked` (`9664`), Takeshi `crimson_tempest` (`9423`), and Goro `wrath` (`9537`).
2. **Firecrackers bypass `onBossInterrupt` & leave boss defensive states active** (`src/game/engine.ts:10680-10684`): Directly clears `u.a`, `u.aimKind`, `u.queue`, `u.guards` without clearing `u.bossAI.activeComboId`, `u.kuroganeIronFortress`, or `u.goroKanaboEmbedT`. Also, once-per-phase firecracker adaptation (`10639-10656`) is enforced **only on `TAKESHI_ID` and `KAGE_ID`**.
3. **Legacy `rangedKind` still runs alongside bespoke AI for Bosses 4–10 (incl. Phase 1 Kage sky bolts!)** (`src/game/engine.ts:9256-9275`, `src/game/mainBosses.ts:444, 539, 633, 728, 823, 920, 1014`): `TAKESHI_ID` and `KUROGANE_ID` are excluded, but Bosses 4–10 can trigger `mbTac.rangedKind` independently of their bespoke AI special cooldowns. Most critically, **Shogun Kage (`boss`) has `rangedKind: 'bolt'` with NO phase gate**, allowing sky bolts in **Phase 1** (Iaido phase).
4. **Reflected projectile hitbox checks enemy feet instead of torso height** (`src/game/specialHazards.ts:468`): `f.position.distanceTo(s.m.position) < 1.2 * f.scale.y` compares enemy ground `y` (`f.position`) against chest-height shots (`y + 1.1..1.2`). On normal-scale (`1.0`) enemies, the vertical offset alone consumes almost the entire hit radius, causing reflected projectiles to miss or inconsistently register.
5. **Goro `phaseTransition` interrupt leak** (`src/game/engine.ts:8376, 8391`): Clearing `u.phaseTransition = undefined` on `u.shock > 0` or `u.st !== 'chase'` does **not** reset `u.b.rotation.x = 0` or `fp.y = u.homeY`.
6. **`computeBossRecoveryCooldown` silently clips Kurogane's recovery scaling** (`src/game/bossCombatAI.ts:1831-1834`): Hard-clamps `recoveryMul` to `[0.65, 1.55]` and total cooldown to `[0.28, 1.75]`, truncating Kurogane's `sp_fivefold_suppression` (`1.72`), `sp_heavens_furnace` (`1.62`), and `computeKuroganeRecoveryScale` (max `2.05`).
7. **`getEnemyAttackStatus` overrides boss-specific `perilKind === 4` lightning values** (`src/game/statusEffects.ts:235-244`): Line `235` unconditionally returns `{ kind: 'lightning', amount: 85 }` before checking `MAIN_BOSS_MAP[enemyType]?.atkStatus` or `MINI_BOSS_MAP[enemyType]?.atkStatus` (silently overriding e.g. Shogun Kage's `90` and other custom lightning values).

### Minor Bugs (P2–P3)
- **Strict `lastComboId` exclusion missing for 4 of 10 Main Bosses** (`src/game/bossCombatAI.ts:1604`): Strictly excluded for Takeshi, Goro, Kurogane, Hayate, Oboro, Kage; only soft `0.22×` penalized for **Suigetsu, Kaien, Shinobu, Homura**.
- **`compute*RecoveryScale`, `bossCaution`, & high-posture combo truncation** only cover Takeshi, Goro, and Kurogane (`engine.ts:8989-8996`, `bossCombatAI.ts:1435-1440, 1728-1734`).
- **`forcedComboId` does not validate `combo.phases.includes(st.phase)`** (`src/game/bossCombatAI.ts:1608-1613`).
- **`TOTAL_MAIN_BOSSES` misnomer & incomplete flag check in `saveSlots.ts`** (`src/game/saveSlots.ts:12-26, 211-213`): Combines legacy mini-boss IDs, all 30 mini-bosses, and all 10 main bosses (`47` entries) under the variable name `TOTAL_MAIN_BOSSES`, and `summarizeSave` checks `sv.claimed`/`sv.boss`/`sv.oni` without checking `sv.defeatedMainBosses` or `sv.defeatedPostBosses`.
- **Touch button `up()` double-fires on release** (`src/game/engine.ts:11600-11623`): Both `onpointerup` and `onlostpointercapture` call `release`; the first clears `activePid = null`, bypassing the guard in the second.
- **Uncaught `cvs.setPointerCapture(e.pointerId)`** (`src/game/engine.ts:11627`).
- **Input/Modal guards missing:** Mouse wheel zooms while paused/in modals/on title (`engine.ts:11895`); modal hotkeys (`KeyB/U/P/M/I/O/Y/F2`) bypass `me.dead` & `paused` (`engine.ts:11909-11941`).
- **Keyboard tool hotkeys only reach slots `0..4`** (`src/game/engine.ts:12005-12011`): Only `Digit1..Digit5` are mapped, leaving prosthetic slots `5..10` (`umbrella`, `raven`, `abduction`, `whistle`, `sabimaru`, `spear`) without direct number-key access.
- **`AudioContext` never calls `.resume()` on `'suspended'`** (`src/game/engine.ts:12031-12039`), and `visibilitychange` (`12028-12030`) only clears touch input without pausing, saving, or suspending audio.
- **`applySettings` unconditionally sets `manual = true`** (`src/game/engine.ts:14753-14758`), permanently disabling auto-FPS quality even when only audio/UI settings are changed.
- **Legacy hidden `#wipe` button** calls `localStorage.removeItem('yami_slot_' + activeSlot)` directly (`src/game/engine.ts:11836`), bypassing `deleteSlotSave`.
- **Kurogane lore text mismatch** (`src/game/mainBosses.ts:379`): Still states `"وقذائف المدفع"` ("and cannon shells") after the flintlock pistol rework (`pistolShot`).
- **Name collision between Mini-Boss and Main Boss #5:** `mb_kagaribi_pyro` (`src/game/miniBosses.ts:976`) is named **`كايين — مشعل الرماد`**, colliding with Main Boss #5 **`أميرال المدّ كايين`**.
- **Boss `tessen` ranged attack spawns `'orb'` meshes** (`src/game/engine.ts:8468-8475`) — visual mismatch for war-fan attacks.
- **`buildMainBossModel` missing `case 'shogun_eclipse':`** (`src/game/mainBosses.ts:1154-1231`) — falls into `default:` 1.4m sword (`boss` uses `existingEnemy: true` in `engine.ts`, so this fallback is dead unless called directly).

---

## E. Main Boss Audit (All 10 Individually)

Required classification labels applied per boss based strictly on code inspection vs. `/public/assets/aistudio/01..10*.md`.

### 1. Takeshi (`mboss_aokiba`) — `takeshiAI.ts` (`874` lines) | Protocol `01`
- **Identity & Phases:** Iaido katana → twin wind blades (`2` phases, `hp=255`, `lives=2`, `pm=0.66`, `rangedKind=undefined`).
- **Implemented & Verified by Code:** `4` specials (`sp_crimson_wind_blade`, `sp_twin_cyclone`, `sp_falling_tempest`, `sp_crimson_cross`), `2` counters, `4` perilous combos, Phase 1/2 combo pools (`6` P1 + `5` P2), `phaseTransition` cinematic (`TAKESHI_PHASE_TRANSITION_DUR`), wind blade/wave Perfect Deflect posture return (`specialHazards.ts:525-527`), strict `lastComboId` exclusion, recovery scaling, once-per-phase firecracker adaptation (`engine.ts:10639-10647`).
- **Classification:**
  - Weapon, 2 phases, combos, specials, counters, wind-blade deflect, firecracker adaptation: **`Implemented and verified by code`** (code-side; live feel **`Implemented but not verified through gameplay`**).
  - Special-windup light-hit HP mutation (`engine.ts:6776`): **`Implemented differently from the approved protocol`** (bypasses `dmg()`/`phase` checks) — note: Takeshi uses `lives=2` rather than `phase2HpPct`, so practical impact is posture-break/death edge cases.
  - `crimson_tempest` single-retry `lastComboId` overwrite (`engine.ts:9423`): **`Partially implemented`** (can allow repeats/bypass).

### 2. Goro the Giant (`oni`) — `goroAI.ts` (`857` lines) | Protocol `02`
- **Identity & Phases:** Heavy kanabo, ground shockwaves (`2` phases, `hp=290`, `lives=2`, `pm=0.6`, `existingEnemy: true`, `rangedKind=undefined`).
- **Findings:** `3` specials (`sp_mountainfall`, `sp_colossus_charge`, `sp_cursed_giants_wrath`), `2` counters, `6` perilous defs, kanabo embed punish window (`GORO_KANABO_EMBED_DUR`, `engine.ts:6692`), firecracker beast multipliers (`engine.ts:10663-10668`), strict `lastComboId` exclusion.
- **Defects:**
  - `phaseTransition` interruption (`engine.ts:8376, 8391`) fails to reset `u.b.rotation.x = 0` and `fp.y = u.homeY`.
  - Special-windup frontal light-hit bypasses `dmg()` (`engine.ts:6805`).
  - `wrath` cooldown retry overwrites `lastComboId` (`engine.ts:9537`).
  - Firecrackers do not clear `u.goroKanaboEmbedT` (`engine.ts:10680-10684`).
- **Classification:**
  - Identity, 2 phases, kanabo combos, embed window, ground shockwaves: **`Implemented and verified by code`** (gameplay feel **`Implemented but not verified through gameplay`**).
  - Transition interrupt cleanup & `wrath` retry: **`Partially implemented`**.

### 3. Kurogane (`mboss_tetsumori`) — `kuroganeAI.ts` (`1,209` lines) | Protocol `03`
- **Identity & Phases:** Shield + halberd (P1) → flaming odachi (P2) → flintlock pistol + steel (P3) (`hp=310`, `lives=2`, `p3=0.45`, `pm=0.56`, `rangedKind=undefined`).
- **Findings:** `9` specials, `9` phase-keyed counters, shield crack progression (`KUROGANE_SHIELD_CRACKS_MAX`), linear non-homing `'pistol'` shots that do NOT raise Kurogane's posture on Perfect Deflect (`specialHazards.ts:489-491, 521-527`), strict `lastComboId` exclusion.
- **Defects:**
  - **Protocol Discrepancy:** Protocol `03` §7 specifies **cannon shells** (`مدفع`) that can be deflected/jumped, whereas implementation reworked ranged attacks to flintlock `'pistol'` shots applying `burn` (`10` block / `18` hit, `specialHazards.ts:574`), while lore text (`mainBosses.ts:379`) still mentions cannon shells!
  - **Divine Abduction bug (C4):** Reflects `'pistol'` for `42` posture damage (`engine.ts:10759-10765`, `specialHazards.ts:468-474`).
  - **Iron Fortress & Special-windup bypass `dmg()` (C1):** `engine.ts:6742, 6835` can skip **Phase 3 (`p3=0.45`)** trigger until next `dmg()`.
  - **Recovery cooldown clamping:** `bossCombatAI.ts:1831-1834` truncates Kurogane's `computeKuroganeRecoveryScale` (up to `2.05`) down to `1.55` / `1.75s`.
  - **Firecrackers leave `u.kuroganeIronFortress` active** (`engine.ts:10680-10684`).
- **Classification:**
  - 3-phase structure, shield cracks, `9` specials, `9` counters, Perfect Deflect vs pistol: **`Implemented and verified by code`**.
  - Ranged attack (pistol+burn vs protocol cannon) & lore text: **`Implemented differently from the approved protocol`**.
  - Phase 3 transition safety under Iron Fortress/light hits, recovery clamp, Divine Abduction reflect: **`Partially implemented`**.

### 4. Suigetsu (`mboss_kasumi`) — `suigetsuAI.ts` (`814` lines) | Protocol `04`
- **Identity & Phases:** Ritual naginata + terror orbs + thunder (`3` phases, `hp=255`, `lives=3`, `pm=0.58`, `rangedKind='orb'`).
- **Findings:** `3` specials (`sp_terror_wave`, `sp_blink_strike`, `sp_heaven_bolt`), `9` counters, bell chimes (`getSuigetsuBellChimeCount`), P3 triple orbs (`SUIGETSU_P3_ORB_COUNT`), weak firecracker stun (`SUIGETSU_FIRECRACKER_STUN_MUL`).
- **Defects:**
  - **`later()` pause bug (C3):** `sp_blink_strike` attack start (`engine.ts:9749-9755`) and P3 delayed orbs (`8526-8532`) + chimes (`9703, 9779`) fire via wall-clock `setTimeout` while paused.
  - **Legacy `rangedKind: 'orb'`** still active (`engine.ts:9258, 9265`) alongside bespoke specials.
  - **Missing strict `lastComboId` exclusion** (`bossCombatAI.ts:1604`).
  - **Special-windup bypasses `dmg()`** (`engine.ts:6864`).
  - **Single-retry `perilCd` + `lastComboId` overwrite** (`engine.ts:9766`).
- **Classification:**
  - 3 phases, counters, bell chimes, P3 triple orbs, firecracker spirit resistance: **`Implemented and verified by code`**.
  - Blink/orb scheduling, strict anti-repeat, peril retry: **`Partially implemented`**.
  - Live combat feel & audio sync: **`Implemented but not verified through gameplay`**.

### 5. Kaien (`mboss_namikage`) — `kaienAI.ts` (`632` lines) | Protocol `05`
- **Identity & Phases:** Heavy anchor + fleet cannon (`2` phases, `hp=295`, `lives=2`, `pm=0.62`, `rangedKind='cannon'`).
- **Findings:** `3` specials (`sp_anchor_wave`, `sp_fleet_cannon`, `sp_anchor_pull`), `6` counters, tide cycle (`stepKaienTideCycle`: `KAIEN_TIDE_CYCLE/ACTIVE_DUR/EXHAUST_DUR`), firecracker reload interrupt (`engine.ts:10658, 10686-10688`).
- **Defects:**
  - **Missing strict `lastComboId` exclusion** (`bossCombatAI.ts:1604`).
  - **Legacy `rangedKind: 'cannon'`** runs in `engine.ts:9259, 9265` outside bespoke AI special cadence.
  - **Special-windup bypasses `dmg()`** (`engine.ts:6893`).
  - **Single-retry `perilCd` + `lastComboId` overwrite** (`engine.ts:9839`).
- **Classification:**
  - Anchor identity, 2 phases, tide cycle, `sp_anchor_pull`, cannon reload interrupt: **`Implemented and verified by code`**.
  - Strict anti-repeat, peril retry, special-windup damage path: **`Partially implemented`**.
  - Live combat feel: **`Implemented but not verified through gameplay`**.

### 6. Shinobu (`mboss_takehara`) — `shinobuAI.ts` (`796` lines) | Protocol `06`
- **Identity & Phases:** Twin mist blades + venom flasks + vanish/shadow clones (`hp=245`, `lives=2`, `p3=0.45`, `pm=0.72`, `rangedKind='venom'`).
- **Findings:** `3` specials (`sp_mist_vanish`, `sp_venom_flask`, `sp_shadow_dance`), `9` counters, combo poison cap (`clampShinobuComboPoison`), vanish reveal via firecracker (`engine.ts:10660, 10692-10696`), flask shatter on deflect with light residual poison (`specialHazards.ts:513-520`).
- **Defects:**
  - **Special-windup light-hit bypasses `dmg()` (C1)** (`engine.ts:6922`) — **can skip Phase 3 (`p3=0.45`)** trigger until next `dmg()`.
  - **Missing strict `lastComboId` exclusion** (`bossCombatAI.ts:1604`).
  - **Legacy `rangedKind: 'venom'`** still active (`engine.ts:9260, 9265`).
  - **Single-retry `perilCd` + `lastComboId` overwrite** (`engine.ts:9954`).
  - Decoy SFX via `later()` (`engine.ts:9944`).
- **Classification:**
  - 3 phases, clones, poison cap, vanish/firecracker reveal, flask deflect rule: **`Implemented and verified by code`**.
  - Phase 3 trigger safety on light hits, strict anti-repeat, peril retry: **`Partially implemented`**.
  - Clone readability & live combat feel: **`Implemented but not verified through gameplay`**.

### 7. Homura (`mboss_kagaribi`) — `homuraAI.ts` (`769` lines) | Protocol `07`
- **Identity & Phases:** Cinder greatsword + ember cannon + blade heat (`hp=320`, `lives=2`, `p3=0.42`, `pm=0.56`, `rangedKind='cannon'`).
- **Findings:** `3` specials (`sp_ember_wave`, `sp_ember_shell`, `sp_ground_eruption`), `9` counters, blade heat/cooling mechanic (`stepHomuraBladeHeat`, `HOMURA_BLADE_COOL_DUR`, `HOMURA_QUENCH_POS`), firecracker cannon reload interrupt (`engine.ts:10659, 10689-10691`).
- **Defects:**
  - **Special-windup light-hit bypasses `dmg()` (C1)** (`engine.ts:6951`) — **can skip Phase 3 (`p3=0.42`)** trigger until next `dmg()`.
  - **Missing strict `lastComboId` exclusion** (`bossCombatAI.ts:1604`).
  - **Legacy `rangedKind: 'cannon'`** still active (`engine.ts:9261, 9265`).
  - **Single-retry `perilCd` + `lastComboId` overwrite** (`engine.ts:10016`).
- **Classification:**
  - Greatsword identity, 3 phases, blade heat/quench cycle, ember zones, cannon interrupt: **`Implemented and verified by code`**.
  - Phase 3 trigger safety on light hits, strict anti-repeat, peril retry: **`Partially implemented`**.
  - Live combat feel & quench positioning: **`Implemented but not verified through gameplay`**.

### 8. Hayate (`mboss_yukitsume`) — `hayateAI.ts` (`783` lines) | Protocol `08`
- **Identity & Phases:** Odachi + storm fans + thunder exchange (`3` phases, `hp=270`, `lives=3`, `pm=0.56`, `rangedKind='bolt'`).
- **Findings:** `3` specials (`sp_sword_bolt`, `sp_crush_wave`, `sp_fan_gust`), `9` counters, thunder exchange volley (`stepHayateThunderExchange`), fan gust zero-HP pushback on normal block (`specialHazards.ts:557-569`), P3 delayed bolt, firecracker startle (`HAYATE_FIRECRACKER_STARTLE_MUL`), strict `lastComboId` exclusion.
- **Defects:**
  - **Legacy `rangedKind: 'bolt'`** still active (`engine.ts:9262, 9265`) independently of special cooldowns.
  - **Special-windup bypasses `dmg()`** (`engine.ts:6980`).
  - **Single-retry `perilCd` + `lastComboId` overwrite** (`engine.ts:10070`).
  - `getEnemyAttackStatus` overrides custom `perilKind === 4` amounts (`statusEffects.ts:235`).
- **Classification:**
  - 3 phases, thunder exchange, fan gust block behavior, strict anti-repeat: **`Implemented and verified by code`**.
  - Legacy ranged gating & peril retry: **`Partially implemented`**.
  - Lightning reversal responsiveness & aerial feel: **`Implemented but not verified through gameplay`**.

### 9. Oboro (`mboss_kokuen`) — `oboroAI.ts` (`886` lines) | Protocol `09`
- **Identity & Phases:** Crypt scythe + terror orbs + torch shadows (`3` phases, `hp=280`, `lives=3`, `pm=0.54`, `rangedKind='orb'`).
- **Findings:** `3` specials (`sp_terror_wave`, `sp_spectral_shift`, `sp_warden_grasp`), `9` counters, `4` torches (`OBORO_TORCH_SPOTS`), true-shadow vector (`getTorchShadowVector`), vanish disabled when torches lit (`shouldOboroDisableVanish`), P3 curving orbs (`specialHazards.ts:414-419`), firecracker pin (`engine.ts:10661, 10697-10701`), strict `lastComboId` exclusion.
- **Defects:**
  - **`later()` pause bug (C3):** P3 delayed orbs (`engine.ts:8497-8503`) fire via wall-clock `setTimeout` while paused.
  - **Legacy `rangedKind: 'orb'`** still active (`engine.ts:9263, 9265`).
  - **Special-windup bypasses `dmg()`** (`engine.ts:7009`).
  - **Single-retry `perilCd` + `lastComboId` overwrite** (`engine.ts:10146`).
- **Classification:**
  - 3 phases, torch/shadow system, curving P3 orbs, vanish disable, firecracker pin: **`Implemented and verified by code`**.
  - Delayed orb scheduling & peril retry: **`Partially implemented`**.
  - Dark-arena visual readability & torch shadow cues: **`Implemented but not verified through gameplay`**.

### 10. Shogun Kage (`boss`) — `kageAI.ts` (`859` lines) | Protocol `10`
- **Identity & Phases:** Iaido katana (P1) → thunder yari spear (P2) → twin blades / palace barrier (P3) (`3` phases, `hp=265`, `lives=3`, `pm=0.54`, `existingEnemy: true`, `rangedKind='bolt'`).
- **Findings:** `4` specials (`sp_sky_bolt`, `sp_black_thunder`, `sp_crush_wave`, `sp_palace_barrier`), `9` counters, borrowed memory signatures (`selectKageMemorySignature`), eclipse lightning exchange (`stepKageEclipseLightning`), P3 barrier arena inset (`getKageBarrierArena`), consecutive deflect cap (`KAGE_MAX_CONSEC_DEFLECTS`), edge-combo cap (`KAGE_MAX_EDGE_COMBOS`), once-per-phase firecracker adaptation (`engine.ts:10648-10656`), strict `lastComboId` exclusion.
- **Defects:**
  - **Protocol Discrepancy — Ungated Phase 1 Sky Bolts:** `mainBosses.ts:1014` sets `rangedKind: 'bolt'` and `engine.ts:9264-9265` applies **NO phase gate**, allowing sky bolts in **Phase 1** (Iaido phase), conflicting with Protocol `10` §16.
  - **`getEnemyAttackStatus` overrides custom `perilKind === 4` lightning `90` → `85`** (`statusEffects.ts:235`).
  - **Special-windup bypasses `dmg()`** (`engine.ts:7038`).
  - **Single-retry `perilCd` + `lastComboId` overwrite** (`engine.ts:10230`).
  - `buildMainBossModel` lacks `case 'shogun_eclipse':` (`mainBosses.ts:1154-1231`, harmless only while `existingEnemy: true`).
- **Classification:**
  - 3 weapon phases, borrowed signatures, palace barrier, firecracker adaptation, strict anti-repeat: **`Implemented and verified by code`**.
  - Phase 1 ranged bolt gating: **`Implemented differently from the approved protocol`**.
  - Peril retry & custom lightning status amount: **`Partially implemented`**.
  - Full 3-phase climax feel & barrier collision: **`Implemented but not verified through gameplay`**.

---

## F. Mini-Boss Audit (All 30 Individually)

All 30 mini-bosses (`20` base in `src/game/miniBosses.ts` + `10` post-boss in `src/game/postBossEncounters.ts`) are registered into `TY` (`registerMiniBosses` / `registerPostBossMiniBosses`) and have distinct arenas without coordinate overlaps. **Shared code-level issues:** (1) `tessen` ranged spawns `'orb'` meshes (`engine.ts:8468-8475`), (2) shielded mini-boss frontal hits mutate `u.hp -= ...` directly (`engine.ts:7062`), (3) post-boss mini-bosses reuse the 20 existing `weaponStyle` 3D mesh builders (`miniBosses.ts:1584`), (4) `saveSlots.ts:211-213` doesn't check `sv.defeatedPostBosses` directly, and (5) `pb_kagaribi_pyro` collides in name with Main Boss #5 Kaien.

### 20 Base Mini-Bosses (`src/game/miniBosses.ts`)
| # | ID | Region | Style | HP / Lives / P2 | Ranged / Special | Status & Notes |
|---|---|---|---|---|---|---|
| 1 | `mb_aokiba_warden` | `aokiba_hamlet` | `naginata` | `210` / `1` / `0.55` | — | Defined & registered; melee/peril combos wired. |
| 2 | `mb_aokiba_reaper` | `aokiba_hamlet` | `scythe` | `205` / `1` / `0.55` | — | Defined & registered; poison peril wired. |
| 3 | `mb_mizunari_boar` | `mizunari_wilds` | `kanabo` | `215` / `2` / — | `slamWave`, `beastTag` | Defined & registered; firecracker beast bonus applies. |
| 4 | `mb_mizunari_hunter` | `mizunari_wilds` | `greatbow` | `195` / `1` / `0.55` | `snipe` | Defined & registered; reflected arrows affected by C-series hitbox issue (`specialHazards.ts:468`). |
| 5 | `mb_tetsumori_cannon` | `tetsumori_citadel` | `cannon` | `215` / `2` / — | `cannon` | Defined & registered; reflected cannon hitbox offset issue (`specialHazards.ts:468`). |
| 6 | `mb_tetsumori_general` | `tetsumori_citadel` | `odachi_shield` | `230` / `2` / — | `hasShield` | Frontal shield block bypasses `dmg()` (`engine.ts:7062`). |
| 7 | `mb_kasumi_monk` | `kasumi_shrine` | `fist` | `190` / `2` / — | `antiAir` | Defined & registered; nimble sidestep/leap. |
| 8 | `mb_kasumi_bell` | `kasumi_shrine` | `tessen` | `205` / `1` / `0.55` | `tessen`, `toolUnlock: 8` | Visual mismatch: `tessen` spawns `'orb'` meshes (`engine.ts:8468-8475`). |
| 9 | `mb_namikage_corsair` | `namikage_shore` | `anchor` | `235` / `2` / — | `slamWave` | Defined & registered. |
| 10 | `mb_namikage_tide` | `namikage_shore` | `trident` | `215` / `1` / `0.55` | `bolt` | Defined & registered; `perilKind === 4` amount overridden to `85` (`statusEffects.ts:235`). |
| 11 | `mb_takehara_phantom` | `takehara_basin` | `kusarigama` | `195` / `2` / — | `antiAir` | Defined & registered. |
| 12 | `mb_takehara_elder` | `takehara_basin` | `tonfa` | `215` / `1` / `0.55` | — | Defined & registered. |
| 13 | `mb_kagaribi_pyro` | `kagaribi_district` | `flail` | `215` / `2` / — | `cannon`, `slamWave` | **Name collision:** `كايين — مشعل الرماد` shares first name with Main Boss #5 Kaien. |
| 14 | `mb_kagaribi_warden` | `kagaribi_district` | `greataxe` | `250` / `1` / `0.55` | `slamWave` | Defined & registered. |
| 15 | `mb_yukitsume_frost` | `yukitsume_peaks` | `halberd_shield` | `245` / `2` / — | `hasShield` | Frontal shield block bypasses `dmg()` (`engine.ts:7062`). |
| 16 | `mb_yukitsume_tengu` | `yukitsume_peaks` | `tengu_odachi` | `225` / `2` / — | `antiAir` | Defined & registered; aerial leap/sidestep. |
| 17 | `mb_kokuen_censer` | `kokuen_depths` | `censer` | `220` / `2` / — | `orb`, `terrorWave` | Defined & registered; spirit/terror orb reflect affected by `specialHazards.ts:468`. |
| 18 | `mb_kokuen_sentinel` | `kokuen_depths` | `greatsword` | `265` / `2` / — | `slamWave`, `spiritTag` | Defined & registered. |
| 19 | `mb_tsukishiro_twinblade` | `tsukishiro_dominion` | `blossom_naginata` | `240` / `2` / — | `artUnlock: 'sakura_dance'` | Defined & registered; Combat Art reward wired (`engine.ts:3790-3803`). |
| 20 | `mb_tsukishiro_dragon` | `tsukishiro_dominion` | `dragon_odachi` | `270` / `2` / — | `bolt`, `antiAir` | `perilKind === 4` amount overridden to `85` (`statusEffects.ts:235`). |

### 10 Post-Boss Mini-Bosses (`src/game/postBossEncounters.ts`)
| # | ID | Unlock Trigger | Region | Style (Reused) | HP / Lives / P2 | Ranged / Special | Notes |
|---|---|---|---|---|---|---|---|
| 21 | `pb_aokiba_ghost` | `mboss_aokiba` | `mizunari_wilds` | `tengu_odachi` | `255` / `1` / `0.55` | `tessen` | `tessen` spawns `'orb'` meshes (`engine.ts:8468-8475`). |
| 22 | `pb_oni_avenger` | `oni` | `takehara_basin` | `tonfa` | `270` / `1` / `0.55` | `antiAir` | Defined & anti-corruption gated (`syncPostBossProgression`). |
| 23 | `pb_tetsumori_inquisitor` | `mboss_tetsumori` | `aokiba_hamlet` | `halberd_shield` | `315` / `1` / `0.52` | `hasShield`, `slamWave` | Shield block bypasses `dmg()` (`engine.ts:7062`). |
| 24 | `pb_kasumi_apostate` | `mboss_kasumi` | `kagaribi_district` | `flail` | `325` / `1` / `0.52` | `orb`, `slamWave` | Defined & gated. |
| 25 | `pb_namikage_siren` | `mboss_namikage` | `namikage_shore` | `trident` | `345` / `2` / `0.55` | `bolt`, `terrorWave` | Defined & gated. |
| 26 | `pb_takehara_silencer` | `mboss_takehara` | `kasumi_shrine` | `kusarigama` | `340` / `2` / `0.55` | `tessen`, `antiAir` | `tessen` spawns `'orb'` meshes (`engine.ts:8468-8475`). |
| 27 | `pb_kagaribi_forgemaster` | `mboss_kagaribi` | `tetsumori_citadel` | `kanabo` | `390` / `2` / `0.52` | `cannon`, `slamWave` | Defined & gated. |
| 28 | `pb_yukitsume_valkyrie` | `mboss_yukitsume` | `yukitsume_peaks` | `blossom_naginata` | `395` / `2` / `0.55` | `antiAir` | Defined & gated. |
| 29 | `pb_kokuen_revenant` | `mboss_kokuen` | `kokuen_depths` | `greatsword` | `420` / `2` / `0.52` | `orb`, `terrorWave` | Defined & gated. |
| 30 | `pb_tsukishiro_regent` | `boss` | `tsukishiro_dominion` | `dragon_odachi` | `480` / `2` / `0.52` | `bolt`, `slamWave` | Defined & gated; strongest post-boss encounter. |

*(All 10 post-boss encounters are protected by `syncPostBossProgression` anti-corruption validation at `postBossEncounters.ts:918-964`.)*

---

## G. Combat Systems Audit

- **Sweep Counter (`C2`):** Permanently blocks repeated sweep jump counters on identical `MoveKey` references (`engine.ts:1053, 6467-6468, 8792-8793`). Roll i-frames ignore sweeps (`peril === 2`) across all 10 Main Bosses (`engine.ts:6464`), enforcing jumping.
- **Direct HP Mutation (`C1`):** Light frontal hits during Main Boss special windups, Kurogane Iron Fortress, shields, and Sabimaru piercing skip `dmg()` and phase transition triggers (`engine.ts:6742..7062, 10922`).
- **Prosthetics & Deflection:**
  - Divine Abduction reflects Kurogane's `'pistol'` shots for `42` posture damage (`C4`).
  - Firecrackers bypass `onBossInterrupt` and leave `kuroganeIronFortress` / `goroKanaboEmbedT` uncleared (`engine.ts:10680-10684`).
  - Only `Digit1..Digit5` map directly to tool slots `0..4`, leaving slots `5..10` reachable only via cycling (`engine.ts:12005-12011`).
- **Reflected Projectiles:** Hitbox uses `f.position` (feet) instead of torso height (`specialHazards.ts:468`).
- **Combat Arts & Ninjutsu:** `combatArtsMechanics.ts` (`Dragon Fang` range/wall/wrap validation, emblem checks) and `ninjutsu.ts` (`Bloodsmoke`, `Puppeteer`, `Bestowal`) are cleanly factored and well-guarded; no fatal logic bugs found in static inspection.
- **Status Effects:** `getEnemyAttackStatus` overrides custom `perilKind === 4` amounts (`statusEffects.ts:235`). Redundant ternary at `209`. Dead `case 'boss':` at `270-277`.
- **Boss AI Coordinator (`bossCombatAI.ts`):** Missing strict `lastComboId` exclusion for Suigetsu, Kaien, Shinobu, and Homura (`1604`); `forcedComboId` omits phase check (`1608-1613`); recovery cooldown clamping clips Kurogane's scaling (`1831-1834`); ~307 lines of dead `buildMainBossCombos` (`696-1003`).
- **Movement / Grapple / Wall-Hug / Swim:** Clean mutual-exclusion guards across `engine.ts:13871-14107`; note that `grapple`, `wallHug`, and `swim` transitions were **not** exercised in a live browser.

---

## H. Animation & Asset Audit

- **Procedural 3D Geometry:** All characters, weapons, and arenas are built procedurally via Three.js primitives (`box`, `cyl`, `SphereGeometry`, `TorusGeometry`, etc.) — no missing external `.glb`/`.gltf` model references found.
- **Missing/Mismatched Visuals:**
  - `tessen` war-fan ranged attacks spawn `'orb'` meshes (`engine.ts:8468-8475`).
  - 10 post-boss mini-bosses reuse existing 20 `weaponStyle` silhouettes (`miniBosses.ts:1584`).
  - `buildMainBossModel` lacks `case 'shogun_eclipse':` (`mainBosses.ts:1154-1231`).
  - Goro `phaseTransition` abort (`engine.ts:8376, 8391`) leaves `u.b.rotation.x` / `fp.y` dirty.
- **Asset Hygiene:** `/public/assets/aistudio/` contains **`~2.9 MB`** of internal design docs (including `2.28 MB` PDF) shipped inside the web build and APK.

---

## I. World & UI Audit

- **Pause / Input Leaks:**
  - `onWheel` zooms while paused / in modals / on title (`engine.ts:11895`).
  - Modal hotkeys (`KeyB/U/P/M/I/O/Y/F2`) bypass `me.dead` & `paused` (`engine.ts:11909-11941`).
  - Touch release double-fires `up()` (`engine.ts:11600-11623`).
  - `cvs.setPointerCapture` uncaught (`engine.ts:11627`).
- **Audio & Lifecycle:** `AudioContext` never calls `.resume()` when suspended (`engine.ts:12031-12039`); `visibilitychange` (`12028-12030`) does not pause/save/suspend audio.
- **Save & Slot Hygiene:** `saveSlots.ts` validates JSON hydration safely, migrates legacy `yami` key, and `syncPostBossProgression` protects against corrupted premature post-boss unlocks. However, `#wipe` (`engine.ts:11836`) bypasses `deleteSlotSave`, and `TOTAL_MAIN_BOSSES` (`saveSlots.ts:12-26`) mislabels `47` mixed encounters while omitting `defeatedMainBosses`/`defeatedPostBosses` from its filter (`211-213`).
- **Settings Side Effect:** `applySettings` forces `manual = true` (`engine.ts:14753-14758`), disabling auto-FPS scaling on unrelated audio/UI setting changes.
- **HTML Interpolation:** `38` `innerHTML` usages across `dojoUI.ts` (`13`), `engine.ts` (`11`), `uiModals.ts` (`9`), `upgradePanels.ts` (`5`) lack a centralized sanitizer/escaper.

---

## J. Performance Audit

- **Three.js Disposal Gap:** Only **`15` total `dispose(` calls** exist across the entire codebase (`engine.ts:8`, `world.ts:4`, `engineHelpers.ts:2`, `App.tsx:1`, and **`0` in `specialHazards.ts`**). Repeated arena transitions, projectiles, slash waves, and clones risk GPU geometry/material/texture retention over long sessions.
- **Allocation Sites:** `48` `new T.(Vector3|Matrix4|Quaternion|Color|Box3|Raycaster|BufferGeometry|CanvasTexture|MeshStandardMaterial|MeshBasicMaterial)` sites across `engine.ts` (`25`), `specialHazards.ts` (`15`), and `world.ts` (`8`). Live GC/frame-time impact cannot be quantified without runtime profiling (Section O).
- **Monolith Size:** `src/game/engine.ts` is `608 KB` / `14,768` lines in a single closure, increasing parse/compile overhead and regression risk.
- **Bundle Bloat:** `2.9 MB` of unneeded design files in `/public/assets/aistudio/` bloat static deploy and Android APK size.

---

## K. Android & Web Audit

- **Capacitor Setup:** No checked-in `android/` directory exists; CI (`.github/workflows/ci-and-android.yml`) generates it dynamically with unpinned `@capacitor/*@7` and `npm install --legacy-peer-deps`, creating build-reproducibility risk.
- **Branding Mismatch:** `capacitor.config.json` uses `"appName": "Kagetsuro"`, whereas web/metadata/CI use `"طريق الظلام"`.
- **Touch / Mobile Risks:** Double-firing touch release (`engine.ts:11600-11623`), uncaught `setPointerCapture` (`11627`), no audio suspend/auto-pause on `visibilitychange` (`12028-12030`), and no `AudioContext.resume()` (`12031-12039`) on iOS/Android autoplay unlocks.
- **No direct touch access to tool slots `5..10` via keyboard** (web desktop).

---

## L. Testing Results

| Check | Command / Tool | Result |
|---|---|---|
| Applet Compile | `compile_applet` | **PASS** — Build succeeded |
| Lint / Typecheck | `lint_applet` (`tsc --noEmit`) | **PASS** |
| Strict Typecheck | `npx tsc --noEmit --strict` | **PASS** (exit code `0`) |
| Unit Tests | `npm test` (`tsx --test tests/*.test.ts`) | **PASS** — `191` pass, `0` fail, `0` skipped (`36` suites, `~19.7s`) |

**Coverage Blind Spots:** All `27` test files (`bossCombatAI`, `takeshiBoss`..`kageBoss`, `postBossMiniBosses`, `combat`, `prosthetics`, `statusEffects`, `savesAndTraining`, `world`, etc.) validate pure module logic with zero `.skip`/`.only`/`mock(` calls—**none** exercise the live `engine.ts` combat loop, `later()` pause timing, `me.lastSweepAtk` reset, `hitFoe()` direct `u.hp -=` phase triggers, `specialHazards.ts` projectile hitboxes, DOM/touch listeners, or WebGL rendering.

---

## M. Prioritized Issues (P0–P3)

- **P0 (Critical):**
  - `C1` Direct `u.hp -= ...` bypassing `dmg()` / phase checks (`engine.ts:6742..7062, 10922`).
  - `C2` `me.lastSweepAtk` never reset (`engine.ts:1053, 6467-6468, 8792-8793`).
  - `C3` Wall-clock `later()` firing gameplay events while paused/reset (`engine.ts:592-600, 3837, 8497, 8526, 9749-9755`).
  - `C4` Divine Abduction reflecting Kurogane's `'pistol'` for `42` posture damage (`engine.ts:10759-10765`, `specialHazards.ts:468-474`).
- **P1 (Major):**
  - Perilous cooldown single-retry + `lastComboId` overwrite (all bosses, `engine.ts:9423..10230`).
  - Legacy `rangedKind` ungated alongside bespoke AI (notably Shogun Kage P1 sky bolts, `engine.ts:9256-9275`, `mainBosses.ts:1014`).
  - Firecrackers bypassing `onBossInterrupt` & defensive state cleanup (`engine.ts:10680-10684`).
  - Reflected projectile feet-origin hitbox (`specialHazards.ts:468`).
  - Goro `phaseTransition` interrupt leak (`engine.ts:8376, 8391`).
  - `computeBossRecoveryCooldown` clipping Kurogane scaling (`bossCombatAI.ts:1831-1834`).
  - `getEnemyAttackStatus` overriding custom `perilKind === 4` amounts (`statusEffects.ts:235`).
- **P2 (Moderate):**
  - Missing strict `lastComboId` exclusion for Suigetsu, Kaien, Shinobu, Homura (`bossCombatAI.ts:1604`).
  - Touch `up()` double-fire (`11600-11623`), uncaught `setPointerCapture` (`11627`), wheel/modal hotkey guards (`11895, 11909-11941`).
  - `AudioContext.resume()` & `visibilitychange` handling (`12028-12039`).
  - `applySettings` disabling auto-FPS (`14753-14758`).
  - `2.9 MB` internal docs inside `/public/assets/aistudio/` & unused npm deps.
  - Low `dispose()` count (`15` across project, `0` in `specialHazards.ts`).
  - Unpinned CI `@capacitor/*@7` + `--legacy-peer-deps`.
- **P3 (Minor / Hygiene):**
  - Kurogane cannon lore mismatch (`mainBosses.ts:379`), mini-boss/main-boss name collision (`miniBosses.ts:976`), `tessen` orb mesh (`engine.ts:8468-8475`), `TOTAL_MAIN_BOSSES` mislabel (`saveSlots.ts:12`), `#wipe` bypassing `deleteSlotSave` (`11836`), `Digit1..5` tool shortcut limit (`12005`), dead code (`bossCombatAI.ts:696-1003`, `statusEffects.ts:209, 270-277`, `App.tsx:234-240`), `README.md` count (`20` vs `30`), `appName` mismatch, `strict: true` omitted in `tsconfig.json`, `innerHTML` escaping hygiene, `forcedComboId` phase check (`bossCombatAI.ts:1608`).

---

## N. Recommended Fix Order

1. **Core Combat Integrity (`C1–C4`):** Route all `u.hp -=` mutations through `dmg()` (or an explicit phase-safe helper); reset `me.lastSweepAtk` on combo/attack end or landing; replace gameplay `later()` timers with simulation-time queues paused by `paused || externalPause`; exclude `'pistol'` from Divine Abduction reflection damage/posture.
2. **Boss AI & Status Correctness (P1):** Convert single-retry `perilCd`/special checks to filtered selection without polluting `lastComboId`; gate legacy `rangedKind` (especially Kage P2+); call `onBossInterrupt` and clear boss defensive flags on Firecrackers; fix reflected projectile center-mass hitbox (`y + 1.1`); reset Goro's transform on transition cancel; lift Kurogane's recovery clamp; let `getEnemyAttackStatus` honor boss-specific `perilKind === 4` overrides.
3. **Boss Parity & Input/Audio Reliability (P2):** Add strict `lastComboId` exclusion for Bosses 4–7; fix touch double-release, `setPointerCapture`, `onWheel`/hotkey pause guards, `AudioContext.resume()`, `visibilitychange` pause/audio suspend, and `applySettings` `manual` flag.
4. **Memory, Packaging & Hygiene (P2–P3):** Audit geometry/material disposal (especially `specialHazards.ts`); move `/public/assets/aistudio/` docs out of `public/`; remove unused deps; pin Capacitor versions; clean dead code, lore/name mismatches, `README.md`, and `tsconfig.json` `"strict": true`.
5. **Regression Tests:** Add simulation-level tests covering `hitFoe` phase triggers, repeated sweep jumps, pause-safe timers, Divine Abduction vs pistol, Firecracker boss cleanup, and Kage Phase 1 ranged gating.

---

## O. Unverified Areas

The following **could not be tested or verified** in this read-only environment (no browser, WebGL device, audio hardware, or Android emulator):
- Live gameplay feel, hitstop, input buffering, camera occlusion, and lock-on ergonomics across all 10 Main Bosses and 30 Mini-Bosses.
- Visual rendering accuracy, lighting/shadow clarity (especially Oboro's torch shadows, Shinobu's clones, Kage's barrier, and underwater zones).
- Audio playback, timing, volume balance, and mobile WebView audio unlock behavior.
- Real-time FPS, frame pacing, draw calls, shader compilation stutters, GC pauses, and GPU VRAM leaks over prolonged play sessions.
- Physical touch responsiveness, screen safe areas, and Android APK installation/runtime via Capacitor.
- Full end-to-end playthroughs of all quests, shortcuts, underwater grottos, and 3 endings.

---
*End of audit. Zero files were modified.*
