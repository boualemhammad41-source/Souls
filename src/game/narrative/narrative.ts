import { TrainingRecords, defaultTrainingRecords } from '../combat/training';
import { MINI_BOSSES, ALL_MINI_BOSSES } from '../enemies/miniBosses';
import { MAIN_BOSSES, MAIN_BOSS_REQUIRED_SEALS, countRegionalSeals } from '../enemies/mainBosses';
import { syncPostBossProgression } from '../enemies/postBossEncounters';
import { ensureProstheticUnlocks, type ToolUnlockMeta } from '../skills/prostheticUnlocks';
import { ensureCombatArtsUnlocks, type CombatArtUnlockMeta } from '../skills/combatArtsUnlocks';
import { ensurePassiveSkillsUnlocks, type PassiveUnlockMeta } from '../skills/passiveSkillsUnlocks';
import { ensureNinjutsuUnlocks, type NinjutsuUnlockMeta } from '../skills/ninjutsuUnlocks';

export interface WorldEventRecord {
  id: string;
  title: string;
  detail: string;
  time: string;
}

export interface SaveState {
  v: number;
  s: number;
  got: number[];
  chests: string[];
  keys: string[];
  regionDone: string[];
  door: boolean;
  boss: boolean;
  oni: boolean;
  iron: number;
  lv: number[];
  honing: number;
  xp: number;
  sk: string[];
  artsLv: Record<string, number>;
  artSlots: string[];
  artCur: number;
  artSlotTier: number;
  ninjutsu?: string[];
  ninjutsuCur?: string | null;
  emblems: number;
  emblemBank: number;
  toolForms: string[];
  toolActiveForm: string[];
  coin: number;
  kills: Record<string, number>;
  q: Record<string, number>;
  qStage: Record<string, number>;
  qResult: Record<string, string>;
  choices: Record<string, string>;
  storyItems: string[];
  lore: string[];
  events: WorldEventRecord[];
  npcGift: string[];
  visitedSpots: string[];
  bladeStealthHit: boolean;
  buy: Record<string, number>;
  arr: boolean;
  found: boolean;
  dualBase: number;
  seen: string[];
  shr: number[];
  met: number[];
  marks: [number, number][];
  claimed: string[];
  deaths: number;
  sick: number[];
  pending: boolean;
  res: number;
  inv: Record<string, number>;
  quick: string;
  vit: number;
  pos: number;
  gl: number;
  free: string[];
  mem: string[];
  atk: number;
  neck: number;
  mat: number;
  revive: string[];
  uni: string[];
  totemBless: boolean;
  bellDark: boolean;
  bellPurify: boolean;
  shadowLord: boolean;
  exploredCells?: string[];
  training?: TrainingRecords;
  introSeen?: boolean;
  playtimeSec?: number;
  updatedAt?: number;
  lastRegion?: string;
  seenCutscenes?: string[];
  endingReached?: string | null;
  unlockedTools?: number[];
  toolUnlockMeta?: Record<number, ToolUnlockMeta>;
  umbrellaPurchased?: boolean;
  unlockedArts?: string[];
  artUnlockMeta?: Record<string, CombatArtUnlockMeta>;
  artPurchased?: string[];
  passiveUnlockMeta?: Record<string, PassiveUnlockMeta>;
  unlockedSkillBranches?: string[];
  passiveGateReady?: string[];
  unlockedNinjutsu?: string[];
  ninjutsuUnlockMeta?: Record<string, NinjutsuUnlockMeta>;
  ninjutsuDeathblows?: number;
  defeatedMainBosses?: string[];
  unlockedPostBosses?: string[];
  defeatedPostBosses?: string[];
}

export const defaultSave = (): SaveState => ({
  v: 4,
  s: 0,
  got: [],
  chests: [],
  keys: [],
  regionDone: [],
  door: false,
  boss: false,
  oni: false,
  iron: 0,
  lv: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  honing: 0,
  xp: 0,
  sk: [],
  artsLv: { whirlwind: 1 },
  artSlots: ['whirlwind'],
  artCur: 0,
  artSlotTier: 0,
  ninjutsu: [],
  ninjutsuCur: null,
  emblems: 15,
  emblemBank: 25,
  unlockedTools: [0, 1, 3, 4],
  toolUnlockMeta: {},
  umbrellaPurchased: false,
  unlockedArts: ['whirlwind'],
  artUnlockMeta: {},
  artPurchased: [],
  passiveUnlockMeta: {},
  unlockedSkillBranches: ['الساموراي', 'الشينوبي'],
  passiveGateReady: ['atk1', 'par1', 'def1', 'quiet', 'heal1'],
  unlockedNinjutsu: [],
  ninjutsuUnlockMeta: {},
  ninjutsuDeathblows: 0,
  defeatedMainBosses: [],
  unlockedPostBosses: [],
  defeatedPostBosses: [],
  toolForms: [
    'hook_base',
    'shuriken_base',
    'axe_base',
    'flame_base',
    'cracker_base',
    'umbrella_base',
    'raven_base',
    'abduction_base',
    'whistle_base',
    'sabimaru_base',
    'spear_base',
  ],
  toolActiveForm: [
    'hook_base',
    'shuriken_base',
    'axe_base',
    'flame_base',
    'cracker_base',
    'umbrella_base',
    'raven_base',
    'abduction_base',
    'whistle_base',
    'sabimaru_base',
    'spear_base',
  ],
  coin: 0,
  kills: {},
  q: {},
  qStage: {},
  qResult: {},
  choices: {},
  storyItems: [],
  lore: [],
  events: [],
  npcGift: [],
  visitedSpots: [],
  bladeStealthHit: false,
  buy: {},
  arr: false,
  found: false,
  dualBase: 0,
  seen: [],
  shr: [0],
  met: [],
  marks: [],
  claimed: [],
  deaths: 0,
  sick: [],
  pending: false,
  res: 1,
  inv: {},
  quick: 'rice',
  vit: 0,
  pos: 0,
  gl: 0,
  free: [],
  mem: [],
  atk: 0,
  neck: 0,
  mat: 0,
  revive: [],
  uni: [],
  totemBless: false,
  bellDark: false,
  bellPurify: false,
  shadowLord: false,
  exploredCells: [],
  training: defaultTrainingRecords(),
  seenCutscenes: [],
  endingReached: null,
});

export interface ProgressionKeyDef {
  id: string;
  name: string;
  desc: string;
  gateName: string;
}

export const PROGRESSION_KEYS: Record<string, ProgressionKeyDef> = {
  key_bamboo_seal: {
    id: 'key_bamboo_seal',
    name: 'ختم الخيزران الأخضر',
    desc: 'لوح من اليشم المنقوش يفتح ممر الجذور السري بين قرية أوكيبا ووادي تاكيهارا.',
    gateName: 'ممر الجذور السري بين أوكيبا وتاكيهارا',
  },
  key_cliff_gem: {
    id: 'key_cliff_gem',
    name: 'جوهرة الممر الجليدي',
    desc: 'بلورة قمرية تُفعّل الممر الجبلي الجليدي السري في شمال قمم يوكيتسومي نحو إمارة تسوكيشيرو.',
    gateName: 'الممر الجليدي السري نحو تسوكيشيرو',
  },
  key_north_crypt: {
    id: 'key_north_crypt',
    name: 'مفتاح السراديب الشمالية',
    desc: 'مفتاح حديدي قديم يفتح بوابات السراديب الملكية العميقة داخل أعماق كوكوين.',
    gateName: 'مدخل السراديب الملكية في كوكوين',
  },
  key_mountain_pass: {
    id: 'key_mountain_pass',
    name: 'مفتاح الممر الجبلي',
    desc: 'مفتاح عسكري من ثكنة تيتسوموري يفتح بوابة الممر الجبلي نحو شلالات معبد كاسومي.',
    gateName: 'بوابة الممر الجبلي (تيتسوموري ↔ كاسومي)',
  },
  key_mibu_breath: {
    id: 'key_mibu_breath',
    name: 'تقنية تنفس ميبو',
    desc: 'تقنية الرهبان المائية للغوص العميق والتنفس الأبدي تحت الماء؛ تفتح أعماق نهر تاكيهارا وساحل ناميكاغي.',
    gateName: 'الأنهار العميقة وشعاب ناميكاغي المغمورة',
  },
  ...Object.fromEntries(
    MAIN_BOSSES.map((mb) => [
      mb.sealId,
      {
        id: mb.sealId,
        name: mb.sealName,
        desc: `ختم زعيم ${mb.regionName}؛ جمع ${MAIN_BOSS_REQUIRED_SEALS} أختام إقليمية يكسر حاجز القصر الإمبراطوري في تسوكيشيرو.`,
        gateName: 'حاجز القصر الإمبراطوري في تسوكيشيرو',
      },
    ])
  ),
};

export interface ChestLootItem {
  id: 'coin' | 'emblem' | 'iron' | 'moon' | 'bead' | 'seed' | 'tear' | 'silk' | 'wood' | 'powder' | 'amber' | 'essence' | 'rice' | 'sake' | 'ward' | 'salt' | 'kunai' | 'bomb';
  qty: number;
}

export interface ChestDef {
  id: string;
  name: string;
  regionId: string;
  x: number;
  y: number;
  z: number;
  loot: ChestLootItem[];
  loreId?: string;
}

export const CHESTS: ChestDef[] = [
  {
    id: 'chest_gate',
    name: 'صندوق حراسة أوكيبا',
    regionId: 'aokiba_hamlet',
    x: 45,
    y: 0,
    z: 438,
    loot: [
      { id: 'iron', qty: 2 },
      { id: 'rice', qty: 2 },
      { id: 'emblem', qty: 3 },
      { id: 'coin', qty: 100 },
    ],
  },
  {
    id: 'chest_village',
    name: 'صندوق مطحنة أوكيبا',
    regionId: 'aokiba_hamlet',
    x: -66,
    y: 0,
    z: 354,
    loot: [
      { id: 'bead', qty: 1 },
      { id: 'silk', qty: 2 },
      { id: 'emblem', qty: 4 },
      { id: 'coin', qty: 120 },
    ],
  },
  {
    id: 'chest_bamboo',
    name: 'صندوق صيادي تاكيهارا',
    regionId: 'takehara_basin',
    x: -324,
    y: 0,
    z: 336,
    loot: [
      { id: 'seed', qty: 1 },
      { id: 'wood', qty: 2 },
      { id: 'kunai', qty: 3 },
    ],
  },
  {
    id: 'chest_east',
    name: 'صندوق براري ميزوناري',
    regionId: 'mizunari_wilds',
    x: 114,
    y: 0,
    z: 144,
    loot: [
      { id: 'moon', qty: 1 },
      { id: 'salt', qty: 2 },
      { id: 'coin', qty: 150 },
    ],
  },
  {
    id: 'chest_temple',
    name: 'صندوق خزينة كاسومي',
    regionId: 'kasumi_shrine',
    x: 414,
    y: 3.0,
    z: -144,
    loot: [
      { id: 'seed', qty: 1 },
      { id: 'ward', qty: 2 },
      { id: 'powder', qty: 2 },
      { id: 'emblem', qty: 4 },
    ],
  },
  {
    id: 'chest_ruins',
    name: 'صندوق السوق المحترق',
    regionId: 'kagaribi_district',
    x: -276,
    y: 0,
    z: -54,
    loot: [
      { id: 'bead', qty: 1 },
      { id: 'powder', qty: 3 },
      { id: 'bomb', qty: 2 },
    ],
  },
  {
    id: 'chest_cliff',
    name: 'صندوق قرية يوكيتسومي',
    regionId: 'yukitsume_peaks',
    x: 426,
    y: 7.0,
    z: -402,
    loot: [
      { id: 'moon', qty: 1 },
      { id: 'silk', qty: 2 },
      { id: 'sake', qty: 1 },
    ],
  },
  {
    id: 'chest_road',
    name: 'صندوق عتاد تيتسوموري العسكري',
    regionId: 'tetsumori_citadel',
    x: 444,
    y: 3.2,
    z: 198,
    loot: [
      { id: 'bead', qty: 1 },
      { id: 'iron', qty: 3 },
      { id: 'emblem', qty: 5 },
      { id: 'coin', qty: 200 },
    ],
  },
  {
    id: 'chest_court',
    name: 'خزينة القصر الإمبراطوري',
    regionId: 'tsukishiro_dominion',
    x: -204,
    y: 1.6,
    z: -726,
    loot: [
      { id: 'moon', qty: 2 },
      { id: 'tear', qty: 1 },
      { id: 'emblem', qty: 6 },
      { id: 'coin', qty: 300 },
    ],
  },
  {
    id: 'chest_north',
    name: 'صندوق ثكنة تيتسوموري',
    regionId: 'tetsumori_citadel',
    x: 276,
    y: 0,
    z: 240,
    loot: [
      { id: 'essence', qty: 1 },
      { id: 'iron', qty: 3 },
      { id: 'coin', qty: 220 },
    ],
  },
  {
    id: 'chest_bamboo_shrine',
    name: 'صندوق أطلال تاكيهارا',
    regionId: 'takehara_basin',
    x: -306,
    y: 0,
    z: 84,
    loot: [
      { id: 'bead', qty: 1 },
      { id: 'seed', qty: 1 },
      { id: 'amber', qty: 1 },
      { id: 'coin', qty: 400 },
    ],
  },
  {
    id: 'chest_mist_peak',
    name: 'صندوق الحافة الثلجية',
    regionId: 'yukitsume_peaks',
    x: 234,
    y: 7.0,
    z: -534,
    loot: [
      { id: 'bead', qty: 1 },
      { id: 'moon', qty: 2 },
      { id: 'essence', qty: 1 },
      { id: 'sake', qty: 2 },
    ],
  },
  {
    id: 'chest_secret_crypt',
    name: 'تابوت المقبرة الملكية',
    regionId: 'kokuen_depths',
    x: -288,
    y: -6.0,
    z: -504,
    loot: [
      { id: 'bead', qty: 1 },
      { id: 'seed', qty: 1 },
      { id: 'amber', qty: 1 },
      { id: 'tear', qty: 1 },
      { id: 'coin', qty: 500 },
    ],
  },
  {
    id: 'chest_oni_hollow',
    name: 'كنز كهف السرو الغربي',
    regionId: 'mizunari_wilds',
    x: -135,
    y: 0,
    z: 66,
    loot: [
      { id: 'bead', qty: 1 },
      { id: 'amber', qty: 1 },
      { id: 'wood', qty: 3 },
      { id: 'coin', qty: 350 },
    ],
  },
  {
    id: 'chest_sunken_south',
    name: 'صندوق نهر أوكيبا الغارق',
    regionId: 'aokiba_hamlet',
    x: -84,
    y: -2.2,
    z: 372,
    loot: [
      { id: 'iron', qty: 3 },
      { id: 'wood', qty: 2 },
      { id: 'rice', qty: 2 },
      { id: 'coin', qty: 180 },
    ],
  },
  {
    id: 'chest_sunken_east',
    name: 'كنز شلالات كاسومي المغمور',
    regionId: 'kasumi_shrine',
    x: 396,
    y: -1.2,
    z: -102,
    loot: [
      { id: 'bead', qty: 1 },
      { id: 'essence', qty: 1 },
      { id: 'coin', qty: 260 },
    ],
  },
  {
    id: 'chest_sunken_bamboo',
    name: 'صندوق بحيرة تاكيهارا المغمور',
    regionId: 'takehara_basin',
    x: -246,
    y: -3.8,
    z: 198,
    loot: [
      { id: 'seed', qty: 1 },
      { id: 'silk', qty: 3 },
      { id: 'moon', qty: 1 },
      { id: 'coin', qty: 240 },
    ],
  },
  {
    id: 'chest_sunken_grotto',
    name: 'كنز ميناء ناميكاغي الغارق',
    regionId: 'namikage_shore',
    x: -546,
    y: -3.9,
    z: 288,
    loot: [
      { id: 'bead', qty: 1 },
      { id: 'seed', qty: 1 },
      { id: 'amber', qty: 1 },
      { id: 'moon', qty: 1 },
      { id: 'coin', qty: 480 },
    ],
  },
];

