import type { MoveKey, Pose } from '../../combat/combat';
import type { BossComboDef, BossPhaseTuning } from './bossCombatAI';

export const SUIGETSU_ID = 'mboss_kasumi';
export const SUIGETSU_PERIL_MIN_GAP = 0.7;
export const SUIGETSU_SMOKE_BLIND_DUR = 1.5;
export const SUIGETSU_OPENER_FEINT_DELAY = 0.25;
export const SUIGETSU_SPECIAL_LINK_MIN_GAP = 0.5;
export const SUIGETSU_POST_BLINK_SAFETY = 0.4;
export const SUIGETSU_P3_ORB_COUNT = 3;
export const SUIGETSU_FIRECRACKER_STUN_MUL = 0.45;
export const SUIGETSU_FIRECRACKER_PO_MUL = 0.4;
export const SUIGETSU_LIGHTNING_REVERSAL_PO_MUL = 2.0;

// ─── Reusable 5-DOF Poses tuned for Moon Naginata ────────────────────────────
const P_HORIZ_R_A: Pose = [-0.46, 1.34, 0.1, -2.14, 0.14];
const P_HORIZ_R_B: Pose = [0.34, 1.2, 0.56, 1.56, -0.06];
const P_HORIZ_L_A: Pose = [0.38, 1.36, 0.22, 2.08, 0.12];
const P_HORIZ_L_B: Pose = [-0.42, 1.2, 0.54, -1.68, -0.08];
const P_DIAG_HI_A: Pose = [-0.42, 1.98, -0.04, -1.52, 1.58];
const P_DIAG_LO_B: Pose = [0.36, 0.88, 0.58, 1.48, -0.42];
const P_VERT_HI: Pose = [-0.08, 2.18, -0.14, -0.12, 2.6];
const P_VERT_LO: Pose = [0.06, 0.82, 0.66, 0.1, -0.58];
const P_SLAM_HI: Pose = [-0.2, 2.24, -0.18, -0.18, 2.72];
const P_SLAM_LO: Pose = [0.08, 0.66, 0.76, 0.1, -0.74];
const P_SWEEP_A: Pose = [-0.52, 0.76, 0.12, -2.15, -0.1];
const P_SWEEP_B: Pose = [0.34, 0.68, 0.52, 1.65, -0.2];
const P_THRUST_COIL: Pose = [-0.28, 1.18, -0.36, -0.05, 0.02];
const P_THRUST_OUT: Pose = [-0.06, 1.2, 0.94, 0.02, 0.0];
const P_BOLT_HI: Pose = [0.15, 2.12, -0.15, 0.58, 2.52];
const P_BOLT_LO: Pose = [-0.28, 0.96, 0.66, -1.68, -0.45];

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
export const SUIGETSU_SPECIAL_IDS = [
  'sp_terror_wave',
  'sp_blink_strike',
  'sp_heaven_bolt',
] as const;
export type SuigetsuSpecialId = (typeof SUIGETSU_SPECIAL_IDS)[number];

export interface SuigetsuSpecialDef {
  id: SuigetsuSpecialId;
  name: string;
  phases: number[];
  cooldown: number;
  minRange: number;
  maxRange: number;
  requiresLOS: boolean;
  recoveryMul: number;
  moves: MoveKey[];
}

