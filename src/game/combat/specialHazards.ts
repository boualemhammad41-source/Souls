import * as T from 'three';
import { V, groundY } from '../world/world';
import { FoeMesh, MoveKey } from './combat';
import { StatusKind } from './statusEffects';
import { BLOODSMOKE_DUR, BLOODSMOKE_RAD, SmokeZoneBounds } from '../skills/ninjutsu';
import { disposeOwned } from '../core/engineHelpers';
import { resolveAbductionProjectileAction } from './combatIntegrity';

export interface FoeShot {
  kind: 'arrow' | 'orb' | 'flask' | 'cannon' | 'wind_blade' | 'wind_wave' | 'ground_wave' | 'pistol';
  m: T.Object3D;
  v: T.Vector3;
  life: number;
  src: FoeMesh;
  grav?: number;
  dmg: number;
  reflected?: boolean;
  visual?: 'tessen';
}

export interface VenomZone {
  m: T.Mesh;
  x: number;
  y: number;
  z: number;
  rad: number;
  life: number;
  maxLife: number;
}

export interface EmberZone {
  m: T.Mesh;
  x: number;
  y: number;
  z: number;
  rad: number;
  life: number;
  maxLife: number;
}

export interface SmokeZone extends SmokeZoneBounds {
  m: T.Group;
  discMat: T.MeshBasicMaterial;
  puffMats: T.MeshBasicMaterial[];
}

export interface BoltStrike {
  m: T.Mesh;
  x: number;
  y: number;
  z: number;
  rad: number;
  t: number;
  dur: number;
  src: FoeMesh;
}

export interface FoeWave {
  m: T.Mesh;
  x: number;
  y: number;
  z: number;
  rad: number;
  maxRad: number;
  spd: number;
  kind: 'slam' | 'slam_p2' | 'terror' | 'wind_ground';
  hit: boolean;
  src: FoeMesh | null;
}

export interface SpecialHazardsContext {
  S: T.Scene;
  P: T.Object3D;
  foes: FoeMesh[];
  M: (color: number, em?: number) => T.MeshStandardMaterial;
  me: {
    dead: number;
    hp: number;
    po: number;
    stun: number;
    block: boolean;
    since: number;
    win: number;
    buffD: number;
    lightning: { t: number; dur: number; src: FoeMesh | null } | null;
  };
  skyBoltMove: MoveKey;
  hasSkill: (id: string) => boolean;
  getHeight: () => number;
  getVy: () => number;
  setVy: (v: number) => void;
  getRoll: () => number;
  isSwimming: () => boolean;
  isSakuraDance?: () => boolean;
  fwd: () => T.Vector3;
  burst: (v: T.Vector3, freq: number, pwr: number, col?: number) => void;
  spawnSlashWave: (pos: T.Vector3, scale: number, col: number, yOff?: number, tiltX?: number) => void;
  spawnLightningBolt: (from: T.Vector3, to: T.Vector3, col?: number) => void;
  sound: (f: number, d: number) => void;
  say: (t: string, d?: number) => void;
  dmg: (f: FoeMesh, hp: number, po: number, stop_: boolean) => void;
  addFoePo?: (f: FoeMesh, amount: number) => void;
  addPlayerPo: (n: number) => void;
  inflictPlayerStatus: (kind: StatusKind, amount: number) => void;
  inflictFoeStatus: (f: FoeMesh, kind: StatusKind, amount: number) => void;
  registerDeflectChain: (pt: T.Vector3, freqBase?: number) => number;
  catchLightning: (f: FoeMesh, a: { k: MoveKey; done?: boolean }) => void;
  onIncomingHit?: (
    src: FoeMesh | null,
    kind: 'arrow' | 'orb' | 'flask' | 'cannon' | 'slam' | 'slam_p2' | 'terror' | 'bolt' | 'wind_blade' | 'wind_wave' | 'wind_ground' | 'ground_wave' | 'pistol',
    pt: T.Vector3,
    dmgVal: number
  ) => 'reflect' | 'absorb' | 'evade' | 'none';
  isBlocked?: (x: number, z: number, r: number, y?: number) => boolean;
  getFloorY?: (x: number, z: number, refY?: number) => number;
  die: () => void;
}

