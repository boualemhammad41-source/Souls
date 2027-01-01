import type { EnemyType, MoveKey, Pose } from '../combat/combat';
import type { MiniBossDef } from './miniBosses';
import type { SaveState } from '../narrative/narrative';
import { MAIN_BOSS_MAP } from './mainBosses';

export interface PostBossMiniBossDef extends MiniBossDef {
  isPostBoss: true;
  unlockAfterMainBoss: string;
  unlockAfterMainBossName: string;
  awakeningBanner: string;
  unlockWorldEventTitle: string;
  unlockWorldEventDetail: string;
}

const pbK = (
  w: number,
  a: number,
  r: number,
  from: Pose,
  to: Pose,
  dm: number,
  po: number,
  heavy?: boolean
): MoveKey => ({ w, a, r, from, to, dm, po, heavy });

const pbMir = (p: Pose): Pose => [-p[0], p[1], p[2], -p[3], p[4]];
const SL = pbK(0.22, 0.12, 0.32, [-0.5, 1.4, 0.1, -2.2, 0.2], [0.25, 1.2, 0.45, 1.4, -0.1], 14, 12);
const SR = pbK(0.2, 0.12, 0.32, [0.25, 1.4, 0.3, 2, 0.1], [-0.4, 1.2, 0.4, -1.5, -0.1], 14, 12);
const OH = pbK(0.3, 0.14, 0.48, [0, 2, 0, 0, 2.3], [0, 1, 0.55, 0, -0.35], 20, 18);
const HV = pbK(0.55, 0.16, 0.55, [-0.35, 2, -0.15, -0.3, 2.6], [0.1, 0.85, 0.6, 0.15, -0.55], 30, 28, true);
const TH = pbK(0.6, 0.16, 0.58, [-0.3, 1.2, -0.3, 0, 0], [-0.1, 1.2, 0.85, 0, 0], 22, 0);
const SW = pbK(0.76, 0.18, 0.56, [-0.52, 0.75, 0.1, -2.1, -0.1], [0.32, 0.65, 0.5, 1.6, -0.2], 26, 0, false);
const LT = pbK(0.98, 0.2, 0.66, [0.15, 2.05, -0.15, 0.6, 2.5], [-0.3, 0.95, 0.65, -1.7, -0.45], 38, 0, true);
const SLm: MoveKey = { ...SL, from: pbMir(SL.from), to: pbMir(SL.to), m: 1 };
const SRm: MoveKey = { ...SR, from: pbMir(SR.from), to: pbMir(SR.to), m: 1 };
const OHm: MoveKey = {
  ...OH,
  m: 1,
  from: pbMir([-0.15, 1.9, 0, 0.1, 2.3]),
  to: pbMir([-0.15, 1, 0.55, -0.08, -0.35]),
};
const DUAL_X: MoveKey = {
  ...pbK(0.5, 0.18, 0.42, [-0.55, 1.45, 0.1, -2.1, 0.25], [0.3, 1.1, 0.55, 1.4, -0.15], 19, 0, true),
  m: 2,
  lunge: 5,
};

const mv = (k: MoveKey, w: number, dm: number, extra?: Partial<MoveKey>): MoveKey => ({ ...k, w, dm, ...extra });
const pSlam = (w: number, dm = 38, lunge = 5.2): MoveKey => mv(HV, w, dm, { peril: 1, lunge });
const pSweep = (w: number, dm = 26): MoveKey => mv(SW, w, dm, { peril: 2 });
const pThrust = (w: number, dm = 30, lunge = 7.5): MoveKey => mv(TH, w, dm, { peril: 3, lunge });
const pBolt = (w: number, dm = 40, lunge = 6.2): MoveKey => mv(LT, w, dm, { peril: 4, lunge });

