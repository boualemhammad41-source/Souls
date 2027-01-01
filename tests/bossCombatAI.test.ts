import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installMockLocalStorage } from './helpers/mockStorage.ts';
import {
  BOSS_AI_IDS,
  BOSS_AI_PROFILES,
  getBossAIProfile,
  getBossPhaseTuning,
  getExpectedBossRoster,
  isBossAITarget,
  createBossCombatState,
  resetBossCombatState,
  tickBossCombatState,
  observeBossPlayerAction,
  onBossInterrupt,
  onBossPhaseChange,
  onBossTargetLost,
  evaluateBossDefense,
  chooseBossCombo,
  chooseBossComboBranch,
  computeBossRecoveryCooldown,
  setBossAIDebugEnabled,
  getBossAIDebugLog,
  type BossDecisionContext,
  type BossDefenseEvalContext,
} from '../src/game/enemies/bosses/bossCombatAI.ts';
import { MAIN_BOSSES } from '../src/game/enemies/mainBosses.ts';
import { ALL_MINI_BOSSES, MINI_BOSSES } from '../src/game/enemies/miniBosses.ts';
import { POST_BOSS_MINI_BOSSES } from '../src/game/enemies/postBossEncounters.ts';
import { TY } from '../src/game/combat/combat.ts';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import { hydrateSave, writeSlotSave, readSlotSave } from '../src/game/narrative/saveSlots.ts';

function makeRng(seq: number[]): () => number {
  let i = 0;
  return () => {
    const v = seq[i % seq.length];
    i++;
    return v;
  };
}

function makeDecisionCtx(overrides: Partial<BossDecisionContext> = {}): BossDecisionContext {
  return {
    distance: 2.2,
    reach: 2.5,
    facingCos: 0.95,
    hasLOS: true,
    playerAirborne: false,
    playerAttacking: false,
    playerGuarding: false,
    playerBlockTime: 0,
    playerRetreating: false,
    playerHealing: false,
    playerWhiffRecent: false,
    playerHpRatio: 1,
    playerPoRatio: 0,
    enemyHpRatio: 1,
    enemyPoRatio: 0,
    phase: 1,
    arenaSpaceBehind: 6,
    arenaSpaceFront: 6,
    nearArenaEdge: false,
    ...overrides,
  };
}

function makeDefenseCtx(overrides: Partial<BossDefenseEvalContext> = {}): BossDefenseEvalContext {
  return {
    isFrontHit: true,
    isCounter: false,
    isSweepPunish: false,
    isPerilous: false,
    isNoBounce: false,
    isHeavyPlayerAtk: false,
    playerPower: 1.0,
    attackDmg: 16,
    inActiveSwing: false,
    inRecovery: false,
    isBroken: false,
    isShocked: false,
    isHurt: false,
    hasLOS: true,
    enemyPoRatio: 0.1,
    distance: 2.0,
    ...overrides,
  };
}

