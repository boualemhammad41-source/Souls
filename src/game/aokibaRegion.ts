import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

/** [x, y, z, yaw about +Y (radians), uniform scale] */
export type AokibaInstanceRow = [number, number, number, number, number];

export interface AokibaPropInfo {
  node: string;
  triangles: number;
  instances: number;
  size_m: number[];
  lod?: [string, number][];
}

export interface AokibaManifest {
  region: string;
  units?: string;
  axes?: string;
  bounds_m?: [number, number, number];
  props: Record<string, AokibaPropInfo>;
  instances: Record<string, AokibaInstanceRow[]>;
  entrances: { id: string; links_to: string | null; role?: string; pos: [number, number, number] }[];
  idols: { id: string; pos: [number, number, number] }[];
  hooks: { id: string; pos: [number, number, number]; height_above_ground_m: number }[];
  shortcuts?: { id: string; type?: string; from: number[]; to: number[] }[];
  arenas?: { id: string; center: [number, number, number]; radius_m: number }[];
}

export interface AokibaCollisionStats {
  totalTris: number;
  filteredTreeTris: number;
  floorTris: number;
  wallTris: number;
}

export interface AokibaWallHit {
  nx: number;
  nz: number;
  topY: number;
  dist: number;
}

export interface AokibaGrappleNode {
  id: string;
  x: number;
  y: number;
  z: number;
  m: T.Mesh;
}

interface Level {
  farSq: number;
  meshes: T.InstancedMesh[];
  worldMatrices: T.Matrix4[][];
}

interface PropSet {
  rows: AokibaInstanceRow[];
  levels: Level[];
  counts: number[];
}

const SHADOW_CASTER_PROPS = new Set([
  'house_minka_a',
  'house_minka_b',
  'house_kura',
  'palisade_4m',
  'hook_post',
]);

const SHADOW_RECEIVER_PROPS = new Set([
  'house_minka_a',
  'house_minka_b',
  'house_kura',
  'palisade_4m',
  'hook_post',
  'fence_3m',
  'rice_rack',
  'sakura_old',
  'maple',
  'stone_lantern',
  'barrels_0',
]);

const PROP_LOD_DIST_CAP: Record<string, number[]> = {
  grass_tuft: [22],
  rice_tuft: [24],
  shrub_0: [26],
  shrub_1: [26],
  barrels_0: [26],
  rock_s_0: [16, 95],
  rock_m_0: [16, 95],
  rock_m_4: [16, 95],
  boulder_0: [16, 105],
  cedar_a: [32, 95, 195],
  cedar_b: [32, 95, 195],
  cedar_c: [32, 95, 195],
  house_minka_a: [38, 195],
  house_minka_b: [38, 195],
  house_kura: [38, 195],
  stone_lantern: [65],
  fence_3m: [65],
  rice_rack: [65],
};

interface TriRecord {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  cx: number;
  cy: number;
  cz: number;
  nx: number;
  ny: number;
  nz: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

const TREE_PROP_KEYS = [
  'cedar_a',
  'cedar_b',
  'cedar_c',
  'cedar_a_lod1',
  'cedar_b_lod1',
  'cedar_c_lod1',
  'sakura_old',
  'maple',
  'stump_0',
] as const;

const AOKIBA_MIN_BOUND = -127;
const AOKIBA_MAX_BOUND = 127;
const GRID_CELL = 4;

function cellHash(gx: number, gz: number): number {
  return ((gx + 256) << 10) ^ (gz + 256);
}

const _triHitOut = { distSq: 0, qx: 0, qy: 0, qz: 0 };

/**
 * Squared distance from point P(px,py,pz) to 3D triangle ABC (Ericson, Real-Time Collision Detection).
 * Writes closest point into `_triHitOut` with zero heap allocation.
 */
function pointToTriDistSq(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const acx = cx - ax;
  const acy = cy - ay;
  const acz = cz - az;
  const apx = px - ax;
  const apy = py - ay;
  const apz = pz - az;

  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    const dx = px - ax;
    const dy = py - ay;
    const dz = pz - az;
    _triHitOut.qx = ax;
    _triHitOut.qy = ay;
    _triHitOut.qz = az;
    return (_triHitOut.distSq = dx * dx + dy * dy + dz * dz);
  }

