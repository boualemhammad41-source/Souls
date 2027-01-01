import type { SaveState } from '../narrative/narrative';
import { getStoryChapter } from './prostheticUnlocks';
import { countRegionalSeals } from '../enemies/mainBosses';

export type PassiveSkillBranch = 'الساموراي' | 'الشينوبي';

export type PassiveSkillUIState =
  | 'locked'
  | 'in_progress'
  | 'missing_prereq'
  | 'insufficient_points'
  | 'available'
  | 'purchased';

export interface PassiveUnlockMeta {
  skillId: string;
  branch: PassiveSkillBranch;
  unlockedAt: number;
  sourceNote: string;
}

export interface PassiveProgressInfo {
  current: number;
  target: number;
  pct: number;
  label: string;
  hasProgress: boolean;
}

export interface PassiveSkillSpec {
  id: string;
  branch: PassiveSkillBranch;
  subBranch: string;
  name: string;
  effectDesc: string;
  spCost: number;
  reqSkill?: string;
  conditionText: string;
  rationale: string;
  /** World/progression gate independent of prereq skill and SP */
  checkGate: (sv: SaveState) => {
    met: boolean;
    progress: PassiveProgressInfo;
  };
}

export interface PassiveSkillUIStatus {
  state: PassiveSkillUIState;
  stateLabel: string;
  stateEn: string;
  badgeText: string;
  buttonText: string;
  canPurchase: boolean;
  gateMet: boolean;
  prereqMet: boolean;
  spMet: boolean;
  reqSkillName?: string;
  progress: PassiveProgressInfo;
  noticeTitle: string;
  noticeEffect: string;
  noticeCondition: string;
  noticePrereq: string;
  noticeSp: string;
  noticeProgress: string;
}

export const PASSIVE_SKILL_IDS = [
  // الساموراي (13)
  'atk1',
  'atk2',
  'combo4',
  'rise',
  'dash',
  'par1',
  'chain_deflect',
  'par2',
  'riposte_fang',
  'mikiri_eye',
  'lightning_master',
  'def1',
  'def2',
  // الشينوبي (10)
  'quiet',
  'shinobi_step',
  'veil',
  'air_master',
  'mid_air_deflect',
  'anti_air_deathblow',
  'martial_root',
  'heal1',
  'heal2',
  'heal3',
] as const;

export type PassiveSkillId = (typeof PASSIVE_SKILL_IDS)[number];

const hasClaimed = (sv: SaveState, id: string): boolean =>
  (sv.claimed || []).includes(id) || (id === 'boss' && !!sv.boss) || (id === 'oni' && !!sv.oni);

const chProgress = (sv: SaveState, targetCh: 2 | 3): { met: boolean; progress: PassiveProgressInfo } => {
  const ch = getStoryChapter(sv);
  const met = ch >= targetCh;
  const pct = Math.min(100, Math.round((Math.min(ch, targetCh) / targetCh) * 100));
  return {
    met,
    progress: {
      current: Math.min(ch, targetCh),
      target: targetCh,
      pct,
      label: `الفصل الحالي ${ch}/${targetCh}`,
      hasProgress: true,
    },
  };
};

