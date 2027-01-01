import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { createAudioController } from '../src/game/core/audioController';
import { createVfxController } from '../src/game/core/vfxController';
import {
  cloneStatuses,
  createArenaController,
  type ArenaFoeLike,
  type ArenaSession,
  type StorySnapshot,
} from '../src/game/combat/arenaController';
import { createStatusState } from '../src/game/combat/statusEffects';
import { TRAINING_DRILLS } from '../src/game/combat/training';

test('audioController safely handles unlock, play, volume, suspend, and idempotent dispose', () => {
  const audio = createAudioController(0.5);
  assert.doesNotThrow(() => audio.play(440, 0.1));
  assert.doesNotThrow(() => audio.suspend());
  assert.doesNotThrow(() => audio.setVolume(0));
  assert.doesNotThrow(() => audio.play(880, 0.1));
  assert.doesNotThrow(() => audio.unlock());
  assert.doesNotThrow(() => audio.dispose());
  assert.doesNotThrow(() => audio.dispose());
});

test('vfxController creates, updates, hides, and disposes sparks, slash ring, and lightning bolt', () => {
  const scene = new T.Scene();
  const vfx = createVfxController({ scene, getPlayerYaw: () => 0.4 });
  assert.equal(scene.children.length, 4);

  const [spk, boltLine, boltLight, slashRing] = scene.children as [
    T.Points,
    T.Line,
    T.PointLight,
    T.Mesh,
  ];
  assert.equal(spk.visible, false);
  assert.equal(boltLine.visible, false);
  assert.equal(slashRing.visible, false);

  vfx.emitParticles(new T.Vector3(1, 2, 3), 0xff4400, 6);
  vfx.spawnSlashWave(new T.Vector3(0, 0, 0), 3.0, 0x00ffff, 1.0);
  vfx.spawnLightningBolt(new T.Vector3(0, 6, 0), new T.Vector3(0, 0, 0), 0x88eeff);

  assert.equal(spk.visible, true);
  assert.equal(boltLine.visible, true);
  assert.equal(boltLight.intensity, 4.5);
  assert.equal(slashRing.visible, true);

  vfx.update(0.1);
  assert.ok(slashRing.scale.x > 0.35);
  assert.ok(boltLight.intensity < 4.5 && boltLight.intensity > 0);

  vfx.update(0.5);
  assert.equal(spk.visible, false);
  assert.equal(boltLine.visible, false);
  assert.equal(boltLight.intensity, 0);
  assert.equal(slashRing.visible, false);

  vfx.dispose();
  assert.equal(scene.children.length, 0);
});

test('cloneStatuses deep-copies every status bucket cleanly', () => {
  const src = createStatusState();
  src.burn.buildup = 42;
  src.burn.active = 2.5;
  const copy = cloneStatuses(src);
  copy.burn.buildup = 0;
  copy.burn.active = 0;
  assert.equal(src.burn.buildup, 42);
  assert.equal(src.burn.active, 2.5);
});

test('arenaController runs enter -> recordDrillEvent -> completeDrill -> exit snapshot restore cleanly', () => {
  const makeEl = () => ({ hidden: true, textContent: '', querySelectorAll: () => [] }) as unknown as HTMLElement;
  const els = new Map<string, HTMLElement>();
  const $ = (id: string) => {
    if (!els.has(id)) els.set(id, makeEl());
    return els.get(id)!;
  };

  interface MockFoe extends ArenaFoeLike {
    u: ArenaFoeLike['u'];
  }

  const scene = new T.Scene();
  const player = new T.Object3D();
  const foes: MockFoe[] = [];
  let session: ArenaSession<MockFoe> | null = null;
  let target: MockFoe | null = null;
  let restored: StorySnapshot | null = null;
  let rewardCount = 0;
  let panelTitle = '';
  let clearedOwner = false;

  const baseSnap: StorySnapshot = {
    x: 10,
    y: 2,
    z: -5,
    rotY: 0.3,
    yaw: 0.1,
    pitch: 0.2,
    hp: 80,
    po: 12,
    spirit: 9,
    emblemBank: 10,
    buffA: 0,
    buffD: 0,
    inv: 0,
    statuses: createStatusState(),
  };

  const sv: { emblemBank: number; training?: unknown } = { emblemBank: 10 };
  const ctrl = createArenaController<MockFoe>({
    arenaX: 0,
    arenaZ: 0,
    arenaR: 12,
    scene,
    player,
    foes,
    sv,
    $,
    getSession: () => session,
    setSession: (s) => { session = s; },
    getTarget: () => target,
    lock: (f) => { target = f; },
    clearOwnerTimers: () => { clearedOwner = true; },
    clearSpecialHazards: () => {},
    clearArtWaves: () => {},
    spawnFoe: (_type, x, z) => {
      const m = new T.Object3D() as MockFoe;
      m.position.set(x, 0, z);
      m.u = { st: 'idle', alert: 0, cd: 0, hp: 100, dead: false, y: { hp: 100 } };
      scene.add(m);
      return m;
    },
    grantRewardBundle: () => { rewardCount++; },
    persist: () => {},
    sound: () => {},
    say: () => {},
    panel: (t) => { panelTitle = t; },
    closeAllPanels: () => {},
    setPaused: () => {},
    hud: () => {},
    openDojo: () => {},
    captureSnapshot: () => baseSnap,
    resetPlayerForArena: () => {},
    restoreSnapshot: (snap) => { restored = snap; },
    clampPlayerBoundary: () => {},
    maintainTrainingPlayer: () => {},
  });

  const drill = TRAINING_DRILLS.find((d) => d.id === 'parry_basics')!;
  ctrl.enterArena('training', { drill });
  assert.ok(session);
  assert.equal(foes.length, 1);
  assert.equal(target, foes[0]);
  assert.equal($('dojoBar').hidden, false);

  for (let i = 0; i < drill.goal; i++) {
    ctrl.recordDrillEvent('parry');
  }
  assert.equal(rewardCount, 1);
  assert.ok(panelTitle.includes(drill.name));
  assert.equal((session as ArenaSession<MockFoe>).ended, true);

  ctrl.exitArena(false);
  assert.equal(session, null);
  assert.equal(foes.length, 0);
  assert.equal(clearedOwner, true);
  assert.equal(target, null);
  assert.deepEqual(restored, baseSnap);
  assert.equal($('dojoBar').hidden, true);
});