export const POST_BOSS_MINI_BOSSES: PostBossMiniBossDef[] = [
  // 1. Triggered by Takeshi (mboss_aokiba) -> Spawns in Mizunari Wilds
  {
    id: 'pb_aokiba_ghost',
    isPostBoss: true,
    unlockAfterMainBoss: 'mboss_aokiba',
    unlockAfterMainBossName: 'تاكيشي — سيّد رياح أوكيبا',
    awakeningBanner: 'تحوّل العالم: ظهر «كوغا — نصل الفجر المطرود» في المرج الجنوبي الشرقي لبراري ميزوناري!',
    unlockWorldEventTitle: 'ظهور مطارد: كوغا — نصل الفجر المطرود',
    unlockWorldEventDetail: 'بعد سقوط تاكيشي، خرج تلميذه المنفي كوغا إلى براري ميزوناري ليثأر لشرف مدرسة الرياح.',
    regionId: 'mizunari_wilds',
    regionName: 'براري ميزوناري',
    name: 'كوغا — نصل الفجر المطرود',
    title: 'كوغا (مبارز الرياح المنفي)',
    weaponLabel: 'أوداتشي التنغو ومراوح الريح',
    weaponStyle: 'tengu_odachi',
    icon: '風',
    x: 144,
    homeY: 0,
    z: 102,
    arena: [131, 157, 89, 115],
    xp: 280,
    enemy: {
      n: 'كوغا — نصل الفجر المطرود',
      tip: 'مبارز منفي سريع التراجع: صدّ توابعه الهوائية ودُس طعناته بميكيري!',
      hp: 255,
      pm: 0.65,
      len: [0.35, 1.85],
      reach: 2.55,
      spd: 3.15,
      col: 0x263e4a,
      sc: 1.15,
      guard: 4,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      regionId: 'mizunari_wilds',
      weaponStyle: 'tengu_odachi',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [131, 157, 89, 115],
      moves: [
        [mv(SL, 0.46, 18, { lunge: 4.5 }), mv(SR, 0.28, 18)],
        [mv(OH, 0.52, 22, { lunge: 3.5 }), pSweep(0.7, 25)],
        [pThrust(0.76, 28, 8.2)],
      ],
      moves2: [
        [mv(SL, 0.38, 19, { lunge: 5.5 }), mv(SR, 0.24, 19), pThrust(0.66, 30, 8.8)],
        [pSweep(0.66, 26), mv(HV, 0.5, 28, { lunge: 4.5 })],
        [mv(OH, 0.44, 22), mv(SL, 0.26, 18), pSlam(0.76, 34, 6)],
      ],
    },
    tactics: {
      rangedKind: 'tessen',
      rangedMinDist: 5.5,
      rangedMaxDist: 17,
      rangedCd: [4.2, 6.0],
      sidestepChance: 0.36,
      nimbleTag: true,
      phase2Msg: 'كوغا — المرحلة 2: إعصار النصل المنفي!',
      phase2Color: 0x62d6ff,
    },
    loot: {
      bead: 1,
      sp: 2,
      sen: 290,
      iron: 3,
      mat: 1,
      extra: [['pacify', 2]],
      uni: ['تميمة الشفق المطرود', 'اندفاع الخطوة أسرع والضربات المضادة +8٪ ضرر'],
    },
    resist: { burn: 1.0, poison: 1.0, terror: 0.85, lightning: 1.1 },
    atkStatus: { peril: { kind: 'terror', amount: 22 } },
    loreTitle: 'سجل التحوّل: نصل الفجر المنفي',
    loreSubtitle: 'كوغا — براري ميزوناري (بعد تاكيشي)',
    loreText:
      'طرد تاكيشي تلميذه كوغا حين حاول مزج فنون الإيايدو بضربات التنغو المحرّمة. وحين تناهى إلى مسامعه خبر سقوط معلّمه في أوكيبا، خرج من صومعته في أدغال ميزوناري متحديًا من هزمه.',
    arenaCol: 0x264452,
    arenaAccent: 0x62d6ff,
  },

  // 2. Triggered by Goro the Giant (oni) -> Spawns in Takehara Basin
  {
    id: 'pb_oni_avenger',
    isPostBoss: true,
    unlockAfterMainBoss: 'oni',
    unlockAfterMainBossName: 'العملاق غورو — حارس براري ميزوناري',
    awakeningBanner: 'تحوّل العالم: تسلّل «باكو — صيّاد الأوني الأعمى» إلى شماليّ وادي تاكيهارا!',
    unlockWorldEventTitle: 'ظهور مطارد: باكو — صيّاد الأوني الأعمى',
    unlockWorldEventDetail: 'على صدى سقوط العملاق غورو، خرج الصيّاد الأعمى باكو إلى أجمات الخيزران بحثًا عن الخصم الذي حطّم الأوني.',
    regionId: 'takehara_basin',
    regionName: 'وادي تاكيهارا',
    name: 'باكو — صيّاد الأوني الأعمى',
    title: 'باكو (صيّاد الغابة السام)',
    weaponLabel: 'تونفا مزدوجة من خشب السرو المصفّح',
    weaponStyle: 'tonfa',
    icon: '盲',
    x: -324,
    homeY: 0,
    z: 402,
    arena: [-338, -310, 390, 414],
    xp: 310,
    enemy: {
      n: 'باكو — صيّاد الأوني الأعمى',
      tip: 'يمزج وثبات الخيزران مع طعنات وسموم قاتلة: احمل ترياق السم واقفز فوق المسح!',
      hp: 270,
      pm: 0.62,
      len: [0.22, 1.35],
      reach: 2.25,
      spd: 3.3,
      col: 0x26422a,
      sc: 1.16,
      guard: 4,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      antiAir: true,
      regionId: 'takehara_basin',
      weaponStyle: 'tonfa',
      puppeteerEligible: false,
      weapon: 'dual',
      arena: [-338, -310, 390, 414],
      moves: [
        [mv(SL, 0.36, 16, { lunge: 3.8 }), mv(SLm, 0.24, 16), mv(SR, 0.24, 17)],
        [mv(DUAL_X, 0.54, 22), pSweep(0.7, 25)],
        [pThrust(0.74, 28, 7.8)],
      ],
      moves2: [
        [mv(SL, 0.32, 17, { lunge: 4.5 }), mv(SRm, 0.22, 17), mv(DUAL_X, 0.42, 23), pThrust(0.64, 30, 8.5)],
        [mv(OH, 0.4, 20), mv(OHm, 0.26, 20), pSweep(0.66, 27)],
        [pSlam(0.76, 34, 6), mv(DUAL_X, 0.4, 23)],
      ],
    },
    tactics: {
      leapChance: 0.26,
      sidestepChance: 0.3,
      nimbleTag: true,
      phase2Msg: 'باكو — المرحلة 2: غريزة الصيّاد الضارية!',
      phase2Color: 0x62e876,
    },
    loot: {
      bead: 1,
      sp: 2,
      sen: 320,
      iron: 3,
      mat: 1,
      extra: [
        ['antidote', 2],
        ['sake', 1],
      ],
      uni: ['حبل الصيّاد الأعمى', 'مقاومة السم +20٪ وضغط توازن أقوى ضد الوحوش'],
    },
    resist: { burn: 1.2, poison: 0.25, terror: 0.85, lightning: 1.0 },
    atkStatus: { normal: { kind: 'poison', amount: 18 }, peril: { kind: 'poison', amount: 42 } },
    loreTitle: 'سجل التحوّل: نذر الصيّاد الأعمى',
    loreSubtitle: 'باكو — وادي تاكيهارا (بعد غورو)',
    loreText:
      'عاش باكو على أطراف وادي تاكيهارا يقتفي أثر العملاق غورو دون أن يجرؤ على قتاله لعقود. ومع موت غورو، تيقّن أن صيادًا أعظم دخل الغابة وخرج لملاقاته بين الخيزران.',
    arenaCol: 0x264428,
    arenaAccent: 0x62e876,
  },

  // 3. Triggered by Kurogane (mboss_tetsumori) -> Spawns in Aokiba Hamlet
  {
    id: 'pb_tetsumori_inquisitor',
    isPostBoss: true,
    unlockAfterMainBoss: 'mboss_tetsumori',
    unlockAfterMainBossName: 'أمير الحرب كوروغانيه — سيّد الحصن',
    awakeningBanner: 'تحوّل العالم: زحف «تاتسويا — قاضي الحديد الأسود» إلى مشارف قرية أوكيبا الجنوبية!',
    unlockWorldEventTitle: 'ظهور مطارد: تاتسويا — قاضي الحديد الأسود',
    unlockWorldEventDetail: 'بعد سقوط كوروغانيه في حصن تيتسوموري، نزل مفتّشه المدرّع إلى بوابات أوكيبا لمطاردة من حطّم حاميته.',
    regionId: 'aokiba_hamlet',
    regionName: 'قرية أوكيبا',
    name: 'تاتسويا — قاضي الحديد الأسود',
    title: 'تاتسويا (مطّارد الحصن المصفّح)',
    weaponLabel: 'مطرقة كانابو ثقيلة ودرع حصن أسود',
    weaponStyle: 'halberd_shield',
    icon: '鉄',
    x: 42,
    homeY: 0,
    z: 498,
    arena: [30, 54, 487, 506],
    xp: 350,
    enemy: {
      n: 'تاتسويا — قاضي الحديد الأسود',
      tip: 'يحمل درع الحديد الأسود: حطّم دفاعه بالفأس أو انتظر فتحات الطعن والسحق!',
      hp: 315,
      pm: 0.54,
      len: [0.55, 2.35],
      reach: 2.75,
      spd: 2.45,
      col: 0x3b424c,
      sc: 1.28,
      guard: 7,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.52,
      regionId: 'aokiba_hamlet',
      weaponStyle: 'halberd_shield',
      puppeteerEligible: false,
      weapon: 'spear',
      arena: [30, 54, 487, 506],
      moves: [
        [mv(SL, 0.62, 22, { lunge: 3 }), mv(HV, 0.58, 28)],
        [mv(TH, 0.6, 22), pSlam(0.88, 38, 5.5)],
        [pThrust(0.82, 30, 8)],
      ],
      moves2: [
        [mv(SL, 0.52, 24, { lunge: 3.5 }), mv(OH, 0.46, 24), pSlam(0.82, 42, 6)],
        [pSweep(0.74, 28), mv(TH, 0.5, 24), pThrust(0.76, 32, 8.5)],
        [mv(HV, 0.62, 30, { lunge: 4 }), pSlam(0.84, 42, 6.5)],
      ],
    },
    tactics: {
      hasShield: true,
      slamWave: true,
      armorTag: true,
      phase2Msg: 'تاتسويا — المرحلة 2: مرسوم الحديد القاطع!',
      phase2Color: 0xffa83c,
    },
    loot: {
      bead: 1,
      sp: 2,
      sen: 370,
      iron: 4,
      mat: 1,
      rareMat: 'essence',
      matQty: 1,
      uni: ['ختم الحصن المكسور', 'يكسر الدروع أثقل +15٪ مع تماسك أفضل عند الصد'],
    },
    resist: { burn: 0.6, poison: 0.85, terror: 0.7, lightning: 1.45 },
    atkStatus: { peril: { kind: 'burn', amount: 30 } },
    loreTitle: 'سجل التحوّل: قاضي الحديد المطرود',
    loreSubtitle: 'تاتسويا — قرية أوكيبا (بعد كوروغانيه)',
    loreText:
      'كان تاتسويا مكلفًا بملاحقة الفارّين من حصن تيتسوموري قبل أن تبلغهم يد الرحمة. ومع سقوط أمير الحرب كوروغانيه، نزل بنفسه إلى قرية أوكيبا لتنفيذ الحكم الأخير.',
    arenaCol: 0x3b424c,
    arenaAccent: 0xffa83c,
  },

  // 4. Triggered by High Priest Suigetsu (mboss_kasumi) -> Spawns in Kagaribi District
  {
    id: 'pb_kasumi_apostate',
    isPostBoss: true,
    unlockAfterMainBoss: 'mboss_kasumi',
    unlockAfterMainBossName: 'الكاهن الأعظم سويغيتسو — حامي المعبد',
    awakeningBanner: 'تحوّل العالم: أشعلت «ميكوتو — راهبة الرماد المطرودة» طقوسها في شمال شرق حي كاغاريبي!',
    unlockWorldEventTitle: 'ظهور مطارد: ميكوتو — راهبة الرماد المطرودة',
    unlockWorldEventDetail: 'بانهيار ختم المعبد وسقوط سويغيتسو، عادت الراهبة المنبوذة ميكوتو إلى رماد كاغاريبي بصولجانها الملتهب.',
    regionId: 'kagaribi_district',
    regionName: 'حي كاغاريبي المحترق',
    name: 'ميكوتو — راهبة الرماد المطرودة',
    title: 'ميكوتو (كاهنة الجمر المحرّم)',
    weaponLabel: 'صولجان الجمر المشتعل',
    weaponStyle: 'flail',
    icon: '灰',
    x: 48,
    homeY: 0,
    z: -234,
    arena: [35, 62, -246, -220],
    xp: 380,
    enemy: {
      n: 'ميكوتو — راهبة الرماد المطرودة',
      tip: 'تصيب بالحرق وموجات الجمر: جهّز مسحوق الإطفاء واقترب بعد رميات اللهب!',
      hp: 325,
      pm: 0.56,
      len: [0.35, 1.85],
      reach: 2.55,
      spd: 2.85,
      col: 0x5c2018,
      sc: 1.18,
      guard: 4,
      lives: 1,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.52,
      regionId: 'kagaribi_district',
      weaponStyle: 'flail',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [35, 62, -246, -220],
      moves: [
        [mv(SL, 0.52, 20, { lunge: 3.5 }), mv(SR, 0.34, 20)],
        [mv(OH, 0.54, 24), pSlam(0.84, 38, 5.5)],
        [pSweep(0.72, 28), mv(SL, 0.36, 20)],
      ],
      moves2: [
        [mv(SL, 0.44, 22, { lunge: 4.5 }), mv(OH, 0.38, 24), pSlam(0.8, 42, 6)],
        [pSweep(0.68, 30), mv(HV, 0.52, 30), pSlam(0.82, 42, 5.5)],
        [mv(TH, 0.54, 24), mv(SR, 0.32, 22)],
      ],
    },
    tactics: {
      rangedKind: 'orb',
      rangedMinDist: 5.5,
      rangedMaxDist: 18,
      rangedCd: [4.2, 6.2],
      slamWave: true,
      sidestepChance: 0.25,
      phase2Msg: 'ميكوتو — المرحلة 2: طقس الرماد المتقد!',
      phase2Color: 0xff6220,
    },
    loot: {
      bead: 1,
      sp: 2,
      sen: 400,
      iron: 4,
      mat: 2,
      extra: [['douse', 2]],
      uni: ['جمرة الراهبة المنبوذة', 'مقاومة الحرق +20٪ وتوهّج أقوى للهب المقدس ضد الأرواح'],
    },
    resist: { burn: 0.15, poison: 1.0, terror: 0.65, lightning: 1.15 },
    atkStatus: { normal: { kind: 'burn', amount: 22 }, peril: { kind: 'burn', amount: 46 } },
    loreTitle: 'سجل التحوّل: راهبة الرماد المطرودة',
    loreSubtitle: 'ميكوتو — حي كاغاريبي (بعد سويغيتسو)',
    loreText:
      'نفاها الكاهن الأعظم سويغيتسو من معبد كاسومي بعد أن استبدلت ماء التطهير بنار القرابين السوداء. ومع سقوط سويغيتسو، عادت لتمارس طقسها في قلب الرماد.',
    arenaCol: 0x5c2018,
    arenaAccent: 0xff6220,
  },

  // 5. Triggered by Tide Admiral Kaien (mboss_namikage) -> Spawns in Namikage Shore
  {
    id: 'pb_namikage_siren',
    isPostBoss: true,
    unlockAfterMainBoss: 'mboss_namikage',
    unlockAfterMainBossName: 'أميرال المدّ كايين — ربّان الساحل',
    awakeningBanner: 'تحوّل العالم: صعدت «كيساكي — سيّدة المدّ المنسية» إلى الخليج الجنوبي في ساحل ناميكاغي!',
    unlockWorldEventTitle: 'ظهور مطارد: كيساكي — سيّدة المدّ المنسية',
    unlockWorldEventDetail: 'بعد غرق أسطول كايين، خرجت كاهنة الشعاب المنسية كيساكي من المدّ الجنوبي لناميكاغي حاملةً صواعق البحر.',
    regionId: 'namikage_shore',
    regionName: 'ساحل ناميكاغي',
    name: 'كيساكي — سيّدة المدّ المنسية',
    title: 'كيساكي (مرشدة البرق والمدّ)',
    weaponLabel: 'رمح المرجان ثلاثي الشعب',
    weaponStyle: 'trident',
    icon: '汐',
    x: -420,
    homeY: 0,
    z: -96,
    arena: [-432, -408, -108, -84],
    xp: 430,
    enemy: {
      n: 'كيساكي — سيّدة المدّ المنسية',
      tip: 'تطلق صواعق المرجان وموجات الرعب: اقفز لتعكس البرق واحذر من طعنات المدى الطويل!',
      hp: 345,
      pm: 0.52,
      len: [0.45, 2.25],
      reach: 2.75,
      spd: 2.95,
      col: 0x164a5e,
      sc: 1.2,
      guard: 4,
      lives: 2,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      regionId: 'namikage_shore',
      weaponStyle: 'trident',
      puppeteerEligible: false,
      weapon: 'spear',
      arena: [-432, -408, -108, -84],
      moves: [
        [mv(SL, 0.48, 20, { lunge: 3.5 }), mv(TH, 0.44, 22)],
        [mv(TH, 0.56, 24), pThrust(0.76, 30, 8.5)],
        [pSweep(0.7, 26), mv(OH, 0.44, 22)],
      ],
      moves2: [
        [mv(TH, 0.46, 24, { lunge: 4 }), mv(SL, 0.3, 22), pBolt(0.92, 40, 6.2)],
        [pSweep(0.66, 28), pThrust(0.72, 32, 9)],
        [mv(OH, 0.42, 24), mv(TH, 0.4, 24), pBolt(0.9, 40, 6.5)],
      ],
    },
    tactics: {
      rangedKind: 'bolt',
      rangedMinDist: 5.5,
      rangedMaxDist: 19,
      rangedCd: [4.5, 6.5],
      terrorWave: true,
      sidestepChance: 0.3,
      spiritTag: true,
      malEligible: true,
      phase2Msg: 'كيساكي — الروح الثانية: عاصفة المدّ الأسود!',
      phase2Color: 0x4ee8ff,
    },
    loot: {
      bead: 1,
      sp: 3,
      sen: 440,
      iron: 4,
      mat: 2,
      rareMat: 'amber',
      matQty: 1,
      uni: ['لؤلؤة المدّ الساكن', 'تقليل ضرر البرق +18٪ وزيادة تعويض رموز الأرواح عند الصد'],
    },
    resist: { burn: 1.25, poison: 0.7, terror: 0.4, lightning: 0.35 },
    atkStatus: { normal: { kind: 'lightning', amount: 22 }, peril: { kind: 'lightning', amount: 75 } },
    loreTitle: 'سجل التحوّل: عروس المدّ المنسية',
    loreSubtitle: 'كيساكي — ساحل ناميكاغي (بعد كايين)',
    loreText:
      'عقدت كيساكي ميثاق الأعماق كي لا تبتلع الأمواج أسطول ناميكاغي، لكنها حُجبت عن النور منذ زمن. وحين سقط الأميرال كايين، حملت رمحها المرجاني إلى الشاطئ الجنوبي.',
    arenaCol: 0x164a5e,
    arenaAccent: 0x4ee8ff,
  },

  // 6. Triggered by Lady of the Mist Shinobu (mboss_takehara) -> Spawns in Kasumi Shrine
  {
    id: 'pb_takehara_silencer',
    isPostBoss: true,
    unlockAfterMainBoss: 'mboss_takehara',
    unlockAfterMainBossName: 'سيدة الضباب شينوبو — ظلّ الوادي',
    awakeningBanner: 'تحوّل العالم: تسلّل «كوروي — ناسج الشفق الصامت» إلى الشرفة الغربية العليا لمعبد كاسومي!',
    unlockWorldEventTitle: 'ظهور مطارد: كوروي — ناسج الشفق الصامت',
    unlockWorldEventDetail: 'انتقامًا لمصرع سيدة الضباب شينوبو، تسلّل قاتلها المفضّل كوروي إلى مرتفعات معبد كاسومي.',
    regionId: 'kasumi_shrine',
    regionName: 'معبد كاسومي',
    name: 'كوروي — ناسج الشفق الصامت',
    title: 'كوروي (منفّذ عشيرة الضباب)',
    weaponLabel: 'كوساريغاما مسمومة ومراوح الظل',
    weaponStyle: 'kusarigama',
    icon: '糸',
    x: 162,
    homeY: 5.5,
    z: -234,
    arena: [148, 176, -246, -221],
    xp: 450,
    enemy: {
      n: 'كوروي — ناسج الشفق الصامت',
      tip: 'قاتل سريع يناور جانبيًا ويطلق السموم: راقب السلسلة وصدّ ضرباته المزدوجة!',
      hp: 340,
      pm: 0.54,
      len: [0.24, 1.5],
      reach: 2.35,
      spd: 3.45,
      col: 0x1d2b28,
      sc: 1.14,
      guard: 4,
      lives: 2,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      antiAir: true,
      regionId: 'kasumi_shrine',
      weaponStyle: 'kusarigama',
      puppeteerEligible: false,
      weapon: 'dual',
      arena: [148, 176, -246, -221],
      moves: [
        [mv(SL, 0.34, 17, { lunge: 4.5 }), mv(SLm, 0.22, 17), mv(SR, 0.24, 18)],
        [mv(DUAL_X, 0.48, 22), pSweep(0.68, 26)],
        [pThrust(0.7, 29, 8.5)],
      ],
      moves2: [
        [mv(SL, 0.3, 18, { lunge: 5.5 }), mv(SRm, 0.2, 18), mv(DUAL_X, 0.38, 24), pSweep(0.62, 28)],
        [pThrust(0.64, 32, 9.2), mv(OHm, 0.32, 22)],
        [mv(OH, 0.36, 22), mv(SL, 0.22, 18), pSlam(0.74, 36, 6)],
      ],
    },
    tactics: {
      rangedKind: 'tessen',
      rangedMinDist: 5,
      rangedMaxDist: 17,
      rangedCd: [3.8, 5.4],
      sidestepChance: 0.44,
      leapChance: 0.24,
      nimbleTag: true,
      phase2Msg: 'كوروي — الروح الثانية: سلسلة الشفق القاتلة!',
      phase2Color: 0x5ae88a,
    },
    loot: {
      bead: 1,
      sp: 3,
      sen: 460,
      iron: 4,
      mat: 2,
      rareMat: 'essence',
      matQty: 1,
      uni: ['خيط الشفق الصامت', 'تخفيض ضجيج الاغتيال +12٪ وتمديد بقاء التسلل في الظلال'],
    },
    resist: { burn: 1.35, poison: 0.15, terror: 0.75, lightning: 1.1 },
    atkStatus: { normal: { kind: 'poison', amount: 20 }, peril: { kind: 'poison', amount: 46 } },
    loreTitle: 'سجل التحوّل: قاتل شينوبو الصامت',
    loreSubtitle: 'كوروي — معبد كاسومي (بعد شينوبو)',
    loreText:
      'لم يتكلم كوروي قط منذ دخوله صفوف عشيرة الضباب، واكتفى بتنفيذ أحكام شينوبو من فوق السطوح. وبعد رحيلها، صعد إلى شرفات كاسومي العليا ليغلق ملفّ مطاردته بنفسه.',
    arenaCol: 0x1d2b28,
    arenaAccent: 0x5ae88a,
  },

  // 7. Triggered by Inferno Smith Homura (mboss_kagaribi) -> Spawns in Tetsumori Citadel
  {
    id: 'pb_kagaribi_forgemaster',
    isPostBoss: true,
    unlockAfterMainBoss: 'mboss_kagaribi',
    unlockAfterMainBossName: 'صانع الجحيم هومورا — حدّاد الجمر',
    awakeningBanner: 'تحوّل العالم: استولى «كازان — مطرقة الرماد الحية» على الشرفة الشرقية لحصن تيتسوموري!',
    unlockWorldEventTitle: 'ظهور مطارد: كازان — مطرقة الرماد الحية',
    unlockWorldEventDetail: 'بعد انطفاء أفران هومورا، اندفع شريكه المدرّع كازان نحو ترسانة حصن تيتسوموري العليا بهراوته الحديدية ومدفعه الناري.',
    regionId: 'tetsumori_citadel',
    regionName: 'حصن تيتسوموري',
    name: 'كازان — مطرقة الرماد الحية',
    title: 'كازان (عملاق السندان الملتهب)',
    weaponLabel: 'هراوة كانابو مسننة ومدفع أفران',
    weaponStyle: 'kanabo',
    icon: '鍛',
    x: 414,
    homeY: 3.2,
    z: 75,
    arena: [402, 426, 67, 84],
    xp: 490,
    enemy: {
      n: 'كازان — مطرقة الرماد الحية',
      tip: 'ضربات كانابو ساحقة وقذائف مدفع نارية: صدّ القذائف أو اقفز عند السحق الأرضي!',
      hp: 390,
      pm: 0.48,
      len: [0.45, 2.25],
      reach: 2.8,
      spd: 2.35,
      col: 0x42241c,
      sc: 1.32,
      guard: 6,
      lives: 2,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.52,
      regionId: 'tetsumori_citadel',
      weaponStyle: 'kanabo',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [402, 426, 67, 84],
      moves: [
        [mv(HV, 0.72, 32, { lunge: 3.5 }), mv(SL, 0.48, 24)],
        [mv(SL, 0.56, 24), pSlam(0.92, 44, 5)],
        [pSweep(0.76, 30), mv(HV, 0.62, 32)],
      ],
      moves2: [
        [mv(HV, 0.62, 34, { lunge: 4 }), pSlam(0.84, 46, 5.5)],
        [mv(SL, 0.48, 26), mv(SR, 0.36, 26), pSlam(0.86, 46, 6)],
        [pSweep(0.7, 32), mv(OH, 0.52, 28)],
      ],
    },
    tactics: {
      rangedKind: 'cannon',
      rangedMinDist: 6,
      rangedMaxDist: 20,
      rangedCd: [4.8, 6.8],
      slamWave: true,
      armorTag: true,
      phase2Msg: 'كازان — الروح الثانية: طرق السندان المحموم!',
      phase2Color: 0xff6e28,
    },
    loot: {
      bead: 1,
      sp: 3,
      sen: 510,
      iron: 6,
      mat: 2,
      rareMat: 'amber',
      matQty: 1,
      uni: ['سندان الرماد المقدس', 'يزيد ضرر أدوات الذراع النارية والثقيلة +10٪'],
    },
    resist: { burn: 0.2, poison: 0.75, terror: 0.6, lightning: 1.4 },
    atkStatus: { normal: { kind: 'burn', amount: 24 }, peril: { kind: 'burn', amount: 52 } },
    loreTitle: 'سجل التحوّل: حارس السندان المنبوذ',
    loreSubtitle: 'كازان — حصن تيتسوموري (بعد هومورا)',
    loreText:
      'صاغ كازان مدافع حصن تيتسوموري ونصال هومورا معًا قبل أن ينشقّا بسبب جشع القصر. ومع سقوط هومورا، احتل الشرفة الشرقية العليا ليختبر صلابة سيفك بنفسه.',
    arenaCol: 0x42241c,
    arenaAccent: 0xff6e28,
  },

  // 8. Triggered by Storm Tengu Hayate (mboss_yukitsume) -> Spawns in Yukitsume Peaks
  {
    id: 'pb_yukitsume_valkyrie',
    isPostBoss: true,
    unlockAfterMainBoss: 'mboss_yukitsume',
    unlockAfterMainBossName: 'تنغو العاصفة هاياتي — سيّد القمم',
    awakeningBanner: 'تحوّل العالم: هبطت «فوبوكي — ذئبة الصقيع الأبيض» فوق الهضبة الجنوبية الغربية لقمم يوكيتسومي!',
    unlockWorldEventTitle: 'ظهور مطارد: فوبوكي — ذئبة الصقيع الأبيض',
    unlockWorldEventDetail: 'بعد هزيمة تنغو القمم هاياتي، نزلت مبارزته النخبوية فوبوكي إلى حقول الثلج الغربية برمحها المزدوج وبرق العواصف.',
    regionId: 'yukitsume_peaks',
    regionName: 'قمم يوكيتسومي',
    name: 'فوبوكي — ذئبة الصقيع الأبيض',
    title: 'فوبوكي (فارسة العاصفة الثلجية)',
    weaponLabel: 'ناغيناتا الصقيع وواكيزاشي أبيض',
    weaponStyle: 'blossom_naginata',
    icon: '吹',
    x: 222,
    homeY: 7.0,
    z: -336,
    arena: [208, 236, -348, -324],
    xp: 530,
    enemy: {
      n: 'فوبوكي — ذئبة الصقيع الأبيض',
      tip: 'مبارزة جوية سريعة مع صواعق القمم: اعكس برقها في الهواء ولاحق وثباتها!',
      hp: 395,
      pm: 0.5,
      len: [0.45, 2.25],
      reach: 2.65,
      spd: 3.3,
      col: 0x526b82,
      sc: 1.18,
      guard: 4,
      lives: 2,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.55,
      antiAir: true,
      regionId: 'yukitsume_peaks',
      weaponStyle: 'blossom_naginata',
      puppeteerEligible: false,
      weapon: 'spear',
      arena: [208, 236, -348, -324],
      moves: [
        [mv(SL, 0.42, 21, { lunge: 4.5 }), mv(SRm, 0.24, 21), pSweep(0.68, 28)],
        [mv(TH, 0.5, 24), pThrust(0.7, 32, 9)],
        [mv(OH, 0.44, 24), mv(SL, 0.28, 21)],
      ],
      moves2: [
        [mv(SL, 0.36, 23, { lunge: 5.5 }), mv(SLm, 0.22, 23), mv(OH, 0.38, 25), pBolt(0.88, 42, 6.5)],
        [pThrust(0.66, 34, 9.5), pSweep(0.64, 30)],
        [mv(SR, 0.36, 22), mv(TH, 0.42, 26), pSlam(0.78, 38, 6)],
      ],
    },
    tactics: {
      sidestepChance: 0.38,
      leapChance: 0.36,
      nimbleTag: true,
      phase2Msg: 'فوبوكي — الروح الثانية: رقص الزوبعة البيضاء!',
      phase2Color: 0x9ee8ff,
    },
    loot: {
      bead: 1,
      sp: 3,
      sen: 540,
      iron: 5,
      mat: 2,
      rareMat: 'essence',
      matQty: 1,
      uni: ['ريشة العاصفة البيضاء', 'تزيد خفة المراوغة والصدّ الجوي +12٪'],
    },
    resist: { burn: 1.4, poison: 0.9, terror: 0.75, lightning: 0.45 },
    atkStatus: { peril: { kind: 'lightning', amount: 80 } },
    loreTitle: 'سجل التحوّل: ذئبة الثلج الصامتة',
    loreSubtitle: 'فوبوكي — قمم يوكيتسومي (بعد هاياتي)',
    loreText:
      'كانت فوبوكي حارسة الممر الجليدي الأولى قبل أن تنسحب إلى قمم الصمت. وعندما سقط هاياتي تحت شفرتك، هبطت لتمتحن إن كنت جديرًا بعبور العاصفة.',
    arenaCol: 0x526b82,
    arenaAccent: 0x9ee8ff,
  },

  // 9. Triggered by Death Warden Oboro (mboss_kokuen) -> Spawns in Kokuen Depths
  {
    id: 'pb_kokuen_revenant',
    isPostBoss: true,
    unlockAfterMainBoss: 'mboss_kokuen',
    unlockAfterMainBossName: 'حارس الموت أوبورو — سيّد الأعماق',
    awakeningBanner: 'تحوّل العالم: استيقظ «يوغين — حامل النعش الملعون» في القاعة الشرقية لأعماق كوكوين!',
    unlockWorldEventTitle: 'ظهور مطارد: يوغين — حامل النعش الملعون',
    unlockWorldEventDetail: 'مع سقوط حارس الموت أوبورو، انكسر القيد الأقدم في سراديب كوكوين الشرقية ونهض يوغين بسيف الدفن الملكي.',
    regionId: 'kokuen_depths',
    regionName: 'أعماق كوكوين',
    name: 'يوغين — حامل النعش الملعون',
    title: 'يوغين (شبح السراديب الملكي)',
    weaponLabel: 'سيف الدفن الجنائزي العظيم',
    weaponStyle: 'greatsword',
    icon: '棺',
    x: 72,
    homeY: -3.0,
    z: -360,
    arena: [58, 86, -373, -345],
    xp: 580,
    enemy: {
      n: 'يوغين — حامل النعش الملعون',
      tip: 'ضربات ثقيلة مشبعة بالرعب وموجات أرواح: احمل المسكّن وحطّم توازنه بالصد المتواصل!',
      hp: 420,
      pm: 0.48,
      len: [0.45, 2.3],
      reach: 2.85,
      spd: 2.65,
      col: 0x261e36,
      sc: 1.28,
      guard: 5,
      lives: 2,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.52,
      regionId: 'kokuen_depths',
      weaponStyle: 'greatsword',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [58, 86, -373, -345],
      moves: [
        [mv(HV, 0.68, 30, { lunge: 3.5 }), mv(SL, 0.46, 24)],
        [mv(OH, 0.54, 26), pSlam(0.86, 42, 5.5)],
        [pSweep(0.74, 30), pThrust(0.8, 34, 8)],
      ],
      moves2: [
        [mv(SL, 0.48, 25, { lunge: 4.5 }), mv(HV, 0.56, 32), pSlam(0.82, 46, 6)],
        [pSweep(0.68, 32), mv(OH, 0.42, 28), pThrust(0.74, 36, 8.8)],
        [mv(TH, 0.52, 28), mv(SL, 0.34, 25), pSlam(0.84, 46, 6)],
      ],
    },
    tactics: {
      rangedKind: 'orb',
      rangedMinDist: 5.5,
      rangedMaxDist: 19,
      rangedCd: [4.2, 6.0],
      terrorWave: true,
      spiritTag: true,
      malEligible: true,
      phase2Msg: 'يوغين — الروح الثانية: انفتاح النعش الملكي!',
      phase2Color: 0xc068ff,
    },
    loot: {
      bead: 1,
      sp: 3,
      sen: 580,
      iron: 5,
      mat: 3,
      rareMat: 'amber',
      matQty: 1,
      uni: ['ختم النعش الأسود', 'يقلل تراكم الرعب +25٪ ويعزز صد هجمات الأطياف'],
    },
    resist: { burn: 0.9, poison: 0.2, terror: 0.0, lightning: 1.05 },
    atkStatus: { normal: { kind: 'terror', amount: 22 }, peril: { kind: 'terror', amount: 48 } },
    loreTitle: 'سجل التحوّل: حامل النعش الملكي',
    loreSubtitle: 'يوغين — أعماق كوكوين (بعد أوبورو)',
    loreText:
      'ظلّ يوغين يحرس التابوت الفارغ لسلالة كوكوين منذ انهيار القصر القديم. وبسقوط أوبورو، نهض أخيرًا من مرقده ليختم السرداب الشرقي بدم الدخلاء.',
    arenaCol: 0x261e36,
    arenaAccent: 0xc068ff,
  },

  // 10. Triggered by Shogun Kage (boss) -> Spawns in Tsukishiro Dominion
  {
    id: 'pb_tsukishiro_regent',
    isPostBoss: true,
    unlockAfterMainBoss: 'boss',
    unlockAfterMainBossName: 'الشوغون كاغي — سيّد تسوكيشيرو',
    awakeningBanner: 'تحوّل العالم: كسر «كينجيرو — وصي العرش المكسور» صمته تحت شجرة الساكورا البيضاء في تسوكيشيرو!',
    unlockWorldEventTitle: 'ظهور مطارد: كينجيرو — وصي العرش المكسور',
    unlockWorldEventDetail: 'بعد سقوط الشوغون كاغي، خرج وصيّ القصر الأعلى كينجيرو إلى حديقة الساكورا البيضاء لمنازلة بطل كاغيتسورو بلا قيود.',
    regionId: 'tsukishiro_dominion',
    regionName: 'إمارة تسوكيشيرو الإمبراطورية',
    name: 'كينجيرو — وصي العرش المكسور',
    title: 'كينجيرو (سيف الوصاية الأخير)',
    weaponLabel: 'أوداتشي التنين الذهبي',
    weaponStyle: 'dragon_odachi',
    icon: '冠',
    x: -324,
    homeY: 1.6,
    z: -840,
    arena: [-340, -308, -852, -828],
    xp: 750,
    enemy: {
      n: 'كينجيرو — وصي العرش المكسور',
      tip: 'مبارزة قمة بعد سقوط الشوغون: يمزج الصاعقة والسحق والطعن المتتابع بإيقاع صارم!',
      hp: 480,
      pm: 0.44,
      len: [0.4, 2.2],
      reach: 2.8,
      spd: 3.15,
      col: 0x5c181e,
      sc: 1.24,
      guard: 6,
      lives: 2,
      elite: 1,
      miniBoss: true,
      phase2HpPct: 0.52,
      antiAir: true,
      regionId: 'tsukishiro_dominion',
      weaponStyle: 'dragon_odachi',
      puppeteerEligible: false,
      weapon: 'sam',
      arena: [-340, -308, -852, -828],
      moves: [
        [mv(SL, 0.44, 24, { lunge: 4.5 }), mv(SR, 0.28, 24), mv(OH, 0.38, 28)],
        [mv(TH, 0.52, 26), pThrust(0.7, 34, 9)],
        [pSweep(0.68, 30), pSlam(0.82, 44, 6)],
      ],
      moves2: [
        [mv(SL, 0.38, 26, { lunge: 5.5 }), mv(SR, 0.24, 26), mv(OH, 0.34, 28), pBolt(0.86, 44, 6.8)],
        [pThrust(0.64, 36, 9.5), pSweep(0.64, 32), pSlam(0.8, 46, 6.5)],
        [mv(HV, 0.56, 34, { lunge: 4.5 }), mv(SL, 0.28, 26), pBolt(0.88, 44, 6.5)],
      ],
    },
    tactics: {
      rangedKind: 'bolt',
      rangedMinDist: 5.5,
      rangedMaxDist: 20,
      rangedCd: [4.0, 5.8],
      slamWave: true,
      sidestepChance: 0.34,
      armorTag: true,
      malEligible: true,
      phase2Msg: 'كينجيرو — الروح الثانية: عهد الساكورا الأخير!',
      phase2Color: 0xffd24a,
    },
    loot: {
      bead: 1,
      sp: 4,
      sen: 750,
      iron: 6,
      mat: 3,
      rareMat: 'amber',
      matQty: 2,
      extra: [
        ['tear', 1],
        ['essence', 1],
      ],
      uni: ['وصيّة التاج المكسور', 'يرفع قوة الضربة القاضية والصدّ المثالي +10٪'],
    },
    resist: { burn: 0.65, poison: 0.65, terror: 0.45, lightning: 0.55 },
    atkStatus: { normal: { kind: 'burn', amount: 24 }, peril: { kind: 'lightning', amount: 85 } },
    loreTitle: 'سجل التحوّل: وصيّ القصر الأخير',
    loreSubtitle: 'كينجيرو — تسوكيشيرو (بعد الشوغون كاغي)',
    loreText:
      'أقسم كينجيرو ألّا يسلّ سيفه ما دام الشوغون كاغي جالسًا على العرش. وبعد هزيمة كاغي، وقف تحت شجرة الساكورا البيضاء لا طلبًا للسلطة بل بحثًا عن خاتمةٍ تليق بسيّاف.',
    arenaCol: 0x5c181e,
    arenaAccent: 0xffd24a,
  },
];

