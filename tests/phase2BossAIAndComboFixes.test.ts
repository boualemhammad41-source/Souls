import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getBossAIProfile,
  getBossPhaseTuning,
  createBossCombatState,
  chooseBossCombo,
  chooseBossComboBranch,
  computeBossRecoveryCooldown,
  onBossInterrupt,
  tickBossCombatState,
  canFireLegacyBossRanged,
  type BossDecisionContext,
} from '../src/game/enemies/bosses/bossCombatAI';
import { MAIN_BOSS_MAP } from '../src/game/enemies/mainBosses';
import { SimTimerScheduler } from '../src/game/combat/combatIntegrity';
import { computeTakeshiRecoveryScale, TAKESHI_ID } from '../src/game/enemies/bosses/takeshiAI';
import { computeGoroRecoveryScale, GORO_ID } from '../src/game/enemies/bosses/goroAI';
import { computeKuroganeRecoveryScale, KUROGANE_ID } from '../src/game/enemies/bosses/kuroganeAI';
import { SUIGETSU_ID } from '../src/game/enemies/bosses/suigetsuAI';
import { KAIEN_ID } from '../src/game/enemies/bosses/kaienAI';
import { SHINOBU_ID } from '../src/game/enemies/bosses/shinobuAI';
import { HOMURA_ID } from '../src/game/enemies/bosses/homuraAI';
import { HAYATE_ID } from '../src/game/enemies/bosses/hayateAI';
import { OBORO_ID } from '../src/game/enemies/bosses/oboroAI';
import { KAGE_ID } from '../src/game/enemies/bosses/kageAI';

const ALL_TEN_BOSS_IDS = [
  TAKESHI_ID,
  GORO_ID,
  KUROGANE_ID,
  SUIGETSU_ID,
  KAIEN_ID,
  SHINOBU_ID,
  HOMURA_ID,
  HAYATE_ID,
  OBORO_ID,
  KAGE_ID,
];

function makeRng(seq: number[]): () => number {
  let i = 0;
  return () => seq[i++ % seq.length];
}

function makeCtx(overrides: Partial<BossDecisionContext> = {}): BossDecisionContext {
  return {
    distance: 3.2,
    reach: 3.6,
    hasLOS: true,
    facingCos: 1,
    phase: 1,
    arenaSpaceBehind: 10,
    arenaSpaceFront: 10,
    playerHpRatio: 1,
    playerPoRatio: 0.2,
    enemyHpRatio: 1,
    enemyPoRatio: 0.2,
    playerAirborne: false,
    playerHealing: false,
    playerRetreating: false,
    playerGuarding: false,
    playerBlockTime: 0,
    playerWhiffRecent: false,
    playerAttacking: false,
    nearArenaEdge: false,
    ...overrides,
  };
}

