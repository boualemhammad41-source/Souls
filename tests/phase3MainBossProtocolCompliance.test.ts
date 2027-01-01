import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MAIN_BOSSES, MAIN_BOSS_MAP } from '../src/game/enemies/mainBosses.ts';
import { getBossAIProfile, canFireLegacyBossRanged } from '../src/game/enemies/bosses/bossCombatAI.ts';
import { ENEMY_RESIST, getEnemyAttackStatus } from '../src/game/combat/statusEffects.ts';
import { TAKESHI_ID, TAKESHI_COUNTERS } from '../src/game/enemies/bosses/takeshiAI.ts';
import { GORO_ID, GORO_COUNTERS } from '../src/game/enemies/bosses/goroAI.ts';
import { KUROGANE_ID, KUROGANE_COUNTERS, KUROGANE_SPECIALS } from '../src/game/enemies/bosses/kuroganeAI.ts';
import { SUIGETSU_ID, SUIGETSU_COUNTERS, SUIGETSU_SPECIALS, SUIGETSU_P3_ORB_COUNT } from '../src/game/enemies/bosses/suigetsuAI.ts';
import { KAIEN_ID, KAIEN_COUNTERS } from '../src/game/enemies/bosses/kaienAI.ts';
import { SHINOBU_ID, SHINOBU_COUNTERS } from '../src/game/enemies/bosses/shinobuAI.ts';
import { HOMURA_ID, HOMURA_COUNTERS } from '../src/game/enemies/bosses/homuraAI.ts';
import { HAYATE_ID, HAYATE_COUNTERS, HAYATE_SPECIALS } from '../src/game/enemies/bosses/hayateAI.ts';
import { OBORO_ID, OBORO_COUNTERS, OBORO_P3_ORB_COUNT } from '../src/game/enemies/bosses/oboroAI.ts';
import { KAGE_ID, KAGE_COUNTERS, KAGE_SPECIALS } from '../src/game/enemies/bosses/kageAI.ts';

interface ExpectedBossSpec {
  id: string;
  hp: number;
  lives: number;
  pm: number;
  spd: number;
  reach: number;
  phase3HpPct?: number;
  rangedKind?: string;
  resist: { burn: number; poison: number; terror: number; lightning: number };
  phaseComboCounts: number[];
  counterCount: number;
}

