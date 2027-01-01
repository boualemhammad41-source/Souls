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
  type BossDecisionContext,
  type BossDefenseEvalContext,
} from '../src/game/enemies/bosses/bossCombatAI.ts';
import {
  GORO_ID,
  GORO_SPECIAL_IDS,
  GORO_SPECIALS,
  GORO_COUNTERS,
  GORO_PERILOUS,
  GORO_PHASE_TRANSITION_DUR,
  GORO_WRATH_COMBO_COOLDOWN,
  GORO_KANABO_EMBED_DUR,
  GORO_PERIL_MIN_GAP,
  GORO_SMOKE_BLIND_DUR,
  GORO_OPENER_FEINT_DELAY,
  GORO_SPECIAL_LINK_MIN_GAP,
  buildGoroCombosAndPhases,
  getGoroCounterComboId,
  chooseGoroPhase2Opening,
  selectGoroSpecial,
  selectGoroPerilous,
  shouldGoroPunishHeal,
  chooseGoroRetreatReaction,
  getGoroPostureBand,
  computeGoroRecoveryScale,
  isGoroGroundSlamMove,
  getGoroDoubleToolPursuit,
  shouldGoroDelayOpener,
  getGoroFirecrackerMultipliers,
} from '../src/game/enemies/bosses/goroAI.ts';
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
    distance: 2.5,
    reach: 2.9,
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

function makeDefCtx(overrides: Partial<BossDefenseEvalContext> = {}): BossDefenseEvalContext {
  return {
    isFrontHit: true,
    isCounter: false,
    isSweepPunish: false,
    isPerilous: false,
    isNoBounce: false,
    isHeavyPlayerAtk: false,
    playerPower: 1.0,
    attackDmg: 22,
    inActiveSwing: false,
    inRecovery: false,
    isBroken: false,
    isShocked: false,
    isHurt: false,
    hasLOS: true,
    enemyPoRatio: 0.1,
    distance: 2.5,
    ...overrides,
  };
}

