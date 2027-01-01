import * as T from 'three';
import { WorldCtx, V, DOWN, ease } from '../world/world';
import { StatusState } from './statusEffects';
import { registerMiniBosses } from '../enemies/miniBosses';
import { registerMainBosses } from '../enemies/mainBosses';
import type { EnemyVisionState, PlayerPatternMemory, ArchetypeBehaviorProfile } from '../enemies/stealthAndAI';
import type { BossCombatState } from '../enemies/bosses/bossCombatAI';

export type Pose = number[];
export type PerilKind = 1 | 2 | 3 | 4; // 1: Slam/Unblockable, 2: Sweep, 3: Thrust (Mikiri), 4: Lightning
export type CounterKind = 'parry' | 'mikiri' | 'sweep' | 'lightning';

export interface MoveKey {
  w: number;
  a: number;
  r: number;
  from: Pose;
  to: Pose;
  dm: number;
  po: number;
  heavy?: boolean;
  kill?: boolean;
  peril?: PerilKind;
  lunge?: number;
  m?: number;
  counter?: boolean;
  counterKind?: CounterKind;
  windBlade?: boolean;
  windWave?: 'short' | 'forward' | 'ground';
  sideStep?: -1 | 1;
  stepBack?: number;
  hopUp?: number;
  feintPause?: number;
  oneHand?: boolean;
  groundWave?: 'circular' | 'circular_p2' | 'short' | 'forward';
  flameWave?: 'short' | 'forward' | 'circular';
  pistolShot?: boolean;
  pistolDmg?: number;
  ironFortress?: boolean;
  lockedCharge?: boolean;
  sheathDraw?: boolean;
  secondThrust?: boolean;
  windBladeAxis?: 'horiz' | 'vert';
  isTakeshiSpecial?: boolean;
  isGoroSpecial?: boolean;
  isKuroganeSpecial?: boolean;
  isSuigetsuSpecial?: boolean;
  isKaienSpecial?: boolean;
  isShinobuSpecial?: boolean;
  isHomuraSpecial?: boolean;
  homuraEruption?: boolean;
  isHayateSpecial?: boolean;
  hayateFanGust?: boolean;
  isOboroSpecial?: boolean;
  oboroGrab?: boolean;
  oboroPhantomFeint?: boolean;
  isKageSpecial?: boolean;
  kageBarrierCast?: boolean;
  kageMemoryTag?: 'takeshi_draw' | 'shinobu_thrust' | 'hayate_thunder';
  anchorPull?: boolean;
  label?: string;
}

export const GUARD: Pose = [-0.1, 1.15, 0.45, 0.25, 0.7];
export const BLOCK: Pose = [-0.3, 1.38, 0.5, 1.4, 0.35];
export const LOW: Pose = [-0.3, 0.9, 0.25, -0.4, -0.7];
export const MIKIRI_HOLD: Pose = [-0.28, 0.85, 0.22, -0.9, -0.25];
export const LIGHTNING_CATCH: Pose = [0.05, 1.85, 0.15, 0.15, 2.2];

export const K = (
  w: number,
  a: number,
  r: number,
  from: Pose,
  to: Pose,
  dm: number,
  po: number,
  heavy?: boolean
): MoveKey => ({ w, a, r, from, to, dm, po, heavy });

export const ATK: MoveKey[] = [
  K(0.22, 0.12, 0.32, [-0.5, 1.4, 0.1, -2.2, 0.2], [0.25, 1.2, 0.45, 1.4, -0.1], 12, 11),
  K(0.2, 0.12, 0.32, [0.25, 1.4, 0.3, 2, 0.1], [-0.4, 1.2, 0.4, -1.5, -0.1], 12, 11),
  K(0.3, 0.14, 0.5, [0, 2, 0, 0, 2.3], [0, 1, 0.55, 0, -0.35], 18, 18),
  K(0.55, 0.16, 0.55, [-0.35, 2, -0.15, -0.3, 2.6], [0.1, 0.85, 0.6, 0.15, -0.55], 28, 28, true),
];

export const DEATH: MoveKey = { ...K(0.35, 0.15, 0.7, [-0.1, 1.45, -0.2, 0, 0], [-0.05, 1.25, 0.85, 0, 0], 999, 0, true), kill: true };
export const FINAL: MoveKey = { ...K(0.9, 0.2, 1.3, [0, 2.2, -0.2, 0, 2.6], [0, 0.9, 0.8, 0, -0.7], 999, 0, true), kill: true };
export const SPIN = K(0.25, 0.26, 0.45, [0.2, 1.25, 0.3, 2.6, 0], [-0.2, 1.25, 0.35, -3.2, 0], 20, 20);
export const RISE = K(0.24, 0.14, 0.45, [-0.35, 0.7, 0.3, -0.8, -0.8], [-0.05, 1.9, 0.45, 0.2, 1.4], 30, 40, true);
export const DASH: MoveKey = { ...K(0.25, 0.2, 0.45, [-0.2, 1.2, -0.2, 0, 0], [-0.1, 1.2, 0.8, 0, 0], 28, 24, true), lunge: 9 };
export const ANTI_AIR_DEATH: MoveKey = {
  ...K(0.24, 0.14, 0.45, [0.1, 2.05, -0.1, 0.25, 2.3], [-0.1, 1.0, 0.85, -0.2, -0.45], 999, 0, true),
  kill: true,
};
export const AIR_SLASH: MoveKey = {
  ...K(0.09, 0.14, 0.22, [-0.45, 1.35, 0.15, -2.0, 0.25], [0.35, 1.1, 0.55, 1.6, -0.15], 13, 12),
  lunge: 3.5,
};
export const AIR_SLASH_2: MoveKey = {
  ...K(0.08, 0.13, 0.22, [0.4, 1.05, 0.2, 1.9, -0.15], [-0.4, 1.48, 0.58, -1.8, 0.35], 15, 14),
  lunge: 3.8,
};
export const AIR_SLASH_3: MoveKey = {
  ...K(0.11, 0.16, 0.28, [0.05, 2.05, -0.05, 0.2, 2.25], [-0.08, 0.82, 0.72, -0.2, -0.58], 19, 20, true),
  lunge: 4.2,
};
export const PLUNGE_ATK: MoveKey = {
  ...K(0.14, 0.24, 0.34, [-0.15, 2.05, -0.05, 0.1, 2.35], [0.05, 0.72, 0.68, -0.15, -0.7], 25, 30, true),
  lunge: 4,
};

