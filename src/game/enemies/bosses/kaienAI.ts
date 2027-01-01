import type { MoveKey, Pose } from '../../combat/combat';
import type { BossComboDef, BossPhaseTuning } from './bossCombatAI';

export const KAIEN_ID = 'mboss_namikage';
export const KAIEN_PERIL_MIN_GAP = 0.7;
export const KAIEN_SMOKE_BLIND_DUR = 1.5;
export const KAIEN_OPENER_FEINT_DELAY = 0.25;
export const KAIEN_FEINT_MIN_COMBOS = 4;
export const KAIEN_SPECIAL_LINK_MIN_GAP = 0.5;
export const KAIEN_TIDE_CYCLE = 20.0;
export const KAIEN_TIDE_ACTIVE_DUR = 6.0;
export const KAIEN_TIDE_EXHAUST_DUR = 4.5;
export const KAIEN_TIDE_WAVE_RAD_MUL = 1.38;
export const KAIEN_TIDE_WAVE_SPD_MUL = 1.23;

// ─── Reusable 5-DOF Poses tuned for Heavy Tide Anchor ────────────────────────
const P_HORIZ_R_A: Pose = [-0.48, 1.3, 0.08, -2.18, 0.12];
const P_HORIZ_R_B: Pose = [0.36, 1.18, 0.58, 1.62, -0.08];
const P_HORIZ_L_A: Pose = [0.42, 1.32, 0.18, 2.1, 0.1];
const P_HORIZ_L_B: Pose = [-0.44, 1.18, 0.56, -1.72, -0.1];
const P_HEAVY_HI: Pose = [-0.14, 2.28, -0.2, -0.15, 2.68];
const P_HEAVY_LO: Pose = [0.1, 0.74, 0.74, 0.12, -0.68];
const P_SLAM_HI: Pose = [-0.24, 2.38, -0.22, -0.2, 2.82];
const P_SLAM_LO: Pose = [0.12, 0.58, 0.84, 0.14, -0.82];
const P_SWEEP_A: Pose = [-0.56, 0.72, 0.14, -2.25, -0.12];
const P_SWEEP_B: Pose = [0.38, 0.64, 0.56, 1.72, -0.22];
const P_THRUST_COIL: Pose = [-0.3, 1.16, -0.38, -0.06, 0.02];
const P_THRUST_OUT: Pose = [-0.04, 1.18, 0.96, 0.02, 0.0];
const P_PULL_WIND: Pose = [-0.42, 1.0, -0.32, -1.8, -0.08];
const P_PULL_YANK: Pose = [0.32, 0.88, 0.88, 1.4, -0.18];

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
export const KAIEN_SPECIAL_IDS = [
  'sp_anchor_wave',
  'sp_fleet_cannon',
  'sp_anchor_pull',
] as const;
export type KaienSpecialId = (typeof KAIEN_SPECIAL_IDS)[number];

export interface KaienSpecialDef {
  id: KaienSpecialId;
  name: string;
  phases: number[];
  cooldown: number;
  minRange: number;
  maxRange: number;
  requiresLOS: boolean;
  recoveryMul: number;
  moves: MoveKey[];
}

