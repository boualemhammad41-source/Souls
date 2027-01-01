import * as T from 'three';
import type { WorldCtx } from '../world/world';
import type { EnemyType, MoveKey, Pose } from '../combat/combat';
import type { LootDef } from '../skills/economy';
import type { ResistProfile, StatusKind } from '../combat/statusEffects';
import { POST_BOSS_MINI_BOSSES } from './postBossEncounters';

export interface MiniBossTactics {
  rangedKind?: 'snipe' | 'cannon' | 'orb' | 'bolt' | 'tessen';
  rangedMinDist?: number;
  rangedMaxDist?: number;
  rangedCd?: [number, number];
  hasShield?: boolean;
  slamWave?: boolean;
  terrorWave?: boolean;
  sidestepChance?: number;
  leapChance?: number;
  armorTag?: boolean;
  beastTag?: boolean;
  spiritTag?: boolean;
  nimbleTag?: boolean;
  malEligible?: boolean;
  phase2Msg: string;
  phase2Color: number;
}

export interface MiniBossDef {
  id: string;
  regionId: string;
  regionName: string;
  name: string;
  title: string;
  weaponLabel: string;
  weaponStyle:
    | 'naginata'
    | 'scythe'
    | 'kanabo'
    | 'greatbow'
    | 'cannon'
    | 'odachi_shield'
    | 'fist'
    | 'tessen'
    | 'anchor'
    | 'trident'
    | 'kusarigama'
    | 'tonfa'
    | 'flail'
    | 'greataxe'
    | 'halberd_shield'
    | 'tengu_odachi'
    | 'censer'
    | 'greatsword'
    | 'blossom_naginata'
    | 'dragon_odachi';
  icon: string;
  x: number;
  homeY: number;
  z: number;
  arena: [number, number, number, number];
  xp: number;
  enemy: EnemyType;
  tactics: MiniBossTactics;
  loot: LootDef;
  resist: ResistProfile;
  atkStatus: {
    normal?: { kind: StatusKind; amount: number };
    peril?: { kind: StatusKind; amount: number };
  };
  loreTitle: string;
  loreSubtitle: string;
  loreText: string;
  arenaCol: number;
  arenaAccent: number;
}

// Reusable combat MoveKey primitives tuned for distinct Mini-Boss weapon timings
const localK = (
  w: number,
  a: number,
  r: number,
  from: Pose,
  to: Pose,
  dm: number,
  po: number,
  heavy?: boolean
): MoveKey => ({ w, a, r, from, to, dm, po, heavy });
const localMir = (p: Pose): Pose => [-p[0], p[1], p[2], -p[3], p[4]];
const SL = localK(0.22, 0.12, 0.32, [-0.5, 1.4, 0.1, -2.2, 0.2], [0.25, 1.2, 0.45, 1.4, -0.1], 12, 11);
const SR = localK(0.2, 0.12, 0.32, [0.25, 1.4, 0.3, 2, 0.1], [-0.4, 1.2, 0.4, -1.5, -0.1], 12, 11);
const OH = localK(0.3, 0.14, 0.5, [0, 2, 0, 0, 2.3], [0, 1, 0.55, 0, -0.35], 18, 18);
const HV = localK(0.55, 0.16, 0.55, [-0.35, 2, -0.15, -0.3, 2.6], [0.1, 0.85, 0.6, 0.15, -0.55], 28, 28, true);
const TH = localK(0.6, 0.16, 0.58, [-0.3, 1.2, -0.3, 0, 0], [-0.1, 1.2, 0.85, 0, 0], 20, 0);
const SW = localK(0.78, 0.18, 0.58, [-0.52, 0.75, 0.1, -2.1, -0.1], [0.32, 0.65, 0.5, 1.6, -0.2], 24, 0, false);
const LT = localK(1.02, 0.2, 0.68, [0.15, 2.05, -0.15, 0.6, 2.5], [-0.3, 0.95, 0.65, -1.7, -0.45], 36, 0, true);
const SLm: MoveKey = { ...SL, from: localMir(SL.from), to: localMir(SL.to), m: 1 };
const SRm: MoveKey = { ...SR, from: localMir(SR.from), to: localMir(SR.to), m: 1 };
const OHm: MoveKey = { ...OH, m: 1, from: localMir([-0.15, 1.9, 0, 0.1, 2.3]), to: localMir([-0.15, 1, 0.55, -0.08, -0.35]) };
const DUAL_X: MoveKey = {
  ...localK(0.52, 0.18, 0.42, [-0.55, 1.45, 0.1, -2.1, 0.25], [0.3, 1.1, 0.55, 1.4, -0.15], 17, 0, true),
  m: 2,
  lunge: 4.5,
};
const m = (k: MoveKey, w: number, dm: number, extra?: Partial<MoveKey>): MoveKey => ({ ...k, w, dm, ...extra });
const pSlam = (w: number, dm = 36, lunge = 5): MoveKey => m(HV, w, dm, { peril: 1, lunge });
const pSweep = (w: number, dm = 25): MoveKey => m(SW, w, dm, { peril: 2 });
const pThrust = (w: number, dm = 28, lunge = 7): MoveKey => m(TH, w, dm, { peril: 3, lunge });
const pBolt = (w: number, dm = 38, lunge = 6): MoveKey => m(LT, w, dm, { peril: 4, lunge });

