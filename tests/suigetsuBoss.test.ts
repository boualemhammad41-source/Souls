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
  SUIGETSU_ID,
  SUIGETSU_PERIL_MIN_GAP,
  SUIGETSU_SMOKE_BLIND_DUR,
  SUIGETSU_OPENER_FEINT_DELAY,
  SUIGETSU_SPECIAL_LINK_MIN_GAP,
  SUIGETSU_POST_BLINK_SAFETY,
  SUIGETSU_P3_ORB_COUNT,
  SUIGETSU_FIRECRACKER_STUN_MUL,
  SUIGETSU_FIRECRACKER_PO_MUL,
  SUIGETSU_LIGHTNING_REVERSAL_PO_MUL,
  SUIGETSU_SPECIAL_IDS,
  SUIGETSU_SPECIALS,
  SUIGETSU_COUNTERS,
  SUIGETSU_COUNTER_IDS_BY_PHASE,
  buildSuigetsuCombosAndPhases,
  getSuigetsuCounterComboId,
  selectSuigetsuSpecial,
  getSuigetsuBellChimeCount,
  pickSuigetsuBlinkDest,
  getSuigetsuDoubleToolPursuit,
  shouldSuigetsuDelayOpener,
} from '../src/game/enemies/bosses/suigetsuAI';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import { hydrateSave, writeSlotSave, readSlotSave } from '../src/game/narrative/saveSlots.ts';
import { installMockLocalStorage } from './helpers/mockStorage';