  const bpx = px - bx;
  const bpy = py - by;
  const bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    const dx = px - bx;
    const dy = py - by;
    const dz = pz - bz;
    _triHitOut.qx = bx;
    _triHitOut.qy = by;
    _triHitOut.qz = bz;
    return (_triHitOut.distSq = dx * dx + dy * dy + dz * dz);
  }

  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const qx = ax + v * abx;
    const qy = ay + v * aby;
    const qz = az + v * abz;
    const dx = px - qx;
    const dy = py - qy;
    const dz = pz - qz;
    _triHitOut.qx = qx;
    _triHitOut.qy = qy;
    _triHitOut.qz = qz;
    return (_triHitOut.distSq = dx * dx + dy * dy + dz * dz);
  }

  const cpx = px - cx;
  const cpy = py - cy;
  const cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    const dx = px - cx;
    const dy = py - cy;
    const dz = pz - cz;
    _triHitOut.qx = cx;
    _triHitOut.qy = cy;
    _triHitOut.qz = cz;
    return (_triHitOut.distSq = dx * dx + dy * dy + dz * dz);
  }

  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const qx = ax + w * acx;
    const qy = ay + w * acy;
    const qz = az + w * acz;
    const dx = px - qx;
    const dy = py - qy;
    const dz = pz - qz;
    _triHitOut.qx = qx;
    _triHitOut.qy = qy;
    _triHitOut.qz = qz;
    return (_triHitOut.distSq = dx * dx + dy * dy + dz * dz);
  }

  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const qx = bx + w * (cx - bx);
    const qy = by + w * (cy - by);
    const qz = bz + w * (cz - bz);
    const dx = px - qx;
    const dy = py - qy;
    const dz = pz - qz;
    _triHitOut.qx = qx;
    _triHitOut.qy = qy;
    _triHitOut.qz = qz;
    return (_triHitOut.distSq = dx * dx + dy * dy + dz * dz);
  }

  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const qx = ax + abx * v + acx * w;
  const qy = ay + aby * v + acy * w;
  const qz = az + abz * v + acz * w;
  const dx = px - qx;
  const dy = py - qy;
  const dz = pz - qz;
  _triHitOut.qx = qx;
  _triHitOut.qy = qy;
  _triHitOut.qz = qz;
  return (_triHitOut.distSq = dx * dx + dy * dy + dz * dz);
}

function triHeightAtXZ(tri: TriRecord, x: number, z: number): number | null {
  const det = (tri.bz - tri.cz) * (tri.ax - tri.cx) + (tri.cx - tri.bx) * (tri.az - tri.cz);
  if (Math.abs(det) < 1e-7) return null;
  const l1 = ((tri.bz - tri.cz) * (x - tri.cx) + (tri.cx - tri.bx) * (z - tri.cz)) / det;
  const l2 = ((tri.cz - tri.az) * (x - tri.cx) + (tri.ax - tri.cx) * (z - tri.cz)) / det;
  const l3 = 1 - l1 - l2;
  if (l1 < -0.002 || l2 < -0.002 || l3 < -0.002) return null;
  return l1 * tri.ay + l2 * tri.by + l3 * tri.cy;
}

export class AokibaCollider {
  private readonly floorGrid = new Map<number, TriRecord[]>();
  private readonly wallGrid = new Map<number, TriRecord[]>();
  readonly stats: AokibaCollisionStats;

  private constructor(
    floorGrid: Map<number, TriRecord[]>,
    wallGrid: Map<number, TriRecord[]>,
    stats: AokibaCollisionStats
  ) {
    this.floorGrid = floorGrid;
    this.wallGrid = wallGrid;
    this.stats = stats;
  }

