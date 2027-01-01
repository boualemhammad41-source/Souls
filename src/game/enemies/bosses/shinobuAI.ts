import type { MoveKey, Pose } from '../../combat/combat';
import type { BossComboDef, BossPhaseTuning } from './bossCombatAI';

export const SHINOBU_ID = 'mboss_takehara';
export const SHINOBU_PERIL_MIN_GAP = 0.7;
export const SHINOBU_SMOKE_BLIND_DUR = 1.5;
export const SHINOBU_OPENER_FEINT_DELAY = 0.25;
export const SHINOBU_SPECIAL_LINK_MIN_GAP = 0.5;
export const SHINOBU_MAX_RHYTHM_SHIFTS = 1;
export const SHINOBU_COMBO_POISON_CAP = 52;
export const SHINOBU_SHADOW_POSTURE_GATE = 0.5;
export const SHINOBU_VANISH_EXPOSE_WINDOW = 3.0;
export const SHINOBU_FIRECRACKER_EXPOSE_MUL = 1.45;

// ─── Reusable 5-DOF Poses tuned for Twin Emerald Mist Blades ─────────────────
const P_SL_A: Pose = [-0.5, 1.4, 0.1, -2.2, 0.2];
const P_SL_B: Pose = [0.25, 1.2, 0.45, 1.4, -0.1];
const P_SR_A: Pose = [0.25, 1.4, 0.3, 2.0, 0.1];
const P_SR_B: Pose = [-0.4, 1.2, 0.4, -1.5, -0.1];
const P_SLm_A: Pose = [0.5, 1.4, 0.1, 2.2, 0.2];
const P_SLm_B: Pose = [-0.25, 1.2, 0.45, -1.4, -0.1];
const P_OHm_A: Pose = [0.15, 1.9, 0.0, -0.1, 2.3];
const P_OHm_B: Pose = [0.15, 1.0, 0.55, 0.08, -0.35];
const P_DUAL_X_A: Pose = [-0.55, 1.45, 0.1, -2.1, 0.25];
const P_DUAL_X_B: Pose = [0.3, 1.1, 0.55, 1.4, -0.15];
const P_SWEEP_A: Pose = [-0.5, 0.75, 0.1, -2.1, -0.1];
const P_SWEEP_B: Pose = [0.3, 0.65, 0.5, 1.6, -0.2];
const P_STAB_COIL: Pose = [-0.3, 1.2, -0.3, 0.0, 0.0];
const P_STAB_OUT: Pose = [-0.1, 1.2, 0.8, 0.0, 0.0];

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
export const SHINOBU_SPECIAL_IDS = [
  'sp_mist_vanish',
  'sp_venom_flask',
  'sp_shadow_dance',
] as const;
export type ShinobuSpecialId = (typeof SHINOBU_SPECIAL_IDS)[number];

export interface ShinobuSpecialDef {
  id: ShinobuSpecialId;
  name: string;
  phases: number[];
  cooldown: number;
  minRange: number;
  maxRange: number;
  requiresLOS: boolean;
  requiresMinPostureRatio?: number;
  recoveryMul: number;
  moves: MoveKey[];
}

