import type { MoveKey, Pose } from '../../combat/combat';
import { MAIN_BOSS_MAP, MAIN_BOSSES } from '../mainBosses';
import { ALL_MINI_BOSSES, MINI_BOSS_MAP } from '../miniBosses';
import { TAKESHI_ID, buildTakeshiCombosAndPhases, getTakeshiCounterComboId } from './takeshiAI';
import { GORO_ID, buildGoroCombosAndPhases, getGoroCounterComboId } from './goroAI';
import { KUROGANE_ID, buildKuroganeCombosAndPhases, getKuroganeCounterComboId } from './kuroganeAI';
import { SUIGETSU_ID, buildSuigetsuCombosAndPhases, getSuigetsuCounterComboId } from './suigetsuAI';
import { KAIEN_ID, buildKaienCombosAndPhases, getKaienCounterComboId } from './kaienAI';
import { SHINOBU_ID, buildShinobuCombosAndPhases, getShinobuCounterComboId } from './shinobuAI';
import { HOMURA_ID, buildHomuraCombosAndPhases, getHomuraCounterComboId } from './homuraAI';
import { HAYATE_ID, buildHayateCombosAndPhases, getHayateCounterComboId } from './hayateAI';
import { OBORO_ID, buildOboroCombosAndPhases, getOboroCounterComboId } from './oboroAI';
import { KAGE_ID, KAGE_MAX_CONSEC_DEFLECTS, buildKageCombosAndPhases, getKageCounterComboId } from './kageAI';

export type BossArchetypeStyle =
  | 'aggressive'
  | 'defensive'
  | 'swift'
  | 'heavy'
  | 'technical'
  | 'spectral'
  | 'siege';

export type BossOutcome = 'none' | 'hit' | 'blocked' | 'deflected' | 'whiff';
export type BossDistanceBand = 'close' | 'mid' | 'far';
export type BossDefenseResultKind = 'none' | 'normal_block' | 'perfect_deflect';
export type BossObservedAction =
  | 'attack'
  | 'heavy'
  | 'deflect'
  | 'retreat'
  | 'heal'
  | 'jump'
  | 'whiff'
  | 'combat_art'
  | 'prosthetic'
  | 'backstab';

export interface BossDefenseProfile {
  archetypeStyle: BossArchetypeStyle;
  defensiveFrequency: number;
  normalBlockChance: number;
  perfectDeflectChance: number;
  perfectDeflectWindow: number;
  defenseCooldown: number;
  posturePressure: number;
  blockPosturePressure: number;
  blockSelfPostureCost: number;
  perfectDeflectPosturePressure: number;
  perfectDeflectSelfPostureCost: number;
  perfectDeflectCounterChance: number;
  blockCounterChance: number;
  blockRepositionChance: number;
  consecutiveDeflectCap: number;
  minReactionDelay: number;
  aggression: number;
  recoveryScale: number;
  antiAirBias: number;
  healPunishBias: number;
  gapCloseBias: number;
  feintChance: number;
}

export type BossComboTag =
  | 'opener'
  | 'light'
  | 'heavy'
  | 'delayed'
  | 'sweep'
  | 'thrust'
  | 'slam'
  | 'lightning'
  | 'leap'
  | 'spin'
  | 'anti_air'
  | 'gap_close'
  | 'punish'
  | 'solo'
  | 'counter'
  | 'flurry'
  | 'finisher'
  | 'diagonal'
  | 'vertical'
  | 'horizontal'
  | 'multi_hit';

export interface BossComboBranch {
  id: string;
  afterStep: number;
  onOutcome: BossOutcome | 'any';
  distance?: BossDistanceBand | 'any';
  requiresAirborne?: boolean;
  requiresRetreating?: boolean;
  requiresHealing?: boolean;
  requiresGuarding?: boolean;
  chance: number;
  nextMoves?: MoveKey[];
  reposition?: boolean;
  endCombo?: boolean;
  endRecoveryMul?: number;
  delayMul?: number;
}

export interface BossComboDef {
  id: string;
  name: string;
  moves: MoveKey[];
  tags: BossComboTag[];
  minRange: number;
  maxRange: number;
  phases: number[];
  weight: number;
  branches?: BossComboBranch[];
  recoveryMul?: number;
  allowRepeatPenalty?: boolean;
}

export interface BossPhaseTuning {
  phase: number;
  aggressionMul: number;
  recoveryMul: number;
  posturePressureMul: number;
  defensiveFreqDelta: number;
  normalBlockDelta: number;
  perfectDeflectDelta: number;
  defenseCdMul: number;
  comboIds: string[];
}

export interface BossAIProfile {
  id: string;
  isMainBoss: boolean;
  isPostBoss: boolean;
  weaponStyle: string;
  phaseCount: number;
  defense: BossDefenseProfile;
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
  minObservationCount: number;
  decisionInterval: number;
  arenaMargin: number;
}

export interface BossCombatState {
  enemyId: string;
  phase: number;
  decisionTimer: number;
  activeComboId: string | null;
  activeBranchId: string | null;
  stepIdx: number;
  lastComboId: string | null;
  recentComboIds: string[];
  lastOutcome: BossOutcome;
  defenseState: 'none' | 'blocking' | 'perfect_deflect';
  defenseTimer: number;
  defenseCd: number;
  counterCd: number;
  consecutiveBlocks: number;
  consecutiveDeflects: number;
  recoveryTimer: number;
  pendingReposition: boolean;
  lastDecisionReason: string;
  // Bounded observation window (never grows unbounded, never persisted)
  obsAttack: number;
  obsHeavy: number;
  obsDeflect: number;
  obsRetreat: number;
  obsHeal: number;
  obsJump: number;
  obsWhiff: number;
  obsArt: number;
  obsProsthetic: number;
  obsBackstab: number;
  obsTotal: number;
  obsDecayAcc: number;
}

export interface BossDecisionContext {
  distance: number;
  reach: number;
  facingCos: number;
  hasLOS: boolean;
  playerAirborne: boolean;
  playerAttacking: boolean;
  playerGuarding: boolean;
  playerBlockTime: number;
  playerRetreating: boolean;
  playerHealing: boolean;
  playerWhiffRecent: boolean;
  playerHpRatio: number;
  playerPoRatio: number;
  enemyHpRatio: number;
  enemyPoRatio: number;
  phase: number;
  arenaSpaceBehind: number;
  arenaSpaceFront: number;
  nearArenaEdge: boolean;
}

export interface BossDefenseEvalContext {
  isFrontHit: boolean;
  isCounter: boolean;
  isSweepPunish: boolean;
  isPerilous: boolean;
  isNoBounce: boolean;
  isHeavyPlayerAtk: boolean;
  playerPower: number;
  attackDmg: number;
  playerArtId?: string;
  inActiveSwing: boolean;
  inRecovery: boolean;
  isBroken: boolean;
  isShocked: boolean;
  isHurt: boolean;
  hasLOS: boolean;
  enemyPoRatio: number;
  distance: number;
}

export interface BossDefenseEvalResult {
  result: BossDefenseResultKind;
  dmgMul: number;
  playerPostureDelta: number;
  enemyPostureDelta: number;
  stunPlayer: number;
  reposition: boolean;
  counterComboId: string | null;
  defenseCooldownApplied: number;
  reason: string;
}

export interface BossComboChoice {
  combo: BossComboDef;
  firstMove: MoveKey;
  queuedMoves: MoveKey[];
  reason: string;
}

export interface BossBranchStepResult {
  move: MoveKey | null;
  branchId: string | null;
  reposition: boolean;
  endCombo: boolean;
  recoveryMul: number;
  queuedOverride?: MoveKey[];
  reason: string;
}

export interface BossAIDebugEvent {
  enemyId: string;
  phase: number;
  kind: 'combo' | 'branch' | 'defense' | 'interrupt' | 'phase' | 'target_lost';
  detail: string;
}

let debugTraceEnabled = false;
let debugTraceListener: ((ev: BossAIDebugEvent) => void) | null = null;
const debugRing: BossAIDebugEvent[] = [];
const DEBUG_RING_CAP = 64;

export function setBossAIDebugEnabled(enabled: boolean, listener?: (ev: BossAIDebugEvent) => void): void {
  debugTraceEnabled = enabled;
  debugTraceListener = listener ?? null;
  if (!enabled) debugRing.length = 0;
}

export function getBossAIDebugLog(): readonly BossAIDebugEvent[] {
  return debugRing;
}

