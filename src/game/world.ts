import * as T from 'three';
import { STORY_ITEMS, CHESTS } from './narrative';
import { WORLD_EMBLEM_NODES } from './emblems';
import { IDOL_DEFS, GRAPPLE_POINTS, SECRET_QUEST_SPOTS } from './exploration';
import {
  KAGETSURO_REGIONS,
  RegionDef,
  DOJO_ARENA,
  PATHS,
  BUSH,
  WaterZone,
  WATER_ZONES,
  UnderwaterHazard,
  UW_HAZARDS,
  ClimbZone,
  REGION_ATMOSPHERE,
  waterAt,
  groundY,
  terrainColorAt,
  regionAt,
  createWorldTextures,
  buildKagetsuroRegions,
} from './worldRegions';
import type { AokibaRegion } from './aokibaRegion';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const DOWN = V(0, -1, 0);
export const ease = (x: number) => x * x * (3 - 2 * x);
export const clamp = T.MathUtils.clamp;
export const turn = (a: number, b: number, k: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

export type { RegionDef, WaterZone, UnderwaterHazard, ClimbZone };
export { DOJO_ARENA, PATHS, BUSH, WATER_ZONES, waterAt, groundY, regionAt };

export const REG: RegionDef[] = KAGETSURO_REGIONS;
export const SHR: { x: number; y: number; z: number }[] = IDOL_DEFS.map(({ x, y, z }) => ({ x, y, z }));

export function createWorld(mountEl: HTMLElement) {
  const isSoftwareGl = (() => {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  })();

  const R = new T.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
  R.shadowMap.enabled = !isSoftwareGl;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.domElement.style.display = 'block';
  mountEl.prepend(R.domElement);

  const S = new T.Scene();
  const proceduralGroup = new T.Group();
  proceduralGroup.name = 'procedural_world_root';
  S.add(proceduralGroup);

  const fog = new T.FogExp2(0x1b2736, 0.011);
  S.fog = fog;
  S.background = new T.Color(0x1b2736);
  const C = new T.PerspectiveCamera(60, 1, 0.1, 420);

  const hemi = new T.HemisphereLight(0x8eaad0, 0x242015, 0.8);
  S.add(hemi);
  const moon = new T.DirectionalLight(0xaec6ee, 1.05);
  moon.castShadow = !isSoftwareGl;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.bias = -0.001;
  Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 105 });
  S.add(moon, moon.target);

  const disc = new T.Mesh(
    new T.SphereGeometry(7, 20, 16),
    new T.MeshBasicMaterial({ color: 0xe8ecf5, fog: false })
  );
  S.add(disc);

  const mats: Record<string, T.MeshStandardMaterial> = {};
  const M = (c: number, e = 0) =>
    mats[c + '_' + e] ||
    (mats[c + '_' + e] = new T.MeshStandardMaterial({
      color: c,
      emissive: e,
      roughness: 0.88,
      flatShading: true,
    }));
  const lmats: Record<string, T.MeshLambertMaterial> = {};
  const ML = (c: number, e = 0) =>
    lmats[c + '_' + e] ||
    (lmats[c + '_' + e] = new T.MeshLambertMaterial({
      color: c,
      emissive: e,
      flatShading: true,
    }));
  const BG = new T.BoxGeometry(1, 1, 1);

  const add = (p: T.Object3D, g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, sh = true) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = sh;
    p.add(o);
    return o;
  };
  const box = (p: T.Object3D, w: number, h: number, d: number, c: number, x: number, y: number, z: number, e = 0) => {
    const o = add(p, BG, M(c, e), x, y, z);
    o.scale.set(w, h, d);
    return o;
  };
  const cyl = (p: T.Object3D, a: number, b: number, h: number, c: number, x: number, y: number, z: number, n = 8) =>
    add(p, new T.CylinderGeometry(a, b, h, n), M(c), x, y, z);
  const grp = (x: number, z: number, r = 0) => {
    const g = new T.Group();
    g.position.set(x, groundY(x, z), z);
    g.rotation.y = r;
    proceduralGroup.add(g);
    return g;
  };

  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const circles: [number, number, number][] = [];
  const rects: [number, number, number, number][] = [];
  const plats: [number, number, number, number, number][] = [];
  const ceilings: [number, number, number, number, number, number][] = [];
  const climbs: ClimbZone[] = [];

  let activeAokiba: AokibaRegion | null = null;

  const floorAt = (x: number, z: number, y: number) => {
    if (activeAokiba) return activeAokiba.collider.floorAt(x, z, y);
    if ((x - DOJO_ARENA.x) ** 2 + (z - DOJO_ARENA.z) ** 2 <= (DOJO_ARENA.r + 6) ** 2) return 0;
    let baseH = groundY(x, z);
    for (const b of plats) {
      if (x > b[0] && x < b[1] && z > b[2] && z < b[3] && b[4] <= y + 0.35) {
        baseH = Math.max(baseH, b[4]);
      }
    }
    for (const c of ceilings) {
      if (x > c[0] && x < c[1] && z > c[2] && z < c[3] && c[5] <= y + 0.35) {
        baseH = Math.max(baseH, c[5]);
      }
    }
    return baseH;
  };

  const groundYAt = (x: number, z: number, refY?: number) => {
    if (activeAokiba) return activeAokiba.collider.groundY(x, z, refY);
    return groundY(x, z);
  };

  const waterAtAt = (x: number, z: number): WaterZone | null => {
    if (activeAokiba) return null;
    return waterAt(x, z);
  };

  const textures = createWorldTextures(rnd);

  // Unified Single-Draw-Call Vertex-Colored Biome Terrain covering X:-215..185, Z:-305..185
  const gGeo = new T.PlaneGeometry(400, 490, 140, 172);
  gGeo.rotateX(-Math.PI / 2);
  gGeo.translate(-15, 0, -60);
  const gPos = gGeo.attributes.position as T.BufferAttribute;
  const colors = new Float32Array(gPos.count * 3);
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i);
    const gz = gPos.getZ(i);
    const gy = groundY(gx, gz);
    gPos.setY(i, gy);
    const [cr, cg, cb] = terrainColorAt(gx, gz, gy);
    colors[i * 3] = cr;
    colors[i * 3 + 1] = cg;
    colors[i * 3 + 2] = cb;
  }
  gGeo.setAttribute('color', new T.BufferAttribute(colors, 3));
  gGeo.computeVertexNormals();
  const ground = add(
    proceduralGroup,
    gGeo,
    new T.MeshStandardMaterial({ map: textures.groundMap, vertexColors: true, roughness: 0.96 }),
    0,
    0,
    0,
    false
  );
  ground.receiveShadow = true;

  // Water Surfaces across rivers, waterfalls, ocean bay & imperial lakes
  const waterMat = new T.MeshStandardMaterial({
    color: 0x1e6c8a,
    emissive: 0x072434,
    roughness: 0.16,
    metalness: 0.3,
    transparent: true,
    opacity: 0.64,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const waterMeshes: { mesh: T.Mesh; wz: WaterZone }[] = [];
  for (const wz of WATER_ZONES) {
    const wg = wz.id === 'namikage_sea' ? new T.PlaneGeometry(wz.rx * 2, wz.rz * 2) : new T.CircleGeometry(1, 28);
    if (wz.id === 'namikage_sea') {
      wg.rotateX(-Math.PI / 2);
    } else {
      wg.rotateX(-Math.PI / 2);
      wg.scale(wz.rx, 1, wz.rz);
    }
    const wm = new T.Mesh(wg, waterMat);
    wm.position.set(wz.x, wz.y - 0.04, wz.z);
    wm.renderOrder = 2;
    proceduralGroup.add(wm);
    waterMeshes.push({ mesh: wm, wz });
  }

  // Seabed glowing flora & underwater rock pillars
  for (const wz of WATER_ZONES) {
    const nProps = wz.id === 'namikage_sea' ? 18 : 8;
    for (let i = 0; i < nProps; i++) {
      const a = (i / nProps) * Math.PI * 2;
      const rad = 0.35 + rnd() * 0.45;
      const px = wz.x + Math.cos(a) * wz.rx * rad;
      const pz = wz.z + Math.sin(a) * wz.rz * rad;
      const py = groundY(px, pz);
      if (py < wz.y - 1.2) {
        if (i % 2 === 0) {
          box(proceduralGroup, 0.25, 1.2 + rnd() * 1.0, 0.25, 0x1f5c4a, px, py + 0.55, pz, 0x082a22).rotation.z = (rnd() - 0.5) * 0.25;
        } else {
          add(proceduralGroup, new T.DodecahedronGeometry(0.45 + rnd() * 0.4), M(0x273842, 0x061520), px, py + 0.2, pz, false);
        }
      }
    }
  }

  // Underwater Hazard Visuals (Thermal Geysers & Venomous Sea Spines)
  const hazardMeshes: { def: UnderwaterHazard; g: T.Group; core: T.Mesh }[] = UW_HAZARDS.map((hz) => {
    const g = new T.Group();
    g.position.set(hz.x, groundY(hz.x, hz.z), hz.z);
    proceduralGroup.add(g);
    let core: T.Mesh;
    if (hz.kind === 'geyser') {
      cyl(g, 0.45, 0.85, 0.55, 0x2a2e33, 0, 0.25, 0, 9);
      core = add(g, new T.CylinderGeometry(0.28, 0.35, 0.65, 10), M(0xff6a28, 0xc03210), 0, 0.32, 0, false);
    } else {
      core = add(g, new T.OctahedronGeometry(0.45), M(0x8838a8, 0x4e1468), 0, 0.35, 0, false);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sp = add(g, new T.ConeGeometry(0.11, 0.95, 5), M(0xb44ad8, 0x52166c), Math.cos(a) * 0.32, 0.45, Math.sin(a) * 0.32, false);
        sp.rotation.z = -Math.cos(a) * 0.55;
        sp.rotation.x = Math.sin(a) * 0.55;
      }
    }
    return { def: hz, g, core };
  });

  // Main Roads & Paths (batch instanced stones for performance)
  const pathList: number[][] = [];
  for (const [x1, z1, x2, z2] of PATHS) {
    const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 1.4));
    for (let i = 0; i <= n; i++) {
      for (let j = -1; j < 2; j++) {
        const px = x1 + ((x2 - x1) * i) / n + j * 1.15 * (z1 === z2 ? 0 : 1) + rnd() * 0.2;
        const pz = z1 + ((z2 - z1) * i) / n + j * 1.15 * (z1 === z2 ? 1 : 0);
        const py = groundY(px, pz);
        if (py < -3.3 && px < -140) continue; // skip ocean floor
        pathList.push([px, py + 0.04, pz, 0.9 + rnd() * 0.4, 0.08, rnd() * 0.4]);
      }
    }
  }
  const roadMesh = new T.InstancedMesh(BG, M(0x4a4d4c), pathList.length);
  const rd = new T.Object3D();
  pathList.forEach(([x, y, z, sx, sy, r], idx) => {
    rd.position.set(x, y, z);
    rd.scale.set(sx, sy, sx);
    rd.rotation.set(0, r, 0);
    rd.updateMatrix();
    roadMesh.setMatrixAt(idx, rd.matrix);
  });
  roadMesh.receiveShadow = true;
  roadMesh.frustumCulled = false;
  proceduralGroup.add(roadMesh);

  const roof = (p: T.Object3D, w: number, d: number, h: number, y: number, c = 0x161b22) => {
    const o = cyl(p, 0.28, 1, h, c, 0, y + h / 2, 0, 4);
    o.geometry = new T.CylinderGeometry(0.28, 1, h, 4);
    o.geometry.rotateY(Math.PI / 4);
    o.scale.set(w * 0.75, 1, d * 0.75);
    box(p, w * 1.08, 0.14, d * 1.08, 0x0e1116, 0, y, 0);
    box(p, w * 0.34, 0.2, 0.3, 0x0e1116, 0, y + h, 0);
  };

  const litLanterns: { x: number; y: number; z: number; color: number; intensity: number; dist: number; decay: number }[] = [];

  // Build all 10 Kingdom Regions
  const regBuilt = buildKagetsuroRegions({
    S: proceduralGroup as unknown as T.Scene,
    M,
    ML,
    BG,
    add,
    box,
    cyl,
    roof,
    rnd,
    circles,
    rects,
    plats,
    ceilings,
    climbs,
    litLanterns,
    textures,
  });

  // 2-Light Dynamic Pool tracking nearest lanterns
  const lightPool = [
    new T.PointLight(0xff8a30, 0, 14, 2),
    new T.PointLight(0xff8a30, 0, 14, 2),
  ];
  lightPool.forEach((pl) => S.add(pl));
  let lastLightPx = 1e9;
  let lastLightPz = 1e9;
  const updateLights = (px: number, pz: number) => {
    if (activeAokiba) {
      lightPool[0].intensity = 0;
      lightPool[1].intensity = 0;
      return;
    }
    if ((px - lastLightPx) ** 2 + (pz - lastLightPz) ** 2 < 2.25) return;
    lastLightPx = px;
    lastLightPz = pz;
    let best1 = -1;
    let best2 = -1;
    let d1 = 1e9;
    let d2 = 1e9;
    for (let idx = 0; idx < litLanterns.length; idx++) {
      const l = litLanterns[idx];
      const dd = (l.x - px) ** 2 + (l.z - pz) ** 2;
      if (dd < d1) {
        d2 = d1;
        best2 = best1;
        d1 = dd;
        best1 = idx;
      } else if (dd < d2) {
        d2 = dd;
        best2 = idx;
      }
    }
    const chosen = [best1, best2];
    for (let k = 0; k < 2; k++) {
      const idx = chosen[k];
      const pl = lightPool[k];
      if (idx >= 0) {
        const src = litLanterns[idx];
        const maxDistSq = (src.dist + 18) ** 2;
        if ((src.x - px) ** 2 + (src.z - pz) ** 2 <= maxDistSq) {
          pl.position.set(src.x, src.y, src.z);
          if (pl.color.getHex() !== src.color) pl.color.setHex(src.color);
          pl.intensity = src.intensity;
          pl.distance = src.dist;
          pl.decay = src.decay;
          continue;
        }
      }
      pl.intensity = 0;
    }
  };
  updateLights(5, 148);

  // Shrines (14 Sculptor's Idols)
  SHR.forEach(({ x, y, z }) => {
    const g = grp(x, z);
    g.position.y = y;
    cyl(g, 0.5, 0.65, 0.5, 0x55585a, 0, 0.25, 0);
    roof(g, 1.3, 1.3, 0.5, 1.6, 0x55585a);
    for (const i of [-0.45, 0.45]) box(g, 0.1, 1.2, 0.1, 0x55585a, i, 1, 0);
    add(g, new T.OctahedronGeometry(0.25), M(0x66bbff, 0x3388dd), 0, 1.05, 0, false);
  });

  // World Secret Pickups (beads, seeds & hidden rare relics - synced with economy.ts ITEMS_DATA)
  const ITEMS = ([
    ['b', 112, 3.2, 62],
    ['b', 132, 3.0, -52],
    ['b', -28, 0, 26],
    ['g', -72, 0, -40],
    ['g', 136, 7.0, -142],
    ['b', -82, -6.0, -138],
    ['g', 78, 0, 74],
    ['b', -46, 1.6, -242],
    ['b', -98, 0, 26],
    ['g', -42, -3.0, -158],
    ['r', 152, 7.0, -168],
    ['r', -182, -3.4, 48],
  ] as const).map(([kind, x, y, z], i) => {
    const col = kind === 'b' ? 0xffc040 : kind === 'g' ? 0x66dd66 : 0xc682ff;
    const em = kind === 'b' ? 0xaa7010 : kind === 'g' ? 0x228822 : 0x6e24c8;
    const m = add(
      proceduralGroup,
      new T.OctahedronGeometry(kind === 'r' ? 0.36 : 0.3),
      M(col, em),
      x,
      y + 0.8,
      z,
      false
    );
    return { k: kind, x, y, z, m, i };
  });

  // 3D Hidden Treasure Chests
  const CHEST_PICKUPS = CHESTS.map((c) => {
    const g = grp(c.x, c.z);
    g.position.y = c.y;
    box(g, 1.15, 0.52, 0.78, 0x4b2914, 0, 0.26, 0);
    box(g, 1.2, 0.08, 0.82, 0xa8884a, 0, 0.48, 0);
    const lid = new T.Group();
    lid.position.set(0, 0.52, -0.39);
    g.add(lid);
    box(lid, 1.18, 0.24, 0.78, 0x5c3318, 0, 0.12, 0.39);
    box(lid, 0.24, 0.26, 0.82, 0xc9a45a, 0, 0.13, 0.39, 0x553d10);
    const orb = add(g, new T.OctahedronGeometry(0.16), M(c.y < -1 ? 0x6af0ff : 0xffd25a, c.y < -1 ? 0x1680b8 : 0xb87818), 0, 1.08, 0, false);
    circles.push([c.x, c.z, 0.6]);
    return { def: c, g, lid, orb };
  });

  // 3D Story Item pickups
  const STORY_PICKUPS = STORY_ITEMS.filter((it) => it.worldPickup).map((it) => {
    const g = grp(it.x, it.z);
    g.position.y = it.y + 0.75;
    box(g, 0.36, 0.08, 0.26, 0xf0d79a, 0, 0, 0, 0x8a6420).rotation.z = 0.2;
    const ring = add(g, new T.TorusGeometry(0.34, 0.03, 6, 18), M(it.y < -1 ? 0x66e8ff : 0xe0a03c, it.y < -1 ? 0x1a78a8 : 0xa86418), 0, 0, 0, false);
    ring.rotation.x = Math.PI / 2;
    return { item: it, g };
  });

  // 3D World Spirit Emblem wisps
  const EMBLEM_PICKUPS = WORLD_EMBLEM_NODES.map((node) => {
    const g = grp(node.x, node.z);
    g.position.y = node.y + 0.85;
    const core = add(g, new T.OctahedronGeometry(0.22), M(0x88f2ff, 0x249ec4), 0, 0.1, 0, false);
    const halo = add(g, new T.TorusGeometry(0.32, 0.025, 6, 16), M(0xc8fbff, 0x3eb4d6), 0, 0.1, 0, false);
    halo.rotation.x = Math.PI / 2;
    return { def: node, g, core, halo };
  });

  // 3D NPC Quest Secret Spot markers
  const QUEST_SPOT_MARKERS = SECRET_QUEST_SPOTS.map((sp) => {
    const g = grp(sp.x, sp.z);
    g.position.y = sp.y;
    cyl(g, 0.34, 0.44, 0.45, 0x3b3d42, 0, 0.22, 0, 6);
    const orb = add(
      g,
      new T.OctahedronGeometry(0.24),
      M(sp.requiresMibu ? 0x52e0ff : 0xf4a8c8, sp.requiresMibu ? 0x1680b8 : 0xa03868),
      0,
      0.78,
      0,
      false
    );
    const ring = add(
      g,
      new T.TorusGeometry(0.42, 0.03, 6, 18),
      M(sp.requiresMibu ? 0x7ff0ff : 0xffd2e2, sp.requiresMibu ? 0x2088b8 : 0xa84870),
      0,
      0.78,
      0,
      false
    );
    ring.rotation.x = Math.PI / 2;
    return { def: sp, g, orb, ring };
  });

  // Grapple Anchors across all 10 regions
  const GRAP = GRAPPLE_POINTS.map((gpDef) => {
    const m = add(proceduralGroup, new T.TorusGeometry(0.35, 0.07, 6, 16), M(0x7fe0c0, 0x2a9a78), gpDef.x, gpDef.y + 2, gpDef.z, false);
    return { ...gpDef, m };
  });

  const rope = new T.Line(
    new T.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 1, 0)]),
    new T.LineBasicMaterial({ color: 0xd9d3c4 })
  );
  rope.visible = false;
  rope.frustumCulled = false;
  S.add(rope);

  // Falling sakura leaves
  const lp = new Float32Array(900);
  for (let i = 0; i < 900; i += 3) {
    lp[i] = rnd() * 40 - 20;
    lp[i + 1] = rnd() * 10;
    lp[i + 2] = rnd() * 40 - 20;
  }
  const lg = new T.BufferGeometry();
  lg.setAttribute('position', new T.BufferAttribute(lp, 3));
  const leaves = new T.Points(lg, new T.PointsMaterial({ color: 0xd58a9a, size: 0.09 }));
  leaves.frustumCulled = false;
  S.add(leaves);

  // Spatial hash grid for O(1) collision & LOS lookups across Kagetsuro
  const GRID_CELL = 12;
  const circleGrid = new Map<number, [number, number, number][]>();
  const rectGrid = new Map<number, [number, number, number, number][]>();
  const largeCircles: [number, number, number][] = [];
  const tallPlats: [number, number, number, number, number][] = [];
  let indexedCircles = -1;
  let indexedRects = -1;
  let indexedPlats = -1;

  const cellKey = (cx: number, cz: number) => ((cx + 512) << 10) ^ (cz + 512);
  const ensureSpatialIndex = () => {
    if (circles.length !== indexedCircles) {
      indexedCircles = circles.length;
      circleGrid.clear();
      largeCircles.length = 0;
      for (const c of circles) {
        if (c[2] > 1.2) largeCircles.push(c);
        const minCx = Math.floor((c[0] - c[2] - 1) / GRID_CELL);
        const maxCx = Math.floor((c[0] + c[2] + 1) / GRID_CELL);
        const minCz = Math.floor((c[1] - c[2] - 1) / GRID_CELL);
        const maxCz = Math.floor((c[1] + c[2] + 1) / GRID_CELL);
        for (let cx = minCx; cx <= maxCx; cx++) {
          for (let cz = minCz; cz <= maxCz; cz++) {
            const key = cellKey(cx, cz);
            let bucket = circleGrid.get(key);
            if (!bucket) {
              bucket = [];
              circleGrid.set(key, bucket);
            }
            bucket.push(c);
          }
        }
      }
    }
    if (rects.length !== indexedRects) {
      indexedRects = rects.length;
      rectGrid.clear();
      for (const b of rects) {
        const minCx = Math.floor((b[0] - 1) / GRID_CELL);
        const maxCx = Math.floor((b[1] + 1) / GRID_CELL);
        const minCz = Math.floor((b[2] - 1) / GRID_CELL);
        const maxCz = Math.floor((b[3] + 1) / GRID_CELL);
        for (let cx = minCx; cx <= maxCx; cx++) {
          for (let cz = minCz; cz <= maxCz; cz++) {
            const key = cellKey(cx, cz);
            let bucket = rectGrid.get(key);
            if (!bucket) {
              bucket = [];
              rectGrid.set(key, bucket);
            }
            bucket.push(b);
          }
        }
      }
    }
    if (plats.length !== indexedPlats) {
      indexedPlats = plats.length;
      tallPlats.length = 0;
      for (const pl of plats) {
        if (pl[4] > 1.5) tallPlats.push(pl);
      }
    }
  };

  const blocked = (x: number, z: number, r: number, y = 0) => {
    if (activeAokiba) return activeAokiba.collider.blocked(x, z, r, y);
    if ((x - DOJO_ARENA.x) ** 2 + (z - DOJO_ARENA.z) ** 2 <= (DOJO_ARENA.r + 11) ** 2) return false;
    // Kingdom Kagetsuro Outer World Bounds
    if (x < -204 || x > 174 || z > 174 || z < -294) return true;
    // Trim corners where no region exists
    if (x < -125 && z > 155) return true;
    if (x < -125 && z < -45 && z > -195) return true;
    if (x < -135 && z <= -195) return true;
    if (x > 55 && z > 105) return true;
    if (x > 155 && z < -195) return true;

    for (let i = 0; i < plats.length; i++) {
      const b = plats[i];
      if (b[4] > y + 0.35 && x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return true;
    }
    for (let i = 0; i < ceilings.length; i++) {
      const c = ceilings[i];
      if (y >= c[4] - 1.35 && y < c[5] - 0.35 && x > c[0] - r && x < c[1] + r && z > c[2] - r && z < c[3] + r) return true;
    }
    ensureSpatialIndex();
    const cx = Math.floor(x / GRID_CELL);
    const cz = Math.floor(z / GRID_CELL);
    const key = cellKey(cx, cz);
    if (y < 10) {
      const cb = circleGrid.get(key);
      if (cb) {
        for (let i = 0; i < cb.length; i++) {
          const c = cb[i];
          if ((x - c[0]) ** 2 + (z - c[1]) ** 2 < (r + c[2]) ** 2) return true;
        }
      }
      const rb = rectGrid.get(key);
      if (rb) {
        for (let i = 0; i < rb.length; i++) {
          const b = rb[i];
          if (x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return true;
        }
      }
    }
    return false;
  };

  const wallHit = (
    x: number,
    z: number,
    y: number,
    r = 0.56
  ): { nx: number; nz: number; topY: number; dist: number } | null => {
    if (activeAokiba) return activeAokiba.collider.wallHit(x, z, y, r);
    let best: { nx: number; nz: number; topY: number; dist: number } | null = null;
    const considerBox = (x0: number, x1: number, z0: number, z1: number, topY: number, minY = -6) => {
      if (topY <= y + 0.35 || y < minY - 0.5) return;
      if (x <= x0 - r || x >= x1 + r || z <= z0 - r || z >= z1 + r) return;
      const dl = Math.abs(x - x0);
      const dr = Math.abs(x1 - x);
      const df = Math.abs(z - z0);
      const db = Math.abs(z1 - z);
      const m = Math.min(dl, dr, df, db);
      const nx = m === dl ? -1 : m === dr ? 1 : 0;
      const nz = m === df ? -1 : m === db ? 1 : 0;
      if (!best || m < best.dist) best = { nx, nz, topY, dist: m };
    };
    for (const b of plats) considerBox(b[0], b[1], b[2], b[3], b[4]);
    for (const c of ceilings) considerBox(c[0], c[1], c[2], c[3], c[5], c[4]);
    for (const b of rects) considerBox(b[0], b[1], b[2], b[3], 6.5);
    return best;
  };

  const findClimb = (x: number, z: number, y: number): ClimbZone | null => {
    if (activeAokiba) return null;
    for (const cl of climbs) {
      if (y < cl.botY - 0.4 || y > cl.topY + 0.3) continue;
      if (x >= cl.x0 - 0.85 && x <= cl.x1 + 0.85 && z >= cl.z0 - 0.85 && z <= cl.z1 + 0.85) return cl;
    }
    return null;
  };

  const findLedge = (
    x: number,
    z: number,
    y: number
  ): {
    px: number;
    pz: number;
    nx: number;
    nz: number;
    tx: number;
    tz: number;
    along: number;
    minAlong: number;
    maxAlong: number;
    topY: number;
  } | null => {
    if (activeAokiba) return null;
    const checkList: [number, number, number, number, number][] = [
      ...plats,
      ...ceilings.map((c): [number, number, number, number, number] => [c[0], c[1], c[2], c[3], c[5]]),
    ];
    let bestD = 0.85;
    let res: ReturnType<typeof findLedge> = null;
    for (const b of checkList) {
      const topY = b[4];
      if (topY < 1.3) continue;
      const dy = topY - y;
      if (dy < 0.85 || dy > 2.25) continue;
      const candidates: [boolean, number, number, number, number, number, number, number][] = [
        [z > b[2] + 0.25 && z < b[3] - 0.25, Math.abs(x - b[0]), b[0] - 0.42, z, -1, 0, z, b[2] + 0.3],
        [z > b[2] + 0.25 && z < b[3] - 0.25, Math.abs(x - b[1]), b[1] + 0.42, z, 1, 0, z, b[2] + 0.3],
        [x > b[0] + 0.25 && x < b[1] - 0.25, Math.abs(z - b[2]), x, b[2] - 0.42, 0, -1, x, b[0] + 0.3],
        [x > b[0] + 0.25 && x < b[1] - 0.25, Math.abs(z - b[3]), x, b[3] + 0.42, 0, 1, x, b[0] + 0.3],
      ];
      const maxSpans = [b[3] - 0.3, b[3] - 0.3, b[1] - 0.3, b[1] - 0.3];
      candidates.forEach((cand, idx) => {
        const [inSpan, ed, px, pz, nx, nz, along, minAlong] = cand;
        if (inSpan && ed < bestD) {
          bestD = ed;
          res = {
            px,
            pz,
            nx,
            nz,
            tx: nz !== 0 ? 1 : 0,
            tz: nx !== 0 ? 1 : 0,
            along,
            minAlong,
            maxAlong: maxSpans[idx],
            topY,
          };
        }
      });
    }
    return res;
  };

  const los = (a: T.Vector3, b: T.Vector3) => {
    if (activeAokiba) return activeAokiba.collider.los(a, b);
    ensureSpatialIndex();
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const steps = Math.max(4, Math.min(14, Math.ceil(Math.hypot(dx, dz) / 1.4)));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = a.x + dx * t;
      const z = a.z + dz * t;
      const rb = rectGrid.get(cellKey(Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)));
      if (rb) {
        for (let j = 0; j < rb.length; j++) {
          const r = rb[j];
          if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return false;
        }
      }
      for (let j = 0; j < tallPlats.length; j++) {
        const r = tallPlats[j];
        if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return false;
      }
      for (let j = 0; j < largeCircles.length; j++) {
        const c = largeCircles[j];
        if ((x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] ** 2) return false;
      }
    }
    return true;
  };

  const applyAtmosphere = (bossDefeated: boolean, sealLight: boolean, underwater = false, regionId = 'aokiba_hamlet') => {
    if (underwater) {
      fog.density = 0.062;
      fog.color.setHex(0x092c3e);
      (S.background as T.Color).setHex(0x092c3e);
      moon.intensity = 0.55;
      return;
    }
    const preset = REGION_ATMOSPHERE[regionId] || REGION_ATMOSPHERE.aokiba_hamlet;
    if (sealLight) {
      fog.density = Math.max(0.006, preset.fogDensity * 0.65);
      fog.color.setHex(0x273b56);
      (S.background as T.Color).setHex(0x273b56);
      moon.intensity = preset.moonIntensity + 0.2;
      hemi.color.setHex(0xa8c2e8);
      hemi.groundColor.setHex(preset.hemiGround);
    } else if (bossDefeated) {
      fog.density = Math.max(0.008, preset.fogDensity * 0.8);
      fog.color.setHex(preset.fogHex);
      (S.background as T.Color).setHex(preset.fogHex);
      moon.intensity = preset.moonIntensity + 0.1;
      hemi.color.setHex(preset.hemiSky);
      hemi.groundColor.setHex(preset.hemiGround);
    } else {
      fog.density = preset.fogDensity;
      fog.color.setHex(preset.fogHex);
      (S.background as T.Color).setHex(preset.fogHex);
      moon.intensity = preset.moonIntensity;
      hemi.color.setHex(preset.hemiSky);
      hemi.groundColor.setHex(preset.hemiGround);
    }
  };

  const setAokibaRegion = (next: AokibaRegion | null) => {
    if (activeAokiba && activeAokiba !== next) {
      activeAokiba.dispose();
    }
    activeAokiba = next;
    if (next) {
      proceduralGroup.visible = false;
      S.add(next.group);
      fog.density = 0.0038;
      fog.color.setHex(0x8899aa);
      (S.background as T.Color).setHex(0x8899aa);
      hemi.color.setHex(0xd4e2f2);
      hemi.groundColor.setHex(0x52483b);
      hemi.intensity = 1.35;
      moon.color.setHex(0xfff0dd);
      moon.intensity = 2.0;
      disc.visible = false;
      C.far = 235;
      C.updateProjectionMatrix();
      R.shadowMap.type = T.PCFShadowMap;
      lastLightPx = 1e9;
      lastLightPz = 1e9;
      updateLights(0, 0);
    } else {
      proceduralGroup.visible = true;
      hemi.intensity = 0.8;
      moon.color.setHex(0xaec6ee);
      disc.visible = true;
      C.far = 420;
      C.updateProjectionMatrix();
      R.shadowMap.type = T.PCFSoftShadowMap;
      lastLightPx = 1e9;
      lastLightPz = 1e9;
    }
  };

  const getAokibaRegion = () => activeAokiba;

  const disposeWorld = () => {
    if (activeAokiba) {
      activeAokiba.dispose();
      activeAokiba = null;
    }
    textures.groundMap.dispose();
    textures.stoneMap.dispose();
    textures.woodMap.dispose();
    waterMat.dispose();
  };

  return {
    R,
    S,
    C,
    moon,
    disc,
    M,
    add,
    box,
    cyl,
    grp,
    roof,
    rnd,
    circles,
    rects,
    plats,
    ceilings,
    climbs,
    waterMeshes,
    hazardMeshes,
    floorAt,
    groundYAt,
    waterAtAt,
    blocked,
    wallHit,
    findClimb,
    findLedge,
    los,
    setAokibaRegion,
    getAokibaRegion,
    openDoor: regBuilt.openDoor,
    openScAokibaTakehara: regBuilt.openScAokibaTakehara,
    openGateTetsumoriKasumi: regBuilt.openGateTetsumoriKasumi,
    openScTetsumoriKagaribi: regBuilt.openScTetsumoriKagaribi,
    openScNamikageKagaribi: regBuilt.openScNamikageKagaribi,
    openScKagaribiKokuen: regBuilt.openScKagaribiKokuen,
    openKokuenRoyalDoor: regBuilt.openKokuenRoyalDoor,
    openTsukishiroSealGate: regBuilt.openTsukishiroSealGate,
    activateYukitsumePass: regBuilt.activateYukitsumePass,
    activateSealEast: regBuilt.activateSealEast,
    activateSealWest: regBuilt.activateSealWest,
    updateRegionStreaming: regBuilt.updateRegionStreaming,
    ITEMS,
    CHEST_PICKUPS,
    STORY_PICKUPS,
    EMBLEM_PICKUPS,
    QUEST_SPOT_MARKERS,
    GRAP,
    rope,
    leaves,
    lp,
    lg,
    isSoftwareGl,
    applyAtmosphere,
    updateLights,
    disposeWorld,
  };
}

export type WorldCtx = ReturnType<typeof createWorld>;
