import type { SaveState } from '../narrative/narrative';
import type { CombatArtId } from './combatArts';
import { countRegionalSeals } from '../enemies/mainBosses';

export type CombatArtUnlockSource =
  | 'starter'
  | 'skill_tree'
  | 'boss'
  | 'scroll'
  | 'npc_quest'
  | 'merchant';

export type CombatArtUIState = 'unlocked' | 'available' | 'in_progress' | 'locked';

export interface CombatArtUnlockMeta {
  artId: CombatArtId;
  source: CombatArtUnlockSource;
  sourceId: string;
  sourceName: string;
  unlockedAt: number;
}

export interface CombatArtProgressInfo {
  current: number;
  target: number;
  pct: number;
  label: string;
  hasProgress: boolean;
}

export interface CombatArtUnlockSpec {
  artId: CombatArtId;
  name: string;
  shortDesc: string;
  source: CombatArtUnlockSource;
  sourceId: string;
  sourceName: string;
  conditionText: string;
  rationale: string;
  unlockSp: number;
  reqSkill?: string;
  reqArt?: CombatArtId;
  merchantId?: 'gimpei' | 'yuki' | 'tsune';
  merchantPrice?: number;
  bossId?: string;
  scrollId?: string;
  npcId?: string;
  questId?: string;
}

export interface CombatArtUIStatus {
  state: CombatArtUIState;
  stateLabel: string;
  badgeText: string;
  progress: CombatArtProgressInfo;
  canUnlockHere: boolean;
  noticeTitle: string;
  noticeDesc: string;
  noticeCondition: string;
  noticeProgress: string;
}

export const ALL_COMBAT_ART_IDS: CombatArtId[] = [
  'whirlwind',
  'ichimonji',
  'floating_passage',
  'diving_swallow',
  'senpou_kick',
  'mist_guard',
  'shadowrush',
  'mortal_draw',
  'ashina_cross',
  'one_mind',
  'dragon_flash',
  'sakura_dance',
  'nightjar_slash',
  'nightjar_reversal',
  'praying_strikes',
  'praying_exorcism',
  'spiral_cloud',
  'crescent_reaper',
  'heaven_splitter',
  'dragon_fang',
];