export const SUIGETSU_SPECIALS: Record<SuigetsuSpecialId, SuigetsuSpecialDef> = {
  sp_terror_wave: {
    id: 'sp_terror_wave',
    name: 'موجة الرعب',
    phases: [2, 3],
    cooldown: 8.4,
    minRange: 0,
    maxRange: 7.4,
    requiresLOS: true,
    recoveryMul: 1.48,
    moves: [
      mkMove(0.76, 0.2, 0.64, P_SLAM_HI, P_SLAM_LO, 42, 0, {
        heavy: true,
        peril: 1,
        isSuigetsuSpecial: true,
        label: 'sp_terror_wave_slam',
      }),
    ],
  },
  sp_blink_strike: {
    id: 'sp_blink_strike',
    name: 'الانتقال الآني',
    phases: [1, 2, 3],
    cooldown: 7.2,
    minRange: 3.2,
    maxRange: 14.0,
    requiresLOS: true,
    recoveryMul: 1.38,
    moves: [
      // Safe naginata lunge after blink (actual teleport happens before attack with 0.4s safety delay!)
      mkMove(0.62, 0.17, 0.62, P_THRUST_COIL, P_THRUST_OUT, 34, 0, {
        peril: 3,
        lunge: 6.4,
        isSuigetsuSpecial: true,
        label: 'sp_blink_strike_thrust',
      }),
    ],
  },
  sp_heaven_bolt: {
    id: 'sp_heaven_bolt',
    name: 'صاعقة السماء',
    phases: [2, 3],
    cooldown: 9.2,
    minRange: 1.2,
    maxRange: 10.5,
    requiresLOS: true,
    recoveryMul: 1.56,
    moves: [
      mkMove(0.84, 0.2, 0.64, P_BOLT_HI, P_BOLT_LO, 46, 0, {
        heavy: true,
        peril: 4,
        lunge: 5.5,
        isSuigetsuSpecial: true,
        label: 'sp_heaven_bolt',
      }),
    ],
  },
};

// ─── 9 Phase-Matched Counters (3 per Phase, unique IDs) ──────────────────────
export const SUIGETSU_COUNTERS: Record<
  | 'p1_bell_reversal' | 'p1_needle_punish' | 'p1_mist_reposition'
  | 'p2_terror_reversal' | 'p2_altar_punish' | 'p2_echo_step'
  | 'p3_thunder_reversal' | 'p3_judgment_punish' | 'p3_tempest_dash',
  BossComboDef
