import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  STATUS_ORDER,
  STATUS_META,
  createStatusState,
  resetStatusState,
  ENEMY_RESIST,
  getEnemyResist,
  applyStatusBuildup,
  cureStatus,
  getEnemyAttackStatus,
  getEnemyAuraNote,
} from '../src/game/combat/statusEffects.ts';

describe('Status Effects System', () => {
  it('defines burn, poison, terror, and lightning metadata with valid cure items', () => {
    assert.deepEqual(STATUS_ORDER, ['burn', 'poison', 'terror', 'lightning']);
    for (const kind of STATUS_ORDER) {
      const m = STATUS_META[kind];
      assert.ok(m.name && m.kanji && m.cureItem && m.cureName);
      assert.ok(m.activeDur > 0 && m.decayRate > 0);
    }
  });

  it('triggers affliction at 100 buildup, supports cures with resistance buff, and resets cleanly', () => {
    const st = createStatusState();
    const first = applyStatusBuildup(st, 'burn', 60, 1);
    assert.equal(first.triggered, false);
    assert.equal(st.burn.buildup, 60);

    const second = applyStatusBuildup(st, 'burn', 50, 1);
    assert.equal(second.triggered, true);
    assert.ok(st.burn.active > 0);

    cureStatus(st, 'burn', 20);
    assert.equal(st.burn.buildup, 0);
    assert.equal(st.burn.active, 0);
    assert.equal(st.burn.resistBuff, 20);

    // Buffed buildup must be reduced (0.42x multiplier)
    const reduced = applyStatusBuildup(st, 'burn', 50, 1);
    assert.equal(reduced.triggered, false);
    assert.ok(st.burn.buildup < 50, `Expected reduced buildup < 50, got ${st.burn.buildup}`);

    resetStatusState(st, true);
    assert.equal(st.burn.resistBuff, 20);
    resetStatusState(st, false);
    assert.equal(st.burn.resistBuff, 0);
  });

  it('returns valid resistance profiles and attack status info for enemies and bosses', () => {
    assert.ok(Object.keys(ENEMY_RESIST).length > 0);
    for (const type of ['sam', 'oni', 'boss', 'mnk', 'unknown_type']) {
      for (const kind of STATUS_ORDER) {
        const res = getEnemyResist(type, kind);
        assert.ok(Number.isFinite(res) && res >= 0);
      }
      const note = getEnemyAuraNote(type);
      assert.equal(typeof note, 'string');
    }
    const bossStatus = getEnemyAttackStatus('boss', 0, 1);
    assert.ok(bossStatus === null || STATUS_ORDER.includes(bossStatus.kind));
  });
});