  static fromRawArrays(
    positions: ArrayLike<number>,
    indices: ArrayLike<number> | null,
    manifest: AokibaManifest
  ): AokibaCollider {
    // Spatial hash of tree trunk positions so baked 3m cylinder colliders around trees
    // are stripped cleanly without weakening cliffs, walls, fences, palisades, or houses.
    const treeBuckets = new Map<number, { x: number; y: number; z: number; rSq: number }[]>();
    for (const key of TREE_PROP_KEYS) {
      const rows = manifest.instances[key];
      if (!rows) continue;
      for (const [x, y, z, , scale] of rows) {
        const r = Math.max(0.55, 0.62 * (scale || 1));
        const rSq = r * r;
        const minGx = Math.floor((x - r) / GRID_CELL);
        const maxGx = Math.floor((x + r) / GRID_CELL);
        const minGz = Math.floor((z - r) / GRID_CELL);
        const maxGz = Math.floor((z + r) / GRID_CELL);
        for (let gx = minGx; gx <= maxGx; gx++) {
          for (let gz = minGz; gz <= maxGz; gz++) {
            const h = cellHash(gx, gz);
            let bucket = treeBuckets.get(h);
            if (!bucket) {
              bucket = [];
              treeBuckets.set(h, bucket);
            }
            bucket.push({ x, y, z, rSq });
          }
        }
      }
    }

    const floorGrid = new Map<number, TriRecord[]>();
    const wallGrid = new Map<number, TriRecord[]>();
    const totalVerts = Math.floor(positions.length / 3);
    const triCount = indices ? Math.floor(indices.length / 3) : Math.floor(totalVerts / 3);

    let filteredTreeTris = 0;
    let floorTris = 0;
    let wallTris = 0;

    const pushToGrid = (grid: Map<number, TriRecord[]>, tri: TriRecord) => {
      const minX = Math.min(tri.ax, tri.bx, tri.cx);
      const maxX = Math.max(tri.ax, tri.bx, tri.cx);
      const minZ = Math.min(tri.az, tri.bz, tri.cz);
      const maxZ = Math.max(tri.az, tri.bz, tri.cz);
      const gx0 = Math.floor(minX / GRID_CELL);
      const gx1 = Math.floor(maxX / GRID_CELL);
      const gz0 = Math.floor(minZ / GRID_CELL);
      const gz1 = Math.floor(maxZ / GRID_CELL);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const h = cellHash(gx, gz);
          let list = grid.get(h);
          if (!list) {
            list = [];
            grid.set(h, list);
          }
          list.push(tri);
        }
      }
    };

    for (let t = 0; t < triCount; t++) {
      const i0 = (indices ? indices[t * 3] : t * 3) * 3;
      const i1 = (indices ? indices[t * 3 + 1] : t * 3 + 1) * 3;
      const i2 = (indices ? indices[t * 3 + 2] : t * 3 + 2) * 3;
      const ax = positions[i0];
      const ay = positions[i0 + 1];
      const az = positions[i0 + 2];
      const bx = positions[i1];
      const by = positions[i1 + 1];
      const bz = positions[i1 + 2];
      const cx = positions[i2];
      const cy = positions[i2 + 1];
      const cz = positions[i2 + 2];

      const ux = bx - ax;
      const uy = by - ay;
      const uz = bz - az;
      const vx = cx - ax;
      const vy = cy - ay;
      const vz = cz - az;
      const nxRaw = uy * vz - uz * vy;
      const nyRaw = uz * vx - ux * vz;
      const nzRaw = ux * vy - uy * vx;
      const len = Math.hypot(nxRaw, nyRaw, nzRaw);
      if (len < 1e-7) continue;

      const nx = nxRaw / len;
      const ny = nyRaw / len;
      const nz = nzRaw / len;
      const absNy = Math.abs(ny);

      if (absNy < 0.35) {
        const midX = (ax + bx + cx) / 3;
        const midY = (ay + by + cy) / 3;
        const midZ = (az + bz + cz) / 3;
        const treeCand = treeBuckets.get(cellHash(Math.floor(midX / GRID_CELL), Math.floor(midZ / GRID_CELL)));
        let isTreeTrunk = false;
        if (treeCand) {
          for (let k = 0; k < treeCand.length; k++) {
            const tr = treeCand[k];
            const dx = midX - tr.x;
            const dz = midZ - tr.z;
            if (dx * dx + dz * dz <= tr.rSq && midY >= tr.y - 0.5 && midY <= tr.y + 3.4) {
              isTreeTrunk = true;
              break;
            }
          }
        }
        if (isTreeTrunk) {
          filteredTreeTris++;
          continue;
        }
      }

      const tri: TriRecord = {
        ax,
        ay,
        az,
        bx,
        by,
        bz,
        cx,
        cy,
        cz,
        nx,
        ny,
        nz,
        minX: Math.min(ax, bx, cx),
        maxX: Math.max(ax, bx, cx),
        minY: Math.min(ay, by, cy),
        maxY: Math.max(ay, by, cy),
        minZ: Math.min(az, bz, cz),
        maxZ: Math.max(az, bz, cz),
      };

      if (ny >= 0.45) {
        pushToGrid(floorGrid, tri);
        floorTris++;
      }
      if (absNy < 0.62) {
        pushToGrid(wallGrid, tri);
        wallTris++;
      }
    }

    return new AokibaCollider(floorGrid, wallGrid, {
      totalTris: triCount,
      filteredTreeTris,
      floorTris,
      wallTris,
    });
  }

  static fromScene(collisionScene: T.Object3D, manifest: AokibaManifest): AokibaCollider {
    collisionScene.updateMatrixWorld(true);
    const mergedPos: number[] = [];
    const mergedIdx: number[] = [];
    const v = new T.Vector3();
    let vertOffset = 0;

    collisionScene.traverse((obj) => {
      if (!(obj instanceof T.Mesh) || !obj.geometry) return;
      const posAttr = obj.geometry.getAttribute('position');
      if (!posAttr) return;
      const mat = obj.matrixWorld;
      for (let i = 0; i < posAttr.count; i++) {
        v.fromBufferAttribute(posAttr, i).applyMatrix4(mat);
        mergedPos.push(v.x, v.y, v.z);
      }
      const indexAttr = obj.geometry.getIndex();
      if (indexAttr) {
        for (let i = 0; i < indexAttr.count; i++) {
          mergedIdx.push(indexAttr.getX(i) + vertOffset);
        }
      } else {
        for (let i = 0; i < posAttr.count; i++) {
          mergedIdx.push(i + vertOffset);
        }
      }
      vertOffset += posAttr.count;
    });

    return AokibaCollider.fromRawArrays(mergedPos, mergedIdx, manifest);
  }

  floorAt(x: number, z: number, y: number): number {
    const gx = Math.floor(x / GRID_CELL);
    const gz = Math.floor(z / GRID_CELL);
    const bucket = this.floorGrid.get(cellHash(gx, gz));
    if (!bucket) return 0;

    let bestBelow = -Infinity;
    let closestAbove = Infinity;
    const stepCap = y + 0.55;

    for (let i = 0; i < bucket.length; i++) {
      const tri = bucket[i];
      if (x < Math.min(tri.ax, tri.bx, tri.cx) - 0.01 || x > Math.max(tri.ax, tri.bx, tri.cx) + 0.01) continue;
      if (z < Math.min(tri.az, tri.bz, tri.cz) - 0.01 || z > Math.max(tri.az, tri.bz, tri.cz) + 0.01) continue;
      const hitY = triHeightAtXZ(tri, x, z);
      if (hitY === null) continue;
      if (hitY <= stepCap) {
        if (hitY > bestBelow) bestBelow = hitY;
      } else if (hitY < closestAbove) {
        closestAbove = hitY;
      }
    }

    if (bestBelow > -Infinity) return bestBelow;
    if (closestAbove < Infinity && closestAbove - y < 1.35) return closestAbove;
    return 0;
  }

  groundY(x: number, z: number, refY?: number): number {
    if (refY !== undefined) return this.floorAt(x, z, refY);
    const gx = Math.floor(x / GRID_CELL);
    const gz = Math.floor(z / GRID_CELL);
    const bucket = this.floorGrid.get(cellHash(gx, gz));
    if (!bucket) return 0;
    let top = -Infinity;
    for (let i = 0; i < bucket.length; i++) {
      const tri = bucket[i];
      const hitY = triHeightAtXZ(tri, x, z);
      if (hitY !== null && hitY > top) top = hitY;
    }
    return top > -Infinity ? top : 0;
  }

  blocked(x: number, z: number, r: number, y = 0): boolean {
    if (x < AOKIBA_MIN_BOUND || x > AOKIBA_MAX_BOUND || z < AOKIBA_MIN_BOUND || z > AOKIBA_MAX_BOUND) {
      return true;
    }
    const rSq = r * r;
    const yMin = y + 0.45;
    const yMax = y + 1.55;
    const sampleY0 = y + 0.62;
    const sampleY1 = y + 1.05;
    const sampleY2 = y + 1.42;

    const gx0 = Math.floor((x - r) / GRID_CELL);
    const gx1 = Math.floor((x + r) / GRID_CELL);
    const gz0 = Math.floor((z - r) / GRID_CELL);
    const gz1 = Math.floor((z + r) / GRID_CELL);

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const bucket = this.wallGrid.get(cellHash(gx, gz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const tri = bucket[i];
          if (tri.maxY <= yMin || tri.minY >= yMax) continue;
          if (x < tri.minX - r || x > tri.maxX + r || z < tri.minZ - r || z > tri.maxZ + r) continue;
          if (pointToTriDistSq(x, sampleY0, z, tri.ax, tri.ay, tri.az, tri.bx, tri.by, tri.bz, tri.cx, tri.cy, tri.cz) < rSq) return true;
          if (pointToTriDistSq(x, sampleY1, z, tri.ax, tri.ay, tri.az, tri.bx, tri.by, tri.bz, tri.cx, tri.cy, tri.cz) < rSq) return true;
          if (pointToTriDistSq(x, sampleY2, z, tri.ax, tri.ay, tri.az, tri.bx, tri.by, tri.bz, tri.cx, tri.cy, tri.cz) < rSq) return true;
        }
      }
    }
    return false;
  }

  wallHit(x: number, z: number, y: number, r = 0.56): AokibaWallHit | null {
    const rSq = r * r;
    const yMin = y + 0.35;
    const yMax = y + 1.55;
    const sampleY = y + 0.95;

    const gx0 = Math.floor((x - r) / GRID_CELL);
    const gx1 = Math.floor((x + r) / GRID_CELL);
    const gz0 = Math.floor((z - r) / GRID_CELL);
    const gz1 = Math.floor((z + r) / GRID_CELL);

    let best: AokibaWallHit | null = null;
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const bucket = this.wallGrid.get(cellHash(gx, gz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const tri = bucket[i];
          if (tri.maxY <= yMin || tri.minY >= yMax) continue;
          if (x < tri.minX - r || x > tri.maxX + r || z < tri.minZ - r || z > tri.maxZ + r) continue;
          const distSq = pointToTriDistSq(x, sampleY, z, tri.ax, tri.ay, tri.az, tri.bx, tri.by, tri.bz, tri.cx, tri.cy, tri.cz);
          if (distSq >= rSq) continue;
          const dist = Math.sqrt(distSq);
          if (!best || dist < best.dist) {
            let nx = x - _triHitOut.qx;
            let nz = z - _triHitOut.qz;
            const nLen = Math.hypot(nx, nz);
            if (nLen > 1e-4) {
              nx /= nLen;
              nz /= nLen;
            } else {
              const hLen = Math.hypot(tri.nx, tri.nz) || 1;
              nx = tri.nx / hLen;
              nz = tri.nz / hLen;
            }
            best = { nx, nz, topY: tri.maxY, dist };
          }
        }
      }
    }
    return best;
  }

  los(a: T.Vector3, b: T.Vector3): boolean {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const dist = Math.hypot(dx, dz);
    const steps = Math.max(3, Math.min(18, Math.ceil(dist / 1.5)));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = a.x + dx * t;
      const sy = a.y + dy * t + 1.1;
      const sz = a.z + dz * t;
      const gx = Math.floor(sx / GRID_CELL);
      const gz = Math.floor(sz / GRID_CELL);
      const bucket = this.wallGrid.get(cellHash(gx, gz));
      if (!bucket) continue;
      for (let k = 0; k < bucket.length; k++) {
        const tri = bucket[k];
        if (tri.maxY < sy - 0.5 || tri.minY > sy + 0.5) continue;
        if (sx < tri.minX - 0.4 || sx > tri.maxX + 0.4 || sz < tri.minZ - 0.4 || sz > tri.maxZ + 0.4) continue;
        const dSq = pointToTriDistSq(sx, sy, sz, tri.ax, tri.ay, tri.az, tri.bx, tri.by, tri.bz, tri.cx, tri.cy, tri.cz);
        if (dSq < 0.16) return false;
      }
    }
    return true;
  }
}