export interface StoryItemDef {
  id: string;
  title: string;
  region: string;
  hint: string;
  loreId: string;
  x: number;
  y: number;
  z: number;
  worldPickup: boolean;
  summary: string;
}

export const STORY_ITEMS: StoryItemDef[] = [
  {
    id: 'edict_kage',
    title: 'مرسوم كاغيتسورو الأول',
    region: 'قرية أوكيبا',
    hint: 'قرب بوابة التوريي الجنوبية لقرية أوكيبا.',
    loreId: 'lore_edict',
    x: -12,
    y: 0,
    z: 408,
    worldPickup: true,
    summary: 'مرسوم مختوم بالشمع الأسود يأمر بإغلاق طرق مملكة كاغيتسورو وعزل العاصمة عن الأقاليم.',
  },
  {
    id: 'kuro_seal',
    title: 'لوح حرّاس بوابة أوكيبا',
    region: 'قرية أوكيبا',
    hint: 'شرق ساحة أوكيبا قرب الحقول المدرجة.',
    loreId: 'lore_gate_wardens',
    x: 72,
    y: 0,
    z: 396,
    worldPickup: true,
    summary: 'قائمة بأسماء الحراس الذين راقبوا الحدود الجنوبية لقرية أوكيبا.',
  },
  {
    id: 'kurosawa_diary',
    title: 'يوميات مزارعي أوكيبا',
    region: 'قرية أوكيبا',
    hint: 'بين البيوت الخشبية في قرية أوكيبا.',
    loreId: 'lore_kurosawa',
    x: -48,
    y: 0,
    z: 414,
    worldPickup: true,
    summary: 'دفتر بالٍ يروي كيف اختفت القوافل التجارية المتجهة نحو العاصمة تسوكيشيرو.',
  },
  {
    id: 'bamboo_pact',
    title: 'ميثاق وادي تاكيهارا',
    region: 'وادي تاكيهارا',
    hint: 'وسط غابة الخيزران الكثيفة في تاكيهارا.',
    loreId: 'lore_bamboo',
    x: -216,
    y: 0,
    z: 186,
    worldPickup: true,
    summary: 'لوح خشبي محفور عليه عهد مبارز الخيزران بحراسة الممر الضيق.',
  },
  {
    id: 'east_chronicle',
    title: 'سجل كشّافي ميزوناري',
    region: 'براري ميزوناري',
    hint: 'قرب الجسر الأوسط فوق وادي ميزوناري.',
    loreId: 'lore_east_scouts',
    x: 72,
    y: 0,
    z: 174,
    worldPickup: true,
    summary: 'مذكرات توثق انتشار الأشباح والذئاب في غابات السرو بين الحصن والقرية.',
  },
  {
    id: 'moon_tablet',
    title: 'لوح معبد كاسومي المكسور',
    region: 'معبد كاسومي',
    hint: 'عند شرفة الشلالات خلف باغودا كاسومي.',
    loreId: 'lore_moon_temple',
    x: 354,
    y: 3.0,
    z: -144,
    worldPickup: true,
    summary: 'نقش حجري يروي قصة جرس كاسومي الفضي وتطهير مياه الجبل المقدسة.',
  },
  {
    id: 'miko_letter',
    title: 'وشاح ورسالة ميكو',
    region: 'حي كاغاريبي',
    hint: 'بين الأنقاض المحترقة وسط حي كاغاريبي.',
    loreId: 'lore_miko',
    x: -192,
    y: 0,
    z: -138,
    worldPickup: true,
    summary: 'رسالة مطوية داخل وشاح ممزق: «لم أُختطف يا هانا، جئت أستعيد قلادة أمي من رماد بيتنا».',
  },
  {
    id: 'guard_ledger',
    title: 'سجل الحرس السري',
    region: 'حي كاغاريبي',
    hint: 'قرب برج الرماد الشمالي في حي كاغاريبي.',
    loreId: 'lore_guard_ledger',
    x: -246,
    y: 0,
    z: -210,
    worldPickup: true,
    summary: 'قائمة أوامر قائد الحرس رايدن بإشعال الحي وإغلاق طرق الإمداد.',
  },
  {
    id: 'monk_scroll',
    title: 'تعاليم حصن تيتسوموري',
    region: 'حصن تيتسوموري',
    hint: 'في ساحة التدريب العليا داخل حصن تيتسوموري.',
    loreId: 'lore_monks_cliff',
    x: 378,
    y: 3.2,
    z: 126,
    worldPickup: true,
    summary: 'مخطوطة تشرح كيف صاغ الحدّادون والرهبان الذراع الاصطناعية لقتال لعنة المملكة.',
  },
  {
    id: 'goro_carving',
    title: 'نقش العملاق غورو',
    region: 'براري ميزوناري',
    hint: 'عند دائرة السرو الحجرية في غرب ميزوناري.',
    loreId: 'lore_goro',
    x: -42,
    y: 0,
    z: 78,
    worldPickup: true,
    summary: 'نحت خشن على جذع سرو ضخم يروي قصة الحطاب غورو قبل أن يسلب الضباب عقله.',
  },
  {
    id: 'takeda_oath',
    title: 'وصية تاكيدا القديمة',
    region: 'حصن تيتسوموري',
    hint: 'عند البوابة الغربية لحصن تيتسوموري.',
    loreId: 'lore_takeda',
    x: 234,
    y: 0,
    z: 138,
    worldPickup: true,
    summary: 'رسالة كُسِر ختمها: «حين رفضت حرق حي كاغاريبي، طردوني خارج أسوار تيتسوموري».',
  },
  {
    id: 'kage_crown',
    title: 'تاج كاغي الملعون',
    region: 'إمارة تسوكيشيرو',
    hint: 'في ساحة القصر الإمبراطوري بأعالي تسوكيشيرو.',
    loreId: 'lore_kage_fall',
    x: 0,
    y: 3.6,
    z: -816,
    worldPickup: false,
    summary: 'خوذة متصدعة تتوهج بوهج قاتم؛ دليل ميثاق الشوغون مع دم التنين الأسود.',
  },
  {
    id: 'bamboo_shrine_bell',
    title: 'نقش مزار تاكيهارا المنسي',
    region: 'وادي تاكيهارا',
    hint: 'عند الأطلال الحجرية شمال غرب وادي تاكيهارا.',
    loreId: 'lore_bamboo_shrine',
    x: -306,
    y: 0,
    z: 120,
    worldPickup: true,
    summary: 'لوح يشمي قديم يكشف تاريخ مدرسة السيفين التي ازدهرت بين أشجار الخيزران.',
  },
  {
    id: 'tsune_blueprint',
    title: 'مخطط القمة المتجمدة',
    region: 'قمم يوكيتسومي',
    hint: 'في القرية الجبلية المعزولة بقمم يوكيتسومي.',
    loreId: 'lore_tsune_blueprint',
    x: 408,
    y: 7.0,
    z: -444,
    worldPickup: true,
    summary: 'رسوم هندسية توثّق أسرار بناء الحصون والذراع الميكانيكية فوق المرتفعات الثلجية.',
  },
  {
    id: 'kage_altar_tablet',
    title: 'لوح ميثاق كوكوين الملكي',
    region: 'أعماق كوكوين',
    hint: 'في قاعة الدفن الملكية العميقة تحت الأرض.',
    loreId: 'lore_kage_crypt',
    x: -126,
    y: -3.0,
    z: -504,
    worldPickup: true,
    summary: 'نقش قديم يكشف كيف خُتمت السراديب الملكية تحت العاصمة لحماية إرث الأباطرة.',
  },
  {
    id: 'sunken_edict',
    title: 'نقش القرابين البحرية',
    region: 'ساحل ناميكاغي',
    hint: 'عند الجزيرة الصخرية غرب مرفأ ناميكاغي.',
    loreId: 'lore_sunken_tunnel',
    x: -564,
    y: 0.8,
    z: 324,
    worldPickup: true,
    summary: 'لوح حجري يروي حكاية الكهف الساحلي الذي يربط بحر ناميكاغي بمجاري كاغاريبي.',
  },
  {
    id: 'goro_charm',
    title: 'تميمة حدائق تسوكيشيرو',
    region: 'إمارة تسوكيشيرو',
    hint: 'في الجناح الإداري الشرقي لإمارة تسوكيشيرو.',
    loreId: 'lore_goro_roots',
    x: 246,
    y: 1.6,
    z: -726,
    worldPickup: true,
    summary: 'ختم إمبراطوري قديم يثبت أن تسوكيشيرو كانت عاصمة السلم قبل صعود الظلال.',
  },
  {
    id: 'grotto_tablet',
    title: 'لوح كهف المد الساحلي',
    region: 'ساحل ناميكاغي',
    hint: 'داخل كهف المد شمال ساحل ناميكاغي.',
    loreId: 'lore_sunken_grotto',
    x: -408,
    y: 0,
    z: -42,
    worldPickup: true,
    summary: 'وثيقة مهربي البحر توضح فتح بوابة المجاري المؤدية إلى حي كاغاريبي.',
  },
];

export interface LoreEntry {
  id: string;
  cat: 'world' | 'chars';
  title: string;
  subtitle: string;
  unlockHint: string;
  text: string;
}

