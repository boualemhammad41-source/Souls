import * as T from 'three';
import { V, ease, clamp } from '../world/world';
import {
  GUARD,
  BLOCK,
  LOW,
  LIGHTNING_CATCH,
  MIKIRI_HOLD,
  MoveKey,
  FoeMesh,
  CounterKind,
  Pose,
  mix,
  poseAt,
  hold,
  gap,
  axis,
} from '../combat/combat';
import { resetSweepTracker } from '../combat/combatIntegrity';
import { ART_MOVES, COMBAT_ART_MAP, type CombatArtId } from '../skills/combatArts';
import {
  DRAGON_FANG_MIN_BODY_RADIUS,
  normalizeAngle,
  canWrapBehindTarget,
  computeWrapDestination,
  stepDragonFangWrap,
  type DragonFangTargetInfo,
} from '../skills/combatArtsMechanics';
import { isCombatArtUnlocked, sanitizeCombatArtSlots } from '../skills/combatArtsUnlocks';
import { BESTOWAL_BLADE_LEN, NINJUTSU_MAP, type NinjutsuId } from '../skills/ninjutsu';
import { PROSTHETIC_TOOLS, getActiveToolForm, toolFormCost, type ProstheticFormId } from '../skills/prosthetics';
import { ALERT_STATE_LABELS } from '../enemies/stealthAndAI';
import { getEnemyAuraNote, type StatusKind, type StatusState } from '../combat/statusEffects';
import { SUIGETSU_ID } from '../enemies/bosses/suigetsuAI';
import { HAYATE_ID } from '../enemies/bosses/hayateAI';
import { disposeOwned } from './engineHelpers';
import type { MiniBossTactics } from '../enemies/miniBosses';
import type { MainBossTactics } from '../enemies/mainBosses';
import type { SaveState } from '../narrative/narrative';
import type { ArenaSession } from '../combat/arenaController';

export interface TickPlayerAttackStep {
  k: MoveKey;
  t: number;
  prev: number;
  next?: number;
  done?: boolean;
  victim?: FoeMesh;
  stealthChunk?: boolean;
  ninjutsuConsumed?: boolean;
  antiAir?: boolean;
  fromAir?: boolean;
  plungeSlam?: boolean;
  shadowFall?: boolean;
  artId?: CombatArtId;
  artLv?: number;
  pierce?: number;
  noBounce?: boolean;
  aoe?: number;
  aoeCone?: number;
  shockwave?: boolean;
  fxDone?: boolean;
  hitSet?: Set<FoeMesh>;
  sheathe?: boolean;
  bareHand?: boolean;
  backLunge?: number;
  flipDir?: 1 | -1;
  spinCount?: number;
  stage?: number;
  chainNext?: boolean;
  chainWindow?: number;
  spawnWave?: { charged: boolean; lv: number; spawned?: boolean };
  charged?: boolean;
  stepTag?: string;
  plungeDm?: number;
  plungePo?: number;
  isWrapStep?: boolean;
  ascensionUp?: boolean;
  artTarget?: FoeMesh | null;
  noHit?: boolean;
}

export interface TickPlayerArtSeq {
  id: CombatArtId;
  lv: number;
  queue: {
    k: MoveKey;
    pierce?: number;
    noBounce?: boolean;
    aoe?: number;
    aoeCone?: number;
    shockwave?: boolean;
    fromAir?: boolean;
    plungeSlam?: boolean;
    shadowFall?: boolean;
    sheathe?: boolean;
    bareHand?: boolean;
    backLunge?: number;
    flipDir?: 1 | -1;
    spinCount?: number;
    stage?: number;
    chainWindow?: number;
    stepTag?: string;
    plungeDm?: number;
    plungePo?: number;
    isWrapStep?: boolean;
    ascensionUp?: boolean;
    artTarget?: FoeMesh | null;
    noHit?: boolean;
  }[];
}

export interface TickPlayerState {
  hp: number;
  max: number;
  po: number;
  cur: Pose;
  stun: number;
  dead: number;
  calm: number;
  chain: number;
  airChain: number;
  counter: number;
  counterKind: CounterKind;
  cf: FoeMesh | null;
  block: boolean;
  blockTime: number;
  since: number;
  bestowalBlade: number;
  flameBlade: number;
  flameAzure: boolean;
  buffD: number;
  deflectChain: number;
  deflectChainT: number;
  a: TickPlayerAttackStep | null;
  artSeq: TickPlayerArtSeq | null;
  artCharge: { id: 'dragon_flash' | 'praying_exorcism'; t: number; maxT: number; chargedOnce: boolean; lv: number } | null;
  dragonFangState: {
    target: FoeMesh;
    hadLock: boolean;
    wrap: {
      active: boolean;
      progress: number;
      dur: number;
      startAngle: number;
      startRadius: number;
      sideSign: 1 | -1;
    } | null;
  } | null;
  shadowFallReady: { t: number; lv: number } | null;
  ninjutsuReady: { f: FoeMesh; t: number; nid: NinjutsuId; eligible: NinjutsuId[] } | null;
  sweepReady: { f: FoeMesh; t: number } | null;
  lastSweepAtk: object | null;
  mistStance: { t: number; dur: number; lv: number } | null;
  umbrella: { t: number; held: boolean; toggled: boolean; formId: ProstheticFormId; charges: number; spinCd: number } | null;
  raven: { t: number; dur: number; formId: ProstheticFormId; lv: number } | null;
  abductionReady: { t: number; formId: ProstheticFormId; lv: number } | null;
  sabimaruCombo: { stage: number; t: number; formId: ProstheticFormId; lv: number } | null;
  spearPull: { t: number; aim: FoeMesh | null; formId: ProstheticFormId; lv: number } | null;
  toolCombo: { i: number; t: number; aim: FoeMesh | null; azure?: boolean; charges?: number; formId?: ProstheticFormId; greatRaven?: boolean } | null;
  actAnim: { kind: 'mikiri' | 'sweep_kick' | 'anti_air' | 'head_stomp' | 'ninjutsu'; t: number; dur: number; target: FoeMesh } | null;
  lightning: { t: number; dur: number; src: FoeMesh | null; fromSakura?: boolean } | null;
  statuses: StatusState;
}

export interface TickToolState {
  i: number;
  t: number;
  aim: FoeMesh | null;
  done: boolean;
  air?: boolean;
  formId?: ProstheticFormId;
  fast?: boolean;
  airSlam?: boolean;
  stage?: number;
  followUp?: boolean;
}

export interface TickShot {
  m: T.Mesh;
  v: T.Vector3;
  life: number;
  d: number;
  po?: number;
  pierce?: number;
  homing?: FoeMesh | null;
  multiHit?: number;
  color?: number;
  hitSet?: Set<FoeMesh>;
}

