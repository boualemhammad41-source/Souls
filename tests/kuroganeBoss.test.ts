import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { MAIN_BOSS_MAP } from '../src/game/enemies/mainBosses';
import {
  getBossAIProfile,
  getBossPhaseTuning,
  createBossCombatState,
  evaluateBossDefense,
  chooseBossCombo,
  chooseBossComboBranch,
  onBossInterrupt,
  onBossPhaseChange,
  onBossTargetLost,
  resetBossCombatState,
  type BossDecisionContext,
} from '../src/game/enemies/bosses/bossCombatAI';
import {
  KUROGANE_ID,
  KUROGANE_SHIELD_CRACKS_MAX,
  KUROGANE_SHIELD_BREAK_DUR,
  KUROGANE_PERIL_MIN_GAP,
  KUROGANE_SMOKE_BLIND_DUR,
  KUROGANE_OPENER_FEINT_DELAY,
  KUROGANE_SPECIAL_LINK_MIN_GAP,
  KUROGANE_WAVE_PISTOL_MIN_GAP,
  KUROGANE_CLOSE_BASH_TRIG,
  KUROGANE_SPECIAL_IDS,
  KUROGANE_SPECIALS,
  KUROGANE_COUNTERS,
  KUROGANE_COUNTER_IDS_BY_PHASE,
  selectKuroganeSpecial,
  selectKuroganeCounter,
  shouldKuroganePunishHeal,
  chooseKuroganeRetreatReaction,
  getKuroganePostureBand,
  computeKuroganeRecoveryScale,
  advanceKuroganeShieldCracks,
  getKuroganeShieldBashCombo,
  getKuroganeDoubleToolPursuit,
  shouldKuroganeDelayOpener,
} from '../src/game/enemies/bosses/kuroganeAI';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import { hydrateSave, writeSlotSave, readSlotSave } from '../src/game/narrative/saveSlots.ts';
import { installMockLocalStorage } from './helpers/mockStorage';

const mkCtx = (over: Partial<BossDecisionContext> = {}): BossDecisionContext => ({
  distance: 3.0,
  reach: 2.7,
  facingCos: 1,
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
  ...over,
});

let restoreStorage: (() => void) | null = null;
afterEach(() => {
  if (restoreStorage) {
    restoreStorage();
    restoreStorage = null;
  }
});

