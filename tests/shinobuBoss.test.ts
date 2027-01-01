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
  SHINOBU_ID,
  SHINOBU_PERIL_MIN_GAP,
  SHINOBU_SMOKE_BLIND_DUR,
  SHINOBU_OPENER_FEINT_DELAY,
  SHINOBU_SPECIAL_LINK_MIN_GAP,
  SHINOBU_MAX_RHYTHM_SHIFTS,
  SHINOBU_COMBO_POISON_CAP,
  SHINOBU_SHADOW_POSTURE_GATE,
  SHINOBU_VANISH_EXPOSE_WINDOW,
  SHINOBU_FIRECRACKER_EXPOSE_MUL,
  SHINOBU_SPECIAL_IDS,
  SHINOBU_SPECIALS,
  SHINOBU_COUNTERS,
  SHINOBU_COUNTER_IDS_BY_PHASE,
  getShinobuCounterComboId,
  selectShinobuSpecial,
  pickShinobuBlinkDest,
  getShinobuDoubleToolPursuit,
  shouldShinobuDelayOpener,
  clampShinobuComboPoison,
} from '../src/game/enemies/bosses/shinobuAI';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import { hydrateSave, writeSlotSave, readSlotSave } from '../src/game/narrative/saveSlots.ts';
import { installMockLocalStorage } from './helpers/mockStorage';

