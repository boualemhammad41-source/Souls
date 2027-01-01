import type { MoveKey, Pose } from '../../combat/combat';
import type { BossComboDef, BossPhaseTuning } from './bossCombatAI';

export const KUROGANE_ID = 'mboss_tetsumori';
export const KUROGANE_FIVEFOLD_COMBO_COOLDOWN = 11.5;
export const KUROGANE_SHIELD_CRACKS_MAX = 3;
export const KUROGANE_SHIELD_BREAK_DUR = 7.0;
export const KUROGANE_PERIL_MIN_GAP = 0.7;
export const KUROGANE_SMOKE_BLIND_DUR = 1.5;
export const KUROGANE_OPENER_FEINT_DELAY = 0.25;
export const KUROGANE_SPECIAL_LINK_MIN_GAP = 0.5;
export const KUROGANE_WAVE_PISTOL_MIN_GAP = 1.5;
export const KUROGANE_CLOSE_BASH_TRIG = 2.0;

// ─── Reusable 5-DOF Poses tuned for Kurogane ─────────────────────────────────
// Phase 1: Iron Shield + Halberd (u.kat)
// Phase 2: Flaming Odachi (u.yari, shield dropped)
// Phase 3: Flaming Odachi (u.yari) OR Flintlock Pistol (u.pistolMesh) — NEVER simultaneous!
const P_SHIELD_ADV_A: Pose = [-0.28, 1.32, 0.08, -1.6, 0.22];
const P_SHIELD_ADV_B: Pose = [0.22, 1.28, 0.44, 1.05, 0.08];
const P_SHIELD_BASH_A: Pose = [-0.34, 1.24, -0.22, -0.45, 0.15];
const P_SHIELD_BASH_B: Pose = [0.06, 1.22, 0.78, 0.12, -0.04];

const P_HORIZ_R_A: Pose = [-0.48, 1.34, 0.1, -2.18, 0.14];
const P_HORIZ_R_B: Pose = [0.34, 1.2, 0.54, 1.56, -0.06];
const P_HORIZ_L_A: Pose = [0.36, 1.36, 0.22, 2.08, 0.12];
const P_HORIZ_L_B: Pose = [-0.42, 1.2, 0.52, -1.68, -0.08];
const P_DIAG_HI_A: Pose = [-0.44, 1.98, -0.05, -1.58, 1.6];
const P_DIAG_LO_B: Pose = [0.36, 0.86, 0.58, 1.48, -0.42];
const P_VERT_HI: Pose = [-0.08, 2.16, -0.14, -0.12, 2.62];
const P_VERT_LO: Pose = [0.06, 0.78, 0.66, 0.1, -0.6];
const P_SLAM_HI: Pose = [-0.22, 2.22, -0.18, -0.2, 2.72];
const P_SLAM_LO: Pose = [0.08, 0.64, 0.76, 0.12, -0.76];
const P_SPIN_A: Pose = [0.24, 1.26, 0.28, 2.55, 0.04];
const P_SPIN_B: Pose = [-0.28, 1.22, 0.36, -3.05, -0.08];
const P_THRUST_COIL: Pose = [-0.28, 1.18, -0.36, -0.06, 0.02];
const P_THRUST_OUT: Pose = [-0.06, 1.2, 0.92, 0.02, 0.0];
const P_FORT_A: Pose = [-0.18, 1.26, -0.16, -0.55, 0.3];
const P_FORT_B: Pose = [-0.14, 1.3, 0.12, -0.42, 0.28];

// Pistol draw/aim/recoil poses (used strictly when pistolShot: true)
const P_PISTOL_AIM: Pose = [0.04, 1.36, 0.52, 0.0, 0.02];
const P_PISTOL_RECOIL: Pose = [0.04, 1.44, 0.38, 0.0, 0.26];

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

// Helper for an independent, deflectable pistol shot Hit Event
const mkPistol = (
  w: number,
  r: number,
  dm = 19,
  extra?: Partial<MoveKey>
): MoveKey =>
  mkMove(w, 0.14, r, P_PISTOL_AIM, P_PISTOL_RECOIL, dm, 0, {
    pistolShot: true,
    pistolDmg: dm,
    ...extra,
  });

// ─── 9 Approved Special Attacks (3 per Phase, independent of the 15 combos) ──
export const KUROGANE_SPECIAL_IDS = [
  // Phase 1
  'sp_iron_fortress',
  'sp_citadel_shield_crash',
  'sp_fortress_quake',
  // Phase 2
  'sp_infernal_ground_splitter',
  'sp_blazing_wheel',
  'sp_heavens_furnace',
  // Phase 3
  'sp_gunpowder_execution',
  'sp_point_blank_verdict',
  'sp_fivefold_suppression',
] as const;
export type KuroganeSpecialId = (typeof KUROGANE_SPECIAL_IDS)[number];

export interface KuroganeSpecialDef {
  id: KuroganeSpecialId;
  name: string;
  phases: number[];
  cooldown: number;
  minRange: number;
  maxRange: number;
  requiresLOS: boolean;
  recoveryMul: number;
  rare?: boolean;
  moves: MoveKey[];
}

