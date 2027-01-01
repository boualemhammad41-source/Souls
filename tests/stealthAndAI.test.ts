import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCHETYPE_PROFILES,
  classifyEnemyArchetype,
  getArchetypeProfile,
  createEnemyVisionState,
  createPatternMemory,
  evaluateConcealment,
  evaluateEnemyVision,
  getRegionLightFactor,
  stepAlertState,
  interruptCallout,
  dispatchReinforcements,
  observePlayerAction,
  decayPatternMemory,
  computeAdaptation,
  computeStaggerResponse,
  shouldTacticalRetreat,
  findWallHugTarget,
  stepWallHugMovement,
  CoverWorldView,
  AllyCandidate,
} from '../src/game/enemies/stealthAndAI';
import { TY } from '../src/game/combat/combat';
import { KAGETSURO_REGIONS, BUSH } from '../src/game/world/worldRegions';
import { MAIN_BOSSES } from '../src/game/enemies/mainBosses';
import { MINI_BOSSES } from '../src/game/enemies/miniBosses';

const emptyWorld: CoverWorldView = {
  rects: [],
  circles: [],
  plats: [],
  bushes: [],
};

describe('Advanced Stealth System (Cover, Tall Grass & FOV)', () => {
  it('hides player completely behind a solid wall and never detects through it', () => {
    const wallWorld: CoverWorldView = {
      rects: [[-3, 3, 4, 6]],
      circles: [],
      plats: [],
      bushes: [],
    };
    const prof = getArchetypeProfile('sam');
    const vis = evaluateEnemyVision({
      ex: 0,
      ey: 0,
      ez: 0,
      eYaw: 0,
      px: 0,
      py: 0,
      pz: 10,
      pSpeed: 0,
      sneak: false,
      inCombatAction: false,
      regionId: 'tetsumori_citadel',
      alertState: 'unaware',
      profile: prof,
      world: wallWorld,
    });
    assert.equal(vis.canSee, false);
    assert.equal(vis.concealment.occlusion, 1);
    assert.equal(vis.concealment.behindSolidCover, true);
    assert.ok(vis.concealment.coverKind === 'wall' || vis.concealment.coverKind === 'corner');
  });

  it('conceals crouched stationary player in tall grass, exposes fast running, and drops immunity at point-blank', () => {
    const grassWorld: CoverWorldView = {
      rects: [],
      circles: [],
      plats: [],
      bushes: [[0, 7, 3.2]],
    };
    const prof = getArchetypeProfile('sam');

    // Crouched & still in grass at medium range => hidden
    const hiddenStill = evaluateEnemyVision({
      ex: 0,
      ey: 0,
      ez: 0,
      eYaw: 0,
      px: 0,
      py: 0,
      pz: 7,
      pSpeed: 0,
      sneak: true,
      inCombatAction: false,
      regionId: 'mizunari_wilds',
      alertState: 'unaware',
      profile: prof,
      world: grassWorld,
    });
    assert.equal(hiddenStill.concealment.inTallGrass, true);
    assert.equal(hiddenStill.concealment.state, 'hidden');
    assert.equal(hiddenStill.canSee, false);

    // Running fast inside grass => partially exposed & higher visibility
    const fastGrass = evaluateEnemyVision({
      ex: 0,
      ey: 0,
      ez: 0,
      eYaw: 0,
      px: 0,
      py: 0,
      pz: 7,
      pSpeed: 5.5,
      sneak: true,
      inCombatAction: false,
      regionId: 'mizunari_wilds',
      alertState: 'unaware',
      profile: prof,
      world: grassWorld,
    });
    assert.equal(fastGrass.concealment.state, 'partial');
    assert.ok(fastGrass.concealment.visibilityFactor > hiddenStill.concealment.visibilityFactor);
    assert.equal(fastGrass.canSee, true);

    // Exiting grass restores normal exposed visibility
    const exited = evaluateConcealment({
      ex: 0,
      ey: 0,
      ez: 0,
      eYaw: 0,
      px: 0,
      py: 0,
      pz: 12,
      pSpeed: 2,
      sneak: false,
      inCombatAction: false,
      regionId: 'mizunari_wilds',
      alertState: 'unaware',
      profile: prof,
      world: grassWorld,
    });
    assert.equal(exited.inTallGrass, false);
    assert.equal(exited.state, 'exposed');

    // Very close range inside tall grass never grants absolute immunity
    const closeGrass = evaluateEnemyVision({
      ex: 0,
      ey: 0,
      ez: 5.6,
      eYaw: 0,
      px: 0,
      py: 0,
      pz: 7,
      pSpeed: 0,
      sneak: true,
      inCombatAction: false,
      regionId: 'mizunari_wilds',
      alertState: 'unaware',
      profile: prof,
      world: grassWorld,
    });
    assert.equal(closeGrass.canSee, true);
  });

  it('ignores thin poles (<0.72m radius) and blocks with thick rocks/pillars', () => {
    const prof = getArchetypeProfile('sam');
    const poleWorld: CoverWorldView = { rects: [], circles: [[0, 4, 0.35]], plats: [], bushes: [] };
    const rockWorld: CoverWorldView = { rects: [], circles: [[0, 4, 1.5]], plats: [], bushes: [] };

    const behindPole = evaluateEnemyVision({
      ex: 0, ey: 0, ez: 0, eYaw: 0, px: 0, py: 0, pz: 8, pSpeed: 0, sneak: false,
      inCombatAction: false, regionId: 'aokiba_hamlet', alertState: 'unaware', profile: prof, world: poleWorld,
    });
    const behindRock = evaluateEnemyVision({
      ex: 0, ey: 0, ez: 0, eYaw: 0, px: 0, py: 0, pz: 8, pSpeed: 0, sneak: false,
      inCombatAction: false, regionId: 'aokiba_hamlet', alertState: 'unaware', profile: prof, world: rockWorld,
    });
    assert.equal(behindPole.canSee, true);
    assert.equal(behindRock.canSee, false);
    assert.equal(behindRock.concealment.coverKind, 'rock');
  });

  it('respects enemy FOV cone (front stronger than peripheral, behind blind) and regional ambient lighting', () => {
    const prof = getArchetypeProfile('sam');
    // Directly behind enemy facing +Z (yaw 0)
    const behind = evaluateEnemyVision({
      ex: 0, ey: 0, ez: 0, eYaw: 0, px: 0, py: 0, pz: -6, pSpeed: 0, sneak: false,
      inCombatAction: false, regionId: 'aokiba_hamlet', alertState: 'unaware', profile: prof, world: emptyWorld,
    });
    assert.equal(behind.canSee, false);

    // Clear frontal sight
    const front = evaluateEnemyVision({
      ex: 0, ey: 0, ez: 0, eYaw: 0, px: 0, py: 0, pz: 6, pSpeed: 0, sneak: false,
      inCombatAction: false, regionId: 'aokiba_hamlet', alertState: 'unaware', profile: prof, world: emptyWorld,
    });
    // Peripheral angle (~75°)
    const periph = evaluateEnemyVision({
      ex: 0, ey: 0, ez: 0, eYaw: 0, px: 5.8, py: 0, pz: 1.5, pSpeed: 0, sneak: false,
      inCombatAction: false, regionId: 'aokiba_hamlet', alertState: 'unaware', profile: prof, world: emptyWorld,
    });
    assert.equal(front.canSee, true);
    assert.equal(front.inFrontCone, true);
    assert.equal(periph.inPeripheralCone, true);
    assert.ok(front.sightStrength > periph.sightStrength);

    // Lighting factors stay valid for all 10 Kagetsuro regions
    for (const r of KAGETSURO_REGIONS) {
      const lf = getRegionLightFactor(r.id);
      assert.ok(lf >= 0.65 && lf <= 1.25, `invalid light factor for ${r.id}: ${lf}`);
    }
    assert.ok(BUSH.length > 0);
  });
});

