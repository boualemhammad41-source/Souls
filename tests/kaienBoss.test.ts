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
  KAIEN_ID,
  KAIEN_PERIL_MIN_GAP,
  KAIEN_SMOKE_BLIND_DUR,
  KAIEN_OPENER_FEINT_DELAY,
  KAIEN_FEINT_MIN_COMBOS,
  KAIEN_SPECIAL_LINK_MIN_GAP,
  KAIEN_TIDE_CYCLE,
  KAIEN_TIDE_ACTIVE_DUR,
  KAIEN_TIDE_EXHAUST_DUR,
  KAIEN_TIDE_WAVE_RAD_MUL,
  KAIEN_TIDE_WAVE_SPD_MUL,
  KAIEN_SPECIAL_IDS,
  KAIEN_SPECIALS,
  KAIEN_COUNTERS,
  KAIEN_COUNTER_IDS_BY_PHASE,
  getKaienCounterComboId,
  selectKaienSpecial,
  getKaienDoubleToolPursuit,
  shouldKaienDelayOpener,
  stepKaienTideCycle,
} from '../src/game/enemies/bosses/kaienAI';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import { hydrateSave, writeSlotSave, readSlotSave } from '../src/game/narrative/saveSlots.ts';
import { installMockLocalStorage } from './helpers/mockStorage';