/**
 * Foliage cards are double-sided and carry "volume" normals; Three.js flips normals on back faces
 * and darkens half the crown, so the back-face flip is disabled on `atlas_foliage` only.
 */
export function fixAokibaFoliageLighting(material: T.Material): void {
  if (material.name !== 'atlas_foliage' || material.userData.foliageFixed) return;
  material.userData.foliageFixed = true;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')
    );
  };
  material.customProgramCacheKey = () => 'kagetsuro-foliage';
  material.needsUpdate = true;
}

function disposeObjectSubtree(root: T.Object3D, geos: Set<T.BufferGeometry>, mats: Set<T.Material>): void {
  root.traverse((child) => {
    if (child instanceof T.InstancedMesh) {
      geos.add(child.geometry);
      if (Array.isArray(child.material)) child.material.forEach((m) => mats.add(m));
      else if (child.material) mats.add(child.material);
      child.dispose();
    } else if (child instanceof T.Mesh) {
      if (child.geometry) geos.add(child.geometry);
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => mats.add(m));
        else mats.add(child.material);
      }
    }
  });
}

function disposeMaterialAndTextures(mat: T.Material): void {
  const rec = mat as unknown as Record<string, unknown>;
  const texKeys = [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'emissiveMap',
    'aoMap',
    'alphaMap',
    'bumpMap',
    'displacementMap',
    'lightMap',
  ];
  for (const key of texKeys) {
    const val = rec[key];
    if (val && val instanceof T.Texture) {
      val.dispose();
    }
  }
  mat.dispose();
}