// Distinct Counter Attack MoveKeys
export const COUNTER: MoveKey = {
  ...K(0.1, 0.14, 0.35, [-0.45, 1.3, 0, -1.9, 0.1], [0.2, 1.2, 0.5, 1.2, -0.1], 24, 30, true),
  counter: true,
  counterKind: 'parry',
};
export const COUNTER_MIKIRI: MoveKey = {
  ...K(0.12, 0.16, 0.38, [-0.25, 1.15, -0.25, 0, 0.05], [-0.05, 1.2, 0.92, 0, 0.05], 36, 44, true),
  counter: true,
  counterKind: 'mikiri',
  lunge: 9,
};
export const COUNTER_SWEEP: MoveKey = {
  ...K(0.14, 0.15, 0.4, [0.1, 2.05, -0.1, 0.2, 2.4], [0.05, 0.85, 0.65, -0.2, -0.6], 34, 40, true),
  counter: true,
  counterKind: 'sweep',
  lunge: 6,
};
export const LIGHTNING_REV: MoveKey = {
  ...K(0.08, 0.2, 0.36, [0.25, 1.95, 0.1, 1.8, 2.1], [-0.35, 0.95, 0.65, -1.9, -0.45], 45, 55, true),
  counter: true,
  counterKind: 'lightning',
  lunge: 5,
};

export const mix = (a: Pose, b: Pose, t: number): Pose => a.map((v, i) => v + (b[i] - v) * t);
export const poseAt = (k: MoveKey, t: number): Pose => {
  const rest = k.m === 1 ? mir(GUARD) : GUARD;
  return t < k.w
    ? mix(rest, k.from, ease(t / k.w))
    : t < k.w + k.a
      ? mix(k.from, k.to, (t - k.w) / k.a)
      : mix(k.to, rest, ease(Math.min(1, (t - k.w - k.a) / k.r)));
};

export const dirOf = (p: Pose) =>
  V(Math.sin(p[3]) * Math.cos(p[4]), Math.sin(p[4]), Math.cos(p[3]) * Math.cos(p[4]));

export const mir = (p: Pose): Pose => [-p[0], p[1], p[2], -p[3], p[4]];
const mk = (k: MoveKey, w: number, dm: number, x?: Partial<MoveKey>): MoveKey => ({ ...k, w, dm, ...x });
const [SL, SR, OH, HV] = ATK;
const TH = K(0.6, 0.16, 0.6, [-0.3, 1.2, -0.3, 0, 0], [-0.1, 1.2, 0.8, 0, 0], 20, 0);
const SW = K(0.8, 0.18, 0.6, [-0.5, 0.75, 0.1, -2.1, -0.1], [0.3, 0.65, 0.5, 1.6, -0.2], 24, 0, false);
const LT = K(1.05, 0.2, 0.7, [0.15, 2.05, -0.15, 0.6, 2.5], [-0.3, 0.95, 0.65, -1.7, -0.45], 38, 0, true);
const SLm: MoveKey = { ...SL, from: mir(SL.from), to: mir(SL.to), m: 1 };
const OHm: MoveKey = { ...OH, m: 1, from: mir([-0.15, 1.9, 0, 0.1, 2.3]), to: mir([-0.15, 1, 0.55, -0.08, -0.35]) };
const DUAL_X: MoveKey = {
  ...K(0.55, 0.18, 0.42, [-0.55, 1.45, 0.1, -2.1, 0.25], [0.3, 1.1, 0.55, 1.4, -0.15], 16, 0, true),
  m: 2,
  lunge: 4,
};
const sweepLow = (w: number) => mk(SW, w, 24, { peril: 2 });
const stab = (w: number) => mk(TH, w, 30, { peril: 3, lunge: 7 });
const slam = (w: number) => mk(HV, w, 40, { peril: 1, lunge: 5 });
const thunder = (w: number) => mk(LT, w, 40, { peril: 4, lunge: 6 });

export const P1: MoveKey[][] = [
  [mk(SL, 0.65, 16), mk(SR, 0.35, 16), mk(OH, 0.5, 22)],
  [mk(HV, 1, 32)],
  [stab(0.85)],
  [mk(SL, 0.6, 16), mk(TH, 0.5, 20, { lunge: 4 })],
];
export const P2: MoveKey[][] = [
  [sweepLow(0.75), mk(SL, 0.35, 16), mk(HV, 0.8, 34)],
  [mk(HV, 1, 40, { peril: 1, lunge: 6 })],
  [mk(SL, 0.7, 16), mk(SR, 0.2, 14), mk(SL, 0.2, 14), mk(HV, 0.9, 30)],
  [stab(0.6), sweepLow(0.55)],
  [thunder(1.1)],
  P1[0],
];
export const YARI: MoveKey[][] = [
  [mk(TH, 0.6, 18), mk(TH, 0.35, 18), stab(0.6)],
  [sweepLow(0.75), stab(0.7)],
  [mk(SL, 0.7, 22), mk(SR, 0.5, 22), sweepLow(0.5)],
  [thunder(1.15)],
];
export const NITO: MoveKey[][] = [
  [mk(SL, 0.55, 13), mk(SLm, 0.2, 13), mk(SR, 0.2, 13), mk(OHm, 0.35, 18), stab(0.5)],
  [mk(SLm, 0.5, 14), sweepLow(0.5), mk(DUAL_X, 0.55, 20)],
  [mk(SL, 0.8, 14), mk(SR, 0.15, 14), mk(SLm, 0.6, 16)],
  [thunder(1.05)],
];
const ONI1: MoveKey[][] = [[mk(HV, 1.1, 34)], [mk(SL, 0.85, 26), mk(SR, 0.55, 26)], [sweepLow(1)], [slam(1.15)]];
const ONI2: MoveKey[][] = [
  [sweepLow(0.8), sweepLow(0.45)],
  [mk(SL, 0.65, 26), mk(SR, 0.4, 26), slam(0.8)],
  [slam(0.9)],
  [mk(HV, 0.6, 34), mk(HV, 0.9, 38)],
];