export const COMBAT_ART_UNLOCK_SPECS: Record<CombatArtId, CombatArtUnlockSpec> = {
  whirlwind: {
    artId: 'whirlwind',
    name: 'زوبعة الفجر',
    shortDesc: 'دوران 360° بسيف كوسابيمارو يضرب جميع الأعداء حولك ويخترق الدفاع.',
    source: 'starter',
    sourceId: 'starter',
    sourceName: 'من بداية الرحلة',
    conditionText: 'متاحة تلقائياً منذ بداية اللعب كتقنية السيف التأسيسية.',
    rationale: 'تقنية دوران بسيطة ضد الحشود؛ متوازنة كبداية دون قدرة كسر توازن أو استلال حاسم.',
    unlockSp: 0,
  },
  mist_guard: {
    artId: 'mist_guard',
    name: 'وقفة الضباب المرتدّة',
    shortDesc: 'وضعية ضباب تصد الهجمات وترد بضربة قاطعة غير قابلة للصد.',
    source: 'skill_tree',
    sourceId: 'par1',
    sourceName: 'شجرة المهارات (فرع الساموراي)',
    conditionText: 'تتطلب مهارة «عين الصقر» في شجرة المهارات + نقطتي مهارة (2 SP).',
    rationale: 'صُممت ضمن فرع الصد في شجرة المهارات كمكافأة للاعب المتقن للتوقيت الدفاعي.',
    unlockSp: 2,
    reqSkill: 'par1',
  },
  shadowrush: {
    artId: 'shadowrush',
    name: 'اندفاع الظل',
    shortDesc: 'طعنة اندفاع تخترق الدفاع يتبعها ارتداد فوق الخصم لفتح ضربة السقوط.',
    source: 'skill_tree',
    sourceId: 'shinobi_step',
    sourceName: 'شجرة المهارات (فرع الشينوبي)',
    conditionText: 'تتطلب مهارة «انقضاض الظل» في شجرة المهارات + نقطتي مهارة (2 SP).',
    rationale: 'ذروة مسار الشينوبي في شجرة المهارات، تمنح اندفاعاً واختراقاً للحرس.',
    unlockSp: 2,
    reqSkill: 'shinobi_step',
  },
  nightjar_reversal: {
    artId: 'nightjar_reversal',
    name: 'البوم الليلي العكسية (Reversal)',
    shortDesc: 'ضربة سريعة مع شقلبة عكسية للخلف لإعادة التموضع وصنع مسافة آمنة.',
    source: 'skill_tree',
    sourceId: 'shinobi_step',
    sourceName: 'شجرة المهارات (تطوير البوم الليلي)',
    conditionText: 'تتطلب إتقان «ضربة البوم الليلي» + مهارة «انقضاض الظل» + 2 نقطة مهارة.',
    rationale: 'تطوير تكتيكي لاحق لأسلوب البوم الليلي يمزج حركة الشينوبي بالتراجع الآمن.',
    unlockSp: 2,
    reqArt: 'nightjar_slash',
    reqSkill: 'shinobi_step',
  },
  nightjar_slash: {
    artId: 'nightjar_slash',
    name: 'ضربة البوم الليلي (Nightjar Slash)',
    shortDesc: 'قفزة شقلبة سريعة للأمام تنتهي بضربة قاطعة لإغلاق المسافة فوراً.',
    source: 'merchant',
    sourceId: 'gimpei',
    sourceName: 'التاجر جيمبي (قرية أوكيبا)',
    conditionText: 'اشترِ «لفافة البوم الليلي» من التاجر جيمبي في قرية أوكيبا مقابل 240 Sen.',
    rationale: 'تمنح أموال المراحل الأولى وزناً تكتيكياً وتسمح باكتساب أداة ملاحقة مبكرة من التاجر.',
    unlockSp: 0,
    merchantId: 'gimpei',
    merchantPrice: 240,
  },
  praying_strikes: {
    artId: 'praying_strikes',
    name: 'ضربات الصلاة (Praying Strikes)',
    shortDesc: 'سلسلة ضربات كف ومرفق سريعة بلا سيف تستهدف توازن العدو بتوقيت متتابع.',
    source: 'scroll',
    sourceId: 'monk_scroll',
    sourceName: 'مخطوطة «تعاليم حصن تيتسوموري»',
    conditionText: 'اعثر على مخطوطة «تعاليم حصن تيتسوموري» في ساحة التدريب العليا داخل حصن تيتسوموري.',
    rationale: 'مربوطة بأثر فعلي موجود في ساحة تدريب الرهبان والحصن، لتكافئ الاستكشاف الميداني.',
    unlockSp: 0,
    scrollId: 'monk_scroll',
  },
  praying_exorcism: {
    artId: 'praying_exorcism',
    name: 'ضربات الصلاة: الطرد (Exorcism)',
    shortDesc: 'تطوير ضربات الصلاة بضربة كتف وكفّين ختامية مشحونة بموجة صدمة تقطع الهجمات.',
    source: 'npc_quest',
    sourceId: 'ayame',
    sourceName: 'تدريب الراهبة أيامي (معبد كاسومي)',
    conditionText: 'أتمم مهمة «نداء جرس كاسومي» مع الراهبة أيامي مع معرفة «ضربات الصلاة» ثم تدرّب معها.',
    rationale: 'تربط التطوير الروحي لضربات الرهبان بطقوس تطهير جرس كاسومي في معبد كاسومي.',
    unlockSp: 0,
    npcId: 'ayame',
    questId: 'moon_bell',
    reqArt: 'praying_strikes',
  },
  ichimonji: {
    artId: 'ichimonji',
    name: 'إيتشيمونجي القاطع',
    shortDesc: 'ضربة عمودية ساحقة بكوسابيمارو تكسر توازن العدو وتخفض توتر توازنك فوراً.',
    source: 'boss',
    sourceId: 'cap',
    sourceName: 'قائد الحرس رايدن (حي كاغاريبي)',
    conditionText: 'اهزم «قائد الحرس رايدن» في حي كاغاريبي المحترق لانتزاع أسلوبه العمودي القاطع.',
    rationale: 'تقنية مبارزة قوية لا تُمنح مجاناً في البداية؛ يجب انتزاعها بهزيمة رايدن حارس الحامية.',
    unlockSp: 0,
    bossId: 'cap',
  },
  floating_passage: {
    artId: 'floating_passage',
    name: 'الممر العائم',
    shortDesc: 'سلسلة متصلة من 5 إلى 7 ضربات سريعة تدفع الخصم وترفع توازنه دون ارتداد.',
    source: 'boss',
    sourceId: 'mb_bamboo',
    sourceName: 'سيد الخيزران (وادي تاكيهارا)',
    conditionText: 'اهزم «سيد الخيزران» في غابة الخيزران بوادي تاكيهارا.',
    rationale: 'تعكس أسلوب سيد الخيزران المتلاحق وتكافئ التوغل في وادي تاكيهارا.',
    unlockSp: 0,
    bossId: 'mb_bamboo',
  },
  diving_swallow: {
    artId: 'diving_swallow',
    name: 'انقضاض السنونو',
    shortDesc: 'هجوم جوي ينقض من الأعلى بموجة صدمة فعّالة ضد الرماحين والمسح الأرضي.',
    source: 'boss',
    sourceId: 'mb_temple',
    sourceName: 'راهب المعبد (معبد كاسومي)',
    conditionText: 'اهزم «راهب المعبد» حارس منحدرات معبد كاسومي.',
    rationale: 'مكافأة قتالية مرتبطة بمنحدرات معبد كاسومي العالية والقتال العمودي.',
    unlockSp: 0,
    bossId: 'mb_temple',
  },
  senpou_kick: {
    artId: 'senpou_kick',
    name: 'ركلة سينبو الطائرة',
    shortDesc: 'ركلة قفز بهلوانية تكسر توازن الأعداء وتُحبط هجمات المسح الأرضي.',
    source: 'boss',
    sourceId: 'mnk',
    sourceName: 'الراهب الساقط جينكاي (معبد كاسومي)',
    conditionText: 'اهزم الزعيم «الراهب الساقط جينكاي» في معبد كاسومي.',
    rationale: 'تتوافق عضوياً مع جينكاي سيد معبد كاسومي وفنونه الحركية.',
    unlockSp: 0,
    bossId: 'mnk',
  },
  ashina_cross: {
    artId: 'ashina_cross',
    name: 'صليب أشينا (Ashina Cross)',
    shortDesc: 'وقفة استلال منخفضة تطلق ضربتين متقاطعتين خاطفتين بضرر صحة وتوازن مرتفعين.',
    source: 'boss',
    sourceId: 'mboss_aokiba',
    sourceName: 'تاكيشي — سيّد رياح أوكيبا',
    conditionText: 'اهزم الزعيم الرئيسي «تاكيشي — سيّد رياح أوكيبا» في قرية أوكيبا.',
    rationale: 'تاكيشي هو سيد الإيايدو والاستلال المزدوج، وهزيمته تمنح تقنية الإيايدو الكلاسيكية.',
    unlockSp: 0,
    bossId: 'mboss_aokiba',
  },
  one_mind: {
    artId: 'one_mind',
    name: 'العقل الواحد (One Mind)',
    shortDesc: 'وقفة تحضير صامتة يتبعها اندفاع وخمس قطعات خاطفة تختتم بضربة قاطعة ساحقة.',
    source: 'npc_quest',
    sourceId: 'enshin',
    sourceName: 'تدريب الراهب إنشين (أوكيبا)',
    conditionText: 'اجمع ختمين إقليميين من الزعماء الرئيسيين وأتقن «صليب أشينا»، ثم تدرّب مع الراهب إنشين.',
    rationale: 'تقنية عليا للتركيز الصامت يورّثها مرشدك إنشين بعد إثبات جدارتك بجمع الأختام وإتقان الإيايدو.',
    unlockSp: 0,
    npcId: 'enshin',
    reqArt: 'ashina_cross',
  },
  mortal_draw: {
    artId: 'mortal_draw',
    name: 'السحب القاتل القرمزي',
    shortDesc: 'قوس قرمزي واسع المدى يخترق 75٪ من الدفاع ويربك أعتى الزعماء.',
    source: 'boss',
    sourceId: 'boss',
    sourceName: 'الشوغون كاغي (إمارة تسوكيشيرو)',
    conditionText: 'اهزم «الشوغون كاغي» في ساحة القصر الإمبراطوري بإمارة تسوكيشيرو.',
    rationale: 'أعظم تقنية قرمزية يجب أن تظل ثمرة إسقاط الشوغون كاغي نفسه لا تقنية مبكرة.',
    unlockSp: 0,
    bossId: 'boss',
  },
  dragon_flash: {
    artId: 'dragon_flash',
    name: 'ومضة التنين (Dragon Flash)',
    shortDesc: 'وقفة استلال قابلة للشحن تطلق موجات ريح قاطعة بعيدة المدى على الخط الأمامي.',
    source: 'boss',
    sourceId: 'mboss_yukitsume',
    sourceName: 'تنغو العاصفة هاياتي (قمم يوكيتسومي)',
    conditionText: 'اهزم «تنغو العاصفة هاياتي» زعيم قمم يوكيتسومي الجليدية.',
    rationale: 'هاياتي يقاتل برياح التنغو وموجات العاصفة، وهزيمته تمنح موجة الريح القاطعة.',
    unlockSp: 0,
    bossId: 'mboss_yukitsume',
  },
  sakura_dance: {
    artId: 'sakura_dance',
    name: 'رقصة الساكورا (Sakura Dance)',
    shortDesc: 'ارتقاء لولبي في الهواء بثلاث ضربات سيف متناغمة تعكس صواعق البرق تلقائياً.',
    source: 'boss',
    sourceId: 'mb_tsukishiro_twinblade',
    sourceName: 'شيزوكو — مبارزة النبل والرمح (تسوكيشيرو)',
    conditionText: 'اهزم «شيزوكو» حارسة حدائق الساكورا في إمارة تسوكيشيرو.',
    rationale: 'أسلوب شيزوكو قائم على بتلات الكرز والهجمات الهوائية، فتتناسب مع رقصة الساكورا.',
    unlockSp: 0,
    bossId: 'mb_tsukishiro_twinblade',
  },
  spiral_cloud: {
    artId: 'spiral_cloud',
    name: 'ممر السحاب الحلزوني (Spiral Cloud)',
    shortDesc: 'سلسلة دوامية متصاعدة من 3 مراحل تدور بالسيف في إعصار متسارع.',
    source: 'scroll',
    sourceId: 'kage_altar_tablet',
    sourceName: 'لوح ميثاق كوكوين الملكي (أعماق كوكوين)',
    conditionText: 'اعثر على «لوح ميثاق كوكوين الملكي» في قاعة الدفن العميقة تحت أعماق كوكوين.',
    rationale: 'أثر إمبراطوري مخفي في أعمق سراديب اللعبة يكشف أعلى تقنيات السلسلة الدوامية.',
    unlockSp: 0,
    scrollId: 'kage_altar_tablet',
  },
  crescent_reaper: {
    artId: 'crescent_reaper',
    name: 'حاصد الهلال (Crescent Reaper)',
    shortDesc: 'ضربات هلالية أفقية واسعة لمواجهة عدة أعداء، تتطور إلى قوس مزدوج ثم ثلاثية بدوران 360°.',
    source: 'boss',
    sourceId: 'mb_aokiba_reaper',
    sourceName: 'كيوزو — حاصد حقول الشمال (قرية أوكيبا)',
    conditionText: 'اهزم الحاصد «كيوزو — حاصد حقول الشمال» في قرية أوكيبا لانتزاع أسلوب الحصاد الهلالي (م1) ثم طوّر م2 و م3 بنقاط المهارة.',
    rationale: 'كيوزو يقاتل بمنجل حصاد واسع الأقواس في قرية أوكيبا؛ هزيمته تفتح حاصد الهلال وتندمج طبيعياً مع تقدم القرية.',
    unlockSp: 0,
    bossId: 'mb_aokiba_reaper',
  },
  heaven_splitter: {
    artId: 'heaven_splitter',
    name: 'شاق السماء (Heaven Splitter)',
    shortDesc: 'قفزة هجومية بضربات سيف في الهواء وهبوط عمودي ساحق على التوازن (م1–م3).',
    source: 'skill_tree',
    sourceId: 'air_master',
    sourceName: 'شجرة المهارات (فرع الشينوبي الجوي)',
    conditionText: 'تتطلب مهارة «مخلب السماء» في شجرة المهارات + نقطتي مهارة (2 SP)، ثم طوّر م2 و م3 بنقاط المهارة.',
    rationale: 'توسّع مسار القتال الجوي بعد إتقان مخلب السماء بضربات هوائية متصاعدة وسحق عمودي على Posture.',
    unlockSp: 2,
    reqSkill: 'air_master',
  },
  dragon_fang: {
    artId: 'dragon_fang',
    name: 'ناب التنين (Dragon Fang)',
    shortDesc: 'اندفاع خاطف نحو الهدف المقفول بطعنة دقيقة، يتطور لالتفاف سلس خلف الهدف وضربة صاعدة (م1–م3).',
    source: 'skill_tree',
    sourceId: 'dash',
    sourceName: 'شجرة المهارات (فرع الساموراي)',
    conditionText: 'تتطلب مهارة «طعنة الاندفاع» في شجرة المهارات + نقطتي مهارة (2 SP)، ثم طوّر م2 و م3 بنقاط المهارة.',
    rationale: 'تربط تقنية الاندفاع الموجه والالتفاف بفرع طعنة الاندفاع في شجرة الساموراي.',
    unlockSp: 2,
    reqSkill: 'dash',
  },
};

