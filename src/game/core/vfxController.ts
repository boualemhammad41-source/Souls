import * as T from 'three';

export interface VfxControllerContext {
  scene: T.Scene;
  getPlayerYaw: () => number;
}

export interface VfxController {
  emitParticles: (v: T.Vector3, col?: number, speed?: number) => void;
  spawnSlashWave: (pos: T.Vector3, scale: number, col: number, yOff?: number, tiltX?: number) => void;
  spawnLightningBolt: (from: T.Vector3, to: T.Vector3, col?: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

export function createVfxController(ctx: VfxControllerContext): VfxController {
  const { scene, getPlayerYaw } = ctx;

  // Sparks
  const spp = new Float32Array(90);
  const spv: T.Vector3[] = [];
  const spg = new T.BufferGeometry();
  spg.setAttribute('position', new T.BufferAttribute(spp, 3));
  const spkMat = new T.PointsMaterial({ color: 0xffd27a, size: 0.08 });
  const spk = new T.Points(spg, spkMat);
  spk.frustumCulled = false;
  spk.visible = false;
  scene.add(spk);
  let spt = 0;

  // 3D Lightning Bolt VFX & Flash Light
  const boltPts = new Float32Array(30);
  const boltGeo = new T.BufferGeometry();
  boltGeo.setAttribute('position', new T.BufferAttribute(boltPts, 3));
  const boltMat = new T.LineBasicMaterial({ color: 0x7af4ff, transparent: true, opacity: 0.95 });
  const boltLine = new T.Line(boltGeo, boltMat);
  boltLine.frustumCulled = false;
  boltLine.visible = false;
  scene.add(boltLine);
  const boltLight = new T.PointLight(0x5ae8ff, 0, 14, 1.8);
  scene.add(boltLight);
  let boltT = 0;

  // 3D Combat Art Slash Wave Ring VFX
  const slashMat = new T.MeshBasicMaterial({
    color: 0xffc855,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const slashGeo = new T.RingGeometry(0.55, 1.15, 28);
  const slashRing = new T.Mesh(slashGeo, slashMat);
  slashRing.rotation.x = -Math.PI / 2;
  slashRing.visible = false;
  scene.add(slashRing);
  let slashT = 0;
  let slashDur = 0.28;
  let slashTargetScale = 2.8;

  const emitParticles = (v: T.Vector3, col = 0xffd27a, speed = 4) => {
    spkMat.color.setHex(col);
    for (let i = 0; i < 30; i++) {
      spp.set([v.x, v.y, v.z], i * 3);
      spv[i] = new T.Vector3(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).multiplyScalar(speed);
    }
    spt = 0.28;
    spk.visible = true;
  };

  const spawnSlashWave = (pos: T.Vector3, scale: number, col: number, yOff = 1.05, tiltX = -Math.PI / 2) => {
    slashMat.color.setHex(col);
    slashMat.opacity = 0.85;
    slashRing.position.set(pos.x, pos.y + yOff, pos.z);
    slashRing.rotation.set(tiltX, 0, getPlayerYaw());
    slashRing.scale.setScalar(0.35);
    slashRing.visible = true;
    slashTargetScale = scale;
    slashDur = 0.26;
    slashT = slashDur;
  };

  const spawnLightningBolt = (from: T.Vector3, to: T.Vector3, col = 0x7af4ff) => {
    boltMat.color.setHex(col);
    boltLight.color.setHex(col);
    for (let i = 0; i < 10; i++) {
      const k = i / 9;
      const jitter = i === 0 || i === 9 ? 0 : 0.45;
      boltPts[i * 3] = from.x + (to.x - from.x) * k + (Math.random() - 0.5) * jitter;
      boltPts[i * 3 + 1] = from.y + (to.y - from.y) * k + (Math.random() - 0.5) * jitter * 0.7;
      boltPts[i * 3 + 2] = from.z + (to.z - from.z) * k + (Math.random() - 0.5) * jitter;
    }
    boltGeo.attributes.position.needsUpdate = true;
    boltLine.visible = true;
    boltT = 0.32;
    boltLight.position.copy(from).lerp(to, 0.5);
    boltLight.intensity = 4.5;
  };

  const update = (dt: number) => {
    if (slashT > 0) {
      slashT -= dt;
      const p = 1 - Math.max(0, slashT / slashDur);
      slashRing.scale.setScalar(0.35 + p * slashTargetScale);
      slashMat.opacity = Math.max(0, (1 - p) * 0.85);
      if (slashT <= 0) slashRing.visible = false;
    }
    if (boltT > 0) {
      boltT -= dt;
      boltLight.intensity = Math.max(0, (boltT / 0.32) * 4.5);
      if (boltT <= 0) {
        boltLine.visible = false;
        boltLight.intensity = 0;
      }
    }
    if (spt > 0) {
      spt -= dt;
      for (let i = 0; i < 30; i++) {
        spv[i].y -= 12 * dt;
        spp[i * 3] += spv[i].x * dt;
        spp[i * 3 + 1] += spv[i].y * dt;
        spp[i * 3 + 2] += spv[i].z * dt;
      }
      spg.attributes.position.needsUpdate = true;
      spk.visible = spt > 0;
    }
  };

  const dispose = () => {
    scene.remove(spk, boltLine, boltLight, slashRing);
    spg.dispose();
    spkMat.dispose();
    boltGeo.dispose();
    boltMat.dispose();
    slashGeo.dispose();
    slashMat.dispose();
  };

  return {
    emitParticles,
    spawnSlashWave,
    spawnLightningBolt,
    update,
    dispose,
  };
}