export type EnemyArchetype =
  | 'standard'
  | 'shield'
  | 'archer'
  | 'beast'
  | 'venom'
  | 'wraith'
  | 'storm'
  | 'colossus'
  | 'duelist';

export interface EnemyType {
  n: string;
  tip: string;
  hp: number;
  pm: number;
  len: [number, number];
  reach: number;
  spd: number;
  col: number;
  sc: number;
  guard: number;
  lives?: number;
  boss?: number;
  elite?: number;
  rare?: number;
  miniBoss?: boolean;
  mainBoss?: boolean;
  regionId?: string;
  phase2HpPct?: number;
  phase3HpPct?: number;
  weaponStyle?: string;
  aquatic?: boolean;
  antiAir?: boolean;
  puppeteerEligible?: boolean;
  archetype?: EnemyArchetype;
  weapon?: 'sam' | 'spear' | 'dual' | 'oni';
  arena?: [number, number, number, number];
  moves: MoveKey[][];
  moves2?: MoveKey[][];
  moves3?: MoveKey[][];
}

export const TY: Record<string, EnemyType> = {
  oni: {
    n: 'العملاق غورو',
    tip: 'بطيء وثقيل: لا تصدّ كثيرًا، اضرب بعد إخفاقه',
    hp: 260,
    pm: 0.6,
    len: [0.7, 2.1],
    reach: 2.8,
    spd: 2.3,
    col: 0x33402a,
    sc: 1.55,
    guard: 4,
    lives: 2,
    boss: 1,
    weapon: 'oni',
    arena: [-42, -14, 16, 40],
    moves: ONI1,
    moves2: ONI2,
  },
  sam: {
    n: 'ساموراي',
    tip: 'صدّ ضرباته ثم ردّ',
    hp: 100,
    pm: 1,
    len: [0.18, 1.23],
    reach: 1.8,
    spd: 2.8,
    col: 0x2a2030,
    sc: 1,
    guard: 3,
    weapon: 'sam',
    moves: [
      [mk(SL, 0.6, 18)],
      [mk(SL, 0.6, 18), mk(SR, 0.4, 18)],
      [mk(SL, 0.55, 16), mk(SR, 0.35, 16), mk(OH, 0.5, 20)],
      [mk(HV, 0.9, 30)],
    ],
  },
  spear: {
    n: 'رمّاح',
    tip: 'اقترب منه؛ لا يصدّك عن قرب',
    hp: 85,
    pm: 1.2,
    len: [0.9, 2.4],
    reach: 2.6,
    spd: 2.4,
    col: 0x1f3038,
    sc: 1,
    guard: 3,
    weapon: 'spear',
    moves: [[mk(TH, 0.65, 20)], [mk(TH, 0.55, 16), mk(TH, 0.45, 16)], [sweepLow(0.85)], [stab(0.95)]],
  },
  dual: {
    n: 'ذو السيفين',
    tip: 'صدّ بإيقاع متتالٍ؛ توازنه هشّ',
    hp: 70,
    pm: 1.45,
    len: [0.18, 1.1],
    reach: 1.7,
    spd: 4.2,
    col: 0x3a2416,
    sc: 0.95,
    guard: 9,
    antiAir: true,
    weapon: 'dual',
    moves: [
      [mk(SL, 0.5, 9), mk(SLm, 0.22, 9), mk(SR, 0.22, 9), mk(OHm, 0.4, 14)],
      [mk(SLm, 0.45, 10), mk(DUAL_X, 0.48, 14)],
      [sweepLow(0.7)],
    ],
  },
  boss: {
    n: 'الشوغون كاغي',
    boss: 1,
    arena: [-24, 24, -288, -254],
    tip: 'راقب علامة الخطر',
    hp: 240,
    pm: 0.55,
    len: [0.18, 1.45],
    reach: 2.4,
    spd: 3,
    col: 0x4a1010,
    sc: 1.3,
    guard: 2,
    lives: 3,
    weapon: 'sam',
    moves: P1,
  },
};

TY.cap = {
  ...TY.sam,
  n: 'قائد الحرس رايدن',
  tip: 'دفاعه محكم: انتظر إخفاقه',
  hp: 180,
  pm: 0.7,
  sc: 1.15,
  col: 0x6a1414,
  elite: 1,
  guard: 2,
  moves: [[mk(SL, 0.55, 20), mk(SR, 0.3, 20), mk(HV, 0.8, 30)], [stab(0.75)], [mk(SL, 0.8, 20), mk(SR, 0.2, 18), sweepLow(0.6)]],
};

TY.mnk = {
  ...TY.spear,
  n: 'الراهب الساقط جينكاي',
  tip: 'راوغ نحو طعنته واقفز فوق مسحه',
  hp: 170,
  pm: 0.7,
  sc: 1.18,
  col: 0x2a1a3a,
  elite: 1,
  antiAir: true,
  moves: YARI,
};

// 5 New Named Regional Mini-Bosses
TY.mb_gate = {
  ...TY.sam,
  n: 'حارس البوابة «كورين» (زعيم مصغّر)',
  tip: 'ضرباته الثقيلة تفتح ثغرة عند صدها بإتقان',
  hp: 160,
  pm: 0.78,
  sc: 1.2,
  col: 0x4c241b,
  elite: 1,
  guard: 3,
  weapon: 'sam',
  moves: [[mk(SL, 0.55, 19), mk(SR, 0.35, 19)], [stab(0.85)], [slam(0.95)]],
};

TY.mb_bamboo = {
  ...TY.dual,
  n: 'شبح الخيزران «كاجيرو» (زعيم مصغّر)',
  tip: 'سريع ذو روحين: صدّه بإيقاع لكسر توازنه!',
  hp: 150,
  pm: 0.9,
  sc: 1.12,
  col: 0x1e442c,
  elite: 1,
  lives: 2,
  guard: 4,
  antiAir: true,
  weapon: 'dual',
  moves: NITO,
};

