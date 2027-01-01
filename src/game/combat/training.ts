import type { SaveState } from '../narrative/narrative';
import { ALL_MINI_BOSSES } from '../enemies/miniBosses';
import { MAIN_BOSSES } from '../enemies/mainBosses';

export interface TrainingRecords {
  completedDrills: string[];
  drillBest: Record<string, number>;
  claimedRewards: string[];
  rematchBest: Record<string, number>;
  rematchWins: Record<string, number>;
  gauntletBest: Record<string, number>;
  gauntletWins: Record<string, number>;
  totalParries: number;
  totalMikiri: number;
  totalSweeps: number;
  totalReversals: number;
}

export const defaultTrainingRecords = (): TrainingRecords => ({
  completedDrills: [],
  drillBest: {},
  claimedRewards: [],
  rematchBest: {},
  rematchWins: {},
  gauntletBest: {},
  gauntletWins: {},
  totalParries: 0,
  totalMikiri: 0,
  totalSweeps: 0,
  totalReversals: 0,
});

export function ensureTraining(sv: SaveState): TrainingRecords {
  if (!sv.training || typeof sv.training !== 'object') {
    sv.training = defaultTrainingRecords();
  } else {
    const d = defaultTrainingRecords();
    sv.training = {
      completedDrills: Array.isArray(sv.training.completedDrills) ? sv.training.completedDrills : d.completedDrills,
      drillBest: sv.training.drillBest || d.drillBest,
      claimedRewards: Array.isArray(sv.training.claimedRewards) ? sv.training.claimedRewards : d.claimedRewards,
      rematchBest: sv.training.rematchBest || d.rematchBest,
      rematchWins: sv.training.rematchWins || d.rematchWins,
      gauntletBest: sv.training.gauntletBest || d.gauntletBest,
      gauntletWins: sv.training.gauntletWins || d.gauntletWins,
      totalParries: typeof sv.training.totalParries === 'number' ? sv.training.totalParries : 0,
      totalMikiri: typeof sv.training.totalMikiri === 'number' ? sv.training.totalMikiri : 0,
      totalSweeps: typeof sv.training.totalSweeps === 'number' ? sv.training.totalSweeps : 0,
      totalReversals: typeof sv.training.totalReversals === 'number' ? sv.training.totalReversals : 0,
    };
  }
  return sv.training;
}

export type DrillId =
  | 'parry_basics'
  | 'mikiri_drill'
  | 'sweep_drill'
  | 'lightning_drill'
  | 'art_lesson'
  | 'tool_lesson';

export interface RewardBundle {
  coin?: number;
  items?: [string, number][];
  emblemBank?: number;
  label: string;
}

export interface TrainingDrillDef {
  id: DrillId;
  name: string;
  tag: string;
  icon: string;
  desc: string;
  hint: string;
  goal: number;
  targetSec: number;
  pattern: 'parry' | 'mikiri' | 'sweep' | 'lightning' | 'free';
  reward: RewardBundle;
}

