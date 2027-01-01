import type { MoveKey, Pose } from '../../combat/combat';
import type { BossComboDef, BossDecisionContext, BossPhaseTuning } from './bossCombatAI';

export const TAKESHI_ID = 'mboss_aokiba';
export const TAKESHI_PHASE_TRANSITION_DUR = 2.25;
export const TAKESHI_PERIL_MIN_GAP = 0.7;
export const TAKESHI_PHASE2_MIKIRI_PO_BONUS = 15;
export const TAKESHI_OPENER_FEINT_DELAY = 0.25;
export const TAKESHI_SMOKE_BLIND_DUR = 1.5;

// ─── Reusable 5-DOF Poses tuned for Iaido Katana & Dual Blades ──────────────
const P_IAIDO_READY: Pose = [-0.22, 1.02, 0.2, -1.95, 0.08];
const P_HORIZ_R_END: Pose = [0.22, 1.18, 0.56, 1.55, -0.08];
const P_HORIZ_L_START: Pose = [0.28, 1.24, 0.34, 1.9, 0.1];
const P_HORIZ_L_END: Pose = [-0.34, 1.14, 0.54, -1.65, -0.1];
const P_DIAG_HI: Pose = [-0.38, 1.95, 0.08, -1.55, 1.55];
const P_DIAG_LO: Pose = [0.34, 0.92, 0.62, 1.48, -0.45];
const P_DIAG_REV_HI: Pose = [-0.36, 1.88, 0.58, -1.42, 1.22];
const P_VERT_HI: Pose = [0.02, 2.12, -0.1, 0.05, 2.52];
const P_VERT_LO: Pose = [0.02, 0.88, 0.72, 0.05, -0.52];
const P_SPIN_A: Pose = [0.32, 1.22, 0.34, 2.55, 0.05];
const P_SPIN_B: Pose = [-0.32, 1.2, 0.42, -2.95, 0.02];
const P_THRUST_COIL: Pose = [-0.24, 1.1, -0.32, -0.15, 0.08];
const P_THRUST_OUT: Pose = [-0.04, 1.16, 0.96, 0.02, 0.05];
const P_SWEEP_A: Pose = [-0.3, 0.66, 0.25, -2.35, -0.18];
const P_SWEEP_B: Pose = [0.28, 0.64, 0.44, 2.45, -0.16];
const P_DUAL_CROSS_A: Pose = [-0.28, 1.62, 0.14, -1.82, 0.85];
const P_DUAL_CROSS_B: Pose = [0.24, 1.04, 0.74, 1.38, -0.28];
const P_DUAL_RAISE: Pose = [-0.12, 2.18, -0.06, -0.55, 2.45];
const P_DUAL_SLAM_LO: Pose = [0.08, 0.74, 0.82, 0.22, -0.68];
const P_RISING_A: Pose = [0.3, 0.78, 0.38, 1.2, -0.58];
const P_RISING_B: Pose = [-0.18, 1.98, 0.48, -0.45, 1.72];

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

// ─── Special Attack IDs & Independent Cooldowns (Phase 2 + shared Wind Blade) ─
export const TAKESHI_SPECIAL_IDS = [
  'sp_crimson_wind_blade',
  'sp_twin_cyclone',
  'sp_falling_tempest',
  'sp_crimson_cross',
] as const;
export type TakeshiSpecialId = (typeof TAKESHI_SPECIAL_IDS)[number];

export interface TakeshiSpecialDef {
  id: TakeshiSpecialId;
  name: string;
  phases: number[];
  cooldown: number;
  minRange: number;
  maxRange: number;
  requiresLOS: boolean;
  recoveryMul: number;
  moves: MoveKey[];
}