function toFastLambertMaterial(
  mat: T.Material,
  cache: Map<T.Material, T.Material>,
  droppedTextures: Set<T.Texture>,
  keptTextures: Set<T.Texture>
): T.Material {
  const existing = cache.get(mat);
  if (existing) return existing;

  if (mat.name === 'water' && mat instanceof T.MeshStandardMaterial) {
    mat.color.setHex(0x286280);
    mat.emissive.setHex(0x0a2534);
    mat.roughness = 0.18;
    mat.metalness = 0.15;
    mat.transparent = true;
    mat.opacity = 0.84;
    cache.set(mat, mat);
    return mat;
  }

  if (mat instanceof T.MeshStandardMaterial) {
    if (mat.map) keptTextures.add(mat.map);
    if (mat.emissiveMap) keptTextures.add(mat.emissiveMap);
    if (mat.alphaMap) keptTextures.add(mat.alphaMap);
    for (const dropTex of [mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap, mat.bumpMap]) {
      if (dropTex) droppedTextures.add(dropTex);
    }

    const lambert = new T.MeshLambertMaterial({
      name: mat.name,
      color: mat.color.clone(),
      map: mat.map,
      emissive: mat.emissive.clone(),
      emissiveIntensity: mat.emissiveIntensity,
      emissiveMap: mat.emissiveMap,
      alphaMap: mat.alphaMap,
      alphaTest: mat.alphaTest,
      transparent: mat.transparent,
      opacity: mat.opacity,
      side: mat.side,
      vertexColors: mat.vertexColors,
      toneMapped: mat.toneMapped,
    });
    fixAokibaFoliageLighting(lambert);
    cache.set(mat, lambert);
    mat.dispose();
    return lambert;
  }

  fixAokibaFoliageLighting(mat);
  cache.set(mat, mat);
  return mat;
}

