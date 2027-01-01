import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MINI_BOSSES, MINI_BOSS_MAP, isMiniBoss } from '../src/game/enemies/miniBosses.ts';
import {
  MAIN_BOSSES,
  MAIN_BOSS_MAP,
  MAIN_BOSS_REQUIRED_SEALS,
  REGIONAL_SEAL_KEYS,
  countRegionalSeals,
  isMainBoss,
} from '../src/game/enemies/mainBosses.ts';
import { KAGETSURO_REGIONS } from '../src/game/world/worldRegions.ts';
import { LORE_ENTRIES, REGION_GOALS } from '../src/game/narrative/narrative.ts';

describe('Mini-Bosses (20 Encounters)', () => {
  it('defines 20 unique mini-bosses distributed across all 10 Kagetsuro regions', () => {
    assert.equal(MINI_BOSSES.length, 20);
    const ids = MINI_BOSSES.map((m) => m.id);
    assert.equal(new Set(ids).size, 20, 'Duplicate mini-boss IDs');

    const regionIds = new Set(KAGETSURO_REGIONS.map((r) => r.id));
    const loreIds = new Set(LORE_ENTRIES.map((l) => l.id));

    for (const mb of MINI_BOSSES) {
      assert.equal(isMiniBoss(mb.id), true);
      assert.equal(MINI_BOSS_MAP[mb.id], mb);
      assert.ok(regionIds.has(mb.regionId), `Mini-boss ${mb.id} unknown region ${mb.regionId}`);
      assert.ok(mb.name.length > 0 && mb.title.length > 0);
      assert.ok(mb.loreTitle.length > 0 && mb.loreText.length > 0);
      assert.ok(loreIds.has(`lore_${mb.id}`), `Mini-boss ${mb.id} missing lore entry`);
      assert.ok(Number.isFinite(mb.x) && Number.isFinite(mb.homeY) && Number.isFinite(mb.z));
      const goal = REGION_GOALS.find((g) => g.id === mb.regionId)!;
      assert.ok(goal.bosses.includes(mb.id), `Mini-boss ${mb.id} not registered in region goal ${mb.regionId}`);
    }
    assert.equal(isMiniBoss('unknown_enemy'), false);
  });
});

describe('Main Bosses (10 Regional Sovereigns & Seals)', () => {
  it('defines exactly 10 unique main bosses — one per Kagetsuro region', () => {
    assert.equal(MAIN_BOSSES.length, 10);
    const ids = MAIN_BOSSES.map((m) => m.id);
    assert.equal(new Set(ids).size, 10, 'Duplicate main boss IDs');

    const coveredRegions = new Set(MAIN_BOSSES.map((m) => m.regionId));
    assert.equal(coveredRegions.size, 10, 'Each Kagetsuro region must have exactly one main boss');

    const loreIds = new Set(LORE_ENTRIES.map((l) => l.id));
    for (const boss of MAIN_BOSSES) {
      assert.equal(isMainBoss(boss.id), true);
      assert.equal(MAIN_BOSS_MAP[boss.id], boss);
      assert.ok(boss.name.length > 0 && boss.title.length > 0);
      assert.ok(boss.sealId.length > 0 && boss.sealName.length > 0);
      assert.ok(loreIds.has(`lore_main_${boss.id}`), `Main boss ${boss.id} missing lore entry`);
      assert.ok(Number.isFinite(boss.x) && Number.isFinite(boss.homeY) && Number.isFinite(boss.z));
    }
    assert.equal(isMainBoss('sam'), false);
  });

  it('tracks regional seal progression accurately for the Tsukishiro barrier', () => {
    assert.equal(MAIN_BOSS_REQUIRED_SEALS, 3);
    assert.equal(REGIONAL_SEAL_KEYS.length, 9);
    assert.equal(countRegionalSeals([]), 0);
    assert.equal(countRegionalSeals(REGIONAL_SEAL_KEYS.slice(0, 3)), 3);
    // Deduplication check
    assert.equal(countRegionalSeals([REGIONAL_SEAL_KEYS[0], REGIONAL_SEAL_KEYS[0], 'other_key']), 1);
    assert.equal(countRegionalSeals(REGIONAL_SEAL_KEYS), 9);
  });
});
