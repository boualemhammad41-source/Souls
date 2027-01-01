import { SaveState, QUESTS, NPCS, STORY_ITEMS, CHESTS, PROGRESSION_KEYS } from '../narrative/narrative';
import { spentArtPoints } from './combatArts';
import { spentNinjutsuPoints, NinjutsuId } from './ninjutsu';
import { PROSTHETIC_TOOLS, PROSTHETIC_SKILLS, getActiveToolForm, toolFormCost, spentProstheticPoints } from './prosthetics';
import { K, SPIN, RISE, DASH } from '../combat/combat';
import { FoeMesh } from '../combat/combat';
import { EMBLEM_PACK_PRICE, EMBLEM_PACK_SIZE, emblemDropForEnemy } from './emblems';
import { ALL_MINI_BOSSES } from '../enemies/miniBosses';
import { MAIN_BOSSES } from '../enemies/mainBosses';

export const ITEMS_DATA: readonly [string, number, number, number][] = [
  ['b', 54, 3.4, 366],
  ['b', 318, 7.4, 84],
  ['b', -132, 0, 66],
  ['g', -222, 0, -144],
  ['g', 396, 7.0, -432],
  ['b', -84, 0, 66],
  ['g', 96, 3.6, -792],
  ['b', -258, -6.0, -456],
  ['b', -294, 0, 102],
  ['g', -126, -3.0, -516],
  ['r', 456, 7.0, -534],
  ['r', -564, 0.8, 120],
];

export const RARE_WORLD_RELICS: Record<number, { name: string; desc: string }> = {
  10: { name: 'تعويذة قمة الضباب', desc: 'أثر مخفي نادر: قوة الهجوم +6٪ دائمًا' },
  11: { name: 'بلورة الأعماق النقية', desc: 'أثر مخفي نادر: الحد الأقصى لرموز الأرواح المحمولة +2' },
};

const I = (cat: string, name: string, rar: string, desc: string, price: number, sell: number, once = 0) => ({
  cat,
  name,
  rar,
  desc,
  price,
  sell,
  once,
});

export const BAG: Record<string, { cat: string; name: string; rar: string; desc: string; price: number; sell: number; once?: number }> = {
  rice: I('use', 'كرة أرز', 'عادي', 'تشفي 30 فورًا', 40, 15),
  sake: I('use', 'شراب المحارب', 'نادر', 'ضرر +20٪ لمدة 30 ثانية', 150, 60),
  ward: I('use', 'تعويذة الحجر', 'نادر', 'ضرر العدو -30٪ لمدة 30 ثانية', 150, 60),
  salt: I('use', 'ملح مطهّر', 'عادي', 'يصفّر توازنك المتراكم', 70, 25),
  kunai: I('tool', 'خنجر رمي', 'عادي', 'رمية: ضرر 14', 35, 12),
  bomb: I('tool', 'قنبلة دخان', 'نادر', 'تربك الأعداء أمامك', 120, 45),
  iron: I('mat', 'حديد', 'عادي', 'أساس تطوير كل الأدوات', 60, 25),
  silk: I('mat', 'حرير أحمر', 'نادر', 'لتطوير الخطاف', 130, 50),
  wood: I('mat', 'خشب حديدي', 'نادر', 'للشوريكن والفأس', 110, 40),
  powder: I('mat', 'بارود', 'نادر', 'للّهب والمفرقعة', 110, 40),
  moon: I('mat', 'فولاذ القمر', 'أسطوري', 'للمستوى 3–4 للأدوات وصقل النصل', 1200, 300),
  amber: I('mat', 'كهرمان التنين النقي', 'أسطوري', 'مادة نادرة للمستوى الرابع الأسطوري للأدوات وصقل النصل', 1800, 450),
  essence: I('mat', 'جوهر القمر الفضي', 'نادر جدًا', 'مادة نادرة من المعابد والزعماء للمستوى 4 وصقل النصل', 1400, 350),
  seed: I('key', 'بذرة القرعة', 'أسطوري', 'تُزرع عند معبد: استخدام إضافي', 250, 0, 1),
  bead: I('key', 'تميمة الصحة', 'نادر', 'صحة +20', 300, 0, 1),
  stone: I('key', 'حجر الشحذ', 'نادر', 'ضرر +10٪', 350, 0, 1),
  tear: I('cure', 'دمعة التنين', 'أسطوري', 'تشفي كل المصابين بتعفّن التنين عند تمثال', 500, 0),
  emblem: I('spirit', `تمائم روحية (×${EMBLEM_PACK_SIZE})`, 'عادي', `تضيف ${EMBLEM_PACK_SIZE} رموز أرواح لتشغيل الأدوات والتقنيات`, EMBLEM_PACK_PRICE, 0),
  douse: I('use', 'مسحوق الإخماد', 'عادي', 'يُطفئ الاحتراق فورًا ويمنح مقاومة نار 25 ثانية', 65, 25),
  antidote: I('use', 'ترياق المسحوق', 'عادي', 'يعالج التسمم فورًا ويمنح مقاومة سم 25 ثانية', 60, 22),
  pacify: I('use', 'مُسكّن الرعب', 'نادر', 'يمحو تراكم الرعب ويمنح حماية 25 ثانية ضد القتل الفوري', 110, 45),
  eel_oil: I('use', 'زيت ثعبان البحر', 'نادر', 'يعالج الصعق الكهربائي ويمنح مقاومة برق 25 ثانية', 95, 38),
  venom_pot: I('tool', 'قارورة سم الشينوبي', 'نادر', 'تُطلق سحابة سم تصيب الأعداء بالتسمم وتُضعف هجومهم', 90, 35),
  terror_bell: I('tool', 'جرس الرعب الملعون', 'أسطوري', 'يرن برعب روحي يملأ شريط الخوف لدى الأعداء الأحياء', 140, 55),
};

