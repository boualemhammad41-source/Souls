import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { MAIN_BOSS_MAP, MAIN_BOSS_REQUIRED_SEALS, countRegionalSeals } from '../src/game/enemies/mainBosses';
import {
  getBossAIProfile,
  getBossPhaseTuning,
  createBossCombatState,
  evaluateBossDefense,
  chooseBossCombo,
  onBossInterrupt,
  onBossPhaseChange,
  onBossTargetLost,
  resetBossCombatState,
  type BossDecisionContext,
} from '../src/game/enemies/bosses/bossCombatAI';
import {
  KAGE_ID,
  KAGE_ARENA,
  KAGE_P3_BARRIER_INSET,
  KAGE_PERIL_MIN_GAP,
  KAGE_SMOKE_BLIND_DUR,
  KAGE_OPENER_FEINT_DELAY,
  KAGE_SPECIAL_LINK_MIN_GAP,
  KAGE_FEINT_CHANCE,
  KAGE_MAX_CONSEC_DEFLECTS,
  KAGE_MAX_EDGE_COMBOS,
  KAGE_SPECIAL_IDS,
  KAGE_SPECIALS,
  KAGE_COUNTERS,
  KAGE_COUNTER_IDS_BY_PHASE,
  KAGE_MEMORY_SIGNATURES,
  getKageCounterComboId,
  selectKageSpecial,
  selectKageMemorySignature,
  stepKageEclipseLightning,
  getKageBarrierArena,
  getKageDoubleToolPursuit,
  shouldKageDelayOpener,
} from '../src/game/enemies/bosses/kageAI';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import { hydrateSave, writeSlotSave, readSlotSave } from '../src/game/narrative/saveSlots.ts';
import { installMockLocalStorage } from './helpers/mockStorage';