// Pre-allocated scratch buffers for zero-GC camera LOD culling in `update()`
const _eye = new T.Vector3();
const _forward = new T.Vector3();
const _up = new T.Vector3(0, 1, 0);

export class AokibaRegion {
  readonly group = new T.Group();
  readonly collider: AokibaCollider;
  readonly grapPoints: AokibaGrappleNode[] = [];
  nav?: T.Object3D;

  private readonly sets: PropSet[] = [];
  private readonly ownedScenes: T.Object3D[] = [];
  private readonly lastEye = new T.Vector3(Infinity, Infinity, Infinity);
  private readonly lastForward = new T.Vector3();
  private readonly step: number;
  private envRenderTarget: T.WebGLRenderTarget | null = null;
  private disposed = false;

  private constructor(
    readonly manifest: AokibaManifest,
    collider: AokibaCollider,
    step: number
  ) {
    this.collider = collider;
    this.step = step;
    this.group.name = manifest.region || '01_Aokiba_Hamlet';
  }

  static async load(
    baseUrl: string,
    renderer: T.WebGLRenderer,
    options: { basisPath: string; rebucketDistance?: number; shadowsEnabled?: boolean }
  ): Promise<AokibaRegion> {
    const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const response = await fetch(`${base}props_manifest.json`);
    if (!response.ok) throw new Error(`props_manifest.json: HTTP ${response.status}`);
    const manifest = (await response.json()) as AokibaManifest;

    const ktx2 = new KTX2Loader().setTranscoderPath(options.basisPath).detectSupport(renderer);
    const loader = new GLTFLoader().setKTX2Loader(ktx2);

    try {
      const [terrain, landmarks, library, collision, nav] = await Promise.all(
        ['region_base', 'landmarks', 'props_library', 'collision', 'nav'].map(
          (name): Promise<GLTF> => loader.loadAsync(`${base}${name}.glb`)
        )
      );

      const collider = AokibaCollider.fromScene(collision.scene, manifest);
      const region = new AokibaRegion(manifest, collider, options.rebucketDistance ?? 5);
      region.nav = nav.scene;
      region.ownedScenes.push(terrain.scene, landmarks.scene, library.scene, collision.scene, nav.scene);

      const shadows = options.shadowsEnabled !== false;
      const matCache = new Map<T.Material, T.Material>();
      const droppedTextures = new Set<T.Texture>();
      const keptTextures = new Set<T.Texture>();

      const applyStaticSetup = (root: T.Object3D, castShadows: boolean) => {
        root.traverse((obj) => {
          if (!(obj instanceof T.Mesh)) return;
          if (Array.isArray(obj.material)) {
            obj.material = obj.material.map((m) =>
              m ? toFastLambertMaterial(m, matCache, droppedTextures, keptTextures) : m
            );
          } else if (obj.material) {
            obj.material = toFastLambertMaterial(obj.material, matCache, droppedTextures, keptTextures);
          }
          obj.receiveShadow = shadows && obj.name !== 'water';
          if (castShadows && obj.name !== 'water' && !obj.name.startsWith('terrain')) {
            obj.castShadow = shadows;
          }
        });
      };

      applyStaticSetup(terrain.scene, false);
      applyStaticSetup(landmarks.scene, true);
      region.group.add(terrain.scene, landmarks.scene);
      region.buildInstances(library.scene, shadows, matCache, droppedTextures, keptTextures);

      for (const tex of droppedTextures) {
        if (!keptTextures.has(tex)) tex.dispose();
      }

      region.buildGrappleNodes();
      return region;
    } finally {
      ktx2.dispose();
    }
  }