const EXPECTED_SPECS: ExpectedBossSpec[] = [
  {
    id: TAKESHI_ID,
    hp: 255,
    lives: 2,
    pm: 0.66,
    spd: 3.35,
    reach: 2.35,
    rangedKind: undefined,
    resist: { burn: 1.05, poison: 0.9, terror: 0.55, lightning: 1.1 },
    phaseComboCounts: [6, 6],
    counterCount: Object.keys(TAKESHI_COUNTERS).length,
  },
  {
    id: GORO_ID,
    hp: 290,
    lives: 2,
    pm: 0.6,
    spd: 2.45,
    reach: 2.9,
    rangedKind: undefined,
    resist: { burn: 1.65, poison: 1.3, terror: 0.65, lightning: 0.65 },
    phaseComboCounts: [5, 6],
    counterCount: Object.keys(GORO_COUNTERS).length,
  },
  {
    id: KUROGANE_ID,
    hp: 310,
    lives: 2,
    pm: 0.56,
    spd: 2.65,
    reach: 2.7,
    phase3HpPct: 0.45,
    rangedKind: undefined,
    resist: { burn: 0.6, poison: 0.9, terror: 0.5, lightning: 1.4 },
    phaseComboCounts: [5, 5, 5],
    counterCount: Object.keys(KUROGANE_COUNTERS).length,
  },
  {
    id: SUIGETSU_ID,
    hp: 255,
    lives: 3,
    pm: 0.58,
    spd: 3.1,
    reach: 2.8,
    rangedKind: 'orb',
    resist: { burn: 0.85, poison: 0.5, terror: 0.15, lightning: 0.35 },
    phaseComboCounts: [5, 5, 5],
    counterCount: Object.keys(SUIGETSU_COUNTERS).length,
  },
  {
    id: KAIEN_ID,
    hp: 295,
    lives: 2,
    pm: 0.62,
    spd: 2.8,
    reach: 2.75,
    rangedKind: 'cannon',
    resist: { burn: 0.65, poison: 0.45, terror: 0.75, lightning: 1.55 },
    phaseComboCounts: [5, 5],
    counterCount: Object.keys(KAIEN_COUNTERS).length,
  },
  {
    id: SHINOBU_ID,
    hp: 245,
    lives: 2,
    pm: 0.72,
    spd: 4.15,
    reach: 2.0,
    phase3HpPct: 0.45,
    rangedKind: 'venom',
    resist: { burn: 1.3, poison: 0.12, terror: 1.0, lightning: 1.15 },
    phaseComboCounts: [5, 5, 5],
    counterCount: Object.keys(SHINOBU_COUNTERS).length,
  },
  {
    id: HOMURA_ID,
    hp: 320,
    lives: 2,
    pm: 0.56,
    spd: 2.85,
    reach: 2.75,
    phase3HpPct: 0.42,
    rangedKind: 'cannon',
    resist: { burn: 0.15, poison: 1.0, terror: 0.7, lightning: 1.25 },
    phaseComboCounts: [5, 5, 5],
    counterCount: Object.keys(HOMURA_COUNTERS).length,
  },
  {
    id: HAYATE_ID,
    hp: 270,
    lives: 3,
    pm: 0.56,
    spd: 3.45,
    reach: 2.65,
    rangedKind: 'bolt',
    resist: { burn: 1.25, poison: 0.8, terror: 0.5, lightning: 0.25 },
    phaseComboCounts: [5, 5, 5],
    counterCount: Object.keys(HAYATE_COUNTERS).length,
  },
  {
    id: OBORO_ID,
    hp: 280,
    lives: 3,
    pm: 0.54,
    spd: 3.15,
    reach: 2.65,
    rangedKind: 'orb',
    resist: { burn: 0.5, poison: 0.2, terror: 0.0, lightning: 0.7 },
    phaseComboCounts: [5, 5, 5],
    counterCount: Object.keys(OBORO_COUNTERS).length,
  },
  {
    id: KAGE_ID,
    hp: 265,
    lives: 3,
    pm: 0.54,
    spd: 3.15,
    reach: 2.45,
    rangedKind: 'bolt',
    resist: { burn: 0.7, poison: 0.65, terror: 0.35, lightning: 0.6 },
    phaseComboCounts: [5, 5, 5],
    counterCount: Object.keys(KAGE_COUNTERS).length,
  },
];

