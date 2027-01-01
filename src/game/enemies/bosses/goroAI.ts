import type { MoveKey, Pose } from '../../combat/combat';
import type { BossComboDef, BossDecisionContext, BossPhaseTuning } from './bossCombatAI';

export const GORO_ID = 'oni';
export const GORO_PHASE_TRANSITION_DUR = 2.4;
export const GORO_WRATH_COMBO_COOLDOWN = 8.4;
export const GORO_KANABO_EMBED_DUR = 0.8;
export const GORO_PERIL_MIN_GAP = 0.7;
export const GORO_SMOKE_BLIND_DUR = 1.5;
export const GORO_OPENER_FEINT_DELAY = 0.25;
export const GORO_SPECIAL_LINK_MIN_GAP = 0.5;
export const GORO_P1_FIRECRACKER_BEAST_MUL = 1.65;
export const GORO_P1_FIRECRACKER_PO_MUL = 1.0;
export const GORO_P2_FIRECRACKER_BEAST_MUL = 1.1;
export const GORO_P2_FIRECRACKER_PO_MUL = 0.6;

// ─── Reusable 5-DOF Poses tuned for Goro's Stone Spiked Kanabo ───────────────
// Phase 1 uses two-handed grips throughout. Phase 2 mixes fast 1H swings (oneHand: true)
// with heavy 2H slams/finishers (oneHand omitted/false).
const P_HORIZ_R_START: Pose = [-0.46, 1.36, 0.08, -2.18, 0.14];
const P_HORIZ_R_END: Pose = [0.34, 1.2, 0.56, 1.56, -0.06];
const P_HORIZ_L_START: Pose = [0.34, 1.38, 0.24, 2.08, 0.12];
const P_HORIZ_L_END: Pose = [-0.42, 1.22, 0.54, -1.68, -0.08];
const P_DIAG_HI: Pose = [-0.44, 1.98, -0.04, -1.58, 1.62];
const P_DIAG_LO: Pose = [0.36, 0.86, 0.58, 1.48, -0.44];
const P_VERT_HI: Pose = [-0.08, 2.18, -0.14, -0.12, 2.66];
const P_VERT_LO: Pose = [0.06, 0.78, 0.68, 0.1, -0.62];
const P_SLAM_HI: Pose = [-0.26, 2.22, -0.18, -0.24, 2.74];
const P_SLAM_LO: Pose = [0.08, 0.64, 0.76, 0.12, -0.78];
const P_SWEEP_A: Pose = [-0.52, 0.68, 0.12, -2.25, -0.14];
const P_SWEEP_B: Pose = [0.36, 0.62, 0.52, 1.78, -0.22];
const P_SPIN_END: Pose = [-0.34, 0.7, 0.34, -2.65, -0.12];
const P_THRUST_COIL: Pose = [-0.28, 1.16, -0.38, -0.08, 0.04];
const P_THRUST_OUT: Pose = [-0.06, 1.18, 0.92, 0.02, 0.02];
const P_CHARGE_COIL: Pose = [-0.42, 0.96, -0.28, -2.25, 0.06];
const P_CHARGE_STRIKE: Pose = [0.38, 1.16, 0.62, 1.62, -0.1];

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

// ─── Special Attack IDs & Independent Cooldowns ──────────────────────────────
// NOTE: sp_cursed_giants_wrath (Special 6.3) is intentionally kept DISTINCT from
// Combo 6 (goro_p2_wrath_of_cursed_giant) with its own ID, cooldown, move instances,
// and longer recovery.
export const GORO_SPECIAL_IDS = [
  'sp_mountainfall',
  'sp_colossus_charge',
  'sp_cursed_giants_wrath',
] as const;
export type GoroSpecialId = (typeof GORO_SPECIAL_IDS)[number];

export interface GoroSpecialDef {
  id: GoroSpecialId;
  name: string;
  phases: number[];
  cooldown: number;
  minRange: number;
  maxRange: number;
  requiresLOS: boolean;
  recoveryMul: number;
  moves: MoveKey[];
}