export const STOCK: Record<string, string[]> = {
  gimpei: ['rice', 'emblem', 'douse', 'antidote', 'kunai', 'iron', 'seed', 'bead', 'stone'],
  yuki: ['rice', 'emblem', 'douse', 'antidote', 'pacify', 'eel_oil', 'sake', 'ward', 'salt', 'silk', 'tear'],
  smith: ['emblem', 'eel_oil', 'pacify', 'venom_pot', 'terror_bell', 'iron', 'wood', 'powder', 'moon', 'essence', 'kunai', 'bomb'],
};

export const MAT = PROSTHETIC_TOOLS.map((t) => t.matId);
export const NAMES = ['خطاف', 'شوريكن', 'فأس', 'لهب', 'مفرقعة', 'مظلة', 'غراب', 'اختطاف', 'صفارة', 'سابيمارو', 'رمح'];

export interface LootDef {
  mem?: string;
  memKind?: 'boss' | 'battle';
  memNote?: string;
  uni?: [string, string];
  artUnlock?: string;
  ninjutsuUnlock?: NinjutsuId;
  toolUnlock?: number;
  sp?: number;
  bead?: number;
  seed?: number;
  keyItem?: string;
  rareMat?: 'amber' | 'essence';
  matQty?: number;
  sen: number;
  iron: number;
  mat: number;
  extra?: [string, number][];
}

