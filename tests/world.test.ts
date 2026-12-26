import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DOJO_ARENA,
  KAGETSURO_REGIONS,
  PATHS,
  BUSH,
  WATER_ZONES,
  UW_HAZARDS,
  REGION_ATMOSPHERE,
  regionAt,
  waterAt,
  groundY,
  terrainColorAt,
} from '../src/game/worldRegions.ts';
import {
  IDOL_DEFS,
  GRAPPLE_POINTS,
  SHORTCUT_DEFS,
  SECRET_QUEST_SPOTS,
  REGION_EXPLORATION,
} from '../src/game/exploration.ts';

const EXPECTED_REGION_IDS = [
  'aokiba_hamlet',
  'mizunari_wilds',
  'tetsumori_citadel',
  'kasumi_shrine',
  'namikage_shore',
  'takehara_basin',
  'kagaribi_district',
  'yukitsume_peaks',
  'kokuen_depths',
  'tsukishiro_dominion',
];

describe('World & Kagetsuro Regions', () => {
  it('defines all 10 unique Kagetsuro regions with valid bounds', () => {
    assert.equal(KAGETSURO_REGIONS.length, 10);
    const ids = KAGETSURO_REGIONS.map((r) => r.id);
    assert.equal(new Set(ids).size, 10);
    for (const expectedId of EXPECTED_REGION_IDS) {
      assert.ok(ids.includes(expectedId), `Missing region: ${expectedId}`);
    }
    for (const reg of KAGETSURO_REGIONS) {
      assert.ok(reg.n.length > 0, `Region ${reg.id} must have a name`);
      assert.ok(reg.d.length > 0, `Region ${reg.id} must have a description`);
      assert.ok(Number.isFinite(reg.x0) && Number.isFinite(reg.x1));
      assert.ok(Number.isFinite(reg.z0) && Number.isFinite(reg.z1));
      assert.ok(reg.x1 > reg.x0, `Region ${reg.id} x1 must exceed x0`);
      assert.ok(reg.z1 > reg.z0, `Region ${reg.id} z1 must exceed z0`);
    }
  });

  it('resolves regionAt() accurately inside every region center and fallback', () => {
    for (const reg of KAGETSURO_REGIONS) {
      const cx = (reg.x0 + reg.x1) / 2;
      const cz = (reg.z0 + reg.z1) / 2;
      const hit = regionAt(cx, cz);
      assert.ok(hit && hit.id, `Expected region at center of ${reg.id}`);
    }
    const startHit = regionAt(0, 145);
    assert.equal(startHit.id, 'aokiba_hamlet');
    const palaceHit = regionAt(0, -270);
    assert.equal(palaceHit.id, 'tsukishiro_dominion');
  });

  it('computes finite groundY() and terrainColorAt() across all regions and Dojo arena', () => {
    for (const reg of KAGETSURO_REGIONS) {
      const cx = (reg.x0 + reg.x1) / 2;
      const cz = (reg.z0 + reg.z1) / 2;
      const y = groundY(cx, cz);
      assert.ok(Number.isFinite(y), `groundY NaN/Inf in ${reg.id}`);
      const [r, g, b] = terrainColorAt(cx, cz, y);
      for (const ch of [r, g, b]) {
        assert.ok(Number.isFinite(ch) && ch >= 0 && ch <= 1.2, `Invalid terrain color in ${reg.id}: ${ch}`);
      }
    }
    const dojoY = groundY(DOJO_ARENA.x, DOJO_ARENA.z);
    assert.ok(Number.isFinite(dojoY));
    assert.ok(DOJO_ARENA.r > 5);
  });

  it('defines valid water zones, underwater hazards, paths, bushes, and atmosphere presets', () => {
    assert.ok(WATER_ZONES.length > 0);
    for (const wz of WATER_ZONES) {
      assert.ok(Number.isFinite(wz.y));
      assert.ok(Number.isFinite(wz.depth) && wz.depth > 0, `Water zone ${wz.id} depth must be > 0`);
      assert.ok(waterAt(wz.x, wz.z), `waterAt should detect center of ${wz.id}`);
    }
    assert.equal(waterAt(DOJO_ARENA.x, DOJO_ARENA.z), null);

    assert.ok(UW_HAZARDS.length > 0);
    for (const hz of UW_HAZARDS) {
      assert.ok(Number.isFinite(hz.x) && Number.isFinite(hz.z));
      assert.ok(hz.r > 0);
    }
    assert.ok(PATHS.length > 0);
    assert.ok(BUSH.length > 0);
    for (const reg of KAGETSURO_REGIONS) {
      assert.ok(REGION_ATMOSPHERE[reg.id], `Missing atmosphere preset for ${reg.id}`);
    }
  });
});

describe('Exploration: Idols, Grapples, Shortcuts & Secret Spots', () => {
  it('defines 14 Sculptor Idols with valid regions and finite coordinates', () => {
    assert.equal(IDOL_DEFS.length, 14);
    const regionIds = new Set(KAGETSURO_REGIONS.map((r) => r.id));
    for (const idol of IDOL_DEFS) {
      assert.ok(idol.name.length > 0);
      assert.ok(regionIds.has(idol.regionId), `Unknown idol region: ${idol.regionId}`);
      assert.ok(Number.isFinite(idol.x) && Number.isFinite(idol.y) && Number.isFinite(idol.z));
    }
  });

  it('defines grapple points, shortcuts, secret spots, and exploration specs for every region', () => {
    const regionIds = new Set(KAGETSURO_REGIONS.map((r) => r.id));
    assert.ok(GRAPPLE_POINTS.length >= 20, `Expected >=20 grapple points, got ${GRAPPLE_POINTS.length}`);
    for (const gp of GRAPPLE_POINTS) {
      assert.ok(Number.isFinite(gp.x) && Number.isFinite(gp.y) && Number.isFinite(gp.z));
      if (gp.regionId) assert.ok(regionIds.has(gp.regionId), `Bad grapple region: ${gp.regionId}`);
    }

    assert.ok(SHORTCUT_DEFS.length > 0);
    const shortcutIds = new Set<string>();
    for (const sc of SHORTCUT_DEFS) {
      assert.ok(!shortcutIds.has(sc.id), `Duplicate shortcut id: ${sc.id}`);
      shortcutIds.add(sc.id);
    }

    assert.ok(SECRET_QUEST_SPOTS.length > 0);
    for (const sp of SECRET_QUEST_SPOTS) {
      assert.ok(regionIds.has(sp.regionId), `Bad secret spot region: ${sp.regionId}`);
      assert.ok(sp.npcLine.length > 0);
    }

    for (const reg of KAGETSURO_REGIONS) {
      assert.ok(REGION_EXPLORATION[reg.id], `Missing exploration spec for ${reg.id}`);
    }
  });
});
