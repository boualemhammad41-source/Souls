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
  HOMURA_ID,
  HOMURA_PERIL_MIN_GAP,
  HOMURA_SMOKE_BLIND_DUR,
  HOMURA_OPENER_FEINT_DELAY,
  HOMURA_SPECIAL_LINK_MIN_GAP,
  HOMURA_FEINT_CHANCE,
  HOMURA_BLADE_HEAT_MAX,
  HOMURA_BLADE_COOL_DUR,
  HOMURA_EMBER_ZONE_DUR,
  HOMURA_EMBER_ZONE_RAD,
  HOMURA_QUENCH_POS,
  HOMURA_QUENCH_RAD,
  HOMURA_SPECIAL_IDS,
  HOMURA_SPECIALS,
  HOMURA_COUNTERS,
  HOMURA_COUNTER_IDS_BY_PHASE,
  getHomuraCounterComboId,
  selectHomuraSpecial,
  getHomuraDoubleToolPursuit,
  shouldHomuraDelayOpener,
  stepHomuraBladeHeat,
  clampHomuraArenaPoint,
} from '../src/game/enemies/bosses/homuraAI';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import { hydrateSave, writeSlotSave, readSlotSave } from '../src/game/narrative/saveSlots.ts';
import { installMockLocalStorage } from './helpers/mockStorage';