export const LOOT: Record<string, LootDef> = {
  boss: {
    mem: 'ذكرى الشوغون كاغي',
    memKind: 'boss',
    memNote: 'صدى آخر مبارزة في فناء القلعة ضد سيد الظلال.',
    uni: ['نصل كاغي الأسود', 'ضرر سيف كوسابيمارو +10٪ دائمًا'],
    artUnlock: 'mortal_draw',
    keyItem: 'seal_tsukishiro',
    sp: 3,
    sen: 1500,
    iron: 5,
    mat: 2,
    rareMat: 'amber',
    matQty: 1,
  },
  oni: {
    mem: 'ذكرى العملاق غورو',
    memKind: 'boss',
    memNote: 'قوة صمود حارس الغابة العتيقة قبل سقوطه.',
    uni: ['قلب الغابة', 'توازنك يرتفع أقل 18٪ أمام الضربات'],
    keyItem: 'seal_mizunari',
    sp: 3,
    sen: 700,
    iron: 3,
    mat: 1,
    rareMat: 'essence',
    matQty: 1,
  },
  cap: {
    mem: 'ذكرى معركة رايدن',
    memKind: 'battle',
    memNote: 'تكتيكات دفاع قائد الحرس الشمالي وصلابته.',
    uni: ['شارة رايدن الحديدية', 'الصد يستهلك توازنًا أقل 12٪'],
    artUnlock: 'ichimonji',
    sp: 3,
    bead: 1,
    seed: 1,
    sen: 300,
    iron: 2,
    mat: 1,
  },
  mnk: {
    mem: 'ذكرى جرس جينكاي',
    memKind: 'battle',
    memNote: 'سكينة الراهب التي تشحذ الجسد والعزيمة.',
    uni: ['سبحة القمر العاجي', 'القرعة تشفي +15 صحة إضافية'],
    artUnlock: 'senpou_kick',
    sp: 3,
    bead: 1,
    seed: 1,
    sen: 300,
    iron: 2,
    mat: 1,
  },
  mb_gate: {
    uni: ['درع البوابة العتيق', 'مقاومة ضرر الهجمات +8٪'],
    sp: 2,
    bead: 1,
    sen: 200,
    iron: 2,
    mat: 0,
    extra: [['rice', 1]],
  },
  mb_bamboo: {
    uni: ['حجاب الخيزران الصامت', 'ضجيج خطواتك أقل 20٪'],
    artUnlock: 'floating_passage',
    ninjutsuUnlock: 'bloodsmoke',
    sp: 2,
    seed: 1,
    keyItem: 'key_bamboo_seal',
    sen: 280,
    iron: 2,
    mat: 0,
    extra: [['silk', 2]],
  },
  mb_east: {
    uni: ['طبل الخشب الحديدي', 'ضرر كسر توازن العدو +12٪'],
    sp: 2,
    seed: 1,
    keyItem: 'key_mibu_breath',
    sen: 250,
    iron: 2,
    mat: 1,
    extra: [['wood', 2]],
  },
  mb_temple: {
    uni: ['بخور البرق المطهّر', 'مقاومة الرعب والبرق +20٪'],
    artUnlock: 'diving_swallow',
    sp: 2,
    bead: 1,
    keyItem: 'key_cliff_gem',
    sen: 300,
    iron: 2,
    mat: 0,
    extra: [['powder', 2]],
  },
  mb_north: {
    mem: 'ذكرى جلّاد السفوح «هاراد»',
    memKind: 'battle',
    memNote: 'حزم جلّاد السفوح الذي حمى أسرار السرداب المتجمد.',
    uni: ['ختم القبو الجليدي', 'ضرر الهجوم المضاد بعد الصد +15٪'],
    sp: 3,
    keyItem: 'key_north_crypt',
    sen: 400,
    iron: 3,
    mat: 1,
    rareMat: 'essence',
    matQty: 1,
  },
  rare_village: {
    uni: ['وشاح القرية الممزق', 'صحة قصوى +10 دائمًا'],
    sp: 2,
    sen: 220,
    iron: 2,
    mat: 1,
    extra: [['silk', 2]],
  },
  rare_ruins: {
    uni: ['بارود الأطلال القديم', 'ضرر أدوات اللهب والمفرقعة +15٪'],
    sp: 2,
    bead: 1,
    sen: 240,
    iron: 3,
    mat: 0,
    rareMat: 'essence',
    matQty: 1,
    extra: [['powder', 3]],
  },
  rare_bamboo_shrine: {
    uni: ['عقد الخيزران الأبدي', 'تعافي توازنك أسرع +15٪'],
    sp: 2,
    seed: 1,
    sen: 350,
    iron: 2,
    mat: 1,
    rareMat: 'amber',
    matQty: 1,
    extra: [['silk', 3]],
  },
  rare_mist_peak: {
    uni: ['ريشة الضباب الفضي', 'ضرر الضربات الجوية +15٪'],
    sp: 2,
    sen: 360,
    iron: 2,
    mat: 1,
    rareMat: 'amber',
    matQty: 1,
    extra: [['wood', 2], ['powder', 2]],
  },
  rare_crypt: {
    mem: 'ذكرى سرداب الشوغون',
    memKind: 'boss',
    memNote: 'سرٌّ قديم دُفن مع سيف الشوغون المفقود.',
    uni: ['خاتم الشوغون المفقود', 'رموز الأرواح المحمولة القصوى +3'],
    sp: 3,
    sen: 500,
    iron: 3,
    mat: 2,
    rareMat: 'amber',
    matQty: 1,
    extra: [['tear', 1]],
  },
  rare_oni_hollow: {
    uni: ['عُرف الغول العتيق', 'ضرر الضربات الحرجة وكسر الوقفة +18٪'],
    sp: 2,
    bead: 1,
    sen: 340,
    iron: 2,
    mat: 1,
    rareMat: 'essence',
    matQty: 1,
    extra: [['wood', 3]],
  },
  rare_grotto: {
    uni: ['لؤلؤة الأعماق الزرقاء', 'استهلاك الأكسجين تحت الماء أقل 30٪'],
    sp: 2,
    bead: 1,
    sen: 420,
    iron: 3,
    mat: 1,
    rareMat: 'amber',
    matQty: 1,
    extra: [['essence', 1], ['ward', 1]],
  },
  armored_knight: {
    uni: ['مسمار الفولاذ الثاقب', 'اختراق دفاع الخصوم المدرعين +12٪'],
    sp: 2,
    sen: 280,
    iron: 4,
    mat: 1,
    extra: [['eel_oil', 1]],
  },
  terror_wraith: {
    uni: ['جرس الأرواح الهادئ', 'مقاومة الرعب +30٪ وتخفيف تراكمه'],
    sp: 2,
    sen: 320,
    iron: 2,
    mat: 1,
    rareMat: 'essence',
    matQty: 1,
    extra: [['pacify', 2], ['terror_bell', 1]],
  },
  storm_caller: {
    uni: ['تميمة الصاعقة النحاسية', 'ضرر ارتداد البرق +20٪ ومقاومة صعق +25٪'],
    sp: 2,
    sen: 330,
    iron: 2,
    mat: 1,
    extra: [['eel_oil', 2], ['powder', 2]],
  },
  colossus_golem: {
    uni: ['نواة الحجر البركاني', 'ضرر الضربات الثقيلة وكسر التوازن +15٪'],
    sp: 3,
    bead: 1,
    sen: 520,
    iron: 5,
    mat: 2,
    rareMat: 'amber',
    matQty: 1,
    extra: [['douse', 2]],
  },
  iron_dancer: {
    uni: ['خلخال النصل المتناغم', 'نافذة الصدّ المثالي أطول (+0.03 ثانية)'],
    sp: 2,
    seed: 1,
    sen: 390,
    iron: 3,
    mat: 1,
    rareMat: 'essence',
    matQty: 1,
    extra: [['silk', 2], ['antidote', 1]],
  },
};

