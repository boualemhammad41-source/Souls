import { K, MoveKey } from '../combat/combat';
import { SaveState } from '../narrative/narrative';

export type ProstheticFormId =
  | 'hook_base'
  | 'hook_pull'
  | 'hook_ember'
  | 'shuriken_base'
  | 'shuriken_gouge'
  | 'shuriken_phantom'
  | 'axe_base'
  | 'axe_lapis'
  | 'axe_spark'
  | 'flame_base'
  | 'flame_okinaga'
  | 'flame_azure'
  | 'cracker_base'
  | 'cracker_long'
  | 'cracker_purple'
  | 'umbrella_base'
  | 'umbrella_magnet'
  | 'umbrella_lilac'
  | 'raven_base'
  | 'raven_aged'
  | 'raven_great'
  | 'abduction_base'
  | 'abduction_double'
  | 'abduction_golden'
  | 'whistle_base'
  | 'whistle_mountain'
  | 'whistle_malcontent'
  | 'sabimaru_base'
  | 'sabimaru_improved'
  | 'sabimaru_lapis'
  | 'spear_base'
  | 'spear_cleave'
  | 'spear_leaping';

export interface ProstheticFormDef {
  id: ProstheticFormId;
  toolIdx: number;
  name: string;
  shortName: string;
  tier: 'base' | 'adv1' | 'adv2';
  cost: number; // Base Spirit Emblem cost
  color: number;
  desc: string;
  breakRole: string;
  airRole: string;
  unlockNeed?: {
    toolLv: number;
    sp: number;
    sen: number;
    matId?: string;
    matQty?: number;
    reqForm?: ProstheticFormId;
  };
}

export interface ProstheticToolDef {
  idx: number;
  id: 'hook' | 'shuriken' | 'axe' | 'flame' | 'cracker' | 'umbrella' | 'raven' | 'abduction' | 'whistle' | 'sabimaru' | 'spear';
  name: string;
  matId: 'silk' | 'wood' | 'powder' | 'iron';
  role: string;
  katanaComboName: string;
  katanaComboDesc: string;
  weakFoes: string[];
  weakFoesLabel: string;
  forms: ProstheticFormDef[];
}

