/**
 * Kagetsuro Advanced Stealth & Intelligent Enemy Combat AI
 * Modular pure-logic system designed to integrate with the existing combat/world engine
 * without replacing Deflect, Posture, Deathblow, Combat Arts, Prosthetics, Ninjutsu, or Bosses.
 */

import { REGION_ATMOSPHERE } from '../world/worldRegions';

// ---------------------------------------------------------------------------
// 1. Types & Canonical States
// ---------------------------------------------------------------------------

/** Canonical 7-state discovery / stealth machine. */
export type AlertState =
  | 'unaware'
  | 'suspicious'
  | 'investigating'
  | 'alerted'
  | 'combat'
  | 'searching'
  | 'returning';

/** Legacy engine state values preserved for full compatibility with HUD/ninjutsu/boss logic. */
export type LegacyEnemyState = 'patrol' | 'sus' | 'search' | 'chase';

export type CoverKind = 'none' | 'wall' | 'rock' | 'corner' | 'grass' | 'smoke';
export type ConcealmentState = 'exposed' | 'partial' | 'hidden';

export type EnemyArchetypeClass =
  | 'standard'
  | 'trained'
  | 'swift'
  | 'heavy'
  | 'ranged'
  | 'leader'
  | 'beast'
  | 'spirit'
  | 'aquatic';

export type ObservedPlayerAction =
  | 'deflect'
  | 'dodge'
  | 'attack'
  | 'heavy'
  | 'combat_art'
  | 'prosthetic'
  | 'ninjutsu'
  | 'backstab'
  | 'same_move';

export interface ArchetypeBehaviorProfile {
  archetype: EnemyArchetypeClass;
  /** Maximum frontal visual range in metres. */
  viewDist: number;
  /** Cosine threshold for strong central vision cone (e.g. 0.5 ≈ ±60°). */
  frontCos: number;
  /** Cosine threshold for weaker peripheral cone (e.g. 0.05 ≈ ±87°). */
  periphCos: number;
  /** Detection rate multiplier when inside the central cone. */
  alertRateMul: number;
  /** Suspicion decay rate per second when no stimuli are active. */
  decayRate: number;
  /** Multiplier applied to hearing distance. */
  hearingMul: number;
  /** Vertical tolerance for spotting player. */
  vertTol: number;
  /** Can trigger nearby reinforcements callout. */
  canCallReinforce: boolean;
  /** Radius in metres within which allies can hear a completed warning call. */
  callRadius: number;
  /** Duration of interruptible warning callout windup in seconds. */
  callWindup: number;
  /** Maximum number of nearby allies pulled by one group call. */
  callMaxAllies: number;
  /** Learning rate for adaptive combat observations (0 = non-adaptive). */
  adaptRate: number;
  /** Maximum adaptive bias intensity (0..1). */
  adaptCap: number;
  /** Multiplier for non-break stagger duration. */
  staggerMul: number;
  /** Light-hit flinch resistance (0 = normal, 1 = unflinching). */
  poiseResist: number;
  /** HP ratio below which tactical retreat may trigger (0 = never). */
  retreatHpPct: number;
  /** Posture ratio above which tactical retreat may trigger (1.1 = never). */
  retreatPoPct: number;
  /** Chance to retreat when conditions are met. */
  retreatChance: number;
  /** Maximum distance from home/arena anchor the enemy may retreat to. */
  retreatMaxDist: number;
  /** Base chance to actively guard non-perilous strikes when alerted. */
  guardBias: number;
  /** Preferred combat spacing ratio relative to reach. */
  preferRange: number;
}

export interface EnemyVisionState {
  alertState: AlertState;
  /** Internal suspicion meter (0..1). */
  suspicion: number;
  /** Time spent investigating / searching. */
  investigateTimer: number;
  /** Remaining duration of interruptible reinforcement callout (>0 = winding up). */
  calloutTimer: number;
  /** Whether this enemy has already completed a reinforcement call this engagement. */
  calloutDone: boolean;
  /** Cooldown before another reinforcement call is allowed. */
  calloutCd: number;
  /** Cooldown before next tactical retreat check. */
  retreatCd: number;
  /** Remaining time in tactical retreat stance. */
  retreatTimer: number;
  /** Remaining throttled sense accumulator (performance optimization). */
  senseAcc: number;
  /** Last known suspicion source position. */
  srcX: number;
  srcZ: number;
  /** True when last suspicion source came from an ally body/disturbance. */
  checkingAlly: boolean;
  /** True if enemy is currently checking a nearby tall-grass patch while searching. */
  checkingCover: boolean;
  /** Most recent concealment sample (for tests/HUD/AI inspection). */
  lastConceal: ConcealmentResult;
}

export interface PlayerPatternMemory {
  deflect: number;
  dodge: number;
  attack: number;
  heavy: number;
  combat_art: number;
  prosthetic: number;
  ninjutsu: number;
  backstab: number;
  same_move: number;
  lastToolId: string;
  lastToolCount: number;
  lastActionKey: string;
  totalObs: number;
}

export interface AdaptationOutput {
  /** Multiplier applied to attack windup (variation against deflect spam). */
  timingMul: number;
  /** Probability [0..adaptCap] to pick a wider/sweep/varied attack vs dodgers. */
  wideMoveBias: number;
  /** Added guard probability against attack spamming. */
  extraGuardBias: number;
  /** Probability to answer a repeated attack with a counter/perilous strike. */
  counterBias: number;
  /** Chance to sidestep/defend against the specific repeatedly observed prosthetic tool. */
  toolReactChance: number;
  /** Turn-rate bonus multiplier after repeated backstab attempts. */
  antiBackstabTurnMul: number;
  /** True if the enemy has gathered enough evidence for any adaptation to be active. */
  active: boolean;
}

export interface CoverRect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  topY: number;
  baseY?: number;
  kind?: 'wall' | 'plat';
}

export interface CoverCircle {
  x: number;
  z: number;
  r: number;
  topY: number;
  baseY?: number;
  kind?: 'rock' | 'pillar';
}

export interface CoverBush {
  x: number;
  z: number;
  r: number;
  height?: number;
}

export interface SmokeOccluder {
  x: number;
  y: number;
  z: number;
  rad: number;
}

export interface CoverWorldView {
  rects: readonly [number, number, number, number][];
  circles: readonly [number, number, number][];
  plats: readonly [number, number, number, number, number][];
  bushes: readonly [number, number, number][];
  smokeZones?: readonly SmokeOccluder[];
  /** Optional height resolver for terrain elevation (defaults to 0). */
  groundY?: (x: number, z: number) => number;
}

export interface ConcealmentResult {
  state: ConcealmentState;
  /** 0 = completely exposed, 1 = completely blocked. */
  occlusion: number;
  coverKind: CoverKind;
  /** Multiplier applied to enemy visual detection speed (0 = invisible, 1 = full). */
  visibilityFactor: number;
  /** True when the player is crouched inside a valid tall-grass patch. */
  inTallGrass: boolean;
  /** True when the player is actively shielded behind solid wall/rock/corner geometry. */
  behindSolidCover: boolean;
}

export interface VisionCheckInput {
  ex: number;
  ey: number;
  ez: number;
  eYaw: number;
  eScale?: number;
  px: number;
  py: number;
  pz: number;
  pSpeed: number;
  sneak: boolean;
  inCombatAction: boolean;
  regionId: string;
  alertState: AlertState;
  profile: ArchetypeBehaviorProfile;
  world: CoverWorldView;
  veilBonus?: boolean;
  playerGroundY?: number;
}

export interface VisionCheckResult {
  canSee: boolean;
  /** 0 = unseen, 1 = strongest direct central sight. */
  sightStrength: number;
  inFrontCone: boolean;
  inPeripheralCone: boolean;
  effectiveRange: number;
  concealment: ConcealmentResult;
  lightFactor: number;
}