describe('Boss & Mini-Boss Independent Combat AI (All 40 Targets)', () => {
  let storageMock: ReturnType<typeof installMockLocalStorage>;

  beforeEach(() => {
    storageMock = installMockLocalStorage();
    setBossAIDebugEnabled(false);
  });

  afterEach(() => {
    setBossAIDebugEnabled(false);
    storageMock.restore();
  });

  it('covers all 10 Main Bosses, 20 Core Mini-Bosses, and 10 Post-Boss Mini-Bosses without altering roster IDs', () => {
    assert.equal(MAIN_BOSSES.length, 10);
    assert.equal(MINI_BOSSES.length, 20);
    assert.equal(POST_BOSS_MINI_BOSSES.length, 10);
    assert.equal(ALL_MINI_BOSSES.length, 30);

    const roster = getExpectedBossRoster();
    assert.equal(roster.allIds.length, 40);
    assert.equal(BOSS_AI_IDS.length, 40);

    for (const id of roster.allIds) {
      assert.equal(isBossAITarget(id), true, `Missing AI profile for ${id}`);
      assert.ok(TY[id], `Enemy registry TY must still contain ${id}`);
      const prof = getBossAIProfile(id);
      assert.ok(prof, `getBossAIProfile(${id}) returned null`);
    }

    // Ensure regular enemies are NOT captured by the boss AI system
    for (const regId of ['sam', 'spear', 'dual', 'archer_sniper', 'beast_wolf', 'training_dummy']) {
      assert.equal(isBossAITarget(regId), false, `Regular enemy ${regId} must not use BossAI`);
    }
  });

  it('gives every single one of the 40 targets a unique defensive parameter signature', () => {
    const signatures = new Set<string>();
    for (const id of BOSS_AI_IDS) {
      const d = BOSS_AI_PROFILES[id].defense;
      const sig = [
        d.defensiveFrequency,
        d.normalBlockChance,
        d.perfectDeflectChance,
        d.perfectDeflectWindow,
        d.defenseCooldown,
        d.posturePressure,
        d.blockPosturePressure,
        d.blockSelfPostureCost,
        d.perfectDeflectPosturePressure,
        d.perfectDeflectSelfPostureCost,
      ].join('|');
      assert.equal(signatures.has(sig), false, `Duplicate identical defense profile detected on ${id}`);
      signatures.add(sig);
    }
    assert.equal(signatures.size, 40);
  });

  it('provides 4-6 distinct combos per Main Boss phase and 3-5 per Mini-Boss phase with valid MoveKeys', () => {
    for (const id of BOSS_AI_IDS) {
      const prof = BOSS_AI_PROFILES[id];
      const comboIds = new Set(prof.combos.map((c) => c.id));
      assert.equal(comboIds.size, prof.combos.length, `Duplicate combo id in ${id}`);

      for (const pt of prof.phases) {
        if (prof.isMainBoss) {
          assert.ok(pt.comboIds.length >= 4 && pt.comboIds.length <= 6, `${id} phase ${pt.phase} has ${pt.comboIds.length} combos (expected 4-6)`);
        } else {
          assert.ok(pt.comboIds.length >= 3 && pt.comboIds.length <= 5, `${id} phase ${pt.phase} has ${pt.comboIds.length} combos (expected 3-5)`);
        }
        for (const cid of pt.comboIds) {
          assert.ok(comboIds.has(cid), `${id} phase ${pt.phase} references missing combo ${cid}`);
        }
      }

      for (const combo of prof.combos) {
        assert.ok(combo.moves.length >= 1 && combo.moves.length <= 5, `${id}/${combo.id} move length ${combo.moves.length}`);
        for (const mv of combo.moves) {
          assert.ok(mv.w > 0 && mv.a > 0 && mv.r > 0, `${id}/${combo.id} has non-positive timing`);
          assert.equal(mv.from.length, 5, `${id}/${combo.id} from pose must have 5 DOF`);
          assert.equal(mv.to.length, 5, `${id}/${combo.id} to pose must have 5 DOF`);
          assert.ok(Number.isFinite(mv.dm) && mv.dm > 0, `${id}/${combo.id} damage invalid`);
          assert.ok(Number.isFinite(mv.po) && mv.po >= 0, `${id}/${combo.id} posture invalid`);
        }
      }
    }
  });

  it('changes Main Boss combo pool, aggression, defense, and posture pressure across phases', () => {
    for (const mb of MAIN_BOSSES) {
      const prof = BOSS_AI_PROFILES[mb.id];
      const p1 = getBossPhaseTuning(prof, 1);
      const p2 = getBossPhaseTuning(prof, 2);
      assert.notDeepEqual(p1.comboIds, p2.comboIds, `${mb.id} phase 2 must have distinct combos`);
      assert.ok(p2.aggressionMul > p1.aggressionMul);
      assert.ok(p2.posturePressureMul > p1.posturePressureMul);
      assert.ok(p2.recoveryMul < p1.recoveryMul);
      assert.ok(p2.perfectDeflectDelta > p1.perfectDeflectDelta);
      if (prof.phaseCount >= 3) {
        const p3 = getBossPhaseTuning(prof, 3);
        assert.notDeepEqual(p2.comboIds, p3.comboIds, `${mb.id} phase 3 must have distinct combos`);
        assert.ok(p3.aggressionMul > p2.aggressionMul);
        assert.ok(p3.posturePressureMul > p2.posturePressureMul);
      }
    }
  });

  it('enforces mutual posture exchange on Normal Block (both player and boss posture rise, boss rise < player rise) for all 40 targets', () => {
    const sampleLightCosts: number[] = [];
    for (const id of BOSS_AI_IDS) {
      const prof = BOSS_AI_PROFILES[id];
      const stLight = createBossCombatState(id, 1);
      const resLight = evaluateBossDefense(prof, stLight, makeDefenseCtx({ isHeavyPlayerAtk: false }), makeRng([0.0, 0.99, 0.99]));
      assert.equal(resLight.result, 'normal_block', `${id} expected normal_block`);
      assert.equal(resLight.dmgMul, 0, `${id} normal block should prevent direct normal melee HP damage`);
      assert.ok(resLight.playerPostureDelta > 0, `${id} player posture must rise on normal block`);
      assert.ok(resLight.enemyPostureDelta > 0, `${id} boss/mini-boss posture must rise on normal block (never zero!)`);
      assert.ok(resLight.enemyPostureDelta < resLight.playerPostureDelta, `${id} boss posture rise must be smaller than player posture pressure`);
      sampleLightCosts.push(resLight.playerPostureDelta);

      const stHeavy = createBossCombatState(id, 1);
      const resHeavy = evaluateBossDefense(prof, stHeavy, makeDefenseCtx({ isHeavyPlayerAtk: true, playerPower: 1.2 }), makeRng([0.0, 0.99, 0.99]));
      assert.equal(resHeavy.result, 'normal_block');
      assert.ok(resHeavy.enemyPostureDelta > resLight.enemyPostureDelta, `${id} heavy attack should cost boss more posture on block`);
    }
    // Verify enemy posture pressure actually differs between archetypes (e.g. Goro vs Shinobu)
    assert.ok(new Set(sampleLightCosts).size >= 15, 'Expected substantial per-enemy posture exchange variation');
  });

  it('enforces distinct Perfect Deflect mechanics with mutual posture cost, cooldowns, and non-continuous cap', () => {
    const shogunProf = BOSS_AI_PROFILES['boss'];
    const stBlock = createBossCombatState('boss', 1);
    const blk = evaluateBossDefense(shogunProf, stBlock, makeDefenseCtx(), makeRng([0.0, 0.99, 0.99]));

    const stDef = createBossCombatState('boss', 1);
    const defl = evaluateBossDefense(shogunProf, stDef, makeDefenseCtx(), makeRng([0.0, 0.01, 0.01]));
    assert.equal(blk.result, 'normal_block');
    assert.equal(defl.result, 'perfect_deflect');
    assert.equal(defl.dmgMul, 0);
    assert.ok(defl.playerPostureDelta > blk.playerPostureDelta, 'Perfect Deflect must apply more player posture pressure than Normal Block');
    assert.ok(defl.enemyPostureDelta > 0, 'Perfect Deflect must apply small non-zero enemy balance cost');
    assert.ok(defl.enemyPostureDelta < blk.enemyPostureDelta, 'Perfect Deflect self posture cost must be smaller than Normal Block self cost');
    assert.ok(defl.stunPlayer > blk.stunPlayer, 'Perfect Deflect must stagger player longer than Normal Block');
    assert.ok(defl.defenseCooldownApplied > blk.defenseCooldownApplied, 'Perfect Deflect must carry a distinct longer defense cooldown');

    // Immediately attempting to defend again must be rejected by defenseCooldown
    const blockedByCd = evaluateBossDefense(shogunProf, stDef, makeDefenseCtx(), makeRng([0.0, 0.0, 0.0]));
    assert.equal(blockedByCd.result, 'none');
    assert.equal(blockedByCd.reason, 'defense_cooldown');

    // Even right as each cooldown finishes, consecutiveDeflectCap prevents infinite continuous deflects
    for (let i = 0; i < shogunProf.defense.consecutiveDeflectCap; i++) {
      tickBossCombatState(stDef, stDef.defenseCd + 0.01);
      evaluateBossDefense(shogunProf, stDef, makeDefenseCtx(), makeRng([0.0, 0.01, 0.99]));
    }
    tickBossCombatState(stDef, stDef.defenseCd + 0.01);
    const capped = evaluateBossDefense(shogunProf, stDef, makeDefenseCtx(), makeRng([0.0, 0.0, 0.99]));
    assert.notEqual(capped.result, 'perfect_deflect', 'Consecutive deflect cap must stop infinite Perfect Deflect chains');
  });

  it('never defends hits from behind, broken, shocked, hurt, mid-active-swing, no LOS, counter, or Perilous attacks', () => {
    const prof = BOSS_AI_PROFILES['mboss_aokiba'];
    const invalidCases: Array<[string, Partial<BossDefenseEvalContext>]> = [
      ['hit_from_behind', { isFrontHit: false }],
      ['no_los', { hasLOS: false }],
      ['enemy_broken', { isBroken: true }],
      ['enemy_shocked', { isShocked: true }],
      ['enemy_hurt', { isHurt: true }],
      ['mid_active_swing', { inActiveSwing: true }],
      ['counter', { isCounter: true }],
      ['sweep_punish', { isSweepPunish: true }],
      ['perilous', { isPerilous: true }],
    ];
    for (const [label, patch] of invalidCases) {
      const st = createBossCombatState(prof.id, 1);
      const res = evaluateBossDefense(prof, st, makeDefenseCtx(patch), makeRng([0.0, 0.0, 0.0]));
      assert.equal(res.result, 'none', `Boss must NOT defend when ${label}`);
    }
  });

  it('adapts combo choice & mid-combo branching deterministically to observed combat state and avoids immediate repeats', () => {
    const prof = BOSS_AI_PROFILES['boss'];
    const st = createBossCombatState('boss', 1);

    // First choice
    const first = chooseBossCombo(prof, st, makeDecisionCtx(), makeRng([0.1]));
    assert.ok(first.combo.moves.length >= 1);
    assert.equal(st.lastComboId, first.combo.id);

    // Test mid-combo branching on 'blocked' at step 0 for Shogun iaido chain
    const iaido = prof.combos.find((c) => c.id === 'boss_p1_iaido_chain')!;
    st.activeComboId = iaido.id;
    st.stepIdx = 0;
    const brBlocked = chooseBossComboBranch(
      prof,
      st,
      0,
      'blocked',
      makeDecisionCtx({ distance: 2.4, reach: 2.4 }),
      iaido.moves[1],
      makeRng([0.05])
    );
    assert.equal(brBlocked.branchId, 'b_blk_thrust');
    assert.equal(brBlocked.move?.peril, 3, 'Blocked opener should branch into Mikiri-able thrust');

    // Observe repeated deflects past minimum observation threshold -> chooses anti-deflect timing/mixup
    for (let i = 0; i < 6; i++) observeBossPlayerAction(st, 'deflect');
    const adaptChoice = chooseBossCombo(prof, st, makeDecisionCtx(), makeRng([0.55]));
    assert.equal(adaptChoice.reason, 'anti_deflect_mix');

    // Heal punish reaction
    const healChoice = chooseBossCombo(prof, st, makeDecisionCtx({ playerHealing: true }), makeRng([0.2]));
    assert.equal(healChoice.reason, 'heal_punish');

    // Airborne anti-air reaction
    const airChoice = chooseBossCombo(prof, st, makeDecisionCtx({ playerAirborne: true }), makeRng([0.2]));
    assert.equal(airChoice.reason, 'anti_air');

    // Retreating gap-close reaction
    const retChoice = chooseBossCombo(prof, st, makeDecisionCtx({ playerRetreating: true, distance: 4.0 }), makeRng([0.2]));
    assert.equal(retChoice.reason, 'gap_close');

    // Whiff recovery cooldown must be longer than hit recovery cooldown
    const recHit = computeBossRecoveryCooldown(prof, st, 1.0, 'hit', makeRng([0.5]));
    const recWhiff = computeBossRecoveryCooldown(prof, st, 1.0, 'whiff', makeRng([0.5]));
    assert.ok(recWhiff > recHit, 'Whiffed combo must expose a longer punish window than hit combo');
  });

  it('safely clears queued combo/branch/defense state on interrupt, phase change, target loss, and reset', () => {
    const prof = BOSS_AI_PROFILES['mboss_kasumi'];
    const st = createBossCombatState('mboss_kasumi', 1);
    chooseBossCombo(prof, st, makeDecisionCtx(), makeRng([0.1]));
    st.defenseState = 'blocking';
    st.defenseTimer = 0.2;
    st.pendingReposition = true;

    onBossInterrupt(st, 'stagger');
    assert.equal(st.activeComboId, null);
    assert.equal(st.activeBranchId, null);
    assert.equal(st.stepIdx, 0);
    assert.equal(st.defenseState, 'none');
    assert.equal(st.pendingReposition, false);

    chooseBossCombo(prof, st, makeDecisionCtx(), makeRng([0.1]));
    onBossPhaseChange(st, 2);
    assert.equal(st.phase, 2);
    assert.equal(st.activeComboId, null);
    assert.equal(st.lastComboId, null);
    assert.equal(st.recentComboIds.length, 0);

    chooseBossCombo(prof, st, makeDecisionCtx(), makeRng([0.1]));
    onBossTargetLost(st);
    assert.equal(st.activeComboId, null);
    assert.equal(st.defenseState, 'none');

    resetBossCombatState(st, 1);
    assert.equal(st.phase, 1);
    assert.equal(st.obsTotal, 0);
  });

  it('never leaks ephemeral bossAI combat state into SaveState persistence', () => {
    const sv = defaultSave();
    writeSlotSave(0, sv);
    const loaded = readSlotSave(0);
    assert.ok(loaded);
    const hydrated = hydrateSave(JSON.stringify(loaded));
    assert.equal('bossAI' in hydrated, false);
    assert.equal('activeComboId' in hydrated, false);
    assert.equal('defenseState' in hydrated, false);
    assert.equal('consecutiveDeflects' in hydrated, false);
  });

  it('keeps dev debug trace disabled with zero overhead by default and records cleanly when enabled', () => {
    const st = createBossCombatState('oni', 1);
    chooseBossCombo(BOSS_AI_PROFILES['oni'], st, makeDecisionCtx(), makeRng([0.2]));
    assert.equal(getBossAIDebugLog().length, 0, 'Debug log must stay empty when disabled');

    setBossAIDebugEnabled(true);
    chooseBossCombo(BOSS_AI_PROFILES['oni'], st, makeDecisionCtx(), makeRng([0.4]));
    assert.ok(getBossAIDebugLog().length >= 1, 'Debug log must capture trace events when enabled');
    setBossAIDebugEnabled(false);
    assert.equal(getBossAIDebugLog().length, 0, 'Disabling debug log must clear buffered events');
  });
});