const mkCtx = (over: Partial<BossDecisionContext> = {}): BossDecisionContext => ({
  distance: 3.2,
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

describe('Homura the Hellsmith (mboss_kagaribi) Boss Protocol Verification', () => {
  let restoreStorage: (() => void) | null = null;
  afterEach(() => {
    if (restoreStorage) {
      restoreStorage();
      restoreStorage = null;
    }
  });

  it('preserves MAIN_BOSS_MAP[mboss_kagaribi] identity, stats, resistances, statuses, arena, and tactics', () => {
    const mb = MAIN_BOSS_MAP[HOMURA_ID];
    assert.ok(mb, 'Homura main boss definition must exist');
    assert.equal(mb.id, 'mboss_kagaribi');
    assert.equal(mb.regionId, 'kagaribi_district');
    assert.equal(mb.sealId, 'seal_kagaribi');
    assert.equal(mb.weaponStyle, 'cinder_greatsword');
    assert.equal(mb.enemy.lives, 2);
    assert.equal(mb.enemy.hp, 320);
    assert.equal(mb.enemy.pm, 0.56);
    assert.equal(mb.enemy.reach, 2.75);
    assert.equal(mb.enemy.spd, 2.85);
    assert.equal(mb.enemy.guard, 2);
    assert.equal(mb.enemy.phase3HpPct, 0.42);
    assert.deepEqual(mb.enemy.arena, [31, 59, -116, -88]);
    assert.deepEqual(mb.resist, {
      burn: 0.15,
      poison: 1.0,
      terror: 0.7,
      lightning: 1.25,
    });
    assert.deepEqual(mb.atkStatus, {
      normal: { kind: 'burn', amount: 30 },
      phase2: { kind: 'burn', amount: 44 },
      phase3: { kind: 'burn', amount: 58 },
    });
    assert.equal(mb.tactics.rangedKind, 'cannon');
    assert.equal(mb.tactics.slamWave, true);
    assert.equal(mb.tactics.leapChance, 0.34);
    assert.equal(mb.tactics.armorTag, true);
  });

  it('defines exact 3 phases and 15 approved combos (5 per phase) with protocol branch counts and P3 4-hit chain', () => {
    const profile = getBossAIProfile(HOMURA_ID);
    assert.ok(profile, 'Homura boss AI profile must exist');
    assert.equal(profile.phases.length, 3);
    assert.equal(profile.minObservationCount, 4);

    const p1 = getBossPhaseTuning(profile, 1);
    const p2 = getBossPhaseTuning(profile, 2);
    const p3 = getBossPhaseTuning(profile, 3);
    assert.equal(p1.comboIds.length, 5);
    assert.equal(p2.comboIds.length, 5);
    assert.equal(p3.comboIds.length, 5);

    const byId = new Map(profile.combos.map((c) => [c.id, c]));
    assert.equal(byId.get('homura_p1_anvil_strike')?.branches?.length, 3);
    assert.equal(byId.get('homura_p1_twin_hammers')?.branches?.length, 2);
    assert.equal(byId.get('homura_p1_furnace_leap')?.branches?.length, 1);
    assert.equal(byId.get('homura_p2_bellows_blast')?.branches?.length, 3);
    assert.equal(byId.get('homura_p3_ember_cataclysm')?.branches?.length, 2);
    assert.equal(byId.get('homura_p3_eternal_tempering')?.moves.length, 4);
    assert.equal(byId.get('homura_p3_eternal_tempering')?.branches?.length, 1);

    // Ensure consecutive perilous moves within a combo obey >= 0.7s gap
    for (const ph of [p1, p2, p3]) {
      for (const id of ph.comboIds) {
        const c = byId.get(id);
        assert.ok(c, `Missing combo ${id}`);
        assert.ok(c.moves.length >= 1 && c.moves.length <= 4);
        for (let i = 0; i < c.moves.length - 1; i++) {
          const cur = c.moves[i];
          const nxt = c.moves[i + 1];
          if (cur.peril && nxt.peril) {
            assert.ok(cur.r + nxt.w >= HOMURA_PERIL_MIN_GAP, `Perilous gap too short in ${id}`);
          }
        }
      }
    }
  });

  it('defines 3 specials with isHomuraSpecial flags, Phase 3 only ground eruption, LOS gate, cooldowns, and anti-repeat', () => {
    assert.equal(HOMURA_SPECIAL_IDS.length, 3);
    for (const id of HOMURA_SPECIAL_IDS) {
      const sp = HOMURA_SPECIALS[id];
      assert.ok(sp.moves.length >= 1);
      assert.ok(sp.moves.every((m) => m.isHomuraSpecial === true));
      assert.equal(sp.requiresLOS, true);
    }
    assert.deepEqual(HOMURA_SPECIALS.sp_ground_eruption.phases, [3]);
    assert.equal(HOMURA_SPECIALS.sp_ground_eruption.moves[0].homuraEruption, true);

    // LOS lost -> null
    assert.equal(selectHomuraSpecial(1, 5.5, false, {}, undefined, () => 0), null);
    // P1 at 6.0m selects sp_ember_wave
    assert.equal(selectHomuraSpecial(1, 6.0, true, {}, undefined, () => 0)?.id, 'sp_ember_wave');
    // Anti-repeat skips sp_ember_wave and falls back to sp_ember_shell at 6.0m
    assert.equal(selectHomuraSpecial(1, 6.0, true, {}, 'sp_ember_wave', () => 0)?.id, 'sp_ember_shell');
    // P1 never offers sp_ground_eruption
    assert.equal(
      selectHomuraSpecial(1, 6.0, true, { sp_ember_wave: 3, sp_ember_shell: 3 }, undefined, () => 0),
      null
    );
    // P3 unlocks sp_ground_eruption
    assert.equal(
      selectHomuraSpecial(3, 6.0, true, { sp_ember_wave: 3, sp_ember_shell: 3 }, undefined, () => 0)?.id,
      'sp_ground_eruption'
    );
  });

  it('defines 9 unique phase-matched counters (3 per phase) without immediate repeat', () => {
    const allCounters = Object.values(HOMURA_COUNTERS);
    assert.equal(allCounters.length, 9);
    assert.equal(new Set(allCounters.map((c) => c.id)).size, 9);

    for (const phase of [1, 2, 3] as const) {
      const pool = HOMURA_COUNTER_IDS_BY_PHASE[phase];
      assert.equal(pool.length, 3);
      const first = getHomuraCounterComboId(phase);
      const second = getHomuraCounterComboId(phase, first);
      assert.ok(pool.includes(first));
      assert.ok(pool.includes(second));
      assert.notEqual(second, first);
    }
  });

  it('tracks signature Blade Heat meter up to 100 and triggers a 2.0s cooling punish window', () => {
    const s1 = stepHomuraBladeHeat(40, 25);
    assert.equal(s1.heat, 65);
    assert.equal(s1.overheated, false);

    const s2 = stepHomuraBladeHeat(90, 14);
    assert.equal(s2.heat, 0);
    assert.equal(s2.overheated, true);

    assert.equal(HOMURA_BLADE_HEAT_MAX, 100);
    assert.equal(HOMURA_BLADE_COOL_DUR, 2.0);
  });

  it('clamps eruption and leap points safely inside Homura arena bounds [31, 59, -116, -88]', () => {
    const arena: [number, number, number, number] = [31, 59, -116, -88];
    const pLow = clampHomuraArenaPoint(10, -140, arena);
    assert.ok(pLow.x >= arena[0] + 1.6 && pLow.x <= arena[1] - 1.6);
    assert.ok(pLow.z >= arena[2] + 1.6 && pLow.z <= arena[3] - 1.6);

    const pHigh = clampHomuraArenaPoint(80, -60, arena);
    assert.ok(pHigh.x >= arena[0] + 1.6 && pHigh.x <= arena[1] - 1.6);
    assert.ok(pHigh.z >= arena[2] + 1.6 && pHigh.z <= arena[3] - 1.6);

    // Quench trough sits strictly inside the arena
    assert.ok(HOMURA_QUENCH_POS[0] > arena[0] && HOMURA_QUENCH_POS[0] < arena[1]);
    assert.ok(HOMURA_QUENCH_POS[2] > arena[2] && HOMURA_QUENCH_POS[2] < arena[3]);
    assert.equal(HOMURA_QUENCH_RAD, 2.0);
  });

  it('selects phase-appropriate double prosthetic tool pursuit combos', () => {
    assert.equal(getHomuraDoubleToolPursuit(1, 2.75).id, 'homura_p1_furnace_leap');
    assert.equal(getHomuraDoubleToolPursuit(2, 2.75).id, 'homura_p2_molten_torrent');
    assert.equal(getHomuraDoubleToolPursuit(3, 2.75).id, 'homura_p3_molten_skewer');
  });

  it('forbids opener feints on perilous openers and prevents back-to-back feints at 17% rare rate', () => {
    assert.equal(HOMURA_FEINT_CHANCE, 0.17);
    assert.equal(shouldHomuraDelayOpener(true, false, () => 0), false);
    assert.equal(shouldHomuraDelayOpener(false, true, () => 0), false);
    assert.equal(shouldHomuraDelayOpener(false, false, () => 0.1), true);
    assert.equal(shouldHomuraDelayOpener(false, false, () => 0.5), false);
  });

  it('enforces all protocol timing and ember hazard constants', () => {
    assert.ok(HOMURA_PERIL_MIN_GAP >= 0.7);
    assert.equal(HOMURA_SMOKE_BLIND_DUR, 1.5);
    assert.equal(HOMURA_OPENER_FEINT_DELAY, 0.25);
    assert.ok(HOMURA_SPECIAL_LINK_MIN_GAP >= 0.5);
    assert.equal(HOMURA_EMBER_ZONE_DUR, 4.0);
    assert.ok(HOMURA_EMBER_ZONE_RAD > 2.0);
  });

  it('integrates cleanly with generic Boss Combat AI lifecycle without polluting SaveState', () => {
    const profile = getBossAIProfile(HOMURA_ID)!;
    const state = createBossCombatState(HOMURA_ID, 1);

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
      Object.keys(loaded).some((k) => k.toLowerCase().includes('homura')),
      false,
      'No ephemeral homura* fields may persist in SaveState'
    );
  });
});