describe('Phase 3 Main Boss Protocol Compliance', () => {
  it('matches all 10 main bosses stats, resistances, phase counts, combo pools, and counters', () => {
    assert.equal(MAIN_BOSSES.length, 10);
    for (const spec of EXPECTED_SPECS) {
      const def = MAIN_BOSS_MAP[spec.id];
      assert.ok(def, `Missing boss definition for ${spec.id}`);
      assert.equal(def.enemy.hp, spec.hp, `${spec.id} hp`);
      assert.equal(def.enemy.lives, spec.lives, `${spec.id} lives`);
      assert.equal(def.enemy.pm, spec.pm, `${spec.id} pm`);
      assert.equal(def.enemy.spd, spec.spd, `${spec.id} spd`);
      assert.equal(def.enemy.reach, spec.reach, `${spec.id} reach`);
      assert.equal(def.enemy.phase3HpPct, spec.phase3HpPct, `${spec.id} phase3HpPct`);
      assert.equal(def.tactics.rangedKind, spec.rangedKind, `${spec.id} rangedKind`);
      assert.deepEqual(ENEMY_RESIST[spec.id], spec.resist, `${spec.id} resist`);

      const prof = getBossAIProfile(spec.id);
      assert.ok(prof, `Missing AI profile for ${spec.id}`);
      assert.deepEqual(
        prof.phases.map((p) => p.comboIds.length),
        spec.phaseComboCounts,
        `${spec.id} phase combo counts`
      );
      assert.equal(prof.counterComboIds.length, spec.counterCount, `${spec.id} counter count`);
      for (const ph of prof.phases) {
        for (const cid of ph.comboIds) {
          assert.ok(
            prof.combos.some((c) => c.id === cid),
            `${spec.id} phase ${ph.phase} references missing combo ${cid}`
          );
        }
      }
    }
  });

  it('honors custom per-boss and per-phase lightning values on perilKind === 4', () => {
    // Shogun Kage: P2 lightning 75, P3 lightning 90
    assert.deepEqual(getEnemyAttackStatus(KAGE_ID, 4, 2), { kind: 'lightning', amount: 75 });
    assert.deepEqual(getEnemyAttackStatus(KAGE_ID, 4, 3), { kind: 'lightning', amount: 90 });

    // Suigetsu: P2 lightning uses 85 fallback (phase2 is terror 42), P3 lightning 75
    assert.deepEqual(getEnemyAttackStatus(SUIGETSU_ID, 1, 2), { kind: 'terror', amount: 42 });
    assert.deepEqual(getEnemyAttackStatus(SUIGETSU_ID, 4, 2), { kind: 'lightning', amount: 85 });
    assert.deepEqual(getEnemyAttackStatus(SUIGETSU_ID, 4, 3), { kind: 'lightning', amount: 75 });

    // Oboro: P1 normal terror 24, P2 terror 44, P2 peril4 lightning 85 fallback, P3 lightning 75
    assert.deepEqual(getEnemyAttackStatus(OBORO_ID, 0, 1), { kind: 'terror', amount: 24 });
    assert.deepEqual(getEnemyAttackStatus(OBORO_ID, 1, 2), { kind: 'terror', amount: 44 });
    assert.deepEqual(getEnemyAttackStatus(OBORO_ID, 4, 2), { kind: 'lightning', amount: 85 });
    assert.deepEqual(getEnemyAttackStatus(OBORO_ID, 4, 3), { kind: 'lightning', amount: 75 });

    // Hayate: P1 peril lightning 85, P2 lightning 55, P3 lightning 85
    assert.deepEqual(getEnemyAttackStatus(HAYATE_ID, 4, 1), { kind: 'lightning', amount: 85 });
    assert.deepEqual(getEnemyAttackStatus(HAYATE_ID, 4, 2), { kind: 'lightning', amount: 55 });
    assert.deepEqual(getEnemyAttackStatus(HAYATE_ID, 4, 3), { kind: 'lightning', amount: 85 });

    // Archetype / mini-boss overrides preserved
    assert.deepEqual(getEnemyAttackStatus('mb_temple', 4, 1), { kind: 'lightning', amount: 95 });
    assert.deepEqual(getEnemyAttackStatus('storm_caller', 4, 1), { kind: 'lightning', amount: 95 });
  });

  it('prevents Shogun Kage and Phase 1 lightning bosses from using peril: 4 lightning outside allowed phases', () => {
    const lightningBosses = [
      { id: KAGE_ID, specials: KAGE_SPECIALS, counters: KAGE_COUNTERS },
      { id: SUIGETSU_ID, specials: SUIGETSU_SPECIALS, counters: SUIGETSU_COUNTERS },
      { id: HAYATE_ID, specials: HAYATE_SPECIALS, counters: HAYATE_COUNTERS },
      { id: OBORO_ID, specials: {}, counters: OBORO_COUNTERS },
    ];
    for (const entry of lightningBosses) {
      const prof = getBossAIProfile(entry.id)!;
      const p1 = prof.phases.find((p) => p.phase === 1)!;
      for (const cid of p1.comboIds) {
        const combo = prof.combos.find((c) => c.id === cid)!;
        assert.equal(
          combo.moves.some((m) => m.peril === 4),
          false,
          `${entry.id} Phase 1 combo ${cid} must not contain peril 4 lightning`
        );
        for (const br of combo.branches ?? []) {
          assert.equal(
            (br.nextMoves ?? []).some((m) => m.peril === 4),
            false,
            `${entry.id} Phase 1 branch ${br.id} in ${cid} must not contain peril 4`
          );
        }
      }
      for (const sp of Object.values(entry.specials) as Array<{ id: string; phases: number[]; moves: Array<{ peril?: number }> }>) {
        if (sp.phases.includes(1)) {
          assert.equal(
            sp.moves.some((m) => m.peril === 4),
            false,
            `${entry.id} Phase 1 special ${sp.id} must not contain peril 4`
          );
        }
      }
      for (const [cid, ctr] of Object.entries(entry.counters)) {
        if (ctr.phases.includes(1)) {
          assert.equal(
            ctr.moves.some((m) => m.peril === 4),
            false,
            `${entry.id} Phase 1 counter ${cid} must not contain peril 4`
          );
        }
      }
    }

    // Legacy bolt ranged gating for Shogun Kage Phase 1
    assert.equal(
      canFireLegacyBossRanged(KAGE_ID, 'bolt', {
        phase: 1,
        hasActiveAttack: false,
        queuedCount: 0,
        recoveryTimer: 0,
        specialCd: 0,
      }),
      false
    );
    assert.equal(
      canFireLegacyBossRanged(KAGE_ID, 'bolt', {
        phase: 2,
        hasActiveAttack: false,
        queuedCount: 0,
        recoveryTimer: 0,
        specialCd: 0,
      }),
      true
    );
  });

  it('keeps Kurogane Phase 3 pistol mechanism separated from generic cannon and updates lore text', () => {
    const def = MAIN_BOSS_MAP[KUROGANE_ID];
    assert.equal(def.tactics.rangedKind, undefined);
    assert.equal(def.loreText.includes('المدفع'), false);
    assert.equal(def.loreText.includes('المسدس'), true);
    assert.equal(def.tactics.hasShield, true);
    assert.equal(def.tactics.shieldOnlyPhase1, true);
    assert.equal(KUROGANE_SPECIALS.sp_fivefold_suppression.moves.filter((m) => m.pistolShot).length, 5);
    assert.equal(
      canFireLegacyBossRanged(KUROGANE_ID, 'cannon', {
        phase: 3,
        hasActiveAttack: false,
        queuedCount: 0,
        recoveryTimer: 0,
        specialCd: 0,
      }),
      false
    );
  });

  it('preserves Suigetsu & Oboro spiritual Terror wave and Phase 3 triple-orb rules', () => {
    const suigetsu = MAIN_BOSS_MAP[SUIGETSU_ID];
    const oboro = MAIN_BOSS_MAP[OBORO_ID];
    assert.equal(suigetsu.tactics.terrorWave, true);
    assert.equal(suigetsu.tactics.rangedKind, 'orb');
    assert.equal(SUIGETSU_P3_ORB_COUNT, 3);
    assert.equal(oboro.tactics.terrorWave, true);
    assert.equal(oboro.tactics.rangedKind, 'orb');
    assert.equal(OBORO_P3_ORB_COUNT, 3);
    assert.equal(
      canFireLegacyBossRanged(SUIGETSU_ID, 'orb', {
        phase: 2,
        hasActiveAttack: false,
        queuedCount: 0,
        recoveryTimer: 0,
        specialCd: 0,
        postBlinkCd: 0.3,
      }),
      false
    );
  });

  it('applies custom lightning amounts and resets Goro transform cleanly across defense and foe update controllers', () => {
    const engineSrc = fs.readFileSync(new URL('../src/game/engine.ts', import.meta.url), 'utf8');
    const defenseSrc = fs.readFileSync(new URL('../src/game/combat/playerDefenseController.ts', import.meta.url), 'utf8');
    const foeUpdateSrc = fs.readFileSync(new URL('../src/game/enemies/foeUpdateController.ts', import.meta.url), 'utf8');
    assert.equal(engineSrc.includes('createPlayerDefenseController({'), true);
    assert.equal(engineSrc.includes('createFoeUpdateController({'), true);
    assert.equal(
      defenseSrc.includes("const lightningAmt = atkStatus?.kind === 'lightning' ? atkStatus.amount : 85;"),
      true,
      'playerDefenseController.ts must use atkStatus lightning amount for peril === 4 hits'
    );
    assert.equal(
      defenseSrc.includes("inflictPlayerStatus('lightning', 85 * lmRes);"),
      false,
      'hardcoded 85 lightning infliction must be removed'
    );
    assert.equal(
      engineSrc.includes("inflictPlayerStatus('lightning', 85 * lmRes);"),
      false,
      'hardcoded 85 lightning infliction must not exist in engine.ts'
    );
    const resetMatches = foeUpdateSrc.match(/if \(u\.type === GORO_ID && \(u\.phaseTransition \|\| \(u\.goroKanaboEmbedT \|\| 0\) > 0\)\)/g) ?? [];
    assert.equal(resetMatches.length, 2, 'Both shock and non-chase clear paths must reset Goro transform');
  });
});