TY.mb_east = {
  ...TY.sam,
  n: 'سيّاف الشرق «نوبورو» (زعيم مصغّر)',
  tip: 'يتبع الطعنة بمسح أرضي: راوغ ثم اقفز',
  hp: 175,
  pm: 0.72,
  sc: 1.16,
  col: 0x233554,
  elite: 1,
  guard: 2,
  weapon: 'sam',
  moves: [[mk(SL, 0.5, 18), mk(OH, 0.45, 24)], [stab(0.7)], [sweepLow(0.75), mk(HV, 0.7, 30)]],
};

TY.mb_temple = {
  ...TY.spear,
  n: 'ناسك البرق «غوكو» (زعيم مصغّر)',
  tip: 'يطلق صواعق البرق: اقفز واقطع في الجو لإعادتها إليه!',
  hp: 195,
  pm: 0.65,
  sc: 1.22,
  col: 0x4a345a,
  elite: 1,
  lives: 2,
  guard: 3,
  antiAir: true,
  weapon: 'spear',
  moves: [[thunder(1.05)], ...YARI, [thunder(0.95), stab(0.65)]],
};

TY.mb_north = {
  ...TY.oni,
  n: 'جلّاد السفوح «هاراد» (زعيم مصغّر)',
  tip: 'عملاق مدرّع يحرس مفتاح السرداب الشمالي',
  hp: 220,
  pm: 0.62,
  sc: 1.32,
  col: 0x442a22,
  elite: 1,
  lives: 2,
  boss: 0,
  arena: undefined,
  guard: 3,
  weapon: 'oni',
  moves: ONI1,
  moves2: ONI2,
};

// 6 Rare Strong Enemies
TY.rare_village = {
  ...TY.sam,
  n: 'ظل البلاط المأجور (عدو نادر)',
  tip: 'مرتزق نخبة سريع الهجوم يختبئ قرب القرية',
  hp: 165,
  pm: 0.75,
  sc: 1.08,
  col: 0x161c28,
  elite: 1,
  rare: 1,
  guard: 2,
  weapon: 'sam',
  moves: P2,
};

TY.rare_ruins = {
  ...TY.sam,
  n: 'صياد الرماد المتجوّل (عدو نادر)',
  tip: 'حارس متمرس يحمل عتاد البارود النادر',
  hp: 185,
  pm: 0.7,
  sc: 1.12,
  col: 0x3b1e20,
  elite: 1,
  rare: 1,
  guard: 2,
  weapon: 'sam',
  moves: [[mk(SL, 0.45, 22), mk(SR, 0.25, 22), mk(HV, 0.7, 34)], [stab(0.7)]],
};

TY.rare_bamboo_shrine = {
  ...TY.dual,
  n: 'سيف الفجر الصامت (عدو نادر)',
  tip: 'حارس المزار المنسي: هجماته المتتابعة فتاكة',
  hp: 180,
  pm: 0.85,
  sc: 1.1,
  col: 0x224a3c,
  elite: 1,
  rare: 1,
  guard: 3,
  antiAir: true,
  weapon: 'dual',
  moves: NITO,
};

TY.rare_mist_peak = {
  ...TY.dual,
  n: 'متسلّل الهاوية (عدو نادر)',
  tip: 'حارس قمة الضباب الغربي',
  hp: 195,
  pm: 0.8,
  sc: 1.12,
  col: 0x1b2c44,
  elite: 1,
  rare: 1,
  guard: 3,
  antiAir: true,
  weapon: 'dual',
  moves: NITO,
};

TY.rare_crypt = {
  ...TY.boss,
  n: 'حارس الظل الخالد (عدو نادر)',
  tip: 'روح حارسة في سرداب الشوغون السري',
  hp: 230,
  pm: 0.6,
  sc: 1.18,
  col: 0x4e1424,
  boss: 0,
  elite: 1,
  rare: 1,
  lives: 1,
  arena: undefined,
  guard: 2,
  weapon: 'sam',
  moves: P2,
};

TY.rare_oni_hollow = {
  ...TY.oni,
  n: 'غول الجذور العتيق (عدو نادر)',
  tip: 'وحش الكهف الخفي؛ بطيء لكن ضرباته ساحقة',
  hp: 215,
  pm: 0.65,
  sc: 1.38,
  col: 0x2a3c24,
  boss: 0,
  elite: 1,
  rare: 1,
  lives: 1,
  arena: undefined,
  guard: 3,
  weapon: 'oni',
  moves: ONI2,
};

// Aquatic / Underwater Enemies & Sunken Grotto Guardian
TY.uw_kelpie = {
  ...TY.dual,
  n: 'شيطان الأعماق الغارق',
  tip: 'يتحرك بخفة تحت الماء: راوغ طعنته السريعة أو اضربه بالشوريكن',
  hp: 115,
  pm: 1.15,
  sc: 1.05,
  col: 0x164a58,
  aquatic: true,
  antiAir: true,
  puppeteerEligible: false,
  guard: 4,
  weapon: 'dual',
  moves: [
    [mk(SL, 0.52, 13), mk(SLm, 0.25, 14)],
    [stab(0.75)],
    [sweepLow(0.75), mk(SR, 0.35, 14)],
  ],
};

TY.uw_spirit = {
  ...TY.spear,
  n: 'شبح الغريق الملعون',
  tip: 'رمح مائي طويل: اقترب منه واضغط صد أو ميكيري',
  hp: 130,
  pm: 1.05,
  sc: 1.1,
  col: 0x1a324e,
  aquatic: true,
  puppeteerEligible: false,
  guard: 3,
  weapon: 'spear',
  moves: [[mk(TH, 0.62, 18)], [stab(0.8)], [sweepLow(0.8), mk(TH, 0.45, 18)]],
};

TY.rare_grotto = {
  ...TY.mnk,
  n: 'حارس العرين المغمور (عدو نادر)',
  tip: 'سيد المياه الخفية: يطلق مسحًا وطعنات صاعقة',
  hp: 210,
  pm: 0.7,
  sc: 1.24,
  col: 0x154b62,
  elite: 1,
  rare: 1,
  lives: 2,
  guard: 2,
  weapon: 'spear',
  moves: YARI,
};