const mkCtx = (over: Partial<BossDecisionContext> = {}): BossDecisionContext => ({
  distance: 3.0,
  reach: 2.0,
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

describe('Lady Shinobu of Emerald Mist (mboss_takehara) Boss Protocol Verification', () => {
  let restoreStorage: (() => void) | null = null;
  afterEach(() => {
    if (restoreStorage) {
      restoreStorage();
      restoreStorage = null;
    }
  });

  it('preserves MAIN_BOSS_MAP[mboss_takehara] identity, stats, resistances, statuses, arena, and tactics', () => {
    const mb = MAIN_BOSS_MAP[SHINOBU_ID];
    assert.ok(mb, 'Shinobu main boss definition must exist');
    assert.equal(mb.id, 'mboss_takehara');
    assert.equal(mb.regionId, 'takehara_basin');
    assert.equal(mb.sealId, 'seal_takehara');
    assert.equal(mb.weaponStyle, 'mist_twin');
    assert.equal(mb.enemy.lives, 2);
    assert.equal(mb.enemy.hp, 245);
    assert.equal(mb.enemy.pm, 0.72);
    assert.equal(mb.enemy.reach, 2.0);
    assert.equal(mb.enemy.spd, 4.15);
    assert.equal(mb.enemy.phase3HpPct, 0.45);
    assert.deepEqual(mb.enemy.arena, [-265, -239, 73, 96]);
    assert.deepEqual(mb.resist, {
      burn: 1.3,
      poison: 0.12,
      terror: 1.0,
      lightning: 1.15,
    });
    assert.deepEqual(mb.atkStatus, {
      normal: { kind: 'poison', amount: 26 },
      phase2: { kind: 'poison', amount: 36 },
      phase3: { kind: 'poison', amount: 46 },
    });
    assert.equal(mb.tactics.rangedKind, 'venom');
    assert.deepEqual(mb.tactics.blinkCd, [4.8, 7.0]);
    assert.equal(mb.tactics.nimbleTag, true);
  });

  it('defines exact 3 phases and 15 approved combos (5 per phase) with protocol branch counts', () => {
    const profile = getBossAIProfile(SHINOBU_ID);
    assert.ok(profile, 'Shinobu boss AI profile must exist');
    assert.equal(profile.phases.length, 3);

    const p1 = getBossPhaseTuning(profile, 1);
    const p2 = getBossPhaseTuning(profile, 2);
    const p3 = getBossPhaseTuning(profile, 3);
    assert.equal(p1.comboIds.length, 5);
    assert.equal(p2.comboIds.length, 5);
    assert.equal(p3.comboIds.length, 5);

    const byId = new Map(profile.combos.map((c) => [c.id, c]));
    assert.equal(byId.get('shinobu_p1_three_stabs')?.branches?.length, 3);
    assert.equal(byId.get('shinobu_p1_mist_scissors')?.branches?.length, 2);
    assert.equal(byId.get('shinobu_p1_viper_bite')?.branches?.length, 1);
    assert.equal(byId.get('shinobu_p2_four_fangs')?.branches?.length, 3);
    assert.equal(byId.get('shinobu_p3_five_mist_stabs')?.branches?.length, 2);

    for (const ph of [p1, p2, p3]) {
      for (const id of ph.comboIds) {
        const c = byId.get(id);
        assert.ok(c, `Missing combo ${id}`);
        assert.ok(c.moves.length >= 1 && c.moves.length <= 5);
      }
    }
  });

  it('defines 3 specials with isShinobuSpecial flags, Phase 3 50% posture gate for shadow dance, anti-consecutive blink, and LOS gate', () => {
    assert.equal(SHINOBU_SPECIAL_IDS.length, 3);
    for (const id of SHINOBU_SPECIAL_IDS) {
      const sp = SHINOBU_SPECIALS[id];
      assert.ok(sp.moves.length >= 1);
      assert.ok(sp.moves.every((m) => m.isShinobuSpecial === true));
      assert.equal(sp.requiresLOS, true);
    }
    assert.deepEqual(SHINOBU_SPECIALS.sp_shadow_dance.phases, [3]);
    assert.equal(SHINOBU_SPECIALS.sp_shadow_dance.requiresMinPostureRatio, 0.5);

    // LOS lost -> null
    assert.equal(selectShinobuSpecial(1, 5, 0, false, {}, undefined, false, () => 0), null);
    // P1 at 5m selects sp_mist_vanish when not blocked
    assert.equal(selectShinobuSpecial(1, 5, 0, true, {}, undefined, false, () => 0)?.id, 'sp_mist_vanish');
    // No consecutive blink (lastBlinked = true -> falls back to sp_venom_flask at 5m)
    assert.equal(selectShinobuSpecial(1, 5, 0, true, {}, undefined, true, () => 0)?.id, 'sp_venom_flask');
    // Anti-repeat blocks repeating same special
    assert.equal(selectShinobuSpecial(1, 5, 0, true, {}, 'sp_venom_flask', true, () => 0), null);
    // P3 shadow dance blocked below 50% posture, unlocked at >= 50% posture
    assert.equal(
      selectShinobuSpecial(
        3,
        3.5,
        0.49,
        true,
        { sp_mist_vanish: 4, sp_venom_flask: 4 },
        undefined,
        false,
        () => 0
      ),
      null
    );
    assert.equal(
      selectShinobuSpecial(
        3,
        3.5,
        0.5,
        true,
        { sp_mist_vanish: 4, sp_venom_flask: 4 },
        undefined,
        false,
        () => 0
      )?.id,
      'sp_shadow_dance'
    );
  });

  it('defines 9 unique phase-matched counters (3 per phase) without immediate repeat', () => {
    const allCounters = Object.values(SHINOBU_COUNTERS);
    assert.equal(allCounters.length, 9);
    assert.equal(new Set(allCounters.map((c) => c.id)).size, 9);

    for (const phase of [1, 2, 3] as const) {
      const pool = SHINOBU_COUNTER_IDS_BY_PHASE[phase];
      assert.equal(pool.length, 3);
      const first = getShinobuCounterComboId(phase);
      const second = getShinobuCounterComboId(phase, first);
      assert.ok(pool.includes(first));
      assert.ok(pool.includes(second));
      assert.notEqual(second, first);
    }
  });

  it('picks safe arena-bounded blink destinations not directly behind player with directional bamboo-trail hint', () => {
    const arena: [number, number, number, number] = [-97, -71, 17, 40];
    for (const side of [-1, 1] as const) {
      const dest = pickShinobuBlinkDest(-84, 28, -84, 24, 0, arena, side);
      assert.ok(dest.x >= arena[0] + 1.0 && dest.x <= arena[1] - 1.0);
      assert.ok(dest.z >= arena[2] + 1.0 && dest.z <= arena[3] - 1.0);
      assert.ok(['اليمين', 'اليسار', 'الأمام'].includes(dest.dirLabel));
      // Verify not directly behind player facing (yaw=0 -> forward is +Z)
      const dx = dest.x - -84;
      const dz = dest.z - 24;
      const len = Math.hypot(dx, dz) || 1;
      assert.ok(dz / len >= -0.25, 'Blink must not place Shinobu directly behind player');
    }
  });

  it('selects phase-appropriate double prosthetic tool pursuit and upgrades P3 on slow tools', () => {
    assert.equal(getShinobuDoubleToolPursuit(1, 2.0, false).id, 'shinobu_p1_viper_bite');
    assert.equal(getShinobuDoubleToolPursuit(2, 2.0, false).id, 'shinobu_p2_phantom_pursuit');
    assert.equal(getShinobuDoubleToolPursuit(3, 2.0, false).id, 'shinobu_p3_shadow_fang');
    assert.equal(getShinobuDoubleToolPursuit(3, 2.0, true).id, 'shinobu_p3_five_mist_stabs');
  });

  it('forbids opener feints on perilous openers and prevents back-to-back feints', () => {
    assert.equal(shouldShinobuDelayOpener(true, false, () => 0), false);
    assert.equal(shouldShinobuDelayOpener(false, true, () => 0), false);
    assert.equal(shouldShinobuDelayOpener(false, false, () => 0.1), true);
    assert.equal(shouldShinobuDelayOpener(false, false, () => 0.9), false);
  });

  it('enforces single-combo poison buildup cap (<= 52)', () => {
    const first = clampShinobuComboPoison(0, 36);
    assert.equal(first.applied, 36);
    assert.equal(first.nextAccum, 36);

    const second = clampShinobuComboPoison(first.nextAccum, 36);
    assert.equal(second.applied, SHINOBU_COMBO_POISON_CAP - 36);
    assert.equal(second.nextAccum, SHINOBU_COMBO_POISON_CAP);

    const third = clampShinobuComboPoison(second.nextAccum, 46);
    assert.equal(third.applied, 0);
    assert.equal(third.nextAccum, SHINOBU_COMBO_POISON_CAP);
  });

  it('enforces all protocol timing and balance constants', () => {
    assert.ok(SHINOBU_PERIL_MIN_GAP >= 0.7);
    assert.equal(SHINOBU_SMOKE_BLIND_DUR, 1.5);
    assert.equal(SHINOBU_OPENER_FEINT_DELAY, 0.25);
    assert.ok(SHINOBU_SPECIAL_LINK_MIN_GAP >= 0.5);
    assert.equal(SHINOBU_MAX_RHYTHM_SHIFTS, 1);
    assert.equal(SHINOBU_COMBO_POISON_CAP, 52);
    assert.equal(SHINOBU_SHADOW_POSTURE_GATE, 0.5);
    assert.ok(SHINOBU_VANISH_EXPOSE_WINDOW >= 2.5);
    assert.ok(SHINOBU_FIRECRACKER_EXPOSE_MUL > 1.2);
  });

  it('integrates cleanly with generic Boss Combat AI lifecycle without polluting SaveState', () => {
    const profile = getBossAIProfile(SHINOBU_ID)!;
    const state = createBossCombatState(SHINOBU_ID, 1);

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
      distance: 2.0,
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
      Object.keys(loaded).some((k) => k.toLowerCase().includes('shinobu')),
      false,
      'No ephemeral shinobu* fields may persist in SaveState'
    );
  });
});