export interface StimulusInput {
  dt: number;
  dist: number;
  vision: VisionCheckResult;
  heardNoise: boolean;
  noiseRange: number;
  /** True if enemy witnessed an ally's corpse nearby. */
  sawDeadAlly?: boolean;
  deadAllyPos?: { x: number; z: number };
  /** True if enemy witnessed an ally being attacked or fighting nearby. */
  sawAllyAttacked?: boolean;
  allyAttackPos?: { x: number; z: number };
  /** External lure (e.g. finger whistle). */
  lured?: boolean;
  lurePos?: { x: number; z: number };
  /** Player world coordinates (used only when actually perceived!). */
  px: number;
  pz: number;
  /** Enemy home coordinates (used for returning). */
  homeX: number;
  homeZ: number;
  /** Optional stealth bonuses from existing skill tree. */
  sneakRateMul?: number;
  /** Whether enemy is a main/mini-boss (uses gentler rules). */
  isBoss?: boolean;
  profile: ArchetypeBehaviorProfile;
}

export interface AlertTransitionResult {
  stateChanged: boolean;
  prevState: AlertState;
  nextState: AlertState;
  legacyState: LegacyEnemyState;
  /** True on the exact tick a reinforcement call finishes and should fire. */
  triggerReinforce: boolean;
  /** True on the exact tick the enemy spots the player and enters combat. */
  justSpotted: boolean;
}

export interface AllyCandidate {
  id: number;
  x: number;
  z: number;
  regionId: string;
  dead: boolean;
  isBoss: boolean;
  isAllyPuppet: boolean;
  alertState: AlertState;
  suspicion: number;
  srcX: number;
  srcZ: number;
}

export interface StaggerResponse {
  duration: number;
  knockback: number;
  interruptAttack: boolean;
  exposeWindow: number;
}

// ---------------------------------------------------------------------------
// 2. Archetype Classification & Behavior Profiles (all 58 existing TY types)
// ---------------------------------------------------------------------------

export const ARCHETYPE_PROFILES: Record<EnemyArchetypeClass, ArchetypeBehaviorProfile> = {
  standard: {
    archetype: 'standard',
    viewDist: 14.5,
    frontCos: 0.45,
    periphCos: 0.05,
    alertRateMul: 1.0,
    decayRate: 0.19,
    hearingMul: 1.0,
    vertTol: 2.8,
    canCallReinforce: true,
    callRadius: 13.5,
    callWindup: 1.15,
    callMaxAllies: 2,
    adaptRate: 0.35,
    adaptCap: 0.32,
    staggerMul: 1.15,
    poiseResist: 0.0,
    retreatHpPct: 0.32,
    retreatPoPct: 0.78,
    retreatChance: 0.55,
    retreatMaxDist: 11,
    guardBias: 0.25,
    preferRange: 1.0,
  },
  trained: {
    archetype: 'trained',
    viewDist: 16.5,
    frontCos: 0.42,
    periphCos: 0.0,
    alertRateMul: 1.18,
    decayRate: 0.16,
    hearingMul: 1.08,
    vertTol: 3.1,
    canCallReinforce: true,
    callRadius: 15.5,
    callWindup: 0.95,
    callMaxAllies: 3,
    adaptRate: 0.75,
    adaptCap: 0.65,
    staggerMul: 0.92,
    poiseResist: 0.22,
    retreatHpPct: 0.26,
    retreatPoPct: 0.72,
    retreatChance: 0.42,
    retreatMaxDist: 10,
    guardBias: 0.52,
    preferRange: 1.0,
  },
  swift: {
    archetype: 'swift',
    viewDist: 16.0,
    frontCos: 0.4,
    periphCos: -0.05,
    alertRateMul: 1.22,
    decayRate: 0.2,
    hearingMul: 1.15,
    vertTol: 3.2,
    canCallReinforce: true,
    callRadius: 13,
    callWindup: 0.85,
    callMaxAllies: 2,
    adaptRate: 0.65,
    adaptCap: 0.55,
    staggerMul: 1.05,
    poiseResist: 0.1,
    retreatHpPct: 0.3,
    retreatPoPct: 0.68,
    retreatChance: 0.58,
    retreatMaxDist: 12,
    guardBias: 0.3,
    preferRange: 1.08,
  },
  heavy: {
    archetype: 'heavy',
    viewDist: 13.5,
    frontCos: 0.5,
    periphCos: 0.12,
    alertRateMul: 0.9,
    decayRate: 0.14,
    hearingMul: 0.82,
    vertTol: 2.8,
    canCallReinforce: false,
    callRadius: 10,
    callWindup: 1.35,
    callMaxAllies: 1,
    adaptRate: 0.45,
    adaptCap: 0.42,
    staggerMul: 0.68,
    poiseResist: 0.65,
    retreatHpPct: 0.0,
    retreatPoPct: 1.1,
    retreatChance: 0.0,
    retreatMaxDist: 7,
    guardBias: 0.38,
    preferRange: 0.95,
  },
  ranged: {
    archetype: 'ranged',
    viewDist: 21.0,
    frontCos: 0.48,
    periphCos: 0.08,
    alertRateMul: 1.32,
    decayRate: 0.18,
    hearingMul: 1.0,
    vertTol: 4.5,
    canCallReinforce: true,
    callRadius: 19.0,
    callWindup: 0.78,
    callMaxAllies: 3,
    adaptRate: 0.42,
    adaptCap: 0.4,
    staggerMul: 1.25,
    poiseResist: 0.0,
    retreatHpPct: 0.55,
    retreatPoPct: 0.65,
    retreatChance: 0.75,
    retreatMaxDist: 14,
    guardBias: 0.18,
    preferRange: 2.4,
  },
  leader: {
    archetype: 'leader',
    viewDist: 18.0,
    frontCos: 0.38,
    periphCos: -0.05,
    alertRateMul: 1.28,
    decayRate: 0.13,
    hearingMul: 1.15,
    vertTol: 3.6,
    canCallReinforce: true,
    callRadius: 20.0,
    callWindup: 0.85,
    callMaxAllies: 4,
    adaptRate: 0.9,
    adaptCap: 0.72,
    staggerMul: 0.82,
    poiseResist: 0.35,
    retreatHpPct: 0.28,
    retreatPoPct: 0.74,
    retreatChance: 0.35,
    retreatMaxDist: 10,
    guardBias: 0.58,
    preferRange: 1.05,
  },
  beast: {
    archetype: 'beast',
    viewDist: 15.0,
    frontCos: 0.42,
    periphCos: 0.0,
    alertRateMul: 1.12,
    decayRate: 0.24,
    hearingMul: 1.45,
    vertTol: 3.0,
    canCallReinforce: true,
    callRadius: 14.0,
    callWindup: 0.75,
    callMaxAllies: 2,
    adaptRate: 0.0,
    adaptCap: 0.0,
    staggerMul: 1.1,
    poiseResist: 0.05,
    retreatHpPct: 0.34,
    retreatPoPct: 0.82,
    retreatChance: 0.5,
    retreatMaxDist: 12,
    guardBias: 0.0,
    preferRange: 1.0,
  },
  spirit: {
    archetype: 'spirit',
    viewDist: 17.5,
    frontCos: 0.28,
    periphCos: -0.15,
    alertRateMul: 1.15,
    decayRate: 0.14,
    hearingMul: 0.95,
    vertTol: 4.0,
    canCallReinforce: false,
    callRadius: 11,
    callWindup: 1.1,
    callMaxAllies: 1,
    adaptRate: 0.5,
    adaptCap: 0.45,
    staggerMul: 0.85,
    poiseResist: 0.3,
    retreatHpPct: 0.22,
    retreatPoPct: 0.75,
    retreatChance: 0.32,
    retreatMaxDist: 11,
    guardBias: 0.28,
    preferRange: 1.5,
  },
  aquatic: {
    archetype: 'aquatic',
    viewDist: 13.5,
    frontCos: 0.35,
    periphCos: -0.1,
    alertRateMul: 1.05,
    decayRate: 0.22,
    hearingMul: 1.2,
    vertTol: 4.4,
    canCallReinforce: false,
    callRadius: 10,
    callWindup: 1.0,
    callMaxAllies: 1,
    adaptRate: 0.2,
    adaptCap: 0.2,
    staggerMul: 1.0,
    poiseResist: 0.1,
    retreatHpPct: 0.25,
    retreatPoPct: 0.8,
    retreatChance: 0.35,
    retreatMaxDist: 10,
    guardBias: 0.12,
    preferRange: 1.0,
  },
};