describe('Phase 2 — Boss AI & Combo System Fixes', () => {
  it('1. combo selection produces variety across all 10 Main Bosses and phases', () => {
    const rng = makeRng([0.03, 0.21, 0.43, 0.67, 0.89, 0.14, 0.56, 0.78, 0.32, 0.95]);
    for (const id of ALL_TEN_BOSS_IDS) {
      const prof = getBossAIProfile(id)!;
      assert.ok(prof, `Missing profile for ${id}`);
      for (const ph of prof.phases) {
        const st = createBossCombatState(id, ph.phase);
        const seen = new Set<string>();
        for (let i = 0; i < 16; i++) {
          const picked = chooseBossCombo(prof, st, makeCtx(), rng);
          seen.add(picked.combo.id);
          assert.ok(
            ph.comboIds.includes(picked.combo.id),
            `${id} p${ph.phase} picked out-of-phase combo ${picked.combo.id}`
          );
        }
        const minExpected = Math.min(2, ph.comboIds.length);
        assert.ok(
          seen.size >= minExpected,
          `${id} p${ph.phase} lacked variety: only saw ${Array.from(seen).join(', ')}`
        );
      }
    }
  });

  it('2. strict anti-repeat (lastComboId) applies to all 10 Main Bosses including Suigetsu, Kaien, Shinobu, Homura', () => {
    const newlyFixed = [SUIGETSU_ID, KAIEN_ID, SHINOBU_ID, HOMURA_ID];
    for (const id of ALL_TEN_BOSS_IDS) {
      const prof = getBossAIProfile(id)!;
      for (const ph of prof.phases) {
        if (ph.comboIds.length < 2) continue;
        const st = createBossCombatState(id, ph.phase);
        // Pin RNG to 0 so scoring would otherwise always pick the first combo
        let prevId: string | null = null;
        for (let i = 0; i < 10; i++) {
          const picked = chooseBossCombo(prof, st, makeCtx(), () => 0);
          if (prevId !== null) {
            assert.notEqual(
              picked.combo.id,
              prevId,
              `${id} p${ph.phase} repeated combo ${prevId} back-to-back`
            );
          }
          prevId = picked.combo.id;
        }
      }
    }
    // Sanity check the 4 bosses that previously lacked strict exclusion
    for (const id of newlyFixed) {
      const prof = getBossAIProfile(id)!;
      const st = createBossCombatState(id, 1);
      const first = chooseBossCombo(prof, st, makeCtx(), () => 0);
      const second = chooseBossCombo(prof, st, makeCtx(), () => 0);
      assert.notEqual(second.combo.id, first.combo.id);
    }
  });

  it('3. comboFilter skips perilous/cooldown-blocked combos without polluting lastComboId', () => {
    for (const id of [SUIGETSU_ID, KAIEN_ID, SHINOBU_ID, HOMURA_ID, HAYATE_ID, OBORO_ID, KAGE_ID]) {
      const prof = getBossAIProfile(id)!;
      for (const ph of prof.phases) {
        const st = createBossCombatState(id, ph.phase);
        const phaseCombos = prof.combos.filter((c) => ph.comboIds.includes(c.id));
        const nonPeril = phaseCombos.filter((c) => !c.moves[0]?.peril);
        if (nonPeril.length === 0) continue;

        const seedLast = 'sentinel_previous_combo';
        st.lastComboId = seedLast;

        const picked = chooseBossCombo(prof, st, makeCtx(), () => 0.1, undefined, (c) => !c.moves[0]?.peril);
        assert.ok(
          !picked.firstMove.peril,
          `${id} p${ph.phase} picked perilous opener ${picked.combo.id} despite peril filter`
        );
        // lastComboId must now be the VALID chosen combo, never a rejected candidate
        assert.equal(st.lastComboId, picked.combo.id);
        assert.notEqual(st.lastComboId, seedLast);
      }
    }

    // Verify Kurogane Phase 3 strictly honors fivefold cooldown (and falls back gracefully since all 5 P3 combos contain a pistolShot)
    const kuroProf = getBossAIProfile(KUROGANE_ID)!;
    const kuroStP3 = createBossCombatState(KUROGANE_ID, 3);
    const kuroP3Pick = chooseBossCombo(
      kuroProf,
      kuroStP3,
      makeCtx(),
      () => 0,
      undefined,
      (c) => c.id !== 'kurogane_p3_fivefold_gunfire'
    );
    assert.notEqual(kuroP3Pick.combo.id, 'kurogane_p3_fivefold_gunfire');

    // Verify Kurogane Phase 2 pistol filter strictly avoids pistol combos when non-pistol alternatives exist
    const kuroP2Tune = getBossPhaseTuning(kuroProf, 2);
    const p2HasNonPistol = kuroProf.combos.some(
      (c) => kuroP2Tune.comboIds.includes(c.id) && !c.moves.some((m) => !!m.pistolShot)
    );
    if (p2HasNonPistol) {
      const kuroStP2 = createBossCombatState(KUROGANE_ID, 2);
      const kuroP2Pick = chooseBossCombo(
        kuroProf,
        kuroStP2,
        makeCtx(),
        () => 0,
        undefined,
        (c) => !c.moves.some((m) => !!m.pistolShot)
      );
      assert.equal(
        kuroP2Pick.combo.moves.some((m) => !!m.pistolShot),
        false
      );
    }
  });

  it('4. forcedComboId validates current phase while preserving valid counter combos', () => {
    const kageProf = getBossAIProfile(KAGE_ID)!;
    const kageP1 = createBossCombatState(KAGE_ID, 1);

    // Phase 1 counter IS allowed
    const p1Ctr = chooseBossCombo(kageProf, kageP1, makeCtx(), () => 0.2, 'kage_ctr_p1_iaido_slash');
    assert.equal(p1Ctr.combo.id, 'kage_ctr_p1_iaido_slash');
    assert.equal(p1Ctr.reason, 'forced_counter');

    // Phase 3 counter MUST be rejected while in Phase 1
    const p1Blocked = chooseBossCombo(kageProf, kageP1, makeCtx(), () => 0.2, 'kage_ctr_p3_abyss_thunder');
    assert.notEqual(p1Blocked.combo.id, 'kage_ctr_p3_abyss_thunder');
    assert.ok(getBossPhaseTuning(kageProf, 1).comboIds.includes(p1Blocked.combo.id));
  });

  it('5. selection gracefully recovers when filter leaves 1 or 0 candidates (never stalls or throws)', () => {
    const prof = getBossAIProfile(TAKESHI_ID)!;
    const ph2 = getBossPhaseTuning(prof, 2);
    const st = createBossCombatState(TAKESHI_ID, 2);
    const onlyId = ph2.comboIds[0];

    // Even if st.lastComboId === onlyId, single eligible combo must still be returned safely
    st.lastComboId = onlyId;
    const singlePick = chooseBossCombo(prof, st, makeCtx(), () => 0, undefined, (c) => c.id === onlyId);
    assert.equal(singlePick.combo.id, onlyId);

    // If filter excludes EVERYTHING, fall back cleanly to phase pool (excluding lastComboId when possible)
    st.lastComboId = onlyId;
    const fallbackPick = chooseBossCombo(prof, st, makeCtx(), () => 0, undefined, () => false);
    assert.ok(ph2.comboIds.includes(fallbackPick.combo.id));
    assert.notEqual(fallbackPick.combo.id, onlyId);
  });

  it('6. Firecracker interrupt clears bossAI combo state, scheduled timers, and active boss states', () => {
    const prof = getBossAIProfile(SUIGETSU_ID)!;
    const st = createBossCombatState(SUIGETSU_ID, 2);
    chooseBossCombo(prof, st, makeCtx(), () => 0.2);
    st.defenseState = 'perfect_deflect';
    st.defenseTimer = 0.4;
    st.pendingReposition = true;

    const owner = { id: 'suigetsu_mock' };
    const timers = new SimTimerScheduler();
    let fired = false;
    timers.schedule(() => {
      fired = true;
    }, 0.15, owner);

    onBossInterrupt(st, 'firecracker');
    timers.clearOwner(owner);
    timers.step(1.0);

    assert.equal(st.activeComboId, null);
    assert.equal(st.activeBranchId, null);
    assert.equal(st.stepIdx, 0);
    assert.equal(st.defenseState, 'none');
    assert.equal(st.defenseTimer, 0);
    assert.equal(st.pendingReposition, false);
    assert.equal(st.lastDecisionReason, 'interrupt:firecracker');
    assert.equal(fired, false);

    // Verify engine.ts Firecracker handler wires onBossInterrupt, simTimers.clearOwner, and active-state cleanup
    const engineSrc = fs.readFileSync(path.resolve('src/game/engine.ts'), 'utf8');
    const fcStart = engineSrc.indexOf('if (t.i === 4)');
    const fcEnd = engineSrc.indexOf('// [7] Divine Abduction', fcStart);
    assert.ok(fcStart > 0 && fcEnd > fcStart);
    const fcBlock = engineSrc.slice(fcStart, fcEnd);
    assert.ok(fcBlock.includes('simTimers.clearOwner(u);'));
    assert.ok(fcBlock.includes("onBossInterrupt(u.bossAI, 'firecracker');"));
    assert.ok(fcBlock.includes('u.takeshiPendingFakeSheath = 0;'));
    assert.ok(fcBlock.includes('u.goroChargeYaw = undefined;'));
    assert.ok(fcBlock.includes('u.goroKanaboEmbedT = 0;'));
    assert.ok(fcBlock.includes('u.kuroganeIronFortress = 0;'));
    assert.ok(fcBlock.includes('clearShinobuShadowClones();'));
    // Persistent phase adaptation must remain intact
    assert.ok(fcBlock.includes('u.takeshiFirecrackerPhase = u.phase;'));
    assert.ok(fcBlock.includes('u.kageFirecrackerPhase = u.phase;'));
  });

  it('7. per-boss recovery scaling (Kurogane, Goro, Takeshi) is no longer clipped at 1.55 / 1.75', () => {
    const kuroProf = getBossAIProfile(KUROGANE_ID)!;
    const kuroSt = createBossCombatState(KUROGANE_ID, 3);
    const kuroMaxMove = { ...kuroProf.combos[0].moves[0], heavy: true, peril: 3 as const, pistolShot: true };
    const kuroHighRec = computeKuroganeRecoveryScale([kuroMaxMove, kuroMaxMove, kuroMaxMove, kuroMaxMove], true, 0.92);
    const kuroMidRec = 1.55;
    assert.ok(kuroHighRec > kuroMidRec, `Expected Kurogane max scale > 1.55, got ${kuroHighRec}`);

    const cdHigh = computeBossRecoveryCooldown(kuroProf, kuroSt, kuroHighRec, 'whiff', () => 0.9);
    const cdClippedRef = computeBossRecoveryCooldown(kuroProf, kuroSt, kuroMidRec, 'whiff', () => 0.9);
    assert.ok(cdHigh > cdClippedRef, `Expected Kurogane high recovery (${cdHigh}) > old 1.55 clamp (${cdClippedRef})`);
    assert.ok(cdHigh > 1.75, `Expected Kurogane whiff+high-posture recovery (${cdHigh}) to exceed old 1.75 cap`);

    // Verify Takeshi and Goro high scales also produce distinct longer cooldowns than 1.55
    const takProf = getBossAIProfile(TAKESHI_ID)!;
    const takSt = createBossCombatState(TAKESHI_ID, 2);
    const takScale = computeTakeshiRecoveryScale([kuroMaxMove, kuroMaxMove, kuroMaxMove, kuroMaxMove, kuroMaxMove], true, 0.85);
    assert.ok(takScale > 1.55);
    assert.ok(
      computeBossRecoveryCooldown(takProf, takSt, takScale, 'whiff', () => 0.5) >
        computeBossRecoveryCooldown(takProf, takSt, 1.55, 'whiff', () => 0.5)
    );

    const goroProf = getBossAIProfile(GORO_ID)!;
    const goroSt = createBossCombatState(GORO_ID, 2);
    const goroScale = computeGoroRecoveryScale([kuroMaxMove, kuroMaxMove, kuroMaxMove], true, 0.85);
    assert.ok(goroScale > 1.55);
    assert.ok(
      computeBossRecoveryCooldown(goroProf, goroSt, goroScale, 'whiff', () => 0.5) >
        computeBossRecoveryCooldown(goroProf, goroSt, 1.55, 'whiff', () => 0.5)
    );
  });

  it('8. legacy rangedKind is properly gated by phase, active attacks, recovery, and special cooldowns', () => {
    // Shogun Kage: NO sky lightning bolts in Phase 1; allowed in Phase 2+ when idle & off cooldown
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

    // Suigetsu: blocked during non-peril active attacks, queued combos, and post-blink delay
    assert.equal(
      canFireLegacyBossRanged(SUIGETSU_ID, 'orb', {
        phase: 1,
        hasActiveAttack: true,
        queuedCount: 0,
        recoveryTimer: 0,
        specialCd: 0,
      }),
      false
    );
    assert.equal(
      canFireLegacyBossRanged(SUIGETSU_ID, 'orb', {
        phase: 1,
        hasActiveAttack: false,
        queuedCount: 0,
        recoveryTimer: 0,
        specialCd: 0,
        postBlinkCd: 0.25,
      }),
      false
    );
    assert.equal(
      canFireLegacyBossRanged(SUIGETSU_ID, 'orb', {
        phase: 1,
        hasActiveAttack: false,
        queuedCount: 0,
        recoveryTimer: 0,
        specialCd: 0,
        postBlinkCd: 0,
      }),
      true
    );

    // All ranged bosses respect recoveryTimer and specialCd
    for (const id of [SUIGETSU_ID, KAIEN_ID, SHINOBU_ID, HOMURA_ID, HAYATE_ID, OBORO_ID, KAGE_ID]) {
      const kind = MAIN_BOSS_MAP[id].tactics.rangedKind;
      assert.ok(kind);
      assert.equal(
        canFireLegacyBossRanged(id, kind, {
          phase: 2,
          hasActiveAttack: false,
          queuedCount: 0,
          recoveryTimer: 0.4,
          specialCd: 0,
        }),
        false
      );
      assert.equal(
        canFireLegacyBossRanged(id, kind, {
          phase: 2,
          hasActiveAttack: false,
          queuedCount: 0,
          recoveryTimer: 0,
          specialCd: 1.2,
        }),
        false
      );
    }

    // Melee-only bosses remain excluded
    for (const id of [TAKESHI_ID, GORO_ID, KUROGANE_ID]) {
      assert.equal(
        canFireLegacyBossRanged(id, 'orb', {
          phase: 2,
          hasActiveAttack: false,
          queuedCount: 0,
          recoveryTimer: 0,
          specialCd: 0,
        }),
        false
      );
    }
  });

  it('9. recovery timer decrements faithfully and active combos are never mutated arbitrarily mid-execution', () => {
    const prof = getBossAIProfile(KAGE_ID)!;
    const st = createBossCombatState(KAGE_ID, 2);
    const chosen = chooseBossCombo(prof, st, makeCtx(), () => 0.15);
    const startedId = st.activeComboId;
    assert.equal(startedId, chosen.combo.id);

    // Stepping into queued move keeps the same active combo until end or interrupt
    if (chosen.queuedMoves.length > 0) {
      const next = chooseBossComboBranch(prof, st, 0, 'hit', makeCtx(), chosen.queuedMoves[0], () => 0.999);
      assert.equal(next.endCombo, false);
      assert.equal(st.activeComboId, startedId);
      assert.equal(next.move, chosen.queuedMoves[0]);
    }

    // Finishing with no queued move cleanly clears activeComboId and sets recoveryTimer
    const end = chooseBossComboBranch(prof, st, 99, 'hit', makeCtx(), null, () => 0.999);
    assert.equal(end.endCombo, true);
    assert.equal(st.activeComboId, null);
    const rec = computeBossRecoveryCooldown(prof, st, end.recoveryMul, 'hit', () => 0.5);
    assert.ok(rec > 0);
    tickBossCombatState(st, rec * 0.4);
    assert.ok(st.recoveryTimer > 0);
    tickBossCombatState(st, rec);
    assert.equal(st.recoveryTimer, 0);
  });

  it('10. preserves all approved combos and special attacks across all 10 Main Bosses', () => {
    for (const id of ALL_TEN_BOSS_IDS) {
      const prof = getBossAIProfile(id)!;
      assert.ok(prof.combos.length >= 6, `${id} unexpectedly lost combos (${prof.combos.length})`);
      assert.ok(prof.counterComboIds.length >= 2, `${id} unexpectedly lost counters (${prof.counterComboIds.length})`);
      for (const ph of prof.phases) {
        assert.ok(ph.comboIds.length >= 3, `${id} p${ph.phase} has too few combos (${ph.comboIds.length})`);
      }
    }

    // Confirm engine.ts and foeUpdateController.ts no longer contain manual premature lastComboId overwrites inside the 10-boss selector blocks
    const engineSrc = fs.readFileSync(path.resolve('src/game/engine.ts'), 'utf8');
    const foeUpdateSrc = fs.readFileSync(path.resolve('src/game/enemies/foeUpdateController.ts'), 'utf8');
    for (const [label, src] of [
      ['engine.ts', engineSrc],
      ['foeUpdateController.ts', foeUpdateSrc],
    ] as const) {
      assert.equal(src.includes("u.bossAI.lastComboId = 'takeshi_p2_crimson_tempest'"), false, `${label} premature takeshi_p2 overwrite`);
      assert.equal(src.includes("u.bossAI.lastComboId = 'goro_p2_wrath_of_cursed_giant'"), false, `${label} premature goro_p2 overwrite`);
      assert.equal(src.includes('u.bossAI.lastComboId = chosen.combo.id;'), false, `${label} premature chosen.combo overwrite`);
    }
  });
});