const SOURCE_STATE_LABELS: Record<CombatArtUIState, string> = {
  unlocked: 'مكتسبة',
  available: 'متاحة للفتح',
  in_progress: 'قيد التقدم',
  locked: 'مقفلة',
};

function isBossDefeated(sv: SaveState, bossId: string): boolean {
  if ((sv.claimed || []).includes(bossId)) return true;
  if (bossId === 'boss' && sv.boss) return true;
  if (bossId === 'oni' && sv.oni) return true;
  return false;
}

export function getUnlockedCombatArts(sv: SaveState): CombatArtId[] {
  const arr = Array.isArray(sv.unlockedArts) ? sv.unlockedArts : ['whirlwind'];
  const valid = new Set<CombatArtId>(['whirlwind']);
  for (const id of arr) {
    if (ALL_COMBAT_ART_IDS.includes(id as CombatArtId)) {
      valid.add(id as CombatArtId);
    }
  }
  return Array.from(valid);
}

export function isCombatArtUnlocked(sv: SaveState, id: string): boolean {
  if (!ALL_COMBAT_ART_IDS.includes(id as CombatArtId)) return false;
  if (id === 'whirlwind') return true;
  return getUnlockedCombatArts(sv).includes(id as CombatArtId);
}

export function getLockedCombatArts(sv: SaveState): CombatArtId[] {
  const unlocked = new Set(getUnlockedCombatArts(sv));
  return ALL_COMBAT_ART_IDS.filter((id) => !unlocked.has(id));
}