export const MINI_BOSSES: MiniBossDef[] = [
  // ═══════════════════════════════════════════════════════════════════════
  // 1. AOKIBA HAMLET (قرية أوكيبا)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mb_aokiba_warden',
    regionId: 'aokiba_hamlet',
    regionName: 'قرية أوكيبا',
    name: 'توموي — معلّم سياج أوكيبا',
    title: 'توموي (ناغيناتا الحراسة)',
    weaponLabel: 'ناغيناتا برونزية طويلة',
    weaponStyle: 'naginata',
    icon: '薙',
    x: 126,
    homeY: 0,
    z: 465,
    arena: [114, 138, 453, 479],
    xp: 210,
    enemy: {
      n: 'توموي — معلّم سياج أوكيبا',
      tip: 'ناغيناتا بعيدة المدى: صدّ الضربات الدائرية واقفز فوق المسح!',
      hp: 210,
      pm: 0.72,
      len: [0.55, 2.35],
      reach: 2.75,
      spd: 2.8,
      col: 0x5c2020,
      sc: 1.18,
      guard: 3,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      regionId: 'aokiba_hamlet',
      weaponStyle: 'naginata',
      puppeteerEligible: false,
      weapon: 'spear',
      arena: [114, 138, 453, 479],
      moves: [
        [m(SL, 0.58, 17, { lunge: 3 }), m(SR, 0.36, 17)],
        [m(TH, 0.62, 19), pSweep(0.76, 22)],
        [pThrust(0.84, 26, 7.5)],
      ],
      moves2: [
        [m(SL, 0.48, 18, { lunge: 4 }), m(SR, 0.3, 18), pSweep(0.68, 25)],
        [pThrust(0.74, 28, 8.5), m(OH, 0.44, 22)],
        [m(SL, 0.48, 18), m(TH, 0.42, 20), pSlam(0.84, 32, 5.5)],
      ],
    },
    tactics: {
      sidestepChance: 0.25,
      armorTag: true,
      phase2Msg: 'توموي — المرحلة 2: غضب رمح الناغيناتا!',
      phase2Color: 0xff7838,
    },
    loot: {
      uni: ['عصا ناغيناتا أوكيبا', 'يزيد مدى هجوم الكاتانا الخفيف +8٪'],
      sp: 2,
      bead: 1,
      sen: 240,
      iron: 3,
      mat: 0,
      extra: [['rice', 2], ['iron', 2]],
    },
    resist: { burn: 0.9, poison: 1.25, terror: 0.85, lightning: 1.3 },
    atkStatus: {},
    loreTitle: 'سياج قرية أوكيبا',
    loreSubtitle: 'توموي وكيوزو',
    loreText: 'تولّى المعلّم توموي حراسة الساحة الشرقية لقرية أوكيبا بناغيناتا برونزية، بينما جاب الحاصد كيوزو الحقول الغربية بمنجل حديدي حاد يمنع القرويين من الفرار.',
    arenaCol: 0x5c2c20,
    arenaAccent: 0xe6884a,
  },
  {
    id: 'mb_aokiba_reaper',
    regionId: 'aokiba_hamlet',
    regionName: 'قرية أوكيبا',
    name: 'كيوزو — حاصد حقول الشمال',
    title: 'كيوزو (منجل الحصاد المزدوج)',
    weaponLabel: 'منجل حاصد حديدي طويل',
    weaponStyle: 'scythe',
    icon: '鎌',
    x: -90,
    homeY: 0,
    z: 456,
    arena: [-103, -77, 444, 470],
    xp: 220,
    enemy: {
      n: 'كيوزو — حاصد حقول الشمال',
      tip: 'ضربات المنجل الواسعة تسحبك نحوه: اقفز فوق المسح وردّ بالكاتانا!',
      hp: 205,
      pm: 0.78,
      len: [0.5, 2.2],
      reach: 2.55,
      spd: 3.15,
      col: 0x263222,
      sc: 1.15,
      guard: 4,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      regionId: 'aokiba_hamlet',
      weaponStyle: 'scythe',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [-103, -77, 444, 470],
      moves: [
        [pSweep(0.76, 22), m(SL, 0.36, 17)],
        [m(SL, 0.54, 17, { lunge: 4 }), m(OH, 0.48, 22)],
        [m(SR, 0.52, 16), pSweep(0.7, 24)],
      ],
      moves2: [
        [pSweep(0.66, 25), m(SL, 0.3, 18, { lunge: 4.5 }), m(OH, 0.44, 24)],
        [m(SL, 0.46, 17), m(SR, 0.28, 17), pSlam(0.84, 34, 6)],
        [pThrust(0.74, 26, 7)],
      ],
    },
    tactics: {
      sidestepChance: 0.32,
      nimbleTag: true,
      phase2Msg: 'كيوزو — المرحلة 2: دوامة الحصاد الدامي!',
      phase2Color: 0x6ce858,
    },
    loot: {
      uni: ['منجل الحقول المسنّن', 'تزيد فعالية علاج كرة الأرز +20٪'],
      sp: 2,
      seed: 1,
      sen: 250,
      iron: 3,
      mat: 0,
      extra: [['antidote', 2], ['wood', 2]],
    },
    resist: { burn: 1.25, poison: 0.65, terror: 1.0, lightning: 1.15 },
    atkStatus: { peril: { kind: 'poison', amount: 30 } },
    loreTitle: 'حقول أوكيبا المحاصرة',
    loreSubtitle: 'حكاية كيوزو الحاصد',
    loreText: 'كان كيوزو مزارعًا بسيطًا قبل أن يصوغ منجله القتالي ويفرض ضريبة الدم على بوابة القرية الغربية.',
    arenaCol: 0x354428,
    arenaAccent: 0x90b858,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 2. MIZUNARI WILDS (براري ميزوناري)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mb_mizunari_boar',
    regionId: 'mizunari_wilds',
    regionName: 'براري ميزوناري',
    name: 'غينبا — دبّ السرو المدرّع',
    title: 'غينبا (هراوة الكانابو الحديدية)',
    weaponLabel: 'هراوة كانابو حديدية مرصّعة',
    weaponStyle: 'kanabo',
    icon: '棒',
    x: 144,
    homeY: 0,
    z: 246,
    arena: [131, 159, 233, 260],
    xp: 265,
    enemy: {
      n: 'غينبا — دبّ السرو المدرّع',
      tip: 'ضربات كانابو ساحقة تهز الأرض: راوغ الضربات الحمراء واحرقه بالنار!',
      hp: 215,
      pm: 0.62,
      len: [0.55, 2.25],
      reach: 2.75,
      spd: 2.55,
      col: 0x3b2c22,
      sc: 1.42,
      guard: 4,
      lives: 2,
      elite: 1,
      miniBoss: true,
      regionId: 'mizunari_wilds',
      weaponStyle: 'kanabo',
      puppeteerEligible: false,
      weapon: 'oni',
      arena: [131, 159, 233, 260],
      moves: [
        [m(HV, 0.92, 30)],
        [m(SL, 0.68, 22), m(SR, 0.48, 22)],
        [pSweep(0.84, 26)],
      ],
      moves2: [
        [pSlam(0.88, 38, 6.5)],
        [m(SL, 0.56, 23), m(HV, 0.72, 32), pSweep(0.7, 26)],
        [m(HV, 0.68, 30), m(HV, 0.78, 36)],
      ],
    },
    tactics: {
      slamWave: true,
      armorTag: true,
      beastTag: true,
      malEligible: true,
      phase2Msg: 'غينبا — المرحلة 2: غضب الوحش الساحق!',
      phase2Color: 0xff6820,
    },
    loot: {
      uni: ['ناب دب السرو', 'قوة كسر التوازن بالضربات الثقيلة +14٪'],
      sp: 2,
      bead: 1,
      sen: 310,
      iron: 3,
      mat: 1,
      extra: [['wood', 3]],
    },
    resist: { burn: 1.65, poison: 1.25, terror: 0.65, lightning: 0.7 },
    atkStatus: { peril: { kind: 'burn', amount: 34 } },
    loreTitle: 'سادة براري ميزوناري',
    loreSubtitle: 'غينبا وشين',
    loreText: 'سيطر المحارب الضخم غينبا بهراوته الحديدية على تلال السرو الشرقية، بينما نصب الصياد شين كمائن سهامه المسمومة في الطرف الغربي من البراري.',
    arenaCol: 0x3b3126,
    arenaAccent: 0xc27038,
  },
  {
    id: 'mb_mizunari_hunter',
    regionId: 'mizunari_wilds',
    regionName: 'براري ميزوناري',
    name: 'شين — صياد الضباب',
    title: 'شين (القوس الثقيل والكوداتشي)',
    weaponLabel: 'قوس حرب طويل + نصل قصير',
    weaponStyle: 'greatbow',
    icon: '弓',
    x: -72,
    homeY: 0,
    z: 252,
    arena: [-87, -57, 239, 265],
    xp: 255,
    enemy: {
      n: 'شين — صياد الضباب',
      tip: 'يقنص بسهام خارقة من بعيد: اسحبه بالخطاف أو صدّ السهم عند الوميض!',
      hp: 195,
      pm: 0.86,
      len: [0.22, 1.3],
      reach: 2.15,
      spd: 3.45,
      col: 0x203224,
      sc: 1.08,
      guard: 3,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      regionId: 'mizunari_wilds',
      weaponStyle: 'greatbow',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [-87, -57, 239, 265],
      moves: [
        [m(SL, 0.48, 16), m(SR, 0.3, 16)],
        [pThrust(0.75, 25, 7)],
      ],
      moves2: [
        [m(SL, 0.42, 17), m(SR, 0.24, 17), pSweep(0.68, 23)],
        [pThrust(0.68, 27, 8), m(OH, 0.42, 22)],
      ],
    },
    tactics: {
      rangedKind: 'snipe',
      rangedMinDist: 4.8,
      rangedMaxDist: 24,
      rangedCd: [2.2, 3.2],
      sidestepChance: 0.4,
      nimbleTag: true,
      phase2Msg: 'شين — المرحلة 2: سهام الصياد المسمومة!',
      phase2Color: 0x52ff78,
    },
    loot: {
      uni: ['ريشة الصياد شين', 'سرعة رمي الشوريكن وضررها +15٪'],
      sp: 2,
      seed: 1,
      sen: 300,
      iron: 2,
      mat: 1,
      extra: [['kunai', 4], ['antidote', 2]],
    },
    resist: { burn: 1.35, poison: 0.4, terror: 1.15, lightning: 1.15 },
    atkStatus: { normal: { kind: 'poison', amount: 24 }, peril: { kind: 'poison', amount: 40 } },
    loreTitle: 'قنّاص الضباب الغربي',
    loreSubtitle: 'كمائن الصياد شين',
    loreText: 'لم يخطئ سهم شين هدفه يومًا وسط ضباب ميزوناري، إذ يمزج نصال سهامه بسموم أفاعي السرو.',
    arenaCol: 0x263826,
    arenaAccent: 0x70c458,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 3. TETSUMORI CITADEL (حصن تيتسوموري)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mb_tetsumori_cannon',
    regionId: 'tetsumori_citadel',
    regionName: 'حصن تيتسوموري',
    name: 'ياسوكي — مدفعيّ الأسوار',
    title: 'ياسوكي (المدفع اليدوي وحربة الأسوار)',
    weaponLabel: 'مدفع بارود يدوي + حربة',
    weaponStyle: 'cannon',
    icon: '砲',
    x: 270,
    homeY: 0,
    z: 96,
    arena: [258, 281, 83, 109],
    xp: 285,
    enemy: {
      n: 'ياسوكي — مدفعيّ الأسوار',
      tip: 'يطلق قذائف بارود متفجرة! اقترب بسرعة أو صدّ القذيفة بالمظلة!',
      hp: 215,
      pm: 0.68,
      len: [0.45, 2.0],
      reach: 2.45,
      spd: 2.4,
      col: 0x463026,
      sc: 1.24,
      guard: 4,
      lives: 2,
      elite: 1,
      miniBoss: true,
      regionId: 'tetsumori_citadel',
      weaponStyle: 'cannon',
      puppeteerEligible: false,
      weapon: 'spear',
      arena: [258, 281, 83, 109],
      moves: [
        [m(HV, 0.86, 26), m(TH, 0.45, 20)],
        [pSweep(0.78, 25)],
        [pSlam(0.95, 34, 5)],
      ],
      moves2: [
        [m(TH, 0.52, 22), m(HV, 0.7, 30)],
        [pSlam(0.86, 38, 6), pSweep(0.68, 26)],
        [pThrust(0.76, 28, 7)],
      ],
    },
    tactics: {
      rangedKind: 'cannon',
      rangedMinDist: 4.5,
      rangedMaxDist: 22,
      rangedCd: [2.5, 3.6],
      armorTag: true,
      phase2Msg: 'ياسوكي — المرحلة 2: قصف البارود الكثيف!',
      phase2Color: 0xff6220,
    },
    loot: {
      uni: ['ذخيرة حصن تيتسوموري', 'تخفيض ضرر الانفجارات والاحتراق -20٪'],
      sp: 2,
      bead: 1,
      sen: 340,
      iron: 4,
      mat: 1,
      extra: [['powder', 4], ['douse', 2]],
    },
    resist: { burn: 0.4, poison: 1.1, terror: 0.7, lightning: 1.4 },
    atkStatus: { normal: { kind: 'burn', amount: 22 }, peril: { kind: 'burn', amount: 46 } },
    loreTitle: 'مدفعية حصن تيتسوموري',
    loreSubtitle: 'ياسوكي وماساكي',
    loreText: 'أشرف ياسوكي على ترسانة البارود عند أسوار تيتسوموري السفلى، بينما قاد السيّد ماساكي حرس المتراس الأعلى بأوداتشي ذهبي وترس حديدي.',
    arenaCol: 0x423026,
    arenaAccent: 0xff7a2e,
  },
  {
    id: 'mb_tetsumori_general',
    regionId: 'tetsumori_citadel',
    regionName: 'حصن تيتسوموري',
    name: 'ماساكي — سيد المتراس الحديدي',
    title: 'ماساكي (أوداتشي وترس المتراس)',
    weaponLabel: 'أوداتشي مذهّب + ترس حديدي',
    weaponStyle: 'odachi_shield',
    icon: '楯',
    x: 474,
    homeY: 3.2,
    z: 264,
    arena: [462, 487, 251, 277],
    xp: 310,
    enemy: {
      n: 'ماساكي — سيد المتراس الحديدي',
      tip: 'ترسه يصدّ الهجمات الأمامية: حطّمه بالفأس أو بميكيري!',
      hp: 230,
      pm: 0.56,
      len: [0.35, 1.85],
      reach: 2.55,
      spd: 2.65,
      col: 0x2e3642,
      sc: 1.28,
      guard: 6,
      lives: 2,
      elite: 1,
      miniBoss: true,
      regionId: 'tetsumori_citadel',
      weaponStyle: 'odachi_shield',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [462, 487, 251, 277],
      moves: [
        [m(SL, 0.6, 20), m(OH, 0.52, 24)],
        [pThrust(0.82, 28, 7)],
        [m(HV, 0.88, 30)],
      ],
      moves2: [
        [m(SL, 0.5, 21), m(SR, 0.3, 21), pSlam(0.86, 36, 6)],
        [pThrust(0.72, 30, 8), pSweep(0.68, 26)],
        [m(OH, 0.5, 26), m(HV, 0.72, 34)],
      ],
    },
    tactics: {
      hasShield: true,
      armorTag: true,
      phase2Msg: 'ماساكي — المرحلة 2: انطباق المتراس الفولاذي!',
      phase2Color: 0x9cb8d8,
    },
    loot: {
      mem: 'ذكرى معركة ماساكي',
      memKind: 'battle',
      memNote: 'صلابة قائد المتراس الحديدي في حصن تيتسوموري.',
      uni: ['ترس تيتسوموري المصقول', 'استهلاك التوازن عند الصد -10٪'],
      sp: 3,
      sen: 380,
      iron: 4,
      mat: 1,
      rareMat: 'essence',
      matQty: 1,
    },
    resist: { burn: 0.55, poison: 0.95, terror: 0.55, lightning: 1.55 },
    atkStatus: {},
    loreTitle: 'أعلى متاريس الحصن',
    loreSubtitle: 'قائد الحرس ماساكي',
    loreText: 'لم يغادر ماساكي الساحة العليا لحصن تيتسوموري طوال سنوات الحصار، معتمدًا على درعه الفولاذي وسيفه الثقيل.',
    arenaCol: 0x363d48,
    arenaAccent: 0xa4b8cc,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 4. KASUMI SHRINE (معبد كاسومي)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mb_kasumi_monk',
    regionId: 'kasumi_shrine',
    regionName: 'معبد كاسومي',
    name: 'دوشين — ناسك القبضة الحديدية',
    title: 'دوشين (فنون سينبو والقبضة الحديدية)',
    weaponLabel: 'قبضتان حديديتان وسبحة رهبانية',
    weaponStyle: 'fist',
    icon: '拳',
    x: 180,
    homeY: 3.0,
    z: -132,
    arena: [166, 196, -144, -120],
    xp: 280,
    enemy: {
      n: 'دوشين — ناسك القبضة الحديدية',
      tip: 'مقاتل سريع بدون سلاح: صدّ سلسلة قبضاته المتتالية واقفز لمسحه!',
      hp: 190,
      pm: 0.85,
      len: [0.15, 1.1],
      reach: 2.0,
      spd: 3.85,
      col: 0x624426,
      sc: 1.12,
      guard: 5,
      lives: 2,
      elite: 1,
      miniBoss: true,
      antiAir: true,
      regionId: 'kasumi_shrine',
      weaponStyle: 'fist',
      puppeteerEligible: false,
      weapon: 'dual',
      arena: [166, 196, -144, -120],
      moves: [
        [m(SL, 0.42, 14, { lunge: 3.5 }), m(SLm, 0.22, 14, { lunge: 3.5 }), m(SR, 0.25, 16)],
        [pSweep(0.66, 22), m(DUAL_X, 0.46, 20)],
        [pThrust(0.7, 24, 7)],
      ],
      moves2: [
        [m(SL, 0.36, 15, { lunge: 4 }), m(SLm, 0.18, 15), m(SRm, 0.2, 15), m(DUAL_X, 0.42, 22)],
        [pSweep(0.58, 24), m(OH, 0.38, 22), pSlam(0.72, 30, 6)],
        [pThrust(0.64, 26, 8), m(DUAL_X, 0.42, 22)],
      ],
    },
    tactics: {
      sidestepChance: 0.38,
      leapChance: 0.22,
      nimbleTag: true,
      phase2Msg: 'دوشين — المرحلة 2: إعصار قبضات سينبو!',
      phase2Color: 0xf5b844,
    },
    loot: {
      uni: ['سبحة القبضة الصامتة', 'ضرر فنون سينبو والركلات +18٪'],
      sp: 2,
      bead: 1,
      sen: 330,
      iron: 3,
      mat: 1,
      extra: [['salt', 2]],
    },
    resist: { burn: 1.0, poison: 0.4, terror: 0.25, lightning: 1.15 },
    atkStatus: {},
    loreTitle: 'رهبان معبد كاسومي',
    loreSubtitle: 'الناسك دوشين والكاهنة كيوها',
    loreText: 'حافظ الناسك دوشين على تقاليد فنون اليد العارية عند المدرجات الوسطى، فيما دافعت الكاهنة كيوها بمروحتيها الحربيتين عن شرفة الجرس الفضي العليا.',
    arenaCol: 0x5c442c,
    arenaAccent: 0xebaf4a,
  },
  {
    id: 'mb_kasumi_bell',
    regionId: 'kasumi_shrine',
    regionName: 'معبد كاسومي',
    name: 'كيوها — حارسة الجرس الفضي',
    title: 'كيوها (مروحتا التيسين الحديديتان)',
    weaponLabel: 'مروحتا حرب فولاذيتان + كرات أرواح',
    weaponStyle: 'tessen',
    icon: '扇',
    x: 462,
    homeY: 5.5,
    z: -234,
    arena: [448, 478, -241, -226],
    xp: 300,
    enemy: {
      n: 'كيوها — حارسة الجرس الفضي',
      tip: 'تطلق كرات رعب روحية مع ضربات مروحتها: اعكس الكرات بالصد المثالي!',
      hp: 205,
      pm: 0.82,
      len: [0.18, 1.28],
      reach: 2.2,
      spd: 3.6,
      col: 0x482246,
      sc: 1.1,
      guard: 4,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      antiAir: true,
      regionId: 'kasumi_shrine',
      weaponStyle: 'tessen',
      puppeteerEligible: false,
      weapon: 'dual',
      arena: [448, 478, -241, -226],
      moves: [
        [m(SL, 0.45, 14), m(SLm, 0.24, 14), m(OHm, 0.42, 18)],
        [pSweep(0.66, 22)],
        [m(DUAL_X, 0.5, 20)],
      ],
      moves2: [
        [m(SL, 0.4, 15), m(SLm, 0.2, 15), m(SR, 0.22, 15), m(DUAL_X, 0.44, 22)],
        [pSweep(0.6, 25), pThrust(0.68, 25, 7)],
        [pBolt(0.95, 32, 5.5)],
      ],
    },
    tactics: {
      rangedKind: 'tessen',
      rangedMinDist: 4.0,
      rangedMaxDist: 18,
      rangedCd: [3.2, 4.4],
      sidestepChance: 0.42,
      spiritTag: true,
      malEligible: true,
      phase2Msg: 'كيوها — المرحلة 2: ترنيمة الرعب والبرق!',
      phase2Color: 0xc864ff,
    },
    loot: {
      uni: ['مروحة كيوها الفضية', 'تخفيض كلفة أدوات الاختطاف والمظلة أو تعزيز مدة الحماية +15٪'],
      toolUnlock: 8,
      sp: 2,
      seed: 1,
      sen: 360,
      iron: 3,
      mat: 1,
      extra: [['pacify', 2], ['essence', 1]],
    },
    resist: { burn: 0.65, poison: 0.35, terror: 0.0, lightning: 0.6 },
    atkStatus: { normal: { kind: 'terror', amount: 18 }, peril: { kind: 'terror', amount: 34 } },
    loreTitle: 'أجراس الشرفة العليا',
    loreSubtitle: 'سر كيوها',
    loreText: 'لم تغادر كيوها جرس المعبد الفضي حتى بعد أن ساد الضباب، فظلت تقاتل بسحابة من كرات الروح.',
    arenaCol: 0x482b4a,
    arenaAccent: 0xc874ff,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 5. NAMIKAGE SHORE (ساحل ناميكاغي)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mb_namikage_corsair',
    regionId: 'namikage_shore',
    regionName: 'ساحل ناميكاغي',
    name: 'كازوما — قرصان المرفأ الأسود',
    title: 'كازوما (فأس المرساة البحري)',
    weaponLabel: 'مرساة حديدية ضخمة',
    weaponStyle: 'anchor',
    icon: '錨',
    x: -417,
    homeY: 0,
    z: 72,
    arena: [-427, -405, 58, 86],
    xp: 290,
    enemy: {
      n: 'كازوما — قرصان المرفأ الأسود',
      tip: 'ضربات المرساة تشق الرمال بموجات صدمية: اقفز فوق الموجة ثم اضرب!',
      hp: 235,
      pm: 0.58,
      len: [0.6, 2.3],
      reach: 2.8,
      spd: 2.5,
      col: 0x1b2d3b,
      sc: 1.36,
      guard: 4,
      lives: 2,
      elite: 1,
      miniBoss: true,
      regionId: 'namikage_shore',
      weaponStyle: 'anchor',
      puppeteerEligible: false,
      weapon: 'oni',
      arena: [-427, -405, 58, 86],
      moves: [
        [m(HV, 0.9, 30)],
        [m(SL, 0.65, 22), pSweep(0.8, 25)],
        [pSlam(0.96, 36, 5)],
      ],
      moves2: [
        [pSlam(0.86, 40, 6.5)],
        [m(SL, 0.54, 24), m(SR, 0.36, 24), pSweep(0.7, 27)],
        [pThrust(0.8, 30, 7)],
      ],
    },
    tactics: {
      slamWave: true,
      armorTag: true,
      phase2Msg: 'كازوما — المرحلة 2: مرساة الأعماق الجارفة!',
      phase2Color: 0x42c8e8,
    },
    loot: {
      uni: ['سلسلة مرساة المرفأ', 'تزيد ضرر الضربات القاضية +12٪'],
      sp: 2,
      bead: 1,
      sen: 350,
      iron: 4,
      mat: 1,
      extra: [['silk', 2]],
    },
    resist: { burn: 0.7, poison: 1.15, terror: 0.8, lightning: 1.45 },
    atkStatus: {},
    loreTitle: 'قراصنة ساحل ناميكاغي',
    loreSubtitle: 'كازوما وأوماتسو',
    loreText: 'أغلق القرصان كازوما الميناء الجنوبي بمرساة سفينته الغارقة، بينما استدعت الكاهنة أوماتسو صواعق السماء فوق الرصيف الشمالي.',
    arenaCol: 0x203542,
    arenaAccent: 0x52c4e0,
  },
  {
    id: 'mb_namikage_tide',
    regionId: 'namikage_shore',
    regionName: 'ساحل ناميكاغي',
    name: 'أوماتسو — كاهنة المدّ الغارق',
    title: 'أوماتسو (ترايدنت العاصفة البحري)',
    weaponLabel: 'رمح ثلاثي الشعب + صواعق السماء',
    weaponStyle: 'trident',
    icon: '叉',
    x: -417,
    homeY: 0,
    z: 432,
    arena: [-427, -404, 421, 442],
    xp: 315,
    enemy: {
      n: 'أوماتسو — كاهنة المدّ الغارق',
      tip: 'تستدعي صواعق فوق الساحل! اقفز عند الوميض لإعادة البرق نحوها!',
      hp: 215,
      pm: 0.76,
      len: [0.65, 2.45],
      reach: 2.75,
      spd: 2.95,
      col: 0x16384e,
      sc: 1.18,
      guard: 3,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      antiAir: true,
      regionId: 'namikage_shore',
      weaponStyle: 'trident',
      puppeteerEligible: false,
      weapon: 'spear',
      arena: [-427, -404, 421, 442],
      moves: [
        [m(TH, 0.58, 19), pThrust(0.76, 26, 7)],
        [m(SL, 0.54, 18), pSweep(0.74, 24)],
        [pBolt(0.98, 34, 5.5)],
      ],
      moves2: [
        [pBolt(0.86, 38, 6), pThrust(0.68, 28, 8)],
        [m(SL, 0.46, 20), m(SR, 0.3, 20), pSweep(0.66, 26)],
        [pBolt(0.9, 36, 5)],
      ],
    },
    tactics: {
      rangedKind: 'bolt',
      rangedMinDist: 4.5,
      rangedMaxDist: 20,
      rangedCd: [3.2, 4.4],
      spiritTag: true,
      malEligible: true,
      phase2Msg: 'أوماتسو — المرحلة 2: عاصفة المدّ الرعدية!',
      phase2Color: 0x5ce8ff,
    },
    loot: {
      uni: ['لؤلؤة المدّ الغارق', 'ضرر ارتداد البرق +20٪ ومقاومة صعق +15٪'],
      sp: 2,
      seed: 1,
      sen: 370,
      iron: 3,
      mat: 1,
      extra: [['eel_oil', 2], ['essence', 1]],
    },
    resist: { burn: 0.3, poison: 1.2, terror: 0.4, lightning: 0.12 },
    atkStatus: { normal: { kind: 'lightning', amount: 26 }, peril: { kind: 'lightning', amount: 85 } },
    loreTitle: 'نذور الساحل العاصف',
    loreSubtitle: 'كاهنة البحر أوماتسو',
    loreText: 'نذرت أوماتسو ترايدنت العاصفة لحراسة مياه ناميكاغي، محوّلة الساحل إلى منطقة صواعق قاتلة.',
    arenaCol: 0x16384e,
    arenaAccent: 0x5ce8ff,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 6. TAKEHARA BASIN (وادي تاكيهارا)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mb_takehara_phantom',
    regionId: 'takehara_basin',
    regionName: 'وادي تاكيهارا',
    name: 'هوتارو — نصل الخيزران الخفي',
    title: 'هوتارو (منجل وسلسلة الكوساريغاما)',
    weaponLabel: 'كوساريغاما: منجل + كرة سلسلة حديدية',
    weaponStyle: 'kusarigama',
    icon: '鎖',
    x: -186,
    homeY: 0,
    z: 384,
    arena: [-202, -171, 371, 399],
    xp: 280,
    enemy: {
      n: 'هوتارو — نصل الخيزران الخفي',
      tip: 'مناورة خاطفة بسلسلة الكوساريغاما: اضربه بالشوريكن أثناء تراجعه!',
      hp: 195,
      pm: 0.88,
      len: [0.2, 1.45],
      reach: 2.35,
      spd: 4.1,
      col: 0x1b3a2c,
      sc: 1.08,
      guard: 5,
      lives: 2,
      elite: 1,
      miniBoss: true,
      antiAir: true,
      regionId: 'takehara_basin',
      weaponStyle: 'kusarigama',
      puppeteerEligible: false,
      weapon: 'dual',
      arena: [-202, -171, 371, 399],
      moves: [
        [m(SL, 0.44, 14), m(SLm, 0.22, 14), m(DUAL_X, 0.48, 19)],
        [pSweep(0.62, 22), pThrust(0.66, 25, 8)],
        [m(SR, 0.46, 15), m(OHm, 0.36, 18)],
      ],
      moves2: [
        [m(SL, 0.38, 15), m(SLm, 0.18, 15), m(SR, 0.2, 15), m(DUAL_X, 0.42, 22), pThrust(0.62, 26, 8.5)],
        [pSweep(0.56, 24), m(OHm, 0.34, 20), pSweep(0.58, 24)],
      ],
    },
    tactics: {
      sidestepChance: 0.48,
      leapChance: 0.28,
      nimbleTag: true,
      phase2Msg: 'هوتارو — المرحلة 2: دوامة السلسلة المسمومة!',
      phase2Color: 0x4ae880,
    },
    loot: {
      uni: ['سلسلة هوتارو السريعة', 'سرعة تعافي التوازن بعد التفادي +15٪'],
      sp: 2,
      bead: 1,
      sen: 320,
      iron: 3,
      mat: 1,
      extra: [['silk', 3]],
    },
    resist: { burn: 1.05, poison: 0.3, terror: 1.15, lightning: 1.1 },
    atkStatus: { normal: { kind: 'poison', amount: 22 }, peril: { kind: 'poison', amount: 38 } },
    loreTitle: 'نخبة وادي الخيزران',
    loreSubtitle: 'هوتارو وتاداكاتسو',
    loreText: 'أتقن النينجا هوتارو سلسلة الكوساريغاما بين سيقان الخيزران الجنوبية، بينما حرس الشيخ تاداكاتسو أطراف البحيرة بتونفا الحديد التوأم.',
    arenaCol: 0x223e2a,
    arenaAccent: 0x62c468,
  },
  {
    id: 'mb_takehara_elder',
    regionId: 'takehara_basin',
    regionName: 'وادي تاكيهارا',
    name: 'تاداكاتسو — حامي المزار الأخضر',
    title: 'تاداكاتسو (التونفا الحديدية المزدوجة)',
    weaponLabel: 'عصيّ تونفا حديدية مقوّاة',
    weaponStyle: 'tonfa',
    icon: '拐',
    x: -330,
    homeY: 0,
    z: 222,
    arena: [-343, -317, 208, 236],
    xp: 270,
    enemy: {
      n: 'تاداكاتسو — حامي المزار الأخضر',
      tip: 'صدّ ضرباته المتلاحقة بإيقاع لكسر توازنه السريع!',
      hp: 215,
      pm: 0.78,
      len: [0.16, 1.12],
      reach: 2.05,
      spd: 3.45,
      col: 0x2e4a38,
      sc: 1.16,
      guard: 4,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      regionId: 'takehara_basin',
      weaponStyle: 'tonfa',
      puppeteerEligible: false,
      weapon: 'dual',
      arena: [-343, -317, 208, 236],
      moves: [
        [m(SL, 0.45, 14), m(SLm, 0.22, 14), m(OH, 0.44, 20)],
        [m(DUAL_X, 0.52, 22), pSweep(0.66, 23)],
        [pSlam(0.84, 30, 5)],
      ],
      moves2: [
        [m(SL, 0.38, 15), m(SLm, 0.18, 15), m(SR, 0.2, 15), m(DUAL_X, 0.42, 24)],
        [pSweep(0.58, 25), pThrust(0.66, 26, 7.5)],
        [pSlam(0.78, 34, 6)],
      ],
    },
    tactics: {
      sidestepChance: 0.3,
      armorTag: true,
      phase2Msg: 'تاداكاتسو — المرحلة 2: إيقاع التونفا الحديدي!',
      phase2Color: 0x70e0a8,
    },
    loot: {
      uni: ['نواة التونفا الخضراء', 'ضرر الصدّ المثالي على توازن العدو +14٪'],
      sp: 2,
      seed: 1,
      sen: 310,
      iron: 3,
      mat: 1,
      extra: [['wood', 3]],
    },
    resist: { burn: 1.0, poison: 0.85, terror: 0.7, lightning: 1.25 },
    atkStatus: {},
    loreTitle: 'حارس المزار المائي',
    loreSubtitle: 'المعلم تاداكاتسو',
    loreText: 'علّم تاداكاتسو حرّاس تاكيهارا صدّ النصال بعصي التونفا الحديدية دون سفك دماء المزارعين.',
    arenaCol: 0x2c4838,
    arenaAccent: 0x7ae2b0,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 7. KAGARIBI DISTRICT (حي كاغاريبي المحترق)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mb_kagaribi_pyro',
    regionId: 'kagaribi_district',
    regionName: 'حي كاغاريبي المحترق',
    name: 'كاجيرا — مشعل الرماد',
    title: 'كاجيرا (المذراة النارية المشتعلة)',
    weaponLabel: 'سلسلة كرة نار مشتعلة (Flail)',
    weaponStyle: 'flail',
    icon: '炎',
    x: -330,
    homeY: 0,
    z: -192,
    arena: [-343, -315, -207, -176],
    xp: 315,
    enemy: {
      n: 'كاجيرا — مشعل الرماد',
      tip: 'كراته تسبب احتراقًا سريعًا: تدحرج لإخماد اللهب أو صدّ بالمظلة!',
      hp: 215,
      pm: 0.74,
      len: [0.35, 1.95],
      reach: 2.5,
      spd: 3.1,
      col: 0x4c1a10,
      sc: 1.2,
      guard: 3,
      lives: 2,
      elite: 1,
      miniBoss: true,
      regionId: 'kagaribi_district',
      weaponStyle: 'flail',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [-343, -315, -207, -176],
      moves: [
        [m(SL, 0.56, 18), m(SR, 0.36, 18), m(HV, 0.72, 26)],
        [pSweep(0.74, 24)],
        [pSlam(0.88, 32, 6)],
      ],
      moves2: [
        [pSweep(0.64, 26), m(SL, 0.34, 19), pSlam(0.8, 36, 6.5)],
        [m(SL, 0.48, 19), m(SR, 0.28, 19), m(OH, 0.44, 24)],
        [pThrust(0.72, 28, 7)],
      ],
    },
    tactics: {
      rangedKind: 'cannon',
      rangedMinDist: 4.5,
      rangedMaxDist: 18,
      rangedCd: [2.8, 4.0],
      slamWave: true,
      phase2Msg: 'كاجيرا (مشعل الرماد) — المرحلة 2: جحيم الرماد المشتعل!',
      phase2Color: 0xff5a18,
    },
    loot: {
      uni: ['جمر كاجيرا المقدس', 'ضرر الحرق وأداة اللهب +18٪'],
      sp: 2,
      bead: 1,
      sen: 370,
      iron: 3,
      mat: 1,
      extra: [['powder', 4], ['douse', 2]],
    },
    resist: { burn: 0.15, poison: 1.2, terror: 0.9, lightning: 1.3 },
    atkStatus: { normal: { kind: 'burn', amount: 28 }, peril: { kind: 'burn', amount: 52 } },
    loreTitle: 'حريق حي كاغاريبي',
    loreSubtitle: 'كاجيرا وريوزو',
    loreText: 'أشعل كاجيرا بيوت حي كاغاريبي بكرته النارية، فيما حرس السيّاف الجلّاد ريوزو المدخل الشرقي بفأس الإعدام الضخم.',
    arenaCol: 0x441c14,
    arenaAccent: 0xff6e28,
  },
  {
    id: 'mb_kagaribi_warden',
    regionId: 'kagaribi_district',
    regionName: 'حي كاغاريبي المحترق',
    name: 'ريوزو — مقصلة الزقاق المحترق',
    title: 'ريوزو (فأس الإعدام العملاق)',
    weaponLabel: 'فأس إعدام هلالي مزدوج اليدين',
    weaponStyle: 'greataxe',
    icon: '斧',
    x: -60,
    homeY: 0,
    z: -228,
    arena: [-76, -42, -242, -213],
    xp: 310,
    enemy: {
      n: 'ريوزو — مقصلة الزقاق المحترق',
      tip: 'ضربات ثقيلة قاتلة تتركه مكشوفًا بعد إخفاقها: اضربه في الظهر!',
      hp: 250,
      pm: 0.56,
      len: [0.5, 2.2],
      reach: 2.7,
      spd: 2.45,
      col: 0x301b1b,
      sc: 1.34,
      guard: 4,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      regionId: 'kagaribi_district',
      weaponStyle: 'greataxe',
      puppeteerEligible: false,
      weapon: 'oni',
      arena: [-76, -42, -242, -213],
      moves: [
        [m(HV, 0.92, 32)],
        [m(SL, 0.68, 22), m(HV, 0.8, 32)],
        [pSweep(0.8, 26)],
      ],
      moves2: [
        [pSlam(0.84, 40, 6)],
        [pSweep(0.7, 28), m(HV, 0.72, 36)],
        [m(SL, 0.54, 24), m(SR, 0.36, 24), pSlam(0.82, 38, 6)],
      ],
    },
    tactics: {
      slamWave: true,
      armorTag: true,
      phase2Msg: 'ريوزو — المرحلة 2: نصل الإعدام الأحمر!',
      phase2Color: 0xe63228,
    },
    loot: {
      uni: ['نصل مقصلة كاغاريبي', 'ضرر الفأس المحمّل +20٪'],
      sp: 2,
      seed: 1,
      sen: 360,
      iron: 4,
      mat: 1,
      extra: [['amber', 1]],
    },
    resist: { burn: 0.45, poison: 1.15, terror: 0.65, lightning: 1.35 },
    atkStatus: { peril: { kind: 'burn', amount: 36 } },
    loreTitle: 'جلّاد الزقاق الشرقي',
    loreSubtitle: 'إعدامات ريوزو',
    loreText: 'أوكلت لريوزو مهمة إعدام المنشقين الفارّين من حصن تيتسوموري عبر الزقاق المحترق.',
    arenaCol: 0x361e1e,
    arenaAccent: 0xd94838,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 8. YUKITSUME PEAKS (قمم يوكيتسومي)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mb_yukitsume_frost',
    regionId: 'yukitsume_peaks',
    regionName: 'قمم يوكيتسومي',
    name: 'هيوغا — فارس الصقيع الأزلي',
    title: 'هيوغا (الحربة الجليدية والترس)',
    weaponLabel: 'حربة جليدية + ترس الصقيع',
    weaponStyle: 'halberd_shield',
    icon: '氷',
    x: 258,
    homeY: 7.0,
    z: -492,
    arena: [240, 274, -509, -476],
    xp: 340,
    enemy: {
      n: 'هيوغا — فارس الصقيع الأزلي',
      tip: 'حربة طويلة مع درع ثقيل: حطّم الدرع بالفأس أو طعنات ميكيري!',
      hp: 245,
      pm: 0.56,
      len: [0.6, 2.35],
      reach: 2.75,
      spd: 2.7,
      col: 0x243b4c,
      sc: 1.3,
      guard: 6,
      lives: 2,
      elite: 1,
      miniBoss: true,
      regionId: 'yukitsume_peaks',
      weaponStyle: 'halberd_shield',
      puppeteerEligible: false,
      weapon: 'spear',
      arena: [240, 274, -509, -476],
      moves: [
        [m(TH, 0.58, 20), pThrust(0.78, 28, 7.5)],
        [m(SL, 0.58, 20), m(OH, 0.52, 24)],
        [pSweep(0.78, 25)],
      ],
      moves2: [
        [m(SL, 0.48, 21), m(TH, 0.4, 21), pThrust(0.7, 30, 8.5)],
        [pSlam(0.84, 36, 6), pSweep(0.68, 26)],
        [pBolt(0.92, 34, 6)],
      ],
    },
    tactics: {
      hasShield: true,
      armorTag: true,
      phase2Msg: 'هيوغا — المرحلة 2: انكسار جليد القمة!',
      phase2Color: 0x62d8ff,
    },
    loot: {
      mem: 'ذكرى معركة هيوغا',
      memKind: 'battle',
      memNote: 'انضباط فارس الجليد الذي حمى القمم الجبلية.',
      uni: ['نصل الصقيع المنقوش', 'مقاومة التسمم والاحتراق +15٪'],
      sp: 3,
      bead: 1,
      sen: 420,
      iron: 4,
      mat: 1,
      rareMat: 'amber',
      matQty: 1,
    },
    resist: { burn: 1.55, poison: 0.8, terror: 0.5, lightning: 1.3 },
    atkStatus: { peril: { kind: 'lightning', amount: 42 } },
    loreTitle: 'فرسان الجبل الأبيض',
    loreSubtitle: 'هيوغا وسويجين',
    loreText: 'حرس الفارس هيوغا الممرات الثلجية الغربية، بينما هيمن تينغو القمم سويجين على القرية الجبلية بأجنحته السوداء.',
    arenaCol: 0x2c4252,
    arenaAccent: 0x76d6ff,
  },
  {
    id: 'mb_yukitsume_tengu',
    regionId: 'yukitsume_peaks',
    regionName: 'قمم يوكيتسومي',
    name: 'سويجين — تينغو القمم البيضاء',
    title: 'سويجين (أوداتشي الأجنحة السوداء)',
    weaponLabel: 'أوداتشي تينغو طويل + قفزات جوية',
    weaponStyle: 'tengu_odachi',
    icon: '天',
    x: 474,
    homeY: 7.0,
    z: -468,
    arena: [459, 489, -484, -453],
    xp: 350,
    enemy: {
      n: 'سويجين — تينغو القمم البيضاء',
      tip: 'ينقض من الهواء بضربات سريعة! أسقطه في الجو بالشوريكن أو الضربة القاضية الجوية!',
      hp: 225,
      pm: 0.72,
      len: [0.28, 1.85],
      reach: 2.55,
      spd: 3.9,
      col: 0x281c22,
      sc: 1.2,
      guard: 4,
      lives: 2,
      elite: 1,
      miniBoss: true,
      antiAir: true,
      regionId: 'yukitsume_peaks',
      weaponStyle: 'tengu_odachi',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [459, 489, -484, -453],
      moves: [
        [m(SL, 0.45, 18, { lunge: 5 }), m(SR, 0.28, 18, { lunge: 4 }), m(OH, 0.46, 24)],
        [pSweep(0.64, 24), pThrust(0.68, 28, 8.5)],
      ],
      moves2: [
        [m(SL, 0.4, 20, { lunge: 6 }), m(OH, 0.4, 25), pBolt(0.88, 36, 7)],
        [pThrust(0.64, 30, 9), pSweep(0.6, 26)],
      ],
    },
    tactics: {
      leapChance: 0.45,
      sidestepChance: 0.4,
      nimbleTag: true,
      phase2Msg: 'سويجين — المرحلة 2: عاصفة أجنحة التينغو!',
      phase2Color: 0xe64a3a,
    },
    loot: {
      uni: ['قناع التينغو المجنّح', 'ضرر الهجمات الجوية +18٪'],
      sp: 3,
      seed: 1,
      sen: 440,
      iron: 3,
      mat: 1,
      extra: [['essence', 1], ['moon', 1]],
    },
    resist: { burn: 1.25, poison: 0.65, terror: 0.5, lightning: 1.25 },
    atkStatus: { peril: { kind: 'lightning', amount: 45 } },
    loreTitle: 'روح الجبل المجنّحة',
    loreSubtitle: 'أسطورة سويجين',
    loreText: 'ارتدى سويجين قناع التينغو الطويل ودرّب سيافي الجبل على القفز بين المنحدرات والانقضاض من السماء.',
    arenaCol: 0x36242a,
    arenaAccent: 0xf06250,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 9. KOKUEN DEPTHS (أعماق كوكوين)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mb_kokuen_censer',
    regionId: 'kokuen_depths',
    regionName: 'أعماق كوكوين',
    name: 'موكو — كاهن المبخرة الأبدي',
    title: 'موكو (عصا المبخرة الملعونة)',
    weaponLabel: 'عصا مبخرة حديدية + موجات رعب',
    weaponStyle: 'censer',
    icon: '香',
    x: 66,
    homeY: -3.0,
    z: -504,
    arena: [50, 82, -520, -487],
    xp: 360,
    enemy: {
      n: 'موكو — كاهن المبخرة الأبدي',
      tip: 'ينشر كرات وموجات رعب قاتلة! استخدم اللهب اللازوردي أو مظلة الليلك أو مُسكّن الرعب!',
      hp: 220,
      pm: 0.72,
      len: [0.4, 2.05],
      reach: 2.55,
      spd: 2.85,
      col: 0x2e1842,
      sc: 1.22,
      guard: 4,
      lives: 2,
      elite: 1,
      miniBoss: true,
      regionId: 'kokuen_depths',
      weaponStyle: 'censer',
      puppeteerEligible: false,
      weapon: 'spear',
      arena: [50, 82, -520, -487],
      moves: [
        [m(SL, 0.56, 18), m(OH, 0.5, 22)],
        [pSweep(0.74, 24)],
        [pThrust(0.8, 26, 7)],
      ],
      moves2: [
        [m(SL, 0.48, 20), m(SR, 0.3, 20), pSweep(0.66, 26)],
        [pSlam(0.86, 32, 5.5), pThrust(0.7, 28, 7.5)],
      ],
    },
    tactics: {
      rangedKind: 'orb',
      rangedMinDist: 4.5,
      rangedMaxDist: 19,
      rangedCd: [3.0, 4.2],
      terrorWave: true,
      spiritTag: true,
      malEligible: true,
      phase2Msg: 'موكو — المرحلة 2: بخور الأرواح الساقطة!',
      phase2Color: 0xcc64ff,
    },
    loot: {
      uni: ['مبخرة الأرواح الساكنة', 'مقاومة الرعب +30٪ وتقليص تراكمه'],
      sp: 3,
      bead: 1,
      sen: 460,
      iron: 3,
      mat: 1,
      extra: [['pacify', 3], ['essence', 1]],
    },
    resist: { burn: 0.55, poison: 0.25, terror: 0.0, lightning: 0.75 },
    atkStatus: { normal: { kind: 'terror', amount: 26 }, peril: { kind: 'terror', amount: 46 } },
    loreTitle: 'كهنة سراديب كوكوين',
    loreSubtitle: 'موكو وزيتسوبو',
    loreText: 'حافظ الكاهن موكو على مبخرة الأرواح عند الختم الشرقي، فيما وقف الحارس الأعمى زيتسوبو بسيفه الحجري الضخم أمام المقبرة الملكية في الغرب.',
    arenaCol: 0x321c44,
    arenaAccent: 0xc26aff,
  },
  {
    id: 'mb_kokuen_sentinel',
    regionId: 'kokuen_depths',
    regionName: 'أعماق كوكوين',
    name: 'زيتسوبو — حارس التابوت الأعمى',
    title: 'زيتسوبو (سيف الأوبسيديان العظيم)',
    weaponLabel: 'سيف تابوت عظيم من الأوبسيديان',
    weaponStyle: 'greatsword',
    icon: '棺',
    x: -318,
    homeY: -6.0,
    z: -378,
    arena: [-334, -302, -396, -360],
    xp: 380,
    enemy: {
      n: 'زيتسوبو — حارس التابوت الأعمى',
      tip: 'سيف أوبسيديان ثقيل بمدى مدمّر: صدّ بإيقاع وراوغ قفزاته الساحقة!',
      hp: 265,
      pm: 0.52,
      len: [0.3, 2.2],
      reach: 2.85,
      spd: 2.55,
      col: 0x1a1922,
      sc: 1.38,
      guard: 4,
      lives: 2,
      elite: 1,
      miniBoss: true,
      regionId: 'kokuen_depths',
      weaponStyle: 'greatsword',
      puppeteerEligible: false,
      weapon: 'oni',
      arena: [-334, -302, -396, -360],
      moves: [
        [m(SL, 0.65, 24), m(SR, 0.45, 24)],
        [m(HV, 0.92, 34)],
        [pSweep(0.8, 28)],
      ],
      moves2: [
        [pSlam(0.84, 42, 6.5)],
        [m(SL, 0.54, 24), m(SR, 0.34, 24), pSlam(0.8, 38, 6)],
        [pThrust(0.76, 32, 8)],
      ],
    },
    tactics: {
      slamWave: true,
      armorTag: true,
      spiritTag: true,
      malEligible: true,
      phase2Msg: 'زيتسوبو — المرحلة 2: غضب حارس التابوت الملكي!',
      phase2Color: 0x9048e8,
    },
    loot: {
      mem: 'ذكرى معركة زيتسوبو',
      memKind: 'battle',
      memNote: 'ولاء الحارس الأعمى الذي صان التابوت الملكي في الظلام.',
      uni: ['شظية الأوبسيديان الأسود', 'ضرر الكاتانا والتقنيات +8٪ ضد الزعماء'],
      sp: 3,
      sen: 490,
      iron: 4,
      mat: 1,
      rareMat: 'amber',
      matQty: 1,
    },
    resist: { burn: 0.45, poison: 0.2, terror: 0.0, lightning: 1.25 },
    atkStatus: { normal: { kind: 'terror', amount: 22 }, peril: { kind: 'terror', amount: 40 } },
    loreTitle: 'سرداب الأباطرة الأعمى',
    loreSubtitle: 'قصة زيتسوبو',
    loreText: 'أقسم زيتسوبو ألّا يرى نور الشمس ما لم يسقط الغازي، وحمل سيف المقبرة الضخم قرونًا في ظلمة كوكوين.',
    arenaCol: 0x24202c,
    arenaAccent: 0x8e5ce0,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 10. TSUKISHIRO DOMINION (إمارة تسوكيشيرو الإمبراطورية)
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'mb_tsukishiro_twinblade',
    regionId: 'tsukishiro_dominion',
    regionName: 'إمارة تسوكيشيرو الإمبراطورية',
    name: 'شيزوكو — مبارزة النبل والرمح',
    title: 'شيزوكو (ناغيناتا الكرز + واكيزاشي)',
    weaponLabel: 'ناغيناتا زهرية + واكيزاشي جانبي',
    weaponStyle: 'blossom_naginata',
    icon: '桜',
    x: -342,
    homeY: 1.6,
    z: -726,
    arena: [-358, -324, -742, -708],
    xp: 390,
    enemy: {
      n: 'شيزوكو — مبارزة النبل والرمح',
      tip: 'مبارزة متقنة تجمع بين مدى الناغيناتا وسرعة الواكيزاشي: صدّ بإيقاع وراقب المسح!',
      hp: 240,
      pm: 0.68,
      len: [0.35, 2.05],
      reach: 2.55,
      spd: 3.75,
      col: 0x6c1d30,
      sc: 1.15,
      guard: 5,
      lives: 2,
      elite: 1,
      miniBoss: true,
      antiAir: true,
      regionId: 'tsukishiro_dominion',
      weaponStyle: 'blossom_naginata',
      puppeteerEligible: false,
      weapon: 'dual',
      arena: [-358, -324, -742, -708],
      moves: [
        [m(SL, 0.48, 17), m(SLm, 0.22, 16), m(OH, 0.44, 22)],
        [pThrust(0.7, 28, 8), pSweep(0.64, 24)],
        [m(DUAL_X, 0.5, 22)],
      ],
      moves2: [
        [m(SL, 0.4, 18), m(SLm, 0.18, 18), m(SR, 0.22, 18), m(DUAL_X, 0.44, 24), pThrust(0.64, 30, 8.5)],
        [pSweep(0.58, 26), m(OHm, 0.36, 22), pSlam(0.78, 34, 6)],
      ],
    },
    tactics: {
      sidestepChance: 0.44,
      leapChance: 0.3,
      nimbleTag: true,
      phase2Msg: 'شيزوكو — المرحلة 2: رقصة زهر الكرز القاتلة!',
      phase2Color: 0xf496c2,
    },
    loot: {
      uni: ['بتلة الكرز الفولاذية', 'سرعة تجدّد القدرة والتحرك عند الصد +15٪'],
      artUnlock: 'sakura_dance',
      sp: 3,
      bead: 1,
      sen: 520,
      iron: 4,
      mat: 1,
      extra: [['silk', 3], ['essence', 1]],
    },
    resist: { burn: 1.0, poison: 0.5, terror: 0.45, lightning: 1.2 },
    atkStatus: {},
    loreTitle: 'حرس حدائق القصر الغربي',
    loreSubtitle: 'المبارزة شيزوكو',
    loreText: 'كانت شيزوكو حارسة الجناح الغربي الإمبراطوري في تسوكيشيرو، وعُرفت بدمجها النادر بين الناغيناتا الطويلة وخنجر الواكيزاشي.',
    arenaCol: 0x5c1e2e,
    arenaAccent: 0xf496c2,
  },
  {
    id: 'mb_tsukishiro_dragon',
    regionId: 'tsukishiro_dominion',
    regionName: 'إمارة تسوكيشيرو الإمبراطورية',
    name: 'دايغو — قائد الحرس الإمبراطوري',
    title: 'دايغو (أوداتشي التنين الرعدي)',
    weaponLabel: 'أوداتشي التنين الإمبراطوري + صواعق البرق',
    weaponStyle: 'dragon_odachi',
    icon: '龍',
    x: 342,
    homeY: 1.6,
    z: -774,
    arena: [326, 362, -792, -754],
    xp: 420,
    enemy: {
      n: 'دايغو — قائد الحرس الإمبراطوري',
      tip: 'أقوى قادة الشوغون: صدّ سلاسل السيف الطويل وأعد صواعق التنين من الجو!',
      hp: 270,
      pm: 0.54,
      len: [0.25, 1.95],
      reach: 2.65,
      spd: 3.4,
      col: 0x481a18,
      sc: 1.32,
      guard: 4,
      lives: 2,
      elite: 1,
      miniBoss: true,
      antiAir: true,
      regionId: 'tsukishiro_dominion',
      weaponStyle: 'dragon_odachi',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [326, 362, -792, -754],
      moves: [
        [m(SL, 0.5, 20), m(SR, 0.28, 20), m(OH, 0.45, 26)],
        [pThrust(0.72, 30, 8), pSweep(0.64, 26)],
        [pBolt(0.95, 38, 6)],
      ],
      moves2: [
        [m(SL, 0.42, 22), m(SR, 0.22, 22), m(SL, 0.24, 22), pSlam(0.8, 38, 6.5)],
        [pBolt(0.84, 42, 7), pThrust(0.66, 32, 8.5)],
        [pSweep(0.6, 28), m(HV, 0.72, 36)],
      ],
    },
    tactics: {
      rangedKind: 'bolt',
      rangedMinDist: 5.0,
      rangedMaxDist: 20,
      rangedCd: [3.4, 4.6],
      sidestepChance: 0.35,
      armorTag: true,
      malEligible: true,
      phase2Msg: 'دايغو — المرحلة 2: زئير أوداتشي التنين الإمبراطوري!',
      phase2Color: 0xffc838,
    },
    loot: {
      mem: 'ذكرى معركة دايغو',
      memKind: 'battle',
      memNote: 'مبارزة شرفية مع قائد الحرس الإمبراطوري أمام أسوار القصر.',
      uni: ['ختم التنين الإمبراطوري', 'زيادة ضرر الفنون القتالية +12٪'],
      sp: 3,
      sen: 580,
      iron: 5,
      mat: 2,
      rareMat: 'amber',
      matQty: 1,
      extra: [['tear', 1]],
    },
    resist: { burn: 0.65, poison: 0.75, terror: 0.35, lightning: 0.35 },
    atkStatus: { normal: { kind: 'lightning', amount: 22 }, peril: { kind: 'lightning', amount: 88 } },
    loreTitle: 'قائد الحرس الإمبراطوري',
    loreSubtitle: 'الولاء الأعمى لدايغو',
    loreText: 'حمل دايغو سيف أوداتشي التنين الإمبراطوري لحماية الجناح الشرقي لتسوكيشيرو، متقنًا صواعق التنين التي لا تصدّها إلا القفزة القاطعة.',
    arenaCol: 0x4e1a1a,
    arenaAccent: 0xffc842,
  },
];

