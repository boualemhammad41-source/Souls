import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {
  createPlayerDefenseController,
  type PlayerDefensePlayerState,
} from '../src/game/combat/playerDefenseController';
import {
  createFoeUpdateController,
  type FoeSignMaterials,
  type FoeUpdatePlayerState,
} from '../src/game/enemies/foeUpdateController';
import {
  createBossCombatState,
  type BossCombatState,
  type BossDecisionContext,
} from '../src/game/enemies/bosses/bossCombatAI';
import { createStatusState } from '../src/game/combat/statusEffects';
import { SimTimerScheduler } from '../src/game/combat/combatIntegrity';
import { GUARD, K, type FoeMesh, type MoveKey } from '../src/game/combat/combat';
import { TAKESHI_ID } from '../src/game/enemies/bosses/takeshiAI';
import { HOMURA_ID } from '../src/game/enemies/bosses/homuraAI';
import { HAYATE_ID } from '../src/game/enemies/bosses/hayateAI';

function makeSignMaterials(): FoeSignMaterials {
  const mk = () => new T.SpriteMaterial();
  return {
    DANGER: mk(),
    DANGER_SLAM: mk(),
    DANGER_SWEEP: mk(),
    DANGER_THRUST: mk(),
    THUNDER: mk(),
    ALERT: mk(),
    QUEST: mk(),
    ALLY_SIGN: mk(),
    ANTI_AIR_SIGN: mk(),
  };
}

function makeMoveKey(overrides: Partial<MoveKey> = {}): MoveKey {
  return {
    ...K(0.2, 0.12, 0.3, GUARD, GUARD, 20, 20),
    ...overrides,
  };
}

function makeFakeFoe(overrides: Record<string, unknown> = {}, pos = new T.Vector3(0, 0, 2.2)): FoeMesh {
  const g = new T.Group() as unknown as FoeMesh;
  g.position.copy(pos);
  const b = new T.Group();
  const sign = new T.Sprite(new T.SpriteMaterial());
  const sw = new T.Group();
  const sw2 = new T.Group();
  const aimLine = new T.Line();
  const legs = [new T.Group(), new T.Group()];
  const arms = [
    { s: new T.Group(), e: new T.Group() },
    { s: new T.Group(), e: new T.Group() },
  ];
  const u = {
    type: 'sam',
    home: [pos.x, pos.z] as [number, number],
    homeY: pos.y,
    way: null as [number, number] | null,
    b,
    legs,
    arms,
    sw,
    sw2,
    sign,
    cur: [...GUARD],
    hp: 100,
    po: 0,
    calm: 0,
    a: null,
    queue: [] as MoveKey[],
    cd: 0,
    broken: 0,
    dead: false,
    hurt: 0,
    guards: 1,
    ph: 0,
    st: 'chase',
    alert: 0,
    lx: pos.x,
    lz: pos.z,
    seek: 0,
    lost: 0,
    leg: 0,
    hop: 0,
    lives: 1,
    phase: 1,
    fall: 0,
    len: [0.3, 1.3] as [number, number],
    reach: 2.2,
    moves: [[makeMoveKey()]],
    flinch: 0,
    side: 1,
    shock: 0,
    aimLine,
    statuses: createStatusState(),
    y: {
      n: 'Test Foe',
      hp: 100,
      spd: 4,
      sc: 1,
      pm: 1,
      boss: 0,
      lives: 1,
      guard: 1,
      col: 0x222222,
      moves: [[makeMoveKey()]],
    },
    bossAI: undefined as BossCombatState | undefined,
    ...overrides,
  };
  g.u = u as unknown as FoeMesh['u'];
  g.add(b, sign, aimLine);
  b.add(sw, sw2, legs[0], legs[1], arms[0].s, arms[1].s);
  return g;
}