export function sanitizeCombatArtSlots(sv: SaveState): string[] {
  const unlocked = new Set(getUnlockedCombatArts(sv));
  const maxSlots = Math.min(3, 1 + (sv.artSlotTier || 0));
  const cleaned = Array.from(
    new Set((sv.artSlots || ['whirlwind']).filter((id) => unlocked.has(id as CombatArtId)))
  ).slice(0, maxSlots);
  if (!cleaned.length) {
    cleaned.push('whirlwind');
  }
  sv.artSlots = cleaned;
  sv.artCur = Math.max(0, Math.min(sv.artCur || 0, cleaned.length - 1));
  return cleaned;
}

export function grantCombatArt(
  sv: SaveState,
  id: CombatArtId,
  opts?: {
    source?: CombatArtUnlockSource;
    sourceId?: string;
    sourceName?: string;
    freeGrant?: boolean;
    autoEquipIfRoom?: boolean;
  }
): { granted: boolean; spec: CombatArtUnlockSpec } {
  const spec = COMBAT_ART_UNLOCK_SPECS[id];
  const alreadyUnlocked = isCombatArtUnlocked(sv, id) && ((sv.artsLv || {})[id] || 0) > 0;
  const currentSet = new Set(getUnlockedCombatArts(sv));
  currentSet.add(id);
  sv.unlockedArts = ALL_COMBAT_ART_IDS.filter((a) => currentSet.has(a));

  if (((sv.artsLv || {})[id] || 0) <= 0) {
    sv.artsLv = { ...(sv.artsLv || {}), [id]: 1 };
  }
  const freeGrant = opts?.freeGrant ?? spec.source !== 'skill_tree';
  if (freeGrant && id !== 'whirlwind') {
    const freeArr = sv.free || [];
    if (!freeArr.includes(`art:${id}`)) {
      sv.free = [...freeArr, `art:${id}`];
    }
  }
  sv.artUnlockMeta = {
    ...(sv.artUnlockMeta || {}),
    [id]: sv.artUnlockMeta?.[id] || {
      artId: id,
      source: opts?.source || spec.source,
      sourceId: opts?.sourceId || spec.sourceId,
      sourceName: opts?.sourceName || spec.sourceName,
      unlockedAt: Date.now(),
    },
  };

  if (opts?.autoEquipIfRoom !== false) {
    const maxSlots = Math.min(3, 1 + (sv.artSlotTier || 0));
    const slots = sanitizeCombatArtSlots(sv);
    if (!slots.includes(id) && slots.length < maxSlots) {
      sv.artSlots = [...slots, id];
    }
  } else {
    sanitizeCombatArtSlots(sv);
  }

  return { granted: !alreadyUnlocked, spec };
}