export const POST_BOSS_MAP: Record<string, PostBossMiniBossDef> = Object.fromEntries(
  POST_BOSS_MINI_BOSSES.map((b) => [b.id, b])
);

export const POST_BOSS_BY_TRIGGER: Record<string, PostBossMiniBossDef[]> = POST_BOSS_MINI_BOSSES.reduce(
  (acc, pb) => {
    (acc[pb.unlockAfterMainBoss] ||= []).push(pb);
    return acc;
  },
  {} as Record<string, PostBossMiniBossDef[]>
);

export function isPostBossMiniBoss(id: string): boolean {
  return !!POST_BOSS_MAP[id];
}

export function getPostBossDef(id: string): PostBossMiniBossDef | undefined {
  return POST_BOSS_MAP[id];
}

/**
 * Checks authoritatively whether a given Main Boss has been defeated in the save state.
 * Never trusts partial/unlinked post-boss flags.
 */
export function isMainBossDefeated(sv: SaveState, mainBossId: string): boolean {
  if (!mainBossId || !MAIN_BOSS_MAP[mainBossId]) return false;
  if (mainBossId === 'boss' && sv.boss) return true;
  if (mainBossId === 'oni' && sv.oni) return true;
  if (Array.isArray(sv.claimed) && sv.claimed.includes(mainBossId)) return true;
  if (Array.isArray(sv.defeatedMainBosses) && sv.defeatedMainBosses.includes(mainBossId)) return true;
  return false;
}