/** Maps every existing Kagetsuro enemy type (from `combat.ts`) to its authentic AI archetype. */
export function classifyEnemyArchetype(
  type: string,
  meta?: { aquatic?: boolean; ranged?: boolean; elite?: boolean | number; boss?: boolean | number; miniBoss?: boolean | number; mainBoss?: boolean | number }
): EnemyArchetypeClass {
  if (meta?.aquatic || type === 'uw_kelpie' || type === 'uw_spirit') return 'aquatic';
  if (type === 'beast_wolf' || type === 'mb_mizunari_boar') return 'beast';
  if (type === 'archer_sniper' || type === 'storm_caller' || type === 'mb_mizunari_hunter' || type === 'mb_tetsumori_cannon') {
    return 'ranged';
  }
  if (
    type === 'terror_wraith' ||
    type === 'rare_crypt' ||
    type === 'mb_takehara_phantom' ||
    type === 'mb_kasumi_bell' ||
    type === 'pb_kasumi_apostate' ||
    type === 'pb_namikage_siren' ||
    type === 'pb_kokuen_revenant'
  ) {
    return 'spirit';
  }
  if (
    type === 'colossus_golem' ||
    type === 'armored_knight' ||
    type === 'oni' ||
    type === 'rare_oni_hollow' ||
    type === 'mb_tetsumori_general' ||
    type === 'mb_kagaribi_warden' ||
    type === 'mb_kokuen_sentinel' ||
    type === 'mboss_tetsumori' ||
    type === 'mboss_kagaribi' ||
    type === 'pb_tetsumori_inquisitor' ||
    type === 'pb_kagaribi_forgemaster'
  ) {
    return 'heavy';
  }
  if (
    type === 'dual' ||
    type === 'iron_dancer' ||
    type === 'venom_viper' ||
    type === 'rare_bamboo_shrine' ||
    type === 'rare_mist_peak' ||
    type === 'mb_aokiba_reaper' ||
    type === 'mb_yukitsume_tengu' ||
    type === 'mb_tsukishiro_twinblade' ||
    type === 'pb_aokiba_ghost' ||
    type === 'pb_oni_avenger' ||
    type === 'pb_takehara_silencer' ||
    type === 'pb_yukitsume_valkyrie'
  ) {
    return 'swift';
  }
  if (
    type === 'cap' ||
    type === 'mnk' ||
    type === 'mb_gate' ||
    type === 'mb_east' ||
    type === 'mb_temple' ||
    type === 'mb_north' ||
    type === 'mb_aokiba_warden' ||
    type === 'mb_tsukishiro_dragon' ||
    type === 'pb_tsukishiro_regent' ||
    meta?.boss ||
    meta?.mainBoss
  ) {
    return 'leader';
  }
  if (
    type === 'sam' ||
    type === 'spear' ||
    type === 'rare_village' ||
    type === 'rare_ruins' ||
    type === 'rare_grotto' ||
    type === 'mb_bamboo' ||
    meta?.elite ||
    meta?.miniBoss
  ) {
    return 'trained';
  }
  return 'standard';
}

export function getArchetypeProfile(
  type: string,
  meta?: { aquatic?: boolean; ranged?: boolean; elite?: boolean | number; boss?: boolean | number; miniBoss?: boolean | number; mainBoss?: boolean | number }
): ArchetypeBehaviorProfile {
  return ARCHETYPE_PROFILES[classifyEnemyArchetype(type, meta)];
}

// ---------------------------------------------------------------------------
// 3. Factory & Legacy State Mapping
// ---------------------------------------------------------------------------

export function createEnemyVisionState(homeX = 0, homeZ = 0): EnemyVisionState {
  return {
    alertState: 'unaware',
    suspicion: 0,
    investigateTimer: 0,
    calloutTimer: 0,
    calloutDone: false,
    calloutCd: 0,
    retreatCd: 0,
    retreatTimer: 0,
    senseAcc: 0,
    srcX: homeX,
    srcZ: homeZ,
    checkingAlly: false,
    checkingCover: false,
    lastConceal: {
      state: 'exposed',
      occlusion: 0,
      coverKind: 'none',
      visibilityFactor: 1,
      inTallGrass: false,
      behindSolidCover: false,
    },
  };
}

export function createPatternMemory(): PlayerPatternMemory {
  return {
    deflect: 0,
    dodge: 0,
    attack: 0,
    heavy: 0,
    combat_art: 0,
    prosthetic: 0,
    ninjutsu: 0,
    backstab: 0,
    same_move: 0,
    lastToolId: '',
    lastToolCount: 0,
    lastActionKey: '',
    totalObs: 0,
  };
}

export function alertToLegacyState(state: AlertState): LegacyEnemyState {
  switch (state) {
    case 'unaware':
    case 'returning':
      return 'patrol';
    case 'suspicious':
    case 'investigating':
      return 'sus';
    case 'searching':
      return 'search';
    case 'alerted':
    case 'combat':
      return 'chase';
  }
}

export const ALERT_STATE_LABELS: Record<AlertState, string> = {
  unaware: 'غير منتبه',
  suspicious: 'مشتبه',
  investigating: 'يتحقق',
  alerted: 'متنبّه!',
  combat: 'في قتال',
  searching: 'يبحث عنك',
  returning: 'يعود لدوريته',
};

// ---------------------------------------------------------------------------
// 4. Environmental Concealment & Multi-Height Line of Sight
// ---------------------------------------------------------------------------

/** Compute regional ambient light factor from existing REGION_ATMOSPHERE presets. */
export function getRegionLightFactor(regionId: string): number {
  const preset = REGION_ATMOSPHERE[regionId] || REGION_ATMOSPHERE.aokiba_hamlet;
  // Brighter moon / thinner fog => slightly better sight; dark thick fog => dimmer sight
  const fogTerm = 1.08 - Math.min(0.28, Math.max(0, (preset.fogDensity - 0.008) * 18));
  const moonTerm = 0.85 + Math.min(0.3, Math.max(0, (preset.moonIntensity - 0.7) * 0.55));
  return Math.max(0.68, Math.min(1.18, fogTerm * moonTerm));
}

function isPointInsideRect(
  x: number,
  z: number,
  r: readonly [number, number, number, number] | readonly [number, number, number, number, number]
): boolean {
  return x > r[0] && x < r[1] && z > r[2] && z < r[3];
}

function isPointNearCorner(
  x: number,
  z: number,
  r: readonly [number, number, number, number] | readonly [number, number, number, number, number],
  pad = 1.2
): boolean {
  const dx = Math.min(Math.abs(x - r[0]), Math.abs(x - r[1]));
  const dz = Math.min(Math.abs(z - r[2]), Math.abs(z - r[3]));
  return dx <= pad && dz <= pad;
}