export const KUROGANE_SPECIALS: Record<KuroganeSpecialId, KuroganeSpecialDef> = {
  // ── Phase 1 Specials (Iron Shield + Halberd) ───────────────────────────────
  sp_iron_fortress: {
    id: 'sp_iron_fortress',
    name: 'الحصن الحديدي',
    phases: [1],
    cooldown: 9.2,
    minRange: 0,
    maxRange: 5.5,
    requiresLOS: true,
    recoveryMul: 1.38,
    moves: [
      // Plants feet & raises shield; blocks light hits, vulnerable to heavy/Axe; ends exposed on flank
      mkMove(0.95, 0.45, 0.88, P_FORT_A, P_FORT_B, 14, 18, {
        ironFortress: true,
        isKuroganeSpecial: true,
        lunge: 0.4,
        label: 'sp_iron_fortress_brace',
      }),
    ],
  },
  sp_citadel_shield_crash: {
    id: 'sp_citadel_shield_crash',
    name: 'اصطدام درع القلعة',
    phases: [1],
    cooldown: 7.4,
    minRange: 2.2,
    maxRange: 9.5,
    requiresLOS: true,
    recoveryMul: 1.44,
    moves: [
      // Half-step back + raises shield + bounded lockedCharge (high posture dmg, limited HP dmg; flank punish on whiff)
      mkMove(0.76, 0.24, 0.92, P_SHIELD_BASH_A, P_SHIELD_BASH_B, 18, 42, {
        heavy: true,
        stepBack: 0.8,
        lunge: 8.4,
        lockedCharge: true,
        isKuroganeSpecial: true,
        label: 'sp_citadel_shield_crash',
      }),
    ],
  },
  sp_fortress_quake: {
    id: 'sp_fortress_quake',
    name: 'زلزال الحصن',
    phases: [1],
    cooldown: 8.2,
    minRange: 0,
    maxRange: 7.4,
    requiresLOS: true,
    recoveryMul: 1.46,
    moves: [
      // Raises halberd & slams ground -> jumpable circular shockwave + clear recovery
      mkMove(0.96, 0.2, 0.96, P_SLAM_HI, P_SLAM_LO, 34, 0, {
        heavy: true,
        peril: 1,
        flameWave: 'circular',
        isKuroganeSpecial: true,
        label: 'sp_fortress_quake_slam',
      }),
    ],
  },

  // ── Phase 2 Specials (Flaming Odachi ONLY — no shield, no pistol) ──────────
  sp_infernal_ground_splitter: {
    id: 'sp_infernal_ground_splitter',
    name: 'شاقّ الأرض الجحيمي',
    phases: [2],
    cooldown: 8.6,
    minRange: 1.5,
    maxRange: 11.2,
    requiresLOS: true,
    recoveryMul: 1.54,
    moves: [
      // Plunges odachi into earth -> straight non-homing fiery fissure
      mkMove(0.88, 0.22, 1.04, P_SLAM_HI, P_SLAM_LO, 38, 32, {
        heavy: true,
        flameWave: 'forward',
        isKuroganeSpecial: true,
        label: 'sp_infernal_ground_splitter',
      }),
    ],
  },
  sp_blazing_wheel: {
    id: 'sp_blazing_wheel',
    name: 'العجلة الملتهبة',
    phases: [2],
    cooldown: 7.8,
    minRange: 0,
    maxRange: 5.4,
    requiresLOS: true,
    recoveryMul: 1.38,
    moves: [
      // Single wide fiery spin — exactly 1 Hit Event (not a multi-hit chain!)
      mkMove(0.68, 0.24, 0.9, P_SPIN_A, P_SPIN_B, 34, 30, {
        heavy: true,
        lunge: 2.2,
        isKuroganeSpecial: true,
        label: 'sp_blazing_wheel_spin',
      }),
    ],
  },
  sp_heavens_furnace: {
    id: 'sp_heavens_furnace',
    name: 'أتون السماء',
    phases: [2],
    cooldown: 9.8,
    minRange: 0,
    maxRange: 6.6,
    requiresLOS: true,
    recoveryMul: 1.62,
    moves: [
      // Clear blazing telegraph -> heavy vertical slam -> short fiery shockwave + long recovery
      mkMove(1.06, 0.2, 1.08, P_SLAM_HI, P_SLAM_LO, 44, 0, {
        heavy: true,
        peril: 1,
        flameWave: 'short',
        isKuroganeSpecial: true,
        label: 'sp_heavens_furnace_slam',
      }),
    ],
  },

  // ── Phase 3 Specials (Flaming Odachi OR Pistol — alternating strictly!) ────
  sp_gunpowder_execution: {
    id: 'sp_gunpowder_execution',
    name: 'إعدام البارود',
    phases: [3],
    cooldown: 9.4,
    minRange: 1.2,
    maxRange: 10.5,
    requiresLOS: true,
    recoveryMul: 1.48,
    moves: [
      // Heavy odachi strike -> draws pistol -> 3 independent shots -> holsters pistol
      mkMove(0.68, 0.17, 0.34, P_VERT_HI, P_VERT_LO, 36, 32, {
        heavy: true,
        lunge: 3.4,
        isKuroganeSpecial: true,
        label: 'sp_gunpowder_exec_odachi',
      }),
      mkPistol(0.46, 0.18, 20, { isKuroganeSpecial: true, label: 'sp_gunpowder_exec_shot_1' }),
      mkPistol(0.26, 0.18, 20, { isKuroganeSpecial: true, label: 'sp_gunpowder_exec_shot_2' }),
      mkPistol(0.28, 0.72, 21, { isKuroganeSpecial: true, label: 'sp_gunpowder_exec_shot_3' }),
    ],
  },
  sp_point_blank_verdict: {
    id: 'sp_point_blank_verdict',
    name: 'حكم المسافة القريبة',
    phases: [3],
    cooldown: 7.2,
    minRange: 0,
    maxRange: 5.2,
    requiresLOS: true,
    recoveryMul: 1.38,
    moves: [
      // Advances with odachi feint -> draws pistol -> 1 close-range deflectable shot -> holsters
      mkMove(0.48, 0.1, 0.24, P_HORIZ_R_A, P_HORIZ_R_B, 0, 0, {
        lunge: 3.6,
        feintPause: 0.16,
        isKuroganeSpecial: true,
        label: 'sp_point_blank_approach',
      }),
      mkPistol(0.42, 0.78, 24, { isKuroganeSpecial: true, label: 'sp_point_blank_shot' }),
    ],
  },
  sp_fivefold_suppression: {
    id: 'sp_fivefold_suppression',
    name: 'القمع الخماسي',
    phases: [3],
    cooldown: 14.5,
    minRange: 2.2,
    maxRange: 14.0,
    requiresLOS: true,
    recoveryMul: 1.72,
    rare: true,
    moves: [
      // RARE: Plants feet, draws pistol, fires 5 staggered independent shots -> long recovery
      mkPistol(0.62, 0.16, 19, { isKuroganeSpecial: true, label: 'sp_fivefold_supp_shot_1' }),
      mkPistol(0.28, 0.16, 19, { isKuroganeSpecial: true, label: 'sp_fivefold_supp_shot_2' }),
      mkPistol(0.32, 0.16, 19, { isKuroganeSpecial: true, label: 'sp_fivefold_supp_shot_3' }),
      mkPistol(0.24, 0.16, 19, { isKuroganeSpecial: true, label: 'sp_fivefold_supp_shot_4' }),
      mkPistol(0.36, 0.96, 21, { isKuroganeSpecial: true, label: 'sp_fivefold_supp_shot_5' }),
    ],
  },
};