export const PASSIVE_SKILL_SPECS: Record<PassiveSkillId, PassiveSkillSpec> = {
  // ═════════════════════════════════════════════════════════════════════
  // فرع الساموراي (13 مهارة)
  // ═════════════════════════════════════════════════════════════════════
  atk1: {
    id: 'atk1',
    branch: 'الساموراي',
    subBranch: 'نصل كوسابيمارو',
    name: 'نصل كوسابيمارو الحاد',
    effectDesc: 'قوة كوسابيمارو +15٪ (لا تفتح تقنيات الزعماء تلقائياً)',
    spCost: 1,
    conditionText: 'متاحة من الفصل الأول مقابل 1 نقطة مهارة.',
    rationale: 'المهارة التأسيسية لفرع الهجوم بالكاتانا في قرية أوكيبا.',
    checkGate: () => ({
      met: true,
      progress: { current: 1, target: 1, pct: 100, label: 'شرط العالم مستوفى (الفصل 1)', hasProgress: true },
    }),
  },
  combo4: {
    id: 'combo4',
    branch: 'الساموراي',
    subBranch: 'نصل كوسابيمارو',
    name: 'الدوامة',
    effectDesc: 'ضربة رابعة في سلسلة السيف الخفيفة',
    spCost: 2,
    reqSkill: 'atk1',
    conditionText: 'تتطلب مهارة «نصل كوسابيمارو الحاد» + الوصول للفصل الثاني أو استكشاف منطقتين فأكثر.',
    rationale: 'توسّع سلسلة الكاتانا بعد خروج اللاعب من أوكيبا الأولى.',
    checkGate: (sv) => {
      const regions = (sv.seen || []).length;
      const ch = getStoryChapter(sv);
      const met = ch >= 2 || regions >= 2;
      const cur = met ? 2 : Math.min(2, regions);
      return {
        met,
        progress: {
          current: cur,
          target: 2,
          pct: Math.round((cur / 2) * 100),
          label: `المناطق المستكشفة: ${Math.min(regions, 2)}/2 (أو الفصل ${ch}/2)`,
          hasProgress: true,
        },
      };
    },
  },
  rise: {
    id: 'rise',
    branch: 'الساموراي',
    subBranch: 'نصل كوسابيمارو',
    name: 'الشق الصاعد',
    effectDesc: '«ثقيل» بعد ضربتين خفيفتين',
    spCost: 2,
    reqSkill: 'combo4',
    conditionText: 'تتطلب مهارة «الدوامة» + الوصول للفصل الثاني + 300 نقطة خبرة (XP).',
    rationale: 'مناورة متقدمة بعد التمكن من السلسلة الرباعية وتجارب القتال المتوسطة.',
    checkGate: (sv) => {
      const ch = getStoryChapter(sv);
      const xp = sv.xp || 0;
      const met = ch >= 2 && xp >= 300;
      const stepCh = ch >= 2 ? 1 : 0;
      const stepXp = Math.min(1, xp / 300);
      const pct = Math.round(((stepCh + stepXp) / 2) * 100);
      return {
        met,
        progress: {
          current: (ch >= 2 ? 1 : 0) + (xp >= 300 ? 1 : 0),
          target: 2,
          pct,
          label: `الفصل ${Math.min(ch, 2)}/2 · الخبرة ${Math.min(xp, 300)}/300 XP`,
          hasProgress: true,
        },
      };
    },
  },
  dash: {
    id: 'dash',
    branch: 'الساموراي',
    subBranch: 'نصل كوسابيمارو',
    name: 'طعنة الاندفاع',
    effectDesc: '«ثقيل» أثناء الاندفاع',
    spCost: 2,
    conditionText: 'افتح بوابة الاختصار / أتمم مهمة «طريق العودة» لتاكيدا الجريح أو اهزم «حارس البوابة».',
    rationale: 'ترتبط بكسر الحصار عند بوابة أوكيبا والاندفاع عبر خطوط العدو.',
    checkGate: (sv) => {
      const door = !!sv.door;
      const questDone = (sv.q?.gate || 0) === 2;
      const gateBoss = hasClaimed(sv, 'mb_gate');
      const met = door || questDone || gateBoss;
      return {
        met,
        progress: {
          current: met ? 1 : (sv.q?.gate || 0) === 1 ? 0 : 0,
          target: 1,
          pct: met ? 100 : (sv.q?.gate || 0) === 1 ? 50 : 0,
          label: met ? 'تم اختراق حصار البوابة (1/1)' : 'بوابة الاختصار / حارس البوابة (0/1)',
          hasProgress: true,
        },
      };
    },
  },
  atk2: {
    id: 'atk2',
    branch: 'الساموراي',
    subBranch: 'نصل كوسابيمارو',
    name: 'نصل الأسطورة',
    effectDesc: 'قوة كوسابيمارو +15٪ إضافية',
    spCost: 3,
    reqSkill: 'atk1',
    conditionText: 'تتطلب «نصل كوسابيمارو الحاد» + الوصول للفصل الثالث أو انتزاع ختم إقليمي واحد على الأقل.',
    rationale: 'تعزيز أسطوري لقوة الكاتانا لا يناسبه التوفر في المراحل المبكرة.',
    checkGate: (sv) => {
      const ch = getStoryChapter(sv);
      const seals = countRegionalSeals(sv.keys || []);
      const met = ch >= 3 || seals >= 1;
      const cur = met ? 1 : 0;
      const pct = met ? 100 : Math.min(80, Math.round((ch / 3) * 75));
      return {
        met,
        progress: {
          current: cur,
          target: 1,
          pct,
          label: `الأختام الإقليمية: ${Math.min(seals, 1)}/1 (أو الفصل ${ch}/3)`,
          hasProgress: true,
        },
      };
    },
  },

  par1: {
    id: 'par1',
    branch: 'الساموراي',
    subBranch: 'الصدّ والمبارزة',
    name: 'عين الصقر',
    effectDesc: 'مهلة صد مثالي أطول ويفتح وقفة الضباب في التقنيات',
    spCost: 1,
    conditionText: 'متاحة من الفصل الأول مقابل 1 نقطة مهارة.',
    rationale: 'حجر الأساس لنظام الصدّ المثالي في كاغيتسورو.',
    checkGate: () => ({
      met: true,
      progress: { current: 1, target: 1, pct: 100, label: 'شرط العالم مستوفى (الفصل 1)', hasProgress: true },
    }),
  },
  mikiri_eye: {
    id: 'mikiri_eye',
    branch: 'الساموراي',
    subBranch: 'الصدّ والمبارزة',
    name: 'عيون ميكيري',
    effectDesc: 'مهلة ميكيري أوسع +35٪ ضرر توازن عند دوس الطعنات',
    spCost: 1,
    conditionText: 'اهزم «توموي — معلّم سياج أوكيبا» أو تقدّم في مهمة الكشّاف رين «سيفان في الخيزران» أو صل للفصل الثاني.',
    rationale: 'مواجهة معلّم الناغيناتا والطعنات في أوكيبا تثقل دقة قراءة الطعنات الخطرية.',
    checkGate: (sv) => {
      const ch = getStoryChapter(sv);
      const met = hasClaimed(sv, 'mb_aokiba_warden') || (sv.q?.blade || 0) >= 1 || ch >= 2;
      return {
        met,
        progress: {
          current: met ? 1 : 0,
          target: 1,
          pct: met ? 100 : 0,
          label: met ? 'إثبات قراءة الطعنات مستوفى (1/1)' : 'توموي (أوكيبا) أو مهمة الكشّاف رين (0/1)',
          hasProgress: true,
        },
      };
    },
  },
  chain_deflect: {
    id: 'chain_deflect',
    branch: 'الساموراي',
    subBranch: 'الصدّ والمبارزة',
    name: 'تناغم النصل',
    effectDesc: 'يطيل مهلة سلسلة الصد المتتابع ويرفع توازن العدو أسرع',
    spCost: 2,
    reqSkill: 'par1',
    conditionText: 'تتطلب مهارة «عين الصقر» + الوصول إلى الفصل الثاني.',
    rationale: 'تستهدف مبارزات السيافين المتلاحقة منذ الفصل الثاني.',
    checkGate: (sv) => chProgress(sv, 2),
  },
  par2: {
    id: 'par2',
    branch: 'الساموراي',
    subBranch: 'الصدّ والمبارزة',
    name: 'الارتداد الساحق',
    effectDesc: 'الصد المثالي يرفع توازن العدو أكثر',
    spCost: 2,
    reqSkill: 'par1',
    conditionText: 'تتطلب مهارة «عين الصقر» + هزيمة «قائد الحرس رايدن» أو «تاكيشي — سيّد رياح أوكيبا».',
    rationale: 'إتقان الارتداد القوي يُنتزع بعد الصمود أمام مبارزة زعيم سياف حقيقي.',
    checkGate: (sv) => {
      const met = hasClaimed(sv, 'cap') || hasClaimed(sv, 'mboss_aokiba');
      return {
        met,
        progress: {
          current: met ? 1 : 0,
          target: 1,
          pct: met ? 100 : 0,
          label: met ? 'تم إسقاط رايدن أو تاكيشي (1/1)' : 'هزيمة رايدن أو تاكيشي (0/1)',
          hasProgress: true,
        },
      };
    },
  },
  riposte_fang: {
    id: 'riposte_fang',
    branch: 'الساموراي',
    subBranch: 'الصدّ والمبارزة',
    name: 'ناب الرد القاطع',
    effectDesc: 'الهجوم المضاد بعد الصد +30٪ ضرر ويستعيد توازنك',
    spCost: 2,
    reqSkill: 'par2',
    conditionText: 'تتطلب مهارة «الارتداد الساحق» + الوصول إلى الفصل الثالث + 600 XP.',
    rationale: 'مهارة مبارزة نخبة للمراحل المتقدمة من الحملة.',
    checkGate: (sv) => {
      const ch = getStoryChapter(sv);
      const xp = sv.xp || 0;
      const met = ch >= 3 && xp >= 600;
      const pct = Math.round((((ch >= 3 ? 1 : ch / 3) + Math.min(1, xp / 600)) / 2) * 100);
      return {
        met,
        progress: {
          current: (ch >= 3 ? 1 : 0) + (xp >= 600 ? 1 : 0),
          target: 2,
          pct,
          label: `الفصل ${Math.min(ch, 3)}/3 · الخبرة ${Math.min(xp, 600)}/600 XP`,
          hasProgress: true,
        },
      };
    },
  },
  lightning_master: {
    id: 'lightning_master',
    branch: 'الساموراي',
    subBranch: 'الصدّ والمبارزة',
    name: 'صيّاد الصواعق',
    effectDesc: 'يرفع ضرر وصعق ارتداد البرق +40٪ مع تقليل الضرر المتلقي',
    spCost: 2,
    reqSkill: 'par1',
    conditionText: 'تتطلب «عين الصقر» + استكشاف «معبد كاسومي» أو «قمم يوكيتسومي» أو هزيمة «جينكاي / راهب المعبد».',
    rationale: 'تفتح عندما يدخل اللاعب مناطق الصواعق والرهبان.',
    checkGate: (sv) => {
      const seen = sv.seen || [];
      const met =
        seen.includes('kasumi_shrine') ||
        seen.includes('yukitsume_peaks') ||
        hasClaimed(sv, 'mnk') ||
        hasClaimed(sv, 'mb_temple') ||
        hasClaimed(sv, 'mboss_kasumi') ||
        hasClaimed(sv, 'mboss_yukitsume');
      return {
        met,
        progress: {
          current: met ? 1 : 0,
          target: 1,
          pct: met ? 100 : 0,
          label: met ? 'تم بلوغ معاقل الصواعق (1/1)' : 'دخول كاسومي/يوكيتسومي أو إسقاط حراسها (0/1)',
          hasProgress: true,
        },
      };
    },
  },

  def1: {
    id: 'def1',
    branch: 'الساموراي',
    subBranch: 'الثبات والصلابة',
    name: 'وقفة راسخة',
    effectDesc: 'توازنك يرتفع أقل عند الصد',
    spCost: 1,
    conditionText: 'متاحة من الفصل الأول مقابل 1 نقطة مهارة.',
    rationale: 'المهارة الدفاعية الأولى لتقليل استنزاف التوازن عند الصد.',
    checkGate: () => ({
      met: true,
      progress: { current: 1, target: 1, pct: 100, label: 'شرط العالم مستوفى (الفصل 1)', hasProgress: true },
    }),
  },
  def2: {
    id: 'def2',
    branch: 'الساموراي',
    subBranch: 'الثبات والصلابة',
    name: 'جلد الحديد',
    effectDesc: 'ضرر أقل 15٪',
    spCost: 2,
    reqSkill: 'def1',
    conditionText: 'تتطلب «وقفة راسخة» + هزيمة «العملاق غورو» أو «حارس البوابة» أو الوصول للفصل الثاني.',
    rationale: 'الصلابة الجسدية تُكتسب بعد الصمود أمام الضربات الثقيلة للوحوش أو الحراس.',
    checkGate: (sv) => {
      const ch = getStoryChapter(sv);
      const met = hasClaimed(sv, 'oni') || hasClaimed(sv, 'mb_gate') || ch >= 2;
      return {
        met,
        progress: {
          current: met ? 1 : 0,
          target: 1,
          pct: met ? 100 : 0,
          label: met ? 'شرط الصلابة مستوفى (1/1)' : `غورو / حارس البوابة أو الفصل ${ch}/2`,
          hasProgress: true,
        },
      };
    },
  },

  // ═════════════════════════════════════════════════════════════════════
  // فرع الشينوبي (10 مهارات)
  // ═════════════════════════════════════════════════════════════════════
  quiet: {
    id: 'quiet',
    branch: 'الشينوبي',
    subBranch: 'التسلل والظلال',
    name: 'خطوة الظل',
    effectDesc: 'ضجيج حركتك أقل 40٪',
    spCost: 1,
    conditionText: 'متاحة من الفصل الأول مقابل 1 نقطة مهارة.',
    rationale: 'مهارة التخفي التأسيسية للشينوبي منذ بداية الرحلة.',
    checkGate: () => ({
      met: true,
      progress: { current: 1, target: 1, pct: 100, label: 'شرط العالم مستوفى (الفصل 1)', hasProgress: true },
    }),
  },
  veil: {
    id: 'veil',
    branch: 'الشينوبي',
    subBranch: 'التسلل والظلال',
    name: 'ستار الليل',
    effectDesc: 'يكتشفك العدو ببطء أكبر',
    spCost: 2,
    reqSkill: 'quiet',
    conditionText: 'تتطلب «خطوة الظل» + هزيمة «سيد الخيزران» أو إتمام مهمة «مفقودة في الأنقاض» لهانا أو الفصل الثاني.',
    rationale: 'تعزّز التسلل في المراحل المتوسطة وسط الدوريات الكثيفة.',
    checkGate: (sv) => {
      const ch = getStoryChapter(sv);
      const met = hasClaimed(sv, 'mb_bamboo') || (sv.q?.ruins || 0) === 2 || ch >= 2;
      return {
        met,
        progress: {
          current: met ? 1 : 0,
          target: 1,
          pct: met ? 100 : 0,
          label: met ? 'خبرة الظل مستوفاة (1/1)' : 'سيد الخيزران / مهمة الأنقاض / الفصل 2',
          hasProgress: true,
        },
      };
    },
  },
  shinobi_step: {
    id: 'shinobi_step',
    branch: 'الشينوبي',
    subBranch: 'التسلل والظلال',
    name: 'انقضاض الظل',
    effectDesc: 'يفتح اندفاع الظل والبوم العكسية ويوسّع مدى الهجوم المضاد بعد الصد',
    spCost: 2,
    reqSkill: 'quiet',
    conditionText: 'تتطلب «خطوة الظل» + إتمام مهمة الكشّاف رين «سيفان في الخيزران» أو انتزاع ختم إقليمي (الفصل 2+).',
    rationale: 'تربط تقنيات الاغتيال والملاحقة بالعمل مع الكشّاف رين أو التقدم عبر الأقاليم.',
    checkGate: (sv) => {
      const seals = countRegionalSeals(sv.keys || []);
      const qBlade = sv.q?.blade || 0;
      const ch = getStoryChapter(sv);
      const met = qBlade === 2 || seals >= 1 || ch >= 2;
      return {
        met,
        progress: {
          current: met ? 1 : 0,
          target: 1,
          pct: met ? 100 : qBlade === 1 ? 50 : 0,
          label: met ? 'إتمام شرط الشينوبي (1/1)' : `مهمة سيفان في الخيزران (${qBlade === 2 ? 'مكتملة' : qBlade === 1 ? 'جارية' : 'لم تبدأ'}) أو الفصل 2`,
          hasProgress: true,
        },
      };
    },
  },

  air_master: {
    id: 'air_master',
    branch: 'الشينوبي',
    subBranch: 'فنون الجو والرهبان',
    name: 'مخلب السماء',
    effectDesc: 'يزيد ضرر ضربات الكاتانا والفنون والأدوات والركلات الجوية +25٪',
    spCost: 1,
    conditionText: 'استكشف منطقتين فأكثر أو اهزم حارساً/زعيماً واحداً أو صل للفصل الثاني.',
    rationale: 'تفتح مبكراً مع بدء الاستكشاف والتنقل فوق الأسقف.',
    checkGate: (sv) => {
      const regions = (sv.seen || []).length;
      const kills = (sv.claimed || []).length;
      const ch = getStoryChapter(sv);
      const met = regions >= 2 || kills >= 1 || ch >= 2;
      const cur = met ? 2 : Math.min(2, regions);
      return {
        met,
        progress: {
          current: cur,
          target: 2,
          pct: met ? 100 : Math.round((cur / 2) * 100),
          label: `المناطق ${Math.min(regions, 2)}/2 · الزعماء المهزومون ${Math.min(kills, 1)}/1`,
          hasProgress: true,
        },
      };
    },
  },
  mid_air_deflect: {
    id: 'mid_air_deflect',
    branch: 'الشينوبي',
    subBranch: 'فنون الجو والرهبان',
    name: 'الصدّ الجوي',
    effectDesc: 'يفتح الصدّ والصدّ المثالي للأسلحة والمقذوفات أثناء القفز في الجو',
    spCost: 1,
    reqSkill: 'air_master',
    conditionText: 'تتطلب مهارة «مخلب السماء» + الوصول إلى الفصل الثاني أو بلوغ «معبد كاسومي».',
    rationale: 'ضرورية مع مواجهات القناصة والقتال المعلّق في الجبال.',
    checkGate: (sv) => {
      const ch = getStoryChapter(sv);
      const kasumi = (sv.seen || []).includes('kasumi_shrine');
      const met = ch >= 2 || kasumi;
      return {
        met,
        progress: {
          current: met ? 1 : 0,
          target: 1,
          pct: met ? 100 : 0,
          label: met ? 'إتقان القتال الجوي متاح (1/1)' : `الفصل ${Math.min(ch, 2)}/2 أو دخول معبد كاسومي`,
          hasProgress: true,
        },
      };
    },
  },
  anti_air_deathblow: {
    id: 'anti_air_deathblow',
    branch: 'الشينوبي',
    subBranch: 'فنون الجو والرهبان',
    name: 'الضربة القاضية الجوية',
    effectDesc: 'يتيح تنفيذ ضربة قاضية جوية فورية ضد الأعداء المؤهلين في الهواء',
    spCost: 2,
    reqSkill: 'air_master',
    conditionText: 'تتطلب «مخلب السماء» + الوصول للفصل الثالث أو هزيمة «راهب المعبد / تنغو يوكيتسومي».',
    rationale: 'قدرة فتك جوية عالية تناسب مواجهات الرهبان والتنغو المتأخرة.',
    checkGate: (sv) => {
      const ch = getStoryChapter(sv);
      const foe =
        hasClaimed(sv, 'mb_temple') ||
        hasClaimed(sv, 'mb_yukitsume_tengu') ||
        hasClaimed(sv, 'mboss_yukitsume');
      const met = ch >= 3 || foe;
      return {
        met,
        progress: {
          current: met ? 1 : 0,
          target: 1,
          pct: met ? 100 : Math.min(80, Math.round((ch / 3) * 75)),
          label: met ? 'شرط الاغتيال الجوي مستوفى (1/1)' : `الفصل ${Math.min(ch, 3)}/3 أو إسقاط راهب/تنغو`,
          hasProgress: true,
        },
      };
    },
  },
  martial_root: {
    id: 'martial_root',
    branch: 'الشينوبي',
    subBranch: 'فنون الجو والرهبان',
    name: 'فنون سينبو القتالية',
    effectDesc: 'يقوّي ركلة كسر المسح الأرضي والفنون اليدوية +35٪',
    spCost: 2,
    conditionText: 'صل إلى «حصن تيتسوموري» أو «معبد كاسومي» أو التقط مخطوطة «تعاليم حصن تيتسوموري».',
    rationale: 'يرتبط بالوصول الفعلي لمعاقل الرهبان وساحة التدريب.',
    checkGate: (sv) => {
      const seen = sv.seen || [];
      const items = sv.storyItems || [];
      const met =
        seen.includes('tetsumori_citadel') ||
        seen.includes('kasumi_shrine') ||
        items.includes('monk_scroll');
      return {
        met,
        progress: {
          current: met ? 1 : 0,
          target: 1,
          pct: met ? 100 : 0,
          label: met ? 'تعرّفت على معاقل الرهبان (1/1)' : 'دخول حصن تيتسوموري / معبد كاسومي (0/1)',
          hasProgress: true,
        },
      };
    },
  },

  heal1: {
    id: 'heal1',
    branch: 'الشينوبي',
    subBranch: 'الحيوية والقرعة',
    name: 'قرعة مباركة',
    effectDesc: 'كل جرعة تشفي 80',
    spCost: 1,
    conditionText: 'متاحة من الفصل الأول مقابل 1 نقطة مهارة.',
    rationale: 'أول تحسين أساسي للاستمرارية والعلاج في بداية اللعب.',
    checkGate: () => ({
      met: true,
      progress: { current: 1, target: 1, pct: 100, label: 'شرط العالم مستوفى (الفصل 1)', hasProgress: true },
    }),
  },
  heal2: {
    id: 'heal2',
    branch: 'الشينوبي',
    subBranch: 'الحيوية والقرعة',
    name: 'رشفة خاطفة',
    effectDesc: 'شرب أسرع',
    spCost: 2,
    reqSkill: 'heal1',
    conditionText: 'تتطلب «قرعة مباركة» + زراعة بذرة قرعة واحدة على الأقل أو استكشاف 3 مناطق.',
    rationale: 'مرتبطة فعلياً بالاهتمام بالقرعة العلاجية والتنقل في العالم.',
    checkGate: (sv) => {
      const gl = sv.gl || 0;
      const seenCount = (sv.seen || []).length;
      const met = gl >= 1 || seenCount >= 3 || (sv.q?.moon_bell || 0) === 2;
      const cur = met ? 3 : Math.min(3, seenCount);
      return {
        met,
        progress: {
          current: cur,
          target: 3,
          pct: met ? 100 : Math.round((cur / 3) * 100),
          label: `بذور مزروعة ${Math.min(gl, 1)}/1 · المناطق ${Math.min(seenCount, 3)}/3`,
          hasProgress: true,
        },
      };
    },
  },
  heal3: {
    id: 'heal3',
    branch: 'الشينوبي',
    subBranch: 'الحيوية والقرعة',
    name: 'حصاد الروح',
    effectDesc: 'الضربة القاضية تعيد 25 صحة',
    spCost: 2,
    conditionText: 'الوصول للفصل الثاني + 450 XP، أو إتمام مهمة «نداء جرس كاسومي» مع الراهبة أيامي.',
    rationale: 'استعادة الحياة عند الضربة القاضية قدرات روحية تتطلب نضجاً في القصة أو خبرة قتالية.',
    checkGate: (sv) => {
      const ch = getStoryChapter(sv);
      const xp = sv.xp || 0;
      const questDone = (sv.q?.moon_bell || 0) === 2;
      const met = questDone || (ch >= 2 && xp >= 450);
      const pct = met ? 100 : Math.round((((ch >= 2 ? 1 : 0) + Math.min(1, xp / 450)) / 2) * 100);
      return {
        met,
        progress: {
          current: (ch >= 2 ? 1 : 0) + (xp >= 450 ? 1 : 0),
          target: 2,
          pct,
          label: questDone
            ? 'اكتملت طقوس جرس كاسومي (2/2)'
            : `الفصل ${Math.min(ch, 2)}/2 · الخبرة ${Math.min(xp, 450)}/450 XP (أو مهمة جرس كاسومي)`,
          hasProgress: true,
        },
      };
    },
  },
};