/** Check if a single 3D ray sample intersects a solid cover obstacle. */
function sampleBlocked(
  x: number,
  y: number,
  z: number,
  world: CoverWorldView,
  playerGroundY: number
): CoverKind {
  // Solid walls / buildings from world.rects (assumed full structural wall height ~6.5m above local floor)
  for (let i = 0; i < world.rects.length; i++) {
    const r = world.rects[i];
    if (isPointInsideRect(x, z, r)) {
      const localBase = world.groundY ? world.groundY(x, z) : playerGroundY;
      if (y <= localBase + 6.5) {
        return isPointNearCorner(x, z, r, 1.35) ? 'corner' : 'wall';
      }
    }
  }
  // Tall platforms / masonry ledges / terraces that exceed sample height
  for (let i = 0; i < world.plats.length; i++) {
    const pl = world.plats[i];
    if (isPointInsideRect(x, z, pl) && pl[4] >= y && pl[4] > playerGroundY + 0.85) {
      return isPointNearCorner(x, z, pl, 1.2) ? 'corner' : 'wall';
    }
  }
  // Rocks, boulders & thick pillars (ignore thin props < 0.72m radius so small posts never block stealth unfairly!)
  for (let i = 0; i < world.circles.length; i++) {
    const c = world.circles[i];
    if (c[2] < 0.72) continue;
    const dx = x - c[0];
    const dz = z - c[1];
    if (dx * dx + dz * dz < c[2] * c[2]) {
      const localBase = world.groundY ? world.groundY(c[0], c[1]) : playerGroundY;
      const obsHeight = Math.max(1.75, c[2] * 1.65);
      if (y <= localBase + obsHeight) {
        return 'rock';
      }
    }
  }
  return 'none';
}

function pointInSmoke(x: number, y: number, z: number, zones?: readonly SmokeOccluder[]): boolean {
  if (!zones || zones.length === 0) return false;
  for (let i = 0; i < zones.length; i++) {
    const s = zones[i];
    if (Math.abs(y - s.y) < 3.4) {
      const dx = x - s.x;
      const dz = z - s.z;
      if (dx * dx + dz * dz < s.rad * s.rad) return true;
    }
  }
  return false;
}

function segmentCrossesSmoke(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  zones?: readonly SmokeOccluder[]
): boolean {
  if (!zones || zones.length === 0) return false;
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  for (let i = 0; i < zones.length; i++) {
    const s = zones[i];
    if (Math.abs(ay - s.y) > 3.8 && Math.abs(by - s.y) > 3.8) continue;
    const t = lenSq > 0.0001 ? Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.z - az) * dz) / lenSq)) : 0;
    const cx = ax + dx * t;
    const cz = az + dz * t;
    const distSq = (cx - s.x) ** 2 + (cz - s.z) ** 2;
    if (distSq < s.rad * s.rad) return true;
  }
  return false;
}

/** Check if player coordinates sit inside any real world tall-grass patch (`BUSH`). */
export function isPlayerInTallGrass(
  px: number,
  py: number,
  pz: number,
  bushes: readonly [number, number, number][],
  groundYVal = 0
): boolean {
  if (Math.abs(py - groundYVal) > 0.9) return false;
  for (let i = 0; i < bushes.length; i++) {
    const [bx, bz, r] = bushes[i];
    const dx = px - bx;
    const dz = pz - bz;
    if (dx * dx + dz * dz < r * r) return true;
  }
  return false;
}

/**
 * Evaluate multi-height environmental cover & tall-grass concealment between enemy and player.
 * Uses only real world geometry (`rects`, `circles`, `plats`, `BUSH`, `smokeZones`).
 */
export function evaluateConcealment(input: VisionCheckInput): ConcealmentResult {
  const { ex, ey, ez, px, py, pz, pSpeed, sneak, world } = input;
  const eScale = input.eScale ?? 1;
  const pGround = input.playerGroundY ?? (world.groundY ? world.groundY(px, pz) : 0);

  // Bloodsmoke completely breaks sight
  if (
    pointInSmoke(px, py, pz, world.smokeZones) ||
    segmentCrossesSmoke(ex, ey + 1.4 * eScale, ez, px, py + 1.0, pz, world.smokeZones)
  ) {
    return {
      state: 'hidden',
      occlusion: 1,
      coverKind: 'smoke',
      visibilityFactor: 0,
      inTallGrass: false,
      behindSolidCover: true,
    };
  }

  const eyeY = ey + 1.55 * eScale;
  const playerHeight = sneak ? 1.02 : 1.75;
  const sampleHeights = [
    py + playerHeight * 0.25, // legs / lower body
    py + playerHeight * 0.62, // torso
    py + playerHeight * 0.95, // head
  ];

  const dx = px - ex;
  const dz = pz - ez;
  const horizDist = Math.hypot(dx, dz);
  const steps = Math.max(3, Math.min(14, Math.ceil(horizDist / 1.3)));

  let blockedSamples = 0;
  let dominantCover: CoverKind = 'none';

  for (let sIdx = 0; sIdx < sampleHeights.length; sIdx++) {
    const targetY = sampleHeights[sIdx];
    const dy = targetY - eyeY;
    let hit: CoverKind = 'none';
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = ex + dx * t;
      const sy = eyeY + dy * t;
      const sz = ez + dz * t;
      hit = sampleBlocked(sx, sy, sz, world, pGround);
      if (hit !== 'none') break;
    }
    if (hit !== 'none') {
      blockedSamples++;
      if (dominantCover === 'none') dominantCover = hit;
    }
  }

  const occlusion = blockedSamples / sampleHeights.length;
  const behindSolidCover = blockedSamples >= 2;
  const inTallGrass = isPlayerInTallGrass(px, py, pz, world.bushes, pGround);

  // Full solid wall / rock / corner blocks line of sight completely
  if (occlusion >= 0.99) {
    return {
      state: 'hidden',
      occlusion: 1,
      coverKind: dominantCover,
      visibilityFactor: 0,
      inTallGrass,
      behindSolidCover: true,
    };
  }

  let visFactor = 1 - occlusion * 0.72;
  let state: ConcealmentState = occlusion >= 0.34 ? 'partial' : 'exposed';
  let coverKind: CoverKind = dominantCover;

  // Tall grass concealment: rewards crouching & stillness; running/fast movement exposes player;
  // very close range never grants absolute immunity.
  if (inTallGrass) {
    const still = pSpeed < 0.35;
    const fast = pSpeed > 3.2;
    if (sneak) {
      if (still) {
        // Nearly hidden when stationary & crouched in tall grass, unless enemy is right on top
        visFactor *= horizDist < 1.65 ? 0.85 : horizDist < 2.6 ? 0.48 : 0.16;
        state = horizDist < 1.65 ? 'partial' : 'hidden';
      } else if (fast) {
        // Moving fast inside grass rustles stalks and draws attention
        visFactor *= horizDist < 3.0 ? 1.0 : 0.78;
        state = 'partial';
      } else {
        visFactor *= horizDist < 2.1 ? 0.78 : 0.34;
        state = horizDist < 2.1 ? 'partial' : 'hidden';
      }
      if (coverKind === 'none') coverKind = 'grass';
    } else {
      // Standing in grass gives only minor partial cover unless very close
      visFactor *= fast ? 0.96 : 0.76;
      if (state === 'exposed' && !fast) {
        state = 'partial';
        if (coverKind === 'none') coverKind = 'grass';
      }
    }
  } else if (sneak && state === 'exposed') {
    // Low profile outside grass still reduces detection slightly
    visFactor *= 0.68;
  }

  return {
    state,
    occlusion,
    coverKind,
    visibilityFactor: Math.max(0, Math.min(1, visFactor)),
    inTallGrass: sneak && inTallGrass,
    behindSolidCover,
  };
}

// ---------------------------------------------------------------------------
// 5. Enemy Field of View (FOV) Evaluation
// ---------------------------------------------------------------------------

/**
 * Evaluate true directional enemy FOV taking into account distance, facing direction,
 * frontal vs peripheral cones, height delta, ambient lighting, movement, and cover.
 */
