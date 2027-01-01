import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { MINI_BOSSES } from '../src/game/enemies/miniBosses';
import { QUESTS } from '../src/game/narrative/narrative';

const root = path.resolve(process.cwd());
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

test('BUG-011: world.ts uses spatial hash grids for plats/ceilings/tallPlats/largeCircles and disposes cached resources cleanly', () => {
  const worldSrc = read('src/game/world/world.ts');
  assert.ok(worldSrc.includes('const platGrid = new Map'), 'platGrid should exist');
  assert.ok(worldSrc.includes('const ceilGrid = new Map'), 'ceilGrid should exist');
  assert.ok(worldSrc.includes('const tallPlatGrid = new Map'), 'tallPlatGrid should exist');
  assert.ok(worldSrc.includes('const largeCircleGrid = new Map'), 'largeCircleGrid should exist');
  assert.ok(worldSrc.includes('Object.values(mats).forEach((mt) => mt.dispose())'), 'mats should be disposed in disposeWorld');
  assert.ok(worldSrc.includes('Object.values(lmats).forEach((mt) => mt.dispose())'), 'lmats should be disposed in disposeWorld');
  assert.ok(worldSrc.includes('BG.dispose()'), 'BG should be disposed in disposeWorld');
  assert.ok(worldSrc.includes('if (worldDisposed) return;'), 'disposeWorld should be idempotent');

  const engineSrc = read('src/game/engine.ts');
  const frameLoopSrc = read('src/game/core/frameLoopController.ts');
  assert.ok(engineSrc.includes('createFrameLoopController({'), 'engine.ts should wire createFrameLoopController');
  assert.ok(frameLoopSrc.includes('const texs = new Set<T.Texture>()'), 'frameLoopController dispose should deduplicate textures');
  for (const slot of ['normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'bumpMap', 'alphaMap']) {
    assert.ok(frameLoopSrc.includes(`std.${slot}`), `frameLoopController dispose should collect std.${slot}`);
  }
});

test('BUG-012: mb_kagaribi_pyro is renamed from كايين to كاجيرا while preserving مشعل الرماد', () => {
  const pyro = MINI_BOSSES.find((b) => b.id === 'mb_kagaribi_pyro');
  assert.ok(pyro, 'mb_kagaribi_pyro should exist');
  assert.ok(pyro.name.includes('كاجيرا'), 'pyro name should use كاجيرا');
  assert.ok(pyro.name.includes('مشعل الرماد'), 'pyro name should keep مشعل الرماد');
  assert.ok(!pyro.name.includes('كايين'), 'pyro name should no longer collide with كايين');
  assert.ok(pyro.tactics.phase2Msg?.includes('كاجيرا'), 'phase2Msg should use كاجيرا');
  assert.ok(pyro.tactics.phase2Msg?.includes('مشعل الرماد'), 'phase2Msg should keep مشعل الرماد');
  assert.ok(!pyro.enemy.n.includes('كايين'), 'enemy.n should no longer collide with كايين');
  assert.ok(!pyro.loreText.includes('كايين'), 'loreText should no longer reference كايين');

  const sabimaru = QUESTS.tool_sabimaru;
  assert.ok(sabimaru, 'tool_sabimaru quest should exist');
  assert.ok(sabimaru.summary.includes('كاجيرا'), 'quest summary should reference كاجيرا');
  assert.ok(!sabimaru.summary.includes('كايين'), 'quest summary should not reference كايين');
});

test('BUG-013: Hayate zero-damage wind_wave Fan Gust has its own perfect-deflect message', () => {
  const hazardSrc = read('src/game/combat/specialHazards.ts');
  assert.ok(
    hazardSrc.includes("s.kind === 'wind_wave' && s.dmg === 0") &&
      hazardSrc.includes('صددت هبّة المروحة بصدّ مثالي!'),
    'Fan Gust perfect deflect should display the Fan Gust message'
  );
});

test('BUG-014: normal block leaks partial burn and poison status as well as terror and lightning', () => {
  const engineSrc = read('src/game/engine.ts');
  const defenseSrc = read('src/game/combat/playerDefenseController.ts');
  assert.ok(engineSrc.includes('createPlayerDefenseController({'), 'engine.ts should wire createPlayerDefenseController');
  assert.ok(
    defenseSrc.includes("const leakScale = atkStatus.kind === 'terror' || atkStatus.kind === 'lightning' ? 0.45 : 0.25;"),
    'normal block should apply leakScale for all atkStatus kinds'
  );
  assert.ok(
    defenseSrc.includes('inflictPlayerStatus(atkStatus.kind, atkStatus.amount * leakScale);'),
    'normal block should inflict scaled status'
  );
});

test('BUG-016: App.tsx clears fullscreen resync timeout on unmount and removes duplicate branch', () => {
  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('resyncTimerRef'), 'App.tsx should track resyncTimerRef');
  assert.ok(
    appSrc.includes('if (resyncTimerRef.current) clearTimeout(resyncTimerRef.current);'),
    'App.tsx should clear resyncTimerRef on unmount and re-schedule'
  );
  assert.ok(
    !appSrc.includes("if (gameRef.current && screen === 'title') {\n        setPendingStartAfterMount('intro');"),
    'duplicate if/else branch in handleNewGameClick should be removed'
  );
});

test('BUG-017: visual pulses and hazard animations use simulation clocks instead of wall-clock performance.now()', () => {
  const hazardSrc = read('src/game/combat/specialHazards.ts');
  assert.ok(!hazardSrc.includes('performance.now()'), 'specialHazards.ts should not use performance.now() for pulses');
  assert.ok(hazardSrc.includes('hazardClock += dt;'), 'specialHazards.ts should advance hazardClock with dt');

  const engineSrc = read('src/game/engine.ts');
  const foeUpdateSrc = read('src/game/enemies/foeUpdateController.ts');
  const explorationSrc = read('src/game/world/explorationController.ts');
  const tickSrc = read('src/game/core/tickController.ts');
  assert.ok(engineSrc.includes('let simTime = 0;'), 'engine.ts should declare simTime');
  assert.ok(engineSrc.includes('simTime += dt;'), 'engine.ts should advance simTime by dt');
  assert.ok(explorationSrc.includes('const tNow = simTime;'), 'water/geyser simulation should use simTime');
  assert.ok(engineSrc.includes('Math.sin(simTime * 14)'), 'Oboro torch pulse should use simTime');
  assert.ok(tickSrc.includes('Math.sin(simTime * 18)'), 'bestowal aura pulse should use simTime');
  assert.ok(foeUpdateSrc.includes('Math.sin(simTime * 25)'), 'vent/sign pulse should use simTime');
  assert.ok(foeUpdateSrc.includes('Math.sin(simTime * 30)'), 'anti-air sign pulse should use simTime');
});

test('package.json classifies build and type tools as devDependencies', () => {
  const pkg = JSON.parse(read('package.json')) as {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  };
  for (const name of ['@tailwindcss/vite', '@types/three', '@vitejs/plugin-react', 'vite']) {
    assert.ok(!(name in pkg.dependencies), `${name} should not be in dependencies`);
    assert.ok(name in pkg.devDependencies, `${name} should be in devDependencies`);
  }
});
