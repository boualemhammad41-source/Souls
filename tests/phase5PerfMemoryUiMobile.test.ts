import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import { escapeHtml, disposeOwned } from '../src/game/core/engineHelpers';
import { createSpecialHazardsController } from '../src/game/combat/specialHazards';
import type { FoeMesh, MoveKey } from '../src/game/combat/combat';

const rootDir = path.resolve(import.meta.dirname, '..');
const readText = (rel: string) => fs.readFileSync(path.join(rootDir, rel), 'utf8');

describe('Phase 5: Performance, Memory, UI and Mobile Controls', () => {
  it('escapes HTML special characters safely via escapeHtml', () => {
    assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
    assert.equal(escapeHtml("O'Brien & Co."), 'O&#39;Brien &amp; Co.');
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml(undefined), '');
    assert.equal(escapeHtml(42), '42');

    for (const [rel, expectedSpec] of [
      ['src/game/ui/dojoUI.ts', '../core/engineHelpers'],
      ['src/game/ui/uiModals.ts', '../core/engineHelpers'],
      ['src/game/ui/upgradePanels.ts', '../core/engineHelpers'],
      ['src/game/engine.ts', './core/engineHelpers'],
    ] as const) {
      const src = readText(rel);
      const escapedSpec = expectedSpec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      assert.match(
        src,
        new RegExp(`import\\s+\\{[^}]*escapeHtml[^}]*\\}\\s+from\\s+'${escapedSpec}'`),
        `${rel} should import escapeHtml from ${expectedSpec}`
      );
    }
  });

  it('disposes owned geometries and materials cleanly without disposing shared materials across repeated projectile spawns', () => {
    const scene = new T.Scene();
    const sharedMat = new T.MeshStandardMaterial({ color: 0x888888 });
    let sharedDisposeCalls = 0;
    const origSharedDispose = sharedMat.dispose.bind(sharedMat);
    sharedMat.dispose = () => {
      sharedDisposeCalls++;
      origSharedDispose();
    };

    const player = new T.Group();
    player.position.set(0, 0, 0);

    const foeGroup = new T.Group() as unknown as FoeMesh;
    foeGroup.position.set(0, 0, 12);
    foeGroup.scale.set(1, 1, 1);
    foeGroup.u = {
      type: 'mboss_kasumi',
      dead: false,
      ally: 0,
    } as FoeMesh['u'];

    let dmgCalls = 0;
    const ctrl = createSpecialHazardsController({
      S: scene,
      P: player,
      foes: [foeGroup],
      M: () => sharedMat,
      me: { dead: 0, hp: 100, po: 0, stun: 0, block: false, since: 0, win: 0.3, buffD: 0, lightning: null },
      skyBoltMove: { w: 0.5, a: 0.2, r: 0.5, dm: 20, po: 20, rng: 5, peril: 4 } as unknown as MoveKey,
      hasSkill: () => false,
      getHeight: () => 0,
      getVy: () => 0,
      setVy: () => {},
      getRoll: () => -1,
      isSwimming: () => false,
      fwd: () => new T.Vector3(0, 0, 1),
      burst: () => {},
      spawnSlashWave: () => {},
      spawnLightningBolt: () => {},
      sound: () => {},
      say: () => {},
      dmg: () => {
        dmgCalls++;
      },
      addPlayerPo: () => {},
      inflictPlayerStatus: () => {},
      inflictFoeStatus: () => {},
      registerDeflectChain: () => 1,
      catchLightning: () => {},
      die: () => {},
    });

    // Repeated spawn & clear cycles simulating a long combat session
    for (let i = 0; i < 40; i++) {
      ctrl.spawnFoeShot('arrow', foeGroup, new T.Vector3(0, 1.2, 10), new T.Vector3(0, 0, -10), 12, 3);
      ctrl.spawnFoeShot('orb', foeGroup, new T.Vector3(0, 1.2, 10), new T.Vector3(0, 0, -8), 14, 3, 0, { visual: 'tessen' });
      ctrl.spawnFoeShot('cannon', foeGroup, new T.Vector3(0, 1.2, 10), new T.Vector3(0, 0, -9), 18, 3);
      ctrl.spawnVenomZone(2, 0, 2);
      ctrl.spawnEmberZone(-2, 0, 2);
      ctrl.spawnSmokeZone(0, 0, 4);
      ctrl.clearSpecialHazards();
    }

    assert.equal(ctrl.foeShots.length, 0);
    assert.equal(ctrl.venomZones.length, 0);
    assert.equal(ctrl.emberZones.length, 0);
    assert.equal(ctrl.smokeZones.length, 0);
    assert.equal(scene.children.length, 0, 'all spawned hazard objects must be removed from scene');
    assert.equal(sharedDisposeCalls, 0, 'shared material must NEVER be disposed when cleaning projectiles');

    // Verify owned material disposal directly
    const ownedMat = new T.MeshBasicMaterial({ color: 0xff0000 });
    ownedMat.userData.ownedMat = true;
    let ownedDisposed = 0;
    const origOwned = ownedMat.dispose.bind(ownedMat);
    ownedMat.dispose = () => {
      ownedDisposed++;
      origOwned();
    };
    const geo = new T.BoxGeometry(1, 1, 1);
    let geoDisposed = 0;
    const origGeo = geo.dispose.bind(geo);
    geo.dispose = () => {
      geoDisposed++;
      origGeo();
    };
    const mesh = new T.Mesh(geo, ownedMat);
    disposeOwned(mesh);
    assert.equal(ownedDisposed, 1);
    assert.equal(geoDisposed, 1);
    origSharedDispose();

    // Verify reflected projectile hits torso height (y = 1.15) on a scale=1 enemy
    ctrl.spawnFoeShot('orb', foeGroup, new T.Vector3(0, 1.15, 11.4), new T.Vector3(0, 0, 6), 15, 2.0);
    ctrl.foeShots[0].reflected = true;
    ctrl.updateSpecialFoes(0.05);
    assert.equal(dmgCalls, 1, 'reflected projectile at torso height must register hit against enemy');
    assert.equal(ctrl.foeShots.length, 0);
  });

  it('enforces touch release guard, pointer capture safety, wheel/hotkey guards, audio resume/suspend, and auto-FPS preservation in engine.ts', () => {
    const engine = readText('src/game/engine.ts');

    // Touch double-release guard (activePid === null must ignore stray/second release)
    assert.match(engine, /if \(activePid === null \|\| e\.pointerId !== activePid\) return;/);
    // Duplicate second finger on same button ignored while multi-touch across buttons stays independent
    assert.match(engine, /if \(activePid !== null && activePid !== e\.pointerId\) return;/);
    // cvs.setPointerCapture guarded by try/catch
    assert.match(engine, /try\s*\{\s*cvs\.setPointerCapture\(e\.pointerId\);\s*\}\s*catch/);
    // Mouse wheel guarded while paused/modal/title/panel & modal hotkeys blocked while dead
    const inputCtrl = readText('src/game/core/inputController.ts');
    assert.match(
      inputCtrl,
      /const onWheel = \(e: WheelEvent\) => \{\s*if \(\s*ctx\.isPaused\(\) \|\|\s*ctx\.isExternalPause\(\) \|\|\s*ctx\.isTitleMode\(\) \|\|\s*ctx\.hasAnyModalOpen\(\) \|\|\s*!isElHidden\('panel'\)\s*\)/,
    );
    assert.match(inputCtrl, /if \(!e\.repeat && !ctx\.isDead\(\)\) \{\s*if \(e\.code === 'KeyB'\)/);
    const frameLoop = readText('src/game/core/frameLoopController.ts');
    assert.match(engine, /inputCtrl\.attach\(\);/);
    assert.match(engine, /disposeInput:\s*\(\)\s*=>\s*inputCtrl\.dispose\(\)/);
    assert.match(frameLoop, /disposeInput\(\);/);
    // Audio hidden guard + node disconnect + resume + visibilitychange suspend/persist/pause
    const audioCtrl = readText('src/game/core/audioController.ts');
    assert.match(audioCtrl, /if \(!ac \|\| \(typeof document !== 'undefined' && document\.hidden\) \|\| volume <= 0\.005\) return;/);
    assert.match(audioCtrl, /o\.onended = \(\) => \{\s*o\.disconnect\(\);\s*g\.disconnect\(\);\s*\};/);
    assert.match(audioCtrl, /ac\.state === 'running'\) \{\s*ac\.suspend\(\)\.catch/);
    assert.match(audioCtrl, /ac\.state === 'suspended'\) \{\s*ac\.resume\(\)\.catch/);
    assert.match(engine, /audio\.suspend\(\);/);
    assert.match(engine, /audio\.unlock\(\);/);
    assert.match(engine, /disposeAudio:\s*\(\)\s*=>\s*audio\.dispose\(\)/);
    assert.match(frameLoop, /disposeAudio\(\);/);
    // Shadow map disposed on teardown
    assert.match(frameLoop, /pswBladeMat\?\.dispose\(\);\s*if \(moon\.shadow\.map\)/);
    assert.match(engine, /const dispose = frameLoop\.dispose;/);
    // applySettings preserves auto-FPS when quality is unchanged
    assert.match(engine, /const qualityChanged = next\.quality !== settings\.quality;/);
  });

  it('excludes dev-only docs in public/assets/aistudio from dist without deleting original files', () => {
    const viteCfg = readText('vite.config.ts');
    assert.match(viteCfg, /name:\s*'exclude-dev-docs-from-dist'/);
    assert.match(viteCfg, /dist\/assets\/aistudio/);
    // Verify original protocol docs remain intact on disk
    assert.ok(fs.existsSync(path.join(rootDir, 'public/assets/aistudio')), 'public/assets/aistudio source folder must remain intact');
    const docs = fs.readdirSync(path.join(rootDir, 'public/assets/aistudio'));
    assert.ok(docs.length >= 10, 'original protocol documents must not be deleted');
  });
});