export const LORE_ENTRIES: LoreEntry[] = [
  {
    id: 'lore_kingdom_history',
    cat: 'world',
    title: 'تاريخ مملكة كاغيتسورو',
    subtitle: 'من عهد السلم إلى ليلة الكسوف',
    unlockHint: 'يُفتح مع بداية رحلتك في قرية أوكيبا.',
    text: 'قامت مملكة كاغيتسورو على تحالف عشرة أقاليم تربطها أنهار وممرات جبلية ومعبد كاسومي. قبل خمس سنوات، في ليلة خسوفٍ قرمزي، خشِي الشوغون كاغي سقوط عرشه، فأعاد تحريف ميثاق التنين الأسود المدفون في سراديب كوكوين، مطلقًا الضباب والتعفّن في أنحاء المملكة.',
  },
  {
    id: 'lore_factions',
    cat: 'world',
    title: 'قوى كاغيتسورو الثلاث',
    subtitle: 'الشوغونية والمعبد والمنشقّون',
    unlockHint: 'تحدث مع الراهب إنشين أو الناسك هاروكي أو اجمع مرسوم كاغيتسورو.',
    text: 'تتصارع في المملكة ثلاث قوى: حامية الشوغون التي تطبق العزلة بأمر كاغي، وحرّاس معبد كاسومي الذين يحاولون تنقية المياه وتوازن الأرواح، والمنشقون والحرفيون بقيادة تاكيدا وساداو والحداد تسونه الذين صاغوا الذراع الاصطناعية لمواجهة الكسوف.',
  },
  {
    id: 'lore_seal_gate',
    cat: 'world',
    title: 'حاجز القصر الإمبراطوري',
    subtitle: 'سر الأختام القرمزية في تسوكيشيرو',
    unlockHint: 'اقترب من بوابة القصر في تسوكيشيرو أو اهزم أحد زعماء الأقاليم.',
    text: 'حين أغلق كاغي إمارة تسوكيشيرو، ربط بوابته بحاجز قرمزي لا ينكسر إلا بجمع ثلاثة أختام من زعماء الأقاليم الرئيسيين. غير أن الأسطورة تهمس بأن حمل خمسة أختام يضعف قبضة الميثاق نفسه.',
  },
  {
    id: 'lore_namikage_fleet',
    cat: 'world',
    title: 'أساطيل ساحل ناميكاغي',
    subtitle: 'المهربون وطريق البحر السري',
    unlockHint: 'زُر ساحل ناميكاغي أو التقط نقش القرابين البحرية.',
    text: 'كان ساحل ناميكاغي شريان التجارة الغربي لكاغيتسورو. وبعد الحصار، حفر البحارة والمهربون ممرًا مائيًا تحت الشعاب يربط المرفأ بمجاري حي كاغاريبي، وأخفوا فيه سجل القرابين القديمة.',
  },
  {
    id: 'lore_yukitsume_oath',
    cat: 'world',
    title: 'عزلة قمم يوكيتسومي',
    subtitle: 'الحرس الصامت في الشمال الشرقي',
    unlockHint: 'ابلغ قمم يوكيتسومي أو التقط مخطط القمة المتجمدة.',
    text: 'فوق جسور الثلج المعلّقة، لجأ الناسك هاروكي ليحفظ تاريخ الأقاليم العشرة بعيدًا عن نيران الشوغون. ومن تلك القمم يلتف ممر جليدي سري يتجاوز خطوط تيتسوموري نحو تسوكيشيرو.',
  },
  {
    id: 'lore_true_ending_hint',
    cat: 'world',
    title: 'أسطورة قطع العهد',
    subtitle: 'دليل النهاية السرية',
    unlockHint: 'اكتشف أحد ألواح الميثاق الثلاثة (كوكوين أو ناميكاغي أو يوكيتسومي).',
    text: 'لا يكفي إسقاط الشوغون وحده لكسر الكسوف. تروي النقوش المبعثرة أن من يطهّر جرس معبد كاسومي، ويجمع خمسة أختام من زعماء الأقاليم، ويستعيد ألواح الحقيقة الثلاثة في كوكوين وناميكاغي ويوكيتسومي، يستطيع قطع ميثاق التنين الأسود إلى الأبد.',
  },
  {
    id: 'lore_edict',
    cat: 'world',
    title: 'مرسوم عزلة كاغيتسورو',
    subtitle: 'التاريخ المبكر للكسوف',
    unlockHint: 'التقط «مرسوم كاغيتسورو الأول» عند بوابة أوكيبا الجنوبية.',
    text: 'قبل خمس سنوات، كانت قرية أوكيبا ممرًّا مزدهرًا بين معبد كاسومي وميناء ناميكاغي. في ليلة خسوف، أصدر الشوغون كاغي مرسوم العزلة، وأغلق الجسور نحو إمارة تسوكيشيرو، وأمر الحرس بإسكات كل من يسأل عن الضباب.',
  },
  {
    id: 'lore_gate_wardens',
    cat: 'world',
    title: 'أختام بوابة أوكيبا',
    subtitle: 'حصار كورين والحرس الجنوبي',
    unlockHint: 'التقط «لوح حرّاس بوابة أوكيبا».',
    text: 'بعد المرسوم الأول، عُيّن المحارب كورين حارسًا لبوابة أوكيبا ليقطع الإمدادات بين الجنوب وبراري ميزوناري، حاملاً خرزة صلاة واحدة نُزعت من معابد القرية.',
  },
  {
    id: 'lore_kurosawa',
    cat: 'world',
    title: 'صمت قرية أوكيبا',
    subtitle: 'أيام الحصار الأولى',
    unlockHint: 'التقط «يوميات مزارعي أوكيبا» بين بيوت القرية.',
    text: 'تقلّصت أوكيبا إلى بضعة بيوت خشبية. اختفى معظم المقاتلين على طريق حصن تيتسوموري، بينما بقي التاجر جيمبي وهانا ينتظران عودة المفقودين من حي كاغاريبي المحترق.',
  },
  {
    id: 'lore_bamboo',
    cat: 'world',
    title: 'مبارز وادي تاكيهارا',
    subtitle: 'عهد السيفين بين الخيزران',
    unlockHint: 'التقط «ميثاق وادي تاكيهارا» في غابة الخيزران.',
    text: 'كان ذو السيفين تلميذًا في مدرسة السيف السريع قبل أن يتمرّد على جمود الحامية. نُفي إلى وادي تاكيهارا ليصبح سيفاه حارسًا وحيدًا للضباب الغربي بين السيقان الخضراء.',
  },
  {
    id: 'lore_bamboo_shrine',
    cat: 'world',
    title: 'مزار تاكيهارا المنسي',
    subtitle: 'تاريخ مدرسة الظل الغربي',
    unlockHint: 'التقط «نقش مزار تاكيهارا المنسي».',
    text: 'خلف أشجار الخيزران الكثيفة قام مزار قديم لتدريب حراس الصمت. عندما رفض شيخ المزار كاجيرو خدمة الشوغون، أُغلق المزار بختم اليشم وبقي شبحه يجوب الوادي.',
  },
  {
    id: 'lore_east_scouts',
    cat: 'world',
    title: 'كشّافو براري ميزوناري',
    subtitle: 'معركة الجسر الأوسط',
    unlockHint: 'التقط «سجل كشّافي ميزوناري».',
    text: 'قبل سقوط حي كاغاريبي، خاض كشّافو ميزوناري معركة خاسرة ضد السيّاف نوبورو الذي قطع طريق الإغاثة القادم من معبد كاسومي وحصن تيتسوموري.',
  },
  {
    id: 'lore_moon_temple',
    cat: 'world',
    title: 'أجراس معبد كاسومي',
    subtitle: 'تاريخ المعبد والراهب الساقط',
    unlockHint: 'التقط «لوح معبد كاسومي المكسور» عند الشلالات.',
    text: 'بُني معبد كاسومي لتنقية مياه المملكة وموازنة أرواح المحاربين. لكن الراهب جينكاي شرب من ماء تسوكيشيرو الملوث، فكسر الجرس الفضي وانقلب برمحه على إخوته.',
  },
  {
    id: 'lore_miko',
    cat: 'world',
    title: 'رماد حي كاغاريبي',
    subtitle: 'قصة الشقيقتين هانا وميكو',
    unlockHint: 'التقط «وشاح ورسالة ميكو» في حي كاغاريبي.',
    text: 'عندما اشتعل حي كاغاريبي بأمر قائد الحرس، فرت هانا جنوبًا نحو أوكيبا بينما تسللت أختها ميكو بين الجدران المنهارة لاستعادة ذكرى عائلتها، فحوصرت هناك.',
  },
  {
    id: 'lore_guard_ledger',
    cat: 'world',
    title: 'مؤامرة الحرس الأحمر',
    subtitle: 'سجل قائد الحرس رايدن',
    unlockHint: 'التقط «سجل الحرس السري» شمال حي كاغاريبي.',
    text: 'تكشف الوثائق أن قائد الحرس رايدن هو من أمر بإحراق حي كاغاريبي وقطع الإمدادات عن المنشقين، ليثبت ولاءه الأعمى للشوغون كاغي في تسوكيشيرو.',
  },
  {
    id: 'lore_monks_cliff',
    cat: 'world',
    title: 'سر الذراع الاصطناعية',
    subtitle: 'تحالف حدّادي تيتسوموري والرهبان',
    unlockHint: 'التقط «تعاليم حصن تيتسوموري».',
    text: 'عندما عجز السيافون العاديون عن اختراق دروع القصر، اجتمع الحداد تسونه مع رهبان الجبل وابتكروا ذراعًا ميكانيكية من النحاس والفولاذ، تُشغّلها أرواح الساقطين.',
  },
  {
    id: 'lore_tsune_blueprint',
    cat: 'world',
    title: 'مخطط القمة المتجمدة',
    subtitle: 'عهد الحداد تسونه والراهب إنشين',
    unlockHint: 'التقط «مخطط القمة المتجمدة» في قمم يوكيتسومي.',
    text: 'في القرية الجبلية بقمم يوكيتسومي اجتمع تسونه وإنشين سرًّا وصنعا النموذج الأول للذراع الاصطناعية، وأدرجَا في هامشه معادلة فصل رموز الأرواح عن ميثاق الدم.',
  },
  {
    id: 'lore_goro',
    cat: 'world',
    title: 'مأساة العملاق غورو',
    subtitle: 'حارس براري ميزوناري',
    unlockHint: 'التقط «نقش العملاق غورو» في غرب ميزوناري.',
    text: 'لم يكن غورو وحشًا في شبابه؛ كان حطّابًا ضخمًا يحمي قوافل الأخشاب بين تاكيهارا وأوكيبا. لكن تعفّن التنين الأسود تضخّم في جسده، فحوّل مطرقته إلى نقمة عمياء.',
  },
  {
    id: 'lore_goro_roots',
    cat: 'world',
    title: 'قلب الحطّاب وحدائق تسوكيشيرو',
    subtitle: 'تميمة السلم المنسي',
    unlockHint: 'التقط «تميمة حدائق تسوكيشيرو».',
    text: 'تثبت التمائم الإمبراطورية القديمة أن حدائق تسوكيشيرو كانت ملتقى السلم قبل الكسوف؛ وفي كهف السرو بميزوناري احتفظ غورو بتمائم مماثلة لأطفال القرية الذين أنقذهم.',
  },
  {
    id: 'lore_takeda',
    cat: 'world',
    title: 'المنشقّون في حصن تيتسوموري',
    subtitle: 'سقوط كتيبة الشرف',
    unlockHint: 'التقط «وصية تاكيدا القديمة» عند بوابة الحصن.',
    text: 'انقسمت كتيبة تيتسوموري ليلة الحصار. من رفضوا إحراق حي كاغاريبي قُتلوا أو أُصيبوا مثل تاكيدا الذي صمد عند أطراف الحصن منتظرًا من يفتح الطريق.',
  },
  {
    id: 'lore_kage_fall',
    cat: 'world',
    title: 'ميثاق التنين الأسود',
    subtitle: 'الحقيقة خلف الشوغون كاغي',
    unlockHint: 'اهزم «الشوغون كاغي» في إمارة تسوكيشيرو.',
    text: 'لم يبحث كاغي عن الخلود لنفسه فقط، بل خاف من زوال عهده. فاستحضر قوة التنين الأسود داخل تسوكيشيرو؛ ما منحه ثلاثة أوجه قتالية متجددة لكنه سمّم كاغيتسورو بتعفّن التنين.',
  },
  {
    id: 'lore_kage_crypt',
    cat: 'world',
    title: 'سرداب القرابين في كوكوين',
    subtitle: 'الميثاق الملكي المحرّف',
    unlockHint: 'التقط «لوح ميثاق كوكوين الملكي» في أعماق كوكوين.',
    text: 'في السراديب الملكية تحت تسوكيشيرو، يروي اللوح كيف صاغ الأباطرة الأوائل ميثاقًا لحفظ التوازن، وكيف حرّفه كاغي إلى سجن من الضباب والدم ليبقى في العرش.',
  },
  {
    id: 'lore_sunken_tunnel',
    cat: 'world',
    title: 'نقش القرابين البحرية',
    subtitle: 'مفتاح تطهير اللعنة من ساحل ناميكاغي',
    unlockHint: 'التقط «نقش القرابين البحرية» في ساحل ناميكاغي.',
    text: 'دوّن غواصو المعبد في هذا اللوح الحجري أن ملح البحر المقدس وحده، حين يُمزج برنين جرس كاسومي المطهّر وميثاق كوكوين، يفكّ عقدة التنين الأسود.',
  },
  {
    id: 'lore_sunken_grotto',
    cat: 'world',
    title: 'كهف المد الساحلي',
    subtitle: 'ملاذ الغواصين بين ناميكاغي وكاغاريبي',
    unlockHint: 'التقط «لوح كهف المد الساحلي» في ناميكاغي.',
    text: 'كهف مضاء ببلورات المياه الباردة، خُبّئت فيه خرزات الصلاة وكهرمان التنين بعيدًا عن أعين جيش كاغي، ويمتد منه ممر سري نحو مجاري حي كاغاريبي.',
  },
  {
    id: 'lore_ending_light',
    cat: 'world',
    title: 'سجل النهاية: ختم النور',
    subtitle: 'انقشاع الضباب مؤقتًا',
    unlockHint: 'حقّق نهاية «فجر كاغيتسورو: ختم النور» مع الراهب إنشين.',
    text: 'أعدتَ ختم النور فوق بوابة أوكيبا بعد سقوط الشوغون. هدأت المملكة وعادت القوافل، وإن بقي أصل اللعنة نائمًا في أعماق كوكوين.',
  },
  {
    id: 'lore_ending_shadow',
    cat: 'world',
    title: 'سجل النهاية: وريث الظلام',
    subtitle: 'عرش الصمت في تسوكيشيرو',
    unlockHint: 'حقّق نهاية «طريق الظلال: وريث النصل» مع الراهب إنشين.',
    text: 'احتفظتَ بنصل الظلام وتاج كاغي لحكم كاغيتسورو بيد من حديد. استقر السلام بالرهبة، وظلت الأجراس صامتة تنتظر فجرًا لم يأتِ.',
  },
  {
    id: 'lore_true_ending',
    cat: 'world',
    title: 'سجل النهاية الحقيقية: الفجر الأبدي',
    subtitle: 'قطع لعنة التنين إلى الأبد',
    unlockHint: 'اجمع 5 أختام وألواح الحقيقة الثلاثة وطهّر جرس كاسومي ثم اهزم كاغي وعد لإنشين.',
    text: 'جمعتَ الحكمة من أقاصي كاغيتسورو: كوكوين وناميكاغي ويوكيتسومي وكاسومي. لم ترث العرش ولم تكتفِ بتجديد السجن، بل قطعتَ ميثاق التنين الأسود فأشرقت شمس حرة إلى الأبد.',
  },
  // Characters & Bosses
  {
    id: 'char_enshin',
    cat: 'chars',
    title: 'الراهب إنشين',
    subtitle: 'حارس بوابة أوكيبا والختم القديم',
    unlockHint: 'تحدث مع الراهب إنشين في قرية أوكيبا.',
    text: 'راهب مسن نذر نفسه لحماية بوابة أوكيبا. يعرف أن القيامة المتكررة تثقل أرواح أهل كاغيتسورو، ويحمل مفتاح اختيار المصير النهائي بعد سقوط الشوغون كاغي.',
  },
  {
    id: 'char_hana_miko',
    cat: 'chars',
    title: 'هانا وميكو',
    subtitle: 'شقيقتا قرية أوكيبا',
    unlockHint: 'تحدث مع هانا أو اعثر على ميكو في حي كاغاريبي.',
    text: 'هانا تمثل أمل أوكيبا المتبقي، أما ميكو فهي صامتة شجاعة بقيت وسط رماد كاغاريبي. مصيرهما معلق بقرارك بين لمّ الشمل أو احترام العهد القديم.',
  },
  {
    id: 'char_ayame',
    cat: 'chars',
    title: 'الراهبة الصامتة أيامي',
    subtitle: 'حارسة معبد كاسومي',
    unlockHint: 'قابل الراهبة أيامي أمام معبد كاسومي.',
    text: 'الناجية الوحيدة من كهنة كاسومي. تطهير الجرس المقدس معها ليس مجرد رحمة؛ بل ركن أساسي لقطع لعنة التنين الأسود من جذورها.',
  },
  {
    id: 'char_kenji',
    cat: 'chars',
    title: 'الصياد العجوز كينجي',
    subtitle: 'ناجي وادي تاكيهارا',
    unlockHint: 'تحدث مع الصياد كينجي قرب تخوم تاكيهارا.',
    text: 'عرف العملاق غورو قبل أن يصيبه الجنون في براري ميزوناري. يحلم بأن يرتاح صديقه القديم من ألمه دون أن يُنسى كحامٍ للقوافل.',
  },
  {
    id: 'char_sadao_takeda',
    cat: 'chars',
    title: 'المنبوذ ساداو وتاكيدا',
    subtitle: 'وجهان لانشقاق حصن تيتسوموري',
    unlockHint: 'قابل تاكيدا عند حصن تيتسوموري أو ساداو في كاغاريبي.',
    text: 'تاكيدا يبحث عن العدالة وتبرئة المنشقين، بينما يجمع ساداو أسرار الحرس لإسقاط الفاسدين. لمن تسلم سجل الحرس السري يحدد موازين القوى.',
  },
  {
    id: 'char_haruki',
    cat: 'chars',
    title: 'ناسك القمة هاروكي',
    subtitle: 'مؤرخ قمم يوكيتسومي',
    unlockHint: 'تسلّق قمم يوكيتسومي وقابل الناسك هاروكي.',
    text: 'يقضي أيامه فوق الصخور الثلجية مطلًا على الأقاليم العشرة. يحتفظ بأسرار الممر الجليدي نحو تسوكيشيرو ويرشد الباحثين عن الحقيقة الكاملة.',
  },
  {
    id: 'boss_raiden_jinkai',
    cat: 'chars',
    title: 'حماة الشوغون وزعماء الأقاليم',
    subtitle: 'شبكة الأختام في كاغيتسورو',
    unlockHint: 'اهزم أيًّا من الزعماء الرئيسيين أو المصغرين.',
    text: 'وزّع الشوغون كاغي قادة متمرسين في كل إقليم: كورين وكاجيرو ونوبورو ورايدن وجينكاي، إلى جانب الزعماء العشرة الذين يحرسون أختام حاجز تسوكيشيرو.',
  },
  {
    id: 'boss_kage',
    cat: 'chars',
    title: 'الشوغون كاغي',
    subtitle: 'سيد تسوكيشيرو ذو الأوجه الثلاثة',
    unlockHint: 'واجه الشوغون كاغي في ساحة القصر الإمبراطوري.',
    text: 'مقاتل بارع يتقن الكاتانا، ثم الرمح الطويل، وأخيرًا القتال المزدوج بسيفين. إرادته الملعونة هي ما يبقي الكسوف خانقًا لمملكة كاغيتسورو.',
  },
  ...ALL_MINI_BOSSES.map((mb) => ({
    id: `lore_${mb.id}`,
    cat: 'chars' as const,
    title: mb.loreTitle,
    subtitle: `${mb.name} — ${mb.regionName}`,
    unlockHint: `اهزم «${mb.title}» في إقليم ${mb.regionName}.`,
    text: mb.loreText,
  })),
  ...MAIN_BOSSES.map((mb) => ({
    id: `lore_main_${mb.id}`,
    cat: 'chars' as const,
    title: mb.loreTitle,
    subtitle: `زعيم رئيسي · ${mb.regionName}`,
    unlockHint: `اهزم «${mb.name}» في إقليم ${mb.regionName}.`,
    text: mb.loreText,
  })),
];

