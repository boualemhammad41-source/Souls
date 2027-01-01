import type { MoveKey, Pose } from '../../combat/combat';
import type { BossComboDef, BossPhaseTuning } from './bossCombatAI';

export const HAYATE_ID = 'mboss_yukitsume';
export const HAYATE_PERIL_MIN_GAP = 0.7;
export const HAYATE_SMOKE_BLIND_DUR = 1.5;
export const HAYATE_OPENER_FEINT_DELAY = 0.25;
export const HAYATE_SPECIAL_LINK_MIN_GAP = 0.5;
export const HAYATE_FEINT_CHANCE = 0.29;
export const HAYATE_FIRECRACKER_STARTLE_MUL = 0.55;
export const HAYATE_P3_BOLT_DELAY_DUR = 1.32;
export const HAYATE_P3_BOLT_REV_PO_MUL = 1.35;
export const HAYATE_ARENA_MARGIN = 1.6;

// ─── Reusable 5-DOF Poses tuned for Tengu Odachi & Storm Fans ────────────────
const P_SL_A: Pose = [-0.48, 1.4, 0.12, -2.18, 0.18];
const P_SL_B: Pose = [0.28, 1.2, 0.48, 1.45, -0.1];
const P_SR_A: Pose = [0.28, 1.4, 0.28, 2.02, 0.1];
const P_SR_B: Pose = [-0.42, 1.2, 0.44, -1.56, -0.1];
const P_HV_A: Pose = [-0.32, 2.05, -0.15, -0.28, 2.55];
const P_HV_B: Pose = [0.1, 0.85, 0.62, 0.14, -0.52];
const P_OH_A: Pose = [0.0, 2.05, -0.04, 0.0, 2.35];
const P_OH_B: Pose = [0.0, 0.96, 0.56, 0.0, -0.36];
const P_SWEEP_A: Pose = [-0.52, 0.76, 0.1, -2.12, -0.1];
const P_SWEEP_B: Pose = [0.32, 0.66, 0.52, 1.62, -0.2];
const P_SLAM_A: Pose = [0.0, 2.22, -0.22, 0.0, 2.68];
const P_SLAM_B: Pose = [0.0, 0.58, 0.66, 0.0, -0.82];
const P_THRUST_A: Pose = [-0.28, 1.2, -0.32, 0.0, 0.0];
const P_THRUST_B: Pose = [-0.08, 1.2, 0.86, 0.0, 0.0];
const P_BOLT_A: Pose = [0.16, 2.12, -0.15, 0.6, 2.52];
const P_BOLT_B: Pose = [-0.28, 0.94, 0.66, -1.7, -0.46];
const P_FAN_A: Pose = [0.36, 1.32, 0.24, 1.95, 0.12];
const P_FAN_B: Pose = [-0.38, 1.18, 0.56, -1.52, -0.08];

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
export const HAYATE_SPECIAL_IDS = [
  'sp_sword_bolt',
  'sp_crush_wave',
  'sp_fan_gust',
] as const;
export type HayateSpecialId = (typeof HAYATE_SPECIAL_IDS)[number];

export interface HayateSpecialDef {
  id: HayateSpecialId;
  name: string;
  phases: number[];
  cooldown: number;
  minRange: number;
  maxRange: number;
  requiresLOS: boolean;
  recoveryMul: number;
  moves: MoveKey[];
}