function trace(enemyId: string, phase: number, kind: BossAIDebugEvent['kind'], detail: string): void {
  if (!debugTraceEnabled) return;
  const ev: BossAIDebugEvent = { enemyId, phase, kind, detail };
  if (debugRing.length >= DEBUG_RING_CAP) debugRing.shift();
  debugRing.push(ev);
  if (debugTraceListener) debugTraceListener(ev);
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const mir = (p: Pose): Pose => [-p[0], p[1], p[2], -p[3], p[4]];

// ─── Authentic Pose Vocabulary (reuses engine's verified 5-DOF pose format) ────
const mkM = (
  w: number,
  a: number,
  r: number,
  from: Pose,
  to: Pose,
  dm: number,
  po: number,
  extra?: Partial<MoveKey>
): MoveKey => ({ w, a, r, from, to, dm, po, ...extra });

// Horizontal sweeps (left->right, right->left, mirrored dual)
const P_HORIZ_L_FROM: Pose = [-0.54, 1.38, 0.1, -2.25, 0.16];
const P_HORIZ_L_TO: Pose = [0.3, 1.18, 0.48, 1.5, -0.08];
const P_HORIZ_R_FROM: Pose = [0.3, 1.38, 0.28, 2.08, 0.1];
const P_HORIZ_R_TO: Pose = [-0.42, 1.18, 0.44, -1.62, -0.08];
// Vertical overhead & heavy slam
const P_VERT_FROM: Pose = [0, 2.05, -0.06, 0, 2.38];
const P_VERT_TO: Pose = [0, 0.94, 0.58, 0, -0.4];
const P_HEAVY_FROM: Pose = [-0.36, 2.08, -0.16, -0.32, 2.62];
const P_HEAVY_TO: Pose = [0.1, 0.82, 0.64, 0.16, -0.58];
// Diagonal cuts (high-left to low-right, rising low-right to high-left)
const P_DIAG_DN_FROM: Pose = [-0.48, 1.88, -0.05, -1.6, 1.65];
const P_DIAG_DN_TO: Pose = [0.36, 0.88, 0.52, 1.45, -0.42];
const P_DIAG_UP_FROM: Pose = [0.42, 0.82, 0.18, 1.85, -0.55];
const P_DIAG_UP_TO: Pose = [-0.38, 1.92, 0.48, -1.25, 1.55];
// Rising anti-air slash
const P_RISING_FROM: Pose = [-0.32, 0.72, 0.26, -0.82, -0.78];
const P_RISING_TO: Pose = [-0.04, 2.02, 0.44, 0.2, 1.55];
// Spinning wide arc
const P_SPIN_FROM: Pose = [0.24, 1.24, 0.28, 2.65, 0];
const P_SPIN_TO: Pose = [-0.24, 1.22, 0.36, -3.1, -0.06];
// Thrust & low sweep & lightning
const P_THRUST_FROM: Pose = [-0.3, 1.2, -0.32, 0, 0];
const P_THRUST_TO: Pose = [-0.08, 1.2, 0.88, 0, 0];
const P_SWEEP_FROM: Pose = [-0.54, 0.74, 0.1, -2.15, -0.1];
const P_SWEEP_TO: Pose = [0.34, 0.64, 0.52, 1.65, -0.22];
const P_BOLT_FROM: Pose = [0.15, 2.08, -0.15, 0.62, 2.52];
const P_BOLT_TO: Pose = [-0.3, 0.94, 0.66, -1.72, -0.46];
const P_DUALX_FROM: Pose = [-0.56, 1.46, 0.1, -2.12, 0.25];
const P_DUALX_TO: Pose = [0.32, 1.1, 0.56, 1.42, -0.15];

interface MoveKit {
  horizL: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  horizR: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  horizLm: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  horizRm: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  vert: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  vertM: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  heavy: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  diagDown: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  diagUp: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  rising: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  spin: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  poke: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  leap: (w: number, dm: number, lunge?: number, po?: number) => MoveKey;
  dualX: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  delayed: (w: number, dm: number, po?: number, extra?: Partial<MoveKey>) => MoveKey;
  slam: (w: number, dm: number, lunge?: number) => MoveKey;
  sweep: (w: number, dm: number) => MoveKey;
  thrust: (w: number, dm: number, lunge?: number) => MoveKey;
  bolt: (w: number, dm: number, lunge?: number) => MoveKey;
}

const createMoveKit = (baseDm: number, basePo: number, spdMul: number, lungeMul: number): MoveKit => {
  const tw = (w: number) => Math.max(0.16, Number((w / spdMul).toFixed(3)));
  const d = (dm: number) => Math.max(8, Math.round(dm * baseDm));
  const p = (po: number | undefined, fallback: number) => Math.round((po ?? fallback) * basePo);
  return {
    horizL: (w, dm, po, x) => mkM(tw(w), 0.12, 0.34, P_HORIZ_L_FROM, P_HORIZ_L_TO, d(dm), p(po, 14), x),
    horizR: (w, dm, po, x) => mkM(tw(w), 0.12, 0.34, P_HORIZ_R_FROM, P_HORIZ_R_TO, d(dm), p(po, 14), x),
    horizLm: (w, dm, po, x) =>
      mkM(tw(w), 0.12, 0.34, mir(P_HORIZ_L_FROM), mir(P_HORIZ_L_TO), d(dm), p(po, 13), { m: 1, ...x }),
    horizRm: (w, dm, po, x) =>
      mkM(tw(w), 0.12, 0.34, mir(P_HORIZ_R_FROM), mir(P_HORIZ_R_TO), d(dm), p(po, 13), { m: 1, ...x }),
    vert: (w, dm, po, x) => mkM(tw(w), 0.14, 0.46, P_VERT_FROM, P_VERT_TO, d(dm), p(po, 20), x),
    vertM: (w, dm, po, x) =>
      mkM(tw(w), 0.14, 0.46, mir(P_VERT_FROM), mir(P_VERT_TO), d(dm), p(po, 19), { m: 1, ...x }),
    heavy: (w, dm, po, x) => mkM(tw(w), 0.17, 0.56, P_HEAVY_FROM, P_HEAVY_TO, d(dm), p(po, 30), { heavy: true, ...x }),
    diagDown: (w, dm, po, x) => mkM(tw(w), 0.13, 0.38, P_DIAG_DN_FROM, P_DIAG_DN_TO, d(dm), p(po, 16), x),
    diagUp: (w, dm, po, x) => mkM(tw(w), 0.13, 0.38, P_DIAG_UP_FROM, P_DIAG_UP_TO, d(dm), p(po, 17), x),
    rising: (w, dm, po, x) =>
      mkM(tw(w), 0.14, 0.42, P_RISING_FROM, P_RISING_TO, d(dm), p(po, 22), { lunge: 3.5 * lungeMul, ...x }),
    spin: (w, dm, po, x) => mkM(tw(w), 0.22, 0.46, P_SPIN_FROM, P_SPIN_TO, d(dm), p(po, 22), { lunge: 2.5 * lungeMul, ...x }),
    poke: (w, dm, po, x) =>
      mkM(tw(w), 0.15, 0.44, P_THRUST_FROM, P_THRUST_TO, d(dm), p(po, 18), { lunge: 4.5 * lungeMul, ...x }),
    leap: (w, dm, lunge = 7.5, po) =>
      mkM(tw(w), 0.16, 0.5, P_VERT_FROM, P_HEAVY_TO, d(dm), p(po, 26), { heavy: true, lunge: lunge * lungeMul }),
    dualX: (w, dm, po, x) =>
      mkM(tw(w), 0.18, 0.42, P_DUALX_FROM, P_DUALX_TO, d(dm), p(po, 24), { m: 2, heavy: true, lunge: 4.2 * lungeMul, ...x }),
    delayed: (w, dm, po, x) =>
      mkM(tw(w * 1.32), 0.15, 0.48, P_HEAVY_FROM, P_DIAG_DN_TO, d(dm), p(po, 26), { heavy: true, lunge: 3.2 * lungeMul, ...x }),
    slam: (w, dm, lunge = 5.5) =>
      mkM(tw(w), 0.17, 0.58, P_HEAVY_FROM, P_HEAVY_TO, d(dm), 0, { heavy: true, peril: 1, lunge: lunge * lungeMul }),
    sweep: (w, dm) => mkM(tw(w), 0.18, 0.56, P_SWEEP_FROM, P_SWEEP_TO, d(dm), 0, { peril: 2 }),
    thrust: (w, dm, lunge = 8.0) =>
      mkM(tw(w), 0.16, 0.56, P_THRUST_FROM, P_THRUST_TO, d(dm), 0, { peril: 3, lunge: lunge * lungeMul }),
    bolt: (w, dm, lunge = 6.5) =>
      mkM(tw(w), 0.2, 0.64, P_BOLT_FROM, P_BOLT_TO, d(dm), 0, { heavy: true, peril: 4, lunge: lunge * lungeMul }),
  };
};

// Small deterministic per-ID hash so every single enemy receives unique tunable numbers
function idHash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function jitter(id: string, salt: string, span: number): number {
  return (idHash(`${id}:${salt}`) - 0.5) * 2 * span;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

interface StyleArchetypeSeed {
  style: BossArchetypeStyle;
  defFreq: number;
  blockCh: number;
  deflectCh: number;
  deflectWin: number;
  defCd: number;
  poPress: number;
  blockPo: number;
  blockSelf: number;
  deflectPo: number;
  deflectSelf: number;
  deflectCounter: number;
  blockCounter: number;
  reposition: number;
  deflectCap: number;
  minReact: number;
  aggression: number;
  recovery: number;
  antiAir: number;
  healPunish: number;
  gapClose: number;
  feint: number;
  spdMul: number;
  lungeMul: number;
  hasLightning?: boolean;
  hasSlam?: boolean;
  hasTwin?: boolean;
  hasPolearm?: boolean;
}

// Bespoke defensive & kinetic identity per weapon style across all 40 bosses & mini-bosses
const MAIN_BOSS_SEEDS: Record<string, StyleArchetypeSeed> = {
  mboss_aokiba: {
    style: 'swift',
    defFreq: 0.62, blockCh: 0.62, deflectCh: 0.3, deflectWin: 0.24, defCd: 0.95,
    poPress: 1.06, blockPo: 15, blockSelf: 7, deflectPo: 24, deflectSelf: 3.5,
    deflectCounter: 0.72, blockCounter: 0.42, reposition: 0.48, deflectCap: 2, minReact: 0.14,
    aggression: 0.74, recovery: 0.92, antiAir: 0.65, healPunish: 0.72, gapClose: 0.78, feint: 0.28,
    spdMul: 1.12, lungeMul: 1.15, hasTwin: true, hasSlam: true,
  },
  oni: {
    style: 'heavy',
    defFreq: 0.34, blockCh: 0.84, deflectCh: 0.11, deflectWin: 0.18, defCd: 1.65,
    poPress: 1.38, blockPo: 24, blockSelf: 11, deflectPo: 31, deflectSelf: 6,
    deflectCounter: 0.45, blockCounter: 0.36, reposition: 0.14, deflectCap: 1, minReact: 0.28,
    aggression: 0.58, recovery: 1.18, antiAir: 0.38, healPunish: 0.62, gapClose: 0.64, feint: 0.16,
    spdMul: 0.86, lungeMul: 1.05, hasSlam: true,
  },
  mboss_tetsumori: {
    style: 'siege',
    defFreq: 0.72, blockCh: 0.72, deflectCh: 0.22, deflectWin: 0.22, defCd: 1.18,
    poPress: 1.24, blockPo: 20, blockSelf: 9, deflectPo: 29, deflectSelf: 4.5,
    deflectCounter: 0.6, blockCounter: 0.46, reposition: 0.18, deflectCap: 2, minReact: 0.2,
    aggression: 0.66, recovery: 1.04, antiAir: 0.48, healPunish: 0.58, gapClose: 0.68, feint: 0.2,
    spdMul: 0.95, lungeMul: 1.08, hasPolearm: true, hasSlam: true,
  },
  mboss_kasumi: {
    style: 'spectral',
    defFreq: 0.6, blockCh: 0.58, deflectCh: 0.33, deflectWin: 0.25, defCd: 1.02,
    poPress: 1.1, blockPo: 17, blockSelf: 7.5, deflectPo: 27, deflectSelf: 4,
    deflectCounter: 0.66, blockCounter: 0.38, reposition: 0.44, deflectCap: 2, minReact: 0.16,
    aggression: 0.68, recovery: 0.98, antiAir: 0.72, healPunish: 0.66, gapClose: 0.62, feint: 0.32,
    spdMul: 1.04, lungeMul: 1.05, hasPolearm: true, hasLightning: true, hasSlam: true,
  },
  mboss_namikage: {
    style: 'heavy',
    defFreq: 0.5, blockCh: 0.76, deflectCh: 0.18, deflectWin: 0.2, defCd: 1.38,
    poPress: 1.3, blockPo: 22, blockSelf: 10, deflectPo: 30, deflectSelf: 5.5,
    deflectCounter: 0.55, blockCounter: 0.4, reposition: 0.2, deflectCap: 1, minReact: 0.24,
    aggression: 0.62, recovery: 1.1, antiAir: 0.44, healPunish: 0.6, gapClose: 0.65, feint: 0.22,
    spdMul: 0.92, lungeMul: 1.1, hasSlam: true,
  },
  mboss_takehara: {
    style: 'swift',
    defFreq: 0.64, blockCh: 0.52, deflectCh: 0.36, deflectWin: 0.26, defCd: 0.88,
    poPress: 1.02, blockPo: 14, blockSelf: 6.5, deflectPo: 23, deflectSelf: 3.2,
    deflectCounter: 0.76, blockCounter: 0.44, reposition: 0.64, deflectCap: 2, minReact: 0.12,
    aggression: 0.82, recovery: 0.84, antiAir: 0.68, healPunish: 0.8, gapClose: 0.84, feint: 0.34,
    spdMul: 1.24, lungeMul: 1.18, hasTwin: true,
  },
  mboss_kagaribi: {
    style: 'aggressive',
    defFreq: 0.46, blockCh: 0.7, deflectCh: 0.2, deflectWin: 0.21, defCd: 1.26,
    poPress: 1.32, blockPo: 23, blockSelf: 10.5, deflectPo: 32, deflectSelf: 5,
    deflectCounter: 0.62, blockCounter: 0.48, reposition: 0.16, deflectCap: 2, minReact: 0.22,
    aggression: 0.8, recovery: 1.0, antiAir: 0.46, healPunish: 0.74, gapClose: 0.72, feint: 0.18,
    spdMul: 0.96, lungeMul: 1.12, hasSlam: true,
  },
  mboss_yukitsume: {
    style: 'technical',
    defFreq: 0.68, blockCh: 0.56, deflectCh: 0.34, deflectWin: 0.25, defCd: 0.92,
    poPress: 1.18, blockPo: 18, blockSelf: 8, deflectPo: 28, deflectSelf: 3.8,
    deflectCounter: 0.74, blockCounter: 0.44, reposition: 0.5, deflectCap: 2, minReact: 0.15,
    aggression: 0.76, recovery: 0.9, antiAir: 0.78, healPunish: 0.72, gapClose: 0.82, feint: 0.3,
    spdMul: 1.1, lungeMul: 1.2, hasLightning: true, hasSlam: true,
  },
  mboss_kokuen: {
    style: 'spectral',
    defFreq: 0.62, blockCh: 0.55, deflectCh: 0.35, deflectWin: 0.25, defCd: 0.94,
    poPress: 1.2, blockPo: 19, blockSelf: 8.5, deflectPo: 29, deflectSelf: 4.2,
    deflectCounter: 0.7, blockCounter: 0.42, reposition: 0.54, deflectCap: 2, minReact: 0.16,
    aggression: 0.74, recovery: 0.92, antiAir: 0.66, healPunish: 0.7, gapClose: 0.76, feint: 0.36,
    spdMul: 1.08, lungeMul: 1.12, hasTwin: true, hasLightning: true, hasSlam: true,
  },
  boss: {
    style: 'technical',
    defFreq: 0.75, blockCh: 0.5, deflectCh: 0.38, deflectWin: 0.27, defCd: 0.82,
    poPress: 1.24, blockPo: 20, blockSelf: 8.2, deflectPo: 31, deflectSelf: 3.7,
    deflectCounter: 0.83, blockCounter: 0.54, reposition: 0.46, deflectCap: 3, minReact: 0.11,
    aggression: 0.84, recovery: 0.81, antiAir: 0.78, healPunish: 0.82, gapClose: 0.86, feint: 0.35,
    spdMul: 1.16, lungeMul: 1.18, hasTwin: true, hasPolearm: true, hasLightning: true, hasSlam: true,
  },
};

const MINI_STYLE_SEEDS: Record<string, StyleArchetypeSeed> = {
  naginata: {
    style: 'technical', defFreq: 0.56, blockCh: 0.66, deflectCh: 0.24, deflectWin: 0.22, defCd: 1.18,
    poPress: 1.02, blockPo: 15, blockSelf: 7.5, deflectPo: 23, deflectSelf: 4,
    deflectCounter: 0.55, blockCounter: 0.36, reposition: 0.34, deflectCap: 2, minReact: 0.18,
    aggression: 0.62, recovery: 1.02, antiAir: 0.58, healPunish: 0.56, gapClose: 0.62, feint: 0.2,
    spdMul: 1.0, lungeMul: 1.06, hasPolearm: true, hasSlam: true,
  },
  scythe: {
    style: 'aggressive', defFreq: 0.44, blockCh: 0.64, deflectCh: 0.2, deflectWin: 0.2, defCd: 1.24,
    poPress: 1.05, blockPo: 16, blockSelf: 8, deflectPo: 24, deflectSelf: 4.4,
    deflectCounter: 0.52, blockCounter: 0.4, reposition: 0.36, deflectCap: 1, minReact: 0.19,
    aggression: 0.7, recovery: 0.98, antiAir: 0.52, healPunish: 0.62, gapClose: 0.68, feint: 0.24,
    spdMul: 1.04, lungeMul: 1.1, hasSlam: true,
  },
  kanabo: {
    style: 'heavy', defFreq: 0.36, blockCh: 0.82, deflectCh: 0.12, deflectWin: 0.17, defCd: 1.62,
    poPress: 1.32, blockPo: 22, blockSelf: 11, deflectPo: 29, deflectSelf: 6,
    deflectCounter: 0.42, blockCounter: 0.34, reposition: 0.12, deflectCap: 1, minReact: 0.28,
    aggression: 0.6, recovery: 1.18, antiAir: 0.34, healPunish: 0.52, gapClose: 0.56, feint: 0.14,
    spdMul: 0.84, lungeMul: 1.0, hasSlam: true,
  },
  greatbow: {
    style: 'swift', defFreq: 0.48, blockCh: 0.6, deflectCh: 0.22, deflectWin: 0.22, defCd: 1.2,
    poPress: 0.92, blockPo: 13, blockSelf: 7, deflectPo: 20, deflectSelf: 4,
    deflectCounter: 0.46, blockCounter: 0.3, reposition: 0.66, deflectCap: 1, minReact: 0.17,
    aggression: 0.52, recovery: 1.0, antiAir: 0.62, healPunish: 0.64, gapClose: 0.5, feint: 0.18,
    spdMul: 1.06, lungeMul: 0.96,
  },
  cannon: {
    style: 'siege', defFreq: 0.42, blockCh: 0.78, deflectCh: 0.14, deflectWin: 0.19, defCd: 1.5,
    poPress: 1.18, blockPo: 19, blockSelf: 9.5, deflectPo: 26, deflectSelf: 5.5,
    deflectCounter: 0.44, blockCounter: 0.32, reposition: 0.32, deflectCap: 1, minReact: 0.25,
    aggression: 0.56, recovery: 1.14, antiAir: 0.38, healPunish: 0.6, gapClose: 0.54, feint: 0.16,
    spdMul: 0.9, lungeMul: 0.98, hasSlam: true,
  },
  odachi_shield: {
    style: 'defensive', defFreq: 0.74, blockCh: 0.74, deflectCh: 0.2, deflectWin: 0.22, defCd: 1.12,
    poPress: 1.18, blockPo: 19, blockSelf: 8.5, deflectPo: 27, deflectSelf: 4.2,
    deflectCounter: 0.56, blockCounter: 0.42, reposition: 0.16, deflectCap: 2, minReact: 0.2,
    aggression: 0.58, recovery: 1.06, antiAir: 0.44, healPunish: 0.5, gapClose: 0.58, feint: 0.18,
    spdMul: 0.94, lungeMul: 1.02, hasSlam: true,
  },
  fist: {
    style: 'swift', defFreq: 0.6, blockCh: 0.56, deflectCh: 0.3, deflectWin: 0.24, defCd: 0.96,
    poPress: 1.0, blockPo: 14, blockSelf: 6.5, deflectPo: 22, deflectSelf: 3.4,
    deflectCounter: 0.72, blockCounter: 0.48, reposition: 0.44, deflectCap: 2, minReact: 0.13,
    aggression: 0.8, recovery: 0.88, antiAir: 0.64, healPunish: 0.72, gapClose: 0.78, feint: 0.26,
    spdMul: 1.2, lungeMul: 1.12, hasTwin: true,
  },
  tessen: {
    style: 'spectral', defFreq: 0.58, blockCh: 0.54, deflectCh: 0.32, deflectWin: 0.24, defCd: 1.02,
    poPress: 0.96, blockPo: 13, blockSelf: 6.5, deflectPo: 22, deflectSelf: 3.5,
    deflectCounter: 0.62, blockCounter: 0.34, reposition: 0.54, deflectCap: 2, minReact: 0.15,
    aggression: 0.66, recovery: 0.94, antiAir: 0.66, healPunish: 0.62, gapClose: 0.62, feint: 0.32,
    spdMul: 1.12, lungeMul: 1.06, hasTwin: true, hasLightning: true,
  },
  anchor: {
    style: 'heavy', defFreq: 0.4, blockCh: 0.8, deflectCh: 0.14, deflectWin: 0.18, defCd: 1.52,
    poPress: 1.28, blockPo: 21, blockSelf: 10.5, deflectPo: 28, deflectSelf: 5.5,
    deflectCounter: 0.46, blockCounter: 0.36, reposition: 0.16, deflectCap: 1, minReact: 0.26,
    aggression: 0.62, recovery: 1.16, antiAir: 0.36, healPunish: 0.54, gapClose: 0.6, feint: 0.16,
    spdMul: 0.86, lungeMul: 1.04, hasSlam: true,
  },
  trident: {
    style: 'technical', defFreq: 0.58, blockCh: 0.6, deflectCh: 0.26, deflectWin: 0.23, defCd: 1.08,
    poPress: 1.08, blockPo: 16, blockSelf: 7.5, deflectPo: 25, deflectSelf: 4,
    deflectCounter: 0.6, blockCounter: 0.38, reposition: 0.36, deflectCap: 2, minReact: 0.18,
    aggression: 0.68, recovery: 0.98, antiAir: 0.68, healPunish: 0.62, gapClose: 0.68, feint: 0.24,
    spdMul: 1.02, lungeMul: 1.1, hasPolearm: true, hasLightning: true,
  },
  kusarigama: {
    style: 'swift', defFreq: 0.56, blockCh: 0.5, deflectCh: 0.32, deflectWin: 0.24, defCd: 0.94,
    poPress: 0.98, blockPo: 13, blockSelf: 6.5, deflectPo: 22, deflectSelf: 3.4,
    deflectCounter: 0.68, blockCounter: 0.42, reposition: 0.6, deflectCap: 2, minReact: 0.13,
    aggression: 0.78, recovery: 0.88, antiAir: 0.68, healPunish: 0.76, gapClose: 0.82, feint: 0.34,
    spdMul: 1.18, lungeMul: 1.18, hasTwin: true,
  },
  tonfa: {
    style: 'defensive', defFreq: 0.68, blockCh: 0.66, deflectCh: 0.28, deflectWin: 0.24, defCd: 0.98,
    poPress: 1.04, blockPo: 15, blockSelf: 6.8, deflectPo: 24, deflectSelf: 3.5,
    deflectCounter: 0.7, blockCounter: 0.48, reposition: 0.36, deflectCap: 2, minReact: 0.15,
    aggression: 0.72, recovery: 0.92, antiAir: 0.54, healPunish: 0.66, gapClose: 0.72, feint: 0.22,
    spdMul: 1.12, lungeMul: 1.08, hasTwin: true,
  },
  flail: {
    style: 'aggressive', defFreq: 0.42, blockCh: 0.66, deflectCh: 0.18, deflectWin: 0.2, defCd: 1.32,
    poPress: 1.16, blockPo: 18, blockSelf: 9, deflectPo: 26, deflectSelf: 4.8,
    deflectCounter: 0.5, blockCounter: 0.42, reposition: 0.24, deflectCap: 1, minReact: 0.22,
    aggression: 0.76, recovery: 1.04, antiAir: 0.42, healPunish: 0.66, gapClose: 0.66, feint: 0.26,
    spdMul: 0.96, lungeMul: 1.08, hasSlam: true,
  },
  greataxe: {
    style: 'heavy', defFreq: 0.38, blockCh: 0.78, deflectCh: 0.14, deflectWin: 0.19, defCd: 1.54,
    poPress: 1.3, blockPo: 22, blockSelf: 10.5, deflectPo: 29, deflectSelf: 5.8,
    deflectCounter: 0.48, blockCounter: 0.38, reposition: 0.14, deflectCap: 1, minReact: 0.26,
    aggression: 0.64, recovery: 1.14, antiAir: 0.38, healPunish: 0.58, gapClose: 0.62, feint: 0.18,
    spdMul: 0.88, lungeMul: 1.04, hasSlam: true,
  },
  halberd_shield: {
    style: 'siege', defFreq: 0.72, blockCh: 0.72, deflectCh: 0.22, deflectWin: 0.22, defCd: 1.14,
    poPress: 1.2, blockPo: 19, blockSelf: 8.8, deflectPo: 27, deflectSelf: 4.4,
    deflectCounter: 0.58, blockCounter: 0.44, reposition: 0.18, deflectCap: 2, minReact: 0.2,
    aggression: 0.62, recovery: 1.05, antiAir: 0.52, healPunish: 0.54, gapClose: 0.62, feint: 0.2,
    spdMul: 0.94, lungeMul: 1.06, hasPolearm: true, hasLightning: true, hasSlam: true,
  },
  tengu_odachi: {
    style: 'swift', defFreq: 0.6, blockCh: 0.58, deflectCh: 0.3, deflectWin: 0.24, defCd: 0.98,
    poPress: 1.12, blockPo: 17, blockSelf: 7.5, deflectPo: 26, deflectSelf: 3.8,
    deflectCounter: 0.68, blockCounter: 0.42, reposition: 0.52, deflectCap: 2, minReact: 0.14,
    aggression: 0.76, recovery: 0.9, antiAir: 0.76, healPunish: 0.72, gapClose: 0.8, feint: 0.28,
    spdMul: 1.12, lungeMul: 1.18, hasLightning: true, hasSlam: true,
  },
  censer: {
    style: 'spectral', defFreq: 0.52, blockCh: 0.6, deflectCh: 0.26, deflectWin: 0.23, defCd: 1.16,
    poPress: 1.08, blockPo: 16, blockSelf: 7.8, deflectPo: 25, deflectSelf: 4.2,
    deflectCounter: 0.54, blockCounter: 0.34, reposition: 0.42, deflectCap: 2, minReact: 0.19,
    aggression: 0.64, recovery: 1.02, antiAir: 0.58, healPunish: 0.64, gapClose: 0.58, feint: 0.3,
    spdMul: 0.98, lungeMul: 1.02, hasPolearm: true, hasSlam: true,
  },
  greatsword: {
    style: 'heavy', defFreq: 0.5, blockCh: 0.74, deflectCh: 0.2, deflectWin: 0.21, defCd: 1.34,
    poPress: 1.34, blockPo: 23, blockSelf: 10, deflectPo: 30, deflectSelf: 5.2,
    deflectCounter: 0.56, blockCounter: 0.4, reposition: 0.16, deflectCap: 1, minReact: 0.23,
    aggression: 0.66, recovery: 1.1, antiAir: 0.44, healPunish: 0.6, gapClose: 0.66, feint: 0.22,
    spdMul: 0.92, lungeMul: 1.08, hasSlam: true,
  },
  blossom_naginata: {
    style: 'technical', defFreq: 0.66, blockCh: 0.54, deflectCh: 0.34, deflectWin: 0.25, defCd: 0.92,
    poPress: 1.1, blockPo: 16, blockSelf: 7.2, deflectPo: 25, deflectSelf: 3.6,
    deflectCounter: 0.74, blockCounter: 0.46, reposition: 0.5, deflectCap: 2, minReact: 0.14,
    aggression: 0.76, recovery: 0.88, antiAir: 0.72, healPunish: 0.72, gapClose: 0.78, feint: 0.32,
    spdMul: 1.14, lungeMul: 1.15, hasTwin: true, hasPolearm: true, hasLightning: true,
  },
  dragon_odachi: {
    style: 'technical', defFreq: 0.68, blockCh: 0.58, deflectCh: 0.34, deflectWin: 0.25, defCd: 0.94,
    poPress: 1.22, blockPo: 19, blockSelf: 8.2, deflectPo: 29, deflectSelf: 4,
    deflectCounter: 0.76, blockCounter: 0.48, reposition: 0.36, deflectCap: 2, minReact: 0.15,
    aggression: 0.78, recovery: 0.9, antiAir: 0.7, healPunish: 0.76, gapClose: 0.8, feint: 0.3,
    spdMul: 1.1, lungeMul: 1.16, hasLightning: true, hasSlam: true,
  },
};

function buildDefenseProfile(id: string, seed: StyleArchetypeSeed, isMainBoss: boolean, isPostBoss: boolean): BossDefenseProfile {
  const tierMul = isMainBoss ? 1.0 : isPostBoss ? 0.98 : 0.92;
  const blockPo = round3(clamp((seed.blockPo + jitter(id, 'bpo', 1.8)) * tierMul, 10, 28));
  // Guarantee boss self-posture on Normal Block is ALWAYS strictly positive and strictly smaller than player posture pressure
  const blockSelf = round3(clamp(seed.blockSelf + jitter(id, 'bself', 0.9), 2.5, Math.max(3, blockPo * 0.55)));
  const deflectPo = round3(clamp((seed.deflectPo + jitter(id, 'dpo', 2.2)) * tierMul, blockPo + 4, 38));
  const deflectSelf = round3(clamp(seed.deflectSelf + jitter(id, 'dself', 0.6), 1.5, Math.max(2, Math.min(blockSelf * 0.75, deflectPo * 0.3))));
  return {
    archetypeStyle: seed.style,
    defensiveFrequency: round3(clamp(seed.defFreq + jitter(id, 'df', 0.045), 0.26, 0.85)),
    normalBlockChance: round3(clamp(seed.blockCh + jitter(id, 'bc', 0.05), 0.42, 0.9)),
    perfectDeflectChance: round3(clamp(seed.deflectCh + jitter(id, 'dc', 0.035), 0.08, 0.48)),
    perfectDeflectWindow: round3(clamp(seed.deflectWin + jitter(id, 'dw', 0.015), 0.14, 0.32)),
    defenseCooldown: round3(clamp(seed.defCd + jitter(id, 'dcd', 0.09), 0.68, 1.95)),
    posturePressure: round3(clamp(seed.poPress + jitter(id, 'pp', 0.05), 0.82, 1.52)),
    blockPosturePressure: blockPo,
    blockSelfPostureCost: blockSelf,
    perfectDeflectPosturePressure: deflectPo,
    perfectDeflectSelfPostureCost: deflectSelf,
    perfectDeflectCounterChance: round3(clamp(seed.deflectCounter + jitter(id, 'dctr', 0.05), 0.35, 0.9)),
    blockCounterChance: round3(clamp(seed.blockCounter + jitter(id, 'bctr', 0.05), 0.22, 0.62)),
    blockRepositionChance: round3(clamp(seed.reposition + jitter(id, 'repo', 0.05), 0.08, 0.78)),
    consecutiveDeflectCap: seed.deflectCap,
    minReactionDelay: round3(clamp(seed.minReact + jitter(id, 'mr', 0.015), 0.09, 0.36)),
    aggression: round3(clamp(seed.aggression + jitter(id, 'agg', 0.04), 0.42, 0.92)),
    recoveryScale: round3(clamp(seed.recovery + jitter(id, 'rec', 0.045), 0.74, 1.32)),
    antiAirBias: round3(clamp(seed.antiAir + jitter(id, 'aa', 0.05), 0.25, 0.88)),
    healPunishBias: round3(clamp(seed.healPunish + jitter(id, 'hp', 0.05), 0.38, 0.92)),
    gapCloseBias: round3(clamp(seed.gapClose + jitter(id, 'gc', 0.05), 0.38, 0.92)),
    feintChance: round3(clamp(seed.feint + jitter(id, 'fe', 0.04), 0.08, 0.46)),
  };
}

// ─── Combo Builders (Tailored Per Boss / Mini-Boss & Per Phase) ──────────────
function buildMainBossCombos(id: string, weaponStyle: string, seed: StyleArchetypeSeed, phaseCount: number, reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  const k = createMoveKit(1.0 + (id === 'boss' ? 0.14 : 0.06), seed.poPress, seed.spdMul, seed.lungeMul);
  const allPhases = phaseCount >= 3 ? [1, 2, 3] : [1, 2];
  const combos: BossComboDef[] = [];
  const p1Ids: string[] = [];
  const p2Ids: string[] = [];
  const p3Ids: string[] = [];
  const counterIds: string[] = [];

  const push = (def: BossComboDef, targets: number[]) => {
    combos.push(def);
    if (targets.includes(1)) p1Ids.push(def.id);
    if (targets.includes(2)) p2Ids.push(def.id);
    if (targets.includes(3) && phaseCount >= 3) p3Ids.push(def.id);
    if (def.tags.includes('counter')) counterIds.push(def.id);
  };

  // Phase 1 Signature Combos (5 distinct combos tailored per weapon identity)
  if (id === 'boss') {
    // Shogun Kage: Phase 1 Katana Iaido, Phase 2 Yari Storm Spear, Phase 3 Twin Blades & Black Lightning
    push({
      id: `${id}_p1_iaido_chain`, name: 'سلسلة إيايدو الخسوف',
      moves: [k.horizL(0.46, 20, 15, { lunge: 3.6 }), k.horizR(0.28, 20, 15), k.vert(0.4, 26, 22)],
      tags: ['opener', 'horizontal', 'vertical', 'multi_hit', 'counter'], minRange: 0, maxRange: reach + 1.8, phases: [1], weight: 1.3,
      branches: [
        { id: 'b_blk_thrust', afterStep: 0, onOutcome: 'blocked', distance: 'mid', chance: 0.72, nextMoves: [k.thrust(0.68, 30, 8.8)] },
        { id: 'b_def_delay', afterStep: 1, onOutcome: 'deflected', chance: 0.7, nextMoves: [k.delayed(0.54, 28, 26)] },
        { id: 'b_hit_sweep', afterStep: 1, onOutcome: 'hit', chance: 0.55, nextMoves: [k.sweep(0.6, 26)] },
      ],
    }, [1]);
    push({
      id: `${id}_p1_diag_cross`, name: 'قطع مائل صاعد',
      moves: [k.diagDown(0.48, 22, 16, { lunge: 3 }), k.diagUp(0.32, 22, 18), k.heavy(0.54, 34, 30)],
      tags: ['diagonal', 'multi_hit', 'finisher', 'anti_air'], minRange: 0, maxRange: reach + 1.5, phases: [1], weight: 1.15,
      branches: [{ id: 'b_air_rise', afterStep: 0, onOutcome: 'any', requiresAirborne: true, chance: 0.85, nextMoves: [k.rising(0.34, 24, 24)] }],
    }, [1]);
    push({
      id: `${id}_p1_thrust_feint`, name: 'طعنة الخسوف',
      moves: [k.horizL(0.44, 18, 14), k.thrust(0.74, 32, 9.5)],
      tags: ['thrust', 'gap_close', 'punish'], minRange: 1.4, maxRange: reach + 3.6, phases: [1], weight: 1.05,
      branches: [{ id: 'b_whiff_repo', afterStep: 1, onOutcome: 'whiff', chance: 0.6, endCombo: true, reposition: true, endRecoveryMul: 0.9 }],
    }, [1]);
    push({
      id: `${id}_p1_delayed_cleave`, name: 'شقّ متأخر خادع',
      moves: [k.delayed(0.58, 28, 28), k.horizR(0.28, 20, 15)],
      tags: ['delayed', 'heavy', 'vertical'], minRange: 0, maxRange: reach + 1.4, phases: [1], weight: 0.95,
    }, [1]);
    push({
      id: `${id}_p1_sweep_solo`, name: 'مسح الساحة الملكي',
      moves: [k.sweep(0.66, 28), k.vert(0.42, 26, 22)],
      tags: ['sweep', 'horizontal', 'finisher'], minRange: 0, maxRange: reach + 1.6, phases: [1], weight: 0.9,
      branches: [{ id: 'b_retreat_leap', afterStep: 0, onOutcome: 'any', requiresRetreating: true, chance: 0.72, nextMoves: [k.leap(0.46, 30, 8.5)] }],
    }, [1]);
    // Phase 2: Storm Yari
    push({
      id: `${id}_p2_yari_skewer`, name: 'سلسلة رمح الصاعقة',
      moves: [k.poke(0.46, 20, 18), k.poke(0.32, 20, 18), k.thrust(0.62, 34, 9.5)],
      tags: ['opener', 'thrust', 'multi_hit', 'gap_close', 'counter'], minRange: 1.0, maxRange: reach + 3.8, phases: [2], weight: 1.35,
      branches: [
        { id: 'b_p2_close_sweep', afterStep: 0, onOutcome: 'blocked', distance: 'close', chance: 0.72, nextMoves: [k.sweep(0.58, 28)] },
        { id: 'b_p2_bolt_end', afterStep: 1, onOutcome: 'hit', chance: 0.45, nextMoves: [k.bolt(0.84, 40, 6.8)] },
      ],
    }, [2]);
    push({
      id: `${id}_p2_yari_spin`, name: 'دوامة الرمح القاطعة',
      moves: [k.spin(0.44, 24, 20), k.sweep(0.58, 28), k.thrust(0.62, 32, 9)],
      tags: ['spin', 'sweep', 'multi_hit', 'horizontal'], minRange: 0, maxRange: reach + 2.2, phases: [2], weight: 1.15,
    }, [2]);
    push({
      id: `${id}_p2_sky_bolt`, name: 'صاعقة السماء الإمبراطورية',
      moves: [k.bolt(0.92, 42, 7.2)],
      tags: ['lightning', 'solo', 'anti_air', 'punish'], minRange: 1.6, maxRange: reach + 4.4, phases: [2], weight: 1.0,
    }, [2]);
    push({
      id: `${id}_p2_rising_gale`, name: 'اندفاع الرمح الصاعد',
      moves: [k.rising(0.38, 22, 22), k.diagDown(0.34, 24, 18), k.slam(0.74, 38, 6.5)],
      tags: ['anti_air', 'diagonal', 'slam', 'finisher'], minRange: 0, maxRange: reach + 2.6, phases: [2], weight: 1.05,
    }, [2]);
    push({
      id: `${id}_p2_feint_lunge`, name: 'طعنة متأخرة برمح العاصفة',
      moves: [k.delayed(0.56, 26, 24), k.poke(0.3, 22, 20), k.sweep(0.58, 28)],
      tags: ['delayed', 'thrust', 'sweep'], minRange: 0.6, maxRange: reach + 2.8, phases: [2], weight: 0.95,
    }, [2]);
    // Phase 3: Nito Twin Blades + Black Lightning
    push({
      id: `${id}_p3_nito_eclipse`, name: 'عاصفة النصلين المزدوجين',
      moves: [k.horizL(0.38, 18, 14, { lunge: 4.5 }), k.horizLm(0.22, 18, 14), k.horizR(0.22, 18, 14), k.dualX(0.4, 26, 26), k.thrust(0.56, 34, 9.8)],
      tags: ['flurry', 'multi_hit', 'horizontal', 'thrust', 'counter'], minRange: 0, maxRange: reach + 2.8, phases: [3], weight: 1.35,
      branches: [
        { id: 'b_p3_def_bolt', afterStep: 2, onOutcome: 'deflected', chance: 0.65, nextMoves: [k.bolt(0.82, 42, 7.2)] },
        { id: 'b_p3_ret_leap', afterStep: 1, onOutcome: 'any', requiresRetreating: true, chance: 0.78, nextMoves: [k.leap(0.42, 28, 9.2), k.dualX(0.38, 26, 24)] },
      ],
    }, [3]);
    push({
      id: `${id}_p3_black_thunder`, name: 'رعد الخسوف الأسود',
      moves: [k.bolt(0.86, 44, 7.4), k.dualX(0.42, 24, 24)],
      tags: ['lightning', 'anti_air', 'gap_close', 'punish'], minRange: 1.2, maxRange: reach + 4.4, phases: [3], weight: 1.15,
    }, [3]);
    push({
      id: `${id}_p3_shadow_spin`, name: 'رقصة السيفين الدوارة',
      moves: [k.horizLm(0.38, 18, 14), k.spin(0.38, 24, 22), k.sweep(0.54, 28), k.dualX(0.42, 26, 24)],
      tags: ['spin', 'sweep', 'multi_hit', 'finisher'], minRange: 0, maxRange: reach + 2.4, phases: [3], weight: 1.15,
    }, [3]);
    push({
      id: `${id}_p3_aerial_cross`, name: 'صعود التنين المتقاطع',
      moves: [k.rising(0.36, 24, 22), k.vertM(0.28, 22, 20), k.slam(0.7, 42, 7.2)],
      tags: ['anti_air', 'vertical', 'slam', 'finisher'], minRange: 0, maxRange: reach + 2.6, phases: [3], weight: 1.05,
    }, [3]);
    push({
      id: `${id}_p3_delayed_twin`, name: 'وميض متأخر بالثنائي',
      moves: [k.delayed(0.52, 26, 24), k.horizRm(0.24, 18, 14), k.dualX(0.4, 26, 26)],
      tags: ['delayed', 'diagonal', 'multi_hit'], minRange: 0, maxRange: reach + 2.2, phases: [3], weight: 1.0,
    }, [3]);
  } else {
    // 9 Regional Main Bosses — tailored combos per weaponStyle & phase escalation
    const isHeavy = seed.style === 'heavy' || seed.style === 'aggressive' || seed.style === 'siege';
    const isSwift = seed.style === 'swift';
    const isTwin = !!seed.hasTwin;
    const isPole = !!seed.hasPolearm;
    const isBolt = !!seed.hasLightning;
    const isSlam = !!seed.hasSlam;

    // ── Phase 1 (5 distinct combos) ──
    push({
      id: `${id}_p1_opener`, name: `افتتاحية ${weaponStyle}`,
      moves: isTwin
        ? [k.horizL(0.42, 16, 13, { lunge: 3.6 }), k.horizLm(0.24, 16, 13), k.horizR(0.26, 18, 14)]
        : isHeavy
          ? [k.horizL(0.62, 24, 20, { lunge: 3.2 }), k.heavy(0.64, 34, 30)]
          : isPole
            ? [k.poke(0.52, 20, 16), k.horizR(0.36, 20, 16), k.sweep(0.68, 26)]
            : [k.horizL(0.48, 19, 15, { lunge: 3.5 }), k.horizR(0.3, 19, 15), k.vert(0.44, 24, 20)],
      tags: ['opener', 'horizontal', 'multi_hit', 'counter'],
      minRange: 0, maxRange: reach + 1.9, phases: [1], weight: 1.3,
      branches: [
        { id: 'b1_blk_mix', afterStep: 0, onOutcome: 'blocked', chance: 0.62, nextMoves: [isPole ? k.thrust(0.7, 30, 8.2) : k.sweep(0.64, 26)] },
        { id: 'b1_def_delay', afterStep: 1, onOutcome: 'deflected', chance: 0.68, nextMoves: [k.delayed(0.56, 26, 24)] },
        { id: 'b1_hit_fin', afterStep: 1, onOutcome: 'hit', chance: 0.52, nextMoves: [isTwin ? k.dualX(0.44, 24, 22) : k.diagDown(0.38, 24, 20)] },
      ],
    }, [1]);

    push({
      id: `${id}_p1_diagonal`, name: `تقاطع مائل`,
      moves: isTwin
        ? [k.diagDown(0.42, 18, 14), k.diagUp(0.28, 18, 16), k.dualX(0.44, 24, 22)]
        : [k.diagDown(0.52, 22, 18), k.diagUp(0.36, 22, 18)],
      tags: ['diagonal', 'anti_air', 'multi_hit'],
      minRange: 0, maxRange: reach + 1.5, phases: [1], weight: 1.1,
      branches: [
        { id: 'b_air_cut', afterStep: 0, onOutcome: 'any', requiresAirborne: true, chance: 0.8, nextMoves: [k.rising(0.38, 22, 22)] },
        { id: 'b_whiff_end', afterStep: 1, onOutcome: 'whiff', chance: 0.55, endCombo: true, reposition: true, endRecoveryMul: 1.05 },
      ],
    }, [1]);

    push({
      id: `${id}_p1_gap_close`, name: `اندفاع الإطباق`,
      moves: isSlam && isHeavy
        ? [k.leap(0.62, 30, 7.2), k.sweep(0.7, 28)]
        : [k.thrust(0.74, 30, 8.8)],
      tags: isHeavy ? ['leap', 'gap_close', 'punish'] : ['thrust', 'solo', 'gap_close', 'punish'],
      minRange: 1.3, maxRange: reach + 4.0, phases: [1], weight: 1.05,
      branches: [
        { id: 'b_heal_press', afterStep: 0, onOutcome: 'any', requiresHealing: true, chance: 0.78, nextMoves: [k.horizL(0.36, 20, 16, { lunge: 4 })] },
      ],
    }, [1]);

    push({
      id: `${id}_p1_sweep_arc`, name: `قوس المسح الواسع`,
      moves: isHeavy
        ? [k.sweep(0.76, 28), k.heavy(0.68, 34, 30)]
        : [k.spin(0.46, 22, 18), k.sweep(0.66, 26)],
      tags: ['sweep', 'spin', 'horizontal', 'finisher'],
      minRange: 0, maxRange: reach + 1.8, phases: [1], weight: 1.0,
    }, [1]);

    push({
      id: `${id}_p1_delayed_heavy`, name: `ضربة متأخرة ثقيلة`,
      moves: isSlam
        ? [k.delayed(0.64, 28, 28), k.slam(0.78, 38, 5.8)]
        : [k.delayed(0.58, 26, 26), k.vert(0.42, 24, 20)],
      tags: ['delayed', 'heavy', 'vertical'],
      minRange: 0, maxRange: reach + 1.6, phases: [1], weight: 0.92,
    }, [1]);

    // ── Phase 2 (5 distinct escalating combos) ──
    push({
      id: `${id}_p2_escalate`, name: `هجوم المرحلة الثانية`,
      moves: isTwin
        ? [k.horizL(0.36, 17, 14, { lunge: 4.4 }), k.horizRm(0.22, 17, 14), k.horizL(0.22, 17, 14), k.dualX(0.42, 26, 24)]
        : isHeavy
          ? [k.horizL(0.52, 26, 22, { lunge: 4 }), k.horizR(0.36, 26, 22), k.slam(0.74, 42, 6.2)]
          : [k.horizL(0.42, 22, 18, { lunge: 4.2 }), k.poke(0.3, 22, 18), k.sweep(0.6, 28), k.thrust(0.64, 32, 9)],
      tags: ['opener', 'multi_hit', 'flurry', 'counter'],
      minRange: 0, maxRange: reach + 2.4, phases: [2], weight: 1.35,
      branches: [
        { id: 'b2_def_feint', afterStep: 1, onOutcome: 'deflected', chance: 0.72, nextMoves: [k.delayed(0.5, 28, 26)] },
        { id: 'b2_blk_peril', afterStep: 2, onOutcome: 'blocked', chance: 0.68, nextMoves: [isSlam ? k.slam(0.7, 40, 6.4) : k.thrust(0.62, 32, 9)] },
        { id: 'b2_ret_chase', afterStep: 1, onOutcome: 'any', requiresRetreating: true, chance: 0.74, nextMoves: [k.leap(0.48, 30, 8.2)] },
      ],
    }, [2]);

    push({
      id: `${id}_p2_spin_sweep`, name: `إعصار السلاح`,
      moves: [k.spin(0.4, 24, 20), k.diagUp(0.3, 22, 20), isSlam ? k.slam(0.72, 40, 6) : k.sweep(0.58, 28)],
      tags: ['spin', 'diagonal', 'anti_air', 'finisher'],
      minRange: 0, maxRange: reach + 2.2, phases: [2], weight: 1.15,
    }, [2]);

    push({
      id: `${id}_p2_punish_rush`, name: `ملاحقة الثغرة`,
      moves: isBolt
        ? [k.bolt(0.88, 40, 6.8), k.horizL(0.34, 22, 18)]
        : [k.leap(0.5, 28, 8.0), k.diagDown(0.34, 24, 20), k.thrust(0.66, 32, 9.2)],
      tags: isBolt ? ['lightning', 'gap_close', 'punish'] : ['leap', 'thrust', 'gap_close', 'punish'],
      minRange: 1.4, maxRange: reach + 4.4, phases: [2], weight: 1.12,
    }, [2]);

    push({
      id: `${id}_p2_rising_anti_air`, name: `قاطع القفز`,
      moves: [k.rising(0.36, 22, 22), k.vert(0.34, 26, 22), isTwin ? k.dualX(0.4, 24, 24) : k.sweep(0.6, 28)],
      tags: ['anti_air', 'vertical', 'finisher'],
      minRange: 0, maxRange: reach + 2.4, phases: [2], weight: 1.0,
    }, [2]);

    push({
      id: `${id}_p2_solo_sig`, name: `ضربة المرحلة الحاسمة`,
      moves: isBolt ? [k.bolt(0.84, 42, 7.0)] : isSlam ? [k.slam(0.76, 44, 6.8)] : [k.thrust(0.64, 34, 9.6)],
      tags: isBolt ? ['lightning', 'solo', 'heavy'] : isSlam ? ['slam', 'solo', 'heavy'] : ['thrust', 'solo', 'heavy'],
      minRange: 0.8, maxRange: reach + 3.6, phases: [2], weight: 0.9,
      recoveryMul: 1.12,
    }, [2]);

    // ── Phase 3 (for 3-phase Main Bosses: 5 distinct final-form combos) ──
    if (phaseCount >= 3) {
      push({
        id: `${id}_p3_frenzy`, name: `ذروة القتال`,
        moves: isTwin
          ? [k.horizL(0.32, 18, 15, { lunge: 5 }), k.horizLm(0.18, 18, 15), k.horizR(0.18, 18, 15), k.horizRm(0.18, 18, 15), k.dualX(0.38, 28, 26)]
          : [k.horizL(0.36, 24, 20, { lunge: 4.8 }), k.horizR(0.26, 24, 20), k.spin(0.36, 26, 22), isSlam ? k.slam(0.66, 46, 7) : k.thrust(0.6, 36, 9.8)],
        tags: ['flurry', 'multi_hit', 'counter', 'finisher'],
        minRange: 0, maxRange: reach + 2.8, phases: [3], weight: 1.38,
        branches: [
          { id: 'b3_def_bolt', afterStep: 2, onOutcome: 'deflected', chance: 0.7, nextMoves: [isBolt ? k.bolt(0.8, 44, 7.2) : k.delayed(0.46, 30, 28)] },
          { id: 'b3_hit_slam', afterStep: 2, onOutcome: 'hit', chance: 0.58, nextMoves: [isSlam ? k.slam(0.64, 46, 6.8) : k.sweep(0.54, 30)] },
        ],
      }, [3]);

      push({
        id: `${id}_p3_cataclysm`, name: `ضربة النهاية`,
        moves: isBolt
          ? [k.bolt(0.8, 46, 7.5), k.diagDown(0.32, 26, 22), k.slam(0.68, 46, 7.0)]
          : [k.leap(0.44, 32, 8.8), k.slam(0.66, 48, 7.2), k.sweep(0.58, 32)],
        tags: isBolt ? ['lightning', 'slam', 'anti_air', 'punish'] : ['leap', 'slam', 'sweep', 'punish'],
        minRange: 0.8, maxRange: reach + 4.4, phases: [3], weight: 1.2,
      }, [3]);

      push({
        id: `${id}_p3_cross_storm`, name: `عاصفة التقاطع`,
        moves: [k.diagDown(0.36, 24, 20), k.diagUp(0.24, 24, 22), k.sweep(0.56, 30), k.thrust(0.6, 36, 10)],
        tags: ['diagonal', 'sweep', 'thrust', 'multi_hit'],
        minRange: 0, maxRange: reach + 2.8, phases: [3], weight: 1.12,
      }, [3]);

      push({
        id: `${id}_p3_delayed_exec`, name: `حُكم الإعدام المتأخر`,
        moves: [k.delayed(0.5, 30, 28), isTwin ? k.dualX(0.38, 28, 26) : k.heavy(0.5, 36, 32)],
        tags: ['delayed', 'heavy', 'vertical'],
        minRange: 0, maxRange: reach + 2.0, phases: [3], weight: 1.0,
      }, [3]);

      push({
        id: `${id}_p3_anti_air_finale`, name: `انقضاض السماء الأخيرة`,
        moves: [k.rising(0.34, 24, 22), isBolt ? k.bolt(0.78, 46, 7.5) : k.slam(0.66, 46, 7.2)],
        tags: ['anti_air', 'heavy', 'finisher'],
        minRange: 0, maxRange: reach + 3.2, phases: [3], weight: 1.05,
        recoveryMul: isSwift ? 0.94 : 1.06,
      }, [3]);
    }
  }

  const phases: BossPhaseTuning[] = allPhases.map((phase) => {
    if (phase === 1) {
      return {
        phase: 1, aggressionMul: 1.0, recoveryMul: 1.0, posturePressureMul: 1.0,
        defensiveFreqDelta: 0, normalBlockDelta: 0, perfectDeflectDelta: 0, defenseCdMul: 1.0,
        comboIds: p1Ids,
      };
    }
    if (phase === 2) {
      return {
        phase: 2, aggressionMul: 1.14, recoveryMul: 0.9, posturePressureMul: 1.12,
        defensiveFreqDelta: 0.05, normalBlockDelta: -0.04, perfectDeflectDelta: 0.05, defenseCdMul: 0.92,
        comboIds: p2Ids,
      };
    }
    return {
      phase: 3, aggressionMul: 1.26, recoveryMul: 0.82, posturePressureMul: 1.24,
      defensiveFreqDelta: 0.08, normalBlockDelta: -0.06, perfectDeflectDelta: 0.09, defenseCdMul: 0.85,
      comboIds: p3Ids,
    };
  });

  return { combos, phases, counterComboIds: counterIds };
}

function buildMiniBossCombos(id: string, weaponStyle: string, seed: StyleArchetypeSeed, reach: number, isPostBoss: boolean): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  const k = createMoveKit(isPostBoss ? 1.08 : 0.96, seed.poPress, seed.spdMul, seed.lungeMul);
  const combos: BossComboDef[] = [];
  const p1Ids: string[] = [];
  const p2Ids: string[] = [];
  const counterIds: string[] = [];

  const isHeavy = seed.style === 'heavy' || seed.style === 'siege';
  const isTwin = !!seed.hasTwin;
  const isPole = !!seed.hasPolearm;
  const isBolt = !!seed.hasLightning;
  const isSlam = !!seed.hasSlam;

  const push = (def: BossComboDef, targets: number[]) => {
    combos.push(def);
    if (targets.includes(1)) p1Ids.push(def.id);
    if (targets.includes(2)) p2Ids.push(def.id);
    if (def.tags.includes('counter')) counterIds.push(def.id);
  };

  // 4 distinct combos in phase 1 & 4 escalating combos in phase 2 (within 3–5 range!)
  push({
    id: `${id}_c1_sig`, name: `سلسلة ${weaponStyle}`,
    moves: isTwin
      ? [k.horizL(0.44, 15, 12, { lunge: 3.4 }), k.horizLm(0.26, 15, 12), k.horizR(0.28, 16, 13)]
      : isHeavy
        ? [k.horizL(0.62, 22, 18, { lunge: 2.8 }), k.heavy(0.68, 30, 28)]
        : isPole
          ? [k.poke(0.54, 19, 15), k.horizR(0.38, 18, 15), k.sweep(0.7, 24)]
          : [k.horizL(0.5, 18, 14, { lunge: 3.2 }), k.horizR(0.34, 18, 14), k.vert(0.46, 22, 18)],
    tags: ['opener', 'horizontal', 'multi_hit', 'counter'],
    minRange: 0, maxRange: reach + 1.8, phases: [1, 2], weight: 1.3,
    branches: [
      { id: 'mb_blk_br', afterStep: 0, onOutcome: 'blocked', chance: 0.58, nextMoves: [isPole ? k.thrust(0.72, 28, 7.6) : k.sweep(0.66, 24)] },
      { id: 'mb_def_del', afterStep: 1, onOutcome: 'deflected', chance: 0.62, nextMoves: [k.delayed(0.58, 24, 22)] },
      { id: 'mb_whiff_stop', afterStep: 1, onOutcome: 'whiff', chance: 0.52, endCombo: true, endRecoveryMul: 1.08 },
    ],
  }, [1, 2]);

  push({
    id: `${id}_c2_angle`, name: `قطع مائل`,
    moves: isTwin
      ? [k.diagDown(0.44, 16, 13), k.dualX(0.46, 22, 20)]
      : [k.diagDown(0.54, 20, 16), k.diagUp(0.38, 20, 16)],
    tags: ['diagonal', 'anti_air', 'multi_hit'],
    minRange: 0, maxRange: reach + 1.5, phases: [1, 2], weight: 1.08,
    branches: [
      { id: 'mb_air_rise', afterStep: 0, onOutcome: 'any', requiresAirborne: true, chance: 0.72, nextMoves: [k.rising(0.4, 20, 20)] },
    ],
  }, [1, 2]);

  push({
    id: `${id}_c3_gap`, name: `هجوم الإغلاق`,
    moves: isBolt
      ? [k.bolt(0.92, 36, 6.0)]
      : isSlam && isHeavy
        ? [k.leap(0.64, 26, 6.6), k.slam(0.82, 36, 5.5)]
        : [k.thrust(0.76, 28, 8.0)],
    tags: isBolt ? ['lightning', 'solo', 'gap_close', 'punish'] : isHeavy ? ['leap', 'slam', 'gap_close', 'punish'] : ['thrust', 'solo', 'gap_close', 'punish'],
    minRange: 1.2, maxRange: reach + 3.6, phases: [1, 2], weight: 1.0,
    branches: [
      { id: 'mb_heal_follow', afterStep: 0, onOutcome: 'any', requiresHealing: true, chance: 0.74, nextMoves: [k.horizL(0.38, 18, 15, { lunge: 3.8 })] },
    ],
  }, [1, 2]);

  push({
    id: `${id}_c4_spin_fin`, name: `دوامة ختامية`,
    moves: isSlam
      ? [k.sweep(0.72, 24), k.slam(0.8, 36, 5.8)]
      : [k.spin(0.48, 20, 16), k.delayed(0.56, 24, 22)],
    tags: ['spin', 'sweep', 'delayed', 'finisher'],
    minRange: 0, maxRange: reach + 1.8, phases: [1, 2], weight: 0.94,
  }, [1, 2]);

  // Phase 2 exclusive escalation combo
  push({
    id: `${id}_c5_phase2`, name: `ثورة المرحلة الثانية`,
    moves: isTwin
      ? [k.horizL(0.36, 16, 13, { lunge: 4.2 }), k.horizRm(0.22, 16, 13), k.dualX(0.42, 24, 22), k.thrust(0.66, 28, 8.2)]
      : isBolt
        ? [k.poke(0.44, 20, 16), k.bolt(0.84, 38, 6.4)]
        : isSlam
          ? [k.leap(0.52, 28, 7.6), k.horizR(0.34, 22, 18), k.slam(0.74, 40, 6.2)]
          : [k.delayed(0.52, 24, 22), k.spin(0.4, 22, 18), k.thrust(0.68, 30, 8.4)],
    tags: ['flurry', 'multi_hit', 'finisher', 'punish'],
    minRange: 0, maxRange: reach + 2.6, phases: [2], weight: 1.32,
  }, [2]);

  const phases: BossPhaseTuning[] = [
    {
      phase: 1, aggressionMul: 1.0, recoveryMul: 1.04, posturePressureMul: 1.0,
      defensiveFreqDelta: 0, normalBlockDelta: 0, perfectDeflectDelta: 0, defenseCdMul: 1.0,
      comboIds: p1Ids,
    },
    {
      phase: 2, aggressionMul: 1.15, recoveryMul: 0.92, posturePressureMul: 1.12,
      defensiveFreqDelta: 0.05, normalBlockDelta: -0.03, perfectDeflectDelta: 0.05, defenseCdMul: 0.92,
      comboIds: p2Ids,
    },
  ];

  return { combos, phases, counterComboIds: counterIds };
}

// ─── Registry of All 40 Tailored Boss & Mini-Boss AI Profiles ────────────────
const PROFILE_MAP: Record<string, BossAIProfile> = {};

for (const mb of MAIN_BOSSES) {
  const seed = MAIN_BOSS_SEEDS[mb.id] || MAIN_BOSS_SEEDS.boss;
  const isTakeshi = mb.id === TAKESHI_ID;
  const isGoro = mb.id === GORO_ID;
  const isKurogane = mb.id === KUROGANE_ID;
  const isSuigetsu = mb.id === SUIGETSU_ID;
  const isKaien = mb.id === KAIEN_ID;
  const isShinobu = mb.id === SHINOBU_ID;
  const isHomura = mb.id === HOMURA_ID;
  const isHayate = mb.id === HAYATE_ID;
  const isOboro = mb.id === OBORO_ID;
  const isKage = mb.id === KAGE_ID;
  const phaseCount = isKurogane || isSuigetsu || isShinobu || isHomura || isHayate || isOboro || isKage ? 3 : mb.enemy.lives || (mb.enemy.moves3 ? 3 : 2);
  const built = isTakeshi
    ? buildTakeshiCombosAndPhases(mb.enemy.reach)
    : isGoro
      ? buildGoroCombosAndPhases(mb.enemy.reach)
      : isKurogane
        ? buildKuroganeCombosAndPhases(mb.enemy.reach)
        : isSuigetsu
          ? buildSuigetsuCombosAndPhases(mb.enemy.reach)
          : isKaien
            ? buildKaienCombosAndPhases(mb.enemy.reach)
            : isShinobu
              ? buildShinobuCombosAndPhases(mb.enemy.reach)
              : isHomura
                ? buildHomuraCombosAndPhases(mb.enemy.reach)
                : isHayate
                  ? buildHayateCombosAndPhases(mb.enemy.reach)
                  : isOboro
                    ? buildOboroCombosAndPhases(mb.enemy.reach)
                    : isKage
                      ? buildKageCombosAndPhases(mb.enemy.reach)
                      : buildMainBossCombos(mb.id, mb.weaponStyle, seed, phaseCount, mb.enemy.reach);
  const defense = buildDefenseProfile(mb.id, seed, true, false);
  if (isKage) {
    defense.defensiveFrequency = 0.75;
    defense.normalBlockChance = 0.5;
    defense.perfectDeflectChance = 0.38;
    defense.consecutiveDeflectCap = KAGE_MAX_CONSEC_DEFLECTS;
    defense.minReactionDelay = 0.11;
    defense.perfectDeflectCounterChance = 0.83;
    defense.blockCounterChance = 0.54;
    defense.blockRepositionChance = 0.46;
    defense.blockPosturePressure = 20;
    defense.blockSelfPostureCost = 8.2;
    defense.perfectDeflectPosturePressure = 31;
    defense.perfectDeflectSelfPostureCost = 3.7;
    defense.recoveryScale = 0.81;
    defense.feintChance = 0.35;
  }
  PROFILE_MAP[mb.id] = {
    id: mb.id,
    isMainBoss: true,
    isPostBoss: false,
    weaponStyle: mb.weaponStyle,
    phaseCount,
    defense,
    combos: built.combos,
    phases: built.phases,
    counterComboIds: built.counterComboIds,
    minObservationCount: isTakeshi || isGoro || isKurogane || isSuigetsu || isKaien || isShinobu || isHomura || isHayate || isOboro || isKage ? 4 : 3,
    decisionInterval: 0.14,
    arenaMargin: 1.6,
  };
}

for (const mini of ALL_MINI_BOSSES) {
  const isPostBoss = !!(mini as { isPostBoss?: boolean }).isPostBoss;
  const seed = MINI_STYLE_SEEDS[mini.weaponStyle] || MINI_STYLE_SEEDS.naginata;
  const built = buildMiniBossCombos(mini.id, mini.weaponStyle, seed, mini.enemy.reach, isPostBoss);
  PROFILE_MAP[mini.id] = {
    id: mini.id,
    isMainBoss: false,
    isPostBoss,
    weaponStyle: mini.weaponStyle,
    phaseCount: 2,
    defense: buildDefenseProfile(mini.id, seed, false, isPostBoss),
    combos: built.combos,
    phases: built.phases,
    counterComboIds: built.counterComboIds,
    minObservationCount: 4,
    decisionInterval: 0.18,
    arenaMargin: 1.4,
  };
}

export const BOSS_AI_PROFILES: Readonly<Record<string, BossAIProfile>> = PROFILE_MAP;
export const BOSS_AI_IDS: readonly string[] = Object.keys(PROFILE_MAP);

export function isBossAITarget(enemyId: string): boolean {
  return Boolean(PROFILE_MAP[enemyId]);
}

export function getBossAIProfile(enemyId: string): BossAIProfile | null {
  return PROFILE_MAP[enemyId] ?? null;
}

export function getBossPhaseTuning(profile: BossAIProfile, phase: number): BossPhaseTuning {
  const clampedPhase = clamp(phase, 1, profile.phaseCount);
  return profile.phases.find((p) => p.phase === clampedPhase) || profile.phases[profile.phases.length - 1];
}

// ─── Ephemeral Runtime State Lifecycle (NEVER persisted to SaveState) ────────
export function createBossCombatState(enemyId: string, phase = 1): BossCombatState {
  return {
    enemyId,
    phase,
    decisionTimer: 0,
    activeComboId: null,
    activeBranchId: null,
    stepIdx: 0,
    lastComboId: null,
    recentComboIds: [],
    lastOutcome: 'none',
    defenseState: 'none',
    defenseTimer: 0,
    defenseCd: 0,
    counterCd: 0,
    consecutiveBlocks: 0,
    consecutiveDeflects: 0,
    recoveryTimer: 0,
    pendingReposition: false,
    lastDecisionReason: 'init',
    obsAttack: 0,
    obsHeavy: 0,
    obsDeflect: 0,
    obsRetreat: 0,
    obsHeal: 0,
    obsJump: 0,
    obsWhiff: 0,
    obsArt: 0,
    obsProsthetic: 0,
    obsBackstab: 0,
    obsTotal: 0,
    obsDecayAcc: 0,
  };
}

export function resetBossCombatState(st: BossCombatState, phase = 1): void {
  st.phase = phase;
  st.decisionTimer = 0;
  st.activeComboId = null;
  st.activeBranchId = null;
  st.stepIdx = 0;
  st.lastComboId = null;
  st.recentComboIds.length = 0;
  st.lastOutcome = 'none';
  st.defenseState = 'none';
  st.defenseTimer = 0;
  st.defenseCd = 0;
  st.counterCd = 0;
  st.consecutiveBlocks = 0;
  st.consecutiveDeflects = 0;
  st.recoveryTimer = 0;
  st.pendingReposition = false;
  st.lastDecisionReason = 'reset';
  st.obsAttack = 0;
  st.obsHeavy = 0;
  st.obsDeflect = 0;
  st.obsRetreat = 0;
  st.obsHeal = 0;
  st.obsJump = 0;
  st.obsWhiff = 0;
  st.obsArt = 0;
  st.obsProsthetic = 0;
  st.obsBackstab = 0;
  st.obsTotal = 0;
  st.obsDecayAcc = 0;
}

export function tickBossCombatState(st: BossCombatState, dt: number): void {
  const wasReadyToDecay = st.defenseCd <= 0 && st.defenseTimer <= 0;
  if (st.decisionTimer > 0) st.decisionTimer = Math.max(0, st.decisionTimer - dt);
  if (st.defenseCd > 0) st.defenseCd = Math.max(0, st.defenseCd - dt);
  if (st.counterCd > 0) st.counterCd = Math.max(0, st.counterCd - dt);
  if (st.recoveryTimer > 0) st.recoveryTimer = Math.max(0, st.recoveryTimer - dt);
  if (st.defenseTimer > 0) {
    st.defenseTimer = Math.max(0, st.defenseTimer - dt);
    if (st.defenseTimer <= 0) st.defenseState = 'none';
  }
  // Gentle decay of observation memory every 4s so adaptation tracks current duel rhythm
  st.obsDecayAcc += dt;
  if (st.obsDecayAcc >= 4.0) {
    st.obsDecayAcc = 0;
    const f = 0.85;
    st.obsAttack *= f;
    st.obsHeavy *= f;
    st.obsDeflect *= f;
    st.obsRetreat *= f;
    st.obsHeal *= f;
    st.obsJump *= f;
    st.obsWhiff *= f;
    st.obsArt *= f;
    st.obsProsthetic *= f;
    st.obsBackstab *= f;
    st.obsTotal =
      st.obsAttack + st.obsHeavy + st.obsDeflect + st.obsRetreat + st.obsHeal + st.obsJump + st.obsWhiff + st.obsArt + st.obsProsthetic + st.obsBackstab;
  }
  // Only relax consecutive defense streaks after cooldown window was already clear
  if (wasReadyToDecay) {
    const step = Math.min(dt, 0.5);
    if (st.consecutiveBlocks > 0) st.consecutiveBlocks = Math.max(0, st.consecutiveBlocks - step * 0.5);
    if (st.consecutiveDeflects > 0) st.consecutiveDeflects = Math.max(0, st.consecutiveDeflects - step * 0.5);
  }
}

export function observeBossPlayerAction(st: BossCombatState, action: BossObservedAction): void {
  switch (action) {
    case 'attack': st.obsAttack = Math.min(18, st.obsAttack + 1); break;
    case 'heavy': st.obsHeavy = Math.min(18, st.obsHeavy + 1); break;
    case 'deflect': st.obsDeflect = Math.min(18, st.obsDeflect + 1); break;
    case 'retreat': st.obsRetreat = Math.min(18, st.obsRetreat + 1); break;
    case 'heal': st.obsHeal = Math.min(18, st.obsHeal + 1); break;
    case 'jump': st.obsJump = Math.min(18, st.obsJump + 1); break;
    case 'whiff': st.obsWhiff = Math.min(18, st.obsWhiff + 1); break;
    case 'combat_art': st.obsArt = Math.min(18, st.obsArt + 1); break;
    case 'prosthetic': st.obsProsthetic = Math.min(18, st.obsProsthetic + 1); break;
    case 'backstab': st.obsBackstab = Math.min(18, st.obsBackstab + 1); break;
  }
  st.obsTotal = Math.min(
    60,
    st.obsAttack + st.obsHeavy + st.obsDeflect + st.obsRetreat + st.obsHeal + st.obsJump + st.obsWhiff + st.obsArt + st.obsProsthetic + st.obsBackstab
  );
}

export function onBossInterrupt(st: BossCombatState, reason: string): void {
  st.activeComboId = null;
  st.activeBranchId = null;
  st.stepIdx = 0;
  st.defenseState = 'none';
  st.defenseTimer = 0;
  st.pendingReposition = false;
  st.lastOutcome = 'none';
  st.lastDecisionReason = `interrupt:${reason}`;
  trace(st.enemyId, st.phase, 'interrupt', reason);
}

export function onBossPhaseChange(st: BossCombatState, newPhase: number): void {
  st.phase = newPhase;
  st.activeComboId = null;
  st.activeBranchId = null;
  st.stepIdx = 0;
  st.lastComboId = null;
  st.recentComboIds.length = 0;
  st.defenseState = 'none';
  st.defenseTimer = 0;
  st.defenseCd = Math.max(st.defenseCd, 0.5);
  st.consecutiveBlocks = 0;
  st.consecutiveDeflects = 0;
  st.pendingReposition = false;
  st.lastOutcome = 'none';
  // Keep light observation carryover so phase shift feels intelligent without instant memory reset
  st.obsAttack *= 0.65;
  st.obsHeavy *= 0.65;
  st.obsDeflect *= 0.65;
  st.obsRetreat *= 0.65;
  st.obsHeal *= 0.65;
  st.obsJump *= 0.65;
  st.obsWhiff *= 0.65;
  st.obsTotal *= 0.65;
  st.lastDecisionReason = `phase:${newPhase}`;
  trace(st.enemyId, newPhase, 'phase', `transition->${newPhase}`);
}

export function onBossTargetLost(st: BossCombatState): void {
  st.activeComboId = null;
  st.activeBranchId = null;
  st.stepIdx = 0;
  st.defenseState = 'none';
  st.defenseTimer = 0;
  st.pendingReposition = false;
  st.lastDecisionReason = 'target_lost';
  trace(st.enemyId, st.phase, 'target_lost', 'cleared_queues');
}

export function recordBossSwingOutcome(st: BossCombatState, outcome: BossOutcome): void {
  st.lastOutcome = outcome;
}

// ─── Core Defensive Engine: Normal Block vs Perfect Deflect + Mutual Posture ─
export function evaluateBossDefense(
  profile: BossAIProfile,
  st: BossCombatState,
  ctx: BossDefenseEvalContext,
  rng: () => number = Math.random
): BossDefenseEvalResult {
  const noDef: BossDefenseEvalResult = {
    result: 'none',
    dmgMul: 1,
    playerPostureDelta: 0,
    enemyPostureDelta: 0,
    stunPlayer: 0,
    reposition: false,
    counterComboId: null,
    defenseCooldownApplied: 0,
    reason: 'open',
  };

  // Hard fairness / validity guards (never defend impossible states)
  if (!ctx.isFrontHit) return { ...noDef, reason: 'hit_from_behind' };
  if (!ctx.hasLOS) return { ...noDef, reason: 'no_los' };
  if (ctx.isBroken) return { ...noDef, reason: 'enemy_broken' };
  if (ctx.isShocked) return { ...noDef, reason: 'enemy_shocked' };
  if (ctx.isHurt) return { ...noDef, reason: 'enemy_hurt' };
  if (ctx.inActiveSwing) return { ...noDef, reason: 'mid_active_swing' };
  if (ctx.isCounter || ctx.isSweepPunish || ctx.isPerilous) return { ...noDef, reason: 'unblockable_counter_or_peril' };
  if (st.defenseCd > 0) return { ...noDef, reason: 'defense_cooldown' };

  const phaseTune = getBossPhaseTuning(profile, st.phase);
  const def = profile.defense;

  // Bounded observation shift (only after enough past observations)
  const observedEnough = st.obsTotal >= profile.minObservationCount;
  const spamRatio = observedEnough ? clamp((st.obsAttack + st.obsHeavy) / Math.max(1, st.obsTotal), 0, 1) : 0;
  const freqBoost = observedEnough ? spamRatio * 0.14 : 0;
  // Slightly less willing to defend when already near posture break so player pressure pays off
  const fatiguePenalty = ctx.enemyPoRatio > 0.78 ? 0.22 : ctx.enemyPoRatio > 0.55 ? 0.08 : 0;
  // Takeshi, Goro & Kurogane medium posture gently leans slightly more cautious/defensive (smooth shift, never impenetrable)
  const bossCaution =
    (profile.id === TAKESHI_ID || profile.id === GORO_ID) && ctx.enemyPoRatio >= 0.4 && ctx.enemyPoRatio < 0.72
      ? 0.06
      : profile.id === KUROGANE_ID && ctx.enemyPoRatio >= 0.35 && ctx.enemyPoRatio < 0.68
        ? 0.06
        : 0;
  const recoveryPenalty = ctx.inRecovery ? 0.3 : 0;
  const streakPenalty = Math.min(0.45, Math.floor(st.consecutiveBlocks) * 0.14 + Math.floor(st.consecutiveDeflects) * 0.22);

  const effectiveFreq = clamp(
    def.defensiveFrequency + phaseTune.defensiveFreqDelta + freqBoost + bossCaution - fatiguePenalty - recoveryPenalty - streakPenalty,
    0.05,
    0.88
  );

  // Piercing combat arts can still be partially blocked or deflected, never silently zeroed
  const rollFreq = rng();
  if (rollFreq >= effectiveFreq) {
    return { ...noDef, reason: 'freq_skip' };
  }

  // Decide between Perfect Deflect vs Normal Block
  const canPerfectDeflect =
    !ctx.inRecovery &&
    !ctx.isNoBounce &&
    Math.floor(st.consecutiveDeflects) < def.consecutiveDeflectCap &&
    ctx.enemyPoRatio < 0.88;

  const deflectChance = canPerfectDeflect
    ? clamp(def.perfectDeflectChance + phaseTune.perfectDeflectDelta + (observedEnough ? spamRatio * 0.06 : 0) - Math.floor(st.consecutiveDeflects) * 0.12, 0.04, 0.58)
    : 0;

  const heavyMul = ctx.isHeavyPlayerAtk ? 1.24 : 1.0;
  const pwrMul = clamp(ctx.playerPower || 1, 0.8, 1.8);
  const stylePick = rng();

  if (canPerfectDeflect && stylePick < deflectChance) {
    // ── Perfect Deflect ──
    const cd = round3(def.defenseCooldown * phaseTune.defenseCdMul * (1.18 + Math.floor(st.consecutiveDeflects) * 0.2));
    const playerPo = round3(def.perfectDeflectPosturePressure * phaseTune.posturePressureMul * (ctx.isHeavyPlayerAtk ? 1.15 : 1.0));
    // Small positive balance/effort cost so deflecting isn't an infinite free zero-posture lock
    const enemyPo = round3(clamp(def.perfectDeflectSelfPostureCost * heavyMul * pwrMul, 1.5, Math.max(2, playerPo * 0.35)));
    const kageForcedThirdCounter = profile.id === KAGE_ID && Math.floor(st.consecutiveDeflects) >= KAGE_MAX_CONSEC_DEFLECTS - 1;
    const canCounter =
      profile.counterComboIds.length > 0 &&
      (kageForcedThirdCounter || (st.counterCd <= 0 && rng() < def.perfectDeflectCounterChance));
    const counterComboId = canCounter
      ? profile.id === TAKESHI_ID
        ? getTakeshiCounterComboId(st.phase)
        : profile.id === GORO_ID
          ? getGoroCounterComboId(st.phase)
          : profile.id === KUROGANE_ID
            ? getKuroganeCounterComboId(st.phase, st.lastComboId ?? undefined)
            : st.enemyId === SUIGETSU_ID
              ? getSuigetsuCounterComboId(st.phase, st.lastComboId ?? undefined)
              : st.enemyId === KAIEN_ID
                ? getKaienCounterComboId(st.phase, st.lastComboId ?? undefined)
                : st.enemyId === SHINOBU_ID
                  ? getShinobuCounterComboId(st.phase, st.lastComboId ?? undefined)
                  : st.enemyId === HOMURA_ID
                    ? getHomuraCounterComboId(st.phase, st.lastComboId ?? undefined)
                    : st.enemyId === HAYATE_ID
                      ? getHayateCounterComboId(st.phase, st.lastComboId ?? undefined)
                      : st.enemyId === OBORO_ID
                        ? getOboroCounterComboId(st.phase, st.lastComboId ?? undefined)
                        : st.enemyId === KAGE_ID
                          ? getKageCounterComboId(st.phase, st.lastComboId ?? undefined)
                          : profile.counterComboIds[(rng() * profile.counterComboIds.length) | 0]
      : null;
    const reposition = !canCounter && rng() < def.blockRepositionChance * 0.7;

    st.defenseState = 'perfect_deflect';
    st.defenseTimer = Math.max(0.22, def.perfectDeflectWindow);
    st.defenseCd = cd;
    st.consecutiveDeflects = Math.min(def.consecutiveDeflectCap + 1, st.consecutiveDeflects + 1);
    st.consecutiveBlocks = 0;
    st.lastOutcome = 'deflected';
    if (canCounter) st.counterCd = Math.max(1.6, cd * 1.4);
    st.lastDecisionReason = 'perfect_deflect';
    trace(st.enemyId, st.phase, 'defense', `perfect_deflect pPo+${playerPo} ePo+${enemyPo}`);

    return {
      result: 'perfect_deflect',
      dmgMul: 0,
      playerPostureDelta: playerPo,
      enemyPostureDelta: enemyPo,
      stunPlayer: ctx.isHeavyPlayerAtk ? 0.56 : 0.44,
      reposition,
      counterComboId,
      defenseCooldownApplied: cd,
      reason: 'perfect_deflect',
    };
  }

  // ── Normal Block ──
  const cd = round3(def.defenseCooldown * phaseTune.defenseCdMul * (0.88 + Math.floor(st.consecutiveBlocks) * 0.14));
  const playerPo = round3(def.blockPosturePressure * phaseTune.posturePressureMul * (ctx.isHeavyPlayerAtk ? 1.18 : 1.0));
  // CRITICAL GUARANTEE: Normal Block always raises enemy posture by a smaller positive amount (> 0 and < playerPo)
  const rawEnemyPo = def.blockSelfPostureCost * heavyMul * pwrMul;
  const enemyPo = round3(clamp(rawEnemyPo, 2.0, Math.max(2.5, playerPo * 0.68)));
  const chipDmgMul = ctx.isNoBounce ? 0.28 : 0;
  const canCounter =
    !ctx.inRecovery &&
    !ctx.isNoBounce &&
    st.counterCd <= 0 &&
    profile.counterComboIds.length > 0 &&
    rng() < def.blockCounterChance;
  const counterComboId = canCounter
    ? profile.id === TAKESHI_ID
      ? getTakeshiCounterComboId(st.phase)
      : profile.id === GORO_ID
        ? getGoroCounterComboId(st.phase)
        : profile.id === KUROGANE_ID
          ? getKuroganeCounterComboId(st.phase, st.lastComboId ?? undefined)
          : st.enemyId === SUIGETSU_ID
            ? getSuigetsuCounterComboId(st.phase, st.lastComboId ?? undefined)
            : st.enemyId === KAIEN_ID
              ? getKaienCounterComboId(st.phase, st.lastComboId ?? undefined)
              : st.enemyId === SHINOBU_ID
                ? getShinobuCounterComboId(st.phase, st.lastComboId ?? undefined)
                : st.enemyId === HOMURA_ID
                  ? getHomuraCounterComboId(st.phase, st.lastComboId ?? undefined)
                  : st.enemyId === HAYATE_ID
                    ? getHayateCounterComboId(st.phase, st.lastComboId ?? undefined)
                    : st.enemyId === OBORO_ID
                      ? getOboroCounterComboId(st.phase, st.lastComboId ?? undefined)
                      : st.enemyId === KAGE_ID
                        ? getKageCounterComboId(st.phase, st.lastComboId ?? undefined)
                        : profile.counterComboIds[(rng() * profile.counterComboIds.length) | 0]
    : null;
  const reposition = !ctx.inRecovery && !canCounter && rng() < def.blockRepositionChance;

  st.defenseState = 'blocking';
  st.defenseTimer = 0.2;
  st.defenseCd = cd;
  st.consecutiveBlocks = Math.min(4, st.consecutiveBlocks + 1);
  st.lastOutcome = 'blocked';
  if (canCounter) st.counterCd = Math.max(1.8, cd * 1.5);
  st.lastDecisionReason = 'normal_block';
  trace(st.enemyId, st.phase, 'defense', `normal_block pPo+${playerPo} ePo+${enemyPo}`);

  return {
    result: 'normal_block',
    dmgMul: chipDmgMul,
    playerPostureDelta: playerPo,
    enemyPostureDelta: enemyPo,
    stunPlayer: ctx.isHeavyPlayerAtk ? 0.24 : 0.14,
    reposition,
    counterComboId,
    defenseCooldownApplied: cd,
    reason: 'normal_block',
  };
}

// ─── Combo Selection (Context + Phase + Bounded Observation + Anti-Repeat) ──
function distBandOf(distance: number, reach: number): BossDistanceBand {
  if (distance <= reach * 0.72) return 'close';
  if (distance <= reach * 1.35) return 'mid';
  return 'far';
}

const STRICT_ANTI_REPEAT_BOSS_IDS = new Set<string>([
  TAKESHI_ID,
  GORO_ID,
  KUROGANE_ID,
  SUIGETSU_ID,
  KAIEN_ID,
  SHINOBU_ID,
  HOMURA_ID,
  HAYATE_ID,
  OBORO_ID,
  KAGE_ID,
]);

export interface LegacyBossRangedState {
  phase: number;
  hasActiveAttack: boolean;
  queuedCount: number;
  recoveryTimer: number;
  specialCd: number;
  postBlinkCd?: number;
}

export function canFireLegacyBossRanged(
  bossId: string,
  rangedKind: string | undefined,
  state: LegacyBossRangedState
): boolean {
  if (!rangedKind) return false;
  if (bossId === TAKESHI_ID || bossId === GORO_ID || bossId === KUROGANE_ID) return false;
  if (state.specialCd > 0) return false;
  if (state.recoveryTimer > 0) return false;
  if (state.hasActiveAttack || state.queuedCount > 0) return false;
  if (bossId === SUIGETSU_ID && (state.postBlinkCd || 0) > 0) return false;
  // Protocol 10 §16: Shogun Kage fights strictly with Iaido katana in Phase 1; lightning bolts unlock in Phase 2+
  if (bossId === KAGE_ID && rangedKind === 'bolt' && state.phase < 2) return false;
  return true;
}

export function chooseBossCombo(
  profile: BossAIProfile,
  st: BossCombatState,
  ctx: BossDecisionContext,
  rng: () => number = Math.random,
  forcedComboId?: string | null,
  comboFilter?: (combo: BossComboDef) => boolean
): BossComboChoice {
  const phaseTune = getBossPhaseTuning(profile, st.phase);
  const allowedSet = new Set(phaseTune.comboIds);
  const rawPool = profile.combos.filter((c) => allowedSet.has(c.id));
  const pool = rawPool.length ? rawPool : profile.combos;

  if (forcedComboId) {
    // Allow forced combos that belong to the current phase pool OR phase-valid counter combos
    const found = profile.combos.find((c) => c.id === forcedComboId);
    const validForPhase =
      !!found &&
      (allowedSet.has(found.id) ||
        (profile.counterComboIds.includes(found.id) &&
          (!found.phases || found.phases.length === 0 || found.phases.includes(st.phase))));
    if (found && validForPhase && (!comboFilter || comboFilter(found))) {
      return activateCombo(profile, st, found, phaseTune, ctx, 'forced_counter');
    }
  }

  // Filter out condition-blocked combos (cooldowns, peril gap, pistol lock) before scoring or updating lastComboId
  const filteredPool = comboFilter ? pool.filter(comboFilter) : pool;
  const candidatePool = filteredPool.length > 0 ? filteredPool : pool;

  // All 10 Main Bosses: never repeat the exact same combo back-to-back when an alternative valid combo exists
  const fallbackPool =
    STRICT_ANTI_REPEAT_BOSS_IDS.has(profile.id) && candidatePool.length > 1 && st.lastComboId
      ? candidatePool.filter((c) => c.id !== st.lastComboId)
      : candidatePool;
  const safePool = fallbackPool.length > 0 ? fallbackPool : candidatePool;

  const observedEnough = st.obsTotal >= profile.minObservationCount;
  const deflectSpam = observedEnough ? clamp(st.obsDeflect / Math.max(1, st.obsTotal), 0, 1) : 0;
  const healHabit = observedEnough ? clamp(st.obsHeal / Math.max(1, st.obsTotal), 0, 1) : 0;
  const jumpHabit = observedEnough ? clamp(st.obsJump / Math.max(1, st.obsTotal), 0, 1) : 0;

  // Score every combo fairly based on real combat context
  let totalScore = 0;
  const scores: number[] = new Array(safePool.length);
  let bestIdx = 0;
  let bestScore = -1;

  for (let i = 0; i < safePool.length; i++) {
    const c = safePool[i];
    let s = c.weight;

    // Range fit
    if (ctx.distance >= c.minRange && ctx.distance <= c.maxRange) s *= 1.35;
    else s *= 0.32;

    // Anti-repeat penalty
    if (c.allowRepeatPenalty !== false) {
      if (st.lastComboId === c.id) s *= 0.22;
      else if (st.recentComboIds.includes(c.id)) s *= 0.55;
    }

    // Player state reactions (observed real state, no input reading)
    if (ctx.playerAirborne && c.tags.includes('anti_air')) s *= 1 + profile.defense.antiAirBias * 1.4;
    if (ctx.playerHealing && (c.tags.includes('gap_close') || c.tags.includes('punish') || c.tags.includes('thrust'))) {
      s *= 1 + profile.defense.healPunishBias * 1.5;
    }
    if (ctx.playerRetreating && (c.tags.includes('gap_close') || c.tags.includes('leap') || c.tags.includes('thrust'))) {
      s *= 1 + profile.defense.gapCloseBias * 1.3;
    }
    if ((ctx.playerBlockTime > 0.55 || ctx.playerGuarding) && (c.tags.includes('sweep') || c.tags.includes('slam') || c.tags.includes('thrust') || c.tags.includes('heavy'))) {
      s *= 1.65;
    }
    if (ctx.playerWhiffRecent && (c.tags.includes('punish') || c.tags.includes('opener') || c.tags.includes('thrust'))) {
      s *= 1.5;
    }
    if (ctx.nearArenaEdge && c.tags.includes('leap')) s *= 0.65;

    // Bounded gradual adaptation to observed past habits
    if (deflectSpam > 0.22 && (c.tags.includes('delayed') || c.tags.includes('sweep') || c.tags.includes('slam') || c.tags.includes('lightning'))) {
      s *= 1 + deflectSpam * 1.25;
    }
    if (healHabit > 0.14 && c.tags.includes('gap_close')) s *= 1 + healHabit * 1.1;
    if (jumpHabit > 0.18 && c.tags.includes('anti_air')) s *= 1 + jumpHabit * 1.2;

    // Enemy/player posture context
    if (ctx.playerPoRatio > 0.72 && (c.tags.includes('flurry') || c.tags.includes('heavy') || c.tags.includes('finisher'))) {
      s *= 1.32;
    }
    if (ctx.enemyPoRatio > 0.75 && c.tags.includes('solo')) s *= 1.25;

    // Aggression weighting
    if (c.tags.includes('flurry') || c.tags.includes('multi_hit')) {
      s *= 0.85 + profile.defense.aggression * phaseTune.aggressionMul * 0.35;
    }

    s = Math.max(0.05, s);
    scores[i] = s;
    totalScore += s;
    if (s > bestScore) {
      bestScore = s;
      bestIdx = i;
    }
  }

  let pick = rng() * totalScore;
  let chosen = safePool[bestIdx];
  for (let i = 0; i < safePool.length; i++) {
    pick -= scores[i];
    if (pick <= 0) {
      chosen = safePool[i];
      break;
    }
  }

  let reason = 'context_weighted';
  if (ctx.playerHealing) reason = 'heal_punish';
  else if (ctx.playerAirborne) reason = 'anti_air';
  else if (ctx.playerRetreating) reason = 'gap_close';
  else if (ctx.playerWhiffRecent) reason = 'whiff_punish';
  else if (deflectSpam > 0.25) reason = 'anti_deflect_mix';

  return activateCombo(profile, st, chosen, phaseTune, ctx, reason);
}

function activateCombo(
  profile: BossAIProfile,
  st: BossCombatState,
  combo: BossComboDef,
  _phaseTune: BossPhaseTuning,
  ctx: BossDecisionContext,
  reason: string
): BossComboChoice {
  st.activeComboId = combo.id;
  st.activeBranchId = null;
  st.stepIdx = 0;
  st.lastComboId = combo.id;
  st.recentComboIds.push(combo.id);
  if (st.recentComboIds.length > 3) st.recentComboIds.shift();
  st.lastDecisionReason = reason;
  st.decisionTimer = profile.decisionInterval;

  // Apply subtle bounded windup variation (feint/delay) against deflect spammers without breaking Perilous timing
  const obsDeflectRatio = st.obsTotal >= profile.minObservationCount ? clamp(st.obsDeflect / Math.max(1, st.obsTotal), 0, 1) : 0;
  const applyDelay = !combo.moves[0].peril && obsDeflectRatio > 0.28 && profile.defense.feintChance > 0.15;
  const firstMove: MoveKey = applyDelay
    ? { ...combo.moves[0], w: round3(combo.moves[0].w * (1 + Math.min(0.24, obsDeflectRatio * 0.3))) }
    : combo.moves[0];

  const queuedMoves = combo.moves.slice(1);
  if ((profile.id === TAKESHI_ID || profile.id === GORO_ID) && ctx.enemyPoRatio >= 0.72 && queuedMoves.length > 1) {
    queuedMoves.length = 1; // High posture: visibly unable to finish long combos cleanly
  } else if (profile.id === KUROGANE_ID && ctx.enemyPoRatio >= 0.68 && queuedMoves.length > 1) {
    queuedMoves.length = 1; // High/near_break posture: Kurogane cannot complete long combos
  } else if (ctx.enemyPoRatio > 0.8 && queuedMoves.length > 2) {
    queuedMoves.length = 2; // Don't recklessly overcommit when nearly posture-broken
  }
  trace(st.enemyId, st.phase, 'combo', `${combo.id} (${reason})`);
  return { combo, firstMove, queuedMoves, reason };
}

// ─── Logical Branching Mid-Combo ─────────────────────────────────────────────
export function chooseBossComboBranch(
  profile: BossAIProfile,
  st: BossCombatState,
  stepIdx: number,
  outcome: BossOutcome,
  ctx: BossDecisionContext,
  fallbackNext: MoveKey | null,
  rng: () => number = Math.random
): BossBranchStepResult {
  const combo = st.activeComboId ? profile.combos.find((c) => c.id === st.activeComboId) : null;
  const baseRec = combo?.recoveryMul ?? 1.0;

  if (combo && combo.branches && combo.branches.length > 0) {
    const dband = distBandOf(ctx.distance, ctx.reach);
    for (let i = 0; i < combo.branches.length; i++) {
      const br = combo.branches[i];
      if (br.afterStep !== stepIdx) continue;
      if (br.onOutcome !== 'any' && br.onOutcome !== outcome) continue;
      if (br.distance && br.distance !== 'any' && br.distance !== dband) continue;
      if (br.requiresAirborne && !ctx.playerAirborne) continue;
      if (br.requiresRetreating && !ctx.playerRetreating) continue;
      if (br.requiresHealing && !ctx.playerHealing) continue;
      if (br.requiresGuarding && !ctx.playerGuarding) continue;
      if (rng() >= br.chance) continue;

      st.activeBranchId = br.id;
      st.stepIdx = stepIdx + 1;
      trace(st.enemyId, st.phase, 'branch', `${combo.id}:${br.id} (${outcome})`);

      if (br.endCombo) {
        st.activeComboId = null;
        return {
          move: null,
          branchId: br.id,
          reposition: !!br.reposition,
          endCombo: true,
          recoveryMul: br.endRecoveryMul ?? baseRec,
          reason: br.id,
        };
      }
      if (br.nextMoves && br.nextMoves.length > 0) {
        const first = br.delayMul && !br.nextMoves[0].peril
          ? { ...br.nextMoves[0], w: round3(br.nextMoves[0].w * br.delayMul) }
          : br.nextMoves[0];
        return {
          move: first,
          branchId: br.id,
          reposition: !!br.reposition,
          endCombo: false,
          recoveryMul: br.endRecoveryMul ?? baseRec,
          queuedOverride: br.nextMoves.slice(1),
          reason: br.id,
        };
      }
    }
  }

  // No branch triggered — proceed with next queued combo step or end combo into recovery
  if (fallbackNext) {
    st.stepIdx = stepIdx + 1;
    return {
      move: fallbackNext,
      branchId: null,
      reposition: false,
      endCombo: false,
      recoveryMul: baseRec,
      reason: 'sequence_next',
    };
  }

  st.activeComboId = null;
  st.activeBranchId = null;
  st.stepIdx = 0;
  return {
    move: null,
    branchId: null,
    reposition: false,
    endCombo: true,
    recoveryMul: baseRec * profile.defense.recoveryScale * getBossPhaseTuning(profile, st.phase).recoveryMul,
    reason: 'combo_complete',
  };
}

export function computeBossRecoveryCooldown(
  profile: BossAIProfile,
  st: BossCombatState,
  recoveryMul: number,
  outcome: BossOutcome,
  rng: () => number = Math.random
): number {
  const phaseTune = getBossPhaseTuning(profile, st.phase);
  // Allow per-boss recovery scaling (Takeshi 1.90, Goro 1.95, Kurogane 2.05) without prematurely clipping it
  const base = 0.56 * profile.defense.recoveryScale * phaseTune.recoveryMul * clamp(recoveryMul, 0.65, 2.15);
  const whiffBonus = outcome === 'whiff' ? 0.34 : outcome === 'deflected' ? 0.14 : 0;
  const cd = base + whiffBonus + rng() * 0.42;
  st.recoveryTimer = round3(clamp(cd, 0.28, 2.45));
  return st.recoveryTimer;
}

// Helper for verifying registry consistency against world boss definitions
export function getExpectedBossRoster(): { mainBossIds: string[]; miniBossIds: string[]; allIds: string[] } {
  const mainBossIds = Object.keys(MAIN_BOSS_MAP);
  const miniBossIds = Object.keys(MINI_BOSS_MAP);
  return { mainBossIds, miniBossIds, allIds: [...mainBossIds, ...miniBossIds] };
}
