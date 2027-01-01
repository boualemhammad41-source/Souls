import { MAIN_BOSSES } from '../enemies/mainBosses';

export interface IdolDef {
  index: number;
  id: string;
  name: string;
  regionId: string;
  x: number;
  y: number;
  z: number;
  secret?: boolean;
  desc: string;
}

export const IDOL_DEFS: IdolDef[] = [
  {
    index: 0,
    id: 'idol_aokiba_gate',
    name: 'تمثال بوابة أوكيبا',
    regionId: 'aokiba_hamlet',
    x: 15,
    y: 0,
    z: 444,
    desc: 'أول تماثيل النحّات عند مدخل قرية أوكيبا الجنوبي؛ يربط الطريق الريفي وحقول الأرز ببداية الرحلة.',
  },
  {
    index: 1,
    id: 'idol_aokiba_bridge',
    name: 'تمثال ساحة أوكيبا',
    regionId: 'aokiba_hamlet',
    x: -30,
    y: 0,
    z: 324,
    desc: 'يجاور الجسر الحجري الشمالي لقرية أوكيبا قبل الدخول إلى غابة السرو.',
  },
  {
    index: 2,
    id: 'idol_mizunari_cross',
    name: 'تمثال مفترق ميزوناري',
    regionId: 'mizunari_wilds',
    x: 18,
    y: 0,
    z: 174,
    desc: 'معبد صغير وسط أشجار السرو العملاقة يربط طرق الغابة بوادي الخيزران وحصن تيتسوموري.',
  },
  {
    index: 3,
    id: 'idol_tetsumori_gate',
    name: 'تمثال بوّابة تيتسوموري',
    regionId: 'tetsumori_citadel',
    x: 222,
    y: 0,
    z: 174,
    desc: 'يربض أمام السور الغربي لحصن تيتسوموري العسكري بعد عبور الخندق.',
  },
  {
    index: 4,
    id: 'idol_tetsumori_upper',
    name: 'تمثال متراس تيتسوموري',
    regionId: 'tetsumori_citadel',
    x: 366,
    y: 3.2,
    z: 66,
    desc: 'على الشرفة الحجرية المرتفعة للحصن؛ يشرف على ساحة الاستعراض وممر الجبل المغلق.',
  },
  {
    index: 5,
    id: 'idol_kasumi_steps',
    name: 'تمثال درج معبد كاسومي',
    regionId: 'kasumi_shrine',
    x: 144,
    y: 0,
    z: -24,
    desc: 'عند سفح السلالم الحجرية وبوابات التوريي الصاعدة نحو شلالات معبد كاسومي.',
  },
  {
    index: 6,
    id: 'idol_kasumi_terrace',
    name: 'تمثال شرفة كاسومي العليا',
    regionId: 'kasumi_shrine',
    x: 276,
    y: 3.0,
    z: -168,
    desc: 'يطل على حديقة المعبد والباغودا وجسور الحبال المؤدية إلى قمم يوكيتسومي.',
  },
  {
    index: 7,
    id: 'idol_namikage_pier',
    name: 'تمثال مرفأ ناميكاغي',
    regionId: 'namikage_shore',
    x: -444,
    y: 0,
    z: 354,
    desc: 'معبد الصيادين عند رصيف الميناء؛ يطل على السفن الراسية والكهف الساحلي.',
  },
  {
    index: 8,
    id: 'idol_takehara_grove',
    name: 'تمثال وادي تاكيهارا',
    regionId: 'takehara_basin',
    x: -258,
    y: 0,
    z: 246,
    desc: 'يتوسط سيقان الخيزران المائلة قرب النهر القديم والممر السري نحو أوكيبا.',
  },
  {
    index: 9,
    id: 'idol_kagaribi_ward',
    name: 'تمثال أطلال كاغاريبي',
    regionId: 'kagaribi_district',
    x: -114,
    y: 0,
    z: -72,
    desc: 'نقطة استراحة وسط الأحياء المحترقة بين المجاري الحجرية والطريق الهابط للمقابر.',
  },
  {
    index: 10,
    id: 'idol_yukitsume_ridge',
    name: 'تمثال قرية يوكيتسومي',
    regionId: 'yukitsume_peaks',
    x: 348,
    y: 7.0,
    z: -408,
    desc: 'تمثال مغطى بالصقيع قرب القرية الجبلية المعزولة وجسور الهوة الثلجية.',
  },
  {
    index: 11,
    id: 'idol_kokuen_catacomb',
    name: 'تمثال سراديب كوكوين',
    regionId: 'kokuen_depths',
    x: -114,
    y: -3.0,
    z: -360,
    desc: 'شعلة زرقاء باردة داخل القاعة الأولى للمقابر الملكية تحت الأرض.',
  },
  {
    index: 12,
    id: 'idol_tsukishiro_plaza',
    name: 'تمثال ساحة تسوكيشيرو',
    regionId: 'tsukishiro_dominion',
    x: -72,
    y: 0,
    z: -666,
    desc: 'يتوسط الجادة الكبرى في العاصمة الإمبراطورية أمام أسواق النبلاء والحدائق.',
  },
  {
    index: 13,
    id: 'idol_tsukishiro_palace',
    name: 'تمثال بوابة القصر الإمبراطوري',
    regionId: 'tsukishiro_dominion',
    x: 30,
    y: 3.6,
    z: -749,
    desc: 'أمام البوابة الداخلية للقلعة الإمبراطورية في أعالي تسوكيشيرو.',
  },
];

