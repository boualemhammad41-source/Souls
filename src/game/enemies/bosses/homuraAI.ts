import type { MoveKey, Pose } from '../../combat/combat';
import type { BossComboDef, BossPhaseTuning } from './bossCombatAI';

export const HOMURA_ID = 'mboss_kagaribi';
export const HOMURA_PERIL_MIN_GAP = 0.7;
export const HOMURA_SMOKE_BLIND_DUR = 1.5;
export const HOMURA_OPENER_FEINT_DELAY = 0.25;
export const HOMURA_SPECIAL_LINK_MIN_GAP = 0.5;
export const HOMURA_FEINT_CHANCE = 0.17;
export const HOMURA_BLADE_HEAT_MAX = 100;
export const HOMURA_BLADE_COOL_DUR = 2.0;
export const HOMURA_EMBER_ZONE_DUR = 4.0;
export const HOMURA_EMBER_ZONE_RAD = 2.65;
export const HOMURA_QUENCH_POS: readonly [number, number, number] = [34.5, 0, -92.5];
export const HOMURA_QUENCH_RAD = 2.0;

// ─── Reusable 5-DOF Poses tuned for Cinder Greatsword ─────────────────────────
const P_SL_A: Pose = [-0.5, 1.4, 0.1, -2.2, 0.2];
const P_SL_B: Pose = [0.25, 1.2, 0.45, 1.4, -0.1];
const P_SR_A: Pose = [0.25, 1.4, 0.3, 2.0, 0.1];
const P_SR_B: Pose = [-0.4, 1.2, 0.4, -1.5, -0.1];
const P_HV_A: Pose = [-0.35, 2.0, -0.15, -0.3, 2.6];
const P_HV_B: Pose = [0.1, 0.85, 0.6, 0.15, -0.55];
const P_OH_A: Pose = [0.0, 2.0, 0.0, 0.0, 2.3];
const P_OH_B: Pose = [0.0, 1.0, 0.55, 0.0, -0.35];
const P_SWEEP_A: Pose = [-0.5, 0.75, 0.1, -2.1, -0.1];
const P_SWEEP_B: Pose = [0.3, 0.65, 0.5, 1.6, -0.2];
const P_SLAM_A: Pose = [0.0, 2.2, -0.25, 0.0, 2.65];
const P_SLAM_B: Pose = [0.0, 0.55, 0.65, 0.0, -0.85];
const P_THRUST_A: Pose = [-0.3, 1.2, -0.3, 0.0, 0.0];
const P_THRUST_B: Pose = [-0.1, 1.2, 0.8, 0.0, 0.0];

const mkMove = (
  w: number,
  a: number,
  r: number,
  from: Pose,
  to: Pose,
  dm: number,
  po: number,
  extra?: Partial<MoveKey>
): MoveKey => ({
  w,
  a,
  r,
  from: from.slice(),
  to: to.slice(),
  dm,
  po,
  ...extra,
});

// ─── 3 Approved Special Attacks (§6) ─────────────────────────────────────────
export const HOMURA_SPECIAL_IDS = [
  'sp_ember_wave',
  'sp_ember_shell',
  'sp_ground_eruption',
] as const;
export type HomuraSpecialId = (typeof HOMURA_SPECIAL_IDS)[number];

export interface HomuraSpecialDef {
  id: HomuraSpecialId;
  name: string;
  phases: number[];
  cooldown: number;
  minRange: number;
  maxRange: number;
  requiresLOS: boolean;
  recoveryMul: number;
  moves: MoveKey[];
}