export interface TickControllerContext {
  $: (id: string) => HTMLElement;
  setHidden: (el: HTMLElement | null, hidden: boolean) => void;
  setText: (el: HTMLElement | null, text: string) => void;
  setPct: (el: HTMLElement | null, pct: number) => void;
  setCls: (el: HTMLElement | null, cls: string, on: boolean) => void;
  S: T.Scene;
  P: T.Object3D;
  pivot: T.Group;
  torso: T.Group;
  kat: T.Object3D;
  psw: T.Object3D;
  pswBladeMat: T.MeshStandardMaterial | null;
  bestowalAura: T.Mesh;
  bestowalAuraMat: T.MeshBasicMaterial;
  A: { s: T.Group; e: T.Group }[];
  RIG: T.Object3D[];
  sv: SaveState;
  getPlayer: () => TickPlayerState;
  getFoes: () => FoeMesh[];
  getArenaSession: () => ArenaSession<FoeMesh> | null;
  getSimTime: () => number;
  getHeight: () => number;
  setHeight: (v: number) => void;
  getVy: () => number;
  setVy: (v: number) => void;
  getRoll: () => number;
  getYaw: () => number;
  getShake: () => number;
  setShake: (v: number) => void;
  setStam: (v: number) => void;
  getTarget: () => FoeMesh | null;
  getPrey: () => FoeMesh | null;
  setPrey: (f: FoeMesh | null) => void;
  getAntiAirVictim: () => FoeMesh | null;
  setAntiAirVictim: (f: FoeMesh | null) => void;
  getAct: () => { i?: number } | null;
  getSpirit: () => number;
  getCurToolSlot: () => number;
  getTool: () => TickToolState | null;
  setTool: (t: TickToolState | null) => void;
  getMove: () => unknown;
  getLedge: () => unknown;
  getClimb: () => unknown;
  isSwimming: () => boolean;
  isSneaking: () => boolean;
  isSprinting: () => boolean;
  getHeal: () => number;
  getGuardQ: () => number;
  setGuardQ: (v: number) => void;
  getArtQ: () => number;
  setArtQ: (v: number) => void;
  getStrikeQ: () => { i: number; t: number } | null;
  setStrikeQ: (sq: { i: number; t: number } | null) => void;
  getMsgT: () => number;
  setMsgT: (v: number) => void;
  shots: TickShot[];
  DUR: number[];
  HIT: number[];
  fl: { t: number; v: T.Vector3; i: number }[];
  fp3: Float32Array;
  fg: T.BufferGeometry;
  fireMat: T.PointsMaterial;
  glow: T.PointLight;
  venomZones: { m: T.Object3D; x: number; y: number; z: number; rad: number }[];
  updateUmbrellaVisual: (dt: number) => void;
  closeUmbrella: (withPushback?: boolean) => void;
  guardDown: () => void;
  guardUp: () => void;
  useCombatArt: () => boolean;
  strike: (i: number) => void;
  effect: (t: { i: number; aim: FoeMesh | null; air?: boolean; formId?: ProstheticFormId }) => void;
  spawnArtWave: (charged: boolean, lv: number, delayOffset?: number) => void;
  spawnSlashWave: (pos: T.Vector3, scale: number, col: number, yOff?: number, tiltX?: number) => void;
  spawnLightningBolt: (from: T.Vector3, to: T.Vector3, col?: number) => void;
  igniteOboroTorchesNear: (cx: number, cy: number, cz: number, rad: number) => void;
  sweep: (
    root: T.Object3D,
    a: { k: MoveKey; t: number; prev: number; done?: boolean },
    fn: (seg: [T.Vector3, T.Vector3]) => void,
    len?: [number, number],
    sw2?: T.Object3D | null
  ) => void;
  hitFoe: (
    f: FoeMesh,
    a: {
      k: MoveKey;
      done?: boolean;
      artId?: CombatArtId;
      fromAir?: boolean;
      shadowFall?: boolean;
      pierce?: number;
      noBounce?: boolean;
      hitSet?: Set<FoeMesh>;
    },
    pt: T.Vector3
  ) => void;
  deathblow: (f: FoeMesh, isStealthChunk?: boolean, fromAlly?: boolean) => void;
  dmg: (f: FoeMesh, hp: number, po: number, stop_: boolean) => void;
  addPo: (target: TickPlayerState, n: number) => void;
  inflictPlayerStatus: (kind: StatusKind, amount: number, opts?: { azure?: boolean; bypassWet?: boolean }) => void;
  inflictFoeStatus: (f: FoeMesh, kind: StatusKind, amount: number, opts?: { azure?: boolean; bypassWet?: boolean }) => void;
  die: (reason?: string) => void;
  respawn: () => void;
  face2: (f: FoeMesh) => void;
  near: (skip?: FoeMesh | null, dir?: number) => FoeMesh | null;
  fwd: () => T.Vector3;
  inFront: (f: FoeMesh, range: number, cosVal: number) => boolean;
  isBlocked: (x: number, z: number, r: number, y?: number) => boolean;
  isHiddenFromFoes: () => boolean;
  isPuppeteerEligible: (f: FoeMesh) => boolean;
  findPrey: () => FoeMesh | null;
  findAntiAirTarget: () => FoeMesh | null;
  toDragonFangTargetInfo: (f: FoeMesh) => DragonFangTargetInfo;
  getDragonFangBounds: (f: FoeMesh | null) => readonly [number, number, number, number] | null;
  getAirDamageMul: (isAir: boolean, kind: 'katana' | 'art' | 'tool') => number;
  bossTac: (type: string) => MiniBossTactics | MainBossTactics | undefined;
  spendEmblems: (n: number) => void;
  syncEmblemHud: () => void;
  renderStatusBar: (el: HTMLElement | null, st: StatusState, isPlayer: boolean) => void;
  resetEnemyStatusSig: () => void;
  renderNinjutsuBuffs: () => void;
  recordDrillEvent: (ev: 'parry' | 'mikiri' | 'sweep' | 'lightning' | 'art' | 'tool') => void;
  clampPlayerToKageBarrier: () => void;
  updateFoe: (f: FoeMesh, dt: number) => void;
  updateVfx: (dt: number) => void;
  hasSkill: (id: string) => boolean;
  hasRelic: (id: string) => boolean;
  needText: (i: number) => string;
  qty: (id: string) => number;
  hud: () => void;
  sound: (freq: number, dur: number) => void;
  say: (text: string, dur?: number) => void;
  burst: (pt: T.Vector3, freq: number, pwr: number, col?: number) => void;
}

export interface TickController {
  fightTick: (dt: number) => void;
  stealthTick: () => void;
  gearTick: (dt: number) => void;
}

const ALERT_LABELS_BY_STATE: Record<string, string> = {
  sus: ALERT_STATE_LABELS.suspicious,
  search: ALERT_STATE_LABELS.searching,
  chase: ALERT_STATE_LABELS.combat,
};

