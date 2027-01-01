import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { MAIN_BOSS_MAP } from '../src/game/enemies/mainBosses';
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
  HAYATE_ID,
  HAYATE_PERIL_MIN_GAP,
  HAYATE_SMOKE_BLIND_DUR,
  HAYATE_OPENER_FEINT_DELAY,
  HAYATE_SPECIAL_LINK_MIN_GAP,
  HAYATE_FEINT_CHANCE,
  HAYATE_FIRECRACKER_STARTLE_MUL,
  HAYATE_P3_BOLT_DELAY_DUR,
  HAYATE_P3_BOLT_REV_PO_MUL,
  HAYATE_ARENA_MARGIN,
  HAYATE_SPECIAL_IDS,
  HAYATE_SPECIALS,
  HAYATE_COUNTERS,
  HAYATE_COUNTER_IDS_BY_PHASE,
  getHayateCounterComboId,
  selectHayateSpecial,
  getHayateDoubleToolPursuit,
  shouldHayateDelayOpener,
  stepHayateThunderExchange,
  clampHayateArenaPoint,
} from '../src/game/enemies/bosses/hayateAI';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import { hydrateSave, writeSlotSave, readSlotSave } from '../src/game/narrative/saveSlots.ts';
import { installMockLocalStorage } from './helpers/mockStorage';

