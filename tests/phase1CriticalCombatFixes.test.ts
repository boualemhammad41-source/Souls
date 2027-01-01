import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {
  applyFoeHpDamageCore,
  tryRegisterSweepJump,
  resetSweepTracker,
  SimTimerScheduler,
  resolveAbductionProjectileAction,
  FoeDamageState,
} from '../src/game/combat/combatIntegrity.ts';
import { createSpecialHazardsController } from '../src/game/combat/specialHazards.ts';
import { FoeMesh, MoveKey } from '../src/game/combat/combat.ts';
import { createStatusState } from '../src/game/combat/statusEffects.ts';

function makeBossDamageState(overrides: Partial<FoeDamageState> = {}): FoeDamageState {
  return {
    hp: 1000,
    po: 0,
    broken: 0,
    dead: false,
    phase: 1,
    phase2Trig: false,
    phase3Trig: false,
    vuln: 0,
    y: {
      hp: 1000,
      phase2HpPct: 0.7,
      phase3HpPct: 0.45,
    },
    ...overrides,
  };
}

describe('Phase 1 Critical Combat Fixes (C1–C4)', () => {
  describe('C1 — Centralized Damage, Phase Transitions & Protection Rules', () => {
    it('triggers phase2HpPct and phase3HpPct transitions across chip/light/sabimaru/terror hits', () => {
      const events: string[] = [];
      const u = makeBossDamageState({ hp: 710, phase: 1 });

      // Chip hit (e.g. Kurogane Iron Fortress / windup armor / shield block) crosses 70% threshold
      const r1 = applyFoeHpDamageCore(u, 20, {
        applyVuln: false,
        onPhase2: () => {
          u.phase = 2;
          u.phase2Trig = true;
          events.push('phase2');
        },
        onPhase3: () => {
          u.phase = 3;
          u.phase3Trig = true;
          events.push('phase3');
        },
        onBreak: () => events.push('break'),
      });
      assert.equal(r1.applied, true);
      assert.equal(r1.triggeredPhase, 2);
      assert.equal(r1.triggeredBreak, false);
      assert.deepEqual(events, ['phase2']);

      // Simulate Sabimaru piercing second hit crossing 45% phase 3 threshold
      u.hp = 460;
      const r2 = applyFoeHpDamageCore(u, 15, {
        applyVuln: true,
        onPhase3: () => {
          u.phase = 3;
          u.phase3Trig = true;
          events.push('phase3');
        },
        onBreak: () => events.push('break'),
      });
      assert.equal(r2.applied, true);
      assert.equal(r2.triggeredPhase, 3);
      assert.deepEqual(events, ['phase2', 'phase3']);
    });

    it('triggers phase transition before posture break and never triggers phase on lethal HP', () => {
      const order: string[] = [];
      const u = makeBossDamageState({ hp: 460, po: 95, phase: 2, phase2Trig: true });

      // Terror burst pushes HP below phase3HpPct (450) and posture to 100
      const res = applyFoeHpDamageCore(u, 20, {
        applyVuln: false,
        afterHpChange: () => {
          u.po = 100;
          order.push('afterHpChange');
        },
        onPhase3: () => {
          u.phase = 3;
          u.phase3Trig = true;
          order.push('phase3');
        },
        onBreak: () => {
          u.broken = 3;
          order.push('break');
        },
      });
      assert.equal(res.triggeredPhase, 3);
      assert.equal(res.triggeredBreak, true);
      assert.deepEqual(order, ['phase3', 'afterHpChange', 'break']);

      // Lethal hit must trigger break only, never phase3
      const lethalOrder: string[] = [];
      const uLethal = makeBossDamageState({ hp: 30, phase: 2, phase2Trig: true });
      const resLethal = applyFoeHpDamageCore(uLethal, 50, {
        onPhase3: () => lethalOrder.push('phase3'),
        onBreak: () => lethalOrder.push('break'),
      });
      assert.equal(resLethal.triggeredPhase, null);
      assert.equal(resLethal.triggeredBreak, true);
      assert.deepEqual(lethalOrder, ['break']);
    });

    it('prevents double vuln multiplication and enforces broken/dead/allowBroken/ally rules', () => {
      // Pre-multiplied caller sets applyVuln: false -> no second 1.35x multiplication
      const uPre = makeBossDamageState({ hp: 500, vuln: 2.0 });
      const rPre = applyFoeHpDamageCore(uPre, 100, { applyVuln: false });
      assert.equal(rPre.vMul, 1);
      assert.equal(uPre.hp, 400);

      // Standard caller applies 1.35x vuln once
      const uStd = makeBossDamageState({ hp: 500, vuln: 2.0 });
      const rStd = applyFoeHpDamageCore(uStd, 100, { applyVuln: true });
      assert.equal(rStd.vMul, 1.35);
      assert.equal(uStd.hp, 365);

      // Broken target ignores regular damage
      const uBroken = makeBossDamageState({ hp: 50, broken: 2.0 });
      let brokeCalled = false;
      const rBlocked = applyFoeHpDamageCore(uBroken, 40, { onBreak: () => { brokeCalled = true; } });
      assert.equal(rBlocked.applied, false);
      assert.equal(uBroken.hp, 50);
      assert.equal(brokeCalled, false);

      // allowBroken chips HP down to minimum 1 and keeps broken timer >= 2.6
      const uChip = makeBossDamageState({ hp: 10, broken: 0.8 });
      const rChip = applyFoeHpDamageCore(uChip, 40, { allowBroken: true });
      assert.equal(rChip.applied, true);
      assert.equal(uChip.hp, 1);
      assert.ok(uChip.broken >= 2.6);

      // Dead target ignores all damage
      const uDead = makeBossDamageState({ hp: 0, dead: true });
      const rDead = applyFoeHpDamageCore(uDead, 50, { fromAlly: true, allowBroken: true });
      assert.equal(rDead.applied, false);

      // Ally hitting vulnerable broken foe applies 1.35 * 1.45 and executes ally kill on lethal HP
      const uAllyTarget = makeBossDamageState({ hp: 100, broken: 1.5, vuln: 1.0 });
      let allyKilled = false;
      const rAlly = applyFoeHpDamageCore(uAllyTarget, 60, {
        fromAlly: true,
        onAllyKill: () => { allyKilled = true; },
      });
      assert.equal(rAlly.applied, true);
      assert.ok(Math.abs(rAlly.vMul - 1.35 * 1.45) < 1e-9);
      assert.equal(rAlly.triggeredAllyKill, true);
      assert.equal(allyKilled, true);
    });
  });

  describe('C2 — Consecutive Sweep Tracking & Lifecycle Resets', () => {
    it('deduplicates within one sweep instance but registers consecutive sweeps sharing the same MoveKey', () => {
      const sharedSweepMoveKey: MoveKey = {
        w: 0.5,
        a: 0.25,
        r: 0.4,
        from: [0, 0, 0, 0, 0],
        to: [0, 0, 0, 0, 0],
        dm: 22,
        po: 25,
        peril: 2,
      };
      const tracker = { lastSweepAtk: null as object | null };
      const swing1 = { k: sharedSweepMoveKey, t: 0.5, done: false };
      const swing2 = { k: sharedSweepMoveKey, t: 0.5, done: false };

      assert.equal(tryRegisterSweepJump(tracker, swing1), true);
      assert.equal(tryRegisterSweepJump(tracker, swing1), false);
      // Consecutive swing with identical MoveKey object reference MUST register
      assert.equal(tryRegisterSweepJump(tracker, swing2), true);
      assert.equal(tryRegisterSweepJump(tracker, swing2), false);

      // Reset on landing / death / respawn / sweep kick / arena reset clears tracker
      resetSweepTracker(tracker);
      assert.equal(tracker.lastSweepAtk, null);
      assert.equal(tryRegisterSweepJump(tracker, swing2), true);
    });
  });

  describe('C3 — Pause-Aware Simulation Timers & Resume Without Burst', () => {
    it('does not advance or fire normal combat timers while paused', () => {
      const sched = new SimTimerScheduler();
      let fired = 0;
      sched.schedule(() => { fired++; }, 0.038);

      for (let i = 0; i < 60; i++) sched.step(0.05, true);
      assert.equal(fired, 0);
      assert.equal(sched.pendingCount(), 1);

      sched.step(0.05, false);
      assert.equal(fired, 1);
      assert.equal(sched.pendingCount(), 0);
    });

    it('freezes perilous attack timer during pause and cancels on owner break/reset/death', () => {
      const sched = new SimTimerScheduler();
      const suigetsuOwner = { id: 'suigetsu' };
      let blinkThrustStarted = false;
      sched.schedule(() => { blinkThrustStarted = true; }, 0.35, suigetsuOwner);

      // Advance briefly before pausing
      sched.step(0.1, false);
      assert.equal(blinkThrustStarted, false);

      // Pause for 5 seconds of frames
      for (let i = 0; i < 100; i++) sched.step(0.05, true);
      assert.equal(blinkThrustStarted, false);

      // Owner posture-breaks / resets / dies -> timer cancelled
      sched.clearOwner(suigetsuOwner);
      assert.equal(sched.pendingCount(), 0);
      for (let i = 0; i < 20; i++) sched.step(0.05, false);
      assert.equal(blinkThrustStarted, false);
    });

    it('freezes staggered projectile launches during pause and resumes cleanly without bursting all at once', () => {
      const sched = new SimTimerScheduler();
      const oboroOwner = { id: 'oboro' };
      const launched: number[] = [];

      // Simulate Oboro P3 staggered orbs (0ms immediate, 220ms, 440ms)
      launched.push(0);
      sched.schedule(() => launched.push(1), 0.22, oboroOwner);
      sched.schedule(() => launched.push(2), 0.44, oboroOwner);

      // Pause for long duration — zero additional orbs spawn
      for (let i = 0; i < 120; i++) sched.step(0.05, true);
      assert.deepEqual(launched, [0]);

      // Resume with normal capped simulation dt (0.05s per frame) — no burst
      for (let i = 0; i < 4; i++) sched.step(0.05, false); // 0.20s elapsed
      assert.deepEqual(launched, [0]);

      sched.step(0.05, false); // 0.25s elapsed -> orb 1 only
      assert.deepEqual(launched, [0, 1]);

      for (let i = 0; i < 3; i++) sched.step(0.05, false); // 0.40s elapsed -> still orb 1 only
      assert.deepEqual(launched, [0, 1]);

      sched.step(0.05, false); // 0.45s elapsed -> orb 2 now fires
      assert.deepEqual(launched, [0, 1, 2]);
      assert.equal(sched.pendingCount(), 0);
    });

    it('cancels remaining due callbacks if an earlier callback calls clearAll in the same tick', () => {
      const sched = new SimTimerScheduler();
      const log: string[] = [];
      sched.schedule(() => {
        log.push('first');
        sched.clearAll();
      }, 0.01);
      sched.schedule(() => {
        log.push('second');
      }, 0.02);

      sched.step(0.05, false);
      assert.deepEqual(log, ['first']);
      assert.equal(sched.pendingCount(), 0);
    });
  });

  describe('C4 — Divine Abduction vs Kurogane Pistol & Reflected Projectile Safety', () => {
    it('dissipates pistol and ground_wave while preserving reflection for other projectiles', () => {
      assert.equal(resolveAbductionProjectileAction('pistol'), 'dissipate');
      assert.equal(resolveAbductionProjectileAction('ground_wave'), 'dissipate');
      for (const reflectable of ['arrow', 'orb', 'cannon', 'wind_blade', 'wind_wave', 'flask']) {
        assert.equal(resolveAbductionProjectileAction(reflectable), 'reflect');
      }
    });

    it('never deals reflected HP or posture damage to Kurogane from a pistol or ground_wave shot', () => {
      const scene = new THREE.Scene();
      const player = new THREE.Object3D();
      player.position.set(0, 0, 10);

      const dmgCalls: { foe: FoeMesh; hp: number; po: number }[] = [];
      const kurogane = new THREE.Object3D() as unknown as FoeMesh;
      kurogane.position.set(0, 0, 0);
      kurogane.scale.set(1, 1, 1);
      kurogane.u = {
        type: 'mboss_kurogane',
        dead: false,
        hp: 1000,
        po: 0,
        ally: 0,
        statuses: createStatusState(),
      } as FoeMesh['u'];

      const hazards = createSpecialHazardsController({
        S: scene,
        P: player,
        foes: [kurogane],
        M: (color: number) => new THREE.MeshStandardMaterial({ color }),
        me: {
          dead: 0,
          hp: 100,
          po: 0,
          stun: 0,
          block: false,
          since: 9,
          win: 0.2,
          buffD: 0,
          lightning: null,
        },
        skyBoltMove: { w: 0.5, a: 0.2, r: 0.3, from: [0, 0, 0, 0, 0], to: [0, 0, 0, 0, 0], dm: 20, po: 20 },
        hasSkill: () => false,
        getHeight: () => 0,
        getVy: () => 0,
        setVy: () => {},
        getRoll: () => -1,
        isSwimming: () => false,
        fwd: () => new THREE.Vector3(0, 0, -1),
        burst: () => {},
        spawnSlashWave: () => {},
        spawnLightningBolt: () => {},
        sound: () => {},
        say: () => {},
        dmg: (f, hp, po) => {
          dmgCalls.push({ foe: f, hp, po });
          f.u.hp -= hp;
          f.u.po += po;
        },
        addPlayerPo: () => {},
        inflictPlayerStatus: () => {},
        inflictFoeStatus: () => {},
        registerDeflectChain: () => 1,
        catchLightning: () => {},
        die: () => {},
      });

      // Spawn Kurogane pistol & ground_wave and forcibly mark reflected right on top of him
      hazards.spawnFoeShot('pistol', kurogane, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0), 20, 2);
      hazards.spawnFoeShot('ground_wave', kurogane, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0), 20, 2);
      hazards.foeShots[0].reflected = true;
      hazards.foeShots[1].reflected = true;

      hazards.updateSpecialFoes(0.016);
      assert.equal(dmgCalls.length, 0);
      assert.equal(kurogane.u.hp, 1000);
      assert.equal(kurogane.u.po, 0);
      assert.equal(hazards.foeShots.length, 0);

      // Meanwhile a reflected orb MUST still deal damage and posture normally
      hazards.spawnFoeShot('orb', kurogane, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0), 15, 2);
      hazards.foeShots[0].reflected = true;
      hazards.updateSpecialFoes(0.016);
      assert.equal(dmgCalls.length, 1);
      assert.equal(dmgCalls[0].po, 42);
      assert.equal(hazards.foeShots.length, 0);

      hazards.clearSpecialHazards();
    });
  });

  describe('Static Source Integrity Verification', () => {
    it('confirms zero raw u.hp -= mutations remain in engine.ts, specialHazards.ts, and Phase 5-6 controllers', () => {
      const engineSrc = fs.readFileSync('src/game/engine.ts', 'utf8');
      const hazardsSrc = fs.readFileSync('src/game/combat/specialHazards.ts', 'utf8');
      const defenseSrc = fs.readFileSync('src/game/combat/playerDefenseController.ts', 'utf8');
      const foeUpdateSrc = fs.readFileSync('src/game/enemies/foeUpdateController.ts', 'utf8');
      const explorationSrc = fs.readFileSync('src/game/world/explorationController.ts', 'utf8');
      const tickSrc = fs.readFileSync('src/game/core/tickController.ts', 'utf8');
      const frameLoopSrc = fs.readFileSync('src/game/core/frameLoopController.ts', 'utf8');

      assert.equal(/\bu\.hp\s*-=/.test(engineSrc), false, 'engine.ts must not contain raw u.hp -= mutations');
      assert.equal(/\bu\.hp\s*-=/.test(hazardsSrc), false, 'specialHazards.ts must not contain raw u.hp -= mutations');
      assert.equal(/\bu\.hp\s*-=/.test(defenseSrc), false, 'playerDefenseController.ts must not contain raw u.hp -= mutations');
      assert.equal(/\bu\.hp\s*-=/.test(foeUpdateSrc), false, 'foeUpdateController.ts must not contain raw u.hp -= mutations');
      assert.equal(/\bu\.hp\s*-=/.test(explorationSrc), false, 'explorationController.ts must not contain raw u.hp -= mutations');
      assert.equal(/\bu\.hp\s*-=/.test(tickSrc), false, 'tickController.ts must not contain raw u.hp -= mutations');
      assert.equal(/\bu\.hp\s*-=/.test(frameLoopSrc), false, 'frameLoopController.ts must not contain raw u.hp -= mutations');
      assert.equal(frameLoopSrc.includes('simTimers.step(dt, false)'), true);
      assert.equal(engineSrc.includes('createFrameLoopController({'), true);
      assert.equal(engineSrc.includes('resolveAbductionProjectileAction(sh.kind)'), true);
      assert.equal(defenseSrc.includes('tryRegisterSweepJump(me,'), true);
      assert.equal(foeUpdateSrc.includes('tryRegisterSweepJump(me,'), true);
      assert.equal(explorationSrc.includes('resetSweepTracker(me)'), true);
      assert.equal(tickSrc.includes('resetSweepTracker(me)'), true);
    });
  });
});