export function createTickController(ctx: TickControllerContext): TickController {
  const {
    $,
    setHidden,
    setText,
    setPct,
    setCls,
    S,
    P,
    pivot,
    torso,
    kat,
    psw,
    pswBladeMat,
    bestowalAura,
    bestowalAuraMat,
    A,
    RIG,
    sv,
    getPlayer,
    getFoes,
    getArenaSession,
    getSimTime,
    getHeight,
    setHeight,
    getVy,
    setVy,
    getRoll,
    getYaw,
    getShake,
    setShake,
    setStam,
    getTarget,
    setPrey,
    setAntiAirVictim,
    getAct,
    getSpirit,
    getCurToolSlot,
    getTool,
    setTool,
    getMove,
    getLedge,
    getClimb,
    isSwimming,
    isSneaking,
    isSprinting,
    getHeal,
    getGuardQ,
    setGuardQ,
    getArtQ,
    setArtQ,
    getStrikeQ,
    setStrikeQ,
    getMsgT,
    setMsgT,
    shots,
    DUR,
    HIT,
    fl,
    fp3,
    fg,
    fireMat,
    glow,
    venomZones,
    updateUmbrellaVisual,
    closeUmbrella,
    guardDown,
    guardUp,
    useCombatArt,
    strike,
    effect,
    spawnArtWave,
    spawnSlashWave,
    spawnLightningBolt,
    igniteOboroTorchesNear,
    sweep,
    hitFoe,
    deathblow,
    dmg,
    addPo,
    inflictPlayerStatus,
    inflictFoeStatus,
    die,
    respawn,
    face2,
    near,
    fwd,
    inFront,
    isBlocked: blocked,
    isHiddenFromFoes: hidden,
    isPuppeteerEligible,
    findPrey,
    findAntiAirTarget,
    toDragonFangTargetInfo,
    getDragonFangBounds,
    getAirDamageMul,
    bossTac,
    spendEmblems,
    syncEmblemHud,
    renderStatusBar,
    resetEnemyStatusSig,
    renderNinjutsuBuffs,
    recordDrillEvent,
    clampPlayerToKageBarrier,
    updateFoe,
    updateVfx,
    hasSkill: has,
    hasRelic,
    needText,
    qty,
    hud,
    sound,
    say,
    burst,
  } = ctx;

  const tmp = new T.Vector3();
  let lastBladeFx = '';
  let flameWasActive = false;

  const activeArtId = (): CombatArtId => {
    const slots = sanitizeCombatArtSlots(sv);
    const idx = Math.min(sv.artCur || 0, slots.length - 1);
    const id = (slots[idx] || 'whirlwind') as CombatArtId;
    return isCombatArtUnlocked(sv, id) ? id : 'whirlwind';
  };

  function fightTick(dt: number) {
    const me = getPlayer();
    const foes = getFoes();
    const arenaSession = getArenaSession();
    const simTime = getSimTime();
    let h = getHeight();
    const roll = getRoll();
    const move = getMove();
    const ledge = getLedge();
    const climb = getClimb();
    const swim = isSwimming();
    const sneak = isSneaking();
    const sprint = isSprinting();
    const heal = getHeal();
    const target = getTarget();
    const tool = getTool();
    const spirit = getSpirit();
    const cur = getCurToolSlot();

    me.since += dt;
    me.calm += dt;
    me.stun -= dt;
    me.chain -= dt;
    me.airChain = Math.max(0, me.airChain - dt);
    me.counter -= dt;
    if (h > 0.12 && me.block && !has('mid_air_deflect')) guardUp();
    if (me.shadowFallReady) {
      me.shadowFallReady.t -= dt;
      if (me.shadowFallReady.t <= 0 || h <= 0.05) me.shadowFallReady = null;
    }
    if (me.ninjutsuReady) {
      me.ninjutsuReady.t -= dt;
      const rf = me.ninjutsuReady.f;
      if (
        me.ninjutsuReady.t <= 0 ||
        !rf ||
        !rf.visible ||
        rf.position.distanceTo(P.position) > 6.5 ||
        (me.ninjutsuReady.nid === 'puppeteer' && !isPuppeteerEligible(rf))
      ) {
        me.ninjutsuReady = null;
      }
    }
    if (me.bestowalBlade > 0) {
      me.bestowalBlade = Math.max(0, me.bestowalBlade - dt);
      if (Math.random() < dt * 18) {
        const bp = P.position.clone().setY(P.position.y + 1.35).addScaledVector(fwd(), 0.95);
        burst(bp, 140, 0.035, 0xd82034);
      }
    }
    let guardQ = Math.max(0, getGuardQ() - dt);
    let artQ = Math.max(0, getArtQ() - dt);
    let strikeQ = getStrikeQ();
    if (strikeQ) {
      strikeQ.t -= dt;
      if (strikeQ.t <= 0) strikeQ = null;
    }
    setGuardQ(guardQ);
    setArtQ(artQ);
    setStrikeQ(strikeQ);

    if (!me.dead && me.stun <= 0 && !move && heal <= 0 && roll < 0 && !me.a && !me.mistStance && (!tool || tool.done)) {
      if (guardQ > 0 && !me.block) {
        guardQ = 0;
        setGuardQ(0);
        guardDown();
      } else if (artQ > 0) {
        artQ = 0;
        setArtQ(0);
        useCombatArt();
      } else if (strikeQ) {
        const sq = strikeQ;
        strikeQ = null;
        setStrikeQ(null);
        strike(sq.i);
      }
    }
    if (me.deflectChainT > 0) {
      me.deflectChainT = Math.max(0, me.deflectChainT - dt);
      if (me.deflectChainT <= 0) me.deflectChain = 0;
    }
    me.blockTime = me.block ? me.blockTime + dt : 0;
    if (me.umbrella) {
      if (me.dead || me.stun > 0 || move || ledge || climb || swim || roll >= 0) {
        closeUmbrella(false);
      } else {
        me.umbrella.t += dt;
        me.umbrella.spinCd = Math.max(0, me.umbrella.spinCd - dt);
      }
    }
    if (me.raven) {
      me.raven.t += dt;
      if (Math.random() < dt * 16) {
        const rp = P.position.clone().setY(P.position.y + 0.9 + Math.random() * 0.7);
        rp.x += (Math.random() - 0.5) * 0.65;
        rp.z += (Math.random() - 0.5) * 0.65;
        burst(rp, 140, 0.03, me.raven.formId === 'raven_great' ? 0xff6830 : 0x7c5cd6);
      }
      if (me.raven.t >= me.raven.dur) {
        me.raven = null;
        hud();
      }
    }
    if (me.abductionReady) {
      me.abductionReady.t -= dt;
      if (me.abductionReady.t <= 0) {
        me.abductionReady = null;
        hud();
      }
    }
    if (me.sabimaruCombo) {
      me.sabimaruCombo.t -= dt;
      if (me.sabimaruCombo.t <= 0) {
        me.sabimaruCombo = null;
        hud();
      }
    }
    if (me.spearPull) {
      me.spearPull.t -= dt;
      if (me.spearPull.t <= 0) {
        me.spearPull = null;
        hud();
      }
    }
    if (me.toolCombo) {
      me.toolCombo.t -= dt;
      if (me.toolCombo.t <= 0) me.toolCombo = null;
    }
    if (me.flameBlade > 0) {
      me.flameBlade = Math.max(0, me.flameBlade - dt);
      if (Math.random() < dt * 16) {
        const bp = P.position.clone().setY(P.position.y + 1.3).addScaledVector(fwd(), 0.7);
        burst(bp, 140, 0.03, me.flameAzure ? 0x62e8ff : 0xff7a1a);
      }
      if (me.flameBlade <= 0) me.flameAzure = false;
    }
    if (me.actAnim) {
      me.actAnim.t += dt;
      if (me.actAnim.t >= me.actAnim.dur) me.actAnim = null;
    }
    if (me.sweepReady) {
      me.sweepReady.t -= dt;
      if (me.sweepReady.t <= 0 || h <= 0.05) me.sweepReady = null;
    }
    if (h <= 0.05 && !me.sweepReady && me.lastSweepAtk) {
      resetSweepTracker(me);
    }
    if (me.lightning) {
      me.lightning.t += dt;
      if (Math.random() < dt * 12) {
        const bp = P.position.clone().setY(P.position.y + 1.8);
        spawnLightningBolt(bp, bp.clone().add(V((Math.random() - 0.5) * 0.7, 0.5, (Math.random() - 0.5) * 0.7)), 0x76f6ff);
      }
      if (me.lightning.t >= me.lightning.dur) {
        me.lightning = null;
        const lmRes =
          (has('lightning_master') ? 0.65 : 1) *
          (hasRelic('storm_caller') ? 0.75 : 1) *
          (hasRelic('mb_temple') ? 0.8 : 1);
        me.hp -= 22 * lmRes * (me.buffD > 0 ? 0.7 : 1);
        addPo(me, 24 * lmRes);
        me.stun = Math.max(me.stun, 0.7 * lmRes);
        inflictPlayerStatus('lightning', 70 * lmRes);
        burst(P.position.clone().setY(P.position.y + 1.3), 1650, 0.12, 0x6af0ff);
        sound(155, 0.25);
        say('⚡ تأخّرت في ردّ الصاعقة — صُعقت بالكهرباء!', 1.2);
        if (me.po >= 100) {
          me.po = 55;
          me.stun = 1.4;
          guardUp();
          say('انكسر توازنك');
        }
        if (me.hp <= 0) die();
      }
    }
    if (me.mistStance) {
      me.mistStance.t += dt;
      me.po = Math.max(0, me.po - 14 * dt);
      if (me.mistStance.t >= me.mistStance.dur) {
        const lv = me.mistStance.lv;
        me.mistStance = null;
        me.a = {
          k: { ...ART_MOVES.passageFinisher, dm: 18 + lv * 4, po: 22 + lv * 4 },
          t: 0,
          prev: 0,
          artId: 'mist_guard',
          artLv: lv,
          noBounce: true,
          pierce: 0.5,
          hitSet: new Set(),
        };
      }
    }
    if (me.dead) {
      me.dead -= dt;
      if (me.dead <= 0) {
        me.dead = 0;
        me.hp = 100;
        me.po = 0;
        me.stun = 0;
        setStam(100);
        respawn();
      }
    }
    let near1: FoeMesh | null = null;
    let ndSq = 9801;
    for (let idx = 0; idx < foes.length; idx++) {
      const f = foes[idx];
      if (f.u.dead || (f.u.ally && f.u.ally > 0)) continue;
      const dSq = (f.position.x - P.position.x) ** 2 + (f.position.z - P.position.z) ** 2 + (f.position.y - P.position.y) ** 2;
      if (dSq < ndSq) {
        ndSq = dSq;
        near1 = f;
      }
    }
    const nd = near1 ? Math.sqrt(ndSq) : 99;
    if (me.calm > 1.5 && !me.a) {
      const burnPoSlow = me.statuses.burn.active > 0 ? 0.55 : 1;
      const relicPoFast = hasRelic('rare_bamboo_shrine') ? 1.15 : 1;
      me.po = Math.max(0, me.po - (nd > 8 ? 30 : me.block ? 14 : 8) * burnPoSlow * relicPoFast * dt);
    }
    if (me.a) {
      const a = me.a;
      const k = a.k;
      a.prev = a.t;
      a.t += dt;
      if (k.kill) {
        if (!a.done && a.t >= k.w) {
          a.done = true;
          if (a.victim) deathblow(a.victim, a.stealthChunk);
        }
      } else {
        if (a.isWrapStep && me.dragonFangState?.wrap?.active) {
          const st = me.dragonFangState;
          const wr = st.wrap!;
          const targetFoe = st.target;
          const lockStillMatches = !st.hadLock || target === targetFoe;
          const stepRes = stepDragonFangWrap({
            progress: wr.progress,
            dur: wr.dur,
            dt,
            startAngle: wr.startAngle,
            startRadius: wr.startRadius,
            sideSign: wr.sideSign,
            playerPos: P.position,
            foe: targetFoe ? toDragonFangTargetInfo(targetFoe) : null,
            lockStillMatches,
            isBlocked: blocked,
            arenaBounds: getDragonFangBounds(targetFoe),
          });
          if (stepRes.aborted) {
            me.dragonFangState = null;
            me.artSeq = null;
            me.a = null;
            if (stepRes.reason) say(stepRes.reason, 1.2);
          } else {
            wr.progress = stepRes.nextProgress;
            wr.active = stepRes.active;
            P.position.x = stepRes.x;
            P.position.z = stepRes.z;
            P.rotation.y = stepRes.faceRotY;
            if (Math.random() < dt * 28) {
              burst(P.position.clone().setY(P.position.y + 0.9), 720, 0.02, 0xff8a65);
            }
            if (stepRes.completed) {
              wr.active = false;
              a.t = k.w + k.a;
            }
          }
        } else {
          if (k.lunge && a.t < k.w + k.a && nd > (a.artId === 'dragon_fang' ? 1.45 : 1.2)) {
            const nx = P.position.x + Math.sin(P.rotation.y) * k.lunge * dt;
            const nz = P.position.z + Math.cos(P.rotation.y) * k.lunge * dt;
            if (!blocked(nx, nz, 0.35, P.position.y)) {
              P.position.x = nx;
              P.position.z = nz;
            }
          }
          if (a.backLunge && a.t < k.w + k.a + k.r * 0.45) {
            const nx = P.position.x - Math.sin(P.rotation.y) * a.backLunge * dt;
            const nz = P.position.z - Math.cos(P.rotation.y) * a.backLunge * dt;
            if (!blocked(nx, nz, 0.35, P.position.y)) {
              P.position.x = nx;
              P.position.z = nz;
            }
          }
          if (a.t < k.w && nd < 3.2 && nd > 1.5 && !a.backLunge && !a.isWrapStep) {
            const nx = P.position.x + Math.sin(P.rotation.y) * 2 * dt;
            const nz = P.position.z + Math.cos(P.rotation.y) * 2 * dt;
            if (!blocked(nx, nz, 0.35)) {
              P.position.x = nx;
              P.position.z = nz;
            }
          }
        }
        if ((a.artId === 'diving_swallow' || a.shadowFall || a.stepTag === 'heaven_plunge') && a.t >= k.w * 0.55 && h > 0) {
          setVy(Math.min(getVy(), a.stepTag === 'heaven_plunge' ? -10.5 : -9.8));
        }
        if ((a.stepTag === 'heaven_air1' || a.stepTag === 'heaven_air2') && h > 0.1) {
          setVy(Math.max(getVy(), 1.4));
        }
        if (a.artId === 'sakura_dance' && h > 0.1) {
          // Keep player gracefully airborne throughout Sakura Dance so aerial follow-ups & lightning catch flow cleanly
          setVy(Math.max(getVy(), a.spinCount === 3 ? -1.8 : 0.8));
        }
        if (a.spawnWave && !a.spawnWave.spawned && a.t >= k.w) {
          a.spawnWave.spawned = true;
          spawnArtWave(a.spawnWave.charged, a.spawnWave.lv, 0);
          if (a.spawnWave.charged) spawnArtWave(true, a.spawnWave.lv, -1.35);
          sound(a.spawnWave.charged ? 175 : 320, 0.24);
          setShake(Math.max(getShake(), a.spawnWave.charged ? 0.32 : 0.18));
        }
        if (a.t >= k.w && !a.fxDone && a.artId) {
          a.fxDone = true;
          const col = COMBAT_ART_MAP[a.artId]?.color || 0xffc855;
          if (a.artId === 'whirlwind' || a.artId === 'mortal_draw') {
            spawnSlashWave(P.position, a.aoe || 2.9, col, 1.1);
            sound(a.artId === 'mortal_draw' ? 200 : 620, 0.16);
          } else if (a.artId === 'crescent_reaper') {
            const isSpin = a.stepTag === 'crescent_spin';
            const isHigh = a.stepTag === 'crescent_high';
            const wavePos = isSpin ? P.position : P.position.clone().addScaledVector(fwd(), isHigh ? 1.45 : 1.25);
            wavePos.y += isSpin ? 1.0 : isHigh ? 1.25 : 0.65;
            spawnSlashWave(wavePos, a.aoe || 3.4, isSpin ? 0xffa838 : col, isSpin ? 1.25 : 1.0);
            burst(wavePos, isSpin ? 340 : 880, isSpin ? 0.1 : 0.04, col);
            if (isSpin) setShake(Math.max(getShake(), 0.24));
            sound(isSpin ? 240 : isHigh ? 760 : 620, isSpin ? 0.22 : 0.12);
          } else if (a.artId === 'heaven_splitter') {
            const isPlunge = a.stepTag === 'heaven_plunge';
            const fp = P.position.clone().addScaledVector(fwd(), isPlunge ? 1.35 : 1.2);
            spawnSlashWave(fp, a.aoe || (isPlunge ? 3.1 : 2.8), isPlunge ? 0xb4ecff : col, isPlunge ? 0.4 : 1.05);
            burst(fp.clone().setY(fp.y + (isPlunge ? 0.5 : 1.2)), isPlunge ? 240 : 860, isPlunge ? 0.09 : 0.035, col);
            sound(isPlunge ? 220 : a.stepTag === 'heaven_air2' ? 920 : 780, isPlunge ? 0.2 : 0.1);
          } else if (a.artId === 'dragon_fang') {
            if (!a.isWrapStep) {
              const isAsc = a.stepTag === 'df_ascension';
              const fp = P.position.clone().addScaledVector(fwd(), isAsc ? 1.25 : 1.35);
              spawnSlashWave(fp, isAsc ? 3.2 : 2.1, isAsc ? 0xffc470 : col, isAsc ? 1.2 : 0.95);
              burst(fp.clone().setY(fp.y + (isAsc ? 1.45 : 1.05)), isAsc ? 320 : 920, isAsc ? 0.09 : 0.035, isAsc ? 0xffc470 : col);
              sound(isAsc ? 420 : a.stepTag === 'df_thrust2' ? 1120 : 980, isAsc ? 0.2 : 0.12);
            }
          } else if (a.artId === 'ichimonji' || a.artId === 'diving_swallow' || a.shadowFall) {
            const fp = P.position.clone().addScaledVector(fwd(), 1.3);
            spawnSlashWave(fp, a.aoe || 2.4, col, 0.3);
            burst(fp.clone().setY(fp.y + 0.4), 190, 0.08, col);
          } else if (a.artId === 'ashina_cross') {
            const fp = P.position.clone().addScaledVector(fwd(), 1.45);
            spawnSlashWave(fp, 3.0, 0xdceeff, 1.15);
            burst(fp.clone().setY(fp.y + 1.1), 1650, 0.055, 0xe8f4ff);
            sound(1420, 0.11);
          } else if (a.artId === 'one_mind') {
            const isFin = !!a.shockwave;
            const fp = P.position.clone().addScaledVector(fwd(), isFin ? 1.7 : 1.25);
            spawnSlashWave(fp, isFin ? 3.8 : 2.3, 0xffdc6e, isFin ? 1.1 : 1.2);
            burst(fp.clone().setY(fp.y + 1.1), isFin ? 320 : 1280, isFin ? 0.1 : 0.028, 0xffdc6e);
            sound(isFin ? 280 : 1180 + Math.random() * 240, isFin ? 0.22 : 0.08);
          } else if (a.artId === 'sakura_dance') {
            spawnSlashWave(P.position, 2.9 + (a.spinCount || 1) * 0.25, 0xffa6d2, 1.15);
            burst(P.position.clone().setY(P.position.y + 1.2), 920, 0.035, 0xffb6d8);
            sound(760 + (a.spinCount || 1) * 140, 0.12);
          } else if (a.artId === 'nightjar_slash' || a.artId === 'nightjar_reversal') {
            const fp = P.position.clone().addScaledVector(fwd(), 1.1);
            spawnSlashWave(fp, 2.1, col, 1.0);
            burst(fp.clone().setY(fp.y + 0.9), 760, 0.03, col);
          } else if (a.artId === 'praying_strikes' || a.artId === 'praying_exorcism') {
            const fp = P.position.clone().addScaledVector(fwd(), 1.05);
            const isEx = !!a.shockwave;
            if (isEx) spawnSlashWave(fp, 3.2, 0xffc048, 1.0);
            burst(fp.clone().setY(fp.y + 1.15), isEx ? 240 : 620, isEx ? 0.095 : 0.035, col);
            sound(isEx ? 185 : 520, isEx ? 0.2 : 0.1);
          } else if (a.artId === 'spiral_cloud') {
            const isFin = (a.stage || 0) === 2 && (a.spinCount || 0) === 3;
            spawnSlashWave(P.position, isFin ? 3.9 : 2.6 + (a.stage || 0) * 0.3, 0x7ce6ff, 1.1);
            burst(P.position.clone().setY(P.position.y + 1.15), isFin ? 360 : 960, isFin ? 0.09 : 0.025, 0x9cf4ff);
            sound(isFin ? 260 : 880 + (a.stage || 0) * 160, isFin ? 0.2 : 0.08);
          }
        }
        if (a.noHit) {
          // Non-damaging maneuver step (e.g., Dragon Fang wrap-around dash)
        } else if (a.aoe && !a.done && a.t >= k.w && a.t <= k.w + k.a + 0.04) {
          const aoeBonus = me.bestowalBlade > 0 ? 0.65 : 0;
          foes.forEach((f) => {
            if (a.done || f.u.dead || (f.u.ally && f.u.ally > 0)) return;
            const dF = Math.hypot(f.position.x - P.position.x, f.position.z - P.position.z);
            const yRange = a.fromAir || h > 0.2 ? 3.2 : 2.6;
            if (dF > a.aoe! + aoeBonus + 0.5 * f.scale.x || Math.abs(f.position.y - P.position.y) > yRange) return;
            if (a.aoeCone !== undefined) {
              const dot = ((f.position.x - P.position.x) * Math.sin(P.rotation.y) + (f.position.z - P.position.z) * Math.cos(P.rotation.y)) / (dF || 1);
              if (dF > 1.2 && dot < a.aoeCone) return;
            }
            hitFoe(f, a, f.position.clone().setY(f.position.y + 1.1 * f.scale.y));
          });
        } else if (!a.done) {
          const hitPad = a.bareHand ? 0.85 : me.bestowalBlade > 0 ? 0.72 : 0.45;
          const pBladeLen: [number, number] | undefined = a.bareHand
            ? [0.12, 1.55]
            : me.bestowalBlade > 0
              ? BESTOWAL_BLADE_LEN
              : undefined;
          foes.forEach((f) => {
            if (!a.done && !f.u.dead && !(f.u.ally && f.u.ally > 0)) {
              sweep(
                P,
                a,
                (seg) => {
                  if (!a.done && gap(seg, axis(f)) < hitPad * f.scale.x) hitFoe(f, a, seg[0].clone().lerp(seg[1], 0.6));
                },
                pBladeLen
              );
            }
          });
          if (me.flameBlade > 0) {
            const pFwd = fwd();
            igniteOboroTorchesNear(P.position.x + pFwd.x * 1.4, P.position.y, P.position.z + pFwd.z * 1.4, 2.2);
          }
        }
      }
      if (me.a === a) {
        if (me.artSeq && a.artId !== me.artSeq.id) {
          me.artSeq = null;
        }
        const matchingArtSeq = !!(me.artSeq && me.artSeq.queue.length && a.artId === me.artSeq.id);
        const end = k.w + k.a + (matchingArtSeq ? 0.02 : k.r);
        if (matchingArtSeq && me.artSeq && a.t >= k.w + k.a) {
          const nxt = me.artSeq.queue.shift()!;
          if (me.artSeq.id === 'dragon_fang' && nxt.isWrapStep) {
            const st = me.dragonFangState;
            const targetFoe = st?.target || nxt.artTarget || null;
            const lockOk = st ? !st.hadLock || target === targetFoe : true;
            const info = targetFoe ? toDragonFangTargetInfo(targetFoe) : null;
            const perm = info ? canWrapBehindTarget(info) : { allowed: false, reason: 'فُقد الهدف!' };
            const dest = info && lockOk && perm.allowed
              ? computeWrapDestination(P.position, info, blocked, getDragonFangBounds(targetFoe))
              : null;
            if (!targetFoe || !info || !lockOk || !perm.allowed || !dest || !dest.ok) {
              const reason = !lockOk
                ? 'تم إلغاء قفل الهدف — توقف الالتفاف بأمان'
                : !perm.allowed
                  ? perm.reason
                  : dest?.reason || 'لا يمكن الالتفاف خلف الهدف الآن';
              me.dragonFangState = null;
              me.artSeq = null;
              me.a = null;
              if (reason) say(reason, 1.3);
            } else {
              const startAngle = normalizeAngle(Math.atan2(P.position.x - info.x, P.position.z - info.z));
              const startRadius = Math.max(DRAGON_FANG_MIN_BODY_RADIUS, Math.hypot(P.position.x - info.x, P.position.z - info.z));
              const rawDelta = normalizeAngle(dest.destAngle - startAngle);
              st!.wrap = {
                active: true,
                progress: 0,
                dur: nxt.k.w + nxt.k.a,
                startAngle,
                startRadius,
                sideSign: rawDelta >= 0 ? 1 : -1,
              };
              sound(720, 0.11);
              me.a = {
                k: nxt.k,
                t: 0,
                prev: 0,
                artId: me.artSeq.id,
                artLv: me.artSeq.lv,
                noBounce: false,
                noHit: true,
                isWrapStep: true,
                stepTag: nxt.stepTag,
                artTarget: targetFoe,
                hitSet: new Set(),
              };
            }
          } else {
            if (me.artSeq.id === 'dragon_fang') {
              if (me.dragonFangState) me.dragonFangState.wrap = null;
              if (nxt.ascensionUp) {
                setVy(Math.max(getVy(), 3.2));
                h = Math.max(h, 0.08);
                setHeight(h);
              }
              const dfT = me.dragonFangState?.target || nxt.artTarget;
              if (dfT && !dfT.u.dead) face2(dfT);
            } else if (me.artSeq.id === 'shadowrush') {
              setVy(6.2);
              h = Math.max(h, 0.14);
              setHeight(h);
            } else if (me.artSeq.id === 'senpou_kick' && h > 0.05) {
              setVy(Math.max(getVy(), 2.4));
            } else if (me.artSeq.id === 'sakura_dance') {
              setVy(Math.max(getVy(), nxt.spinCount === 2 ? 3.2 : 1.6));
              h = Math.max(h, 0.25);
              setHeight(h);
            } else if (me.artSeq.id === 'heaven_splitter') {
              if (nxt.stepTag === 'heaven_air2') {
                setVy(Math.max(getVy(), 2.4));
                h = Math.max(h, 0.22);
                setHeight(h);
              } else if (nxt.stepTag === 'heaven_plunge') {
                setVy(Math.min(getVy(), -1.5));
                h = Math.max(h, 0.14);
                setHeight(h);
              }
            }
            if (me.a !== null) {
              me.a = {
                k: nxt.k,
                t: 0,
                prev: 0,
                artId: me.artSeq.id,
                artLv: me.artSeq.lv,
                pierce: nxt.pierce,
                noBounce: nxt.noBounce,
                aoe: nxt.aoe,
                aoeCone: nxt.aoeCone,
                shockwave: nxt.shockwave,
                fromAir: nxt.fromAir,
                plungeSlam: nxt.plungeSlam,
                plungeDm: nxt.plungeDm,
                plungePo: nxt.plungePo,
                shadowFall: nxt.shadowFall,
                sheathe: nxt.sheathe,
                bareHand: nxt.bareHand,
                backLunge: nxt.backLunge,
                flipDir: nxt.flipDir,
                spinCount: nxt.spinCount,
                stage: nxt.stage,
                chainWindow: nxt.chainWindow,
                chainNext: a.chainNext,
                stepTag: nxt.stepTag,
                isWrapStep: nxt.isWrapStep,
                ascensionUp: nxt.ascensionUp,
                artTarget: nxt.artTarget,
                noHit: nxt.noHit,
                hitSet: new Set(),
              };
            }
            const e = target || near();
            if (e && e.position.distanceTo(P.position) < 4.5) face2(e);
          }
        } else if (
          a.chainNext &&
          a.t >= k.w + k.a &&
          (a.artId === 'praying_strikes' || a.artId === 'praying_exorcism' || a.artId === 'spiral_cloud')
        ) {
          const lv = a.artLv || 1;
          const mBoost = has('martial_root') ? 1.2 : 1;
          if ((a.artId === 'praying_strikes' || a.artId === 'praying_exorcism') && (a.stage || 0) === 0) {
            me.a = {
              k: { ...ART_MOVES.prayingElbow, dm: Math.round((13 + lv * 3) * mBoost), po: Math.round((32 + lv * 7) * mBoost) },
              t: 0,
              prev: 0,
              artId: a.artId,
              artLv: lv,
              bareHand: true,
              noBounce: true,
              pierce: 0.48,
              stage: 1,
              chainWindow: 0.05,
              hitSet: new Set(),
            };
            sound(560, 0.1);
            const e = target || near();
            if (e && e.position.distanceTo(P.position) < 5) face2(e);
          } else if (a.artId === 'praying_exorcism' && (a.stage || 0) === 1 && !me.artCharge) {
            const isChargedEx = !!a.charged;
            me.a = {
              k: {
                ...ART_MOVES.exorcismFinisher,
                dm: Math.round(((isChargedEx ? 30 : 22) + lv * 6) * mBoost),
                po: Math.round(((isChargedEx ? 62 : 48) + lv * 10) * mBoost),
              },
              t: 0,
              prev: 0,
              artId: 'praying_exorcism',
              artLv: lv,
              bareHand: true,
              noBounce: true,
              pierce: isChargedEx ? 0.65 : 0.55,
              aoe: isChargedEx ? 3.3 : 2.7,
              aoeCone: 0.05,
              shockwave: true,
              charged: isChargedEx,
              stage: 2,
              hitSet: new Set(),
            };
            sound(240, 0.18);
            say(isChargedEx ? 'ضربة الطرد المشحونة!' : 'ختام الطرد!', 0.75);
            const e = target || near();
            if (e && e.position.distanceTo(P.position) < 5.5) face2(e);
          } else if (a.artId === 'spiral_cloud' && (a.stage || 0) < 2 && !matchingArtSeq) {
            const nextStage = (a.stage || 0) + 1;
            if (arenaSession?.mode === 'training' || spirit >= 1) {
              spendEmblems(1);
              const qNext = [1, 2].map((hi) => ({
                k: { ...ART_MOVES.spiralStep(nextStage, hi), dm: 11 + nextStage * 3 + lv * 3, po: 13 + nextStage * 4 + lv * 4 },
                noBounce: true,
                pierce: 0.45 + nextStage * 0.08,
                aoe: 3.1 + nextStage * 0.25,
                stage: nextStage,
                spinCount: hi + 1,
                chainWindow: 0.05,
              }));
              me.a = {
                k: { ...ART_MOVES.spiralStep(nextStage, 0), dm: 11 + nextStage * 3 + lv * 3, po: 13 + nextStage * 4 + lv * 4 },
                t: 0,
                prev: 0,
                artId: 'spiral_cloud',
                artLv: lv,
                noBounce: true,
                pierce: 0.45 + nextStage * 0.08,
                aoe: 3.1 + nextStage * 0.25,
                stage: nextStage,
                spinCount: 1,
                chainWindow: 0.05,
                hitSet: new Set(),
              };
              me.artSeq = { id: 'spiral_cloud', lv, queue: qNext };
              sound(940 + nextStage * 120, 0.14);
              const e = target || near();
              if (e && e.position.distanceTo(P.position) < 5.5) face2(e);
              hud();
            } else {
              a.chainNext = false;
            }
          }
        } else if (a.artId === 'shadowrush' && !a.shadowFall && !me.artSeq && a.t >= k.w + k.a && h <= 0.15) {
          // Lv1 Shadowrush still vaults over enemy and opens manual Shadowfall window!
          setVy(6.0);
          h = Math.max(h, 0.14);
          setHeight(h);
          me.shadowFallReady = { t: 1.0, lv: a.artLv || 1 };
          me.a = null;
          say('ارتداد فوق الخصم! اضغط هجوم لـ Shadowfall!', 0.9);
        } else if (a.next !== undefined && a.t > k.w + k.a + k.r * 0.35) {
          const n = a.next;
          me.a = null;
          me.artSeq = null;
          me.chain = 0.45;
          if (h > 0.1) me.airChain = 0.65;
          strike(n);
        } else if (a.t >= end) {
          const wasSheathe = !!(a.artId === 'ashina_cross' || a.artId === 'one_mind');
          me.a = null;
          me.artSeq = null;
          me.dragonFangState = null;
          me.chain = 0.35;
          if (wasSheathe) sound(1520, 0.06);
        }
      }
    }
    // Live hold-charge progression for Dragon Flash & Praying Strikes - Exorcism
    if (
      me.artCharge &&
      (me.dead ||
        me.stun > 0 ||
        move ||
        ledge ||
        climb ||
        tool ||
        (me.artCharge.id === 'praying_exorcism' && (!me.a || me.a.artId !== 'praying_exorcism')))
    ) {
      me.artCharge = null;
    }
    const artBtnEl = $('art');
    if (me.artCharge) {
      me.artCharge.t = Math.min(me.artCharge.maxT, me.artCharge.t + dt);
      const pct = Math.round((me.artCharge.t / (me.artCharge.id === 'dragon_flash' ? 0.45 : 0.25)) * 100);
      artBtnEl?.classList.add('charging');
      artBtnEl?.style.setProperty('--charge', `${Math.min(100, pct)}%`);
      if (me.artCharge.id === 'dragon_flash') {
        if (Math.random() < dt * 20) {
          burst(P.position.clone().setY(P.position.y + 0.9), 900, 0.02, 0x7ef2ff);
        }
        if (!me.artCharge.chargedOnce && me.artCharge.t >= 0.45) {
          me.artCharge.chargedOnce = true;
          spawnSlashWave(P.position, 2.4, 0x9cf8ff, 0.9);
          sound(1380, 0.14);
          say('ومضة التنين مشحونة بالكامل!', 0.6);
        }
      } else if (me.artCharge.id === 'praying_exorcism' && !me.artCharge.chargedOnce && me.artCharge.t >= 0.25) {
        me.artCharge.chargedOnce = true;
        burst(P.position.clone().setY(P.position.y + 1.1), 1180, 0.03, 0xffc048);
        sound(1120, 0.1);
      }
    } else {
      artBtnEl?.classList.remove('charging');
      artBtnEl?.style.removeProperty('--charge');
    }
    const chainReadyNow = !!(
      me.a &&
      ((me.a.artId === 'praying_strikes' && (me.a.stage || 0) === 0 && !me.a.chainNext) ||
        (me.a.artId === 'praying_exorcism' && (me.a.stage || 0) < 2 && !me.a.chainNext) ||
        (me.a.artId === 'spiral_cloud' && (me.a.stage || 0) < 2 && !me.a.chainNext))
    );
    artBtnEl?.classList.toggle('chain-ready', chainReadyNow);

    const isSheathedIai = !!(
      (me.artCharge && me.artCharge.id === 'dragon_flash') ||
      (me.a?.sheathe && (me.a.t < me.a.k.w || (me.a.t > me.a.k.w + me.a.k.a + 0.14 && !(me.artSeq && me.artSeq.queue.length))))
    );
    const isBareHandArt = !!(me.a && me.a.bareHand);
    const specialSword = !!(me.lightning || me.actAnim || me.mistStance || (me.a && (me.a.k.counterKind === 'lightning' || me.a.artId || me.a.noBounce)));
    const armed =
      !me.dead &&
      !ledge &&
      !climb &&
      !(sneak && !me.a) &&
      !isSheathedIai &&
      !isBareHandArt &&
      roll < 0 &&
      (!h || !!me.a || specialSword) &&
      (swim ? !!(me.a || me.block || specialSword) : !!(me.a || me.block || specialSword || (nd < 8 && !sprint)));
    kat.visible = (!armed && !swim && !ledge && !climb) || isSheathedIai || isBareHandArt;
    psw.visible = !!armed;
    updateUmbrellaVisual(dt);
    bestowalAura.visible = !!(armed && me.bestowalBlade > 0);
    if (bestowalAura.visible) {
      bestowalAuraMat.opacity = 0.28 + Math.sin(simTime * 18) * 0.14;
    }
    if (pswBladeMat && armed) {
      const fxKey = me.lightning
        ? 'lightning'
        : me.bestowalBlade > 0
          ? 'bestowal'
          : me.flameBlade > 0
            ? me.flameAzure
              ? 'azure'
              : 'flame'
            : me.deflectChain >= 2
              ? `chain_${Math.min(5, me.deflectChain)}`
              : 'steel';
      if (fxKey !== lastBladeFx) {
        lastBladeFx = fxKey;
        if (fxKey === 'lightning') {
          pswBladeMat.color.setHex(0xe2fdff);
          pswBladeMat.emissive.setHex(0x5ae8ff);
          pswBladeMat.emissiveIntensity = 1.55;
        } else if (fxKey === 'bestowal') {
          pswBladeMat.color.setHex(0xffd2d8);
          pswBladeMat.emissive.setHex(0xd82034);
          pswBladeMat.emissiveIntensity = 1.45;
        } else if (fxKey === 'azure') {
          pswBladeMat.color.setHex(0xd8fbff);
          pswBladeMat.emissive.setHex(0x38d8ff);
          pswBladeMat.emissiveIntensity = 1.35;
        } else if (fxKey === 'flame') {
          pswBladeMat.color.setHex(0xffe4c2);
          pswBladeMat.emissive.setHex(0xff6818);
          pswBladeMat.emissiveIntensity = 1.35;
        } else if (fxKey.startsWith('chain_')) {
          const ch = me.deflectChain;
          pswBladeMat.color.setHex(0xede6d0);
          pswBladeMat.emissive.setHex(0x8f6b24);
          pswBladeMat.emissiveIntensity = 0.7 + Math.min(0.65, ch * 0.14);
        } else {
          pswBladeMat.color.setHex(0xd0d9e2);
          pswBladeMat.emissive.setHex(0x1a2028);
          pswBladeMat.emissiveIntensity = 1;
        }
      }
    }
    if (armed) {
      me.cur = me.a
        ? poseAt(me.a.k, me.a.t)
        : me.lightning
          ? mix(me.cur, LIGHTNING_CATCH, Math.min(1, dt * 24))
          : me.actAnim || me.mistStance
            ? mix(me.cur, MIKIRI_HOLD, Math.min(1, dt * 24))
            : mix(me.cur, me.stun > 0 ? LOW : me.block ? BLOCK : GUARD, Math.min(1, dt * 28));
      torso.rotation.y = me.a ? clamp(me.cur[3] * 0.25, -0.5, 0.5) : 0;
      hold(P, psw, me.cur, A, torso);
    } else {
      torso.rotation.y = 0;
      A.forEach((a) => (a.s.rotation.y = a.e.rotation.y = 0));
    }
    if (me.dead) {
      pivot.rotation.x = -1.5;
      pivot.position.y = 0.35;
    }
    clampPlayerToKageBarrier();
    foes.forEach((f) => updateFoe(f, dt));
    updateVfx(dt);
    const nextMsgT = getMsgT() - dt;
    setMsgT(nextMsgT);
    if (nextMsgT <= 0) setText($('msg'), '');

    // Perilous Attack HUD & Counter Windows (zero-allocation scan)
    let dangerFoe: FoeMesh | null = null;
    let dangerDSq = 144;
    for (let idx = 0; idx < foes.length; idx++) {
      const f = foes[idx];
      const u = f.u;
      if (u.dead || (u.ally && u.ally > 0) || !u.a || !u.a.k.peril || u.a.t >= u.a.k.w + u.a.k.a) continue;
      const dSq = (f.position.x - P.position.x) ** 2 + (f.position.z - P.position.z) ** 2 + (f.position.y - P.position.y) ** 2;
      if (dSq < dangerDSq) {
        dangerDSq = dSq;
        dangerFoe = f;
      }
    }
    const perilEl = $('peril');
    const pkind = dangerFoe?.u.a?.k.peril;
    if (dangerFoe && pkind) {
      const a = dangerFoe.u.a!;
      const tot = a.k.w + a.k.a;
      const pct = Math.max(0, Math.min(100, (1 - a.t / tot) * 100));
      setHidden(perilEl, false);
      setCls(perilEl, 'bolt', pkind === 4);
      setText($('pkanji'), pkind === 4 ? '雷' : '危');
      setText($('plbl'), ['', 'ضربة ساحقة لا تُصدّ', 'هجوم مسح أرضي', 'هجوم طعن خاطف', 'صاعقة برق مميتة'][pkind]);
      setText(
        $('phint'),
        [
          '',
          'ابتعد بالمراوغة (E / مراوغة)',
          'اقفز (Space) ثم اضغط قفز أو هجوم للركل!',
          'اندفع نحو العدو (E للأمام) — ميكيري',
          'اقفز (Space) ثم اضغط هجوم في الجو لإعادة البرق!',
        ][pkind]
      );
      setPct($('pfill'), pct);
    } else {
      setHidden(perilEl, true);
    }

    const antiAirVictim = ctx.getAntiAirVictim();
    const ctrEl = $('ctr');
    const hasCounter = me.counter > 0 && me.cf && !me.cf.u.dead && me.cf.position.distanceToSquared(P.position) < 20.25;
    const readyNinId = me.ninjutsuReady ? me.ninjutsuReady.nid : null;
    const readyNinDef = readyNinId ? NINJUTSU_MAP[readyNinId] : null;
    if (me.lightning && h > 0.05) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', true);
      setText(ctrEl, '⚡ البرق مشحون! اضغط هجوم (J) قبل الهبوط لإعادته!');
    } else if (antiAirVictim) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', false);
      setText(ctrEl, `忍 ضربة قاضية جوية متاحة ضد ${antiAirVictim.u.y.n}! اضغط هجوم (J) أو اغتيال!`);
    } else if (me.shadowFallReady && h > 0.1) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', false);
      setText(ctrEl, 'سقوط الظل (Shadowfall) جاهز! اضغط هجوم (J) أو فن القتال!');
    } else if (me.sweepReady && h > 0.1) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', false);
      setText(ctrEl, 'ركلة كاسحة متاحة! اضغط قفز أو هجوم (Space / J)');
    } else if (me.ninjutsuReady && readyNinDef) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', false);
      setText(ctrEl, `⚡ نينجوتسو متاح (${readyNinDef.name} ⚡${readyNinDef.cost}): اضغط اغتيال أو هجوم (J)`);
    } else if (hasCounter) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', me.counterKind === 'lightning');
      const chTag = me.deflectChain >= 2 ? ` ×${me.deflectChain}` : '';
      setText(
        ctrEl,
        me.counterKind === 'mikiri'
          ? 'نجح ميكيري! اضغط هجوم (J) لطعنة كوسابيمارو مضادة'
          : me.counterKind === 'sweep'
            ? 'نجحت الركلة! اضغط هجوم (J) لضربة كوسابيمارو قاضية'
            : me.counterKind === 'lightning'
              ? 'العدو مصعوق! اضغط هجوم (J) للانقضاض'
              : `صدّ مثالي${chTag}! اضغط هجوم (J) للرد المضاد`
      );
    } else if (me.deflectChain >= 2 && me.deflectChainT > 0) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', false);
      setText(ctrEl, `سلسلة صدّ كوسابيمارو ×${me.deflectChain}`);
    } else if (me.toolCombo && (!tool || tool.done)) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', !!me.toolCombo.azure);
      setText(ctrEl, `دمج الأداة: اضغط هجوم (J) لـ«${PROSTHETIC_TOOLS[me.toolCombo.i].katanaComboName}»!`);
    } else if (me.umbrella) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', me.umbrella.formId === 'umbrella_lilac');
      setText(
        ctrEl,
        `المظلة مفتوحة — صد (L) للدوران · هجوم (J) للقوة المُسقطة${me.umbrella.charges ? ` ★${me.umbrella.charges}` : ''}`
      );
    } else {
      setHidden(ctrEl, true);
    }

    const lightEl = $('light');
    setCls(
      lightEl,
      'cta',
      !!(
        hasCounter ||
        antiAirVictim ||
        (me.shadowFallReady && h > 0.1) ||
        (me.sweepReady && h > 0.1) ||
        (me.toolCombo && (!tool || tool.done)) ||
        (me.umbrella && me.umbrella.charges > 0) ||
        (me.ninjutsuReady && readyNinDef)
      )
    );
    setCls(lightEl, 'cta-bolt', !!(me.lightning && h > 0.05));
    setCls($('dodge'), 'cta', !!(pkind === 3 || pkind === 1));
    const jumpEl = $('jump');
    setCls(jumpEl, 'cta', !!(pkind === 2 || (me.sweepReady && h > 0.1)));
    setCls(jumpEl, 'cta-bolt', !!(pkind === 4 && !me.lightning));
    const blockEl = $('block');
    setCls(blockEl, 'air', h > 0.12 && has('mid_air_deflect'));
    const curForm = getActiveToolForm(sv, cur);
    const isTrain = arenaSession?.mode === 'training';
    const toolEl = $('tool');
    setCls(toolEl, 'air', h > 0.1);
    setCls(
      toolEl,
      'no-sp',
      !isTrain &&
        spirit < toolFormCost(sv, curForm) &&
        !me.umbrella &&
        !(me.abductionReady && cur === 7) &&
        !(me.spearPull && cur === 10) &&
        !(me.sabimaruCombo && cur === 9)
    );
    const curArtDef = COMBAT_ART_MAP[activeArtId()];
    if (curArtDef) {
      const artEl = $('art');
      setCls(artEl, 'air', (curArtDef.air !== 'ground' || !!me.shadowFallReady) && h > 0.1);
      setCls(artEl, 'no-sp', !isTrain && spirit < curArtDef.cost && !(me.shadowFallReady && h > 0.1));
    }
    syncEmblemHud();

    const bs =
      foes.find((f) => (f.u.y.boss || f.u.y.mainBoss) && f.u.st === 'chase' && !f.u.dead && f.position.distanceToSquared(P.position) <= 2025) ||
      foes.find((f) => f.u.y.miniBoss && f.u.st === 'chase' && !f.u.dead && f.position.distanceToSquared(P.position) <= 1444);
    const e = target || bs || (nd < 11 ? near1 : null);
    setHidden($('en'), !e);
    if (e) {
      const lifeDots = e.u.y.boss || e.u.y.miniBoss ? ' ' + '◆'.repeat(e.u.lives) : '';
      const phaseTag = (e.u.y.miniBoss || e.u.y.mainBoss || e.u.type === 'boss') && e.u.phase > 1 ? ` · م${e.u.phase === 3 ? '٣' : '٢'}` : '';
      setText($('nm'), e.u.y.n + lifeDots + phaseTag);
      setPct($('ehp'), (e.u.hp / e.u.y.hp) * 100);
      setPct($('epo'), e.u.po);
      setText($('eres'), getEnemyAuraNote(e.u.type));
      renderStatusBar($('estat'), e.u.statuses, false);
    } else {
      setHidden($('estat'), true);
      resetEnemyStatusSig();
    }
    setPct($('hp'), (me.hp / me.max) * 100);
    setPct($('po'), me.po);
  }

  let detLastColor = '';
  let detLastVis = '';
  let detLastRot = '';
  function stealthTick() {
    const me = getPlayer();
    const foes = getFoes();
    const sneak = isSneaking();
    const yaw = getYaw();
    const prey = findPrey();
    const antiAirVictim = findAntiAirTarget();
    setPrey(prey);
    setAntiAirVictim(antiAirVictim);

    const killEl = $('kill');
    const ninId = me.ninjutsuReady ? me.ninjutsuReady.nid : null;
    const ninDef = ninId ? NINJUTSU_MAP[ninId] : null;
    const canShowNinNow = !!(me.ninjutsuReady && ninDef && (!me.a || (me.a.k.kill && !me.a.ninjutsuConsumed && me.a.t >= me.a.k.w + 0.16)));
    const showNin = !!(canShowNinNow && (!prey || me.a?.k.kill) && !antiAirVictim);
    setHidden(killEl, !antiAirVictim && !prey && !showNin);
    setCls(killEl, 'nin', showNin);
    if (showNin && ninDef) {
      killEl.style.setProperty('--nin-accent', ninDef.accent);
      setText(killEl, `${ninDef.kanji} ${ninDef.name} ⚡${ninDef.cost}`);
    } else if (antiAirVictim) {
      setText(killEl, 'ضربة جوية 忍');
    } else if (prey) {
      setText(killEl, 'اغتيال');
    }
    renderNinjutsuBuffs();
    let top: FoeMesh | null = null;
    let score = 0;
    for (let idx = 0; idx < foes.length; idx++) {
      const f = foes[idx];
      const u = f.u;
      if (u.dead || u.y.boss || (u.ally && u.ally > 0)) continue;
      const baseV = u.st === 'chase' ? 3 : u.st === 'search' ? 2 : u.st === 'sus' ? 1 : 0;
      const v = baseV + u.alert;
      if (v > score) {
        score = v;
        top = f;
      }
    }
    const el = $('det');
    const hideDet = !top && !sneak;
    setHidden(el, hideDet);
    if (hideDet) return;
    const st = top ? top.u.st : 'patrol';
    setText(el.children[1] as HTMLElement, (ALERT_LABELS_BY_STATE[st] || 'هادئ') + (hidden() ? ' · مختبئ' : ''));
    const col = st === 'chase' ? '#ff5a3a' : st === 'patrol' ? '#d9d3c4' : '#ffd23a';
    if (detLastColor !== col) {
      detLastColor = col;
      el.style.color = col;
    }
    const vis = top ? 'visible' : 'hidden';
    const arrowEl = el.children[0] as HTMLElement;
    if (detLastVis !== vis) {
      detLastVis = vis;
      arrowEl.style.visibility = vis;
    }
    if (top) {
      const rotStr = 'rotate(' + (yaw - Math.atan2(P.position.x - top.position.x, P.position.z - top.position.z)).toFixed(2) + 'rad)';
      if (detLastRot !== rotStr) {
        detLastRot = rotStr;
        arrowEl.style.transform = rotStr;
      }
    }
    const bar = el.children[2]?.firstElementChild as HTMLElement | null;
    if (bar) {
      setPct(bar, top ? (st === 'chase' ? 1 : top.u.alert) * 100 : 0);
      if (bar.style.background !== col) bar.style.background = col;
    }
  }

  function gearTick(dt: number) {
    const me = getPlayer();
    const foes = getFoes();
    const arenaSession = getArenaSession();
    const roll = getRoll();
    const tool = getTool();
    const act = getAct();
    const cur = getCurToolSlot();

    if (tool) {
      const t = tool;
      if (me.dead || me.stun > 0.1 || roll >= 0) {
        setTool(null);
        RIG[10].position.set(0, 0, 0);
        RIG[10].rotation.set(0, 0, 0);
        hud();
      } else {
        if (t.i !== 3 || t.t < 0.32) me.stun = 0.05;
        t.t += dt;
        const k = t.t / DUR[t.i];
        const qNorm = Math.min(1, t.t / HIT[t.i]);
        const L1 = A[1];
        const RArm = A[0];
        kat.visible = true;
        psw.visible = false;
        if (t.i === 0) {
          L1.s.rotation.set(-1.65 * qNorm, 0, 0);
          L1.e.rotation.set(0, 0, 0);
        }
        if (t.i === 1) {
          L1.s.rotation.set(-1.35, 0, qNorm < 1 ? -1.3 * qNorm : 0.7);
          L1.e.rotation.set(qNorm < 1 ? -1.6 : -0.1, 0, 0);
          torso.rotation.y = qNorm < 1 ? -0.5 : 0.35;
        }
        if (t.i === 2) {
          const up = t.t < 0.45 ? ease(t.t / 0.45) : 0;
          const x = t.t < 0.45 ? -3 * up : t.t < 0.65 ? -3 + (t.t - 0.45) * 12 : -0.6;
          for (const a of [L1, RArm]) {
            a.s.rotation.set(x, 0, 0);
            a.e.rotation.set(-0.3, 0, 0);
          }
          torso.rotation.x = t.t < 0.45 ? -0.35 * up : 0.55;
          kat.visible = false;
        }
        if (t.i === 3) {
          L1.s.rotation.set(-1.45 + Math.sin(t.t * 40) * 0.04, 0, -0.15);
          L1.e.rotation.set(-0.1, 0, 0);
          torso.rotation.y = -0.2;
        }
        if (t.i === 4) {
          L1.s.rotation.set(t.t < HIT[4] ? 0.9 * qNorm : -2.3, 0, 0);
          L1.e.rotation.set(-0.5, 0, 0);
        }
        if (t.i === 7) {
          L1.s.rotation.set(-1.28, 0, qNorm < 1 ? -1.45 * qNorm : 1.35);
          L1.e.rotation.set(-0.25, 0, 0);
          torso.rotation.y = Math.sin(k * Math.PI * 2) * 0.85;
        }
        if (t.i === 8) {
          const raise = Math.sin(Math.min(1, k * 1.45) * Math.PI * 0.5);
          L1.s.rotation.set(-1.75 * raise, 0, 0.52 * raise);
          L1.e.rotation.set(-1.65 * raise, 0, 0);
          torso.rotation.y = 0.14 * raise;
        }
        if (t.i === 9) {
          const sDir = (t.stage || 0) % 2 ? 1 : -1;
          L1.s.rotation.set(-1.38, 0, sDir * (-0.95 + qNorm * 2.15));
          L1.e.rotation.set(-0.35, 0, 0);
          torso.rotation.y = sDir * (qNorm - 0.5) * 0.65;
        }
        if (t.i === 10) {
          if (t.followUp) {
            L1.s.rotation.set(-1.38, 0, -1.05 + qNorm * 2.15);
            L1.e.rotation.set(-0.25, 0, 0);
            torso.rotation.y = (qNorm - 0.5) * 0.95;
            RIG[10].position.set(0, -0.45 * (1 - qNorm), 0);
            RIG[10].rotation.set(0, 0, (qNorm - 0.5) * 0.75);
          } else {
            const ext = Math.sin(Math.min(1, k * 1.15) * Math.PI);
            L1.s.rotation.set(-1.52, 0, -0.05);
            L1.e.rotation.set(-0.08, 0, 0);
            torso.rotation.y = -0.18 * ext;
            RIG[10].position.set(0, -ext * 0.85, 0);
            RIG[10].rotation.set(0, 0, 0);
          }
        }
        if (t.i === 3) {
          // Open Living Force combo window only after the flame jet has genuinely started spraying
          if (!t.done && t.t >= 0.36) {
            t.done = true;
            me.toolCombo = { i: 3, t: 0.95, aim: t.aim, azure: t.formId === 'flame_azure' };
          }
        } else if (!t.done && t.t >= HIT[t.i]) {
          t.done = true;
          effect(t);
        }
        if (t.i === 3 && t.t > 0.2 && t.t < 1.15) {
          const d = fwd();
          const lv = sv.lv[3];
          const fId = t.formId || getActiveToolForm(sv, 3).id;
          const isAzure = fId === 'flame_azure';
          const isOkinaga = fId === 'flame_okinaga';
          const ruinsMul = (hasRelic('rare_ruins') ? 1.15 : 1) * (hasRelic('mboss_kagaribi') ? 1.15 : 1);
          const darkMul = sv.bellDark ? 1.15 : 1;
          const airMul = getAirDamageMul(!!t.air, 'tool') * ruinsMul * darkMul;
          fireMat.color.setHex(isAzure ? 0x62e8ff : sv.bellDark && !isOkinaga ? 0xc052ff : isOkinaga ? 0xff9a34 : 0xff7a1a);
          glow.color.setHex(isAzure ? 0x62e8ff : sv.bellDark ? 0xa848ff : 0xff7a1a);
          let n = isOkinaga ? 4 : 3;
          for (const o of fl) {
            if (o.t <= 0 && n) {
              n--;
              o.t = isOkinaga ? 0.52 : 0.4;
              const spd = isOkinaga ? 13 : 11;
              o.v.set(d.x * spd + (Math.random() - 0.5) * 4.5, (t.air ? -2.2 : 0) + (Math.random() - 0.3) * 2, d.z * spd + (Math.random() - 0.5) * 4.5);
              fp3.set([P.position.x + d.x * 0.8, P.position.y + 1.35, P.position.z + d.z * 0.8], o.i * 3);
            }
          }
          const flameRange = (isOkinaga ? 4.8 : isAzure ? 4.4 : 3.7) + lv * 0.55;
          igniteOboroTorchesNear(P.position.x + d.x * (flameRange * 0.55), P.position.y, P.position.z + d.z * (flameRange * 0.55), flameRange * 0.65);
          foes.forEach((f) => {
            if (inFront(f, flameRange, isOkinaga ? 0.55 : 0.72)) {
              const u = f.u;
              const isBeast = u.type === 'oni' || u.type === 'mb_north' || u.type === 'rare_oni_hollow';
              const isSpiritFoe = u.type === 'mnk' || u.type === 'boss' || u.type === 'rare_crypt';
              const dmMul = (isBeast && !isAzure ? 1.55 : isSpiritFoe && isAzure ? 1.65 : 1) * airMul;
              const poRate = (isAzure ? 24 : 9) * dmMul;
              if (isAzure) u.guards = 0;
              dmg(f, (11 + lv * 6.5) * dmMul * dt, poRate * dt, isBeast || isAzure);
              if (f === arenaSession?.foe && Math.random() < dt * 4) recordDrillEvent('tool');
              inflictFoeStatus(f, 'burn', (isOkinaga ? 62 : isAzure ? 58 : 42) * ruinsMul * darkMul * dt, { azure: isAzure });
            }
          });
          // Ignite lingering venom clouds with Flame Vent for explosive blast!
          for (let zi = venomZones.length - 1; zi >= 0; zi--) {
            const vz = venomZones[zi];
            if (Math.hypot(vz.x - (P.position.x + d.x * 2.5), vz.z - (P.position.z + d.z * 2.5)) < vz.rad + 2.2) {
              burst(V(vz.x, vz.y + 0.8, vz.z), 120, 0.16, isAzure ? 0x62e8ff : 0xff6220);
              spawnSlashWave(V(vz.x, vz.y, vz.z), 4.6, isAzure ? 0x62e8ff : 0xff6220, 0.5);
              foes.forEach((ff) => {
                if (!ff.u.dead && !(ff.u.ally && ff.u.ally > 0) && Math.hypot(ff.position.x - vz.x, ff.position.z - vz.z) < 4.5) {
                  dmg(ff, 26 * ruinsMul * darkMul, 26 * ruinsMul * darkMul, true);
                  inflictFoeStatus(ff, 'burn', 55 * ruinsMul * darkMul, { azure: isAzure });
                }
              });
              S.remove(vz.m);
              disposeOwned(vz.m);
              venomZones.splice(zi, 1);
              say('🔥 اشتعلت غيمة السم بانفجار ناري!', 1.2);
            }
          }
          if (Math.random() < 0.2) sound(isAzure ? 160 : 70, 0.15);
        }
        if (k >= 1) {
          setTool(null);
          RIG[10].position.set(0, 0, 0);
          RIG[10].rotation.set(0, 0, 0);
          torso.rotation.x = 0;
          hud();
        }
      }
    }
    glow.intensity = 0;
    let flameActive = false;
    for (let i = 0; i < fl.length; i++) {
      const o = fl[i];
      if (o.t > 0) {
        flameActive = true;
        o.t -= dt;
        fp3[i * 3] += o.v.x * dt;
        fp3[i * 3 + 1] += o.v.y * dt;
        fp3[i * 3 + 2] += o.v.z * dt;
        glow.intensity = 2;
        glow.position.set(fp3[i * 3], fp3[i * 3 + 1], fp3[i * 3 + 2]);
      } else if (fp3[i * 3 + 1] !== -20) {
        fp3[i * 3 + 1] = -20;
      }
    }
    if (flameActive || flameWasActive) {
      fg.attributes.position.needsUpdate = true;
      flameWasActive = flameActive;
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const o = shots[i];
      o.life -= dt;
      if (o.homing && !o.homing.u.dead) {
        const wantDir = tmp
          .set(
            o.homing.position.x - o.m.position.x,
            o.homing.position.y + 1.15 * (o.homing.scale.y || 1) - o.m.position.y,
            o.homing.position.z - o.m.position.z
          )
          .normalize();
        const spd = o.v.length() || 22;
        o.v.lerp(wantDir.multiplyScalar(spd), Math.min(1, dt * 11)).setLength(spd);
      }
      o.m.position.addScaledVector(o.v, dt);
      o.m.rotation.y += dt * 34;
      const m = o.m.position;
      const f = foes.find((fn) => {
        if (fn.u.dead || (fn.u.ally && fn.u.ally > 0) || (o.hitSet && o.hitSet.has(fn))) return false;
        const sc = fn.scale.x || 1;
        const xzPad = 0.72 * sc + 0.18;
        const centerY = fn.position.y + (fn.u.type === 'beast_wolf' ? 0.7 * sc : 1.1 * sc);
        const halfH = (fn.u.type === 'beast_wolf' ? 0.75 : 1.15) * sc;
        return Math.hypot(m.x - fn.position.x, m.z - fn.position.z) < xzPad && Math.abs(m.y - centerY) < halfH;
      });
      let killShot = false;
      if (f) {
        const isNimble =
          ['dual', 'mb_bamboo', 'rare_bamboo_shrine', 'rare_mist_peak', 'beast_wolf', 'archer_sniper', 'venom_viper', 'iron_dancer'].includes(f.u.type) ||
          !!bossTac(f.u.type)?.nimbleTag;
        const poise = (o.po ?? 7) * (isNimble ? 1.65 : 1);
        const hpDm = o.d * (o.pierce ? 1 : isNimble ? 1.25 : 1);
        if (o.pierce && o.pierce >= 0.65) f.u.guards = 0;
        if (f.u.aimKind === 'snipe' || f.u.aimKind === 'venom') {
          f.u.aimKind = undefined;
          if (f.u.aimLine) f.u.aimLine.visible = false;
          f.u.hurt = Math.max(f.u.hurt, 0.85);
          say('الشوريكن قاطع هجوم العدو!', 0.9);
        } else if (f.u.type === SUIGETSU_ID) {
          // Protocol §19.1: Shuriken delays Suigetsu's blink and cancels orb channeling
          f.u.blinkCd = Math.max(f.u.blinkCd || 0, 2.2);
          if (f.u.aimKind === 'orb') {
            f.u.aimKind = undefined;
            if (f.u.aimLine) f.u.aimLine.visible = false;
            f.u.hurt = Math.max(f.u.hurt, 0.6);
            say('الشوريكن أوقف انتقال سويغيتسو!', 0.95);
          }
        }
        if (f.u.y.antiAir && (f.u.jumpY || 0) > (f.u.type === HAYATE_ID ? 0.08 : 0.25)) {
          f.u.jumpVy = -5.5;
          f.u.hurt = Math.max(f.u.hurt, 1.3);
          dmg(f, hpDm * 1.4, poise * 2.2, true);
          say(f.u.type === 'beast_wolf' ? '💥 أسقطت الذئب في الجو بالشوريكن!' : '💥 أسقطت العدو من الهواء بالشوريكن!', 1.0);
        } else {
          dmg(f, hpDm, poise, isNimble || f.u.type === 'spear' || !!o.pierce);
          if (isNimble && o.po) say('الشوريكن أوقف رشاقة الخصم!', 0.7);
        }
        if (f === arenaSession?.foe) recordDrillEvent('tool');
        if (o.color === 0xd08aff) inflictFoeStatus(f, 'terror', 26);
        burst(m, 1700, 0.04, o.color || 0xffd27a);
        if (o.multiHit && o.multiHit > 1) {
          o.multiHit--;
          if (!o.hitSet) o.hitSet = new Set();
          o.hitSet.add(f);
        } else {
          killShot = true;
        }
      }
      if (killShot || o.life < 0) {
        S.remove(o.m);
        o.m.geometry.dispose();
        shots.splice(i, 1);
      }
    }
    const at = !!(act && act.i !== undefined);
    const lv = sv.lv[cur];
    const activeForm = getActiveToolForm(sv, cur);
    const upEl = $('up');
    setHidden(upEl, !at);
    if (at) setText(upEl, `شجرة الأدوات · ${activeForm.shortName} (م${lv}/4 · ${lv < 4 ? needText(cur) : 'مكتمل'})`);
    setText($('res'), `حديد ${sv.iron}  فولاذ ${sv.mat}  كهرمان ${qty('amber')}  جوهر ${qty('essence')}  Sen ${sv.coin}  خبرة ${sv.xp}`);
  }

  return {
    fightTick,
    stealthTick,
    gearTick,
  };
}