export const TRAINING_DRILLS: TrainingDrillDef[] = [
  {
    id: 'parry_basics',
    name: 'إتقان الصدّ المثالي',
    tag: 'Perfect Parry',
    icon: '盾',
    desc: 'صدّ هجمات السيف من المعلّم هانبي في اللحظة المناسبة لكسر توازنه.',
    hint: 'اضغط زر «صد» (L أو زر اللمس) قبيل وصول الضربة مباشرة.',
    goal: 3,
    targetSec: 25,
    pattern: 'parry',
    reward: { coin: 300, items: [['iron', 2]], emblemBank: 5, label: '300 Sen · 2 حديد · 5 أرواح احتياطية' },
  },
  {
    id: 'mikiri_drill',
    name: 'مواجهة الطعنة: ميكيري',
    tag: 'Mikiri Counter',
    icon: '突',
    desc: 'اندفع فوق نصل الطعنة الخطيرة ثلاث مرات لتثبيت سلاح الخصم.',
    hint: 'عند ظهور علامة الخطر «危» قبل الطعنة، راوغ نحو العدو.',
    goal: 3,
    targetSec: 28,
    pattern: 'mikiri',
    reward: { coin: 350, items: [['silk', 2], ['eel_oil', 1]], label: '350 Sen · 2 حرير أحمر · زيت ثعبان البحر' },
  },
  {
    id: 'sweep_drill',
    name: 'تجاوز المسح والركل',
    tag: 'Sweep Counter',
    icon: '掃',
    desc: 'اقفز فوق هجوم الاجتياح الأرضي ثم اركل المعلّم في الجو ثلاث مرات.',
    hint: 'اقفز عند وميض المسح الأرضي ثم اضغط «قفز» أو «هجوم» في الهواء.',
    goal: 3,
    targetSec: 30,
    pattern: 'sweep',
    reward: { coin: 350, items: [['wood', 2], ['pacify', 1]], label: '350 Sen · 2 خشب حديدي · مُسكّن الرعب' },
  },
  {
    id: 'lightning_drill',
    name: 'إعادة الصواعق',
    tag: 'Lightning Reversal',
    icon: '雷',
    desc: 'اقفز لالتقاط البرق القادم في الجو وأعِده نحو مصدره مرتين.',
    hint: 'اقفز عند ظهور رمز البرق «雷» ثم اضغط «هجوم» قبل ملامسة الأرض.',
    goal: 2,
    targetSec: 32,
    pattern: 'lightning',
    reward: { coin: 450, items: [['eel_oil', 2], ['essence', 1]], label: '450 Sen · 2 زيت ثعبان البحر · جوهر القمر الفضي' },
  },
  {
    id: 'art_lesson',
    name: 'درس تقنيات السيف',
    tag: 'Combat Arts',
    icon: '技',
    desc: 'نفّذ وأصِب المعلّم بثلاث ضربات باستخدام أي تقنية قتال مجهّزة (بأرواح غير محدودة).',
    hint: 'اضغط زر «تقنية» أو مفتاح (H) لتنفيذ تقنية الكاتانا الخاصة.',
    goal: 3,
    targetSec: 22,
    pattern: 'free',
    reward: { coin: 400, items: [['moon', 1], ['powder', 2]], label: '400 Sen · فولاذ القمر · 2 بارود' },
  },
  {
    id: 'tool_lesson',
    name: 'درس أدوات الذراع الاصطناعية',
    tag: 'Prosthetic Tools',
    icon: '忍',
    desc: 'استخدم وأصِب المعلّم ثلاث مرات بأدوات الذراع (شوريكن، فأس، لهب، مفرقعة أو خطاف).',
    hint: 'اضغط زر «الأداة» (T) وبدّل بين الأدوات (X) لتجربة تأثير كل منها مجانًا.',
    goal: 3,
    targetSec: 24,
    pattern: 'free',
    reward: { coin: 400, items: [['iron', 2], ['powder', 2], ['moon', 1]], label: '400 Sen · 2 حديد · 2 بارود · فولاذ القمر' },
  },
];

export interface RematchBossDef {
  id: string;
  name: string;
  title: string;
  targetSec: number;
  icon: string;
}

export const REMATCH_BOSSES: RematchBossDef[] = [
  { id: 'boss', name: 'الشوغون كاغي', title: 'الزعيم الرئيسي (3 مراحل)', targetSec: 120, icon: '将' },
  { id: 'oni', name: 'العملاق غورو', title: 'سيد الغابة الملعون (مرحلتان)', targetSec: 85, icon: '鬼' },
  { id: 'cap', name: 'قائد الحرس رايدن', title: 'حارس القرية الشمالية', targetSec: 55, icon: '衛' },
  { id: 'mnk', name: 'الراهب الساقط جينكاي', title: 'حامي معبد كاسومي', targetSec: 55, icon: '僧' },
  { id: 'mb_gate', name: 'كورين', title: 'حارس البوابة الجنوبية', targetSec: 45, icon: '門' },
  { id: 'mb_bamboo', name: 'كاجيرو', title: 'شبح الخيزران (مرحلتان)', targetSec: 65, icon: '竹' },
  { id: 'mb_east', name: 'نوبورو', title: 'سيّاف الشرق', targetSec: 50, icon: '東' },
  { id: 'mb_temple', name: 'غوكو', title: 'ناسك البرق (مرحلتان)', targetSec: 70, icon: '雷' },
  { id: 'mb_north', name: 'هاراد', title: 'جلّاد السفوح (مرحلتان)', targetSec: 80, icon: '斧' },
  { id: 'colossus_golem', name: 'عملاق الحجر والبرونز', title: 'الحارس المصفّح (مرحلتان)', targetSec: 95, icon: '鋼' },
  { id: 'iron_dancer', name: 'سيد السلاسل والخطاف', title: 'مبارز الظلال (مرحلتان)', targetSec: 75, icon: '鎖' },
  ...ALL_MINI_BOSSES.map((mb) => ({
    id: mb.id,
    name: mb.title,
    title: `${mb.regionName} (${(mb.enemy.lives || 1) > 1 ? 'روحان' : 'مرحلتان'})`,
    targetSec: (mb.enemy.lives || 1) > 1 ? 80 : 60,
    icon: mb.icon,
  })),
  ...MAIN_BOSSES.filter((mb) => !mb.existingEnemy).map((mb) => ({
    id: mb.id,
    name: mb.name,
    title: `زعيم رئيسي · ${mb.regionName} (${(mb.enemy.lives || 2) >= 3 || mb.enemy.phase3HpPct ? '3 مراحل' : 'مرحلتان'})`,
    targetSec: (mb.enemy.lives || 2) >= 3 || mb.enemy.phase3HpPct ? 115 : 95,
    icon: mb.icon,
  })),
];

