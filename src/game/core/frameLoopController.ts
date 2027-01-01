import * as T from 'three';
import { clamp, turn, V, regionAt, type ClimbZone, type WorldCtx } from '../world/world';
import type { FoeMesh } from '../combat/combat';
import {
  findWallHugTarget as findWallHugHelper,
  stepWallHugMovement as stepWallHugImpl,
  type CoverWorldView,
  type WallHugTarget,
} from '../enemies/stealthAndAI';
import type { CombatArtId } from '../skills/combatArts';
import type { ArenaSession } from '../combat/arenaController';
import type { SaveState } from '../narrative/narrative';
import { unlockLore } from '../narrative/narrative';
import { BAG } from '../skills/economy';
import type { SimTimerScheduler } from '../combat/combatIntegrity';
import type { BossObservedAction } from '../enemies/bosses/bossCombatAI';
import type { ObservedPlayerAction } from '../enemies/stealthAndAI';

export interface FrameLoopPlayerState {
  hp: number;
  max: number;
  dead: number;
  stun: number;
  block: boolean;
  inv: number;
  buffA: number;
  buffD: number;
  a: {
    k: { w: number; a: number; r: number; counterKind?: string; peril?: number };
    t: number;
    artId?: CombatArtId;
    stepTag?: string;
    flipDir?: 1 | -1;
    spinCount?: number;
    stage?: number;
    sheathe?: boolean;
    bareHand?: boolean;
    shadowFall?: boolean;
    fromAir?: boolean;
  } | null;
  artSeq: unknown;
  artCharge: { id: string; t: number } | null;
  actAnim: { kind: string; t: number; dur: number } | null;
  umbrella: { spinCd: number } | null;
  sweepReady: { f: FoeMesh } | null;
  lightning: unknown;
  mistStance: unknown;
  statuses: {
    poison: { active: number };
    burn: { active: number };
    lightning: { active: number };
  };
}

export interface FrameLoopLedgeState {
  nx: number;
  nz: number;
  tx: number;
  tz: number;
  px: number;
  pz: number;
  topY: number;
  along: number;
  minAlong: number;
  maxAlong: number;
}

export interface FrameLoopControllerContext {
  $: (id: string) => HTMLElement;
  setHidden: (el: HTMLElement | null, hidden: boolean) => void;
  setText: (el: HTMLElement | null, text: string) => void;
  setPct: (el: HTMLElement | null, pct: number) => void;
  setCls: (el: HTMLElement | null, cls: string, on: boolean) => void;
  mountEl: HTMLElement;
  R: Pick<T.WebGLRenderer, 'render' | 'dispose' | 'domElement'>;
  S: T.Scene;
  C: T.PerspectiveCamera;
  moon: T.DirectionalLight;
  disc: T.Object3D;
  leaves: T.Object3D;
  lp: Float32Array;
  lg: T.BufferGeometry;
  P: T.Object3D;
  pivot: T.Group;
  torso: T.Group;
  head: T.Object3D;
  cape: T.Object3D;
  kat: T.Object3D;
  L: { h: T.Object3D; k: T.Object3D }[];
  A: { s: T.Object3D; e: T.Object3D }[];
  mark: T.Object3D;
  look: T.Vector3;
  pswBladeMat: T.MeshStandardMaterial | null;
  w: Pick<
    WorldCtx,
    'ceilings' | 'floorAt' | 'groundYAt' | 'waterAtAt' | 'blocked' | 'wallHit' | 'findClimb' | 'updateLights' | 'updateRegionStreaming' | 'applyAtmosphere' | 'disposeWorld'
  > & {
    findLedge: (x: number, z: number, y: number) => FrameLoopLedgeState | null;
  };
  coverWorldView: CoverWorldView;
  sv: SaveState;
  keys: Record<string, number>;
  shots: { m: T.Mesh }[];
  pendingTimers: Set<ReturnType<typeof setTimeout>>;
  simTimers: Pick<SimTimerScheduler, 'step' | 'clearAll'>;
  getPlayer: () => FrameLoopPlayerState;
  getFoes: () => FoeMesh[];
  getArenaSession: () => ArenaSession<FoeMesh> | null;
  isDestroyed: () => boolean;
  setDestroyed: (v: boolean) => void;
  isTitleMode: () => boolean;
  isPaused: () => boolean;
  isExternalPause: () => boolean;
  getStop: () => number;
  setStop: (v: number) => void;
  addSimTime: (dt: number) => void;
  getJx: () => number;
  getJy: () => number;
  getYaw: () => number;
  setYaw: (v: number) => void;
  getPitch: () => number;
  setPitch: (v: number) => void;
  getDist: () => number;
  getCd: () => number;
  setCd: (v: number) => void;
  getQuality: () => number;
  setQ: (n: number) => void;
  isManualQuality: () => boolean;
  getTarget: () => FoeMesh | null;
  lock: (f: FoeMesh | null) => void;
  isSprinting: () => boolean;
  isSneaking: () => boolean;
  setSneak: (v: boolean) => void;
  isJumpHeld: () => boolean;
  isDiveHeld: () => boolean;
  getRoll: () => number;
  setRoll: (v: number) => void;
  getRx: () => number;
  setRx: (v: number) => void;
  getRz: () => number;
  setRz: (v: number) => void;
  getCool: () => number;
  setCool: (v: number) => void;
  getVy: () => number;
  setVy: (v: number) => void;
  getVx: () => number;
  setVx: (v: number) => void;
  getVz: () => number;
  setVz: (v: number) => void;
  getHeight: () => number;
  setHeight: (v: number) => void;
  getBase: () => number;
  setBase: (v: number) => void;
  getLand: () => number;
  setLand: (v: number) => void;
  isHeavyLand: () => boolean;
  getStam: () => number;
  setStam: (v: number) => void;
  getRest: () => number;
  setRest: (v: number) => void;
  getJumpQ: () => number;
  setJumpQ: (v: number) => void;
  getDodgeQ: () => number;
  setDodgeQ: (v: number) => void;
  getHeal: () => number;
  getMove: () => unknown;
  getTool: () => { i: number; t: number } | null;
  setTool: (v: null) => void;
  isSwimming: () => boolean;
  setSwimming: (v: boolean) => void;
  isDiving: () => boolean;
  setDiving: (v: boolean) => void;
  getOxy: () => number;
  setOxy: (v: number) => void;
  setFallPeakY: (v: number) => void;
  isJumpStompDone: () => boolean;
  getWallJumpCd: () => number;
  setWallJumpCd: (v: number) => void;
  getNearWall: () => { nx: number; nz: number; topY: number; dist: number } | null;
  setNearWall: (v: { nx: number; nz: number; topY: number; dist: number } | null) => void;
  getNearHugWall: () => WallHugTarget | null;
  setNearHugWall: (v: WallHugTarget | null) => void;
  getWallHug: () => WallHugTarget | null;
  getWallHugPull: () => number;
  setWallHugPull: (v: number) => void;
  getWallHugPeek: () => number;
  setWallHugPeek: (v: number) => void;
  getWallHugCd: () => number;
  setWallHugCd: (v: number) => void;
  getLedge: () => FrameLoopLedgeState | null;
  setLedge: (v: FrameLoopLedgeState | null) => void;
  getLedgeCd: () => number;
  setLedgeCd: (v: number) => void;
  getClimb: () => { def: ClimbZone; y: number } | null;
  setClimb: (v: { def: ClimbZone; y: number } | null) => void;
  getClimbCd: () => number;
  setClimbCd: (v: number) => void;
  wasCamUnderwater: () => boolean;
  setWasCamUnderwater: (v: boolean) => void;
  getShake: () => number;
  setShake: (v: number) => void;
  isLightEnding: () => boolean;
  hasSkill: (id: string) => boolean;
  hasRelic: (id: string) => boolean;
  hasMibu: () => boolean;
  qty: (id: string) => number;
  persist: () => void;
  hud: () => void;
  say: (text: string, dur?: number) => void;
  sound: (freq: number, dur: number) => void;
  burst: (pt: T.Vector3, freq: number, pwr: number, col?: number) => void;
  die: (reason?: string) => void;
  guardUp: () => void;
  closeUmbrella: (withPushback?: boolean) => void;
  detachWallHug: (cd?: number) => void;
  travel: (x: number, y: number, z: number, d: number, arc: number) => void;
  doSweepKick: (f: FoeMesh) => void;
  doHeadStomp: (f: FoeMesh) => void;
  observeCombatPattern: (action: ObservedPlayerAction, focus?: FoeMesh | null) => void;
  observeBossAction: (action: BossObservedAction, focus?: FoeMesh | null) => void;
  explore: (dt: number, m: number, dir: number) => void;
  fightTick: (dt: number) => void;
  updateArtWaves: (dt: number) => void;
  updateSpecialFoes: (dt: number) => void;
  updateArena: (dt: number) => void;
  updateStatuses: (dt: number) => void;
  stealthTick: () => void;
  gearTick: (dt: number) => void;
  questsTick: (t: number) => void;
  mapTick: () => void;
  clearSpecialHazards: () => void;
  clearArtWaves: () => void;
  disposeVfx: () => void;
  disposeAudio: () => void;
  unbindUtilityButtons: () => void;
  disposeInput: () => void;
  now?: () => number;
  requestFrame?: (cb: (ts: number) => void) => number;
  cancelFrame?: (id: number) => void;
}

