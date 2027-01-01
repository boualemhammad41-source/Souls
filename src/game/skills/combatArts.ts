import { SaveState } from '../narrative/narrative';
import { MoveKey, K } from '../combat/combat';

export type CombatArtId =
  | 'whirlwind'
  | 'ichimonji'
  | 'floating_passage'
  | 'diving_swallow'
  | 'mist_guard'
  | 'mortal_draw'
  | 'senpou_kick'
  | 'shadowrush'
  | 'ashina_cross'
  | 'one_mind'
  | 'dragon_flash'
  | 'sakura_dance'
  | 'nightjar_slash'
  | 'nightjar_reversal'
  | 'praying_strikes'
  | 'praying_exorcism'
  | 'spiral_cloud'
  | 'crescent_reaper'
  | 'heaven_splitter'
  | 'dragon_fang';

export type CombatArtCategory = 'sword' | 'shinobi' | 'air';

export interface CombatArtDef {
  id: CombatArtId;
  name: string;
  shortName?: string;
  category: CombatArtCategory;
  tag: string;
  desc: string;
  tactic: string;
  levelDescs?: [string, string, string];
  cost: number;
  stageCost?: number;
  chargeable?: boolean;
  chainable?: boolean;
  unlockSp: number;
  req?: CombatArtId;
  reqSkill?: string;
  reqSkillName?: string;
  air: 'ground' | 'air' | 'both';
  maxLv: number;
  color: number;
  stamina: number;
}