describe('Warlord Kurogane (mboss_tetsumori) Full Design Verification', () => {
  it('preserves all original identity, stats, resistances, status, loot, arena, and grappleSpots', () => {
    const mb = MAIN_BOSS_MAP[KUROGANE_ID];
    assert.ok(mb, 'mboss_tetsumori must exist in MAIN_BOSS_MAP');
    assert.equal(mb.id, 'mboss_tetsumori');
    assert.equal(mb.regionId, 'tetsumori_citadel');
    assert.equal(mb.sealId, 'seal_tetsumori');
    assert.equal(mb.weaponStyle, 'iron_halberd');
    assert.equal(mb.enemy.weapon, 'spear');
    assert.equal(mb.x, 474);
    assert.equal(mb.homeY, 3.2);
    assert.equal(mb.z, 162);
    assert.deepEqual(mb.arena, [462, 488, 151, 173]);
    assert.equal(mb.grappleSpots.length, 2);
    assert.equal(mb.grappleSpots[0].id, 'grap_mboss_tetsumori_w');
    assert.equal(mb.grappleSpots[1].id, 'grap_mboss_tetsumori_e');
    assert.equal(mb.xp, 660);
    assert.equal(mb.enemy.lives, 2);
    assert.equal(mb.enemy.hp, 310);
    assert.equal(mb.enemy.pm, 0.56);
    assert.deepEqual(mb.enemy.len, [0.55, 2.3]);
    assert.equal(mb.enemy.reach, 2.7);
    assert.equal(mb.enemy.spd, 2.65);
    assert.equal(mb.enemy.col, 0x383e48);
    assert.equal(mb.enemy.sc, 1.36);
    assert.equal(mb.enemy.guard, 2);
    assert.equal(mb.enemy.phase3HpPct, 0.45);
    assert.deepEqual(mb.resist, { burn: 0.6, poison: 0.9, terror: 0.5, lightning: 1.4 });
    assert.deepEqual(mb.atkStatus, {
      peril: { kind: 'burn', amount: 36 },
      phase2: { kind: 'burn', amount: 38 },
      phase3: { kind: 'burn', amount: 50 },
    });
    assert.equal(mb.loot.mem, 'ذكرى كوروغانيه');
    assert.equal(mb.loot.memKind, 'boss');
    assert.equal(mb.loot.bead, 1);
    assert.equal(mb.loot.rareMat, 'amber');
    assert.equal(mb.loot.matQty, 1);
    assert.equal(mb.loot.mat, 2);
    assert.equal(mb.loot.sen, 740);
    assert.equal(mb.loot.iron, 4);
    assert.equal(mb.loot.keyItem, 'seal_tetsumori');
    assert.equal(mb.tactics.hasShield, true);
    assert.equal(mb.tactics.shieldOnlyPhase1, true);
    assert.equal(mb.tactics.armorTag, true);
    assert.equal(mb.arenaCol, 0x454d58);
    assert.equal(mb.arenaAccent, 0xff7030);
    assert.equal(mb.tactics.phase2Color, 0xff6e24);
    assert.equal(mb.tactics.phase3Color, 0xff3018);

    // Generic cannon/slamWave/leapChance removed per approved PDF design
    assert.equal(mb.tactics.rangedKind, undefined);
    assert.equal(mb.tactics.rangedCd, undefined);
    assert.equal(mb.tactics.slamWave, false);
    assert.equal(mb.tactics.leapChance, 0);
  });

  it('defines 3 phases with exactly 15 approved combos (5 per phase) and zero pistol in Phases 1 & 2', () => {
    const prof = getBossAIProfile(KUROGANE_ID)!;
    assert.ok(prof);
    assert.equal(prof.phaseCount, 3);
    assert.equal(prof.minObservationCount, 4);

    const p1 = getBossPhaseTuning(prof, 1);
    const p2 = getBossPhaseTuning(prof, 2);
    const p3 = getBossPhaseTuning(prof, 3);

    assert.deepEqual(p1.comboIds, [
      'kurogane_p1_iron_bastion',
      'kurogane_p1_fortress_breaker',
      'kurogane_p1_burning_halberd',
      'kurogane_p1_iron_thrust',
      'kurogane_p1_citadels_judgment',
    ]);
    assert.deepEqual(p2.comboIds, [
      'kurogane_p2_flaming_crescent',
      'kurogane_p2_hellsteel_execution',
      'kurogane_p2_burning_pursuit',
      'kurogane_p2_infernal_thrust',
      'kurogane_p2_fortress_inferno',
    ]);
    assert.deepEqual(p3.comboIds, [
      'kurogane_p3_steel_and_gunpowder',
      'kurogane_p3_execution_volley',
      'kurogane_p3_iron_pursuit',
      'kurogane_p3_fivefold_gunfire',
      'kurogane_p3_burning_steel_requiem',
    ]);

    for (const c of prof.combos) {
      assert.ok(c.moves.length >= 1 && c.moves.length <= 5, `${c.id} move length must be 1..5`);
      if (c.phases.includes(1) || c.phases.includes(2)) {
        assert.ok(c.moves.every((m) => !m.pistolShot), `${c.id} must NOT fire pistol in P1/P2`);
      }
    }

    // Phase escalation
    assert.ok(p2.aggressionMul > p1.aggressionMul);
    assert.ok(p3.aggressionMul > p2.aggressionMul);
    assert.ok(p2.posturePressureMul > p1.posturePressureMul);
    assert.ok(p3.posturePressureMul > p2.posturePressureMul);
  });

  it('fires all 5 independent pistol shots in Fivefold Gunfire and 4 in Burning Steel Requiem via branches', () => {
    const prof = getBossAIProfile(KUROGANE_ID)!;

    // Fivefold Gunfire: 1 horiz odachi + 4 pistol moves + branch at step 4 -> 5th pistol shot (+ odachi finisher if close/mid)
    const stFive = createBossCombatState(KUROGANE_ID, 3);
    const fiveCombo = prof.combos.find((c) => c.id === 'kurogane_p3_fivefold_gunfire')!;
    stFive.activeComboId = fiveCombo.id;
    const closeBr = chooseBossComboBranch(prof, stFive, 4, 'hit', mkCtx({ phase: 3, distance: 1.5 }), null, () => 0.1);
    assert.ok(closeBr.move?.pistolShot, '5th shot must be an independent pistolShot');
    assert.ok(closeBr.queuedOverride && closeBr.queuedOverride.length === 1 && !closeBr.queuedOverride[0].pistolShot, 'close/mid branch must queue odachi finisher');

    const stFiveFar = createBossCombatState(KUROGANE_ID, 3);
    stFiveFar.activeComboId = fiveCombo.id;
    const farBr = chooseBossComboBranch(prof, stFiveFar, 4, 'whiff', mkCtx({ phase: 3, distance: 6.5 }), null, () => 0.1);
    assert.ok(farBr.move?.pistolShot, '5th shot must still fire at far range');
    assert.equal(farBr.queuedOverride?.length ?? 0, 0, 'far branch omits melee finisher');

    // Burning Steel Requiem: 2 odachi + 3 pistol moves + branch at step 4 -> 4th pistol shot + dash slash + heavy vertical
    const reqCombo = prof.combos.find((c) => c.id === 'kurogane_p3_burning_steel_requiem')!;
    const stReq = createBossCombatState(KUROGANE_ID, 3);
    stReq.activeComboId = reqCombo.id;
    const reqBr = chooseBossComboBranch(prof, stReq, 4, 'hit', mkCtx({ phase: 3, distance: 3.0 }), null, () => 0.1);
    assert.ok(reqBr.move?.pistolShot, '4th shot must be an independent pistolShot');
    assert.equal(reqBr.queuedOverride?.length, 2, 'must queue dash slash + heavy vertical');
    assert.ok(reqBr.queuedOverride!.every((m) => !m.pistolShot));

    // Iron Thrust conditional follow-up only at close range
    const thrustCombo = prof.combos.find((c) => c.id === 'kurogane_p1_iron_thrust')!;
    const stThClose = createBossCombatState(KUROGANE_ID, 1);
    stThClose.activeComboId = thrustCombo.id;
    const thClose = chooseBossComboBranch(prof, stThClose, 0, 'blocked', mkCtx({ phase: 1, distance: 1.5 }), null, () => 0.1);
    assert.equal(thClose.move?.peril, 3);

    const stThFar = createBossCombatState(KUROGANE_ID, 1);
    stThFar.activeComboId = thrustCombo.id;
    const thFar = chooseBossComboBranch(prof, stThFar, 0, 'whiff', mkCtx({ phase: 1, distance: 4.5 }), null, () => 0.1);
    assert.equal(thFar.endCombo, true);
  });

  it('defines 9 independent special attacks (3 per phase) with cooldowns, LOS gating, and anti-repeat', () => {
    assert.equal(KUROGANE_SPECIAL_IDS.length, 9);
    const p1Sps = KUROGANE_SPECIAL_IDS.filter((id) => KUROGANE_SPECIALS[id].phases.includes(1));
    const p2Sps = KUROGANE_SPECIAL_IDS.filter((id) => KUROGANE_SPECIALS[id].phases.includes(2));
    const p3Sps = KUROGANE_SPECIAL_IDS.filter((id) => KUROGANE_SPECIALS[id].phases.includes(3));
    assert.equal(p1Sps.length, 3);
    assert.equal(p2Sps.length, 3);
    assert.equal(p3Sps.length, 3);

    assert.equal(KUROGANE_SPECIALS.sp_iron_fortress.moves[0].ironFortress, true);
    assert.equal(KUROGANE_SPECIALS.sp_citadel_shield_crash.moves[0].lockedCharge, true);
    assert.equal(KUROGANE_SPECIALS.sp_fortress_quake.moves[0].flameWave, 'circular');
    assert.equal(KUROGANE_SPECIALS.sp_infernal_ground_splitter.moves[0].flameWave, 'forward');
    assert.equal(KUROGANE_SPECIALS.sp_blazing_wheel.moves.length, 1); // single Hit Event!
    assert.equal(KUROGANE_SPECIALS.sp_heavens_furnace.moves[0].flameWave, 'short');
    assert.equal(KUROGANE_SPECIALS.sp_gunpowder_execution.moves.filter((m) => m.pistolShot).length, 3);
    assert.equal(KUROGANE_SPECIALS.sp_point_blank_verdict.moves.filter((m) => m.pistolShot).length, 1);
    assert.equal(KUROGANE_SPECIALS.sp_fivefold_suppression.moves.filter((m) => m.pistolShot).length, 5);
    assert.equal(KUROGANE_SPECIALS.sp_fivefold_suppression.rare, true);

    // LOS gate
    assert.equal(selectKuroganeSpecial(3, 5.0, false, {}, undefined), null);
    // Anti-repeat
    const sp = selectKuroganeSpecial(1, 3.0, true, {}, 'sp_iron_fortress', () => 0.0);
    assert.ok(sp && sp.id !== 'sp_iron_fortress');
    // Cooldown gate
    const cds: Record<string, number> = {
      sp_iron_fortress: 5,
      sp_citadel_shield_crash: 5,
      sp_fortress_quake: 5,
    };
    assert.equal(selectKuroganeSpecial(1, 3.0, true, cds, undefined), null);
  });

  it('defines 9 unique counter attacks (3 per phase) and enforces no back-to-back repeat', () => {
    const allCounters = Object.values(KUROGANE_COUNTERS);
    assert.equal(allCounters.length, 9);
    const uniq = new Set(allCounters.map((c) => c.id));
    assert.equal(uniq.size, 9);
    assert.equal(KUROGANE_COUNTER_IDS_BY_PHASE[1].length, 3);
    assert.equal(KUROGANE_COUNTER_IDS_BY_PHASE[2].length, 3);
    assert.equal(KUROGANE_COUNTER_IDS_BY_PHASE[3].length, 3);

    // Steel Punish is strictly odachi ONLY (no pistol)
    assert.ok(KUROGANE_COUNTERS.p3_steel_punish.moves.every((m) => !m.pistolShot));
    assert.equal(KUROGANE_COUNTERS.p3_gunfire_reversal.moves.filter((m) => m.pistolShot).length, 2);
    assert.equal(KUROGANE_COUNTERS.p3_desperate_pursuit.moves.filter((m) => m.pistolShot).length, 1);
    assert.equal(KUROGANE_COUNTERS.p1_halberd_punish.moves[0].peril, 3);

    // Anti-repeat
    const c1 = selectKuroganeCounter(3, 'deflect_block', 'kurogane_ctr_p3_gunfire_reversal', 3.0, true);
    assert.ok(c1 && c1.id !== 'kurogane_ctr_p3_gunfire_reversal');
    const c2 = selectKuroganeCounter(1, 'whiff', 'kurogane_ctr_p1_halberd_punish', 3.0, true);
    assert.ok(c2 && c2.id !== 'kurogane_ctr_p1_halberd_punish');
    assert.equal(selectKuroganeCounter(2, 'retreat', undefined, 4.0, false), null);
  });

  it('enforces mutual posture on Normal Block, 4-tier posture band, anti-repeat combo selection, and variable recovery', () => {
    const prof = getBossAIProfile(KUROGANE_ID)!;
    const st = createBossCombatState(KUROGANE_ID, 1);

    // Normal Block raises player posture AND Kurogane's posture (strictly smaller)
    const defRes = evaluateBossDefense(
      prof,
      st,
      {
        isFrontHit: true,
        isCounter: false,
        isSweepPunish: false,
        isPerilous: false,
        isNoBounce: false,
        isHeavyPlayerAtk: false,
        playerPower: 1,
        attackDmg: 18,
        inActiveSwing: false,
        inRecovery: false,
        isBroken: false,
        isShocked: false,
        isHurt: false,
        hasLOS: true,
        enemyPoRatio: 0.1,
        distance: 2.0,
      },
      (() => {
        const seq = [0.1, 0.95, 0.95];
        let idx = 0;
        return () => seq[idx++ % seq.length];
      })()
    );
    assert.equal(defRes.result, 'normal_block');
    assert.ok(defRes.playerPostureDelta > 0);
    assert.ok(defRes.enemyPostureDelta > 0);
    assert.ok(defRes.enemyPostureDelta < defRes.playerPostureDelta);

    // 4-tier posture bands
    assert.equal(getKuroganePostureBand(0.1), 'low');
    assert.equal(getKuroganePostureBand(0.5), 'medium');
    assert.equal(getKuroganePostureBand(0.75), 'high');
    assert.equal(getKuroganePostureBand(0.92), 'near_break');

    // High posture truncates long queued chains cleanly
    const stHi = createBossCombatState(KUROGANE_ID, 3);
    const hiChoice = chooseBossCombo(prof, stHi, mkCtx({ phase: 3, enemyPoRatio: 0.78 }), () => 0.4, 'kurogane_p3_iron_pursuit');
    assert.ok(hiChoice.queuedMoves.length <= 1);

    // Strict no back-to-back combo repeat
    const stRep = createBossCombatState(KUROGANE_ID, 2);
    const first = chooseBossCombo(prof, stRep, mkCtx({ phase: 2 }), () => 0.1);
    const second = chooseBossCombo(prof, stRep, mkCtx({ phase: 2 }), () => 0.1);
    assert.notEqual(first.combo.id, second.combo.id);

    // Conditional heal & retreat reactions (never guaranteed / never single retreat)
    assert.equal(shouldKuroganePunishHeal(12, true, 0, false, () => 0.01), false);
    assert.equal(shouldKuroganePunishHeal(3.5, false, 0, false, () => 0.01), false);
    assert.equal(shouldKuroganePunishHeal(3.5, true, 1.0, false, () => 0.01), false);
    assert.equal(chooseKuroganeRetreatReaction(3, 5.0, true, 1, undefined, () => 0.01), null);
    assert.equal(chooseKuroganeRetreatReaction(3, 5.0, true, 3, undefined, () => 0.99), null);
    assert.ok(chooseKuroganeRetreatReaction(3, 5.0, true, 3, undefined, () => 0.1));

    // Variable recovery scales with length, weight, pistol, whiff, and posture
    const lightHit = computeKuroganeRecoveryScale([prof.combos[0].moves[0]], false, 0.1);
    const heavyWhiff = computeKuroganeRecoveryScale(KUROGANE_SPECIALS.sp_fivefold_suppression.moves, true, 0.92);
    assert.ok(heavyWhiff > lightHit);
  });

  it('cleans up ephemeral state on interrupt/phase/target-loss/reset and never pollutes SaveState', () => {
    const mockStorage = installMockLocalStorage();
    restoreStorage = mockStorage.restore;

    const st = createBossCombatState(KUROGANE_ID, 1);
    st.activeComboId = 'kurogane_p1_iron_bastion';
    st.defenseState = 'blocking';
    st.defenseTimer = 0.2;
    onBossInterrupt(st, 'shock');
    assert.equal(st.activeComboId, null);
    assert.equal(st.defenseState, 'none');

    st.activeComboId = 'kurogane_p1_iron_thrust';
    onBossPhaseChange(st, 2);
    assert.equal(st.phase, 2);
    assert.equal(st.activeComboId, null);

    st.activeComboId = 'kurogane_p2_flaming_crescent';
    onBossTargetLost(st);
    assert.equal(st.activeComboId, null);

    resetBossCombatState(st, 1);
    assert.equal(st.obsTotal, 0);

    const sv = defaultSave();
    writeSlotSave(0, sv);
    const loaded = readSlotSave(0);
    assert.ok(loaded);
    const hydrated = hydrateSave(JSON.stringify(loaded));
    assert.equal('bossAI' in hydrated, false);
    assert.equal('kuroganeIronFortress' in hydrated, false);
    assert.equal('kuroganeLastCounterId' in hydrated, false);
    assert.equal('kuroganeShieldCracks' in hydrated, false);
    assert.equal('kuroganePerilCd' in hydrated, false);
    assert.equal('kuroganeCloseHoldT' in hydrated, false);
    assert.equal('kuroganeSmokePhase' in hydrated, false);
    assert.equal('kuroganeSmokeBlindT' in hydrated, false);
    assert.equal('kuroganeConsecTools' in hydrated, false);
    assert.equal('kuroganeWavePistolCd' in hydrated, false);
    assert.equal('pistolMesh' in hydrated, false);
  });

  it('enforces all protocol rework mechanics: 3-mark shield crack, special flags, cooldown gates, bash, pursuit, branches, and opener feint', () => {
    // 1. Signature «تشقق الدرع» 3-mark progression & 7.0s shatter duration
    assert.equal(KUROGANE_SHIELD_CRACKS_MAX, 3);
    assert.equal(KUROGANE_SHIELD_BREAK_DUR, 7.0);
    assert.deepEqual(advanceKuroganeShieldCracks(0), { cracks: 1, shattered: false });
    assert.deepEqual(advanceKuroganeShieldCracks(1), { cracks: 2, shattered: false });
    assert.deepEqual(advanceKuroganeShieldCracks(2), { cracks: 3, shattered: true });
    assert.deepEqual(advanceKuroganeShieldCracks(3), { cracks: 3, shattered: true });

    // 2. All 9 specials mark every move with isKuroganeSpecial: true
    for (const id of KUROGANE_SPECIAL_IDS) {
      assert.ok(
        KUROGANE_SPECIALS[id].moves.every((m) => m.isKuroganeSpecial === true),
        `${id} moves must set isKuroganeSpecial: true`
      );
    }

    // 3. Protocol timing constants
    assert.ok(KUROGANE_PERIL_MIN_GAP >= 0.7);
    assert.equal(KUROGANE_SMOKE_BLIND_DUR, 1.5);
    assert.ok(KUROGANE_SPECIAL_LINK_MIN_GAP >= 0.5);
    assert.ok(KUROGANE_WAVE_PISTOL_MIN_GAP >= 1.5);
    assert.equal(KUROGANE_CLOSE_BASH_TRIG, 2.0);
    assert.equal(KUROGANE_OPENER_FEINT_DELAY, 0.25);

    // 4. Wave-pistol gate excludes pistol specials during active shockwave gap
    assert.equal(selectKuroganeSpecial(3, 5.0, true, {}, undefined, () => 0.0, 1.2), null);
    assert.ok(selectKuroganeSpecial(3, 5.0, true, {}, undefined, () => 0.0, 0));

    // 5. Conditional opener feint delay (never perilous, never pistol, never back-to-back)
    assert.equal(shouldKuroganeDelayOpener(true, false, false, () => 0.01), false);
    assert.equal(shouldKuroganeDelayOpener(false, true, false, () => 0.01), false);
    assert.equal(shouldKuroganeDelayOpener(false, false, true, () => 0.01), false);
    assert.equal(shouldKuroganeDelayOpener(false, false, false, () => 0.05), true);
    assert.equal(shouldKuroganeDelayOpener(false, false, false, () => 0.9), false);

    // 6. Phase 1 «دفعة الدرع» bash -> Mikiriable thrust pushback combo
    const bash = getKuroganeShieldBashCombo();
    assert.equal(bash.id, 'kurogane_p1_shield_bash_thrust');
    assert.equal(bash.moves.length, 2);
    assert.equal(bash.moves[1].peril, 3);

    // 7. Double prosthetic tool pursuit per phase
    assert.equal(getKuroganeDoubleToolPursuit(1, 2.7).id, 'kurogane_p1_fortress_breaker');
    assert.equal(getKuroganeDoubleToolPursuit(2, 2.7).id, 'kurogane_p2_burning_pursuit');
    assert.equal(getKuroganeDoubleToolPursuit(3, 2.7).id, 'kurogane_p3_iron_pursuit');

    // 8. Mid-combo shield stop on Iron Bastion & 4-hit extended branch on Flaming Crescent
    const prof = getBossAIProfile(KUROGANE_ID)!;
    const stIb = createBossCombatState(KUROGANE_ID, 1);
    stIb.activeComboId = 'kurogane_p1_iron_bastion';
    const ibBr = chooseBossComboBranch(prof, stIb, 0, 'blocked', mkCtx({ phase: 1, distance: 1.5 }), null, () => 0.1);
    assert.equal(ibBr.branchId, 'kurogane_ib_stop_shield');
    assert.equal(ibBr.endCombo, true);

    const stFc = createBossCombatState(KUROGANE_ID, 2);
    stFc.activeComboId = 'kurogane_p2_flaming_crescent';
    const fcBr = chooseBossComboBranch(prof, stFc, 2, 'blocked', mkCtx({ phase: 2, distance: 1.5 }), null, () => 0.1);
    assert.equal(fcBr.branchId, 'kurogane_fc_4th_vert');
    assert.ok(fcBr.move && fcBr.move.heavy === true);
  });
});