export const HAYATE_SPECIALS: Record<HayateSpecialId, HayateSpecialDef> = {
  sp_sword_bolt: {
    id: 'sp_sword_bolt',
    name: 'صاعقة السيف',
    phases: [2, 3],
    cooldown: 6.4,
    minRange: 1.2,
    maxRange: 7.1,
    requiresLOS: true,
    recoveryMul: 1.36,
    moves: [
      mkMove(0.764, 0.2, 0.62, P_BOLT_A, P_BOLT_B, 46, 0, {
        peril: 4,
        heavy: true,
        lunge: 6.8,
        isHayateSpecial: true,
        label: 'sp_sword_bolt',
      }),
    ],
  },
  sp_crush_wave: {
    id: 'sp_crush_wave',
    name: 'موجة السحق',
    phases: [1, 2, 3],
    cooldown: 5.8,
    minRange: 0,
    maxRange: 6.8,
    requiresLOS: true,
    recoveryMul: 1.32,
    moves: [
      mkMove(0.709, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 44, 0, {
        peril: 1,
        heavy: true,
        lunge: 6.2,
        hopUp: 5.2,
        groundWave: 'circular',
        isHayateSpecial: true,
        label: 'sp_crush_wave',
      }),
    ],
  },
  sp_fan_gust: {
    id: 'sp_fan_gust',
    name: 'هبّة المروحة',
    phases: [1, 2, 3],
    cooldown: 6.0,
    minRange: 0,
    maxRange: 6.5,
    requiresLOS: true,
    recoveryMul: 1.24,
    moves: [
      // Zero HP damage; unleashes a non-perilous wind gust pushing the player back to control spacing (§6.3)
      mkMove(0.46, 0.14, 0.56, P_FAN_A, P_FAN_B, 0, 15, {
        windWave: 'forward',
        hayateFanGust: true,
        lunge: 2.2,
        isHayateSpecial: true,
        label: 'sp_fan_gust',
      }),
    ],
  },
};

// ─── 9 Phase-Matched Counters (3 per Phase, unique IDs) ──────────────────────
export const HAYATE_COUNTERS: Record<
  | 'p1_gale_riposte' | 'p1_talon_thrust' | 'p1_frost_sweep'
  | 'p2_squall_cleave' | 'p2_thunder_sweep' | 'p2_gale_skewer'
  | 'p3_sky_judgment' | 'p3_heaven_bolt_counter' | 'p3_tempest_pierce',
  BossComboDef
