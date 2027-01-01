import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installMockLocalStorage } from './helpers/mockStorage.ts';
import { MAIN_BOSS_MAP } from '../src/game/enemies/mainBosses.ts';
import {
  BOSS_AI_PROFILES,
  getBossPhaseTuning,
  createBossCombatState,
  tickBossCombatState,
  observeBossPlayerAction,
  onBossPhaseChange,
  onBossInterrupt,
  onBossTargetLost,
  evaluateBossDefense,
  chooseBossCombo,
  chooseBossComboBranch,
  type BossDecisionContext,
  type BossDefenseEvalContext,
} from '../src/game/enemies/bosses/bossCombatAI.ts';
import {
  TAKESHI_ID,
  TAKESHI_SPECIAL_IDS,
  TAKESHI_SPECIALS,
  TAKESHI_COUNTERS,
  TAKESHI_PERILOUS,
  TAKESHI_PHASE_TRANSITION_DUR,
  TAKESHI_PERIL_MIN_GAP,
  TAKESHI_PHASE2_MIKIRI_PO_BONUS,
  TAKESHI_OPENER_FEINT_DELAY,
  TAKESHI_SMOKE_BLIND_DUR,
  buildTakeshiCombosAndPhases,
  getTakeshiCounterComboId,
  chooseTakeshiPhase2Opening,
  selectTakeshiSpecial,
  selectTakeshiPerilous,
  shouldTakeshiPunishHeal,
  chooseTakeshiRetreatReaction,
  getTakeshiPostureBand,
  computeTakeshiRecoveryScale,
  computeTakeshiSheathDeflectPoMul,
  pickTakeshiWindBladeAxis,
  getTakeshiWindPiercerBridge,
  getTakeshiDoubleToolPursuit,
  shouldTakeshiFakeSheath,
  shouldTakeshiDelayOpener,
} from '../src/game/enemies/bosses/takeshiAI.ts';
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
    distance: 2.1,
    reach: 2.35,
    facingCos: 0.96,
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