const STATE_META: Record<PassiveSkillUIState, { ar: string; en: string }> = {
  locked: { ar: 'مقفلة', en: 'Locked' },
  in_progress: { ar: 'شرط الفتح قيد التقدم', en: 'Requirement In Progress' },
  missing_prereq: { ar: 'متطلبات سابقة غير مكتملة', en: 'Missing Prerequisite' },
  insufficient_points: { ar: 'نقاط غير كافية', en: 'Insufficient Points' },
  available: { ar: 'متاحة للشراء', en: 'Available' },
  purchased: { ar: 'مكتسبة', en: 'Purchased' },
};

export function isPassiveSkillId(id: string): id is PassiveSkillId {
  return (PASSIVE_SKILL_IDS as readonly string[]).includes(id);
}

export function hasPassiveSkill(sv: SaveState, id: string): boolean {
  return (sv.sk || []).includes(id);
}

export function getPurchasedPassiveSkills(sv: SaveState): PassiveSkillId[] {
  const sk = new Set(sv.sk || []);
  return PASSIVE_SKILL_IDS.filter((id) => sk.has(id));
}

export function getLockedPassiveSkills(sv: SaveState): PassiveSkillId[] {
  const sk = new Set(sv.sk || []);
  return PASSIVE_SKILL_IDS.filter((id) => !sk.has(id));
}

