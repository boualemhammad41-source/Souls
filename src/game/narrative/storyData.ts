import { countRegionalSeals } from '../enemies/mainBosses';

export type EndingId = 'seal_light' | 'shadow_lord' | 'dragon_severance';

export interface EndingInfo {
  id: EndingId;
  stamp: string;
  labelShort: string;
  cssClass: 'light-end' | 'shadow-end' | 'true-end';
  title: string;
  subtitle: string;
  summary: string;
  rewardLine: string;
  epilogue: string[];
  loreId: string;
}

export const ENDINGS: Record<EndingId, EndingInfo> = {
  seal_light: {
    id: 'seal_light',
    stamp: '暁',
    labelShort: 'نهاية النور',
    cssClass: 'light-end',
    title: 'فجر كاغيتسورو: ختم النور',
    subtitle: 'انقشع الضباب وعادت السكينة إلى المعابد والأقاليم',
    summary:
      'بمساعدة الراهب إنشين، أعدتَ ختم النور إلى قلبه الأوّل عند بوابة أوكيبا. تبدّدت سحب الكسوف عن أقاليم كاغيتسورو، وهدأت أجراس كاسومي فوق السهول، رغم أن جذور التنين الأسود ما زالت تنام في الأعماق.',
    rewardLine: '+300 Sen · +6 حديد · +300 خبرة · استعادة الصحة الكاملة',
    epilogue: [
      'عادت القوافل تعبر جسر أوكيبا بعد خمس سنوات من العزلة.',
      'رفع تاكيدا راية الحرس القديمة فوق أسوار تيتسوموري دون قسوة رايدن.',
      'ظل الراهب إنشين يراقب الأفق، يعلم أن الختم سيبقى صامدًا... إلى حين.',
    ],
    loreId: 'lore_ending_light',
  },
  shadow_lord: {
    id: 'shadow_lord',
    stamp: '影',
    labelShort: 'نهاية الظلام',
    cssClass: 'shadow-end',
    title: 'طريق الظلال: وريث النصل',
    subtitle: 'امتصصت إرث الشوغون وحكمت كاغيتسورو بالصمت',
    summary:
      'رفضتَ تبديد القوة المختومة في تاج كاغي، فحملتَ نصل الظلام على عاتقك. انحنت أقاليم كاغيتسورو العشرة أمام صمتك الثقيل، وبقي القمر شاحبًا فوق أسوار إمارة تسوكيشيرو.',
    rewardLine: '+450 Sen · +1 فولاذ قمر · +10 رموز أرواح · +350 خبرة',
    epilogue: [
      'خمدت الثورات في أزقة كاغاريبي وهدأت الثكنات في تيتسوموري رهبةً من ظلك.',
      'أغلقت الراهبة أيامي أبواب كاسومي حزنًا على ضياع الفجر.',
      'صارت الحكايات تهمس باسم الشينوبي الذي ورث عرش الشوغون.',
    ],
    loreId: 'lore_ending_shadow',
  },
  dragon_severance: {
    id: 'dragon_severance',
    stamp: '真',
    labelShort: 'النهاية الحقيقية',
    cssClass: 'true-end',
    title: 'قطع لعنة التنين: الفجر الأبدي',
    subtitle: 'طهّرتَ الميثاق الملكي وأعتقتَ مملكة كاغيتسورو إلى الأبد',
    summary:
      'بفضل أختام الأقاليم الخمسة وألواح الحقيقة الثلاثة وبركة جرس كاسومي المطهّر، لم تكتفِ بإعادة ختم النور؛ بل قطعتَ ميثاق دم التنين الأسود من جذوره. سقطت اللعنة عن الأحياء والموتى، وأشرقت شمس حرة فوق تسوكيشيرو.',
    rewardLine: '+600 Sen · +2 فولاذ قمر · +1 كهرمان التنين · +500 خبرة · +12 رموز أرواح',
    epilogue: [
      'استعاد ساحل ناميكاغي صفاء مدّه، وانكشف عن أعماق كوكوين ثقل الدم القديم.',
      'خلّد الناسك هاروكي والحدّاد تسونه ذراع الشينوبي التي كسرت الكسوف لا لتحتفظ بالسلطة.',
      'توقّفت دورة التعفّن إلى الأبد، ودقّ جرس كاسومي فجرًا لم تعرفه المملكة منذ قرن.',
    ],
    loreId: 'lore_true_ending',
  },
};