// 8 Unconventional Combat Enemy Archetypes
TY.armored_knight = {
  n: 'فارس الحديد المصفّح',
  tip: 'درعه يصد الكاتانا 90٪: حطّمه بالفأس المحمّل أو بالصعق أو ميكيري!',
  hp: 210,
  pm: 0.45,
  len: [0.25, 1.55],
  reach: 2.3,
  spd: 2.1,
  col: 0x3b414a,
  sc: 1.25,
  guard: 8,
  elite: 1,
  puppeteerEligible: false,
  archetype: 'shield',
  weapon: 'sam',
  moves: [
    [mk(HV, 0.95, 28, { peril: 1, lunge: 4 })],
    [mk(SL, 0.72, 20), mk(HV, 0.85, 26)],
    [stab(0.9)],
    [mk(SL, 0.7, 18), sweepLow(0.85)],
  ],
};

TY.archer_sniper = {
  n: 'قنّاص الأقواس المظلم',
  tip: 'يقنص من بعيد: اقترب بالخطاف أو اقاطعه بالشوريكن أو صدّ السهم!',
  hp: 75,
  pm: 1.35,
  len: [0.2, 1.0],
  reach: 2.2,
  spd: 3.1,
  col: 0x2c3626,
  sc: 0.96,
  guard: 2,
  archetype: 'archer',
  weapon: 'sam',
  moves: [[mk(SL, 0.52, 12)], [mk(TH, 0.65, 14)]],
};

TY.beast_wolf = {
  n: 'ذئب الظل المسعور',
  tip: 'سريع وينقض فجأة: أفزعه بالمفرقعات أو أوقفه بالشوريكن أو النار!',
  hp: 95,
  pm: 1.3,
  len: [0.15, 0.95],
  reach: 2.1,
  spd: 5.2,
  col: 0x282321,
  sc: 0.92,
  guard: 2,
  antiAir: true,
  archetype: 'beast',
  weapon: 'dual',
  moves: [
    [mk(SL, 0.36, 12, { lunge: 10 }), mk(SR, 0.24, 12, { lunge: 7 })],
    [mk(TH, 0.48, 16, { lunge: 13 })],
    [sweepLow(0.55)],
  ],
};

TY.venom_viper = {
  n: 'كيميائي السموم',
  tip: 'ينشر غيوم السم: مناعة ضد السم! احرقه بالنار أو قاطع قارورته بالشوريكن',
  hp: 115,
  pm: 1.15,
  len: [0.18, 1.15],
  reach: 2.0,
  spd: 3.6,
  col: 0x1a3b22,
  sc: 1.02,
  guard: 4,
  archetype: 'venom',
  weapon: 'dual',
  moves: [
    [mk(SL, 0.48, 11), mk(SLm, 0.24, 11), mk(SR, 0.28, 12)],
    [stab(0.72)],
    [sweepLow(0.65), mk(OH, 0.45, 16)],
  ],
};

TY.terror_wraith = {
  n: 'طيف الأنين الملعون',
  tip: 'يُطلق الرعب القاتل! استخدم اللهب اللازوردي أو مُسكّن الرعب أو المفرقعة الأرجوانية',
  hp: 145,
  pm: 0.9,
  len: [0.25, 1.35],
  reach: 2.4,
  spd: 2.9,
  col: 0x2e1a44,
  sc: 1.08,
  guard: 3,
  elite: 1,
  archetype: 'wraith',
  weapon: 'sam',
  moves: [
    [mk(SL, 0.65, 14), mk(OH, 0.5, 18)],
    [sweepLow(0.78)],
    [stab(0.85)],
  ],
};

TY.storm_caller = {
  n: 'مستدعي العواصف',
  tip: 'يطلق الصواعق: اقفز واقطع لإعادة البرق! ضعيف أمام السمّ وميكيري',
  hp: 165,
  pm: 0.85,
  len: [0.5, 2.2],
  reach: 2.6,
  spd: 2.7,
  col: 0x1d2d4a,
  sc: 1.1,
  guard: 3,
  elite: 1,
  archetype: 'storm',
  weapon: 'spear',
  moves: [
    [thunder(1.0)],
    [mk(TH, 0.62, 16), stab(0.65)],
    [sweepLow(0.72), thunder(0.95)],
  ],
};

TY.colossus_golem = {
  n: 'عملاق الحجر والبرونز',
  tip: 'مدرع ضخم! اقفز فوق موجة الارتطام، اكسر درعه بالفأس، أو اضربه عند فتح صدره الساخن!',
  hp: 340,
  pm: 0.42,
  len: [0.6, 2.45],
  reach: 3.3,
  spd: 1.8,
  col: 0x4e4234,
  sc: 1.95,
  guard: 10,
  elite: 1,
  lives: 2,
  puppeteerEligible: false,
  archetype: 'colossus',
  weapon: 'oni',
  moves: [
    [slam(1.25)],
    [sweepLow(1.1)],
    [mk(HV, 1.15, 34), slam(1.1)],
  ],
};

TY.iron_dancer = {
  n: 'سيد السلاسل والخطاف',
  tip: 'مواجهة خاصة: استخدم ميكيري ضد طعنته، اقفز للمسح، واسحبه بالخطاف أو أوقفه بالشوريكن!',
  hp: 185,
  pm: 0.95,
  len: [0.22, 1.4],
  reach: 2.5,
  spd: 4.1,
  col: 0x521824,
  sc: 1.06,
  guard: 6,
  elite: 1,
  lives: 2,
  antiAir: true,
  archetype: 'duelist',
  weapon: 'dual',
  moves: [
    [stab(0.68), sweepLow(0.62)],
    [mk(SL, 0.44, 14), mk(SLm, 0.22, 14), mk(DUAL_X, 0.42, 18), stab(0.55)],
    [sweepLow(0.65), mk(OHm, 0.42, 20), stab(0.58)],
  ],
};

TY.training_dummy = {
  n: 'المعلّم هانبي (شريك التدريب)',
  tip: 'لا تخسر صحتك ولا مواردك هنا: تدرّب على الصدّ وميكيري والمسح والبرق والتقنيات والأدوات',
  hp: 260,
  pm: 1.15,
  len: [0.22, 1.35],
  reach: 2.2,
  spd: 2.5,
  col: 0x3b4858,
  sc: 1.06,
  guard: 4,
  puppeteerEligible: false,
  weapon: 'sam',
  arena: [134, 166, -16, 16],
  moves: [
    [mk(SL, 0.65, 10)],
    [mk(SL, 0.62, 10), mk(SR, 0.42, 10)],
    [stab(0.95)],
    [sweepLow(0.9)],
    [thunder(1.1)],
  ],
};