> = {
  p1_gale_riposte: {
    id: 'hayate_ctr_p1_gale_riposte',
    name: 'رد العاصفة الخاطف',
    moves: [
      mkMove(0.42, 0.14, 0.44, P_OH_A, P_OH_B, 25, 24, { lunge: 4.5, label: 'ctr_p1_gale_riposte' }),
    ],
    tags: ['counter', 'vertical', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.6,
    phases: [1],
    weight: 1.0,
    recoveryMul: 0.96,
  },
  p1_talon_thrust: {
    id: 'hayate_ctr_p1_talon_thrust',
    name: 'طعنة المخلب المرتدة',
    moves: [
      mkMove(0.673, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 32, 0, { peril: 3, lunge: 8.8, label: 'ctr_p1_talon_thrust' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 6.7,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.0,
  },
  p1_frost_sweep: {
    id: 'hayate_ctr_p1_frost_sweep',
    name: 'كسحة الصقيع المرتدة',
    moves: [
      mkMove(0.6, 0.16, 0.54, P_SWEEP_A, P_SWEEP_B, 29, 0, { peril: 2, lunge: 3.6, label: 'ctr_p1_frost_sweep' }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.5,
    phases: [1],
    weight: 1.0,
    recoveryMul: 0.98,
  },
  p2_squall_cleave: {
    id: 'hayate_ctr_p2_squall_cleave',
    name: 'شطر الزوبعة المرتد',
    moves: [
      mkMove(0.48, 0.16, 0.48, P_HV_A, P_HV_B, 34, 38, { heavy: true, lunge: 5.2, label: 'ctr_p2_squall_cleave' }),
    ],
    tags: ['counter', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.0,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.92,
  },
  p2_thunder_sweep: {
    id: 'hayate_ctr_p2_thunder_sweep',
    name: 'كسحة الرعد المرتدة',
    moves: [
      mkMove(0.545, 0.16, 0.52, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 4.0, label: 'ctr_p2_thunder_sweep' }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.0,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.94,
  },
  p2_gale_skewer: {
    id: 'hayate_ctr_p2_gale_skewer',
    name: 'سيخ الإعصار المرتد',
    moves: [
      mkMove(0.582, 0.16, 0.52, P_THRUST_A, P_THRUST_B, 34, 0, { peril: 3, lunge: 9.4, label: 'ctr_p2_gale_skewer' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 7.0,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.94,
  },
  p3_sky_judgment: {
    id: 'hayate_ctr_p3_sky_judgment',
    name: 'حكم السماء المرتد',
    moves: [
      mkMove(0.6, 0.17, 0.56, P_SLAM_A, P_SLAM_B, 46, 0, {
        peril: 1,
        heavy: true,
        lunge: 6.2,
        groundWave: 'short',
        label: 'ctr_p3_sky_judgment',
      }),
    ],
    tags: ['counter', 'slam', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.6,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.88,
  },
  p3_heaven_bolt_counter: {
    id: 'hayate_ctr_p3_heaven_bolt_counter',
    name: 'صاعقة العرش المرتدة',
    moves: [
      mkMove(0.709, 0.2, 0.62, P_BOLT_A, P_BOLT_B, 48, 0, {
        peril: 4,
        heavy: true,
        lunge: 6.4,
        label: 'ctr_p3_heaven_bolt',
      }),
    ],
    tags: ['counter', 'lightning', 'anti_air', 'solo', 'punish'],
    minRange: 0.6,
    maxRange: 7.0,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.92,
  },
  p3_tempest_pierce: {
    id: 'hayate_ctr_p3_tempest_pierce',
    name: 'نفاذ العاصفة المرتد',
    moves: [
      mkMove(0.545, 0.16, 0.52, P_THRUST_A, P_THRUST_B, 36, 0, { peril: 3, lunge: 9.8, label: 'ctr_p3_tempest_pierce' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 7.1,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.9,
  },
};

export const HAYATE_COUNTER_IDS_BY_PHASE: Record<number, readonly string[]> = {
  1: [
    HAYATE_COUNTERS.p1_gale_riposte.id,
    HAYATE_COUNTERS.p1_talon_thrust.id,
    HAYATE_COUNTERS.p1_frost_sweep.id,
  ],
  2: [
    HAYATE_COUNTERS.p2_squall_cleave.id,
    HAYATE_COUNTERS.p2_thunder_sweep.id,
    HAYATE_COUNTERS.p2_gale_skewer.id,
  ],
  3: [
    HAYATE_COUNTERS.p3_sky_judgment.id,
    HAYATE_COUNTERS.p3_heaven_bolt_counter.id,
    HAYATE_COUNTERS.p3_tempest_pierce.id,
  ],
};

// ─── 15 Approved Combos (5 per Phase, exact §4 Table) ───────────────────────
export function buildHayateCombosAndPhases(reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  // ── PHASE 1: Tengu Odachi (5 Combos matching §4 Table) ────────────────────
  const p1Combos: BossComboDef[] = [
    {
      id: 'hayate_p1_north_wind',
      name: 'ريح الشمال',
      // خفيفة 0.436 -> خفيفة 0.273 -> خفيفة 0.4 (0-4.5م, 3 فروع)
      moves: [
        mkMove(0.436, 0.14, 0.34, P_SL_A, P_SL_B, 22, 20, { lunge: 4.8, label: 'p1_nw_1' }),
        mkMove(0.273, 0.14, 0.34, P_SR_A, P_SR_B, 22, 20, { lunge: 3.6, label: 'p1_nw_2' }),
        mkMove(0.4, 0.14, 0.42, P_OH_A, P_OH_B, 26, 20, { lunge: 3.8, label: 'p1_nw_3' }),
      ],
      tags: ['opener', 'horizontal', 'vertical', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.85, 4.5),
      phases: [1],
      weight: 1.38,
      recoveryMul: 0.94,
      branches: [
        {
          id: 'hayate_nw_def_delay',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.42,
          delayMul: 1.24,
          nextMoves: [mkMove(0.56, 0.16, 0.5, P_HV_A, P_HV_B, 32, 40, { heavy: true, lunge: 4.0, label: 'p1_nw_br_def' })],
        },
        {
          id: 'hayate_nw_blk_sweep',
          afterStep: 1,
          onOutcome: 'blocked',
          chance: 0.38,
          nextMoves: [mkMove(0.6, 0.16, 0.54, P_SWEEP_A, P_SWEEP_B, 29, 0, { peril: 2, lunge: 3.6, label: 'p1_nw_br_blk' })],
        },
        {
          id: 'hayate_nw_whiff_stop',
          afterStep: 1,
          onOutcome: 'whiff',
          chance: 0.38,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.92,
        },
      ],
    },
    {
      id: 'hayate_p1_tengu_wings',
      name: 'جناحا التنغو',
      // خفيفة 0.473 -> خفيفة 0.327 (0-4.2م, 2 فرعان)
      moves: [
        mkMove(0.473, 0.14, 0.36, P_SL_A, P_SL_B, 23, 20, { lunge: 4.2, label: 'p1_tw_1' }),
        mkMove(0.327, 0.14, 0.4, P_SR_A, P_SR_B, 24, 20, { lunge: 3.4, label: 'p1_tw_2' }),
      ],
      tags: ['opener', 'horizontal', 'light', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.55, 4.2),
      phases: [1],
      weight: 1.26,
      recoveryMul: 0.92,
      branches: [
        {
          id: 'hayate_tw_air_rise',
          afterStep: 0,
          onOutcome: 'any',
          requiresAirborne: true,
          chance: 0.72,
          nextMoves: [mkMove(0.46, 0.15, 0.48, P_HV_A, P_HV_B, 31, 40, { heavy: true, hopUp: 5.0, lunge: 4.5, label: 'p1_tw_br_air' })],
        },
        {
          id: 'hayate_tw_whiff_repo',
          afterStep: 0,
          onOutcome: 'whiff',
          chance: 0.44,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.9,
        },
      ],
    },
    {
      id: 'hayate_p1_hawk_beak',
      name: 'منقار الصقر',
      // طعنة 0.673 (1.3-6.7م, 1 فرع)
      moves: [
        mkMove(0.673, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 33, 0, { peril: 3, lunge: 9.2, label: 'p1_hb_thrust' }),
      ],
      tags: ['thrust', 'gap_close', 'punish', 'solo'],
      minRange: 1.3,
      maxRange: 6.7,
      phases: [1],
      weight: 1.18,
      recoveryMul: 0.96,
      branches: [
        {
          id: 'hayate_hb_heal_follow',
          afterStep: 0,
          onOutcome: 'any',
          requiresHealing: true,
          chance: 0.74,
          nextMoves: [mkMove(0.38, 0.14, 0.42, P_OH_A, P_OH_B, 24, 20, { lunge: 5.0, label: 'p1_hb_br_heal' })],
        },
      ],
    },
    {
      id: 'hayate_p1_snow_whirl',
      name: 'زوبعة الثلج',
      // خفيفة 0.418 -> كاسحة 0.6 (0-4.5م, 0 فروع)
      moves: [
        mkMove(0.418, 0.14, 0.36, P_SL_A, P_SL_B, 22, 20, { lunge: 4.0, label: 'p1_sw_light' }),
        mkMove(0.6, 0.16, 0.54, P_SWEEP_A, P_SWEEP_B, 29, 0, { peril: 2, lunge: 3.6, label: 'p1_sw_sweep' }),
      ],
      tags: ['sweep', 'horizontal', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.85, 4.5),
      phases: [1],
      weight: 1.14,
      recoveryMul: 0.96,
    },
    {
      id: 'hayate_p1_calm_before_storm',
      name: 'هدوء ما قبل العاصفة',
      // ثقيلة 0.768 -> ساحقة 0.709 (0-4.2م, 0 فروع)
      moves: [
        mkMove(0.768, 0.16, 0.48, P_HV_A, P_HV_B, 34, 40, { heavy: true, lunge: 4.2, label: 'p1_cbs_heavy' }),
        mkMove(0.709, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 42, 0, { peril: 1, heavy: true, lunge: 5.5, groundWave: 'circular', label: 'p1_cbs_slam' }),
      ],
      tags: ['delayed', 'heavy', 'slam', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.55, 4.2),
      phases: [1],
      weight: 1.06,
      recoveryMul: 1.02,
    },
  ];

  // ── PHASE 2: Gale Fans & Lightning (5 Combos matching §4 Table) ───────────
  const p2Combos: BossComboDef[] = [
    {
      id: 'hayate_p2_rising_storm',
      name: 'العاصفة المتصاعدة',
      // خفيفة 0.382 -> خفيفة 0.273 -> كاسحة 0.545 -> طعنة 0.582 (r=0.46 + w=0.582 = 1.042 >= 0.7s!)
      moves: [
        mkMove(0.382, 0.14, 0.34, P_SL_A, P_SL_B, 23, 20, { lunge: 4.8, label: 'p2_rs_1' }),
        mkMove(0.273, 0.14, 0.34, P_SR_A, P_SR_B, 23, 20, { lunge: 3.6, label: 'p2_rs_2' }),
        mkMove(0.545, 0.16, 0.46, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 3.8, label: 'p2_rs_sweep' }),
        mkMove(0.582, 0.16, 0.54, P_THRUST_A, P_THRUST_B, 34, 0, { peril: 3, lunge: 8.8, label: 'p2_rs_thrust' }),
      ],
      tags: ['opener', 'flurry', 'sweep', 'thrust', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.35, 5.0),
      phases: [2],
      weight: 1.4,
      recoveryMul: 0.9,
      branches: [
        {
          id: 'hayate_rs_def_delay',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.44,
          delayMul: 1.24,
          nextMoves: [mkMove(0.52, 0.16, 0.48, P_HV_A, P_HV_B, 34, 40, { heavy: true, lunge: 4.2, label: 'p2_rs_br_def' })],
        },
        {
          id: 'hayate_rs_air_bolt',
          afterStep: 1,
          onOutcome: 'any',
          requiresAirborne: true,
          chance: 0.68,
          nextMoves: [mkMove(0.764, 0.2, 0.6, P_BOLT_A, P_BOLT_B, 44, 0, { peril: 4, heavy: true, lunge: 6.2, label: 'p2_rs_br_air' })],
        },
        {
          id: 'hayate_rs_whiff_stop',
          afterStep: 2,
          onOutcome: 'whiff',
          chance: 0.42,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.88,
        },
      ],
    },
    {
      id: 'hayate_p2_eye_of_typhoon',
      name: 'عين الإعصار',
      // خفيفة 0.364 -> خفيفة 0.273 -> ساحقة 0.655 (0-4.8م, 0 فروع)
      moves: [
        mkMove(0.364, 0.14, 0.34, P_SL_A, P_SL_B, 23, 20, { lunge: 4.4, label: 'p2_et_1' }),
        mkMove(0.273, 0.14, 0.34, P_SR_A, P_SR_B, 23, 20, { lunge: 3.4, label: 'p2_et_2' }),
        mkMove(0.655, 0.17, 0.56, P_SLAM_A, P_SLAM_B, 44, 0, { peril: 1, heavy: true, lunge: 6.2, groundWave: 'circular', label: 'p2_et_slam' }),
      ],
      tags: ['flurry', 'slam', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.15, 4.8),
      phases: [2],
      weight: 1.24,
      recoveryMul: 0.9,
    },
    {
      id: 'hayate_p2_lightning_dive',
      name: 'انقضاض البرق',
      // صاعقة 0.8 -> خفيفة 0.309 (1.4-7.1م, 0 فروع)
      moves: [
        mkMove(0.8, 0.2, 0.56, P_BOLT_A, P_BOLT_B, 45, 0, { peril: 4, heavy: true, lunge: 7.0, label: 'p2_ld_bolt' }),
        mkMove(0.309, 0.14, 0.42, P_SR_A, P_SR_B, 24, 20, { lunge: 3.8, label: 'p2_ld_light' }),
      ],
      tags: ['lightning', 'anti_air', 'gap_close', 'multi_hit'],
      minRange: 1.4,
      maxRange: 7.1,
      phases: [2],
      weight: 1.22,
      recoveryMul: 0.92,
    },
    {
      id: 'hayate_p2_cloud_catcher',
      name: 'صائد السحاب',
      // خفيفة 0.327 -> خفيفة 0.309 -> كاسحة 0.545 (0-5.0م, 0 فروع)
      moves: [
        mkMove(0.327, 0.14, 0.34, P_SL_A, P_SL_B, 23, 20, { lunge: 4.2, label: 'p2_cc_1' }),
        mkMove(0.309, 0.14, 0.34, P_SR_A, P_SR_B, 24, 20, { lunge: 3.6, label: 'p2_cc_2' }),
        mkMove(0.545, 0.16, 0.54, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 4.0, label: 'p2_cc_sweep' }),
      ],
      tags: ['horizontal', 'sweep', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.35, 5.0),
      phases: [2],
      weight: 1.18,
      recoveryMul: 0.9,
    },
    {
      id: 'hayate_p2_sky_spear',
      name: 'رمح السماء',
      // صاعقة 0.764 (0.8-6.2م, 0 فروع)
      moves: [
        mkMove(0.764, 0.2, 0.62, P_BOLT_A, P_BOLT_B, 46, 0, { peril: 4, heavy: true, lunge: 6.5, label: 'p2_ss_bolt' }),
      ],
      tags: ['lightning', 'anti_air', 'gap_close', 'solo'],
      minRange: 0.8,
      maxRange: 6.2,
      phases: [2],
      weight: 1.1,
      recoveryMul: 0.94,
    },
  ];

  // ── PHASE 3: Seven Heavens Fury (5 Combos matching §4 Table) ─────────────
  const p3Combos: BossComboDef[] = [
    {
      id: 'hayate_p3_seven_heavens',
      name: 'السماوات السبع',
      // خفيفة 0.327 -> خفيفة 0.236 -> خفيفة 0.327 -> ساحقة 0.6 (0-5.4م, 2 فرعان)
      moves: [
        mkMove(0.327, 0.14, 0.34, P_SL_A, P_SL_B, 24, 20, { lunge: 5.2, label: 'p3_sh_1' }),
        mkMove(0.236, 0.14, 0.34, P_SR_A, P_SR_B, 24, 20, { lunge: 3.8, label: 'p3_sh_2' }),
        mkMove(0.327, 0.14, 0.34, P_OH_A, P_OH_B, 26, 20, { lunge: 3.8, label: 'p3_sh_3' }),
        mkMove(0.6, 0.17, 0.56, P_SLAM_A, P_SLAM_B, 48, 0, { peril: 1, heavy: true, lunge: 6.8, groundWave: 'circular', label: 'p3_sh_slam' }),
      ],
      tags: ['opener', 'flurry', 'slam', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.75, 5.4),
      phases: [3],
      weight: 1.42,
      recoveryMul: 0.86,
      branches: [
        {
          id: 'hayate_sh_def_bolt',
          afterStep: 2,
          onOutcome: 'deflected',
          chance: 0.45,
          nextMoves: [mkMove(0.709, 0.2, 0.6, P_BOLT_A, P_BOLT_B, 49, 0, { peril: 4, heavy: true, lunge: 6.8, label: 'p3_sh_br_bolt' })],
        },
        {
          id: 'hayate_sh_ret_lunge',
          afterStep: 1,
          onOutcome: 'any',
          requiresRetreating: true,
          chance: 0.68,
          nextMoves: [mkMove(0.545, 0.16, 0.52, P_THRUST_A, P_THRUST_B, 36, 0, { peril: 3, lunge: 10.2, label: 'p3_sh_br_ret' })],
        },
      ],
    },
    {
      id: 'hayate_p3_thunderfall',
      name: 'سقوط الرعد',
      // صاعقة 0.727 -> خفيفة 0.291 -> ساحقة 0.618 (0.8-7.1م, 0 فروع)
      moves: [
        mkMove(0.727, 0.2, 0.54, P_BOLT_A, P_BOLT_B, 48, 0, { peril: 4, heavy: true, lunge: 7.4, label: 'p3_tf_bolt' }),
        mkMove(0.291, 0.14, 0.34, P_OH_A, P_OH_B, 28, 20, { lunge: 4.0, label: 'p3_tf_light' }),
        mkMove(0.618, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 49, 0, { peril: 1, heavy: true, lunge: 6.6, groundWave: 'circular', label: 'p3_tf_slam' }),
      ],
      tags: ['lightning', 'slam', 'anti_air', 'gap_close', 'multi_hit'],
      minRange: 0.8,
      maxRange: 7.1,
      phases: [3],
      weight: 1.28,
      recoveryMul: 0.88,
    },
    {
      id: 'hayate_p3_storm_cross',
      name: 'تقاطع العواصف',
      // خفيفة 0.327 -> خفيفة 0.218 -> كاسحة 0.509 -> طعنة 0.545 (r=0.46 + w=0.545 = 1.005 >= 0.7s!)
      moves: [
        mkMove(0.327, 0.14, 0.34, P_SL_A, P_SL_B, 24, 20, { lunge: 4.8, label: 'p3_sc_1' }),
        mkMove(0.218, 0.14, 0.34, P_SR_A, P_SR_B, 24, 20, { lunge: 3.6, label: 'p3_sc_2' }),
        mkMove(0.509, 0.16, 0.46, P_SWEEP_A, P_SWEEP_B, 32, 0, { peril: 2, lunge: 4.2, label: 'p3_sc_sweep' }),
        mkMove(0.545, 0.16, 0.54, P_THRUST_A, P_THRUST_B, 36, 0, { peril: 3, lunge: 10.0, label: 'p3_sc_thrust' }),
      ],
      tags: ['flurry', 'sweep', 'thrust', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.75, 5.4),
      phases: [3],
      weight: 1.24,
      recoveryMul: 0.86,
    },
    {
      id: 'hayate_p3_mountain_verdict',
      name: 'حكم الجبل',
      // ثقيلة 0.6 -> ثقيلة 0.455 (0-4.7م, 0 فروع)
      moves: [
        mkMove(0.6, 0.16, 0.48, P_HV_A, P_HV_B, 36, 40, { heavy: true, lunge: 4.8, label: 'p3_mv_1' }),
        mkMove(0.455, 0.16, 0.52, P_OH_A, P_OH_B, 38, 40, { heavy: true, lunge: 4.4, label: 'p3_mv_2' }),
      ],
      tags: ['heavy', 'vertical', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.05, 4.7),
      phases: [3],
      weight: 1.15,
      recoveryMul: 0.9,
    },
    {
      id: 'hayate_p3_tengu_throne',
      name: 'عرش التنغو',
      // خفيفة 0.309 -> صاعقة 0.709 (0-5.8م, 0 فروع)
      moves: [
        mkMove(0.309, 0.14, 0.36, P_SL_A, P_SL_B, 26, 20, { lunge: 4.4, label: 'p3_tt_light' }),
        mkMove(0.709, 0.2, 0.62, P_BOLT_A, P_BOLT_B, 49, 0, { peril: 4, heavy: true, lunge: 6.8, label: 'p3_tt_bolt' }),
      ],
      tags: ['lightning', 'anti_air', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: 5.8,
      phases: [3],
      weight: 1.18,
      recoveryMul: 0.88,
    },
  ];

  const allCounters = Object.values(HAYATE_COUNTERS);
  const combos: BossComboDef[] = [...p1Combos, ...p2Combos, ...p3Combos, ...allCounters];

  const phases: BossPhaseTuning[] = [
    {
      phase: 1,
      aggressionMul: 1.0,
      recoveryMul: 0.87,
      posturePressureMul: 1.0,
      defensiveFreqDelta: 0.0,
      normalBlockDelta: 0.0,
      perfectDeflectDelta: 0.0,
      defenseCdMul: 1.0,
      comboIds: p1Combos.map((c) => c.id),
    },
    {
      phase: 2,
      aggressionMul: 1.14,
      recoveryMul: 0.81,
      posturePressureMul: 1.12,
      defensiveFreqDelta: 0.03,
      normalBlockDelta: -0.05,
      perfectDeflectDelta: 0.05,
      defenseCdMul: 0.91,
      comboIds: p2Combos.map((c) => c.id),
    },
    {
      phase: 3,
      aggressionMul: 1.26,
      recoveryMul: 0.75,
      posturePressureMul: 1.24,
      defensiveFreqDelta: 0.06,
      normalBlockDelta: -0.08,
      perfectDeflectDelta: 0.08,
      defenseCdMul: 0.84,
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
export function getHayateCounterComboId(phase: number, lastCounterId?: string): string {
  const clamped = phase >= 3 ? 3 : phase === 2 ? 2 : 1;
  const pool = HAYATE_COUNTER_IDS_BY_PHASE[clamped];
  for (const id of pool) {
    if (id !== lastCounterId) return id;
  }
  return pool[0];
}

// ─── Special Selection with Cooldowns, LOS & Anti-Repeat ──────────────────────
export function selectHayateSpecial(
  phase: number,
  distance: number,
  hasLOS: boolean,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  rng: () => number = Math.random
): HayateSpecialDef | null {
  if (!hasLOS) return null;
  const eligible = HAYATE_SPECIAL_IDS
    .map((id) => HAYATE_SPECIALS[id])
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
export function getHayateDoubleToolPursuit(phase: number, reach: number): BossComboDef {
  const { combos } = buildHayateCombosAndPhases(reach);
  const targetId =
    phase >= 3
      ? 'hayate_p3_thunderfall'
      : phase === 2
        ? 'hayate_p2_lightning_dive'
        : 'hayate_p1_hawk_beak';
  return combos.find((c) => c.id === targetId) || combos[0];
}

// ─── Protocol §15.8: Opener Feint Delay (+0.25s, NEVER on Lightning/Perilous/Repeat) ─
export function shouldHayateDelayOpener(
  hasPerilous: boolean,
  hasLightning: boolean,
  lastHadFeint: boolean,
  rng: () => number = Math.random
): boolean {
  if (hasPerilous || hasLightning || lastHadFeint) return false;
  return rng() < HAYATE_FEINT_CHANCE;
}

// ─── Signature «تبادل الرعد»: 2-Step Thunder Exchange ─────────────────────────
export interface HayateThunderExchangeResult {
  outcome: 'enemy_counter_bolt' | 'stun_and_break';
  nextPending: boolean;
  phase3BoltReversedGain: boolean;
}

export function stepHayateThunderExchange(
  pending: boolean,
  phase: number
): HayateThunderExchangeResult {
  if (!pending) {
    return {
      outcome: 'enemy_counter_bolt',
      nextPending: true,
      phase3BoltReversedGain: false,
    };
  }
  return {
    outcome: 'stun_and_break',
    nextPending: false,
    phase3BoltReversedGain: phase >= 3,
  };
}

// ─── Arena Bounds Clamp for Peak Cliff Protection (§12.10) ────────────────────
export function clampHayateArenaPoint(
  x: number,
  z: number,
  arena: [number, number, number, number] | undefined,
  margin = HAYATE_ARENA_MARGIN
): { x: number; z: number } {
  if (!arena) return { x, z };
  return {
    x: Math.max(arena[0] + margin, Math.min(arena[1] - margin, x)),
    z: Math.max(arena[2] + margin, Math.min(arena[3] - margin, z)),
  };
}
