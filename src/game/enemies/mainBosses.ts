import * as T from 'three';
import type { WorldCtx } from '../world/world';
import type { EnemyType, MoveKey, Pose } from '../combat/combat';
import type { LootDef } from '../skills/economy';
import type { ResistProfile, StatusKind } from '../combat/statusEffects';

export const MAIN_BOSS_REQUIRED_SEALS = 3;

export interface MainBossTactics {
  rangedKind?: 'snipe' | 'cannon' | 'orb' | 'bolt' | 'tessen' | 'venom';
  rangedMinDist?: number;
  rangedMaxDist?: number;
  rangedCd?: [number, number];
  hasShield?: boolean;
  shieldOnlyPhase1?: boolean;
  slamWave?: boolean;
  terrorWave?: boolean;
  sidestepChance?: number;
  leapChance?: number;
  blinkCd?: [number, number];
  armorTag?: boolean;
  beastTag?: boolean;
  spiritTag?: boolean;
  nimbleTag?: boolean;
  malEligible?: boolean;
  phase2Msg: string;
  phase2Color: number;
  phase3Msg?: string;
  phase3Color?: number;
}

export interface MainBossDef {
  id: string;
  existingEnemy?: boolean;
  regionId: string;
  regionName: string;
  name: string;
  title: string;
  sealId: string;
  sealName: string;
  weaponLabel: string;
  weaponStyle:
    | 'wind_twin'
    | 'oni_kanabo'
    | 'iron_halberd'
    | 'moon_naginata'
    | 'tide_anchor'
    | 'mist_twin'
    | 'cinder_greatsword'
    | 'tengu_gale'
    | 'crypt_scythe'
    | 'shogun_eclipse';
  icon: string;
  x: number;
  homeY: number;
  z: number;
  arena: [number, number, number, number];
  grappleSpots: { id: string; label: string; x: number; y: number; z: number }[];
  xp: number;
  enemy: EnemyType;
  tactics: MainBossTactics;
  loot: LootDef;
  resist: ResistProfile;
  atkStatus: {
    normal?: { kind: StatusKind; amount: number };
    peril?: { kind: StatusKind; amount: number };
    phase2?: { kind: StatusKind; amount: number };
    phase3?: { kind: StatusKind; amount: number };
  };
  loreTitle: string;
  loreSubtitle: string;
  loreText: string;
  arenaCol: number;
  arenaAccent: number;
}

// Local combat MoveKey helpers tuned for Main Boss signatures
const mkB = (
  w: number,
  a: number,
  r: number,
  from: Pose,
  to: Pose,
  dm: number,
  po: number,
  heavy?: boolean
): MoveKey => ({ w, a, r, from, to, dm, po, heavy });
const mirB = (p: Pose): Pose => [-p[0], p[1], p[2], -p[3], p[4]];

const SL = mkB(0.24, 0.12, 0.32, [-0.5, 1.4, 0.1, -2.2, 0.2], [0.25, 1.2, 0.45, 1.4, -0.1], 16, 13);
const SR = mkB(0.22, 0.12, 0.32, [0.25, 1.4, 0.3, 2, 0.1], [-0.4, 1.2, 0.4, -1.5, -0.1], 16, 13);
const OH = mkB(0.32, 0.14, 0.48, [0, 2, 0, 0, 2.3], [0, 1, 0.55, 0, -0.35], 22, 20);
const HV = mkB(0.58, 0.16, 0.55, [-0.35, 2, -0.15, -0.3, 2.6], [0.1, 0.85, 0.6, 0.15, -0.55], 34, 30, true);
const TH = mkB(0.62, 0.16, 0.56, [-0.3, 1.2, -0.3, 0, 0], [-0.1, 1.2, 0.85, 0, 0], 24, 0);
const SW = mkB(0.78, 0.18, 0.56, [-0.52, 0.75, 0.1, -2.1, -0.1], [0.32, 0.65, 0.5, 1.6, -0.2], 28, 0, false);
const LT = mkB(1.02, 0.2, 0.66, [0.15, 2.05, -0.15, 0.6, 2.5], [-0.3, 0.95, 0.65, -1.7, -0.45], 40, 0, true);
const SLm: MoveKey = { ...SL, from: mirB(SL.from), to: mirB(SL.to), m: 1 };
const SRm: MoveKey = { ...SR, from: mirB(SR.from), to: mirB(SR.to), m: 1 };
const OHm: MoveKey = { ...OH, m: 1, from: mirB([-0.15, 1.9, 0, 0.1, 2.3]), to: mirB([-0.15, 1, 0.55, -0.08, -0.35]) };
const DUAL_X: MoveKey = {
  ...mkB(0.5, 0.18, 0.42, [-0.55, 1.45, 0.1, -2.1, 0.25], [0.3, 1.1, 0.55, 1.4, -0.15], 21, 0, true),
  m: 2,
  lunge: 5,
};

const mv = (k: MoveKey, w: number, dm: number, extra?: Partial<MoveKey>): MoveKey => ({ ...k, w, dm, ...extra });
const bSlam = (w: number, dm = 40, lunge = 5.5): MoveKey => mv(HV, w, dm, { peril: 1, lunge });
const bSweep = (w: number, dm = 28): MoveKey => mv(SW, w, dm, { peril: 2 });
const bThrust = (w: number, dm = 32, lunge = 8): MoveKey => mv(TH, w, dm, { peril: 3, lunge });
const bBolt = (w: number, dm = 42, lunge = 6.5): MoveKey => mv(LT, w, dm, { peril: 4, lunge });