describe('Suspicion, 7-State Discovery Machine & Finite Reinforcements', () => {
  it('transitions logically from unaware -> suspicious -> investigating -> alerted -> combat -> searching -> returning -> unaware', () => {
    const prof = getArchetypeProfile('sam');
    const vs = createEnemyVisionState(0, 0);
    const baseVis = evaluateEnemyVision({
      ex: 0, ey: 0, ez: 0, eYaw: 0, px: 0, py: 0, pz: 6, pSpeed: 0, sneak: false,
      inCombatAction: false, regionId: 'aokiba_hamlet', alertState: 'unaware', profile: prof, world: emptyWorld,
    });
    const blindVis = { ...baseVis, canSee: false, sightStrength: 0 };

    // 1. Small partial glimpse -> suspicious
    let tr = stepAlertState(vs, {
      dt: 0.14, dist: 6, vision: baseVis, heardNoise: false, noiseRange: 0,
      px: 0, pz: 6, homeX: 0, homeZ: 0, profile: prof,
    });
    assert.equal(tr.nextState, 'suspicious');

    // 2. Hearing noise pushes to investigating
    tr = stepAlertState(vs, {
      dt: 0.4, dist: 5, vision: blindVis, heardNoise: true, noiseRange: 10,
      px: 0, pz: 5, homeX: 0, homeZ: 0, profile: prof,
    });
    assert.equal(tr.nextState, 'investigating');

    // 3. Sustained clear sight pushes to alerted (and starts interruptible callout)
    for (let i = 0; i < 6; i++) {
      tr = stepAlertState(vs, {
        dt: 0.18, dist: 6, vision: baseVis, heardNoise: false, noiseRange: 0,
        px: 0, pz: 6, homeX: 0, homeZ: 0, profile: prof,
      });
      if (tr.nextState === 'alerted') break;
    }
    assert.equal(vs.alertState, 'alerted');
    assert.ok(vs.calloutTimer > 0);

    // 4. Advance past alerted brief beat -> combat
    tr = stepAlertState(vs, {
      dt: 0.35, dist: 6, vision: baseVis, heardNoise: false, noiseRange: 0,
      px: 0, pz: 6, homeX: 0, homeZ: 0, profile: prof,
    });
    assert.equal(tr.nextState, 'combat');

    // 5. Lose sight > 3.5s -> searching
    for (let i = 0; i < 10; i++) {
      tr = stepAlertState(vs, {
        dt: 0.5, dist: 10, vision: blindVis, heardNoise: false, noiseRange: 0,
        px: 0, pz: 10, homeX: 0, homeZ: 0, profile: prof,
      });
    }
    assert.equal(vs.alertState, 'searching');

    // 6. Keep hidden -> returning -> unaware
    for (let i = 0; i < 20; i++) {
      stepAlertState(vs, {
        dt: 0.6, dist: 16, vision: blindVis, heardNoise: false, noiseRange: 0,
        px: 0, pz: 16, homeX: 0, homeZ: 0, profile: prof,
      });
    }
    assert.ok(vs.alertState === 'returning' || vs.alertState === 'unaware');
    for (let i = 0; i < 20; i++) {
      stepAlertState(vs, {
        dt: 0.6, dist: 16, vision: blindVis, heardNoise: false, noiseRange: 0,
        px: 0, pz: 16, homeX: 0, homeZ: 0, profile: prof,
      });
    }
    assert.equal(vs.alertState, 'unaware');
    assert.equal(vs.suspicion, 0);
  });

  it('can interrupt reinforcement callout before completion, and completed calls respect region and cap', () => {
    const prof = getArchetypeProfile('sam');
    const vs = createEnemyVisionState(0, 0);
    vs.alertState = 'alerted';
    vs.calloutTimer = prof.callWindup;
    assert.equal(interruptCallout(vs), true);
    assert.equal(vs.calloutTimer, 0);
    assert.equal(interruptCallout(vs), false);

    // Completed call alerts ONLY nearby same-region non-boss allies up to callMaxAllies
    const allies: AllyCandidate[] = [
      { id: 0, x: 0, z: 0, regionId: 'aokiba_hamlet', dead: false, isBoss: false, isAllyPuppet: false, alertState: 'combat', suspicion: 1, srcX: 2, srcZ: 2 },
      { id: 1, x: 4, z: 0, regionId: 'aokiba_hamlet', dead: false, isBoss: false, isAllyPuppet: false, alertState: 'unaware', suspicion: 0, srcX: 4, srcZ: 0 },
      { id: 2, x: 6, z: 0, regionId: 'aokiba_hamlet', dead: false, isBoss: false, isAllyPuppet: false, alertState: 'unaware', suspicion: 0, srcX: 6, srcZ: 0 },
      { id: 3, x: 8, z: 0, regionId: 'aokiba_hamlet', dead: false, isBoss: false, isAllyPuppet: false, alertState: 'unaware', suspicion: 0, srcX: 8, srcZ: 0 },
      { id: 4, x: 9, z: 0, regionId: 'aokiba_hamlet', dead: false, isBoss: false, isAllyPuppet: false, alertState: 'unaware', suspicion: 0, srcX: 9, srcZ: 0 },
      { id: 5, x: 3, z: 0, regionId: 'mizunari_wilds', dead: false, isBoss: false, isAllyPuppet: false, alertState: 'unaware', suspicion: 0, srcX: 3, srcZ: 0 },
      { id: 6, x: 2, z: 0, regionId: 'aokiba_hamlet', dead: false, isBoss: true, isAllyPuppet: false, alertState: 'unaware', suspicion: 0, srcX: 2, srcZ: 0 },
      { id: 7, x: 30, z: 0, regionId: 'aokiba_hamlet', dead: false, isBoss: false, isAllyPuppet: false, alertState: 'unaware', suspicion: 0, srcX: 30, srcZ: 0 },
    ];
    const called = dispatchReinforcements(
      { id: 0, x: 0, z: 0, regionId: 'aokiba_hamlet', srcX: 2, srcZ: 2 },
      prof,
      allies
    );
    assert.equal(called.length, prof.callMaxAllies);
    assert.ok(!called.includes(5), 'must not cross region boundary');
    assert.ok(!called.includes(6), 'must not pull bosses');
    assert.ok(!called.includes(7), 'must not pull far enemies');
    assert.equal(allies[called[0]].alertState, 'investigating');
    assert.equal(allies[called[0]].srcX, 2);
  });

  it('raises suspicion when spotting a dead ally body', () => {
    const prof = getArchetypeProfile('sam');
    const vs = createEnemyVisionState(0, 0);
    const blindVis = evaluateEnemyVision({
      ex: 0, ey: 0, ez: 0, eYaw: 0, px: 0, py: 0, pz: -10, pSpeed: 0, sneak: true,
      inCombatAction: false, regionId: 'aokiba_hamlet', alertState: 'unaware', profile: prof, world: emptyWorld,
    });
    const tr = stepAlertState(vs, {
      dt: 0.2, dist: 10, vision: blindVis, heardNoise: false, noiseRange: 0,
      sawDeadAlly: true, deadAllyPos: { x: 4, z: 4 },
      px: 0, pz: -10, homeX: 0, homeZ: 0, profile: prof,
    });
    assert.ok(vs.suspicion >= 0.55);
    assert.equal(tr.nextState, 'investigating');
    assert.equal(vs.checkingAlly, true);
  });
});