export interface GrappleDef {
  id: string;
  label: string;
  regionId: string;
  x: number;
  y: number;
  z: number;
}

export const GRAPPLE_POINTS: GrappleDef[] = [
  // 01 Aokiba Hamlet
  { id: 'grap_aokiba_torii', label: 'قمة بوابة أوكيبا', regionId: 'aokiba_hamlet', x: 0, y: 6.2, z: 456 },
  { id: 'grap_aokiba_roof_w', label: 'سطح منزل القرية الغربي', regionId: 'aokiba_hamlet', x: -48, y: 3.4, z: 400 },
  { id: 'grap_aokiba_roof_e', label: 'سطح مطحنة الشرق', regionId: 'aokiba_hamlet', x: 54, y: 3.4, z: 366 },
  { id: 'grap_aokiba_tower', label: 'برج حراسة أوكيبا', regionId: 'aokiba_hamlet', x: 74, y: 5.8, z: 320 },
  // 02 Mizunari Wilds
  { id: 'grap_mizunari_branch_w', label: 'غصن السرو الغربي العالي', regionId: 'mizunari_wilds', x: -72, y: 4.8, z: 186 },
  { id: 'grap_mizunari_gorge', label: 'جرف الوادي الأوسط', regionId: 'mizunari_wilds', x: 49.5, y: 4.5, z: 126 },
  { id: 'grap_mizunari_canopy', label: 'مظلة السرو الشمالية', regionId: 'mizunari_wilds', x: -24, y: 5.2, z: 72 },
  { id: 'grap_mizunari_cavern', label: 'مدخل كهف السرو الخفي', regionId: 'mizunari_wilds', x: -128, y: 5.8, z: 66 },
  // 03 Tetsumori Citadel
  { id: 'grap_tetsumori_gatehouse', label: 'سقف بوابة تيتسوموري', regionId: 'tetsumori_citadel', x: 222, y: 6.2, z: 174 },
  { id: 'grap_tetsumori_watch_n', label: 'برج المراقبة الشمالي', regionId: 'tetsumori_citadel', x: 318, y: 7.4, z: 84 },
  { id: 'grap_tetsumori_barracks', label: 'سطح ثكنة الحصن', regionId: 'tetsumori_citadel', x: 414, y: 6.55, z: 204 },
  { id: 'grap_tetsumori_keep', label: 'متراس برج القلعة الشرقية', regionId: 'tetsumori_citadel', x: 468, y: 8.2, z: 108 },
  // 04 Kasumi Shrine
  { id: 'grap_kasumi_pagoda_1', label: 'شرفة باغودا كاسومي الأولى', regionId: 'kasumi_shrine', x: 306.3, y: 6.8, z: -114 },
  { id: 'grap_kasumi_pagoda_2', label: 'شرفة باغودا كاسومي العليا', regionId: 'kasumi_shrine', x: 308.1, y: 10.2, z: -114 },
  { id: 'grap_kasumi_falls', label: 'حافة الشلال المقدس', regionId: 'kasumi_shrine', x: 396, y: 5.8, z: -204 },
  { id: 'grap_kasumi_north', label: 'صخرة الصعود نحو الثلوج', regionId: 'kasumi_shrine', x: 258, y: 6.2, z: -258 },
  // 05 Namikage Shore
  { id: 'grap_namikage_mast', label: 'صاري السفينة التجارية', regionId: 'namikage_shore', x: -504, y: 4.8, z: 366 },
  { id: 'grap_namikage_cliff', label: 'جرف المنارة البحري', regionId: 'namikage_shore', x: -486, y: 4.6, z: 228 },
  { id: 'grap_namikage_islet', label: 'صخرة الجزيرة الشمالية', regionId: 'namikage_shore', x: -558, y: 3.8, z: 126 },
  // 06 Takehara Basin
  { id: 'grap_takehara_canopy', label: 'أعالي غابة الخيزران', regionId: 'takehara_basin', x: -234, y: 4.6, z: 204 },
  { id: 'grap_takehara_ruin', label: 'سقف أطلال الخيزران', regionId: 'takehara_basin', x: -306, y: 3.35, z: 104 },
  { id: 'grap_takehara_ridge', label: 'حافة ممر الساحل', regionId: 'takehara_basin', x: -348, y: 4.2, z: 294 },
  // 07 Kagaribi District
  { id: 'grap_kagaribi_roof_s', label: 'سطح السوق المحترق', regionId: 'kagaribi_district', x: -228, y: 3.35, z: -48 },
  { id: 'grap_kagaribi_catwalk', label: 'جسر الألواح المعلّق', regionId: 'kagaribi_district', x: -105, y: 3.55, z: -153 },
  { id: 'grap_kagaribi_tower', label: 'برج الرماد الشمالي', regionId: 'kagaribi_district', x: -258, y: 3.35, z: -210 },
  { id: 'grap_kagaribi_alley', label: 'شرفة الزقاق الغربي', regionId: 'kagaribi_district', x: -318, y: 4.2, z: -96 },
  // 08 Yukitsume Peaks
  { id: 'grap_yukitsume_chasm', label: 'وتد جرف الهاوية الثلجي', regionId: 'yukitsume_peaks', x: 288, y: 7.5, z: -348 },
  { id: 'grap_yukitsume_village', label: 'سطح كوخ الثلوج العالي', regionId: 'yukitsume_peaks', x: 396, y: 10.35, z: -426 },
  { id: 'grap_yukitsume_summit', label: 'ذروة الممر الجبلي الشمالي', regionId: 'yukitsume_peaks', x: 354, y: 9.2, z: -546 },
  // 09 Kokuen Depths
  { id: 'grap_kokuen_arch', label: 'قوس البهو الملكي', regionId: 'kokuen_depths', x: -126, y: 1.8, z: -444 },
  { id: 'grap_kokuen_pillar_e', label: 'عمود الختم الشرقي', regionId: 'kokuen_depths', x: 24, y: 1.4, z: -408 },
  { id: 'grap_kokuen_pillar_w', label: 'عمود السراديب الغربي', regionId: 'kokuen_depths', x: -252, y: -1.0, z: -450 },
  // 10 Tsukishiro Dominion
  { id: 'grap_tsukishiro_gate', label: 'قمة البوابة الإمبراطورية', regionId: 'tsukishiro_dominion', x: 0, y: 7.6, z: -642 },
  { id: 'grap_tsukishiro_noble', label: 'سطح قصر النبلاء الغربي', regionId: 'tsukishiro_dominion', x: -252, y: 4.95, z: -708 },
  { id: 'grap_tsukishiro_admin', label: 'سطح ديوان الحكم الشرقي', regionId: 'tsukishiro_dominion', x: 264, y: 4.95, z: -708 },
  { id: 'grap_tsukishiro_keep_1', label: 'شرفة القصر الأولى', regionId: 'tsukishiro_dominion', x: -36, y: 8.6, z: -792 },
  { id: 'grap_tsukishiro_keep_2', label: 'متراس البرج الإمبراطوري', regionId: 'tsukishiro_dominion', x: 9.5, y: 10.1, z: -843 },
  // 10 Main Boss Arena Grapple Anchors
  ...MAIN_BOSSES.flatMap((mb) =>
    mb.grappleSpots.map((gs) => ({ id: gs.id, label: gs.label, regionId: mb.regionId, x: gs.x, y: gs.y, z: gs.z }))
  ),
];