export const ALL_MINI_BOSSES: MiniBossDef[] = [...MINI_BOSSES, ...POST_BOSS_MINI_BOSSES];

export const MINI_BOSS_MAP: Record<string, MiniBossDef> = ALL_MINI_BOSSES.reduce(
  (acc, mb) => {
    acc[mb.id] = mb;
    return acc;
  },
  {} as Record<string, MiniBossDef>
);

export const isMiniBoss = (type: string): boolean => Boolean(MINI_BOSS_MAP[type]);

export function registerMiniBosses(TY: Record<string, EnemyType>): void {
  for (const mb of ALL_MINI_BOSSES) {
    TY[mb.id] = mb.enemy;
  }
}

export interface MiniBossModelResult {
  legs: T.Group[];
  arms: { s: T.Group; e: T.Group }[];
  sw: T.Group;
  sw2: T.Group | null;
  shieldMesh?: T.Object3D;
  bowMesh?: T.Object3D;
  haloMesh?: T.Object3D;
  beadsGroup?: T.Group;
  aimLine?: T.Line;
}

/**
 * Builds bespoke 3D armor, silhouettes, and distinct weapon models for each of the 20 Mini-Bosses.
 */
export function buildMiniBossModel(
  w: WorldCtx,
  S: T.Scene,
  mb: MiniBossDef,
  b: T.Group,
  g: T.Group
): MiniBossModelResult {
  const { box, cyl, add, M } = w;
  const style = mb.weaponStyle;
  const col = mb.enemy.col;
  const gold = 0xc89a42;
  const steel = 0xcad6e2;
  const dark = 0x161820;

  // Legs
  const legW = style === 'kanabo' || style === 'greataxe' || style === 'greatsword' || style === 'anchor' ? 0.19 : 0.15;
  const legs = [-0.18, 0.18].map((lx) => {
    const l = new T.Group();
    l.position.set(lx, 0.95, 0);
    b.add(l);
    cyl(l, legW, legW * 0.62, 0.95, dark, 0, -0.47, 0);
    box(l, legW * 1.15, 0.28, 0.08, col, 0, -0.58, 0.11); // shin greave
    return l;
  });

  // Torso & Head
  const wideChest = style === 'kanabo' || style === 'greataxe' || style === 'anchor' || style === 'odachi_shield' || style === 'halberd_shield';
  box(b, wideChest ? 0.68 : 0.56, 0.78, wideChest ? 0.44 : 0.36, col, 0, 1.38, 0);
  box(b, wideChest ? 0.7 : 0.58, 0.1, wideChest ? 0.46 : 0.38, gold, 0, 1.05, 0); // waist belt
  add(b, new T.SphereGeometry(0.17, 9, 7), M(style === 'censer' || style === 'tengu_odachi' ? 0x8e3828 : 0x5c4638), 0, 1.94, 0);

  let shieldMesh: T.Object3D | undefined;
  let bowMesh: T.Object3D | undefined;
  let haloMesh: T.Object3D | undefined;
  let beadsGroup: T.Group | undefined;
  let aimLine: T.Line | undefined;

  // Distinct Headgear & Armor Details per Boss Style
  if (style === 'naginata') {
    box(b, 0.36, 0.08, 0.38, 0xd8a84a, 0, 2.02, 0); // headband
    box(b, 0.14, 0.52, 0.05, 0xb82e28, 0, 1.46, -0.22); // crimson back ribbon
    for (const s of [-1, 1]) box(b, 0.24, 0.2, 0.38, 0x8a2e22, s * 0.41, 1.72, 0); // sode pauldrons
  } else if (style === 'scythe') {
    cyl(b, 0, 0.54, 0.22, 0x3b2f1d, 0, 2.15, 0, 10); // wide torn straw kasa
    box(b, 0.52, 0.72, 0.06, 0x1a2218, 0, 1.36, -0.22); // tattered cloak
  } else if (style === 'kanabo') {
    cyl(b, 0.22, 0.28, 0.18, 0x221b18, 0, 2.08, 0, 10); // heavy kabuto
    for (const s of [-1, 1]) {
      box(b, 0.05, 0.36, 0.05, 0xd8c8a0, s * 0.15, 2.26, 0.06).rotation.z = -s * 0.5; // ox horns
      box(b, 0.3, 0.22, 0.46, 0x4b3828, s * 0.46, 1.74, 0); // heavy bear pauldrons
    }
  } else if (style === 'greatbow') {
    cyl(b, 0.08, 0.28, 0.3, 0x1b2e1e, 0, 2.1, -0.02, 8); // hunter hood
    cyl(b, 0.09, 0.08, 0.68, 0x4e3a20, -0.22, 1.56, -0.24, 6).rotation.z = -0.35; // arrow quiver
    for (const k of [-0.04, 0, 0.04]) box(b, 0.02, 0.2, 0.02, 0x70f080, -0.32 + k, 1.92, -0.24); // venom fletching
    const bw = new T.Group();
    bw.position.set(-0.24, 1.46, 0.44);
    b.add(bw);
    add(bw, new T.TorusGeometry(0.68, 0.04, 6, 16, Math.PI), M(0x4b3018), 0, 0, 0).rotation.z = -Math.PI / 2;
    box(bw, 0.015, 1.35, 0.015, 0xe8e2d0, 0, 0, -0.02);
    bowMesh = bw;
    const lineGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, 1)]);
    aimLine = new T.Line(lineGeo, new T.LineBasicMaterial({ color: 0x52ff78, transparent: true, opacity: 0.82 }));
    aimLine.visible = false;
    S.add(aimLine);
  } else if (style === 'cannon') {
    cyl(b, 0.2, 0.25, 0.16, 0x2c201a, 0, 2.08, 0, 8);
    box(b, 0.44, 0.56, 0.26, 0x583c28, 0, 1.46, -0.28); // gunpowder pack
    cyl(b, 0.08, 0.08, 0.42, 0xb87834, 0.14, 1.66, -0.36, 8); // brass powder flask
  } else if (style === 'odachi_shield' || style === 'halberd_shield') {
    const helmCol = style === 'halberd_shield' ? 0x3b586e : 0x3b4452;
    cyl(b, 0.21, 0.28, 0.22, helmCol, 0, 2.08, 0, 10);
    for (const s of [-1, 1]) box(b, 0.26, 0.22, 0.42, helmCol, s * 0.45, 1.74, 0);
    box(b, 0.04, 0.34, 0.04, style === 'halberd_shield' ? 0x76e0ff : gold, 0, 2.26, 0.14);
    const shd = new T.Group();
    shd.position.set(-0.38, 1.32, 0.38);
    b.add(shd);
    box(shd, 0.58, 0.94, 0.1, style === 'halberd_shield' ? 0x2b4b62 : 0x363e4a, 0, 0, 0);
    box(shd, 0.1, 0.96, 0.12, style === 'halberd_shield' ? 0x76e0ff : gold, 0, 0, 0.01);
    box(shd, 0.6, 0.1, 0.12, style === 'halberd_shield' ? 0x76e0ff : gold, 0, 0.14, 0.01);
    shieldMesh = shd;
  } else if (style === 'fist') {
    cyl(b, 0.18, 0.2, 0.1, 0x3a2a1a, 0, 2.02, 0, 8); // monk skullcap
    const bg = new T.Group();
    bg.position.set(0, 1.48, 0);
    b.add(bg);
    beadsGroup = bg;
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI * 2) / 8;
      add(bg, new T.SphereGeometry(0.065, 6, 5), M(0xc88a38), Math.cos(ang) * 0.42, Math.sin(ang * 2) * 0.1, Math.sin(ang) * 0.42);
    }
  } else if (style === 'tessen') {
    box(b, 0.24, 0.08, 0.22, gold, 0, 2.12, 0); // silver shrine crown
    box(b, 0.58, 0.48, 0.4, 0x8e2444, 0, 0.72, 0); // hakama skirt
    box(b, 0.16, 0.52, 0.05, 0xc864ff, 0, 1.46, -0.22);
  } else if (style === 'anchor') {
    cyl(b, 0.24, 0.34, 0.16, 0x162430, 0, 2.1, 0, 6); // naval hat
    for (const s of [-1, 1]) box(b, 0.28, 0.18, 0.42, 0x26485c, s * 0.46, 1.72, 0);
  } else if (style === 'trident') {
    for (const s of [-1, 0, 1]) box(b, 0.03, 0.26, 0.03, 0x5ce8ff, s * 0.1, 2.2, 0.05, 0x1888cc); // coral crown
    const halo = new T.Mesh(
      new T.TorusGeometry(0.48, 0.03, 6, 20),
      new T.MeshStandardMaterial({ color: 0x5ce8ff, emissive: 0x1e90e8, emissiveIntensity: 1.5 })
    );
    halo.position.set(0, 1.85, -0.24);
    b.add(halo);
    haloMesh = halo;
  } else if (style === 'kusarigama' || style === 'tonfa') {
    cyl(b, 0, 0.48, 0.24, style === 'tonfa' ? 0x3b5836 : 0x1a2822, 0, 2.14, 0, 10);
    box(b, 0.22, 0.1, 0.06, 0x14181a, 0, 1.88, 0.14); // shinobi mask
  } else if (style === 'flail') {
    cyl(b, 0.2, 0.26, 0.2, 0x2c1410, 0, 2.08, 0, 10);
    for (const s of [-1, 1]) add(b, new T.SphereGeometry(0.11, 7, 5), M(0xff6a20, 0xaa2800), s * 0.34, 1.1, 0.12); // fire pots
  } else if (style === 'greataxe') {
    cyl(b, 0.22, 0.27, 0.24, 0x201818, 0, 2.08, 0, 8); // iron executioner hood
    box(b, 0.26, 0.14, 0.08, 0x181414, 0, 1.93, 0.16);
  } else if (style === 'tengu_odachi') {
    box(b, 0.06, 0.06, 0.22, 0xb82820, 0, 1.92, 0.22); // iconic Tengu nose!
    for (const s of [-1, 1]) {
      const wing = box(b, 0.62, 0.92, 0.06, 0x16161c, s * 0.48, 1.52, -0.26);
      wing.rotation.z = s * 0.36;
      wing.rotation.y = -s * 0.3;
    }
  } else if (style === 'censer') {
    cyl(b, 0.16, 0.28, 0.32, 0x241236, 0, 2.1, 0, 8);
    const halo = new T.Mesh(
      new T.TorusGeometry(0.5, 0.032, 6, 20),
      new T.MeshStandardMaterial({ color: 0xcc64ff, emissive: 0x8a1fe8, emissiveIntensity: 1.6 })
    );
    halo.position.set(0, 1.92, -0.24);
    b.add(halo);
    haloMesh = halo;
  } else if (style === 'greatsword') {
    cyl(b, 0.2, 0.25, 0.26, 0x22202c, 0, 2.08, 0, 8);
    box(b, 0.32, 0.09, 0.12, 0x9888b8, 0, 1.94, 0.12); // blindfold iron band
    box(b, 0.56, 0.96, 0.05, 0x16141c, 0, 1.24, -0.23); // burial cape
  } else if (style === 'blossom_naginata') {
    box(b, 0.05, 0.28, 0.05, 0xf496c2, 0, 2.22, 0.12, 0x8a2858); // blossom crest
    for (const s of [-1, 1]) box(b, 0.22, 0.16, 0.36, 0x8c2844, s * 0.4, 1.72, 0);
  } else if (style === 'dragon_odachi') {
    cyl(b, 0.21, 0.27, 0.18, 0x1a1414, 0, 2.08, 0, 10);
    for (const s of [-1, 1]) {
      box(b, 0.04, 0.48, 0.04, 0xffd24a, s * 0.16, 2.34, 0.05, 0x7a4a00).rotation.z = -s * 0.55; // golden dragon horns
      box(b, 0.28, 0.2, 0.44, 0x78201c, s * 0.44, 1.75, 0);
    }
    const bg = new T.Group();
    bg.position.set(0, 1.56, 0);
    b.add(bg);
    beadsGroup = bg;
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI * 2) / 6;
      add(bg, new T.SphereGeometry(0.075, 6, 5), M(0xffe066, 0xc88010), Math.cos(ang) * 0.72, Math.sin(ang * 2) * 0.14, Math.sin(ang) * 0.72);
    }
  }

  // Eyes
  const eyeCol = mb.tactics.phase2Color || 0xff3020;
  for (const e of [-0.06, 0.06]) box(b, 0.045, 0.032, 0.02, eyeCol, e, 1.94, 0.168, eyeCol);

  // Arms
  const arms = [-0.42, 0.42].map((ax) => {
    const sh = new T.Group();
    sh.position.set(ax, 1.66, 0);
    b.add(sh);
    cyl(sh, 0.095, 0.075, 0.4, col, 0, -0.2, 0);
    const e = new T.Group();
    e.position.y = -0.38;
    sh.add(e);
    cyl(e, 0.075, 0.06, 0.36, dark, 0, -0.18, 0);
    return { s: sh, e };
  });

  // 20 Distinct Bespoke Weapons
  let sw = new T.Group();
  let sw2: T.Group | null = null;
  g.add(sw);

  const miniSwordMesh = (parent: T.Object3D) => {
    const sg = new T.Group();
    parent.add(sg);
    box(sg, 0.05, 0.05, 0.3, 0x1c1c22, 0, 0, 0);
    box(sg, 0.14, 0.14, 0.03, 0xa8884a, 0, 0, 0.17);
    box(sg, 0.02, 0.065, 1.05, 0xc8d2dc, 0, 0, 0.71, 0x1a2028);
    return sg;
  };

  if (style === 'naginata' || style === 'blossom_naginata') {
    const shaftCol = style === 'blossom_naginata' ? 0x62182c : 0x422618;
    const edgeCol = style === 'blossom_naginata' ? 0xf8c6dc : steel;
    box(sw, 0.05, 0.05, 2.25, shaftCol, 0, 0, 0.65);
    box(sw, 0.12, 0.12, 0.04, gold, 0, 0, 1.75);
    box(sw, 0.024, 0.12, 0.65, edgeCol, 0, 0.02, 2.08, 0x262028);
    if (style === 'blossom_naginata') {
      sw2 = miniSwordMesh(g); // offhand Wakizashi
      sw2.scale.set(0.85, 0.85, 0.68);
    }
  } else if (style === 'scythe') {
    box(sw, 0.055, 0.055, 2.3, 0x2a2016, 0, 0, 0.72);
    box(sw, 0.03, 0.14, 0.78, steel, 0, 0.34, 1.76, 0x162214).rotation.x = 0.62;
    box(sw, 0.024, 0.1, 0.44, steel, 0, 0.62, 1.48, 0x223820).rotation.x = 1.25;
  } else if (style === 'kanabo') {
    cyl(sw, 0.07, 0.045, 0.65, 0x2b1e14, 0, 0, 0.15, 8).rotation.x = Math.PI / 2;
    cyl(sw, 0.15, 0.09, 1.75, 0x3b4048, 0, 0, 1.25, 8).rotation.x = Math.PI / 2;
    for (let k = 0; k < 4; k++) {
      box(sw, 0.34, 0.05, 0.05, 0x8a94a2, 0, 0, 0.85 + k * 0.32);
      box(sw, 0.05, 0.34, 0.05, 0x8a94a2, 0, 0, 0.85 + k * 0.32);
    }
  } else if (style === 'greatbow') {
    sw = miniSwordMesh(g); // Kodachi sideblade
    sw.scale.set(0.9, 0.9, 0.76);
  } else if (style === 'cannon') {
    cyl(sw, 0.12, 0.1, 1.55, 0x2c3038, 0, 0, 0.95, 10).rotation.x = Math.PI / 2;
    cyl(sw, 0.14, 0.14, 0.18, gold, 0, 0, 1.65, 10).rotation.x = Math.PI / 2;
    box(sw, 0.03, 0.1, 0.5, steel, 0, -0.1, 1.72, 0x281c18); // bayonet blade
  } else if (style === 'odachi_shield' || style === 'tengu_odachi' || style === 'dragon_odachi') {
    const bladeLen = style === 'dragon_odachi' ? 1.55 : 1.45;
    const em = style === 'dragon_odachi' ? 0x886210 : style === 'tengu_odachi' ? 0x621818 : 0x1a2028;
    box(sw, 0.06, 0.06, 0.45, 0x1c181e, 0, 0, 0);
    box(sw, 0.18, 0.18, 0.035, gold, 0, 0, 0.24);
    box(sw, 0.025, 0.085, bladeLen, steel, 0, 0, 0.24 + bladeLen * 0.52, em);
  } else if (style === 'fist') {
    box(sw, 0.22, 0.22, 0.34, 0xc89a42, 0, 0, 0.35, 0x3a2408); // brass iron-knuckle gauntlet
    sw2 = new T.Group();
    g.add(sw2);
    box(sw2, 0.22, 0.22, 0.34, 0xc89a42, 0, 0, 0.35, 0x3a2408);
  } else if (style === 'tessen') {
    const fanMat = (gGrp: T.Group) => {
      box(gGrp, 0.025, 0.26, 0.58, 0x5c2068, 0, 0, 0.42, 0x2c0e38);
      box(gGrp, 0.032, 0.28, 0.08, gold, 0, 0, 0.68);
    };
    fanMat(sw);
    sw2 = new T.Group();
    g.add(sw2);
    fanMat(sw2);
  } else if (style === 'anchor') {
    box(sw, 0.09, 0.09, 2.05, 0x22303c, 0, 0, 0.85);
    box(sw, 0.12, 0.78, 0.22, 0x425868, 0, 0, 1.85);
    box(sw, 0.1, 0.28, 0.46, 0x7090a8, 0, 0.42, 1.65).rotation.x = 0.45;
    box(sw, 0.1, 0.28, 0.46, 0x7090a8, 0, -0.42, 1.65).rotation.x = -0.45;
  } else if (style === 'trident') {
    box(sw, 0.05, 0.05, 2.2, 0x16384e, 0, 0, 0.68);
    box(sw, 0.03, 0.08, 0.55, 0x78f0ff, 0, 0, 1.98, 0x1888cc);
    for (const s of [-1, 1]) box(sw, 0.025, 0.06, 0.42, 0x78f0ff, 0, s * 0.16, 1.88, 0x1888cc);
  } else if (style === 'kusarigama') {
    box(sw, 0.04, 0.04, 0.52, 0x262820, 0, 0, 0.18);
    box(sw, 0.022, 0.09, 0.44, steel, 0, 0.18, 0.44, 0x184428).rotation.x = 0.85;
    sw2 = new T.Group();
    g.add(sw2);
    box(sw2, 0.025, 0.025, 0.85, 0x56606a, 0, 0, 0.42);
    add(sw2, new T.DodecahedronGeometry(0.15), M(0x3a4048), 0, 0, 0.9); // iron chain weight
  } else if (style === 'tonfa') {
    const mkTonfa = (tg: T.Group) => {
      box(tg, 0.075, 0.075, 0.82, 0x3b4840, 0, 0, 0.35);
      box(tg, 0.06, 0.22, 0.06, 0x7ae2b0, 0, -0.1, 0.12, 0x165438);
    };
    mkTonfa(sw);
    sw2 = new T.Group();
    g.add(sw2);
    mkTonfa(sw2);
  } else if (style === 'flail') {
    box(sw, 0.06, 0.06, 1.25, 0x2c1a12, 0, 0, 0.5);
    add(sw, new T.SphereGeometry(0.24, 9, 7), M(0xff6218, 0xd83200), 0, 0, 1.55); // blazing meteor head
  } else if (style === 'greataxe') {
    box(sw, 0.08, 0.08, 2.15, 0x281e1a, 0, 0, 0.82);
    box(sw, 0.04, 0.72, 0.56, steel, 0, 0.18, 1.78, 0x3c1818);
  } else if (style === 'halberd_shield') {
    box(sw, 0.055, 0.055, 2.4, 0x2c3c48, 0, 0, 0.72);
    box(sw, 0.03, 0.12, 0.45, 0x90e0ff, 0, 0, 2.08, 0x1c6890);
    box(sw, 0.03, 0.38, 0.26, 0x76c8ec, 0, 0.18, 1.78, 0x185878);
  } else if (style === 'censer') {
    box(sw, 0.055, 0.055, 2.1, 0x2e1e3c, 0, 0, 0.65);
    add(sw, new T.OctahedronGeometry(0.24), M(0xc864ff, 0x8e1de8), 0, -0.05, 1.85);
    add(sw, new T.TorusGeometry(0.32, 0.03, 6, 14), M(gold), 0, -0.05, 1.85);
  } else if (style === 'greatsword') {
    box(sw, 0.07, 0.07, 0.48, 0x1a1822, 0, 0, 0);
    box(sw, 0.34, 0.08, 0.06, 0x48445c, 0, 0, 0.25);
    box(sw, 0.05, 0.2, 1.82, 0x262436, 0, 0, 1.18, 0x4a2470);
  }

  return {
    legs,
    arms,
    sw,
    sw2,
    shieldMesh,
    bowMesh,
    haloMesh,
    beadsGroup,
    aimLine,
  };
}