for (const mb of ALL_MINI_BOSSES) {
  LOOT[mb.id] = mb.loot;
}
for (const mb of MAIN_BOSSES) {
  if (!mb.existingEnemy) {
    LOOT[mb.id] = mb.loot;
  }
}

export const TREE: Record<string, [string, string, string, number, string?][]> = {
  الساموراي: [
    ['atk1', 'نصل كوسابيمارو الحاد', 'قوة كوسابيمارو +15٪ (لا تفتح تقنيات الزعماء تلقائياً)', 1],
    ['atk2', 'نصل الأسطورة', 'قوة كوسابيمارو +15٪ إضافية', 3, 'atk1'],
    ['combo4', 'الدوامة', 'ضربة رابعة في سلسلة السيف الخفيفة', 2, 'atk1'],
    ['rise', 'الشق الصاعد', '«ثقيل» بعد ضربتين خفيفتين', 2, 'combo4'],
    ['dash', 'طعنة الاندفاع', '«ثقيل» أثناء الاندفاع', 2],
    ['par1', 'عين الصقر', 'مهلة صد مثالي أطول ويفتح وقفة الضباب في التقنيات', 1],
    ['chain_deflect', 'تناغم النصل', 'يطيل مهلة سلسلة الصد المتتابع ويرفع توازن العدو أسرع', 2, 'par1'],
    ['par2', 'الارتداد الساحق', 'الصد المثالي يرفع توازن العدو أكثر', 2, 'par1'],
    ['riposte_fang', 'ناب الرد القاطع', 'الهجوم المضاد بعد الصد +30٪ ضرر ويستعيد توازنك', 2, 'par2'],
    ['mikiri_eye', 'عيون ميكيري', 'مهلة ميكيري أوسع +35٪ ضرر توازن عند دوس الطعنات', 1],
    ['lightning_master', 'صيّاد الصواعق', 'يرفع ضرر وصعق ارتداد البرق +40٪ مع تقليل الضرر المتلقي', 2, 'par1'],
    ['def1', 'وقفة راسخة', 'توازنك يرتفع أقل عند الصد', 1],
    ['def2', 'جلد الحديد', 'ضرر أقل 15٪', 2, 'def1'],
  ],
  الشينوبي: [
    ['quiet', 'خطوة الظل', 'ضجيج حركتك أقل 40٪', 1],
    ['shinobi_step', 'انقضاض الظل', 'يفتح اندفاع الظل والبوم العكسية ويوسّع مدى الهجوم المضاد بعد الصد', 2, 'quiet'],
    ['veil', 'ستار الليل', 'يكتشفك العدو ببطء أكبر', 2, 'quiet'],
    ['air_master', 'مخلب السماء', 'يزيد ضرر ضربات الكاتانا والفنون والأدوات والركلات الجوية +25٪', 1],
    ['mid_air_deflect', 'الصدّ الجوي', 'يفتح الصدّ والصدّ المثالي للأسلحة والمقذوفات أثناء القفز في الجو', 1, 'air_master'],
    ['anti_air_deathblow', 'الضربة القاضية الجوية', 'يتيح تنفيذ ضربة قاضية جوية فورية ضد الأعداء المؤهلين في الهواء', 2, 'air_master'],
    ['martial_root', 'فنون سينبو القتالية', 'يقوّي ركلة كسر المسح الأرضي والفنون اليدوية +35٪', 2],
    ['heal1', 'قرعة مباركة', 'كل جرعة تشفي 80', 1],
    ['heal2', 'رشفة خاطفة', 'شرب أسرع', 2, 'heal1'],
    ['heal3', 'حصاد الروح', 'الضربة القاضية تعيد 25 صحة', 2],
  ],
};