export const HOMURA_SPECIALS: Record<HomuraSpecialId, HomuraSpecialDef> = {
  sp_ember_wave: {
    id: 'sp_ember_wave',
    name: 'موجة الجمر',
    phases: [1, 2, 3],
    cooldown: 5.8,
    minRange: 0,
    maxRange: 7.2,
    requiresLOS: true,
    recoveryMul: 1.35,
    moves: [
      mkMove(0.75, 0.16, 0.58, P_SLAM_A, P_SLAM_B, 42, 0, {
        peril: 1,
        heavy: true,
        lunge: 6.0,
        hopUp: 4.8,
        groundWave: 'circular',
        isHomuraSpecial: true,
        label: 'sp_ember_wave_slam',
      }),
    ],
  },
  sp_ember_shell: {
    id: 'sp_ember_shell',
    name: 'قذيفة الجمر',
    phases: [1, 2, 3],
    cooldown: 4.6,
    minRange: 5.0,
    maxRange: 21.0,
    requiresLOS: true,
    recoveryMul: 1.28,
    moves: [
      // Engine executes aimKind = 'cannon' (1.05s reload, interruptible by Firecrackers)
      mkMove(1.05, 0.15, 0.56, P_OH_A, P_OH_B, 28, 15, {
        isHomuraSpecial: true,
        label: 'sp_ember_shell_cannon',
      }),
    ],
  },
  sp_ground_eruption: {
    id: 'sp_ground_eruption',
    name: 'ثوران الأرض',
    phases: [3],
    cooldown: 8.8,
    minRange: 0,
    maxRange: 9.5,
    requiresLOS: true,
    recoveryMul: 1.45,
    moves: [
      mkMove(0.68, 0.18, 0.58, P_SLAM_A, P_SLAM_B, 44, 0, {
        peril: 1,
        heavy: true,
        lunge: 4.2,
        groundWave: 'circular',
        homuraEruption: true,
        isHomuraSpecial: true,
        label: 'sp_ground_eruption_plunge',
      }),
    ],
  },
};

// ─── 9 Phase-Matched Counters (3 per Phase, unique IDs) ──────────────────────
export const HOMURA_COUNTERS: Record<
  | 'p1_anvil_riposte' | 'p1_cinder_sweep' | 'p1_forge_thrust'
  | 'p2_blackflame_cleave' | 'p2_magma_sweep' | 'p2_molten_lunge'
  | 'p3_hellsmith_overhead' | 'p3_eruption_sweep' | 'p3_cataclysm_thrust',
  BossComboDef