const mkCtx = (over: Partial<BossDecisionContext> = {}): BossDecisionContext => ({
  distance: 3.1,
  reach: 2.45,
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

describe('Shogun Kage (boss) Boss Protocol Verification', () => {
  let restoreStorage: (() => void) | null = null;
  afterEach(() => {
    if (restoreStorage) {
      restoreStorage();
      restoreStorage = null;
    }
  });

  it('preserves MAIN_BOSS_MAP[boss] identity, stats, resistances, statuses, arena, and tactics', () => {
    const mb = MAIN_BOSS_MAP[KAGE_ID];
    assert.ok(mb, 'Shogun Kage main boss definition must exist');
    assert.equal(mb.id, 'boss');
    assert.equal(mb.existingEnemy, true);
    assert.equal(mb.regionId, 'tsukishiro_dominion');
    assert.equal(mb.sealId, 'seal_tsukishiro');
    assert.equal(mb.weaponStyle, 'shogun_eclipse');
    assert.equal(mb.enemy.lives, 3);
    assert.equal(mb.enemy.hp, 265);
    assert.equal(mb.enemy.pm, 0.54);
    assert.equal(mb.enemy.reach, 2.45);
    assert.equal(mb.enemy.spd, 3.15);
    assert.equal(mb.enemy.guard, 2);
    assert.equal(mb.enemy.antiAir, true);
    assert.equal(mb.homeY, 3.6);
    assert.deepEqual(mb.arena, [-24, 24, -288, -254]);
    assert.deepEqual(mb.enemy.arena, KAGE_ARENA);
    assert.deepEqual(mb.resist, {
      burn: 0.7,
      poison: 0.65,
      terror: 0.35,
      lightning: 0.6,
    });
    assert.deepEqual(mb.atkStatus, {
      peril: { kind: 'burn', amount: 42 },
      phase2: { kind: 'lightning', amount: 75 },
      phase3: { kind: 'lightning', amount: 90 },
    });
    assert.equal(mb.tactics.rangedKind, 'bolt');
    assert.equal(mb.tactics.rangedMinDist, 6.5);
    assert.equal(mb.tactics.rangedMaxDist, 25);
    assert.deepEqual(mb.tactics.rangedCd, [4.2, 6.0]);
    assert.equal(mb.tactics.slamWave, true);
    assert.equal(mb.tactics.sidestepChance, 0.36);
    assert.equal(mb.tactics.leapChance, 0.25);
    assert.equal(mb.tactics.armorTag, true);
    assert.equal(mb.tactics.malEligible, true);

    assert.equal(MAIN_BOSS_REQUIRED_SEALS, 3);
    assert.equal(countRegionalSeals(['seal_aokiba', 'seal_kokuen']), 2);
    assert.equal(countRegionalSeals(['seal_aokiba', 'seal_yukitsume', 'seal_kokuen']), 3);
  });

  it('matches Kage defense profile and enforces mandatory counter on 3rd consecutive perfect deflect', () => {
    const profile = getBossAIProfile(KAGE_ID)!;
    assert.ok(profile);
    assert.equal(profile.defense.defensiveFrequency, 0.75);
    assert.equal(profile.defense.normalBlockChance, 0.5);
    assert.equal(profile.defense.perfectDeflectChance, 0.38);
    assert.equal(profile.defense.consecutiveDeflectCap, 3);
    assert.equal(profile.defense.minReactionDelay, 0.11);
    assert.equal(profile.defense.perfectDeflectCounterChance, 0.83);
    assert.equal(profile.defense.blockCounterChance, 0.54);
    assert.equal(profile.defense.blockRepositionChance, 0.46);
    assert.equal(profile.defense.blockPosturePressure, 20);
    assert.equal(profile.defense.blockSelfPostureCost, 8.2);
    assert.equal(profile.defense.perfectDeflectPosturePressure, 31);
    assert.equal(profile.defense.perfectDeflectSelfPostureCost, 3.7);
    assert.equal(profile.defense.recoveryScale, 0.81);
    assert.equal(profile.defense.feintChance, 0.35);

    const state = createBossCombatState(KAGE_ID, 2);
    state.consecutiveDeflects = KAGE_MAX_CONSEC_DEFLECTS - 1;
    state.counterCd = 2.0; // On cooldown normally, yet 3rd deflect forces counter (§20.3)

    const res = evaluateBossDefense(
      profile,
      state,
      {
        isFrontHit: true,
        isCounter: false,
        isSweepPunish: false,
        isPerilous: false,
        isNoBounce: false,
        isHeavyPlayerAtk: false,
        playerPower: 1,
        attackDmg: 22,
        inActiveSwing: false,
        inRecovery: false,
        isBroken: false,
        isShocked: false,
        isHurt: false,
        hasLOS: true,
        enemyPoRatio: 0.15,
        distance: 2.0,
      },
      // Fixed low rng selects defensive pass + perfect_deflect branch while still skipping normal counter if counterCd>0 unless forced
      (() => {
        const vals = [0.05, 0.05, 0.99];
        let idx = 0;
        return () => vals[idx++ % vals.length];
      })()
    );
    assert.equal(res.result, 'perfect_deflect');
    assert.ok(res.counterComboId, '3rd consecutive perfect deflect must trigger mandatory counter');
    assert.ok(KAGE_COUNTER_IDS_BY_PHASE[2].includes(res.counterComboId!));
  });

  it('defines exact 3 phases and 15 approved combos (5 per phase) with protocol branch counts, 5-hit finisher, and peril gaps', () => {
    const profile = getBossAIProfile(KAGE_ID)!;
    assert.equal(profile.phases.length, 3);
    assert.equal(profile.minObservationCount, 4);

    const p1 = getBossPhaseTuning(profile, 1);
    const p2 = getBossPhaseTuning(profile, 2);
    const p3 = getBossPhaseTuning(profile, 3);
    assert.equal(p1.comboIds.length, 5);
    assert.equal(p2.comboIds.length, 5);
    assert.equal(p3.comboIds.length, 5);
    assert.equal(p1.recoveryMul, 0.81);
    assert.equal(p2.recoveryMul, 0.75);
    assert.equal(p3.recoveryMul, 0.69);

    const byId = new Map(profile.combos.map((c) => [c.id, c]));
    assert.equal(byId.get('boss_p1_iaido_chain')?.branches?.length, 3);
    assert.equal(byId.get('boss_p1_diag_cross')?.branches?.length, 1);
    assert.equal(byId.get('boss_p1_thrust_feint')?.branches?.length, 1);
    assert.equal(byId.get('boss_p1_delayed_cleave')?.branches, undefined);
    assert.equal(byId.get('boss_p1_sweep_solo')?.branches?.length, 1);

    assert.equal(byId.get('boss_p2_yari_skewer')?.branches?.length, 2);
    const yariSpin = byId.get('boss_p2_yari_spin');
    assert.ok(yariSpin);
    assert.equal(yariSpin.moves.length, 3);
    assert.equal(yariSpin.moves[1].peril, 2);
    assert.equal(yariSpin.moves[2].peril, 3);
    assert.ok(yariSpin.moves[1].r + yariSpin.moves[2].w >= KAGE_PERIL_MIN_GAP);

    const nitoEclipse = byId.get('boss_p3_nito_eclipse');
    assert.ok(nitoEclipse);
    assert.equal(nitoEclipse.moves.length, 5);
    assert.equal(nitoEclipse.branches?.length, 2);

    // Ensure consecutive perilous moves within every combo obey >= 0.7s gap
    for (const ph of [p1, p2, p3]) {
      for (const id of ph.comboIds) {
        const c = byId.get(id);
        assert.ok(c, `Missing combo ${id}`);
        assert.ok(c.moves.length >= 1 && c.moves.length <= 5);
        for (let i = 0; i < c.moves.length - 1; i++) {
          const cur = c.moves[i];
          const nxt = c.moves[i + 1];
          if (cur.peril && nxt.peril) {
            assert.ok(cur.r + nxt.w >= KAGE_PERIL_MIN_GAP, `Perilous gap too short in ${id}`);
          }
        }
      }
    }
  });

  it('prevents back-to-back exact combo repeat in chooseBossCombo', () => {
    const profile = getBossAIProfile(KAGE_ID)!;
    const state = createBossCombatState(KAGE_ID, 3);
    const first = chooseBossCombo(profile, state, mkCtx({ phase: 3 }), () => 0);
    const second = chooseBossCombo(profile, state, mkCtx({ phase: 3 }), () => 0);
    assert.notEqual(second.combo.id, first.combo.id);
  });

  it('defines 4 specials with isKageSpecial, LOS gate, Phase 3 Palace Barrier narrowing, and anti-repeat', () => {
    assert.equal(KAGE_SPECIAL_IDS.length, 4);
    for (const id of KAGE_SPECIAL_IDS) {
      const sp = KAGE_SPECIALS[id];
      assert.ok(sp.moves.length >= 1);
      assert.ok(sp.moves.every((m) => m.isKageSpecial === true));
      assert.equal(sp.requiresLOS, true);
    }

    assert.equal(KAGE_SPECIALS.sp_palace_barrier.moves[0].kageBarrierCast, true);
    assert.equal(selectKageSpecial(1, 3.0, false, {}, undefined, false, () => 0), null);
    assert.equal(selectKageSpecial(1, 3.0, true, {}, undefined, false, () => 0)?.id, 'sp_crush_wave');
    // Phase 3 prioritizes Palace Barrier when inactive & off cooldown
    assert.equal(selectKageSpecial(3, 4.0, true, {}, undefined, false, () => 0)?.id, 'sp_palace_barrier');
    // Anti-repeat avoids lastSpecialId when barrier is active
    assert.equal(selectKageSpecial(3, 4.0, true, {}, 'sp_sky_bolt', true, () => 0)?.id, 'sp_black_thunder');

    // Palace Barrier bounds inset by 4.5m on every edge
    assert.deepEqual(getKageBarrierArena(KAGE_ARENA, false), KAGE_ARENA);
    assert.deepEqual(getKageBarrierArena(KAGE_ARENA, true), [
      KAGE_ARENA[0] + KAGE_P3_BARRIER_INSET,
      KAGE_ARENA[1] - KAGE_P3_BARRIER_INSET,
      KAGE_ARENA[2] + KAGE_P3_BARRIER_INSET,
      KAGE_ARENA[3] - KAGE_P3_BARRIER_INSET,
    ]);
  });

  it('defines 9 unique phase-matched counters (3 per phase) without immediate repeat', () => {
    const allCounters = Object.values(KAGE_COUNTERS);
    assert.equal(allCounters.length, 9);
    assert.equal(new Set(allCounters.map((c) => c.id)).size, 9);

    for (const phase of [1, 2, 3] as const) {
      const pool = KAGE_COUNTER_IDS_BY_PHASE[phase];
      assert.equal(pool.length, 3);
      const first = getKageCounterComboId(phase);
      const second = getKageCounterComboId(phase, first);
      assert.ok(pool.includes(first));
      assert.ok(pool.includes(second));
      assert.notEqual(second, first);
    }
  });

  it('implements Signature «خسوف الذكريات» borrowed boss echoes per phase and 2-step Phase 3 lightning clash', () => {
    assert.equal(KAGE_MEMORY_SIGNATURES[1].move.sheathDraw, true);
    assert.equal(KAGE_MEMORY_SIGNATURES[2].move.peril, 3);
    assert.equal(KAGE_MEMORY_SIGNATURES[3].move.peril, 4);

    assert.equal(selectKageMemorySignature(1, undefined, false, 4.0), null);
    assert.equal(selectKageMemorySignature(1, 1, true, 4.0), null);
    assert.equal(selectKageMemorySignature(1, undefined, true, 9.0), null);
    assert.equal(selectKageMemorySignature(1, undefined, true, 4.5)?.tag, 'takeshi_draw');
    assert.equal(selectKageMemorySignature(2, 1, true, 4.5)?.tag, 'shinobu_thrust');
    assert.equal(selectKageMemorySignature(3, 2, true, 4.5)?.tag, 'hayate_thunder');

    const firstClash = stepKageEclipseLightning(false, 3);
    assert.equal(firstClash.outcome, 'enemy_counter_bolt');
    assert.equal(firstClash.nextPending, true);

    const secondClash = stepKageEclipseLightning(true, 3);
    assert.equal(secondClash.outcome, 'stun_and_break');
    assert.equal(secondClash.nextPending, false);
  });

  it('selects double prosthetic tool pursuit combos and enforces opener feint & edge guardrails', () => {
    assert.equal(getKageDoubleToolPursuit(1, 2.45).id, 'boss_p1_thrust_feint');
    assert.equal(getKageDoubleToolPursuit(2, 2.45).id, 'boss_p2_yari_skewer');
    assert.equal(getKageDoubleToolPursuit(3, 2.45).id, 'boss_p3_black_thunder');

    assert.equal(KAGE_FEINT_CHANCE, 0.35);
    assert.equal(shouldKageDelayOpener(true, false, false, () => 0), false);
    assert.equal(shouldKageDelayOpener(false, true, false, () => 0), false);
    assert.equal(shouldKageDelayOpener(false, false, true, () => 0), false);
    assert.equal(shouldKageDelayOpener(false, false, false, () => 0.2), true);
    assert.equal(shouldKageDelayOpener(false, false, false, () => 0.6), false);

    assert.equal(KAGE_MAX_EDGE_COMBOS, 2);
    assert.ok(KAGE_PERIL_MIN_GAP >= 0.7);
    assert.equal(KAGE_SMOKE_BLIND_DUR, 1.5);
    assert.equal(KAGE_OPENER_FEINT_DELAY, 0.25);
    assert.ok(KAGE_SPECIAL_LINK_MIN_GAP >= 0.5);
  });

  it('integrates cleanly with generic Boss Combat AI lifecycle without polluting SaveState', () => {
    const profile = getBossAIProfile(KAGE_ID)!;
    const state = createBossCombatState(KAGE_ID, 1);

    const chosen = chooseBossCombo(profile, state, mkCtx({ phase: 1 }));
    assert.ok(chosen.firstMove);

    onBossInterrupt(state, 'hurt');
    assert.equal(state.activeComboId, null);

    onBossPhaseChange(state, 3);
    assert.equal(state.phase, 3);

    onBossTargetLost(state);
    resetBossCombatState(state, 1);
    assert.equal(state.activeComboId, null);

    const mock = installMockLocalStorage();
    restoreStorage = mock.restore;
    const sv = defaultSave();
    writeSlotSave(0, sv);
    const loaded = hydrateSave(JSON.stringify(readSlotSave(0)));
    assert.equal(
      Object.keys(loaded).some((k) => k.toLowerCase().startsWith('kage')),
      false,
      'No ephemeral kage* fields may persist in SaveState'
    );
  });
});