  private buildInstances(
    library: T.Object3D,
    shadows: boolean,
    matCache: Map<T.Material, T.Material>,
    droppedTextures: Set<T.Texture>,
    keptTextures: Set<T.Texture>
  ): void {
    library.updateMatrixWorld(true);
    const pos = new T.Vector3();
    const rot = new T.Quaternion();
    const scl = new T.Vector3();

    for (const [name, rows] of Object.entries(this.manifest.instances)) {
      const table = this.manifest.props[name]?.lod ?? [[name, Infinity]];
      const distCaps = PROP_LOD_DIST_CAP[name];
      const baseMatrices = rows.map(([x, y, z, yaw, s]) =>
        new T.Matrix4().compose(pos.set(x, y, z), rot.setFromAxisAngle(_up, yaw), scl.setScalar(s))
      );
      const isShadowCasterProp = SHADOW_CASTER_PROPS.has(name);
      const isShadowReceiverProp = SHADOW_RECEIVER_PROPS.has(name);

      const levels: Level[] = table.map(([nodeName, far], levelIdx): Level => {
        const node = library.getObjectByName(nodeName);
        if (!node) throw new Error(`props_library.glb has no node "${nodeName}"`);
        const meshes: T.InstancedMesh[] = [];
        const worldMatrices: T.Matrix4[][] = [];
        const effectiveFar = distCaps && distCaps[levelIdx] !== undefined ? Math.min(far, distCaps[levelIdx]) : far;
        const farSq = Number.isFinite(effectiveFar) ? effectiveFar * effectiveFar : Infinity;

        node.traverse((child) => {
          if (!(child instanceof T.Mesh)) return;
          const fastMat = Array.isArray(child.material)
            ? child.material.map((m) => (m ? toFastLambertMaterial(m, matCache, droppedTextures, keptTextures) : m))
            : child.material
              ? toFastLambertMaterial(child.material, matCache, droppedTextures, keptTextures)
              : child.material;
          child.material = fastMat;

          const mesh = new T.InstancedMesh(child.geometry, fastMat, rows.length);
          mesh.name = `${nodeName}:${meshes.length}`;
          mesh.count = 0;
          mesh.frustumCulled = false;
          mesh.receiveShadow = shadows && isShadowReceiverProp && levelIdx === 0;
          mesh.castShadow = shadows && isShadowCasterProp && levelIdx === 0;
          mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
          meshes.push(mesh);

          const baked = new Array<T.Matrix4>(rows.length);
          for (let i = 0; i < rows.length; i++) {
            baked[i] = new T.Matrix4().multiplyMatrices(baseMatrices[i], child.matrixWorld);
          }
          worldMatrices.push(baked);
          this.group.add(mesh);
        });
        return { farSq, meshes, worldMatrices };
      });

      this.sets.push({ rows, levels, counts: new Array<number>(levels.length).fill(0) });
    }
  }