export const TAKESHI_SPECIALS: Record<TakeshiSpecialId, TakeshiSpecialDef> = {
  sp_crimson_wind_blade: {
    id: 'sp_crimson_wind_blade',
    name: 'شفرة الرياح القرمزية',
    phases: [1, 2],
    cooldown: 5.8,
    minRange: 3.4,
    maxRange: 14.5,
    requiresLOS: true,
    recoveryMul: 1.18,
    moves: [
      mkMove(0.56, 0.16, 0.62, P_DIAG_HI, P_HORIZ_R_END, 19, 18, {
        m: 0,
        windBlade: true,
        windBladeAxis: 'horiz',
        isTakeshiSpecial: true,
        label: 'wind_blade_release',
      }),
    ],
  },
  sp_twin_cyclone: {
    id: 'sp_twin_cyclone',
    name: 'الإعصار المزدوج',
    phases: [2],
    cooldown: 6.6,
    minRange: 0,
    maxRange: 6.2,
    requiresLOS: true,
    recoveryMul: 1.24,
    moves: [
      mkMove(0.48, 0.2, 0.26, P_SPIN_A, P_SPIN_B, 17, 17, {
        m: 2,
        lunge: 3.2,
        isTakeshiSpecial: true,
        label: 'cyclone_spin_1',
      }),
      mkMove(0.28, 0.22, 0.64, P_SPIN_B, P_SPIN_A, 20, 20, {
        m: 2,
        windWave: 'short',
        isTakeshiSpecial: true,
        label: 'cyclone_wind_wave',
      }),
    ],
  },
  sp_falling_tempest: {
    id: 'sp_falling_tempest',
    name: 'العاصفة الهابطة',
    phases: [2],
    cooldown: 7.4,
    minRange: 1.8,
    maxRange: 7.8,
    requiresLOS: true,
    recoveryMul: 1.38,
    // Composite sequence (NOT a standalone aerial attack): short hop -> dual slam -> short ground wave -> clear recovery
    moves: [
      mkMove(0.52, 0.18, 0.22, P_DUAL_RAISE, P_DUAL_SLAM_LO, 23, 24, {
        m: 2,
        heavy: true,
        hopUp: 5.4,
        lunge: 6.8,
        windWave: 'ground',
        isTakeshiSpecial: true,
        label: 'falling_tempest_slam',
      }),
      mkMove(0.26, 0.14, 0.72, P_DIAG_HI, P_DUAL_CROSS_B, 18, 18, {
        m: 2,
        lunge: 2.2,
        isTakeshiSpecial: true,
        label: 'falling_tempest_follow',
      }),
    ],
  },
  sp_crimson_cross: {
    id: 'sp_crimson_cross',
    name: 'التقاطع القرمزي',
    phases: [2],
    cooldown: 6.2,
    minRange: 1.6,
    maxRange: 6.8,
    requiresLOS: true,
    recoveryMul: 1.18,
    moves: [
      mkMove(0.42, 0.13, 0.2, P_DIAG_HI, P_DIAG_LO, 16, 15, {
        m: 0,
        lunge: 6.4,
        isTakeshiSpecial: true,
        label: 'crimson_cross_1',
      }),
      mkMove(0.24, 0.13, 0.2, P_HORIZ_L_START, P_HORIZ_L_END, 16, 15, {
        m: 1,
        lunge: 3.4,
        isTakeshiSpecial: true,
        label: 'crimson_cross_2',
      }),
      mkMove(0.32, 0.16, 0.6, P_DUAL_CROSS_A, P_DUAL_CROSS_B, 25, 25, {
        m: 2,
        heavy: true,
        lunge: 3.6,
        isTakeshiSpecial: true,
        label: 'crimson_cross_twin',
      }),
    ],
  },
};

export const TAKESHI_CRIMSON_TEMPEST_COOLDOWN = 8.0;

// ─── Counter Attacks (Phase-Matched & Readable) ─────────────────────────────
export const TAKESHI_COUNTERS: Record<'phase1' | 'phase2', BossComboDef> = {
  phase1: {
    id: 'takeshi_ctr_iaido_punish',
    name: 'عقوبة الإيايدو',
    moves: [
      mkMove(0.3, 0.12, 0.48, P_IAIDO_READY, P_HORIZ_R_END, 20, 20, {
        m: 0,
        lunge: 4.8,
        sheathDraw: true,
        label: 'iaido_punishment',
      }),
    ],
    tags: ['counter', 'solo', 'punish', 'horizontal'],
    minRange: 0,
    maxRange: 3.4,
    phases: [1],
    weight: 1.0,
    recoveryMul: 0.96,
  },
  phase2: {
    id: 'takeshi_ctr_twin_reversal',
    name: 'انعكاس النصلين',
    moves: [
      // Off-hand guard beat -> readable riposte with main blade
      mkMove(0.24, 0.12, 0.16, P_HORIZ_L_START, P_HORIZ_L_END, 15, 16, { m: 1, lunge: 2.6, label: 'twin_reversal_deflect' }),
      mkMove(0.28, 0.14, 0.5, P_DIAG_HI, P_HORIZ_R_END, 22, 22, { m: 0, lunge: 4.2, label: 'twin_reversal_riposte' }),
    ],
    tags: ['counter', 'punish', 'diagonal', 'multi_hit'],
    minRange: 0,
    maxRange: 3.6,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.0,
  },
};