export const GORO_SPECIALS: Record<GoroSpecialId, GoroSpecialDef> = {
  sp_mountainfall: {
    id: 'sp_mountainfall',
    name: 'سقوط الجبل',
    phases: [1, 2],
    cooldown: 7.2,
    minRange: 0,
    maxRange: 7.2,
    requiresLOS: true,
    recoveryMul: 1.42,
    moves: [
      // Engine upgrades 'circular' -> 'circular_p2' (wider & stronger) automatically when phase >= 2
      mkMove(1.04, 0.2, 0.92, P_SLAM_HI, P_SLAM_LO, 40, 0, {
        heavy: true,
        peril: 1,
        groundWave: 'circular',
        isGoroSpecial: true,
        label: 'sp_mountainfall_slam',
      }),
    ],
  },
  sp_colossus_charge: {
    id: 'sp_colossus_charge',
    name: 'اندفاع العملاق',
    phases: [1, 2],
    cooldown: 6.8,
    minRange: 2.6,
    maxRange: 10.5,
    requiresLOS: true,
    recoveryMul: 1.36,
    moves: [
      // lockedCharge locks yaw before charging forward (no unfair mid-charge tracking; respects arena bounds/walls)
      mkMove(0.76, 0.28, 0.88, P_CHARGE_COIL, P_CHARGE_STRIKE, 34, 34, {
        heavy: true,
        lunge: 9.2,
        lockedCharge: true,
        isGoroSpecial: true,
        label: 'sp_colossus_charge_strike',
      }),
    ],
  },
  sp_cursed_giants_wrath: {
    id: 'sp_cursed_giants_wrath',
    name: 'غضب العملاق الملعون — هجمة خاصة',
    phases: [2],
    cooldown: 9.6,
    minRange: 0,
    maxRange: 6.0,
    requiresLOS: true,
    recoveryMul: 1.58, // Longer recovery than signature Combo 6
    moves: [
      mkMove(0.46, 0.14, 0.18, P_HORIZ_R_START, P_HORIZ_R_END, 26, 22, {
        oneHand: true,
        lunge: 3.4,
        isGoroSpecial: true,
        label: 'sp_wrath_1h_r',
      }),
      mkMove(0.28, 0.14, 0.22, P_HORIZ_L_START, P_HORIZ_L_END, 26, 22, {
        oneHand: true,
        lunge: 2.4,
        isGoroSpecial: true,
        label: 'sp_wrath_1h_rev',
      }),
      mkMove(0.78, 0.2, 1.06, P_SLAM_HI, P_SLAM_LO, 48, 42, {
        heavy: true,
        feintPause: 0.24,
        lunge: 3.2,
        groundWave: 'short',
        isGoroSpecial: true,
        label: 'sp_wrath_2h_devastating_slam',
      }),
    ],
  },
};

// ─── Counter Attack (Heavy Side Reversal — NOT after every block) ────────────
export const GORO_COUNTERS: Record<'phase1' | 'phase2', BossComboDef> = {
  phase1: {
    id: 'goro_ctr_heavy_reversal_p1',
    name: 'ارتداد الهراوة الثقيل',
    moves: [
      mkMove(0.44, 0.16, 0.64, P_HORIZ_L_START, P_HORIZ_R_END, 30, 28, {
        heavy: true,
        lunge: 3.2,
        label: 'goro_ctr_heavy_reversal_p1',
      }),
    ],
    tags: ['counter', 'solo', 'heavy', 'punish', 'horizontal'],
    minRange: 0,
    maxRange: 4.0,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.08,
  },
  phase2: {
    id: 'goro_ctr_heavy_reversal_p2',
    name: 'ارتداد الهراوة الثقيل',
    moves: [
      mkMove(0.38, 0.15, 0.58, P_HORIZ_L_START, P_HORIZ_R_END, 33, 30, {
        heavy: true,
        lunge: 3.8,
        label: 'goro_ctr_heavy_reversal_p2',
      }),
    ],
    tags: ['counter', 'solo', 'heavy', 'punish', 'horizontal'],
    minRange: 0,
    maxRange: 4.2,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.02,
  },
};

