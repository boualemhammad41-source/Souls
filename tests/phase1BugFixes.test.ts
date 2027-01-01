import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BOSS_AI_PROFILES,
  createBossCombatState,
  evaluateBossDefense,
  type BossDefenseEvalContext,
} from '../src/game/enemies/bosses/bossCombatAI';

function makeRng(seq: number[]) {
  let i = 0;
  return () => seq[i++ % seq.length];
}

function makeDefenseCtx(overrides: Partial<BossDefenseEvalContext> = {}): BossDefenseEvalContext {
  return {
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
    enemyPoRatio: 0.25,
    distance: 2.2,
    ...overrides,
  };
}

describe('Phase 1 P1 Bug Fixes Verification', () => {
  it('BUG-002: never triggers counterComboId or reposition when boss blocks during recovery', () => {
    for (const id of Object.keys(BOSS_AI_PROFILES)) {
      const prof = BOSS_AI_PROFILES[id];
      const st = createBossCombatState(id, 1);
      const res = evaluateBossDefense(
        prof,
        st,
        makeDefenseCtx({ inRecovery: true }),
        makeRng([0.0, 0.0, 0.0, 0.0])
      );
      if (res.result !== 'none') {
        assert.equal(res.result, 'normal_block', `${id} must never perfect-deflect in recovery`);
        assert.equal(res.counterComboId, null, `${id} must never counter-combo during recovery`);
        assert.equal(res.reposition, false, `${id} must never reposition after recovery block`);
      }
    }
  });

  it('BUG-001: specialHazards and engine route elevated ground checks through getFloorY/floorAt', () => {
    const hazardsSrc = fs.readFileSync(path.resolve('src/game/combat/specialHazards.ts'), 'utf8');
    const engineSrc = fs.readFileSync(path.resolve('src/game/engine.ts'), 'utf8');
    assert.ok(hazardsSrc.includes('getFloorY?: (x: number, z: number, refY?: number) => number;'));
    assert.ok(hazardsSrc.includes('const surfaceY ='));
    assert.ok(!hazardsSrc.includes("s.kind === 'cannon' && s.m.position.y <= groundY("));
    assert.ok(!hazardsSrc.includes("s.kind === 'flask' && s.m.position.y <= groundY("));
    assert.ok(engineSrc.includes('getFloorY: (x, z, refY) => floorAt(x, z, refY ?? P.position.y)'));
    assert.ok(!engineSrc.includes('spawnBoltStrike(aimFoe, tx, groundY(tx, tz)'));
    assert.ok(!engineSrc.includes('spawnBoltStrike(f, P.position.x, groundY(P.position.x, P.position.z)'));
  });

  it('BUG-003 & BUG-004: mistStance and Loaded Umbrella block rules enforce perilous, terror, and posture-break limits', () => {
    const engineSrc = fs.readFileSync(path.resolve('src/game/engine.ts'), 'utf8');
    const defenseSrc = fs.readFileSync(path.resolve('src/game/combat/playerDefenseController.ts'), 'utf8');
    assert.ok(engineSrc.includes('createPlayerDefenseController({'));
    assert.ok(defenseSrc.includes('if (me.mistStance && !k.oboroGrab && !k.peril)'));
    assert.ok(defenseSrc.includes('if (me.umbrella && !k.oboroGrab && (!k.peril || k.peril === 4)'));
    assert.ok(defenseSrc.includes("if (kind === 'peril1' || kind === 'peril3') {"));
    assert.ok(defenseSrc.includes("if (kind === 'terror' && !isLilac) {"));
    assert.ok(defenseSrc.includes("if (kind === 'orb' && !isLilac) {"));
    const umbStart = defenseSrc.indexOf('const handleUmbrellaBlock');
    const umbEnd = defenseSrc.indexOf('function hitPlayer(', umbStart);
    assert.ok(umbStart > 0 && umbEnd > umbStart);
    const umbBody = defenseSrc.slice(umbStart, umbEnd);
    assert.ok(!umbBody.includes('me.po = Math.min(me.po, 99);'));
    assert.ok(umbBody.includes('closeUmbrella(false);'));
  });

  it('BUG-005: boss special interrupts, Homura overheat, and Lightning Reversal call onBossInterrupt and clear timers', () => {
    const engineSrc = fs.readFileSync(path.resolve('src/game/engine.ts'), 'utf8');
    const defenseSrc = fs.readFileSync(path.resolve('src/game/combat/playerDefenseController.ts'), 'utf8');
    const foeUpdateSrc = fs.readFileSync(path.resolve('src/game/enemies/foeUpdateController.ts'), 'utf8');
    const combinedSrc = `${engineSrc}\n${defenseSrc}\n${foeUpdateSrc}`;
    assert.ok(engineSrc.includes("onBossInterrupt(u.bossAI, 'lightning_reversal');"));
    assert.ok(defenseSrc.includes("onBossInterrupt(u.bossAI, 'mist_stance');"));
    assert.ok(defenseSrc.includes("onBossInterrupt(u.bossAI, 'homura_overheat');"));
    assert.ok(foeUpdateSrc.includes("onBossInterrupt(u.bossAI, 'homura_overheat');"));
    assert.ok(engineSrc.includes("onBossInterrupt(u.bossAI, 'iron_fortress_break');"));
    assert.ok(engineSrc.includes("onBossInterrupt(u.bossAI, 'special_interrupt');"));
    assert.ok(!combinedSrc.includes('if (u.bossAI) u.bossAI.activeComboId = null;'));
  });
});