const ALL_SKILLS = [...Object.values(TREE).flat(), ...PROSTHETIC_SKILLS];
export { K, SPIN, RISE, DASH };

export function createEconomyHelpers(sv: SaveState) {
  const has = (id: string) => (sv.sk || []).includes(id);
  const qty = (id: string) => (id === 'iron' ? sv.iron : id === 'moon' ? sv.mat : sv.inv[id] || 0);
  const gain = (id: string, n: number) => {
    if (id === 'iron') sv.iron = Math.max(0, sv.iron + n);
    else if (id === 'moon') sv.mat = Math.max(0, sv.mat + n);
    else sv.inv = { ...sv.inv, [id]: Math.max(0, qty(id) + n) };
  };

  const countChestItems = (itemId: string) =>
    sv.chests.reduce((sum, cid) => {
      const ch = CHESTS.find((c) => c.id === cid);
      if (!ch) return sum;
      return sum + ch.loot.filter((l) => l.id === itemId).reduce((s, l) => s + l.qty, 0);
    }, 0);

  const beads = () =>
    sv.got.filter((i) => ITEMS_DATA[i]?.[0] === 'b').length +
    sv.claimed.filter((t) => LOOT[t]?.bead).reduce((s, t) => s + (LOOT[t]?.bead || 0), 0) +
    countChestItems('bead') -
    4 * sv.neck;

  const seeds = () =>
    sv.got.filter((i) => ITEMS_DATA[i]?.[0] === 'g').length +
    (sv.buy.seed ? 1 : 0) +
    sv.claimed.filter((t) => LOOT[t]?.seed).reduce((s, t) => s + (LOOT[t]?.seed || 0), 0) +
    countChestItems('seed') -
    sv.gl;

  const power0 = () =>
    1 +
    0.1 * sv.atk +
    0.08 * (sv.honing || 0) +
    (sv.uni.includes('boss') ? 0.1 : 0) +
    (sv.got.includes(10) ? 0.06 : 0) +
    (sv.buy.stone ? 0.1 : 0) +
    (has('atk1') ? 0.15 : 0) +
    (has('atk2') ? 0.15 : 0) +
    (sv.shadowLord ? 0.12 : 0) +
    (sv.bellDark ? 0.08 : 0);

  const maxSp = () =>
    (has('arm1') ? 20 : 15) +
    (sv.bellDark ? 5 : 0) +
    (sv.shadowLord ? 5 : 0) +
    (sv.uni.includes('rare_crypt') ? 3 : 0) +
    (sv.got.includes(11) ? 2 : 0);
  const cost = (i: number) => toolFormCost(sv, getActiveToolForm(sv, i));

  const points = () => {
    const earned =
      Math.floor(sv.xp / 150) +
      sv.claimed.reduce((n, t) => n + (LOOT[t]?.sp ?? (LOOT[t]?.bead ? 1 : 3)), 0) +
      Math.floor(sv.seen.length / 2) +
      sv.got.length +
      sv.regionDone.length +
      Object.values(sv.q).filter((v) => v === 2).length;
    return Math.max(
      0,
      earned -
        ALL_SKILLS.filter((x) => has(x[0]) && !sv.free.includes(x[0])).reduce((n, x) => n + x[3], 0) -
        spentArtPoints(sv) -
        spentNinjutsuPoints(sv) -
        spentProstheticPoints(sv)
    );
  };

  const needText = (i: number) => {
    const l = sv.lv[i];
    if (l >= 4) return 'مكتمل (أسطوري)';
    const base = `حديد ${l * 2}، ${BAG[MAT[i]].name} ${l}، ${l * 100} Sen`;
    if (l === 2) return `${base}، فولاذ القمر 1`;
    if (l === 3) return `${base}، فولاذ القمر 1، كهرمان 1، جوهر القمر 1`;
    return base;
  };

  const canUp = (i: number) => {
    const l = sv.lv[i];
    return (
      l < 4 &&
      sv.iron >= l * 2 &&
      sv.coin >= l * 100 &&
      qty(MAT[i]) >= l &&
      (l < 2 || sv.mat > 0) &&
      (l < 3 || (qty('amber') > 0 && qty('essence') > 0))
    );
  };

  const payUp = (i: number) => {
    const l = sv.lv[i];
    sv.iron -= l * 2;
    sv.coin -= l * 100;
    gain(MAT[i], -l);
    if (l >= 2) sv.mat--;
    if (l >= 3) {
      gain('amber', -1);
      gain('essence', -1);
    }
    sv.lv[i]++;
  };

  const keyItemsList = () => {
    const k: [string, string][] = [];
    for (const keyId of sv.keys) {
      const def = PROGRESSION_KEYS[keyId];
      if (def) k.push([`مفتاح طريق: ${def.name}`, def.desc]);
    }
    if (qty('tear')) k.push(['دمعة التنين ×' + qty('tear'), 'تشفي تعفّن التنين عند تمثال النحّات']);
    if (sv.found) k.push(['وشاح أخت هانا', 'وُجد في حي كاغاريبي']);
    if (sv.door) k.push(['مزلاج البوابة', 'دليل أنك فتحت طريق العودة']);
    for (const stId of sv.storyItems) {
      const it = STORY_ITEMS.find((s) => s.id === stId);
      if (it) k.push([it.title, it.summary]);
    }
    for (const t of sv.claimed) {
      const r = LOOT[t];
      if (r?.uni) k.push(r.uni);
    }
    for (const [idxStr, meta] of Object.entries(RARE_WORLD_RELICS)) {
      if (sv.got.includes(Number(idxStr))) k.push([meta.name, meta.desc]);
    }
    if (beads() > 0) k.push(['خرز الصلاة ×' + beads(), 'أربع خرزات تصنع العقد']);
    if (seeds() > 0) k.push(['بذور القرعة ×' + seeds(), 'ازرعها عند معبد']);
    for (const t of sv.mem) {
      const r = LOOT[t];
      if (r?.mem) k.push([r.mem, `${r.memKind === 'battle' ? 'ذكرى معركة' : 'ذكرى زعيم'} · استهلكها عند معبد لزيادة الهجوم`]);
    }
    return k;
  };

  // Deterministic enemy material & Spirit Emblem drops (no pure randomness)
  const dropsFor = (
    u: FoeMesh['u'],
    say: (t: string, d?: number) => void,
    persist: () => void,
    onEmblems?: (n: number) => void,
    isFirst?: boolean
  ) => {
    const count = sv.kills[u.type] || 1;
    const parts: string[] = [];
    const emb = emblemDropForEnemy(u.type, {
      isBoss: !!u.y.boss,
      isEliteOrRare: !!(u.y.elite || u.y.rare),
      isFirst,
      killCount: count,
    });
    if (emb > 0 && onEmblems) {
      onEmblems(emb);
      parts.push(`+${emb} أرواح`);
    }
    if (u.type === 'sam') {
      const id = count % 3 === 0 ? 'douse' : count % 2 === 1 ? 'powder' : 'rice';
      gain(id, 1);
      parts.push(`+1 ${BAG[id].name}`);
    } else if (u.type === 'spear') {
      const id = count % 3 === 0 ? 'eel_oil' : 'wood';
      gain(id, 1);
      parts.push(`+1 ${BAG[id].name}`);
    } else if (u.type === 'dual') {
      const id = count % 3 === 0 ? 'antidote' : count % 2 === 0 ? 'venom_pot' : 'silk';
      gain(id, 1);
      parts.push(`+1 ${BAG[id].name}`);
    } else if (u.type === 'uw_kelpie') {
      gain('antidote', 1);
      parts.push(`+1 ${BAG.antidote.name}`);
    } else if (u.type === 'uw_spirit') {
      gain('pacify', 1);
      parts.push(`+1 ${BAG.pacify.name}`);
    } else if (u.type === 'archer_sniper') {
      const id = count % 2 === 0 ? 'kunai' : 'wood';
      gain(id, 1);
      parts.push(`+1 ${BAG[id].name}`);
    } else if (u.type === 'beast_wolf') {
      const id = count % 2 === 0 ? 'douse' : 'silk';
      gain(id, 1);
      parts.push(`+1 ${BAG[id].name}`);
    } else if (u.type === 'venom_viper') {
      const id = count % 2 === 1 ? 'venom_pot' : 'antidote';
      gain(id, 1);
      parts.push(`+1 ${BAG[id].name}`);
    } else if (u.type === 'armored_knight') {
      const id = count % 2 === 0 ? 'iron' : 'salt';
      gain(id, 1);
      parts.push(`+1 ${BAG[id].name}`);
    } else if (u.type === 'terror_wraith') {
      gain('pacify', 1);
      parts.push(`+1 ${BAG.pacify.name}`);
    } else if (u.type === 'storm_caller') {
      gain('eel_oil', 1);
      parts.push(`+1 ${BAG.eel_oil.name}`);
    } else if (u.type === 'colossus_golem') {
      const id = count % 2 === 0 ? 'iron' : 'powder';
      gain(id, 1);
      parts.push(`+1 ${BAG[id].name}`);
    } else if (u.type === 'iron_dancer') {
      const id = count % 2 === 0 ? 'silk' : 'kunai';
      gain(id, 1);
      parts.push(`+1 ${BAG[id].name}`);
    }
    if (parts.length) say(parts.join(' · '), 1.7);
    persist();
  };

  const aidChance = () => Math.max(0.05, 0.3 - 0.07 * sv.sick.length);

  return {
    has,
    qty,
    gain,
    beads,
    seeds,
    power0,
    maxSp,
    cost,
    points,
    needText,
    canUp,
    payUp,
    keyItemsList,
    dropsFor,
    aidChance,
    QUESTS_REF: QUESTS,
    NPCS_REF: NPCS,
  };
}
