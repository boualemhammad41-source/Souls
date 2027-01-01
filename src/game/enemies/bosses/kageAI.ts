import { mir, type MoveKey, type Pose } from '../../combat/combat';
import type { BossComboDef, BossPhaseTuning } from './bossCombatAI';

export const KAGE_ID = 'boss';
export const KAGE_ARENA: [number, number, number, number] = [-24, 24, -288, -254];
export const KAGE_P3_BARRIER_INSET = 4.5;
export const KAGE_PERIL_MIN_GAP = 0.7;
export const KAGE_SMOKE_BLIND_DUR = 1.5;
export const KAGE_OPENER_FEINT_DELAY = 0.25;
export const KAGE_SPECIAL_LINK_MIN_GAP = 0.5;
export const KAGE_FEINT_CHANCE = 0.35;
export const KAGE_MAX_CONSEC_DEFLECTS = 3;
export const KAGE_MAX_EDGE_COMBOS = 2;

// ─── Reusable 5-DOF Poses tuned for Katana Iaido -> Storm Yari -> Twin Blades ─
const P_SL_A: Pose = [-0.48, 1.38, 0.12, -2.14, 0.2];
const P_SL_B: Pose = [0.24, 1.18, 0.48, 1.44, -0.1];
const P_SR_A: Pose = [0.26, 1.38, 0.28, 2.02, 0.12];
const P_SR_B: Pose = [-0.4, 1.18, 0.44, -1.52, -0.12];
const P_DIAG_DN_A: Pose = [-0.36, 1.92, -0.04, -1.08, 1.88];
const P_DIAG_DN_B: Pose = [0.26, 0.86, 0.54, 1.24, -0.44];
const P_DIAG_UP_A: Pose = [0.3, 0.84, 0.22, 1.26, -0.44];
const P_DIAG_UP_B: Pose = [-0.3, 1.92, 0.4, -0.96, 1.62];
const P_OH_A: Pose = [0.0, 2.02, -0.02, 0.0, 2.32];
const P_OH_B: Pose = [0.0, 0.96, 0.56, 0.0, -0.35];
const P_HV_A: Pose = [-0.34, 2.02, -0.14, -0.3, 2.54];
const P_HV_B: Pose = [0.1, 0.86, 0.62, 0.16, -0.54];
const P_DUAL_A: Pose = [-0.54, 1.44, 0.1, -2.12, 0.24];
const P_DUAL_B: Pose = [0.3, 1.12, 0.56, 1.42, -0.14];
const P_SWEEP_A: Pose = [-0.52, 0.74, 0.1, -2.14, -0.12];
const P_SWEEP_B: Pose = [0.32, 0.64, 0.52, 1.64, -0.22];
const P_THRUST_A: Pose = [-0.3, 1.18, -0.32, 0.0, 0.0];
const P_THRUST_B: Pose = [-0.08, 1.18, 0.86, 0.0, 0.0];
const P_SLAM_A: Pose = [0.0, 2.22, -0.2, 0.0, 2.66];
const P_SLAM_B: Pose = [0.0, 0.58, 0.66, 0.0, -0.82];
const P_BOLT_A: Pose = [0.16, 2.12, -0.16, 0.58, 2.52];
const P_BOLT_B: Pose = [-0.28, 0.94, 0.66, -1.7, -0.46];
const P_SHEATH_A: Pose = [-0.46, 0.92, -0.34, -1.55, -0.25];
const P_SHEATH_B: Pose = [0.32, 1.24, 0.62, 1.68, 0.24];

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

// ─── 4 Approved Special Attacks (§6) ─────────────────────────────────────────
export const KAGE_SPECIAL_IDS = [
  'sp_sky_bolt',
  'sp_black_thunder',
  'sp_crush_wave',
  'sp_palace_barrier',
] as const;
export type KageSpecialId = (typeof KAGE_SPECIAL_IDS)[number];

export interface KageSpecialDef {
  id: KageSpecialId;
  name: string;
  phases: number[];
  cooldown: number;
  minRange: number;
  maxRange: number;
  requiresLOS: boolean;
  recoveryMul: number;
  moves: MoveKey[];
}