export interface CutsceneSlide {
  chapter: string;
  title: string;
  body: string;
}

export interface CutsceneDef {
  id: string;
  tone: 'light' | 'crimson' | 'gold';
  slides: CutsceneSlide[];
}

export const CUTSCENES: Record<string, CutsceneDef> = {
  cut_seal_gate: {
    id: 'cut_seal_gate',
    tone: 'crimson',
    slides: [
      {
        chapter: 'لحظة فاصلة · إمارة تسوكيشيرو',
        title: 'انكسار ختم التنين القرمزي',
        body: 'تجاوبت أختام زعماء الأقاليم في يديك وتصدّع الحاجز الإمبراطوري الذي عزل القصر خمس سنوات كاملة.',
      },
      {
        chapter: 'فناء القصر',
        title: 'خطوة نحو قلب الكسوف',
        body: 'في العمق الشمالي ينتظر الشوغون كاغي، ممسكًا بخيوط الميثاق الأسود الذي كبّل مملكة كاغيتسورو.',
      },
    ],
  },
  cut_kage_fall: {
    id: 'cut_kage_fall',
    tone: 'light',
    slides: [
      {
        chapter: 'سقوط العرش · تسوكيشيرو',
        title: 'انتهى عهد الشوغون كاغي',
        body: 'مع الضربة الأخيرة، تهشّم تاج كاغي الملعون وتنفّس القصر الإمبراطوري هواءً باردًا بعد سنوات من الرماد.',
      },
      {
        chapter: 'المفترق الأخير',
        title: 'عُد إلى الراهب إنشين',
        body: 'سقوط الشوغون وحده لا يمحو الجرح القديم. عُد إلى قرية أوكيبا لتحسم مصير الختم واللعنة.',
      },
    ],
  },
  cut_royal_covenant: {
    id: 'cut_royal_covenant',
    tone: 'gold',
    slides: [
      {
        chapter: 'سرٌ من أعماق كوكوين',
        title: 'ميثاق الأباطرة الأول',
        body: 'تكشف النقوش أن كاغي لم يبتكر طقس التنين، بل حرّف عهدًا قديمًا لحفظ توازن الأقاليم العشرة إلى سجنٍ أبدي.',
      },
      {
        chapter: 'خيط الحقيقة',
        title: 'طريقٌ ثالث وراء الختم',
        body: 'إن اجتمع لوح كوكوين مع نقش ناميكاغي ومخطط يوكيتسومي وطُهّر جرس كاسومي، أمكن قطع اللعنة من جذورها.',
      },
    ],
  },
  cut_true_dawn_ready: {
    id: 'cut_true_dawn_ready',
    tone: 'gold',
    slides: [
      {
        chapter: 'اكتمال الحقيقة',
        title: 'الطريق السري بات مفتوحًا',
        body: 'اجتمعت لديك أختام الأقاليم وألواح الميثاق الثلاثة وبركة جرس كاسومي المطهّر.',
      },
      {
        chapter: 'اختيار الفجر الأبدي',
        title: 'بشارة الراهب إنشين',
        body: 'عند عودتك إلى الراهب إنشين بعد هزيمة الشوغون، سيظهر خيارٌ ثالث يقطع لعنة التنين الأسود إلى الأبد.',
      },
    ],
  },
};

export interface SecretEndingProgress {
  unlocked: boolean;
  bossDone: boolean;
  seals: number;
  sealsReq: number;
  bellPurified: boolean;
  tabletsFound: string[];
  tabletsReq: { id: string; label: string; region: string; done: boolean }[];
  missingLabels: string[];
}

export const SECRET_ENDING_SEALS_REQ = 5;

export const SECRET_ENDING_TABLETS = [
  { id: 'kage_altar_tablet', label: 'لوح ميثاق كوكوين الملكي', region: 'أعماق كوكوين' },
  { id: 'sunken_edict', label: 'نقش القرابين البحرية', region: 'ساحل ناميكاغي' },
  { id: 'tsune_blueprint', label: 'مخطط القمة المتجمدة', region: 'قمم يوكيتسومي' },
] as const;

