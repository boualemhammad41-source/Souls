import type { MoveKey, Pose } from '../../combat/combat';
import type { BossComboDef, BossPhaseTuning } from './bossCombatAI';

export const OBORO_ID = 'mboss_kokuen';
export const OBORO_ARENA: [number, number, number, number] = [-55, -27, -459, -429];
export const OBORO_PERIL_MIN_GAP = 0.7;
export const OBORO_SMOKE_BLIND_DUR = 1.5;
export const OBORO_OPENER_FEINT_DELAY = 0.25;
export const OBORO_SPECIAL_LINK_MIN_GAP = 0.5;
export const OBORO_FEINT_CHANCE = 0.36;
export const OBORO_P3_ORB_COUNT = 3;
export const OBORO_REAPPEAR_EXPOSE_WINDOW = 1.65;
export const OBORO_FIRECRACKER_PIN_MUL = 1.45;
export const OBORO_VANISH_DISABLE_TORCH_COUNT = 2;
export const OBORO_TORCH_LIGHT_RAD = 2.6;
export const OBORO_ARENA_MARGIN = 1.4;

// 4 Crypt Torch brazier positions inside Oboro's arena [-55, -27, -459, -429] (clear of columns)
export const OBORO_TORCH_SPOTS: ReadonlyArray<{ id: string; x: number; z: number; label: string }> = [
  { id: 'torch_nw', x: -51, z: -454, label: 'المشعل الشمالي الغربي' },
  { id: 'torch_ne', x: -32, z: -454, label: 'المشعل الشمالي الشرقي' },
  { id: 'torch_sw', x: -51, z: -434, label: 'المشعل الجنوبي الغربي' },
  { id: 'torch_se', x: -32, z: -434, label: 'المشعل الجنوبي الشرقي' },
];

// ─── Reusable 5-DOF Poses tuned for Royal Crypt Scythe & Twin Dark Blades ────
const P_SL_A: Pose = [-0.46, 1.38, 0.14, -2.14, 0.2];
const P_SL_B: Pose = [0.26, 1.18, 0.5, 1.48, -0.1];
const P_SR_A: Pose = [0.28, 1.38, 0.26, 2.04, 0.12];
const P_SR_B: Pose = [-0.4, 1.18, 0.46, -1.52, -0.12];
const P_HV_A: Pose = [-0.34, 2.06, -0.14, -0.32, 2.52];
const P_HV_B: Pose = [0.12, 0.84, 0.64, 0.18, -0.54];
const P_OH_A: Pose = [0.0, 2.04, -0.05, 0.0, 2.34];
const P_OH_B: Pose = [0.0, 0.94, 0.58, 0.0, -0.36];
const P_SWEEP_A: Pose = [-0.54, 0.74, 0.12, -2.18, -0.12];
const P_SWEEP_B: Pose = [0.34, 0.64, 0.54, 1.66, -0.22];
const P_SLAM_A: Pose = [0.0, 2.24, -0.22, 0.0, 2.7];
const P_SLAM_B: Pose = [0.0, 0.56, 0.68, 0.0, -0.84];
const P_THRUST_A: Pose = [-0.3, 1.18, -0.34, 0.0, 0.0];
const P_THRUST_B: Pose = [-0.08, 1.18, 0.88, 0.0, 0.0];
const P_BOLT_A: Pose = [0.18, 2.14, -0.16, 0.58, 2.54];
const P_BOLT_B: Pose = [-0.28, 0.92, 0.68, -1.72, -0.48];
const P_GRAB_A: Pose = [-0.42, 1.48, -0.26, -0.68, 0.45];
const P_GRAB_B: Pose = [0.06, 1.24, 0.92, 0.42, -0.28];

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
export const OBORO_SPECIAL_IDS = [
  'sp_terror_wave',
  'sp_spectral_shift',
  'sp_warden_grasp',
] as const;
export type OboroSpecialId = (typeof OBORO_SPECIAL_IDS)[number];

export interface OboroSpecialDef {
  id: OboroSpecialId;
  name: string;
  phases: number[];
  cooldown: number;
  minRange: number;
  maxRange: number;
  requiresLOS: boolean;
  recoveryMul: number;
  moves: MoveKey[];
}