// Training & Bosses tab list: ONLY the 10 Main Bosses, all immediately available for isolated practice duels.
export const TRAINING_MAIN_BOSSES: RematchBossDef[] = MAIN_BOSSES.map((mb) => ({
  id: mb.id,
  name: mb.name,
  title: `زعيم رئيسي · ${mb.regionName} (${(mb.enemy.lives || 2) >= 3 || mb.enemy.phase3HpPct ? '3 مراحل' : 'مرحلتان'})`,
  targetSec: (mb.enemy.lives || 2) >= 3 || mb.enemy.phase3HpPct ? 120 : 95,
  icon: mb.icon,
}));

export function isMainBossTrainingAvailable(bossId: string): boolean {
  return TRAINING_MAIN_BOSSES.some((b) => b.id === bossId);
}

export interface GauntletDef {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  bosses: string[];
  targetSec: number;
  reward: RewardBundle;
}

export const GAUNTLETS: GauntletDef[] = [
  {
    id: 'gauntlet_heir',
    name: 'سلسلة حراس الوادي',
    subtitle: '3 مواجهات متتالية لاختبار الصدّ والانضباط',
    icon: '壱',
    bosses: ['mb_gate', 'cap', 'mb_east'],
    targetSec: 160,
    reward: {
      coin: 1000,
      items: [
        ['moon', 2],
        ['essence', 1],
        ['tear', 1],
      ],
      label: '1000 Sen · 2 فولاذ القمر · جوهر القمر الفضي · دمعة التنين',
    },
  },
  {
    id: 'gauntlet_spirit',
    name: 'سلسلة الأرواح والصواعق',
    subtitle: '4 زعماء متتاليين من الرهبان والوحوش',
    icon: '弐',
    bosses: ['mnk', 'mb_bamboo', 'mb_temple', 'oni'],
    targetSec: 280,
    reward: {
      coin: 1800,
      items: [
        ['amber', 2],
        ['essence', 2],
        ['pacify', 3],
      ],
      label: '1800 Sen · 2 كهرمان التنين · 2 جوهر القمر · 3 مُسكّن الرعب',
    },
  },
  {
    id: 'gauntlet_shura',
    name: 'سلسلة القمة: الأسطورية',
    subtitle: 'أقسى 4 معارك متتابعة في طريق الظلام',
    icon: '終',
    bosses: ['oni', 'colossus_golem', 'iron_dancer', 'boss'],
    targetSec: 390,
    reward: {
      coin: 3000,
      items: [
        ['amber', 3],
        ['essence', 3],
        ['moon', 3],
      ],
      label: '3000 Sen · 3 كهرمان التنين · 3 جوهر القمر · 3 فولاذ القمر',
    },
  },
  {
    id: 'gauntlet_sovereigns',
    name: 'سلسلة سادة كاغيتسورو',
    subtitle: '4 زعماء أقاليم رئيسيين متتابعين حتى الشوغون',
    icon: '覇',
    bosses: ['mboss_tetsumori', 'mboss_kasumi', 'mboss_kokuen', 'boss'],
    targetSec: 460,
    reward: {
      coin: 4500,
      items: [
        ['amber', 4],
        ['essence', 4],
        ['moon', 4],
      ],
      label: '4500 Sen · 4 كهرمان التنين · 4 جوهر القمر · 4 فولاذ القمر',
    },
  },
];

export function isBossUnlockedForRematch(sv: SaveState, bossId: string): boolean {
  if (bossId === 'boss' && sv.boss) return true;
  if (bossId === 'oni' && sv.oni) return true;
  if ((sv.claimed || []).includes(bossId)) return true;
  if ((sv.kills?.[bossId] || 0) > 0) return true;
  return false;
}

export function isGauntletUnlocked(sv: SaveState, g: GauntletDef): boolean {
  return g.bosses.every((b) => isBossUnlockedForRematch(sv, b));
}

export function formatArenaTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins < 10 ? '0' : ''}${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`;
}

export function gradeForTime(sec: number, targetSec: number): 'S' | 'A' | 'B' {
  if (sec <= targetSec * 0.78) return 'S';
  if (sec <= targetSec * 1.15) return 'A';
  return 'B';
}