export interface RegionMilestoneDef {
  id: string;
  name: string;
  secret?: boolean;
  shrines: number[];
  bosses: string[];
  chests: string[];
  items: number[];
  storyItems: string[];
  rewardText: string;
  applyReward: (sv: SaveState, gain: (id: string, n: number) => void) => void;
}

export const REGION_GOALS: RegionMilestoneDef[] = [
  {
    id: 'aokiba_hamlet',
    name: 'قرية أوكيبا',
    shrines: [0, 1],
    bosses: [],
    chests: ['chest_gate', 'chest_village', 'chest_sunken_south'],
    items: [0],
    storyItems: ['edict_kage', 'kuro_seal', 'kurosawa_diary'],
    rewardText: '+150 Sen · +2 حديد · +1 شراب المحارب',
    applyReward: (sv, gain) => {
      sv.coin += 150;
      sv.iron += 2;
      gain('sake', 1);
    },
  },
  {
    id: 'mizunari_wilds',
    name: 'براري ميزوناري',
    shrines: [2],
    bosses: ['oni'],
    chests: ['chest_east', 'chest_oni_hollow'],
    items: [2, 5],
    storyItems: ['east_chronicle', 'goro_carving'],
    rewardText: '+1 جوهر القمر · +3 خشب حديدي · +250 Sen',
    applyReward: (sv, gain) => {
      sv.coin += 250;
      gain('essence', 1);
      gain('wood', 3);
    },
  },
  {
    id: 'tetsumori_citadel',
    name: 'حصن تيتسوموري',
    shrines: [3, 4],
    bosses: [],
    chests: ['chest_road', 'chest_north'],
    items: [1],
    storyItems: ['monk_scroll', 'takeda_oath'],
    rewardText: '+1 فولاذ القمر · +4 حديد · +300 Sen',
    applyReward: (sv) => {
      sv.coin += 300;
      sv.iron += 4;
      sv.mat += 1;
    },
  },
  {
    id: 'kasumi_shrine',
    name: 'معبد كاسومي',
    shrines: [5, 6],
    bosses: ['mnk'],
    chests: ['chest_temple', 'chest_sunken_east'],
    items: [],
    storyItems: ['moon_tablet'],
    rewardText: '+1 جوهر القمر · +2 تعويذة الحجر · +280 Sen',
    applyReward: (sv, gain) => {
      sv.coin += 280;
      gain('essence', 1);
      gain('ward', 2);
    },
  },
  {
    id: 'namikage_shore',
    name: 'ساحل ناميكاغي',
    shrines: [7],
    bosses: [],
    chests: ['chest_sunken_grotto'],
    items: [11],
    storyItems: ['sunken_edict', 'grotto_tablet'],
    rewardText: '+1 كهرمان التنين · +2 حرير أحمر · +320 Sen',
    applyReward: (sv, gain) => {
      sv.coin += 320;
      gain('amber', 1);
      gain('silk', 2);
    },
  },
  {
    id: 'takehara_basin',
    name: 'وادي تاكيهارا',
    shrines: [8],
    bosses: ['mb_bamboo'],
    chests: ['chest_bamboo', 'chest_bamboo_shrine', 'chest_sunken_bamboo'],
    items: [8],
    storyItems: ['bamboo_pact', 'bamboo_shrine_bell'],
    rewardText: '+1 جوهر القمر · +3 خشب حديدي · +260 Sen',
    applyReward: (sv, gain) => {
      sv.coin += 260;
      gain('essence', 1);
      gain('wood', 3);
    },
  },
  {
    id: 'kagaribi_district',
    name: 'حي كاغاريبي المحترق',
    shrines: [9],
    bosses: ['cap'],
    chests: ['chest_ruins'],
    items: [3],
    storyItems: ['miko_letter', 'guard_ledger'],
    rewardText: '+1 كهرمان التنين · +3 بارود · +340 Sen',
    applyReward: (sv, gain) => {
      sv.coin += 340;
      gain('amber', 1);
      gain('powder', 3);
    },
  },
  {
    id: 'yukitsume_peaks',
    name: 'قمم يوكيتسومي',
    shrines: [10],
    bosses: [],
    chests: ['chest_cliff', 'chest_mist_peak'],
    items: [4, 10],
    storyItems: ['tsune_blueprint'],
    rewardText: '+1 كهرمان التنين · +1 فولاذ القمر · +400 خبرة',
    applyReward: (sv, gain) => {
      sv.xp += 400;
      sv.mat += 1;
      gain('amber', 1);
    },
  },
  {
    id: 'kokuen_depths',
    name: 'أعماق كوكوين',
    shrines: [11],
    bosses: [],
    chests: ['chest_secret_crypt'],
    items: [7, 9],
    storyItems: ['kage_altar_tablet'],
    rewardText: '+2 فولاذ القمر · +1 كهرمان التنين · +520 Sen',
    applyReward: (sv, gain) => {
      sv.coin += 520;
      sv.mat += 2;
      gain('amber', 1);
    },
  },
  {
    id: 'tsukishiro_dominion',
    name: 'إمارة تسوكيشيرو الإمبراطورية',
    shrines: [12, 13],
    bosses: ['boss'],
    chests: ['chest_court'],
    items: [6],
    storyItems: ['kage_crown', 'goro_charm'],
    rewardText: '+1 كهرمان التنين · +2 فولاذ القمر · +650 Sen',
    applyReward: (sv, gain) => {
      sv.coin += 650;
      sv.mat += 2;
      gain('amber', 1);
    },
  },
];

for (const g of REGION_GOALS) {
  for (const mb of MINI_BOSSES) {
    if (mb.regionId === g.id && !g.bosses.includes(mb.id)) {
      g.bosses.push(mb.id);
    }
  }
  for (const mb of MAIN_BOSSES) {
    if (mb.regionId === g.id && !g.bosses.includes(mb.id)) {
      g.bosses.push(mb.id);
    }
  }
}

export function getRegionProgress(sv: SaveState, g: RegionMilestoneDef) {
  let total = 1; // visiting the region itself
  let done = sv.seen.includes(g.id) ? 1 : 0;

  total += g.shrines.length;
  done += g.shrines.filter((i) => sv.shr.includes(i)).length;

  total += g.bosses.length;
  done += g.bosses.filter((b) => sv.claimed.includes(b) || (b === 'boss' && sv.boss) || (b === 'oni' && sv.oni)).length;

  total += g.chests.length;
  done += g.chests.filter((c) => sv.chests.includes(c)).length;

  total += g.items.length;
  done += g.items.filter((i) => sv.got.includes(i)).length;

  total += g.storyItems.length;
  done += g.storyItems.filter((s) => sv.storyItems.includes(s)).length;

  return { done, total, complete: done >= total };
}

export function checkRegionCompletions(
  sv: SaveState,
  gain: (id: string, n: number) => void
): RegionMilestoneDef[] {
  const newlyCompleted: RegionMilestoneDef[] = [];
  for (const g of REGION_GOALS) {
    if (sv.regionDone.includes(g.id)) continue;
    const prog = getRegionProgress(sv, g);
    if (prog.complete) {
      sv.regionDone = [...sv.regionDone, g.id];
      g.applyReward(sv, gain);
      addWorldEvent(
        sv,
        `reg_done_${g.id}`,
        `استكشاف كامل: ${g.name}`,
        `أتممت استكشاف ${g.name} بالكامل ونلت مكافأة المنطقة: ${g.rewardText}.`
      );
      newlyCompleted.push(g);
    }
  }
  return newlyCompleted;
}

export interface QuestStageInfo {
  title: string;
  desc: string;
}

export interface QuestDef {
  id: string;
  name: string;
  giver: string;
  region: string;
  isMain?: boolean;
  stages: QuestStageInfo[];
  goal: (sv: SaveState) => [string, number, number, boolean?];
  summary: string;
}