export function createSpecialHazardsController(ctx: SpecialHazardsContext) {
  const {
    S,
    P,
    foes,
    M,
    me,
    skyBoltMove,
    hasSkill,
    getHeight,
    getVy,
    setVy,
    getRoll,
    isSwimming,
    isSakuraDance,
    fwd,
    burst,
    spawnSlashWave,
    spawnLightningBolt,
    sound,
    say,
    dmg,
    addFoePo,
    addPlayerPo,
    inflictPlayerStatus,
    inflictFoeStatus,
    registerDeflectChain,
    catchLightning,
    onIncomingHit,
    isBlocked,
    getFloorY,
    die,
  } = ctx;

  const surfaceY = (x: number, z: number, refY?: number) => (getFloorY ? getFloorY(x, z, refY) : groundY(x, z));
  let hazardClock = 0;
  const isDodgeIFrame = (r: number) => r > 0.05 && r < 0.72;
  const hasWaveLOS = (ax: number, az: number, ay: number, bx: number, bz: number, by: number): boolean => {
    if (!isBlocked) return true;
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.0) return true;
    const steps = Math.max(2, Math.min(12, Math.ceil(dist / 1.2)));
    const checkY = Math.min(ay, by) + 0.5;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      if (isBlocked(ax + dx * t, az + dz * t, 0.2, checkY)) return false;
    }
    return true;
  };

  const foeShots: FoeShot[] = [];
  const venomZones: VenomZone[] = [];
  const emberZones: EmberZone[] = [];
  const smokeZones: SmokeZone[] = [];
  const boltStrikes: BoltStrike[] = [];
  const foeWaves: FoeWave[] = [];
  // Reusable scratch vectors to avoid per-frame allocations in hot projectile loops
  const _v1 = new T.Vector3();
  const _v2 = new T.Vector3();

  function clearSpecialHazards() {
    while (foeShots.length) {
      const s = foeShots.pop()!;
      S.remove(s.m);
      disposeOwned(s.m);
    }
    while (venomZones.length) {
      const z = venomZones.pop()!;
      S.remove(z.m);
      disposeOwned(z.m);
    }
    while (emberZones.length) {
      const z = emberZones.pop()!;
      S.remove(z.m);
      disposeOwned(z.m);
    }
    while (smokeZones.length) {
      const z = smokeZones.pop()!;
      S.remove(z.m);
      disposeOwned(z.m);
    }
    while (boltStrikes.length) {
      const b = boltStrikes.pop()!;
      S.remove(b.m);
      disposeOwned(b.m);
    }
    while (foeWaves.length) {
      const wv = foeWaves.pop()!;
      S.remove(wv.m);
      disposeOwned(wv.m);
    }
  }

  function spawnFoeShot(
    kind: FoeShot['kind'],
    src: FoeMesh,
    from: T.Vector3,
    vel: T.Vector3,
    dmgVal: number,
    life = 3.2,
    grav = 0,
    opts?: { axis?: 'horiz' | 'vert'; visual?: 'tessen' }
  ) {
    let m: T.Object3D;
    if (kind === 'arrow') {
      const grpA = new T.Group();
      const shaft = new T.Mesh(new T.BoxGeometry(0.045, 0.045, 1.15), M(0x8a6a42, 0x22160a));
      const tip = new T.Mesh(new T.ConeGeometry(0.06, 0.22, 4), M(0xff7838, 0xc83a00));
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.62;
      grpA.add(shaft, tip);
      grpA.position.copy(from);
      grpA.lookAt(_v1.copy(from).add(vel));
      S.add(grpA);
      m = grpA;
    } else if (kind === 'orb' && opts?.visual === 'tessen') {
      // War-fan (Tessen) visual silhouette keeping identical projectile physics/timing/damage rules
      const grpF = new T.Group();
      const bladeMat = new T.MeshStandardMaterial({
        color: 0x5c2068,
        emissive: 0x2c0e38,
        emissiveIntensity: 0.9,
        side: T.DoubleSide,
      });
      bladeMat.userData.ownedMat = true;
      const fanBlade = new T.Mesh(new T.CircleGeometry(0.38, 12, 0, Math.PI), bladeMat);
      fanBlade.rotation.x = -Math.PI / 2;
      fanBlade.position.y = 0;
      const rimMat = new T.MeshBasicMaterial({ color: 0xd8a84a, side: T.DoubleSide });
      rimMat.userData.ownedMat = true;
      const rim = new T.Mesh(new T.TorusGeometry(0.38, 0.025, 6, 16, Math.PI), rimMat);
      rim.rotation.x = Math.PI / 2;
      grpF.add(fanBlade, rim);
      for (const ribAng of [-0.55, 0, 0.55]) {
        const rib = new T.Mesh(new T.BoxGeometry(0.022, 0.022, 0.38), rimMat);
        rib.rotation.y = ribAng;
        rib.position.set(Math.sin(ribAng) * 0.19, 0.01, -Math.cos(ribAng) * 0.19);
        grpF.add(rib);
      }
      const hub = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.04, 8), rimMat);
      grpF.add(hub);
      grpF.position.copy(from);
      grpF.lookAt(_v1.copy(from).add(vel));
      S.add(grpF);
      m = grpF;
    } else if (kind === 'orb') {
      const mat = new T.MeshStandardMaterial({ color: 0xcc64ff, emissive: 0x8e1de8, emissiveIntensity: 1.8, transparent: true, opacity: 0.9 });
      mat.userData.ownedMat = true;
      m = new T.Mesh(new T.SphereGeometry(0.28, 9, 7), mat);
      m.position.copy(from);
      S.add(m);
    } else if (kind === 'cannon') {
      const grpC = new T.Group();
      const core = new T.Mesh(new T.SphereGeometry(0.25, 9, 7), M(0x22262e, 0xd84410));
      const emberMat = new T.MeshBasicMaterial({ color: 0xff7020, transparent: true, opacity: 0.58 });
      emberMat.userData.ownedMat = true;
      const glow = new T.Mesh(new T.SphereGeometry(0.35, 8, 6), emberMat);
      grpC.add(core, glow);
      grpC.position.copy(from);
      S.add(grpC);
      m = grpC;
    } else if (kind === 'wind_blade' || kind === 'wind_wave') {
      const grpW = new T.Group();
      const isWide = kind === 'wind_wave';
      const isHayateGust = isWide && src?.u.type === 'mboss_yukitsume' && dmgVal === 0;
      const arcR = isWide ? 1.45 : 1.05;
      const tubeR = isWide ? 0.14 : 0.085;
      const arcMat = new T.MeshBasicMaterial({
        color: isHayateGust ? 0x82f0ff : isWide ? 0xff9ab6 : 0xff6e96,
        transparent: true,
        opacity: isWide ? 0.8 : 0.9,
        side: T.DoubleSide,
        depthWrite: false,
      });
      arcMat.userData.ownedMat = true;
      const arc = new T.Mesh(new T.TorusGeometry(arcR, tubeR, 6, 18, Math.PI * 0.78), arcMat);
      arc.rotation.x = Math.PI / 2;
      arc.rotation.z = -Math.PI * 0.39;
      grpW.add(arc);
      const coreMat = new T.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
        side: T.DoubleSide,
        depthWrite: false,
      });
      coreMat.userData.ownedMat = true;
      const core = new T.Mesh(new T.BoxGeometry(arcR * 1.45, 0.06, 0.24), coreMat);
      core.position.z = arcR * 0.65;
      const bladePivot = new T.Group();
      if (opts?.axis === 'vert') bladePivot.rotation.z = Math.PI / 2;
      bladePivot.add(arc, core);
      grpW.add(bladePivot);
      grpW.position.copy(from);
      grpW.lookAt(_v1.copy(from).add(vel));
      S.add(grpW);
      m = grpW;
    } else if (kind === 'ground_wave') {
      const grpG = new T.Group();
      const crestMat = new T.MeshBasicMaterial({
        color: 0xff8a30,
        transparent: true,
        opacity: 0.88,
        side: T.DoubleSide,
        depthWrite: false,
      });
      crestMat.userData.ownedMat = true;
      const arc = new T.Mesh(new T.TorusGeometry(1.42, 0.16, 6, 18, Math.PI * 0.72), crestMat);
      arc.rotation.x = Math.PI / 2;
      arc.rotation.z = -Math.PI * 0.36;
      arc.position.y = 0.22;
      grpG.add(arc);
      const stoneMat = new T.MeshBasicMaterial({
        color: 0xffe0a8,
        transparent: true,
        opacity: 0.75,
        side: T.DoubleSide,
        depthWrite: false,
      });
      stoneMat.userData.ownedMat = true;
      const ridge = new T.Mesh(new T.BoxGeometry(2.15, 0.16, 0.32), stoneMat);
      ridge.position.set(0, 0.14, 0.88);
      grpG.add(ridge);
      grpG.position.copy(from);
      grpG.lookAt(_v1.copy(from).add(vel));
      S.add(grpG);
      m = grpG;
    } else if (kind === 'pistol') {
      // Crisp fast flintlock bullet tracer — strictly non-homing, individually Perfect-Deflectable
      const grpP = new T.Group();
      const slugMat = new T.MeshBasicMaterial({ color: 0xffd27a });
      slugMat.userData.ownedMat = true;
      const slug = new T.Mesh(new T.SphereGeometry(0.1, 6, 5), slugMat);
      grpP.add(slug);
      const tailMat = new T.MeshBasicMaterial({ color: 0xff7020, transparent: true, opacity: 0.78 });
      tailMat.userData.ownedMat = true;
      const tail = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 0.95), tailMat);
      tail.position.z = -0.45;
      grpP.add(tail);
      grpP.position.copy(from);
      grpP.lookAt(_v1.copy(from).add(vel));
      S.add(grpP);
      m = grpP;
    } else {
      const mat = new T.MeshStandardMaterial({ color: 0x4cff78, emissive: 0x168830, emissiveIntensity: 1.2 });
      mat.userData.ownedMat = true;
      m = new T.Mesh(new T.SphereGeometry(0.2, 8, 6), mat);
      m.position.copy(from);
      S.add(m);
    }
    foeShots.push({ kind, m, v: vel.clone(), life, src, grav, dmg: dmgVal, visual: opts?.visual });
  }

  function spawnVenomZone(x: number, y: number, z: number, rad = 3.1, maxLife = 4.5) {
    const geo = new T.CircleGeometry(rad, 18);
    const mat = new T.MeshBasicMaterial({ color: 0x3ce860, transparent: true, opacity: 0.42, side: T.DoubleSide, depthWrite: false });
    mat.userData.ownedMat = true;
    const m = new T.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y + 0.14, z);
    S.add(m);
    venomZones.push({ m, x, y, z, rad, life: maxLife, maxLife });
    burst(V(x, y + 0.35, z), 260, 0.05, 0x4cff78);
  }

  function spawnEmberZone(x: number, y: number, z: number, rad = 2.65, maxLife = 4.0) {
    const geo = new T.CircleGeometry(rad, 20);
    const mat = new T.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.48, side: T.DoubleSide, depthWrite: false });
    mat.userData.ownedMat = true;
    const m = new T.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y + 0.15, z);
    S.add(m);
    emberZones.push({ m, x, y, z, rad, life: maxLife, maxLife });
    burst(V(x, y + 0.35, z), 240, 0.07, 0xff6620);
  }

  function spawnSmokeZone(x: number, y: number, z: number, rad = BLOODSMOKE_RAD, maxLife = BLOODSMOKE_DUR) {
    const grp = new T.Group();
    grp.position.set(x, y, z);
    const discMat = new T.MeshBasicMaterial({ color: 0x8e1222, transparent: true, opacity: 0.48, side: T.DoubleSide, depthWrite: false });
    discMat.userData.ownedMat = true;
    const disc = new T.Mesh(new T.CircleGeometry(rad, 24), discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.18;
    grp.add(disc);
    const puffMats: T.MeshBasicMaterial[] = [];
    for (let i = 0; i < 9; i++) {
      const pMat = new T.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xa6182c : 0x560a14,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      pMat.userData.ownedMat = true;
      const puff = new T.Mesh(new T.SphereGeometry(rad * (0.28 + (i % 3) * 0.08), 8, 6), pMat);
      const ang = (i / 9) * Math.PI * 2;
      const rr = i === 0 ? 0 : rad * (0.25 + (i % 2) * 0.25);
      puff.position.set(Math.cos(ang) * rr, 1.05 + (i % 3) * 0.55, Math.sin(ang) * rr);
      puff.scale.y = 0.65;
      grp.add(puff);
      puffMats.push(pMat);
    }
    S.add(grp);
    smokeZones.push({ m: grp, discMat, puffMats, x, y, z, rad, life: maxLife, maxLife });
    spawnSlashWave(V(x, y + 0.25, z), rad * 0.85, 0xc82438, 1.0);
    burst(V(x, y + 1.1, z), 520, 0.14, 0x9c1828);
  }

  function spawnBoltStrike(src: FoeMesh, x: number, y: number, z: number, rad = 2.65, dur = 0.95) {
    const geo = new T.RingGeometry(0.2, rad, 24);
    const mat = new T.MeshBasicMaterial({ color: 0x5ce8ff, transparent: true, opacity: 0.65, side: T.DoubleSide, depthWrite: false });
    mat.userData.ownedMat = true;
    const m = new T.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y + 0.16, z);
    S.add(m);
    boltStrikes.push({ m, x, y, z, rad, t: 0, dur, src });
    sound(1550, 0.12);
    say('⚡ صاعقة سماوية! اقفز للامساك بالبرق!', 0.9);
  }

  function spawnFoeWave(
    x: number,
    y: number,
    z: number,
    maxRad: number,
    spd: number,
    kind: 'slam' | 'slam_p2' | 'terror' | 'wind_ground',
    src: FoeMesh | null = null
  ) {
    const col = kind === 'slam_p2' ? 0xff4c18 : kind === 'slam' ? 0xff7020 : kind === 'wind_ground' ? 0xff78a2 : 0xc658ff;
    const geo = new T.RingGeometry(0.75, 1.0, 28);
    const mat = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false });
    mat.userData.ownedMat = true;
    const m = new T.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y + 0.22, z);
    m.scale.setScalar(0.5);
    S.add(m);
    foeWaves.push({ m, x, y, z, rad: 0.8, maxRad, spd, kind, hit: false, src });
  }

  function updateSpecialFoes(dt: number) {
    hazardClock += dt;
    const p = P.position;
    const h = getHeight();
    const roll = getRoll();
    const swim = isSwimming();
    // Projectiles: arrows, homing terror orbs, arcing venom flasks
    for (let i = foeShots.length - 1; i >= 0; i--) {
      const s = foeShots[i];
      s.life -= dt;
      if (s.kind === 'orb' && !s.reflected && !me.dead) {
        const isSuigetsuOrb = s.src?.u.type === 'mboss_kasumi';
        const isOboroOrb = s.src?.u.type === 'mboss_kokuen';
        const targetPt = _v1.set(p.x, p.y + 1.15, p.z);
        const distToPlayer = s.m.position.distanceTo(targetPt);
        if (isOboroOrb) {
          // Protocol §7.4 & §7.7: Curved trajectory with gentle tracking toward player (can be Perfect-Deflected)
          const want = targetPt.sub(s.m.position).normalize();
          const spd = s.v.length() || 7.4;
          const curveRate = distToPlayer > 3.0 ? 2.25 : 0.8;
          s.v.lerp(want.multiplyScalar(spd), Math.min(1, dt * curveRate)).setLength(spd);
        } else if (!isSuigetsuOrb || distToPlayer > 3.2) {
          const want = targetPt.sub(s.m.position).normalize();
          const spd = s.v.length() || 7.2;
          s.v.lerp(want.multiplyScalar(spd), Math.min(1, dt * (isSuigetsuOrb ? 1.9 : 3.0))).setLength(spd);
        }
        s.m.rotation.y += dt * (s.visual === 'tessen' ? 12 : 4);
      }
      if (s.grav) s.v.y -= s.grav * dt;
      s.m.position.addScaledVector(s.v, dt);
      if (s.kind === 'arrow' || s.kind === 'wind_blade' || s.kind === 'wind_wave' || s.kind === 'ground_wave' || s.kind === 'pistol') {
        s.m.lookAt(_v2.copy(s.m.position).add(s.v));
      }
      let done = s.life <= 0;

      // Non-homing wind blades, wind waves, ground waves & pistol bullets strictly respect walls/obstacles
      if (
        (s.kind === 'wind_blade' || s.kind === 'wind_wave' || s.kind === 'ground_wave' || s.kind === 'pistol') &&
        !done &&
        isBlocked?.(s.m.position.x, s.m.position.z, s.kind === 'pistol' ? 0.16 : 0.35, s.m.position.y)
      ) {
        burst(s.m.position, s.kind === 'pistol' ? 1100 : s.kind === 'ground_wave' ? 220 : 920, 0.07, s.kind === 'pistol' ? 0xffc864 : s.kind === 'ground_wave' ? 0xff8a30 : 0xff85a8);
        done = true;
      }

      const shotFloorY =
        s.kind === 'flask' || s.kind === 'cannon'
          ? surfaceY(s.m.position.x, s.m.position.z, Math.max(s.m.position.y + 0.35, p.y))
          : 0;
      if (s.kind === 'flask' && s.m.position.y <= shotFloorY + 0.2) {
        const fy = shotFloorY;
        spawnVenomZone(s.m.position.x, fy, s.m.position.z);
        done = true;
      } else if (s.kind === 'cannon' && s.m.position.y <= shotFloorY + 0.22) {
        const fy = shotFloorY;
        spawnSlashWave(V(s.m.position.x, fy + 0.15, s.m.position.z), 2.5, 0xff6218, 0.8);
        burst(V(s.m.position.x, fy + 0.4, s.m.position.z), 210, 0.09, 0xff6218);
        sound(140, 0.22);
        if (s.src?.u.type === 'mboss_kagaribi') {
          // Homura §7.7: Ember shell leaves a blazing fire patch on ground impact
          spawnEmberZone(s.m.position.x, fy, s.m.position.z, 2.25, 3.6);
        }
        if (!me.dead && Math.hypot(p.x - s.m.position.x, p.z - s.m.position.z) < 2.6 && Math.abs(p.y - fy) < 2.1) {
          if (!isDodgeIFrame(roll) && h < 0.4) {
            const cInt = onIncomingHit ? onIncomingHit(s.src, 'cannon', s.m.position, s.dmg * 0.72) : 'none';
            if (cInt === 'none') {
              me.hp -= s.dmg * 0.72 * (me.buffD > 0 ? 0.7 : 1);
              me.stun = Math.max(me.stun, 0.38);
              inflictPlayerStatus('burn', 38);
              if (me.hp <= 0) die();
            }
          }
        }
        done = true;
      } else if (s.reflected) {
        if (resolveAbductionProjectileAction(s.kind) === 'dissipate') {
          done = true;
        } else {
          // Check reflected projectile against enemy torso center (y + 1.15 * scale.y) instead of ground feet origin
          const hitF = foes.find((f) => {
            if (f.u.dead || (f.u.ally && f.u.ally > 0)) return false;
            const sc = f.scale.y || 1;
            _v1.set(f.position.x, f.position.y + 1.15 * sc, f.position.z);
            return _v1.distanceTo(s.m.position) < 1.2 * sc;
          });
          if (hitF) {
            dmg(hitF, s.dmg * (s.kind === 'cannon' ? 2.4 : 2.2), s.kind === 'cannon' ? 50 : 42, true);
            if (s.kind === 'orb') inflictFoeStatus(hitF, 'terror', 55);
            else if (s.kind === 'cannon') inflictFoeStatus(hitF, 'burn', 58);
            burst(s.m.position, 1500, 0.09, s.kind === 'orb' ? 0xcc64ff : s.kind === 'cannon' ? 0xff6218 : 0xffd27a);
            done = true;
          }
        }
      } else if (
        !me.dead &&
        (s.kind === 'ground_wave'
          ? h < 0.35 &&
            Math.hypot(p.x - s.m.position.x, p.z - s.m.position.z) < 1.55 &&
            Math.abs(p.y - s.m.position.y) < 1.6
          : s.m.position.distanceTo(_v1.set(p.x, p.y + 1.1, p.z)) <
            (s.kind === 'wind_wave' ? 1.38 : s.kind === 'wind_blade' ? 1.05 : s.kind === 'orb' || s.kind === 'cannon' ? 0.9 : 0.72))
      ) {
        const intercept = onIncomingHit ? onIncomingHit(s.src, s.kind, s.m.position, s.dmg) : 'none';
        if (intercept === 'evade') {
          done = true;
        } else if (intercept === 'reflect') {
          if (s.kind === 'ground_wave' || s.kind === 'pistol') {
            // Deflecting pistol shots or ground waves dissipates cleanly — NEVER raises Kurogane's posture!
            done = true;
          } else {
            s.reflected = true;
            s.life = 2.0;
            const backTarget =
              s.src && !s.src.u.dead
                ? _v2.set(s.src.position.x, s.src.position.y + 1.2 * (s.src.scale.y || 1), s.src.position.z)
                : _v2.copy(s.m.position).addScaledVector(fwd(), 8);
            s.v.copy(backTarget.sub(s.m.position).normalize().multiplyScalar(s.kind === 'arrow' ? 26 : s.kind === 'cannon' ? 22 : s.kind === 'wind_blade' || s.kind === 'wind_wave' ? 18 : 14));
          }
        } else if (intercept === 'absorb') {
          done = true;
        } else if (isDodgeIFrame(roll)) {
          // dodged cleanly
        } else if (
          me.block &&
          me.stun <= 0 &&
          (h <= 0.12 || hasSkill('mid_air_deflect')) &&
          !(s.kind === 'ground_wave' && s.src?.u.type === 'oni')
        ) {
          const airShotDeflect = h > 0.12;
          if (me.since < me.win) {
            // Deflect projectile back/dissipate cleanly and advance Deflect Chain!
            const ch = registerDeflectChain(s.m.position, airShotDeflect ? 1980 : s.kind === 'pistol' ? 2040 : 1920);
            if (airShotDeflect) setVy(Math.max(getVy(), 2.0));
            if (s.kind === 'flask') {
              // Shinobu protocol §7.5: Blocking/deflecting a venom flask shatters it in mid-air with faint residual poison
              inflictPlayerStatus('poison', 6);
              addPlayerPo(3);
              burst(s.m.position, 820, 0.08, 0x52e86a);
              sound(1240, 0.09);
              say((airShotDeflect ? 'صدّ جوي: ' : '') + 'قطعت قارورة السم — رذاذ خفيف!' + (ch >= 2 ? ` ×${ch}` : ''), 0.85);
              done = true;
            } else if (s.kind === 'wind_blade' || s.kind === 'wind_wave' || s.kind === 'ground_wave' || s.kind === 'pistol') {
              // Pistol bullets, wind blades/waves & ground shockwaves dissipate cleanly on perfect deflect
              // CRITICAL RULE: Perfect-deflecting Kurogane's pistol shots NEVER raises Kurogane's posture!
              // Takeshi's wind blades/waves raise his posture slightly on Perfect Deflect (protocol §7.5).
              if ((s.kind === 'wind_blade' || s.kind === 'wind_wave') && addFoePo && s.src && !s.src.u.dead) {
                addFoePo(s.src, s.kind === 'wind_wave' ? 14 : 10);
              }
              burst(
                s.m.position,
                s.kind === 'pistol' ? 1750 : s.kind === 'ground_wave' ? 320 : 1500,
                0.09,
                s.kind === 'pistol' ? 0xffe488 : s.kind === 'ground_wave' ? 0xff9a44 : 0xff9ab6
              );
              say(
                (airShotDeflect ? 'صدّ جوي: ' : '') +
                  (s.kind === 'pistol'
                    ? 'صددت الطلقة بصدّ مثالي!'
                    : s.kind === 'ground_wave'
                      ? 'صددت موجة الصدمة بصدّ مثالي!'
                      : s.kind === 'wind_wave' && s.dmg === 0
                        ? 'صددت هبّة المروحة بصدّ مثالي!'
                        : 'قطعت شفرة الرياح بصدّ مثالي!') +
                  (ch >= 2 ? ` ×${ch}` : ''),
                0.85
              );
              done = true;
            } else {
              s.reflected = true;
              s.life = 2.0;
              const backTarget =
                s.src && !s.src.u.dead
                  ? _v2.set(s.src.position.x, s.src.position.y + 1.2 * (s.src.scale.y || 1), s.src.position.z)
                  : _v2.copy(s.m.position).addScaledVector(fwd(), 8);
              s.v.copy(backTarget.sub(s.m.position).normalize().multiplyScalar(s.kind === 'arrow' ? 26 : s.kind === 'cannon' ? 22 : 14));
              say(
                (airShotDeflect ? 'صدّ جوي: ' : '') +
                  (s.kind === 'orb'
                    ? s.visual === 'tessen'
                      ? 'صدّيت مروحة الحرب وأعدتها!'
                      : 'صدّيت كرة الرعب وأعدتها!'
                    : s.kind === 'cannon'
                      ? 'صدّيت قذيفة المدفع وأعدتها!'
                      : 'صدّيت السهم وأعدته!') +
                  (ch >= 2 ? ` ×${ch}` : ''),
                0.95
              );
            }
          } else if (s.kind === 'wind_wave' && s.src?.u.type === 'mboss_yukitsume' && s.dmg === 0) {
            // Hayate §6.3 Fan Gust: normal block gives light pushback + zero HP damage
            addPlayerPo(12);
            const dirLen = Math.hypot(s.v.x, s.v.z) || 1;
            const nx = p.x + (s.v.x / dirLen) * 0.85;
            const nz = p.z + (s.v.z / dirLen) * 0.85;
            if (!isBlocked?.(nx, nz, 0.35, p.y) && Math.abs(surfaceY(nx, nz, p.y) - p.y) < 1.8) {
              p.x = nx;
              p.z = nz;
            }
            burst(s.m.position, 960, 0.06, 0x82f0ff);
            say('صددت هبّة المروحة!', 0.75);
            done = true;
          } else {
            addPlayerPo(s.kind === 'pistol' ? 15 : s.kind === 'ground_wave' ? 22 : s.kind === 'cannon' ? 22 : s.kind === 'wind_wave' ? 18 : s.kind === 'wind_blade' ? 14 : s.kind === 'orb' ? 16 : 12);
            if (s.kind === 'orb') inflictPlayerStatus('terror', 16);
            else if (s.kind === 'cannon') inflictPlayerStatus('burn', 12);
            else if (s.kind === 'pistol') inflictPlayerStatus('burn', 10);
            else if (s.kind === 'flask') {
              inflictPlayerStatus('poison', 16);
              say('انكسرت قارورة السم على نصلك! (تسمّم خفيف)', 0.8);
            }
            burst(
              s.m.position,
              s.kind === 'pistol' ? 980 : s.kind === 'ground_wave' ? 260 : 800,
              0.05,
              s.kind === 'flask' ? 0x52e86a : s.kind === 'pistol' ? 0xffb858 : s.kind === 'ground_wave' ? 0xff8a30 : s.kind === 'wind_blade' || s.kind === 'wind_wave' ? 0xff85a8 : undefined
            );
            done = true;
          }
        } else if (s.kind === 'wind_wave' && s.src?.u.type === 'mboss_yukitsume' && s.dmg === 0) {
          // Hayate §6.3 Fan Gust: pushes player back to control spacing with zero HP damage
          addPlayerPo(15);
          me.stun = Math.max(me.stun, 0.24);
          const dirLen = Math.hypot(s.v.x, s.v.z) || 1;
          const ux = s.v.x / dirLen;
          const uz = s.v.z / dirLen;
          for (let step = 0; step < 4; step++) {
            const nx = p.x + ux * 0.65;
            const nz = p.z + uz * 0.65;
            if (!isBlocked?.(nx, nz, 0.35, p.y) && Math.abs(surfaceY(nx, nz, p.y) - p.y) < 1.8) {
              p.x = nx;
              p.z = nz;
            } else {
              break;
            }
          }
          burst(V(p.x, p.y + 1.0, p.z), 980, 0.08, 0x82f0ff);
          say('🌪 هبّة المروحة دفعتك للخلف لتغيير المسافة!', 0.95);
          done = true;
        } else {
          me.hp -= s.dmg * (me.buffD > 0 ? 0.7 : 1);
          me.stun = Math.max(me.stun, s.kind === 'cannon' ? 0.42 : s.kind === 'ground_wave' ? 0.4 : s.kind === 'wind_wave' ? 0.34 : s.kind === 'pistol' ? 0.24 : 0.28);
          if (s.kind === 'orb') inflictPlayerStatus('terror', 38);
          else if (s.kind === 'cannon') inflictPlayerStatus('burn', 48);
          else if (s.kind === 'pistol') inflictPlayerStatus('burn', 18);
          else if (s.kind === 'ground_wave') {
            addPlayerPo(22);
            say('موجة صدمة أرضية! اقفز فوقها!', 0.9);
          } else if (s.kind === 'flask') {
            inflictPlayerStatus('poison', 45);
            spawnVenomZone(s.m.position.x, surfaceY(s.m.position.x, s.m.position.z, p.y), s.m.position.z);
          }
          burst(s.m.position, s.kind === 'orb' ? 180 : 120, 0.08, s.kind === 'orb' ? 0xcc64ff : s.kind === 'pistol' ? 0xffb848 : s.kind === 'ground_wave' ? 0xff8a30 : s.kind === 'wind_blade' || s.kind === 'wind_wave' ? 0xff78a2 : 0xff6230);
          if (me.hp <= 0) die();
          done = true;
        }
      }
      if (done) {
        S.remove(s.m);
        disposeOwned(s.m);
        foeShots.splice(i, 1);
      }
    }

    // Lingering Venom Clouds
    for (let i = venomZones.length - 1; i >= 0; i--) {
      const z = venomZones[i];
      z.life -= dt;
      const mat = z.m.material as T.MeshBasicMaterial;
      mat.opacity = Math.max(0, (z.life / z.maxLife) * 0.45);
      const pulse = 1 + Math.sin(hazardClock * 6 + i) * 0.05;
      z.m.scale.setScalar(pulse);
      if (!me.dead && h < 0.45 && !isDodgeIFrame(roll) && Math.hypot(p.x - z.x, p.z - z.z) < z.rad && Math.abs(p.y - z.y) < 1.8) {
        inflictPlayerStatus('poison', 36 * dt);
      }
      if (z.life <= 0) {
        S.remove(z.m);
        disposeOwned(z.m);
        venomZones.splice(i, 1);
      }
    }

    // Homura Scorching Ember Floor Patches (Ground Eruption & Cannon Shell Trail)
    for (let i = emberZones.length - 1; i >= 0; i--) {
      const z = emberZones[i];
      z.life -= dt;
      const mat = z.m.material as T.MeshBasicMaterial;
      mat.opacity = Math.max(0, (z.life / z.maxLife) * 0.5);
      const pulse = 1 + Math.sin(hazardClock * 8 + i * 1.7) * 0.06;
      z.m.scale.setScalar(pulse);
      if (Math.random() < dt * 5) {
        const ang = Math.random() * Math.PI * 2;
        const rr = Math.random() * z.rad * 0.72;
        burst(V(z.x + Math.cos(ang) * rr, z.y + 0.35, z.z + Math.sin(ang) * rr), 180, 0.04, 0xff6218);
      }
      if (!me.dead && h < 0.45 && !isDodgeIFrame(roll) && Math.hypot(p.x - z.x, p.z - z.z) < z.rad && Math.abs(p.y - z.y) < 1.8) {
        inflictPlayerStatus('burn', 32 * dt);
        me.hp -= 4.5 * dt * (me.buffD > 0 ? 0.7 : 1);
        if (me.hp <= 0) die();
      }
      if (z.life <= 0) {
        S.remove(z.m);
        disposeOwned(z.m);
        emberZones.splice(i, 1);
      }
    }

    // Bloodsmoke Ninjutsu Clouds
    for (let i = smokeZones.length - 1; i >= 0; i--) {
      const z = smokeZones[i];
      z.life -= dt;
      const ratio = Math.max(0, z.life / Math.max(0.1, z.maxLife));
      z.discMat.opacity = ratio * 0.48;
      for (let pi = 0; pi < z.puffMats.length; pi++) {
        z.puffMats[pi].opacity = ratio * 0.34;
      }
      const pulse = 1 + Math.sin(hazardClock * 4 + i) * 0.05;
      z.m.scale.set(pulse, 1 + (1 - ratio) * 0.22, pulse);
      z.m.rotation.y += dt * 0.18;
      if (Math.random() < dt * 8) {
        const ang = Math.random() * Math.PI * 2;
        const rr = Math.random() * z.rad * 0.75;
        burst(V(z.x + Math.cos(ang) * rr, z.y + 1.0, z.z + Math.sin(ang) * rr), 180, 0.04, 0x9c1828);
      }
      for (let fi = 0; fi < foes.length; fi++) {
        const o = foes[fi];
        const ou = o.u;
        if (ou.dead || ou.y.boss || (ou.ally && ou.ally > 0) || ou.broken > 0) continue;
        if (Math.hypot(o.position.x - z.x, o.position.z - z.z) < z.rad + 1.2 && Math.abs(o.position.y - z.y) < 3.4) {
          ou.st = 'sus';
          ou.alert = Math.min(ou.alert, 0.2);
          ou.lost = 0;
          ou.a = null;
          ou.aimKind = undefined;
          ou.queue = [];
        }
      }
      if (z.life <= 0) {
        S.remove(z.m);
        disposeOwned(z.m);
        smokeZones.splice(i, 1);
      }
    }

    // Storm Caller Sky Lightning Telegraph Strikes (catchable in mid-air!)
    for (let i = boltStrikes.length - 1; i >= 0; i--) {
      const b = boltStrikes[i];
      b.t += dt;
      const prog = Math.min(1, b.t / b.dur);
      b.m.scale.setScalar(1.15 - prog * 0.4);
      (b.m.material as T.MeshBasicMaterial).opacity = 0.35 + prog * 0.6;
      const canCatchAir = h > 0.22 || !!isSakuraDance?.();
      if (b.t >= b.dur - 0.14 && !me.dead && !me.lightning && canCatchAir && Math.hypot(p.x - b.x, p.z - b.z) < b.rad + 0.85 && Math.abs(p.y - b.y) < 3.6) {
        catchLightning(b.src, { k: skyBoltMove, done: false });
        spawnLightningBolt(V(b.x, b.y + 11, b.z), P.position.clone().setY(P.position.y + 1.3), 0x72f4ff);
        S.remove(b.m);
        disposeOwned(b.m);
        boltStrikes.splice(i, 1);
        continue;
      }
      if (b.t >= b.dur) {
        spawnLightningBolt(V(b.x, b.y + 11, b.z), V(b.x, b.y + 0.2, b.z), 0x72f4ff);
        burst(V(b.x, b.y + 0.6, b.z), 1600, 0.1, 0x6af0ff);
        sound(190, 0.26);
        if (!me.dead && Math.hypot(p.x - b.x, p.z - b.z) < b.rad + 0.65 && Math.abs(p.y - b.y) < 3.4) {
          const bInt = onIncomingHit ? onIncomingHit(b.src, 'bolt', V(p.x, p.y + 1.2, p.z), 24 * (swim ? 1.35 : 1)) : 'none';
          if (bInt !== 'none') {
            // Handled by Mist Raven (Aged/Great) or Lilac Umbrella
          } else if (h > 0.22 || !!isSakuraDance?.()) {
            catchLightning(b.src, { k: skyBoltMove, done: false });
          } else if (!isDodgeIFrame(roll)) {
            me.hp -= 24 * (swim ? 1.35 : 1) * (me.buffD > 0 ? 0.7 : 1);
            me.stun = Math.max(me.stun, 0.45);
            inflictPlayerStatus('lightning', 65);
            if (me.hp <= 0) die();
          }
        }
        S.remove(b.m);
        disposeOwned(b.m);
        boltStrikes.splice(i, 1);
      }
    }

    // Expanding Ground Waves (Colossus Magma Slam & Wraith Terror Pulse)
    for (let i = foeWaves.length - 1; i >= 0; i--) {
      const wv = foeWaves[i];
      wv.rad += wv.spd * dt;
      wv.m.scale.setScalar(wv.rad);
      (wv.m.material as T.MeshBasicMaterial).opacity = Math.max(0, 1 - wv.rad / wv.maxRad) * 0.85;
      const distP = Math.hypot(p.x - wv.x, p.z - wv.z);
      if (!wv.hit && !me.dead && Math.abs(distP - wv.rad) < 0.85 && Math.abs(p.y - wv.y) < 2.0 && hasWaveLOS(wv.x, wv.z, wv.y, p.x, p.z, p.y)) {
        if (wv.kind === 'slam' || wv.kind === 'slam_p2' || wv.kind === 'wind_ground') {
          // Jump over the shockwave to dodge cleanly, or block/evade via Umbrella/Mist Raven!
          if (h < 0.35 && !isDodgeIFrame(roll)) {
            wv.hit = true;
            const dmgWave = wv.kind === 'slam_p2' ? 28 : wv.kind === 'wind_ground' ? 20 : 24;
            const poWave = wv.kind === 'slam_p2' ? 28 : wv.kind === 'wind_ground' ? 20 : 24;
            const colWave = wv.kind === 'slam_p2' ? 0xff4c18 : wv.kind === 'wind_ground' ? 0xff78a2 : 0xff7020;
            const wInt = onIncomingHit ? onIncomingHit(wv.src, wv.kind, V(p.x, p.y + 0.6, p.z), dmgWave) : 'none';
            if (wInt === 'none') {
              me.hp -= dmgWave * (me.buffD > 0 ? 0.7 : 1);
              me.stun = Math.max(me.stun, wv.kind === 'slam_p2' ? 0.54 : wv.kind === 'wind_ground' ? 0.36 : 0.48);
              addPlayerPo(poWave);
              burst(V(p.x, p.y + 0.5, p.z), 140, 0.09, colWave);
              say(wv.kind === 'wind_ground' ? 'موجة رياح أرضية! اقفز فوقها!' : 'موجة ارتطام! اقفز فوقها!', 0.9);
              if (me.hp <= 0) die();
            }
          }
        } else {
          if (!isDodgeIFrame(roll)) {
            wv.hit = true;
            const tInt = onIncomingHit ? onIncomingHit(wv.src, 'terror', V(p.x, p.y + 1.0, p.z), 12) : 'none';
            if (tInt === 'none') {
              me.hp -= 12 * (me.buffD > 0 ? 0.7 : 1);
              inflictPlayerStatus('terror', 42);
              burst(V(p.x, p.y + 1.0, p.z), 190, 0.07, 0xc864ff);
              if (me.hp <= 0) die();
            }
          }
        }
      }
      if (wv.rad >= wv.maxRad) {
        S.remove(wv.m);
        disposeOwned(wv.m);
        foeWaves.splice(i, 1);
      }
    }
  }

  return {
    foeShots,
    smokeZones,
    venomZones,
    emberZones,
    clearSpecialHazards,
    spawnFoeShot,
    spawnVenomZone,
    spawnEmberZone,
    spawnSmokeZone,
    spawnBoltStrike,
    spawnFoeWave,
    updateSpecialFoes,
  };
}
