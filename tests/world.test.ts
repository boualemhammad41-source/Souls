import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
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
  buildKagetsuroRegions,
} from '../src/game/world/worldRegions.ts';
import {
  IDOL_DEFS,
  GRAPPLE_POINTS,
  SHORTCUT_DEFS,
  SECRET_QUEST_SPOTS,
  REGION_EXPLORATION,
} from '../src/game/world/exploration.ts';
import { MAIN_BOSSES } from '../src/game/enemies/mainBosses.ts';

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
    const startHit = regionAt(0, 435);
    assert.equal(startHit.id, 'aokiba_hamlet');
    const palaceHit = regionAt(0, -810);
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

  it('gives every boss arena grapple pillar a standable unblocked top and clears grap_kokuen_pillar_e from its column', () => {
    const circles: [number, number, number][] = [];
    const rects: [number, number, number, number][] = [];
    const plats: [number, number, number, number, number][] = [];
    const ceilings: [number, number, number, number, number, number][] = [];
    const dummyMesh = () => {
      const m = new THREE.Object3D();
      (m as unknown as { material: THREE.Material }).material = new THREE.MeshBasicMaterial();
      return m as unknown as THREE.Mesh;
    };
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    buildKagetsuroRegions({
      S: new THREE.Scene(),
      M: () => new THREE.MeshStandardMaterial(),
      ML: () => new THREE.MeshLambertMaterial(),
      BG: new THREE.BoxGeometry(),
      add: (p) => {
        const m = dummyMesh();
        p.add(m);
        return m;
      },
      box: (p) => {
        const m = dummyMesh();
        p.add(m);
        return m;
      },
      cyl: (p) => {
        const m = dummyMesh();
        p.add(m);
        return m;
      },
      roof: () => {},
      rnd,
      circles,
      rects,
      plats,
      ceilings,
      climbs: [],
      litLanterns: [],
      textures: {
        groundMap: new THREE.Texture() as unknown as THREE.CanvasTexture,
        stoneMap: new THREE.Texture() as unknown as THREE.CanvasTexture,
        woodMap: new THREE.Texture() as unknown as THREE.CanvasTexture,
      },
    });

    const floorAt = (x: number, z: number, y: number) => {
      let baseH = groundY(x, z);
      for (const b of plats) {
        if (x > b[0] && x < b[1] && z > b[2] && z < b[3] && b[4] <= y + 0.35) baseH = Math.max(baseH, b[4]);
      }
      for (const c of ceilings) {
        if (x > c[0] && x < c[1] && z > c[2] && z < c[3] && c[5] <= y + 0.35) baseH = Math.max(baseH, c[5]);
      }
      return baseH;
    };
    const rectTop = (b: [number, number, number, number]) => {
      let capY = 10;
      for (const c of ceilings) {
        if (b[0] >= c[0] - 0.05 && b[1] <= c[1] + 0.05 && b[2] >= c[2] - 0.05 && b[3] <= c[3] + 0.05) {
          capY = Math.min(capY, c[5]);
        }
      }
      return capY;
    };
    const isBlocked = (x: number, z: number, r: number, y: number) => {
      for (const b of plats) {
        if (b[4] > y + 0.35 && x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return true;
      }
      for (const c of ceilings) {
        if (y >= c[4] - 1.35 && y < c[5] - 0.35 && x > c[0] - r && x < c[1] + r && z > c[2] - r && z < c[3] + r) return true;
      }
      if (y < 10) {
        for (const c of circles) {
          if ((x - c[0]) ** 2 + (z - c[1]) ** 2 < (r + c[2]) ** 2) return true;
        }
        for (const b of rects) {
          if (y < rectTop(b) - 0.35 && x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return true;
        }
      }
      return false;
    };

    for (const mb of MAIN_BOSSES) {
      for (const gp of mb.grappleSpots) {
        const fy = floorAt(gp.x, gp.z, gp.y);
        assert.ok(Math.abs(fy - gp.y) <= 0.1, `${gp.id} should land on pillar top (${gp.y}), got ${fy}`);
        assert.equal(isBlocked(gp.x, gp.z, 0.35, fy), false, `${gp.id} should not trap player on pillar top`);
        assert.equal(isBlocked(gp.x, gp.z, 0.35, mb.homeY), true, `${gp.id} pillar should still block at ground level`);
      }
    }

    const kokuenPillar = GRAPPLE_POINTS.find((gp) => gp.id === 'grap_kokuen_pillar_e')!;
    assert.ok(kokuenPillar);
    assert.equal(isBlocked(kokuenPillar.x, kokuenPillar.z, 0.35, kokuenPillar.y), false);
    assert.equal(isBlocked(kokuenPillar.x, kokuenPillar.z, 0.35, groundY(kokuenPillar.x, kokuenPillar.z)), false);

    // Every grapple point across all buildings, roofs, towers, pagodas, and arenas must be unblocked with escape routes
    for (const gp of GRAPPLE_POINTS) {
      const fy = floorAt(gp.x, gp.z, gp.y);
      assert.equal(isBlocked(gp.x, gp.z, 0.35, gp.y), false, `${gp.id} should not land inside solid geometry at y=${gp.y}`);
      assert.equal(isBlocked(gp.x, gp.z, 0.35, fy), false, `${gp.id} should not trap player on landing floor y=${fy}`);
      const freeDirs = [
        [0.5, 0],
        [-0.5, 0],
        [0, 0.5],
        [0, -0.5],
      ].filter(([dx, dz]) => !isBlocked(gp.x + dx, gp.z + dz, 0.35, fy)).length;
      assert.ok(freeDirs >= 2, `${gp.id} should have >=2 unblocked escape directions, got ${freeDirs}`);
    }

    // Enterable house walls still block at ground level (y=0) while remaining unblocked on their roof (y=3.4)
    assert.equal(isBlocked(-48, 399.9, 0.35, 0), true, 'Enterable farmhouse back wall should block at ground level');
    assert.equal(isBlocked(-48, 400, 0.35, 3.4), false, 'Enterable farmhouse roof grapple spot must be unblocked');
  });
});