export function evaluateEnemyVision(input: VisionCheckInput): VisionCheckResult {
  const { ex, ey, ez, eYaw, px, py, pz, pSpeed, sneak, inCombatAction, regionId, alertState, profile } = input;
  const dx = px - ex;
  const dz = pz - ez;
  const dist = Math.hypot(dx, dz);
  const dy = Math.abs(py - ey);

  const lightFactor = getRegionLightFactor(regionId);
  const combatBoost = inCombatAction ? 1.24 : pSpeed > 5.5 ? 1.18 : sneak ? 0.78 : 1.0;
  const alertBoost = alertState === 'combat' || alertState === 'alerted' ? 1.22 : alertState === 'searching' ? 1.1 : 1.0;
  const effectiveRange = profile.viewDist * lightFactor * combatBoost * alertBoost;

  if (dist > effectiveRange || dy > profile.vertTol) {
    return {
      canSee: false,
      sightStrength: 0,
      inFrontCone: false,
      inPeripheralCone: false,
      effectiveRange,
      concealment: {
        state: 'exposed',
        occlusion: 0,
        coverKind: 'none',
        visibilityFactor: 1,
        inTallGrass: false,
        behindSolidCover: false,
      },
      lightFactor,
    };
  }

  const toPlayer = Math.atan2(dx, dz);
  const cosAngle = Math.cos(toPlayer - eYaw);
  const combatCloseAware = (alertState === 'combat' || alertState === 'alerted') && dist < 3.0;
  const inFrontCone = combatCloseAware || cosAngle >= profile.frontCos;
  const inPeripheralCone = !inFrontCone && cosAngle >= profile.periphCos && dist < effectiveRange * 0.72;

  if (!inFrontCone && !inPeripheralCone) {
    return {
      canSee: false,
      sightStrength: 0,
      inFrontCone: false,
      inPeripheralCone: false,
      effectiveRange,
      concealment: {
        state: 'exposed',
        occlusion: 0,
        coverKind: 'none',
        visibilityFactor: 1,
        inTallGrass: false,
        behindSolidCover: false,
      },
      lightFactor,
    };
  }

  // Only run multi-height raycast cover check once distance/height/angle pass!
  const concealment = evaluateConcealment(input);
  if (concealment.occlusion >= 0.99 || concealment.visibilityFactor <= 0.02) {
    return {
      canSee: false,
      sightStrength: 0,
      inFrontCone,
      inPeripheralCone,
      effectiveRange,
      concealment,
      lightFactor,
    };
  }

  // Even crouched & still in tall grass can be spotted when enemy steps right into the stalks
  const grassBlocked =
    concealment.inTallGrass &&
    concealment.state === 'hidden' &&
    dist > (inCombatAction ? 1.5 : pSpeed > 3.2 ? 2.4 : 1.75);
  if (grassBlocked) {
    return {
      canSee: false,
      sightStrength: 0,
      inFrontCone,
      inPeripheralCone,
      effectiveRange,
      concealment,
      lightFactor,
    };
  }

  const distFactor = Math.max(0.22, 1 - dist / effectiveRange);
  const coneFactor = inFrontCone ? 1.0 : 0.38;
  const sightStrength = Math.max(
    0,
    Math.min(1, distFactor * coneFactor * concealment.visibilityFactor * lightFactor)
  );

  return {
    canSee: sightStrength > 0.08,
    sightStrength,
    inFrontCone,
    inPeripheralCone,
    effectiveRange,
    concealment,
    lightFactor,
  };
}

// ---------------------------------------------------------------------------
// 6. Suspicion Meter & 7-State Discovery Machine
// ---------------------------------------------------------------------------

/** Advance an enemy's suspicion meter, discovery state, and interruptible callout windup. */
export function stepAlertState(vs: EnemyVisionState, inp: StimulusInput): AlertTransitionResult {
  const { dt, dist, vision, heardNoise, profile, px, pz, homeX, homeZ } = inp;
  const prevState = vs.alertState;
  const sneakMul = inp.sneakRateMul ?? 1.0;

  vs.lastConceal = vision.concealment;
  if (vs.calloutCd > 0) vs.calloutCd = Math.max(0, vs.calloutCd - dt);
  if (vs.retreatCd > 0) vs.retreatCd = Math.max(0, vs.retreatCd - dt);

  let hasStimulus = false;
  let triggerReinforce = false;
  let justSpotted = false;

  if (vision.canSee) {
    hasStimulus = true;
    vs.srcX = px;
    vs.srcZ = pz;
    vs.checkingAlly = false;
    vs.checkingCover = vision.concealment.inTallGrass;
    const searchBonus = vs.alertState === 'searching' || vs.alertState === 'investigating' ? 1.55 : 1.0;
    const gain = dt * (0.45 + vision.sightStrength * 1.95) * profile.alertRateMul * sneakMul * searchBonus;
    vs.suspicion = Math.min(1, vs.suspicion + gain);
  } else if (inp.sawAllyAttacked && inp.allyAttackPos) {
    hasStimulus = true;
    vs.srcX = inp.allyAttackPos.x;
    vs.srcZ = inp.allyAttackPos.z;
    vs.checkingAlly = true;
    vs.suspicion = Math.min(0.95, vs.suspicion + dt * 1.35 * profile.alertRateMul);
  } else if (inp.sawDeadAlly && inp.deadAllyPos) {
    hasStimulus = true;
    vs.srcX = inp.deadAllyPos.x;
    vs.srcZ = inp.deadAllyPos.z;
    vs.checkingAlly = true;
    vs.suspicion = Math.max(vs.suspicion, 0.58);
    vs.suspicion = Math.min(0.88, vs.suspicion + dt * 0.45);
  } else if (heardNoise) {
    hasStimulus = true;
    vs.srcX = px;
    vs.srcZ = pz;
    vs.checkingAlly = false;
    const nearBoost = inp.noiseRange > 0 ? Math.max(0.4, 1 - dist / inp.noiseRange) : 0.6;
    vs.suspicion = Math.min(0.86, vs.suspicion + dt * (0.95 + nearBoost * 0.85) * profile.hearingMul);
  } else if (inp.lured && inp.lurePos) {
    hasStimulus = true;
    vs.srcX = inp.lurePos.x;
    vs.srcZ = inp.lurePos.z;
    vs.checkingAlly = false;
    vs.suspicion = Math.max(vs.suspicion, 0.52);
  } else if (vs.alertState !== 'combat' && vs.alertState !== 'alerted') {
    vs.suspicion = Math.max(0, vs.suspicion - dt * profile.decayRate);
  }

  // Interruptible warning callout windup during 'alerted' / 'combat'
  if (vs.calloutTimer > 0) {
    vs.calloutTimer -= dt;
    if (vs.calloutTimer <= 0) {
      vs.calloutTimer = 0;
      if (!vs.calloutDone) {
        vs.calloutDone = true;
        vs.calloutCd = 20;
        triggerReinforce = true;
      }
    }
  }

  // Logical state machine transitions
  switch (vs.alertState) {
    case 'unaware':
      if (vs.suspicion >= 1) {
        vs.alertState = 'alerted';
        vs.investigateTimer = 0.25;
        justSpotted = true;
        startCalloutIfEligible(vs, profile, inp.isBoss);
      } else if (vs.suspicion >= 0.48 && (heardNoise || inp.sawDeadAlly || inp.sawAllyAttacked || inp.lured)) {
        vs.alertState = 'investigating';
        vs.investigateTimer = 5.5;
      } else if (vs.suspicion >= 0.2) {
        vs.alertState = 'suspicious';
      }
      break;

    case 'suspicious':
      if (vs.suspicion >= 1) {
        vs.alertState = 'alerted';
        vs.investigateTimer = 0.25;
        justSpotted = true;
        startCalloutIfEligible(vs, profile, inp.isBoss);
      } else if (vs.suspicion >= 0.48) {
        vs.alertState = 'investigating';
        vs.investigateTimer = 6.0;
      } else if (vs.suspicion <= 0.05 && !hasStimulus) {
        vs.alertState = 'unaware';
      }
      break;

    case 'investigating':
      vs.investigateTimer -= dt;
      if (vs.suspicion >= 1) {
        vs.alertState = 'alerted';
        vs.investigateTimer = 0.25;
        justSpotted = true;
        startCalloutIfEligible(vs, profile, inp.isBoss);
      } else if (vs.investigateTimer <= 0 && !hasStimulus) {
        if (vs.suspicion >= 0.28) {
          vs.alertState = 'searching';
          vs.investigateTimer = 4.5;
        } else {
          vs.alertState = 'returning';
        }
      }
      break;

    case 'alerted':
      vs.investigateTimer -= dt;
      if (vs.investigateTimer <= 0) {
        vs.alertState = 'combat';
      }
      break;

    case 'combat':
      // Actual combat lost-sight tracking is handled smoothly when player breaks LOS
      if (!vision.canSee && dist > 2.6) {
        vs.investigateTimer += dt;
        if (vs.investigateTimer > 3.5) {
          vs.alertState = 'searching';
          vs.investigateTimer = 7.5;
          vs.suspicion = Math.max(0.65, vs.suspicion);
          vs.calloutTimer = 0; // cancel uncompleted call if target vanished
        }
      } else {
        vs.investigateTimer = 0;
        vs.suspicion = 1;
      }
      break;

    case 'searching':
      if (vs.suspicion >= 1 || (vision.canSee && vs.suspicion >= 0.72)) {
        vs.alertState = 'combat';
        vs.investigateTimer = 0;
        vs.suspicion = 1;
      } else {
        vs.investigateTimer -= dt;
        if (vs.investigateTimer <= 0 && !hasStimulus) {
          vs.alertState = 'returning';
          vs.checkingCover = false;
          vs.checkingAlly = false;
        }
      }
      break;

    case 'returning': {
      const distHome = Math.hypot(homeX - px, homeZ - pz);
      if (vs.suspicion >= 1) {
        vs.alertState = 'alerted';
        vs.investigateTimer = 0.25;
        justSpotted = true;
      } else if (vs.suspicion >= 0.35 && hasStimulus) {
        vs.alertState = 'investigating';
        vs.investigateTimer = 5.0;
      } else if (vs.suspicion <= 0.04 && distHome >= 0) {
        vs.calloutDone = false;
        vs.alertState = 'unaware';
      }
      break;
    }
  }

  return {
    stateChanged: vs.alertState !== prevState,
    prevState,
    nextState: vs.alertState,
    legacyState: alertToLegacyState(vs.alertState),
    triggerReinforce,
    justSpotted,
  };
}