export function getAvailableSkillBranches(sv: SaveState): PassiveSkillBranch[] {
  const branches = new Set<PassiveSkillBranch>();
  for (const id of PASSIVE_SKILL_IDS) {
    const spec = PASSIVE_SKILL_SPECS[id];
    if (hasPassiveSkill(sv, id) || spec.checkGate(sv).met) {
      branches.add(spec.branch);
    }
  }
  if (branches.size === 0) branches.add('الساموراي');
  return Array.from(branches);
}

export function getPassiveSkillUIStatus(
  sv: SaveState,
  id: string,
  availableSp: number
): PassiveSkillUIStatus {
  if (!isPassiveSkillId(id)) {
    return {
      state: 'locked',
      stateLabel: STATE_META.locked.ar,
      stateEn: STATE_META.locked.en,
      badgeText: '🔒 مقفلة',
      buttonText: 'مقفلة',
      canPurchase: false,
      gateMet: false,
      prereqMet: false,
      spMet: false,
      progress: { current: 0, target: 1, pct: 0, label: 'غير متاحة', hasProgress: false },
      noticeTitle: id,
      noticeEffect: '',
      noticeCondition: '',
      noticePrereq: 'لا يوجد',
      noticeSp: '0',
      noticeProgress: '',
    };
  }

  const spec = PASSIVE_SKILL_SPECS[id];
  const purchased = hasPassiveSkill(sv, id);
  const gate = spec.checkGate(sv);
  const reqSpec = spec.reqSkill && isPassiveSkillId(spec.reqSkill) ? PASSIVE_SKILL_SPECS[spec.reqSkill] : undefined;
  const prereqMet = !spec.reqSkill || hasPassiveSkill(sv, spec.reqSkill);
  const spMet = availableSp >= spec.spCost;

  let state: PassiveSkillUIState;
  if (purchased) {
    state = 'purchased';
  } else if (!gate.met) {
    state = gate.progress.pct > 0 || gate.progress.current > 0 ? 'in_progress' : 'locked';
  } else if (!prereqMet) {
    state = 'missing_prereq';
  } else if (!spMet) {
    state = 'insufficient_points';
  } else {
    state = 'available';
  }

  const meta = STATE_META[state];
  const badgeText =
    state === 'purchased'
      ? '✓ مكتسبة'
      : state === 'available'
        ? 'متاحة للشراء'
        : `🔒 ${meta.ar}`;

  const buttonText =
    state === 'purchased'
      ? 'مكتسبة'
      : state === 'available'
        ? `شراء (${spec.spCost} نقطة)`
        : state === 'insufficient_points'
          ? `تحتاج ${spec.spCost} نقطة`
          : state === 'missing_prereq'
            ? `تتطلب: ${reqSpec?.name || spec.reqSkill}`
            : state === 'in_progress'
              ? '🔒 قيد التقدم'
              : '🔒 مقفلة';

  const noticePrereq = reqSpec
    ? `${reqSpec.name} (${prereqMet ? 'مكتسبة ✓' : 'غير مكتسبة ✗'})`
    : 'لا تتطلب مهارة سابقة';

  return {
    state,
    stateLabel: meta.ar,
    stateEn: meta.en,
    badgeText,
    buttonText,
    canPurchase: state === 'available',
    gateMet: gate.met,
    prereqMet,
    spMet,
    reqSkillName: reqSpec?.name,
    progress: purchased
      ? { current: 1, target: 1, pct: 100, label: 'تم شراء المهارة وتفعيل تأثيرها', hasProgress: true }
      : gate.progress,
    noticeTitle: spec.name,
    noticeEffect: spec.effectDesc,
    noticeCondition: spec.conditionText,
    noticePrereq,
    noticeSp: `${spec.spCost} نقطة مهارة (المتاح لديك: ${availableSp})`,
    noticeProgress: purchased ? 'مكتسبة (1/1)' : gate.progress.label,
  };
}