/**
 * Synchronizes & validates post-boss progression against Main Boss defeats.
 * Strips corrupted/premature post-boss unlocks or defeats whose trigger Main Boss is not defeated.
 */
export function syncPostBossProgression(sv: SaveState): { newlyUnlocked: string[]; newlyDefeated: string[] } {
  const validMainIds = new Set(Object.keys(MAIN_BOSS_MAP));
  const rawMain = Array.isArray(sv.defeatedMainBosses) ? sv.defeatedMainBosses : [];
  const mainSet = new Set<string>(rawMain.filter((id) => typeof id === 'string' && validMainIds.has(id)));

  // Reconcile authoritative Main Boss victory flags from legacy/core save fields
  for (const mainId of validMainIds) {
    if (isMainBossDefeated(sv, mainId)) mainSet.add(mainId);
  }
  sv.defeatedMainBosses = Array.from(mainSet);

  const prevUnlocked = new Set<string>(
    Array.isArray(sv.unlockedPostBosses) ? sv.unlockedPostBosses.filter((id) => typeof id === 'string' && !!POST_BOSS_MAP[id]) : []
  );
  const prevDefeated = new Set<string>(
    Array.isArray(sv.defeatedPostBosses) ? sv.defeatedPostBosses.filter((id) => typeof id === 'string' && !!POST_BOSS_MAP[id]) : []
  );
  const claimedSet = new Set<string>(Array.isArray(sv.claimed) ? sv.claimed : []);

  const nextUnlocked: string[] = [];
  const nextDefeated: string[] = [];
  const newlyUnlocked: string[] = [];
  const newlyDefeated: string[] = [];

  for (const pb of POST_BOSS_MINI_BOSSES) {
    const triggerDone = mainSet.has(pb.unlockAfterMainBoss);
    if (!triggerDone) {
      // Anti-corruption guard: never retain unlocked, defeated, or claimed post-boss flags if trigger Main Boss is unbeaten
      claimedSet.delete(pb.id);
      continue;
    }
    nextUnlocked.push(pb.id);
    if (!prevUnlocked.has(pb.id)) newlyUnlocked.push(pb.id);

    if (prevDefeated.has(pb.id) || claimedSet.has(pb.id)) {
      nextDefeated.push(pb.id);
      if (!prevDefeated.has(pb.id)) newlyDefeated.push(pb.id);
      if (!claimedSet.has(pb.id)) {
        claimedSet.add(pb.id);
        if (!Array.isArray(sv.claimed)) sv.claimed = [];
        sv.claimed.push(pb.id);
      }
    }
  }

  if (Array.isArray(sv.claimed) && sv.claimed.some((id) => POST_BOSS_MAP[id] && !claimedSet.has(id))) {
    sv.claimed = sv.claimed.filter((id) => !POST_BOSS_MAP[id] || claimedSet.has(id));
  }
  sv.unlockedPostBosses = nextUnlocked;
  sv.defeatedPostBosses = nextDefeated;
  return { newlyUnlocked, newlyDefeated };
}