// ─── Perilous Attacks (ONLY Thrust, Sweep, Slam — NO Grab, NO Lightning) ─────
export const GORO_PERILOUS = {
  phase1Slam: {
    id: 'goro_p1_peril_slam',
    name: 'ضربة أرضية خطيرة',
    moves: [
      mkMove(0.94, 0.18, 0.82, P_SLAM_HI, P_SLAM_LO, 38, 0, {
        heavy: true,
        peril: 1,
        lunge: 3.8,
        label: 'goro_p1_peril_slam',
      }),
    ],
  },
  phase1Sweep: {
    id: 'goro_p1_peril_sweep',
    name: 'مسح الهراوة الخطير',
    moves: [
      mkMove(0.84, 0.22, 0.78, P_SWEEP_A, P_SWEEP_B, 30, 0, {
        peril: 2,
        lunge: 1.8,
        label: 'goro_p1_peril_sweep',
      }),
    ],
  },
  phase1Thrust: {
    id: 'goro_p1_peril_thrust',
    name: 'دفع الهراوة الخطير',
    moves: [
      mkMove(0.86, 0.18, 0.8, P_THRUST_COIL, P_THRUST_OUT, 34, 0, {
        peril: 3,
        lunge: 7.4,
        label: 'goro_p1_peril_thrust',
      }),
    ],
  },
  phase2Slam: {
    id: 'goro_p2_peril_slam',
    name: 'ضربة أرضية ملعونة',
    moves: [
      mkMove(0.82, 0.18, 0.76, P_SLAM_HI, P_SLAM_LO, 42, 0, {
        heavy: true,
        peril: 1,
        lunge: 4.4,
        label: 'goro_p2_peril_slam',
      }),
    ],
  },
  phase2Sweep: {
    id: 'goro_p2_peril_sweep',
    name: 'مسح منخفض خطير',
    moves: [
      mkMove(0.72, 0.22, 0.72, P_SWEEP_A, P_SWEEP_B, 32, 0, {
        oneHand: true,
        peril: 2,
        lunge: 2.0,
        label: 'goro_p2_peril_sweep',
      }),
    ],
  },
  phase2Thrust: {
    id: 'goro_p2_peril_thrust',
    name: 'طعنة كانابو خطيرة',
    moves: [
      mkMove(0.76, 0.17, 0.74, P_THRUST_COIL, P_THRUST_OUT, 36, 0, {
        peril: 3,
        lunge: 8.2,
        label: 'goro_p2_peril_thrust',
      }),
    ],
  },
} as const;