export function getCombatArtProgress(
  sv: SaveState,
  id: CombatArtId,
  hasSkill: (skillId: string) => boolean,
  availableSp = 0
): CombatArtProgressInfo {
  const spec = COMBAT_ART_UNLOCK_SPECS[id];
  if (isCombatArtUnlocked(sv, id)) {
    return { current: 1, target: 1, pct: 100, label: 'مكتسبة (1/1)', hasProgress: true };
  }

  if (spec.source === 'skill_tree') {
    const checks: boolean[] = [];
    const missingLabels: string[] = [];
    if (spec.reqArt) {
      const okArt = isCombatArtUnlocked(sv, spec.reqArt);
      checks.push(okArt);
      if (!okArt) missingLabels.push(COMBAT_ART_UNLOCK_SPECS[spec.reqArt].name);
    }
    if (spec.reqSkill) {
      const okSkill = hasSkill(spec.reqSkill);
      checks.push(okSkill);
      const skillNames: Record<string, string> = {
        par1: 'مهارة عين الصقر',
        shinobi_step: 'مهارة انقضاض الظل',
        air_master: 'مهارة مخلب السماء',
        dash: 'مهارة طعنة الاندفاع',
        atk1: 'مهارة نصل كوسابيمارو الحاد',
        combo4: 'مهارة الدوامة',
      };
      if (!okSkill) missingLabels.push(skillNames[spec.reqSkill] || 'المهارة المطلوبة');
    }
    const okSp = availableSp >= spec.unlockSp;
    checks.push(okSp);
    if (!okSp) missingLabels.push(`${availableSp}/${spec.unlockSp} نقطة مهارة`);
    const current = checks.filter(Boolean).length;
    const target = checks.length;
    const pct = Math.round((current / Math.max(1, target)) * 100);
    return {
      current,
      target,
      pct,
      label: missingLabels.length
        ? `التقدم ${current}/${target} (ينقص: ${missingLabels.join(' · ')})`
        : `جاهزة للفتح في شجرة التقنيات (${spec.unlockSp} نقاط مهارة)`,
      hasProgress: true,
    };
  }

  if (spec.source === 'merchant') {
    const price = spec.merchantPrice || 240;
    const coin = Math.max(0, Math.floor(sv.coin || 0));
    const current = Math.min(coin, price);
    const pct = Math.round((current / price) * 100);
    return {
      current,
      target: price,
      pct,
      label:
        coin >= price
          ? `جاهزة للشراء لدى التاجر جيمبي (${price} Sen)`
          : `الرصيد المتاح: ${current}/${price} Sen لدى التاجر جيمبي`,
      hasProgress: true,
    };
  }

  if (spec.source === 'npc_quest' && id === 'praying_exorcism') {
    const qState = (sv.q || {}).moon_bell || 0;
    const qStage = qState === 2 ? 2 : qState === 1 ? Math.max(1, (sv.qStage || {}).moon_bell || 1) : 0;
    const hasScrollArt = isCombatArtUnlocked(sv, 'praying_strikes');
    const stepQuest = qState === 2 ? 1 : 0;
    const stepBaseArt = hasScrollArt ? 1 : 0;
    const totalDone = stepQuest + stepBaseArt;
    const pct = Math.round(((qStage >= 1 && qState !== 2 ? 0.5 : stepQuest) + stepBaseArt) * 50);
    if (qState === 2 && hasScrollArt) {
      return {
        current: 2,
        target: 2,
        pct: 100,
        label: 'مكتمل (2/2): تحدث إلى الراهبة أيامي في معبد كاسومي للتدريب',
        hasProgress: true,
      };
    }
    return {
      current: totalDone,
      target: 2,
      pct,
      label: `التقدم ${totalDone}/2 (مهمة جرس كاسومي: ${qState === 2 ? 'مكتملة' : qState === 1 ? 'جارية' : 'لم تبدأ'} · ضربات الصلاة: ${hasScrollArt ? 'مكتسبة' : 'مقفلة'})`,
      hasProgress: true,
    };
  }

  if (spec.source === 'npc_quest' && id === 'one_mind') {
    const seals = countRegionalSeals(sv.keys || []);
    const cappedSeals = Math.min(2, seals);
    const hasCross = isCombatArtUnlocked(sv, 'ashina_cross');
    const current = cappedSeals + (hasCross ? 1 : 0);
    const target = 3;
    const pct = Math.round((current / target) * 100);
    if (cappedSeals >= 2 && hasCross) {
      return {
        current: 3,
        target: 3,
        pct: 100,
        label: 'مكتمل (3/3): تحدث إلى الراهب إنشين في قرية أوكيبا لتدريب العقل الواحد',
        hasProgress: true,
      };
    }
    return {
      current,
      target,
      pct,
      label: `التقدم ${current}/${target} (الأختام الإقليمية: ${cappedSeals}/2 · صليب أشينا: ${hasCross ? '1/1' : '0/1'})`,
      hasProgress: true,
    };
  }

  if (spec.source === 'scroll' && spec.scrollId) {
    const found = (sv.storyItems || []).includes(spec.scrollId);
    return {
      current: found ? 1 : 0,
      target: 1,
      pct: found ? 100 : 0,
      label: found ? 'تم العثور على المخطوطة (1/1)' : `الأثر غير مُكتشف بعد (0/1)`,
      hasProgress: true,
    };
  }

  if (spec.source === 'boss' && spec.bossId) {
    const done = isBossDefeated(sv, spec.bossId);
    return {
      current: done ? 1 : 0,
      target: 1,
      pct: done ? 100 : 0,
      label: done ? `تم إسقاط ${spec.sourceName} (1/1)` : `لم يُهزم ${spec.sourceName} بعد (0/1)`,
      hasProgress: true,
    };
  }

  return { current: 0, target: 1, pct: 0, label: 'مقفلة', hasProgress: false };
}