export const KAGE_SPECIALS: Record<KageSpecialId, KageSpecialDef> = {
  sp_sky_bolt: {
    id: 'sp_sky_bolt',
    name: 'صاعقة السماء الإمبراطورية',
    phases: [2, 3],
    cooldown: 6.4,
    minRange: 1.6,
    maxRange: 6.9,
    requiresLOS: true,
    recoveryMul: 1.28,
    moves: [
      mkMove(0.793, 0.2, 0.6, P_BOLT_A, P_BOLT_B, 49, 0, {
        peril: 4,
        heavy: true,
        lunge: 7.2,
        isKageSpecial: true,
        label: 'sp_sky_bolt',
      }),
    ],
  },
  sp_black_thunder: {
    id: 'sp_black_thunder',
    name: 'رعد الخسوف الأسود',
    phases: [3],
    cooldown: 6.8,
    minRange: 1.2,
    maxRange: 6.9,
    requiresLOS: true,
    recoveryMul: 1.3,
    moves: [
      mkMove(0.741, 0.2, 0.56, P_BOLT_A, P_BOLT_B, 50, 0, {
        peril: 4,
        heavy: true,
        lunge: 7.4,
        isKageSpecial: true,
        label: 'sp_black_thunder_1',
      }),
      mkMove(0.362, 0.16, 0.56, P_DUAL_A, P_DUAL_B, 34, 40, {
        heavy: true,
        m: 2,
        lunge: 4.4,
        isKageSpecial: true,
        label: 'sp_black_thunder_2',
      }),
    ],
  },
  sp_crush_wave: {
    id: 'sp_crush_wave',
    name: 'موجة السحق',
    phases: [1, 2, 3],
    cooldown: 5.8,
    minRange: 0,
    maxRange: 6.2,
    requiresLOS: true,
    recoveryMul: 1.32,
    moves: [
      mkMove(0.62, 0.17, 0.6, P_SLAM_A, P_SLAM_B, 46, 0, {
        peril: 1,
        heavy: true,
        lunge: 6.2,
        groundWave: 'circular',
        isKageSpecial: true,
        label: 'sp_crush_wave',
      }),
    ],
  },
  sp_palace_barrier: {
    id: 'sp_palace_barrier',
    name: 'حاجز القصر',
    phases: [3],
    cooldown: 14.0,
    minRange: 0,
    maxRange: 18.0,
    requiresLOS: true,
    recoveryMul: 1.24,
    moves: [
      mkMove(0.55, 0.16, 0.56, P_HV_A, P_HV_B, 32, 40, {
        heavy: true,
        m: 2,
        lunge: 4.2,
        groundWave: 'short',
        kageBarrierCast: true,
        isKageSpecial: true,
        label: 'sp_palace_barrier',
      }),
    ],
  },
};

// ─── Signature ★ «خسوف الذكريات»: Borrowed Boss Echoes per Phase ─────────────
export type KageMemoryTag = 'takeshi_draw' | 'shinobu_thrust' | 'hayate_thunder';

export const KAGE_MEMORY_SIGNATURES: Record<number, { tag: KageMemoryTag; title: string; move: MoveKey }> = {
  1: {
    tag: 'takeshi_draw',
    title: 'خسوف الذكريات — سحبة تاكيشي',
    move: mkMove(0.38, 0.14, 0.48, P_SHEATH_A, P_SHEATH_B, 28, 40, {
      heavy: true,
      sheathDraw: true,
      lunge: 5.2,
      kageMemoryTag: 'takeshi_draw',
      label: 'kage_mem_takeshi_draw',
    }),
  },
  2: {
    tag: 'shinobu_thrust',
    title: 'خسوف الذكريات — طعنة شينوبو',
    move: mkMove(0.56, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 37, 0, {
      peril: 3,
      sideStep: 1,
      lunge: 9.4,
      kageMemoryTag: 'shinobu_thrust',
      label: 'kage_mem_shinobu_thrust',
    }),
  },
  3: {
    tag: 'hayate_thunder',
    title: 'خسوف الذكريات — رد رعد هاياتي',
    move: mkMove(0.741, 0.2, 0.58, P_BOLT_A, P_BOLT_B, 49, 0, {
      peril: 4,
      heavy: true,
      hopUp: 4.5,
      lunge: 6.8,
      kageMemoryTag: 'hayate_thunder',
      label: 'kage_mem_hayate_thunder',
    }),
  },
};

// ─── 9 Phase-Matched Counters (§8.4: 3 per Phase, unique IDs) ────────────────
export const KAGE_COUNTERS: Record<
  | 'p1_iaido_slash_counter' | 'p1_eclipse_thrust_counter' | 'p1_royal_sweep_counter'
  | 'p2_yari_skewer_counter' | 'p2_storm_sweep_counter' | 'p2_sky_bolt_counter'
  | 'p3_nito_cross_counter' | 'p3_abyss_thunder_counter' | 'p3_crimson_slam_counter',
  BossComboDef