describe('Phase 5 controllers', () => {
  it('playerDefenseController enforces umbrella peril/lilac/terror/orb rules and posture break', () => {
    const P = new T.Group();
    const me: PlayerDefensePlayerState = {
      hp: 100,
      po: 0,
      stun: 0,
      dead: 0,
      inv: 0,
      calm: 0,
      block: false,
      since: 9,
      win: 0,
      last: 0,
      buffD: 1,
      a: null,
      artSeq: null,
      artCharge: null,
      shadowFallReady: null,
      ninjutsuReady: null,
      sweepReady: null,
      lastSweepAtk: null,
      mistStance: null,
      umbrella: {
        t: 0.1,
        held: true,
        toggled: false,
        formId: 'umbrella_base',
        charges: 0,
        spinCd: 0,
      },
      statuses: createStatusState(),
    };
    const simTimers = new SimTimerScheduler();
    let closeCalls = 0;
    let guardUpCalls = 0;
    let waveCalls = 0;
    const inflicted: Array<{ kind: string; amount: number }> = [];

    const ctrl = createPlayerDefenseController({
      P,
      getPlayer: () => me,
      simTimers,
      getHeight: () => 0,
      getVy: () => 0,
      setVy: () => {},
      getRoll: () => 0,
      getShake: () => 0,
      setShake: () => {},
      isSwimming: () => false,
      isDiving: () => false,
      hasSkill: () => false,
      hasRelic: () => false,
      say: () => {},
      sound: () => {},
      burst: () => {},
      spawnSlashWave: () => {
        waveCalls++;
      },
      spawnLightningBolt: () => {},
      addPo: (target, n) => {
        (target as { po: number }).po += n;
      },
      broke: () => {},
      die: () => {},
      face2: () => {},
      isBlocked: () => false,
      guardUp: () => {
        guardUpCalls++;
      },
      closeUmbrella: () => {
        closeCalls++;
      },
      hud: () => {},
      registerDeflectChain: () => 1,
      opening: () => {},
      catchLightning: () => {},
      triggerMistRaven: () => false,
      isBossPhaseTransitionActive: () => false,
      inflictPlayerStatus: (kind, amount) => {
        inflicted.push({ kind, amount });
      },
      recordDrillEvent: () => {},
      observeCombatPattern: () => {},
    });

    const foe = makeFakeFoe();
    const pt = new T.Vector3(0, 1, 1);

    // Perilous thrusts/sweeps bypass even lilac umbrella
    me.umbrella!.formId = 'umbrella_lilac';
    assert.equal(ctrl.handleUmbrellaBlock(foe, 'peril1', pt, 20), 'none');
    assert.equal(ctrl.handleUmbrellaBlock(foe, 'peril3', pt, 20), 'none');

    // Base umbrella cannot block peril4/bolt or terror, and orb leaks terror (30 non-deflect / 18 deflect)
    me.umbrella!.formId = 'umbrella_base';
    me.since = 9;
    me.win = 0;
    assert.equal(ctrl.handleUmbrellaBlock(foe, 'peril4', pt, 20), 'none');
    assert.equal(ctrl.handleUmbrellaBlock(foe, 'bolt', pt, 20), 'none');
    assert.equal(ctrl.handleUmbrellaBlock(foe, 'terror', pt, 20), 'none');
    assert.equal(ctrl.handleUmbrellaBlock(foe, 'orb', pt, 20), 'absorb');
    assert.deepEqual(inflicted[0], { kind: 'terror', amount: 30 });
    me.since = 0.05;
    me.win = 0.35;
    assert.equal(ctrl.handleUmbrellaBlock(foe, 'orb', pt, 20), 'absorb');
    assert.deepEqual(inflicted[1], { kind: 'terror', amount: 18 });

    // Lilac umbrella absorbs lightning with 16% chip dmg and reflects orbs during deflect window
    me.hp = 100;
    me.po = 0;
    me.umbrella!.formId = 'umbrella_lilac';
    me.umbrella!.charges = 0;
    me.since = 9;
    me.win = 0;
    assert.equal(ctrl.handleUmbrellaBlock(foe, 'peril4', pt, 25), 'absorb');
    assert.equal(me.umbrella!.charges, 1);
    assert.equal(Math.round((100 - me.hp) * 100) / 100, 4);

    me.since = 0.05;
    me.win = 0.35;
    assert.equal(ctrl.handleUmbrellaBlock(foe, 'orb', pt, 20), 'reflect');
    assert.equal(waveCalls, 0);

    // Posture >= 100 breaks umbrella guard cleanly
    me.since = 9;
    me.win = 0;
    me.po = 95;
    assert.equal(ctrl.handleUmbrellaBlock(foe, 'heavy', pt, 30), 'absorb');
    assert.equal(closeCalls, 1);
    assert.equal(guardUpCalls, 1);
    assert.equal(me.po, 55);
  });

  it('playerDefenseController handles mistStance counter, normal block status leak, deflect cap, custom lightning, and posture break', () => {
    const P = new T.Group();
    const me: PlayerDefensePlayerState = {
      hp: 100,
      po: 0,
      stun: 0,
      dead: 0,
      inv: 0,
      calm: 0,
      block: false,
      since: 9,
      win: 0,
      last: 0,
      buffD: 1,
      a: null,
      artSeq: null,
      artCharge: null,
      shadowFallReady: null,
      ninjutsuReady: null,
      sweepReady: null,
      lastSweepAtk: null,
      mistStance: { t: 0.1, dur: 0.7, lv: 1 },
      umbrella: null,
      statuses: createStatusState(),
    };
    const simTimers = new SimTimerScheduler();
    let height = 0;
    let vy = 0;
    let guardUpCalls = 0;
    const catches: Array<{ k: MoveKey }> = [];
    const says: string[] = [];
    const inflicted: Array<{ kind: string; amount: number }> = [];

    const ctrl = createPlayerDefenseController({
      P,
      getPlayer: () => me,
      simTimers,
      getHeight: () => height,
      getVy: () => vy,
      setVy: (v) => {
        vy = v;
      },
      getRoll: () => 0,
      getShake: () => 0,
      setShake: () => {},
      isSwimming: () => false,
      isDiving: () => false,
      hasSkill: () => false,
      hasRelic: () => false,
      say: (text) => says.push(text),
      sound: () => {},
      burst: () => {},
      spawnSlashWave: () => {},
      spawnLightningBolt: () => {},
      addPo: (target, n) => {
        (target as { po: number }).po += n;
      },
      broke: () => {},
      die: () => {},
      face2: () => {},
      isBlocked: () => false,
      guardUp: () => {
        guardUpCalls++;
      },
      closeUmbrella: () => {},
      hud: () => {},
      registerDeflectChain: () => 1,
      opening: () => {},
      catchLightning: (_f, a) => catches.push({ k: a.k }),
      triggerMistRaven: () => false,
      isBossPhaseTransitionActive: () => false,
      inflictPlayerStatus: (kind, amount) => inflicted.push({ kind, amount }),
      recordDrillEvent: () => {},
      observeCombatPattern: () => {},
    });

    const bossAI = createBossCombatState(TAKESHI_ID, 1);
    bossAI.activeComboId = 'takeshi_p1_cross_slash';
    const boss = makeFakeFoe({
      type: TAKESHI_ID,
      bossAI,
      y: { n: 'Takeshi', hp: 500, po: 100, atk: 20, spd: 4, rng: 2.5, sc: 1, pm: 1, boss: 1 },
    });
    const pt = new T.Vector3(0, 1, 1);
    const lightMove = makeMoveKey();
    const heavyMove = makeMoveKey({ heavy: true, dm: 28, po: 28 });
    const lightningMove = makeMoveKey({ peril: 4, dm: 30, po: 20 });

    // 1) mistStance counters non-perilous hit and calls onBossInterrupt(..., 'mist_stance') + clears simTimers.clearOwner(u)
    simTimers.schedule(() => {}, 1, boss.u);
    assert.equal(simTimers.pendingCount(), 1);
    ctrl.hitPlayer(boss, { k: lightMove }, pt);
    assert.equal(me.mistStance, null);
    assert.equal(simTimers.pendingCount(), 0);
    assert.equal(bossAI.activeComboId, null);
    assert.equal(me.a?.artId, 'mist_guard');
    assert.ok(says.some((s) => s.includes('وقفة الضباب')));

    // 2) Normal block leaks 0.25 burn (e.g. Homura ember slash)
    const homura = makeFakeFoe({
      type: HOMURA_ID,
      homuraBladeHeat: 1,
      y: { n: 'Homura', hp: 500, po: 100, atk: 20, spd: 4, rng: 2.5, sc: 1, pm: 1, boss: 1 },
    });
    me.hp = 100;
    me.po = 0;
    me.inv = 0;
    me.block = true;
    me.since = 9;
    me.win = 0;
    ctrl.hitPlayer(homura, { k: lightMove }, pt);
    assert.equal(inflicted.length, 1);
    assert.equal(inflicted[0].kind, 'burn');
    assert.equal(inflicted[0].amount > 0 && inflicted[0].amount < 30, true);

    // 3) Perfect deflect caps player posture at 99
    me.po = 98;
    me.inv = 0;
    me.since = 0.05;
    me.win = 0.2;
    ctrl.hitPlayer(boss, { k: lightMove }, pt);
    assert.equal(me.po, 99);

    // 4) Peril === 4 grounded hit inflicts custom lightning amount (65 for Hayate p3) and airborne catches it
    const hayate = makeFakeFoe({
      type: HAYATE_ID,
      phase: 3,
      y: { n: 'Hayate', hp: 500, po: 100, atk: 20, spd: 4, rng: 2.5, sc: 1, pm: 1, boss: 1 },
    });
    me.block = false;
    me.win = 0;
    me.inv = 0;
    me.po = 0;
    me.hp = 100;
    inflicted.length = 0;
    ctrl.hitPlayer(hayate, { k: lightningMove }, pt);
    assert.equal(inflicted[0].kind, 'lightning');
    assert.equal(inflicted[0].amount > 0, true);

    height = 1.2;
    me.inv = 0;
    ctrl.hitPlayer(hayate, { k: lightningMove }, pt);
    assert.equal(catches.length, 1);

    // 5) Normal hit pushing posture >= 100 breaks posture cleanly
    height = 0;
    me.hp = 100;
    me.inv = 0;
    me.po = 96;
    ctrl.hitPlayer(boss, { k: heavyMove }, pt);
    assert.equal(me.po, 55);
    assert.equal(guardUpCalls >= 1, true);
  });

  it('foeUpdateController handles dead sink, puppeteer expiry, distant patrol throttling, and active chase separation', () => {
    const P = new T.Group();
    P.position.set(0, 0, 0);
    const me: FoeUpdatePlayerState = {
      hp: 100,
      po: 0,
      stun: 0,
      dead: 0,
      blockTime: 0,
      buffD: 1,
      a: null,
      artSeq: null,
      artCharge: null,
      actAnim: null,
      sweepReady: null,
      lastSweepAtk: null,
    };
    const foes: FoeMesh[] = [];
    const bursts: number[] = [];
    const steps: Array<{ ang: number; distStep: number }> = [];
    let roll = -1;
    const simTimers = new SimTimerScheduler();

    const ctrl = createFoeUpdateController({
      P,
      getPlayer: () => me,
      getFoes: () => foes,
      getArenaSession: () => null,
      getAntiAirVictim: () => null,
      getSimTime: () => 5,
      simTimers,
      getHeight: () => 0,
      getRoll: () => roll,
      setRoll: (r) => {
        roll = r;
      },
      getRollDir: () => ({ rx: 0, rz: 1 }),
      getShake: () => 0,
      setShake: () => {},
      signs: makeSignMaterials(),
      sense: () => {},
      hitPlayer: () => {},
      dmg: () => {},
      addPo: () => {},
      broke: () => {},
      die: () => {},
      face2: () => {},
      opening: () => {},
      catchLightning: () => {},
      recordDrillEvent: () => {},
      setPhase: () => {},
      stepFoe: (f, ang, distStep) => {
        steps.push({ ang, distStep });
        f.position.x += Math.sin(ang) * distStep;
        f.position.z += Math.cos(ang) * distStep;
      },
      startAtk: (k) => ({ k, t: 0, prev: 0 }),
      sweep: () => {},
      busy: () => false,
      buildBossCtx: () => ({}) as BossDecisionContext,
      bossTac: () => undefined,
      hasShieldFor: () => false,
      hasSkill: () => false,
      isBlocked: () => false,
      floorAt: () => 0,
      lineCrossesSmoke: () => false,
      laterSim: (fn, delay, owner) => simTimers.schedule(fn, delay, owner),
      tickOboroTorches: () => {},
      showOboroTorchShadowCues: () => {},
      setKageBarrierVisual: () => {},
      clampPlayerToKageBarrier: () => {},
      spawnShinobuShadowClones: () => {},
      spawnFoeShot: () => {},
      spawnFoeWave: () => {},
      spawnEmberZone: () => {},
      spawnBoltStrike: () => {},
      spawnSlashWave: () => {},
      spawnLightningBolt: () => {},
      burst: () => bursts.push(1),
      sound: () => {},
      say: () => {},
    });

    // 1) Dead foe sinks toward homeY + 0.2 and hides aimLine
    const deadFoe = makeFakeFoe({ dead: true, homeY: 0 }, new T.Vector3(2, 2.0, 2));
    deadFoe.u.aimLine!.visible = true;
    ctrl.updateFoe(deadFoe, 0.5);
    assert.equal(deadFoe.position.y < 2.0, true);
    assert.equal(deadFoe.u.aimLine!.visible, false);

    // 2) Expired puppeteer ally cleanly kills ally and caps nearby searching enemy timer to 2.5s
    const seeker = makeFakeFoe({ st: 'search', seek: 5.0, lx: 3, lz: 3 }, new T.Vector3(3, 0, 3));
    const ally = makeFakeFoe({ ally: 0.05 }, new T.Vector3(3, 0, 3));
    foes.push(seeker, ally);
    ctrl.updateFoe(ally, 0.1);
    assert.equal(ally.u.dead, true);
    assert.equal(ally.u.sw.visible, false);
    assert.equal(ally.u.sign.visible, false);
    assert.equal(seeker.u.seek, 2.5);
    assert.equal(bursts.length, 1);

    // 3) Distant patrol (1600 < dSq <= 3844) throttles until accumulated dt >= 0.12
    const farPatrol = makeFakeFoe(
      {
        st: 'patrol',
        leg: 1,
        way: [45, 35] as [number, number],
      },
      new T.Vector3(35, 0, 35)
    );
    const stepsBeforeFar = steps.length;
    ctrl.updateFoe(farPatrol, 0.05);
    assert.equal(steps.length, stepsBeforeFar);
    ctrl.updateFoe(farPatrol, 0.08);
    assert.equal(steps.length, stepsBeforeFar + 1);

    // 4) Close-range active chase separates player P from foe when overlapping (< 0.85 * y.sc)
    const chaser = makeFakeFoe({ st: 'chase' }, new T.Vector3(0, 0, 0.4));
    ctrl.updateFoe(chaser, 0.016);
    assert.equal(P.position.distanceTo(chaser.position) >= 0.849, true);
  });
});