export const PROSTHETIC_TOOLS: ProstheticToolDef[] = [
  {
    idx: 0,
    id: 'hook',
    name: 'خطاف الاشتباك',
    matId: 'silk',
    role: 'الشدّ السريع، كسر المسافة، وجذب الخصوم',
    katanaComboName: 'ضربة الخطف الطائرة',
    katanaComboDesc: 'هجوم كاتانا خاطف بعد الخطاف يُسقط الدفاع المفتوح ويزيد كسر التوازن.',
    weakFoes: ['spear', 'mnk', 'mb_temple'],
    weakFoesLabel: 'الرمّاحون والرهبان والمناورون عن بُعد',
    forms: [
      {
        id: 'hook_base',
        toolIdx: 0,
        name: 'الخطاف القياسي',
        shortName: 'خطاف',
        tier: 'base',
        cost: 1,
        color: 0xc9a45a,
        desc: 'يشدك نحو العدو أو النقاط العالية بسرعة مع كسر توازن خفيف.',
        breakRole: 'يُلغي أفضلية مدى الرماح ويدفعك داخل نطاق الضرب.',
        airRole: 'قابل للاستخدام في الجو للتشبث بالأعداء أو الحواف.',
      },
      {
        id: 'hook_pull',
        toolIdx: 0,
        name: 'خطاف السحب التكتيكي',
        shortName: 'خطاف ساحِب',
        tier: 'adv1',
        cost: 1,
        color: 0x7ad68a,
        desc: 'يسحب الأعداء غير الزعماء نحوك قسرًا ويعرّي دفاعهم بضربة توازن مضاعفة.',
        breakRole: 'يكسر وقفة الرمّاحين والرهبان ويُسقط حذرهم أمام الكاتانا.',
        airRole: 'من الجو يسحبك بسرعة مضاعفة نحو الهدف مع شرارة كسر.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 180, matId: 'silk', matQty: 1 },
      },
      {
        id: 'hook_ember',
        toolIdx: 0,
        name: 'خطاف الصدمة القاذف',
        shortName: 'خطاف صاعق',
        tier: 'adv2',
        cost: 2,
        color: 0xffa64d,
        desc: 'مدى +5 م؛ يُطلق صدمة شرارة لحظية عند الوصول تُذهل السيافين المحيطين.',
        breakRole: 'يفاجئ الساموراي والرمّاحين ويفكك توازنهم فور الوصول.',
        airRole: 'صدمة هوائية تهبط مباشرة بكسر توازن واسع.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 420, matId: 'moon', matQty: 1, reqForm: 'hook_pull' },
      },
    ],
  },
  {
    idx: 1,
    id: 'shuriken',
    name: 'شوريكن الشينوبي',
    matId: 'wood',
    role: 'مقاطعة السرعة، إصابة الأهداف الجوية، وبداية الملاحقة',
    katanaComboName: 'قطعة الملاحقة (Chasing Slice)',
    katanaComboDesc: 'اندفاع طويل المدى بالكاتانا فور الرمي لإغلاق المسافة قبل تعافي العدو.',
    weakFoes: ['dual', 'mb_bamboo', 'rare_bamboo_shrine', 'rare_mist_peak'],
    weakFoesLabel: 'ذوو السيفين والأعداء السريعون والقفزات الجوية',
    forms: [
      {
        id: 'shuriken_base',
        toolIdx: 1,
        name: 'الشوريكن الحديدي',
        shortName: 'شوريكن',
        tier: 'base',
        cost: 1,
        color: 0xc8d2dc,
        desc: 'نصل سريع يوقف قفزات واندفاع الأعداء؛ في المستوى 3+ يرمي 3 نصال بمروحة.',
        breakRole: 'يُربك ذوي السيفين ويُبطل وثباتهم الخاطفة.',
        airRole: 'رمي سريع في الهواء يثبّتك لحظيًا في الجو.',
      },
      {
        id: 'shuriken_gouge',
        toolIdx: 1,
        name: 'شوريكن الدوّام القاطع',
        shortName: 'دوّام',
        tier: 'adv1',
        cost: 2,
        color: 0x90d5ff,
        desc: 'نصل مسنّن دوّار يخترق 65٪ من الصد ويمزّق التوازن بعدة ضربات متلاحقة.',
        breakRole: 'يخترق دفاع السيافين السريعين ويُصيب الأهداف المندفعة بمرتين.',
        airRole: 'إصابة مضاعفة لأي خصم أثناء الهجمات أو في القفز.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 200, matId: 'wood', matQty: 1 },
      },
      {
        id: 'shuriken_phantom',
        toolIdx: 1,
        name: 'شوريكن الشبح المتعقّب',
        shortName: 'شوريكن شبح',
        tier: 'adv2',
        cost: 2,
        color: 0xd08aff,
        desc: 'يُطلق 4–5 شفرات فراشة شبحية تتعقّب الأعداء السريعين وتخترق المراوغة والصد.',
        breakRole: 'ساحق لقتلة السيوف المزدوجة والنخبة الرشيقة دون فشل.',
        airRole: 'مروحة شبحية متعقبة من الجو تصطاد الأهداف المتحركة أسفلك.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 460, matId: 'silk', matQty: 2, reqForm: 'shuriken_gouge' },
      },
    ],
  },
  {
    idx: 2,
    id: 'axe',
    name: 'الفأس المحمّل',
    matId: 'wood',
    role: 'تحطيم الدروع والصدّ الثقيل وسحق التوازن',
    katanaComboName: 'سحقة النصل والفأس (Fang & Blade)',
    katanaComboDesc: 'قاطعة كاتانا ثقيلة متقاطعة تواصل ضغط الفأس وتُضاعف ضرر الصد وكسر التوازن.',
    weakFoes: ['sam', 'cap', 'mb_gate', 'mb_east', 'boss', 'oni', 'mb_north', 'rare_oni_hollow', 'rare_village', 'rare_ruins', 'rare_crypt'],
    weakFoesLabel: 'الساموراي المتحصنون والعملاقة والزعماء المدرّعون',
    forms: [
      {
        id: 'axe_base',
        toolIdx: 2,
        name: 'الفأس الحديدي الثقيل',
        shortName: 'فأس',
        tier: 'base',
        cost: 3,
        color: 0xe09848,
        desc: 'ضربة ثقيلة تخترق 100٪ من الصد وتحطم دفاع السيافين والمدرعين.',
        breakRole: 'يكسر صد الساموراي والعملاقة بضربة واحدة.',
        airRole: 'في الجو يتحول إلى سقوط ساحق بموجة صدمة أرضية.',
      },
      {
        id: 'axe_lapis',
        toolIdx: 2,
        name: 'فأس اللازوريت الكاسر',
        shortName: 'فأس لازوردي',
        tier: 'adv1',
        cost: 3,
        color: 0x4ad8ff,
        desc: 'نصل لازوردي أثقل بموجة صدمة أمامية يُلغي دفاع كل الأعداء بمدى أوسع وتوازن هائل.',
        breakRole: 'يحطم درع العملاقة وقادة الحرس فورًا + ضرر إضافي +45٪.',
        airRole: 'قفزة سقوط مدرّعة تُفجّر موجة كسر واسعة عند الهبوط.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 260, matId: 'wood', matQty: 2 },
      },
      {
        id: 'axe_spark',
        toolIdx: 2,
        name: 'فأس الشرارة المتفجّر',
        shortName: 'فأس شرارة',
        tier: 'adv2',
        cost: 4,
        color: 0xff6228,
        desc: 'يُفجّر موجة نارية دائرية عند الارتطام تُشعل المحيطين وتكسر الصد الجماعي.',
        breakRole: 'يحطم دفاع عدة أعداء دفعة واحدة مع احتراق فوري.',
        airRole: 'سقوط ناري جوي يشعل دائرة كاملة حول نقطة الهبوط.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 540, matId: 'powder', matQty: 2, reqForm: 'axe_lapis' },
      },
    ],
  },
  {
    idx: 3,
    id: 'flame',
    name: 'منفاخ اللهب',
    matId: 'powder',
    role: 'حرق الوحوش والعملاقة وتغليف الكاتانا بالنار',
    katanaComboName: 'النصل الحي المشتعل (Living Force)',
    katanaComboDesc: 'يُشعل نصل الكاتانا بالنار (أو النار اللازوردية) لمدة 8 ثوانٍ لتلقي كل ضربة ضرر حرق وكسر دفاع.',
    weakFoes: ['oni', 'mb_north', 'rare_oni_hollow', 'mnk', 'boss', 'rare_crypt'],
    weakFoesLabel: 'العملاقة والوحوش (والأشباح/الرهبان باللهب اللازوردي)',
    forms: [
      {
        id: 'flame_base',
        toolIdx: 3,
        name: 'منفاخ اللهب الكيميائي',
        shortName: 'لهب',
        tier: 'base',
        cost: 4,
        color: 0xff7a1a,
        desc: 'تيار نار أمامي يُشعل الأعداء ويُضعف العملاقة باستنزاف حراري مستمر.',
        breakRole: 'يخترق مقاومة العملاقة والوحوش ويستنزف صحتهم.',
        airRole: 'نفث نار من الأعلى أثناء القفز لتغطية أوسع أسفلك.',
      },
      {
        id: 'flame_okinaga',
        toolIdx: 3,
        name: 'لهب أوكيناغا المتصل',
        shortName: 'لهب متصل',
        tier: 'adv1',
        cost: 4,
        color: 0xff9a34,
        desc: 'اندفاع ناري أطول وأوسع يُضاعف مدة الاحتراق ويبعث دوامة لهب حولك.',
        breakRole: 'يُرعب العملاقة والوحوش ويكسر إيقاع هجومهم باللهب المستمر.',
        airRole: 'ستار لهب هابط يشعل كل هدف تحت قفزتك.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 250, matId: 'powder', matQty: 2 },
      },
      {
        id: 'flame_azure',
        toolIdx: 3,
        name: 'اللهب اللازوردي المقدس',
        shortName: 'لهب مقدس',
        tier: 'adv2',
        cost: 5,
        color: 0x62e8ff,
        desc: 'نار زرقاء مقدسة تخترق الصد تمامًا وتُسحق الأشباح والرهبان والزعماء وتُغلف السيف بنار زرقاء.',
        breakRole: 'يخترق دفاع الرهبان والزعماء والأرواح الحارسة + ضرر توازن مضاعف.',
        airRole: 'عاصفة نار مقدسة من الجو تفجّر التوازن وتُطهر الساحة.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 600, matId: 'essence', matQty: 1, reqForm: 'flame_okinaga' },
      },
    ],
  },
  {
    idx: 4,
    id: 'cracker',
    name: 'مفرقعات الشينوبي',
    matId: 'powder',
    role: 'إرباك جماعي، إفزاع الوحوش، وقطع الهجمات الخطرية',
    katanaComboName: 'قاطعة الدخان الخاطفة',
    katanaComboDesc: 'طعنة قاطعة سريعة تستغل دخان المفرقعة لكسر التوازن واختراق الصدّ.',
    weakFoes: ['oni', 'mb_north', 'rare_oni_hollow', 'sam', 'dual', 'cap', 'boss'],
    weakFoesLabel: 'العملاقة والوحوش + تفكيك هجمات السيافين والزعماء',
    forms: [
      {
        id: 'cracker_base',
        toolIdx: 4,
        name: 'مفرقعات البارود',
        shortName: 'مفرقعة',
        tier: 'base',
        cost: 2,
        color: 0xffd26a,
        desc: 'دوي ووميض أمامي يفزع الأعداء ويقطع هجماتهم ويمنحك ثغرة.',
        breakRole: 'يقطع الهجمات المندفعة ويُفزع العملاقة فورًا.',
        airRole: 'تفجير جوي يوقف الأعداء أثناء سقوطك بأمان.',
      },
      {
        id: 'cracker_long',
        toolIdx: 4,
        name: 'مفرقعة الشرارة الممتدة',
        shortName: 'شرارة ممتدة',
        tier: 'adv1',
        cost: 2,
        color: 0xffa83c,
        desc: 'مدى انفجار +45٪ وصدمة مزدوجة تُطيل ذهول الوحوش والعملاقة وتكشف الزعماء.',
        breakRole: 'شلل مؤقت أطول للعملاقة وقطع هجمات الساموراي الخطرية.',
        airRole: 'سحابة شرارات واسعة تمنع ملاحقتك في الهواء.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 220, matId: 'powder', matQty: 2 },
      },
      {
        id: 'cracker_purple',
        toolIdx: 4,
        name: 'مفرقعة الدخان الأرجواني',
        shortName: 'دخان أرجواني',
        tier: 'adv2',
        cost: 3,
        color: 0xc268ff,
        desc: 'سحابة دخان أرجوانية تُضعف دفاع العدو (+35٪ ضرر وتوازن متلقّى لمدة 6 ثوانٍ) وتكسر وقفته.',
        breakRole: 'تُضعف دفاع الزعماء وقادة الحرس والسيافين وتضاعف فاعلية كل ضربة.',
        airRole: 'غيمة إضعاف من الجو تفتح الخصوم لهجوم سقوط قاتل.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 500, matId: 'powder', matQty: 2, reqForm: 'cracker_long' },
      },
    ],
  },
  {
    idx: 5,
    id: 'umbrella',
    name: 'المظلة المحمّلة',
    matId: 'silk',
    role: 'حماية شاملة، صدّ الطعنات والسهام والضربات الخطرية، وقوة مُسقطة',
    katanaComboName: 'القوة المُسقطة (Projected Force)',
    katanaComboDesc: 'تُغلق المظلة وتُطلق شحنة الضربات الممتصة في موجة قاطعة أمامية؛ تزداد قوتها مع كل ضربة مصدودة.',
    weakFoes: ['archer_sniper', 'cap', 'mb_gate', 'boss', 'terror_wraith', 'uw_spirit', 'mnk', 'rare_crypt', 'storm_caller'],
    weakFoesLabel: 'القناصة، الطعنات والانقضاضات، وهجمات الرعب والأطياف (بمظلة الليلك)',
    forms: [
      {
        id: 'umbrella_base',
        toolIdx: 5,
        name: 'المظلة الحديدية',
        shortName: 'مظلة',
        tier: 'base',
        cost: 1,
        color: 0x8e9ca8,
        desc: 'افتح المظلة (اضغط أو استمر بالضغط) لصدّ الهجمات، السهام، والطعنات/السحق الخطرية مع حركة بطيئة ودوران.',
        breakRole: 'تمتص الهجمات الثقيلة وتشحن ضربة «القوة المُسقطة» عند الضغط على هجوم.',
        airRole: 'تفتح حماية سريعة أثناء السقوط وتُخفّض ضرر المقذوفات الجوية.',
      },
      {
        id: 'umbrella_magnet',
        toolIdx: 5,
        name: 'المظلة المغناطيسية',
        shortName: 'مظلة مغناطيس',
        tier: 'adv1',
        cost: 1,
        color: 0x5aa8ff,
        desc: 'توسّع نافذة الصد المثالي (+0.12ث)، تخفّض ضرر التوازن بنسبة 55٪ أثناء الفتح، وتقوّي القوة المُسقطة.',
        breakRole: 'تفصل إيقاع السيافين والقناصة وتخزّن حتى 3 شحنات للردّ الموجي.',
        airRole: 'تمنح نافذة صد جوي أوسع ضد السهام والكرات المتعقبة.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 220, matId: 'silk', matQty: 1 },
      },
      {
        id: 'umbrella_lilac',
        toolIdx: 5,
        name: 'مظلة الليلك العنقاء',
        shortName: 'مظلة ليلك',
        tier: 'adv2',
        cost: 2,
        color: 0xc068ff,
        desc: 'مناعة كاملة من تراكم الرعب أثناء الفتح، تمتص الصواعق بضرر مخفف جدًا، وقوة مُسقطة بنفسجية تسحق الأطياف والرهبان.',
        breakRole: 'تُبطل هجمات الأرواح والزعماء وتُحوّلها إلى قاطعة ليلكية خارقة للصد.',
        airRole: 'درع هوائي مضاد للرعب والبرق يحافظ على استقرارك الجوي.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 520, matId: 'essence', matQty: 1, reqForm: 'umbrella_magnet' },
      },
    ],
  },
  {
    idx: 6,
    id: 'raven',
    name: 'غراب الضباب',
    matId: 'silk',
    role: 'تهرب فوري عبر ريش الغراب، اختيار اتجاه الاختفاء، وهجوم مضاد قاطع',
    katanaComboName: 'ضربة ريش الضباب',
    katanaComboDesc: 'قاطعة خاطفة عقب الاختفاء تستغل إرباك الخصم لفتح توازنه (أو هجوم جوي عند الارتفاع).',
    weakFoes: ['boss', 'mb_gate', 'mb_east', 'cap', 'dual', 'iron_dancer', 'colossus_golem', 'storm_caller'],
    weakFoesLabel: 'الهجمات الخطرية، الضربات الساحقة، وموجات الزعماء',
    forms: [
      {
        id: 'raven_base',
        toolIdx: 6,
        name: 'ريشة غراب الضباب',
        shortName: 'غراب ضباب',
        tier: 'base',
        cost: 2,
        color: 0x6f5ea8,
        desc: 'وضعية تحفّز لـ1.15ث؛ عند تلقي هجوم مناسب تختفي بريش أسود نحو اتجاه حركتك (أو للأعلى بدون اتجاه).',
        breakRole: 'تتفادى الهجمات الخطرية (السحق/الكسح/الطعن) وتفتح ضربة مضادة فورية.',
        airRole: 'اختفاء جوي نحو اتجاهك أو صعود مباشر لمتابعة قتال جوي.',
      },
      {
        id: 'raven_aged',
        toolIdx: 6,
        name: 'ريشة الغراب العتيقة',
        shortName: 'غراب عتيق',
        tier: 'adv1',
        cost: 2,
        color: 0x8a72e8,
        desc: 'يمكن تفعيلها حتى أثناء التعثر البسيط، وتتفادى الصواعق (البرق الخطر)، وتطيل نافذة التحفّز لـ1.4ث.',
        breakRole: 'تُنقذك من سلاسل الزعماء الصاعقة ومن فقدان التوازن المفاجئ.',
        airRole: 'انتقال جوي مضاد للبرق يضعك فوق الخصم لردّ فوري.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 260, matId: 'silk', matQty: 2 },
      },
      {
        id: 'raven_great',
        toolIdx: 6,
        name: 'غراب الضباب العظيم',
        shortName: 'غراب عظيم',
        tier: 'adv2',
        cost: 3,
        color: 0xff5a30,
        desc: 'يترك أثرًا ناريًا من ريش الغراب عند الاختفاء يحرق المهاجم والمحيطين ويعزز الهجوم المضاد +35٪.',
        breakRole: 'يُحوّل كل تفادٍ إلى فخ ناري يكسر توازن الأعداء ويُشعلهم.',
        airRole: 'انفجار ريش ناري أسفل نقطة الصعود يربك الخصوم أرضًا.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 560, matId: 'powder', matQty: 2, reqForm: 'raven_aged' },
      },
    ],
  },
  {
    idx: 7,
    id: 'abduction',
    name: 'الاختطاف الإلهي',
    matId: 'wood',
    role: 'عكس اتجاه الأعداء 180° لفتح طعنة ظهر قاضية وطرد السحب والسموم',
    katanaComboName: 'قطعة الرياح العكسية',
    katanaComboDesc: 'طعنة أمامية سريعة تستغل التفاف الخصم وتُسقط توازنه فورًا.',
    weakFoes: ['sam', 'spear', 'dual', 'archer_sniper', 'venom_viper', 'armored_knight', 'mnk'],
    weakFoesLabel: 'الأعداء العاديون والنخبة (تُدير ظهورهم لطعنة خلفية فورية)',
    forms: [
      {
        id: 'abduction_base',
        toolIdx: 7,
        name: 'مروحة الرياح الإلهية',
        shortName: 'اختطاف',
        tier: 'base',
        cost: 3,
        color: 0xf0c954,
        desc: 'موحة ريح ذهبية تُدير ظهور الأعداء العاديين نحو الخلف وتفتح نافذة ضربة قاضية خلفية، كما تبدّد غيوم السم.',
        breakRole: 'تسمح بتنفيذ Backstab Deathblow حتى وسط الاشتباك ضد الأعداء المؤهلين.',
        airRole: 'تهوية دائرية من الجو تدفع المقذوفات وتدير الخصوم عند الهبوط.',
      },
      {
        id: 'abduction_double',
        toolIdx: 7,
        name: 'الاختطاف الإلهي المزدوج',
        shortName: 'اختطاف×2',
        tier: 'adv1',
        cost: 3,
        color: 0xffd97a,
        desc: 'تشحن دوامة ريح ثانية مجانية لمدة 5.5ث بمدى أوسع (6.2م) وتأثير 360° يربك حتى النخبة العنيدة.',
        breakRole: 'دوران مزدوج يعكس اتجاه عدة خصوم ويعكس المقذوفات للوراء.',
        airRole: 'موجتان هوائيتان متتاليتان لتشتيت الجموع أثناء القفز.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 250, matId: 'wood', matQty: 2 },
      },
      {
        id: 'abduction_golden',
        toolIdx: 7,
        name: 'الدوّامة الذهبية',
        shortName: 'دوامة ذهبية',
        tier: 'adv2',
        cost: 4,
        color: 0xffe86e,
        desc: 'تُنتزع عملات Sen ومواد نادرة/رموز أرواح إضافية من كل خصم مؤهل لمرة واحدة عند اختطافه.',
        breakRole: 'أداة كسب موارد وفتح ضربات خلفية في آنٍ واحد مع دوامة مزدوجة.',
        airRole: 'موجة ذهبية واسعة تحصد الغنائم وتبدّد المقذوفات الجوية.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 540, matId: 'moon', matQty: 1, reqForm: 'abduction_double' },
      },
    ],
  },
  {
    idx: 8,
    id: 'whistle',
    name: 'صفارة الإصبع',
    matId: 'wood',
    role: 'استدراج الأعداء بالصوت، تهييج الوحوش ضد بعضها، وشلّ الأطياف',
    katanaComboName: 'وثبة الصدى الصامت',
    katanaComboDesc: 'اندفاع صامت عقب الصفارة لضرب الخصوم الملتفتين نحو مصدر الصوت.',
    weakFoes: ['beast_wolf', 'oni', 'mb_north', 'rare_oni_hollow', 'terror_wraith', 'uw_spirit', 'mnk', 'rare_crypt', 'boss'],
    weakFoesLabel: 'الوحوش والذئاب (تهييج)، والأطياف والزعماء (بصافرة السخط)',
    forms: [
      {
        id: 'whistle_base',
        toolIdx: 8,
        name: 'صفارة الإصبع',
        shortName: 'صفارة',
        tier: 'base',
        cost: 2,
        color: 0xc2d6a8,
        desc: 'نداء صوتي بمدى 18م يجذب الأعداء غير المنتبهين لتفقد موقعك، ويُهيّج الوحوش والذئاب لمهاجمة أقرب عدو آخر.',
        breakRole: 'تفكيك المجموعات واستدراج حارس واحد لاغتياله خفيةً.',
        airRole: 'صفير من الأعلى يجمع الأنظار أسفلك قبل تنفيذ اغتيال جوي.',
      },
      {
        id: 'whistle_mountain',
        toolIdx: 8,
        name: 'صدى الجبل',
        shortName: 'صدى جبل',
        tier: 'adv1',
        cost: 2,
        color: 0x8cdba2,
        desc: 'مدى 28م مع صدى موجّه يسقط عند الهدف المحدد (أو 10م أمامك) لجذب الأعداء بعيدًا عن موقعك وتطويل هياج الوحوش.',
        breakRole: 'يتيح تحريك الأعداء بعيدًا عن الحراسة وكشف ظهورهم بالكامل.',
        airRole: 'إسقاط نقطة صدى دقيقة من الجو لتشتيت الأعداء خلف الجدران.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 220, matId: 'wood', matQty: 1 },
      },
      {
        id: 'whistle_malcontent',
        toolIdx: 8,
        name: 'صافرة السخط (Malcontent)',
        shortName: 'السخط',
        tier: 'adv2',
        cost: 4,
        color: 0xffd24c,
        desc: 'موجة صوتية ملعونة تشلّ الأطياف والرهبان والوحوش والزعماء المؤهلين لثوانٍ مع إضعاف دفاعهم (حتى 3 مرات لكل عدو).',
        breakRole: 'تفتح نافذة ضرب مدمرة ضد الشياطين والأرواح والزعماء حتى 3 استخدامات.',
        airRole: 'صيحة رنين هوائية توقف الأطياف المهاجمة فورًا.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 620, matId: 'essence', matQty: 1, reqForm: 'whistle_mountain' },
      },
    ],
  },
  {
    idx: 9,
    id: 'sabimaru',
    name: 'سابيمارو',
    matId: 'iron',
    role: 'سلسلة ضربات سريعة مزدوجة لبناء السم تدريجيًا وكسر إيقاع السيافين',
    katanaComboName: 'شطب النصل المسموم',
    katanaComboDesc: 'قاطعة خاطفة تنهي سلسلة سابيمارو بدفعة تسمم وتوازن مركّزة.',
    weakFoes: ['sam', 'spear', 'oni', 'beast_wolf', 'storm_caller', 'mb_gate', 'mb_east', 'uw_kelpie'],
    weakFoesLabel: 'المحاربون المدرّعون والوحوش والحساسون للسم (بناء تدريجي)',
    forms: [
      {
        id: 'sabimaru_base',
        toolIdx: 9,
        name: 'سابيمارو',
        shortName: 'سابيمارو',
        tier: 'base',
        cost: 1,
        color: 0x52c4b0,
        desc: 'اضغط الأداة بتتابع لتنفيذ سلسلة حتى 6 ضربات سريعة بنصل مسموم يبني التسمم تدريجيًا وفق مقاومة كل عدو.',
        breakRole: 'يُربك الأعداء ذوي الضعف تجاه السم ويُبطئ هجومهم عند اكتمال الشريط.',
        airRole: 'يسمح بسلسلة هوائية خاطفة من ضربتين لإضافة السم في الجو.',
      },
      {
        id: 'sabimaru_improved',
        toolIdx: 9,
        name: 'سابيمارو المطوّر',
        shortName: 'سابيمارو+',
        tier: 'adv1',
        cost: 1,
        color: 0x6ce8c6,
        desc: 'سرعة ضرب أعلى، بناء سم أقوى (+35٪)، واختراق 50٪ للصد لتراكم السم حتى ضد المدافعين.',
        breakRole: 'يضغط على الساموراي والزعماء الحذرين ويخترق وقفتهم الدفاعية بالسم.',
        airRole: 'إصابات هوائية أسرع وأقوى تخترق دفاع الأهداف المتربصة.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 240, matId: 'iron', matQty: 3 },
      },
      {
        id: 'sabimaru_lapis',
        toolIdx: 9,
        name: 'سابيمارو اللازورد',
        shortName: 'سابي لازوردي',
        tier: 'adv2',
        cost: 2,
        color: 0x4ae0ff,
        desc: 'يُطلق سحابة سم لازوردية عند الضربة الختامية، ويخترق 75٪ من الصد، ويزيد الضرر +30٪ ضد الأطياف والمدرعين.',
        breakRole: 'يفرض تسممًا مستمرًا على الساحة حتى أثناء محاولات الصد.',
        airRole: 'ضربة لازوردية هابطة تُخلف رذاذ سم عند ملامسة الخصم.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 580, matId: 'moon', matQty: 1, reqForm: 'sabimaru_improved' },
      },
    ],
  },
  {
    idx: 10,
    id: 'spear',
    name: 'الرمح المحمّل',
    matId: 'wood',
    role: 'طعن بعيد المدى، سحب الخصوم، وانتزاع الدروع والمعدات الثقيلة',
    katanaComboName: 'اندفاعة الرمح الحاسمة',
    katanaComboDesc: 'هجمة تعقب متطورة تستفيد من سحب الخصم أو كسر درعه لضربة قاطعة.',
    weakFoes: ['armored_knight', 'sam', 'cap', 'mb_gate', 'archer_sniper', 'spear', 'colossus_golem', 'oni'],
    weakFoesLabel: 'المدرعون وحاملو الدروع والبعيدون (السحب يكسر الدرع)',
    forms: [
      {
        id: 'spear_base',
        toolIdx: 10,
        name: 'الرمح المحمّل',
        shortName: 'رمح',
        tier: 'base',
        cost: 1,
        color: 0xc2aa82,
        desc: 'طعنة بمدى طويل (5.8م). اضغط الأداة مجددًا فورًا لتنفيذ «السحب»: ينتزع الدروع ويجذب الخصوم المؤهلين.',
        breakRole: 'سحب الدروع الثقيلة (فارس الحديد/النخبة) يكسر دفاعهم ويفتح ثغرة هائلة.',
        airRole: 'طعنة هوائية بعيدة تصل للأعداء قبل هبوطك.',
      },
      {
        id: 'spear_cleave',
        toolIdx: 10,
        name: 'رمح الشقّ',
        shortName: 'رمح شقّ',
        tier: 'adv1',
        cost: 1,
        color: 0x90d0ff,
        desc: 'يُحوّل ضربة المتابعة إلى شقّ دائري واسع (5.2م) مع سحب قوي يكسر توازن المجموعات المحيطة.',
        breakRole: 'يمزّق الصفوف المتقاربة ويسقط دروع أكثر من خصم بضربة واحدة.',
        airRole: 'دوامة رمح هوائية واسعة النطاق عند الاندفاع.',
        unlockNeed: { toolLv: 2, sp: 1, sen: 230, matId: 'wood', matQty: 2 },
      },
      {
        id: 'spear_leaping',
        toolIdx: 10,
        name: 'رمح اللهب الوثّاب',
        shortName: 'رمح اللهب',
        tier: 'adv2',
        cost: 2,
        color: 0xff6e28,
        desc: 'يندفع للأمام بطعنة نارية ملتهبة ثم سحب/شقّ حارق يُشعل الخصوم ويكسر توازنهم بقوة.',
        breakRole: 'جمع بين مدى الرمح وانتزاع الدرع وحرق الوحوش بضربة واحدة.',
        airRole: 'وثبة رمح نارية في الجو تطارد الهدف وتشعله فورًا.',
        unlockNeed: { toolLv: 3, sp: 2, sen: 560, matId: 'powder', matQty: 2, reqForm: 'spear_cleave' },
      },
    ],
  },
];

