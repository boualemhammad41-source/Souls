import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import {
  ITEMS_DATA,
  RARE_WORLD_RELICS,
  BAG,
  STOCK,
  MAT,
  NAMES,
  LOOT,
  TREE,
  createEconomyHelpers,
} from '../src/game/skills/economy.ts';
import {
  EMBLEM_UNIT_PRICE,
  EMBLEM_PACK_SIZE,
  EMBLEM_PACK_PRICE,
  EMBLEM_BANK_CAP,
  EMBLEM_REST_FLOOR,
  WORLD_EMBLEM_NODES,
  emblemRoom,
  canBuyEmblems,
  fillCarriedPlan,
  emblemDropForEnemy,
} from '../src/game/skills/emblems.ts';

describe('Economy, Loot & Skill Tree', () => {
  it('defines world items, relics, bag items, merchant stocks, and prosthetic upgrade materials', () => {
    assert.ok(ITEMS_DATA.length >= 10);
    assert.ok(Object.keys(RARE_WORLD_RELICS).length > 0);
    assert.equal(MAT.length, 11);
    assert.equal(NAMES.length, 11);

    for (const [shopId, items] of Object.entries(STOCK)) {
      assert.ok(items.length > 0, `Shop ${shopId} is empty`);
      for (const itemId of items) {
        assert.ok(BAG[itemId], `Shop ${shopId} references unknown item ${itemId}`);
      }
    }

    assert.ok(LOOT.boss && LOOT.boss.keyItem === 'seal_tsukishiro');
    assert.ok(LOOT.oni && LOOT.oni.keyItem === 'seal_mizunari');
    assert.ok(Object.keys(TREE).length > 0);
  });

  it('tracks inventory gains, purchases, and economy helpers accurately', () => {
    const sv = defaultSave();
    const eco = createEconomyHelpers(sv);
    assert.equal(eco.qty('rice'), 0);
    eco.gain('rice', 3);
    assert.equal(eco.qty('rice'), 3);
    eco.gain('rice', -2);
    assert.equal(eco.qty('rice'), 1);
  });
});

describe('Spirit Emblems System', () => {
  it('enforces emblem prices, room capacity, fill plans, and enemy drops', () => {
    assert.equal(EMBLEM_PACK_PRICE, EMBLEM_UNIT_PRICE * EMBLEM_PACK_SIZE);
    assert.ok(EMBLEM_BANK_CAP >= 50);
    assert.ok(EMBLEM_REST_FLOOR > 0);
    assert.ok(WORLD_EMBLEM_NODES.length >= 10);

    const room = emblemRoom(10, 15, 90);
    assert.equal(room.carryRoom, 5);
    assert.equal(room.bankRoom, EMBLEM_BANK_CAP - 90);
    assert.equal(room.totalRoom, 5 + (EMBLEM_BANK_CAP - 90));

    assert.equal(canBuyEmblems(100, 10, 15, 0, EMBLEM_PACK_PRICE), true);
    assert.equal(canBuyEmblems(5, 10, 15, 0, EMBLEM_PACK_PRICE), false);
    assert.equal(canBuyEmblems(500, 15, 15, EMBLEM_BANK_CAP, EMBLEM_PACK_PRICE), false);

    const plan = fillCarriedPlan(10, 15, 35);
    assert.equal(plan.needed, 5);
    assert.equal(plan.qty, 3);
    assert.equal(plan.buyCost, 30);
    assert.equal(plan.canBuy, true);

    assert.equal(emblemDropForEnemy('dummy'), 0);
    assert.ok(emblemDropForEnemy('boss', { isBoss: true, isFirst: true }) >= 8);
    assert.ok(emblemDropForEnemy('sam', { killCount: 2 }) >= 1);
  });
});