> = {
  p1_iaido_slash_counter: {
    id: 'kage_ctr_p1_iaido_slash',
    name: 'رد الإيايدو الملكي',
    moves: [mkMove(0.345, 0.14, 0.44, P_OH_A, P_OH_B, 27, 20, { lunge: 4.0, label: 'ctr_p1_iaido_slash' })],
    tags: ['counter', 'vertical', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.4,
    phases: [1],
    weight: 1.0,
    recoveryMul: 0.94,
  },
  p1_eclipse_thrust_counter: {
    id: 'kage_ctr_p1_eclipse_thrust',
    name: 'رد طعنة الخسوف',
    moves: [mkMove(0.603, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 36, 0, { peril: 3, lunge: 8.8, label: 'ctr_p1_eclipse_thrust' })],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 6.1,
    phases: [1],
    weight: 1.0,
    recoveryMul: 0.98,
  },
  p1_royal_sweep_counter: {
    id: 'kage_ctr_p1_royal_sweep',
    name: 'رد المسح الملكي',
    moves: [mkMove(0.552, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 32, 0, { peril: 2, lunge: 3.6, label: 'ctr_p1_royal_sweep' })],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.2,
    phases: [1],
    weight: 1.0,
    recoveryMul: 0.96,
  },
  p2_yari_skewer_counter: {
    id: 'kage_ctr_p2_yari_skewer',
    name: 'رد رمح العاصفة',
    moves: [mkMove(0.534, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 38, 0, { peril: 3, lunge: 9.4, label: 'ctr_p2_yari_skewer' })],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.6,
    maxRange: 6.2,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.92,
  },
  p2_storm_sweep_counter: {
    id: 'kage_ctr_p2_storm_sweep',
    name: 'رد دوامة الرمح',
    moves: [mkMove(0.5, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 32, 0, { peril: 2, lunge: 4.2, label: 'ctr_p2_storm_sweep' })],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.8,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.94,
  },
  p2_sky_bolt_counter: {
    id: 'kage_ctr_p2_sky_bolt',
    name: 'رد صاعقة الإمبراطور',
    moves: [mkMove(0.776, 0.2, 0.58, P_BOLT_A, P_BOLT_B, 48, 0, { peril: 4, heavy: true, lunge: 6.8, label: 'ctr_p2_sky_bolt' })],
    tags: ['counter', 'lightning', 'anti_air', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 6.9,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.92,
  },
  p3_nito_cross_counter: {
    id: 'kage_ctr_p3_nito_cross',
    name: 'رد تقاطع النصلين',
    moves: [mkMove(0.345, 0.16, 0.48, P_DUAL_A, P_DUAL_B, 34, 40, { heavy: true, m: 2, lunge: 4.6, label: 'ctr_p3_nito_cross' })],
    tags: ['counter', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.8,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.88,
  },
  p3_abyss_thunder_counter: {
    id: 'kage_ctr_p3_abyss_thunder',
    name: 'رد الرعد الأسود',
    moves: [mkMove(0.741, 0.2, 0.58, P_BOLT_A, P_BOLT_B, 50, 0, { peril: 4, heavy: true, lunge: 7.2, label: 'ctr_p3_abyss_thunder' })],
    tags: ['counter', 'lightning', 'anti_air', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 6.9,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.88,
  },
  p3_crimson_slam_counter: {
    id: 'kage_ctr_p3_crimson_slam',
    name: 'رد سحق الخسوف',
    moves: [
      mkMove(0.603, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 48, 0, {
        peril: 1,
        heavy: true,
        lunge: 6.4,
        groundWave: 'circular',
        label: 'ctr_p3_crimson_slam',
      }),
    ],
    tags: ['counter', 'slam', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.2,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.88,
  },
};

export const KAGE_COUNTER_IDS_BY_PHASE: Record<number, readonly string[]> = {
  1: [
    KAGE_COUNTERS.p1_iaido_slash_counter.id,
    KAGE_COUNTERS.p1_eclipse_thrust_counter.id,
    KAGE_COUNTERS.p1_royal_sweep_counter.id,
  ],
  2: [
    KAGE_COUNTERS.p2_yari_skewer_counter.id,
    KAGE_COUNTERS.p2_storm_sweep_counter.id,
    KAGE_COUNTERS.p2_sky_bolt_counter.id,
  ],
  3: [
    KAGE_COUNTERS.p3_nito_cross_counter.id,
    KAGE_COUNTERS.p3_abyss_thunder_counter.id,
    KAGE_COUNTERS.p3_crimson_slam_counter.id,
  ],
};

// ─── 15 Approved Combos (5 per Phase, exact §4 Table) ───────────────────────
export function buildKageCombosAndPhases(reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  // ── PHASE 1: Katana Iaido (5 Combos matching §4 Table) ───────────────────
  const p1Combos: BossComboDef[] = [
    {
      id: 'boss_p1_iaido_chain',
      name: 'سلسلة إيايدو الخسوف',
      // خفيفة 0.397 <- خفيفة 0.241 <- خفيفة 0.345 (0–4.2م, 3 فروع)
      moves: [
        mkMove(0.397, 0.14, 0.34, P_SL_A, P_SL_B, 22, 20, { lunge: 3.8, label: 'p1_ic_1' }),
        mkMove(0.241, 0.14, 0.34, P_SR_A, P_SR_B, 22, 20, { lunge: 3.2, label: 'p1_ic_2' }),
        mkMove(0.345, 0.14, 0.44, P_OH_A, P_OH_B, 26, 20, { lunge: 3.6, label: 'p1_ic_3' }),
      ],
      tags: ['opener', 'horizontal', 'vertical', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.75, 4.2),
      phases: [1],
      weight: 1.35,
      recoveryMul: 0.94,
      branches: [
        {
          id: 'b_blk_thrust',
          afterStep: 0,
          onOutcome: 'blocked',
          distance: 'mid',
          chance: 0.72,
          nextMoves: [mkMove(0.603, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 36, 0, { peril: 3, lunge: 8.8, label: 'p1_ic_br_blk' })],
        },
        {
          id: 'b_def_delay',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.7,
          delayMul: 1.24,
          nextMoves: [mkMove(0.517, 0.16, 0.48, P_HV_A, P_HV_B, 31, 40, { heavy: true, lunge: 3.8, label: 'p1_ic_br_def' })],
        },
        {
          id: 'b_whiff_repo',
          afterStep: 1,
          onOutcome: 'whiff',
          chance: 0.45,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.9,
        },
      ],
    },
    {
      id: 'boss_p1_diag_cross',
      name: 'قطع مائل صاعد',
      // خفيفة 0.414 <- خفيفة 0.276 <- ثقيلة 0.466 (0–4.0م, 1 فرع)
      moves: [
        mkMove(0.414, 0.14, 0.34, P_DIAG_DN_A, P_DIAG_DN_B, 22, 20, { lunge: 3.2, label: 'p1_dc_1' }),
        mkMove(0.276, 0.14, 0.34, P_DIAG_UP_A, P_DIAG_UP_B, 23, 20, { lunge: 3.0, label: 'p1_dc_2' }),
        mkMove(0.466, 0.16, 0.48, P_HV_A, P_HV_B, 34, 40, { heavy: true, lunge: 3.8, label: 'p1_dc_3' }),
      ],
      tags: ['diagonal', 'multi_hit', 'finisher', 'anti_air'],
      minRange: 0,
      maxRange: Math.max(reach + 1.55, 4.0),
      phases: [1],
      weight: 1.18,
      recoveryMul: 0.94,
      branches: [
        {
          id: 'b_air_rise',
          afterStep: 0,
          onOutcome: 'any',
          requiresAirborne: true,
          chance: 0.85,
          nextMoves: [
            mkMove(0.345, 0.15, 0.44, P_DIAG_UP_A, P_OH_A, 28, 40, { heavy: true, hopUp: 4.5, lunge: 4.4, label: 'p1_dc_br_air' }),
          ],
        },
      ],
    },
    {
      id: 'boss_p1_thrust_feint',
      name: 'طعنة الخسوف',
      // خفيفة 0.379 <- طعنة 0.638 (1.4–6.1م, 1 فرع)
      moves: [
        mkMove(0.379, 0.14, 0.36, P_SL_A, P_SL_B, 21, 20, { lunge: 3.6, label: 'p1_tf_light' }),
        mkMove(0.638, 0.16, 0.58, P_THRUST_A, P_THRUST_B, 36, 0, { peril: 3, lunge: 9.2, label: 'p1_tf_thrust' }),
      ],
      tags: ['thrust', 'gap_close', 'punish'],
      minRange: 1.4,
      maxRange: 6.1,
      phases: [1],
      weight: 1.12,
      recoveryMul: 0.96,
      branches: [
        {
          id: 'b_tf_whiff_repo',
          afterStep: 1,
          onOutcome: 'whiff',
          chance: 0.55,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.9,
        },
      ],
    },
    {
      id: 'boss_p1_delayed_cleave',
      name: 'شقّ متأخر خادع',
      // ثقيلة 0.66 <- خفيفة 0.241 (0–3.9م, 0 فروع)
      moves: [
        mkMove(0.66, 0.16, 0.46, P_HV_A, P_HV_B, 32, 40, { heavy: true, lunge: 3.6, label: 'p1_dcl_heavy' }),
        mkMove(0.241, 0.14, 0.42, P_SR_A, P_SR_B, 23, 20, { lunge: 3.4, label: 'p1_dcl_light' }),
      ],
      tags: ['delayed', 'heavy', 'vertical', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.45, 3.9),
      phases: [1],
      weight: 1.0,
      recoveryMul: 0.96,
    },
    {
      id: 'boss_p1_sweep_solo',
      name: 'مسح الساحة الملكي',
      // كاسحة 0.569 <- خفيفة 0.362 (0–4.1م, 1 فرع)
      moves: [
        mkMove(0.569, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 32, 0, { peril: 2, lunge: 3.6, label: 'p1_ss_sweep' }),
        mkMove(0.362, 0.14, 0.44, P_OH_A, P_OH_B, 26, 20, { lunge: 3.8, label: 'p1_ss_light' }),
      ],
      tags: ['sweep', 'horizontal', 'finisher'],
      minRange: 0,
      maxRange: Math.max(reach + 1.65, 4.1),
      phases: [1],
      weight: 0.98,
      recoveryMul: 0.96,
      branches: [
        {
          id: 'b_retreat_leap',
          afterStep: 0,
          onOutcome: 'any',
          requiresRetreating: true,
          chance: 0.72,
          nextMoves: [mkMove(0.466, 0.16, 0.48, P_HV_A, P_HV_B, 33, 40, { heavy: true, hopUp: 4.2, lunge: 8.4, label: 'p1_ss_br_leap' })],
        },
      ],
    },
  ];

  // ── PHASE 2: Storm Yari (5 Combos matching §4 Table) ─────────────────────
  const p2Combos: BossComboDef[] = [
    {
      id: 'boss_p2_yari_skewer',
      name: 'سلسلة رمح الصاعقة',
      // خفيفة 0.397 <- خفيفة 0.276 <- طعنة 0.534 (1–6.2م, 2 فرعان)
      moves: [
        mkMove(0.397, 0.14, 0.34, P_THRUST_A, P_SL_B, 23, 20, { lunge: 4.4, label: 'p2_ys_1' }),
        mkMove(0.276, 0.14, 0.34, P_SR_A, P_SR_B, 24, 20, { lunge: 4.0, label: 'p2_ys_2' }),
        mkMove(0.534, 0.16, 0.58, P_THRUST_A, P_THRUST_B, 38, 0, { peril: 3, lunge: 9.6, label: 'p2_ys_thrust' }),
      ],
      tags: ['opener', 'thrust', 'multi_hit', 'gap_close'],
      minRange: 1.0,
      maxRange: 6.2,
      phases: [2],
      weight: 1.38,
      recoveryMul: 0.9,
      branches: [
        {
          id: 'b_p2_close_sweep',
          afterStep: 0,
          onOutcome: 'blocked',
          distance: 'close',
          chance: 0.72,
          nextMoves: [mkMove(0.5, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 32, 0, { peril: 2, lunge: 4.0, label: 'p2_ys_br_blk' })],
        },
        {
          id: 'b_p2_bolt_end',
          afterStep: 1,
          onOutcome: 'hit',
          chance: 0.45,
          nextMoves: [mkMove(0.776, 0.2, 0.6, P_BOLT_A, P_BOLT_B, 48, 0, { peril: 4, heavy: true, lunge: 6.8, label: 'p2_ys_br_hit' })],
        },
      ],
    },
    {
      id: 'boss_p2_yari_spin',
      name: 'دوامة الرمح القاطعة',
      // خفيفة 0.379 <- كاسحة 0.5 (r=0.44) <- طعنة 0.534 (0.44 + 0.534 = 0.974 >= 0.7s!) (0–4.7م, 0 فروع)
      moves: [
        mkMove(0.379, 0.14, 0.34, P_SL_A, P_SR_B, 24, 20, { lunge: 4.0, label: 'p2_spin_1' }),
        mkMove(0.5, 0.16, 0.44, P_SWEEP_A, P_SWEEP_B, 32, 0, { peril: 2, lunge: 3.8, label: 'p2_spin_sweep' }),
        mkMove(0.534, 0.16, 0.58, P_THRUST_A, P_THRUST_B, 37, 0, { peril: 3, lunge: 9.0, label: 'p2_spin_thrust' }),
      ],
      tags: ['spin', 'sweep', 'thrust', 'multi_hit', 'horizontal'],
      minRange: 0,
      maxRange: Math.max(reach + 2.25, 4.7),
      phases: [2],
      weight: 1.2,
      recoveryMul: 0.9,
    },
    {
      id: 'boss_p2_sky_bolt',
      name: 'صاعقة السماء الإمبراطورية',
      // صاعقة 0.793 (1.6–6.9م, 0 فروع)
      moves: [mkMove(0.793, 0.2, 0.62, P_BOLT_A, P_BOLT_B, 49, 0, { peril: 4, heavy: true, lunge: 7.2, label: 'p2_sb_bolt' })],
      tags: ['lightning', 'solo', 'anti_air', 'punish'],
      minRange: 1.6,
      maxRange: 6.9,
      phases: [2],
      weight: 1.12,
      recoveryMul: 0.94,
    },
    {
      id: 'boss_p2_rising_gale',
      name: 'اندفاع الرمح الصاعد',
      // خفيفة 0.328 <- خفيفة 0.293 <- ساحقة 0.638 (0–5.1م, 0 فروع)
      moves: [
        mkMove(0.328, 0.14, 0.34, P_DIAG_UP_A, P_DIAG_UP_B, 24, 20, { hopUp: 4.0, lunge: 4.2, label: 'p2_rg_1' }),
        mkMove(0.293, 0.14, 0.34, P_DIAG_DN_A, P_DIAG_DN_B, 25, 20, { lunge: 3.6, label: 'p2_rg_2' }),
        mkMove(0.638, 0.17, 0.62, P_SLAM_A, P_SLAM_B, 45, 0, {
          peril: 1,
          heavy: true,
          lunge: 6.4,
          groundWave: 'circular',
          label: 'p2_rg_slam',
        }),
      ],
      tags: ['anti_air', 'diagonal', 'slam', 'finisher'],
      minRange: 0,
      maxRange: Math.max(reach + 2.65, 5.1),
      phases: [2],
      weight: 1.16,
      recoveryMul: 0.92,
    },
    {
      id: 'boss_p2_feint_lunge',
      name: 'طعنة متأخرة برمح العاصفة',
      // ثقيلة 0.637 <- خفيفة 0.259 <- كاسحة 0.5 (0.6–5.2م, 0 فروع)
      moves: [
        mkMove(0.637, 0.16, 0.44, P_HV_A, P_HV_B, 34, 40, { heavy: true, lunge: 4.4, label: 'p2_fl_1' }),
        mkMove(0.259, 0.14, 0.34, P_THRUST_A, P_SR_B, 25, 20, { lunge: 4.0, label: 'p2_fl_2' }),
        mkMove(0.5, 0.16, 0.58, P_SWEEP_A, P_SWEEP_B, 32, 0, { peril: 2, lunge: 4.0, label: 'p2_fl_sweep' }),
      ],
      tags: ['delayed', 'thrust', 'sweep'],
      minRange: 0.6,
      maxRange: 5.2,
      phases: [2],
      weight: 1.06,
      recoveryMul: 0.92,
    },
  ];

  // ── PHASE 3: Twin Blades & Black Lightning (5 Combos matching §4 Table) ──
  const p3Combos: BossComboDef[] = [
    {
      id: 'boss_p3_nito_eclipse',
      name: 'عاصفة النصلين المزدوجين',
      // 5 ضربات: خفيفة 0.328 <- خفيفة 0.19 <- خفيفة 0.19 <- ثقيلة 0.345 <- طعنة 0.483 (0–5.2م, 2 فرعان)
      moves: [
        mkMove(0.328, 0.13, 0.34, P_SL_A, P_SL_B, 24, 20, { lunge: 4.8, label: 'p3_ne_1' }),
        mkMove(0.19, 0.12, 0.34, mir(P_SL_A), mir(P_SL_B), 24, 20, { m: 1, lunge: 3.6, label: 'p3_ne_2' }),
        mkMove(0.19, 0.12, 0.34, P_SR_A, P_SR_B, 25, 20, { lunge: 3.6, label: 'p3_ne_3' }),
        mkMove(0.345, 0.16, 0.44, P_DUAL_A, P_DUAL_B, 34, 40, { heavy: true, m: 2, lunge: 4.2, label: 'p3_ne_4' }),
        mkMove(0.483, 0.16, 0.58, P_THRUST_A, P_THRUST_B, 39, 0, { peril: 3, lunge: 9.8, label: 'p3_ne_5' }),
      ],
      tags: ['opener', 'flurry', 'multi_hit', 'horizontal', 'thrust'],
      minRange: 0,
      maxRange: Math.max(reach + 2.75, 5.2),
      phases: [3],
      weight: 1.4,
      recoveryMul: 0.86,
      branches: [
        {
          id: 'b_p3_def_bolt',
          afterStep: 2,
          onOutcome: 'deflected',
          chance: 0.65,
          nextMoves: [mkMove(0.741, 0.2, 0.6, P_BOLT_A, P_BOLT_B, 49, 0, { peril: 4, heavy: true, lunge: 7.2, label: 'p3_ne_br_def' })],
        },
        {
          id: 'b_p3_ret_leap',
          afterStep: 1,
          onOutcome: 'any',
          requiresRetreating: true,
          chance: 0.78,
          nextMoves: [
            mkMove(0.362, 0.16, 0.44, P_HV_A, P_HV_B, 32, 40, { heavy: true, hopUp: 4.5, lunge: 9.2, label: 'p3_ne_br_leap' }),
            mkMove(0.362, 0.16, 0.5, P_DUAL_A, P_DUAL_B, 34, 40, { heavy: true, m: 2, lunge: 4.2, label: 'p3_ne_br_dual' }),
          ],
        },
      ],
    },
    {
      id: 'boss_p3_black_thunder',
      name: 'رعد الخسوف الأسود',
      // صاعقة 0.741 <- ثقيلة 0.362 (1.2–6.9م, 0 فروع)
      moves: [
        mkMove(0.741, 0.2, 0.58, P_BOLT_A, P_BOLT_B, 50, 0, { peril: 4, heavy: true, lunge: 7.4, label: 'p3_bt_bolt' }),
        mkMove(0.362, 0.16, 0.52, P_DUAL_A, P_DUAL_B, 36, 40, { heavy: true, m: 2, lunge: 4.6, label: 'p3_bt_dual' }),
      ],
      tags: ['lightning', 'anti_air', 'gap_close', 'punish'],
      minRange: 1.2,
      maxRange: 6.9,
      phases: [3],
      weight: 1.24,
      recoveryMul: 0.88,
    },
    {
      id: 'boss_p3_shadow_spin',
      name: 'رقصة السيفين الدوارة',
      // خفيفة 0.328 <- خفيفة 0.328 <- كاسحة 0.466 <- ثقيلة 0.362 (0–4.8م, 0 فروع)
      moves: [
        mkMove(0.328, 0.14, 0.34, mir(P_SL_A), mir(P_SL_B), 24, 20, { m: 1, lunge: 4.2, label: 'p3_ss_1' }),
        mkMove(0.328, 0.14, 0.34, P_SR_A, P_SR_B, 25, 20, { lunge: 4.0, label: 'p3_ss_2' }),
        mkMove(0.466, 0.16, 0.54, P_SWEEP_A, P_SWEEP_B, 32, 0, { peril: 2, lunge: 4.0, label: 'p3_ss_sweep' }),
        mkMove(0.362, 0.16, 0.52, P_DUAL_A, P_DUAL_B, 37, 40, { heavy: true, m: 2, lunge: 4.4, label: 'p3_ss_4' }),
      ],
      tags: ['spin', 'sweep', 'multi_hit', 'finisher'],
      minRange: 0,
      maxRange: Math.max(reach + 2.35, 4.8),
      phases: [3],
      weight: 1.22,
      recoveryMul: 0.88,
    },
    {
      id: 'boss_p3_aerial_cross',
      name: 'صعود التنين المتقاطع',
      // خفيفة 0.31 <- خفيفة 0.241 <- ساحقة 0.603 (0–5.1م, 0 فروع)
      moves: [
        mkMove(0.31, 0.14, 0.34, P_DIAG_UP_A, P_DIAG_UP_B, 26, 20, { hopUp: 4.2, lunge: 4.4, label: 'p3_ac_1' }),
        mkMove(0.241, 0.14, 0.34, mir(P_OH_A), mir(P_OH_B), 27, 20, { m: 1, lunge: 3.8, label: 'p3_ac_2' }),
        mkMove(0.603, 0.17, 0.62, P_SLAM_A, P_SLAM_B, 48, 0, {
          peril: 1,
          heavy: true,
          lunge: 6.8,
          groundWave: 'circular',
          label: 'p3_ac_slam',
        }),
      ],
      tags: ['anti_air', 'vertical', 'slam', 'finisher'],
      minRange: 0,
      maxRange: Math.max(reach + 2.65, 5.1),
      phases: [3],
      weight: 1.18,
      recoveryMul: 0.86,
    },
    {
      id: 'boss_p3_delayed_twin',
      name: 'وميض متأخر بالثنائي',
      // ثقيلة 0.592 <- خفيفة 0.207 <- ثقيلة 0.345 (0–4.7م, 0 فروع)
      moves: [
        mkMove(0.592, 0.16, 0.44, P_HV_A, P_HV_B, 35, 40, { heavy: true, lunge: 4.2, label: 'p3_dt_1' }),
        mkMove(0.207, 0.14, 0.34, mir(P_SR_A), mir(P_SR_B), 26, 20, { m: 1, lunge: 3.8, label: 'p3_dt_2' }),
        mkMove(0.345, 0.16, 0.52, P_DUAL_A, P_DUAL_B, 39, 40, { heavy: true, m: 2, lunge: 4.6, label: 'p3_dt_3' }),
      ],
      tags: ['delayed', 'diagonal', 'heavy', 'multi_hit', 'finisher'],
      minRange: 0,
      maxRange: Math.max(reach + 2.25, 4.7),
      phases: [3],
      weight: 1.14,
      recoveryMul: 0.88,
    },
  ];

  const allCounters = Object.values(KAGE_COUNTERS);
  const combos: BossComboDef[] = [...p1Combos, ...p2Combos, ...p3Combos, ...allCounters];

  // Protocol §11.7: starts at 0.81 recovery multiplier in P1 and decreases in P2/P3
  const phases: BossPhaseTuning[] = [
    {
      phase: 1,
      aggressionMul: 1.0,
      recoveryMul: 0.81,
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
      recoveryMul: 0.75,
      posturePressureMul: 1.14,
      defensiveFreqDelta: 0.03,
      normalBlockDelta: -0.05,
      perfectDeflectDelta: 0.05,
      defenseCdMul: 0.92,
      comboIds: p2Combos.map((c) => c.id),
    },
    {
      phase: 3,
      aggressionMul: 1.26,
      recoveryMul: 0.69,
      posturePressureMul: 1.26,
      defensiveFreqDelta: 0.06,
      normalBlockDelta: -0.09,
      perfectDeflectDelta: 0.09,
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
export function getKageCounterComboId(phase: number, lastCounterId?: string): string {
  const clamped = phase >= 3 ? 3 : phase === 2 ? 2 : 1;
  const pool = KAGE_COUNTER_IDS_BY_PHASE[clamped];
  for (const id of pool) {
    if (id !== lastCounterId) return id;
  }
  return pool[0];
}

// ─── Special Selection with Cooldowns, LOS, Anti-Repeat & Barrier Gate ──────
export function selectKageSpecial(
  phase: number,
  distance: number,
  hasLOS: boolean,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  barrierActive = false,
  rng: () => number = Math.random
): KageSpecialDef | null {
  if (!hasLOS) return null;
  if (phase >= 3 && !barrierActive && (cooldowns.sp_palace_barrier || 0) <= 0 && lastSpecialId !== 'sp_palace_barrier') {
    return KAGE_SPECIALS.sp_palace_barrier;
  }
  const eligible = KAGE_SPECIAL_IDS
    .map((id) => KAGE_SPECIALS[id])
    .filter((sp) => {
      if (!sp.phases.includes(phase)) return false;
      if (sp.id === 'sp_palace_barrier' && barrierActive) return false;
      if (sp.id === lastSpecialId) return false;
      if ((cooldowns[sp.id] || 0) > 0) return false;
      if (distance < sp.minRange || distance > sp.maxRange) return false;
      return true;
    });
  if (!eligible.length) return null;
  return eligible[Math.floor(rng() * eligible.length) % eligible.length];
}

// ─── Signature ★ «خسوف الذكريات» Phase Selection ───────────────────────────
export function selectKageMemorySignature(
  phase: number,
  memoryUsedPhase: number | undefined,
  hasLOS: boolean,
  distance: number
): { tag: KageMemoryTag; title: string; move: MoveKey } | null {
  if (!hasLOS || memoryUsedPhase === phase || distance > 7.5) return null;
  return KAGE_MEMORY_SIGNATURES[phase >= 3 ? 3 : phase === 2 ? 2 : 1] || null;
}

// ─── Phase 3 Signature Lightning Clash (Hayate Echo) ─────────────────────────
export function stepKageEclipseLightning(
  pendingExchange: boolean,
  phase: number
): {
  outcome: 'enemy_counter_bolt' | 'stun_and_break';
  nextPending: boolean;
} {
  if (phase >= 3 && !pendingExchange) {
    return {
      outcome: 'enemy_counter_bolt',
      nextPending: true,
    };
  }
  return {
    outcome: 'stun_and_break',
    nextPending: false,
  };
}

// ─── Phase 3 «حاجز القصر» Narrowed Arena Bounds ─────────────────────────────
export function getKageBarrierArena(
  arena: [number, number, number, number] = KAGE_ARENA,
  barrierActive = false
): [number, number, number, number] {
  if (!barrierActive) return arena;
  return [
    arena[0] + KAGE_P3_BARRIER_INSET,
    arena[1] - KAGE_P3_BARRIER_INSET,
    arena[2] + KAGE_P3_BARRIER_INSET,
    arena[3] - KAGE_P3_BARRIER_INSET,
  ];
}

// ─── Protocol §19.5: Double Prosthetic Tool Pursuit ───────────────────────────
export function getKageDoubleToolPursuit(phase: number, reach: number): BossComboDef {
  const { combos } = buildKageCombosAndPhases(reach);
  const targetId =
    phase >= 3
      ? 'boss_p3_black_thunder'
      : phase === 2
        ? 'boss_p2_yari_skewer'
        : 'boss_p1_thrust_feint';
  return combos.find((c) => c.id === targetId) || combos[0];
}

// ─── Protocol §15.8: Opener Feint Delay (+0.25s, NEVER on Peril/Lightning/Repeat) ─
export function shouldKageDelayOpener(
  hasPerilous: boolean,
  hasLightning: boolean,
  lastHadFeint: boolean,
  rng: () => number = Math.random
): boolean {
  if (hasPerilous || hasLightning || lastHadFeint) return false;
  return rng() < KAGE_FEINT_CHANCE;
}