export const SHINOBU_SPECIALS: Record<ShinobuSpecialId, ShinobuSpecialDef> = {
  sp_mist_vanish: {
    id: 'sp_mist_vanish',
    name: 'الاختفاء',
    phases: [1, 2, 3],
    cooldown: 5.4,
    minRange: 3.2,
    maxRange: 14.0,
    requiresLOS: true,
    recoveryMul: 1.35,
    moves: [
      mkMove(0.42, 0.16, 0.56, P_DUAL_X_A, P_DUAL_X_B, 25, 22, {
        m: 2,
        lunge: 4.4,
        isShinobuSpecial: true,
        label: 'sp_mist_vanish_cross',
      }),
    ],
  },
  sp_venom_flask: {
    id: 'sp_venom_flask',
    name: 'قارورة السم',
    phases: [1, 2, 3],
    cooldown: 4.4,
    minRange: 4.5,
    maxRange: 17.0,
    requiresLOS: true,
    recoveryMul: 1.25,
    moves: [
      // Engine initiates aimKind = 'venom' arcing flask toss (0.58s telegraph, never mid-combo)
      mkMove(0.58, 0.14, 0.56, P_SR_A, P_SR_B, 18, 15, {
        isShinobuSpecial: true,
        label: 'sp_venom_flask_throw',
      }),
    ],
  },
  sp_shadow_dance: {
    id: 'sp_shadow_dance',
    name: 'رقصة الألف ظل',
    phases: [3],
    cooldown: 9.2,
    minRange: 1.8,
    maxRange: 8.5,
    requiresLOS: true,
    // Protocol §17.7: ★ لا ظلال قبل 50% اتزان
    requiresMinPostureRatio: SHINOBU_SHADOW_POSTURE_GATE,
    recoveryMul: 1.45,
    moves: [
      mkMove(0.56, 0.18, 0.56, P_DUAL_X_A, P_DUAL_X_B, 29, 26, {
        heavy: true,
        m: 2,
        lunge: 5.4,
        isShinobuSpecial: true,
        label: 'sp_shadow_dance_ambush',
      }),
    ],
  },
};

// ─── 9 Phase-Matched Counters (3 per Phase, unique IDs) ──────────────────────
export const SHINOBU_COUNTERS: Record<
  | 'p1_mist_cut' | 'p1_leaf_sweep' | 'p1_viper_stab'
  | 'p2_jade_cross' | 'p2_toxic_sweep' | 'p2_phantom_stab'
  | 'p3_shadow_flurry' | 'p3_shadow_sweep' | 'p3_thousand_stab',
  BossComboDef