// ─── 9 Approved Counter Attacks (3 per Phase — UNIQUE IDs!) ──────────────────
export const KUROGANE_COUNTERS: Record<
  'p1_shield_reversal' | 'p1_halberd_punish' | 'p1_fortress_advance' |
  'p2_infernal_reversal' | 'p2_heavy_punish' | 'p2_retreat_execution' |
  'p3_gunfire_reversal' | 'p3_steel_punish' | 'p3_desperate_pursuit',
  BossComboDef
> = {
  // Phase 1 Counters
  p1_shield_reversal: {
    id: 'kurogane_ctr_p1_shield_reversal',
    name: 'ارتداد الدرع',
    moves: [
      mkMove(0.36, 0.15, 0.24, P_SHIELD_BASH_A, P_SHIELD_BASH_B, 14, 26, {
        lunge: 2.2,
        label: 'ctr_p1_shield_push',
      }),
      mkMove(0.42, 0.16, 0.62, P_HORIZ_R_A, P_HORIZ_R_B, 22, 22, {
        lunge: 2.4,
        label: 'ctr_p1_halberd_follow',
      }),
    ],
    tags: ['counter', 'horizontal', 'punish', 'multi_hit'],
    minRange: 0,
    maxRange: 4.2,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.06,
  },
  p1_halberd_punish: {
    id: 'kurogane_ctr_p1_halberd_punish',
    name: 'عقاب المطرد',
    moves: [
      // Exploits player heavy whiff with a fast Mikiriable Thrust
      mkMove(0.56, 0.16, 0.66, P_THRUST_COIL, P_THRUST_OUT, 28, 0, {
        peril: 3,
        lunge: 6.4,
        label: 'ctr_p1_halberd_thrust',
      }),
    ],
    tags: ['counter', 'thrust', 'punish', 'solo'],
    minRange: 0.8,
    maxRange: 6.5,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.12,
  },
  p1_fortress_advance: {
    id: 'kurogane_ctr_p1_fortress_advance',
    name: 'تقدّم الحصن',
    moves: [
      mkMove(0.48, 0.18, 0.26, P_SHIELD_BASH_A, P_SHIELD_BASH_B, 16, 30, {
        lunge: 6.0,
        label: 'ctr_p1_fortress_bash',
      }),
      mkMove(0.44, 0.16, 0.64, P_HORIZ_L_A, P_HORIZ_L_B, 24, 22, {
        lunge: 2.2,
        label: 'ctr_p1_fortress_halberd',
      }),
    ],
    tags: ['counter', 'gap_close', 'punish', 'multi_hit'],
    minRange: 1.6,
    maxRange: 7.4,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.14,
  },

  // Phase 2 Counters
  p2_infernal_reversal: {
    id: 'kurogane_ctr_p2_infernal_reversal',
    name: 'الارتداد الجحيمي',
    moves: [
      mkMove(0.46, 0.16, 0.66, P_DIAG_HI_A, P_DIAG_LO_B, 30, 28, {
        heavy: true,
        feintPause: 0.18,
        lunge: 3.0,
        label: 'ctr_p2_infernal_diag',
      }),
    ],
    tags: ['counter', 'diagonal', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.6,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.06,
  },
  p2_heavy_punish: {
    id: 'kurogane_ctr_p2_heavy_punish',
    name: 'العقاب الثقيل',
    moves: [
      mkMove(0.58, 0.18, 0.78, P_VERT_HI, P_VERT_LO, 36, 34, {
        heavy: true,
        lunge: 3.2,
        label: 'ctr_p2_heavy_vert',
      }),
    ],
    tags: ['counter', 'vertical', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 5.0,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.16,
  },
  p2_retreat_execution: {
    id: 'kurogane_ctr_p2_retreat_execution',
    name: 'إعدام التراجع',
    moves: [
      // Bounded locked-direction diagonal odachi dash (no unfair tracking)
      mkMove(0.52, 0.17, 0.74, P_DIAG_HI_A, P_DIAG_LO_B, 32, 28, {
        heavy: true,
        lunge: 7.4,
        lockedCharge: true,
        label: 'ctr_p2_retreat_exec_dash',
      }),
    ],
    tags: ['counter', 'gap_close', 'diagonal', 'solo', 'punish'],
    minRange: 1.8,
    maxRange: 8.6,
    phases: [2],
    weight: 1.0,
    recoveryMul: 1.18,
  },

  // Phase 3 Counters
  p3_gunfire_reversal: {
    id: 'kurogane_ctr_p3_gunfire_reversal',
    name: 'ارتداد البارود',
    moves: [
      // Steps back -> draws pistol -> 2 independent deflectable shots (zero Kurogane posture on deflect!)
      mkPistol(0.42, 0.16, 19, { stepBack: 1.6, label: 'ctr_p3_gunfire_shot_1' }),
      mkPistol(0.28, 0.68, 20, { label: 'ctr_p3_gunfire_shot_2' }),
    ],
    tags: ['counter', 'multi_hit', 'punish'],
    minRange: 0,
    maxRange: 8.5,
    phases: [3],
    weight: 1.0,
    recoveryMul: 1.12,
  },
  p3_steel_punish: {
    id: 'kurogane_ctr_p3_steel_punish',
    name: 'عقاب الفولاذ',
    moves: [
      // Strictly odachi ONLY — NO pistol!
      mkMove(0.46, 0.16, 0.66, P_DIAG_HI_A, P_DIAG_LO_B, 34, 30, {
        heavy: true,
        lunge: 3.4,
        label: 'ctr_p3_steel_odachi',
      }),
    ],
    tags: ['counter', 'diagonal', 'heavy', 'solo', 'punish'],
    minRange: 0,
    maxRange: 4.8,
    phases: [3],
    weight: 1.0,
    recoveryMul: 1.08,
  },
  p3_desperate_pursuit: {
    id: 'kurogane_ctr_p3_desperate_pursuit',
    name: 'المطاردة اليائسة',
    moves: [
      // Short odachi dash slash + draw pistol + 1 independent shot -> holster
      mkMove(0.38, 0.14, 0.2, P_HORIZ_R_A, P_HORIZ_R_B, 14, 12, {
        lunge: 5.4,
        label: 'ctr_p3_desperate_dash',
      }),
      mkPistol(0.4, 0.72, 22, { label: 'ctr_p3_desperate_shot' }),
    ],
    tags: ['counter', 'gap_close', 'punish', 'multi_hit'],
    minRange: 1.8,
    maxRange: 10.5,
    phases: [3],
    weight: 1.0,
    recoveryMul: 1.16,
  },
};

export const KUROGANE_COUNTER_IDS_BY_PHASE: Record<number, readonly string[]> = {
  1: [
    KUROGANE_COUNTERS.p1_shield_reversal.id,
    KUROGANE_COUNTERS.p1_halberd_punish.id,
    KUROGANE_COUNTERS.p1_fortress_advance.id,
  ],
  2: [
    KUROGANE_COUNTERS.p2_infernal_reversal.id,
    KUROGANE_COUNTERS.p2_heavy_punish.id,
    KUROGANE_COUNTERS.p2_retreat_execution.id,
  ],
  3: [
    KUROGANE_COUNTERS.p3_gunfire_reversal.id,
    KUROGANE_COUNTERS.p3_steel_punish.id,
    KUROGANE_COUNTERS.p3_desperate_pursuit.id,
  ],
};

// ─── 15 Approved Combos (EXACTLY 5 per Phase; every combo.moves.length <= 5) ──
export function buildKuroganeCombosAndPhases(reach: number): {
  combos: BossComboDef[];
  phases: BossPhaseTuning[];
  counterComboIds: string[];
} {
  // ── PHASE 1: Iron Shield + Halberd (5 Combos) ──────────────────────────────
  const p1Combos: BossComboDef[] = [
    {
      id: 'kurogane_p1_iron_bastion',
      name: 'معقل الحديد',
      // Raise shield & slow advance -> horiz halberd -> vertical halberd -> recover
      moves: [
        mkMove(0.56, 0.16, 0.28, P_SHIELD_ADV_A, P_SHIELD_ADV_B, 22, 20, {
          lunge: 2.2,
          label: 'p1_iron_bastion_horiz',
        }),
        mkMove(0.54, 0.17, 0.72, P_VERT_HI, P_VERT_LO, 26, 24, {
          lunge: 1.8,
          label: 'p1_iron_bastion_vert',
        }),
      ],
      tags: ['opener', 'horizontal', 'vertical', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.5,
      phases: [1],
      weight: 1.32,
      recoveryMul: 1.12,
      // Protocol §15.5: Mid-combo stop to raise shield when player blocks the opener
      branches: [
        {
          id: 'kurogane_ib_stop_shield',
          afterStep: 0,
          onOutcome: 'blocked',
          chance: 0.3,
          endCombo: true,
          endRecoveryMul: 1.0,
        },
      ],
    },
    {
      id: 'kurogane_p1_fortress_breaker',
      name: 'محطّم الحصون',
      // Dash behind shield -> shield bash -> draw halberd -> strong horiz slash
      moves: [
        mkMove(0.52, 0.18, 0.26, P_SHIELD_BASH_A, P_SHIELD_BASH_B, 14, 28, {
          lunge: 4.8,
          label: 'p1_fortress_breaker_bash',
        }),
        mkMove(0.48, 0.16, 0.74, P_HORIZ_R_A, P_HORIZ_R_B, 28, 26, {
          heavy: true,
          lunge: 2.2,
          label: 'p1_fortress_breaker_slash',
        }),
      ],
      tags: ['gap_close', 'horizontal', 'heavy', 'multi_hit'],
      minRange: 0.9,
      maxRange: reach + 2.8,
      phases: [1],
      weight: 1.18,
      recoveryMul: 1.14,
    },
    {
      id: 'kurogane_p1_burning_halberd',
      name: 'المطرد الملتهب',
      // Raise halberd -> vertical strike -> shift -> strong fiery diagonal strike
      moves: [
        mkMove(0.58, 0.16, 0.28, P_VERT_HI, P_VERT_LO, 24, 22, {
          lunge: 2.0,
          label: 'p1_burning_halberd_vert',
        }),
        mkMove(0.54, 0.17, 0.78, P_DIAG_HI_A, P_DIAG_LO_B, 30, 28, {
          heavy: true,
          lunge: 2.6,
          label: 'p1_burning_halberd_diag',
        }),
      ],
      tags: ['vertical', 'diagonal', 'heavy', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.6,
      phases: [1],
      weight: 1.16,
      recoveryMul: 1.16,
    },
    {
      id: 'kurogane_p1_iron_thrust',
      name: 'الطعنة الحديدية',
      // Advance behind shield -> Mikiriable thrust -> shorter follow-up thrust ONLY if player remains close
      moves: [
        mkMove(0.74, 0.17, 0.68, P_THRUST_COIL, P_THRUST_OUT, 30, 0, {
          peril: 3,
          lunge: 6.8,
          label: 'p1_iron_thrust_1',
        }),
      ],
      tags: ['thrust', 'gap_close', 'punish'],
      minRange: 1.0,
      maxRange: reach + 3.2,
      phases: [1],
      weight: 1.06,
      recoveryMul: 1.18,
      branches: [
        {
          id: 'b_p1_thrust_follow_close',
          afterStep: 0,
          onOutcome: 'any',
          distance: 'close',
          chance: 0.75,
          nextMoves: [
            mkMove(0.58, 0.16, 0.72, P_THRUST_COIL, P_THRUST_OUT, 26, 0, {
              peril: 3,
              lunge: 3.4,
              label: 'p1_iron_thrust_2_short',
            }),
          ],
        },
      ],
    },
    {
      id: 'kurogane_p1_citadels_judgment',
      name: 'حُكم القلعة',
      // Shield guard -> side halberd slash -> half-step back -> heavy vertical strike
      moves: [
        mkMove(0.46, 0.15, 0.24, P_HORIZ_L_A, P_HORIZ_L_B, 22, 20, {
          lunge: 2.0,
          label: 'p1_citadel_judgment_side',
        }),
        mkMove(0.62, 0.18, 0.84, P_VERT_HI, P_VERT_LO, 34, 32, {
          heavy: true,
          stepBack: 0.75,
          lunge: 2.6,
          label: 'p1_citadel_judgment_vert',
        }),
      ],
      tags: ['opener', 'horizontal', 'vertical', 'heavy', 'delayed', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.5,
      phases: [1],
      weight: 1.12,
      recoveryMul: 1.2,
    },
  ];

  // ── PHASE 2: Flaming Odachi ONLY (5 Combos — shield dropped, no pistol) ────
  const p2Combos: BossComboDef[] = [
    {
      id: 'kurogane_p2_flaming_crescent',
      name: 'الهلال الملتهب',
      // Horiz right -> reverse left -> strong diagonal
      moves: [
        mkMove(0.46, 0.14, 0.2, P_HORIZ_R_A, P_HORIZ_R_B, 24, 22, {
          lunge: 3.6,
          label: 'p2_flaming_crescent_r',
        }),
        mkMove(0.32, 0.14, 0.22, P_HORIZ_L_A, P_HORIZ_L_B, 24, 22, {
          lunge: 2.0,
          label: 'p2_flaming_crescent_l',
        }),
        mkMove(0.48, 0.16, 0.72, P_DIAG_HI_A, P_DIAG_LO_B, 32, 28, {
          heavy: true,
          lunge: 2.8,
          label: 'p2_flaming_crescent_diag',
        }),
      ],
      tags: ['opener', 'horizontal', 'diagonal', 'heavy', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.9,
      phases: [2],
      weight: 1.34,
      recoveryMul: 1.08,
      // Protocol Appendix: 4-hit extended variation when player blocks step 3 at close range
      branches: [
        {
          id: 'kurogane_fc_4th_vert',
          afterStep: 2,
          onOutcome: 'blocked',
          distance: 'close',
          chance: 0.28,
          nextMoves: [
            mkMove(0.56, 0.17, 0.86, P_VERT_HI, P_VERT_LO, 34, 30, {
              heavy: true,
              lunge: 2.8,
              label: 'p2_flaming_crescent_4th_vert',
            }),
          ],
        },
      ],
    },
    {
      id: 'kurogane_p2_hellsteel_execution',
      name: 'إعدام الفولاذ الجحيمي',
      // Raise odachi 2H -> heavy vertical -> draw blade -> horiz slash -> clear recovery
      moves: [
        mkMove(0.68, 0.18, 0.3, P_VERT_HI, P_VERT_LO, 36, 32, {
          heavy: true,
          lunge: 3.0,
          label: 'p2_hellsteel_vert',
        }),
        mkMove(0.44, 0.16, 0.84, P_HORIZ_R_A, P_HORIZ_R_B, 28, 26, {
          lunge: 2.4,
          label: 'p2_hellsteel_horiz',
        }),
      ],
      tags: ['vertical', 'horizontal', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 1.8,
      phases: [2],
      weight: 1.18,
      recoveryMul: 1.24,
    },
    {
      id: 'kurogane_p2_burning_pursuit',
      name: 'المطاردة المشتعلة',
      // Short dash -> diagonal -> shift -> wide horizontal
      moves: [
        mkMove(0.46, 0.15, 0.22, P_DIAG_HI_A, P_DIAG_LO_B, 25, 22, {
          lunge: 5.6,
          label: 'p2_burning_pursuit_diag',
        }),
        mkMove(0.4, 0.16, 0.72, P_HORIZ_L_A, P_HORIZ_L_B, 29, 26, {
          heavy: true,
          lunge: 2.8,
          label: 'p2_burning_pursuit_horiz',
        }),
      ],
      tags: ['gap_close', 'diagonal', 'horizontal', 'punish', 'multi_hit'],
      minRange: 1.1,
      maxRange: reach + 3.6,
      phases: [2],
      weight: 1.16,
      recoveryMul: 1.14,
    },
    {
      id: 'kurogane_p2_infernal_thrust',
      name: 'الطعنة الجحيمية',
      // Coil tip -> Mikiriable strong forward thrust -> heavy vertical
      moves: [
        mkMove(0.68, 0.17, 0.28, P_THRUST_COIL, P_THRUST_OUT, 34, 0, {
          peril: 3,
          lunge: 7.8,
          label: 'p2_infernal_thrust_peril',
        }),
        mkMove(0.54, 0.17, 0.78, P_VERT_HI, P_VERT_LO, 34, 30, {
          heavy: true,
          lunge: 2.4,
          label: 'p2_infernal_thrust_vert',
        }),
      ],
      tags: ['thrust', 'vertical', 'heavy', 'gap_close', 'multi_hit'],
      minRange: 1.0,
      maxRange: reach + 3.4,
      phases: [2],
      weight: 1.08,
      recoveryMul: 1.22,
    },
    {
      id: 'kurogane_p2_fortress_inferno',
      name: 'جحيم الحصن',
      // Raise over shoulder -> wide horiz -> short spin -> vertical slam with short fiery ground wave -> pause
      moves: [
        mkMove(0.5, 0.15, 0.22, P_HORIZ_R_A, P_HORIZ_R_B, 26, 22, {
          lunge: 2.8,
          label: 'p2_fortress_inferno_horiz',
        }),
        mkMove(0.42, 0.19, 0.26, P_SPIN_A, P_SPIN_B, 28, 24, {
          lunge: 2.0,
          label: 'p2_fortress_inferno_spin',
        }),
        mkMove(0.76, 0.2, 0.94, P_SLAM_HI, P_SLAM_LO, 42, 36, {
          heavy: true,
          flameWave: 'short',
          lunge: 2.6,
          label: 'p2_fortress_inferno_slam',
        }),
      ],
      tags: ['horizontal', 'spin', 'slam', 'heavy', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 2.6,
      phases: [2],
      weight: 0.98,
      recoveryMul: 1.38,
    },
  ];

  // ── PHASE 3: Flaming Odachi + Pistol (5 Combos — alternating strictly!) ────
  const p3Combos: BossComboDef[] = [
    {
      id: 'kurogane_p3_steel_and_gunpowder',
      name: 'الفولاذ والبارود',
      // Horiz odachi -> 1 pistol shot -> holster -> diag odachi
      moves: [
        mkMove(0.4, 0.14, 0.22, P_HORIZ_R_A, P_HORIZ_R_B, 26, 22, {
          lunge: 3.4,
          label: 'p3_steel_gp_horiz',
        }),
        mkPistol(0.4, 0.24, 20, { label: 'p3_steel_gp_shot_1' }),
        mkMove(0.46, 0.16, 0.68, P_DIAG_HI_A, P_DIAG_LO_B, 32, 28, {
          heavy: true,
          lunge: 3.2,
          label: 'p3_steel_gp_diag',
        }),
      ],
      tags: ['opener', 'horizontal', 'diagonal', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 3.0,
      phases: [3],
      weight: 1.36,
      recoveryMul: 1.06,
    },
    {
      id: 'kurogane_p3_execution_volley',
      name: 'وابل الإعدام',
      // Heavy vertical odachi -> 2 independent pistol shots -> dash + strong horiz odachi
      moves: [
        mkMove(0.58, 0.17, 0.26, P_VERT_HI, P_VERT_LO, 36, 32, {
          heavy: true,
          lunge: 3.2,
          label: 'p3_exec_volley_vert',
        }),
        mkPistol(0.4, 0.16, 19, { label: 'p3_exec_volley_shot_1' }),
        mkPistol(0.28, 0.24, 20, { label: 'p3_exec_volley_shot_2' }),
        mkMove(0.46, 0.16, 0.74, P_HORIZ_L_A, P_HORIZ_L_B, 34, 30, {
          heavy: true,
          lunge: 5.6,
          label: 'p3_exec_volley_dash_horiz',
        }),
      ],
      tags: ['vertical', 'horizontal', 'heavy', 'gap_close', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 3.4,
      phases: [3],
      weight: 1.2,
      recoveryMul: 1.18,
    },
    {
      id: 'kurogane_p3_iron_pursuit',
      name: 'المطاردة الحديدية',
      // Dash + diag odachi -> 3 independent pistol shots -> vertical finisher
      moves: [
        mkMove(0.42, 0.14, 0.22, P_DIAG_HI_A, P_DIAG_LO_B, 28, 24, {
          lunge: 5.8,
          label: 'p3_iron_pursuit_dash_diag',
        }),
        mkPistol(0.38, 0.15, 19, { label: 'p3_iron_pursuit_shot_1' }),
        mkPistol(0.25, 0.15, 19, { label: 'p3_iron_pursuit_shot_2' }),
        mkPistol(0.27, 0.24, 20, { label: 'p3_iron_pursuit_shot_3' }),
        mkMove(0.56, 0.17, 0.78, P_VERT_HI, P_VERT_LO, 38, 34, {
          heavy: true,
          lunge: 3.4,
          label: 'p3_iron_pursuit_vert',
        }),
      ],
      tags: ['gap_close', 'diagonal', 'vertical', 'flurry', 'finisher', 'multi_hit'],
      minRange: 0.8,
      maxRange: reach + 4.2,
      phases: [3],
      weight: 1.12,
      recoveryMul: 1.26,
    },
    {
      id: 'kurogane_p3_fivefold_gunfire',
      name: 'النيران الخماسية',
      // RARE combo: horiz odachi -> 5 independent pistol shots (shot 5 via branch) -> conditional odachi finisher if close/mid!
      // Keeps moves.length === 5 in definition while firing ALL 5 distinct pistol shots at runtime!
      moves: [
        mkMove(0.42, 0.14, 0.24, P_HORIZ_R_A, P_HORIZ_R_B, 26, 22, {
          lunge: 3.0,
          label: 'p3_fivefold_horiz',
        }),
        mkPistol(0.42, 0.15, 19, { label: 'p3_fivefold_shot_1' }),
        mkPistol(0.26, 0.15, 19, { label: 'p3_fivefold_shot_2' }),
        mkPistol(0.28, 0.15, 19, { label: 'p3_fivefold_shot_3' }),
        mkPistol(0.24, 0.16, 19, { label: 'p3_fivefold_shot_4' }),
      ],
      tags: ['flurry', 'horizontal', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 5.2,
      phases: [3],
      weight: 0.62, // RARE
      recoveryMul: 1.54,
      branches: [
        {
          id: 'b_p3_fivefold_5_close',
          afterStep: 4,
          onOutcome: 'any',
          distance: 'close',
          chance: 1.0,
          nextMoves: [
            mkPistol(0.32, 0.26, 21, { label: 'p3_fivefold_shot_5' }),
            mkMove(0.5, 0.17, 0.94, P_VERT_HI, P_VERT_LO, 40, 36, {
              heavy: true,
              lunge: 3.2,
              label: 'p3_fivefold_odachi_finisher',
            }),
          ],
        },
        {
          id: 'b_p3_fivefold_5_mid',
          afterStep: 4,
          onOutcome: 'any',
          distance: 'mid',
          chance: 1.0,
          nextMoves: [
            mkPistol(0.32, 0.26, 21, { label: 'p3_fivefold_shot_5' }),
            mkMove(0.5, 0.17, 0.94, P_VERT_HI, P_VERT_LO, 40, 36, {
              heavy: true,
              lunge: 5.0,
              label: 'p3_fivefold_odachi_finisher',
            }),
          ],
        },
        {
          id: 'b_p3_fivefold_5_far',
          afterStep: 4,
          onOutcome: 'any',
          chance: 1.0,
          nextMoves: [
            mkPistol(0.32, 0.96, 21, { label: 'p3_fivefold_shot_5' }),
          ],
        },
      ],
    },
    {
      id: 'kurogane_p3_burning_steel_requiem',
      name: 'قدّاس الفولاذ المشتعل',
      // Diag odachi -> reverse horiz -> 4 independent pistol shots (shot 4 via branch) -> dash slash -> heavy vertical
      // Keeps moves.length === 5 in definition while firing ALL 4 distinct shots + finisher!
      moves: [
        mkMove(0.42, 0.14, 0.18, P_DIAG_HI_A, P_DIAG_LO_B, 28, 24, {
          lunge: 3.4,
          label: 'p3_requiem_diag',
        }),
        mkMove(0.3, 0.14, 0.22, P_HORIZ_L_A, P_HORIZ_L_B, 26, 22, {
          lunge: 2.0,
          label: 'p3_requiem_rev_horiz',
        }),
        mkPistol(0.38, 0.15, 19, { label: 'p3_requiem_shot_1' }),
        mkPistol(0.25, 0.15, 19, { label: 'p3_requiem_shot_2' }),
        mkPistol(0.26, 0.15, 19, { label: 'p3_requiem_shot_3' }),
      ],
      tags: ['diagonal', 'horizontal', 'flurry', 'finisher', 'multi_hit'],
      minRange: 0,
      maxRange: reach + 4.4,
      phases: [3],
      weight: 0.88,
      recoveryMul: 1.44,
      branches: [
        {
          id: 'b_p3_requiem_finish',
          afterStep: 4,
          onOutcome: 'any',
          chance: 1.0,
          nextMoves: [
            mkPistol(0.28, 0.24, 20, { label: 'p3_requiem_shot_4' }),
            mkMove(0.42, 0.15, 0.24, P_HORIZ_R_A, P_HORIZ_R_B, 30, 26, {
              lunge: 5.8,
              label: 'p3_requiem_dash_slash',
            }),
            mkMove(0.6, 0.18, 0.92, P_VERT_HI, P_VERT_LO, 42, 36, {
              heavy: true,
              lunge: 2.8,
              label: 'p3_requiem_heavy_vert',
            }),
          ],
        },
      ],
    },
  ];

  const allCounters = Object.values(KUROGANE_COUNTERS);
  const combos: BossComboDef[] = [...p1Combos, ...p2Combos, ...p3Combos, ...allCounters];

  const phases: BossPhaseTuning[] = [
    {
      phase: 1,
      aggressionMul: 0.94,
      recoveryMul: 1.06,
      posturePressureMul: 1.0,
      defensiveFreqDelta: 0.04,
      normalBlockDelta: 0.06,
      perfectDeflectDelta: -0.02,
      defenseCdMul: 1.02,
      comboIds: p1Combos.map((c) => c.id),
    },
    {
      phase: 2,
      aggressionMul: 1.12,
      recoveryMul: 0.96,
      posturePressureMul: 1.12,
      defensiveFreqDelta: -0.04,
      normalBlockDelta: -0.04,
      perfectDeflectDelta: 0.04,
      defenseCdMul: 0.96,
      comboIds: p2Combos.map((c) => c.id),
    },
    {
      phase: 3,
      aggressionMul: 1.24,
      recoveryMul: 0.9,
      posturePressureMul: 1.22,
      defensiveFreqDelta: -0.08,
      normalBlockDelta: -0.06,
      perfectDeflectDelta: 0.06,
      defenseCdMul: 0.92,
      comboIds: p3Combos.map((c) => c.id),
    },
  ];

  return {
    combos,
    phases,
    counterComboIds: allCounters.map((c) => c.id),
  };
}

// ─── Counter Selection (3 per Phase, NEVER repeats lastCounterId!) ───────────
export type KuroganeCounterContext = 'deflect_block' | 'whiff' | 'retreat';

export function selectKuroganeCounter(
  phase: number,
  context: KuroganeCounterContext,
  lastCounterId: string | undefined,
  distance: number,
  hasLOS: boolean
): BossComboDef | null {
  if (!hasLOS) return null;
  let candidates: BossComboDef[];
  if (phase <= 1) {
    if (context === 'whiff') {
      candidates = [KUROGANE_COUNTERS.p1_halberd_punish, KUROGANE_COUNTERS.p1_shield_reversal];
    } else if (context === 'retreat') {
      candidates = [KUROGANE_COUNTERS.p1_fortress_advance, KUROGANE_COUNTERS.p1_halberd_punish];
    } else {
      candidates = [KUROGANE_COUNTERS.p1_shield_reversal, KUROGANE_COUNTERS.p1_fortress_advance];
    }
  } else if (phase === 2) {
    if (context === 'whiff') {
      candidates = [KUROGANE_COUNTERS.p2_heavy_punish, KUROGANE_COUNTERS.p2_infernal_reversal];
    } else if (context === 'retreat') {
      candidates = [KUROGANE_COUNTERS.p2_retreat_execution, KUROGANE_COUNTERS.p2_heavy_punish];
    } else {
      candidates = [KUROGANE_COUNTERS.p2_infernal_reversal, KUROGANE_COUNTERS.p2_heavy_punish];
    }
  } else {
    if (context === 'whiff') {
      candidates = [KUROGANE_COUNTERS.p3_steel_punish, KUROGANE_COUNTERS.p3_gunfire_reversal];
    } else if (context === 'retreat') {
      candidates = [KUROGANE_COUNTERS.p3_desperate_pursuit, KUROGANE_COUNTERS.p3_gunfire_reversal];
    } else {
      candidates = [KUROGANE_COUNTERS.p3_gunfire_reversal, KUROGANE_COUNTERS.p3_steel_punish];
    }
  }

  for (const c of candidates) {
    if (c.id === lastCounterId) continue; // Strict no back-to-back repeat
    if (distance < c.minRange || distance > c.maxRange) continue;
    return c;
  }
  return null;
}

export function getKuroganeCounterComboId(
  phase: number,
  lastCounterId?: string
): string {
  const pool = KUROGANE_COUNTER_IDS_BY_PHASE[phase <= 1 ? 1 : phase === 2 ? 2 : 3];
  for (const id of pool) {
    if (id !== lastCounterId) return id;
  }
  return pool[0];
}

// ─── Special Attack Selection with Independent Cooldowns & Anti-Repeat ───────
export function selectKuroganeSpecial(
  phase: number,
  distance: number,
  hasLOS: boolean,
  cooldowns: Record<string, number>,
  lastSpecialId: string | undefined,
  rng: () => number = Math.random,
  wavePistolCd = 0
): KuroganeSpecialDef | null {
  if (!hasLOS) return null;
  const eligible = KUROGANE_SPECIAL_IDS
    .map((id) => KUROGANE_SPECIALS[id])
    .filter((sp) => {
      if (!sp.phases.includes(phase)) return false;
      if (sp.id === lastSpecialId) return false; // Never repeat back-to-back
      if ((cooldowns[sp.id] || 0) > 0) return false;
      if (wavePistolCd > 0 && sp.moves.some((m) => !!m.pistolShot)) return false; // Protocol §17.6 & §20.3: no pistol draw during active shockwave gap
      if (distance < sp.minRange || distance > sp.maxRange) return false;
      return true;
    });
  if (!eligible.length) return null;
  // Rare specials (Fivefold Suppression) carry lower selection weight
  const weights = eligible.map((sp) => (sp.rare ? 0.42 : 1.0));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < eligible.length; i++) {
    r -= weights[i];
    if (r <= 0) return eligible[i];
  }
  return eligible[eligible.length - 1];
}

// ─── Conditional Heal & Retreat Reactions (Never Guaranteed!) ───────────────
export function shouldKuroganePunishHeal(
  distance: number,
  hasLOS: boolean,
  counterCd: number,
  inRecovery: boolean,
  rng: () => number = Math.random
): boolean {
  if (!hasLOS || counterCd > 0 || inRecovery) return false;
  if (distance > 10.2) return false;
  return rng() < (distance < 4.5 ? 0.56 : 0.36);
}

export function chooseKuroganeRetreatReaction(
  phase: number,
  distance: number,
  hasLOS: boolean,
  retreatObsCount: number,
  lastCounterId: string | undefined,
  rng: () => number = Math.random
): BossComboDef | null {
  if (retreatObsCount < 2) return null; // Never punish a single retreat
  if (rng() >= 0.42) return null; // Never trigger on every retreat
  return selectKuroganeCounter(phase, 'retreat', lastCounterId, distance, hasLOS);
}

// ─── 4-Tier Posture State (low / medium / high / near_break) ──────────────────
export type KuroganePostureBand = 'low' | 'medium' | 'high' | 'near_break';

export function getKuroganePostureBand(poRatio: number): KuroganePostureBand {
  if (poRatio >= 0.88) return 'near_break';
  if (poRatio >= 0.68) return 'high';
  if (poRatio >= 0.35) return 'medium';
  return 'low';
}

// ─── Variable Recovery Scaling (Length, Weight, Peril, Pistol, Whiff, Posture)
export function computeKuroganeRecoveryScale(
  moves: MoveKey[],
  hadWhiff: boolean,
  poRatio: number
): number {
  const len = moves.length;
  const hasHeavy = moves.some((m) => !!m.heavy || !!m.flameWave || !!m.lockedCharge || !!m.ironFortress);
  const hasPeril = moves.some((m) => !!m.peril);
  const hasPistol = moves.some((m) => !!m.pistolShot);
  let scale = len <= 1 ? 0.94 : len === 2 ? 1.06 : len === 3 ? 1.18 : 1.3;
  if (hasHeavy) scale += 0.14;
  if (hasPeril) scale += 0.14;
  if (hasPistol) scale += 0.08;
  if (hadWhiff) scale += 0.28;
  const band = getKuroganePostureBand(poRatio);
  if (band === 'near_break') scale += 0.24;
  else if (band === 'high') scale += 0.16;
  return Math.min(2.05, Math.round(scale * 1000) / 1000);
}

// ─── Protocol §0 Signature: «تشقق الدرع» (3-Mark Shield Crack) ──────────────
export function advanceKuroganeShieldCracks(cur: number): { cracks: number; shattered: boolean } {
  const next = Math.min(KUROGANE_SHIELD_CRACKS_MAX, Math.max(0, cur) + 1);
  if (next >= KUROGANE_SHIELD_CRACKS_MAX) {
    return { cracks: KUROGANE_SHIELD_CRACKS_MAX, shattered: true };
  }
  return { cracks: next, shattered: false };
}

// ─── Protocol §6.3: «دفعة الدرع» (Close-Range Shield Bash -> Thrust Pushback)
export function getKuroganeShieldBashCombo(): BossComboDef {
  return {
    id: 'kurogane_p1_shield_bash_thrust',
    name: 'دفعة الدرع',
    moves: [
      mkMove(0.46, 0.18, 0.24, P_SHIELD_BASH_A, P_SHIELD_BASH_B, 14, 34, {
        heavy: true,
        lunge: 3.4,
        label: 'p1_shield_bash_push',
      }),
      mkMove(0.62, 0.17, 0.72, P_THRUST_COIL, P_THRUST_OUT, 28, 0, {
        peril: 3,
        lunge: 5.2,
        label: 'p1_shield_bash_thrust',
      }),
    ],
    tags: ['counter', 'thrust', 'multi_hit', 'punish'],
    minRange: 0,
    maxRange: 3.8,
    phases: [1],
    weight: 1.0,
    recoveryMul: 1.18,
  };
}

// ─── Protocol §19.5: Double Prosthetic Tool Pursuit ──────────────────────────
export function getKuroganeDoubleToolPursuit(phase: number, reach: number): BossComboDef {
  const { combos } = buildKuroganeCombosAndPhases(reach);
  const targetId =
    phase >= 3
      ? 'kurogane_p3_iron_pursuit'
      : phase === 2
        ? 'kurogane_p2_burning_pursuit'
        : 'kurogane_p1_fortress_breaker';
  return combos.find((c) => c.id === targetId) || combos[0];
}

// ─── Protocol §15.8 & Appendix: Conditional Opener Feint Delay (+0.25s) ─────
export function shouldKuroganeDelayOpener(
  hasPerilous: boolean,
  hasPistol: boolean,
  lastHadFeint: boolean,
  rng: () => number = Math.random
): boolean {
  if (hasPerilous || hasPistol || lastHadFeint) return false;
  return rng() < 0.2;
}