describe('Adaptive Enemy Combat AI, Stagger & Tactical Retreat', () => {
  it('does not adapt without sufficient evidence and never adapts bosses or mini-bosses', () => {
    const trained = ARCHETYPE_PROFILES.trained;
    const mem = createPatternMemory();
    observePlayerAction(mem, 'deflect');
    const early = computeAdaptation(mem, trained);
    assert.equal(early.active, false);
    assert.equal(early.timingMul, 1);

    // Repeated real deflects, dodges & tool usage trigger bounded adaptation
    for (let i = 0; i < 6; i++) observePlayerAction(mem, 'deflect');
    for (let i = 0; i < 5; i++) observePlayerAction(mem, 'dodge');
    for (let i = 0; i < 4; i++) observePlayerAction(mem, 'prosthetic', { toolId: 'shuriken_base' });
    const adapted = computeAdaptation(mem, trained, { toolId: 'shuriken_base' });
    assert.equal(adapted.active, true);
    assert.ok(adapted.timingMul > 1 && adapted.timingMul <= 1.25);
    assert.ok(adapted.wideMoveBias > 0 && adapted.wideMoveBias <= trained.adaptCap);
    assert.ok(adapted.toolReactChance > 0);
    // Different unobserved tool does not trigger false reaction
    const diffTool = computeAdaptation(mem, trained, { toolId: 'firecracker_base' });
    assert.equal(diffTool.toolReactChance, 0);

    // Main Bosses and Mini-Bosses remain untouched
    assert.equal(computeAdaptation(mem, trained, { isBoss: true }).active, false);
    assert.equal(computeAdaptation(mem, trained, { isMiniBoss: true }).active, false);

    // Decay gently relaxes memory over time
    const before = mem.deflect;
    decayPatternMemory(mem, 5);
    assert.ok(mem.deflect < before);
  });

  it('differentiates stagger response and tactical retreat across enemy archetypes', () => {
    const lightHitStd = computeStaggerResponse(ARCHETYPE_PROFILES.standard, 'light');
    const lightHitHeavy = computeStaggerResponse(ARCHETYPE_PROFILES.heavy, 'light');
    assert.equal(lightHitStd.interruptAttack, true);
    assert.equal(lightHitHeavy.interruptAttack, false);
    assert.equal(lightHitHeavy.duration, 0);

    const mikiriHeavy = computeStaggerResponse(ARCHETYPE_PROFILES.heavy, 'mikiri');
    assert.equal(mikiriHeavy.interruptAttack, true);
    assert.ok(mikiriHeavy.duration > 0);

    // Tactical retreat triggers for crowded archer / low-HP standard, never for heavy or bosses
    assert.equal(
      shouldTacticalRetreat(ARCHETYPE_PROFILES.ranged, {
        hpRatio: 0.9, poRatio: 0.1, distToPlayer: 3.5, distFromHome: 2, alliesNearby: 0, retreatCd: 0, randVal: 0.1,
      }),
      true
    );
    assert.equal(
      shouldTacticalRetreat(ARCHETYPE_PROFILES.heavy, {
        hpRatio: 0.1, poRatio: 0.9, distToPlayer: 2, distFromHome: 1, alliesNearby: 0, retreatCd: 0, randVal: 0.0,
      }),
      false
    );
    assert.equal(
      shouldTacticalRetreat(ARCHETYPE_PROFILES.standard, {
        hpRatio: 0.15, poRatio: 0.85, distToPlayer: 2, distFromHome: 15, alliesNearby: 0, retreatCd: 0, randVal: 0.0,
      }),
      false,
      'must stay tethered within retreatMaxDist'
    );
    assert.equal(
      shouldTacticalRetreat(ARCHETYPE_PROFILES.standard, {
        hpRatio: 0.1, poRatio: 0.9, distToPlayer: 2, distFromHome: 1, alliesNearby: 0, retreatCd: 0, isBoss: true, randVal: 0.0,
      }),
      false
    );
  });

  it('classifies all 68 enemy types (58 base + 10 post-boss mini-bosses) and preserves all 10 main bosses and 20 core mini-bosses', () => {
    const keys = Object.keys(TY);
    assert.equal(keys.length, 68);
    for (const k of keys) {
      const cls = classifyEnemyArchetype(k, TY[k]);
      assert.ok(ARCHETYPE_PROFILES[cls], `missing profile for ${k} -> ${cls}`);
    }
    assert.equal(MAIN_BOSSES.length, 10);
    assert.equal(MINI_BOSSES.length, 20);
    assert.equal(KAGETSURO_REGIONS.length, 10);
  });
});