> = {
  p1_anvil_riposte: {
    id: 'homura_ctr_p1_anvil_riposte',
    name: 'ضربة السندان المرتدة',
    moves: [
      mkMove(0.54, 0.15, 0.48, P_HV_A, P_HV_B, 32, 40, { heavy: true, lunge: 4.4, label: 'ctr_p1_anvil_riposte' }),
    ],
    tags: ['counter', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.8,
    phases: [1],
    weight: 1.0,
    recoveryMul: 0.98,
  },
  p1_cinder_sweep: {
    id: 'homura_ctr_p1_cinder_sweep',
    name: 'كسحة الرماد المرتدة',
    moves: [
      mkMove(0.68, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.4, label: 'ctr_p1_cinder_sweep' }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.6,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.02,
  },
  p1_forge_thrust: {
    id: 'homura_ctr_p1_forge_thrust',
    name: 'طعنة الفرن المرتدة',
    moves: [
      mkMove(0.688, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 34, 0, { peril: 3, lunge: 8.2, label: 'ctr_p1_forge_thrust' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 1.0,
    maxRange: 7.2,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.04,
  },
  p2_blackflame_cleave: {
    id: 'homura_ctr_p2_blackflame_cleave',
    name: 'شطر الكور الأسود المرتد',
    moves: [
      mkMove(0.521, 0.16, 0.48, P_HV_A, P_HV_B, 35, 40, { heavy: true, lunge: 5.0, label: 'ctr_p2_blackflame_cleave' }),
    ],
    tags: ['counter', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.2,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.94,
  },
  p2_magma_sweep: {
    id: 'homura_ctr_p2_magma_sweep',
    name: 'كسحة الحمم المرتدة',
    moves: [
      mkMove(0.625, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.8, label: 'ctr_p2_magma_sweep' }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.0,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.98,
  },
  p2_molten_lunge: {
    id: 'homura_ctr_p2_molten_lunge',
    name: 'اندفاعة الصهر المرتدة',
    moves: [
      mkMove(0.66, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 34, 0, { peril: 3, lunge: 9.0, label: 'ctr_p2_molten_lunge' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 7.4,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.0,
  },
  p3_hellsmith_overhead: {
    id: 'homura_ctr_p3_hellsmith_overhead',
    name: 'سحق الحداد المرتد',
    moves: [
      mkMove(0.64, 0.16, 0.56, P_SLAM_A, P_SLAM_B, 45, 0, {
        peril: 1,
        heavy: true,
        lunge: 5.6,
        groundWave: 'short',
        label: 'ctr_p3_hellsmith_overhead',
      }),
    ],
    tags: ['counter', 'slam', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.8,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.92,
  },
  p3_eruption_sweep: {
    id: 'homura_ctr_p3_eruption_sweep',
    name: 'كسحة الجمر المرتدة',
    moves: [
      mkMove(0.6, 0.16, 0.54, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 4.2, label: 'ctr_p3_eruption_sweep' }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.2,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.94,
  },
  p3_cataclysm_thrust: {
    id: 'homura_ctr_p3_cataclysm_thrust',
    name: 'طعنة الثوران المرتدة',
    moves: [
      mkMove(0.62, 0.16, 0.54, P_THRUST_A, P_THRUST_B, 34, 0, { peril: 3, lunge: 9.6, label: 'ctr_p3_cataclysm_thrust' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 7.6,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.96,
  },
};

export const HOMURA_COUNTER_IDS_BY_PHASE: Record<number, readonly string[]> = {
  1: [
    HOMURA_COUNTERS.p1_anvil_riposte.id,
    HOMURA_COUNTERS.p1_cinder_sweep.id,
    HOMURA_COUNTERS.p1_forge_thrust.id,
  ],
  2: [
    HOMURA_COUNTERS.p2_blackflame_cleave.id,
    HOMURA_COUNTERS.p2_magma_sweep.id,
    HOMURA_COUNTERS.p2_molten_lunge.id,
  ],
  3: [
    HOMURA_COUNTERS.p3_hellsmith_overhead.id,
    HOMURA_COUNTERS.p3_eruption_sweep.id,
    HOMURA_COUNTERS.p3_cataclysm_thrust.id,
  ],
};

// ─── 15 Approved Combos (5 per Phase: P1 & P2 exact §4 table, P3 = moves3 + 4-hit) ───
export function buildHomuraCombosAndPhases(reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  // ── PHASE 1: Cinder Greatsword (5 Combos matching §4 Table) ────────────────
  const p1Combos: BossComboDef[] = [
    {
      id: 'homura_p1_anvil_strike',
      name: 'طرقة السندان',
      // خفيفة 0.646 <- ثقيلة 0.667 (0-4.7م, 3 فروع)
      moves: [
        mkMove(0.646, 0.14, 0.38, P_SL_A, P_SL_B, 24, 20, { lunge: 4.5, label: 'p1_anvil_1' }),
        mkMove(0.667, 0.16, 0.52, P_HV_A, P_HV_B, 34, 40, { heavy: true, lunge: 4.2, label: 'p1_anvil_2' }),
      ],
      tags: ['opener', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.95, 4.7),
      phases: [1],
      weight: 1.35,
      recoveryMul: 0.98,
      branches: [
        {
          id: 'homura_anvil_def_delay',
          afterStep: 0,
          onOutcome: 'deflected',
          chance: 0.36,
          delayMul: 1.24,
          nextMoves: [mkMove(0.74, 0.16, 0.52, P_OH_A, P_OH_B, 35, 40, { heavy: true, lunge: 3.6, label: 'p1_anvil_br_def' })],
        },
        {
          id: 'homura_anvil_air_anti',
          afterStep: 0,
          onOutcome: 'any',
          requiresAirborne: true,
          chance: 0.56,
          nextMoves: [mkMove(0.58, 0.15, 0.48, P_OH_A, P_OH_B, 32, 40, { heavy: true, lunge: 3.8, label: 'p1_anvil_br_air' })],
        },
        {
          id: 'homura_anvil_whiff_stop',
          afterStep: 0,
          onOutcome: 'whiff',
          chance: 0.34,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.96,
        },
      ],
    },
    {
      id: 'homura_p1_twin_hammers',
      name: 'مطرقتا الحداد',
      // خفيفة 0.542 <- خفيفة 0.375 (0-4.2م, 2 فرعان)
      moves: [
        mkMove(0.542, 0.14, 0.36, P_SL_A, P_SL_B, 23, 20, { lunge: 3.8, label: 'p1_th_1' }),
        mkMove(0.375, 0.14, 0.42, P_SR_A, P_SR_B, 25, 20, { lunge: 3.0, label: 'p1_th_2' }),
      ],
      tags: ['opener', 'horizontal', 'light', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.45, 4.2),
      phases: [1],
      weight: 1.28,
      recoveryMul: 0.96,
      branches: [
        {
          id: 'homura_th_blk_sweep',
          afterStep: 0,
          onOutcome: 'blocked',
          chance: 0.36,
          nextMoves: [mkMove(0.729, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.4, label: 'p1_th_br_blk' })],
        },
        {
          id: 'homura_th_whiff_stop',
          afterStep: 0,
          onOutcome: 'whiff',
          chance: 0.38,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.94,
        },
      ],
    },
    {
      id: 'homura_p1_furnace_leap',
      name: 'قفزة الفرن',
      // ثقيلة 0.646 <- كاسحة 0.729 (1.3-6.8م, 1 فرع)
      moves: [
        mkMove(0.646, 0.16, 0.46, P_HV_A, P_HV_B, 33, 40, { heavy: true, lunge: 5.8, hopUp: 5.0, label: 'p1_fl_heavy' }),
        mkMove(0.729, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.6, label: 'p1_fl_sweep' }),
      ],
      tags: ['leap', 'gap_close', 'heavy', 'sweep', 'multi_hit'],
      minRange: 1.3,
      maxRange: 6.8,
      phases: [1],
      weight: 1.15,
      recoveryMul: 1.02,
      branches: [
        {
          id: 'homura_fl_blk_slam',
          afterStep: 0,
          onOutcome: 'blocked',
          chance: 0.4,
          delayMul: 1.18,
          nextMoves: [mkMove(0.78, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 42, 0, { peril: 1, heavy: true, groundWave: 'circular', lunge: 4.5, label: 'p1_fl_br_slam' })],
        },
      ],
    },
    {
      id: 'homura_p1_ember_ring',
      name: 'حلقة الجمر',
      // كاسحة 0.792 <- ثقيلة 0.708 (0-4.5م, 0 فروع)
      moves: [
        mkMove(0.792, 0.16, 0.46, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.6, label: 'p1_er_sweep' }),
        mkMove(0.708, 0.16, 0.54, P_OH_A, P_OH_B, 36, 40, { heavy: true, lunge: 3.8, label: 'p1_er_heavy' }),
      ],
      tags: ['sweep', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.75, 4.5),
      phases: [1],
      weight: 1.1,
      recoveryMul: 1.02,
    },
    {
      id: 'homura_p1_slow_smelt',
      name: 'الصهر البطيء',
      // ثقيلة 0.88 <- ساحقة 0.813 (0-4.3م, 0 فروع — إيقاع متأخر)
      moves: [
        mkMove(0.88, 0.17, 0.48, P_HV_A, P_HV_B, 35, 40, { heavy: true, lunge: 4.0, label: 'p1_ss_heavy' }),
        mkMove(0.813, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 47, 0, { peril: 1, heavy: true, lunge: 5.2, groundWave: 'circular', label: 'p1_ss_slam' }),
      ],
      tags: ['delayed', 'heavy', 'slam', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.55, 4.3),
      phases: [1],
      weight: 1.06,
      recoveryMul: 1.05,
    },
  ];

  // ── PHASE 2: Black Bellows Ignition (5 Combos matching §4 Table) ────────────
  const p2Combos: BossComboDef[] = [
    {
      id: 'homura_p2_bellows_blast',
      name: 'نفخ الكور',
      // خفيفة 0.542 <- خفيفة 0.375 <- ساحقة 0.771 (0-5.2م, 3 فروع)
      moves: [
        mkMove(0.542, 0.14, 0.34, P_SL_A, P_SL_B, 26, 20, { lunge: 5.0, label: 'p2_bb_1' }),
        mkMove(0.375, 0.14, 0.34, P_SR_A, P_SR_B, 26, 20, { lunge: 3.4, label: 'p2_bb_2' }),
        mkMove(0.771, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 46, 0, { peril: 1, heavy: true, lunge: 6.2, groundWave: 'circular', label: 'p2_bb_slam' }),
      ],
      tags: ['opener', 'horizontal', 'slam', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.45, 5.2),
      phases: [2],
      weight: 1.38,
      recoveryMul: 0.94,
      branches: [
        {
          id: 'homura_bb_def_delay',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.35,
          delayMul: 1.24,
          nextMoves: [mkMove(0.66, 0.16, 0.52, P_OH_A, P_OH_B, 36, 40, { heavy: true, lunge: 4.0, label: 'p2_bb_br_def' })],
        },
        {
          id: 'homura_bb_blk_thrust',
          afterStep: 1,
          onOutcome: 'blocked',
          chance: 0.36,
          nextMoves: [mkMove(0.688, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 34, 0, { peril: 3, lunge: 8.6, label: 'p2_bb_br_blk' })],
        },
        {
          id: 'homura_bb_whiff_stop',
          afterStep: 1,
          onOutcome: 'whiff',
          chance: 0.32,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.9,
        },
      ],
    },
    {
      id: 'homura_p2_spark_vortex',
      name: 'دوامة الشرر',
      // خفيفة 0.417 <- خفيفة 0.313 <- ساحقة 0.75 (0-5.0م, 0 فروع)
      moves: [
        mkMove(0.417, 0.14, 0.34, P_SL_A, P_SL_B, 25, 20, { lunge: 4.2, label: 'p2_sv_1' }),
        mkMove(0.313, 0.14, 0.34, P_SR_A, P_SR_B, 25, 20, { lunge: 3.4, label: 'p2_sv_2' }),
        mkMove(0.75, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 44, 0, { peril: 1, heavy: true, lunge: 5.8, groundWave: 'circular', label: 'p2_sv_slam' }),
      ],
      tags: ['flurry', 'slam', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.25, 5.0),
      phases: [2],
      weight: 1.24,
      recoveryMul: 0.92,
    },
    {
      id: 'homura_p2_molten_torrent',
      name: 'سيل المعدن',
      // ثقيلة 0.521 <- خفيفة 0.354 <- طعنة 0.688 (1.4-7.2م, 0 فروع)
      moves: [
        mkMove(0.521, 0.16, 0.42, P_HV_A, P_HV_B, 34, 40, { heavy: true, lunge: 5.8, label: 'p2_mt_heavy' }),
        mkMove(0.354, 0.14, 0.36, P_SL_A, P_SL_B, 26, 20, { lunge: 3.4, label: 'p2_mt_light' }),
        mkMove(0.688, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 34, 0, { peril: 3, lunge: 9.5, label: 'p2_mt_thrust' }),
      ],
      tags: ['heavy', 'thrust', 'gap_close', 'multi_hit'],
      minRange: 1.4,
      maxRange: 7.2,
      phases: [2],
      weight: 1.2,
      recoveryMul: 0.96,
    },
    {
      id: 'homura_p2_flame_tongue',
      name: 'لسان اللهب',
      // خفيفة 0.375 <- خفيفة 0.354 <- كاسحة 0.625 (0-5.2م, 0 فروع)
      moves: [
        mkMove(0.375, 0.14, 0.34, P_SL_A, P_SL_B, 25, 20, { lunge: 4.0, label: 'p2_ft_1' }),
        mkMove(0.354, 0.14, 0.34, P_SR_A, P_SR_B, 26, 20, { lunge: 3.2, label: 'p2_ft_2' }),
        mkMove(0.625, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 4.0, label: 'p2_ft_sweep' }),
      ],
      tags: ['horizontal', 'sweep', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.45, 5.2),
      phases: [2],
      weight: 1.18,
      recoveryMul: 0.92,
    },
    {
      id: 'homura_p2_forging_blow',
      name: 'ضربة التشكيل',
      // ساحقة 0.792 (0.8-6.3م, 0 فروع)
      moves: [
        mkMove(0.792, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 46, 0, { peril: 1, heavy: true, lunge: 6.5, groundWave: 'circular', label: 'p2_fb_slam' }),
      ],
      tags: ['slam', 'gap_close', 'solo'],
      minRange: 0.8,
      maxRange: 6.3,
      phases: [2],
      weight: 1.08,
      recoveryMul: 0.98,
    },
  ];

  // ── PHASE 3: Final Ember Eruption (5 Combos aligned with moves3 + 4-hit) ──
  const p3Combos: BossComboDef[] = [
    {
      id: 'homura_p3_ember_cataclysm',
      name: 'طوفان الجمر الأخير',
      // moves3[0]: خفيفة 0.38 -> ساحقة 0.66 -> كاسحة 0.60 (r=0.48 + w=0.60 = 1.08s >= 0.7s gap!)
      moves: [
        mkMove(0.38, 0.14, 0.34, P_SL_A, P_SL_B, 28, 20, { lunge: 5.5, label: 'p3_ec_1' }),
        mkMove(0.66, 0.17, 0.48, P_SLAM_A, P_SLAM_B, 47, 0, { peril: 1, heavy: true, lunge: 7.0, groundWave: 'circular', label: 'p3_ec_slam' }),
        mkMove(0.6, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 4.2, label: 'p3_ec_sweep' }),
      ],
      tags: ['opener', 'slam', 'sweep', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.85, 5.6),
      phases: [3],
      weight: 1.4,
      recoveryMul: 0.9,
      branches: [
        {
          id: 'homura_ec_def_delay',
          afterStep: 0,
          onOutcome: 'deflected',
          chance: 0.34,
          delayMul: 1.22,
          nextMoves: [mkMove(0.58, 0.16, 0.5, P_HV_A, P_HV_B, 36, 40, { heavy: true, lunge: 4.8, label: 'p3_ec_br_def' })],
        },
        {
          id: 'homura_ec_whiff_stop',
          afterStep: 1,
          onOutcome: 'whiff',
          chance: 0.36,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.88,
        },
      ],
    },
    {
      id: 'homura_p3_overhead_crush',
      name: 'تهشيم المطرقة السماوي',
      // moves3[1]: ثقيلة 0.42 -> ساحقة 0.68
      moves: [
        mkMove(0.42, 0.15, 0.42, P_OH_A, P_OH_B, 34, 40, { heavy: true, lunge: 4.8, label: 'p3_oc_oh' }),
        mkMove(0.68, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 47, 0, { peril: 1, heavy: true, lunge: 7.2, groundWave: 'circular', label: 'p3_oc_slam' }),
      ],
      tags: ['heavy', 'slam', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: 5.8,
      phases: [3],
      weight: 1.26,
      recoveryMul: 0.92,
    },
    {
      id: 'homura_p3_molten_skewer',
      name: 'سيخ اللهب المنصهر',
      // moves3[2]: طعنة 0.64 -> ثقيلة 0.48
      moves: [
        mkMove(0.64, 0.16, 0.46, P_THRUST_A, P_THRUST_B, 34, 0, { peril: 3, lunge: 10.0, label: 'p3_ms_thrust' }),
        mkMove(0.48, 0.16, 0.52, P_HV_A, P_HV_B, 36, 40, { heavy: true, lunge: 4.6, label: 'p3_ms_heavy' }),
      ],
      tags: ['thrust', 'heavy', 'gap_close', 'multi_hit'],
      minRange: 1.0,
      maxRange: 7.4,
      phases: [3],
      weight: 1.22,
      recoveryMul: 0.94,
    },
    {
      id: 'homura_p3_eternal_tempering',
      name: 'السقاية الأبدية',
      // 4-hit combo per Appendix ("طويلة (4+): ★ أضف واحدة")
      moves: [
        mkMove(0.36, 0.14, 0.34, P_SL_A, P_SL_B, 26, 20, { lunge: 4.5, label: 'p3_et_1' }),
        mkMove(0.313, 0.14, 0.34, P_SR_A, P_SR_B, 26, 20, { lunge: 3.6, label: 'p3_et_2' }),
        mkMove(0.521, 0.16, 0.42, P_HV_A, P_HV_B, 35, 40, { heavy: true, lunge: 4.4, label: 'p3_et_3' }),
        mkMove(0.75, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 46, 0, { peril: 1, heavy: true, lunge: 6.0, groundWave: 'circular', label: 'p3_et_slam' }),
      ],
      tags: ['flurry', 'heavy', 'slam', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.65, 5.4),
      phases: [3],
      weight: 1.18,
      recoveryMul: 0.9,
      branches: [
        {
          id: 'homura_et_blk_sweep',
          afterStep: 2,
          onOutcome: 'blocked',
          chance: 0.38,
          nextMoves: [mkMove(0.625, 0.16, 0.54, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 4.0, label: 'p3_et_br_sweep' })],
        },
      ],
    },
    {
      id: 'homura_p3_inferno_sweep',
      name: 'جحيم السعير الكاسح',
      moves: [
        mkMove(0.34, 0.14, 0.36, P_SL_A, P_SL_B, 27, 20, { lunge: 4.2, label: 'p3_is_light' }),
        mkMove(0.625, 0.16, 0.44, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 4.0, label: 'p3_is_sweep' }),
        mkMove(0.54, 0.16, 0.54, P_HV_A, P_HV_B, 36, 40, { heavy: true, lunge: 4.4, label: 'p3_is_heavy' }),
      ],
      tags: ['sweep', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: 5.2,
      phases: [3],
      weight: 1.14,
      recoveryMul: 0.92,
    },
  ];

  const allCounters = Object.values(HOMURA_COUNTERS);
  const combos: BossComboDef[] = [...p1Combos, ...p2Combos, ...p3Combos, ...allCounters];

  const phases: BossPhaseTuning[] = [
    {
      phase: 1,
      aggressionMul: 1.0,
      recoveryMul: 0.97,
      posturePressureMul: 1.0,
      defensiveFreqDelta: -0.02,
      normalBlockDelta: 0.02,
      perfectDeflectDelta: -0.02,
      defenseCdMul: 1.0,
      comboIds: p1Combos.map((c) => c.id),
    },
    {
      phase: 2,
      aggressionMul: 1.12,
      recoveryMul: 0.89,
      posturePressureMul: 1.14,
      defensiveFreqDelta: 0.0,
      normalBlockDelta: -0.04,
      perfectDeflectDelta: 0.04,
      defenseCdMul: 0.92,
      comboIds: p2Combos.map((c) => c.id),
    },
    {
      phase: 3,
      aggressionMul: 1.24,
      recoveryMul: 0.83,
      posturePressureMul: 1.26,
      defensiveFreqDelta: 0.02,
      normalBlockDelta: -0.08,
      perfectDeflectDelta: 0.08,
      defenseCdMul: 0.86,
      comboIds: p3Combos.map((c) => c.id),
    },
  ];

  return {
    combos,
    phases,
    counterComboIds: allCounters.map((c) => c.id),
  };
}

// ─── Counter Selection (3 per Phase, anti-repeat) ─────────────────────────────
export function getHomuraCounterComboId(phase: number, lastCounterId?: string): string {
  const clamped = phase >= 3 ? 3 : phase === 2 ? 2 : 1;
  const pool = HOMURA_COUNTER_IDS_BY_PHASE[clamped];
  for (const id of pool) {
    if (id !== lastCounterId) return id;
  }
  return pool[0];
}

// ─── Special Selection with Cooldowns, LOS & Anti-Repeat ──────────────────────
export function selectHomuraSpecial(
  phase: number,
  distance: number,
  hasLOS: boolean,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  rng: () => number = Math.random
): HomuraSpecialDef | null {
  if (!hasLOS) return null;
  const eligible = HOMURA_SPECIAL_IDS
    .map((id) => HOMURA_SPECIALS[id])
    .filter((sp) => {
      if (!sp.phases.includes(phase)) return false;
      if (sp.id === lastSpecialId) return false;
      if ((cooldowns[sp.id] || 0) > 0) return false;
      if (distance < sp.minRange || distance > sp.maxRange) return false;
      return true;
    });
  if (!eligible.length) return null;
  return eligible[Math.floor(rng() * eligible.length) % eligible.length];
}

// ─── Protocol §19.5: Double Prosthetic Tool Pursuit ───────────────────────────
export function getHomuraDoubleToolPursuit(phase: number, reach: number): BossComboDef {
  const { combos } = buildHomuraCombosAndPhases(reach);
  const targetId =
    phase >= 3
      ? 'homura_p3_molten_skewer'
      : phase === 2
        ? 'homura_p2_molten_torrent'
        : 'homura_p1_furnace_leap';
  return combos.find((c) => c.id === targetId) || combos[0];
}

// ─── Protocol §15.8: Rare 17% Opener Feint Delay (+0.25s, never P/repeat) ────
export function shouldHomuraDelayOpener(
  hasPerilous: boolean,
  lastHadFeint: boolean,
  rng: () => number = Math.random
): boolean {
  if (hasPerilous || lastHadFeint) return false;
  return rng() < HOMURA_FEINT_CHANCE;
}

// ─── Signature «حرارة النصل»: Blade Heat Meter -> 2s Cool-down Punish Window ──
export function stepHomuraBladeHeat(
  currentHeat: number,
  delta: number
): { heat: number; overheated: boolean } {
  const next = Math.max(0, currentHeat) + Math.max(0, delta);
  if (next >= HOMURA_BLADE_HEAT_MAX) {
    return { heat: 0, overheated: true };
  }
  return { heat: next, overheated: false };
}

// ─── Arena Bounds Clamp for Eruptions & Leaps (§12.10) ───────────────────────
export function clampHomuraArenaPoint(
  x: number,
  z: number,
  arena: [number, number, number, number] | undefined,
  margin = 1.6
): { x: number; z: number } {
  if (!arena) return { x, z };
  return {
    x: Math.max(arena[0] + margin, Math.min(arena[1] - margin, x)),
    z: Math.max(arena[2] + margin, Math.min(arena[3] - margin, z)),
  };
}