function startCalloutIfEligible(vs: EnemyVisionState, profile: ArchetypeBehaviorProfile, isBoss?: boolean): void {
  if (isBoss || !profile.canCallReinforce || vs.calloutDone || vs.calloutCd > 0) return;
  vs.calloutTimer = profile.callWindup;
}

/** Cancel an in-progress reinforcement call (e.g. kill, deathblow, posture break, heavy stagger). */
export function interruptCallout(vs: EnemyVisionState): boolean {
  if (vs.calloutTimer > 0) {
    vs.calloutTimer = 0;
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// 7. Enemy Reinforcements (Region-Bounded & Finite)
// ---------------------------------------------------------------------------

/**
 * Select finite, same-region alive non-boss enemies within logical communication range
 * to respond to a completed warning call. Never alerts the entire region or world.
 */
export function dispatchReinforcements(
  caller: { id: number; x: number; z: number; regionId: string; srcX: number; srcZ: number },
  profile: ArchetypeBehaviorProfile,
  candidates: readonly AllyCandidate[]
): number[] {
  if (!profile.canCallReinforce || profile.callMaxAllies <= 0) return [];
  const radSq = profile.callRadius * profile.callRadius;
  const eligible: { c: AllyCandidate; dSq: number }[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (c.id === caller.id || c.dead || c.isBoss || c.isAllyPuppet) continue;
    // Strict region boundary so warnings never leak across disconnected regions
    if (c.regionId !== caller.regionId) continue;
    if (c.alertState === 'combat' || c.alertState === 'alerted') continue;
    const dx = c.x - caller.x;
    const dz = c.z - caller.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= radSq) {
      eligible.push({ c, dSq });
    }
  }

  eligible.sort((a, b) => a.dSq - b.dSq);
  const picked = eligible.slice(0, profile.callMaxAllies);
  const notifiedIds: number[] = [];

  for (let i = 0; i < picked.length; i++) {
    const c = picked[i].c;
    // Alerted toward caller's last-known position (no omniscient world tracking!)
    c.alertState = 'investigating';
    c.suspicion = Math.max(c.suspicion, 0.72);
    c.srcX = caller.srcX;
    c.srcZ = caller.srcZ;
    notifiedIds.push(c.id);
  }
  return notifiedIds;
}

// ---------------------------------------------------------------------------
// 8. Adaptive Enemy Combat AI (Non-Bosses Only!)
// ---------------------------------------------------------------------------

/** Gradually decay observed player-pattern memory so adaptation feels fair and reversible. */
export function decayPatternMemory(mem: PlayerPatternMemory, dt: number): void {
  if (mem.totalObs <= 0) return;
  const k = Math.max(0, 1 - dt * 0.045);
  mem.deflect *= k;
  mem.dodge *= k;
  mem.attack *= k;
  mem.heavy *= k;
  mem.combat_art *= k;
  mem.prosthetic *= k;
  mem.ninjutsu *= k;
  mem.backstab *= k;
  mem.same_move *= k;
  mem.lastToolCount *= k;
  mem.totalObs =
    mem.deflect +
    mem.dodge +
    mem.attack +
    mem.heavy +
    mem.combat_art +
    mem.prosthetic +
    mem.ninjutsu +
    mem.backstab +
    mem.same_move;
}

/** Record an actual observed combat action (never reads future player inputs). */
export function observePlayerAction(
  mem: PlayerPatternMemory,
  action: ObservedPlayerAction,
  meta?: { toolId?: string; moveKey?: string }
): void {
  const key = meta?.moveKey || meta?.toolId || action;
  if (action === 'attack' || action === 'heavy' || action === 'combat_art') {
    if (mem.lastActionKey && mem.lastActionKey === key) {
      mem.same_move = Math.min(8, mem.same_move + 1);
    }
    mem.lastActionKey = key;
  }
  if (action === 'prosthetic' && meta?.toolId) {
    if (mem.lastToolId === meta.toolId) {
      mem.lastToolCount = Math.min(6, mem.lastToolCount + 1);
    } else {
      mem.lastToolId = meta.toolId;
      mem.lastToolCount = 1;
    }
  }
  mem[action] = Math.min(10, mem[action] + 1);
  mem.totalObs += 1;
}

/**
 * Compute bounded adaptive modifiers strictly from accumulated observations and archetype experience.
 * Returns neutral defaults if insufficient evidence exists (< 2.5 observations) or archetype doesn't adapt.
 */
export function computeAdaptation(
  mem: PlayerPatternMemory,
  profile: ArchetypeBehaviorProfile,
  opts?: { isBoss?: boolean; isMiniBoss?: boolean; toolId?: string }
): AdaptationOutput {
  const neutral: AdaptationOutput = {
    timingMul: 1,
    wideMoveBias: 0,
    extraGuardBias: 0,
    counterBias: 0,
    toolReactChance: 0,
    antiBackstabTurnMul: 1,
    active: false,
  };
  // Strictly preserve designed Main Boss and Mini-Boss combat encounters!
  if (opts?.isBoss || opts?.isMiniBoss || profile.adaptRate <= 0 || profile.adaptCap <= 0) {
    return neutral;
  }
  // Require meaningful real combat evidence before adapting (no instant prediction!)
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const defS = mem.deflect >= 2.2 ? clamp01((mem.deflect - 1.5) / 5) * profile.adaptRate : 0;
  const dogS = mem.dodge >= 2.2 ? clamp01((mem.dodge - 1.5) / 5) * profile.adaptRate : 0;
  const atkS = mem.attack >= 3.0 ? clamp01((mem.attack - 2.2) / 5.5) * profile.adaptRate : 0;
  const artS = mem.combat_art >= 2.0 ? clamp01((mem.combat_art - 1.4) / 4.5) * profile.adaptRate : 0;
  const ninS = mem.ninjutsu >= 1.8 ? clamp01((mem.ninjutsu - 1.2) / 4.0) * profile.adaptRate : 0;
  const bstS = mem.backstab >= 1.6 ? clamp01((mem.backstab - 1.0) / 3.5) * profile.adaptRate : 0;
  const toolMatch = !opts?.toolId || mem.lastToolId === opts.toolId;
  const toolS =
    toolMatch && mem.prosthetic >= 2.2 && mem.lastToolCount >= 2.0
      ? clamp01((mem.lastToolCount - 1.2) / 4.0) * profile.adaptRate
      : 0;

  const cap = profile.adaptCap;
  const deflectBias = Math.min(cap, defS);
  const timingMul = deflectBias > 0.05 ? 1 + (deflectBias * 0.22) : 1;
  const wideMoveBias = Math.min(cap, dogS * 0.9 + ninS * 0.2);
  const extraGuardBias = Math.min(cap * 0.55, (atkS * 0.45 + artS * 0.35 + (mem.same_move >= 2.5 ? 0.15 : 0)));
  const counterBias = Math.min(cap * 0.6, defS * 0.45 + atkS * 0.4 + artS * 0.25);
  const toolReactChance = Math.min(cap * 0.55, toolS * 0.55);
  const antiBackstabTurnMul = 1 + Math.min(0.45, bstS * 0.48);

  const active =
    deflectBias > 0.05 ||
    wideMoveBias > 0.05 ||
    extraGuardBias > 0.05 ||
    counterBias > 0.05 ||
    toolReactChance > 0.05 ||
    antiBackstabTurnMul > 1.04;

  return {
    timingMul,
    wideMoveBias,
    extraGuardBias,
    counterBias,
    toolReactChance,
    antiBackstabTurnMul,
    active,
  };
}

// ---------------------------------------------------------------------------
// 9. Stagger Response & Tactical Retreat
// ---------------------------------------------------------------------------

/** Compute hit-stagger duration, knockback step, and attack interruption per archetype & hit kind. */
export function computeStaggerResponse(
  profile: ArchetypeBehaviorProfile,
  hitKind: 'light' | 'heavy' | 'counter' | 'mikiri' | 'posture_break'
): StaggerResponse {
  if (hitKind === 'posture_break') {
    return {
      duration: 2.2 * Math.max(0.85, profile.staggerMul),
      knockback: 0.45,
      interruptAttack: true,
      exposeWindow: 2.2,
    };
  }
  if (hitKind === 'mikiri' || hitKind === 'counter') {
    return {
      duration: (hitKind === 'mikiri' ? 1.15 : 0.72) * profile.staggerMul,
      knockback: hitKind === 'mikiri' ? 0.55 : 0.32,
      interruptAttack: true,
      exposeWindow: hitKind === 'mikiri' ? 1.2 : 0.8,
    };
  }
  if (hitKind === 'heavy') {
    const resists = profile.poiseResist >= 0.6;
    return {
      duration: (resists ? 0.24 : 0.48) * profile.staggerMul,
      knockback: resists ? 0.2 : 0.45,
      interruptAttack: !resists,
      exposeWindow: resists ? 0.25 : 0.55,
    };
  }
  // Light strike: heavy enemies largely shrug off light flinch
  const unflinching = profile.poiseResist >= 0.5;
  return {
    duration: unflinching ? 0 : 0.24 * profile.staggerMul,
    knockback: unflinching ? 0 : 0.16,
    interruptAttack: !unflinching,
    exposeWindow: unflinching ? 0 : 0.28,
  };
}

/** Determine whether a non-boss enemy should initiate a bounded tactical retreat to recover posture/distance. */
export function shouldTacticalRetreat(
  profile: ArchetypeBehaviorProfile,
  ctx: {
    hpRatio: number;
    poRatio: number;
    distToPlayer: number;
    distFromHome: number;
    alliesNearby: number;
    retreatCd: number;
    isBoss?: boolean;
    isMiniBoss?: boolean;
    whiffedHeavy?: boolean;
    randVal?: number;
  }
): boolean {
  if (ctx.isBoss || ctx.isMiniBoss || ctx.retreatCd > 0 || profile.retreatChance <= 0) return false;
  // Never flee outside reasonable arena/home tether
  if (ctx.distFromHome >= profile.retreatMaxDist) return false;

  const lowHp = ctx.hpRatio <= profile.retreatHpPct;
  const highPo = ctx.poRatio >= profile.retreatPoPct;
  const rangedCrowded = profile.archetype === 'ranged' && ctx.distToPlayer < 5.8;
  const aloneAndPressured = ctx.alliesNearby === 0 && ctx.hpRatio < 0.5 && ctx.poRatio > 0.55;
  const triggered = lowHp || highPo || rangedCrowded || aloneAndPressured || !!ctx.whiffedHeavy;
  if (!triggered) return false;

  const r = ctx.randVal ?? Math.random();
  return r < (rangedCrowded ? Math.max(0.75, profile.retreatChance) : profile.retreatChance);
}

// ---------------------------------------------------------------------------
// 9. Sekiro-Style Wall-Hug Cover (Back-to-Wall Cling, Slide & Corner Peek)
// ---------------------------------------------------------------------------

export interface WallHugTarget {
  kind: 'wall' | 'pillar';
  nx: number; // outward normal X pointing away from the wall
  nz: number; // outward normal Z pointing away from the wall
  tx: number; // unit tangent X along wall face (-nz)
  tz: number; // unit tangent Z along wall face (nx)
  anchorX: number; // player world X snapped flat against wall face
  anchorZ: number; // player world Z snapped flat against wall face
  fixedCoord: number; // wall face coord along normal axis (for straight walls)
  axis: 'x' | 'z'; // axis that slides along the wall tangent
  along: number; // current coord along tangent axis
  minAlong: number; // wall left/min corner limit
  maxAlong: number; // wall right/max corner limit
  topY: number;
  dist: number;
}

export interface WallHugStepResult {
  x: number;
  z: number;
  along: number;
  slideSpeed: number; // signed velocity along tangent
  cornerPeek: -1 | 0 | 1; // -1 leaning toward minAlong edge, +1 toward maxAlong edge
  pullTimer: number;
  detach: boolean;
}

/**
 * Find the closest suitable vertical wall, building facade, tall platform, or
 * thick pillar (`r >= 0.85m`) that the player can press their back against.
 */
export function findWallHugTarget(
  x: number,
  y: number,
  z: number,
  world: CoverWorldView,
  maxDist = 1.05,
  wallOffset = 0.42
): WallHugTarget | null {
  let best: WallHugTarget | null = null;

  const considerBox = (x0: number, x1: number, z0: number, z1: number, topY: number) => {
    if (topY < y + 1.25) return;
    if (x < x0 - maxDist || x > x1 + maxDist || z < z0 - maxDist || z > z1 + maxDist) return;
    // Ignore points deep inside the box itself
    const insideX = x > x0 && x < x1;
    const insideZ = z > z0 && z < z1;
    if (insideX && insideZ) return;

    const faces: Array<{
      dist: number;
      nx: number;
      nz: number;
      axis: 'x' | 'z';
      fixedCoord: number;
      minAlong: number;
      maxAlong: number;
      along: number;
    }> = [];

    const edgePad = 0.32;
    // Only consider faces whose span is wide enough to cling comfortably and the player projects onto the span
    if (x <= x0 && z >= z0 - 0.15 && z <= z1 + 0.15) {
      const span = z1 - z0;
      const minA = span > edgePad * 2 ? z0 + edgePad : (z0 + z1) * 0.5;
      const maxA = span > edgePad * 2 ? z1 - edgePad : (z0 + z1) * 0.5;
      faces.push({
        dist: x0 - x,
        nx: -1,
        nz: 0,
        axis: 'z',
        fixedCoord: x0 - wallOffset,
        minAlong: minA,
        maxAlong: maxA,
        along: Math.max(minA, Math.min(maxA, z)),
      });
    }
    if (x >= x1 && z >= z0 - 0.15 && z <= z1 + 0.15) {
      const span = z1 - z0;
      const minA = span > edgePad * 2 ? z0 + edgePad : (z0 + z1) * 0.5;
      const maxA = span > edgePad * 2 ? z1 - edgePad : (z0 + z1) * 0.5;
      faces.push({
        dist: x - x1,
        nx: 1,
        nz: 0,
        axis: 'z',
        fixedCoord: x1 + wallOffset,
        minAlong: minA,
        maxAlong: maxA,
        along: Math.max(minA, Math.min(maxA, z)),
      });
    }
    if (z <= z0 && x >= x0 - 0.15 && x <= x1 + 0.15) {
      const span = x1 - x0;
      const minA = span > edgePad * 2 ? x0 + edgePad : (x0 + x1) * 0.5;
      const maxA = span > edgePad * 2 ? x1 - edgePad : (x0 + x1) * 0.5;
      faces.push({
        dist: z0 - z,
        nx: 0,
        nz: -1,
        axis: 'x',
        fixedCoord: z0 - wallOffset,
        minAlong: minA,
        maxAlong: maxA,
        along: Math.max(minA, Math.min(maxA, x)),
      });
    }
    if (z >= z1 && x >= x0 - 0.15 && x <= x1 + 0.15) {
      const span = x1 - x0;
      const minA = span > edgePad * 2 ? x0 + edgePad : (x0 + x1) * 0.5;
      const maxA = span > edgePad * 2 ? x1 - edgePad : (x0 + x1) * 0.5;
      faces.push({
        dist: z - z1,
        nx: 0,
        nz: 1,
        axis: 'x',
        fixedCoord: z1 + wallOffset,
        minAlong: minA,
        maxAlong: maxA,
        along: Math.max(minA, Math.min(maxA, x)),
      });
    }

    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      if (f.dist < 0 || f.dist > maxDist) continue;
      if (!best || f.dist < best.dist) {
        const tx = -f.nz;
        const tz = f.nx;
        best = {
          kind: 'wall',
          nx: f.nx,
          nz: f.nz,
          tx,
          tz,
          anchorX: f.axis === 'x' ? f.along : f.fixedCoord,
          anchorZ: f.axis === 'z' ? f.along : f.fixedCoord,
          fixedCoord: f.fixedCoord,
          axis: f.axis,
          along: f.along,
          minAlong: f.minAlong,
          maxAlong: f.maxAlong,
          topY,
          dist: f.dist,
        };
      }
    }
  };

  for (let i = 0; i < world.rects.length; i++) {
    const r = world.rects[i];
    const gY = world.groundY ? world.groundY(x, z) : y;
    considerBox(r[0], r[1], r[2], r[3], gY + 6.5);
  }
  for (let i = 0; i < world.plats.length; i++) {
    const pl = world.plats[i];
    considerBox(pl[0], pl[1], pl[2], pl[3], pl[4]);
  }
  // Thick boulders and stone pillars (ignore thin posts < 0.85m)
  for (let i = 0; i < world.circles.length; i++) {
    const c = world.circles[i];
    if (c[2] < 0.85) continue;
    const gY = world.groundY ? world.groundY(c[0], c[1]) : y;
    const topY = gY + Math.max(1.75, c[2] * 1.65);
    if (topY < y + 1.25) continue;
    const dx = x - c[0];
    const dz = z - c[1];
    const centerDist = Math.hypot(dx, dz);
    const surfDist = centerDist - c[2];
    if (centerDist < 0.01 || surfDist < -0.1 || surfDist > maxDist) continue;
    if (!best || surfDist < best.dist) {
      const nx = dx / centerDist;
      const nz = dz / centerDist;
      const snapR = c[2] + wallOffset;
      best = {
        kind: 'pillar',
        nx,
        nz,
        tx: -nz,
        tz: nx,
        anchorX: c[0] + nx * snapR,
        anchorZ: c[1] + nz * snapR,
        fixedCoord: snapR,
        axis: 'x',
        along: 0,
        minAlong: 0,
        maxAlong: 0,
        topY,
        dist: surfDist,
      };
    }
  }

  return best;
}