  private buildGrappleNodes(): void {
    const ringGeo = new T.TorusGeometry(0.36, 0.065, 6, 16);
    const ringMat = new T.MeshLambertMaterial({
      color: 0x7fe0c0,
      emissive: 0x2a9a78,
    });
    for (const h of this.manifest.hooks || []) {
      const m = new T.Mesh(ringGeo, ringMat);
      m.position.set(h.pos[0], h.pos[1] + 0.35, h.pos[2]);
      this.group.add(m);
      this.grapPoints.push({
        id: h.id,
        x: h.pos[0],
        y: h.pos[1],
        z: h.pos[2],
        m,
      });
    }
  }

  update(camera: T.PerspectiveCamera): void {
    if (this.disposed) return;
    camera.getWorldPosition(_eye);
    camera.getWorldDirection(_forward);
    const turned = _forward.angleTo(this.lastForward) > T.MathUtils.degToRad(12);
    if (!turned && _eye.distanceToSquared(this.lastEye) < this.step * this.step) return;

    this.lastEye.copy(_eye);
    this.lastForward.copy(_forward);
    const flatSq = _forward.x * _forward.x + _forward.z * _forward.z;
    const useCone = flatSq > 0.25;
    const halfH = Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)) * camera.aspect);
    const minCos = useCone ? Math.cos(Math.min(Math.PI, halfH + T.MathUtils.degToRad(26))) : -1;
    const minCosSqSign = minCos >= 0 ? minCos * minCos : -(minCos * minCos);

    for (let sIdx = 0; sIdx < this.sets.length; sIdx++) {
      const set = this.sets[sIdx];
      const levelCount = set.levels.length;
      const counts = set.counts;
      counts.fill(0);

      for (let i = 0; i < set.rows.length; i++) {
        const row = set.rows[i];
        const dx = row[0] - _eye.x;
        const dz = row[2] - _eye.z;
        const distSq = dx * dx + dz * dz;
        if (distSq > 196 && useCone) {
          const dot = dx * _forward.x + dz * _forward.z;
          const lhs = dot >= 0 ? dot * dot : -(dot * dot);
          if (lhs < minCosSqSign * distSq * flatSq) continue;
        }
        let levelIdx = -1;
        for (let l = 0; l < levelCount; l++) {
          if (distSq <= set.levels[l].farSq) {
            levelIdx = l;
            break;
          }
        }
        if (levelIdx < 0) continue;
        const level = set.levels[levelIdx];
        const slot = counts[levelIdx]++;
        for (let k = 0; k < level.meshes.length; k++) {
          level.meshes[k].setMatrixAt(slot, level.worldMatrices[k][i]);
        }
      }

      for (let l = 0; l < levelCount; l++) {
        const level = set.levels[l];
        const cnt = counts[l];
        for (let k = 0; k < level.meshes.length; k++) {
          const mesh = level.meshes[k];
          mesh.count = cnt;
          mesh.visible = cnt > 0;
          if (cnt > 0) {
            mesh.instanceMatrix.clearUpdateRanges();
            mesh.instanceMatrix.addUpdateRange(0, cnt * 16);
            mesh.instanceMatrix.needsUpdate = true;
          }
        }
      }
    }
  }

  getSpawnPoint(): { x: number; y: number; z: number } {
    const idol = this.manifest.idols.find((i) => i.id === 'idol_square') ?? this.manifest.idols[0];
    if (idol) {
      const sx = idol.pos[0] + 2.5;
      const sz = idol.pos[2] - 2.5;
      return { x: sx, y: this.collider.floorAt(sx, sz, idol.pos[1] + 0.5), z: sz };
    }
    const west = this.manifest.entrances[0];
    if (west) {
      return { x: west.pos[0], y: west.pos[1], z: west.pos[2] };
    }
    return { x: 0, y: this.collider.floorAt(0, -16, 4), z: -16 };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.group.parent?.remove(this.group);

    const geos = new Set<T.BufferGeometry>();
    const mats = new Set<T.Material>();
    disposeObjectSubtree(this.group, geos, mats);
    for (const sc of this.ownedScenes) {
      disposeObjectSubtree(sc, geos, mats);
    }
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => disposeMaterialAndTextures(m));
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    this.sets.length = 0;
    this.ownedScenes.length = 0;
    this.grapPoints.length = 0;
    this.nav = undefined;
  }
}