export function getCombatArtUIStatus(
  sv: SaveState,
  id: CombatArtId,
  hasSkill: (skillId: string) => boolean,
  availableSp = 0
): CombatArtUIStatus {
  const spec = COMBAT_ART_UNLOCK_SPECS[id];
  const progress = getCombatArtProgress(sv, id, hasSkill, availableSp);

  if (isCombatArtUnlocked(sv, id)) {
    const lv = (sv.artsLv || {})[id] || 1;
    const meta = sv.artUnlockMeta?.[id];
    return {
      state: 'unlocked',
      stateLabel: SOURCE_STATE_LABELS.unlocked,
      badgeText: `مكتسبة · م${lv}`,
      progress,
      canUnlockHere: false,
      noticeTitle: spec.name,
      noticeDesc: spec.shortDesc,
      noticeCondition: meta ? `مصدر الاكتساب: ${meta.sourceName}` : spec.conditionText,
      noticeProgress: progress.label,
    };
  }

  let state: CombatArtUIState = 'locked';
  let canUnlockHere = false;

  if (spec.source === 'skill_tree') {
    const hasArtReq = !spec.reqArt || isCombatArtUnlocked(sv, spec.reqArt);
    const hasSkillReq = !spec.reqSkill || hasSkill(spec.reqSkill);
    const hasSp = availableSp >= spec.unlockSp;
    if (hasArtReq && hasSkillReq && hasSp) {
      state = 'available';
      canUnlockHere = true;
    } else if ((spec.reqSkill && hasSkill(spec.reqSkill)) || (spec.reqArt && isCombatArtUnlocked(sv, spec.reqArt)) || availableSp > 0) {
      state = 'in_progress';
    }
  } else if (spec.source === 'merchant') {
    const coin = sv.coin || 0;
    const price = spec.merchantPrice || 240;
    if (coin >= price) {
      state = 'available';
    } else if (coin > 0) {
      state = 'in_progress';
    }
  } else if (spec.source === 'npc_quest') {
    if (id === 'praying_exorcism') {
      const qState = (sv.q || {}).moon_bell || 0;
      const hasBase = isCombatArtUnlocked(sv, 'praying_strikes');
      if (qState === 2 && hasBase) {
        state = 'available';
      } else if (qState > 0 || hasBase) {
        state = 'in_progress';
      }
    } else if (id === 'one_mind') {
      const seals = countRegionalSeals(sv.keys || []);
      const hasCross = isCombatArtUnlocked(sv, 'ashina_cross');
      if (seals >= 2 && hasCross) {
        state = 'available';
      } else if (seals > 0 || hasCross) {
        state = 'in_progress';
      }
    }
  } else if (spec.source === 'scroll' && spec.scrollId) {
    if ((sv.storyItems || []).includes(spec.scrollId)) {
      state = 'available';
    }
  } else if (spec.source === 'boss' && spec.bossId) {
    if (isBossDefeated(sv, spec.bossId)) {
      state = 'available';
    }
  }

  return {
    state,
    stateLabel: SOURCE_STATE_LABELS[state],
    badgeText: `🔒 ${SOURCE_STATE_LABELS[state]}`,
    progress,
    canUnlockHere,
    noticeTitle: spec.name,
    noticeDesc: spec.shortDesc,
    noticeCondition: spec.conditionText,
    noticeProgress: progress.label,
  };
}

export function canUnlockCombatArtViaSkillTree(
  sv: SaveState,
  id: CombatArtId,
  availableSp: number,
  hasSkill: (skillId: string) => boolean
): { ok: boolean; reason?: string } {
  const spec = COMBAT_ART_UNLOCK_SPECS[id];
  if (!spec) return { ok: false, reason: 'تقنية غير معروفة.' };
  if (isCombatArtUnlocked(sv, id)) return { ok: false, reason: 'التقنية مفتوحة بالفعل.' };
  if (spec.source !== 'skill_tree') {
    return { ok: false, reason: spec.conditionText };
  }
  if (spec.reqArt && !isCombatArtUnlocked(sv, spec.reqArt)) {
    return { ok: false, reason: `تتطلب إتقان «${COMBAT_ART_UNLOCK_SPECS[spec.reqArt].name}» أولاً.` };
  }
  if (spec.reqSkill && !hasSkill(spec.reqSkill)) {
    return { ok: false, reason: `تتطلب فتح المهارة المطلوبة أولاً.` };
  }
  if (availableSp < spec.unlockSp) {
    return { ok: false, reason: `تتطلب ${spec.unlockSp} نقطة مهارة.` };
  }
  return { ok: true };
}

export function unlockCombatArtViaSkillTree(
  sv: SaveState,
  id: CombatArtId,
  availableSp: number,
  hasSkill: (skillId: string) => boolean
): { ok: boolean; message: string; spec: CombatArtUnlockSpec } {
  const spec = COMBAT_ART_UNLOCK_SPECS[id];
  const check = canUnlockCombatArtViaSkillTree(sv, id, availableSp, hasSkill);
  if (!check.ok) {
    return { ok: false, message: check.reason || spec.conditionText, spec };
  }
  grantCombatArt(sv, id, {
    source: 'skill_tree',
    sourceId: spec.sourceId,
    sourceName: spec.sourceName,
    freeGrant: false,
    autoEquipIfRoom: true,
  });
  return { ok: true, message: `فُتحت تقنية القتال: «${spec.name}»!`, spec };
}

export function canPurchaseMerchantCombatArt(
  sv: SaveState,
  merchantId: string,
  id: CombatArtId
): { ok: boolean; alreadyOwned: boolean; price: number; reason?: string } {
  const spec = COMBAT_ART_UNLOCK_SPECS[id];
  const price = spec?.merchantPrice || 240;
  if (!spec || spec.source !== 'merchant' || spec.merchantId !== merchantId) {
    return { ok: false, alreadyOwned: false, price, reason: 'غير متاحة لدى هذا التاجر.' };
  }
  if (isCombatArtUnlocked(sv, id)) {
    return { ok: false, alreadyOwned: true, price, reason: 'تمتلك هذه التقنية بالفعل.' };
  }
  if ((sv.coin || 0) < price) {
    return { ok: false, alreadyOwned: false, price, reason: `تحتاج إلى ${price} Sen.` };
  }
  return { ok: true, alreadyOwned: false, price };
}