export const BASE_TOOL_FORMS: ProstheticFormId[] = PROSTHETIC_TOOLS.map((t) => t.forms[0].id);

const ALL_PROSTHETIC_FORMS: ProstheticFormDef[] = PROSTHETIC_TOOLS.flatMap((t) => t.forms);
export const PROSTHETIC_FORM_MAP: Record<string, ProstheticFormDef> = Object.fromEntries(
  ALL_PROSTHETIC_FORMS.map((f) => [f.id, f])
);

export const PROSTHETIC_SKILLS: [string, string, string, number, string?][] = [
  ['arm1', 'خزان الأرواح', 'يرفع الحد الأقصى لرموز الأرواح المحمولة إلى 20 رمزًا', 1],
  ['arm2', 'توفير الشينوبي', 'يقلل تكلفة استخدام كل أداة بمقدار 1 روح (بحد أدنى 1)', 3, 'arm1'],
  ['arm_air', 'مناورة القفز الاصطناعية', 'استخدام الأدوات في الجو لا يستهلك تحمّلًا ويزيد ضررها الجوي +25٪', 2],
  ['arm_link', 'دمج النصل والذراع', 'يعزّز ضربات دمج الكاتانا بعد الأدوات +25٪ ويطيل النصل المشتعل +3 ثوانٍ', 2],
];