export interface FrameLoopController {
  loop: (nowMs: number) => void;
  start: () => void;
  dispose: () => void;
  resetPlaceBanner: () => void;
}

export function createFrameLoopController(ctx: FrameLoopControllerContext): FrameLoopController {
  const {
    $,
    setHidden,
    setText,
    setPct,
    setCls,
    mountEl,
    R,
    S,
    C,
    moon,
    disc,
    leaves,
    lp,
    lg,
    P,
    pivot,
    torso,
    head,
    cape,
    kat,
    L,
    A,
    mark,
    look,
    pswBladeMat,
    w,
    coverWorldView,
    sv,
    keys,
    shots,
    pendingTimers,
    simTimers,
    getPlayer,
    getFoes,
    getArenaSession,
    isDestroyed,
    setDestroyed,
    isTitleMode,
    isPaused,
    isExternalPause,
    getStop,
    setStop,
    addSimTime,
    getJx,
    getJy,
    getYaw,
    setYaw,
    getPitch,
    setPitch,
    getDist,
    getCd,
    setCd,
    getQuality,
    setQ,
    isManualQuality,
    getTarget,
    lock,
    isSprinting,
    isSneaking,
    setSneak,
    isJumpHeld,
    isDiveHeld,
    getRoll,
    setRoll,
    getRx,
    setRx,
    getRz,
    setRz,
    getCool,
    setCool,
    getVy,
    setVy,
    getVx,
    setVx,
    getVz,
    setVz,
    getHeight,
    setHeight,
    getBase,
    setBase,
    getLand,
    setLand,
    isHeavyLand,
    getStam,
    setStam,
    getRest,
    setRest,
    getJumpQ,
    setJumpQ,
    getDodgeQ,
    setDodgeQ,
    getHeal,
    getMove,
    getTool,
    setTool,
    isSwimming,
    setSwimming,
    isDiving,
    setDiving,
    getOxy,
    setOxy,
    setFallPeakY,
    isJumpStompDone,
    getWallJumpCd,
    setWallJumpCd,
    getNearWall,
    setNearWall,
    getNearHugWall,
    setNearHugWall,
    getWallHug,
    getWallHugPull,
    setWallHugPull,
    getWallHugPeek,
    setWallHugPeek,
    getWallHugCd,
    setWallHugCd,
    getLedge,
    setLedge,
    getLedgeCd,
    setLedgeCd,
    getClimb,
    setClimb,
    getClimbCd,
    setClimbCd,
    wasCamUnderwater: getWasCamUnderwater,
    setWasCamUnderwater,
    getShake,
    setShake,
    isLightEnding,
    hasSkill: has,
    hasRelic,
    hasMibu,
    qty,
    persist,
    hud,
    say,
    sound,
    burst,
    die,
    guardUp,
    closeUmbrella,
    detachWallHug,
    travel,
    doSweepKick,
    doHeadStomp,
    observeCombatPattern,
    observeBossAction,
    explore,
    fightTick,
    updateArtWaves,
    updateSpecialFoes,
    updateArena,
    updateStatuses,
    stealthTick,
    gearTick,
    questsTick,
    mapTick,
    clearSpecialHazards,
    clearArtWaves,
    disposeVfx,
    disposeAudio,
    unbindUtilityButtons,
    disposeInput,
  } = ctx;

  const getNow = ctx.now || (() => performance.now());
  const raf = ctx.requestFrame || ((cb: (ts: number) => void) => globalThis.requestAnimationFrame(cb));
  const cRaf = ctx.cancelFrame || ((id: number) => globalThis.cancelAnimationFrame(id));

  let leafFrame = 0;
  let placeOpLast = '';
  let place = '';
  let pt = 0;
  let last = getNow();
  let ph = 0;
  let climbPh = 0;
  let fr = 0;
  let acc = 0;
  let saveClock = 0;
  let wallCamShift = 0;
  const tmp = new T.Vector3();
  let rafId = 0;

  function loop(nowMs: number) {
    if (isDestroyed()) return;
    rafId = raf(loop);
    if (isTitleMode()) {
      const realT = Math.min((nowMs - last) / 1000, 0.05);
      last = nowMs;
      const t = nowMs / 1000;
      const ang = Math.sin(t * 0.14) * 0.55;
      const cx = Math.sin(ang) * 16.5;
      const cz = 158 + Math.cos(ang) * 11.5;
      C.position.set(cx, 5.4 + Math.sin(t * 0.25) * 0.45, cz);
      C.lookAt(0, 2.2, 136);
      moon.position.set(-25, 42, 174);
      moon.target.position.set(0, 0, 145);
      disc.position.set(-90, 95, -60);
      w.updateRegionStreaming(0, 145);
      w.updateLights(0, 145);
      if ((leafFrame++ & 1) === 0) {
        const sway = Math.sin(t) * realT * 0.9;
        const drop = realT * 1.2;
        for (let i = 0; i < 900; i += 3) {
          lp[i + 1] -= drop;
          lp[i] += i & 1 ? sway : -sway;
          if (lp[i + 1] < 0) lp[i + 1] = 10;
        }
        lg.attributes.position.needsUpdate = true;
      }
      leaves.position.set(0, 0, 148);
      R.render(S, C);
      return;
    }
    if (isPaused() || isExternalPause()) {
      last = nowMs;
      return;
    }
    const me = getPlayer();
    const foes = getFoes();
    const arenaSession = getArenaSession();
    const real = Math.max(0, (nowMs - last) / 1000);
    const nextStop = getStop() - real;
    setStop(nextStop);
    const dt = Math.min(real, 0.05) * (nextStop > 0 ? 0.08 : 1);
    const t = nowMs / 1000;
    last = nowMs;
    addSimTime(dt);
    if (real > 0 && real < 0.5 && !me.dead) {
      sv.playtimeSec = (sv.playtimeSec || 0) + real;
      saveClock += real;
      if (saveClock >= 15) {
        saveClock = 0;
        persist();
      }
    }
    const p = P.position;
    let yaw = getYaw();
    let pitch = getPitch();
    const dist = getDist();
    let cd = getCd();
    let roll = getRoll();
    let rx = getRx();
    let rz = getRz();
    let cool = getCool();
    let vy = getVy();
    let vx = getVx();
    let vz = getVz();
    let h = getHeight();
    let base = getBase();
    let land = getLand();
    let heavyLand = isHeavyLand();
    let stam = getStam();
    let rest = getRest();
    let jumpQ = getJumpQ();
    let dodgeQ = getDodgeQ();
    const heal = getHeal();
    const move = getMove();
    const tool = getTool();
    let swim = isSwimming();
    let dive = isDiving();
    let oxy = getOxy();
    const jumpHeld = isJumpHeld();
    const diveHeld = isDiveHeld();
    const jumpStompDone = isJumpStompDone();
    let wallJumpCd = getWallJumpCd();
    let ledge = getLedge();
    let ledgeCd = getLedgeCd();
    let climb = getClimb();
    let climbCd = getClimbCd();
    const wallHug = getWallHug();
    let wallHugPull = getWallHugPull();
    let wallHugPeek = getWallHugPeek();
    let wallHugCd = getWallHugCd();
    const target = getTarget();

    const mx = getJx() + (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0);
    const my = getJy() + (keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0);
    let m = Math.min(1, Math.hypot(mx, my));
    if (m < 0.12) m = 0;
    if (keys.KeyV) m *= 0.5;
    const dir = Math.atan2(mx * Math.cos(yaw) + my * Math.sin(yaw), -mx * Math.sin(yaw) + my * Math.cos(yaw));
    const fast = !!(isSprinting() || keys.ShiftLeft) && m > 0 && roll < 0 && !me.a && !me.block && !me.umbrella;

    if (target && Math.hypot(target.position.x - p.x, target.position.z - p.z) > 24) lock(null);
    const face = target ? Math.atan2(target.position.x - p.x, target.position.z - p.z) : 0;
    cool -= dt;
    jumpQ -= dt;
    dodgeQ -= dt;
    land -= dt;
    rest -= dt;
    wallJumpCd -= dt;
    ledgeCd -= dt;
    climbCd -= dt;
    wallHugCd -= dt;
    const spend = (n: number) => {
      stam = Math.max(0, stam - n);
      rest = 0.6;
    };

    // Detect wall contacts, climbable ivy/ladders, and grabbable ledges
    const nearWall = h > 0.25 && !swim && !ledge && !climb && !move && !me.dead ? w.wallHit(p.x, p.z, p.y, 0.58) : null;
    setNearWall(nearWall);
    const nearHugWall =
      !wallHug && wallHugCd <= 0 && !h && !swim && !ledge && !climb && !move && !me.dead && !me.a && roll < 0 && !tool
        ? findWallHugHelper(p.x, p.y, p.z, coverWorldView, 1.1, 0.42)
        : null;
    setNearHugWall(nearHugWall);
    if (!move && !me.dead && !me.a && roll < 0) {
      if (!climb && !ledge && !swim && climbCd <= 0) {
        const cl = w.findClimb(p.x, p.z, p.y);
        if (cl && ((m > 0.2 && -Math.sin(dir) * cl.nx - Math.cos(dir) * cl.nz > 0.2) || (h > 0.15 && p.y < cl.topY - 0.3))) {
          climb = { def: cl, y: clamp(p.y, cl.botY + 0.05, cl.topY - 0.25) };
          h = vy = vx = vz = 0;
          setSneak(false);
          guardUp();
        }
      }
      if (!ledge && !climb && !swim && ledgeCd <= 0 && h > 0.1 && vy < 4.5) {
        const lgHit = w.findLedge(p.x, p.z, p.y);
        if (lgHit) {
          ledge = lgHit;
          h = vy = vx = vz = 0;
          setSneak(false);
          guardUp();
          p.set(lgHit.px, lgHit.topY - 1.55, lgHit.pz);
        }
      }
    }

    if (dodgeQ > 0 && !me.dead && me.stun <= 0 && (!me.a || me.a.t > me.a.k.w + me.a.k.a) && roll < 0 && !h && !climb && !swim && cool <= 0 && stam >= 10) {
      if (ledge) {
        ledge = null;
        ledgeCd = 0.4;
        vy = -1.6;
        base = w.floorAt(p.x, p.z, p.y);
        h = Math.max(0.01, p.y - base);
        dodgeQ = 0;
      } else {
        if (wallHug) detachWallHug(0.28);
        const thrustIncoming = foes.some((f) => !f.u.dead && f.u.a?.k.peril === 3 && f.position.distanceTo(P.position) < f.u.reach + 2);
        const a = m ? dir : thrustIncoming ? P.rotation.y : P.rotation.y + Math.PI;
        rx = Math.sin(a);
        rz = Math.cos(a);
        if (m || thrustIncoming) P.rotation.y = a;
        roll = 0;
        observeCombatPattern('dodge');
        if (tool && tool.i === 3 && tool.t >= 0.32) {
          setTool(null);
          torso.rotation.x = torso.rotation.y = 0;
          hud();
        }
        me.a = null;
        me.artSeq = null;
        me.artCharge = null;
        closeUmbrella(false);
        dodgeQ = 0;
        if (me.statuses.burn.active > 0) {
          me.statuses.burn.active = Math.max(0, me.statuses.burn.active - 1.2);
          say('دحرجة خفّفت الاحتراق!', 0.75);
        }
        spend(hasRelic('mboss_aokiba') ? 18.7 : 22);
      }
    }
    if (jumpQ > 0 && h > 0.12 && me.sweepReady && !me.dead && !swim) {
      jumpQ = 0;
      doSweepKick(me.sweepReady.f);
    } else if (jumpQ > 0 && h > 0.28 && !jumpStompDone && !me.dead && !swim && !me.a && me.stun <= 0) {
      const stompFoe = foes.find(
        (fn) =>
          !fn.u.dead &&
          !(fn.u.ally && fn.u.ally > 0) &&
          Math.hypot(fn.position.x - p.x, fn.position.z - p.z) < 2.2 * fn.scale.x &&
          p.y >= fn.position.y + 0.3 &&
          p.y <= fn.position.y + 2.8 * fn.scale.y
      );
      if (stompFoe) {
        jumpQ = 0;
        doHeadStomp(stompFoe);
      }
    }
    // Wall Jump when airborne beside any vertical wall
    if (jumpQ > 0 && nearWall && wallJumpCd <= 0 && !me.a && !me.dead && me.stun <= 0 && stam >= 8) {
      vy = 6.9;
      vx = nearWall.nx * 7.2;
      vz = nearWall.nz * 7.2;
      P.rotation.y = Math.atan2(nearWall.nx, nearWall.nz);
      setFallPeakY(p.y);
      wallJumpCd = 0.24;
      jumpQ = 0;
      spend(10);
      burst(V(p.x, p.y + 0.9, p.z), 520, 0.05, 0xd9d3c4);
      say('قفزة جدار!', 0.65);
    }
    if (jumpQ > 0 && !me.a && !me.dead && me.stun <= 0 && !h && !ledge && !climb && !swim && roll < 0 && stam >= 5) {
      if (wallHug) detachWallHug(0.28);
      vy = 6.2;
      h = 0.001;
      setFallPeakY(p.y);
      jumpQ = 0;
      observeBossAction('jump');
      spend(12);
    }
    if (rest < 0) stam = Math.min(100, stam + 28 * dt);

    let want = m ? (fast ? 7.8 : m < 0.65 ? 1.9 : 4.6) : 0;
    if (me.statuses.poison.active > 0) want *= 0.88;
    if (me.statuses.lightning.active > 0) want *= 0.75;
    if (isSneaking()) {
      if (fast || h || swim) setSneak(false);
      else want = Math.min(want, 2);
    }
    if (heal > 0) want = Math.min(want, 1.2);
    if (me.a || me.stun > 0 || me.dead) want = 0;
    else if (me.block || me.umbrella) want = Math.min(want, 2.0);

    const activeWallHug = getWallHug();
    if (activeWallHug && (move || me.dead || me.stun > 0 || me.a || tool || fast || h > 0.35 || swim || ledge || climb || roll >= 0)) {
      detachWallHug(0.22);
    }
    const currentWallHug = getWallHug();
    if (currentWallHug && !move) {
      // Sekiro-style back-to-wall cling, lateral slide along wall face, and corner peek
      P.rotation.y = turn(P.rotation.y, Math.atan2(currentWallHug.nx, currentWallHug.nz), dt * 18);
      const inX = m > 0.05 ? Math.sin(dir) * m : 0;
      const inZ = m > 0.05 ? Math.cos(dir) * m : 0;
      const res = stepWallHugHelper(currentWallHug, inX, inZ, dt, wallHugPull);
      wallHugPull = res.pullTimer;
      wallHugPeek = res.cornerPeek;
      if (res.detach) {
        detachWallHug(0.28);
      } else {
        currentWallHug.along = res.along;
        currentWallHug.anchorX = res.x;
        currentWallHug.anchorZ = res.z;
        const canStep = !w.blocked(res.x, res.z, 0.24, p.y);
        if (canStep) {
          p.x += (res.x - p.x) * Math.min(1, dt * 18);
          p.z += (res.z - p.z) * Math.min(1, dt * 18);
        }
        vx = res.slideSpeed * (currentWallHug.axis === 'x' ? 1 : 0);
        vz = res.slideSpeed * (currentWallHug.axis === 'z' ? 1 : 0);
      }
    } else if (ledge && !move) {
      P.rotation.y = turn(P.rotation.y, Math.atan2(-ledge.nx, -ledge.nz), dt * 16);
      const shim = (Math.sin(dir) * ledge.tx + Math.cos(dir) * ledge.tz) * m;
      const intoWall = (Math.sin(dir) * -ledge.nx + Math.cos(dir) * -ledge.nz) * m;
      ledge.along = clamp(ledge.along + shim * 2.2 * dt, ledge.minAlong, ledge.maxAlong);
      const lxPos = ledge.tx !== 0 ? ledge.along : ledge.px;
      const lzPos = ledge.tz !== 0 ? ledge.along : ledge.pz;
      p.set(lxPos, ledge.topY - 1.55, lzPos);
      vx = shim * 2.2 * ledge.tx;
      vz = shim * 2.2 * ledge.tz;
      if (jumpQ > 0 || intoWall > 0.6) {
        jumpQ = 0;
        const dxTop = p.x - ledge.nx * 0.95;
        const dzTop = p.z - ledge.nz * 0.95;
        travel(dxTop, ledge.topY, dzTop, 0.36, 0.35);
        ledge = getLedge();
        climb = getClimb();
        swim = isSwimming();
        dive = isDiving();
        roll = getRoll();
        sound(320, 0.1);
      }
    } else if (climb && !move) {
      const cl = climb.def;
      P.rotation.y = turn(P.rotation.y, Math.atan2(-cl.nx, -cl.nz), dt * 16);
      const upDir = -my;
      const sideDir = mx;
      const vClimb = Math.abs(upDir) > 0.15 ? upDir * 3.1 : 0;
      climb.y = clamp(climb.y + vClimb * dt, cl.botY, cl.topY);
      climbPh += Math.abs(vClimb) * dt * 3.2;
      const alongX = Math.abs(cl.nx) < 0.5;
      const cxMid = clamp(p.x + (alongX ? sideDir * 1.4 * dt : 0), cl.x0 - 0.1, cl.x1 + 0.1);
      const czMid = clamp(p.z + (!alongX ? sideDir * 1.4 * dt : 0), cl.z0 - 0.1, cl.z1 + 0.1);
      p.set(
        alongX ? cxMid : (cl.x0 + cl.x1) / 2 + cl.nx * 0.35,
        climb.y,
        alongX ? (cl.z0 + cl.z1) / 2 + cl.nz * 0.35 : czMid
      );
      vx = vz = 0;
      if (climb.y >= cl.topY - 0.08 && upDir > 0.15) {
        travel(p.x - cl.nx * 0.95, cl.topY, p.z - cl.nz * 0.95, 0.36, 0.3);
        ledge = getLedge();
        climb = getClimb();
        swim = isSwimming();
        dive = isDiving();
        roll = getRoll();
        climbCd = 0.55;
        sound(320, 0.1);
      } else if (climb.y <= cl.botY + 0.08 && upDir < -0.15) {
        climb = null;
        climbCd = 0.35;
        base = w.floorAt(p.x, p.z, p.y);
        h = Math.max(0, p.y - base);
      } else if (jumpQ > 0) {
        jumpQ = 0;
        vy = 6.2;
        vx = cl.nx * 5.6;
        vz = cl.nz * 5.6;
        P.rotation.y = Math.atan2(cl.nx, cl.nz);
        base = w.floorAt(p.x, p.z, p.y);
        h = Math.max(0.01, p.y - base);
        setFallPeakY(p.y);
        climb = null;
        climbCd = 0.35;
        spend(10);
        sound(420, 0.1);
      }
    } else if (swim && !move) {
      const swimSpd = m ? (fast ? 5.8 : 3.9) : 0;
      if (m && !me.a && !me.dead) {
        P.rotation.y = turn(P.rotation.y, target && !fast ? face : dir, dt * 8);
      } else if (target) {
        P.rotation.y = turn(P.rotation.y, face, dt * 8);
      }
      const kSw = Math.min(1, dt * 6);
      vx += (Math.sin(dir) * swimSpd - vx) * kSw;
      vz += (Math.cos(dir) * swimSpd - vz) * kSw;
      if (!w.blocked(p.x + vx * dt, p.z, 0.35, p.y)) p.x += vx * dt;
      else vx = 0;
      if (!w.blocked(p.x, p.z + vz * dt, 0.35, p.y)) p.z += vz * dt;
      else vz = 0;

      const wz2 = w.waterAtAt(p.x, p.z);
      const gy2 = w.floorAt(p.x, p.z, p.y);
      if (!wz2 || gy2 >= wz2.y - 0.72) {
        swim = dive = false;
        base = gy2;
        p.y = base;
        h = vy = 0;
      } else {
        const surfY = wz2.y - 1.1;
        let maxSwimY = wz2.y - 0.72;
        for (const c of w.ceilings) {
          if (p.x > c[0] - 0.35 && p.x < c[1] + 0.35 && p.z > c[2] - 0.35 && p.z < c[3] + 0.35) {
            maxSwimY = Math.min(maxSwimY, c[4] - 1.42);
          }
        }
        const nearShore = !w.waterAtAt(p.x + Math.sin(dir) * 1.15, p.z + Math.cos(dir) * 1.15);
        if ((jumpHeld || jumpQ > 0) && p.y >= surfY - 0.25 && (nearShore || gy2 > wz2.y - 1.4)) {
          jumpQ = 0;
          swim = dive = false;
          vy = 6.5;
          base = gy2;
          h = Math.max(0.15, wz2.y - 0.9 - base);
          p.y = base + h;
          vx = Math.sin(dir) * 4.5;
          vz = Math.cos(dir) * 4.5;
          burst(V(p.x, wz2.y, p.z), 360, 0.04, 0x6ce8ff);
        } else {
          if (jumpHeld || jumpQ > 0) {
            vy += (5.2 - vy) * Math.min(1, dt * 8);
            jumpQ = 0;
          } else if (diveHeld && hasMibu()) {
            vy += (-4.6 - vy) * Math.min(1, dt * 8);
          } else if (p.y > surfY - 0.28 || !hasMibu()) {
            vy += ((surfY - p.y) * 5 - vy) * Math.min(1, dt * 6);
          } else {
            vy *= Math.exp(-dt * 6);
          }
          const minDiveY = hasMibu() ? gy2 + 0.06 : surfY - 0.25;
          p.y = clamp(p.y + vy * dt, minDiveY, maxSwimY);
          base = p.y;
          h = 0;
          dive = hasMibu() && p.y < wz2.y - 1.38;
        }
      }
      if (dive) {
        if (hasMibu()) {
          oxy = 100;
        } else {
          oxy = Math.max(0, oxy - (has('quiet') ? 3.1 : 4.1) * (hasRelic('rare_grotto') ? 0.7 : 1) * dt);
          if (oxy <= 0 && !me.dead) {
            me.hp -= 10 * dt;
            if (Math.random() < dt * 2) say('نفد الأكسجين! اصعد فورًا!', 0.6);
            if (me.hp <= 0) die();
          }
        }
      } else {
        oxy = Math.min(100, oxy + 36 * dt);
      }
    } else {
      oxy = Math.min(100, oxy + 38 * dt);
      if (roll >= 0) {
        roll += dt / 0.55;
        const v = 10 * (1 - roll * 0.7);
        vx = rx * v;
        vz = rz * v;
        if (roll >= 1) {
          roll = -1;
          cool = 0.15;
          vx *= 0.4;
          vz *= 0.4;
        }
      } else {
        if (m && !me.a && !me.dead) {
          const f = target && !fast ? face : dir;
          P.rotation.y = turn(P.rotation.y, f, dt * (h ? 4 : fast ? 8 : 14));
        } else if (target) {
          P.rotation.y = turn(P.rotation.y, face, dt * 10);
        }
        if (land > 0) want *= heavyLand ? 0.28 : 0.5;
        const k = Math.min(1, dt * (h ? 2 : m ? 9 : 12));
        vx += (Math.sin(dir) * want - vx) * k;
        vz += (Math.cos(dir) * want - vz) * k;
      }
      if (!w.blocked(p.x + vx * dt, p.z, 0.35, p.y)) p.x += vx * dt;
      else vx = 0;
      if (!w.blocked(p.x, p.z + vz * dt, 0.35, p.y)) p.z += vz * dt;
      else vz = 0;
    }

    setRoll(roll);
    setRx(rx);
    setRz(rz);
    setCool(cool);
    setVy(vy);
    setVx(vx);
    setVz(vz);
    setHeight(h);
    setBase(base);
    setLand(land);
    setStam(stam);
    setRest(rest);
    setJumpQ(jumpQ);
    setDodgeQ(dodgeQ);
    setSwimming(swim);
    setDiving(dive);
    setOxy(oxy);
    setWallJumpCd(wallJumpCd);
    setLedge(ledge);
    setLedgeCd(ledgeCd);
    setClimb(climb);
    setClimbCd(climbCd);
    setWallHugPull(wallHugPull);
    setWallHugPeek(wallHugPeek);
    setWallHugCd(wallHugCd);

    explore(dt, m, dir);

    // Read updated vertical/water state produced by explore()
    h = getHeight();
    vy = getVy();
    swim = isSwimming();
    dive = isDiving();
    oxy = getOxy();
    ledge = getLedge();
    climb = getClimb();
    land = getLand();
    heavyLand = isHeavyLand();
    const afterWallHug = getWallHug();
    const sneak = isSneaking();

    // Procedural animation
    const sp = Math.hypot(vx, vz);
    const c = Math.cos(P.rotation.y);
    const n = Math.sin(P.rotation.y);
    const fw = sp ? (vx * n + vz * c) / sp : 0;
    const side = sp ? (vx * c - vz * n) / sp : 0;
    ph += sp * dt * (swim ? 2.4 : sp > 6 ? 1.45 : sp > 3 ? 1.75 : 2.7);
    const amp = sp < 0.15 ? 0 : sp > 6 ? 1 : sp > 3 ? 0.75 : 0.42;
    const sn = Math.sin(ph);
    const cs = Math.cos(ph);
    const br = Math.sin(t * 2);
    const kAnim = 1 - Math.exp(-dt * (roll >= 0 ? 25 : 16));
    const to = (o: T.Object3D, x: number, z = 0) => {
      o.rotation.x += (x - o.rotation.x) * kAnim;
      o.rotation.z += (z - o.rotation.z) * kAnim;
    };
    let lean = sp > 6 ? 0.38 : sp * 0.025 * fw;
    let crouch = sp < 0.15 ? 0.04 + br * 0.008 : 0;
    let kx = 0.8;
    let legs = [0, 1].map((i) => {
      const s = i ? -sn : sn;
      const u = i ? -cs : cs;
      return [-s * amp * fw * 0.9, Math.max(0, u) * amp * 1.5 + 0.08, s * amp * side * 0.45];
    });
    let arms = [
      [-0.2 + sn * amp * 0.2, -0.35, -0.08],
      [-sn * amp * 0.7, -0.3 - amp * 0.5, 0.1],
    ];
    if (sp > 6) {
      arms[0] = [0.5 + sn * 0.15, -0.3, -0.2];
      kx = 2.3;
    }
    if (target && sp < 6) {
      arms = [[-0.6, -0.9, 0.15], [-0.65, -1, -0.35]];
      crouch += 0.07;
      legs[0][1] += 0.2;
      legs[1][1] += 0.2;
      legs[0][0] -= 0.2;
    }
    if (ledge) {
      const sw = sp > 0.2 ? Math.sin(t * 10) * 0.25 : 0;
      arms = [[-2.75 + sw, -0.25, -0.15], [-2.75 - sw, -0.25, 0.15]];
      legs = [[-0.25 + sw, 0.45, 0], [-0.25 - sw, 0.45, 0]];
      lean = 0.08;
      crouch = 0.08;
    } else if (climb) {
      const cSn = Math.sin(climbPh);
      arms = [[-2.1 + cSn * 0.7, -0.45, -0.1], [-2.1 - cSn * 0.7, -0.45, 0.1]];
      legs = [[-0.75 - cSn * 0.65, 1.15 + cSn * 0.5, 0], [-0.75 + cSn * 0.65, 1.15 - cSn * 0.5, 0]];
      lean = 0.14;
    } else if (swim) {
      const stP = t * (sp > 1 ? 6.5 : 3.2);
      const kick = Math.sin(stP * 1.5) * 0.55;
      const stroke = Math.sin(stP);
      legs = [[0.25 + kick, 0.35, 0], [0.25 - kick, 0.35, 0]];
      arms = [[-1.7 + stroke * 1.1, -0.4, -0.45 - Math.cos(stP) * 0.3], [-1.7 - stroke * 1.1, -0.4, 0.45 + Math.cos(stP) * 0.3]];
      lean = dive ? 0.35 : 0.22;
      crouch = 0.2;
    } else if (h) {
      if (vy < -7.5) {
        // High-altitude freefall pose
        const flail = Math.sin(t * 14) * 0.35;
        legs = [[-0.55 + flail, 1.1, -0.12], [-0.55 - flail, 1.1, 0.12]];
        arms = [[-2.15 + flail * 0.5, -0.25, -0.65], [-2.15 - flail * 0.5, -0.25, 0.65]];
        lean = -0.12;
      } else {
        legs = [[-0.9, 1.5, 0], [-0.2, 0.8, 0]];
        arms = [[-0.3, -0.5, -0.4], [-0.8, -0.6, 0.5]];
        lean = 0.15;
      }
    }
    if (land > 0 && !swim) {
      crouch = heavyLand ? 0.45 : 0.2;
      lean = heavyLand ? 0.68 : lean;
      legs = heavyLand ? [[-1.1, 1.7, 0], [-1.1, 1.7, 0]] : [[-0.6, 1.1, 0], [-0.6, 1.1, 0]];
    }
    if (roll >= 0) {
      legs = [[-1.7, 2.2, 0], [-1.5, 2, 0]];
      arms = [[-1, -1.4, 0], [-1, -1.4, 0]];
      lean = 0.8;
    }
    if (afterWallHug && !h && !swim && !climb && !ledge && roll < 0 && !me.a) {
      const peekLean = wallHugPeek * 0.16;
      crouch = 0.24;
      lean = -0.14;
      legs = [
        [-0.36 + sn * amp * 0.28, 0.72, -0.06],
        [-0.36 - sn * amp * 0.28, 0.72, 0.06],
      ];
      arms = [
        [-0.38, -0.68, -0.22 + peekLean],
        [0.18, -0.95, 0.28 + peekLean],
      ];
    } else if (sneak && !h && !swim && !climb && !ledge && roll < 0 && !me.a) {
      crouch = 0.38;
      lean = 0.5;
      legs.forEach((l) => {
        l[0] = l[0] * 0.6 - 0.95;
        l[1] = l[1] * 0.6 + 1.5;
      });
    }
    // Distinct Successful Counter Pose Overrides
    if (me.actAnim?.kind === 'mikiri') {
      const u = Math.min(1, me.actAnim.t / me.actAnim.dur);
      const stomp = u < 0.45 ? u / 0.45 : 1 - (u - 0.45) / 0.55;
      legs = [
        [-1.35 * stomp - 0.3, 1.8 - stomp * 1.1, 0],
        [0.45, 0.35, 0],
      ];
      lean = 0.55;
      crouch = 0.28 * (1 - stomp * 0.4);
    } else if (me.actAnim?.kind === 'sweep_kick') {
      const u = Math.min(1, me.actAnim.t / me.actAnim.dur);
      const kick = Math.sin(u * Math.PI);
      legs = [
        [-1.25, 2.2, 0],
        [-1.55 * kick - 0.3, 0.15, 0.2],
      ];
      lean = -0.35 * kick;
    } else if (me.lightning) {
      legs = [[-0.65, 1.2, 0], [-0.4, 1.0, 0]];
      lean = -0.18;
    } else if (me.a?.k.counterKind === 'mikiri') {
      legs = [[-0.85, 1.2, 0], [0.55, 0.4, 0]];
      lean = 0.52;
      crouch = 0.22;
    } else if (me.a?.k.counterKind === 'sweep') {
      legs = [[-0.5, 0.9, 0], [-0.5, 0.9, 0]];
      lean = 0.35;
    } else if (me.mistStance) {
      legs = [[-0.9, 1.65, 0], [-0.9, 1.65, 0]];
      lean = 0.42;
      crouch = 0.35;
    } else if (me.artCharge && me.artCharge.id === 'dragon_flash') {
      const chP = Math.min(1, me.artCharge.t / 0.45);
      legs = [[-0.92, 1.55, 0], [-0.45, 0.95, 0]];
      arms = [[-0.75, -1.15, 0.2], [0.22, -1.1, -0.45]];
      lean = 0.42 + chP * 0.16;
      crouch = 0.34 + chP * 0.08;
    } else if (me.a?.artId === 'ichimonji') {
      const wind = me.a.t < me.a.k.w;
      lean = wind ? -0.32 : 0.55;
      crouch = wind ? 0 : 0.25;
    } else if (me.a?.artId === 'mortal_draw') {
      const wind = me.a.t < me.a.k.w;
      lean = wind ? 0.48 : 0.15;
      crouch = wind ? 0.34 : 0.12;
    } else if (me.a?.artId === 'ashina_cross' || me.a?.artId === 'one_mind') {
      const wind = me.a.t < me.a.k.w;
      const sheatheBack = me.a.sheathe && me.a.t > me.a.k.w + me.a.k.a + 0.12;
      if (wind) {
        legs = [[-0.95, 1.6, 0], [-0.42, 0.9, 0]];
        arms = [[-0.85, -1.2, 0.18], [0.28, -1.15, -0.48]];
        lean = 0.52;
        crouch = 0.38;
      } else if (sheatheBack) {
        legs = [[-0.6, 1.15, 0], [-0.35, 0.85, 0]];
        arms = [[-0.5, -1.0, 0.2], [0.1, -0.8, -0.3]];
        lean = 0.28;
        crouch = 0.22;
      } else {
        lean = 0.36;
        crouch = 0.24;
      }
    } else if (me.a?.artId === 'dragon_flash') {
      const wind = me.a.t < me.a.k.w;
      lean = wind ? 0.46 : -0.14;
      crouch = wind ? 0.3 : 0.12;
    } else if (me.a?.artId === 'sakura_dance') {
      legs = [[-1.0, 1.75, 0], [-0.4, 0.9, 0]];
      lean = 0.24;
      crouch = 0;
    } else if (me.a?.artId === 'nightjar_slash') {
      legs = [[-1.15, 1.95, 0], [-0.55, 1.25, 0]];
      lean = 0.65;
    } else if (me.a?.artId === 'nightjar_reversal') {
      legs = [[-0.95, 1.65, 0], [-0.95, 1.65, 0]];
      lean = -0.58;
    } else if (me.a?.bareHand) {
      const prog = Math.min(1, me.a.t / (me.a.k.w + me.a.k.a));
      const strikeOut = Math.sin(prog * Math.PI);
      const st = me.a.stage || 0;
      if (st === 0) {
        arms = [[-1.55 * strikeOut - 0.3, -0.15, -0.1], [-0.5, -1.2, 0.25]];
        lean = 0.3 * strikeOut;
      } else if (st === 1) {
        arms = [[-0.65, -1.1, -0.25], [-1.35 * strikeOut - 0.2, -1.35, 0.42]];
        lean = 0.36 * strikeOut;
      } else {
        arms = [[-1.65 * strikeOut - 0.25, -0.1, 0.18], [-1.65 * strikeOut - 0.25, -0.1, -0.18]];
        lean = 0.56 * strikeOut;
      }
      legs = [[-0.85, 1.45, 0], [0.45, 0.55, 0]];
      crouch = 0.2;
    } else if (me.actAnim?.kind === 'anti_air') {
      const u = Math.min(1, me.actAnim.t / me.actAnim.dur);
      legs = [[-0.95, 1.75, 0], [-0.45, 0.9, 0]];
      lean = 0.72 * Math.sin(u * Math.PI);
    } else if (me.actAnim?.kind === 'head_stomp') {
      legs = [[-1.15, 2.0, 0], [-1.15, 2.0, 0]];
      lean = 0.32;
    } else if (me.actAnim?.kind === 'ninjutsu') {
      const u = Math.min(1, me.actAnim.t / me.actAnim.dur);
      const seal = Math.sin(u * Math.PI);
      arms = [[-1.15 * seal, -1.25 * seal, 0.25], [-1.15 * seal, -1.25 * seal, -0.25]];
      lean = 0.28 * seal;
      crouch = 0.16 * seal;
    } else if (me.a?.shadowFall) {
      legs = [[-1.1, 1.85, 0], [-0.35, 0.95, 0]];
      lean = 0.7;
    } else if (me.a?.artId === 'crescent_reaper') {
      const isLow = me.a.stepTag === 'crescent_low';
      const isSpin = me.a.stepTag === 'crescent_spin';
      legs = isLow ? [[-0.95, 1.65, 0], [-0.45, 0.95, 0]] : [[-0.75, 1.4, 0], [-0.35, 0.85, 0]];
      lean = isSpin ? 0.42 : isLow ? 0.36 : 0.22;
      crouch = isLow ? 0.28 : isSpin ? 0.16 : 0.08;
    } else if (me.a?.artId === 'heaven_splitter') {
      if (me.a.stepTag === 'heaven_plunge') {
        const wind = me.a.t < me.a.k.w;
        legs = [[-1.08, 1.85, 0], [-0.35, 0.92, 0]];
        lean = wind ? -0.25 : 0.68;
        crouch = wind ? 0 : 0.18;
      } else {
        legs = [[-0.85, 1.55, 0], [-0.4, 0.95, 0]];
        lean = 0.38;
        crouch = 0;
      }
    } else if (me.a?.artId === 'dragon_fang') {
      const aDf = me.a as typeof me.a & { isWrapStep?: boolean; ascensionUp?: boolean };
      if (aDf.isWrapStep) {
        legs = [[-1.05, 1.75, 0], [-0.55, 1.05, 0]];
        arms = [[-0.55, -1.1, 0.22], [-0.62, -1.15, -0.24]];
        lean = 0.46;
        crouch = 0.34;
      } else if (aDf.ascensionUp) {
        const prog = Math.min(1, me.a.t / (me.a.k.w + me.a.k.a));
        legs = [[-0.78, 1.35, 0], [-0.28, 0.82, 0]];
        lean = -0.28 + prog * 0.42;
        crouch = 0.12 * (1 - prog);
      } else {
        legs = [[-0.95, 1.65, 0], [0.42, 0.45, 0]];
        lean = 0.52;
        crouch = 0.22;
      }
    } else if (me.a?.artId === 'diving_swallow') {
      legs = [[-1.1, 1.9, 0], [-0.3, 0.9, 0]];
      lean = 0.65;
    } else if (me.a?.artId === 'senpou_kick') {
      const u = Math.min(1, me.a.t / (me.a.k.w + me.a.k.a));
      const kick = Math.sin(u * Math.PI);
      legs = [
        [-1.1, 1.9, 0],
        [-1.6 * kick - 0.25, 0.2, 0.22],
      ];
      lean = -0.32 * kick;
    } else if (me.a?.fromAir && h > 0.08) {
      legs = [[-0.7, 1.4, 0], [-0.35, 0.9, 0]];
      lean = 0.38;
    }
    if (me.umbrella && !me.a && !tool && roll < 0 && !ledge && !climb && !swim) {
      const spinTwist = me.umbrella.spinCd > 0 ? Math.sin(me.umbrella.spinCd * 28) * 0.45 : 0;
      arms[1] = [-1.42, -0.35, -0.22 + spinTwist];
      crouch = Math.max(crouch, 0.14);
    }

    L.forEach((l, i) => {
      to(l.h, legs[i][0], legs[i][2]);
      to(l.k, legs[i][1]);
    });
    A.forEach((a, i) => {
      to(a.s, arms[i][0], arms[i][2]);
      to(a.e, arms[i][1]);
    });
    to(torso, lean, -side * sp * 0.012);
    to(kat, kx);
    to(head, -lean * 0.6);
    to(cape, sp * 0.09 + (h ? (vy < -7.5 ? 1.25 : 0.5) : swim ? 0.45 : 0));
    pivot.rotation.x =
      roll >= 0
        ? Math.min(1, roll) * Math.PI * 2
        : swim
          ? dive
            ? 1.08
            : 0.78
          : (me.a?.artId === 'diving_swallow' || me.a?.shadowFall || me.a?.stepTag === 'heaven_plunge') && me.a.t < me.a.k.w
            ? Math.min(1, me.a.t / me.a.k.w) * Math.PI * 2
            : me.a?.flipDir
              ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a + 0.08)) * Math.PI * 2 * me.a.flipDir
              : 0;
    pivot.rotation.y =
      me.a?.artId === 'whirlwind'
        ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2
        : me.a?.stepTag === 'crescent_spin'
          ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2
          : me.a?.artId === 'senpou_kick'
            ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2
            : me.a?.artId === 'sakura_dance'
              ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2 * (me.a.spinCount || 1)
              : me.a?.artId === 'spiral_cloud'
                ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2 * ((me.a.stage || 0) + 1) * (me.a.spinCount || 1)
                : me.a?.k.counterKind === 'lightning'
                  ? Math.sin(Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2) * 0.9
                  : me.actAnim?.kind === 'sweep_kick'
                    ? Math.sin((me.actAnim.t / me.actAnim.dur) * Math.PI) * 0.65
                    : 0;
    const bob = swim ? Math.sin(t * 2.5) * 0.06 : Math.abs(cs) * amp * 0.08;
    pivot.position.y += ((roll >= 0 ? 0.55 : swim ? 0.72 + bob : 1 - crouch + bob) - pivot.position.y) * kAnim;

    fightTick(dt);
    simTimers.step(dt, false);
    updateArtWaves(dt);
    updateSpecialFoes(dt);
    updateArena(dt);
    updateStatuses(dt);
    stealthTick();
    gearTick(dt);
    questsTick(t);
    mapTick();

    // Refresh mutable values after tick controllers run
    swim = isSwimming();
    oxy = getOxy();
    ledge = getLedge();
    climb = getClimb();
    h = getHeight();
    vy = getVy();
    const curWallHug = getWallHug();
    const curNearWall = getNearWall();
    const curNearHugWall = getNearHugWall();

    // Oxygen / Mibu Breathing HUD & Contextual Touch Control Labels
    const oxyEl = $('oxy');
    const hideOxy = !(swim || oxy < 99.5);
    setHidden(oxyEl, hideOxy);
    if (!hideOxy) {
      setText($('oxylbl'), hasMibu() ? 'تنفس ميبو ∞' : 'السباحة (يتطلب تنفس ميبو للغوص)');
      setPct($('oxyfill'), oxy);
      setCls(oxyEl, 'low', !hasMibu() && oxy < 30);
    }
    const jumpBtn = $('jump');
    const sneakBtn = $('sneak');
    setCls(jumpBtn, 'swim', swim);
    setCls(jumpBtn, 'climb', !!(ledge || climb));
    setCls(jumpBtn, 'wall', !!curNearWall && !swim && !ledge && !climb);
    setText(jumpBtn, swim ? 'اصعد' : ledge ? 'تسلق' : climb ? 'اقفز' : curNearWall ? 'قفز جدار' : 'قفز');
    setCls(sneakBtn, 'swim', swim);
    setCls(sneakBtn, 'climb', !!(ledge || climb));
    setCls(sneakBtn, 'hug', !!curWallHug);
    setCls(sneakBtn, 'hug-ready', !curWallHug && !!curNearHugWall && !swim && !ledge && !climb);
    setText(
      sneakBtn,
      swim
        ? hasMibu()
          ? 'غوص ∞'
          : 'غوص 🔒'
        : ledge || climb
          ? 'اترك'
          : curWallHug
            ? 'اترك الجدار'
            : curNearHugWall
              ? 'التصاق'
              : 'انحناء'
    );

    me.buffA -= dt;
    me.buffD -= dt;
    me.inv -= dt;
    const itemText = BAG[sv.quick].name + ' ' + qty(sv.quick) + (me.buffA > 0 ? ' ⚔' : '') + (me.buffD > 0 ? ' 🛡' : '');
    setText($('item'), itemText);

    // Camera
    const curTarget = getTarget();
    if (curTarget) {
      const curFace = Math.atan2(curTarget.position.x - p.x, curTarget.position.z - p.z);
      mark.position.set(curTarget.position.x, 2.5 * curTarget.scale.y, curTarget.position.z);
      mark.quaternion.copy(C.quaternion);
      yaw = turn(yaw, curFace + Math.PI, dt * 6);
      setYaw(yaw);
      pitch += (0.28 - pitch) * dt * 2;
      setPitch(pitch);
    }
    const cp = Math.cos(pitch);
    const dx = Math.sin(yaw) * cp;
    const dy = Math.sin(pitch);
    const dz = Math.cos(yaw) * cp;
    let far = dist;
    for (let s = 1; s <= dist; s += 0.5) {
      if (dy * s + 1.6 < 6 && w.blocked(p.x + dx * s, p.z + dz * s, 0.15, p.y + 1.25 + dy * s)) {
        far = Math.max(1.6, s - 0.4);
        break;
      }
    }
    cd += (far - cd) * Math.min(1, dt * (far < cd ? 18 : 4));
    setCd(cd);
    const targetCamShift = curWallHug && curWallHug.kind === 'wall' ? getWallHugPeek() * 1.15 : 0;
    wallCamShift += (targetCamShift - wallCamShift) * Math.min(1, dt * 7);
    const camShiftX = curWallHug ? (curWallHug.axis === 'x' ? wallCamShift : 0) : 0;
    const camShiftZ = curWallHug ? (curWallHug.axis === 'z' ? wallCamShift : 0) : 0;
    const lookY = ledge ? ledge.topY - 0.45 : swim ? p.y + 1.15 : 1.6 + p.y - h * 0.5;
    look.lerp(tmp.set(p.x + camShiftX, lookY, p.z + camShiftZ), Math.min(1, dt * 18));
    const camX = look.x + dx * cd;
    const camZ = look.z + dz * cd;
    const camMinY = w.groundYAt(camX, camZ) + 0.35;
    C.position.set(camX, Math.max(camMinY, look.y + dy * cd), camZ);
    const nextShake = Math.max(0, getShake() - real * 0.8);
    setShake(nextShake);
    C.position.x += (Math.random() - 0.5) * nextShake;
    C.position.y += (Math.random() - 0.5) * nextShake;
    C.lookAt(look);
    const regObj = arenaSession ? null : regionAt(p.x, p.z);
    const camInWater = C.position.y < -0.05 && !!(w.waterAtAt(C.position.x, C.position.z) || w.waterAtAt(p.x, p.z));
    if (camInWater !== getWasCamUnderwater()) {
      setWasCamUnderwater(camInWater);
      setHidden($('uw'), !camInWater);
      w.applyAtmosphere(sv.boss, isLightEnding(), camInWater, regObj?.id || 'aokiba_hamlet');
    }
    const fallBoost = h > 0.5 && vy < -7.5 ? clamp((-vy - 7.5) * 0.85, 0, 9) : 0;
    const fov = (C.aspect < 1 ? 72 : 58) + (fast ? 7 : 0) + fallBoost;
    if (Math.abs(fov - C.fov) > 0.01) {
      C.fov += (fov - C.fov) * Math.min(1, dt * 5);
      C.updateProjectionMatrix();
    }

    w.updateLights(p.x, p.z);
    if ((leafFrame & 15) === 0 && !arenaSession) w.updateRegionStreaming(p.x, p.z);
    moon.position.set(p.x - 25, 40, p.z + 18);
    moon.target.position.set(p.x, 0, p.z);
    disc.position.set(p.x - 90, 95, p.z - 220);

    if ((leafFrame++ & 1) === 0) {
      const sway = Math.sin(t) * dt * 0.9;
      const drop = dt * 1.2;
      for (let i = 0; i < 900; i += 3) {
        lp[i + 1] -= drop;
        lp[i] += i & 1 ? sway : -sway;
        if (lp[i + 1] < 0) lp[i + 1] = 10;
      }
      lg.attributes.position.needsUpdate = true;
    }
    leaves.position.set(p.x, 0, p.z);

    setPct($('st').firstChild as HTMLElement | null, getStam());
    const z = regObj ? regObj.n : 'قاعة التدريب';
    const placeEl = $('place');
    if (z !== place) {
      place = z;
      if (regObj && !camInWater) {
        w.applyAtmosphere(sv.boss, isLightEnding(), false, regObj.id);
      }
      placeEl.innerHTML = '';
      const bTitle = document.createElement('b');
      bTitle.textContent = z;
      placeEl.append(bTitle);
      if (regObj && !isTitleMode()) {
        const sub = document.createElement('small');
        sub.textContent = regObj.d;
        placeEl.append(sub);
        sv.lastRegion = regObj.n;
        if (regObj.id === 'aokiba_hamlet') unlockLore(sv, 'lore_kingdom_history');
        if (regObj.id === 'namikage_shore') unlockLore(sv, 'lore_namikage_fleet');
        if (regObj.id === 'yukitsume_peaks') unlockLore(sv, 'lore_yukitsume_oath');
        if (regObj.id === 'tsukishiro_dominion') unlockLore(sv, 'lore_seal_gate');
        if (regObj.id === 'mizunari_wilds' && (sv.q.sovereign_seals || 0) === 0) {
          sv.q = { ...sv.q, sovereign_seals: 1 };
          sv.qStage = { ...sv.qStage, sovereign_seals: 1 };
        }
        if (regObj.id === 'tetsumori_citadel' && (sv.q.citadel_oath || 0) === 0) {
          sv.q = { ...sv.q, citadel_oath: 1 };
          sv.qStage = { ...sv.qStage, citadel_oath: 1 };
        }
        sound(540, 0.16);
      }
      pt = 3.6;
    }
    pt -= dt;
    const placeOp = pt > 0 ? '1' : '0';
    if (placeOpLast !== placeOp) {
      placeOpLast = placeOp;
      placeEl.style.opacity = placeOp;
    }

    R.render(S, C);
    if (real < 0.5) {
      fr++;
      acc += real;
    }
    if (acc > 3) {
      const curQ = getQuality();
      if (!isManualQuality() && fr / acc < 28 && curQ < 2) setQ(curQ + 1);
      fr = acc = 0;
    }
  }

  function start() {
    rafId = raf(loop);
  }

  const dispose = () => {
    setDestroyed(true);
    cRaf(rafId);
    pendingTimers.forEach((id) => clearTimeout(id));
    pendingTimers.clear();
    simTimers.clearAll();
    clearSpecialHazards();
    clearArtWaves();
    while (shots.length) {
      const sh = shots.pop()!;
      S.remove(sh.m);
      sh.m.geometry.dispose();
    }
    const geos = new Set<T.BufferGeometry>();
    const mats = new Set<T.Material>();
    const texs = new Set<T.Texture>();
    S.traverse((child) => {
      const mesh = child as T.Mesh;
      if (mesh.geometry) geos.add(mesh.geometry);
      if (mesh.material) {
        const listM = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        listM.forEach((mt) => mats.add(mt));
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((mt) => {
      const std = mt as T.MeshStandardMaterial;
      if (std.map) texs.add(std.map);
      if (std.normalMap) texs.add(std.normalMap);
      if (std.roughnessMap) texs.add(std.roughnessMap);
      if (std.metalnessMap) texs.add(std.metalnessMap);
      if (std.emissiveMap) texs.add(std.emissiveMap);
      if (std.aoMap) texs.add(std.aoMap);
      if (std.bumpMap) texs.add(std.bumpMap);
      if (std.alphaMap) texs.add(std.alphaMap);
      mt.dispose();
    });
    texs.forEach((tx) => tx.dispose());
    pswBladeMat?.dispose();
    if (moon.shadow.map) {
      moon.shadow.map.dispose();
      (moon.shadow as unknown as { map: T.WebGLRenderTarget | null }).map = null;
    }
    disposeVfx();
    disposeAudio();
    unbindUtilityButtons();
    disposeInput();
    w.disposeWorld();
    R.dispose();
    if (R.domElement.parentNode === mountEl) {
      mountEl.removeChild(R.domElement);
    }
  };

  const resetPlaceBanner = () => {
    place = '';
  };

  return {
    loop,
    start,
    dispose,
    resetPlaceBanner,
  };
}

function stepWallHugHelper(
  wallHug: WallHugTarget,
  inX: number,
  inZ: number,
  dt: number,
  pullTimer: number
) {
  return stepWallHugImpl(wallHug, inX, inZ, dt, pullTimer, 2.15);
}