export const QUESTS: Record<string, QuestDef> = {
  main: {
    id: 'main',
    name: 'ظل الشوغون (رئيسية)',
    giver: 'الراهب إنشين',
    region: 'قرية أوكيبا ← إمارة تسوكيشيرو',
    isMain: true,
    summary: 'شقّ طريقك عبر أقاليم مملكة كاغيتسورو من قرية أوكيبا إلى القصر الإمبراطوري في تسوكيشيرو.',
    stages: [
      { title: 'رحلة الأقاليم', desc: 'اعبر الغابات والحصون والمقابر القديمة نحو إمارة تسوكيشيرو في أقصى الشمال.' },
      { title: 'ساحة القصر الإمبراطوري', desc: 'اهزم الشوغون كاغي في ساحة القصر الإمبراطوري بقلب تسوكيشيرو.' },
      { title: 'القرار الأخير', desc: 'عُد إلى الراهب إنشين في قرية أوكيبا لحسم مصير المملكة.' },
    ],
    goal: (sv) => {
      if (sv.boss) return ['عُد إلى الراهب إنشين في قرية أوكيبا', -15, 426, true];
      if (sv.arr) return ['اهزم الشوغون كاغي في القصر الإمبراطوري', 0, -810];
      const sealCount = countRegionalSeals(sv.keys || []);
      if (sealCount < MAIN_BOSS_REQUIRED_SEALS && !sv.keys.includes('opened_tsukishiro_seal_gate')) {
        return [`اهزم زعماء الأقاليم لجمع أختام القصر (${sealCount}/${MAIN_BOSS_REQUIRED_SEALS})`, 0, -750];
      }
      return ['توجّه إلى القصر الإمبراطوري في تسوكيشيرو وكسر ختم التنين', 0, -756];
    },
  },
  ruins: {
    id: 'ruins',
    name: 'أخت هانا المفقودة',
    giver: 'هانا',
    region: 'قرية أوكيبا ← حي كاغاريبي المحترق',
    summary: 'انطلقت أخت هانا «ميكو» إلى حي كاغاريبي المحترق ولم تعد. ابحث عنها أو عن وشاحها وسط الأنقاض.',
    stages: [
      { title: 'تتبع الأثر', desc: 'اتجه شمالًا نحو حي كاغاريبي المحترق.' },
      { title: 'لقاء ميكو أو الوشاح', desc: 'اعثر على ميكو وسط الرماد (-192، -138) واختر مصيرها.' },
      { title: 'إبلاغ هانا', desc: 'عُد إلى هانا في قرية أوكيبا.' },
    ],
    goal: (sv) => {
      if (sv.choices.ruins === 'return_miko' || sv.choices.ruins === 'stay_miko' || sv.found) {
        return ['عُد إلى هانا في قرية أوكيبا', -30, 414, true];
      }
      return ['ابحث عن ميكو في حي كاغاريبي المحترق', -192, -138];
    },
  },
  moon_bell: {
    id: 'moon_bell',
    name: 'صدى معبد كاسومي',
    giver: 'الراهبة أيامي',
    region: 'معبد كاسومي',
    summary: 'تطلب الراهبة أيامي استعادة سر جرس كاسومي من الراهب الساقط جينكاي في التلال الصاعدة.',
    stages: [
      { title: 'لوح المعبد', desc: 'تفقّد لوح معبد كاسومي المكسور عند الشلال (354، -144).' },
      { title: 'سقوط جينكاي', desc: 'اهزم الراهب الساقط جينكاي فوق شرفة المعبد.' },
      { title: 'اختيار المصير', desc: 'عُد إلى أيامي لاختيار مصير الجرس المقدس.' },
    ],
    goal: (sv) => {
      const stage = sv.qStage.moon_bell || 1;
      if (sv.claimed.includes('mnk')) return ['عُد إلى الراهبة أيامي في معبد كاسومي', 288, -144, true];
      if (stage >= 2 || sv.storyItems.includes('moon_tablet')) return ['اهزم الراهب الساقط جينكاي', 192, -36];
      return ['تفقّد اللوح المكسور خلف معبد كاسومي', 354, -144];
    },
  },
  giant_hunt: {
    id: 'giant_hunt',
    name: 'غضب براري ميزوناري',
    giver: 'الصياد كينجي',
    region: 'وادي تاكيهارا ← براري ميزوناري',
    summary: 'يطلب الصياد كينجي اكتشاف ما أصاب الحطّاب العملاق غورو ووضع حد لمعاناته في براري ميزوناري.',
    stages: [
      { title: 'أثر العملاق', desc: 'تفقّد نقش العملاق غورو (-42، 78) في غرب ميزوناري.' },
      { title: 'معركة العملاق', desc: 'اهزم العملاق غورو في الدائرة الحجرية.' },
      { title: 'التكريم أو العتاد', desc: 'عُد إلى الصياد كينجي في وادي تاكيهارا.' },
    ],
    goal: (sv) => {
      if (sv.oni) return ['عُد إلى الصياد كينجي في وادي تاكيهارا', -186, 288, true];
      if (sv.storyItems.includes('goro_carving') || sv.seen.includes('mizunari_wilds')) return ['اهزم العملاق غورو في براري ميزوناري', -84, 84];
      return ['ابحث عن نقش غورو في غرب براري ميزوناري', -42, 78];
    },
  },
  spy_network: {
    id: 'spy_network',
    name: 'أسرار الحرس الأحمر',
    giver: 'المنبوذ ساداو',
    region: 'حي كاغاريبي ← حصن تيتسوموري',
    summary: 'كشف خيانة قائد الحرس رايدن في حي كاغاريبي وتسليم الوثائق إلى ساداو أو تاكيدا.',
    stages: [
      { title: 'سرقة السجل', desc: 'التقط «سجل الحرس السري» شمال حي كاغاريبي (-246، -210).' },
      { title: 'إسقاط رايدن', desc: 'اهزم قائد الحرس رايدن (-198، -72).' },
      { title: 'تسليم الوثائق', desc: 'سلّم السجل إلى ساداو (-54، -168) أو إلى تاكيدا (210، 126).' },
    ],
    goal: (sv) => {
      if (sv.storyItems.includes('guard_ledger') && sv.claimed.includes('cap')) {
        return ['سلّم السجل إلى ساداو أو تاكيدا الجريح', -54, -168, true];
      }
      if (sv.storyItems.includes('guard_ledger')) return ['اهزم قائد الحرس رايدن', -198, -72];
      return ['احصل على سجل الحرس السري شمال حي كاغاريبي', -246, -210];
    },
  },
  blade: {
    id: 'blade',
    name: 'سيفان في الخيزران',
    giver: 'الكشّاف رين',
    region: 'براري ميزوناري ← وادي تاكيهارا',
    summary: 'يطارد الكشّاف رين أخبار مبارز وادي تاكيهارا ذي السيفين، وتتنوع المكافأة حسب أسلوب قتالك.',
    stages: [
      { title: 'آثار تاكيهارا', desc: 'ادخل غابة الخيزران في وادي تاكيهارا.' },
      { title: 'حسم النزال', desc: 'اهزم ذا السيفين في وادي تاكيهارا (-228، 204).' },
      { title: 'تقرير الكشّاف', desc: 'عُد إلى الكشّاف رين في براري ميزوناري.' },
    ],
    goal: (sv) => {
      if ((sv.kills.dual || 0) > (sv.dualBase || 0)) return ['عُد إلى الكشّاف رين', 66, 222, true];
      return ['اهزم ذا السيفين في وادي تاكيهارا', -228, 204];
    },
  },
  gate: {
    id: 'gate',
    name: 'طريق الحصن الداخلي',
    giver: 'تاكيدا الجريح',
    region: 'حصن تيتسوموري',
    summary: 'يريد الجندي المنشق تاكيدا فتح البوابة الداخلية لحصن تيتسوموري لتسهيل المرور عبر المتاريس.',
    stages: [
      { title: 'فتح المزلاج', desc: 'التف داخل الساحة الداخلية لحصن تيتسوموري وافتح البوابة (336، 114).' },
      { title: 'تبشير تاكيدا', desc: 'عُد إلى تاكيدا الجريح عند مدخل الحصن (210، 126).' },
    ],
    goal: (sv) => (sv.door ? ['أخبر تاكيدا بأن بوابة الحصن الداخلية فُتحت', 210, 126, true] : ['افتح البوابة الداخلية لحصن تيتسوموري من الداخل', 336, 114]),
  },
  sovereign_seals: {
    id: 'sovereign_seals',
    name: 'أختام الأقاليم (رئيسية)',
    giver: 'الراهب إنشين',
    region: 'أقاليم كاغيتسورو ← تسوكيشيرو',
    isMain: true,
    summary: `اجمع ${MAIN_BOSS_REQUIRED_SEALS} أختام من زعماء الأقاليم الرئيسيين لكسر الحاجز القرمزي أمام قصر تسوكيشيرو.`,
    stages: [
      { title: 'مواجهة زعماء الأقاليم', desc: 'اهزم الزعماء الرئيسيين في الأقاليم المحيطة لانتزاع أختامهم.' },
      { title: 'كسر الحاجز القرمزي', desc: 'تقدّم إلى بوابة القصر في تسوكيشيرو (-750) وحطّم حاجز التنين.' },
    ],
    goal: (sv) => {
      const seals = countRegionalSeals(sv.keys || []);
      if (sv.keys.includes('opened_tsukishiro_seal_gate') || sv.boss) {
        return ['انفتح طريق القصر الإمبراطوري في تسوكيشيرو', 0, -810, true];
      }
      if (seals >= MAIN_BOSS_REQUIRED_SEALS) {
        return ['توجّه إلى حاجز تسوكيشيرو لكسر ختم التنين', 0, -756, true];
      }
      return [`اجمع أختام زعماء الأقاليم (${seals}/${MAIN_BOSS_REQUIRED_SEALS})`, 0, -750];
    },
  },
  dragon_truth: {
    id: 'dragon_truth',
    name: 'قطع ميثاق التنين (سرية)',
    giver: 'ألواح الميثاق القديمة',
    region: 'كوكوين · ناميكاغي · يوكيتسومي · كاسومي',
    summary: 'تحقيق سري يكشف أصل اللعنة ويفتح النهاية الحقيقية: اجمع الألواح الثلاثة، طهّر جرس كاسومي، وحز 5 أختام إقليمية.',
    stages: [
      { title: 'ألواح الحقيقة الثلاثة', desc: 'اعثر على لوح كوكوين الملكي، ونقش ساحل ناميكاغي، ومخطط قمم يوكيتسومي.' },
      { title: 'تنقية كاسومي والأختام', desc: 'طهّر جرس معبد كاسومي مع أيامي واجمع 5 أختام من زعماء الأقاليم.' },
      { title: 'الفجر الأبدي', desc: 'اهزم الشوغون كاغي ثم عُد إلى الراهب إنشين واختر قطع اللعنة.' },
    ],
    goal: (sv) => {
      const tabDefs: [string, string][] = [
        ['kage_altar_tablet', 'لوح ميثاق كوكوين الملكي (أعماق كوكوين)'],
        ['sunken_edict', 'نقش القرابين البحرية (ساحل ناميكاغي)'],
        ['tsune_blueprint', 'مخطط القمة المتجمدة (قمم يوكيتسومي)'],
      ];
      const missing = tabDefs.filter(([id]) => !sv.storyItems.includes(id));
      const tabs = tabDefs.length - missing.length;
      const seals = countRegionalSeals(sv.keys || []);
      if (missing.length > 0) {
        const [missId, label] = missing[0];
        const it = STORY_ITEMS.find((s) => s.id === missId);
        return [`ابحث عن ${label} (${tabs}/3)`, it ? it.x : -126, it ? it.z : -504];
      }
      if (!sv.bellPurify) return ['طهّر جرس معبد كاسومي مع الراهبة أيامي', 288, -144];
      if (seals < 5) return [`اجمع المزيد من أختام الأقاليم (${seals}/5)`, 0, -750];
      if (!sv.boss) return ['اهزم الشوغون كاغي في تسوكيشيرو', 0, -810];
      return ['عُد إلى إنشين لاختيار النهاية الحقيقية', -15, 426, true];
    },
  },
  citadel_oath: {
    id: 'citadel_oath',
    name: 'عهد تيتسوموري والحصن',
    giver: 'تاكيدا الجريح / الحدّاد تسونه',
    region: 'أوكيبا · ميزوناري · تيتسوموري',
    summary: 'اكسر قبضة الحامية بتصفية ثلاثة قادة إقليميين على الطرق المؤدية إلى الحصن.',
    stages: [
      { title: 'كسر الحصار', desc: 'أسقط قادة الممرات (كورين أو نوبورو أو هاراد أو رايدن) لتأمين الطرق.' },
      { title: 'تسليم التقرير', desc: 'عُد إلى تاكيدا أو الحدّاد تسونه في حصن تيتسوموري.' },
    ],
    goal: (sv) => {
      const leaders: [string, string, number, number][] = [
        ['mb_gate', 'كورين (أوكيبا)', 36, 402],
        ['mb_east', 'نوبورو (ميزوناري)', 102, 144],
        ['mb_north', 'هاراد (يوكيتسومي)', 312, -426],
        ['cap', 'رايدن (كاغاريبي)', -198, -72],
      ];
      const remaining = leaders.filter(([id]) => !sv.claimed.includes(id));
      const count = leaders.length - remaining.length;
      if (count >= 3) return ['أبلغ تاكيدا أو تسونه بتأمين الممرات', 210, 126, true];
      const [, name, lx, lz] = remaining[0];
      return [`أسقط قادة الحامية (${count}/3) · التالي: ${name}`, lx, lz];
    },
  },
  tool_axe: {
    id: 'tool_axe',
    name: 'إرث الفأس الحديدي (أداة)',
    giver: 'الصياد كينجي',
    region: 'وادي تاكيهارا ← براري ميزوناري',
    summary: 'استكشف براري ميزوناري واعثر على نقش العملاق غورو أو أسقط دب السرو/غورو لتنال الفأس المحمّل من كينجي.',
    stages: [
      { title: 'آثار براري ميزوناري', desc: 'ادخل براري ميزوناري (-84، 84) وابحث عن نقش الحطّاب غورو (-42، 78).' },
      { title: 'اختبار القوة', desc: 'اهزم العملاق غورو أو دب السرو أو 3 أعداء لإثبات قدرتك على حمل الفأس الثقيل.' },
      { title: 'استلام الفأس المحمّل', desc: 'عُد إلى الصياد كينجي في وادي تاكيهارا (-186، 288) لاستلام الفأس المحمّل.' },
    ],
    goal: (sv) => {
      const hasMark = sv.storyItems?.includes('goro_carving') || sv.oni || sv.claimed.includes('mb_mizunari_boar');
      const totalKills = Object.values(sv.kills || {}).reduce((a, b) => a + (Number(b) || 0), 0);
      const proved = sv.oni || sv.claimed.includes('mb_mizunari_boar') || totalKills >= 3;
      if (sv.seen.includes('mizunari_wilds') && hasMark && proved) {
        return ['عُد إلى الصياد كينجي في وادي تاكيهارا لاستلام الفأس المحمّل', -186, 288, true];
      }
      if (!sv.seen.includes('mizunari_wilds')) return ['استكشف براري ميزوناري', -42, 78];
      if (!hasMark) return ['اعثر على نقش غورو في براري ميزوناري', -42, 78];
      return ['أثبت قوتك في ميزوناري (غورو أو دب السرو أو 3 أعداء)', -84, 84];
    },
  },
  tool_raven: {
    id: 'tool_raven',
    name: 'ريش غراب الضباب (أداة)',
    giver: 'الكشّاف رين',
    region: 'براري ميزوناري ← وادي تاكيهارا',
    summary: 'ادخل وادي تاكيهارا وتفوّق على مبارزي الظل هناك ليكشف لك الكشّاف رين سرّ ريشة غراب الضباب.',
    stages: [
      { title: 'مراقبة الوادي', desc: 'استكشف وادي تاكيهارا غرب براري ميزوناري (-186، 384).' },
      { title: 'صمت الريش', desc: 'اهزم هوتارو أو حارس الخيزران أو مبارزاً بسيفين لإثبات رشاقتك.' },
      { title: 'استلام غراب الضباب', desc: 'عُد إلى الكشّاف رين في براري ميزوناري (66، 222) لاستلام غراب الضباب.' },
    ],
    goal: (sv) => {
      const done =
        sv.claimed.includes('mb_takehara_phantom') ||
        sv.claimed.includes('mb_bamboo') ||
        (sv.kills?.dual || 0) >= 1;
      if (sv.seen.includes('takehara_basin') && done) {
        return ['عُد إلى الكشّاف رين لاستلام غراب الضباب', 66, 222, true];
      }
      if (!sv.seen.includes('takehara_basin')) return ['استكشف وادي تاكيهارا', -186, 384];
      return ['اهزم هوتارو أو مبارزاً بسيفين في تاكيهارا', -186, 384];
    },
  },
  tool_sabimaru: {
    id: 'tool_sabimaru',
    name: 'نصل سابيمارو المسموم (أداة)',
    giver: 'المنبوذ ساداو',
    region: 'حي كاغاريبي المحترق',
    summary: 'تسلّل إلى حي كاغاريبي لاستعادة سجل الحرس السري وإسقاط رايدن أو كاجيرا مقابل نصل سابيمارو المسموم.',
    stages: [
      { title: 'أطلال كاغاريبي', desc: 'تسلّل إلى حي كاغاريبي واستعد سجل الحرس السري (-246، -210).' },
      { title: 'تصفية الرقيب', desc: 'أسقط قائد الحرس رايدن أو كاجيرا مشعل الرماد أو أفعى سامّة.' },
      { title: 'استلام سابيمارو', desc: 'عُد إلى المنبوذ ساداو شرق حي كاغاريبي (-54، -168) لاستلام سابيمارو.' },
    ],
    goal: (sv) => {
      const hasLedger = Boolean(sv.storyItems?.includes('guard_ledger'));
      const foeDown =
        sv.claimed.includes('cap') ||
        sv.claimed.includes('mb_kagaribi_pyro') ||
        (sv.kills?.venom_viper || 0) >= 1;
      if (sv.seen.includes('kagaribi_district') && hasLedger && foeDown) {
        return ['عُد إلى المنبوذ ساداو لاستلام سابيمارو', -54, -168, true];
      }
      if (!hasLedger) return ['استعد سجل الحرس السري شمال حي كاغاريبي', -246, -210];
      if (!sv.claimed.includes('cap')) return ['أسقط قائد الحرس رايدن في حي كاغاريبي', -198, -72];
      return ['أسقط كاجيرا مشعل الرماد في حي كاغاريبي', -330, -192];
    },
  },
  tool_spear: {
    id: 'tool_spear',
    name: 'رمح حامية تيتسوموري (أداة)',
    giver: 'تاكيدا الجريح',
    region: 'حصن تيتسوموري',
    summary: 'افتح البوابة الداخلية لحصن تيتسوموري وأسقط أحد قادته أو رمّاحيه لاستعادة الرمح المحمّل.',
    stages: [
      { title: 'اختراق المتراس', desc: 'افتح البوابة الداخلية لحصن تيتسوموري من الداخل (336، 114).' },
      { title: 'استعادة الرمح', desc: 'اهزم أحد قادة الحصن أو اثنين من حاملي الرماح.' },
      { title: 'استلام الرمح المحمّل', desc: 'عُد إلى تاكيدا الجريح (210، 126) لاستلام الرمح المحمّل.' },
    ],
    goal: (sv) => {
      const foeDown =
        sv.claimed.includes('mb_gate') ||
        sv.claimed.includes('mb_tetsumori_general') ||
        sv.claimed.includes('mb_tetsumori_cannon') ||
        (sv.kills?.spear || 0) >= 2;
      if (sv.door && foeDown) {
        return ['عُد إلى تاكيدا الجريح لاستلام الرمح المحمّل', 210, 126, true];
      }
      if (!sv.door) return ['افتح البوابة الداخلية لحصن تيتسوموري', 336, 114];
      return ['اهزم قائد الحصن أو اثنين من الرمّاحين', 276, 144];
    },
  },
  tool_abduction: {
    id: 'tool_abduction',
    name: 'مروحة الريح الإلهية (أداة)',
    giver: 'الناسك هاروكي',
    region: 'قمم يوكيتسومي الجليدية',
    summary: 'اصعد إلى قمم يوكيتسومي وأثبت صفاء روحك بهزيمة أحد حراس القمم أو الراهب جينكاي لتنال أداة الاختطاف الإلهي.',
    stages: [
      { title: 'رحلة القمم البيضاء', desc: 'اعبر الجسور الجليدية نحو قمم يوكيتسومي (384، -444).' },
      { title: 'إسكات حارس العاصفة', desc: 'اهزم تينغو القمم البيضاء أو فارس الصقيع أو الراهب جينكاي.' },
      { title: 'استلام الاختطاف الإلهي', desc: 'عُد إلى الناسك هاروكي في يوكيتسومي لاستلام مروحة الاختطاف الإلهي.' },
    ],
    goal: (sv) => {
      const foeDown =
        sv.claimed.includes('mb_yukitsume_tengu') ||
        sv.claimed.includes('mb_yukitsume_frost') ||
        sv.claimed.includes('mnk');
      if (sv.seen.includes('yukitsume_peaks') && foeDown) {
        return ['عُد إلى الناسك هاروكي لاستلام الاختطاف الإلهي', 384, -444, true];
      }
      if (!sv.seen.includes('yukitsume_peaks')) return ['اصعد إلى قمم يوكيتسومي الجليدية', 384, -444];
      if (!sv.claimed.includes('mb_yukitsume_frost')) return ['اهزم فارس الصقيع هيوغا في قمم يوكيتسومي', 258, -492];
      if (!sv.claimed.includes('mb_yukitsume_tengu')) return ['اهزم تينغو القمم سويجين في قمم يوكيتسومي', 474, -468];
      return ['اهزم الراهب الساقط جينكاي في معبد كاسومي', 192, -36];
    },
  },
};