export const MAIN_BOSSES: MainBossDef[] = [
  // ═══════════════════════════════════════════════════════════════════════
  // 1. AOKIBA HAMLET (قرية أوكيبا) — Takeshi
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mboss_aokiba',
    regionId: 'aokiba_hamlet',
    regionName: 'قرية أوكيبا',
    name: 'تاكيشي — سيّد رياح أوكيبا',
    title: 'تاكيشي (حارس الساكورا الساقط)',
    sealId: 'seal_aokiba',
    sealName: 'ختم رياح أوكيبا',
    weaponLabel: 'كاتانا الإيايدو + نصل ريح مزدوج',
    weaponStyle: 'wind_twin',
    icon: '嵐',
    x: 123,
    homeY: 0,
    z: 339,
    arena: [111, 135, 327, 351],
    grappleSpots: [
      { id: 'grap_mboss_aokiba_w', label: 'عارضة ساكورا أوكيبا الغربية', x: 112, y: 5.2, z: 339 },
      { id: 'grap_mboss_aokiba_e', label: 'عارضة ساكورا أوكيبا الشرقية', x: 134, y: 5.2, z: 339 },
    ],
    xp: 480,
    enemy: {
      n: 'تاكيشي — سيّد رياح أوكيبا',
      tip: 'سيّد إيايدو سريع: صدّ سحبته الأولى واقفز فوق مسح الرياح في المرحلة الثانية!',
      hp: 255,
      pm: 0.66,
      len: [0.22, 1.55],
      reach: 2.35,
      spd: 3.35,
      col: 0x3b1f2c,
      sc: 1.24,
      guard: 3,
      lives: 2,
      boss: 1,
      mainBoss: true,
      antiAir: true,
      regionId: 'aokiba_hamlet',
      weaponStyle: 'wind_twin',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [111, 135, 327, 351],
      moves: [
        [mv(SL, 0.48, 17, { lunge: 4.5 })],
        [mv(SL, 0.44, 16), mv(SR, 0.3, 17, { stepBack: 1.4 })],
        [bThrust(0.74, 27, 8.2)],
        [bSweep(0.68, 24)],
      ],
      moves2: [
        [mv(SL, 0.38, 17, { lunge: 4.8 }), mv(SRm, 0.24, 17), DUAL_X],
        [bThrust(0.62, 24, 7.2), bThrust(0.42, 26, 7.8)],
        [mv(SLm, 0.36, 17), mv(OH, 0.32, 19), bSweep(0.62, 26)],
      ],
    },
    tactics: {
      rangedKind: undefined,
      rangedMinDist: 5.8,
      rangedMaxDist: 19,
      rangedCd: [3.2, 4.8],
      sidestepChance: 0.32,
      leapChance: 0,
      slamWave: false,
      armorTag: false,
      nimbleTag: true,
      phase2Msg: 'تاكيشي — المرحلة ٢: عاصفة النصلين القرمزية!',
      phase2Color: 0xff6e96,
    },
    loot: {
      mem: 'ذكرى تاكيشي',
      memKind: 'boss',
      memNote: 'سيّد رياح أوكيبا الذي أقسم على حراسة بوابة الجنوب',
      uni: ['ريشة رياح أوكيبا', 'تخفّض تكلفة طاقة المراوغة بنسبة 15٪'],
      artUnlock: 'ashina_cross',
      bead: 1,
      rareMat: 'amber',
      matQty: 1,
      mat: 1,
      sen: 520,
      iron: 3,
      keyItem: 'seal_aokiba',
    },
    resist: { burn: 1.05, poison: 0.9, terror: 0.55, lightning: 1.1 },
    atkStatus: { peril: { kind: 'burn', amount: 28 }, phase2: { kind: 'burn', amount: 34 } },
    loreTitle: 'تاكيشي — سيّد رياح أوكيبا',
    loreSubtitle: 'زعيم قرية أوكيبا · حارس البوابة الجنوبية',
    loreText:
      'كان تاكيشي مدرب الإيايدو الأول في قرية أوكيبا قبل أن يسقط في شباك لعنة الشوغون، محوّلاً ساحة الساكورا الشرقية إلى مصيدة لرياح النصلين.',
    arenaCol: 0x6e2438,
    arenaAccent: 0xff85a8,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 2. MIZUNARI WILDS (براري ميزوناري) — Goro ('oni', existing boss upgraded)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'oni',
    existingEnemy: true,
    regionId: 'mizunari_wilds',
    regionName: 'براري ميزوناري',
    name: 'العملاق غورو',
    title: 'غورو (عملاق غابة السرو الملعونة)',
    sealId: 'seal_mizunari',
    sealName: 'ختم سرو ميزوناري',
    weaponLabel: 'هراوة كانابو حجرية مسنّنة',
    weaponStyle: 'oni_kanabo',
    icon: '鬼',
    x: -84,
    homeY: 0,
    z: 84,
    arena: [-98, -70, 72, 96],
    grappleSpots: [
      { id: 'grap_mboss_mizunari_e', label: 'جذع السرو العالي الشرقي', x: -71, y: 5.0, z: 78 },
      { id: 'grap_mboss_mizunari_s', label: 'وتد الحجارة الجنوبي', x: -84, y: 4.8, z: 73 },
    ],
    xp: 520,
    enemy: {
      n: 'العملاق غورو',
      tip: 'بطيء وثقيل: استدرج ضرباته واقفز فوق موجات الصدمة واضرب بالنار!',
      hp: 290,
      pm: 0.6,
      len: [0.7, 2.15],
      reach: 2.9,
      spd: 2.45,
      col: 0x33402a,
      sc: 1.58,
      guard: 4,
      lives: 2,
      boss: 1,
      mainBoss: true,
      regionId: 'mizunari_wilds',
      weaponStyle: 'oni_kanabo',
      puppeteerEligible: false,
      weapon: 'oni',
      arena: [-98, -70, 72, 96],
      moves: [
        [mv(HV, 0.84, 34, { lunge: 3.0 }), mv(SW, 0.46, 28)],
        [bSlam(0.96, 40, 3.6)],
        [bSweep(0.82, 28)],
      ],
      moves2: [
        [mv(SW, 0.46, 24, { oneHand: true, lunge: 3.6 }), mv(SW, 0.28, 24, { oneHand: true }), mv(HV, 0.66, 38, { heavy: true, feintPause: 0.2 })],
        [bSweep(0.7, 30), mv(HV, 0.74, 38, { heavy: true })],
        [bThrust(0.76, 36, 8.2), bSlam(0.82, 42, 4.4)],
      ],
    },
    tactics: {
      slamWave: false,
      leapChance: 0,
      beastTag: true,
      phase2Msg: 'العملاق غورو — المرحلة ٢: غضب العملاق الملعون!',
      phase2Color: 0xff6228,
    },
    loot: {
      mem: 'ذكرى غورو',
      memKind: 'boss',
      memNote: 'الحطّاب العملاق الذي التهمت لعنة كاغيتسورو عقله في براري ميزوناري',
      uni: ['عزم الأوني', 'ثبات التوازن +18٪'],
      bead: 1,
      mat: 1,
      rareMat: 'amber',
      matQty: 1,
      sen: 500,
      iron: 3,
      keyItem: 'seal_mizunari',
    },
    resist: { burn: 1.65, poison: 1.3, terror: 0.65, lightning: 0.65 },
    atkStatus: { normal: { kind: 'poison', amount: 26 }, peril: { kind: 'burn', amount: 42 } },
    loreTitle: 'العملاق غورو — براري ميزوناري',
    loreSubtitle: 'زعيم براري ميزوناري · حامي الدائرة الحجرية',
    loreText:
      'كان غورو حطّاباً طيّباً يخدم الغابة قبل أن تسري دماء الشياطين في عروقه. في قتاله، ترتجّ الأرض تحت هراوته ويفقد صبره تماماً في مرحلته الثانية.',
    arenaCol: 0x3b482e,
    arenaAccent: 0x7be04a,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 3. TETSUMORI CITADEL (حصن تيتسوموري) — Warlord Kurogane
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mboss_tetsumori',
    regionId: 'tetsumori_citadel',
    regionName: 'حصن تيتسوموري',
    name: 'أمير الحرب كوروغانيه',
    title: 'كوروغانيه (حصن الحديد الملتهب)',
    sealId: 'seal_tetsumori',
    sealName: 'ختم حديد تيتسوموري',
    weaponLabel: 'درع الحصن + مطرد ثم أوداتشي ملتهب',
    weaponStyle: 'iron_halberd',
    icon: '鉄',
    x: 474,
    homeY: 3.2,
    z: 162,
    arena: [462, 488, 151, 173],
    grappleSpots: [
      { id: 'grap_mboss_tetsumori_w', label: 'متراس ثكنة الحصن الغربي', x: 463, y: 7.4, z: 153 },
      { id: 'grap_mboss_tetsumori_e', label: 'مشنقة القلعة الشرقية', x: 486, y: 7.4, z: 171 },
    ],
    xp: 660,
    enemy: {
      n: 'أمير الحرب كوروغانيه',
      tip: 'المرحلة ١ بالدرع والمطرد (حطّمه بالفأس أو ميكيري)، المرحلة ٢ بالأوداتشي الملتهب، والمرحلة ٣ بالفولاذ والمسدس!',
      hp: 310,
      pm: 0.56,
      len: [0.55, 2.3],
      reach: 2.7,
      spd: 2.65,
      col: 0x383e48,
      sc: 1.36,
      guard: 2,
      lives: 2,
      boss: 1,
      mainBoss: true,
      phase3HpPct: 0.45,
      regionId: 'tetsumori_citadel',
      weaponStyle: 'iron_halberd',
      puppeteerEligible: false,
      weapon: 'spear',
      arena: [462, 488, 151, 173],
      moves: [
        [mv(SL, 0.56, 22, { lunge: 2.2 }), mv(OH, 0.54, 26)],
        [bThrust(0.74, 30, 6.8)],
        [mv(SL, 0.46, 22), mv(HV, 0.62, 34, { stepBack: 0.75 })],
      ],
      moves2: [
        [mv(SL, 0.46, 24, { lunge: 3.6 }), mv(SR, 0.32, 24), mv(OH, 0.48, 32, { heavy: true })],
        [bThrust(0.68, 34, 7.8), mv(HV, 0.54, 34, { heavy: true })],
        [mv(HV, 0.68, 36, { heavy: true }), mv(SL, 0.44, 28)],
      ],
      moves3: [
        [mv(SL, 0.4, 26, { lunge: 3.4 }), mv(TH, 0.4, 20, { pistolShot: true, pistolDmg: 20 }), mv(OH, 0.46, 32, { heavy: true })],
        [mv(HV, 0.58, 36, { heavy: true }), mv(TH, 0.4, 19, { pistolShot: true, pistolDmg: 19 }), mv(SL, 0.46, 34, { heavy: true, lunge: 5.6 })],
        [mv(SL, 0.42, 28, { lunge: 5.8 }), mv(TH, 0.38, 19, { pistolShot: true, pistolDmg: 19 }), mv(HV, 0.56, 38, { heavy: true })],
      ],
    },
    tactics: {
      hasShield: true,
      shieldOnlyPhase1: true,
      rangedKind: undefined,
      rangedCd: undefined,
      slamWave: false,
      leapChance: 0,
      armorTag: true,
      phase2Msg: 'كوروغانيه — المرحلة ٢: حطّم الدرع واستلّ الأوداتشي الملتهب!',
      phase2Color: 0xff6e24,
      phase3Msg: 'كوروغانيه — المرحلة ٣: الفولاذ والبارود — الأوداتشي والمسدس!',
      phase3Color: 0xff3018,
    },
    loot: {
      mem: 'ذكرى كوروغانيه',
      memKind: 'boss',
      memNote: 'القائد الأعلى لحصن تيتسوموري الحديدي',
      uni: ['صفيحة كوروغانيه', 'تقليل ضرر التوازن عند الصدّ بنسبة 18٪'],
      bead: 1,
      rareMat: 'amber',
      matQty: 1,
      mat: 2,
      sen: 740,
      iron: 4,
      keyItem: 'seal_tetsumori',
    },
    resist: { burn: 0.6, poison: 0.9, terror: 0.5, lightning: 1.4 },
    atkStatus: { peril: { kind: 'burn', amount: 36 }, phase2: { kind: 'burn', amount: 38 }, phase3: { kind: 'burn', amount: 50 } },
    loreTitle: 'أمير الحرب كوروغانيه — حصن تيتسوموري',
    loreSubtitle: 'زعيم حصن تيتسوموري · سيّد الحامية المدرعة',
    loreText:
      'قاد كوروغانيه جيش تيتسوموري طوال عشرين عاماً دون أن يخسر حصناً. يبدأ القتال بدرعه الحديدي المصفّح ثم يلقيه جانباً في المرحلة الثانية ليطلق العنان لنصلٍ ملتهب وطلقات المسدس في المرحلة الثالثة.',
    arenaCol: 0x454d58,
    arenaAccent: 0xff7030,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 4. KASUMI SHRINE (معبد كاسومي) — High Priest Suigetsu
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mboss_kasumi',
    regionId: 'kasumi_shrine',
    regionName: 'معبد كاسومي',
    name: 'الكاهن الأعظم سويغيتسو',
    title: 'سويغيتسو (صدى الجرس الشاحب)',
    sealId: 'seal_kasumi',
    sealName: 'ختم جرس كاسومي',
    weaponLabel: 'ناغيناتا القمر الشاحب وطلاسم الرعد',
    weaponStyle: 'moon_naginata',
    icon: '鐘',
    x: 348,
    homeY: 5.5,
    z: -246,
    arena: [333, 364, -257, -235],
    grappleSpots: [
      { id: 'grap_mboss_kasumi_w', label: 'عارضة الجرس الشاحب الغربية', x: 335, y: 9.8, z: -237 },
      { id: 'grap_mboss_kasumi_e', label: 'سارية المذبح العالي الشرقية', x: 362, y: 9.8, z: -254 },
    ],
    xp: 740,
    enemy: {
      n: 'الكاهن الأعظم سويغيتسو',
      tip: '3 مراحل: ناغيناتا القمر، ثم موجات الرعب والكرات الطافية، ثم برق السماء (اقفز لردّه)!',
      hp: 255,
      pm: 0.58,
      len: [0.6, 2.45],
      reach: 2.8,
      spd: 3.1,
      col: 0x2e2348,
      sc: 1.26,
      guard: 3,
      lives: 3,
      boss: 1,
      mainBoss: true,
      antiAir: true,
      regionId: 'kasumi_shrine',
      weaponStyle: 'moon_naginata',
      puppeteerEligible: false,
      weapon: 'spear',
      arena: [333, 364, -257, -235],
      moves: [
        [mv(SL, 0.5, 20, { lunge: 4 }), mv(TH, 0.42, 22)],
        [bSweep(0.74, 26), mv(OH, 0.4, 24)],
        [bThrust(0.76, 30, 8.5)],
      ],
      moves2: [
        [mv(SL, 0.44, 22, { lunge: 4.5 }), bSweep(0.66, 28), bThrust(0.68, 32, 9)],
        [bSlam(0.78, 36, 5.5), mv(SR, 0.34, 22)],
        [bThrust(0.7, 32, 9.5)],
      ],
      moves3: [
        [bBolt(0.92, 42, 7.0), mv(SL, 0.38, 22)],
        [mv(TH, 0.42, 24), bBolt(0.86, 44, 7.5)],
        [bSweep(0.64, 30), bThrust(0.68, 34, 9.5)],
      ],
    },
    tactics: {
      rangedKind: 'orb',
      rangedMinDist: 5.5,
      rangedMaxDist: 20,
      rangedCd: [3.4, 5.0],
      terrorWave: true,
      sidestepChance: 0.35,
      blinkCd: [5.5, 8.0],
      spiritTag: true,
      malEligible: true,
      phase2Msg: 'سويغيتسو — المرحلة ٢: صدى الأرواح الملعونة ورعب الجرس!',
      phase2Color: 0xb45aff,
      phase3Msg: 'سويغيتسو — المرحلة ٣: رعد السماء المقدس ينقضّ على المعبد!',
      phase3Color: 0x62e8ff,
    },
    loot: {
      mem: 'ذكرى سويغيتسو',
      memKind: 'boss',
      memNote: 'كبير كهنة معبد كاسومي الذي استدعى الصواعق لحفظ التوازن الزائف',
      uni: ['جرس كاسومي الشاحب', 'يرفع ضرر الصدّ المثالي على توازن الأعداء +15٪'],
      bead: 1,
      rareMat: 'amber',
      matQty: 1,
      mat: 1,
      sen: 780,
      iron: 3,
      keyItem: 'seal_kasumi',
    },
    resist: { burn: 0.85, poison: 0.5, terror: 0.15, lightning: 0.35 },
    atkStatus: {
      peril: { kind: 'terror', amount: 38 },
      phase2: { kind: 'terror', amount: 42 },
      phase3: { kind: 'lightning', amount: 75 },
    },
    loreTitle: 'الكاهن الأعظم سويغيتسو — معبد كاسومي',
    loreSubtitle: 'زعيم معبد كاسومي · حافظ الرعد والأصداء',
    loreText:
      'كان سويغيتسو يرأس طقوس تنقية الضباب أعلى معبد كاسومي، لكن جرس الرعب أفسد ألحانه حتى صار يدمج بين الرمح والبرق والرعب في ثلاث مراحل مهيبة.',
    arenaCol: 0x3b2c5c,
    arenaAccent: 0x9c68ff,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 5. NAMIKAGE SHORE (ساحل ناميكاغي) — Tidal Admiral Kaien
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mboss_namikage',
    regionId: 'namikage_shore',
    regionName: 'ساحل ناميكاغي',
    name: 'أميرال المدّ كايين',
    title: 'كايين (سيّد الشعاب المغمورة)',
    sealId: 'seal_namikage',
    sealName: 'ختم أمواج ناميكاغي',
    weaponLabel: 'مرساة المدّ الحديدية ومدفع الأسطول',
    weaponStyle: 'tide_anchor',
    icon: '錨',
    x: -546,
    homeY: 0.8,
    z: 216,
    arena: [-558, -534, 204, 228],
    grappleSpots: [
      { id: 'grap_mboss_namikage_sw', label: 'صاري الحطام الجنوبي الغربي', x: -556, y: 4.8, z: 206 },
      { id: 'grap_mboss_namikage_ne', label: 'صاري الرصيف الشمالي الشرقي', x: -536, y: 4.8, z: 226 },
    ],
    xp: 640,
    enemy: {
      n: 'أميرال المدّ كايين',
      tip: 'مواجهته فوق مذبح البحر: تجنّب قذائف المدفع واقفز فوق صدمات المرساة الثقيلة!',
      hp: 295,
      pm: 0.62,
      len: [0.55, 2.25],
      reach: 2.75,
      spd: 2.8,
      col: 0x183c48,
      sc: 1.32,
      guard: 3,
      lives: 2,
      boss: 1,
      mainBoss: true,
      regionId: 'namikage_shore',
      weaponStyle: 'tide_anchor',
      puppeteerEligible: false,
      weapon: 'oni',
      arena: [-558, -534, 204, 228],
      moves: [
        [mv(SL, 0.56, 22, { lunge: 4 }), mv(HV, 0.62, 32)],
        [bSweep(0.76, 28)],
        [bThrust(0.8, 32, 8.5)],
      ],
      moves2: [
        [mv(SL, 0.44, 24, { lunge: 5 }), bSlam(0.74, 42, 6.5)],
        [bSweep(0.66, 30), bThrust(0.7, 34, 9.5)],
        [mv(OH, 0.48, 28), mv(SL, 0.34, 22), bSlam(0.76, 44, 6)],
      ],
    },
    tactics: {
      rangedKind: 'cannon',
      rangedMinDist: 5.0,
      rangedMaxDist: 23,
      rangedCd: [3.4, 5.2],
      slamWave: true,
      leapChance: 0.25,
      armorTag: true,
      phase2Msg: 'الأميرال كايين — المرحلة ٢: هيجان المدّ والسموم الساحلية!',
      phase2Color: 0x42e0c4,
    },
    loot: {
      mem: 'ذكرى كايين',
      memKind: 'boss',
      memNote: 'قبطان أسطول ناميكاغي الذي لم يبرح رصيفه المحصن في عرض البحر',
      uni: ['بوصلة المدّ العميق', 'مقاومة التسمم +20٪ وسرعة مراوغة أعلى'],
      bead: 1,
      rareMat: 'amber',
      matQty: 1,
      mat: 1,
      sen: 700,
      iron: 3,
      keyItem: 'seal_namikage',
    },
    resist: { burn: 0.65, poison: 0.45, terror: 0.75, lightning: 1.55 },
    atkStatus: { normal: { kind: 'poison', amount: 22 }, phase2: { kind: 'poison', amount: 38 } },
    loreTitle: 'أميرال المدّ كايين — ساحل ناميكاغي',
    loreSubtitle: 'زعيم ساحل ناميكاغي · سيّد المنصة البحرية',
    loreText:
      'أحاط كايين مذبح البحر بألغام وحطام السفن لصدّ أي غازٍ قادم من البر. تضرب مرساته الصخر فتبعث موجات مدمرة وتنشر سمّ الشعاب المرجانية.',
    arenaCol: 0x1e4c5a,
    arenaAccent: 0x4ce2f0,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 6. TAKEHARA BASIN (وادي تاكيهارا) — Lady Shinobu of Emerald Mist
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mboss_takehara',
    regionId: 'takehara_basin',
    regionName: 'وادي تاكيهارا',
    name: 'سيدة الضباب شينوبو',
    title: 'شينوبو (خنجر الخيزران السام)',
    sealId: 'seal_takehara',
    sealName: 'ختم خيزران تاكيهارا',
    weaponLabel: 'نصلان متقاطعان + قوارير سمّ الضباب',
    weaponStyle: 'mist_twin',
    icon: '霧',
    x: -252,
    homeY: 0,
    z: 84,
    arena: [-265, -239, 73, 96],
    grappleSpots: [
      { id: 'grap_mboss_takehara_sw', label: 'قمة خيزران الحلبة الجنوبية', x: -263, y: 4.9, z: 74 },
      { id: 'grap_mboss_takehara_ne', label: 'قمة خيزران الحلبة الشمالية', x: -241, y: 4.9, z: 94 },
    ],
    xp: 620,
    enemy: {
      n: 'سيدة الضباب شينوبو',
      tip: 'تختفي في الضباب وتنشر قوارير السم: حافظ على إيقاع الصدّ السريع ولا تمنحها مسافة!',
      hp: 245,
      pm: 0.72,
      len: [0.18, 1.32],
      reach: 2.0,
      spd: 4.15,
      col: 0x1b3e2b,
      sc: 1.16,
      guard: 5,
      lives: 2,
      boss: 1,
      mainBoss: true,
      antiAir: true,
      phase3HpPct: 0.45,
      regionId: 'takehara_basin',
      weaponStyle: 'mist_twin',
      puppeteerEligible: false,
      weapon: 'dual',
      arena: [-265, -239, 73, 96],
      moves: [
        [mv(SL, 0.42, 14, { lunge: 3.5 }), mv(SLm, 0.24, 14), mv(SR, 0.24, 14)],
        [mv(SLm, 0.4, 15), DUAL_X],
        [bSweep(0.68, 24)],
      ],
      moves2: [
        [mv(SL, 0.34, 15, { lunge: 4 }), mv(SLm, 0.2, 15), mv(SR, 0.2, 15), mv(OHm, 0.32, 20)],
        [bThrust(0.66, 28, 9), DUAL_X],
        [bSweep(0.6, 26), mv(SLm, 0.24, 15)],
      ],
      moves3: [
        [mv(SL, 0.28, 16, { lunge: 5 }), mv(SLm, 0.18, 16), mv(SR, 0.18, 16), mv(SRm, 0.18, 16), DUAL_X],
        [bSweep(0.56, 28), bThrust(0.58, 30, 10)],
        [DUAL_X, mv(OHm, 0.3, 22)],
      ],
    },
    tactics: {
      rangedKind: 'venom',
      rangedMinDist: 4.5,
      rangedMaxDist: 17,
      rangedCd: [3.6, 5.2],
      sidestepChance: 0.56,
      blinkCd: [4.8, 7.0],
      nimbleTag: true,
      phase2Msg: 'شينوبو — المرحلة ٢: وميض السموم وسط غابة الخيزران!',
      phase2Color: 0x62e050,
      phase3Msg: 'شينوبو — المرحلة ٣: رقصة الألف ظلّ السامّة!',
      phase3Color: 0x3cff80,
    },
    loot: {
      mem: 'ذكرى شينوبو',
      memKind: 'boss',
      memNote: 'قاتلة الظلال التي حوّلت وادي تاكيهارا إلى متاهة ضباب وسموم',
      uni: ['قناع ضباب الخيزران', 'مقاومة التسمم +30٪ وتقليل صوت التسلّل'],
      bead: 1,
      rareMat: 'amber',
      matQty: 1,
      mat: 1,
      sen: 680,
      iron: 3,
      keyItem: 'seal_takehara',
    },
    resist: { burn: 1.3, poison: 0.12, terror: 1.0, lightning: 1.15 },
    atkStatus: { normal: { kind: 'poison', amount: 26 }, phase2: { kind: 'poison', amount: 36 }, phase3: { kind: 'poison', amount: 46 } },
    loreTitle: 'سيدة الضباب شينوبو — وادي تاكيهارا',
    loreSubtitle: 'زعيمة وادي تاكيهارا · شبح الخيزران الأخضر',
    loreText:
      'تتحرك شينوبو بين سيقان الخيزران كالهواء، تختفي في خطوات خاطفة وترمي قوارير السم قبل أن تضرب بنصليها المتقاطعين في سلسلة هجومية خاطفة.',
    arenaCol: 0x264e32,
    arenaAccent: 0x6ae858,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 7. KAGARIBI DISTRICT (حي كاغاريبي المحترق) — Homura, Forge Master
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mboss_kagaribi',
    regionId: 'kagaribi_district',
    regionName: 'حي كاغاريبي المحترق',
    name: 'صانع الجحيم هومورا',
    title: 'هومورا (حدّاد الجمر الأبدي)',
    sealId: 'seal_kagaribi',
    sealName: 'ختم جمر كاغاريبي',
    weaponLabel: 'سيف الحداد العظيم المشتعل',
    weaponStyle: 'cinder_greatsword',
    icon: '焔',
    x: 45,
    homeY: 0,
    z: -102,
    arena: [31, 59, -116, -88],
    grappleSpots: [
      { id: 'grap_mboss_kagaribi_sw', label: 'رافعة الحداد المحترقة', x: 33, y: 5.0, z: -114 },
      { id: 'grap_mboss_kagaribi_ne', label: 'عارضة الفرن المتفحمة', x: 57, y: 5.0, z: -90 },
    ],
    xp: 780,
    enemy: {
      n: 'صانع الجحيم هومورا',
      tip: 'نصل هائل يسبب الاحتراق: اقفز فوق موجات الجمر واستخدم مسحوق الإخماد أو المظلة النارية!',
      hp: 320,
      pm: 0.56,
      len: [0.4, 2.25],
      reach: 2.75,
      spd: 2.85,
      col: 0x4e1a12,
      sc: 1.38,
      guard: 2,
      lives: 2,
      boss: 1,
      mainBoss: true,
      phase3HpPct: 0.42,
      regionId: 'kagaribi_district',
      weaponStyle: 'cinder_greatsword',
      puppeteerEligible: false,
      weapon: 'oni',
      arena: [31, 59, -116, -88],
      moves: [
        [mv(SL, 0.55, 24, { lunge: 4.5 }), mv(HV, 0.58, 34)],
        [bSlam(0.86, 44, 6.0)],
        [bSweep(0.76, 30)],
      ],
      moves2: [
        [mv(SL, 0.44, 26, { lunge: 5 }), mv(SR, 0.34, 26), bSlam(0.72, 46, 7)],
        [bThrust(0.72, 36, 9.5), mv(HV, 0.54, 38)],
        [bSweep(0.66, 32), bSlam(0.74, 46, 6.5)],
      ],
      moves3: [
        [mv(SL, 0.38, 28, { lunge: 5.5 }), bSlam(0.66, 50, 7.5), bSweep(0.6, 34)],
        [mv(OH, 0.42, 30), bSlam(0.68, 50, 7.5)],
        [bThrust(0.64, 38, 10), mv(HV, 0.48, 40)],
      ],
    },
    tactics: {
      rangedKind: 'cannon',
      rangedMinDist: 5.0,
      rangedMaxDist: 21,
      rangedCd: [3.4, 4.9],
      slamWave: true,
      leapChance: 0.34,
      armorTag: true,
      phase2Msg: 'هومورا — المرحلة ٢: اشتعال الكور الأسود!',
      phase2Color: 0xff6218,
      phase3Msg: 'هومورا — المرحلة ٣: ثوران الجمر الأخير!',
      phase3Color: 0xff2810,
    },
    loot: {
      mem: 'ذكرى هومورا',
      memKind: 'boss',
      memNote: 'الحدّاد المنبوذ الذي أضرم النار في أحياء كاغاريبي صانعاً سيوف اللعنة',
      uni: ['جمر الحدّاد الأبدي', 'مقاومة الاحتراق +25٪ وتعزيز ضرر أنبوب اللهب +15٪'],
      bead: 1,
      rareMat: 'amber',
      matQty: 2,
      mat: 2,
      sen: 840,
      iron: 4,
      keyItem: 'seal_kagaribi',
    },
    resist: { burn: 0.15, poison: 1.0, terror: 0.7, lightning: 1.25 },
    atkStatus: { normal: { kind: 'burn', amount: 30 }, phase2: { kind: 'burn', amount: 44 }, phase3: { kind: 'burn', amount: 58 } },
    loreTitle: 'صانع الجحيم هومورا — حي كاغاريبي',
    loreSubtitle: 'زعيم حي كاغاريبي · سيد السيف المتفحّم',
    loreText:
      'كان هومورا أبرع حدّاد في المملكة قبل أن يحرق ورشته بيده صاهراً الفولاذ بالنار الملعونة. سيفه الضخم يلهب الأرض مع كل قفزة ساقطة.',
    arenaCol: 0x482218,
    arenaAccent: 0xff6620,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 8. YUKITSUME PEAKS (قمم يوكيتسومي) — Hayate, Storm Tengu
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mboss_yukitsume',
    regionId: 'yukitsume_peaks',
    regionName: 'قمم يوكيتسومي',
    name: 'تنغو العاصفة هاياتي',
    title: 'هاياتي (سيد قمم الصقيع والرعد)',
    sealId: 'seal_yukitsume',
    sealName: 'ختم عاصفة يوكيتسومي',
    weaponLabel: 'أوداتشي التنغو + مراوح العاصفة والصعق',
    weaponStyle: 'tengu_gale',
    icon: '嵐',
    x: 465,
    homeY: 7.0,
    z: -330,
    arena: [451, 480, -343, -317],
    grappleSpots: [
      { id: 'grap_mboss_yukitsume_sw', label: 'قمة التوريي الجليدي الغربي', x: 453, y: 11.4, z: -341 },
      { id: 'grap_mboss_yukitsume_ne', label: 'وتد الهاوية المتجمدة الشرقي', x: 478, y: 11.4, z: -319 },
    ],
    xp: 860,
    enemy: {
      n: 'تنغو العاصفة هاياتي',
      tip: '3 مراحل قاسية فوق القمة الثلجية: استعد لردّ البرق الجوي والقفز فوق ضرباته العنيفة!',
      hp: 270,
      pm: 0.56,
      len: [0.4, 2.15],
      reach: 2.65,
      spd: 3.45,
      col: 0x2d4356,
      sc: 1.32,
      guard: 2,
      lives: 3,
      boss: 1,
      mainBoss: true,
      antiAir: true,
      regionId: 'yukitsume_peaks',
      weaponStyle: 'tengu_gale',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [451, 480, -343, -317],
      moves: [
        [mv(SL, 0.46, 22, { lunge: 5 }), mv(OH, 0.42, 26)],
        [bThrust(0.74, 32, 9.5)],
        [bSweep(0.68, 28)],
      ],
      moves2: [
        [mv(SL, 0.4, 24, { lunge: 5.5 }), bBolt(0.88, 42, 7), mv(SR, 0.3, 24)],
        [bSlam(0.76, 42, 7.0), bSweep(0.64, 30)],
        [bThrust(0.68, 34, 10), mv(HV, 0.5, 34)],
      ],
      moves3: [
        [bBolt(0.82, 46, 7.5), mv(OH, 0.36, 28), bSlam(0.7, 46, 7)],
        [mv(SL, 0.34, 24, { lunge: 6 }), mv(SR, 0.24, 24), bThrust(0.64, 36, 10.5)],
        [bSweep(0.58, 32), bBolt(0.8, 46, 7.5)],
      ],
    },
    tactics: {
      rangedKind: 'bolt',
      rangedMinDist: 5.5,
      rangedMaxDist: 23,
      rangedCd: [3.4, 5.0],
      slamWave: true,
      leapChance: 0.36,
      sidestepChance: 0.35,
      malEligible: true,
      phase2Msg: 'هاياتي — المرحلة ٢: رعد العاصفة الثلجية!',
      phase2Color: 0x62e8ff,
      phase3Msg: 'هاياتي — المرحلة ٣: هيجان تنغو السماوات السبعة!',
      phase3Color: 0xa4f4ff,
    },
    loot: {
      mem: 'ذكرى هاياتي',
      memKind: 'boss',
      memNote: 'سيد قمم يوكيتسومي وحارس العبور نحو السحاب',
      uni: ['جناح تنغو الرياح', 'ضرر الهجمات الجوية والقفزية +15٪'],
      artUnlock: 'dragon_flash',
      bead: 1,
      rareMat: 'amber',
      matQty: 2,
      mat: 2,
      sen: 900,
      iron: 4,
      keyItem: 'seal_yukitsume',
    },
    resist: { burn: 1.25, poison: 0.8, terror: 0.5, lightning: 0.25 },
    atkStatus: { peril: { kind: 'lightning', amount: 85 }, phase2: { kind: 'lightning', amount: 55 }, phase3: { kind: 'lightning', amount: 85 } },
    loreTitle: 'تنغو العاصفة هاياتي — قمم يوكيتسومي',
    loreSubtitle: 'زعيم قمم يوكيتسومي · سيد السماوات المتجمدة',
    loreText:
      'يعيش هاياتي وحيداً فوق القمة الجنوبية الشرقية ليوكيتسومي. يختبر كل من يتجرأ على دخول العاصمة الإمبراطورية بعواصف الصعق والقفزات الساحقة.',
    arenaCol: 0x455c70,
    arenaAccent: 0x74e6ff,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 9. KOKUEN DEPTHS (أعماق كوكوين) — Oboro, Undying Crypt Sentinel
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mboss_kokuen',
    regionId: 'kokuen_depths',
    regionName: 'أعماق كوكوين',
    name: 'حارس الموت أوبورو',
    title: 'أوبورو (شبح العرش المدفون)',
    sealId: 'seal_kokuen',
    sealName: 'ختم ظلال كوكوين',
    weaponLabel: 'منجل المقابر الملكي وكرات الأرواح',
    weaponStyle: 'crypt_scythe',
    icon: '亡',
    x: -42,
    homeY: -3.0,
    z: -444,
    arena: [-55, -27, -459, -429],
    grappleSpots: [
      { id: 'grap_mboss_kokuen_sw', label: 'سلسلة السرداب الغربية', x: -53, y: 1.8, z: -456 },
      { id: 'grap_mboss_kokuen_ne', label: 'سلسلة السرداب الشرقية', x: -28, y: 1.8, z: -431 },
    ],
    xp: 940,
    enemy: {
      n: 'حارس الموت أوبورو',
      tip: '3 مراحل طيفية تحت الأرض: جهّز مُسكّن الرعب والومضة البنفسجية والمظلة الليلكية!',
      hp: 280,
      pm: 0.54,
      len: [0.45, 2.25],
      reach: 2.65,
      spd: 3.15,
      col: 0x241634,
      sc: 1.34,
      guard: 2,
      lives: 3,
      boss: 1,
      mainBoss: true,
      antiAir: true,
      regionId: 'kokuen_depths',
      weaponStyle: 'crypt_scythe',
      puppeteerEligible: false,
      weapon: 'dual',
      arena: [-55, -27, -459, -429],
      moves: [
        [mv(SL, 0.48, 22, { lunge: 4.5 }), mv(SRm, 0.3, 22)],
        [bSweep(0.7, 28), mv(OH, 0.42, 26)],
        [bThrust(0.74, 32, 9)],
      ],
      moves2: [
        [mv(SL, 0.42, 24, { lunge: 5 }), bSweep(0.64, 30), DUAL_X],
        [bSlam(0.74, 40, 6.5), mv(OHm, 0.34, 24)],
        [bThrust(0.68, 34, 9.5)],
      ],
      moves3: [
        [mv(SLm, 0.36, 24, { lunge: 5.5 }), DUAL_X, bSlam(0.7, 44, 7)],
        [bBolt(0.84, 44, 7), bSweep(0.62, 32)],
        [bThrust(0.64, 36, 10), mv(SR, 0.28, 24), DUAL_X],
      ],
    },
    tactics: {
      rangedKind: 'orb',
      rangedMinDist: 4.8,
      rangedMaxDist: 22,
      rangedCd: [3.2, 4.6],
      terrorWave: true,
      blinkCd: [4.6, 6.8],
      sidestepChance: 0.4,
      spiritTag: true,
      malEligible: true,
      phase2Msg: 'أوبورو — المرحلة ٢: يقظة أرواح القبور والرعب!',
      phase2Color: 0xb858ff,
      phase3Msg: 'أوبورو — المرحلة ٣: نصل الظلام الأبدي!',
      phase3Color: 0xe080ff,
    },
    loot: {
      mem: 'ذكرى أوبورو',
      memKind: 'boss',
      memNote: 'الحارس الخالد الذي صان مدافن الشوغونية القديمة في كوكوين',
      uni: ['تاج أوبورو الأثيري', 'مقاومة الرعب +25٪ واسترداد +8٪ صحة عند الضربة القاضية'],
      bead: 1,
      rareMat: 'amber',
      matQty: 2,
      mat: 2,
      sen: 960,
      iron: 4,
      keyItem: 'seal_kokuen',
    },
    resist: { burn: 0.5, poison: 0.2, terror: 0.0, lightning: 0.7 },
    atkStatus: {
      normal: { kind: 'terror', amount: 24 },
      peril: { kind: 'terror', amount: 48 },
      phase2: { kind: 'terror', amount: 44 },
      phase3: { kind: 'lightning', amount: 75 },
    },
    loreTitle: 'حارس الموت أوبورو — أعماق كوكوين',
    loreSubtitle: 'زعيم أعماق كوكوين · حارس الموت والقبور',
    loreText:
      'روحٌ أقدم من القصر الإمبراطوري نفسه. يختفي أوبورو بين أعمدة القبو المظلم، مطلقاً صرخات الرعب وكرات الأرواح ليحمي سر سلالة تسوكيشيرو.',
    arenaCol: 0x2f2544,
    arenaAccent: 0xb86cff,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 10. TSUKISHIRO DOMINION (إمارة تسوكيشيرو الإمبراطورية) — Shogun Kage ('boss', Final Boss upgraded!)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'boss',
    existingEnemy: true,
    regionId: 'tsukishiro_dominion',
    regionName: 'إمارة تسوكيشيرو الإمبراطورية',
    name: 'الشوغون كاغي',
    title: 'الشوغون كاغي (سيّد الخسوف الإمبراطوري)',
    sealId: 'seal_tsukishiro',
    sealName: 'ختم التنين الإمبراطوري',
    weaponLabel: 'كاتانا الإيايدو → رمح الصاعقة → النصلان المزدوجان',
    weaponStyle: 'shogun_eclipse',
    icon: '将',
    x: 0,
    homeY: 3.6,
    z: -810,
    arena: [-24, 24, -828, -794],
    grappleSpots: [
      { id: 'grap_mboss_tsukishiro_w', label: 'فانوس الساحة الإمبراطورية الغربي', x: -18, y: 7.4, z: -800 },
      { id: 'grap_mboss_tsukishiro_e', label: 'فانوس القلعة الإمبراطورية الشرقي', x: 18, y: 7.4, z: -818 },
    ],
    xp: 1200,
    enemy: {
      n: 'الشوغون كاغي',
      tip: '3 مراحل: كاتانا الإيايدو، ثم رمح الصاعقة، ثم النصلان المزدوجان والبرق!',
      boss: 1,
      mainBoss: true,
      antiAir: true,
      regionId: 'tsukishiro_dominion',
      weaponStyle: 'shogun_eclipse',
      puppeteerEligible: false,
      arena: [-24, 24, -828, -794],
      hp: 265,
      pm: 0.54,
      len: [0.18, 1.48],
      reach: 2.45,
      spd: 3.15,
      col: 0x4a1010,
      sc: 1.32,
      guard: 2,
      lives: 3,
      weapon: 'sam',
      moves: [
        [mv(SL, 0.55, 22, { lunge: 3 }), mv(SR, 0.25, 22), mv(OH, 0.45, 28)],
        [mv(SL, 0.5, 22), bThrust(0.85, 32, 9)],
        [mv(SL, 0.85, 26), mv(SR, 0.2, 24), bSweep(0.6, 28)],
        [mv(OH, 0.65, 34), mv(SL, 0.25, 22)],
      ],
    },
    tactics: {
      rangedKind: 'bolt',
      rangedMinDist: 6.5,
      rangedMaxDist: 25,
      rangedCd: [4.2, 6.0],
      slamWave: true,
      sidestepChance: 0.36,
      leapChance: 0.25,
      armorTag: true,
      malEligible: true,
      phase2Msg: 'الشوغون كاغي — المرحلة ٢: رمح الصاعقة!',
      phase2Color: 0xffaa38,
      phase3Msg: 'الشوغون كاغي — المرحلة ٣: النصلان والبرق الأسود!',
      phase3Color: 0xff4238,
    },
    loot: {
      mem: 'ذكرى الشوغون',
      memKind: 'boss',
      memNote: 'الشوغون الذي غلّفه طموح الخلود حتى مزّق مملكة كاغيتسورو',
      uni: ['ختم التنين', 'الضرر الحرج والضربات القاضية +25٪'],
      mat: 2,
      rareMat: 'amber',
      matQty: 2,
      sen: 1200,
      iron: 5,
      keyItem: 'seal_tsukishiro',
    },
    resist: { burn: 0.7, poison: 0.65, terror: 0.35, lightning: 0.6 },
    atkStatus: { peril: { kind: 'burn', amount: 42 }, phase2: { kind: 'lightning', amount: 75 }, phase3: { kind: 'lightning', amount: 90 } },
    loreTitle: 'الشوغون كاغي — إمارة تسوكيشيرو',
    loreSubtitle: 'الزعيم الأخير · حاكم الخسوف الإمبراطوري',
    loreText:
      'في فناء القصر الإمبراطوري بتسوكيشيرو يقف الشوغون كاغي بأسلحته الثلاثة. لن يفتح حاجز القصر إلا لمن حاز ثلاثة من أختام زعماء الأقاليم في رحلته.',
    arenaCol: 0x5c1818,
    arenaAccent: 0xff4838,
  },
];

