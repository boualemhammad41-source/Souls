import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import {
  AokibaCollider,
  AokibaManifest,
  fixAokibaFoliageLighting,
} from '../src/game/aokibaRegion.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const AOKIBA_DIR = path.join(ROOT, 'public/assets/regions/01_Aokiba_Hamlet');
const BASIS_DIR = path.join(ROOT, 'public/basis');

function parseGlb(filePath: string): { gltf: Record<string, any>; bin: Buffer } {
  const buf = fs.readFileSync(filePath);
  const magic = buf.readUInt32LE(0);
  assert.equal(magic, 0x46546c67, `Invalid GLB magic in ${filePath}`);
  let pos = 12;
  let gltf: Record<string, any> = {};
  let bin = Buffer.alloc(0);
  while (pos < buf.length) {
    const chunkLen = buf.readUInt32LE(pos);
    const chunkType = buf.readUInt32LE(pos + 4);
    const chunkData = buf.subarray(pos + 8, pos + 8 + chunkLen);
    pos += 8 + chunkLen;
    if (chunkType === 0x4e4f534a) {
      gltf = JSON.parse(chunkData.toString('utf8'));
    } else if (chunkType === 0x004e4942) {
      bin = chunkData;
    }
  }
  return { gltf, bin };
}

function readCollisionArrays(filePath: string): { positions: Float32Array; indices: Uint16Array | Uint32Array } {
  const { gltf, bin } = parseGlb(filePath);
  const prim = gltf.meshes[0].primitives[0];
  const posAcc = gltf.accessors[prim.attributes.POSITION];
  const posBv = gltf.bufferViews[posAcc.bufferView];
  const posOff = (posBv.byteOffset || 0) + (posAcc.byteOffset || 0);
  const positions = new Float32Array(
    bin.buffer,
    bin.byteOffset + posOff,
    posAcc.count * 3
  );

  const idxAcc = gltf.accessors[prim.indices];
  const idxBv = gltf.bufferViews[idxAcc.bufferView];
  const idxOff = (idxBv.byteOffset || 0) + (idxAcc.byteOffset || 0);
  const indices =
    idxAcc.componentType === 5123
      ? new Uint16Array(bin.buffer, bin.byteOffset + idxOff, idxAcc.count)
      : new Uint32Array(bin.buffer, bin.byteOffset + idxOff, idxAcc.count);

  return { positions, indices };
}