/**
 * Step Sekiro-style back-to-wall movement:
 * slides laterally along the wall face, clamps cleanly at corners with `cornerPeek`,
 * and detaches after intentionally pulling away from the wall for `>= 0.16s`.
 */
export function stepWallHugMovement(
  hug: WallHugTarget,
  moveX: number,
  moveZ: number,
  dt: number,
  pullTimer: number,
  slideSpeedMax = 2.15
): WallHugStepResult {
  const inputMag = Math.hypot(moveX, moveZ);
  const outDot = inputMag > 0.05 ? moveX * hug.nx + moveZ * hug.nz : 0;

  let nextPull = outDot > 0.58 ? pullTimer + dt : Math.max(0, pullTimer - dt * 2.5);
  if (nextPull >= 0.16) {
    return {
      x: hug.anchorX,
      z: hug.anchorZ,
      along: hug.along,
      slideSpeed: 0,
      cornerPeek: 0,
      pullTimer: nextPull,
      detach: true,
    };
  }

  if (hug.kind === 'pillar') {
    return {
      x: hug.anchorX,
      z: hug.anchorZ,
      along: 0,
      slideSpeed: 0,
      cornerPeek: 0,
      pullTimer: nextPull,
      detach: false,
    };
  }

  const alongAxisInput = hug.axis === 'x' ? moveX : moveZ;
  const clampedInput = Math.abs(alongAxisInput) > 0.14 ? alongAxisInput : 0;
  let nextAlong = hug.along + clampedInput * slideSpeedMax * dt;
  let cornerPeek: -1 | 0 | 1 = 0;

  if (nextAlong <= hug.minAlong + 0.02) {
    nextAlong = hug.minAlong;
    if (clampedInput < -0.25) cornerPeek = -1;
  } else if (nextAlong >= hug.maxAlong - 0.02) {
    nextAlong = hug.maxAlong;
    if (clampedInput > 0.25) cornerPeek = 1;
  } else if (nextAlong <= hug.minAlong + 0.55) {
    cornerPeek = clampedInput < -0.2 ? -1 : 0;
  } else if (nextAlong >= hug.maxAlong - 0.55) {
    cornerPeek = clampedInput > 0.2 ? 1 : 0;
  }

  const actualVel = dt > 0 ? (nextAlong - hug.along) / dt : 0;
  const x = hug.axis === 'x' ? nextAlong : hug.fixedCoord;
  const z = hug.axis === 'z' ? nextAlong : hug.fixedCoord;

  return {
    x,
    z,
    along: nextAlong,
    slideSpeed: actualVel,
    cornerPeek,
    pullTimer: nextPull,
    detach: false,
  };
}