registerMiniBosses(TY);
registerMainBosses(TY);

export const glyph = (t: string, c: string) => {
  const v = document.createElement('canvas');
  v.width = v.height = 96;
  const x = v.getContext('2d')!;
  x.font = 'bold 80px serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.shadowColor = '#000';
  x.shadowBlur = 10;
  x.fillStyle = c;
  x.fillText(t, 48, 50);
  return new T.SpriteMaterial({ map: new T.CanvasTexture(v), depthTest: false, fog: false });
};

export const swordMesh = (w: WorldCtx, parent: T.Object3D, dedicatedBlade = false) => {
  const g = new T.Group();
  parent.add(g);
  w.box(g, 0.05, 0.05, 0.3, dedicatedBlade ? 0x1e2438 : 0x1c1c22, 0, 0, 0);
  w.box(g, 0.14, 0.14, 0.03, 0xa8884a, 0, 0, 0.17);
  if (dedicatedBlade) {
    w.box(g, 0.034, 0.068, 0.07, 0xd4ae54, 0, 0, 0.21);
    const bladeMat = new T.MeshStandardMaterial({
      color: 0xd0d9e2,
      emissive: 0x1a2028,
      emissiveIntensity: 1,
      roughness: 0.36,
      metalness: 0.58,
      flatShading: true,
    });
    const bladeMesh = w.box(g, 0.02, 0.065, 1.05, 0xd0d9e2, 0, 0, 0.71, 0x1a2028);
    bladeMesh.material = bladeMat;
    g.userData.bladeMat = bladeMat;
    w.box(g, 0.008, 0.016, 1.02, 0xf2f7fc, 0, -0.028, 0.71, 0x3b4d63);
  } else {
    w.box(g, 0.02, 0.065, 1.05, 0xc8d2dc, 0, 0, 0.71, 0x1a2028);
  }
  return g;
};

export function hold(
  root: T.Object3D,
  sw: T.Object3D,
  p: Pose,
  arms: { s: T.Group; e: T.Group }[],
  parent: T.Object3D
) {
  const h = V(p[0], p[1], p[2]);
  sw.position.copy(h);
  sw.quaternion.setFromUnitVectors(V(0, 0, 1), dirOf(p));
  root.updateWorldMatrix(true, false);
  if (parent !== root) parent.updateWorldMatrix(true, false);
  arms.forEach((a) => {
    const w = parent.worldToLocal(root.localToWorld(h.clone())).sub(a.s.position).normalize();
    a.s.quaternion.setFromUnitVectors(DOWN, w);
    a.e.rotation.set(-0.12, 0, 0);
  });
}

export const blade = (root: T.Object3D, p: Pose, len: [number, number] = [0.18, 1.23]): [T.Vector3, T.Vector3] => {
  root.updateWorldMatrix(true, false);
  const h = V(p[0], p[1], p[2]);
  const d = dirOf(p);
  return [root.localToWorld(h.clone().addScaledVector(d, len[0])), root.localToWorld(h.addScaledVector(d, len[1]))];
};