export const OBORO_SPECIALS: Record<OboroSpecialId, OboroSpecialDef> = {
  sp_terror_wave: {
    id: 'sp_terror_wave',
    name: 'موجة الرعب',
    phases: [1, 2, 3],
    cooldown: 6.2,
    minRange: 0,
    maxRange: 7.0,
    requiresLOS: true,
    recoveryMul: 1.32,
    moves: [
      mkMove(0.7, 0.17, 0.6, P_SLAM_A, P_SLAM_B, 42, 0, {
        peril: 1,
        heavy: true,
        lunge: 5.8,
        groundWave: 'circular',
        isOboroSpecial: true,
        label: 'sp_terror_wave',
      }),
    ],
  },
  sp_spectral_shift: {
    id: 'sp_spectral_shift',
    name: 'الانتقال الطيفي',
    phases: [1, 2, 3],
    cooldown: 5.4,
    minRange: 2.2,
    maxRange: 12.0,
    requiresLOS: true,
    recoveryMul: 1.18,
    moves: [
      mkMove(0.42, 0.14, 0.56, P_SL_A, P_SL_B, 24, 20, {
        lunge: 5.4,
        sideStep: 1,
        isOboroSpecial: true,
        oboroPhantomFeint: true,
        label: 'sp_spectral_shift',
      }),
    ],
  },
  sp_warden_grasp: {
    id: 'sp_warden_grasp',
    name: 'قبضة الحارس',
    phases: [1, 2, 3],
    cooldown: 6.8,
    minRange: 0,
    maxRange: 4.8,
    requiresLOS: true,
    recoveryMul: 1.38,
    moves: [
      // Dedicated Unblockable Grab (§6.3): dodged only by roll / Mist Raven / spacing; cannot be blocked or parried
      mkMove(0.64, 0.16, 0.62, P_GRAB_A, P_GRAB_B, 38, 0, {
        peril: 1,
        heavy: true,
        oboroGrab: true,
        lunge: 6.6,
        isOboroSpecial: true,
        label: 'sp_warden_grasp',
      }),
    ],
  },
};

// ─── 9 Phase-Matched Counters (§8.4: 3 per Phase, unique IDs) ────────────────
export const OBORO_COUNTERS: Record<
  | 'p1_scythe_hook_counter' | 'p1_crypt_pierce_counter' | 'p1_ossuary_sweep_counter'
  | 'p2_wraith_reap_counter' | 'p2_specter_sweep_counter' | 'p2_royal_bolt_counter'
  | 'p3_night_verdict_counter' | 'p3_abyss_bolt_counter' | 'p3_headstone_pierce_counter',
  BossComboDef