> = {
  p1_bell_reversal: {
    id: 'suigetsu_ctr_p1_bell_reversal',
    name: 'ارتداد الجرس',
    moves: [
      mkMove(0.42, 0.14, 0.46, P_HORIZ_L_A, P_HORIZ_L_B, 23, 22, {
        lunge: 2.8,
        label: 'ctr_p1_bell_rev',
      }),
    ],
    tags: ['counter', 'horizontal', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.5,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.02,
  },
  p1_needle_punish: {
    id: 'suigetsu_ctr_p1_needle_punish',
    name: 'عقاب الإبرة',
    moves: [
      mkMove(0.64, 0.16, 0.56, P_THRUST_COIL, P_THRUST_OUT, 32, 0, {
        peril: 3,
        lunge: 6.2,
        label: 'ctr_p1_needle_punish',
      }),
    ],
    tags: ['counter', 'thrust', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 6.6,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.08,
  },
  p1_mist_reposition: {
    id: 'suigetsu_ctr_p1_mist_reposition',
    name: 'عقاب التراجع الشاحب',
    moves: [
      mkMove(0.44, 0.15, 0.48, P_DIAG_HI_A, P_DIAG_LO_B, 26, 22, {
        lunge: 5.8,
        label: 'ctr_p1_mist_repo',
      }),
    ],
    tags: ['counter', 'gap_close', 'diagonal', 'solo', 'punish'],
    minRange: 1.6,
    maxRange: 7.4,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.06,
  },
  p2_terror_reversal: {
    id: 'suigetsu_ctr_p2_terror_reversal',
    name: 'ارتداد الرعب',
    moves: [
      mkMove(0.56, 0.16, 0.54, P_SWEEP_A, P_SWEEP_B, 30, 0, {
        peril: 2,
        lunge: 3.2,
        label: 'ctr_p2_terror_rev',
      }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.8,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.08,
  },
  p2_altar_punish: {
    id: 'suigetsu_ctr_p2_altar_punish',
    name: 'عقاب المذبح',
    moves: [
      mkMove(0.54, 0.17, 0.58, P_VERT_HI, P_VERT_LO, 34, 30, {
        heavy: true,
        lunge: 3.4,
        label: 'ctr_p2_altar_punish',
      }),
    ],
    tags: ['counter', 'vertical', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.2,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.12,
  },
  p2_echo_step: {
    id: 'suigetsu_ctr_p2_echo_step',
    name: 'خطوة الصدى',
    moves: [
      mkMove(0.58, 0.16, 0.58, P_THRUST_COIL, P_THRUST_OUT, 34, 0, {
        peril: 3,
        lunge: 6.8,
        label: 'ctr_p2_echo_step',
      }),
    ],
    tags: ['counter', 'gap_close', 'thrust', 'solo', 'punish'],
    minRange: 1.6,
    maxRange: 7.8,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.1,
  },
  p3_thunder_reversal: {
    id: 'suigetsu_ctr_p3_thunder_reversal',
    name: 'ارتداد الرعد',
    moves: [
      mkMove(0.75, 0.19, 0.62, P_BOLT_HI, P_BOLT_LO, 44, 0, {
        heavy: true,
        peril: 4,
        lunge: 5.4,
        label: 'ctr_p3_thunder_rev',
      }),
    ],
    tags: ['counter', 'lightning', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 8.0,
    phases: [3],
    weight: 1.0,
    recoveryMul: 1.14,
  },
  p3_judgment_punish: {
    id: 'suigetsu_ctr_p3_judgment_punish',
    name: 'حكم الناغيناتا',
    moves: [
      mkMove(0.48, 0.16, 0.54, P_DIAG_HI_A, P_DIAG_LO_B, 36, 30, {
        heavy: true,
        lunge: 3.6,
        label: 'ctr_p3_judgment_punish',
      }),
    ],
    tags: ['counter', 'diagonal', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.2,
    phases: [3],
    weight: 1.0,
    recoveryMul: 1.08,
  },
  p3_tempest_dash: {
    id: 'suigetsu_ctr_p3_tempest_dash',
    name: 'اندفاع العاصفة',
    moves: [
      mkMove(0.56, 0.16, 0.56, P_THRUST_COIL, P_THRUST_OUT, 36, 0, {
        peril: 3,
        lunge: 7.2,
        label: 'ctr_p3_tempest_dash',
      }),
    ],
    tags: ['counter', 'gap_close', 'thrust', 'solo', 'punish'],
    minRange: 1.6,
    maxRange: 8.4,
    phases: [3],
    weight: 1.0,
    recoveryMul: 1.1,
  },
};

export const SUIGETSU_COUNTER_IDS_BY_PHASE: Record<number, readonly string[]> = {
  1: [
    SUIGETSU_COUNTERS.p1_bell_reversal.id,
    SUIGETSU_COUNTERS.p1_needle_punish.id,
    SUIGETSU_COUNTERS.p1_mist_reposition.id,
  ],
  2: [
    SUIGETSU_COUNTERS.p2_terror_reversal.id,
    SUIGETSU_COUNTERS.p2_altar_punish.id,
    SUIGETSU_COUNTERS.p2_echo_step.id,
  ],
  3: [
    SUIGETSU_COUNTERS.p3_thunder_reversal.id,
    SUIGETSU_COUNTERS.p3_judgment_punish.id,
    SUIGETSU_COUNTERS.p3_tempest_dash.id,
  ],
};

// ─── 15 Approved Combos (EXACTLY 5 per Phase matching protocol table!) ───────
export function buildSuigetsuCombosAndPhases(reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  // ── PHASE 1: Moon Naginata (5 Combos) ──────────────────────────────────────
  const p1Combos: BossComboDef[] = [
    {
      id: 'suigetsu_p1_opening_chant',
      name: 'ترتيلة البداية',
      // light 0.5 -> light 0.346 -> sweep 0.654 (range 0-4.7, 3 branches)
      moves: [
        mkMove(0.5, 0.14, 0.22, P_HORIZ_R_A, P_HORIZ_R_B, 22, 20, { lunge: 2.8, label: 'p1_oc_1' }),
        mkMove(0.346, 0.14, 0.22, P_HORIZ_L_A, P_HORIZ_L_B, 21, 20, { lunge: 2.2, label: 'p1_oc_2' }),
        mkMove(0.654, 0.17, 0.56, P_SWEEP_A, P_SWEEP_B, 28, 0, { peril: 2, lunge: 2.6, label: 'p1_oc_sweep' }),
      ],
      tags: ['opener', 'horizontal', 'sweep', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.9, 4.7),
      phases: [1],
      weight: 1.32,
      recoveryMul: 1.06,
      branches: [
        {
          id: 'suigetsu_oc_def_delay',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.42,
          delayMul: 1.18,
          nextMoves: [mkMove(0.654, 0.17, 0.56, P_SWEEP_A, P_SWEEP_B, 28, 0, { peril: 2, lunge: 2.6, label: 'p1_oc_br_def' })],
        },
        {
          id: 'suigetsu_oc_blk_vert',
          afterStep: 1,
          onOutcome: 'blocked',
          chance: 0.38,
          nextMoves: [mkMove(0.56, 0.17, 0.58, P_VERT_HI, P_VERT_LO, 32, 30, { heavy: true, lunge: 2.8, label: 'p1_oc_br_blk' })],
        },
        {
          id: 'suigetsu_oc_whiff_stop',
          afterStep: 0,
          onOutcome: 'whiff',
          chance: 0.35,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 1.05,
        },
      ],
    },
    {
      id: 'suigetsu_p1_twin_crescents',
      name: 'هلالان متعاكسان',
      // light 0.5 -> light 0.346 (range 0-4.3, 2 branches)
      moves: [
        mkMove(0.5, 0.14, 0.22, P_HORIZ_R_A, P_HORIZ_R_B, 23, 20, { lunge: 2.6, label: 'p1_tc_1' }),
        mkMove(0.346, 0.14, 0.44, P_HORIZ_L_A, P_HORIZ_L_B, 22, 20, { lunge: 2.2, label: 'p1_tc_2' }),
      ],
      tags: ['opener', 'horizontal', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.5, 4.3),
      phases: [1],
      weight: 1.24,
      recoveryMul: 1.0,
      branches: [
        {
          id: 'suigetsu_tc_blk_stop',
          afterStep: 0,
          onOutcome: 'blocked',
          chance: 0.3,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.98,
        },
        {
          id: 'suigetsu_tc_hit_thrust',
          afterStep: 1,
          onOutcome: 'hit',
          distance: 'mid',
          chance: 0.34,
          nextMoves: [mkMove(0.712, 0.16, 0.56, P_THRUST_COIL, P_THRUST_OUT, 32, 0, { peril: 3, lunge: 5.8, label: 'p1_tc_br_thrust' })],
        },
      ],
    },
    {
      id: 'suigetsu_p1_moon_needle',
      name: 'إبرة القمر',
      // thrust 0.712 (range 1.3-6.8, 1 branch)
      moves: [
        mkMove(0.712, 0.16, 0.56, P_THRUST_COIL, P_THRUST_OUT, 34, 0, { peril: 3, lunge: 6.8, label: 'p1_mn_thrust' }),
      ],
      tags: ['thrust', 'gap_close', 'solo'],
      minRange: 1.3,
      maxRange: 6.8,
      phases: [1],
      weight: 1.1,
      recoveryMul: 1.08,
      branches: [
        {
          id: 'suigetsu_mn_close_slash',
          afterStep: 0,
          onOutcome: 'blocked',
          distance: 'close',
          chance: 0.4,
          nextMoves: [mkMove(0.42, 0.14, 0.46, P_HORIZ_R_A, P_HORIZ_R_B, 22, 20, { lunge: 2.0, label: 'p1_mn_br_slash' })],
        },
      ],
    },
    {
      id: 'suigetsu_p1_purifying_circle',
      name: 'دائرة التطهير',
      // light 0.442 -> sweep 0.635 (range 0-4.6)
      moves: [
        mkMove(0.442, 0.14, 0.22, P_DIAG_HI_A, P_DIAG_LO_B, 23, 20, { lunge: 2.6, label: 'p1_pc_1' }),
        mkMove(0.635, 0.17, 0.54, P_SWEEP_A, P_SWEEP_B, 29, 0, { peril: 2, lunge: 2.8, label: 'p1_pc_sweep' }),
      ],
      tags: ['diagonal', 'sweep', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.8, 4.6),
      phases: [1],
      weight: 1.14,
      recoveryMul: 1.04,
    },
    {
      id: 'suigetsu_p1_delayed_precision',
      name: 'الدقة المتأخرة',
      // heavy 0.812 -> slam 0.75 (range 0-4.4)
      moves: [
        mkMove(0.812, 0.17, 0.28, P_VERT_HI, P_VERT_LO, 34, 34, { heavy: true, lunge: 2.8, label: 'p1_dp_heavy' }),
        mkMove(0.75, 0.18, 0.6, P_SLAM_HI, P_SLAM_LO, 40, 0, { heavy: true, peril: 1, lunge: 3.0, label: 'p1_dp_slam' }),
      ],
      tags: ['vertical', 'heavy', 'delayed', 'slam', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.6, 4.4),
      phases: [1],
      weight: 1.02,
      recoveryMul: 1.14,
    },
  ];

  // ── PHASE 2: Terror Waves & Spirit Orbs (5 Combos) ─────────────────────────
  const p2Combos: BossComboDef[] = [
    {
      id: 'suigetsu_p2_temple_echo',
      name: 'صدى المعبد',
      // light 0.404 -> light 0.288 -> sweep 0.577 -> thrust 0.615 (range 0-5.2, 3 branches)
      moves: [
        mkMove(0.404, 0.14, 0.2, P_HORIZ_R_A, P_HORIZ_R_B, 24, 20, { lunge: 3.0, label: 'p2_te_1' }),
        mkMove(0.288, 0.14, 0.2, P_HORIZ_L_A, P_HORIZ_L_B, 23, 20, { lunge: 2.4, label: 'p2_te_2' }),
        mkMove(0.577, 0.16, 0.24, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 2.8, label: 'p2_te_sweep' }),
        mkMove(0.615, 0.16, 0.58, P_THRUST_COIL, P_THRUST_OUT, 36, 0, { peril: 3, lunge: 5.4, label: 'p2_te_thrust' }),
      ],
      tags: ['opener', 'horizontal', 'sweep', 'thrust', 'flurry', 'multi_hit'],
      minRange: 0,
      maxRange: 5.2,
      phases: [2],
      weight: 1.32,
      recoveryMul: 1.12,
      branches: [
        {
          id: 'suigetsu_te_def_stop',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.34,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 1.0,
        },
        {
          id: 'suigetsu_te_blk_delay',
          afterStep: 2,
          onOutcome: 'blocked',
          chance: 0.38,
          delayMul: 1.15,
          nextMoves: [mkMove(0.615, 0.16, 0.58, P_THRUST_COIL, P_THRUST_OUT, 36, 0, { peril: 3, lunge: 5.4, label: 'p2_te_br_thrust' })],
        },
        {
          id: 'suigetsu_te_whiff_stop',
          afterStep: 1,
          onOutcome: 'whiff',
          chance: 0.4,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 1.08,
        },
      ],
    },
    {
      id: 'suigetsu_p2_incense_spiral',
      name: 'دوامة البخور',
      // light 0.385 -> light 0.288 -> slam 0.692 (range 0-5.0)
      moves: [
        mkMove(0.385, 0.14, 0.2, P_DIAG_HI_A, P_DIAG_LO_B, 25, 20, { lunge: 3.0, label: 'p2_is_1' }),
        mkMove(0.288, 0.14, 0.22, P_HORIZ_R_A, P_HORIZ_R_B, 24, 20, { lunge: 2.6, label: 'p2_is_2' }),
        mkMove(0.692, 0.18, 0.6, P_SLAM_HI, P_SLAM_LO, 44, 0, { heavy: true, peril: 1, lunge: 3.4, label: 'p2_is_slam' }),
      ],
      tags: ['diagonal', 'horizontal', 'slam', 'multi_hit'],
      minRange: 0,
      maxRange: 5.0,
      phases: [2],
      weight: 1.2,
      recoveryMul: 1.12,
    },
    {
      id: 'suigetsu_p2_thunder_call',
      name: 'نداء الصاعقة',
      // bolt 0.846 -> light 0.327 (range 1.4-7.2)
      moves: [
        mkMove(0.846, 0.2, 0.28, P_BOLT_HI, P_BOLT_LO, 44, 0, { heavy: true, peril: 4, lunge: 5.8, label: 'p2_tc_bolt' }),
        mkMove(0.327, 0.14, 0.48, P_HORIZ_L_A, P_HORIZ_L_B, 26, 22, { lunge: 3.0, label: 'p2_tc_light' }),
      ],
      tags: ['lightning', 'gap_close', 'multi_hit'],
      minRange: 1.4,
      maxRange: 7.2,
      phases: [2],
      weight: 1.1,
      recoveryMul: 1.1,
    },
    {
      id: 'suigetsu_p2_spirit_lifter',
      name: 'رافعة الأرواح',
      // light 0.346 -> light 0.327 -> sweep 0.577 (range 0-5.2)
      moves: [
        mkMove(0.346, 0.14, 0.2, P_HORIZ_R_A, P_HORIZ_R_B, 24, 20, { lunge: 3.0, label: 'p2_sl_1' }),
        mkMove(0.327, 0.14, 0.22, P_VERT_HI, P_VERT_LO, 26, 22, { lunge: 2.6, label: 'p2_sl_2' }),
        mkMove(0.577, 0.17, 0.56, P_SWEEP_A, P_SWEEP_B, 31, 0, { peril: 2, lunge: 3.2, label: 'p2_sl_sweep' }),
      ],
      tags: ['horizontal', 'vertical', 'sweep', 'multi_hit'],
      minRange: 0,
      maxRange: 5.2,
      phases: [2],
      weight: 1.16,
      recoveryMul: 1.08,
    },
    {
      id: 'suigetsu_p2_altar_lightning',
      name: 'برق المذبح',
      // bolt 0.808 (range 0.8-6.4)
      moves: [
        mkMove(0.808, 0.2, 0.62, P_BOLT_HI, P_BOLT_LO, 46, 0, { heavy: true, peril: 4, lunge: 5.2, label: 'p2_al_bolt' }),
      ],
      tags: ['lightning', 'solo'],
      minRange: 0.8,
      maxRange: 6.4,
      phases: [2],
      weight: 0.98,
      recoveryMul: 1.14,
    },
  ];

  // ── PHASE 3: Sacred Thunder & Triple Orbs (5 Combos) ───────────────────────
  const p3Combos: BossComboDef[] = [
    {
      id: 'suigetsu_p3_frantic_chant',
      name: 'الترتيل المحموم',
      // light 0.346 -> light 0.25 -> light 0.346 -> slam 0.635 (range 0-5.6, 2 branches)
      moves: [
        mkMove(0.346, 0.14, 0.18, P_HORIZ_R_A, P_HORIZ_R_B, 26, 22, { lunge: 3.4, label: 'p3_fc_1' }),
        mkMove(0.25, 0.13, 0.18, P_HORIZ_L_A, P_HORIZ_L_B, 25, 22, { lunge: 2.6, label: 'p3_fc_2' }),
        mkMove(0.346, 0.14, 0.22, P_DIAG_HI_A, P_DIAG_LO_B, 28, 24, { lunge: 2.8, label: 'p3_fc_3' }),
        mkMove(0.635, 0.18, 0.62, P_SLAM_HI, P_SLAM_LO, 47, 0, { heavy: true, peril: 1, lunge: 3.4, label: 'p3_fc_slam' }),
      ],
      tags: ['opener', 'flurry', 'slam', 'multi_hit'],
      minRange: 0,
      maxRange: 5.6,
      phases: [3],
      weight: 1.34,
      recoveryMul: 1.14,
      branches: [
        {
          id: 'suigetsu_fc_def_stop',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.32,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 1.0,
        },
        {
          id: 'suigetsu_fc_blk_delay',
          afterStep: 2,
          onOutcome: 'blocked',
          chance: 0.36,
          delayMul: 1.16,
          nextMoves: [mkMove(0.635, 0.18, 0.62, P_SLAM_HI, P_SLAM_LO, 47, 0, { heavy: true, peril: 1, lunge: 3.4, label: 'p3_fc_br_slam' })],
        },
      ],
    },
    {
      id: 'suigetsu_p3_bell_judgment',
      name: 'دينونة الجرس',
      // bolt 0.769 -> light 0.308 -> slam 0.654 (range 0.8-7.2)
      moves: [
        mkMove(0.769, 0.19, 0.26, P_BOLT_HI, P_BOLT_LO, 46, 0, { heavy: true, peril: 4, lunge: 5.8, label: 'p3_bj_bolt' }),
        mkMove(0.308, 0.14, 0.2, P_HORIZ_R_A, P_HORIZ_R_B, 27, 22, { lunge: 3.0, label: 'p3_bj_light' }),
        mkMove(0.654, 0.18, 0.62, P_SLAM_HI, P_SLAM_LO, 49, 0, { heavy: true, peril: 1, lunge: 3.2, label: 'p3_bj_slam' }),
      ],
      tags: ['lightning', 'slam', 'gap_close', 'multi_hit'],
      minRange: 0.8,
      maxRange: 7.2,
      phases: [3],
      weight: 1.18,
      recoveryMul: 1.18,
    },
    {
      id: 'suigetsu_p3_four_winds_seal',
      name: 'ختم الرياح الأربع',
      // light 0.346 -> light 0.231 -> sweep 0.538 -> thrust 0.577 (range 0-5.6)
      moves: [
        mkMove(0.346, 0.14, 0.18, P_HORIZ_L_A, P_HORIZ_L_B, 26, 22, { lunge: 3.2, label: 'p3_fw_1' }),
        mkMove(0.231, 0.13, 0.18, P_HORIZ_R_A, P_HORIZ_R_B, 25, 22, { lunge: 2.6, label: 'p3_fw_2' }),
        mkMove(0.538, 0.16, 0.22, P_SWEEP_A, P_SWEEP_B, 32, 0, { peril: 2, lunge: 3.0, label: 'p3_fw_sweep' }),
        mkMove(0.577, 0.16, 0.6, P_THRUST_COIL, P_THRUST_OUT, 38, 0, { peril: 3, lunge: 5.8, label: 'p3_fw_thrust' }),
      ],
      tags: ['horizontal', 'sweep', 'thrust', 'flurry', 'multi_hit'],
      minRange: 0,
      maxRange: 5.6,
      phases: [3],
      weight: 1.22,
      recoveryMul: 1.16,
    },
    {
      id: 'suigetsu_p3_silence_before_judgment',
      name: 'السكوت قبل الحكم',
      // heavy 0.635 -> heavy 0.481 (range 0-4.8)
      moves: [
        mkMove(0.635, 0.17, 0.26, P_VERT_HI, P_VERT_LO, 38, 36, { heavy: true, lunge: 3.2, label: 'p3_sj_h1' }),
        mkMove(0.481, 0.17, 0.58, P_DIAG_HI_A, P_DIAG_LO_B, 38, 36, { heavy: true, lunge: 3.0, label: 'p3_sj_h2' }),
      ],
      tags: ['vertical', 'diagonal', 'heavy', 'delayed', 'multi_hit'],
      minRange: 0,
      maxRange: 4.8,
      phases: [3],
      weight: 1.06,
      recoveryMul: 1.12,
    },
    {
      id: 'suigetsu_p3_pillar_of_heaven',
      name: 'عمود السماء',
      // light 0.327 -> bolt 0.75 (range 0-6.0)
      moves: [
        mkMove(0.327, 0.14, 0.22, P_DIAG_HI_A, P_DIAG_LO_B, 28, 22, { lunge: 3.0, label: 'p3_ph_light' }),
        mkMove(0.75, 0.2, 0.64, P_BOLT_HI, P_BOLT_LO, 49, 0, { heavy: true, peril: 4, lunge: 5.6, label: 'p3_ph_bolt' }),
      ],
      tags: ['diagonal', 'lightning', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: 6.0,
      phases: [3],
      weight: 1.12,
      recoveryMul: 1.18,
    },
  ];

  const allCounters = Object.values(SUIGETSU_COUNTERS);
  const combos: BossComboDef[] = [...p1Combos, ...p2Combos, ...p3Combos, ...allCounters];

  const phases: BossPhaseTuning[] = [
    {
      phase: 1,
      aggressionMul: 0.96,
      recoveryMul: 1.02,
      posturePressureMul: 1.0,
      defensiveFreqDelta: 0.02,
      normalBlockDelta: 0.04,
      perfectDeflectDelta: -0.02,
      defenseCdMul: 1.0,
      comboIds: p1Combos.map((c) => c.id),
    },
    {
      phase: 2,
      aggressionMul: 1.12,
      recoveryMul: 0.94,
      posturePressureMul: 1.12,
      defensiveFreqDelta: -0.02,
      normalBlockDelta: -0.04,
      perfectDeflectDelta: 0.04,
      defenseCdMul: 0.94,
      comboIds: p2Combos.map((c) => c.id),
    },
    {
      phase: 3,
      aggressionMul: 1.24,
      recoveryMul: 0.88,
      posturePressureMul: 1.22,
      defensiveFreqDelta: -0.06,
      normalBlockDelta: -0.06,
      perfectDeflectDelta: 0.07,
      defenseCdMul: 0.88,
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
export function getSuigetsuCounterComboId(phase: number, lastCounterId?: string): string {
  const pool = SUIGETSU_COUNTER_IDS_BY_PHASE[phase <= 1 ? 1 : phase === 2 ? 2 : 3];
  for (const id of pool) {
    if (id !== lastCounterId) return id;
  }
  return pool[0];
}

// ─── Special Selection with Cooldowns, LOS & Anti-Repeat ─────────────────────
export function selectSuigetsuSpecial(
  phase: number,
  distance: number,
  hasLOS: boolean,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  rng: () => number = Math.random
): SuigetsuSpecialDef | null {
  if (!hasLOS) return null;
  const eligible = SUIGETSU_SPECIAL_IDS
    .map((id) => SUIGETSU_SPECIALS[id])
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

// ─── Signature «ثلاث دقات»: Bell Chime Count Matches Major Combo Length ─────
export function getSuigetsuBellChimeCount(combo: BossComboDef): number {
  return combo.moves.length >= 3 ? combo.moves.length : 0;
}

// ─── Safe Blink Destination (Inside Arena & NEVER Directly Behind Player) ───
export function pickSuigetsuBlinkDest(
  foeX: number,
  foeZ: number,
  playerX: number,
  playerZ: number,
  playerYaw: number,
  arena: [number, number, number, number] | undefined,
  sideDir: -1 | 1,
  dist = 4.6
): { x: number; z: number } {
  const to = Math.atan2(playerX - foeX, playerZ - foeZ);
  const pFx = Math.sin(playerYaw);
  const pFz = Math.cos(playerYaw);
  const candidates: number[] = [
    to + Math.PI * 0.5 * sideDir,
    to - Math.PI * 0.5 * sideDir,
    to + Math.PI * 0.25 * sideDir,
    to - Math.PI * 0.25 * sideDir,
  ];
  for (const ang of candidates) {
    let bx = foeX + Math.sin(ang) * dist;
    let bz = foeZ + Math.cos(ang) * dist;
    if (arena) {
      bx = Math.max(arena[0] + 1.1, Math.min(arena[1] - 1.1, bx));
      bz = Math.max(arena[2] + 1.1, Math.min(arena[3] - 1.1, bz));
    }
    const dx = bx - playerX;
    const dz = bz - playerZ;
    const dLen = Math.hypot(dx, dz) || 1;
    // Dot with player's forward vector: if < -0.25, destination is directly behind the player!
    if ((dx * pFx + dz * pFz) / dLen >= -0.25) {
      return { x: bx, z: bz };
    }
  }
  // Fallback: stay lateral in front of player inside arena
  let fx = playerX + pFx * 4.5;
  let fz = playerZ + pFz * 4.5;
  if (arena) {
    fx = Math.max(arena[0] + 1.1, Math.min(arena[1] - 1.1, fx));
    fz = Math.max(arena[2] + 1.1, Math.min(arena[3] - 1.1, fz));
  }
  return { x: fx, z: fz };
}

// ─── Protocol §19.5: Double Prosthetic Tool Pursuit ──────────────────────────
export function getSuigetsuDoubleToolPursuit(phase: number, reach: number): BossComboDef {
  const { combos } = buildSuigetsuCombosAndPhases(reach);
  const targetId =
    phase >= 3
      ? 'suigetsu_p3_bell_judgment'
      : phase === 2
        ? 'suigetsu_p2_thunder_call'
        : 'suigetsu_p1_moon_needle';
  return combos.find((c) => c.id === targetId) || combos[0];
}

// ─── Protocol Appendix: Conditional Opener Feint Delay (+0.25s) ──────────────
export function shouldSuigetsuDelayOpener(
  hasPerilous: boolean,
  hasBolt: boolean,
  lastHadFeint: boolean,
  rng: () => number = Math.random
): boolean {
  if (hasPerilous || hasBolt || lastHadFeint) return false;
  return rng() < 0.22;
}