export function checkSecretEndingProgress(sv: {
  boss: boolean;
  keys?: string[];
  bellPurify?: boolean;
  storyItems?: string[];
}): SecretEndingProgress {
  const keys = sv.keys || [];
  const items = sv.storyItems || [];
  const seals = countRegionalSeals(keys);
  const bellPurified = Boolean(sv.bellPurify);
  const tabletsReq = SECRET_ENDING_TABLETS.map((t) => ({
    ...t,
    done: items.includes(t.id),
  }));
  const tabletsFound = tabletsReq.filter((t) => t.done).map((t) => t.id);
  const bossDone = Boolean(sv.boss);

  const missingLabels: string[] = [];
  if (seals < SECRET_ENDING_SEALS_REQ) {
    missingLabels.push(`أختام زعماء الأقاليم (${seals}/${SECRET_ENDING_SEALS_REQ})`);
  }
  if (!bellPurified) {
    missingLabels.push('تطهير جرس معبد كاسومي مع الراهبة أيامي');
  }
  for (const t of tabletsReq) {
    if (!t.done) missingLabels.push(`${t.label} (${t.region})`);
  }

  return {
    unlocked: bossDone && missingLabels.length === 0,
    bossDone,
    seals,
    sealsReq: SECRET_ENDING_SEALS_REQ,
    bellPurified,
    tabletsFound,
    tabletsReq,
    missingLabels,
  };
}

export const KINGDOM_FACTIONS = [
  {
    name: 'حامية الشوغون (إمارة تسوكيشيرو)',
    role: 'قادة العزلة وحرس الأختام القرمزية',
    summary: 'بأمر الشوغون كاغي، أغلقوا الممرات بين الأقاليم وعيّنوا قادة في كل منطقة لحماية ميثاق التنين الأسود.',
  },
  {
    name: 'حرّاس معبد كاسومي',
    role: 'حفظة التوازن وتنقية الأرواح',
    summary: 'طائفة قديمة كانت تطهّر مياه المملكة بجرس الفضة حتى أُفسد الراهب جينكاي وبقيت أيامي وحدها شاهدةً على السقوط.',
  },
  {
    name: 'المنشقّون والحرفيون (تاكيدا، ساداو، تسونه)',
    role: 'صنّاع النجاة وكاشفو المؤامرة',
    summary: 'جنود رافضون لحرق كاغاريبي وحدّادون صاغوا الذراع الاصطناعية لإعطاء أهل أوكيبا فرصة كسر الكسوف.',
  },
] as const;

export const REGION_LORE_ROLES: Record<string, string> = {
  aokiba_hamlet: 'ملاذ البداية ومركز العودة إلى الراهب إنشين وهانا وجيمبي؛ منها يبدأ مسار كسر العزلة.',
  mizunari_wilds: 'قلب طرق الوسط المتقاطعة وموطن العملاق غورو، حيث يظهر أثر تعفّن التنين على الطبيعة.',
  tetsumori_citadel: 'الثكنة العسكرية التي انشقت ليلة الحصار، ومقر الحدّاد تسونه والجندي المنشق تاكيدا.',
  kasumi_shrine: 'المركز الروحي للمملكة؛ تطهير جرسه مع أيامي شرطٌ أساسي لقطع لعنة التنين الأسود.',
  namikage_shore: 'بوابة البحار والمهربين ومخزن نقش القرابين البحرية الذي يكشف أصل الميثاق الساحلي.',
  takehara_basin: 'موطن مدرسة السيفين والصياد كينجي؛ يحفظ الممر الغربي بين القرية والساحل.',
  kagaribi_district: 'الحي المحترق بأمر رايدن، ومسرَح مأساة ميكو ووثائق مؤامرة الحرس الأحمر.',
  yukitsume_peaks: 'الملاذ الجليدي للناسك هاروكي، حيث يختبئ مخطط الذراع الاصطناعية والممر السري لتسوكيشيرو.',
  kokuen_depths: 'السراديب الملكية تحت العاصمة؛ تحفظ لوح ميثاق كوكوين الملكي وحقيقة تحريف العهد القديم.',
  tsukishiro_dominion: 'الإمارة الإمبراطورية ومقر حاجز التنين القرمزي وعرش الشوغون كاغي، خاتمة رحلة الأقاليم العشرة.',
};