describe('Sekiro-Style Wall-Hug Cover (Cling, Slide & Corner Peek)', () => {
  const wallWorld: CoverWorldView = {
    rects: [[-4, 4, -1, 0]], // solid wall spanning X: [-4..4], face at Z=0 facing +Z
    circles: [
      [10, 0, 1.2], // thick pillar
      [15, 0, 0.4], // thin pole (ignored)
    ],
    plats: [],
    bushes: [],
    groundY: () => 0,
  };

  it('attaches back-to-wall with outward normal, slides laterally, and peeks at corners', () => {
    const hug = findWallHugTarget(0, 0, 0.65, wallWorld);
    assert.ok(hug, 'should find wall within reach');
    assert.equal(hug!.kind, 'wall');
    assert.equal(hug!.nx, 0);
    assert.equal(hug!.nz, 1);
    assert.equal(hug!.axis, 'x');
    assert.ok(Math.abs(hug!.anchorZ - 0.42) < 0.01);

    // Slide right along wall
    const stepR = stepWallHugMovement(hug!, 1, 0, 0.5, 0);
    assert.equal(stepR.detach, false);
    assert.ok(stepR.along > 0.5, 'should slide toward +X');

    // Clamp at right corner edge with cornerPeek = 1
    hug!.along = hug!.maxAlong;
    const peekR = stepWallHugMovement(hug!, 1, 0, 0.2, 0);
    assert.equal(peekR.along, hug!.maxAlong);
    assert.equal(peekR.cornerPeek, 1);
    assert.equal(peekR.detach, false);
  });

  it('detaches after pulling away intentionally and hugs thick pillars while ignoring thin poles', () => {
    const hug = findWallHugTarget(0, 0, 0.65, wallWorld)!;
    // Brief pull shouldn't detach immediately (anti-jitter)
    const brief = stepWallHugMovement(hug, 0, 1, 0.08, 0);
    assert.equal(brief.detach, false);
    assert.ok(brief.pullTimer > 0.05);

    // Sustained pull detaches cleanly
    const detached = stepWallHugMovement(hug, 0, 1, 0.12, brief.pullTimer);
    assert.equal(detached.detach, true);

    // Thick pillar (r=1.2) is huggable; thin pole (r=0.4) is ignored
    const pillar = findWallHugTarget(10, 0, 1.8, wallWorld);
    assert.ok(pillar);
    assert.equal(pillar!.kind, 'pillar');
    const pole = findWallHugTarget(15, 0, 0.9, wallWorld);
    assert.equal(pole, null);
  });
});