// ─── Approved Combos: 5 in Phase 1 (ALL 2H) + 6 in Phase 2 (1H fast & 2H heavy)
export function buildGoroCombosAndPhases(reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  // ── PHASE 1: Heavy Strength — ALL 2-handed kanabo grips (no oneHand!) ──────
  const p1Combos: BossComboDef[] = [
    {
      id: 'goro_p1_forest_breaker',
      name: 'محطّم الغابة',
      // Raise kanabo 2H -> heavy vertical -> pull side -> wide horizontal (slow -> faster)
      moves: [
        mkMove(0.84, 0.18, 0.28, P_VERT_HI, P_VERT_LO, 34, 32, {
          heavy: true,
          lunge: 3.0,
          label: 'forest_breaker_1_vert',
        }),
        mkMove(0.46, 0.16, 0.72, P_HORIZ_R_START, P_HORIZ_R_END, 28, 26, {
          lunge: 2.2,
          label: 'forest_breaker_2_horiz',
        }),
      ],
      tags: ['opener', 'vertical', 'horizontal', 'heavy', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.6,
      phases: [1],
      weight: 1.32,
      recoveryMul: 1.12,
    },
    {
      id: 'goro_p1_cedar_crusher',
      name: 'ساحق أشجار السرو',
      // Clear overhead telegraph -> heavy ground slam (peril: 1) + circular non-homing shockwave
      moves: [
        mkMove(0.96, 0.19, 0.86, P_SLAM_HI, P_SLAM_LO, 40, 0, {
          heavy: true,
          peril: 1,
          lunge: 3.6,
          groundWave: 'circular',
          label: 'cedar_crusher_slam',
        }),
      ],
      tags: ['slam', 'heavy', 'solo', 'finisher'],
      minRange: 0,
      maxRange: reach + 2.8,
      phases: [1],
      weight: 1.06,
      recoveryMul: 1.24,
    },
    {
      id: 'goro_p1_fallen_cedar',
      name: 'السرو الساقط',
      // Lower body & kanabo -> wide low Sweep (jumpable + Sweep Counterable) + short spin follow-up
      moves: [
        mkMove(0.82, 0.22, 0.26, P_SWEEP_A, P_SWEEP_B, 28, 0, {
          peril: 2,
          lunge: 1.8,
          label: 'fallen_cedar_sweep',
        }),
        mkMove(0.44, 0.18, 0.76, P_SWEEP_B, P_SPIN_END, 24, 22, {
          label: 'fallen_cedar_spin',
        }),
      ],
      tags: ['sweep', 'spin', 'horizontal', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.7,
      phases: [1],
      weight: 1.04,
      recoveryMul: 1.18,
    },
    {
      id: 'goro_p1_mountains_weight',
      name: 'ثقل الجبل',
      // Heavy horizontal -> real defense window -> reverse -> heavy vertical
      moves: [
        mkMove(0.76, 0.17, 0.36, P_HORIZ_R_START, P_HORIZ_R_END, 30, 28, {
          heavy: true,
          lunge: 2.6,
          label: 'mountains_weight_1_horiz',
        }),
        mkMove(0.68, 0.18, 0.78, P_VERT_HI, P_VERT_LO, 36, 34, {
          heavy: true,
          lunge: 2.4,
          label: 'mountains_weight_2_vert',
        }),
      ],
      tags: ['opener', 'horizontal', 'vertical', 'heavy', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.5,
      phases: [1],
      weight: 1.24,
      recoveryMul: 1.16,
    },
    {
      id: 'goro_p1_stone_avalanche',
      name: 'الانهيار الصخري',
      // Short bounded dash + side slash -> raise kanabo -> ground slam + forward shockwave (close/mid only)
      moves: [
        mkMove(0.64, 0.16, 0.28, P_HORIZ_L_START, P_HORIZ_L_END, 26, 24, {
          lunge: 5.4,
          label: 'stone_avalanche_dash_slash',
        }),
        mkMove(0.8, 0.19, 0.86, P_SLAM_HI, P_SLAM_LO, 36, 34, {
          heavy: true,
          lunge: 2.2,
          groundWave: 'forward',
          label: 'stone_avalanche_slam_wave',
        }),
      ],
      tags: ['gap_close', 'heavy', 'horizontal', 'vertical', 'multi_hit'],
      minRange: 1.0,
      maxRange: reach + 3.4,
      phases: [1],
      weight: 1.02,
      recoveryMul: 1.28,
    },
  ];

  // ── PHASE 2: Wrath of the Cursed Giant — Conscious warrior, 1H fast + 2H heavy
  const p2Combos: BossComboDef[] = [
    {
      id: 'goro_p2_awakened_fury',
      name: 'غضب اليقظة',
      // Fast R horiz (1H) -> reverse L (1H) -> short pause -> heavy vertical (2H)
      moves: [
        mkMove(0.46, 0.14, 0.18, P_HORIZ_R_START, P_HORIZ_R_END, 24, 20, {
          oneHand: true,
          lunge: 3.6,
          label: 'awakened_fury_1h_r',
        }),
        mkMove(0.28, 0.14, 0.2, P_HORIZ_L_START, P_HORIZ_L_END, 24, 20, {
          oneHand: true,
          label: 'awakened_fury_1h_l',
        }),
        mkMove(0.66, 0.18, 0.78, P_VERT_HI, P_VERT_LO, 38, 34, {
          heavy: true,
          feintPause: 0.2,
          lunge: 3.0,
          label: 'awakened_fury_2h_vert',
        }),
      ],
      tags: ['opener', 'horizontal', 'vertical', 'delayed', 'heavy', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.9,
      phases: [2],
      weight: 1.34,
      recoveryMul: 1.1,
      branches: [
        {
          // Protocol §15.5 & Appendix: occasional pause/stop after first sweep in Awakened Fury
          id: 'goro_af_pause_stop',
          afterStep: 0,
          onOutcome: 'blocked',
          chance: 0.35,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 1.05,
        },
      ],
    },
    {
      id: 'goro_p2_onis_judgment',
      name: 'حكم الأوني',
      // Side slash (1H) + spacing step -> grip 2H -> heavy ground slam + wider circular shockwave
      moves: [
        mkMove(0.5, 0.15, 0.24, P_HORIZ_R_START, P_HORIZ_R_END, 25, 22, {
          oneHand: true,
          sideStep: 1,
          lunge: 2.8,
          label: 'onis_judgment_1h_side',
        }),
        mkMove(0.84, 0.2, 0.88, P_SLAM_HI, P_SLAM_LO, 44, 0, {
          heavy: true,
          peril: 1,
          groundWave: 'circular_p2',
          label: 'onis_judgment_2h_slam',
        }),
      ],
      tags: ['slam', 'heavy', 'horizontal', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 2.8,
      phases: [2],
      weight: 1.06,
      recoveryMul: 1.24,
    },
    {
      id: 'goro_p2_broken_mountain',
      name: 'الجبل المحطّم',
      // Diag high-to-low (2H) -> pull side -> reverse horiz (2H) -> short pause -> heavy vertical (2H)
      moves: [
        mkMove(0.62, 0.16, 0.24, P_DIAG_HI, P_DIAG_LO, 28, 26, {
          lunge: 3.2,
          label: 'broken_mountain_2h_diag',
        }),
        mkMove(0.42, 0.15, 0.22, P_HORIZ_L_START, P_HORIZ_L_END, 26, 24, {
          label: 'broken_mountain_2h_rev',
        }),
        mkMove(0.7, 0.18, 0.84, P_VERT_HI, P_VERT_LO, 40, 36, {
          heavy: true,
          feintPause: 0.22,
          lunge: 2.8,
          label: 'broken_mountain_2h_vert',
        }),
      ],
      tags: ['diagonal', 'horizontal', 'vertical', 'delayed', 'heavy', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.8,
      phases: [2],
      weight: 1.18,
      recoveryMul: 1.22,
    },
    {
      id: 'goro_p2_crushing_pursuit',
      name: 'المطاردة الساحقة',
      // Short bounded dash + side slash (1H) -> reverse horiz (1H) -> grip 2H -> heavy finisher
      moves: [
        mkMove(0.52, 0.14, 0.2, P_HORIZ_R_START, P_HORIZ_R_END, 24, 20, {
          oneHand: true,
          lunge: 6.2,
          label: 'crushing_pursuit_1h_dash',
        }),
        mkMove(0.3, 0.14, 0.22, P_HORIZ_L_START, P_HORIZ_L_END, 24, 20, {
          oneHand: true,
          lunge: 2.2,
          label: 'crushing_pursuit_1h_rev',
        }),
        mkMove(0.64, 0.18, 0.82, P_VERT_HI, P_VERT_LO, 38, 34, {
          heavy: true,
          lunge: 3.4,
          label: 'crushing_pursuit_2h_fin',
        }),
      ],
      tags: ['gap_close', 'punish', 'horizontal', 'heavy', 'multi_hit'],
      minRange: 1.2,
      maxRange: reach + 4.0,
      phases: [2],
      weight: 1.08,
      recoveryMul: 1.2,
      branches: [
        {
          // Appendix: conditional 4-hit extended combo variation ending with perilous 2H slam
          id: 'goro_cp_4th_slam',
          afterStep: 2,
          onOutcome: 'blocked',
          distance: 'close',
          chance: 0.28,
          nextMoves: [
            {
              ...GORO_PERILOUS.phase2Slam.moves[0],
              from: GORO_PERILOUS.phase2Slam.moves[0].from.slice(),
              to: GORO_PERILOUS.phase2Slam.moves[0].to.slice(),
            },
          ],
        },
      ],
    },
    {
      id: 'goro_p2_earthshaker',
      name: 'هازّ الأرض',
      // Lower kanabo (1H) -> low wide Sweep (peril: 2, 1H) -> reclaim 2H grip -> ground slam + forward shockwave
      moves: [
        mkMove(0.7, 0.22, 0.26, P_SWEEP_A, P_SWEEP_B, 30, 0, {
          oneHand: true,
          peril: 2,
          lunge: 2.0,
          label: 'earthshaker_1h_sweep',
        }),
        mkMove(0.74, 0.19, 0.84, P_SLAM_HI, P_SLAM_LO, 38, 34, {
          heavy: true,
          lunge: 2.4,
          groundWave: 'forward',
          label: 'earthshaker_2h_slam_wave',
        }),
      ],
      tags: ['sweep', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 2.8,
      phases: [2],
      weight: 1.04,
      recoveryMul: 1.28,
    },
    {
      id: 'goro_p2_wrath_of_cursed_giant',
      name: 'غضب العملاق الملعون',
      // Signature Combo 6 (distinct from Special 6.3 sp_cursed_giants_wrath!)
      // Fast horiz (1H) -> reverse (1H) -> short pause/feint -> grip 2H -> massive vertical slam + short shockwave
      moves: [
        mkMove(0.44, 0.13, 0.18, P_HORIZ_R_START, P_HORIZ_R_END, 24, 20, {
          oneHand: true,
          lunge: 3.4,
          label: 'wrath_combo_1h_r',
        }),
        mkMove(0.28, 0.13, 0.2, P_HORIZ_L_START, P_HORIZ_L_END, 24, 20, {
          oneHand: true,
          lunge: 2.2,
          label: 'wrath_combo_1h_rev',
        }),
        mkMove(0.72, 0.19, 0.9, P_SLAM_HI, P_SLAM_LO, 44, 38, {
          heavy: true,
          feintPause: 0.22,
          lunge: 3.0,
          groundWave: 'short',
          label: 'wrath_combo_2h_slam',
        }),
      ],
      tags: ['delayed', 'heavy', 'vertical', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 2.4,
      phases: [2],
      weight: 0.96, // Signature priority, also gated by its own cooldown
      recoveryMul: 1.4,
    },
  ];

  const combos: BossComboDef[] = [
    ...p1Combos,
    ...p2Combos,
    GORO_COUNTERS.phase1,
    GORO_COUNTERS.phase2,
  ];

  const phases: BossPhaseTuning[] = [
    {
      phase: 1,
      aggressionMul: 0.96,
      recoveryMul: 1.06,
      posturePressureMul: 1.0,
      defensiveFreqDelta: 0,
      normalBlockDelta: 0,
      perfectDeflectDelta: 0,
      defenseCdMul: 1.0,
      comboIds: p1Combos.map((c) => c.id),
    },
    {
      phase: 2,
      aggressionMul: 1.14,
      recoveryMul: 0.94, // Faster & more aggressive, yet leaves clear rest/punish windows
      posturePressureMul: 1.12,
      defensiveFreqDelta: 0.04,
      normalBlockDelta: -0.02,
      perfectDeflectDelta: 0.04,
      defenseCdMul: 0.92,
      comboIds: p2Combos.map((c) => c.id),
    },
  ];

  return {
    combos,
    phases,
    counterComboIds: [GORO_COUNTERS.phase1.id, GORO_COUNTERS.phase2.id],
  };
}

// ─── Helper: Phase-Matched Counter Combo ID ─────────────────────────────────
export function getGoroCounterComboId(phase: number): string {
  return phase >= 2 ? GORO_COUNTERS.phase2.id : GORO_COUNTERS.phase1.id;
}

// ─── Helper: 3 Distinct Distance-Based Phase 2 Openings ─────────────────────
export type GoroOpeningKind = 'heavy' | 'aggressive' | 'distance';

export interface GoroOpeningChoice {
  kind: GoroOpeningKind;
  id: string;
  name: string;
  moves: MoveKey[];
  isSpecial: boolean;
  specialId?: GoroSpecialId;
  recoveryMul: number;
}

export function chooseGoroPhase2Opening(
  ctx: Pick<BossDecisionContext, 'distance' | 'reach' | 'hasLOS' | 'arenaSpaceFront'>,
  rng: () => number = Math.random
): GoroOpeningChoice {
  // 3 approved distinct openings based on real distance & arena space
  const heavyOpening: GoroOpeningChoice = {
    kind: 'heavy',
    id: 'goro_open_heavy',
    name: 'افتتاحية ساحقة',
    moves: [
      mkMove(0.88, 0.2, 0.9, P_SLAM_HI, P_SLAM_LO, 42, 0, {
        heavy: true,
        peril: 1,
        groundWave: 'circular_p2',
        label: 'opening_heavy_slam',
      }),
    ],
    isSpecial: false,
    recoveryMul: 1.32,
  };

  const aggressiveOpening: GoroOpeningChoice = {
    kind: 'aggressive',
    id: 'goro_open_aggressive',
    name: 'افتتاحية غاضبة',
    moves: [
      mkMove(0.46, 0.14, 0.18, P_HORIZ_R_START, P_HORIZ_R_END, 24, 20, {
        oneHand: true,
        lunge: 3.8,
        label: 'opening_agg_1h_r',
      }),
      mkMove(0.32, 0.14, 0.68, P_HORIZ_L_START, P_HORIZ_L_END, 26, 22, {
        oneHand: true,
        lunge: 2.2,
        label: 'opening_agg_1h_rev',
      }),
    ],
    isSpecial: false,
    recoveryMul: 1.08,
  };

  const distanceOpening: GoroOpeningChoice = {
    kind: 'distance',
    id: 'goro_open_distance',
    name: 'افتتاحية الاندفاع المحدود',
    moves: GORO_SPECIALS.sp_colossus_charge.moves.map((m) => ({
      ...m,
      from: m.from.slice(),
      to: m.to.slice(),
      label: 'opening_distance_charge',
    })),
    isSpecial: true,
    specialId: 'sp_colossus_charge',
    recoveryMul: GORO_SPECIALS.sp_colossus_charge.recoveryMul,
  };

  let pool: GoroOpeningChoice[];
  if (ctx.distance <= ctx.reach + 0.9) {
    // Close range: fast 1H aggressive opener or 2H heavy slam
    pool = [aggressiveOpening, heavyOpening];
  } else if (ctx.distance <= ctx.reach + 2.6 && ctx.hasLOS) {
    // Mid range: heavy slam wave or bounded charge (when arena space permits)
    pool = ctx.arenaSpaceFront >= 1.5 ? [heavyOpening, distanceOpening] : [heavyOpening, aggressiveOpening];
  } else if (ctx.hasLOS && ctx.arenaSpaceFront >= 1.5) {
    // Far range: bounded forward charge (never infinite chase!)
    pool = [distanceOpening];
  } else {
    pool = [heavyOpening];
  }

  return pool[Math.floor(rng() * pool.length) % pool.length];
}

// ─── Helper: Special Attack Selection with Cooldowns & Anti-Repeat ──────────
export function selectGoroSpecial(
  phase: number,
  distance: number,
  hasLOS: boolean,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  rng: () => number = Math.random
): GoroSpecialDef | null {
  if (!hasLOS) return null;
  const eligible = GORO_SPECIAL_IDS
    .map((id) => GORO_SPECIALS[id])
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

// ─── Helper: Perilous Attack Selection (ONLY Thrust, Sweep, Slam; No Chain) ──
export function selectGoroPerilous(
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
  if (lastWasPerilous) return null; // Never chain perilous attacks back-to-back
  if (perilCd > 0) return null; // Protocol §14.7 & §20.3: >= 0.7s gap between perilous attacks
  if (distance > reach + 3.0) return null;

  const chance = playerGuarding ? 0.3 : jumpObsCount >= 3 ? 0.24 : 0.16;
  if (rng() >= chance) return null;

  const roll = rng();
  const isSweep = (jumpObsCount < 3 || !playerAirborne) && distance <= reach + 1.3 && roll < 0.36;
  const isThrust = !isSweep && distance >= 1.5 && roll < 0.72;

  if (phase >= 2) {
    if (isSweep) return { id: GORO_PERILOUS.phase2Sweep.id, name: GORO_PERILOUS.phase2Sweep.name, moves: GORO_PERILOUS.phase2Sweep.moves.slice() };
    if (isThrust) return { id: GORO_PERILOUS.phase2Thrust.id, name: GORO_PERILOUS.phase2Thrust.name, moves: GORO_PERILOUS.phase2Thrust.moves.slice() };
    return { id: GORO_PERILOUS.phase2Slam.id, name: GORO_PERILOUS.phase2Slam.name, moves: GORO_PERILOUS.phase2Slam.moves.slice() };
  }
  if (isSweep) return { id: GORO_PERILOUS.phase1Sweep.id, name: GORO_PERILOUS.phase1Sweep.name, moves: GORO_PERILOUS.phase1Sweep.moves.slice() };
  if (isThrust) return { id: GORO_PERILOUS.phase1Thrust.id, name: GORO_PERILOUS.phase1Thrust.name, moves: GORO_PERILOUS.phase1Thrust.moves.slice() };
  return { id: GORO_PERILOUS.phase1Slam.id, name: GORO_PERILOUS.phase1Slam.name, moves: GORO_PERILOUS.phase1Slam.moves.slice() };
}

// ─── Helper: Conditional Heal & Retreat Reactions (Never Guaranteed!) ───────
export function shouldGoroPunishHeal(
  distance: number,
  hasLOS: boolean,
  counterCd: number,
  inRecovery: boolean,
  rng: () => number = Math.random
): boolean {
  if (!hasLOS || counterCd > 0 || inRecovery) return false;
  if (distance > 8.6) return false;
  return rng() < (distance < 4.5 ? 0.54 : 0.36);
}

export function chooseGoroRetreatReaction(
  distance: number,
  hasLOS: boolean,
  retreatObsCount: number,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  rng: () => number = Math.random
): 'charge' | 'none' {
  if (retreatObsCount < 2) return 'none'; // Never punish a single retreat
  if (rng() >= 0.4) return 'none'; // Never trigger on every retreat
  if (
    hasLOS &&
    distance >= 3.2 &&
    distance <= 10.2 &&
    (cooldowns.sp_colossus_charge || 0) <= 0 &&
    lastSpecialId !== 'sp_colossus_charge'
  ) {
    return 'charge';
  }
  return 'none';
}

// ─── Helper: Posture Band (Low / Medium / High) ─────────────────────────────
export type GoroPostureBand = 'low' | 'medium' | 'high';

export function getGoroPostureBand(poRatio: number): GoroPostureBand {
  if (poRatio >= 0.72) return 'high';
  if (poRatio >= 0.4) return 'medium';
  return 'low';
}

// ─── Helper: Variable Recovery Scaling (Length, Weight, Peril, Whiff) ────────
export function computeGoroRecoveryScale(
  moves: MoveKey[],
  hadWhiff: boolean,
  poRatio: number
): number {
  const len = moves.length;
  const hasHeavy = moves.some((m) => !!m.heavy || !!m.groundWave || !!m.lockedCharge);
  const hasPeril = moves.some((m) => !!m.peril);
  let scale = len <= 1 ? 0.94 : len === 2 ? 1.08 : 1.24;
  if (hasHeavy) scale += 0.16;
  if (hasPeril) scale += 0.16;
  if (hadWhiff) scale += 0.3;
  if (poRatio >= 0.72) scale += 0.16; // Exhausted high posture recovers slower (no free reset)
  return Math.min(1.95, Math.round(scale * 1000) / 1000);
}

// ─── Helper: Signature «ثقل الكانابو» Ground-Slam Detection ──────────────────
export function isGoroGroundSlamMove(move: Pick<MoveKey, 'groundWave' | 'peril'>): boolean {
  return !!move.groundWave || move.peril === 1;
}

// ─── Helper: Double Prosthetic Tool Pursuit Combo (§19.5) ────────────────────
export function getGoroDoubleToolPursuit(phase: number, reach: number): BossComboDef {
  const { combos } = buildGoroCombosAndPhases(reach);
  const id = phase >= 2 ? 'goro_p2_crushing_pursuit' : 'goro_p1_stone_avalanche';
  return combos.find((c) => c.id === id)!;
}

// ─── Helper: Conditional Opener Feint Delay (§15.8 & Appendix) ───────────────
export function shouldGoroDelayOpener(
  hasPerilous: boolean,
  lastHadFeint: boolean,
  rng: () => number = Math.random
): boolean {
  if (hasPerilous || lastHadFeint) return false;
  return rng() < 0.17;
}

// ─── Helper: Phase-Aware Firecracker Resistance (§16.9) ──────────────────────
export function getGoroFirecrackerMultipliers(phase: number): { beastMul: number; poMul: number } {
  return phase >= 2
    ? { beastMul: GORO_P2_FIRECRACKER_BEAST_MUL, poMul: GORO_P2_FIRECRACKER_PO_MUL }
    : { beastMul: GORO_P1_FIRECRACKER_BEAST_MUL, poMul: GORO_P1_FIRECRACKER_PO_MUL };
}