export const COMBAT_ARTS: CombatArtDef[] = [
  {
    id: 'whirlwind',
    name: 'زوبعة الفجر',
    shortName: 'زوبعة',
    category: 'sword',
    tag: 'حشود واختراق صد',
    desc: 'دوران 360° بسيف كوسابيمارو يضرب جميع الأعداء حولك مع ضرر يخترق الدفاع.',
    tactic: 'مثالية عند محاصرة عدة أعداء أو لاختراق صد الحرس دون ارتداد (تعمل أرضًا وجوًا).',
    cost: 0,
    unlockSp: 0,
    air: 'both',
    maxLv: 3,
    color: 0xffc855,
    stamina: 14,
  },
  {
    id: 'ichimonji',
    name: 'إيتشيمونجي القاطع',
    shortName: 'إيتشيمونجي',
    category: 'sword',
    tag: 'كسر توازن وتهدئة',
    desc: 'ضربة عمودية ساحقة بكوسابيمارو تكسر توازن العدو وتخفض توتر توازنك فورًا.',
    tactic: 'تكتيك المبارزة الحاسم: تقلل توازنك (-30 إلى -60) وتُضيف الضربة الثانية تلقائيًا في م2+.',
    cost: 0,
    unlockSp: 1,
    reqSkill: 'atk1',
    reqSkillName: 'نصل كوسابيمارو الحاد',
    air: 'ground',
    maxLv: 3,
    color: 0xff9438,
    stamina: 18,
  },
  {
    id: 'floating_passage',
    name: 'الممر العائم',
    shortName: 'الممر',
    category: 'sword',
    tag: 'سلسلة سريعة متعددة الضربات',
    desc: 'سلسلة متصلة من 5 إلى 7 ضربات سريعة تدفعك للأمام وترفع توازن العدو بلا ارتداد.',
    tactic: 'تُربك الأعداء السريعين وتمنع تعافي توازنهم مع اختراق جزئي للحرس مقابل 1 روح.',
    cost: 1,
    unlockSp: 2,
    reqSkill: 'combo4',
    reqSkillName: 'الدوامة',
    air: 'ground',
    maxLv: 3,
    color: 0x8ad8ff,
    stamina: 12,
  },
  {
    id: 'diving_swallow',
    name: 'انقضاض السنونو',
    shortName: 'السنونو',
    category: 'air',
    tag: 'تقنية هوائية كاسحة',
    desc: 'هجوم جوي ينقض من الأعلى بموجة صدمة؛ يقفز بك تلقائيًا إن فُعّل على الأرض.',
    tactic: 'مخصصة للهجمات الهوائية فوق الرماحين والمسح الأرضي، تصنع موجة سقوط تصيب المحيطين.',
    cost: 1,
    unlockSp: 2,
    reqSkill: 'air_master',
    reqSkillName: 'مخلب السماء',
    air: 'air',
    maxLv: 3,
    color: 0x9ef078,
    stamina: 14,
  },
  {
    id: 'senpou_kick',
    name: 'ركلة سينبو الطائرة',
    shortName: 'سينبو',
    category: 'shinobi',
    tag: 'فنون قتالية شينوبي + جوي',
    desc: 'ركلة قفز بهلوانية تكسر توازن الأعداء والذين ينفذون المسح الأرضي؛ تتطور إلى سلسلة الراهب الأعلى (High Monk) في م2–م3.',
    tactic: 'مجانية (0 أرواح)! فائقة الفعالية لكسر المسح الأرضي والضغط الجوي: م2 تضيف ركلة دائرية وم3 تضيف قاطعة الهبوط.',
    cost: 0,
    unlockSp: 2,
    reqSkill: 'martial_root',
    reqSkillName: 'فنون سينبو القتالية',
    air: 'both',
    maxLv: 3,
    color: 0xf4c85a,
    stamina: 15,
  },
  {
    id: 'mist_guard',
    name: 'وقفة الضباب المرتدّة',
    shortName: 'الضباب',
    category: 'shinobi',
    tag: 'دفاعية وهجومية مضادة',
    desc: 'وضعية ضباب تصد الهجمات تلقائيًا وترد فورًا بقطعة مضادة قاطعة بكوسابيمارو.',
    tactic: 'استخدمها لحظة هجوم العدو للصد التلقائي مع استعادة توازنك وتوجيه ردّ غير قابل للصد.',
    cost: 2,
    unlockSp: 2,
    reqSkill: 'par1',
    reqSkillName: 'عين الصقر',
    air: 'ground',
    maxLv: 3,
    color: 0xb6c8ff,
    stamina: 10,
  },
  {
    id: 'shadowrush',
    name: 'اندفاع الظل',
    shortName: 'الظل',
    category: 'shinobi',
    tag: 'طعنة اندفاع واقتحام',
    desc: 'اندفاع وطعنة تخترق الدفاع يتبعها ارتداد فوق الخصم يفتح ضربة سقوط بالسيف (Shadowfall) في الجو.',
    tactic: 'تغلق المسافة بسرعة وترتد فوق الخصم لتنفيذ هجوم الهبوط Shadowfall (تلقائيًا في م2+ أو بالهجوم في الجو).',
    cost: 2,
    unlockSp: 2,
    reqSkill: 'shinobi_step',
    reqSkillName: 'انقضاض الظل',
    air: 'ground',
    maxLv: 3,
    color: 0x9cb4ff,
    stamina: 16,
  },
  {
    id: 'mortal_draw',
    name: 'السحب القاتل القرمزي',
    shortName: 'السحب',
    category: 'sword',
    tag: 'قوة قاطعة بعيدة المدى',
    desc: 'قوس قرمزي واسع المدى يخترق 75% من الدفاع ويُربك الزعماء.',
    tactic: 'أقوى سلاح معاقبة بعد صد متتابع أو كسر توازن؛ م2+ يُطلق قوسًا قرمزيًا مزدوجًا (يعمل أرضًا وجوًا).',
    cost: 3,
    unlockSp: 3,
    req: 'ichimonji',
    reqSkill: 'atk2',
    reqSkillName: 'نصل الأسطورة',
    air: 'both',
    maxLv: 3,
    color: 0xff3038,
    stamina: 20,
  },
  // === 9 Authentic Sekiro Combat Arts ===
  {
    id: 'ashina_cross',
    name: 'صليب أشينا (Ashina Cross)',
    shortName: 'أشينا',
    category: 'sword',
    tag: 'إيايجوتسو · سحب سريع بضربتين',
    desc: 'يُغمد السيف في وقفة استلال منخفضة ثم يطلق ضربتين متقاطعتين خاطفتين قبل إعادة السيف إلى الغمد.',
    tactic: 'يُحدث ضررًا عاليًا جدًا للصحة والتوازن ويخترق الحرس جزئيًا. مثالي لمعاقبة الثغرات بعد الصد.',
    cost: 2,
    unlockSp: 3,
    req: 'ichimonji',
    reqSkill: 'atk1',
    reqSkillName: 'نصل كوسابيمارو الحاد',
    air: 'ground',
    maxLv: 3,
    color: 0xdceeff,
    stamina: 18,
  },
  {
    id: 'one_mind',
    name: 'العقل الواحد (One Mind)',
    shortName: 'العقل',
    category: 'sword',
    tag: 'استلال متتابع + ضربة ختامية',
    desc: 'وقفة تحضير صامتة يتبعها اندفاع وسلسلة من 5 قطع سريعة متتالية تختتم بضربة سيف قاطعة.',
    tactic: 'تقنية أشينا العليا: يربك الخصم بسيل القطعات الذهبية قبل الضربة الختامية الساحقة.',
    cost: 3,
    unlockSp: 4,
    req: 'ashina_cross',
    reqSkill: 'atk2',
    reqSkillName: 'نصل الأسطورة',
    air: 'ground',
    maxLv: 3,
    color: 0xffdc6e,
    stamina: 22,
  },
  {
    id: 'dragon_flash',
    name: 'ومضة التنين (Dragon Flash)',
    shortName: 'التنين',
    category: 'sword',
    tag: 'شحن · موجة قطع هوائية بعيدة',
    desc: 'وقفة استلال قابلة للشحن (اضغط مطولًا) تطلق موجة ريح قاطعة بعيدة المدى تخترق الأعداء على الخط الأمامي.',
    tactic: 'إفلات سريع = موجة متوسطة (12م). شحن كامل (0.45ث+) = موجتان قاطعتان عريضتان (20م) بضرر وتوازن مضاعف.',
    cost: 2,
    chargeable: true,
    unlockSp: 3,
    req: 'mortal_draw',
    reqSkill: 'atk2',
    reqSkillName: 'نصل الأسطورة',
    air: 'ground',
    maxLv: 3,
    color: 0x7ef2ff,
    stamina: 20,
  },
  {
    id: 'sakura_dance',
    name: 'رقصة الساكورا (Sakura Dance)',
    shortName: 'ساكورا',
    category: 'air',
    tag: 'هوائية · 3 ضربات + عكس البرق',
    desc: 'ارتقاء لولبي في الهواء بثلاث ضربات سيف متناغمة تتيح الانتقال السلس للقتال الجوي وعكس صواعق البرق تلقائيًا.',
    tactic: 'تُمسك بالبرق أثناء الحركة دون ضرر وتُطلق Lightning Reversal مُعزّز (+20%)، وتبقيك عاليًا لمتابعة الهجوم الجوي.',
    cost: 1,
    unlockSp: 3,
    req: 'diving_swallow',
    reqSkill: 'air_master',
    reqSkillName: 'مخلب السماء',
    air: 'both',
    maxLv: 3,
    color: 0xffa6d2,
    stamina: 16,
  },
  {
    id: 'nightjar_slash',
    name: 'ضربة البوم الليلي (Nightjar Slash)',
    shortName: 'بوم↑',
    category: 'shinobi',
    tag: 'اندفاع للأمام · إغلاق المسافة',
    desc: 'قفزة شقلبة سريعة نحو الخصم تنتهي بضربة سيف قاطعة من الأعلى لإغلاق المسافة فورًا.',
    tactic: 'مجانية (0 أرواح)! مثالية لملاحقة الرماة والأعداء المتراجعين أو بدء الضغط الهجومي بسرعة.',
    cost: 0,
    unlockSp: 1,
    reqSkill: 'shinobi_step',
    reqSkillName: 'انقضاض الظل',
    air: 'both',
    maxLv: 3,
    color: 0xd0e4ff,
    stamina: 12,
  },
  {
    id: 'nightjar_reversal',
    name: 'البوم الليلي العكسية (Reversal)',
    shortName: 'بوم↓',
    category: 'shinobi',
    tag: 'ضربة وتراجع · إعادة تموضع',
    desc: 'تشق الخصم أمامك مع شقلبة عكسية سريعة للخلف لصنع مسافة آمنة فورًا.',
    tactic: 'مجانية (0 أرواح)! تعكس اتجاه Nightjar Slash للهروب من الحصار أو تفادي الهجمات المتتالية مع توجيه ضربة.',
    cost: 0,
    unlockSp: 2,
    req: 'nightjar_slash',
    reqSkill: 'shinobi_step',
    reqSkillName: 'انقضاض الظل',
    air: 'both',
    maxLv: 3,
    color: 0xa4c6ff,
    stamina: 14,
  },
  {
    id: 'praying_strikes',
    name: 'ضربات الصلاة (Praying Strikes)',
    shortName: 'صلاة',
    category: 'shinobi',
    tag: 'فنون يدوية · سلسلة بتوقيت',
    desc: 'سلسلة ضربات كفّ ومرفق سريعة بلا سيف تهاجم توازن العدو مباشرة. أعد الضغط في التوقيت لإكمال السلسلة.',
    tactic: 'مجانية (0 أرواح)! الضغط المتتالي خلال نافذة الوميض يُنفذ ضربة الكف ثم المرفق بضغط توازن عالٍ.',
    cost: 0,
    chainable: true,
    unlockSp: 1,
    reqSkill: 'martial_root',
    reqSkillName: 'فنون سينبو القتالية',
    air: 'ground',
    maxLv: 3,
    color: 0xf4d27c,
    stamina: 10,
  },
  {
    id: 'praying_exorcism',
    name: 'ضربات الصلاة: الطرد (Exorcism)',
    shortName: 'طرد',
    category: 'shinobi',
    tag: 'فنون يدوية مطورة · ختامية دافعة',
    desc: 'النسخة المطوّرة من ضربات الصلاة: كف ثم مرفق مزدوج ثم ضربة كتف/كفّين ختامية مشحونة بموجة صدمة تقطع هجمات العدو.',
    tactic: 'مجانية (0 أرواح)! اضغط بالتتابع حتى الضربة الثالثة الختامية (أو اضغط مطولًا في الثانية) لكسر التوازن وإرباك العدو.',
    cost: 0,
    chainable: true,
    chargeable: true,
    unlockSp: 2,
    req: 'praying_strikes',
    reqSkill: 'martial_root',
    reqSkillName: 'فنون سينبو القتالية',
    air: 'ground',
    maxLv: 3,
    color: 0xffc048,
    stamina: 14,
  },
  {
    id: 'spiral_cloud',
    name: 'ممر السحاب الحلزوني (Spiral Cloud)',
    shortName: 'سحاب',
    category: 'sword',
    tag: 'سلسلة حلزونية · 1 روح/مرحلة',
    desc: 'سلسلة دوامية متصاعدة من 3 مراحل (3 قطعات لكل مرحلة) تدور بالسيف والجسم في إعصار متسارع.',
    tactic: 'تستهلك 1 روح لكل مرحلة (حتى 3). اضغط التقنية مجددًا أثناء نافذة التوهج لمتابعة المرحلة التالية وإطلاق الختام الحلزوني.',
    cost: 1,
    stageCost: 1,
    chainable: true,
    unlockSp: 4,
    req: 'floating_passage',
    reqSkill: 'combo4',
    reqSkillName: 'الدوامة',
    air: 'ground',
    maxLv: 3,
    color: 0x7ce6ff,
    stamina: 18,
  },
  // === 3 Original Progressive Combat Arts ===
  {
    id: 'crescent_reaper',
    name: 'حاصد الهلال (Crescent Reaper)',
    shortName: 'الهلال',
    category: 'sword',
    tag: 'ضربات أفقية واسعة · حشود وتوازن',
    desc: 'تقنية هجومية أفقية واسعة لمواجهة عدة أعداء والضغط على توازنهم، تتطور من قاطع منخفض إلى ثلاثية بدوران 360°.',
    tactic: 'مخصصة لمواجهة الحشود: م1 ضربة أفقية منخفضة واسعة، م2 ضربتان (منخفضة ثم أعلى)، م3 ثلاث ضربات تنتهي بدوران واسع أقوى في كسر Posture.',
    levelDescs: [
      'المستوى 1 — حاصد الهلال: ضربة أفقية منخفضة واسعة تصيب الأعداء أمامك وتُحدث ضرراً وتؤثر على Posture.',
      'المستوى 2 — القوس المزدوج: ضربتان متتاليتان منفصلتان ضمن Combo واحدة؛ منخفضة أفقية ثم ضربة أعلى بمدى أوسع.',
      'المستوى 3 — إعصار الهلال: ثلاث ضربات متتابعة؛ منخفضة ثم أفقية أعلى ثم دوران واسع يصيب المحيطين بأقوى تأثير على Posture.',
    ],
    cost: 2,
    unlockSp: 2,
    air: 'ground',
    maxLv: 3,
    color: 0xffe28a,
    stamina: 18,
  },
  {
    id: 'heaven_splitter',
    name: 'شاق السماء (Heaven Splitter)',
    shortName: 'شاق',
    category: 'air',
    tag: 'قفزة هجومية · ضربات جوية وسحق عمودي',
    desc: 'تقنية قفز جوي تضرب بالسيف في الهواء وتنتهي بضربة عمودية ساحقة على التوازن عند الهبوط.',
    tactic: 'مخصصة للقتال الجوي والضغط على Posture: م1 قفزة قصيرة وسقوط عمودي، م2 قفزة أعلى + ضربة هوائية + هبوط عمودي، م3 ضربتان في الهواء + سحق هبوط بأكبر تأثير Posture.',
    levelDescs: [
      'المستوى 1 — شاق السماء: قفزة هجومية قصيرة تتبعها ضربة عمودية قوية إلى الأسفل بضرر وتأثير كبير على Posture.',
      'المستوى 2 — ارتقاء السماء: قفزة أعلى وأطول مع ضربة إضافية في الهواء تنتهي بضربة عمودية قوية عند الهبوط.',
      'المستوى 3 — شق الأعالي: قفزة هجومية بضربتين متتاليتين في الهواء ثم ضربة هبوط عمودية ذات أكبر تأثير على Posture.',
    ],
    cost: 2,
    unlockSp: 2,
    reqSkill: 'air_master',
    reqSkillName: 'مخلب السماء',
    air: 'both',
    maxLv: 3,
    color: 0x90e0ff,
    stamina: 18,
  },
  {
    id: 'dragon_fang',
    name: 'ناب التنين (Dragon Fang)',
    shortName: 'الناب',
    category: 'shinobi',
    tag: 'اندفاع موجه · التفاف سلس خلف العدو',
    desc: 'اندفاع سريع نحو الهدف المقفول بطعنة دقيقة، يتطور لالتفاف حقيقي خلف العدو وضربة صاعدة ختامية.',
    tactic: 'مخصصة لمهاجمة هدف واحد: م1 اندفاع وطعنة، م2 التفاف سلس خلف الهدف وطعنة ثانية، م3 يضيف ضربة صاعدة منفصلة (يحترم الحواجز والدفاعات ومقاومة الزعماء).',
    levelDescs: [
      'المستوى 1 — Dragon Fang: اندفاع سريع للأمام نحو الهدف المحدد وتنفيذ طعنة واحدة دقيقة وسريعة.',
      'المستوى 2 — Dragon Fang: Backstep: اندفاع وطعنة أولى، ثم التفاف سلس خلف الهدف، ثم طعنة ثانية مباشرة من خلفه.',
      'المستوى 3 — Dragon Fang: Ascension: يحتفظ بحركات م2 كاملة ويُتبع الطعنة الثانية بضربة صاعدة قوية ومنفصلة بالسيف.',
    ],
    cost: 2,
    unlockSp: 2,
    reqSkill: 'dash',
    reqSkillName: 'طعنة الاندفاع',
    air: 'ground',
    maxLv: 3,
    color: 0xff8a65,
    stamina: 18,
  },
];