export const PROSTHETIC_FOLLOWUPS: Record<number, MoveKey> = {
  0: { ...K(0.11, 0.16, 0.3, [-0.35, 1.35, -0.1, -1.6, 0.2], [0.2, 1.2, 0.72, 1.4, -0.15], 24, 28, true), lunge: 11 },
  1: { ...K(0.1, 0.16, 0.28, [-0.45, 1.25, -0.15, -1.8, 0.1], [0.25, 1.2, 0.78, 1.5, -0.1], 22, 24, false), lunge: 13 },
  2: { ...K(0.16, 0.18, 0.38, [0.3, 1.85, 0.1, 1.6, 2.0], [-0.35, 0.85, 0.75, -1.7, -0.5], 34, 46, true), lunge: 6 },
  3: { ...K(0.14, 0.18, 0.34, [-0.55, 1.4, 0.05, -2.3, 0.2], [0.35, 1.25, 0.65, 2.0, -0.05], 26, 26, true), lunge: 8 },
  4: { ...K(0.11, 0.15, 0.32, [-0.3, 1.2, -0.25, -0.4, 0.1], [0.1, 1.22, 0.88, 0.2, 0.05], 24, 34, true), lunge: 10 },
  5: { ...K(0.12, 0.16, 0.32, [-0.28, 1.22, 0.1, -0.2, 0.15], [0.12, 1.18, 0.92, 0.15, 0.08], 28, 36, true), lunge: 7 },
  6: { ...K(0.09, 0.15, 0.28, [-0.5, 1.75, 0.0, -1.9, 1.1], [0.28, 0.95, 0.72, 1.55, -0.25], 30, 34, true), lunge: 12 },
  7: { ...K(0.12, 0.16, 0.32, [-0.35, 1.35, -0.15, -1.5, 0.15], [0.2, 1.2, 0.86, 1.2, -0.05], 26, 30, true), lunge: 9 },
  8: { ...K(0.11, 0.15, 0.3, [-0.2, 1.25, -0.25, 0, 0.05], [0.05, 1.2, 0.95, 0, 0.05], 24, 26, false), lunge: 12 },
  9: { ...K(0.09, 0.14, 0.26, [-0.4, 1.3, 0.15, -2.0, 0.2], [0.35, 1.1, 0.65, 1.75, -0.15], 22, 24, false), lunge: 10 },
  10: { ...K(0.13, 0.18, 0.36, [-0.22, 1.35, -0.35, 0, 0.1], [0.05, 1.25, 1.0, 0, 0.05], 32, 42, true), lunge: 13 },
};

export function getActiveToolForm(sv: SaveState, toolIdx: number): ProstheticFormDef {
  const tool = PROSTHETIC_TOOLS[toolIdx] || PROSTHETIC_TOOLS[0];
  const savedId = sv.toolActiveForm?.[toolIdx];
  const match = tool.forms.find((f) => f.id === savedId && (sv.toolForms || []).includes(f.id));
  return match || tool.forms[0];
}

export function toolFormCost(sv: SaveState, form: ProstheticFormDef): number {
  const discount = (sv.sk || []).includes('arm2') ? 1 : 0;
  return Math.max(1, form.cost - discount);
}

export function spentProstheticPoints(sv: SaveState): number {
  return (sv.toolForms || []).reduce((sum, fid) => {
    const def = PROSTHETIC_FORM_MAP[fid];
    return sum + (def?.unlockNeed?.sp || 0);
  }, 0);
}