const mkCtx = (over: Partial<BossDecisionContext> = {}): BossDecisionContext => ({
  distance: 3.0,
  reach: 2.8,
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

describe('Suigetsu (mboss_kasumi) Boss Protocol Verification', () => {
  let restoreStorage: (() => void) | null = null;
  afterEach(() => {
    if (restoreStorage) {
      restoreStorage();
      restoreStorage = null;
    }
  });

  it('preserves MAIN_BOSS_MAP[mboss_kasumi] identity, stats, resistances, statuses, arena, and loot', () => {
    const mb = MAIN_BOSS_MAP[SUIGETSU_ID];
    assert.ok(mb, 'Suigetsu main boss definition must exist');
    assert.equal(mb.id, 'mboss_kasumi');
    assert.equal(mb.regionId, 'kasumi_shrine');
    assert.equal(mb.sealId, 'seal_kasumi');
    assert.equal(mb.weaponStyle, 'moon_naginata');
    assert.equal(mb.enemy.lives, 3);
    assert.equal(mb.enemy.hp, 255);
    assert.equal(mb.enemy.pm, 0.58);
    assert.equal(mb.enemy.reach, 2.8);
    assert.equal(mb.enemy.spd, 3.1);
    assert.deepEqual(mb.enemy.arena, [333, 364, -257, -235]);
    assert.deepEqual(mb.resist, {
      burn: 0.85,
      poison: 0.5,
      terror: 0.15,
      lightning: 0.35,
    });
    assert.ok(mb.tactics.blinkCd, 'blinkCd must be preserved');
    assert.equal(mb.tactics.rangedKind, 'orb');
  });

  it('defines exact 3 phases and 15 approved combos (5 per phase) with protocol branch counts', () => {
    const profile = getBossAIProfile(SUIGETSU_ID);
    assert.ok(profile, 'Suigetsu boss AI profile must exist');
    assert.equal(profile.phases.length, 3);

    const p1 = getBossPhaseTuning(profile, 1);
    const p2 = getBossPhaseTuning(profile, 2);
    const p3 = getBossPhaseTuning(profile, 3);

    assert.equal(p1.comboIds.length, 5);
    assert.equal(p2.comboIds.length, 5);
    assert.equal(p3.comboIds.length, 5);

    const byId = new Map(profile.combos.map((c) => [c.id, c]));
    assert.equal(byId.get('suigetsu_p1_opening_chant')?.branches?.length, 3);
    assert.equal(byId.get('suigetsu_p1_twin_crescents')?.branches?.length, 2);
    assert.equal(byId.get('suigetsu_p1_moon_needle')?.branches?.length, 1);
    assert.equal(byId.get('suigetsu_p2_temple_echo')?.branches?.length, 3);
    assert.equal(byId.get('suigetsu_p3_frantic_chant')?.branches?.length, 2);

    // Every combo ID referenced in phases must resolve
    for (const ph of [p1, p2, p3]) {
      for (const id of ph.comboIds) {
        const c = byId.get(id);
        assert.ok(c, `Missing combo ${id}`);
        assert.ok(c.moves.length >= 1);
      }
    }
  });

  it('defines 3 approved specials with isSuigetsuSpecial flags and enforces LOS, cooldown, and anti-repeat', () => {
    assert.equal(SUIGETSU_SPECIAL_IDS.length, 3);
    for (const id of SUIGETSU_SPECIAL_IDS) {
      const sp = SUIGETSU_SPECIALS[id];
      assert.ok(sp.moves.length >= 1);
      assert.ok(
        sp.moves.every((m) => m.isSuigetsuSpecial === true),
        `Every move in ${id} must set isSuigetsuSpecial: true`
      );
      assert.equal(sp.requiresLOS, true);
    }

    // No LOS => never fires
    assert.equal(selectSuigetsuSpecial(2, 5, false, {}, undefined, () => 0), null);

    // Phase 1 only allows sp_blink_strike
    const p1Sp = selectSuigetsuSpecial(1, 5, true, {}, undefined, () => 0);
    assert.equal(p1Sp?.id, 'sp_blink_strike');

    // Anti-repeat blocks same special consecutively
    assert.equal(selectSuigetsuSpecial(1, 5, true, {}, 'sp_blink_strike', () => 0), null);

    // Cooldown blocks special
    assert.equal(selectSuigetsuSpecial(1, 5, true, { sp_blink_strike: 2.0 }, undefined, () => 0), null);

    // Phase 2/3 can fire terror wave or heaven bolt when off cooldown
    const p3Sp = selectSuigetsuSpecial(3, 5, true, { sp_blink_strike: 5.0 }, undefined, () => 0);
    assert.equal(p3Sp?.id, 'sp_terror_wave');
    const p3Bolt = selectSuigetsuSpecial(3, 5, true, { sp_blink_strike: 5.0, sp_terror_wave: 5.0 }, undefined, () => 0);
    assert.equal(p3Bolt?.id, 'sp_heaven_bolt');
  });

  it('defines 9 unique phase-matched counters (3 per phase) and avoids immediate repeats', () => {
    const allCounters = Object.values(SUIGETSU_COUNTERS);
    assert.equal(allCounters.length, 9);
    const uniqueIds = new Set(allCounters.map((c) => c.id));
    assert.equal(uniqueIds.size, 9);

    for (const phase of [1, 2, 3] as const) {
      const pool = SUIGETSU_COUNTER_IDS_BY_PHASE[phase];
      assert.equal(pool.length, 3);
      const first = getSuigetsuCounterComboId(phase);
      assert.ok(pool.includes(first));
      const second = getSuigetsuCounterComboId(phase, first);
      assert.ok(pool.includes(second));
      assert.notEqual(second, first);
    }
  });

  it('matches bell chime count to major combo hit length (0 for 1-2 hit combos)', () => {
    const { combos } = buildSuigetsuCombosAndPhases(2.8);
    const byId = new Map(combos.map((c) => [c.id, c]));

    assert.equal(getSuigetsuBellChimeCount(byId.get('suigetsu_p1_moon_needle')!), 0);
    assert.equal(getSuigetsuBellChimeCount(byId.get('suigetsu_p1_twin_crescents')!), 0);
    assert.equal(getSuigetsuBellChimeCount(byId.get('suigetsu_p1_opening_chant')!), 3);
    assert.equal(getSuigetsuBellChimeCount(byId.get('suigetsu_p2_temple_echo')!), 4);
    assert.equal(getSuigetsuBellChimeCount(byId.get('suigetsu_p3_frantic_chant')!), 4);
    assert.equal(getSuigetsuBellChimeCount(byId.get('suigetsu_p3_bell_judgment')!), 3);
  });

  it('keeps blink destinations strictly inside arena bounds and never directly behind the player', () => {
    const arena: [number, number, number, number] = [101, 132, -93, -71];
    const testCases: Array<{
      fx: number;
      fz: number;
      px: number;
      pz: number;
      yaw: number;
      side: -1 | 1;
    }> = [
      { fx: 115, fz: -82, px: 115, pz: -78, yaw: Math.PI, side: 1 },
      { fx: 102, fz: -92, px: 104, pz: -90, yaw: 0.7, side: -1 },
      { fx: 131, fz: -72, px: 128, pz: -74, yaw: -2.2, side: 1 },
      { fx: 118, fz: -84, px: 118, pz: -80, yaw: Math.PI * 0.5, side: -1 },
      { fx: 120, fz: -75, px: 116, pz: -75, yaw: 0, side: 1 },
    ];

    for (const tc of testCases) {
      const dest = pickSuigetsuBlinkDest(tc.fx, tc.fz, tc.px, tc.pz, tc.yaw, arena, tc.side, 4.6);
      assert.ok(dest.x >= arena[0] + 1.0 && dest.x <= arena[1] - 1.0, `x=${dest.x} out of arena bounds`);
      assert.ok(dest.z >= arena[2] + 1.0 && dest.z <= arena[3] - 1.0, `z=${dest.z} out of arena bounds`);

      const dx = dest.x - tc.px;
      const dz = dest.z - tc.pz;
      const len = Math.hypot(dx, dz) || 1;
      const dot = (dx * Math.sin(tc.yaw) + dz * Math.cos(tc.yaw)) / len;
      assert.ok(dot >= -0.251, `Blink landed behind player (dot=${dot})`);
    }
  });

  it('selects phase-appropriate double prosthetic tool pursuit combos', () => {
    assert.equal(getSuigetsuDoubleToolPursuit(1, 2.8).id, 'suigetsu_p1_moon_needle');
    assert.equal(getSuigetsuDoubleToolPursuit(2, 2.8).id, 'suigetsu_p2_thunder_call');
    assert.equal(getSuigetsuDoubleToolPursuit(3, 2.8).id, 'suigetsu_p3_bell_judgment');
  });

  it('forbids opener feint delay on perilous, bolt, or consecutive feints', () => {
    assert.equal(shouldSuigetsuDelayOpener(true, false, false, () => 0), false);
    assert.equal(shouldSuigetsuDelayOpener(false, true, false, () => 0), false);
    assert.equal(shouldSuigetsuDelayOpener(false, false, true, () => 0), false);
    assert.equal(shouldSuigetsuDelayOpener(false, false, false, () => 0.1), true);
    assert.equal(shouldSuigetsuDelayOpener(false, false, false, () => 0.9), false);
  });

  it('enforces all protocol balance constants', () => {
    assert.ok(SUIGETSU_PERIL_MIN_GAP >= 0.7);
    assert.equal(SUIGETSU_SMOKE_BLIND_DUR, 1.5);
    assert.ok(SUIGETSU_SPECIAL_LINK_MIN_GAP >= 0.5);
    assert.equal(SUIGETSU_POST_BLINK_SAFETY, 0.4);
    assert.equal(SUIGETSU_P3_ORB_COUNT, 3);
    assert.equal(SUIGETSU_OPENER_FEINT_DELAY, 0.25);
    assert.equal(SUIGETSU_LIGHTNING_REVERSAL_PO_MUL, 2.0);
    assert.ok(SUIGETSU_FIRECRACKER_STUN_MUL < 0.6);
    assert.ok(SUIGETSU_FIRECRACKER_PO_MUL < 0.6);
  });

  it('integrates cleanly with generic Boss Combat AI lifecycle without polluting SaveState', () => {
    const profile = getBossAIProfile(SUIGETSU_ID)!;
    const state = createBossCombatState(SUIGETSU_ID, 1);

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

    // Ensure SaveState remains clean of ephemeral suigetsu* fields
    const mock = installMockLocalStorage();
    restoreStorage = mock.restore;
    const sv = defaultSave();
    writeSlotSave(0, sv);
    const loaded = hydrateSave(JSON.stringify(readSlotSave(0)));
    const keys = Object.keys(loaded);
    assert.equal(
      keys.some((k) => k.toLowerCase().includes('suigetsu')),
      false,
      'No ephemeral suigetsu* fields may persist in SaveState'
    );
  });
});
