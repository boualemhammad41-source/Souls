import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Phase 2 P2 Bug Fixes Verification', () => {
  const hazardsSrc = fs.readFileSync(path.resolve('src/game/specialHazards.ts'), 'utf8');
  const engineSrc = fs.readFileSync(path.resolve('src/game/engine.ts'), 'utf8');

  it('BUG-006: caught lightning expiry inflicts self-shock, damage, posture, and lightning status', () => {
    const idx = engineSrc.indexOf('if (me.lightning.t >= me.lightning.dur)');
    assert.ok(idx > 0);
    const block = engineSrc.slice(idx, idx + 1000);
    assert.ok(block.includes('me.hp -= 22 * lmRes'));
    assert.ok(block.includes("inflictPlayerStatus('lightning', 70 * lmRes)"));
    assert.ok(block.includes('if (me.hp <= 0) die();'));
    assert.ok(!engineSrc.includes('if (me.lightning.t >= me.lightning.dur) me.lightning = null;'));
  });

  it('BUG-007: FoeWave tracks attacker src and gates hits with hasWaveLOS', () => {
    assert.ok(hazardsSrc.includes('src: FoeMesh | null;'));
    assert.ok(hazardsSrc.includes('hasWaveLOS(wv.x, wv.z, wv.y, p.x, p.z, p.y)'));
    assert.ok(hazardsSrc.includes('onIncomingHit(wv.src, wv.kind'));
    assert.ok(hazardsSrc.includes("onIncomingHit(wv.src, 'terror'"));
    assert.ok(!hazardsSrc.includes('onIncomingHit(null, wv.kind'));
    assert.ok(!hazardsSrc.includes("onIncomingHit(null, 'terror'"));
    const callMatches = engineSrc.match(/spawnFoeWave\([^)]+\)/g) || [];
    assert.ok(callMatches.length >= 8, `Expected >= 8 spawnFoeWave calls, got ${callMatches.length}`);
    for (const c of callMatches) {
      assert.ok(c.endsWith(', f)'), `spawnFoeWave call missing attacker ref: ${c}`);
    }
  });

  it('BUG-008: cannon splash, venomZones, emberZones, boltStrikes, and foeWaves share isDodgeIFrame and jump avoidance', () => {
    assert.ok(hazardsSrc.includes('const isDodgeIFrame = (r: number) => r > 0.05 && r < 0.72;'));
    const usageCount = (hazardsSrc.match(/isDodgeIFrame\(roll\)/g) || []).length;
    assert.ok(usageCount >= 7, `Expected >= 7 isDodgeIFrame(roll) usages, got ${usageCount}`);
    assert.ok(!hazardsSrc.includes('roll > 0.08 && roll < 0.65'));
    assert.ok(!hazardsSrc.includes('roll > 0.08 && roll < 0.62'));
    assert.ok(!hazardsSrc.includes('roll > 0.05 && roll < 0.65'));
    // venomZones must require grounded (h < 0.45) and no dodge i-frames
    assert.ok(hazardsSrc.includes('!me.dead && h < 0.45 && !isDodgeIFrame(roll) && Math.hypot(p.x - z.x, p.z - z.z) < z.rad'));
  });

  it('BUG-009: Kurogane hides pistolMesh during wave-pistol cooldown and emits feedback when smoke blocks shot', () => {
    assert.ok(engineSrc.includes('const pistolWaveBlocked = (u.kuroganeWavePistolCd || 0) > 0;'));
    assert.ok(engineSrc.includes('!pistolWaveBlocked &&'));
    assert.ok(engineSrc.includes('else if (smokeBlocked && !waveBlocked)'));
  });

  it('BUG-010: Life-2 posture deathblow on 2-life bosses with phase3HpPct triggers Phase 3 instead of skipping it', () => {
    assert.ok(engineSrc.includes('if (u.lives === 1 && u.y.phase3HpPct && u.phase === 2 && !u.phase3Trig)'));
    assert.ok(engineSrc.includes('triggerMainBossPhase3(f);'));
  });
});