export const COMBAT_ART_MAP: Record<CombatArtId, CombatArtDef> = COMBAT_ARTS.reduce(
  (acc, art) => {
    acc[art.id] = art;
    return acc;
  },
  {} as Record<CombatArtId, CombatArtDef>
);

export const artLevel = (sv: SaveState, id: string): number => (sv.artsLv || {})[id] || 0;
export const artMaxSlots = (sv: SaveState): number => Math.min(3, 1 + (sv.artSlotTier || 0));

export const artUpgradeNeed = (id: CombatArtId, curLv: number) => {
  const def = COMBAT_ART_MAP[id];
  if (curLv <= 0) {
    return { sp: def.unlockSp, sen: 0, iron: 0 };
  }
  return {
    sp: curLv, // Lv1->2: 1 SP, Lv2->3: 2 SP
    sen: curLv === 1 ? 150 : 320,
    iron: curLv === 1 ? 1 : 2,
  };
};

export const slotUpgradeNeed = (tier: number) =>
  tier === 0 ? { sp: 1, sen: 200 } : { sp: 2, sen: 500 };

export const spentArtPoints = (sv: SaveState): number => {
  let total = 0;
  const free = sv.free || [];
  for (const def of COMBAT_ARTS) {
    const lv = artLevel(sv, def.id);
    if (lv > 0) {
      if (!free.includes(`art:${def.id}`)) total += def.unlockSp;
      if (lv >= 2) total += 1;
      if (lv >= 3) total += 2;
    }
  }
  const tier = sv.artSlotTier || 0;
  if (tier >= 1) total += 1;
  if (tier >= 2) total += 2;
  return total;
};