// ─── Perilous Attacks (ONLY Thrust & Sweep — ZERO Lightning, ZERO Grab) ─────
export const TAKESHI_PERILOUS = {
  phase1Thrust: {
    id: 'takeshi_p1_peril_thrust',
    name: 'طعنة الإيايدو الخطيرة',
    moves: [
      mkMove(0.7, 0.18, 0.72, P_THRUST_COIL, P_THRUST_OUT, 28, 28, {
        m: 0,
        peril: 3,
        lunge: 8.4,
        label: 'p1_peril_thrust',
      }),
    ],
  },
  phase1Sweep: {
    id: 'takeshi_p1_peril_sweep',
    name: 'الضربة الكاسحة — إيايدو',
    moves: [
      mkMove(0.66, 0.22, 0.68, P_SWEEP_A, P_SWEEP_B, 25, 24, {
        m: 0,
        peril: 2,
        lunge: 2.0,
        label: 'p1_peril_sweep',
      }),
    ],
  },
  phase2Thrust: {
    id: 'takeshi_p2_peril_thrust',
    name: 'الطعنة المزدوجة الخطيرة',
    // Two distinct consecutive thrusts — NOT merged into a single Hit Event
    moves: [
      mkMove(0.62, 0.16, 0.26, P_THRUST_COIL, P_THRUST_OUT, 22, 22, {
        m: 0,
        peril: 3,
        lunge: 6.6,
        label: 'p2_peril_thrust_1',
      }),
      mkMove(0.42, 0.16, 0.72, P_THRUST_COIL, P_THRUST_OUT, 26, 26, {
        m: 1,
        peril: 3,
        secondThrust: true,
        lunge: 7.4,
        label: 'p2_peril_thrust_2',
      }),
    ],
  },
  phase2Sweep: {
    id: 'takeshi_p2_peril_sweep',
    name: 'الضربة الكاسحة — نصلان',
    moves: [
      mkMove(0.6, 0.22, 0.68, P_SWEEP_A, P_SWEEP_B, 27, 26, {
        m: 2,
        peril: 2,
        lunge: 2.2,
        label: 'p2_peril_sweep',
      }),
    ],
  },
} as const;