describe('Takeshi — Master of Aokiba Winds (mboss_aokiba) Combat Design Verification', () => {
  let storageMock: ReturnType<typeof installMockLocalStorage>;

  beforeEach(() => {
    storageMock = installMockLocalStorage();
  });

  afterEach(() => {
    storageMock.restore();
  });

  it('preserves mboss_aokiba identity, 2 lives, location, loot, and removes generic homing tessen orbs / slam wave', () => {
    const def = MAIN_BOSS_MAP[TAKESHI_ID];
    assert.ok(def, 'mboss_aokiba must remain in MAIN_BOSS_MAP');
    assert.equal(def.id, 'mboss_aokiba');
    assert.equal(def.regionId, 'aokiba_hamlet');
    assert.equal(def.enemy.lives, 2);
    assert.equal(def.sealId, 'seal_aokiba');
    assert.equal(def.loot.artUnlock, 'ashina_cross');
    assert.equal(def.tactics.rangedKind, undefined, 'Must not fire generic homing tessen orbs');
    assert.equal(def.tactics.slamWave, false, 'Must not trigger generic slam wave');
    assert.equal(def.tactics.leapChance, 0, 'Must not perform standalone random aerial leaps');
  });

  it('defines all 6 approved Phase 1 iaido combos (no dual blades) and all 6 approved Phase 2 dual-blade combos', () => {
    const prof = BOSS_AI_PROFILES[TAKESHI_ID];
    assert.ok(prof);
    assert.equal(prof.phaseCount, 2);

    const p1 = getBossPhaseTuning(prof, 1);
    const p2 = getBossPhaseTuning(prof, 2);
    assert.deepEqual(p1.comboIds, [
      'takeshi_p1_silent_draw',
      'takeshi_p1_crescent_cross',
      'takeshi_p1_wind_piercer',
      'takeshi_p1_four_petals',
      'takeshi_p1_crimson_wind_blade',
      'takeshi_p1_master_of_gale',
    ]);
    assert.deepEqual(p2.comboIds, [
      'takeshi_p2_twin_crescent',
      'takeshi_p2_crimson_dance',
      'takeshi_p2_gale_breaker',
      'takeshi_p2_storm_spiral',
      'takeshi_p2_scarlet_pursuit',
      'takeshi_p2_crimson_tempest',
    ]);

    const comboById = (id: string) => prof.combos.find((c) => c.id === id)!;

    // Phase 1 MUST use iaido katana only (m: 0) and zero dual-blade modes (m: 1 | 2)
    for (const cid of p1.comboIds) {
      const c = comboById(cid);
      for (const mv of c.moves) {
        assert.equal(mv.m ?? 0, 0, `Phase 1 combo ${cid} must not use dual blades`);
        assert.ok(mv.peril !== 1 && mv.peril !== 4, `Phase 1 combo ${cid} must not use slam or lightning perilous`);
      }
    }

    // Specific Phase 1 combo checks (Hit Events, steps, feints, wind blade)
    assert.equal(comboById('takeshi_p1_silent_draw').moves.length, 1);
    assert.equal(comboById('takeshi_p1_crescent_cross').moves.length, 2);
    assert.ok(comboById('takeshi_p1_crescent_cross').moves[1].stepBack! > 0);
    assert.equal(comboById('takeshi_p1_wind_piercer').moves.length, 2);
    assert.ok(comboById('takeshi_p1_wind_piercer').moves[1].sideStep);
    assert.equal(comboById('takeshi_p1_four_petals').moves.length, 3);
    assert.ok(comboById('takeshi_p1_four_petals').moves[2].feintPause! > 0);
    assert.ok(comboById('takeshi_p1_crimson_wind_blade').moves[1].windBlade);
    assert.ok(comboById('takeshi_p1_crimson_wind_blade').moves[1].stepBack! > 0);
    assert.equal(comboById('takeshi_p1_master_of_gale').moves.length, 4);
    assert.ok(comboById('takeshi_p1_master_of_gale').moves[3].feintPause! > 0);

    // Phase 2 MUST use dual-blade alternating/simultaneous strikes and zero slam/lightning perilous
    for (const cid of p2.comboIds) {
      const c = comboById(cid);
      const usesDual = c.moves.some((mv) => mv.m === 1 || mv.m === 2);
      assert.equal(usesDual, true, `Phase 2 combo ${cid} must use dual blades`);
      for (const mv of c.moves) {
        assert.ok(mv.peril !== 1 && mv.peril !== 4, `Phase 2 combo ${cid} must not use slam or lightning perilous`);
      }
    }

    // Specific Phase 2 combo Hit Event checks (never merged!)
    assert.equal(comboById('takeshi_p2_twin_crescent').moves.length, 3);
    assert.equal(comboById('takeshi_p2_crimson_dance').moves.length, 4);
    assert.ok(comboById('takeshi_p2_crimson_dance').moves[3].sideStep);
    assert.equal(comboById('takeshi_p2_gale_breaker').moves.length, 4);
    assert.ok(comboById('takeshi_p2_gale_breaker').moves[3].windBlade);
    assert.equal(comboById('takeshi_p2_storm_spiral').moves.length, 5);
    assert.equal(comboById('takeshi_p2_scarlet_pursuit').moves.length, 3);
    assert.ok(comboById('takeshi_p2_scarlet_pursuit').moves[1].sideStep);
    assert.equal(comboById('takeshi_p2_crimson_tempest').moves.length, 5);
    assert.ok(comboById('takeshi_p2_crimson_tempest').moves[3].hopUp! > 0, 'Crimson Tempest hop must be part of combo');
    assert.equal(comboById('takeshi_p2_crimson_tempest').moves[4].windWave, 'forward');
  });

  it('defines all 4 approved Special Attacks with independent cooldowns, LOS gating, and anti-repeat', () => {
    assert.deepEqual([...TAKESHI_SPECIAL_IDS], [
      'sp_crimson_wind_blade',
      'sp_twin_cyclone',
      'sp_falling_tempest',
      'sp_crimson_cross',
    ]);
    assert.equal(TAKESHI_SPECIALS.sp_crimson_wind_blade.moves[0].windBlade, true);
    assert.equal(TAKESHI_SPECIALS.sp_twin_cyclone.moves[1].windWave, 'short');
    assert.ok(TAKESHI_SPECIALS.sp_falling_tempest.moves[0].hopUp! > 0);
    assert.equal(TAKESHI_SPECIALS.sp_falling_tempest.moves[0].windWave, 'ground');
    assert.ok(TAKESHI_SPECIALS.sp_falling_tempest.moves.length >= 2, 'Falling Tempest must be a composite sequence, not a standalone aerial hit');
    assert.equal(TAKESHI_SPECIALS.sp_crimson_cross.moves.length, 3);

    // Must respect LOS
    assert.equal(selectTakeshiSpecial(2, 5.0, false, {}, undefined, makeRng([0.1])), null);

    // Must never repeat lastSpecialId back-to-back
    const cds: Record<string, number> = {};
    for (let i = 0; i < 6; i++) {
      const picked = selectTakeshiSpecial(2, 5.0, true, cds, 'sp_twin_cyclone', makeRng([0.0, 0.4, 0.8]));
      assert.ok(picked);
      assert.notEqual(picked.id, 'sp_twin_cyclone');
    }

    // Must respect independent cooldowns
    const allCooling = {
      sp_crimson_wind_blade: 3,
      sp_twin_cyclone: 3,
      sp_falling_tempest: 3,
      sp_crimson_cross: 3,
    };
    assert.equal(selectTakeshiSpecial(2, 5.0, true, allCooling, undefined, makeRng([0.1])), null);
  });

  it('allows ONLY Thrust (peril 3) and Sweep (peril 2) perilous attacks, with two distinct thrusts in Phase 2 and no consecutive perilous chains', () => {
    assert.equal(TAKESHI_PERILOUS.phase1Thrust.moves.length, 1);
    assert.equal(TAKESHI_PERILOUS.phase1Thrust.moves[0].peril, 3);
    assert.equal(TAKESHI_PERILOUS.phase1Sweep.moves.length, 1);
    assert.equal(TAKESHI_PERILOUS.phase1Sweep.moves[0].peril, 2);

    // Phase 2 Thrust: TWO consecutive distinct thrust Hit Events (never merged!)
    assert.equal(TAKESHI_PERILOUS.phase2Thrust.moves.length, 2);
    assert.equal(TAKESHI_PERILOUS.phase2Thrust.moves[0].peril, 3);
    assert.equal(TAKESHI_PERILOUS.phase2Thrust.moves[1].peril, 3);
    assert.notEqual(TAKESHI_PERILOUS.phase2Thrust.moves[0].label, TAKESHI_PERILOUS.phase2Thrust.moves[1].label);

    assert.equal(TAKESHI_PERILOUS.phase2Sweep.moves.length, 1);
    assert.equal(TAKESHI_PERILOUS.phase2Sweep.moves[0].peril, 2);

    // Never chains perilous back-to-back
    assert.equal(selectTakeshiPerilous(1, true, false, true, 5, 2.0, 2.35, makeRng([0.0])), null);
    assert.equal(selectTakeshiPerilous(2, true, true, true, 5, 2.0, 2.35, makeRng([0.0])), null);

    // Conditional selection produces only Thrust or Sweep
    const pickedP2 = selectTakeshiPerilous(2, false, true, true, 4, 2.2, 2.35, makeRng([0.0, 0.1]));
    assert.ok(pickedP2);
    assert.ok(pickedP2.moves.every((m) => m.peril === 2 || m.peril === 3));
  });

  it('enforces Normal Block mutual posture exchange, distinct Perfect Deflect, and phase-matched Counter combos', () => {
    const prof = BOSS_AI_PROFILES[TAKESHI_ID];
    const st1 = createBossCombatState(TAKESHI_ID, 1);

    // Phase 1 Normal Block -> mutual posture exchange + Iaido Punishment counter ONLY
    const blk = evaluateBossDefense(prof, st1, makeDefenseCtx(), makeRng([0.0, 0.99, 0.0, 0.0]));
    assert.equal(blk.result, 'normal_block');
    assert.ok(blk.playerPostureDelta > 0);
    assert.ok(blk.enemyPostureDelta > 0, 'Takeshi Normal Block must also raise Takeshi posture slightly');
    assert.ok(blk.enemyPostureDelta < blk.playerPostureDelta, 'Takeshi posture gain must be smaller than player posture gain');
    assert.equal(blk.counterComboId, TAKESHI_COUNTERS.phase1.id);
    assert.equal(getTakeshiCounterComboId(1), 'takeshi_ctr_iaido_punish');

    // Phase 2 Perfect Deflect -> distinct stronger outcome + Twin Blade Reversal counter ONLY
    const st2 = createBossCombatState(TAKESHI_ID, 2);
    const defl = evaluateBossDefense(prof, st2, makeDefenseCtx(), makeRng([0.0, 0.0, 0.0, 0.0]));
    assert.equal(defl.result, 'perfect_deflect');
    assert.ok(defl.playerPostureDelta > blk.playerPostureDelta);
    assert.ok(defl.enemyPostureDelta > 0);
    assert.ok(defl.enemyPostureDelta < blk.enemyPostureDelta);
    assert.equal(defl.counterComboId, TAKESHI_COUNTERS.phase2.id);
    assert.equal(getTakeshiCounterComboId(2), 'takeshi_ctr_twin_reversal');

    // Respects defense cooldown & non-guaranteed cap
    const blockedByCd = evaluateBossDefense(prof, st2, makeDefenseCtx(), makeRng([0.0, 0.0, 0.0]));
    assert.equal(blockedByCd.result, 'none');
    tickBossCombatState(st2, st2.defenseCd + 0.01);
    const defl2 = evaluateBossDefense(prof, st2, makeDefenseCtx(), makeRng([0.0, 0.0, 0.99]));
    assert.equal(defl2.result, 'perfect_deflect');
    tickBossCombatState(st2, st2.defenseCd + 0.01);
    const capped = evaluateBossDefense(prof, st2, makeDefenseCtx(), makeRng([0.0, 0.0, 0.99]));
    assert.notEqual(capped.result, 'perfect_deflect');
  });

  it('prevents back-to-back combo repeats, gates conditional heal/retreat reactions, and handles posture bands + variable recovery', () => {
    const prof = BOSS_AI_PROFILES[TAKESHI_ID];
    const st = createBossCombatState(TAKESHI_ID, 1);

    let prevId: string | null = null;
    for (let i = 0; i < 12; i++) {
      const choice = chooseBossCombo(prof, st, makeDecisionCtx(), makeRng([i * 0.13]));
      assert.notEqual(choice.combo.id, prevId, 'Takeshi must never repeat the exact same combo back-to-back');
      prevId = choice.combo.id;
    }

    // Conditional heal punishment: never far / no LOS / during recovery / guaranteed
    assert.equal(shouldTakeshiPunishHeal(12, true, 0, false, makeRng([0.0])), false);
    assert.equal(shouldTakeshiPunishHeal(3.5, false, 0, false, makeRng([0.0])), false);
    assert.equal(shouldTakeshiPunishHeal(3.5, true, 1.5, false, makeRng([0.0])), false);
    assert.equal(shouldTakeshiPunishHeal(3.5, true, 0, true, makeRng([0.0])), false);
    assert.equal(shouldTakeshiPunishHeal(3.5, true, 0, false, makeRng([0.99])), false);
    assert.equal(shouldTakeshiPunishHeal(3.5, true, 0, false, makeRng([0.1])), true);

    // Retreat reaction: requires repeated retreats, never triggers on every retreat
    assert.equal(chooseTakeshiRetreatReaction(1, 6.0, true, 1, {}, undefined, makeRng([0.0, 0.0])), 'none');
    assert.equal(chooseTakeshiRetreatReaction(1, 6.0, true, 3, {}, undefined, makeRng([0.99])), 'none');
    assert.equal(chooseTakeshiRetreatReaction(1, 6.0, true, 3, {}, undefined, makeRng([0.1, 0.1])), 'wind_blade');
    assert.equal(chooseTakeshiRetreatReaction(1, 6.0, false, 3, {}, undefined, makeRng([0.1, 0.1])), 'dash');

    // Posture bands & long-combo truncation at high posture
    assert.equal(getTakeshiPostureBand(0.2), 'low');
    assert.equal(getTakeshiPostureBand(0.55), 'medium');
    assert.equal(getTakeshiPostureBand(0.8), 'high');

    const stHighPo = createBossCombatState(TAKESHI_ID, 2);
    const highChoice = chooseBossCombo(
      prof,
      stHighPo,
      makeDecisionCtx({ phase: 2, enemyPoRatio: 0.85 }),
      makeRng([0.45]),
      'takeshi_p2_crimson_tempest'
    );
    assert.ok(highChoice.queuedMoves.length <= 1, 'High posture must limit ability to complete long combos');

    // Variable recovery scales with length, weight, whiff, and posture
    const { combos } = buildTakeshiCombosAndPhases(2.35);
    const shortCombo = combos.find((c) => c.id === 'takeshi_p1_silent_draw')!;
    const longCombo = combos.find((c) => c.id === 'takeshi_p1_master_of_gale')!;
    const rShort = computeTakeshiRecoveryScale(shortCombo.moves, false, 0.1);
    const rLong = computeTakeshiRecoveryScale(longCombo.moves, false, 0.1);
    const rLongWhiff = computeTakeshiRecoveryScale(longCombo.moves, true, 0.8);
    assert.ok(rLong > rShort, 'Longer heavy combo must leave longer recovery window than short combo');
    assert.ok(rLongWhiff > rLong, 'Whiffed heavy combo at high posture must leave longest punish window');
  });

  it('chooses distinct distance-based Phase 2 openings and preserves clean lifecycle & SaveState compatibility', () => {
    assert.ok(TAKESHI_PHASE_TRANSITION_DUR >= 1.8 && TAKESHI_PHASE_TRANSITION_DUR <= 3.0);

    const closeOpenA = chooseTakeshiPhase2Opening({ distance: 2.0, reach: 2.35, hasLOS: true, arenaSpaceFront: 6 }, makeRng([0.05]));
    const closeOpenB = chooseTakeshiPhase2Opening({ distance: 2.0, reach: 2.35, hasLOS: true, arenaSpaceFront: 6 }, makeRng([0.85]));
    assert.notEqual(closeOpenA.id, closeOpenB.id, 'Phase 2 opening must vary instead of always using one fixed move');

    const farOpen = chooseTakeshiPhase2Opening({ distance: 9.0, reach: 2.35, hasLOS: true, arenaSpaceFront: 6 }, makeRng([0.05]));
    assert.equal(farOpen.id, 'sp_crimson_wind_blade', 'Far opening with LOS should pick reachable wind blade');

    // Conditional Phase 1 Crimson Wind Blade follow-up only when close
    const prof = BOSS_AI_PROFILES[TAKESHI_ID];
    const st = createBossCombatState(TAKESHI_ID, 1);
    st.activeComboId = 'takeshi_p1_crimson_wind_blade';
    st.stepIdx = 1;
    const closeBr = chooseBossComboBranch(prof, st, 1, 'whiff', makeDecisionCtx({ distance: 1.4, reach: 2.35 }), null, makeRng([0.1]));
    assert.ok(closeBr.move && closeBr.move.peril === 3, 'Close range CWB can conditionally follow up with thrust');
    st.activeComboId = 'takeshi_p1_crimson_wind_blade';
    st.stepIdx = 1;
    const farBr = chooseBossComboBranch(prof, st, 1, 'whiff', makeDecisionCtx({ distance: 8.5, reach: 2.35 }), null, makeRng([0.1]));
    assert.equal(farBr.move, null, 'Far range CWB must NOT force an impossible dash-thrust follow-up');

    // Clean phase transition, stagger interrupt, target loss, and zero SaveState pollution
    observeBossPlayerAction(st, 'deflect');
    onBossPhaseChange(st, 2);
    assert.equal(st.phase, 2);
    assert.equal(st.activeComboId, null);
    assert.equal(st.defenseState, 'none');

    onBossInterrupt(st, 'posture_break');
    assert.equal(st.activeComboId, null);
    onBossTargetLost(st);
    assert.equal(st.activeComboId, null);

    const sv = defaultSave();
    writeSlotSave(0, sv);
    const loaded = readSlotSave(0);
    assert.ok(loaded);
    const hydrated = hydrateSave(JSON.stringify(loaded));
    assert.equal('phaseTransition' in (hydrated as unknown as Record<string, unknown>), false);
    assert.equal('bossAI' in (hydrated as unknown as Record<string, unknown>), false);
  });

  it('implements all protocol ★ features: Sheath Rhythm, secondThrust, windBladeAxis, special poise flag, peril gap, feints, bridge, and double-tool pursuit', () => {
    const prof = BOSS_AI_PROFILES[TAKESHI_ID];
    const comboById = (id: string) => prof.combos.find((c) => c.id === id)!;

    // 1. Sheath Rhythm (fixed 0.46s windup + 2x posture deflect multiplier)
    const silentDraw = comboById('takeshi_p1_silent_draw').moves[0];
    assert.equal(silentDraw.sheathDraw, true);
    assert.equal(silentDraw.w, 0.46);
    assert.equal(TAKESHI_COUNTERS.phase1.moves[0].sheathDraw, true);
    assert.equal(computeTakeshiSheathDeflectPoMul(silentDraw), 2);
    assert.equal(computeTakeshiSheathDeflectPoMul(comboById('takeshi_p1_crescent_cross').moves[0]), 1);

    // 2. Second Thrust flag on Phase 2 double thrust
    assert.ok(!TAKESHI_PERILOUS.phase2Thrust.moves[0].secondThrust);
    assert.equal(TAKESHI_PERILOUS.phase2Thrust.moves[1].secondThrust, true);

    // 3. Horizontal & Vertical windBladeAxis variants (never homing)
    assert.equal(TAKESHI_SPECIALS.sp_crimson_wind_blade.moves[0].windBladeAxis, 'horiz');
    assert.equal(comboById('takeshi_p1_crimson_wind_blade').moves[1].windBladeAxis, 'horiz');
    assert.equal(comboById('takeshi_p2_gale_breaker').moves[3].windBladeAxis, 'vert');
    assert.equal(pickTakeshiWindBladeAxis({ windBladeAxis: 'horiz' }), 'horiz');
    assert.equal(pickTakeshiWindBladeAxis({ windBladeAxis: 'vert' }), 'vert');
    assert.equal(pickTakeshiWindBladeAxis({}, makeRng([0.1])), 'horiz');
    assert.equal(pickTakeshiWindBladeAxis({}, makeRng([0.9])), 'vert');

    // 4. All 4 Special Attacks mark isTakeshiSpecial on every move
    for (const spId of TAKESHI_SPECIAL_IDS) {
      assert.ok(
        TAKESHI_SPECIALS[spId].moves.every((mv) => mv.isTakeshiSpecial === true),
        `${spId} must mark all moves with isTakeshiSpecial`
      );
    }

    // 5. Perilous minimum cooldown gap (>= 0.7s) & Mikiri / Smoke / Opener constants
    assert.equal(TAKESHI_PERIL_MIN_GAP, 0.7);
    assert.equal(TAKESHI_PHASE2_MIKIRI_PO_BONUS, 15);
    assert.equal(TAKESHI_OPENER_FEINT_DELAY, 0.25);
    assert.equal(TAKESHI_SMOKE_BLIND_DUR, 1.5);
    assert.equal(selectTakeshiPerilous(1, false, false, true, 0, 2.0, 2.35, makeRng([0.0]), 0.5), null);
    assert.ok(selectTakeshiPerilous(1, false, false, true, 0, 2.0, 2.35, makeRng([0.0]), 0));

    // 6. Empty-sheath feint (max 1/3 combos, never back-to-back, never with perilous)
    assert.equal(shouldTakeshiFakeSheath(0, false, false, makeRng([0.0])), false);
    assert.equal(shouldTakeshiFakeSheath(1, false, false, makeRng([0.0])), false);
    assert.equal(shouldTakeshiFakeSheath(3, true, false, makeRng([0.0])), false);
    assert.equal(shouldTakeshiFakeSheath(3, false, true, makeRng([0.0])), false);
    assert.equal(shouldTakeshiFakeSheath(2, false, false, makeRng([0.1])), true);
    assert.equal(shouldTakeshiFakeSheath(2, false, false, makeRng([0.99])), false);

    // 7. Delayed opener (never with perilous or back-to-back feint)
    assert.equal(shouldTakeshiDelayOpener(true, false, makeRng([0.0])), false);
    assert.equal(shouldTakeshiDelayOpener(false, true, makeRng([0.0])), false);
    assert.equal(shouldTakeshiDelayOpener(false, false, makeRng([0.1])), true);
    assert.equal(shouldTakeshiDelayOpener(false, false, makeRng([0.99])), false);

    // 8. Shared Phase 2 Wind Piercer bridge & double prosthetic tool pursuit
    assert.equal(getTakeshiWindPiercerBridge(2.35).id, 'takeshi_p1_wind_piercer');
    assert.equal(getTakeshiDoubleToolPursuit(1, 2.35).id, 'takeshi_p1_wind_piercer');
    assert.equal(getTakeshiDoubleToolPursuit(2, 2.35).id, 'takeshi_p2_scarlet_pursuit');

    // 9. Perilous-ending conditional branches on long combos (without altering base move counts)
    const mog = comboById('takeshi_p1_master_of_gale');
    assert.equal(mog.moves.length, 4);
    assert.ok(mog.branches?.some((b) => b.nextMoves?.some((m) => m.peril === 2)));
    const cd = comboById('takeshi_p2_crimson_dance');
    assert.equal(cd.moves.length, 4);
    assert.ok(cd.branches?.some((b) => b.nextMoves?.some((m) => m.peril === 2)));

    // 10. SaveState stays free of ephemeral Takeshi protocol fields
    const sv = defaultSave();
    writeSlotSave(0, sv);
    const hydrated = hydrateSave(JSON.stringify(readSlotSave(0)));
    const rec = hydrated as unknown as Record<string, unknown>;
    for (const k of [
      'takeshiPerilCd',
      'takeshiCombosSinceFeint',
      'takeshiLastHadFeint',
      'takeshiFirecrackerPhase',
      'takeshiSmokePhase',
      'takeshiSmokeBlindT',
      'takeshiConsecTools',
      'takeshiDoubleThrustMikiri',
    ]) {
      assert.equal(k in rec, false, `SaveState must not contain ephemeral field ${k}`);
    }
  });
});