describe('Aokiba Hamlet Phase 1 Asset & Collision Integration', () => {
  it('ships all required GLB, manifest, KTX2, and Basis transcoder runtime assets', () => {
    for (const file of [
      'region_base.glb',
      'landmarks.glb',
      'props_library.glb',
      'collision.glb',
      'nav.glb',
      'props_manifest.json',
      'report.json',
    ]) {
      const full = path.join(AOKIBA_DIR, file);
      assert.ok(fs.existsSync(full), `Missing Aokiba asset: ${full}`);
      assert.ok(fs.statSync(full).size > 0, `Empty Aokiba asset: ${full}`);
    }

    const ktx2Files = fs.readdirSync(path.join(AOKIBA_DIR, 'textures')).filter((f) => f.endsWith('.ktx2'));
    assert.equal(ktx2Files.length, 22);

    assert.ok(fs.existsSync(path.join(BASIS_DIR, 'basis_transcoder.js')));
    assert.ok(fs.existsSync(path.join(BASIS_DIR, 'basis_transcoder.wasm')));

    // Every image URI referenced by the visual GLBs must exist on disk
    for (const glbName of ['region_base.glb', 'landmarks.glb', 'props_library.glb']) {
      const { gltf } = parseGlb(path.join(AOKIBA_DIR, glbName));
      for (const img of gltf.images || []) {
        if (img.uri) {
          const resolved = path.join(AOKIBA_DIR, img.uri);
          assert.ok(fs.existsSync(resolved), `${glbName} references missing texture URI: ${img.uri}`);
        }
      }
    }
  });

  it('builds tree-filtered AokibaCollider from real collision.glb and resolves floors, bridges, walls, and non-blocking trees', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(AOKIBA_DIR, 'props_manifest.json'), 'utf8')
    ) as AokibaManifest;
    const { positions, indices } = readCollisionArrays(path.join(AOKIBA_DIR, 'collision.glb'));
    const collider = AokibaCollider.fromRawArrays(positions, indices, manifest);

    assert.equal(collider.stats.totalTris, 82746);
    assert.ok(
      collider.stats.filteredTreeTris >= 5500,
      `Expected >= 5500 baked tree trunk triangles filtered, got ${collider.stats.filteredTreeTris}`
    );

    // Accurate terrain/landmark floor elevations
    assert.ok(Math.abs(collider.floorAt(-121.0, -9.6, 9.03) - 9.03) < 0.15);
    assert.ok(Math.abs(collider.floorAt(-9.0, -9.0, 3.0) - 3.0) < 0.15);
    assert.ok(Math.abs(collider.floorAt(70.0, -56.0, 22.0) - 22.0) < 0.15);
    assert.ok(Math.abs(collider.floorAt(0.0, -16.0, 3.0) - 3.0) < 0.15);

    // Two-layer bridge deck vs riverbed under east bridge
    assert.ok(Math.abs(collider.floorAt(52.0, 14.0, 2.0) - 1.996) < 0.25);
    assert.ok(collider.floorAt(52.0, 14.0, -2.0) < -1.5);

    // Open village square should not block player
    assert.equal(collider.blocked(-6.5, -11.5, 0.35, 3.0), false);
    assert.equal(collider.blocked(0.0, -16.0, 0.35, 3.0), false);

    // Outer boundary clamp
    assert.equal(collider.blocked(-128, 0, 0.35, 5), true);
    assert.equal(collider.blocked(128, 0, 0.35, 5), true);

    // Trees & decorative grass/shrubs should not act as unintended obstacles on flat ground
    const flatTrees = ['cedar_a', 'cedar_b', 'cedar_c', 'sakura_old', 'maple']
      .flatMap((k) => (manifest.instances[k] || []).map((row) => ({ k, row })))
      .filter(({ row }) => {
        const [x, y, z] = row;
        const gy = collider.floorAt(x, z, y + 0.5);
        return Math.abs(gy - y) < 0.25;
      });
    assert.ok(flatTrees.length > 50, 'Expected sufficient flat-ground trees in manifest');
    let blockedFlatTrees = 0;
    for (const { row } of flatTrees) {
      const [x, y, z] = row;
      // Ignore rare tree placed right beside a steep cliff or house wall; most flat trees must be free
      if (collider.blocked(x, z, 0.28, y)) blockedFlatTrees++;
    }
    assert.ok(
      blockedFlatTrees < flatTrees.length * 0.15,
      `Too many flat-ground trees still block movement (${blockedFlatTrees}/${flatTrees.length})`
    );

    // Solid palisades & fences must block movement and register wallHit
    const palisade = manifest.instances.palisade_4m?.[0];
    assert.ok(palisade, 'Expected palisade_4m in manifest');
    assert.equal(collider.blocked(palisade[0], palisade[2], 0.45, palisade[1]), true);
    const wh = collider.wallHit(palisade[0], palisade[2], palisade[1], 0.65);
    assert.ok(wh, 'Expected wallHit against palisade_4m');
    assert.ok(Math.hypot(wh.nx, wh.nz) > 0.9);
  });

  it('patches atlas_foliage back-face normal chunk cleanly for three@0.188.0', () => {
    assert.ok(T.ShaderChunk.normal_fragment_begin.includes('gl_FrontFacing ? 1.0 : - 1.0'));
    const mat = new T.MeshStandardMaterial({ name: 'atlas_foliage' });
    fixAokibaFoliageLighting(mat);
    assert.equal(mat.userData.foliageFixed, true);
    assert.equal(typeof mat.onBeforeCompile, 'function');

    const mockShader = { fragmentShader: '#include <normal_fragment_begin>' } as T.WebGLProgramParametersWithUniforms;
    mat.onBeforeCompile(mockShader, {} as T.WebGLRenderer);
    assert.ok(!mockShader.fragmentShader.includes('gl_FrontFacing ? 1.0 : - 1.0'));
    assert.ok(mockShader.fragmentShader.includes('float faceDirection = 1.0;'));
    mat.dispose();
  });

  it('keeps player root P parented to scene S and optimizes Aokiba rendering & dt substepping', () => {
    const engineSrc = fs.readFileSync(path.join(ROOT, 'src/game/engine.ts'), 'utf8');
    assert.ok(engineSrc.includes('S.add(P);'), 'Player mesh P must be parented to root scene S');
    assert.ok(
      engineSrc.includes('const dt = Math.min(frameReal, aokibaTestMode ? 0.15 : 0.05)'),
      'Main loop should allow higher dt cap in Aokiba test mode'
    );
    assert.ok(
      engineSrc.includes('const subN = dt > 0.045 ? Math.ceil(dt / 0.045) : 1;'),
      'Movement loop must substep collision when dt > 0.045'
    );

    const aokibaSrc = fs.readFileSync(path.join(ROOT, 'src/game/aokibaRegion.ts'), 'utf8');
    assert.ok(aokibaSrc.includes('SHADOW_CASTER_PROPS'), 'Shadow casting should be restricted to major props');
    assert.ok(aokibaSrc.includes('SHADOW_RECEIVER_PROPS'), 'Shadow receiving should exclude dense grass/rice/rocks');
    assert.ok(aokibaSrc.includes('PROP_LOD_DIST_CAP'), 'Dense props should use tightened LOD/cull distances');
    assert.ok(aokibaSrc.includes('toFastLambertMaterial'), 'Matte Aokiba materials should convert to MeshLambertMaterial');
  });
});