// ─── Approved 6 Combos per Phase ─────────────────────────────────────────────
export function buildTakeshiCombosAndPhases(reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  // ── PHASE 1: Iaido Katana ONLY (6 distinct combos, zero dual blades m:1|2) ─
  const p1Combos: BossComboDef[] = [
    {
      id: 'takeshi_p1_silent_draw',
      name: 'السحب الصامت',
      // Fast draw -> 1 horizontal slash -> ready stance (does NOT auto-chain!)
      moves: [
        mkMove(0.46, 0.13, 0.56, P_IAIDO_READY, P_HORIZ_R_END, 18, 16, {
          m: 0,
          lunge: 4.8,
          sheathDraw: true,
          label: 'silent_draw_slash',
        }),
      ],
      tags: ['opener', 'solo', 'horizontal', 'punish'],
      minRange: 0,
      maxRange: reach + 1.8,
      phases: [1],
      weight: 1.38, // High priority
      recoveryMul: 0.86, // Short combo -> shorter recovery
    },
    {
      id: 'takeshi_p1_crescent_cross',
      name: 'تقاطع الهلال',
      // Diagonal high-to-low -> reverse low-to-high -> half-step back
      moves: [
        mkMove(0.44, 0.13, 0.2, P_DIAG_HI, P_DIAG_LO, 16, 15, { m: 0, lunge: 3.6, label: 'crescent_cross_1' }),
        mkMove(0.28, 0.14, 0.56, P_DIAG_LO, P_DIAG_REV_HI, 17, 16, { m: 0, stepBack: 1.5, label: 'crescent_cross_2' }),
      ],
      tags: ['opener', 'diagonal', 'multi_hit', 'anti_air'],
      minRange: 0,
      maxRange: reach + 1.5,
      phases: [1],
      weight: 1.34, // High priority
      recoveryMul: 0.94,
    },
    {
      id: 'takeshi_p1_wind_piercer',
      name: 'ثاقب الرياح',
      // Short forward dash + katana thrust -> side-step flank -> horizontal slash
      moves: [
        mkMove(0.48, 0.15, 0.22, P_THRUST_COIL, P_THRUST_OUT, 18, 17, { m: 0, lunge: 6.2, label: 'wind_piercer_thrust' }),
        mkMove(0.32, 0.14, 0.58, P_HORIZ_L_START, P_HORIZ_L_END, 18, 17, {
          m: 0,
          sideStep: 1,
          lunge: 2.2,
          label: 'wind_piercer_flank_slash',
        }),
      ],
      tags: ['gap_close', 'horizontal', 'multi_hit'],
      minRange: 1.1,
      maxRange: reach + 3.6,
      phases: [1],
      weight: 1.06, // Medium priority
      recoveryMul: 1.02,
      branches: [
        {
          id: 'tp1_wp_blk_thrust',
          afterStep: 0,
          onOutcome: 'blocked',
          distance: 'close',
          chance: 0.35,
          nextMoves: TAKESHI_PERILOUS.phase1Thrust.moves.slice(),
          endRecoveryMul: 1.18,
        },
      ],
    },
    {
      id: 'takeshi_p1_four_petals',
      name: 'البتلات الأربع',
      // Right horizontal -> reverse horizontal -> short deceptive pause (limited feint) -> strong vertical slash
      moves: [
        mkMove(0.42, 0.12, 0.18, P_IAIDO_READY, P_HORIZ_R_END, 15, 14, { m: 0, lunge: 3.4, label: 'four_petals_1' }),
        mkMove(0.26, 0.12, 0.2, P_HORIZ_L_START, P_HORIZ_L_END, 15, 14, { m: 0, label: 'four_petals_2' }),
        mkMove(0.56, 0.17, 0.66, P_VERT_HI, P_VERT_LO, 24, 24, {
          m: 0,
          heavy: true,
          feintPause: 0.22,
          lunge: 3.2,
          label: 'four_petals_finisher',
        }),
      ],
      tags: ['delayed', 'horizontal', 'vertical', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.8,
      phases: [1],
      weight: 1.02, // Medium priority
      recoveryMul: 1.12,
      branches: [
        {
          id: 'tp1_fp_def_pause',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.42,
          nextMoves: [
            mkMove(0.62, 0.17, 0.68, P_VERT_HI, P_VERT_LO, 24, 24, {
              m: 0,
              heavy: true,
              feintPause: 0.26,
              label: 'four_petals_feint_fin',
            }),
          ],
          endRecoveryMul: 1.16,
        },
      ],
    },
    {
      id: 'takeshi_p1_crimson_wind_blade',
      name: 'شفرة الرياح القرمزية',
      // Katana slash -> short retreat step + non-homing wind blade -> CONDITIONAL dash + thrust if player is close
      moves: [
        mkMove(0.46, 0.14, 0.2, P_DIAG_HI, P_DIAG_LO, 16, 15, { m: 0, lunge: 2.8, label: 'cwb_slash' }),
        mkMove(0.48, 0.16, 0.66, P_IAIDO_READY, P_HORIZ_R_END, 18, 18, {
          m: 0,
          stepBack: 1.8,
          windBlade: true,
          windBladeAxis: 'horiz',
          label: 'cwb_release',
        }),
      ],
      tags: ['gap_close', 'horizontal', 'multi_hit'],
      minRange: 0.6,
      maxRange: reach + 4.8,
      phases: [1],
      weight: 1.0, // Medium priority
      recoveryMul: 1.15,
      branches: [
        {
          id: 'tp1_cwb_close_followup',
          afterStep: 1,
          onOutcome: 'any',
          distance: 'close',
          chance: 0.48,
          nextMoves: TAKESHI_PERILOUS.phase1Thrust.moves.slice(),
          endRecoveryMul: 1.24,
        },
      ],
    },
    {
      id: 'takeshi_p1_master_of_gale',
      name: 'سيد العاصفة',
      // Diagonal -> reverse -> spin -> short pause -> strong vertical finisher (4 Hit Events, clear punish window)
      moves: [
        mkMove(0.44, 0.13, 0.18, P_DIAG_HI, P_DIAG_LO, 15, 14, { m: 0, lunge: 3.4, label: 'gale_1_diag' }),
        mkMove(0.26, 0.13, 0.18, P_DIAG_LO, P_DIAG_REV_HI, 15, 14, { m: 0, label: 'gale_2_rev' }),
        mkMove(0.32, 0.18, 0.22, P_SPIN_A, P_SPIN_B, 17, 16, { m: 0, lunge: 2.6, label: 'gale_3_spin' }),
        mkMove(0.6, 0.18, 0.78, P_VERT_HI, P_VERT_LO, 26, 26, {
          m: 0,
          heavy: true,
          feintPause: 0.24,
          lunge: 3.6,
          label: 'gale_4_vertical_finisher',
        }),
      ],
      tags: ['diagonal', 'spin', 'delayed', 'vertical', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 2.0,
      phases: [1],
      weight: 0.78, // Low-Medium priority
      recoveryMul: 1.32, // Long combo -> clear long punish window
      branches: [
        {
          id: 'tp1_mog_peril_end',
          afterStep: 3,
          onOutcome: 'blocked',
          distance: 'close',
          chance: 0.34,
          nextMoves: TAKESHI_PERILOUS.phase1Sweep.moves.slice(),
          endRecoveryMul: 1.28,
        },
      ],
    },
  ];

  // ── PHASE 2: Dual Blades (6 distinct combos, alternating m:0/1 & twin m:2) ─
  const p2Combos: BossComboDef[] = [
    {
      id: 'takeshi_p2_twin_crescent',
      name: 'الهلال المزدوج',
      // Right horizontal -> left horizontal -> simultaneous crossing dual hit (3 Hit Events)
      moves: [
        mkMove(0.38, 0.12, 0.16, P_IAIDO_READY, P_HORIZ_R_END, 16, 15, { m: 0, lunge: 4.2, label: 'twin_crescent_1_r' }),
        mkMove(0.22, 0.12, 0.18, P_HORIZ_L_START, P_HORIZ_L_END, 16, 15, { m: 1, lunge: 2.4, label: 'twin_crescent_2_l' }),
        mkMove(0.34, 0.15, 0.54, P_DUAL_CROSS_A, P_DUAL_CROSS_B, 22, 22, { m: 2, heavy: true, lunge: 3.2, label: 'twin_crescent_3_cross' }),
      ],
      tags: ['opener', 'horizontal', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 2.2,
      phases: [2],
      weight: 1.35, // High priority
      recoveryMul: 0.96,
      branches: [
        {
          id: 'tp2_tc_blk_sweep',
          afterStep: 1,
          onOutcome: 'blocked',
          requiresGuarding: true,
          chance: 0.34,
          nextMoves: TAKESHI_PERILOUS.phase2Sweep.moves.slice(),
          endRecoveryMul: 1.2,
        },
      ],
    },
    {
      id: 'takeshi_p2_crimson_dance',
      name: 'الرقصة القرمزية',
      // Diagonal right -> reverse left -> spin wide -> side-step + horizontal slash (4 Hit Events)
      moves: [
        mkMove(0.36, 0.12, 0.16, P_DIAG_HI, P_DIAG_LO, 15, 14, { m: 0, lunge: 3.6, label: 'crimson_dance_1_r' }),
        mkMove(0.22, 0.12, 0.16, P_DIAG_LO, P_DIAG_REV_HI, 15, 14, { m: 1, label: 'crimson_dance_2_l' }),
        mkMove(0.3, 0.18, 0.2, P_SPIN_A, P_SPIN_B, 18, 18, { m: 2, lunge: 2.8, label: 'crimson_dance_3_spin' }),
        mkMove(0.32, 0.14, 0.58, P_HORIZ_L_START, P_HORIZ_R_END, 18, 18, { m: 0, sideStep: -1, lunge: 2.6, label: 'crimson_dance_4_side' }),
      ],
      tags: ['opener', 'diagonal', 'spin', 'multi_hit', 'flurry'],
      minRange: 0,
      maxRange: reach + 2.4,
      phases: [2],
      weight: 1.32, // High priority
      recoveryMul: 1.08,
      branches: [
        {
          id: 'tp2_cd_peril_end',
          afterStep: 3,
          onOutcome: 'blocked',
          distance: 'close',
          chance: 0.32,
          nextMoves: TAKESHI_PERILOUS.phase2Sweep.moves.slice(),
          endRecoveryMul: 1.26,
        },
      ],
    },
    {
      id: 'takeshi_p2_gale_breaker',
      name: 'كاسر العاصفة',
      // Simultaneous strong dual -> vertical right -> rising left -> forward vertical wind blade (3 melee + wind blade)
      moves: [
        mkMove(0.42, 0.14, 0.18, P_DUAL_CROSS_A, P_DUAL_CROSS_B, 21, 22, { m: 2, heavy: true, lunge: 4.0, label: 'gale_breaker_1_twin' }),
        mkMove(0.28, 0.13, 0.18, P_VERT_HI, P_VERT_LO, 17, 17, { m: 0, label: 'gale_breaker_2_vert_r' }),
        mkMove(0.26, 0.13, 0.2, P_RISING_A, P_RISING_B, 17, 17, { m: 1, label: 'gale_breaker_3_rise_l' }),
        mkMove(0.44, 0.16, 0.68, P_DIAG_HI, P_HORIZ_R_END, 19, 19, {
          m: 2,
          windBlade: true,
          windBladeAxis: 'vert',
          label: 'gale_breaker_4_wind',
        }),
      ],
      tags: ['vertical', 'anti_air', 'gap_close', 'multi_hit'],
      minRange: 0.4,
      maxRange: reach + 4.4,
      phases: [2],
      weight: 1.06, // Medium priority
      recoveryMul: 1.2,
    },
    {
      id: 'takeshi_p2_storm_spiral',
      name: 'دوامة العاصفة',
      // Right horiz -> left horiz -> full spin hit 1 -> spin hit 2 (short pause) -> wide dual slash (5 distinct Hit Events!)
      moves: [
        mkMove(0.36, 0.12, 0.15, P_IAIDO_READY, P_HORIZ_R_END, 14, 14, { m: 0, lunge: 3.4, label: 'storm_spiral_1_r' }),
        mkMove(0.22, 0.12, 0.15, P_HORIZ_L_START, P_HORIZ_L_END, 14, 14, { m: 1, label: 'storm_spiral_2_l' }),
        mkMove(0.26, 0.15, 0.16, P_SPIN_A, P_SPIN_B, 16, 16, { m: 0, lunge: 2.2, label: 'storm_spiral_3_cross1' }),
        mkMove(0.28, 0.15, 0.18, P_SPIN_B, P_SPIN_A, 16, 16, { m: 1, feintPause: 0.16, label: 'storm_spiral_4_cross2' }),
        mkMove(0.44, 0.18, 0.72, P_DUAL_CROSS_A, P_DUAL_CROSS_B, 24, 24, { m: 2, heavy: true, lunge: 3.2, label: 'storm_spiral_5_wide' }),
      ],
      tags: ['spin', 'flurry', 'delayed', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 2.4,
      phases: [2],
      weight: 1.0, // Medium priority
      recoveryMul: 1.32,
    },
    {
      id: 'takeshi_p2_scarlet_pursuit',
      name: 'المطاردة القرمزية',
      // Diagonal dash + R slash -> direction shift + L slash -> short dash + crossing dual slash (3 distinct Hit Events!)
      moves: [
        mkMove(0.38, 0.13, 0.18, P_DIAG_HI, P_HORIZ_R_END, 17, 16, { m: 0, lunge: 6.4, label: 'scarlet_pursuit_1_r' }),
        mkMove(0.28, 0.13, 0.18, P_HORIZ_L_START, P_HORIZ_L_END, 17, 16, { m: 1, sideStep: 1, lunge: 2.6, label: 'scarlet_pursuit_2_l' }),
        mkMove(0.36, 0.16, 0.62, P_DUAL_CROSS_A, P_DUAL_CROSS_B, 23, 23, { m: 2, heavy: true, lunge: 5.4, label: 'scarlet_pursuit_3_cross' }),
      ],
      tags: ['gap_close', 'punish', 'diagonal', 'multi_hit'],
      minRange: 1.0,
      maxRange: reach + 4.8,
      phases: [2],
      weight: 1.06, // Medium priority
      recoveryMul: 1.12,
      branches: [
        {
          id: 'tp2_sp_def_feint',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.4,
          nextMoves: [
            mkMove(0.5, 0.16, 0.64, P_DUAL_CROSS_A, P_DUAL_CROSS_B, 23, 23, {
              m: 2,
              heavy: true,
              feintPause: 0.2,
              lunge: 4.0,
              label: 'scarlet_pursuit_feint_cross',
            }),
          ],
          endRecoveryMul: 1.18,
        },
      ],
    },
    {
      id: 'takeshi_p2_crimson_tempest',
      name: 'العاصفة القرمزية',
      // Raise blades (telegraph) + 3 alternating slashes -> short hop forward + descending dual slam -> forward wind wave!
      // 5 distinct melee Hit Events + forward wind wave. Hop is strictly PART of this combo.
      moves: [
        mkMove(0.56, 0.13, 0.15, P_DUAL_RAISE, P_HORIZ_R_END, 15, 14, { m: 0, lunge: 3.0, label: 'crimson_tempest_1_r' }),
        mkMove(0.22, 0.13, 0.15, P_HORIZ_L_START, P_HORIZ_L_END, 15, 14, { m: 1, label: 'crimson_tempest_2_l' }),
        mkMove(0.22, 0.13, 0.16, P_IAIDO_READY, P_HORIZ_R_END, 15, 14, { m: 0, label: 'crimson_tempest_3_r' }),
        mkMove(0.46, 0.18, 0.22, P_DUAL_RAISE, P_DUAL_SLAM_LO, 24, 24, {
          m: 2,
          heavy: true,
          hopUp: 5.4,
          lunge: 6.2,
          label: 'crimson_tempest_4_hop_slam',
        }),
        mkMove(0.32, 0.16, 0.82, P_DIAG_HI, P_HORIZ_R_END, 20, 20, {
          m: 2,
          windWave: 'forward',
          label: 'crimson_tempest_5_wind_wave',
        }),
      ],
      tags: ['leap', 'flurry', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0.4,
      maxRange: reach + 4.0,
      phases: [2],
      weight: 0.94, // Moderate signature priority (also gated by cooldown)
      recoveryMul: 1.42, // Clear punish window after signature combo
    },
  ];

  const combos: BossComboDef[] = [
    ...p1Combos,
    ...p2Combos,
    TAKESHI_COUNTERS.phase1,
    TAKESHI_COUNTERS.phase2,
  ];

  const phases: BossPhaseTuning[] = [
    {
      phase: 1,
      aggressionMul: 1.0,
      recoveryMul: 1.0,
      posturePressureMul: 1.0,
      defensiveFreqDelta: 0,
      normalBlockDelta: 0,
      perfectDeflectDelta: 0,
      defenseCdMul: 1.0,
      comboIds: p1Combos.map((c) => c.id),
    },
    {
      phase: 2,
      aggressionMul: 1.16,
      recoveryMul: 0.92, // Faster than P1, still leaves clear rest/punish windows
      posturePressureMul: 1.12,
      defensiveFreqDelta: 0.04,
      normalBlockDelta: -0.04,
      perfectDeflectDelta: 0.05,
      defenseCdMul: 0.92,
      comboIds: p2Combos.map((c) => c.id),
    },
  ];

  return {
    combos,
    phases,
    counterComboIds: [TAKESHI_COUNTERS.phase1.id, TAKESHI_COUNTERS.phase2.id],
  };
}

// ─── Helper: Phase-Matched Counter Combo ID ─────────────────────────────────
export function getTakeshiCounterComboId(phase: number): string {
  return phase >= 2 ? TAKESHI_COUNTERS.phase2.id : TAKESHI_COUNTERS.phase1.id;
}

// ─── Helper: Distinct Distance-Based Phase 2 Opening (NOT always fixed!) ─────
export interface TakeshiOpeningChoice {
  id: string;
  name: string;
  moves: MoveKey[];
  isSpecial: boolean;
  specialId?: TakeshiSpecialId;
  recoveryMul: number;
}

export function chooseTakeshiPhase2Opening(
  ctx: Pick<BossDecisionContext, 'distance' | 'reach' | 'hasLOS' | 'arenaSpaceFront'>,
  rng: () => number = Math.random
): TakeshiOpeningChoice {
  const { combos } = buildTakeshiCombosAndPhases(ctx.reach);
  const byId = (id: string) => combos.find((c) => c.id === id)!;

  let pool: TakeshiOpeningChoice[];
  if (ctx.distance <= ctx.reach + 1.1) {
    // Close range: readable melee opener
    pool = [
      { id: 'takeshi_p2_twin_crescent', name: byId('takeshi_p2_twin_crescent').name, moves: byId('takeshi_p2_twin_crescent').moves, isSpecial: false, recoveryMul: 0.98 },
      { id: 'takeshi_p2_crimson_dance', name: byId('takeshi_p2_crimson_dance').name, moves: byId('takeshi_p2_crimson_dance').moves, isSpecial: false, recoveryMul: 1.08 },
    ];
  } else if (ctx.distance <= 6.2 && ctx.arenaSpaceFront >= 1.5) {
    // Mid range: forward pursuit or twin cross
    pool = [
      { id: 'takeshi_p2_scarlet_pursuit', name: byId('takeshi_p2_scarlet_pursuit').name, moves: byId('takeshi_p2_scarlet_pursuit').moves, isSpecial: false, recoveryMul: 1.12 },
      { id: 'sp_crimson_cross', name: TAKESHI_SPECIALS.sp_crimson_cross.name, moves: TAKESHI_SPECIALS.sp_crimson_cross.moves, isSpecial: true, specialId: 'sp_crimson_cross', recoveryMul: TAKESHI_SPECIALS.sp_crimson_cross.recoveryMul },
      { id: 'takeshi_p2_gale_breaker', name: byId('takeshi_p2_gale_breaker').name, moves: byId('takeshi_p2_gale_breaker').moves, isSpecial: false, recoveryMul: 1.2 },
    ];
  } else if (ctx.hasLOS) {
    // Far range with LOS: wind blade or gale breaker (never an impossible out-of-range attack)
    pool = [
      { id: 'sp_crimson_wind_blade', name: TAKESHI_SPECIALS.sp_crimson_wind_blade.name, moves: TAKESHI_SPECIALS.sp_crimson_wind_blade.moves, isSpecial: true, specialId: 'sp_crimson_wind_blade', recoveryMul: TAKESHI_SPECIALS.sp_crimson_wind_blade.recoveryMul },
      { id: 'takeshi_p2_gale_breaker', name: byId('takeshi_p2_gale_breaker').name, moves: byId('takeshi_p2_gale_breaker').moves, isSpecial: false, recoveryMul: 1.2 },
    ];
  } else {
    // Far without LOS: cautious gap closer
    pool = [
      { id: 'takeshi_p2_scarlet_pursuit', name: byId('takeshi_p2_scarlet_pursuit').name, moves: byId('takeshi_p2_scarlet_pursuit').moves, isSpecial: false, recoveryMul: 1.12 },
      { id: 'takeshi_p2_twin_crescent', name: byId('takeshi_p2_twin_crescent').name, moves: byId('takeshi_p2_twin_crescent').moves, isSpecial: false, recoveryMul: 1.0 },
    ];
  }

  return pool[(Math.floor(rng() * pool.length)) % pool.length];
}

// ─── Helper: Special Attack Selection with Cooldowns & Anti-Repeat ──────────
export function selectTakeshiSpecial(
  phase: number,
  distance: number,
  hasLOS: boolean,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  rng: () => number = Math.random
): TakeshiSpecialDef | null {
  if (!hasLOS) return null;
  const eligible = TAKESHI_SPECIAL_IDS
    .map((id) => TAKESHI_SPECIALS[id])
    .filter((sp) => {
      if (!sp.phases.includes(phase)) return false;
      if (sp.id === lastSpecialId) return false; // Never repeat exact same special back-to-back
      if ((cooldowns[sp.id] || 0) > 0) return false;
      if (distance < sp.minRange || distance > sp.maxRange) return false;
      return true;
    });
  if (!eligible.length) return null;
  return eligible[Math.floor(rng() * eligible.length) % eligible.length];
}

// ─── Helper: Perilous Attack Selection (No Back-to-Back, Thrust/Sweep ONLY) ──
export function selectTakeshiPerilous(
  phase: number,
  lastWasPerilous: boolean,
  playerAirborne: boolean,
  playerGuarding: boolean,
  jumpObsCount: number,
  distance: number,
  reach: number,
  rng: () => number = Math.random,
  perilCd = 0
): { id: string; name: string; moves: MoveKey[] } | null {
  if (lastWasPerilous || perilCd > 0) return null; // Never chain unanswerable perilous attacks back-to-back or within 0.7s
  if (distance > reach + 3.0) return null;

  const chance = playerGuarding ? 0.34 : jumpObsCount >= 3 ? 0.28 : 0.16;
  if (rng() >= chance) return null;

  const preferSweep = (jumpObsCount >= 3 || playerAirborne) && distance <= reach + 1.2 && rng() < 0.62;
  if (phase >= 2) {
    return preferSweep
      ? { id: TAKESHI_PERILOUS.phase2Sweep.id, name: TAKESHI_PERILOUS.phase2Sweep.name, moves: TAKESHI_PERILOUS.phase2Sweep.moves.slice() }
      : { id: TAKESHI_PERILOUS.phase2Thrust.id, name: TAKESHI_PERILOUS.phase2Thrust.name, moves: TAKESHI_PERILOUS.phase2Thrust.moves.slice() };
  }
  return preferSweep
    ? { id: TAKESHI_PERILOUS.phase1Sweep.id, name: TAKESHI_PERILOUS.phase1Sweep.name, moves: TAKESHI_PERILOUS.phase1Sweep.moves.slice() }
    : { id: TAKESHI_PERILOUS.phase1Thrust.id, name: TAKESHI_PERILOUS.phase1Thrust.name, moves: TAKESHI_PERILOUS.phase1Thrust.moves.slice() };
}

// ─── Helper: Conditional Heal & Retreat Reactions (Never Guaranteed!) ───────
export function shouldTakeshiPunishHeal(
  distance: number,
  hasLOS: boolean,
  counterCd: number,
  inRecovery: boolean,
  rng: () => number = Math.random
): boolean {
  if (!hasLOS || counterCd > 0 || inRecovery) return false;
  if (distance > 8.2) return false; // Never impossible far punish
  return rng() < (distance < 4.5 ? 0.58 : 0.38); // Conditional — never punishes every heal
}

export function chooseTakeshiRetreatReaction(
  phase: number,
  distance: number,
  hasLOS: boolean,
  retreatObsCount: number,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  rng: () => number = Math.random
): 'wind_blade' | 'dash' | 'none' {
  if (retreatObsCount < 2) return 'none'; // Never react to a single retreat
  if (rng() >= 0.42) return 'none'; // Never trigger wind blade on every retreat
  if (
    hasLOS &&
    distance >= 4.2 &&
    distance <= 13.5 &&
    (cooldowns.sp_crimson_wind_blade || 0) <= 0 &&
    lastSpecialId !== 'sp_crimson_wind_blade' &&
    rng() < (phase >= 2 ? 0.62 : 0.52)
  ) {
    return 'wind_blade';
  }
  if (distance >= 2.8 && distance <= 7.0) return 'dash';
  return 'none';
}

// ─── Helper: Posture Band (Low / Medium / High) ─────────────────────────────
export type TakeshiPostureBand = 'low' | 'medium' | 'high';

export function getTakeshiPostureBand(poRatio: number): TakeshiPostureBand {
  if (poRatio >= 0.72) return 'high';
  if (poRatio >= 0.4) return 'medium';
  return 'low';
}

// ─── Helper: Variable Recovery Scaling (Length, Weight, Peril, Whiff) ────────
export function computeTakeshiRecoveryScale(
  moves: MoveKey[],
  hadWhiff: boolean,
  poRatio: number
): number {
  const len = moves.length;
  const hasHeavy = moves.some((m) => !!m.heavy || !!m.windBlade || !!m.windWave);
  const hasPeril = moves.some((m) => !!m.peril);
  let scale = len <= 1 ? 0.85 : len === 2 ? 0.98 : len === 3 ? 1.08 : len === 4 ? 1.22 : 1.36;
  if (hasHeavy) scale += 0.14;
  if (hasPeril) scale += 0.16;
  if (hadWhiff) scale += 0.28;
  if (poRatio >= 0.72) scale += 0.15; // Exhausted high posture recovers slightly slower (no free advantage)
  return Math.min(1.9, Math.round(scale * 1000) / 1000);
}

// ─── Protocol ★ Signature & Interaction Helpers ──────────────────────────────
export function computeTakeshiSheathDeflectPoMul(move: Pick<MoveKey, 'sheathDraw'>): number {
  return move.sheathDraw ? 2 : 1;
}

export function pickTakeshiWindBladeAxis(
  move: Pick<MoveKey, 'windBladeAxis'>,
  rng: () => number = Math.random
): 'horiz' | 'vert' {
  if (move.windBladeAxis === 'horiz' || move.windBladeAxis === 'vert') {
    return move.windBladeAxis;
  }
  return rng() < 0.5 ? 'horiz' : 'vert';
}

export function getTakeshiWindPiercerBridge(reach: number): BossComboDef {
  const { combos } = buildTakeshiCombosAndPhases(reach);
  return combos.find((c) => c.id === 'takeshi_p1_wind_piercer')!;
}

export function getTakeshiDoubleToolPursuit(phase: number, reach: number): BossComboDef {
  const { combos } = buildTakeshiCombosAndPhases(reach);
  const id = phase >= 2 ? 'takeshi_p2_scarlet_pursuit' : 'takeshi_p1_wind_piercer';
  return combos.find((c) => c.id === id)!;
}

export function shouldTakeshiFakeSheath(
  combosSinceFeint: number,
  lastHadFeint: boolean,
  isPerilous: boolean,
  rng: () => number = Math.random
): boolean {
  // Never back-to-back feints, never combined with a perilous attack, max 1 per 3 combos
  if (lastHadFeint || isPerilous || combosSinceFeint < 2) return false;
  return rng() < 0.34;
}

export function shouldTakeshiDelayOpener(
  hasPerilous: boolean,
  lastHadFeint: boolean,
  rng: () => number = Math.random
): boolean {
  if (hasPerilous || lastHadFeint) return false;
  return rng() < 0.22;
}