export interface ShortcutDef {
  id: string;
  name: string;
  kind: 'door' | 'gate' | 'bridge' | 'underwater' | 'grapple' | 'shortcut' | 'seal';
  fromRegion: string;
  toRegion: string;
  x: number;
  y: number;
  z: number;
  toX: number;
  toZ: number;
  keyReq?: string;
  unlockKey?: string;
  desc: string;
}

export const SHORTCUT_DEFS: ShortcutDef[] = [
  {
    id: 'sc_aokiba_takehara',
    name: 'ممر الجذور السري (أوكيبا ↔ تاكيهارا)',
    kind: 'shortcut',
    fromRegion: 'takehara_basin',
    toRegion: 'aokiba_hamlet',
    x: -135,
    y: 0,
    z: 354,
    toX: -145,
    toZ: 354,
    unlockKey: 'opened_sc_aokiba_takehara',
    desc: 'بوابة جذور قديمة بين وادي تاكيهارا وأوكيبا؛ تُفتح من جهة الخيزران أو بختم الخيزران.',
  },
  {
    id: 'door_tetsumori_inner',
    name: 'بوابة حصن تيتسوموري الداخلية',
    kind: 'door',
    fromRegion: 'tetsumori_citadel',
    toRegion: 'tetsumori_citadel',
    x: 336,
    y: 0,
    z: 114,
    toX: 324,
    toZ: 114,
    desc: 'بوابة حديدية تصل الساحة الداخلية لحصن تيتسوموري بمدخل الحصن فور فتح المزلاج من الداخل.',
  },
  {
    id: 'gate_tetsumori_kasumi',
    name: 'بوابة الممر الجبلي (تيتسوموري ↔ كاسومي)',
    kind: 'gate',
    fromRegion: 'tetsumori_citadel',
    toRegion: 'kasumi_shrine',
    x: 336,
    y: 3.2,
    z: 45,
    toX: 336,
    toZ: 25,
    keyReq: 'key_mountain_pass',
    unlockKey: 'opened_gate_tetsumori_kasumi',
    desc: 'بوابة حجرية مغلقة أعلى متراس تيتسوموري تفتح طريقًا جبليًا مباشرًا نحو شلالات معبد كاسومي.',
  },
  {
    id: 'sc_tetsumori_kagaribi',
    name: 'قناة الحصن المحترق (تيتسوموري ↔ كاغاريبي)',
    kind: 'shortcut',
    fromRegion: 'tetsumori_citadel',
    toRegion: 'kagaribi_district',
    x: 108,
    y: -2.2,
    z: 24,
    toX: 84,
    toZ: 24,
    unlockKey: 'opened_sc_tetsumori_kagaribi',
    desc: 'نفق مائي حجري يمتد أسفل الحافة الجبلية ليصل ثكنة تيتسوموري بأزقة حي كاغاريبي.',
  },
  {
    id: 'sc_namikage_kagaribi',
    name: 'نفق الكهف الساحلي (ناميكاغي ↔ كاغاريبي)',
    kind: 'shortcut',
    fromRegion: 'namikage_shore',
    toRegion: 'kagaribi_district',
    x: -375,
    y: 0,
    z: -54,
    toX: -355,
    toZ: -54,
    unlockKey: 'opened_sc_namikage_kagaribi',
    desc: 'نفق بحري يربط كهف المد في ساحل ناميكاغي بأنفاق المجاري الحجرية في حي كاغاريبي.',
  },
  {
    id: 'sc_kagaribi_kokuen',
    name: 'مدخل السراديب الملكية (كاغاريبي ↔ كوكوين)',
    kind: 'gate',
    fromRegion: 'kagaribi_district',
    toRegion: 'kokuen_depths',
    x: -144,
    y: 0,
    z: -285,
    toX: -144,
    toZ: -310,
    unlockKey: 'opened_sc_kagaribi_kokuen',
    desc: 'بوابة رخامية ضخمة تنفتح بآلية السلاسل لتهبط نحو مقابر كوكوين القديمة.',
  },
  {
    id: 'seal_kokuen_royal',
    name: 'الباب الملكي المختوم (كوكوين ↔ تسوكيشيرو)',
    kind: 'seal',
    fromRegion: 'kokuen_depths',
    toRegion: 'tsukishiro_dominion',
    x: -126,
    y: -3.0,
    z: -585,
    toX: -126,
    toZ: -612,
    unlockKey: 'opened_kokuen_royal_door',
    desc: 'باب حجري ثقيل يتطلب تفعيل ختمي المقبرة الشرقي والغربي للصعود مباشرة إلى العاصمة تسوكيشيرو.',
  },
  {
    id: 'sc_yukitsume_tsukishiro',
    name: 'الممر الجليدي السري (يوكيتسومي ↔ تسوكيشيرو)',
    kind: 'bridge',
    fromRegion: 'yukitsume_peaks',
    toRegion: 'tsukishiro_dominion',
    x: 354,
    y: 7.0,
    z: -585,
    toX: 354,
    toZ: -612,
    keyReq: 'key_cliff_gem',
    unlockKey: 'opened_sc_yukitsume_tsukishiro',
    desc: 'جسر صخري جليدي سري عند حافة قمم يوكيتسومي يمتد نحو أسوار تسوكيشيرو الشرقية.',
  },
  {
    id: 'sc_namikage_mibu',
    name: 'مغارة المرجان المغمورة (ناميكاغي)',
    kind: 'underwater',
    fromRegion: 'namikage_shore',
    toRegion: 'namikage_shore',
    x: -528,
    y: -3.2,
    z: 276,
    toX: -576,
    toZ: 162,
    keyReq: 'key_mibu_breath',
    desc: 'شعاب وممرات بحرية عميقة بين الجزر الصخرية؛ يمنح الغوص فيها كنوز الأعماق بتقنية تنفس ميبو.',
  },
];