export function purchaseMerchantCombatArt(
  sv: SaveState,
  merchantId: string,
  id: CombatArtId
): { ok: boolean; message: string; spec?: CombatArtUnlockSpec } {
  const spec = COMBAT_ART_UNLOCK_SPECS[id];
  const check = canPurchaseMerchantCombatArt(sv, merchantId, id);
  if (!check.ok) {
    return { ok: false, message: check.reason || 'لا يمكن إتمام الشراء الآن.', spec };
  }
  sv.coin = Math.max(0, (sv.coin || 0) - check.price);
  sv.artPurchased = Array.from(new Set([...(sv.artPurchased || []), id]));
  grantCombatArt(sv, id, {
    source: 'merchant',
    sourceId: merchantId,
    sourceName: spec.sourceName,
    freeGrant: true,
    autoEquipIfRoom: true,
  });
  return {
    ok: true,
    message: `اشتريت وتعلمت تقنية «${spec.name}» مقابل ${check.price} Sen!`,
    spec,
  };
}

export function claimBossCombatArtReward(
  sv: SaveState,
  bossId: string
): { unlocked: boolean; artId?: CombatArtId; spec?: CombatArtUnlockSpec } {
  const match = ALL_COMBAT_ART_IDS.map((id) => COMBAT_ART_UNLOCK_SPECS[id]).find(
    (s) => s.source === 'boss' && s.bossId === bossId
  );
  if (!match) return { unlocked: false };
  const wasUnlocked = isCombatArtUnlocked(sv, match.artId);
  grantCombatArt(sv, match.artId, {
    source: 'boss',
    sourceId: bossId,
    sourceName: match.sourceName,
    freeGrant: true,
    autoEquipIfRoom: true,
  });
  return { unlocked: !wasUnlocked, artId: match.artId, spec: match };
}

export function claimScrollCombatArtReward(
  sv: SaveState,
  scrollId: string
): { unlocked: boolean; artId?: CombatArtId; spec?: CombatArtUnlockSpec } {
  const match = ALL_COMBAT_ART_IDS.map((id) => COMBAT_ART_UNLOCK_SPECS[id]).find(
    (s) => s.source === 'scroll' && s.scrollId === scrollId
  );
  if (!match) return { unlocked: false };
  const wasUnlocked = isCombatArtUnlocked(sv, match.artId);
  grantCombatArt(sv, match.artId, {
    source: 'scroll',
    sourceId: scrollId,
    sourceName: match.sourceName,
    freeGrant: true,
    autoEquipIfRoom: true,
  });
  return { unlocked: !wasUnlocked, artId: match.artId, spec: match };
}

export function canCompleteNpcCombatArtTraining(
  sv: SaveState,
  npcId: string,
  id: CombatArtId
): { ok: boolean; alreadyOwned: boolean; ready: boolean; reason: string } {
  const spec = COMBAT_ART_UNLOCK_SPECS[id];
  if (!spec || spec.source !== 'npc_quest' || spec.npcId !== npcId) {
    return { ok: false, alreadyOwned: false, ready: false, reason: 'هذا التدريب غير متاح هنا.' };
  }
  if (isCombatArtUnlocked(sv, id)) {
    return { ok: false, alreadyOwned: true, ready: false, reason: 'لقد أتقنت هذه التقنية بالفعل.' };
  }
  if (id === 'praying_exorcism') {
    const qDone = ((sv.q || {}).moon_bell || 0) === 2;
    const hasBase = isCombatArtUnlocked(sv, 'praying_strikes');
    if (!qDone || !hasBase) {
      const missing: string[] = [];
      if (!qDone) missing.push('إتمام مهمة «نداء جرس كاسومي»');
      if (!hasBase) missing.push('اكتساب «ضربات الصلاة» من حصن تيتسوموري');
      return {
        ok: false,
        alreadyOwned: false,
        ready: false,
        reason: `لتعلّم «${spec.name}» تحتاج أولاً: ${missing.join(' + ')}.`,
      };
    }
    return { ok: true, alreadyOwned: false, ready: true, reason: `تدريب جاهز مع ${spec.sourceName}` };
  }
  if (id === 'one_mind') {
    const seals = countRegionalSeals(sv.keys || []);
    const hasCross = isCombatArtUnlocked(sv, 'ashina_cross');
    if (seals < 2 || !hasCross) {
      const missing: string[] = [];
      if (seals < 2) missing.push(`جمع ختمين إقليميين (${seals}/2)`);
      if (!hasCross) missing.push('إتقان «صليب أشينا» من تاكيشي');
      return {
        ok: false,
        alreadyOwned: false,
        ready: false,
        reason: `لتعلّم «${spec.name}» تحتاج أولاً: ${missing.join(' + ')}.`,
      };
    }
    return { ok: true, alreadyOwned: false, ready: true, reason: `تدريب جاهز مع ${spec.sourceName}` };
  }
  return { ok: false, alreadyOwned: false, ready: false, reason: spec.conditionText };
}

export function completeNpcCombatArtTraining(
  sv: SaveState,
  npcId: string,
  id: CombatArtId
): { ok: boolean; message: string; spec: CombatArtUnlockSpec } {
  const spec = COMBAT_ART_UNLOCK_SPECS[id];
  const check = canCompleteNpcCombatArtTraining(sv, npcId, id);
  if (!check.ok) {
    return { ok: false, message: check.reason, spec };
  }
  grantCombatArt(sv, id, {
    source: 'npc_quest',
    sourceId: npcId,
    sourceName: spec.sourceName,
    freeGrant: true,
    autoEquipIfRoom: true,
  });
  return {
    ok: true,
    message: `تدرّبت مع ${spec.sourceName} وأتقنت تقنية «${spec.name}»!`,
    spec,
  };
}