export function recordMainBossDefeated(sv: SaveState, mainBossId: string): PostBossMiniBossDef[] {
  if (!MAIN_BOSS_MAP[mainBossId]) return [];
  const list = Array.isArray(sv.defeatedMainBosses) ? sv.defeatedMainBosses : [];
  if (!list.includes(mainBossId)) {
    sv.defeatedMainBosses = [...list, mainBossId];
  }
  const { newlyUnlocked } = syncPostBossProgression(sv);
  return newlyUnlocked.map((id) => POST_BOSS_MAP[id]).filter(Boolean);
}

export function isPostBossEncounterUnlocked(sv: SaveState, enemyId: string): boolean {
  const pb = POST_BOSS_MAP[enemyId];
  if (!pb) return true;
  return isMainBossDefeated(sv, pb.unlockAfterMainBoss);
}

export function isPostBossEncounterDefeated(sv: SaveState, enemyId: string): boolean {
  const pb = POST_BOSS_MAP[enemyId];
  if (!pb) return false;
  if (!isMainBossDefeated(sv, pb.unlockAfterMainBoss)) return false;
  return (
    (Array.isArray(sv.defeatedPostBosses) && sv.defeatedPostBosses.includes(pb.id)) ||
    (Array.isArray(sv.claimed) && sv.claimed.includes(pb.id))
  );
}