export interface SecretQuestSpotDef {
  id: string;
  name: string;
  regionId: string;
  npcId: string;
  npcName: string;
  questId: string;
  x: number;
  y: number;
  z: number;
  xp: number;
  coin: number;
  emblems: number;
  itemId?: string;
  itemQty?: number;
  requiresMibu?: boolean;
  hint: string;
  discoveryText: string;
  npcLine: string;
}

export const SECRET_QUEST_SPOTS: SecretQuestSpotDef[] = [
  {
    id: 'spot_hana_memorial',
    name: 'مذبح عائلة هانا وميكو',
    regionId: 'kagaribi_district',
    npcId: 'hana',
    npcName: 'هانا وميكو',
    questId: 'ruins',
    x: -222,
    y: 0,
    z: -144,
    xp: 75,
    coin: 90,
    emblems: 2,
    itemId: 'rice',
    itemQty: 1,
    hint: 'زقاق هادئ وسط رماد حي كاغاريبي قرب منزل ميكو القديم.',
    discoveryText: 'قلادة قديمة وبخور لم ينطفئ — هنا صلّت هانا وميكو قبل اندلاع حريق الحي.',
    npcLine: 'هل عثرت على مذبح عائلتنا وسط رماد كاغاريبي؟ كانت أمي تضع الأرز هناك كل ليلة.',
  },
  {
    id: 'spot_ayame_belfry',
    name: 'شرفة جرس كاسومي العليا',
    regionId: 'kasumi_shrine',
    npcId: 'ayame',
    npcName: 'الراهبة أيامي',
    questId: 'moon_bell',
    x: 312,
    y: 10.2,
    z: -114,
    xp: 95,
    coin: 120,
    emblems: 3,
    itemId: 'ward',
    itemQty: 1,
    hint: 'أعلى شرفة باغودا معبد كاسومي؛ يبلغ عبر اللبلاب ونقاط الخطاف.',
    discoveryText: 'موضع تعليق الجرس الفضي المفقود فوق شلالات كاسومي.',
    npcLine: 'بلغت أعلى الباغودا! من هناك كان صوت جرس كاسومي يبدد ضباب الوادي.',
  },
  {
    id: 'spot_takeda_post',
    name: 'مرصد تاكيدا على المتراس',
    regionId: 'tetsumori_citadel',
    npcId: 'takeda',
    npcName: 'تاكيدا الجريح',
    questId: 'gate',
    x: 318,
    y: 7.4,
    z: 84,
    xp: 85,
    coin: 100,
    emblems: 2,
    itemId: 'kunai',
    itemQty: 2,
    hint: 'قمة برج المراقبة الشمالي في حصن تيتسوموري.',
    discoveryText: 'خريطة حراسات محفورة على حجر البرج؛ تركها تاكيدا قبل انشقاقه.',
    npcLine: 'تسلقت إلى مرصدي القديم فوق برج الحصن! تلك العلامات رسمتها قبل ترك الخدمة.',
  },
  {
    id: 'spot_rin_perch',
    name: 'عشّ مراقبة الكشّاف رين',
    regionId: 'aokiba_hamlet',
    npcId: 'rin',
    npcName: 'الكشّاف رين',
    questId: 'blade',
    x: 74,
    y: 5.8,
    z: 320,
    xp: 75,
    coin: 110,
    emblems: 2,
    itemId: 'bomb',
    itemQty: 1,
    hint: 'أعلى برج المراقبة الخشبي في شمال شرق قرية أوكيبا.',
    discoveryText: 'موضع إشارات الدخان وملاحظات رين عن دوريات غابة السرو ووادي الخيزران.',
    npcLine: 'رصدت عشي أعلى برج أوكيبا! كنت أراقب تحركات الأعداء من هناك.',
  },
  {
    id: 'spot_kenji_den',
    name: 'ملاذ الحطّاب غورو القديم',
    regionId: 'mizunari_wilds',
    npcId: 'kenji',
    npcName: 'الصياد كينجي',
    questId: 'giant_hunt',
    x: -132,
    y: 0,
    z: 66,
    xp: 90,
    coin: 100,
    emblems: 3,
    itemId: 'wood',
    itemQty: 2,
    hint: 'داخل كهف السرو الغربي المخفي في براري ميزوناري.',
    discoveryText: 'فؤوس حطابين مرصوفة باحترام داخل الكهف؛ هنا عمل كينجي وغورو قبل اللعنة.',
    npcLine: 'وصلت إلى مخيمنا القديم داخل كهف السرو... لم يكن غورو وحشًا في يوم من الأيام.',
  },
  {
    id: 'spot_sadao_cache',
    name: 'مخبأ وثائق ساداو المغمور',
    regionId: 'takehara_basin',
    npcId: 'sadao',
    npcName: 'المنبوذ ساداو',
    questId: 'spy_network',
    x: -252,
    y: -2.4,
    z: 222,
    xp: 110,
    coin: 150,
    emblems: 4,
    itemId: 'pacify',
    itemQty: 1,
    requiresMibu: true,
    hint: 'في قاع نهر تاكيهارا العميق؛ يتطلب تقنية تنفس ميبو للغوص.',
    discoveryText: 'حافظة جلدية مختومة أسفل النهر خبّأ فيها ساداو رسائل الحرس وترياق النجاة.',
    npcLine: 'غُصت إلى مخبئي تحت نهر تاكيهارا؟ لم يجرؤ حارس واحد على بلوغه!',
  },
  {
    id: 'spot_haruki_summit',
    name: 'مزار القمة الثلجية المهجور',
    regionId: 'yukitsume_peaks',
    npcId: 'haruki',
    npcName: 'الناسك هاروكي',
    questId: 'main',
    x: 456,
    y: 7.0,
    z: -534,
    xp: 120,
    coin: 160,
    emblems: 4,
    itemId: 'sake',
    itemQty: 1,
    hint: 'في أقصى الركن الشمالي الشرقي من قمم يوكيتسومي قرب القمة المتجمدة.',
    discoveryText: 'نُصب حجري متجمد يروي تاريخ أسوار كاغيتسورو قبل إغلاق العاصمة.',
    npcLine: 'تلك الساحة الثلجية في الشمال الشرقي كانت يومًا طريق الحج الأعلى نحو تسوكيشيرو.',
  },
  {
    id: 'spot_enshin_garden',
    name: 'خلوة الحدائق الإمبراطورية',
    regionId: 'tsukishiro_dominion',
    npcId: 'enshin',
    npcName: 'الراهب إنشين',
    questId: 'main',
    x: -306,
    y: 1.6,
    z: -798,
    xp: 140,
    coin: 220,
    emblems: 5,
    itemId: 'ward',
    itemQty: 2,
    hint: 'في ركن هادئ خلف بحيرات الحدائق الإمبراطورية غرب تسوكيشيرو.',
    discoveryText: 'شجرة ساكورا بيضاء عتيقة نجا جذعها من لعنة العاصمة؛ علامة الأمل الأخير للمملكة.',
    npcLine: 'رأيت الساكورا العتيقة في حدائق تسوكيشيرو؟ ما زالت جذور المملكة حيّة تنتظر الفجر.',
  },
];