const mkCtx = (over: Partial<BossDecisionContext> = {}): BossDecisionContext => ({
  distance: 3.1,
  reach: 2.65,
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

describe('Hayate, Tengu of the Storm (mboss_yukitsume) Boss Protocol Verification', () => {
  let restoreStorage: (() => void) | null = null;
  afterEach(() => {
    if (restoreStorage) {
      restoreStorage();
      restoreStorage = null;
    }
  });

  it('preserves MAIN_BOSS_MAP[mboss_yukitsume] identity, stats, resistances, statuses, arena, and tactics', () => {
    const mb = MAIN_BOSS_MAP[HAYATE_ID];
    assert.ok(mb, 'Hayate main boss definition must exist');
    assert.equal(mb.id, 'mboss_yukitsume');
    assert.equal(mb.regionId, 'yukitsume_peaks');
    assert.equal(mb.sealId, 'seal_yukitsume');
    assert.equal(mb.weaponStyle, 'tengu_gale');
    assert.equal(mb.enemy.lives, 3);
    assert.equal(mb.enemy.hp, 270);
    assert.equal(mb.enemy.pm, 0.56);
    assert.equal(mb.enemy.reach, 2.65);
    assert.equal(mb.enemy.spd, 3.45);
    assert.equal(mb.enemy.guard, 2);
    assert.equal(mb.enemy.antiAir, true);
    assert.equal(mb.homeY, 7.0);
    assert.deepEqual(mb.enemy.arena, [451, 480, -343, -317]);
    assert.deepEqual(mb.resist, {
      burn: 1.25,
      poison: 0.8,
      terror: 0.5,
      lightning: 0.25,
    });
    assert.deepEqual(mb.atkStatus, {
      peril: { kind: 'lightning', amount: 85 },
      phase2: { kind: 'lightning', amount: 55 },
      phase3: { kind: 'lightning', amount: 85 },
    });
    assert.equal(mb.tactics.rangedKind, 'bolt');
    assert.equal(mb.tactics.rangedMinDist, 5.5);
    assert.equal(mb.tactics.rangedMaxDist, 23);
    assert.equal(mb.tactics.slamWave, true);
    assert.equal(mb.tactics.leapChance, 0.36);
    assert.equal(mb.tactics.sidestepChance, 0.35);
  });

  it('defines exact 3 phases and 15 approved combos (5 per phase) with protocol branch counts and peril gaps', () => {
    const profile = getBossAIProfile(HAYATE_ID);
    assert.ok(profile, 'Hayate boss AI profile must exist');
    assert.equal(profile.phases.length, 3);
    assert.equal(profile.minObservationCount, 4);

    const p1 = getBossPhaseTuning(profile, 1);
    const p2 = getBossPhaseTuning(profile, 2);
    const p3 = getBossPhaseTuning(profile, 3);
    assert.equal(p1.comboIds.length, 5);
    assert.equal(p2.comboIds.length, 5);
    assert.equal(p3.comboIds.length, 5);
    assert.equal(p1.recoveryMul, 0.87);
    assert.equal(p2.recoveryMul, 0.81);
    assert.equal(p3.recoveryMul, 0.75);

    const byId = new Map(profile.combos.map((c) => [c.id, c]));
    assert.equal(byId.get('hayate_p1_north_wind')?.branches?.length, 3);
    assert.equal(byId.get('hayate_p1_tengu_wings')?.branches?.length, 2);
    assert.equal(byId.get('hayate_p1_hawk_beak')?.branches?.length, 1);
    assert.equal(byId.get('hayate_p2_rising_storm')?.branches?.length, 3);
    assert.equal(byId.get('hayate_p2_rising_storm')?.moves.length, 4);
    assert.equal(byId.get('hayate_p3_seven_heavens')?.branches?.length, 2);
    assert.equal(byId.get('hayate_p3_seven_heavens')?.moves.length, 4);
    assert.equal(byId.get('hayate_p3_storm_cross')?.moves.length, 4);

    // Ensure consecutive perilous moves within every combo obey >= 0.7s gap
    for (const ph of [p1, p2, p3]) {
      for (const id of ph.comboIds) {
        const c = byId.get(id);
        assert.ok(c, `Missing combo ${id}`);
        assert.ok(c.moves.length >= 1 && c.moves.length <= 4);
        for (let i = 0; i < c.moves.length - 1; i++) {
          const cur = c.moves[i];
          const nxt = c.moves[i + 1];
          if (cur.peril && nxt.peril) {
            assert.ok(cur.r + nxt.w >= HAYATE_PERIL_MIN_GAP, `Perilous gap too short in ${id}`);
          }
        }
      }
    }
  });

  it('prevents back-to-back exact combo repeat in chooseBossCombo', () => {
    const profile = getBossAIProfile(HAYATE_ID)!;
    const state = createBossCombatState(HAYATE_ID, 2);
    const first = chooseBossCombo(profile, state, mkCtx({ phase: 2 }), () => 0);
    const second = chooseBossCombo(profile, state, mkCtx({ phase: 2 }), () => 0);
    assert.notEqual(second.combo.id, first.combo.id);
  });

  it('defines 3 specials with isHayateSpecial, P2/P3 Sword Bolt, zero-damage Fan Gust, LOS gate, and anti-repeat', () => {
    assert.equal(HAYATE_SPECIAL_IDS.length, 3);
    for (const id of HAYATE_SPECIAL_IDS) {
      const sp = HAYATE_SPECIALS[id];
      assert.ok(sp.moves.length >= 1);
      assert.ok(sp.moves.every((m) => m.isHayateSpecial === true));
      assert.equal(sp.requiresLOS, true);
    }

    assert.deepEqual(HAYATE_SPECIALS.sp_sword_bolt.phases, [2, 3]);
    assert.equal(HAYATE_SPECIALS.sp_sword_bolt.moves[0].peril, 4);
    assert.equal(HAYATE_SPECIALS.sp_crush_wave.moves[0].peril, 1);
    assert.ok((HAYATE_SPECIALS.sp_crush_wave.moves[0].hopUp ?? 0) > 4);
    assert.equal(HAYATE_SPECIALS.sp_fan_gust.moves[0].dm, 0);
    assert.equal(HAYATE_SPECIALS.sp_fan_gust.moves[0].po, 15);
    assert.equal(HAYATE_SPECIALS.sp_fan_gust.moves[0].windWave, 'forward');
    assert.equal(HAYATE_SPECIALS.sp_fan_gust.moves[0].hayateFanGust, true);

    // LOS lost -> null
    assert.equal(selectHayateSpecial(2, 4.0, false, {}, undefined, () => 0), null);
    // P1 skips sp_sword_bolt and starts at sp_crush_wave
    assert.equal(selectHayateSpecial(1, 4.0, true, {}, undefined, () => 0)?.id, 'sp_crush_wave');
    // Anti-repeat moves from sp_crush_wave to sp_fan_gust in P1
    assert.equal(selectHayateSpecial(1, 4.0, true, {}, 'sp_crush_wave', () => 0)?.id, 'sp_fan_gust');
    // P2 unlocks sp_sword_bolt
    assert.equal(selectHayateSpecial(2, 4.0, true, {}, undefined, () => 0)?.id, 'sp_sword_bolt');
  });

  it('defines 9 unique phase-matched counters (3 per phase) without immediate repeat', () => {
    const allCounters = Object.values(HAYATE_COUNTERS);
    assert.equal(allCounters.length, 9);
    assert.equal(new Set(allCounters.map((c) => c.id)).size, 9);

    for (const phase of [1, 2, 3] as const) {
      const pool = HAYATE_COUNTER_IDS_BY_PHASE[phase];
      assert.equal(pool.length, 3);
      const first = getHayateCounterComboId(phase);
      const second = getHayateCounterComboId(phase, first);
      assert.ok(pool.includes(first));
      assert.ok(pool.includes(second));
      assert.notEqual(second, first);
    }
  });

  it('implements signature Thunder Exchange («تبادل الرعد») two-step lightning reversal and P3 posture reward', () => {
    const firstRev = stepHayateThunderExchange(false, 2);
    assert.equal(firstRev.outcome, 'enemy_counter_bolt');
    assert.equal(firstRev.nextPending, true);
    assert.equal(firstRev.phase3BoltReversedGain, false);

    const secondRevP2 = stepHayateThunderExchange(true, 2);
    assert.equal(secondRevP2.outcome, 'stun_and_break');
    assert.equal(secondRevP2.nextPending, false);
    assert.equal(secondRevP2.phase3BoltReversedGain, false);

    const secondRevP3 = stepHayateThunderExchange(true, 3);
    assert.equal(secondRevP3.outcome, 'stun_and_break');
    assert.equal(secondRevP3.nextPending, false);
    assert.equal(secondRevP3.phase3BoltReversedGain, true);
  });

  it('clamps peak coordinates safely inside Yukitsume Peak arena [141, 170, -123, -97] with cliff margin', () => {
    const arena: [number, number, number, number] = [141, 170, -123, -97];
    const pLow = clampHayateArenaPoint(100, -150, arena);
    assert.ok(pLow.x >= arena[0] + HAYATE_ARENA_MARGIN && pLow.x <= arena[1] - HAYATE_ARENA_MARGIN);
    assert.ok(pLow.z >= arena[2] + HAYATE_ARENA_MARGIN && pLow.z <= arena[3] - HAYATE_ARENA_MARGIN);

    const pHigh = clampHayateArenaPoint(200, -70, arena);
    assert.ok(pHigh.x >= arena[0] + HAYATE_ARENA_MARGIN && pHigh.x <= arena[1] - HAYATE_ARENA_MARGIN);
    assert.ok(pHigh.z >= arena[2] + HAYATE_ARENA_MARGIN && pHigh.z <= arena[3] - HAYATE_ARENA_MARGIN);
  });

  it('selects phase-appropriate double prosthetic tool pursuit combos', () => {
    assert.equal(getHayateDoubleToolPursuit(1, 2.65).id, 'hayate_p1_hawk_beak');
    assert.equal(getHayateDoubleToolPursuit(2, 2.65).id, 'hayate_p2_lightning_dive');
    assert.equal(getHayateDoubleToolPursuit(3, 2.65).id, 'hayate_p3_thunderfall');
  });

  it('forbids opener feints on perilous moves, lightning attacks, and back-to-back feints (§15.8)', () => {
    assert.equal(HAYATE_FEINT_CHANCE, 0.29);
    assert.equal(shouldHayateDelayOpener(true, false, false, () => 0), false);
    assert.equal(shouldHayateDelayOpener(false, true, false, () => 0), false);
    assert.equal(shouldHayateDelayOpener(false, false, true, () => 0), false);
    assert.equal(shouldHayateDelayOpener(false, false, false, () => 0.15), true);
    assert.equal(shouldHayateDelayOpener(false, false, false, () => 0.5), false);
  });

  it('enforces all protocol timing, startle, and Phase 3 bolt constants', () => {
    assert.ok(HAYATE_PERIL_MIN_GAP >= 0.7);
    assert.equal(HAYATE_SMOKE_BLIND_DUR, 1.5);
    assert.equal(HAYATE_OPENER_FEINT_DELAY, 0.25);
    assert.ok(HAYATE_SPECIAL_LINK_MIN_GAP >= 0.5);
    assert.equal(HAYATE_FIRECRACKER_STARTLE_MUL, 0.55);
    assert.ok(HAYATE_P3_BOLT_DELAY_DUR > 1.0);
    assert.ok(HAYATE_P3_BOLT_REV_PO_MUL > 1.2);
  });

  it('integrates cleanly with generic Boss Combat AI lifecycle without polluting SaveState', () => {
    const profile = getBossAIProfile(HAYATE_ID)!;
    const state = createBossCombatState(HAYATE_ID, 1);

    const chosen = chooseBossCombo(profile, state, mkCtx({ phase: 1 }));
    assert.ok(chosen.firstMove);

    const def = evaluateBossDefense(profile, state, {
      isFrontHit: true,
      isCounter: false,
      isSweepPunish: false,
      isPerilous: false,
      isNoBounce: false,
      isHeavyPlayerAtk: false,
      playerPower: 1,
      attackDmg: 24,
      inActiveSwing: false,
      inRecovery: false,
      isBroken: false,
      isShocked: false,
      isHurt: false,
      hasLOS: true,
      enemyPoRatio: 0.2,
      distance: 2.2,
    });
    assert.ok(['none', 'normal_block', 'perfect_deflect'].includes(def.result));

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
      Object.keys(loaded).some((k) => k.toLowerCase().includes('hayate')),
      false,
      'No ephemeral hayate* fields may persist in SaveState'
    );
  });
});