export const MAIN_BOSS_MAP: Record<string, MainBossDef> = Object.fromEntries(MAIN_BOSSES.map((b) => [b.id, b]));

export const REGIONAL_SEAL_KEYS = MAIN_BOSSES.filter((b) => b.id !== 'boss').map((b) => b.sealId);

export function countRegionalSeals(keys: string[]): number {
  let count = 0;
  for (const s of REGIONAL_SEAL_KEYS) {
    if (keys.includes(s)) count++;
  }
  return count;
}

export function isMainBoss(id: string): boolean {
  return !!MAIN_BOSS_MAP[id];
}

export function registerMainBosses(registry: Record<string, EnemyType>): void {
  for (const mb of MAIN_BOSSES) {
    registry[mb.id] = mb.enemy;
  }
}

export function buildMainBossModel(
  w: WorldCtx,
  S: T.Scene,
  def: MainBossDef,
  b: T.Group,
  g: T.Group
): {
  sw: T.Group;
  sw2: T.Group | null;
  kat: T.Group;
  yari: T.Group | null;
  shieldMesh: T.Group | null;
  haloMesh: T.Mesh | null;
} {
  const { M, box, cyl } = w;
  const col = def.enemy.col;
  const accent = def.arenaAccent;

  // Bespoke silhouette ornamentations on torso `b` & head depending on boss archetype
  const crestMat = M(accent, accent);
  const armorDark = M(0x161920);
  const goldTrim = M(0xd6a448, 0x3a2808);

  // Ornate kabuto/mask & shoulder sode plates for Main Boss authority
  box(b, 0.72, 0.08, 0.42, 0x20242c, 0, 1.56, 0.02); // heavy pauldrons base
  box(b, 0.24, 0.34, 0.34, col, -0.39, 1.44, 0);
  box(b, 0.24, 0.34, 0.34, col, 0.39, 1.44, 0);
  box(b, 0.46, 0.28, 0.46, 0x16181e, 0, 1.88, 0); // war helm dome

  // Crescent horns / mask crests per style
  if (def.weaponStyle === 'wind_twin' || def.weaponStyle === 'tengu_gale') {
    box(b, 0.06, 0.36, 0.08, accent, -0.18, 2.08, 0.16, accent).rotation.z = 0.42;
    box(b, 0.06, 0.36, 0.08, accent, 0.18, 2.08, 0.16, accent).rotation.z = -0.42;
    // Wind/Tengu winged back banners
    box(b, 0.08, 0.95, 0.42, col, -0.26, 1.45, -0.28).rotation.z = 0.22;
    box(b, 0.08, 0.95, 0.42, col, 0.26, 1.45, -0.28).rotation.z = -0.22;
  } else if (def.weaponStyle === 'iron_halberd' || def.weaponStyle === 'cinder_greatsword') {
    box(b, 0.56, 0.08, 0.54, goldTrim.color.getHex(), 0, 1.98, 0, 0x4a3008); // warlord brim
    box(b, 0.07, 0.42, 0.09, 0xd8a84e, -0.22, 2.15, 0.18, 0x6a4410).rotation.z = 0.35;
    box(b, 0.07, 0.42, 0.09, 0xd8a84e, 0.22, 2.15, 0.18, 0x6a4410).rotation.z = -0.35;
    box(b, 0.44, 0.55, 0.14, col, 0, 1.25, -0.22, accent);
  } else if (def.weaponStyle === 'moon_naginata' || def.weaponStyle === 'crypt_scythe') {
    // Priestly / Spectral ceremonial crown & back halo ring
    cyl(b, 0.22, 0.24, 0.26, 0x1b1826, 0, 2.04, 0, 8);
    box(b, 0.52, 0.06, 0.06, accent, 0, 2.1, 0.16, accent);
  } else if (def.weaponStyle === 'tide_anchor') {
    // Sea-captain wide bicorne/trench coat collar & pauldrons
    box(b, 0.66, 0.14, 0.46, 0x122c38, 0, 1.98, 0);
    box(b, 0.48, 0.12, 0.12, 0x4ce2f0, 0, 2.05, 0.14, 0x165e70);
  } else if (def.weaponStyle === 'mist_twin') {
    // Shinobi scarf + lotus mask visor
    box(b, 0.42, 0.22, 0.38, 0x265a3c, 0, 1.66, 0.02);
    box(b, 0.08, 0.85, 0.24, 0x3a8456, 0, 1.22, -0.24);
  }

  // Faint floating aura ring behind major spirit/moon/wind/eclipse bosses
  let haloMesh: T.Mesh | null = null;
  if (
    def.weaponStyle === 'moon_naginata' ||
    def.weaponStyle === 'crypt_scythe' ||
    def.weaponStyle === 'tengu_gale' ||
    def.weaponStyle === 'cinder_greatsword'
  ) {
    haloMesh = new T.Mesh(
      new T.TorusGeometry(0.68, 0.036, 8, 28),
      new T.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.72 })
    );
    haloMesh.position.set(0, 1.5, -0.26);
    b.add(haloMesh);
  }
  void armorDark;
  void crestMat;

  // Primary Weapon Group
  const sw = new T.Group();
  sw.rotation.order = 'YXZ';
  g.add(sw);
  let sw2: T.Group | null = null;
  let yari: T.Group | null = null;
  let shieldMesh: T.Group | null = null;

  switch (def.weaponStyle) {
    case 'wind_twin': {
      box(sw, 0.045, 0.045, 1.38, 0xe8eff8, 0, 0, 0.72, accent);
      box(sw, 0.16, 0.16, 0.05, 0xd8a84e, 0, 0, 0.12);
      sw2 = new T.Group();
      sw2.rotation.order = 'YXZ';
      g.add(sw2);
      box(sw2, 0.04, 0.04, 1.15, 0xdce6f2, 0, 0, 0.62, accent);
      box(sw2, 0.14, 0.14, 0.04, 0xd8a84e, 0, 0, 0.12);
      break;
    }
    case 'iron_halberd': {
      // Phase 1 Halberd + Shield; Phase 2/3 Flame Odachi (`yari` reused as Phase 2 alternate weapon!)
      box(sw, 0.06, 0.06, 2.35, 0x3b2c20, 0, 0, 0.65);
      box(sw, 0.04, 0.28, 0.56, 0xb8c6d4, 0, 0, 1.85, 0x202630);
      box(sw, 0.04, 0.34, 0.18, 0xc8d4e0, 0, 0.16, 1.68);
      yari = new T.Group();
      yari.rotation.order = 'YXZ';
      g.add(yari);
      box(yari, 0.06, 0.1, 2.15, 0xff8030, 0, 0, 1.05, 0xd83c10);
      box(yari, 0.24, 0.22, 0.06, 0xd4a448, 0, 0, 0.16);
      shieldMesh = new T.Group();
      box(shieldMesh, 0.68, 1.15, 0.12, 0x2e343e, 0, 0.12, 0.06);
      box(shieldMesh, 0.54, 0.96, 0.14, 0x454d5a, 0, 0.12, 0.07);
      box(shieldMesh, 0.22, 0.22, 0.16, 0xff7030, 0, 0.12, 0.08, 0xff5018);
      shieldMesh.position.set(0.32, 1.08, 0.28);
      b.add(shieldMesh);
      break;
    }
    case 'moon_naginata': {
      box(sw, 0.055, 0.055, 2.55, 0x261d34, 0, 0, 0.72);
      box(sw, 0.036, 0.14, 0.62, 0xd8e2f4, 0, 0.04, 2.05, accent);
      box(sw, 0.14, 0.14, 0.06, 0xd8a84e, 0, 0, 1.72);
      break;
    }
    case 'tide_anchor': {
      // Heavy Iron Ship Anchor
      box(sw, 0.1, 0.1, 2.1, 0x2b3c46, 0, 0, 0.95);
      box(sw, 0.65, 0.12, 0.18, 0x3b525e, 0, 0, 1.92, 0x164454);
      box(sw, 0.16, 0.16, 0.32, 0x4ce2f0, -0.32, 0, 1.82, 0x165e70);
      box(sw, 0.16, 0.16, 0.32, 0x4ce2f0, 0.32, 0, 1.82, 0x165e70);
      break;
    }
    case 'mist_twin': {
      box(sw, 0.04, 0.04, 1.18, 0x98f09a, 0, 0, 0.65, 0x2e8e3e);
      box(sw, 0.14, 0.14, 0.04, 0x2a4030, 0, 0, 0.1);
      sw2 = new T.Group();
      sw2.rotation.order = 'YXZ';
      g.add(sw2);
      box(sw2, 0.04, 0.04, 1.14, 0x98f09a, 0, 0, 0.62, 0x2e8e3e);
      box(sw2, 0.14, 0.14, 0.04, 0x2a4030, 0, 0, 0.1);
      break;
    }
    case 'cinder_greatsword': {
      box(sw, 0.12, 0.07, 2.15, 0x341c18, 0, 0, 1.05, 0xff5a18);
      box(sw, 0.05, 0.14, 1.85, 0xff8028, 0, 0, 1.15, 0xff4810);
      box(sw, 0.3, 0.18, 0.08, 0x453a36, 0, 0, 0.16);
      break;
    }
    case 'tengu_gale': {
      box(sw, 0.06, 0.06, 1.98, 0xd8eefc, 0, 0, 0.98, 0x4cc8f0);
      box(sw, 0.22, 0.22, 0.06, 0xd8a84e, 0, 0, 0.15);
      break;
    }
    case 'crypt_scythe': {
      box(sw, 0.06, 0.06, 2.35, 0x251a30, 0, 0, 0.85);
      box(sw, 0.04, 0.16, 0.82, 0xc880ff, -0.26, 0.05, 1.95, 0x7020c0).rotation.y = 0.68;
      sw2 = new T.Group();
      sw2.rotation.order = 'YXZ';
      g.add(sw2);
      box(sw2, 0.045, 0.045, 1.28, 0xc478ff, 0, 0, 0.65, 0x6218b8);
      break;
    }
    default: {
      box(sw, 0.05, 0.05, 1.4, 0xd8e0e8, 0, 0, 0.75);
      box(sw, 0.16, 0.16, 0.04, 0xc9a048, 0, 0, 0.12);
    }
  }
  S.add(g);
  return { sw, sw2, kat: sw, yari, shieldMesh, haloMesh };
}