> = {
  p1_mist_cut: {
    id: 'shinobu_ctr_p1_mist_cut',
    name: 'قطع الضباب المرتد',
    moves: [
      mkMove(0.29, 0.13, 0.36, P_SLm_A, P_SLm_B, 21, 20, { m: 1, lunge: 2.8, label: 'ctr_p1_mist_cut' }),
    ],
    tags: ['counter', 'horizontal', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.0,
    phases: [1],
    weight: 1.0,
    recoveryMul: 0.96,
  },
  p1_leaf_sweep: {
    id: 'shinobu_ctr_p1_leaf_sweep',
    name: 'كسحة الأوراق المرتدة',
    moves: [
      mkMove(0.532, 0.17, 0.54, P_SWEEP_A, P_SWEEP_B, 28, 0, { peril: 2, lunge: 2.8, label: 'ctr_p1_leaf_sweep' }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.2,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.02,
  },
  p1_viper_stab: {
    id: 'shinobu_ctr_p1_viper_stab',
    name: 'وخزة الأفعى المرتدة',
    moves: [
      mkMove(0.56, 0.16, 0.56, P_STAB_COIL, P_STAB_OUT, 32, 0, { peril: 3, lunge: 6.2, label: 'ctr_p1_viper_stab' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 1.0,
    maxRange: 6.4,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.04,
  },
  p2_jade_cross: {
    id: 'shinobu_ctr_p2_jade_cross',
    name: 'تقاطع اليشم المرتد',
    moves: [
      mkMove(0.323, 0.16, 0.44, P_DUAL_X_A, P_DUAL_X_B, 26, 36, { heavy: true, m: 2, lunge: 3.6, label: 'ctr_p2_jade_cross' }),
    ],
    tags: ['counter', 'heavy', 'finisher', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.6,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.94,
  },
  p2_toxic_sweep: {
    id: 'shinobu_ctr_p2_toxic_sweep',
    name: 'كسحة السم المرتدة',
    moves: [
      mkMove(0.468, 0.17, 0.54, P_SWEEP_A, P_SWEEP_B, 29, 0, { peril: 2, lunge: 3.2, label: 'ctr_p2_toxic_sweep' }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.4,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.98,
  },
  p2_phantom_stab: {
    id: 'shinobu_ctr_p2_phantom_stab',
    name: 'طعنة الشبح المرتدة',
    moves: [
      mkMove(0.516, 0.16, 0.54, P_STAB_COIL, P_STAB_OUT, 34, 0, { peril: 3, lunge: 6.8, label: 'ctr_p2_phantom_stab' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 6.6,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.0,
  },
  p3_shadow_flurry: {
    id: 'shinobu_ctr_p3_shadow_flurry',
    name: 'تقاطع الظلال المرتد',
    moves: [
      mkMove(0.29, 0.16, 0.42, P_DUAL_X_A, P_DUAL_X_B, 28, 38, { heavy: true, m: 2, lunge: 4.2, label: 'ctr_p3_shadow_flurry' }),
    ],
    tags: ['counter', 'heavy', 'finisher', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.8,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.9,
  },
  p3_shadow_sweep: {
    id: 'shinobu_ctr_p3_shadow_sweep',
    name: 'كسحة الظل المرتدة',
    moves: [
      mkMove(0.468, 0.17, 0.52, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.6, label: 'ctr_p3_shadow_sweep' }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.6,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.94,
  },
  p3_thousand_stab: {
    id: 'shinobu_ctr_p3_thousand_stab',
    name: 'طعنة الألف ظل المرتدة',
    moves: [
      mkMove(0.48, 0.16, 0.54, P_STAB_COIL, P_STAB_OUT, 36, 0, { peril: 3, lunge: 7.4, label: 'ctr_p3_thousand_stab' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 7.0,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.96,
  },
};

export const SHINOBU_COUNTER_IDS_BY_PHASE: Record<number, readonly string[]> = {
  1: [
    SHINOBU_COUNTERS.p1_mist_cut.id,
    SHINOBU_COUNTERS.p1_leaf_sweep.id,
    SHINOBU_COUNTERS.p1_viper_stab.id,
  ],
  2: [
    SHINOBU_COUNTERS.p2_jade_cross.id,
    SHINOBU_COUNTERS.p2_toxic_sweep.id,
    SHINOBU_COUNTERS.p2_phantom_stab.id,
  ],
  3: [
    SHINOBU_COUNTERS.p3_shadow_flurry.id,
    SHINOBU_COUNTERS.p3_shadow_sweep.id,
    SHINOBU_COUNTERS.p3_thousand_stab.id,
  ],
};

// ─── 15 Approved Combos (5 per Phase: P1 & P2 exact §4 table, P3 = moves3) ───
export function buildShinobuCombosAndPhases(reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  // ── PHASE 1: Twin Bamboo Blades (5 Combos matching §4 Table) ────────────────
  const p1Combos: BossComboDef[] = [
    {
      id: 'shinobu_p1_three_stabs',
      name: 'ثلاث وخزات',
      // خفيفة 0.339 <- خفيفة 0.194 <- خفيفة 0.21 (0-3.9م, 3 فروع)
      moves: [
        mkMove(0.339, 0.12, 0.34, P_SL_A, P_SL_B, 18, 20, { lunge: 3.5, label: 'p1_3s_1' }),
        mkMove(0.194, 0.12, 0.34, P_SLm_A, P_SLm_B, 18, 20, { m: 1, lunge: 2.4, label: 'p1_3s_2' }),
        mkMove(0.21, 0.12, 0.42, P_SR_A, P_SR_B, 20, 20, { lunge: 2.6, label: 'p1_3s_3' }),
      ],
      tags: ['opener', 'flurry', 'light', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.9, 3.9),
      phases: [1],
      weight: 1.35,
      recoveryMul: 0.94,
      branches: [
        {
          id: 'shinobu_3s_def_delay',
          afterStep: 0,
          onOutcome: 'deflected',
          chance: 0.38,
          delayMul: 1.24,
          nextMoves: [mkMove(0.226, 0.12, 0.38, P_SLm_A, P_SLm_B, 19, 20, { m: 1, lunge: 2.4, label: 'p1_3s_br_def' })],
        },
        {
          id: 'shinobu_3s_blk_stop',
          afterStep: 1,
          onOutcome: 'blocked',
          chance: 0.34,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.92,
        },
        {
          id: 'shinobu_3s_air_heavy',
          afterStep: 0,
          onOutcome: 'any',
          requiresAirborne: true,
          chance: 0.56,
          nextMoves: [mkMove(0.323, 0.15, 0.42, P_OHm_A, P_OHm_B, 26, 36, { heavy: true, m: 1, lunge: 3.0, label: 'p1_3s_br_air' })],
        },
      ],
    },
    {
      id: 'shinobu_p1_mist_scissors',
      name: 'مقص الضباب',
      // خفيفة 0.339 <- خفيفة 0.226 <- ثقيلة 0.355 (0-3.5م, 2 فرعان)
      moves: [
        mkMove(0.339, 0.12, 0.34, P_SLm_A, P_SLm_B, 19, 20, { m: 1, lunge: 2.8, label: 'p1_ms_1' }),
        mkMove(0.226, 0.12, 0.34, P_SR_A, P_SR_B, 19, 20, { lunge: 2.4, label: 'p1_ms_2' }),
        mkMove(0.355, 0.18, 0.46, P_DUAL_X_A, P_DUAL_X_B, 26, 40, { heavy: true, m: 2, lunge: 3.4, label: 'p1_ms_heavy' }),
      ],
      tags: ['opener', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.5, 3.5),
      phases: [1],
      weight: 1.28,
      recoveryMul: 0.96,
      branches: [
        {
          id: 'shinobu_ms_blk_sweep',
          afterStep: 1,
          onOutcome: 'blocked',
          chance: 0.35,
          nextMoves: [mkMove(0.532, 0.17, 0.54, P_SWEEP_A, P_SWEEP_B, 28, 0, { peril: 2, lunge: 2.8, label: 'p1_ms_br_blk' })],
        },
        {
          id: 'shinobu_ms_whiff_stop',
          afterStep: 0,
          onOutcome: 'whiff',
          chance: 0.42,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.94,
        },
      ],
    },
    {
      id: 'shinobu_p1_viper_bite',
      name: 'لدغة الأفعى',
      // طعنة 0.597 (1.3-6.0م, 1 فرع)
      moves: [
        mkMove(0.597, 0.16, 0.56, P_STAB_COIL, P_STAB_OUT, 32, 0, { peril: 3, lunge: 6.4, label: 'p1_vb_thrust' }),
      ],
      tags: ['thrust', 'gap_close', 'solo'],
      minRange: 1.3,
      maxRange: 6.0,
      phases: [1],
      weight: 1.08,
      recoveryMul: 1.04,
      branches: [
        {
          id: 'shinobu_vb_hit_follow',
          afterStep: 0,
          onOutcome: 'hit',
          chance: 0.45,
          nextMoves: [mkMove(0.242, 0.12, 0.4, P_SLm_A, P_SLm_B, 20, 20, { m: 1, lunge: 2.4, label: 'p1_vb_br_follow' })],
        },
      ],
    },
    {
      id: 'shinobu_p1_leaf_sickle',
      name: 'منجل الأوراق',
      // خفيفة 0.371 <- كاسحة 0.532 (0-3.8م, 0 فروع)
      moves: [
        mkMove(0.371, 0.12, 0.34, P_SL_A, P_SL_B, 19, 20, { lunge: 2.8, label: 'p1_ls_1' }),
        mkMove(0.532, 0.17, 0.56, P_SWEEP_A, P_SWEEP_B, 28, 0, { peril: 2, lunge: 3.0, label: 'p1_ls_sweep' }),
      ],
      tags: ['horizontal', 'sweep', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.8, 3.8),
      phases: [1],
      weight: 1.14,
      recoveryMul: 1.0,
    },
    {
      id: 'shinobu_p1_venom_stillness',
      name: 'السكون السام',
      // ثقيلة 0.617 <- خفيفة 0.339 (0-3.6م, 0 فروع)
      moves: [
        mkMove(0.617, 0.18, 0.42, P_DUAL_X_A, P_DUAL_X_B, 28, 40, { heavy: true, m: 2, lunge: 3.2, label: 'p1_vs_heavy' }),
        mkMove(0.339, 0.12, 0.42, P_OHm_A, P_OHm_B, 22, 20, { m: 1, lunge: 2.4, label: 'p1_vs_light' }),
      ],
      tags: ['heavy', 'delayed', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.6, 3.6),
      phases: [1],
      weight: 1.06,
      recoveryMul: 1.02,
    },
  ];

  // ── PHASE 2: Emerald Venom Flash (5 Combos matching §4 Table) ───────────────
  const p2Combos: BossComboDef[] = [
    {
      id: 'shinobu_p2_four_fangs',
      name: 'أربعة أنياب',
      // خفيفة 0.29 <- خفيفة 0.177 <- خفيفة 0.177 <- ثقيلة 0.339 (0-4.4م, 3 فروع)
      moves: [
        mkMove(0.29, 0.12, 0.34, P_SL_A, P_SL_B, 20, 20, { lunge: 3.8, label: 'p2_4f_1' }),
        mkMove(0.177, 0.12, 0.34, P_SLm_A, P_SLm_B, 20, 20, { m: 1, lunge: 2.4, label: 'p2_4f_2' }),
        mkMove(0.177, 0.12, 0.34, P_SR_A, P_SR_B, 20, 20, { lunge: 2.4, label: 'p2_4f_3' }),
        mkMove(0.339, 0.18, 0.46, P_DUAL_X_A, P_DUAL_X_B, 28, 40, { heavy: true, m: 2, lunge: 3.8, label: 'p2_4f_heavy' }),
      ],
      tags: ['opener', 'flurry', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.4, 4.4),
      phases: [2],
      weight: 1.38,
      recoveryMul: 0.9,
      branches: [
        {
          id: 'shinobu_4f_def_stop',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.32,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.88,
        },
        {
          id: 'shinobu_4f_blk_thrust',
          afterStep: 2,
          onOutcome: 'blocked',
          chance: 0.34,
          nextMoves: [mkMove(0.516, 0.16, 0.56, P_STAB_COIL, P_STAB_OUT, 34, 0, { peril: 3, lunge: 6.4, label: 'p2_4f_br_blk' })],
        },
        {
          id: 'shinobu_4f_whiff_delay',
          afterStep: 2,
          onOutcome: 'whiff',
          chance: 0.36,
          delayMul: 1.22,
          nextMoves: [mkMove(0.339, 0.18, 0.46, P_DUAL_X_A, P_DUAL_X_B, 28, 40, { heavy: true, m: 2, lunge: 3.8, label: 'p2_4f_br_whiff' })],
        },
      ],
    },
    {
      id: 'shinobu_p2_leaf_vortex',
      name: 'دوامة الأوراق',
      // خفيفة 0.323 <- خفيفة 0.242 <- كاسحة 0.468 (0-4.2م, 0 فروع)
      moves: [
        mkMove(0.323, 0.12, 0.34, P_SLm_A, P_SLm_B, 21, 20, { m: 1, lunge: 3.0, label: 'p2_lv_1' }),
        mkMove(0.242, 0.12, 0.34, P_SR_A, P_SR_B, 21, 20, { lunge: 2.6, label: 'p2_lv_2' }),
        mkMove(0.468, 0.17, 0.56, P_SWEEP_A, P_SWEEP_B, 29, 0, { peril: 2, lunge: 3.4, label: 'p2_lv_sweep' }),
      ],
      tags: ['flurry', 'sweep', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.2, 4.2),
      phases: [2],
      weight: 1.22,
      recoveryMul: 0.92,
    },
    {
      id: 'shinobu_p2_phantom_pursuit',
      name: 'مطاردة الشبح',
      // ثقيلة 0.403 <- خفيفة 0.274 <- طعنة 0.532 (1.4-6.4م, 0 فروع)
      moves: [
        mkMove(0.403, 0.17, 0.44, P_DUAL_X_A, P_DUAL_X_B, 26, 40, { heavy: true, m: 2, lunge: 5.8, label: 'p2_pp_heavy' }),
        mkMove(0.274, 0.12, 0.34, P_SL_A, P_SL_B, 22, 20, { lunge: 3.0, label: 'p2_pp_light' }),
        mkMove(0.532, 0.16, 0.56, P_STAB_COIL, P_STAB_OUT, 34, 0, { peril: 3, lunge: 7.0, label: 'p2_pp_thrust' }),
      ],
      tags: ['heavy', 'thrust', 'gap_close', 'multi_hit'],
      minRange: 1.4,
      maxRange: 6.4,
      phases: [2],
      weight: 1.18,
      recoveryMul: 0.96,
    },
    {
      id: 'shinobu_p2_bird_snipe',
      name: 'قنص الطائر',
      // خفيفة 0.29 <- خفيفة 0.274 <- ثقيلة 0.323 (0-4.4م, 0 فروع)
      moves: [
        mkMove(0.29, 0.12, 0.34, P_SL_A, P_SL_B, 21, 20, { lunge: 3.2, label: 'p2_bs_1' }),
        mkMove(0.274, 0.12, 0.34, P_SLm_A, P_SLm_B, 22, 20, { m: 1, lunge: 2.8, label: 'p2_bs_2' }),
        mkMove(0.323, 0.17, 0.46, P_OHm_A, P_OHm_B, 28, 40, { heavy: true, m: 1, lunge: 3.2, label: 'p2_bs_heavy' }),
      ],
      tags: ['horizontal', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.4, 4.4),
      phases: [2],
      weight: 1.16,
      recoveryMul: 0.92,
    },
    {
      id: 'shinobu_p2_jade_fang',
      name: 'ناب اليشم',
      // طعنة 0.516 (0.8-5.6م, 0 فروع)
      moves: [
        mkMove(0.516, 0.16, 0.56, P_STAB_COIL, P_STAB_OUT, 34, 0, { peril: 3, lunge: 6.8, label: 'p2_jf_thrust' }),
      ],
      tags: ['thrust', 'gap_close', 'solo'],
      minRange: 0.8,
      maxRange: 5.6,
      phases: [2],
      weight: 1.04,
      recoveryMul: 0.98,
    },
  ];

  // ── PHASE 3: Dance of a Thousand Shadows (5 Combos aligned with moves3) ───────
  const p3Combos: BossComboDef[] = [
    {
      id: 'shinobu_p3_five_mist_stabs',
      name: 'خمس طعنات الضباب',
      // moves3[0]: 0.28 -> 0.18 -> 0.18 -> 0.18 -> DUAL_X 0.36
      moves: [
        mkMove(0.28, 0.12, 0.34, P_SL_A, P_SL_B, 22, 20, { lunge: 4.5, label: 'p3_5m_1' }),
        mkMove(0.18, 0.12, 0.34, P_SLm_A, P_SLm_B, 22, 20, { m: 1, lunge: 2.6, label: 'p3_5m_2' }),
        mkMove(0.18, 0.12, 0.34, P_SR_A, P_SR_B, 22, 20, { lunge: 2.6, label: 'p3_5m_3' }),
        mkMove(0.18, 0.12, 0.34, P_SLm_A, P_SLm_B, 22, 20, { m: 1, lunge: 2.6, label: 'p3_5m_4' }),
        mkMove(0.36, 0.18, 0.46, P_DUAL_X_A, P_DUAL_X_B, 30, 40, { heavy: true, m: 2, lunge: 4.0, label: 'p3_5m_cross' }),
      ],
      tags: ['opener', 'flurry', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.8, 4.8),
      phases: [3],
      weight: 1.4,
      recoveryMul: 0.88,
      branches: [
        {
          id: 'shinobu_5m_def_stop',
          afterStep: 2,
          onOutcome: 'deflected',
          chance: 0.3,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.86,
        },
        {
          id: 'shinobu_5m_blk_thrust',
          afterStep: 3,
          onOutcome: 'blocked',
          chance: 0.36,
          nextMoves: [mkMove(0.48, 0.16, 0.54, P_STAB_COIL, P_STAB_OUT, 36, 0, { peril: 3, lunge: 7.0, label: 'p3_5m_br_blk' })],
        },
      ],
    },
    {
      id: 'shinobu_p3_toxic_shadow_vortex',
      name: 'دوامة الظل السام',
      // moves3[1]: bSweep 0.56 -> bThrust 0.58
      moves: [
        mkMove(0.56, 0.17, 0.44, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.4, label: 'p3_tsv_sweep' }),
        mkMove(0.58, 0.16, 0.56, P_STAB_COIL, P_STAB_OUT, 36, 0, { peril: 3, lunge: 7.2, label: 'p3_tsv_thrust' }),
      ],
      tags: ['sweep', 'thrust', 'gap_close', 'multi_hit'],
      minRange: 0,
      maxRange: 5.4,
      phases: [3],
      weight: 1.24,
      recoveryMul: 0.94,
    },
    {
      id: 'shinobu_p3_jade_intersection',
      name: 'تقاطع اليشم',
      // moves3[2]: DUAL_X 0.36 -> OHm 0.30
      moves: [
        mkMove(0.36, 0.18, 0.42, P_DUAL_X_A, P_DUAL_X_B, 29, 40, { heavy: true, m: 2, lunge: 4.0, label: 'p3_ji_cross' }),
        mkMove(0.3, 0.14, 0.44, P_OHm_A, P_OHm_B, 26, 28, { m: 1, lunge: 3.0, label: 'p3_ji_ohm' }),
      ],
      tags: ['heavy', 'delayed', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: 4.4,
      phases: [3],
      weight: 1.18,
      recoveryMul: 0.9,
    },
    {
      id: 'shinobu_p3_bamboo_cyclone',
      name: 'إعصار الخيزران',
      // light 0.30 -> light 0.22 -> sweep 0.468
      moves: [
        mkMove(0.3, 0.12, 0.34, P_SL_A, P_SL_B, 23, 20, { lunge: 3.6, label: 'p3_bc_1' }),
        mkMove(0.22, 0.12, 0.34, P_SLm_A, P_SLm_B, 23, 20, { m: 1, lunge: 2.8, label: 'p3_bc_2' }),
        mkMove(0.468, 0.17, 0.54, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.6, label: 'p3_bc_sweep' }),
      ],
      tags: ['flurry', 'sweep', 'multi_hit'],
      minRange: 0,
      maxRange: 4.8,
      phases: [3],
      weight: 1.2,
      recoveryMul: 0.9,
    },
    {
      id: 'shinobu_p3_shadow_fang',
      name: 'ناب الظلال',
      // thrust 0.48 (gap close)
      moves: [
        mkMove(0.48, 0.16, 0.54, P_STAB_COIL, P_STAB_OUT, 36, 0, { peril: 3, lunge: 7.4, label: 'p3_sf_thrust' }),
      ],
      tags: ['thrust', 'gap_close', 'solo'],
      minRange: 0.8,
      maxRange: 6.2,
      phases: [3],
      weight: 1.06,
      recoveryMul: 0.94,
    },
  ];

  const allCounters = Object.values(SHINOBU_COUNTERS);
  const combos: BossComboDef[] = [...p1Combos, ...p2Combos, ...p3Combos, ...allCounters];

  const phases: BossPhaseTuning[] = [
    {
      phase: 1,
      aggressionMul: 1.0,
      recoveryMul: 0.96,
      posturePressureMul: 1.0,
      defensiveFreqDelta: -0.02,
      normalBlockDelta: 0.0,
      perfectDeflectDelta: -0.02,
      defenseCdMul: 1.0,
      comboIds: p1Combos.map((c) => c.id),
    },
    {
      phase: 2,
      aggressionMul: 1.14,
      recoveryMul: 0.88,
      posturePressureMul: 1.12,
      defensiveFreqDelta: 0.0,
      normalBlockDelta: -0.04,
      perfectDeflectDelta: 0.04,
      defenseCdMul: 0.92,
      comboIds: p2Combos.map((c) => c.id),
    },
    {
      phase: 3,
      aggressionMul: 1.26,
      recoveryMul: 0.82,
      posturePressureMul: 1.22,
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
export function getShinobuCounterComboId(phase: number, lastCounterId?: string): string {
  const clamped = phase >= 3 ? 3 : phase === 2 ? 2 : 1;
  const pool = SHINOBU_COUNTER_IDS_BY_PHASE[clamped];
  for (const id of pool) {
    if (id !== lastCounterId) return id;
  }
  return pool[0];
}

// ─── Special Selection with Posture Gate, Cooldowns, LOS & Anti-Repeat ───────
export function selectShinobuSpecial(
  phase: number,
  distance: number,
  enemyPoRatio: number,
  hasLOS: boolean,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  lastBlinked: boolean,
  rng: () => number = Math.random
): ShinobuSpecialDef | null {
  if (!hasLOS) return null;
  const eligible = SHINOBU_SPECIAL_IDS
    .map((id) => SHINOBU_SPECIALS[id])
    .filter((sp) => {
      if (!sp.phases.includes(phase)) return false;
      if (sp.id === lastSpecialId) return false;
      if (sp.id === 'sp_mist_vanish' && lastBlinked) return false;
      if (sp.requiresMinPostureRatio !== undefined && enemyPoRatio < sp.requiresMinPostureRatio) return false;
      if ((cooldowns[sp.id] || 0) > 0) return false;
      if (distance < sp.minRange || distance > sp.maxRange) return false;
      return true;
    });
  if (!eligible.length) return null;
  return eligible[Math.floor(rng() * eligible.length) % eligible.length];
}

// ─── Safe Blink Destination & Signature «أثر الخيزران» Direction Read ─────────
export function pickShinobuBlinkDest(
  foeX: number,
  foeZ: number,
  playerX: number,
  playerZ: number,
  playerYaw: number,
  arena: [number, number, number, number] | undefined,
  sideDir: -1 | 1,
  dist = 4.6
): { x: number; z: number; dirLabel: string } {
  const to = Math.atan2(playerX - foeX, playerZ - foeZ);
  const pFx = Math.sin(playerYaw);
  const pFz = Math.cos(playerYaw);
  // Right vector in world XZ when looking along (sin(yaw), cos(yaw))
  const pRx = Math.cos(playerYaw);
  const pRz = -Math.sin(playerYaw);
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
    if ((dx * pFx + dz * pFz) / dLen >= -0.25) {
      const sideDot = (dx * pRx + dz * pRz) / dLen;
      const dirLabel = sideDot > 0.28 ? 'اليمين' : sideDot < -0.28 ? 'اليسار' : 'الأمام';
      return { x: bx, z: bz, dirLabel };
    }
  }
  let fx = playerX + pFx * 4.5;
  let fz = playerZ + pFz * 4.5;
  if (arena) {
    fx = Math.max(arena[0] + 1.1, Math.min(arena[1] - 1.1, fx));
    fz = Math.max(arena[2] + 1.1, Math.min(arena[3] - 1.1, fz));
  }
  return { x: fx, z: fz, dirLabel: 'الأمام' };
}

// ─── Protocol §19.5: Double Prosthetic Tool Pursuit (extra punish on slow) ──
export function getShinobuDoubleToolPursuit(
  phase: number,
  reach: number,
  usedSlowTool = false
): BossComboDef {
  const { combos } = buildShinobuCombosAndPhases(reach);
  const targetId =
    phase >= 3
      ? usedSlowTool
        ? 'shinobu_p3_five_mist_stabs'
        : 'shinobu_p3_shadow_fang'
      : phase === 2
        ? 'shinobu_p2_phantom_pursuit'
        : 'shinobu_p1_viper_bite';
  return combos.find((c) => c.id === targetId) || combos[0];
}

// ─── Protocol §15.8 & Appendix: Opener Feint Delay (+0.25s, never P/repeat) ──
export function shouldShinobuDelayOpener(
  hasPerilous: boolean,
  lastHadFeint: boolean,
  rng: () => number = Math.random
): boolean {
  if (hasPerilous || lastHadFeint) return false;
  return rng() < 0.28;
}

// ─── Protocol §20.3: Max Poison Cap per Single Combo (SHINOBU_COMBO_POISON_CAP)
export function clampShinobuComboPoison(
  currentAccum: number,
  incomingPoison: number
): { applied: number; nextAccum: number } {
  const safeCur = Math.max(0, currentAccum);
  const remaining = Math.max(0, SHINOBU_COMBO_POISON_CAP - safeCur);
  const applied = Math.min(Math.max(0, incomingPoison), remaining);
  return {
    applied,
    nextAccum: safeCur + applied,
  };
}