export const KAIEN_SPECIALS: Record<KaienSpecialId, KaienSpecialDef> = {
  sp_anchor_wave: {
    id: 'sp_anchor_wave',
    name: 'موجة المرساة',
    phases: [1, 2],
    cooldown: 8.6,
    minRange: 0,
    maxRange: 7.2,
    requiresLOS: true,
    recoveryMul: 1.48,
    moves: [
      mkMove(0.84, 0.2, 0.58, P_SLAM_HI, P_SLAM_LO, 44, 0, {
        heavy: true,
        peril: 1,
        groundWave: 'circular',
        isKaienSpecial: true,
        label: 'sp_anchor_wave_slam',
      }),
    ],
  },
  sp_fleet_cannon: {
    id: 'sp_fleet_cannon',
    name: 'قذيفة الأسطول',
    phases: [1, 2],
    cooldown: 6.4,
    minRange: 5.0,
    maxRange: 23.0,
    requiresLOS: true,
    recoveryMul: 1.25,
    moves: [
      // Engine triggers aimKind = 'cannon' (1.05s reload telegraph, arcing shot in Phase 2)
      mkMove(1.05, 0.16, 0.56, P_THRUST_COIL, P_THRUST_OUT, 26, 28, {
        heavy: true,
        isKaienSpecial: true,
        label: 'sp_fleet_cannon',
      }),
    ],
  },
  sp_anchor_pull: {
    id: 'sp_anchor_pull',
    name: 'سحب المرساة',
    phases: [2],
    cooldown: 9.2,
    minRange: 2.2,
    maxRange: 8.8,
    requiresLOS: true,
    recoveryMul: 1.52,
    moves: [
      // Throws chained anchor & yanks back — jumpable sweep peril that pulls hit players closer
      mkMove(0.74, 0.19, 0.58, P_PULL_WIND, P_PULL_YANK, 32, 0, {
        heavy: true,
        peril: 2,
        lunge: 3.4,
        anchorPull: true,
        isKaienSpecial: true,
        label: 'sp_anchor_pull',
      }),
    ],
  },
};

// ─── 6 Phase-Matched Counters (3 per Phase, unique IDs) ──────────────────────
export const KAIEN_COUNTERS: Record<
  | 'p1_anchor_rev' | 'p1_reef_sweep' | 'p1_dock_punish'
  | 'p2_tide_rev' | 'p2_coral_thrust' | 'p2_abyss_slam',
  BossComboDef