export function canPurchasePassiveSkill(
  sv: SaveState,
  id: string,
  availableSp: number
): { ok: boolean; status: PassiveSkillUIStatus; reason?: string } {
  const status = getPassiveSkillUIStatus(sv, id, availableSp);
  if (!isPassiveSkillId(id)) {
    return { ok: false, status, reason: 'مهارة غير معروفة.' };
  }
  if (hasPassiveSkill(sv, id)) {
    return { ok: false, status, reason: 'هذه المهارة مكتسبة بالفعل.' };
  }
  const spec = PASSIVE_SKILL_SPECS[id];
  if (!status.gateMet) {
    return { ok: false, status, reason: `${spec.conditionText} (${status.noticeProgress})` };
  }
  if (!status.prereqMet) {
    return { ok: false, status, reason: `يجب اكتساب «${status.reqSkillName || spec.reqSkill}» أولاً.` };
  }
  if (!status.spMet) {
    return { ok: false, status, reason: `تحتاج إلى ${spec.spCost} نقطة مهارة (المتاح: ${availableSp}).` };
  }
  return { ok: true, status };
}

export function purchasePassiveSkill(
  sv: SaveState,
  id: string,
  availableSp: number
): { ok: boolean; message: string; status: PassiveSkillUIStatus } {
  const check = canPurchasePassiveSkill(sv, id, availableSp);
  if (!check.ok || !isPassiveSkillId(id)) {
    return {
      ok: false,
      message: check.reason || 'لا يمكن فتح هذه المهارة حالياً.',
      status: check.status,
    };
  }
  const spec = PASSIVE_SKILL_SPECS[id];
  sv.sk = Array.from(new Set([...(sv.sk || []), id]));
  sv.passiveUnlockMeta = {
    ...(sv.passiveUnlockMeta || {}),
    [id]: {
      skillId: id,
      branch: spec.branch,
      unlockedAt: Date.now(),
      sourceNote: spec.conditionText,
    },
  };
  ensurePassiveSkillsUnlocks(sv);
  const nextSp = Math.max(0, availableSp - spec.spCost);
  return {
    ok: true,
    message: `تم اكتساب المهارة: «${spec.name}»!`,
    status: getPassiveSkillUIStatus(sv, id, nextSp),
  };
}