// MoveKey Builders per Combat Art
export const ART_MOVES = {
  whirlwind1: {
    ...K(0.14, 0.24, 0.22, [0.35, 1.2, 0.2, 2.7, 0], [-0.35, 1.2, 0.4, -3.5, 0], 18, 22, false),
    lunge: 3,
  } as MoveKey,
  whirlwind2: {
    ...K(0.08, 0.22, 0.3, [-0.45, 1.25, 0.2, -2.9, 0.1], [0.4, 1.15, 0.45, 3.4, -0.1], 16, 20, true),
    lunge: 3,
  } as MoveKey,
  ichimonji1: {
    ...K(0.4, 0.16, 0.32, [0.05, 2.15, -0.15, 0, 2.55], [0, 0.78, 0.7, 0, -0.68], 26, 48, true),
    lunge: 5,
  } as MoveKey,
  ichimonji2: {
    ...K(0.18, 0.15, 0.38, [0.1, 2.05, -0.1, 0.2, 2.4], [0, 0.75, 0.72, -0.15, -0.72], 24, 42, true),
    lunge: 4,
  } as MoveKey,
  passageStep: (idx: number): MoveKey =>
    idx % 2 === 0
      ? {
          ...K(0.06, 0.1, 0.08, [-0.45, 1.35, 0.15, -2.0, 0.25], [0.3, 1.15, 0.55, 1.5, -0.15], 10, 14, false),
          lunge: 4.5,
        }
      : {
          ...K(0.06, 0.1, 0.08, [0.35, 1.35, 0.2, 2.0, 0.2], [-0.4, 1.15, 0.55, -1.7, -0.15], 10, 14, false),
          lunge: 4.5,
        },
  passageFinisher: {
    ...K(0.1, 0.14, 0.28, [-0.2, 1.2, -0.25, 0, 0.05], [0, 1.2, 0.9, 0, 0.05], 18, 26, true),
    lunge: 7,
  } as MoveKey,
  swallowPlunge: {
    ...K(0.16, 0.26, 0.34, [0, 2.1, -0.1, 0.3, 2.4], [0, 0.7, 0.65, -0.2, -0.75], 30, 44, true),
    lunge: 6,
  } as MoveKey,
  senpouKick: {
    ...K(0.12, 0.18, 0.22, [-0.25, 1.45, -0.2, -1.1, 0.6], [0.25, 0.85, 0.75, 1.2, -0.45], 18, 52, true),
    lunge: 6,
  } as MoveKey,
  senpouKick2: {
    ...K(0.08, 0.15, 0.18, [0.3, 1.5, -0.1, 1.4, 0.35], [-0.35, 1.15, 0.65, -1.65, -0.25], 20, 42, true),
    lunge: 5,
  } as MoveKey,
  senpouSlash: {
    ...K(0.1, 0.16, 0.26, [0.2, 2.05, 0.05, 0.3, 2.2], [-0.15, 0.78, 0.72, -0.2, -0.65], 24, 34, true),
    lunge: 4.5,
  } as MoveKey,
  mistCounter: {
    ...K(0.06, 0.16, 0.32, [-0.55, 1.1, 0.1, -2.2, -0.2], [0.35, 1.25, 0.65, 1.7, 0.15], 34, 48, true),
    counter: true,
    lunge: 9,
  } as MoveKey,
  shadowThrust: {
    ...K(0.24, 0.18, 0.24, [0.05, 1.15, -0.3, 0, 0.06], [0, 1.18, 1.05, 0, 0.02], 32, 42, true),
    lunge: 12,
  } as MoveKey,
  shadowVault: {
    ...K(0.12, 0.2, 0.28, [0, 2.15, -0.05, 0.1, 2.3], [0, 0.82, 0.7, -0.1, -0.65], 28, 36, true),
    lunge: 4,
  } as MoveKey,
  mortal1: {
    ...K(0.46, 0.2, 0.34, [-0.55, 0.95, -0.15, -2.4, -0.2], [0.45, 1.25, 0.68, 2.3, 0.25], 44, 52, true),
    lunge: 6,
  } as MoveKey,
  mortal2: {
    ...K(0.18, 0.2, 0.4, [0.45, 1.3, 0.1, 2.2, 0.15], [-0.5, 1.05, 0.65, -2.4, -0.15], 38, 44, true),
    lunge: 6,
  } as MoveKey,
  // 1. Ashina Cross (iaijutsu draw stance -> rapid twin cross cuts -> re-sheathe)
  ashinaCross1: {
    ...K(0.38, 0.1, 0.04, [-0.52, 0.88, -0.18, -2.35, -0.25], [0.42, 1.32, 0.78, 2.25, 0.22], 30, 34, true),
    lunge: 11,
  } as MoveKey,
  ashinaCross2: {
    ...K(0.05, 0.11, 0.44, [0.46, 1.36, 0.12, 2.35, 0.25], [-0.5, 0.92, 0.72, -2.4, -0.18], 32, 38, true),
    lunge: 6,
  } as MoveKey,
  // 2. One Mind (silent prep -> 5 rapid intersecting slashes -> heavy draw finisher)
  oneMindPrep: {
    ...K(0.32, 0.11, 0.05, [-0.55, 0.85, -0.22, -2.45, -0.22], [0.38, 1.25, 0.8, 2.15, 0.15], 14, 16, false),
    lunge: 13,
  } as MoveKey,
  oneMindFlurry: (idx: number): MoveKey => {
    const patterns: [number[], number[]][] = [
      [[0.42, 1.45, 0.18, 2.15, 0.32], [-0.45, 1.02, 0.72, -2.05, -0.24]],
      [[-0.4, 0.96, 0.22, -2.1, -0.28], [0.38, 1.42, 0.74, 2.05, 0.28]],
      [[0.22, 1.9, 0.08, 0.65, 2.1], [-0.18, 0.86, 0.75, -0.55, -0.5]],
      [[-0.48, 1.28, 0.16, -2.3, 0.14], [0.44, 1.22, 0.76, 2.25, -0.1]],
      [[0.36, 1.04, 0.2, 1.95, -0.22], [-0.36, 1.5, 0.7, -1.9, 0.3]],
    ];
    const [from, to] = patterns[idx % patterns.length];
    return { ...K(0.04, 0.08, 0.04, from, to, 11, 13, false), lunge: 4.5 };
  },
  oneMindFinisher: {
    ...K(0.18, 0.16, 0.42, [-0.58, 0.94, -0.18, -2.55, -0.22], [0.52, 1.28, 0.88, 2.45, 0.2], 38, 48, true),
    lunge: 9,
  } as MoveKey,
  // 3. Dragon Flash (uncharged & charged sweeping draw releasing linear wind waves)
  dragonFlashUncharged: {
    ...K(0.14, 0.18, 0.36, [-0.5, 0.92, -0.16, -2.35, -0.18], [0.42, 1.24, 0.85, 2.25, 0.16], 28, 32, true),
    lunge: 5,
  } as MoveKey,
  dragonFlashCharged: {
    ...K(0.18, 0.22, 0.46, [-0.62, 0.88, -0.24, -2.65, -0.26], [0.54, 1.32, 0.95, 2.55, 0.24], 44, 52, true),
    lunge: 7,
  } as MoveKey,
  // 4. Sakura Dance (3-hit rising aerial spiral dance)
  sakura1: {
    ...K(0.11, 0.15, 0.08, [-0.45, 0.86, 0.18, -2.0, -0.35], [0.42, 1.72, 0.7, 2.05, 0.65], 16, 20, false),
    lunge: 6,
  } as MoveKey,
  sakura2: {
    ...K(0.06, 0.16, 0.08, [0.48, 1.38, 0.15, 2.6, 0.08], [-0.48, 1.32, 0.68, -2.9, -0.05], 18, 22, false),
    lunge: 5,
  } as MoveKey,
  sakura3: {
    ...K(0.08, 0.19, 0.26, [-0.15, 2.05, 0.02, 0.3, 2.3], [0.12, 0.92, 0.76, -0.45, -0.58], 24, 28, true),
    lunge: 5.5,
  } as MoveKey,
  // 5. Nightjar Slash (fast forward acrobatic leap-cut)
  nightjarFwd: {
    ...K(0.15, 0.19, 0.28, [0.08, 2.08, -0.08, 0.15, 2.38], [0, 0.8, 0.82, -0.1, -0.62], 22, 26, true),
    lunge: 15,
  } as MoveKey,
  // 6. Nightjar Slash Reversal (slash + back-flip disengage)
  nightjarRev: {
    ...K(0.1, 0.18, 0.28, [0.35, 1.25, 0.18, 1.95, 0.22], [-0.42, 1.12, 0.78, -2.15, -0.22], 19, 22, false),
    lunge: 0,
  } as MoveKey,
  // 7. Praying Strikes (bare-handed palm & elbow chain)
  prayingPalm: {
    ...K(0.09, 0.12, 0.24, [-0.12, 1.18, -0.15, 0, 0.1], [0.05, 1.22, 0.88, 0.2, 0.02], 10, 26, false),
    lunge: 4.5,
  } as MoveKey,
  prayingElbow: {
    ...K(0.08, 0.14, 0.26, [0.22, 1.15, -0.1, 0.8, 0.15], [-0.28, 1.28, 0.82, -1.1, -0.08], 13, 32, false),
    lunge: 5,
  } as MoveKey,
  // 8. Praying Strikes - Exorcism (includes heavy charged double-palm/shoulder finisher)
  exorcismFinisher: {
    ...K(0.24, 0.18, 0.36, [-0.08, 1.04, -0.28, 0, -0.08], [0, 1.2, 1.02, 0, 0.05], 24, 52, true),
    lunge: 7.5,
  } as MoveKey,
  // 9. Spiral Cloud Passage (3 input-timed stages × 3 accelerating swirling hits)
  spiralStep: (stage: number, hit: number): MoveKey => {
    const dir = (stage + hit) % 2 === 0 ? 1 : -1;
    const isFinisher = stage === 2 && hit === 2;
    return isFinisher
      ? { ...K(0.08, 0.18, 0.34, [0.48, 1.38, 0.12, 2.8, 0.18], [-0.52, 1.08, 0.82, -3.4, -0.15], 26, 36, true), lunge: 6.5 }
      : {
          ...K(
            Math.max(0.035, 0.065 - stage * 0.01),
            0.1,
            0.05,
            [-0.42 * dir, 1.18 + stage * 0.1, 0.15, -2.15 * dir, 0.22 * dir],
            [0.38 * dir, 1.34, 0.68, 2.35 * dir, -0.16 * dir],
            11 + stage * 3,
            13 + stage * 4,
            false
          ),
          lunge: 4.5 + stage * 1.1,
        };
  },
  // === 3 Original Progressive Combat Arts MoveKeys ===
  // 1. Crescent Reaper (Lv1 low wide -> Lv2 low + higher reach -> Lv3 low + high + 360 spin finisher)
  crescentLow: {
    ...K(0.17, 0.2, 0.24, [-0.55, 0.72, 0.25, -2.55, -0.35], [0.48, 0.76, 0.62, 2.45, -0.25], 22, 28, false),
    lunge: 4.5,
  } as MoveKey,
  crescentHigh: {
    ...K(0.12, 0.19, 0.24, [0.52, 1.38, 0.22, 2.6, 0.18], [-0.52, 1.28, 0.75, -2.75, 0.08], 25, 32, false),
    lunge: 5.0,
  } as MoveKey,
  crescentSpin: {
    ...K(0.14, 0.24, 0.34, [-0.55, 1.15, 0.28, -3.1, 0.05], [0.55, 1.12, 0.72, 3.4, 0.02], 31, 46, true),
    lunge: 3.5,
  } as MoveKey,
  // 2. Heaven Splitter (Lv1 short jump + vertical slam -> Lv2 air1 + plunge -> Lv3 air1 + air2 + heavy plunge)
  heavenAir1: {
    ...K(0.1, 0.14, 0.1, [-0.45, 1.48, 0.2, -2.1, 0.3], [0.4, 1.12, 0.65, 1.85, -0.1], 18, 22, false),
    lunge: 5.5,
  } as MoveKey,
  heavenAir2: {
    ...K(0.08, 0.14, 0.1, [0.42, 1.52, 0.2, 2.2, 0.28], [-0.45, 1.08, 0.68, -2.1, -0.12], 21, 26, false),
    lunge: 4.8,
  } as MoveKey,
  heavenPlunge: {
    ...K(0.15, 0.24, 0.32, [0.05, 2.22, -0.12, 0.15, 2.55], [-0.04, 0.68, 0.76, -0.12, -0.78], 26, 44, true),
    lunge: 5.0,
  } as MoveKey,
  // 3. Dragon Fang (Lv1 lunge+thrust -> Lv2 thrust1 + wrap + thrust2 -> Lv3 + separate upward ascension slash)
  dragonFangThrust1: {
    ...K(0.14, 0.15, 0.2, [-0.08, 1.14, -0.28, 0, 0.04], [0.02, 1.16, 1.02, 0, 0.02], 26, 32, false),
    lunge: 14,
  } as MoveKey,
  dragonFangWrapMove: {
    ...K(0.11, 0.16, 0.04, [-0.28, 0.96, 0.12, -0.45, -0.18], [-0.22, 1.02, 0.18, 0.35, -0.1], 0, 0, false),
    lunge: 0,
  } as MoveKey,
  dragonFangThrust2: {
    ...K(0.07, 0.15, 0.22, [0.06, 1.12, -0.26, 0.12, 0.05], [0, 1.18, 1.06, -0.05, 0.02], 28, 34, false),
    lunge: 6.5,
  } as MoveKey,
  dragonFangAscension: {
    ...K(0.11, 0.18, 0.32, [-0.36, 0.68, 0.34, -0.75, -0.82], [-0.05, 2.02, 0.56, 0.25, 1.52], 34, 44, true),
    lunge: 4.5,
  } as MoveKey,
};