> = {
  p1_scythe_hook_counter: {
    id: 'oboro_ctr_p1_scythe_hook',
    name: 'رد المنجل المعقوف',
    moves: [
      mkMove(0.4, 0.14, 0.44, P_OH_A, P_OH_B, 25, 22, { lunge: 4.4, label: 'ctr_p1_scythe_hook' }),
    ],
    tags: ['counter', 'vertical', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.5,
    phases: [1],
    weight: 1.0,
    recoveryMul: 0.96,
  },
  p1_crypt_pierce_counter: {
    id: 'oboro_ctr_p1_crypt_pierce',
    name: 'طعنة السرداب المرتدة',
    moves: [
      mkMove(0.685, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 33, 0, { peril: 3, lunge: 8.8, label: 'ctr_p1_crypt_pierce' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 6.7,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.0,
  },
  p1_ossuary_sweep_counter: {
    id: 'oboro_ctr_p1_ossuary_sweep',
    name: 'كسحة العظام المرتدة',
    moves: [
      mkMove(0.611, 0.16, 0.54, P_SWEEP_A, P_SWEEP_B, 29, 0, { peril: 2, lunge: 3.6, label: 'ctr_p1_ossuary_sweep' }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.5,
    phases: [1],
    weight: 1.0,
    recoveryMul: 0.98,
  },
  p2_wraith_reap_counter: {
    id: 'oboro_ctr_p2_wraith_reap',
    name: 'حصد الأرواح المرتد',
    moves: [
      mkMove(0.389, 0.16, 0.46, P_HV_A, P_HV_B, 30, 36, { heavy: true, lunge: 5.0, label: 'ctr_p2_wraith_reap' }),
    ],
    tags: ['counter', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.0,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.92,
  },
  p2_specter_sweep_counter: {
    id: 'oboro_ctr_p2_specter_sweep',
    name: 'كسحة الطيف المرتدة',
    moves: [
      mkMove(0.556, 0.16, 0.52, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 4.0, label: 'ctr_p2_specter_sweep' }),
    ],
    tags: ['counter', 'sweep', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.0,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.94,
  },
  p2_royal_bolt_counter: {
    id: 'oboro_ctr_p2_royal_bolt',
    name: 'صاعقة العرش المرتدة',
    moves: [
      mkMove(0.778, 0.2, 0.6, P_BOLT_A, P_BOLT_B, 44, 0, { peril: 4, heavy: true, lunge: 6.4, label: 'ctr_p2_royal_bolt' }),
    ],
    tags: ['counter', 'lightning', 'anti_air', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 6.6,
    phases: [2],
    weight: 1.0,
    recoveryMul: 0.94,
  },
  p3_night_verdict_counter: {
    id: 'oboro_ctr_p3_night_verdict',
    name: 'حكم الظلام المرتد',
    moves: [
      mkMove(0.63, 0.17, 0.56, P_SLAM_A, P_SLAM_B, 46, 0, {
        peril: 1,
        heavy: true,
        lunge: 6.2,
        groundWave: 'circular',
        label: 'ctr_p3_night_verdict',
      }),
    ],
    tags: ['counter', 'slam', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.5,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.88,
  },
  p3_abyss_bolt_counter: {
    id: 'oboro_ctr_p3_abyss_bolt',
    name: 'صاعقة الهاوية المرتدة',
    moves: [
      mkMove(0.722, 0.2, 0.62, P_BOLT_A, P_BOLT_B, 48, 0, {
        peril: 4,
        heavy: true,
        lunge: 6.4,
        label: 'ctr_p3_abyss_bolt',
      }),
    ],
    tags: ['counter', 'lightning', 'anti_air', 'solo', 'punish'],
    minRange: 0.6,
    maxRange: 6.8,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.9,
  },
  p3_headstone_pierce_counter: {
    id: 'oboro_ctr_p3_headstone_pierce',
    name: 'نفاذ الشاهد المرتد',
    moves: [
      mkMove(0.556, 0.16, 0.52, P_THRUST_A, P_THRUST_B, 36, 0, { peril: 3, lunge: 9.6, label: 'ctr_p3_headstone_pierce' }),
    ],
    tags: ['counter', 'thrust', 'gap_close', 'solo', 'punish'],
    minRange: 0.8,
    maxRange: 7.0,
    phases: [3],
    weight: 1.0,
    recoveryMul: 0.9,
  },
};

export const OBORO_COUNTER_IDS_BY_PHASE: Record<number, readonly string[]> = {
  1: [
    OBORO_COUNTERS.p1_scythe_hook_counter.id,
    OBORO_COUNTERS.p1_crypt_pierce_counter.id,
    OBORO_COUNTERS.p1_ossuary_sweep_counter.id,
  ],
  2: [
    OBORO_COUNTERS.p2_wraith_reap_counter.id,
    OBORO_COUNTERS.p2_specter_sweep_counter.id,
    OBORO_COUNTERS.p2_royal_bolt_counter.id,
  ],
  3: [
    OBORO_COUNTERS.p3_night_verdict_counter.id,
    OBORO_COUNTERS.p3_abyss_bolt_counter.id,
    OBORO_COUNTERS.p3_headstone_pierce_counter.id,
  ],
};

// ─── 15 Approved Combos (5 per Phase, exact §4 Table) ───────────────────────
export function buildOboroCombosAndPhases(reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  // ── PHASE 1: Royal Crypt Scythe (5 Combos matching §4 Table) ─────────────
  const p1Combos: BossComboDef[] = [
    {
      id: 'oboro_p1_grave_harvest',
      name: 'حصاد القبور',
      // خفيفة 0.389 -> خفيفة 0.222 -> خفيفة 0.241 (0-4.5م, 3 فروع)
      moves: [
        mkMove(0.389, 0.14, 0.34, P_SL_A, P_SL_B, 21, 20, { lunge: 4.5, label: 'p1_gh_1' }),
        mkMove(0.222, 0.14, 0.34, P_SR_A, P_SR_B, 21, 20, { lunge: 3.5, label: 'p1_gh_2' }),
        mkMove(0.241, 0.14, 0.42, P_OH_A, P_OH_B, 24, 20, { lunge: 3.8, label: 'p1_gh_3' }),
      ],
      tags: ['opener', 'horizontal', 'vertical', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.85, 4.5),
      phases: [1],
      weight: 1.38,
      recoveryMul: 0.94,
      branches: [
        {
          id: 'oboro_gh_def_phantom',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.42,
          delayMul: 1.24,
          nextMoves: [
            mkMove(0.52, 0.16, 0.48, P_HV_A, P_HV_B, 29, 40, {
              heavy: true,
              lunge: 4.0,
              oboroPhantomFeint: true,
              label: 'p1_gh_br_def',
            }),
          ],
        },
        {
          id: 'oboro_gh_blk_sweep',
          afterStep: 1,
          onOutcome: 'blocked',
          chance: 0.38,
          nextMoves: [mkMove(0.611, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 29, 0, { peril: 2, lunge: 3.6, label: 'p1_gh_br_blk' })],
        },
        {
          id: 'oboro_gh_whiff_stop',
          afterStep: 1,
          onOutcome: 'whiff',
          chance: 0.4,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.92,
        },
      ],
    },
    {
      id: 'oboro_p1_dead_hook',
      name: 'خطاف الموتى',
      // خفيفة 0.389 -> خفيفة 0.259 -> ثقيلة 0.407 (0-4.2م, 2 فرعان)
      moves: [
        mkMove(0.389, 0.14, 0.34, P_SL_A, P_SL_B, 21, 20, { lunge: 4.2, label: 'p1_dh_1' }),
        mkMove(0.259, 0.14, 0.34, P_SR_A, P_SR_B, 22, 20, { lunge: 3.4, label: 'p1_dh_2' }),
        mkMove(0.407, 0.16, 0.44, P_HV_A, P_HV_B, 29, 40, { heavy: true, lunge: 4.0, label: 'p1_dh_3' }),
      ],
      tags: ['opener', 'heavy', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.55, 4.2),
      phases: [1],
      weight: 1.26,
      recoveryMul: 0.94,
      branches: [
        {
          id: 'oboro_dh_anti_air',
          afterStep: 0,
          onOutcome: 'any',
          requiresAirborne: true,
          chance: 0.72,
          nextMoves: [
            mkMove(0.42, 0.15, 0.46, P_OH_A, P_OH_B, 28, 40, {
              heavy: true,
              hopUp: 4.8,
              lunge: 4.4,
              label: 'p1_dh_br_air',
            }),
          ],
        },
        {
          id: 'oboro_dh_whiff_repo',
          afterStep: 0,
          onOutcome: 'whiff',
          chance: 0.42,
          endCombo: true,
          reposition: true,
          endRecoveryMul: 0.9,
        },
      ],
    },
    {
      id: 'oboro_p1_crypt_hand',
      name: 'يد من السرداب',
      // طعنة 0.685 (1.3-6.7م, 1 فرع)
      moves: [
        mkMove(0.685, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 34, 0, { peril: 3, lunge: 9.0, label: 'p1_ch_thrust' }),
      ],
      tags: ['thrust', 'gap_close', 'punish', 'solo'],
      minRange: 1.3,
      maxRange: 6.7,
      phases: [1],
      weight: 1.18,
      recoveryMul: 0.96,
      branches: [
        {
          id: 'oboro_ch_heal_follow',
          afterStep: 0,
          onOutcome: 'any',
          requiresHealing: true,
          chance: 0.76,
          nextMoves: [mkMove(0.37, 0.14, 0.42, P_OH_A, P_OH_B, 24, 20, { lunge: 5.0, label: 'p1_ch_br_heal' })],
        },
      ],
    },
    {
      id: 'oboro_p1_bone_circle',
      name: 'دائرة العظام',
      // خفيفة 0.426 -> كاسحة 0.611 (0-4.5م, 0 فروع)
      moves: [
        mkMove(0.426, 0.14, 0.36, P_SL_A, P_SL_B, 22, 20, { lunge: 4.0, label: 'p1_bc_light' }),
        mkMove(0.611, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 29, 0, { peril: 2, lunge: 3.6, label: 'p1_bc_sweep' }),
      ],
      tags: ['sweep', 'horizontal', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.85, 4.5),
      phases: [1],
      weight: 1.14,
      recoveryMul: 0.96,
    },
    {
      id: 'oboro_p1_grave_breaths',
      name: 'أنفاس القبر',
      // ثقيلة 0.782 -> ساحقة 0.722 (0-4.2م, 0 فروع)
      moves: [
        mkMove(0.782, 0.16, 0.48, P_HV_A, P_HV_B, 31, 40, { heavy: true, lunge: 4.2, label: 'p1_gb_heavy' }),
        mkMove(0.722, 0.17, 0.6, P_SLAM_A, P_SLAM_B, 42, 0, {
          peril: 1,
          heavy: true,
          lunge: 5.4,
          groundWave: 'circular',
          label: 'p1_gb_slam',
        }),
      ],
      tags: ['delayed', 'heavy', 'slam', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 1.55, 4.2),
      phases: [1],
      weight: 1.06,
      recoveryMul: 1.02,
    },
  ];

  // ── PHASE 2: Spirits & Terror (5 Combos matching §4 Table) ────────────────
  const p2Combos: BossComboDef[] = [
    {
      id: 'oboro_p2_spirit_procession',
      name: 'موكب الأرواح',
      // خفيفة 0.333 -> خفيفة 0.204 -> خفيفة 0.204 -> ثقيلة 0.389 (0-5.0م, 3 فروع)
      moves: [
        mkMove(0.333, 0.14, 0.34, P_SL_A, P_SL_B, 22, 20, { lunge: 4.6, label: 'p2_sp_1' }),
        mkMove(0.204, 0.14, 0.34, P_SR_A, P_SR_B, 22, 20, { lunge: 3.6, label: 'p2_sp_2' }),
        mkMove(0.204, 0.14, 0.34, P_OH_A, P_OH_B, 23, 20, { lunge: 3.6, label: 'p2_sp_3' }),
        mkMove(0.389, 0.16, 0.46, P_HV_A, P_HV_B, 30, 40, { heavy: true, lunge: 4.4, label: 'p2_sp_4' }),
      ],
      tags: ['opener', 'flurry', 'heavy', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.35, 5.0),
      phases: [2],
      weight: 1.4,
      recoveryMul: 0.9,
      branches: [
        {
          id: 'oboro_sp_def_phantom',
          afterStep: 1,
          onOutcome: 'deflected',
          chance: 0.44,
          delayMul: 1.24,
          nextMoves: [
            mkMove(0.48, 0.16, 0.48, P_HV_A, P_HV_B, 31, 40, {
              heavy: true,
              lunge: 4.2,
              oboroPhantomFeint: true,
              label: 'p2_sp_br_def',
            }),
          ],
        },
        {
          id: 'oboro_sp_blk_sweep',
          afterStep: 1,
          onOutcome: 'blocked',
          chance: 0.38,
          nextMoves: [mkMove(0.556, 0.16, 0.56, P_SWEEP_A, P_SWEEP_B, 30, 0, { peril: 2, lunge: 4.0, label: 'p2_sp_br_blk' })],
        },
        {
          id: 'oboro_sp_whiff_stop',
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
      id: 'oboro_p2_dark_mill',
      name: 'رحى الظلام',
      // خفيفة 0.37 -> خفيفة 0.278 -> ساحقة 0.667 (0-4.8م, 0 فروع)
      moves: [
        mkMove(0.37, 0.14, 0.34, P_SL_A, P_SL_B, 22, 20, { lunge: 4.4, label: 'p2_dm_1' }),
        mkMove(0.278, 0.14, 0.34, P_SR_A, P_SR_B, 23, 20, { lunge: 3.6, label: 'p2_dm_2' }),
        mkMove(0.667, 0.17, 0.58, P_SLAM_A, P_SLAM_B, 44, 0, {
          peril: 1,
          heavy: true,
          lunge: 6.0,
          groundWave: 'circular',
          label: 'p2_dm_slam',
        }),
      ],
      tags: ['flurry', 'slam', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.15, 4.8),
      phases: [2],
      weight: 1.24,
      recoveryMul: 0.9,
    },
    {
      id: 'oboro_p2_throne_cry',
      name: 'صرخة العرش',
      // صاعقة 0.815 -> خفيفة 0.315 (1.4-7.1م, 0 فروع)
      moves: [
        mkMove(0.815, 0.2, 0.58, P_BOLT_A, P_BOLT_B, 44, 0, { peril: 4, heavy: true, lunge: 6.8, label: 'p2_tc_bolt' }),
        mkMove(0.315, 0.14, 0.42, P_SR_A, P_SR_B, 24, 20, { lunge: 3.8, label: 'p2_tc_light' }),
      ],
      tags: ['lightning', 'anti_air', 'gap_close', 'multi_hit'],
      minRange: 1.4,
      maxRange: 7.1,
      phases: [2],
      weight: 1.22,
      recoveryMul: 0.92,
    },
    {
      id: 'oboro_p2_hanged_pull',
      name: 'جذب المعلّقين',
      // خفيفة 0.333 -> خفيفة 0.315 -> ثقيلة 0.37 (0-5.0م, 0 فروع)
      moves: [
        mkMove(0.333, 0.14, 0.34, P_SL_A, P_SL_B, 23, 20, { lunge: 4.4, label: 'p2_hp_1' }),
        mkMove(0.315, 0.14, 0.34, P_SR_A, P_SR_B, 24, 20, { lunge: 3.8, label: 'p2_hp_2' }),
        mkMove(0.37, 0.16, 0.46, P_HV_A, P_HV_B, 31, 40, { heavy: true, lunge: 4.6, label: 'p2_hp_3' }),
      ],
      tags: ['horizontal', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.35, 5.0),
      phases: [2],
      weight: 1.18,
      recoveryMul: 0.9,
    },
    {
      id: 'oboro_p2_dynasty_seal',
      name: 'ختم السلالة',
      // صاعقة 0.778 (0.8-6.2م, 0 فروع)
      moves: [
        mkMove(0.778, 0.2, 0.62, P_BOLT_A, P_BOLT_B, 46, 0, { peril: 4, heavy: true, lunge: 6.4, label: 'p2_ds_bolt' }),
      ],
      tags: ['lightning', 'anti_air', 'gap_close', 'solo'],
      minRange: 0.8,
      maxRange: 6.2,
      phases: [2],
      weight: 1.1,
      recoveryMul: 0.94,
    },
  ];

  // ── PHASE 3: Blade of Eternal Darkness (5 Combos matching §4 Table) ────────
  const p3Combos: BossComboDef[] = [
    {
      id: 'oboro_p3_eternal_night',
      name: 'الليل الأبدي',
      // 5 ضربات: خفيفة 0.296 -> خفيفة 0.167 -> خفيفة 0.167 -> خفيفة 0.167 -> ثقيلة 0.352 (0-5.4م, 2 فرعان)
      moves: [
        mkMove(0.296, 0.13, 0.34, P_SL_A, P_SL_B, 23, 20, { lunge: 5.0, label: 'p3_en_1' }),
        mkMove(0.167, 0.12, 0.34, P_SR_A, P_SR_B, 23, 20, { lunge: 3.8, label: 'p3_en_2' }),
        mkMove(0.167, 0.12, 0.34, P_SL_A, P_SL_B, 24, 20, { lunge: 3.6, label: 'p3_en_3' }),
        mkMove(0.167, 0.12, 0.34, P_OH_A, P_OH_B, 25, 20, { lunge: 3.6, label: 'p3_en_4' }),
        mkMove(0.352, 0.16, 0.46, P_HV_A, P_HV_B, 32, 40, { heavy: true, lunge: 4.8, label: 'p3_en_5' }),
      ],
      tags: ['opener', 'flurry', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.75, 5.4),
      phases: [3],
      weight: 1.42,
      recoveryMul: 0.86,
      branches: [
        {
          id: 'oboro_en_def_phantom',
          afterStep: 2,
          onOutcome: 'deflected',
          chance: 0.46,
          delayMul: 1.24,
          nextMoves: [
            mkMove(0.46, 0.16, 0.48, P_HV_A, P_HV_B, 32, 40, {
              heavy: true,
              lunge: 4.4,
              oboroPhantomFeint: true,
              label: 'p3_en_br_def',
            }),
          ],
        },
        {
          id: 'oboro_en_ret_thrust',
          afterStep: 1,
          onOutcome: 'any',
          requiresRetreating: true,
          chance: 0.68,
          nextMoves: [mkMove(0.556, 0.16, 0.54, P_THRUST_A, P_THRUST_B, 36, 0, { peril: 3, lunge: 10.0, label: 'p3_en_br_ret' })],
        },
      ],
    },
    {
      id: 'oboro_p3_extinguished_torches',
      name: 'انطفاء المشاعل',
      // صاعقة 0.741 -> خفيفة 0.296 -> ساحقة 0.63 (0.8-7.1م, 0 فروع)
      moves: [
        mkMove(0.741, 0.2, 0.56, P_BOLT_A, P_BOLT_B, 48, 0, { peril: 4, heavy: true, lunge: 7.2, label: 'p3_et_bolt' }),
        mkMove(0.296, 0.14, 0.34, P_OH_A, P_OH_B, 27, 20, { lunge: 4.0, label: 'p3_et_light' }),
        mkMove(0.63, 0.17, 0.6, P_SLAM_A, P_SLAM_B, 49, 0, {
          peril: 1,
          heavy: true,
          lunge: 6.4,
          groundWave: 'circular',
          label: 'p3_et_slam',
        }),
      ],
      tags: ['lightning', 'slam', 'anti_air', 'gap_close', 'multi_hit'],
      minRange: 0.8,
      maxRange: 7.1,
      phases: [3],
      weight: 1.28,
      recoveryMul: 0.88,
    },
    {
      id: 'oboro_p3_four_headstones',
      name: 'أربعة شواهد',
      // خفيفة 0.333 -> خفيفة 0.222 -> كاسحة 0.519 -> طعنة 0.556 (r=0.44 + w=0.556 = 0.996 >= 0.7s!)
      moves: [
        mkMove(0.333, 0.14, 0.34, P_SL_A, P_SL_B, 24, 20, { lunge: 4.8, label: 'p3_fh_1' }),
        mkMove(0.222, 0.14, 0.34, P_SR_A, P_SR_B, 24, 20, { lunge: 3.6, label: 'p3_fh_2' }),
        mkMove(0.519, 0.16, 0.44, P_SWEEP_A, P_SWEEP_B, 32, 0, { peril: 2, lunge: 4.0, label: 'p3_fh_sweep' }),
        mkMove(0.556, 0.16, 0.56, P_THRUST_A, P_THRUST_B, 36, 0, { peril: 3, lunge: 9.8, label: 'p3_fh_thrust' }),
      ],
      tags: ['flurry', 'sweep', 'thrust', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.75, 5.4),
      phases: [3],
      weight: 1.24,
      recoveryMul: 0.86,
    },
    {
      id: 'oboro_p3_hour_of_death',
      name: 'ساعة الموت',
      // ثقيلة 0.611 -> ثقيلة 0.352 (0-4.7م, 0 فروع — إيقاع خادع بطيء ثم خاطف)
      moves: [
        mkMove(0.611, 0.16, 0.44, P_HV_A, P_HV_B, 32, 40, { heavy: true, lunge: 4.6, label: 'p3_hod_1' }),
        mkMove(0.352, 0.15, 0.48, P_OH_A, P_OH_B, 32, 40, { heavy: true, lunge: 4.4, label: 'p3_hod_2' }),
      ],
      tags: ['delayed', 'heavy', 'vertical', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: Math.max(reach + 2.05, 4.7),
      phases: [3],
      weight: 1.18,
      recoveryMul: 0.88,
    },
    {
      id: 'oboro_p3_starless_sky',
      name: 'سماء بلا نجوم',
      // خفيفة 0.315 -> صاعقة 0.722 (0-5.8م, 0 فروع)
      moves: [
        mkMove(0.315, 0.14, 0.36, P_SL_A, P_SL_B, 25, 20, { lunge: 4.4, label: 'p3_ss_light' }),
        mkMove(0.722, 0.2, 0.62, P_BOLT_A, P_BOLT_B, 49, 0, { peril: 4, heavy: true, lunge: 6.6, label: 'p3_ss_bolt' }),
      ],
      tags: ['lightning', 'anti_air', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: 5.8,
      phases: [3],
      weight: 1.18,
      recoveryMul: 0.88,
    },
  ];

  const allCounters = Object.values(OBORO_COUNTERS);
  const combos: BossComboDef[] = [...p1Combos, ...p2Combos, ...p3Combos, ...allCounters];

  // Protocol §11.7: starts at 0.95 recovery multiplier in P1 and decreases in later phases
  const phases: BossPhaseTuning[] = [
    {
      phase: 1,
      aggressionMul: 1.0,
      recoveryMul: 0.95,
      posturePressureMul: 1.0,
      defensiveFreqDelta: 0.0,
      normalBlockDelta: 0.0,
      perfectDeflectDelta: 0.0,
      defenseCdMul: 1.0,
      comboIds: p1Combos.map((c) => c.id),
    },
    {
      phase: 2,
      aggressionMul: 1.12,
      recoveryMul: 0.87,
      posturePressureMul: 1.12,
      defensiveFreqDelta: 0.03,
      normalBlockDelta: -0.05,
      perfectDeflectDelta: 0.05,
      defenseCdMul: 0.92,
      comboIds: p2Combos.map((c) => c.id),
    },
    {
      phase: 3,
      aggressionMul: 1.24,
      recoveryMul: 0.79,
      posturePressureMul: 1.24,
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
export function getOboroCounterComboId(phase: number, lastCounterId?: string): string {
  const clamped = phase >= 3 ? 3 : phase === 2 ? 2 : 1;
  const pool = OBORO_COUNTER_IDS_BY_PHASE[clamped];
  for (const id of pool) {
    if (id !== lastCounterId) return id;
  }
  return pool[0];
}

// ─── Special Selection with Cooldowns, LOS, Anti-Repeat & Torch Vanish Lock ─
export function selectOboroSpecial(
  phase: number,
  distance: number,
  hasLOS: boolean,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  vanishDisabled = false,
  rng: () => number = Math.random
): OboroSpecialDef | null {
  if (!hasLOS) return null;
  const eligible = OBORO_SPECIAL_IDS
    .map((id) => OBORO_SPECIALS[id])
    .filter((sp) => {
      if (!sp.phases.includes(phase)) return false;
      if (sp.id === 'sp_spectral_shift' && vanishDisabled) return false;
      if (sp.id === lastSpecialId) return false;
      if ((cooldowns[sp.id] || 0) > 0) return false;
      if (distance < sp.minRange || distance > sp.maxRange) return false;
      return true;
    });
  if (!eligible.length) return null;
  return eligible[Math.floor(rng() * eligible.length) % eligible.length];
}

// ─── Safe Blink Destination: Never inside pillar or immediately behind player ─
export function pickOboroBlinkDest(
  foeX: number,
  foeZ: number,
  playerX: number,
  playerZ: number,
  playerYaw: number,
  arena: [number, number, number, number] | undefined,
  sideDir: -1 | 1,
  isBlockedFn?: (x: number, z: number) => boolean,
  dist = 4.6
): { x: number; z: number; dirLabel: string } {
  const to = Math.atan2(playerX - foeX, playerZ - foeZ);
  const pFx = Math.sin(playerYaw);
  const pFz = Math.cos(playerYaw);
  const pRx = Math.cos(playerYaw);
  const pRz = -Math.sin(playerYaw);

  const candidates: number[] = [
    to + Math.PI * 0.5 * sideDir,
    to - Math.PI * 0.5 * sideDir,
    to + Math.PI * 0.28 * sideDir,
    to - Math.PI * 0.28 * sideDir,
    to + Math.PI * 0.72 * sideDir,
  ];

  const clampPt = (px: number, pz: number) => {
    if (!arena) return { x: px, z: pz };
    return {
      x: Math.max(arena[0] + OBORO_ARENA_MARGIN, Math.min(arena[1] - OBORO_ARENA_MARGIN, px)),
      z: Math.max(arena[2] + OBORO_ARENA_MARGIN, Math.min(arena[3] - OBORO_ARENA_MARGIN, pz)),
    };
  };

  for (const ang of candidates) {
    const pt = clampPt(foeX + Math.sin(ang) * dist, foeZ + Math.cos(ang) * dist);
    if (isBlockedFn && isBlockedFn(pt.x, pt.z)) continue;
    const dx = pt.x - playerX;
    const dz = pt.z - playerZ;
    const dLen = Math.hypot(dx, dz) || 1;
    // §12.10: Never teleport directly behind the player or right on top of them
    if (dLen >= 2.6 && (dx * pFx + dz * pFz) / dLen >= -0.25) {
      const sideDot = (dx * pRx + dz * pRz) / dLen;
      const dirLabel = sideDot > 0.28 ? 'اليمين' : sideDot < -0.28 ? 'اليسار' : 'الأمام';
      return { x: pt.x, z: pt.z, dirLabel };
    }
  }

  // Fallback safely in front of player inside arena and clear of pillars
  for (const stepDist of [4.8, 3.6, 5.8]) {
    const fb = clampPt(playerX + pFx * stepDist, playerZ + pFz * stepDist);
    if (!isBlockedFn || !isBlockedFn(fb.x, fb.z)) {
      return { x: fb.x, z: fb.z, dirLabel: 'الأمام' };
    }
  }
  return { x: foeX, z: foeZ, dirLabel: 'الأمام' };
}

// ─── Signature «الظل الصادق»: Torch Shadow Vector Toward True Destination ────
export function getTorchShadowVector(
  torchX: number,
  torchZ: number,
  destX: number,
  destZ: number
): { yaw: number; dx: number; dz: number } {
  const dx = destX - torchX;
  const dz = destZ - torchZ;
  const len = Math.hypot(dx, dz) || 1;
  return {
    yaw: Math.atan2(dx, dz),
    dx: dx / len,
    dz: dz / len,
  };
}

// ─── Phase 3 Torch Mechanics (§17.7) ─────────────────────────────────────────
export function shouldOboroDisableVanish(phase: number, litTorchCount: number): boolean {
  return phase >= 3 && litTorchCount >= OBORO_VANISH_DISABLE_TORCH_COUNT;
}

// ─── Protocol §19.5: Double Prosthetic Tool Pursuit ───────────────────────────
export function getOboroDoubleToolPursuit(phase: number, reach: number): BossComboDef {
  const { combos } = buildOboroCombosAndPhases(reach);
  const targetId =
    phase >= 3
      ? 'oboro_p3_extinguished_torches'
      : phase === 2
        ? 'oboro_p2_throne_cry'
        : 'oboro_p1_crypt_hand';
  return combos.find((c) => c.id === targetId) || combos[0];
}

// ─── Protocol §15.8: Opener Feint Delay (+0.25s, NEVER on Peril/Lightning/Repeat) ─
export function shouldOboroDelayOpener(
  hasPerilous: boolean,
  hasLightning: boolean,
  lastHadFeint: boolean,
  rng: () => number = Math.random
): boolean {
  if (hasPerilous || hasLightning || lastHadFeint) return false;
  return rng() < OBORO_FEINT_CHANCE;
}