const mkCtx = (over: Partial<BossDecisionContext> = {}): BossDecisionContext => ({
  distance: 3.0,
  reach: 2.75,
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

describe('Admiral Kaien (mboss_namikage) Boss Protocol Verification', () => {
  let restoreStorage: (() => void) | null = null;
  afterEach(() => {
    if (restoreStorage) {
      restoreStorage();
      restoreStorage = null;
    }
  });

  it('preserves MAIN_BOSS_MAP[mboss_namikage] identity, stats, resistances, statuses, arena, and tactics', () => {
    const mb = MAIN_BOSS_MAP[KAIEN_ID];
    assert.ok(mb, 'Kaien main boss definition must exist');
    assert.equal(mb.id, 'mboss_namikage');
    assert.equal(mb.regionId, 'namikage_shore');
    assert.equal(mb.sealId, 'seal_namikage');
    assert.equal(mb.weaponStyle, 'tide_anchor');
    assert.equal(mb.enemy.lives, 2);
    assert.equal(mb.enemy.hp, 295);
    assert.equal(mb.enemy.pm, 0.62);
    assert.equal(mb.enemy.reach, 2.75);
    assert.equal(mb.enemy.spd, 2.8);
    assert.deepEqual(mb.enemy.arena, [-558, -534, 204, 228]);
    assert.deepEqual(mb.resist, {
      burn: 0.65,
      poison: 0.45,
      terror: 0.75,
      lightning: 1.55,
    });
    assert.deepEqual(mb.atkStatus, {
      normal: { kind: 'poison', amount: 22 },
      phase2: { kind: 'poison', amount: 38 },
    });
    assert.equal(mb.tactics.rangedKind, 'cannon');
    assert.equal(mb.tactics.slamWave, true);
  });

  it('defines exact 2 phases and 10 approved combos (5 per phase) with protocol branch counts', () => {
    const profile = getBossAIProfile(KAIEN_ID);
    assert.ok(profile, 'Kaien boss AI profile must exist');
    assert.equal(profile.phases.length, 2);

    const p1 = getBossPhaseTuning(profile, 1);
    const p2 = getBossPhaseTuning(profile, 2);
    assert.equal(p1.comboIds.length, 5);
    assert.equal(p2.comboIds.length, 5);

    const byId = new Map(profile.combos.map((c) => [c.id, c]));
    assert.equal(byId.get('kaien_p1_drag_nets')?.branches?.length, 3);
    assert.equal(byId.get('kaien_p1_twin_waves')?.branches?.length, 2);
    assert.equal(byId.get('kaien_p1_ship_breach')?.branches?.length, 1);
    assert.equal(byId.get('kaien_p2_fleet_rage')?.branches?.length, 3);

    for (const ph of [p1, p2]) {
      for (const id of ph.comboIds) {
        const c = byId.get(id);
        assert.ok(c, `Missing combo ${id}`);
        assert.ok(c.moves.length >= 1);
      }
    }
  });

  it('defines 3 approved specials with isKaienSpecial flags, anchorPull in P2, LOS gating, cooldown, and anti-repeat', () => {
    assert.equal(KAIEN_SPECIAL_IDS.length, 3);
    for (const id of KAIEN_SPECIAL_IDS) {
      const sp = KAIEN_SPECIALS[id];
      assert.ok(sp.moves.length >= 1);
      assert.ok(sp.moves.every((m) => m.isKaienSpecial === true));
      assert.equal(sp.requiresLOS, true);
    }
    assert.equal(KAIEN_SPECIALS.sp_anchor_pull.moves[0].anchorPull, true);
    assert.equal(KAIEN_SPECIALS.sp_anchor_pull.moves[0].peril, 2);
    assert.deepEqual(KAIEN_SPECIALS.sp_anchor_pull.phases, [2]);

    assert.equal(selectKaienSpecial(1, 4, false, {}, undefined, () => 0), null);
    assert.equal(selectKaienSpecial(1, 4, true, {}, undefined, () => 0)?.id, 'sp_anchor_wave');
    assert.equal(selectKaienSpecial(1, 4, true, {}, 'sp_anchor_wave', () => 0), null);
    assert.equal(selectKaienSpecial(1, 10, true, {}, undefined, () => 0)?.id, 'sp_fleet_cannon');
    assert.equal(selectKaienSpecial(2, 5, true, { sp_anchor_wave: 4 }, undefined, () => 0)?.id, 'sp_fleet_cannon');
    assert.equal(
      selectKaienSpecial(2, 5, true, { sp_anchor_wave: 4, sp_fleet_cannon: 4 }, undefined, () => 0)?.id,
      'sp_anchor_pull'
    );
  });

  it('defines 6 unique phase-matched counters (3 per phase) without immediate repeat', () => {
    const allCounters = Object.values(KAIEN_COUNTERS);
    assert.equal(allCounters.length, 6);
    assert.equal(new Set(allCounters.map((c) => c.id)).size, 6);

    for (const phase of [1, 2] as const) {
      const pool = KAIEN_COUNTER_IDS_BY_PHASE[phase];
      assert.equal(pool.length, 3);
      const first = getKaienCounterComboId(phase);
      const second = getKaienCounterComboId(phase, first);
      assert.ok(pool.includes(first));
      assert.ok(pool.includes(second));
      assert.notEqual(second, first);
    }
  });

  it('runs the signature tide cycle: 20s buildup -> 6s high tide -> 4.5s panting exhaust -> repeat', () => {
    let timer = 0;
    let active = 0;
    let exhaust = 0;

    // Step 19s: still normal tide
    let tick = stepKaienTideCycle(timer, active, exhaust, 19);
    assert.equal(tick.enteredHighTide, false);
    assert.equal(tick.tideActiveT, 0);

    // Step +1.5s: enters high tide (6s)
    tick = stepKaienTideCycle(tick.tideTimer, tick.tideActiveT, tick.tideExhaustT, 1.5);
    assert.equal(tick.enteredHighTide, true);
    assert.equal(tick.tideActiveT, KAIEN_TIDE_ACTIVE_DUR);

    // Step +6.1s: high tide ends -> enters panting exhaust (4.5s)
    tick = stepKaienTideCycle(tick.tideTimer, tick.tideActiveT, tick.tideExhaustT, 6.1);
    assert.equal(tick.enteredExhaust, true);
    assert.equal(tick.tideExhaustT, KAIEN_TIDE_EXHAUST_DUR);

    // Step +4.6s: exhaust ends -> cycle resumes
    tick = stepKaienTideCycle(tick.tideTimer, tick.tideActiveT, tick.tideExhaustT, 4.6);
    assert.equal(tick.tideExhaustT, 0);
    assert.equal(tick.tideActiveT, 0);
    assert.ok(KAIEN_TIDE_WAVE_RAD_MUL > 1.2);
    assert.ok(KAIEN_TIDE_WAVE_SPD_MUL > 1.1);
    assert.equal(KAIEN_TIDE_CYCLE, 20);
  });

  it('selects phase-appropriate double prosthetic tool pursuit combos', () => {
    assert.equal(getKaienDoubleToolPursuit(1, 2.75).id, 'kaien_p1_ship_breach');
    assert.equal(getKaienDoubleToolPursuit(2, 2.75).id, 'kaien_p2_corsair_pursuit');
  });

  it('enforces feint limit (max 1 per 4 combos) and forbids feints on perilous openers', () => {
    assert.equal(shouldKaienDelayOpener(true, 10, () => 0), false);
    assert.equal(shouldKaienDelayOpener(false, 0, () => 0), false);
    assert.equal(shouldKaienDelayOpener(false, 3, () => 0), false);
    assert.equal(shouldKaienDelayOpener(false, KAIEN_FEINT_MIN_COMBOS, () => 0.1), true);
    assert.equal(shouldKaienDelayOpener(false, KAIEN_FEINT_MIN_COMBOS, () => 0.9), false);
  });

  it('enforces all protocol timing constants', () => {
    assert.ok(KAIEN_PERIL_MIN_GAP >= 0.7);
    assert.equal(KAIEN_SMOKE_BLIND_DUR, 1.5);
    assert.ok(KAIEN_SPECIAL_LINK_MIN_GAP >= 0.5);
    assert.equal(KAIEN_OPENER_FEINT_DELAY, 0.25);
    assert.equal(KAIEN_FEINT_MIN_COMBOS, 4);
  });

  it('integrates cleanly with generic Boss Combat AI lifecycle without polluting SaveState', () => {
    const profile = getBossAIProfile(KAIEN_ID)!;
    const state = createBossCombatState(KAIEN_ID, 1);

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
      attackDmg: 22,
      inActiveSwing: false,
      inRecovery: false,
      isBroken: false,
      isShocked: false,
      isHurt: false,
      hasLOS: true,
      enemyPoRatio: 0.2,
      distance: 2.5,
    });
    assert.ok(['none', 'normal_block', 'perfect_deflect'].includes(def.result));

    onBossInterrupt(state, 'hurt');
    assert.equal(state.activeComboId, null);

    onBossPhaseChange(state, 2);
    assert.equal(state.phase, 2);

    onBossTargetLost(state);
    resetBossCombatState(state, 1);
    assert.equal(state.activeComboId, null);

    const mock = installMockLocalStorage();
    restoreStorage = mock.restore;
    const sv = defaultSave();
    writeSlotSave(0, sv);
    const loaded = hydrateSave(JSON.stringify(readSlotSave(0)));
    assert.equal(
      Object.keys(loaded).some((k) => k.toLowerCase().includes('kaien')),
      false,
      'No ephemeral kaien* fields may persist in SaveState'
    );
  });
});
