import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import {
  COMBAT_ARTS,
  COMBAT_ART_MAP,
  ART_MOVES,
  artLevel,
  artMaxSlots,
  artUpgradeNeed,
  slotUpgradeNeed,
  spentArtPoints,
} from '../src/game/skills/combatArts.ts';
import {
  NINJUTSU_ARTS,
  NINJUTSU_MAP,
  BLOODSMOKE_RAD,
  BLOODSMOKE_DUR,
  PUPPETEER_DUR,
  BESTOWAL_DUR,
  hasNinjutsu,
  activeNinjutsu,
  unlockedNinjutsuList,
  nextUnlockedNinjutsu,
  spentNinjutsuPoints,
  isPointInSmokeZone,
  lineCrossesSmokeZone,
} from '../src/game/skills/ninjutsu.ts';

describe('Combat Arts System', () => {
  const REQUIRED_ARTS = [
    'ashina_cross',
    'one_mind',
    'dragon_flash',
    'sakura_dance',
    'nightjar_slash',
    'nightjar_reversal',
    'praying_strikes',
    'praying_exorcism',
    'spiral_cloud',
  ];

  it('includes all required Combat Arts with valid definitions and unique IDs', () => {
    const ids = COMBAT_ARTS.map((a) => a.id);
    assert.equal(new Set(ids).size, ids.length, 'Duplicate Combat Art IDs');
    for (const req of REQUIRED_ARTS) {
      assert.ok(COMBAT_ART_MAP[req as keyof typeof COMBAT_ART_MAP], `Missing Combat Art: ${req}`);
    }
    for (const art of COMBAT_ARTS) {
      assert.ok(art.name.length > 0);
      assert.ok(art.maxLv >= 1);
      assert.ok(art.cost >= 0);
    }
    assert.ok(Object.keys(ART_MOVES).length > 0);
  });

  it('calculates slot capacity, upgrade needs, and spent points accurately', () => {
    const sv = defaultSave();
    assert.equal(artLevel(sv, 'whirlwind'), 1);
    assert.equal(artMaxSlots(sv), 1);

    sv.artSlotTier = 1;
    assert.equal(artMaxSlots(sv), 2);
    sv.artSlotTier = 5;
    assert.equal(artMaxSlots(sv), 3);

    const need = artUpgradeNeed('ashina_cross', 0);
    assert.ok(need && Number.isFinite(need.sp) && Number.isFinite(need.sen));
    const slotNeed = slotUpgradeNeed(0);
    assert.ok(slotNeed && Number.isFinite(slotNeed.sp) && Number.isFinite(slotNeed.sen));

    sv.artsLv = { whirlwind: 1, ashina_cross: 2 };
    sv.artSlotTier = 1;
    assert.ok(spentArtPoints(sv) > 0);
  });
});

describe('Ninjutsu System', () => {
  it('defines Bloodsmoke, Puppeteer, and Bestowal arts with valid constants', () => {
    assert.equal(NINJUTSU_ARTS.length, 3);
    assert.ok(NINJUTSU_MAP.bloodsmoke);
    assert.ok(NINJUTSU_MAP.puppeteer);
    assert.ok(NINJUTSU_MAP.bestowal);
    assert.ok(BLOODSMOKE_RAD > 0 && BLOODSMOKE_DUR > 0);
    assert.ok(PUPPETEER_DUR > 0 && BESTOWAL_DUR > 0);
  });

  it('manages unlocked ninjutsu cycling and point accounting', () => {
    const sv = defaultSave();
    assert.equal(hasNinjutsu(sv, 'bloodsmoke'), false);
    assert.equal(activeNinjutsu(sv), null);
    assert.equal(nextUnlockedNinjutsu(sv), null);
    assert.equal(spentNinjutsuPoints(sv), 0);

    sv.ninjutsu = ['bloodsmoke', 'bestowal'];
    sv.ninjutsuCur = 'bloodsmoke';
    sv.free = ['ninjutsu:bloodsmoke'];
    assert.deepEqual(unlockedNinjutsuList(sv), ['bloodsmoke', 'bestowal']);
    assert.equal(activeNinjutsu(sv), 'bloodsmoke');
    assert.equal(nextUnlockedNinjutsu(sv), 'bestowal');
    assert.equal(spentNinjutsuPoints(sv), NINJUTSU_MAP.bestowal.unlockSp);
  });

  it('computes bloodsmoke stealth containment and line-of-sight blocking accurately', () => {
    const zones = [{ x: 10, y: 0, z: 10, rad: 8, life: 5, maxLife: 7.5 }];
    assert.equal(isPointInSmokeZone(12, 0.5, 11, zones), true);
    assert.equal(isPointInSmokeZone(30, 0, 30, zones), false);
    assert.equal(isPointInSmokeZone(10, 10, 10, zones), false);

    assert.equal(lineCrossesSmokeZone({ x: 0, y: 0, z: 10 }, { x: 20, y: 0, z: 10 }, zones), true);
    assert.equal(lineCrossesSmokeZone({ x: 0, y: 0, z: -10 }, { x: 20, y: 0, z: -10 }, zones), false);
  });
});