export interface RegionExplorationSpec {
  id: string;
  connectedTo: string[];
  shortcutsText: string[];
  mibuText?: string;
  secretsText: string[];
  encountersText: string[];
  rewardsSummary: string;
}

export const REGION_EXPLORATION: Record<string, RegionExplorationSpec> = {
  aokiba_hamlet: {
    id: 'aokiba_hamlet',
    connectedTo: ['براري ميزوناري (شمالًا)', 'وادي تاكيهارا (عبر ممر الجذور السري غربًا)'],
    shortcutsText: [
      'ممر الجذور السري (-135، 354) يربط أوكيبا بوادي تاكيهارا',
      'أسطح بيوت القرية وبرج الحراسة (74، 320) بالخطاف والسلّم',
    ],
    secretsText: [
      'عش مراقبة رين أعلى البرج · صندوق الحراسة القديم',
      'حقول الأرز المدرجة · الراهب إنشين وهانا وجيمبي',
    ],
    encountersText: ['دوريات الحراسة الأولى ومدخل القرية المسالم (ساحة تدريب واستكشاف)'],
    rewardsSummary: '+150 Sen · +2 حديد · +1 شراب المحارب',
  },
  mizunari_wilds: {
    id: 'mizunari_wilds',
    connectedTo: ['قرية أوكيبا (جنوبًا)', 'حصن تيتسوموري (شرقًا)', 'معبد كاسومي (شمالًا)', 'وادي تاكيهارا (غربًا)'],
    shortcutsText: [
      '3 جسور خشبية فوق الوادي الأوسط وجذوع عبور',
      'كهف السرو الخفي غرب الغابة + مسارات خطاف فوق الأشجار',
    ],
    secretsText: [
      'ملاذ غورو القديم داخل كهف السرو (-132، 66)',
      'صندوق الغابة العميقة · لوح غابة السرو',
    ],
    encountersText: ['ذئاب الغابة ودوريات الساموراي والعملاق غورو في الدائرة الحجرية'],
    rewardsSummary: '+1 جوهر القمر · +3 خشب حديدي · +250 Sen',
  },
  tetsumori_citadel: {
    id: 'tetsumori_citadel',
    connectedTo: [
      'براري ميزوناري (غربًا)',
      'حي كاغاريبي (عبر نفق القناة الحديدية شمال غرب)',
      'معبد كاسومي (عبر بوابة الممر الجبلي المغلقة شمالًا)',
    ],
    shortcutsText: [
      'بوابة الحصن الداخلية (336، 114) تفتح اختصارًا من الداخل',
      'نفق القناة الحديدية (108، 24) نحو أزقة كاغاريبي',
      'بوابة الممر الجبلي (336، 45) تفتح بمفتاح الممر الجبلي نحو كاسومي',
    ],
    secretsText: [
      'مرصد تاكيدا أعلى البرج الشمالي (318، 84)',
      'داخلية الثكنة والمخازن · صندوق العتاد العسكري · الحدّاد تسونه',
    ],
    encountersText: ['حامية الفرسان المدرعين والرماة وحراس المتاريس'],
    rewardsSummary: '+1 فولاذ القمر · +4 حديد · +300 Sen',
  },
  kasumi_shrine: {
    id: 'kasumi_shrine',
    connectedTo: ['براري ميزوناري (جنوبًا)', 'حصن تيتسوموري (عبر الممر الجبلي)', 'قمم يوكيتسومي (شمالًا)'],
    shortcutsText: [
      'جسران معلقان فوق هاوية الشلال المقدس',
      'كهف خلف الشلال + خطاف شرفات الباغودا الأربع (حتى 10.2م)',
    ],
    secretsText: [
      'شرفة جرس كاسومي العليا (312، 10.2، -114)',
      'الحدائق الهادئة · صندوق المعبد · العطّارة يوكي والراهبة أيامي',
    ],
    encountersText: ['ناسك البرق والراهب الساقط جينكاي في التلال الصاعدة'],
    rewardsSummary: '+1 جوهر القمر · +2 تعويذة الحجر · +280 Sen',
  },
  namikage_shore: {
    id: 'namikage_shore',
    connectedTo: ['وادي تاكيهارا (شرقًا)', 'حي كاغاريبي (عبر نفق الكهف الساحلي شمالًا)'],
    shortcutsText: [
      'نفق الكهف الساحلي (-375، -54) يربط الشاطئ بمجاري حي كاغاريبي',
      'أرصفة الصيد والجزيرتان الصخريتان والجسر الساحلي',
    ],
    mibuText: 'المياه العميقة قبالة الميناء تخفي شعابًا غارقة وكنوزًا لا تُبلغ إلا بتقنية تنفس ميبو.',
    secretsText: [
      'السفينة التجارية الراسية · كهف المد البحري',
      'صندوق قاع البحر المغمور · بلورة الأعماق',
    ],
    encountersText: ['كائنات الأعماق وحرّاس المرفأ والسواحل الصخرية'],
    rewardsSummary: '+1 كهرمان التنين · +2 حرير أحمر · +320 Sen',
  },
  takehara_basin: {
    id: 'takehara_basin',
    connectedTo: ['ساحل ناميكاغي (غربًا)', 'براري ميزوناري (شرقًا)', 'حي كاغاريبي (شمالًا)', 'قرية أوكيبا (ممر سري)'],
    shortcutsText: [
      'ممر الجذور السري (-135، 354) نحو قرية أوكيبا',
      'خطاف أعالي الخيزران وأسطح الأطلال الحجرية',
    ],
    mibuText: 'نهر تاكيهارا العميق (-252، 222) يخفي مخبأ وثائق ساداو المغمور وصندوق القاع.',
    secretsText: [
      'أطلال المزار المهجور شمال غرب الوادي',
      'مخبأ ساداو تحت النهر · الصياد كينجي',
    ],
    encountersText: ['مبارز السيفين وحراس الممرات الضيقة والذئاب'],
    rewardsSummary: '+1 جوهر القمر · +3 خشب حديدي · +260 Sen',
  },
  kagaribi_district: {
    id: 'kagaribi_district',
    connectedTo: [
      'وادي تاكيهارا (جنوبًا)',
      'ساحل ناميكاغي (عبر نفق الكهف)',
      'حصن تيتسوموري (عبر نفق القناة)',
      'أعماق كوكوين (درج المقابر شمالًا)',
    ],
    shortcutsText: [
      'ممرات فوق الأسطح المحترقة + شبكة المجاري والأنفاق السفلية',
      'بوابة السراديب الشمالية (-144، -285) الهابطة إلى كوكوين',
    ],
    secretsText: [
      'مذبح عائلة هانا وميكو (-222، -144) · سجل الحرس السري',
      'صندوق السوق المحترق · ميكو والمنبوذ ساداو',
    ],
    encountersText: ['قائد الحرس رايدن ودوريات الرماد في الأزقة والأنفاق'],
    rewardsSummary: '+1 كهرمان التنين · +3 بارود · +340 Sen',
  },
  yukitsume_peaks: {
    id: 'yukitsume_peaks',
    connectedTo: [
      'معبد كاسومي (جنوبًا)',
      'أعماق كوكوين (عبر الكهف الجليدي غربًا)',
      'إمارة تسوكيشيرو (عبر الممر الجليدي السري شمالًا)',
    ],
    shortcutsText: [
      'جسران معلقان فوق الوديان الثلجية',
      'الكهف الجليدي الهابط إلى سراديب كوكوين · الممر السري (354، -585) نحو تسوكيشيرو',
    ],
    secretsText: [
      'مزار القمة الثلجية المهجور (456، -534) · تعويذة قمة الضباب',
      'القرية الجبلية المعزولة · الناسك هاروكي',
    ],
    encountersText: ['أرواح الصقيع وحماة الممرات الجليدية العالية'],
    rewardsSummary: '+1 كهرمان التنين · +1 فولاذ القمر · +400 خبرة',
  },
  kokuen_depths: {
    id: 'kokuen_depths',
    connectedTo: ['حي كاغاريبي (جنوبًا)', 'قمم يوكيتسومي (شرقًا)', 'إمارة تسوكيشيرو (عبر الباب الملكي شمالًا)'],
    shortcutsText: [
      'مستويان تحت الأرض (-3م و-6م) تتصلان بسلالم حجرية',
      'آليتا الختم الملكي (الشرقية والغربية) لفتح الباب الحجري الثقيل نحو العاصمة',
    ],
    secretsText: [
      'قاعات الدفن الملكية والغرف السرية الجانبية',
      'تابوت السرداب المقدس · لوح ميثاق الدم',
    ],
    encountersText: ['حراس المقابر والأشباح العملاقة في السراديب المظلمة'],
    rewardsSummary: '+2 فولاذ القمر · +1 كهرمان التنين · +520 Sen',
  },
  tsukishiro_dominion: {
    id: 'tsukishiro_dominion',
    connectedTo: ['أعماق كوكوين (من الباب الملكي جنوبًا)', 'قمم يوكيتسومي (من الممر الجبلي السري شرقًا)'],
    shortcutsText: [
      'أحياء النبلاء والأسواق والحدائق الإمبراطورية وبحيراتها',
      'أسوار داخلية وبوابات وخطاف متراس القصر الإمبراطوري حتى ارتفاع 13.2م',
    ],
    secretsText: [
      'خلوة الحدائق الإمبراطورية (-306، -798)',
      'دواوين الحكم والقصر الإمبراطوري · كنز الخزينة الملكية',
    ],
    encountersText: ['الحرس الإمبراطوري النخبة ومعقل الشوغون كاغي في القصر الداخلي'],
    rewardsSummary: '+1 كهرمان التنين · +2 فولاذ القمر · +650 Sen',
  },
};