// Exact 3D segment-to-segment minimum distance (zero heap allocations)
export function gap(a: [T.Vector3, T.Vector3], b: [T.Vector3, T.Vector3]): number {
  const p1 = a[0];
  const p2 = b[0];
  const d1x = a[1].x - p1.x;
  const d1y = a[1].y - p1.y;
  const d1z = a[1].z - p1.z;
  const d2x = b[1].x - p2.x;
  const d2y = b[1].y - p2.y;
  const d2z = b[1].z - p2.z;
  const rx = p1.x - p2.x;
  const ry = p1.y - p2.y;
  const rz = p1.z - p2.z;

  const segA = d1x * d1x + d1y * d1y + d1z * d1z;
  const segE = d2x * d2x + d2y * d2y + d2z * d2z;
  const segF = d2x * rx + d2y * ry + d2z * rz;
  const EPS = 1e-8;

  let s = 0;
  let t = 0;

  if (segA <= EPS && segE <= EPS) {
    return Math.hypot(rx, ry, rz);
  }
  if (segA <= EPS) {
    t = segF / segE;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  } else {
    const segC = d1x * rx + d1y * ry + d1z * rz;
    if (segE <= EPS) {
      s = -segC / segA;
      if (s < 0) s = 0;
      else if (s > 1) s = 1;
    } else {
      const segB = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom = segA * segE - segB * segB;
      if (denom > EPS) {
        s = (segB * segF - segC * segE) / denom;
        if (s < 0) s = 0;
        else if (s > 1) s = 1;
      } else {
        s = 0;
      }
      t = (segB * s + segF) / segE;
      if (t < 0) {
        t = 0;
        s = -segC / segA;
        if (s < 0) s = 0;
        else if (s > 1) s = 1;
      } else if (t > 1) {
        t = 1;
        s = (segB - segC) / segA;
        if (s < 0) s = 0;
        else if (s > 1) s = 1;
      }
    }
  }

  const dx = rx + d1x * s - d2x * t;
  const dy = ry + d1y * s - d2y * t;
  const dz = rz + d1z * s - d2z * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export const axis = (g: T.Object3D): [T.Vector3, T.Vector3] => [
  V(g.position.x, g.position.y + 0.3, g.position.z),
  V(g.position.x, g.position.y + 1.8 * g.scale.y, g.position.z),
];

export function createSamurai(w: WorldCtx) {
  const P = w.grp(0, 66, Math.PI);
  const pivot = new T.Group();
  const body = new T.Group();
  P.add(pivot);
  pivot.add(body);
  pivot.position.y = 1;
  body.position.y = -1;

  const joint = (p: T.Object3D, x: number, y: number) => {
    const g = new T.Group();
    g.position.set(x, y, 0);
    p.add(g);
    return g;
  };
  const armor = 0x3a1512;
  const dark = 0x14161c;
  const cloth = 0x22242a;
  const gold = 0xa8884a;
  const skin = 0x9a7458;

  const hips = joint(body, 0, 0);
  const torso = joint(body, 0, 1.02);
  const leg = (x: number) => {
    const h = joint(hips, x, 0.95);
    w.cyl(h, 0.17, 0.12, 0.5, dark, 0, -0.24, 0);
    const k = joint(h, 0, -0.47);
    w.cyl(k, 0.11, 0.085, 0.42, cloth, 0, -0.21, 0);
    w.box(k, 0.2, 0.24, 0.05, armor, 0, -0.17, 0.11);
    w.box(k, 0.18, 0.1, 0.32, 0x0c0a09, 0, -0.43, 0.05);
    return { h, k };
  };
  const L = [leg(-0.17), leg(0.17)];

  w.cyl(torso, 0.27, 0.32, 0.3, dark, 0, 0, 0);
  w.box(torso, 0.56, 0.62, 0.34, armor, 0, 0.43, 0);
  for (let i = 0; i < 3; i++) {
    w.box(torso, 0.58, 0.03, 0.36, gold, 0, 0.26 + i * 0.17, 0);
    for (const x of [-0.17, 0.17]) w.box(torso, 0.26, 0.09, 0.06, armor, x, -0.04 - i * 0.1, 0.27 + i * 0.02);
  }
  const head = joint(torso, 0, 0.9);
  w.add(head, new T.SphereGeometry(0.16, 10, 8), w.M(skin), 0, 0, 0);
  w.box(head, 0.24, 0.11, 0.08, 0x1a0d0b, 0, -0.07, 0.13);
  w.add(head, new T.SphereGeometry(0.21, 12, 6, 0, 6.3, 0, 1.6), w.M(dark), 0, 0.04, 0);
  w.cyl(head, 0.23, 0.3, 0.1, armor, 0, 0, -0.03, 12);
  for (const s of [-1, 1]) w.box(head, 0.03, 0.28, 0.03, gold, s * 0.09, 0.27, 0.17).rotation.z = -s * 0.5;

  const arm = (x: number) => {
    const s = joint(torso, x, 0.66);
    w.box(s, 0.24, 0.22, 0.34, armor, x * 0.1, -0.02, 0);
    w.cyl(s, 0.09, 0.075, 0.36, dark, 0, -0.2, 0);
    const e = joint(s, 0, -0.38);
    w.cyl(e, 0.08, 0.065, 0.34, cloth, 0, -0.17, 0);
    w.box(e, 0.1, 0.12, 0.1, skin, 0, -0.36, 0);
    return { s, e };
  };
  const A = [arm(-0.41), arm(0.41)];

  // Kusabimaru — the player's sole primary katana
  const kat = joint(A[0].e, 0, -0.36);
  // Tsuka (indigo diamond-wrapped hilt) & kashira pommel
  w.box(kat, 0.048, 0.052, 0.31, 0x1e2438, 0, 0, -0.02);
  w.box(kat, 0.052, 0.056, 0.036, gold, 0, 0, -0.17);
  w.box(kat, 0.05, 0.054, 0.032, 0xb88f3e, 0, 0, 0.13);
  // Ornate rounded gold tsuba (guard)
  w.cyl(kat, 0.095, 0.095, 0.024, gold, 0, 0, 0.165).rotation.x = Math.PI / 2;
  // Habaki collar & tapered steel blade with bright hamon edge
  w.box(kat, 0.034, 0.068, 0.07, 0xd4ae54, 0, 0, 0.21);
  w.box(kat, 0.018, 0.062, 1.06, 0xd0d9e2, 0, 0, 0.75, 0x18202b);
  w.box(kat, 0.008, 0.016, 1.02, 0xf2f7fc, 0, -0.028, 0.75, 0x3b4d63);
  // Lacquer scabbard (saya) with crimson sageo cord on hip/back
  const saya = w.box(torso, 0.068, 0.068, 1.02, 0x140d0c, 0.34, 0.06, -0.2);
  saya.rotation.x = 0.35;
  w.box(torso, 0.076, 0.076, 0.1, 0x8f2822, 0.34, 0.11, -0.04).rotation.x = 0.35;
  const cape = joint(torso, 0, 0.66);
  w.box(cape, 0.5, 0.75, 0.04, 0x1b2030, 0, -0.37, -0.23);

  const psw = swordMesh(w, P, true);

  return { P, pivot, body, torso, head, cape, L, A, kat, psw };
}

export interface FoeState {
  type: string;
  y: EnemyType;
  home: [number, number];
  homeY: number;
  way: [number, number] | null;
  b: T.Group;
  legs: T.Group[];
  arms: { s: T.Group; e: T.Group }[];
  sw: T.Group;
  sw2: T.Group | null;
  kat?: T.Group;
  yari?: T.Group;
  sign: T.Sprite;
  cur: Pose;
  cur2?: Pose;
  hp: number;
  po: number;
  calm: number;
  a: { k: MoveKey; t: number; prev: number; done?: boolean } | null;
  queue: MoveKey[];
  cd: number;
  broken: number;
  dead: boolean;
  hurt: number;
  guards: number;
  ph: number;
  st: string;
  alert: number;
  lx: number;
  lz: number;
  seek: number;
  lost: number;
  leg: number;
  hop: number;
  lives: number;
  phase: number;
  fall: number;
  len: [number, number];
  reach: number;
  moves: MoveKey[][];
  flinch: number;
  side: number;
  shock: number;
  staggerKind?: string;
  burn?: number;
  burnAzure?: boolean;
  vuln?: number;
  statuses: StatusState;
  // Unconventional archetype runtime state
  shieldUp?: boolean;
  shieldBroken?: number;
  shieldMesh?: T.Object3D;
  bowMesh?: T.Object3D;
  coreMesh?: T.Mesh;
  haloMesh?: T.Object3D;
  tailMesh?: T.Object3D;
  headMesh?: T.Object3D;
  beadsGroup?: T.Group;
  specialCd?: number;
  aimT?: number;
  aimKind?: 'snipe' | 'venom' | 'orb' | 'bolt' | 'cannon' | 'tessen' | 'pounce' | 'pulse' | 'retreat';
  aimDur?: number;
  aimLine?: T.Line;
  ventOpen?: number;
  jumpY?: number;
  jumpVy?: number;
  hoverPh?: number;
  blinkCd?: number;
  ally?: number;
  allyMax?: number;
  allyCd?: number;
  puppeteerUsed?: boolean;
  puppeteerRise?: number;
  turnedBackT?: number;
  whistleLured?: number;
  feralT?: number;
  malcontentUses?: number;
  goldAbducted?: boolean;
  armorStripped?: boolean;
  lastMoveIdx?: number;
  phase2Trig?: boolean;
  phase3Trig?: boolean;
  // Advanced stealth & adaptive AI runtime state
  aiVision?: EnemyVisionState;
  aiMem?: PlayerPatternMemory;
  aiProfile?: ArchetypeBehaviorProfile;
  // Independent Boss & Mini-Boss combat AI runtime state (ephemeral, never saved)
  bossAI?: BossCombatState;
  // Ephemeral boss transition & per-special cooldowns (never persisted)
  phaseTransition?: { t: number; dur: number; targetPhase: number; openingChosen: boolean };
  specialCooldowns?: Record<string, number>;
  lastSpecialId?: string;
  lastWasPerilous?: boolean;
  takeshiExhaustedShown?: boolean;
  takeshiPerilCd?: number;
  takeshiCombosSinceFeint?: number;
  takeshiLastHadFeint?: boolean;
  takeshiFirecrackerPhase?: number;
  takeshiSmokePhase?: number;
  takeshiSmokeBlindT?: number;
  takeshiConsecTools?: number;
  takeshiConsecToolTimer?: number;
  takeshiDoubleThrustMikiri?: boolean;
  takeshiPendingFakeSheath?: number;
  goroBlockOneHand?: boolean;
  goroExhaustedShown?: boolean;
  goroChargeYaw?: number;
  goroPerilCd?: number;
  goroKanaboEmbedT?: number;
  goroSmokePhase?: number;
  goroSmokeBlindT?: number;
  goroConsecTools?: number;
  goroConsecToolTimer?: number;
  goroLastHadFeint?: boolean;
  goroPostComboSpecialCd?: number;
  pistolMesh?: T.Group;
  kuroganeIronFortress?: number;
  kuroganeExhaustedTier?: number;
  kuroganeLastCounterId?: string;
  kuroganeShieldCracks?: number;
  kuroganeCrackMeshes?: T.Object3D[];
  kuroganePerilCd?: number;
  kuroganeCloseHoldT?: number;
  kuroganeSmokePhase?: number;
  kuroganeSmokeBlindT?: number;
  kuroganeConsecTools?: number;
  kuroganeConsecToolTimer?: number;
  kuroganeLastHadFeint?: boolean;
  kuroganePostComboSpecialCd?: number;
  kuroganeWavePistolCd?: number;
  suigetsuPerilCd?: number;
  suigetsuSmokePhase?: number;
  suigetsuSmokeBlindT?: number;
  suigetsuConsecTools?: number;
  suigetsuConsecToolTimer?: number;
  suigetsuLastHadFeint?: boolean;
  suigetsuPostComboSpecialCd?: number;
  suigetsuPostBlinkCd?: number;
  suigetsuLightningReversed?: boolean;
  kaienPerilCd?: number;
  kaienSmokePhase?: number;
  kaienSmokeBlindT?: number;
  kaienConsecTools?: number;
  kaienConsecToolTimer?: number;
  kaienCombosSinceFeint?: number;
  kaienPostComboSpecialCd?: number;
  kaienTideTimer?: number;
  kaienTideActiveT?: number;
  kaienTideExhaustT?: number;
  kaienLastCounterId?: string;
  shinobuPerilCd?: number;
  shinobuSmokePhase?: number;
  shinobuSmokeBlindT?: number;
  shinobuConsecTools?: number;
  shinobuConsecToolTimer?: number;
  shinobuLastSlowTool?: boolean;
  shinobuLastHadFeint?: boolean;
  shinobuPostComboSpecialCd?: number;
  shinobuRhythmShiftsInCombo?: number;
  shinobuComboPoisonAccum?: number;
  shinobuJustVanishedT?: number;
  shinobuLastBlinked?: boolean;
  shinobuLastCounterId?: string;
  homuraPerilCd?: number;
  homuraSmokePhase?: number;
  homuraSmokeBlindT?: number;
  homuraConsecTools?: number;
  homuraConsecToolTimer?: number;
  homuraLastHadFeint?: boolean;
  homuraPostComboSpecialCd?: number;
  homuraBladeHeat?: number;
  homuraCoolTimer?: number;
  homuraLastCounterId?: string;
  hayatePerilCd?: number;
  hayateSmokePhase?: number;
  hayateSmokeBlindT?: number;
  hayateConsecTools?: number;
  hayateConsecToolTimer?: number;
  hayateLastHadFeint?: boolean;
  hayatePostComboSpecialCd?: number;
  hayateLastCounterId?: string;
  hayateThunderExchangePending?: boolean;
  hayatePhase3BoltReversed?: boolean;
  oboroPerilCd?: number;
  oboroSmokePhase?: number;
  oboroSmokeBlindT?: number;
  oboroConsecTools?: number;
  oboroConsecToolTimer?: number;
  oboroLastHadFeint?: boolean;
  oboroPostComboSpecialCd?: number;
  oboroLastCounterId?: string;
  oboroJustReappearedT?: number;
  oboroTorchesLit?: number;
  oboroVanishDisabled?: boolean;
  kagePerilCd?: number;
  kageSmokePhase?: number;
  kageSmokeBlindT?: number;
  kageFirecrackerPhase?: number;
  kageConsecTools?: number;
  kageConsecToolTimer?: number;
  kageLastHadFeint?: boolean;
  kagePostComboSpecialCd?: number;
  kageLastCounterId?: string;
  kageEdgeComboCount?: number;
  kageBarrierActive?: boolean;
  kageEclipseLightningPending?: boolean;
  kageMemoryUsedPhase?: number;
}

export type FoeMesh = T.Group & { u: FoeState };