/**
 * Hydrates & safely migrates Passive Skills progression state.
 * - Preserves all skills already inside sv.sk (including legacy saves).
 * - Deduplicates sv.sk so no skill stacks twice.
 * - Tracks unlocked branches and skill condition readiness without granting unowned skills.
 */
export function ensurePassiveSkillsUnlocks(sv: SaveState): void {
  const existingSk = Array.isArray(sv.sk) ? sv.sk : [];
  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const id of existingSk) {
    if (typeof id === 'string' && id.length > 0 && !seen.has(id)) {
      seen.add(id);
      deduped.push(id);
    }
  }
  sv.sk = deduped;

  const meta: Record<string, PassiveUnlockMeta> =
    sv.passiveUnlockMeta && typeof sv.passiveUnlockMeta === 'object' ? { ...sv.passiveUnlockMeta } : {};
  for (const id of deduped) {
    if (isPassiveSkillId(id) && !meta[id]) {
      const spec = PASSIVE_SKILL_SPECS[id];
      meta[id] = {
        skillId: id,
        branch: spec.branch,
        unlockedAt: Date.now(),
        sourceNote: 'مكتسبة (ترحيل/حفظ سابق)',
      };
    }
  }
  sv.passiveUnlockMeta = meta;
  sv.unlockedSkillBranches = getAvailableSkillBranches(sv);
  sv.passiveGateReady = PASSIVE_SKILL_IDS.filter(
    (id) => seen.has(id) || PASSIVE_SKILL_SPECS[id].checkGate(sv).met
  );
}

export const PassiveSkillsUnlockManager = {
  ALL_IDS: PASSIVE_SKILL_IDS,
  SPECS: PASSIVE_SKILL_SPECS,
  isSkillId: isPassiveSkillId,
  isUnlocked: hasPassiveSkill,
  isActive: hasPassiveSkill,
  getPurchased: getPurchasedPassiveSkills,
  getLocked: getLockedPassiveSkills,
  getAvailableBranches: getAvailableSkillBranches,
  getUIStatus: getPassiveSkillUIStatus,
  canPurchase: canPurchasePassiveSkill,
  purchase: purchasePassiveSkill,
  ensure: ensurePassiveSkillsUnlocks,
} as const;