export interface NpcDef {
  id: string;
  n: string;
  role: string;
  story: string;
  q?: string;
  x: number;
  y?: number;
  z: number;
  c: number;
  sit?: number;
  walk?: number;
  look?: number;
  shop?: 1 | 'yuki' | 'smith';
  loreId?: string;
  hi: string;
  offer?: string;
  world: string[];
  foe: string[];
  bossLines?: {
    kage?: string;
    oni?: string;
    cap?: string;
    mnk?: string;
  };
  mainBossLines?: Record<string, string>;
  choiceLines?: Record<string, string>;
  endingLines?: Record<string, string>;
  gift?: {
    id: string;
    qty: number;
    label: string;
    cond: (sv: SaveState) => boolean;
  };
}

export const NPCS: NpcDef[] = [
  {
    id: 'enshin',
    n: 'الراهب إنشين',
    role: 'حارس بوابة التوريي الأولى',
    story: 'راهب مسن نجا من تطهير المعابد؛ يعيش عند البوابة الجنوبية ليحذّر العابرين من لعنة القلعة ويحفظ توازن الأختام.',
    q: 'main',
    x: -15,
    z: 426,
    c: 0x8a4a1a,
    sit: 1,
    loreId: 'char_enshin',
    hi: 'الضباب يخيّم على مملكة كاغيتسورو ما دام الشوغون كاغي متحصّنًا في العاصمة تسوكيشيرو.',
    offer: 'اعبر الأقاليم العشرة نحو القصر الإمبراطوري في تسوكيشيرو، اهزم الشوغون كاغي، ثم عُد إليّ.',
    world: [
      'تنفتح أمامك طرق مملكة كاغيتسورو من قرية أوكيبا نحو غابات ميزوناري وحصن تيتسوموري وساحل ناميكاغي.',
      'المعابد الزرقاء تحفظ روحك عند السقوط، وتتيح السفر السريع بين أقاليم المملكة.',
      'ابحث عن الصناديق والأختام والممرات السرية لفتح كامل طرق المملكة.',
    ],
    foe: [
      'للشوغون ثلاثة أوجه: يبدأ بالكاتانا، ثم يحمل الرمح، ثم يقاتل بسيفين!',
      'العلامة الحمراء لا تُصدّ. راوغ نحو الطعنة واقفز فوق المسح الأرضي.',
    ],
    bossLines: {
      oni: 'سمعت صدى سقوط العملاق غورو في براري ميزوناري. لقد حرّرت روحه من جنون التعفّن.',
      mnk: 'تطهير معبد كاسومي من جينكاي أضعف قبضة الظلام عن الطرق الجبلية.',
      kage: 'لقد سقط الشوغون كاغي في تسوكيشيرو! الضباب ينجلي ببطء، وما زال قرار الختم بين يديك.',
    },
    endingLines: {
      seal_light: 'أعدتَ ختم النور، وها هي أوكيبا تتنفس فجرًا هادئًا من جديد. لكن راقب الأعماق إن تحرّك التنين يومًا.',
      shadow_lord: 'ارتديتَ عباءة الظلال... لم أكن أتمنى هذا الطريق، لكن أتمنى ألا تُعميك القوة كما أعمت كاغي.',
      dragon_severance: 'ما فعلتَه تجاوز كل صلواتنا: قطعتَ ميثاق التنين الأسود نفسه. مملكة كاغيتسورو حرة إلى الأبد.',
    },
    choiceLines: {
      moon_bell_purify: 'أشعر برنين جرس كاسومي النقي يصل إلى هنا... قد تنجح في ما عجزنا عنه جميعًا.',
      moon_bell_dark: 'تحرير ظلام الجرس يقرّبك من نصل الشوغون... فاحذر على روحك.',
    },
  },
  {
    id: 'hana',
    n: 'هانا',
    role: 'ناجية من قرية أوكيبا',
    story: 'تعيش في قرية أوكيبا وتراقب الطريق الشمالي ليل نهار بانتظار عودة أختها الصغرى ميكو من حي كاغاريبي المحترق.',
    q: 'ruins',
    x: -30,
    z: 414,
    c: 0x3a5a6a,
    walk: 2.5,
    loreId: 'char_hana_miko',
    hi: 'أنت غريب عن أوكيبا... هل مررت بحي كاغاريبي المحترق في الشمال الغربي؟',
    offer: 'تسللت أختي ميكو إلى حي كاغاريبي ولم تعد بعد الحريق. أرجوك ابحث عنها.',
    world: [
      'يقول الصيادون إن ممر الجذور السري يصل قريتنا بوادي تاكيهارا الخيزراني غربًا.',
      'العاصمة تسوكيشيرو في أقصى الشمال لا تُبلغ إلا عبر مقابر كوكوين أو ممر الثلوج السري.',
    ],
    foe: [
      'الحرّاس لا يرون خلفهم. انحنِ في العشب الطويل واصبر حتى يلتفتوا.',
    ],
    bossLines: {
      cap: 'مقتل قائد الحرس رايدن يعني أن حي كاغاريبي صار أقل خطرًا الآن!',
      kage: 'يقولون إن الشوغون سقط... هل تعود القوافل إلى قرية أوكيبا؟',
    },
    endingLines: {
      seal_light: 'أخيرًا انقشع الضباب عن سطوح أوكيبا، شكرًا لأنك أعدت لنا الأمل.',
      shadow_lord: 'يهمس الناس بأن ظلًا جديدًا يحكم تسوكيشيرو... أرجو ألا تمسنا يد القمع ثانية.',
      dragon_severance: 'لم نعد نخشى الليل بعد اليوم! لقد أعدت إلينا شمس كاغيتسورو.',
    },
    choiceLines: {
      ruins_return: 'ميكو تبتسم هنا كل صباح... لن أنسى ما فعلته أبدًا.',
      ruins_stay: 'أطمئن كلما لمست وشاح ميكو... شكرًا لاحترام قرارها.',
    },
  },
  {
    id: 'gimpei',
    n: 'التاجر جيمبي',
    role: 'تاجر الإمدادات في أوكيبا',
    story: 'بائع متجول علق في أوكيبا منذ إغلاق طرق تسوكيشيرو؛ يجمع البضائع النادرة ويبيعها مقابل عملة Sen.',
    x: 30,
    z: 372,
    c: 0x5a4a2a,
    shop: 1,
    hi: 'بضاعة جيدة لمن يجرؤ على عبور غابات ميزوناري أو خوض الساحل الغربي.',
    world: [
      'الحديد يقوّي ذراعك. افتح الصناديق المخبأة في كل إقليم من أقاليم كاغيتسورو.',
      'منبوذو حي كاغاريبي يبحثون عن سجل الحرس السري.',
    ],
    foe: [
      'الفأس تكسر دفاع الفرسان المدرعين في حصن تيتسوموري.',
    ],
    bossLines: {
      cap: 'أوه! لقد أسقطت رايدن؟ تخلصت التجارة من أثقل قاطعي الطرق!',
      kage: 'سقط كاغي! ستعود قوافل تسوكيشيرو عبر جسر أوكيبا قريبًا!',
    },
    endingLines: {
      seal_light: 'عادت القوافل تعبر جسر أوكيبا! ستزدهر التجارة من جديد.',
      shadow_lord: 'التجارة تمشي بصمت تحت ظلك... المهم ألا تُغلق الطرق ثانية.',
      dragon_severance: 'انقطع الكسوف وتحررت طرق الأقاليم العشرة! هذه أعظم صفقة في تاريخ المملكة.',
    },
  },
  {
    id: 'rin',
    n: 'الكشّاف رين',
    role: 'كشّاف براري ميزوناري',
    story: 'مراقب صامت يتابع تحركات الدوريات بين غابة السرو ووادي تاكيهارا.',
    q: 'blade',
    x: 66,
    z: 222,
    c: 0x2f4a30,
    look: 1,
    hi: 'أراقب ممرات السرو. احذر الجسور فوق الوادي فالرمّاح والذئاب قريبة.',
    offer: 'مقاتل بسيفين يقطع ممرات وادي تاكيهارا غربنا. أسقطه بأي طريقة تراها مناسبة.',
    world: [
      'من وادي تاكيهارا يمكنك عبور الغرب إلى مرفأ ناميكاغي الساحلي.',
      'شرقًا يقف حصن تيتسوموري العسكري بسوره الحجري وبوابته الداخلية المقفلة.',
    ],
    foe: [
      'الرمّاح خطير من بعيد وضعيف حين تلتصق به.',
      'ذو السيفين سريع؛ صدّه بإيقاع أو استخدم أدواتك لإرباكه.',
    ],
    bossLines: {
      mnk: 'الراهب جينكاي لم يعد يزعج معبد كاسومي؛ أصبحت التلال الشرقية أهدأ الآن.',
      kage: 'بزوال كاغي، تفرّقت آخر دوريات القصر. عمل عظيم أيها المحارب.',
    },
    endingLines: {
      seal_light: 'هدأت الممرات بين أوكيبا وميزوناري؛ يمكنني أخيرًا إنزال قوسي.',
      shadow_lord: 'الطرق آمنة بسطوتك... لكن أعين الكشّافين لا تغفل عن ظل القصر.',
      dragon_severance: 'صفت السماء فوق ممرات السرو والتلال؛ لم تعد هناك دوريات للعنة.',
    },
  },
  {
    id: 'takeda',
    n: 'تاكيدا الجريح',
    role: 'جندي منشق عن حصن تيتسوموري',
    story: 'أحد قادة حامية تيتسوموري؛ أصيب حين رفض حرق حي كاغاريبي ووقف عند أطراف الحصن.',
    q: 'gate',
    x: 210,
    z: 126,
    c: 0x4a2626,
    sit: 1,
    loreId: 'char_sadao_takeda',
    hi: 'ساقي لن تحملني فوق الأسوار... لكني ما زلت أعرف كل نفق في حصن تيتسوموري.',
    offer: 'في قلب حصن تيتسوموري بوابة حديدية تُفتح من الداخل. افتحها لتسهيل العبور.',
    world: [
      'داخل أعلى متاريس تيتسوموري بوابة جبلية مغلقة تقود مباشرة نحو معبد كاسومي.',
      'أسفل شمال الحصن يمتد نفق قناة مائية قديمة تفضي إلى أزقة حي كاغاريبي.',
    ],
    foe: [
      'اضرب الحراس من فوق الأسوار بالاغتيال؛ لن يسمعك أحد.',
    ],
    bossLines: {
      cap: 'رايدن كان زميلي قبل أن يعميه الطمع... شكرًا لأنك أرحته وأرحتنا من بطشه.',
      kage: 'انتهى عهد الظلام... سأعود إلى أوكيبا حين تلتئم جراحي.',
    },
    endingLines: {
      seal_light: 'انقشع الضباب وأعادت الحامية ولاءها لأهل المملكة لا للعروش الملعونة.',
      shadow_lord: 'إن كان عليك حكم المملكة بالصمت، فتذكر من قاتلوا بجانبك لأجل العدل.',
      dragon_severance: 'انتهت اللعنة حقًا... لم أعد أشعر بثقل الجروح ولا برهبة القصر.',
    },
    choiceLines: {
      spy_takeda: 'فضّلت تسليمي سجل الحرس لتبرئة رجالي... لن أنسى لك هذا الشرف.',
      spy_sadao: 'سمعت أنك بعت السجل لساداو... أتمنى أن يكون قد استُخدم لكشف الفساد.',
    },
  },
  {
    id: 'yuki',
    n: 'العطّارة يوكي',
    role: 'عالمة الأعشاب في معبد كاسومي',
    story: 'تقيم عند سفح درجات معبد كاسومي لدراسة الأعشاب الجبلية وعلاج تعفّن التنين.',
    x: 162,
    z: -54,
    c: 0x6a3a5a,
    shop: 'yuki',
    hi: 'أعشابي تنقذ الأرواح وتبدد ثقل السلاح قبل صعود شلالات كاسومي.',
    world: [
      'الملح المطهّر يعيد إليك توازنك في لحظة.',
      'شمال المعبد ترتفع قمم يوكيتسومي الجليدية وجسورها المعلّقة فوق الهاوية.',
    ],
    foe: [
      'شراب المحارب قبل التحديات الكبرى خير من الندم بعده.',
    ],
    bossLines: {
      kage: 'برحيل الشوغون، توقف مصدر تعفّن التنين الأسود في تسوكيشيرو!',
    },
    endingLines: {
      seal_light: 'خفّ أثر التعفّن في المياه الجبلية وصارت أعشابي تشفي أسرع.',
      shadow_lord: 'أداؤك فرض السكون، لكنني سأواصل حفظ ترياقي احتياطًا.',
      dragon_severance: 'مات التعفّن إلى الأبد! عادت ينابيع كاسومي أنقى من يوم بنائها.',
    },
  },
  {
    id: 'tsune',
    n: 'الحدّاد تسونه',
    role: 'صانع الذراع الاصطناعية',
    story: 'حدّاد ماهر اتخذ زاوية الحدادة داخل حصن تيتسوموري؛ هو من صاغ أجزاء الذراع الاصطناعية.',
    x: 258,
    z: 204,
    c: 0x3a3a40,
    shop: 'smith',
    hi: 'هات المواد النادرة: فولاذ القمر وكهرمان التنين وجوهر القمر لتصل أدواتك وسيفك للقمة.',
    world: [
      'لترقية أدواتك إلى المستوى الرابع الأسطوري تحتاج كهرمان التنين النقي وجوهر القمر.',
      'استعمل الحديد وخشب الخيزران والبارود من مختلف أقاليم كاغيتسورو لتطوير عتادك.',
    ],
    foe: [
      'الأعداء النادرون وزعماء المناطق يحملون أثمن مواد التطوير.',
    ],
    bossLines: {
      oni: 'سمعت أنك هزمت غورو في براري ميزوناري! فولاذك كان أصلب من مطرقته.',
      kage: 'حتى الشوغون في تسوكيشيرو لم يصمد أمام نصل صنعته!',
    },
    endingLines: {
      seal_light: 'صاغت الذراع التي صنعتها فجرًا جديدًا لكاغيتسورو؛ هذا أعظم شرف لمطرقتي.',
      shadow_lord: 'لم أصنع ذراعك لتستبدل طاغيةً بآخر... احذر ثقل الفولاذ الذي تحمله.',
      dragon_severance: 'تحطّمت اللعنة بيديّ ويديك! سأحفظ مخطط الذراع لتتذكر الأجيال كيف تحررنا.',
    },
    gift: {
      id: 'tsune_takeda_reward',
      qty: 2,
      label: 'هدية امتنان لمساعدة تاكيدا: +2 حديد و1 قنبلة دخان',
      cond: (sv) => sv.choices.takeda_aid === 'helped',
    },
  },
  {
    id: 'ayame',
    n: 'الراهبة أيامي',
    role: 'حارسة معبد كاسومي الصامتة',
    story: 'تقف عند شرفة الشلالات في معبد كاسومي منذ سقوط الراهب جينكاي، وتحرس طقوس الجرس الفضي.',
    q: 'moon_bell',
    x: 288,
    y: 3.0,
    z: -144,
    c: 0x2c4b5c,
    sit: 1,
    loreId: 'char_ayame',
    hi: 'شلالات كاسومي حزينة ما دام الجرس صامتًا والراهب جينكاي هائمًا برمحه.',
    offer: 'تفقّد اللوح المكسور عند الشلال، ثم أوقف الراهب جينكاي وأعد إلينا صدى الجرس.',
    world: [
      'في أعالي قمم يوكيتسومي شمالًا، يحرس الصقيع ممرًا جبليًا سريًا يلتف نحو تسوكيشيرو.',
      'الباغودا ذات الطوابق الأربع تتيح إطلالة شاملة على طرق المعبد.',
    ],
    foe: [
      'رمح جينكاي طويل؛ اقترب منه عند طعنته واقفز عندما يمسح الأرض.',
    ],
    bossLines: {
      mnk: 'سقط جينكاي... أخيرًا سكت صوت الرمح الملعون. تعال لنحسم أمر الجرس.',
      kage: 'بزوال كاغي عادت السكينة لأبراج الباغودا.',
    },
    endingLines: {
      seal_light: 'عاد رنين كاسومي معتدلاً صافيًا، وتنهّدت شلالات الجبل ارتياحًا.',
      shadow_lord: 'أغلقتُ بوابة المعبد احترامًا للصمت... فقد تغيّر لون القمر في تسوكيشيرو.',
      dragon_severance: 'هذا الجرس لم يرن بهذه العذوبة منذ قرن! قطعتَ اللعنة إلى الأبد.',
    },
    gift: {
      id: 'ayame_ward',
      qty: 1,
      label: 'منحة المعبد: +1 تعويذة حجر للحماية من ضربات جينكاي',
      cond: (sv) => (sv.q.moon_bell || 0) >= 1,
    },
  },
  {
    id: 'kenji',
    n: 'الصياد كينجي',
    role: 'صياد وادي تاكيهارا',
    story: 'عرف العملاق غورو يوم كان حطابًا طيبًا؛ نجا من غضبته في غابة السرو ويسكن تخوم تاكيهارا.',
    q: 'giant_hunt',
    x: -186,
    z: 288,
    c: 0x4b5332,
    look: 1,
    loreId: 'char_kenji',
    hi: 'إذا دخلت براري ميزوناري فاحذر؛ مطرقة العملاق غورو تهز أشجار السرو.',
    offer: 'اذهب إلى غرب براري ميزوناري، واكتشف ما حل بغورو من نقشه القديم، ثم أرحه من عذابه.',
    world: [
      'خلف غابة السرو كهف قديم استرحنا فيه قديمًا مع الحطابين.',
      'وإذا تبعت النهر غربًا ستصل إلى مرفأ ناميكاغي البحري.',
    ],
    foe: [
      'العملاق بطيء وثقيل: لا تحاول صدّ مطرقته كثيرًا، راوغه واضرب بعد إخفاقه.',
    ],
    bossLines: {
      oni: 'توقفت الدقات الثقيلة في غابة السرو... هل ارتاح غورو أخيرًا؟',
      kage: 'مع موت الشوغون، قد تنمو أشجار الساكورا والخيزران بلا خوف بعد اليوم.',
    },
    endingLines: {
      seal_light: 'عادت غابة السرو هادئة أخيرًا... نم بسلام يا غورو.',
      shadow_lord: 'الضباب خفّ، لكن صمت تاكيهارا يذكرني بحكمٍ ثقيل في الشمال.',
      dragon_severance: 'انتهت اللعنة التي خطفت عقل غورو... أشعر أن روح الغابة تبتسم اليوم.',
    },
    gift: {
      id: 'kenji_kunai',
      qty: 2,
      label: 'عدة صيد من كينجي: +2 خنجر رمي',
      cond: (sv) => (sv.q.giant_hunt || 0) >= 1,
    },
  },
  {
    id: 'miko',
    n: 'ميكو (أخت هانا)',
    role: 'الناجية المختبئة في كاغاريبي',
    story: 'لم تُختطف كما ظنت هانا؛ بل بقيت بين رماد بيتها في حي كاغاريبي تحرس ذكرى والديها.',
    x: -192,
    z: -138,
    c: 0x4f687a,
    sit: 1,
    loreId: 'char_hana_miko',
    hi: 'صوت خطواتك هادئ... هل أرسلتك أختي هانا من قرية أوكيبا؟',
    world: [
      'خبأت رسالتي مع وشاحي الممزق بين هذه الأزقة المحترقة.',
      'في الشمال تنفتح بوابة السراديب الملكية الهابطة نحو أعماق كوكوين.',
    ],
    foe: [
      'رايدن يراقب الأزقة الغربية في كاغاريبي، تجنبه إن لم تكن مستعدًا.',
    ],
    bossLines: {
      cap: 'مات قائد الحرس رايدن! الطريق نحو أوكيبا صار آمنًا الآن.',
      kage: 'انتهى كابوس المملكة، يمكننا أن نعيش دون خوف.',
    },
    endingLines: {
      seal_light: 'انقشع الرماد عن السماء... سيعود للأحياء بيت يجمعهم بسلام.',
      shadow_lord: 'أرجو ألا تُشعل نار جديدة في أزقة كاغاريبي تحت حكمك.',
      dragon_severance: 'انقطع الكسوف للأبد! لن تفرّق اللعنة أي شقيقتين بعد اليوم.',
    },
  },
  {
    id: 'sadao',
    n: 'المنبوذ ساداو',
    role: 'جاسوس سابق ضد الحرس الأحمر',
    story: 'يختبئ شرق حي كاغاريبي المحترق قرب مدخل القناة القديمة ويجمع الأدلة على جرائم الحرس.',
    q: 'spy_network',
    x: -54,
    z: -168,
    c: 0x3b2c3d,
    look: 1,
    loreId: 'char_sadao_takeda',
    hi: 'اقترب بهدوء... الحرس يظن أنني مت في حريق كاغاريبي.',
    offer: 'أحضر لي سجل الحرس السري من شمال الحي وأسقط رايدن، وسأدفع لك بسخاء.',
    world: [
      'أسفل الحي تمر أنفاق المجاري التي تتصل شرقًا بقناة حصن تيتسوموري وغربًا بكهف ناميكاغي الساحلي.',
      'لك الخيار إن شئت أن تعطي الوثائق لي أو لتاكيدا عند الحصن.',
    ],
    foe: [
      'رايدن صلب الدفاع، فاستعمل الفأس أو انتظر لحظة إخفاقه بعد الضربة الثالثة.',
    ],
    bossLines: {
      cap: 'رايدن هوى! الآن لم يعد لديه من يخرس الحقيقة.',
      kage: 'سقوط كاغي فتح أرشيف إمارة تسوكيشيرو كلها.',
    },
    endingLines: {
      seal_light: 'أرشيف الحرس الأحمر لم يعد سرًّا... فجر كاغيتسورو يستحق الحقيقة.',
      shadow_lord: 'أصبحتَ الظل الجديد فوق تسوكيشيرو... تذكّر أن للجدران آذانًا دائمًا.',
      dragon_severance: 'لا مزيد من مؤامرات الدم! أخيرًا أخرج من الظلام إلى شمس حرة.',
    },
    gift: {
      id: 'sadao_salt',
      qty: 1,
      label: 'ملح مطهّر من ساداو لمساعدتك في التسلل',
      cond: (sv) => (sv.q.spy_network || 0) >= 1,
    },
  },
  {
    id: 'haruki',
    n: 'الناسك هاروكي',
    role: 'حكيم قمم يوكيتسومي الجليدية',
    story: 'مؤرخ متوحد يسكن القرية الجبلية المعزولة في يوكيتسومي ويوثّق طرق مملكة كاغيتسورو السرية.',
    x: 384,
    y: 7.0,
    z: -444,
    c: 0x5c5340,
    sit: 1,
    loreId: 'char_haruki',
    hi: 'قلّ من يعبر جسور يوكيتسومي الثلجية... مرحبًا بك أيها الباحث عن أسرار المملكة.',
    world: [
      'في مملكة كاغيتسورو 10 أقاليم مترابطة بطرق ظاهرة وأنفاق سرية وممرات جبلية ومقابر ملكية.',
      'غرب هذه القمم يهبط كهف جليدي مباشرة إلى سراديب كوكوين، وشمالها يختبئ ممر سري نحو تسوكيشيرو.',
    ],
    foe: [
      'الزعماء يتركون ذكريات يمكن تحويلها عند تمثال النحات إلى قوة هجوم دائمة.',
      'صقل النصل عند المعابد يجعل كاتانا الشينوبي قادرة على مواجهة أعتى الأعداء.',
    ],
    bossLines: {
      oni: 'لقد هزمت عملاق غابة السرو؛ توازنك في القتال صار يُضرب به المثل.',
      kage: 'اكتمل فصل تاريخي في مملكة كاغيتسورو بسقوط كاغي في تسوكيشيرو!',
    },
    endingLines: {
      seal_light: 'دوّنتُ فجر ختم النور في سجلات يوكيتسومي... سيحفظه الأبناء.',
      shadow_lord: 'دوّنتُ صعود وريث الظلام... التاريخ لا ينسى من يحمل ثقل النصل.',
      dragon_severance: 'هذا أعظم سطر كتبته في حياتي: سقوط ميثاق التنين الأسود وتحرر كاغيتسورو!',
    },
    gift: {
      id: 'haruki_sake',
      qty: 1,
      label: 'شراب المحارب من هاروكي مكافأةً لبلوغك القمم الثلجية',
      cond: () => true,
    },
  },
];