export function canPostBossEncounterSpawn(sv: SaveState, enemyId: string): boolean {
  if (!POST_BOSS_MAP[enemyId]) return true;
  return isPostBossEncounterUnlocked(sv, enemyId) && !isPostBossEncounterDefeated(sv, enemyId);
}

export function markPostBossDefeated(sv: SaveState, enemyId: string): boolean {
  const pb = POST_BOSS_MAP[enemyId];
  if (!pb || !isMainBossDefeated(sv, pb.unlockAfterMainBoss)) return false;
  const list = Array.isArray(sv.defeatedPostBosses) ? sv.defeatedPostBosses : [];
  const added = !list.includes(pb.id);
  if (added) sv.defeatedPostBosses = [...list, pb.id];
  if (!Array.isArray(sv.claimed)) sv.claimed = [];
  if (!sv.claimed.includes(pb.id)) sv.claimed = [...sv.claimed, pb.id];
  return added;
}

export function isEncounterVisibleOnMap(sv: SaveState, enemyId: string): boolean {
  const pb = POST_BOSS_MAP[enemyId];
  if (!pb) return true;
  return isPostBossEncounterUnlocked(sv, enemyId);
}

export function isEncounterVisibleWithFog(
  sv: SaveState,
  enemyId: string,
  x: number,
  z: number,
  seenAt: (px: number, pz: number) => boolean
): boolean {
  return isEncounterVisibleOnMap(sv, enemyId) && seenAt(x, z);
}

export function registerPostBossMiniBosses(ty: Record<string, EnemyType>): void {
  for (const pb of POST_BOSS_MINI_BOSSES) {
    ty[pb.id] = pb.enemy;
  }
}