> = {
  p1_anchor_rev: {
    id: 'kaien_ctr_p1_anchor_rev',
    name: 'ارتداد المرساة',
    moves: [
      mkMove(0.46, 0.15, 0.48, P_HORIZ_L_A, P_HORIZ_L_B, 26, 26, {
        lunge: 2.8,
        label: 'ctr_p1_anchor_rev',
      }),
    ],
    tags: ['counter', 'horizontal', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.5,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.06,
  },
  p1_reef_sweep: {
    id: 'kaien_ctr_p1_reef_sweep',
    name: 'كسحة الشعاب',
    moves: [
      mkMove(0.68, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, {
        peril: 2,
        lunge: 3.0,
        label: 'ctr_p1_reef_sweep',
      }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.8,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.08,
  },
  p1_dock_punish: {
    id: 'kaien_ctr_p1_dock_punish',
    name: 'عقاب الرصيف',
    moves: [
      mkMove(0.58, 0.17, 0.56, P_HEAVY_HI, P_HEAVY_LO, 34, 40, {
        heavy: true,
        lunge: 3.2,
        label: 'ctr_p1_dock_punish',
      }),
    ],
    tags: ['counter', 'vertical', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.0,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.12,
  },
  p2_tide_rev: {
    id: 'kaien_ctr_p2_tide_rev',
    name: 'ارتداد المدّ',
    moves: [
      mkMove(0.42, 0.15, 0.46, P_HORIZ_R_A, P_HORIZ_R_B, 28, 26, {
        lunge: 3.4,
        label: 'ctr_p2_tide_rev',
      }),
    ],
    tags: ['counter', 'horizontal', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.8,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.04,
  },
  p2_coral_thrust: {
    id: 'kaien_ctr_p2_coral_thrust',
    name: 'طعنة المرجان',
    moves: [
      mkMove(0.68, 0.17, 0.58, P_THRUST_COIL, P_THRUST_OUT, 34, 0, {
        peril: 3,
        lunge: 6.4,
        label: 'ctr_p2_coral_thrust',
      }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 1.2,
    maxRange: 7.4,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.08,
  },
  p2_abyss_slam: {
    id: 'kaien_ctr_p2_abyss_slam',
    name: 'سحق الهاوية',
    moves: [
      mkMove(0.78, 0.19, 0.58, P_SLAM_HI, P_SLAM_LO, 46, 0, {
        heavy: true,
        peril: 1,
        groundWave: 'circular',
        lunge: 3.4,
        label: 'ctr_p2_abyss_slam',
      }),
    ],
    tags: ['counter', 'slam', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.4,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.14,
  },
};

export const KAIEN_COUNTER_IDS_BY_PHASE: Record<number, readonly string[]> = {
  1: [
    KAIEN_COUNTERS.p1_anchor_rev.id,
    KAIEN_COUNTERS.p1_reef_sweep.id,
    KAIEN_COUNTERS.p1_dock_punish.id,
  ],
  2: [
    KAIEN_COUNTERS.p2_tide_rev.id,
    KAIEN_COUNTERS.p2_coral_thrust.id,
    KAIEN_COUNTERS.p2_abyss_slam.id,
  ],
};

// ─── 10 Approved Combos (EXACTLY 5 per Phase matching protocol table!) ───────
export function buildKaienCombosAndPhases(reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  // ── PHASE 1: Iron Tide Anchor & Fleet Cannon (5 Combos) ────────────────────
  const p1Combos: BossComboDef[] = [
    {
      id: 'kaien_p1_drag_nets',
      name: 'جرّ الشباك',
      // light 0.674 -> heavy 0.696 (0-4.7m, 3 branches)
      moves: [
        mkMove(0.674, 0.15, 0.36, P_HORIZ_R_A, P_HORIZ_R_B, 25, 20, { lunge: 2.8, label: 'p1_dn_1' }),
        mkMove(0.696, 0.17, 0.54, P_HEAVY_HI, P_HEAVY_LO, 34, 40, { heavy: true, lunge: 2.8, label: 'p1_dn_2' }),
      ],
      tags: ['opener', 'horizontal', 'heavy', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.95, 4.7),
      phases: [1],
      weight: 1.32,
      recoveryMul: 1.07,
      branches: [
        {
          id: 'kaien_dn_def_delay',
          afterStep: 0,
          onOutcome: 'deflected',
          chance: 0.42,
          delayMul: 1.2,
          nextMoves: [mkMove(0.696, 0.17, 0.54, P_HEAVY_HI, P_HEAVY_LO, 34, 40, { heavy: true, lunge: 2.8, label: 'p1_dn_br_def' })],
        },
        {
          id: 'kaien_dn_blk_sweep',
          afterStep: 0,
          onOutcome: 'blocked',
          chance: 0.34,
          nextMoves: [mkMove(0.761, 0.17, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 2.6, label: 'p1_dn_br_blk' })],
        },
        {
          id: 'kaien_dn_whiff_stop',
          afterStep: 0,
          onOutcome: 'whiff',
          chance: 0.38,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 1.06,
        },
      ],
    },
    {
      id: 'kaien_p1_twin_waves',
      name: 'موجتان متعاكستان',
      // light 0.565 -> light 0.391 (0-4.2m, 2 branches)
      moves: [
        mkMove(0.565, 0.14, 0.34, P_HORIZ_R_A, P_HORIZ_R_B, 24, 20, { lunge: 2.6, label: 'p1_tw_1' }),
        mkMove(0.391, 0.14, 0.44, P_HORIZ_L_A, P_HORIZ_L_B, 23, 20, { lunge: 2.4, label: 'p1_tw_2' }),
      ],
      tags: ['opener', 'horizontal', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.45, 4.2),
      phases: [1],
      weight: 1.24,
      recoveryMul: 1.02,
      branches: [
        {
          id: 'kaien_tw_blk_stop',
          afterStep: 0,
          onOutcome: 'blocked',
          chance: 0.32,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 1.0,
        },
        {
          id: 'kaien_tw_air_heavy',
          afterStep: 0,
          onOutcome: 'any',
          requiresAirborne: true,
          chance: 0.55,
          nextMoves: [mkMove(0.58, 0.16, 0.52, P_HEAVY_HI, P_HEAVY_LO, 32, 40, { heavy: true, lunge: 2.6, label: 'p1_tw_br_air' })],
        },
      ],
    },
    {
      id: 'kaien_p1_ship_breach',
      name: 'اقتحام السفينة',
      // heavy 0.674 -> sweep 0.761 (1.3-6.8m, 1 branch)
      moves: [
        mkMove(0.674, 0.16, 0.48, P_HEAVY_HI, P_HEAVY_LO, 35, 40, { heavy: true, lunge: 6.2, label: 'p1_sb_1' }),
        mkMove(0.761, 0.17, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.0, label: 'p1_sb_sweep' }),
      ],
      tags: ['heavy', 'sweep', 'gap_close', 'multi_hit'],
      minRange: 1.3,
      maxRange: 6.8,
      phases: [1],
      weight: 1.12,
      recoveryMul: 1.1,
      branches: [
        {
          id: 'kaien_sb_whiff_stop',
          afterStep: 0,
          onOutcome: 'whiff',
          chance: 0.42,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 1.08,
        },
      ],
    },
    {
      id: 'kaien_p1_reef_whirlpool',
      name: 'دوّامة الشعاب',
      // sweep 0.826 -> heavy 0.739 (0-4.5m, 0 branches)
      moves: [
        mkMove(0.826, 0.17, 0.44, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 2.8, label: 'p1_rw_sweep' }),
        mkMove(0.739, 0.18, 0.56, P_HEAVY_HI, P_HEAVY_LO, 36, 40, { heavy: true, lunge: 2.8, label: 'p1_rw_heavy' }),
      ],
      tags: ['sweep', 'heavy', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.75, 4.5),
      phases: [1],
      weight: 1.08,
      recoveryMul: 1.1,
    },
    {
      id: 'kaien_p1_delayed_tide',
      name: 'المدّ المتأخر',
      // heavy 0.918 -> slam 0.848 (0-4.3m, 0 branches)
      moves: [
        mkMove(0.918, 0.18, 0.48, P_HEAVY_HI, P_HEAVY_LO, 36, 40, { heavy: true, lunge: 2.6, label: 'p1_dt_heavy' }),
        mkMove(0.848, 0.19, 0.58, P_SLAM_HI, P_SLAM_LO, 44, 0, { heavy: true, peril: 1, groundWave: 'circular', lunge: 3.0, label: 'p1_dt_slam' }),
      ],
      tags: ['heavy', 'delayed', 'slam', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.55, 4.3),
      phases: [1],
      weight: 1.02,
      recoveryMul: 1.15,
    },
  ];

  // ── PHASE 2: Tidal Rage & Reef Poison (5 Combos) ───────────────────────────
  const p2Combos: BossComboDef[] = [
    {
      id: 'kaien_p2_fleet_rage',
      name: 'هيجان الأسطول',
      // light 0.565 -> light 0.391 -> slam 0.804 (0-5.2m, 3 branches)
      moves: [
        mkMove(0.565, 0.14, 0.34, P_HORIZ_R_A, P_HORIZ_R_B, 26, 20, { lunge: 3.0, label: 'p2_fr_1' }),
        mkMove(0.391, 0.14, 0.34, P_HORIZ_L_A, P_HORIZ_L_B, 25, 20, { lunge: 2.6, label: 'p2_fr_2' }),
        mkMove(0.804, 0.19, 0.58, P_SLAM_HI, P_SLAM_LO, 45, 0, { heavy: true, peril: 1, groundWave: 'circular', lunge: 3.4, label: 'p2_fr_slam' }),
      ],
      tags: ['opener', 'horizontal', 'slam', 'multi_hit'],
      minRange: 0,
      maxRange: 5.2,
      phases: [2],
      weight: 1.34,
      recoveryMul: 1.08,
      branches: [
        {
          id: 'kaien_fr_def_delay',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.38,
          delayMul: 1.18,
          nextMoves: [mkMove(0.804, 0.19, 0.58, P_SLAM_HI, P_SLAM_LO, 45, 0, { heavy: true, peril: 1, groundWave: 'circular', lunge: 3.4, label: 'p2_fr_br_def' })],
        },
        {
          id: 'kaien_fr_blk_thrust',
          afterStep: 1,
          onOutcome: 'blocked',
          chance: 0.34,
          nextMoves: [mkMove(0.717, 0.16, 0.56, P_THRUST_COIL, P_THRUST_OUT, 34, 0, { peril: 3, lunge: 5.8, label: 'p2_fr_br_blk' })],
        },
        {
          id: 'kaien_fr_whiff_stop',
          afterStep: 0,
          onOutcome: 'whiff',
          chance: 0.36,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 1.06,
        },
      ],
    },
    {
      id: 'kaien_p2_sea_cyclone',
      name: 'إعصار البحر',
      // light 0.435 -> light 0.326 -> slam 0.783 (0-5.0m, 0 branches)
      moves: [
        mkMove(0.435, 0.14, 0.34, P_HORIZ_L_A, P_HORIZ_L_B, 26, 20, { lunge: 3.0, label: 'p2_sc_1' }),
        mkMove(0.326, 0.13, 0.34, P_HORIZ_R_A, P_HORIZ_R_B, 24, 20, { lunge: 2.8, label: 'p2_sc_2' }),
        mkMove(0.783, 0.19, 0.58, P_SLAM_HI, P_SLAM_LO, 47, 0, { heavy: true, peril: 1, groundWave: 'circular', lunge: 3.6, label: 'p2_sc_slam' }),
      ],
      tags: ['horizontal', 'slam', 'flurry', 'multi_hit'],
      minRange: 0,
      maxRange: 5.0,
      phases: [2],
      weight: 1.2,
      recoveryMul: 1.08,
    },
    {
      id: 'kaien_p2_corsair_pursuit',
      name: 'مطاردة القرصان',
      // heavy 0.543 -> light 0.37 -> thrust 0.717 (1.4-7.2m, 0 branches)
      moves: [
        mkMove(0.543, 0.16, 0.48, P_HEAVY_HI, P_HEAVY_LO, 32, 40, { heavy: true, lunge: 6.4, label: 'p2_cp_heavy' }),
        mkMove(0.37, 0.14, 0.36, P_HORIZ_R_A, P_HORIZ_R_B, 26, 20, { lunge: 3.2, label: 'p2_cp_light' }),
        mkMove(0.717, 0.16, 0.58, P_THRUST_COIL, P_THRUST_OUT, 34, 0, { peril: 3, lunge: 6.8, label: 'p2_cp_thrust' }),
      ],
      tags: ['heavy', 'thrust', 'gap_close', 'multi_hit'],
      minRange: 1.4,
      maxRange: 7.2,
      phases: [2],
      weight: 1.16,
      recoveryMul: 1.1,
    },
    {
      id: 'kaien_p2_anchor_crane',
      name: 'رافعة المرساة',
      // light 0.391 -> light 0.37 -> sweep 0.652 (0-5.2m, 0 branches)
      moves: [
        mkMove(0.391, 0.14, 0.34, P_HORIZ_R_A, P_HORIZ_R_B, 26, 20, { lunge: 3.0, label: 'p2_ac_1' }),
        mkMove(0.37, 0.14, 0.36, P_HORIZ_L_A, P_HORIZ_L_B, 28, 20, { lunge: 2.8, label: 'p2_ac_2' }),
        mkMove(0.652, 0.17, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.4, label: 'p2_ac_sweep' }),
      ],
      tags: ['horizontal', 'sweep', 'multi_hit'],
      minRange: 0,
      maxRange: 5.2,
      phases: [2],
      weight: 1.18,
      recoveryMul: 1.06,
    },
    {
      id: 'kaien_p2_seabed_crash',
      name: 'ارتطام القاع',
      // slam 0.826 (0.8-6.3m, 0 branches)
      moves: [
        mkMove(0.826, 0.19, 0.58, P_SLAM_HI, P_SLAM_LO, 46, 0, { heavy: true, peril: 1, groundWave: 'circular', lunge: 5.6, label: 'p2_sbc_slam' }),
      ],
      tags: ['slam', 'gap_close', 'solo'],
      minRange: 0.8,
      maxRange: 6.3,
      phases: [2],
      weight: 1.0,
      recoveryMul: 1.14,
    },
  ];

  const allCounters = Object.values(KAIEN_COUNTERS);
  const combos: BossComboDef[] = [...p1Combos, ...p2Combos, ...allCounters];

  const phases: BossPhaseTuning[] = [
    {
      phase: 1,
      aggressionMul: 0.94,
      recoveryMul: 1.07,
      posturePressureMul: 1.0,
      defensiveFreqDelta: -0.04,
      normalBlockDelta: 0.04,
      perfectDeflectDelta: -0.03,
      defenseCdMul: 1.0,
      comboIds: p1Combos.map((c) => c.id),
    },
    {
      phase: 2,
      aggressionMul: 1.12,
      recoveryMul: 0.95,
      posturePressureMul: 1.12,
      defensiveFreqDelta: -0.02,
      normalBlockDelta: -0.04,
      perfectDeflectDelta: 0.05,
      defenseCdMul: 0.92,
      comboIds: p2Combos.map((c) => c.id),
    },
  ];

  return {
    combos,
    phases,
    counterComboIds: allCounters.map((c) => c.id),
  };
}

// ─── Counter Selection (3 per Phase, anti-repeat) ─────────────────────────────
export function getKaienCounterComboId(phase: number, lastCounterId?: string): string {
  const pool = KAIEN_COUNTER_IDS_BY_PHASE[phase >= 2 ? 2 : 1];
  for (const id of pool) {
    if (id !== lastCounterId) return id;
  }
  return pool[0];
}

// ─── Special Selection with Cooldowns, LOS & Anti-Repeat ─────────────────────
export function selectKaienSpecial(
  phase: number,
  distance: number,
  hasLOS: boolean,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  rng: () => number = Math.random
): KaienSpecialDef | null {
  if (!hasLOS) return null;
  const eligible = KAIEN_SPECIAL_IDS
    .map((id) => KAIEN_SPECIALS[id])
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

// ─── Protocol §19.5: Double Prosthetic Tool Pursuit ──────────────────────────
export function getKaienDoubleToolPursuit(phase: number, reach: number): BossComboDef {
  const { combos } = buildKaienCombosAndPhases(reach);
  const targetId = phase >= 2 ? 'kaien_p2_corsair_pursuit' : 'kaien_p1_ship_breach';
  return combos.find((c) => c.id === targetId) || combos[0];
}

// ─── Protocol §15.8 & Appendix: Opener Feint Delay (max 1 per 4 combos) ──────
export function shouldKaienDelayOpener(
  hasPerilous: boolean,
  combosSinceFeint: number,
  rng: () => number = Math.random
): boolean {
  if (hasPerilous || combosSinceFeint < KAIEN_FEINT_MIN_COMBOS) return false;
  return rng() < 0.22;
}

// ─── Signature «المدّ والجزر» Tide Cycle State ────────────────────────────────
export interface KaienTideTick {
  tideTimer: number;
  tideActiveT: number;
  tideExhaustT: number;
  enteredHighTide: boolean;
  enteredExhaust: boolean;
}

export function stepKaienTideCycle(
  tideTimer: number,
  tideActiveT: number,
  tideExhaustT: number,
  dt: number
): KaienTideTick {
  let nextTimer = tideTimer;
  let nextActive = Math.max(0, tideActiveT - dt);
  let nextExhaust = Math.max(0, tideExhaustT - dt);
  let enteredHighTide = false;
  let enteredExhaust = false;

  if (tideActiveT > 0 && nextActive <= 0) {
    nextExhaust = KAIEN_TIDE_EXHAUST_DUR;
    enteredExhaust = true;
  }

  if (nextActive <= 0 && nextExhaust <= 0) {
    nextTimer += dt;
    if (nextTimer >= KAIEN_TIDE_CYCLE) {
      nextTimer = 0;
      nextActive = KAIEN_TIDE_ACTIVE_DUR;
      enteredHighTide = true;
    }
  }

  return {
    tideTimer: nextTimer,
    tideActiveT: nextActive,
    tideExhaustT: nextExhaust,
    enteredHighTide,
    enteredExhaust,
  };
}