export function unlockLore(sv: SaveState, loreId: string): boolean {
  if (!loreId || sv.lore.includes(loreId)) return false;
  sv.lore = [...sv.lore, loreId];
  return true;
}

export function addWorldEvent(sv: SaveState, id: string, title: string, detail: string): boolean {
  if (sv.events.some((e) => e.id === id)) return false;
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  sv.events = [{ id, title, detail, time }, ...sv.events];
  return true;
}

export function syncNarrativeMigration(sv: SaveState): void {
  const base = defaultSave();
  (Object.keys(base) as (keyof SaveState)[]).forEach((k) => {
    if (
      k === 'unlockedTools' ||
      k === 'toolUnlockMeta' ||
      k === 'unlockedArts' ||
      k === 'artUnlockMeta' ||
      k === 'artPurchased' ||
      k === 'passiveUnlockMeta' ||
      k === 'unlockedSkillBranches' ||
      k === 'passiveGateReady' ||
      k === 'unlockedNinjutsu' ||
      k === 'ninjutsuUnlockMeta' ||
      k === 'ninjutsuDeathblows'
    ) {
      return;
    }
    if (sv[k] === undefined) {
      // @ts-expect-error dynamic default hydration for older saves
      sv[k] = base[k];
    }
  });
  if (sv.v < 2) {
    sv.free = [...sv.sk];
    sv.gl = sv.got.length > 0 ? sv.gl : 0;
  }
  if (sv.boss) {
    unlockLore(sv, 'lore_kage_fall');
    unlockLore(sv, 'boss_kage');
    if (!sv.storyItems.includes('kage_crown')) sv.storyItems = [...sv.storyItems, 'kage_crown'];
  }
  if (sv.claimed.some((id) => ['cap', 'mnk', 'mb_gate', 'mb_bamboo', 'mb_east', 'mb_temple', 'mb_north'].includes(id))) {
    unlockLore(sv, 'boss_raiden_jinkai');
  }
  for (const mb of ALL_MINI_BOSSES) {
    if (sv.claimed.includes(mb.id)) unlockLore(sv, `lore_${mb.id}`);
  }
  for (const mb of MAIN_BOSSES) {
    if (sv.claimed.includes(mb.id) || (mb.id === 'boss' && sv.boss) || (mb.id === 'oni' && sv.oni)) {
      unlockLore(sv, `lore_main_${mb.id}`);
      if (mb.sealId && !sv.keys.includes(mb.sealId)) {
        sv.keys = [...sv.keys, mb.sealId];
      }
    }
  }
  syncPostBossProgression(sv);
  sv.storyItems.forEach((id) => {
    const it = STORY_ITEMS.find((s) => s.id === id);
    if (it) unlockLore(sv, it.loreId);
  });
  sv.met.forEach((idx) => {
    const npc = NPCS[idx];
    if (npc?.loreId) unlockLore(sv, npc.loreId);
  });
  ensureCombatArtsUnlocks(sv);
  ensurePassiveSkillsUnlocks(sv);
  const baseForms = [
    'hook_base',
    'shuriken_base',
    'axe_base',
    'flame_base',
    'cracker_base',
    'umbrella_base',
    'raven_base',
    'abduction_base',
    'whistle_base',
    'sabimaru_base',
    'spear_base',
  ];
  if (!Array.isArray(sv.lv) || sv.lv.length < 5) sv.lv = baseForms.map(() => 1);
  else if (sv.lv.length < baseForms.length) {
    sv.lv = [...sv.lv, ...Array(baseForms.length - sv.lv.length).fill(1)];
  }
  if (!Array.isArray(sv.toolForms) || !sv.toolForms.length) sv.toolForms = [...baseForms];
  else {
    baseForms.forEach((f) => {
      if (!sv.toolForms.includes(f)) sv.toolForms = [...sv.toolForms, f];
    });
  }
  if (!Array.isArray(sv.toolActiveForm) || sv.toolActiveForm.length < 5) sv.toolActiveForm = [...baseForms];
  else if (sv.toolActiveForm.length < baseForms.length) {
    sv.toolActiveForm = [
      ...sv.toolActiveForm,
      ...baseForms.slice(sv.toolActiveForm.length),
    ];
  }
  if (typeof sv.emblems !== 'number') sv.emblems = 15;
  if (typeof sv.emblemBank !== 'number') sv.emblemBank = 25;
  if (sv.v < 7) {
    const starter: Record<string, number> = {
      douse: 2,
      antidote: 2,
      pacify: 2,
      eel_oil: 2,
      venom_pot: 2,
      terror_bell: 1,
    };
    const inv = { ...(sv.inv || {}) };
    for (const [k, qty] of Object.entries(starter)) {
      if ((inv[k] || 0) < qty) inv[k] = qty;
    }
    sv.inv = inv;
  }
  if (sv.claimed.includes('mb_east') && !sv.keys.includes('key_mibu_breath')) {
    sv.keys = [...sv.keys, 'key_mibu_breath'];
  }
  ensureNinjutsuUnlocks(sv);
  if (!Array.isArray(sv.exploredCells)) sv.exploredCells = [];
  const legacyRegionMap: Record<string, string> = {
    gate: 'aokiba_hamlet',
    village: 'aokiba_hamlet',
    east: 'mizunari_wilds',
    oni: 'mizunari_wilds',
    oni_hollow: 'mizunari_wilds',
    bamboo: 'takehara_basin',
    bamboo_shrine: 'takehara_basin',
    temple: 'kasumi_shrine',
    ruins: 'kagaribi_district',
    cliff: 'yukitsume_peaks',
    mist_peak: 'yukitsume_peaks',
    road: 'tsukishiro_dominion',
    court: 'tsukishiro_dominion',
    north: 'kokuen_depths',
    secret_crypt: 'kokuen_depths',
    sunken_grotto: 'namikage_shore',
  };
  const validRegionIds = new Set(REGION_GOALS.map((r) => r.id));
  sv.seen = Array.from(
    new Set(
      (sv.seen || [])
        .map((id) => legacyRegionMap[id] || id)
        .filter((id) => validRegionIds.has(id))
    )
  );
  sv.regionDone = Array.from(
    new Set(
      (sv.regionDone || [])
        .map((id) => legacyRegionMap[id] || id)
        .filter((id) => validRegionIds.has(id))
    )
  );
  if (!Array.isArray(sv.seenCutscenes)) sv.seenCutscenes = [];
  if (!sv.endingReached && sv.choices?.main_end) {
    sv.endingReached = sv.choices.main_end;
  }
  if (sv.choices?.main_end === 'seal_light') unlockLore(sv, 'lore_ending_light');
  if (sv.choices?.main_end === 'shadow_lord') unlockLore(sv, 'lore_ending_shadow');
  if (sv.choices?.main_end === 'dragon_severance') unlockLore(sv, 'lore_true_ending');
  if (
    ['kage_altar_tablet', 'sunken_edict', 'tsune_blueprint'].some((id) => sv.storyItems.includes(id))
  ) {
    unlockLore(sv, 'lore_true_ending_hint');
  }
  if (sv.seen.includes('aokiba_hamlet')) unlockLore(sv, 'lore_kingdom_history');
  if (sv.seen.includes('namikage_shore')) unlockLore(sv, 'lore_namikage_fleet');
  if (sv.seen.includes('yukitsume_peaks')) unlockLore(sv, 'lore_yukitsume_oath');
  if (sv.met.includes(0) || sv.met.includes(11) || sv.storyItems.includes('edict_kage')) {
    unlockLore(sv, 'lore_factions');
  }
  if (sv.seen.includes('tsukishiro_dominion') || countRegionalSeals(sv.keys || []) > 0) {
    unlockLore(sv, 'lore_seal_gate');
  }
  if (typeof sv.s !== 'number' || sv.s < 0 || sv.s > 13) sv.s = 0;
  if (!Array.isArray(sv.shr) || !sv.shr.length) sv.shr = [0];
  else sv.shr = Array.from(new Set(sv.shr.filter((i) => Number.isInteger(i) && i >= 0 && i <= 13)));
  if (!sv.shr.includes(0)) sv.shr = [0, ...sv.shr];
  ensureProstheticUnlocks(sv);
  sv.v = 9;
}