describe('Main Boss 02 — Goro (oni) Full Combat Design', () => {
  let mockStorage: ReturnType<typeof installMockLocalStorage>;

  beforeEach(() => {
    mockStorage = installMockLocalStorage();
  });

  afterEach(() => {
    mockStorage.restore();
  });

  it('preserves exact repository identity, stats, resist, atkStatus, loot, arena, grappleSpots, and beastTag', () => {
    const goro = MAIN_BOSS_MAP[GORO_ID];
    assert.ok(goro, 'Goro (oni) must exist in MAIN_BOSS_MAP');
    assert.equal(goro.id, 'oni');
    assert.equal(goro.regionId, 'mizunari_wilds');
    assert.equal(goro.sealId, 'seal_mizunari');
    assert.equal(goro.xp, 520);
    assert.equal(goro.weaponStyle, 'oni_kanabo');
    assert.deepEqual(goro.arena, [-98, -70, 72, 96]);
    assert.equal(goro.grappleSpots.length, 2);

    assert.equal(goro.enemy.hp, 290);
    assert.equal(goro.enemy.pm, 0.6);
    assert.deepEqual(goro.enemy.len, [0.7, 2.15]);
    assert.equal(goro.enemy.reach, 2.9);
    assert.equal(goro.enemy.spd, 2.45);
    assert.equal(goro.enemy.col, 0x33402a);
    assert.equal(goro.enemy.sc, 1.58);
    assert.equal(goro.enemy.guard, 4);
    assert.equal(goro.enemy.lives, 2);

    // Resistances preserved verbatim
    assert.deepEqual(goro.resist, { burn: 1.65, poison: 1.3, terror: 0.65, lightning: 0.65 });
    // Status attacks preserved verbatim
    assert.deepEqual(goro.atkStatus, {
      normal: { kind: 'poison', amount: 26 },
      peril: { kind: 'burn', amount: 42 },
    });
    // Loot preserved verbatim
    assert.equal(goro.loot.mem, 'ذكرى غورو');
    assert.equal(goro.loot.memKind, 'boss');
    assert.deepEqual(goro.loot.uni, ['عزم الأوني', 'ثبات التوازن +18٪']);
    assert.equal(goro.loot.bead, 1);
    assert.equal(goro.loot.mat, 1);
    assert.equal(goro.loot.rareMat, 'amber');
    assert.equal(goro.loot.matQty, 1);
    assert.equal(goro.loot.sen, 500);
    assert.equal(goro.loot.iron, 3);
    assert.equal(goro.loot.keyItem, 'seal_mizunari');

    // Tactics: beastTag preserved, auto slamWave & random leapChance disabled, conscious P2 message
    assert.equal(goro.tactics.beastTag, true);
    assert.equal(goro.tactics.slamWave, false);
    assert.equal(goro.tactics.leapChance, 0);
    assert.equal(goro.tactics.phase2Msg, 'العملاق غورو — المرحلة ٢: غضب العملاق الملعون!');
  });

  it('defines exactly 5 Phase 1 combos (all 2H) and 6 Phase 2 combos (1H fast + 2H heavy)', () => {
    const profile = BOSS_AI_PROFILES[GORO_ID];
    assert.ok(profile);
    assert.equal(profile.phaseCount, 2);
    assert.equal(profile.minObservationCount, 4);

    const p1 = getBossPhaseTuning(profile, 1);
    const p2 = getBossPhaseTuning(profile, 2);
    assert.equal(p1.comboIds.length, 5, 'Phase 1 must have 5 approved combos');
    assert.equal(p2.comboIds.length, 6, 'Phase 2 must have 6 approved combos');

    const p1Combos = profile.combos.filter((c) => p1.comboIds.includes(c.id));
    const p2Combos = profile.combos.filter((c) => p2.comboIds.includes(c.id));

    for (const c of p1Combos) {
      assert.ok(c.moves.length >= 1 && c.moves.length <= 5, `${c.id} move count must be 1..5`);
      for (const m of c.moves) {
        assert.ok(!m.oneHand, `Phase 1 combo ${c.id} must use 2-handed kanabo grip ONLY`);
        assert.notEqual(m.peril, 4, 'Goro must NEVER use Lightning perilous');
      }
    }

    let hasOneHand = false;
    let hasTwoHand = false;
    for (const c of p2Combos) {
      assert.ok(c.moves.length >= 1 && c.moves.length <= 5, `${c.id} move count must be 1..5`);
      for (const m of c.moves) {
        if (m.oneHand) {
          hasOneHand = true;
          assert.ok(!m.heavy, `Phase 2 1H swing in ${c.id} must be fast/non-heavy`);
        } else {
          hasTwoHand = true;
        }
        assert.notEqual(m.peril, 4, 'Goro must NEVER use Lightning perilous');
      }
    }
    assert.ok(hasOneHand, 'Phase 2 must include 1-handed fast strikes');
    assert.ok(hasTwoHand, 'Phase 2 must retain 2-handed heavy strikes');

    // Verify exact approved combo IDs exist
    assert.deepEqual(p1.comboIds, [
      'goro_p1_forest_breaker',
      'goro_p1_cedar_crusher',
      'goro_p1_fallen_cedar',
      'goro_p1_mountains_weight',
      'goro_p1_stone_avalanche',
    ]);
    assert.deepEqual(p2.comboIds, [
      'goro_p2_awakened_fury',
      'goro_p2_onis_judgment',
      'goro_p2_broken_mountain',
      'goro_p2_crushing_pursuit',
      'goro_p2_earthshaker',
      'goro_p2_wrath_of_cursed_giant',
    ]);

    // Verify explicit groundWave flags match approved slam combos
    const cedar = p1Combos.find((c) => c.id === 'goro_p1_cedar_crusher')!;
    assert.equal(cedar.moves[0].groundWave, 'circular');
    const avalanche = p1Combos.find((c) => c.id === 'goro_p1_stone_avalanche')!;
    assert.equal(avalanche.moves[1].groundWave, 'forward');
    const judgment = p2Combos.find((c) => c.id === 'goro_p2_onis_judgment')!;
    assert.equal(judgment.moves[1].groundWave, 'circular_p2');
    const earthshaker = p2Combos.find((c) => c.id === 'goro_p2_earthshaker')!;
    assert.equal(earthshaker.moves[1].groundWave, 'forward');
  });

  it('keeps Special 6.3 distinct from Combo 6 and enforces special cooldowns & anti-repeat', () => {
    const { combos } = buildGoroCombosAndPhases(2.9);
    const combo6 = combos.find((c) => c.id === 'goro_p2_wrath_of_cursed_giant')!;
    const spWrath = GORO_SPECIALS.sp_cursed_giants_wrath;
    assert.ok(combo6);
    assert.ok(spWrath);
    assert.notEqual(combo6.id, spWrath.id, 'Combo 6 and Special 6.3 must have separate IDs');
    assert.ok(spWrath.recoveryMul > (combo6.recoveryMul ?? 1), 'Special 6.3 must have longer recovery than Combo 6');
    assert.notEqual(combo6.moves[2], spWrath.moves[2], 'Combo 6 and Special 6.3 must not share mutable move instances');
    assert.ok(GORO_WRATH_COMBO_COOLDOWN > 0);

    assert.equal(GORO_SPECIAL_IDS.length, 3);
    assert.deepEqual(GORO_SPECIALS.sp_mountainfall.phases, [1, 2]);
    assert.deepEqual(GORO_SPECIALS.sp_colossus_charge.phases, [1, 2]);
    assert.equal(GORO_SPECIALS.sp_colossus_charge.moves[0].lockedCharge, true, 'Colossus Charge must lock direction');
    assert.deepEqual(GORO_SPECIALS.sp_cursed_giants_wrath.phases, [2]);

    // Phase 1 cannot select Phase 2-only sp_cursed_giants_wrath
    const p1Sp = selectGoroSpecial(1, 3.5, true, {}, undefined, makeRng([0.99]));
    assert.ok(p1Sp && p1Sp.id !== 'sp_cursed_giants_wrath');

    // Never repeat exact same special back-to-back
    const noRepeat = selectGoroSpecial(
      2,
      4.0,
      true,
      { sp_mountainfall: 0, sp_colossus_charge: 0, sp_cursed_giants_wrath: 0 },
      'sp_mountainfall',
      makeRng([0.0])
    );
    assert.ok(noRepeat && noRepeat.id !== 'sp_mountainfall');

    // Respects active cooldowns and LOS
    const blockedSp = selectGoroSpecial(
      2,
      4.0,
      false,
      {},
      undefined,
      makeRng([0.0])
    );
    assert.equal(blockedSp, null);
    const cdSp = selectGoroSpecial(
      2,
      4.0,
      true,
      { sp_mountainfall: 4, sp_colossus_charge: 4, sp_cursed_giants_wrath: 4 },
      undefined,
      makeRng([0.0])
    );
    assert.equal(cdSp, null);
  });

  it('restricts Perilous attacks strictly to Thrust (3), Sweep (2), and Slam (1) with no back-to-back chain', () => {
    const allPeril = Object.values(GORO_PERILOUS);
    for (const p of allPeril) {
      for (const m of p.moves) {
        assert.ok(m.peril === 1 || m.peril === 2 || m.peril === 3, `Unexpected peril kind ${m.peril}`);
      }
    }
    // Never chains perilous back-to-back
    assert.equal(selectGoroPerilous(1, true, false, true, 0, 2.5, 2.9, makeRng([0.0])), null);
    assert.equal(selectGoroPerilous(2, true, false, true, 0, 2.5, 2.9, makeRng([0.0])), null);
    // Out of range returns null
    assert.equal(selectGoroPerilous(2, false, false, true, 0, 9.0, 2.9, makeRng([0.0])), null);
    // In range with favorable roll produces valid Thrust/Sweep/Slam
    const pHit = selectGoroPerilous(2, false, false, true, 0, 2.4, 2.9, makeRng([0.05, 0.2]));
    assert.ok(pHit);
    assert.ok(pHit.moves[0].peril === 1 || pHit.moves[0].peril === 2 || pHit.moves[0].peril === 3);
  });

  it('enforces Normal Block mutual posture exchange, Perfect Deflect separation, and heavy reversal counter', () => {
    const profile = BOSS_AI_PROFILES[GORO_ID];
    const stBlock = createBossCombatState(GORO_ID, 1);
    const blk = evaluateBossDefense(profile, stBlock, makeDefCtx(), makeRng([0.01, 0.99, 0.01, 0.99]));
    assert.equal(blk.result, 'normal_block');
    assert.ok(blk.playerPostureDelta > 0, 'Normal Block must raise player posture');
    assert.ok(blk.enemyPostureDelta > 0, 'Normal Block must raise Goro posture slightly');
    assert.ok(blk.enemyPostureDelta < blk.playerPostureDelta, 'Goro posture gain must be smaller than player posture gain');
    assert.equal(blk.counterComboId, GORO_COUNTERS.phase1.id);
    assert.equal(getGoroCounterComboId(1), 'goro_ctr_heavy_reversal_p1');
    assert.equal(getGoroCounterComboId(2), 'goro_ctr_heavy_reversal_p2');

    const stDef = createBossCombatState(GORO_ID, 2);
    const def = evaluateBossDefense(profile, stDef, makeDefCtx(), makeRng([0.01, 0.01, 0.99, 0.99]));
    assert.equal(def.result, 'perfect_deflect');
    assert.equal(def.dmgMul, 0);
    assert.ok(def.playerPostureDelta > blk.playerPostureDelta, 'Perfect Deflect must pressure player more than Normal Block');
    assert.ok(def.stunPlayer > blk.stunPlayer);

    // Never blocks from behind, while broken, or while mid-swing
    const stOpen = createBossCombatState(GORO_ID, 1);
    assert.equal(evaluateBossDefense(profile, stOpen, makeDefCtx({ isFrontHit: false }), makeRng([0.0])).result, 'none');
    assert.equal(evaluateBossDefense(profile, stOpen, makeDefCtx({ isBroken: true }), makeRng([0.0])).result, 'none');
    assert.equal(evaluateBossDefense(profile, stOpen, makeDefCtx({ inActiveSwing: true }), makeRng([0.0])).result, 'none');
  });

  it('prevents back-to-back combo repeats and trims combo length at high posture', () => {
    const profile = BOSS_AI_PROFILES[GORO_ID];
    const st = createBossCombatState(GORO_ID, 2);
    const ctx = makeDecisionCtx({ phase: 2, distance: 2.5 });
    let prev: string | null = null;
    for (let i = 0; i < 16; i++) {
      const c = chooseBossCombo(profile, st, ctx, makeRng([0.01]));
      if (prev) assert.notEqual(c.combo.id, prev, 'Goro must never repeat the same combo back-to-back');
      prev = c.combo.id;
    }

    // High posture truncates queued follow-ups (cannot finish long combos cleanly)
    const stHi = createBossCombatState(GORO_ID, 2);
    const cHi = chooseBossCombo(profile, stHi, makeDecisionCtx({ phase: 2, enemyPoRatio: 0.8 }), makeRng([0.01]), 'goro_p2_awakened_fury');
    assert.ok(cHi.queuedMoves.length <= 1, 'High posture must cap remaining combo follow-ups');
    assert.equal(getGoroPostureBand(0.2), 'low');
    assert.equal(getGoroPostureBand(0.55), 'medium');
    assert.equal(getGoroPostureBand(0.8), 'high');
  });

  it('applies conditional heal/retreat reactions and variable recovery scaling', () => {
    assert.equal(shouldGoroPunishHeal(3.0, false, 0, false, makeRng([0.0])), false, 'No heal punish without LOS');
    assert.equal(shouldGoroPunishHeal(12.0, true, 0, false, makeRng([0.0])), false, 'No impossible far heal punish');
    assert.equal(shouldGoroPunishHeal(3.0, true, 1.5, false, makeRng([0.0])), false, 'Respects counter cooldown');
    assert.equal(shouldGoroPunishHeal(3.0, true, 0, true, makeRng([0.0])), false, 'Respects recovery');
    assert.equal(shouldGoroPunishHeal(3.0, true, 0, false, makeRng([0.99])), false, 'Not every heal is punished');
    assert.equal(shouldGoroPunishHeal(3.0, true, 0, false, makeRng([0.1])), true);

    assert.equal(chooseGoroRetreatReaction(5.0, true, 1, {}, undefined, makeRng([0.0])), 'none', 'Never punishes single retreat');
    assert.equal(chooseGoroRetreatReaction(5.0, true, 3, {}, undefined, makeRng([0.99])), 'none', 'Not every retreat triggers charge');
    assert.equal(chooseGoroRetreatReaction(5.0, true, 3, {}, 'sp_colossus_charge', makeRng([0.1])), 'none', 'No back-to-back charge');
    assert.equal(chooseGoroRetreatReaction(5.0, true, 3, {}, undefined, makeRng([0.1])), 'charge');

    const { combos } = buildGoroCombosAndPhases(2.9);
    const shortMoves = combos.find((c) => c.id === 'goro_p1_cedar_crusher')!.moves;
    const longMoves = combos.find((c) => c.id === 'goro_p2_wrath_of_cursed_giant')!.moves;
    const baseLong = computeGoroRecoveryScale(longMoves, false, 0.2);
    const whiffLong = computeGoroRecoveryScale(longMoves, true, 0.2);
    const exhLong = computeGoroRecoveryScale(longMoves, false, 0.85);
    assert.ok(whiffLong > baseLong, 'Whiff must extend recovery');
    assert.ok(exhLong > baseLong, 'High posture must extend recovery');
    assert.ok(computeGoroRecoveryScale(shortMoves, false, 0.2) < computeGoroRecoveryScale(longMoves, false, 0.2) || shortMoves.some((m) => !!m.peril));
  });

  it('chooses from 3 distinct distance-based Phase 2 openings and resets state cleanly on lifecycle events', () => {
    assert.ok(GORO_PHASE_TRANSITION_DUR >= 2.0);

    const closeOpen = chooseGoroPhase2Opening({ distance: 2.2, reach: 2.9, hasLOS: true, arenaSpaceFront: 6 }, makeRng([0.0]));
    assert.equal(closeOpen.kind, 'aggressive');
    assert.ok(closeOpen.moves.every((m) => m.oneHand));

    const midHeavy = chooseGoroPhase2Opening({ distance: 4.0, reach: 2.9, hasLOS: true, arenaSpaceFront: 6 }, makeRng([0.0]));
    assert.equal(midHeavy.kind, 'heavy');
    assert.equal(midHeavy.moves[0].groundWave, 'circular_p2');

    const farDist = chooseGoroPhase2Opening({ distance: 8.5, reach: 2.9, hasLOS: true, arenaSpaceFront: 6 }, makeRng([0.0]));
    assert.equal(farDist.kind, 'distance');
    assert.equal(farDist.moves[0].lockedCharge, true);

    // Phase change / interrupt / target loss clear ephemeral combo & defense states
    const st = createBossCombatState(GORO_ID, 1);
    observeBossPlayerAction(st, 'deflect');
    st.activeComboId = 'goro_p1_forest_breaker';
    st.defenseState = 'blocking';
    onBossPhaseChange(st, 2);
    assert.equal(st.phase, 2);
    assert.equal(st.activeComboId, null);
    assert.equal(st.defenseState, 'none');

    st.activeComboId = 'goro_p2_awakened_fury';
    onBossInterrupt(st, 'stagger');
    assert.equal(st.activeComboId, null);

    st.activeComboId = 'goro_p2_earthshaker';
    onBossTargetLost(st);
    assert.equal(st.activeComboId, null);

    tickBossCombatState(st, 5.0);
    assert.ok(st.obsDeflect < 1.0, 'Observation memory decays smoothly');

    // SaveState schema stays completely clean (zero ephemeral Goro runtime fields persisted)
    const sv = defaultSave();
    writeSlotSave(0, sv);
    const loaded = readSlotSave(0);
    assert.ok(loaded);
    const hydrated = hydrateSave(JSON.stringify(loaded));
    assert.ok(!('goroBlockOneHand' in hydrated));
    assert.ok(!('goroChargeYaw' in hydrated));
    assert.ok(!('goroPerilCd' in hydrated));
    assert.ok(!('goroKanaboEmbedT' in hydrated));
    assert.ok(!('goroSmokePhase' in hydrated));
    assert.ok(!('goroSmokeBlindT' in hydrated));
    assert.ok(!('goroConsecTools' in hydrated));
    assert.ok(!('goroConsecToolTimer' in hydrated));
    assert.ok(!('goroLastHadFeint' in hydrated));
    assert.ok(!('goroPostComboSpecialCd' in hydrated));
    assert.ok(!('phaseTransition' in hydrated));
  });

  it('implements Kanabo Weight embed, special windup guard flags, perilous cooldown gate, and protocol helpers', () => {
    // Signature mechanic: «ثقل الكانابو» 0.8s embed on ground-slam whiff
    assert.equal(GORO_KANABO_EMBED_DUR, 0.8);
    assert.equal(isGoroGroundSlamMove({ groundWave: 'circular' }), true);
    assert.equal(isGoroGroundSlamMove({ groundWave: 'circular_p2' }), true);
    assert.equal(isGoroGroundSlamMove({ groundWave: 'forward' }), true);
    assert.equal(isGoroGroundSlamMove({ groundWave: 'short' }), true);
    assert.equal(isGoroGroundSlamMove({ peril: 1 }), true);
    assert.equal(isGoroGroundSlamMove({ peril: 2 }), false);
    assert.equal(isGoroGroundSlamMove({ peril: 3 }), false);
    assert.equal(isGoroGroundSlamMove({}), false);

    // Protocol §6.9: All moves across all 3 Goro specials carry isGoroSpecial
    for (const id of GORO_SPECIAL_IDS) {
      for (const mv of GORO_SPECIALS[id].moves) {
        assert.equal(mv.isGoroSpecial, true, `${id} move ${mv.label} must have isGoroSpecial: true`);
      }
    }

    // Protocol §14.7 & §20.3: Perilous cooldown gate >= 0.7s
    assert.ok(GORO_PERIL_MIN_GAP >= 0.7);
    assert.equal(selectGoroPerilous(1, false, false, true, 0, 2.4, 2.9, makeRng([0.05, 0.2]), 0.4), null);
    assert.equal(selectGoroPerilous(2, false, false, true, 0, 2.4, 2.9, makeRng([0.05, 0.2]), 0.01), null);
    assert.ok(selectGoroPerilous(2, false, false, true, 0, 2.4, 2.9, makeRng([0.05, 0.2]), 0));

    // Protocol §19.7: Bloodsmoke 1.5s & Appendix special link gap >= 0.5s
    assert.equal(GORO_SMOKE_BLIND_DUR, 1.5);
    assert.ok(GORO_SPECIAL_LINK_MIN_GAP >= 0.5);

    // Protocol §15.8 & Appendix: Conditional opener feint delay (+0.25s, never with perilous or back-to-back)
    assert.equal(GORO_OPENER_FEINT_DELAY, 0.25);
    assert.equal(shouldGoroDelayOpener(true, false, makeRng([0.0])), false);
    assert.equal(shouldGoroDelayOpener(false, true, makeRng([0.0])), false);
    assert.equal(shouldGoroDelayOpener(false, false, makeRng([0.99])), false);
    assert.equal(shouldGoroDelayOpener(false, false, makeRng([0.05])), true);

    // Protocol §16.9: Phase 2 has higher firecracker resistance than Phase 1
    const fcP1 = getGoroFirecrackerMultipliers(1);
    const fcP2 = getGoroFirecrackerMultipliers(2);
    assert.equal(fcP1.beastMul, 1.65);
    assert.equal(fcP1.poMul, 1.0);
    assert.ok(fcP2.beastMul < fcP1.beastMul, 'Phase 2 Goro must resist firecracker stun longer reduction');
    assert.ok(fcP2.poMul < fcP1.poMul, 'Phase 2 Goro must take less firecracker posture damage');

    // Protocol §19.5: Double prosthetic tool pursuit maps to phase-appropriate combo
    assert.equal(getGoroDoubleToolPursuit(1, 2.9).id, 'goro_p1_stone_avalanche');
    assert.equal(getGoroDoubleToolPursuit(2, 2.9).id, 'goro_p2_crushing_pursuit');

    // Protocol §15.5 & Appendix: Awakened Fury mid-combo pause/stop branch + Crushing Pursuit 4-hit extension branch
    const { combos } = buildGoroCombosAndPhases(2.9);
    const awakened = combos.find((c) => c.id === 'goro_p2_awakened_fury')!;
    const pauseBr = awakened.branches?.find((b) => b.id === 'goro_af_pause_stop');
    assert.ok(pauseBr, 'Awakened Fury must include mid-combo pause/stop branch');
    assert.equal(pauseBr.afterStep, 0);
    assert.equal(pauseBr.endCombo, true);

    const pursuit = combos.find((c) => c.id === 'goro_p2_crushing_pursuit')!;
    const extBr = pursuit.branches?.find((b) => b.id === 'goro_cp_4th_slam');
    assert.ok(extBr, 'Crushing Pursuit must include 4-hit extended branch');
    assert.equal(extBr.afterStep, 2);
    assert.ok(extBr.nextMoves && extBr.nextMoves.length === 1);
    assert.equal(extBr.nextMoves[0].peril, 1);
    assert.notEqual(extBr.nextMoves[0], GORO_PERILOUS.phase2Slam.moves[0], 'Extended branch must not share mutable MoveKey instance');
  });
});
