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
  OBORO_ID,
  OBORO_ARENA,
  OBORO_ARENA_MARGIN,
  OBORO_PERIL_MIN_GAP,
  OBORO_SMOKE_BLIND_DUR,
  OBORO_OPENER_FEINT_DELAY,
  OBORO_SPECIAL_LINK_MIN_GAP,
  OBORO_FEINT_CHANCE,
  OBORO_P3_ORB_COUNT,
  OBORO_REAPPEAR_EXPOSE_WINDOW,
  OBORO_FIRECRACKER_PIN_MUL,
  OBORO_VANISH_DISABLE_TORCH_COUNT,
  OBORO_TORCH_LIGHT_RAD,
  OBORO_TORCH_SPOTS,
  OBORO_SPECIAL_IDS,
  OBORO_SPECIALS,
  OBORO_COUNTERS,
  OBORO_COUNTER_IDS_BY_PHASE,
  getOboroCounterComboId,
  selectOboroSpecial,
  pickOboroBlinkDest,
  getTorchShadowVector,
  shouldOboroDisableVanish,
  getOboroDoubleToolPursuit,
  shouldOboroDelayOpener,
} from '../src/game/enemies/bosses/oboroAI';
import { BAG } from '../src/game/skills/economy.ts';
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

describe('Oboro, Undying Crypt Sentinel (mboss_kokuen) Boss Protocol Verification', () => {
  let restoreStorage: (() => void) | null = null;
  afterEach(() => {
    if (restoreStorage) {
      restoreStorage();
      restoreStorage = null;
    }
  });

  it('preserves MAIN_BOSS_MAP[mboss_kokuen] identity, stats, resistances, statuses, arena, and tactics', () => {
    const mb = MAIN_BOSS_MAP[OBORO_ID];
    assert.ok(mb, 'Oboro main boss definition must exist');
    assert.equal(mb.id, 'mboss_kokuen');
    assert.equal(mb.regionId, 'kokuen_depths');
    assert.equal(mb.sealId, 'seal_kokuen');
    assert.equal(mb.weaponStyle, 'crypt_scythe');
    assert.equal(mb.enemy.lives, 3);
    assert.equal(mb.enemy.hp, 280);
    assert.equal(mb.enemy.pm, 0.54);
    assert.equal(mb.enemy.reach, 2.65);
    assert.equal(mb.enemy.spd, 3.15);
    assert.equal(mb.enemy.guard, 2);
    assert.equal(mb.enemy.antiAir, true);
    assert.equal(mb.homeY, -3.0);
    assert.deepEqual(mb.arena, [-55, -27, -459, -429]);
    assert.deepEqual(mb.enemy.arena, OBORO_ARENA);
    assert.deepEqual(mb.resist, {
      burn: 0.5,
      poison: 0.2,
      terror: 0.0,
      lightning: 0.7,
    });
    assert.deepEqual(mb.atkStatus, {
      normal: { kind: 'terror', amount: 24 },
      peril: { kind: 'terror', amount: 48 },
      phase2: { kind: 'terror', amount: 44 },
      phase3: { kind: 'lightning', amount: 75 },
    });
    assert.equal(mb.tactics.rangedKind, 'orb');
    assert.equal(mb.tactics.rangedMinDist, 4.8);
    assert.equal(mb.tactics.rangedMaxDist, 22);
    assert.equal(mb.tactics.terrorWave, true);
    assert.equal(mb.tactics.sidestepChance, 0.4);
    assert.equal(mb.tactics.spiritTag, true);
    assert.equal(mb.tactics.malEligible, true);
  });

  it('defines exact 3 phases and 15 approved combos (5 per phase) with protocol branch counts, 5-hit finisher, and peril gaps', () => {
    const profile = getBossAIProfile(OBORO_ID);
    assert.ok(profile, 'Oboro boss AI profile must exist');
    assert.equal(profile.phases.length, 3);
    assert.equal(profile.minObservationCount, 4);

    const p1 = getBossPhaseTuning(profile, 1);
    const p2 = getBossPhaseTuning(profile, 2);
    const p3 = getBossPhaseTuning(profile, 3);
    assert.equal(p1.comboIds.length, 5);
    assert.equal(p2.comboIds.length, 5);
    assert.equal(p3.comboIds.length, 5);
    assert.equal(p1.recoveryMul, 0.95);
    assert.equal(p2.recoveryMul, 0.87);
    assert.equal(p3.recoveryMul, 0.79);

    const byId = new Map(profile.combos.map((c) => [c.id, c]));
    assert.equal(byId.get('oboro_p1_grave_harvest')?.branches?.length, 3);
    assert.equal(byId.get('oboro_p1_dead_hook')?.branches?.length, 2);
    assert.equal(byId.get('oboro_p1_crypt_hand')?.branches?.length, 1);
    assert.equal(byId.get('oboro_p2_spirit_procession')?.branches?.length, 3);
    assert.equal(byId.get('oboro_p2_spirit_procession')?.moves.length, 4);
    assert.equal(byId.get('oboro_p3_eternal_night')?.branches?.length, 2);
    assert.equal(byId.get('oboro_p3_eternal_night')?.moves.length, 5);

    const fourHeadstones = byId.get('oboro_p3_four_headstones');
    assert.ok(fourHeadstones);
    assert.equal(fourHeadstones.moves.length, 4);
    const sweepStep = fourHeadstones.moves[2];
    const thrustStep = fourHeadstones.moves[3];
    assert.equal(sweepStep.peril, 2);
    assert.equal(thrustStep.peril, 3);
    assert.ok(sweepStep.r + thrustStep.w >= OBORO_PERIL_MIN_GAP);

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
            assert.ok(cur.r + nxt.w >= OBORO_PERIL_MIN_GAP, `Perilous gap too short in ${id}`);
          }
        }
      }
    }
  });

  it('prevents back-to-back exact combo repeat in chooseBossCombo', () => {
    const profile = getBossAIProfile(OBORO_ID)!;
    const state = createBossCombatState(OBORO_ID, 2);
    const first = chooseBossCombo(profile, state, mkCtx({ phase: 2 }), () => 0);
    const second = chooseBossCombo(profile, state, mkCtx({ phase: 2 }), () => 0);
    assert.notEqual(second.combo.id, first.combo.id);
  });

  it('defines 3 specials with isOboroSpecial, unblockable Warden Grasp, vanish lock, LOS gate, and anti-repeat', () => {
    assert.equal(OBORO_SPECIAL_IDS.length, 3);
    for (const id of OBORO_SPECIAL_IDS) {
      const sp = OBORO_SPECIALS[id];
      assert.ok(sp.moves.length >= 1);
      assert.ok(sp.moves.every((m) => m.isOboroSpecial === true));
      assert.equal(sp.requiresLOS, true);
    }

    assert.equal(OBORO_SPECIALS.sp_terror_wave.moves[0].peril, 1);
    assert.equal(OBORO_SPECIALS.sp_spectral_shift.moves[0].oboroPhantomFeint, true);
    assert.equal(OBORO_SPECIALS.sp_warden_grasp.moves[0].oboroGrab, true);
    assert.equal(OBORO_SPECIALS.sp_warden_grasp.moves[0].peril, 1);

    // LOS lost -> null
    assert.equal(selectOboroSpecial(2, 4.0, false, {}, undefined, false, () => 0), null);
    // Selects first available special when LOS holds
    assert.equal(selectOboroSpecial(1, 3.5, true, {}, undefined, false, () => 0)?.id, 'sp_terror_wave');
    // Anti-repeat moves away from lastSpecialId
    assert.equal(selectOboroSpecial(1, 3.5, true, {}, 'sp_terror_wave', false, () => 0)?.id, 'sp_spectral_shift');
    // Vanish disabled in Phase 3 after lighting 2 torches skips sp_spectral_shift
    assert.equal(
      selectOboroSpecial(3, 3.5, true, {}, 'sp_terror_wave', true, () => 0)?.id,
      'sp_warden_grasp'
    );
  });

  it('defines 9 unique phase-matched counters (3 per phase) without immediate repeat', () => {
    const allCounters = Object.values(OBORO_COUNTERS);
    assert.equal(allCounters.length, 9);
    assert.equal(new Set(allCounters.map((c) => c.id)).size, 9);

    for (const phase of [1, 2, 3] as const) {
      const pool = OBORO_COUNTER_IDS_BY_PHASE[phase];
      assert.equal(pool.length, 3);
      const first = getOboroCounterComboId(phase);
      const second = getOboroCounterComboId(phase, first);
      assert.ok(pool.includes(first));
      assert.ok(pool.includes(second));
      assert.notEqual(second, first);
    }
  });

  it('places blink destinations safely inside crypt arena, clear of pillars, and never behind player', () => {
    const playerX = -42;
    const playerZ = -444;
    const playerYaw = 0; // facing +Z
    const blockedPt = { x: -42 + Math.sin(Math.PI * 0.5) * 4.6, z: -444 + Math.cos(Math.PI * 0.5) * 4.6 };

    const dest = pickOboroBlinkDest(
      -42,
      -445,
      playerX,
      playerZ,
      playerYaw,
      OBORO_ARENA,
      1,
      (x, z) => Math.hypot(x - blockedPt.x, z - blockedPt.z) < 0.8
    );

    assert.ok(
      dest.x >= OBORO_ARENA[0] + OBORO_ARENA_MARGIN && dest.x <= OBORO_ARENA[1] - OBORO_ARENA_MARGIN,
      'Blink X must remain inside arena margin'
    );
    assert.ok(
      dest.z >= OBORO_ARENA[2] + OBORO_ARENA_MARGIN && dest.z <= OBORO_ARENA[3] - OBORO_ARENA_MARGIN,
      'Blink Z must remain inside arena margin'
    );
    assert.ok(Math.hypot(dest.x - blockedPt.x, dest.z - blockedPt.z) >= 0.8, 'Blink must skip blocked spots');
    const dx = dest.x - playerX;
    const dz = dest.z - playerZ;
    const dLen = Math.hypot(dx, dz);
    assert.ok(dLen >= 2.6, 'Blink must stay at least 2.6m away from player');
    const pFx = Math.sin(playerYaw);
    const pFz = Math.cos(playerYaw);
    assert.ok((dx * pFx + dz * pFz) / dLen >= -0.25, 'Blink must never appear behind the player');
  });

  it('places all 4 crypt torches inside arena and computes signature Torch Shadow vector & P3 vanish lock', () => {
    assert.equal(OBORO_TORCH_SPOTS.length, 4);
    for (const t of OBORO_TORCH_SPOTS) {
      assert.ok(t.x > OBORO_ARENA[0] && t.x < OBORO_ARENA[1]);
      assert.ok(t.z > OBORO_ARENA[2] && t.z < OBORO_ARENA[3]);
    }

    const vec = getTorchShadowVector(-51, -454, -38, -441);
    assert.ok(Math.abs(Math.hypot(vec.dx, vec.dz) - 1) < 1e-6);
    assert.ok(vec.dx > 0 && vec.dz > 0);
    assert.ok(Math.abs(vec.yaw - Math.atan2(13, 13)) < 1e-6);

    // Phase 3 vanish lock requires phase >= 3 AND >= 2 lit torches
    assert.equal(shouldOboroDisableVanish(1, 4), false);
    assert.equal(shouldOboroDisableVanish(2, 4), false);
    assert.equal(shouldOboroDisableVanish(3, 1), false);
    assert.equal(shouldOboroDisableVanish(3, OBORO_VANISH_DISABLE_TORCH_COUNT), true);
  });

  it('selects phase-appropriate double prosthetic tool pursuit combos and enforces opener feint guardrails', () => {
    assert.equal(getOboroDoubleToolPursuit(1, 2.65).id, 'oboro_p1_crypt_hand');
    assert.equal(getOboroDoubleToolPursuit(2, 2.65).id, 'oboro_p2_throne_cry');
    assert.equal(getOboroDoubleToolPursuit(3, 2.65).id, 'oboro_p3_extinguished_torches');

    assert.equal(OBORO_FEINT_CHANCE, 0.36);
    assert.equal(shouldOboroDelayOpener(true, false, false, () => 0), false);
    assert.equal(shouldOboroDelayOpener(false, true, false, () => 0), false);
    assert.equal(shouldOboroDelayOpener(false, false, true, () => 0), false);
    assert.equal(shouldOboroDelayOpener(false, false, false, () => 0.2), true);
    assert.equal(shouldOboroDelayOpener(false, false, false, () => 0.6), false);
  });

  it('enforces all protocol constants and exposes Pacifying Agent (مُسكّن الرعب) in BAG', () => {
    assert.ok(OBORO_PERIL_MIN_GAP >= 0.7);
    assert.equal(OBORO_SMOKE_BLIND_DUR, 1.5);
    assert.equal(OBORO_OPENER_FEINT_DELAY, 0.25);
    assert.ok(OBORO_SPECIAL_LINK_MIN_GAP >= 0.5);
    assert.equal(OBORO_P3_ORB_COUNT, 3);
    assert.ok(OBORO_REAPPEAR_EXPOSE_WINDOW > 1.2);
    assert.ok(OBORO_FIRECRACKER_PIN_MUL > 1.2);
    assert.equal(OBORO_VANISH_DISABLE_TORCH_COUNT, 2);
    assert.ok(OBORO_TORCH_LIGHT_RAD >= 2.4);
    assert.equal(BAG.pacify.name, 'مُسكّن الرعب');
    assert.ok(BAG.pacify.price > 0);
  });

  it('integrates cleanly with generic Boss Combat AI lifecycle without polluting SaveState', () => {
    const profile = getBossAIProfile(OBORO_ID)!;
    const state = createBossCombatState(OBORO_ID, 1);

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
      Object.keys(loaded).some((k) => k.toLowerCase().includes('oboro')),
      false,
      'No ephemeral oboro* fields may persist in SaveState'
    );
  });
});
