import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ATK,
  DEATH,
  FINAL,
  SPIN,
  RISE,
  DASH,
  AIR_SLASH,
  AIR_SLASH_2,
  AIR_SLASH_3,
  PLUNGE_ATK,
  COUNTER,
  COUNTER_MIKIRI,
  COUNTER_SWEEP,
  LIGHTNING_REV,
  P1,
  P2,
  YARI,
  NITO,
  TY,
  mix,
  poseAt,
  dirOf,
  mir,
  gap,
} from '../src/game/combat/combat.ts';
import { registerMiniBosses } from '../src/game/enemies/miniBosses.ts';
import { registerMainBosses } from '../src/game/enemies/mainBosses.ts';

describe('Core Combat Moves & Kinematics', () => {
  it('defines valid player attack combo and counter moves', () => {
    assert.ok(ATK.length >= 3);
    const specialMoves = [
      DEATH,
      FINAL,
      SPIN,
      RISE,
      DASH,
      AIR_SLASH,
      AIR_SLASH_2,
      AIR_SLASH_3,
      PLUNGE_ATK,
      COUNTER,
      COUNTER_MIKIRI,
      COUNTER_SWEEP,
      LIGHTNING_REV,
    ];
    for (const mv of [...ATK, ...specialMoves]) {
      assert.ok(mv.w > 0 && mv.a > 0 && mv.r >= 0, 'Move timings must be valid');
      assert.equal(mv.from.length, 5);
      assert.equal(mv.to.length, 5);
    }
    assert.equal(DEATH.kill, true);
    assert.equal(FINAL.kill, true);
  });

  it('interpolates poses, mirrors stances, computes direction vectors and blade gap distance', () => {
    const a = [0, 1, 0, 0, 0];
    const b = [1, 2, 1, 2, 1];
    assert.deepEqual(mix(a, b, 0.5), [0.5, 1.5, 0.5, 1, 0.5]);
    assert.deepEqual(mir([0.5, 1.2, 0.3, -0.8, 0.4]), [-0.5, 1.2, 0.3, 0.8, 0.4]);

    const mid = poseAt(ATK[0], ATK[0].w + ATK[0].a / 2);
    assert.equal(mid.length, 5);
    mid.forEach((v) => assert.ok(Number.isFinite(v)));

    const d = dirOf(mid);
    assert.ok(d.length() > 0.9 && d.length() < 1.1);

    const dist = gap(
      [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 2, 0)],
      [new THREE.Vector3(1, 0, 0), new THREE.Vector3(1, 2, 0)]
    );
    assert.ok(Math.abs(dist - 1) < 1e-4);
  });

  it('defines Shogun Kage phase movesets (P1 katana, P2 spear, YARI, NITO dual)', () => {
    for (const set of [P1, P2, YARI, NITO]) {
      assert.ok(set.length > 0);
      for (const combo of set) {
        assert.ok(combo.length > 0);
        for (const mv of combo) {
          assert.ok(mv.w > 0 && mv.a > 0);
          assert.ok(Number.isFinite(mv.dm) && Number.isFinite(mv.po));
        }
      }
    }
  });

  it('registers all regular enemies, mini-bosses, and main bosses with valid stats', () => {
    const registry = { ...TY };
    registerMiniBosses(registry);
    registerMainBosses(registry);

    const types = Object.entries(registry);
    assert.ok(types.length >= 35, `Expected >=35 total enemy types, got ${types.length}`);

    for (const [id, def] of types) {
      assert.ok(def.n.length > 0, `Enemy ${id} missing name`);
      assert.ok(def.hp > 0 && Number.isFinite(def.hp), `Enemy ${id} invalid HP`);
      assert.ok(def.pm > 0 && Number.isFinite(def.pm), `Enemy ${id} invalid posture multiplier`);
      assert.ok(def.spd >= 0 && Number.isFinite(def.spd), `Enemy ${id} invalid speed`);
      assert.ok(def.reach > 0 && Number.isFinite(def.reach), `Enemy ${id} invalid reach`);
      assert.ok(def.moves.length > 0, `Enemy ${id} has no moves`);
    }
  });
});