export function getMerchantCombatArtOffers(merchantId: string): CombatArtUnlockSpec[] {
  return ALL_COMBAT_ART_IDS.map((id) => COMBAT_ART_UNLOCK_SPECS[id]).filter(
    (s) => s.source === 'merchant' && s.merchantId === merchantId
  );
}

export function getNpcCombatArtOffers(npcId: string): CombatArtUnlockSpec[] {
  return ALL_COMBAT_ART_IDS.map((id) => COMBAT_ART_UNLOCK_SPECS[id]).filter(
    (s) => s.source === 'npc_quest' && s.npcId === npcId
  );
}

/**
 * Hydrates and migrates Combat Arts unlock state safely:
 * - Always keeps 'whirlwind' unlocked as starter.
 * - Preserves any Combat Art already upgraded/slotted/free-granted in legacy saves.
 * - Syncs unlocked rewards for already-defeated bosses or collected scrolls/purchases.
 * - Removes any locked art from active artSlots while clamping artCur.
 */
export function ensureCombatArtsUnlocks(sv: SaveState): void {
  const hasExplicitUnlocked = Array.isArray(sv.unlockedArts);
  const owned = new Set<CombatArtId>(['whirlwind']);
  const meta: Record<string, CombatArtUnlockMeta> =
    sv.artUnlockMeta && typeof sv.artUnlockMeta === 'object' ? { ...sv.artUnlockMeta } : {};

  if (hasExplicitUnlocked) {
    for (const rawId of sv.unlockedArts || []) {
      if (ALL_COMBAT_ART_IDS.includes(rawId as CombatArtId)) {
        owned.add(rawId as CombatArtId);
      }
    }
  }

  // Legacy save compatibility & deterministic sync for already-earned upgrades/slots/rewards
  for (const id of ALL_COMBAT_ART_IDS) {
    const spec = COMBAT_ART_UNLOCK_SPECS[id];
    const hasLv = ((sv.artsLv || {})[id] || 0) > 0;
    const inFree = (sv.free || []).includes(`art:${id}`);
    const inSlot = !hasExplicitUnlocked && (sv.artSlots || []).includes(id);
    const purchased = (sv.artPurchased || []).includes(id);
    const defeatedBoss = spec.source === 'boss' && spec.bossId ? isBossDefeated(sv, spec.bossId) : false;
    const collectedScroll =
      spec.source === 'scroll' && spec.scrollId ? (sv.storyItems || []).includes(spec.scrollId) : false;

    if (hasLv || inFree || inSlot || purchased || defeatedBoss || collectedScroll) {
      owned.add(id);
      if (!sv.artsLv || (sv.artsLv[id] || 0) <= 0) {
        sv.artsLv = { ...(sv.artsLv || {}), [id]: 1 };
      }
      if ((purchased || defeatedBoss || collectedScroll) && id !== 'whirlwind') {
        const freeArr = sv.free || [];
        if (!freeArr.includes(`art:${id}`)) {
          sv.free = [...freeArr, `art:${id}`];
        }
      }
      if (!meta[id]) {
        meta[id] = {
          artId: id,
          source: spec.source,
          sourceId: spec.sourceId,
          sourceName: hasExplicitUnlocked ? spec.sourceName : `${spec.sourceName} (ترحيل حفظ)`,
          unlockedAt: Date.now(),
        };
      }
    } else if (!hasExplicitUnlocked) {
      // Unproven art in legacy save remains strictly locked
      if (sv.artsLv && sv.artsLv[id]) {
        const nextLv = { ...sv.artsLv };
        delete nextLv[id];
        sv.artsLv = nextLv;
      }
    }
  }

  // Ensure artsLv never reports > 0 for a locked art
  if (sv.artsLv) {
    const cleanedLv: Record<string, number> = { whirlwind: Math.max(1, sv.artsLv.whirlwind || 1) };
    for (const id of owned) {
      cleanedLv[id] = Math.max(1, sv.artsLv[id] || 1);
    }
    sv.artsLv = cleanedLv;
  } else {
    sv.artsLv = { whirlwind: 1 };
  }

  if (!meta.whirlwind) {
    meta.whirlwind = {
      artId: 'whirlwind',
      source: 'starter',
      sourceId: 'starter',
      sourceName: COMBAT_ART_UNLOCK_SPECS.whirlwind.sourceName,
      unlockedAt: Date.now(),
    };
  }

  sv.unlockedArts = ALL_COMBAT_ART_IDS.filter((id) => owned.has(id));
  sv.artUnlockMeta = meta;
  if (!Array.isArray(sv.artPurchased)) sv.artPurchased = [];
  sanitizeCombatArtSlots(sv);
}

export const CombatArtsUnlockManager = {
  ALL_IDS: ALL_COMBAT_ART_IDS,
  SPECS: COMBAT_ART_UNLOCK_SPECS,
  isUnlocked: isCombatArtUnlocked,
  getUnlocked: getUnlockedCombatArts,
  getLocked: getLockedCombatArts,
  getProgress: getCombatArtProgress,
  getUIStatus: getCombatArtUIStatus,
  grant: grantCombatArt,
  unlockViaSkillTree: unlockCombatArtViaSkillTree,
  canUnlockViaSkillTree: canUnlockCombatArtViaSkillTree,
  purchaseFromMerchant: purchaseMerchantCombatArt,
  canPurchaseFromMerchant: canPurchaseMerchantCombatArt,
  claimBossReward: claimBossCombatArtReward,
  claimScrollReward: claimScrollCombatArtReward,
  canCompleteNpcTraining: canCompleteNpcCombatArtTraining,
  completeNpcTraining: completeNpcCombatArtTraining,
  getMerchantOffers: getMerchantCombatArtOffers,
  getNpcOffers: getNpcCombatArtOffers,
  sanitizeSlots: sanitizeCombatArtSlots,
  ensure: ensureCombatArtsUnlocks,
} as const;
