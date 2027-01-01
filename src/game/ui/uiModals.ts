import {
  SaveState,
  QUESTS,
  NPCS,
  NpcDef,
  LORE_ENTRIES,
  REGION_GOALS,
  getRegionProgress,
  unlockLore,
  addWorldEvent,
} from '../narrative/narrative';
import { EMBLEM_BANK_CAP, EMBLEM_PACK_PRICE, EMBLEM_PACK_SIZE, EMBLEM_UNIT_PRICE, emblemRoom, fillCarriedPlan } from '../skills/emblems';
import { IDOL_DEFS, GRAPPLE_POINTS, SECRET_QUEST_SPOTS, REGION_EXPLORATION } from '../world/exploration';
import { EndingId, ENDINGS, KINGDOM_FACTIONS, REGION_LORE_ROLES, checkSecretEndingProgress } from '../narrative/storyData';
import { MAIN_BOSS_MAP, countRegionalSeals } from '../enemies/mainBosses';
import { escapeHtml } from '../core/engineHelpers';
import {
  TOOL_QUEST_IDS,
  ToolQuestId,
  QUEST_TO_TOOL_IDX,
  UMBRELLA_PRICE,
  getToolUnlockSpec,
  canPurchaseUmbrella,
  purchaseUmbrella,
  isToolQuestComplete,
  completeToolQuest,
  isToolUnlocked,
} from '../skills/prostheticUnlocks';
import {
  CombatArtsUnlockManager,
  isCombatArtUnlocked,
  canPurchaseMerchantCombatArt,
  purchaseMerchantCombatArt,
  canCompleteNpcCombatArtTraining,
  completeNpcCombatArtTraining,
} from '../skills/combatArtsUnlocks';
import {
  isNinjutsuUnlocked,
  getNinjutsuUIStatus,
  unlockNinjutsu,
} from '../skills/ninjutsuUnlocks';

export interface GameUIBridge {
  sv: SaveState;
  $: (id: string) => HTMLElement;
  persist: () => void;
  say: (t: string, d?: number) => void;
  sound: (f: number, d: number) => void;
  apply: () => void;
  gain: (id: string, n: number) => void;
  qty: (id: string) => number;
  BAG: Record<string, { cat: string; name: string; rar: string; desc: string; price: number; sell: number; once?: number }>;
  STOCK: Record<string, string[]>;
  setPaused: (v: boolean) => void;
  closeAllPanels: () => void;
  setTrackId: (id: string) => void;
  relocateMiko: () => void;
  syncAtmosphere: () => void;
  maxHpHeal: () => void;
  addSpirit: (n: number) => void;
  getSpiritInfo?: () => { spirit: number; max: number; bank: number };
  onEnding?: (ending: EndingId) => void;
  onTriggerCutscene?: (sceneId: string) => void;
}

export function createNarrativeUI(ctx: GameUIBridge) {
  const { sv, $, persist, say, sound, apply, gain, qty, BAG, STOCK, setPaused, closeAllPanels } = ctx;
  let qFilter: 'all' | 'active' | 'done' = 'all';
  let loreTab: 'world' | 'chars' | 'events' | 'regions' = 'world';

  const qs = (id: string) => sv.q[id] || 0;
  const dualKills = () => sv.kills.dual || 0;
  const setQ = (id: string, v: number, stage?: number) => {
    sv.q = { ...sv.q, [id]: v };
    if (stage !== undefined) sv.qStage = { ...sv.qStage, [id]: stage };
    persist();
  };

  function showDlg(name: string, text: string, opts: [string, () => void, boolean?][]) {
    const el = $('dlg');
    el.hidden = false;
    el.querySelector('b')!.textContent = name;
    el.querySelector('p')!.textContent = text;
    const nav = el.querySelector('nav')!;
    nav.innerHTML = '';
    for (const [label, fn, off] of opts) {
      const b = document.createElement('button');
      b.textContent = label;
      b.disabled = !!off;
      b.onclick = fn;
      nav.append(b);
    }
  }

  function closeDlg() {
    $('dlg').hidden = true;
    setPaused(false);
  }

  function getBossReaction(n: NpcDef): string | null {
    const endKey = sv.endingReached || sv.choices?.main_end;
    if (endKey && n.endingLines?.[endKey]) return n.endingLines[endKey];
    if (n.choiceLines) {
      if (sv.bellPurify && n.choiceLines.moon_bell_purify) return n.choiceLines.moon_bell_purify;
      if (sv.bellDark && n.choiceLines.moon_bell_dark) return n.choiceLines.moon_bell_dark;
      if (sv.choices.ruins === 'return_miko' && n.choiceLines.ruins_return) return n.choiceLines.ruins_return;
      if (sv.choices.ruins === 'stay_miko' && n.choiceLines.ruins_stay) return n.choiceLines.ruins_stay;
      if (sv.choices.spy_network === 'takeda' && n.choiceLines.spy_takeda) return n.choiceLines.spy_takeda;
      if (sv.choices.spy_network === 'sadao' && n.choiceLines.spy_sadao) return n.choiceLines.spy_sadao;
    }
    if (n.mainBossLines) {
      for (const [bossId, line] of Object.entries(n.mainBossLines)) {
        if (sv.claimed.includes(bossId)) return line;
      }
    }
    const latestMain = Object.keys(MAIN_BOSS_MAP).find(
      (id) => id !== 'boss' && id !== 'oni' && sv.claimed.includes(id)
    );
    if (latestMain && n.id === 'haruki') {
      return `سمعت بسقوط ${MAIN_BOSS_MAP[latestMain].name} في ${MAIN_BOSS_MAP[latestMain].regionName}... أختام تسوكيشيرو تضعف.`;
    }
    if (!n.bossLines) return null;
    if (sv.boss && n.bossLines.kage) return n.bossLines.kage;
    if (sv.oni && n.bossLines.oni) return n.bossLines.oni;
    if (sv.claimed.includes('cap') && n.bossLines.cap) return n.bossLines.cap;
    if (sv.claimed.includes('mnk') && n.bossLines.mnk) return n.bossLines.mnk;
    return null;
  }

  function renderShop(n: NpcDef, selling: boolean) {
    const shopKey = n.shop === 1 ? 'gimpei' : (n.shop as string);
    const list = selling
      ? Object.keys(BAG).filter((id) => BAG[id].sell && qty(id) > 0)
      : STOCK[shopKey] || [];
    const spInfo = ctx.getSpiritInfo ? ctx.getSpiritInfo() : { spirit: sv.emblems || 0, max: 15, bank: sv.emblemBank || 0 };
    const room = emblemRoom(spInfo.spirit, spInfo.max, spInfo.bank);
    const fill = fillCarriedPlan(spInfo.spirit, spInfo.max, sv.coin);
    const header =
      `رصيدك Sen: ${sv.coin} · رموز الأرواح: ${spInfo.spirit}/${spInfo.max} (المخزن ${spInfo.bank}/${EMBLEM_BANK_CAP})` +
      (selling && !list.length ? ' · لا شيء للبيع حاليًا.' : '');
    const quickEmblemBtns: [string, () => void, boolean?][] = !selling
      ? [
          [
            fill.needed <= 0
              ? `المحمول ممتلئ (${spInfo.spirit}/${spInfo.max})`
              : `ملء الرموز المحمولة (+${fill.qty} مقابل ${fill.buyCost} Sen)`,
            () => {
              if (!fill.canBuy) return;
              sv.coin -= fill.buyCost;
              ctx.addSpirit(fill.qty);
              say(`تمت تعبئة ${fill.qty} رموز أرواح`);
              persist();
              sound(920, 0.16);
              renderShop(n, selling);
            },
            !fill.canBuy,
          ],
          [
            room.totalRoom <= 0
              ? `تميمة واحدة (المخزون ممتلئ)`
              : `رمز أرواح واحد (${EMBLEM_UNIT_PRICE} Sen)`,
            () => {
              if (sv.coin < EMBLEM_UNIT_PRICE || room.totalRoom <= 0) return;
              sv.coin -= EMBLEM_UNIT_PRICE;
              ctx.addSpirit(1);
              say('تمت إضافة رمز أرواح واحد');
              persist();
              sound(860, 0.12);
              renderShop(n, selling);
            },
            sv.coin < EMBLEM_UNIT_PRICE || room.totalRoom <= 0,
          ],
        ]
      : [];
    const umbrellaCheck = n.id === 'tsune' && !selling ? canPurchaseUmbrella(sv) : null;
    const umbrellaBtn: [string, () => void, boolean?][] =
      umbrellaCheck && !umbrellaCheck.alreadyOwned && umbrellaCheck.chapter >= 3
        ? [
            [
              `المظلة المحمّلة [أداة ذراع] ${UMBRELLA_PRICE} Sen\nدرع حديدي يصدّ الضربات والسهام والطعنات الخطرية ويشحن القوة المُسقطة (متاحة في الفصل الثالث).`,
              () => {
                const res = purchaseUmbrella(sv);
                say(res.message, 2.2);
                if (res.ok) {
                  addWorldEvent(sv, 'unlock_umbrella', 'أداة ذراع جديدة: المظلة المحمّلة', 'اشتريت المظلة المحمّلة من الحدّاد تسونه في الفصل الثالث.');
                  apply();
                  persist();
                  sound(1320, 0.45);
                }
                renderShop(n, selling);
              },
              !umbrellaCheck.ok,
            ],
          ]
        : [];
    const artOffers = !selling ? CombatArtsUnlockManager.getMerchantOffers(n.id) : [];
    const artOfferBtns: [string, () => void, boolean?][] = artOffers
      .filter((spec) => !isCombatArtUnlocked(sv, spec.artId))
      .map((spec) => {
        const chk = canPurchaseMerchantCombatArt(sv, n.id, spec.artId);
        return [
          `لفافة ${spec.name} [تقنية قتال] ${chk.price} Sen\n${spec.shortDesc}`,
          () => {
            const res = purchaseMerchantCombatArt(sv, n.id, spec.artId);
            say(res.message, 2.4);
            if (res.ok) {
              addWorldEvent(sv, `unlock_art_${spec.artId}`, `تقنية قتال جديدة: ${spec.name}`, `اشتريت وتعلّمت «${spec.name}» من ${spec.sourceName}.`);
              apply();
              persist();
              sound(1320, 0.45);
            }
            renderShop(n, selling);
          },
          !chk.ok,
        ];
      });
    showDlg(
      n.n,
      header,
      [
        ...umbrellaBtn,
        ...artOfferBtns,
        ...quickEmblemBtns,
        ...list.map((id): [string, () => void, boolean?] => {
          const x = BAG[id];
          const isEmblem = id === 'emblem';
          const embFull = isEmblem && room.totalRoom <= 0;
          const sold = !!(x.once && sv.buy[id]);
          const price = selling ? x.sell : isEmblem ? EMBLEM_PACK_PRICE : x.price;
          const statusTag = sold
            ? '(نفد)'
            : embFull
              ? '(ممتلئ)'
              : price + ' Sen';
          const ownedTag = isEmblem
            ? ` · محمول ${spInfo.spirit}/${spInfo.max}`
            : x.once
              ? ''
              : ' · معك ' + qty(id);
          return [
            `${x.name} [${x.rar}] ${statusTag}${ownedTag}\n${x.desc}`,
            () => {
              if (selling) {
                gain(id, -1);
                sv.coin += price;
              } else if (isEmblem) {
                if (sv.coin < price || room.totalRoom <= 0) return;
                sv.coin -= price;
                const added = Math.min(EMBLEM_PACK_SIZE, room.totalRoom);
                ctx.addSpirit(added);
                say(`تمت إضافة ${added} رموز أرواح إلى مخزونك`);
              } else {
                sv.coin -= price;
                if (x.once) {
                  sv.buy = { ...sv.buy, [id]: 1 };
                  apply();
                } else {
                  gain(id, 1);
                }
              }
              persist();
              sound(900, 0.15);
              renderShop(n, selling);
            },
            !selling && (sold || embFull || sv.coin < price),
          ];
        }),
        ['رجوع', () => openNpcMenu(n, n.hi)],
      ]
    );
  }

  function handleMikoDialogue(n: NpcDef) {
    if (sv.choices.ruins === 'return_miko') {
      openNpcMenu(n, 'أشعر بأمان هنا بجانب أختي هانا. شكرًا لأنك أعدتني إلى الديار.');
      return;
    }
    if (sv.choices.ruins === 'stay_miko') {
      openNpcMenu(n, 'سأبقى لحراسة ذكرى والدينا بين الأنقاض، الوشاح الذي أرسلته يكفي لطمأنة هانا.');
      return;
    }
    if (qs('ruins') === 2) {
      openNpcMenu(
        n,
        sv.boss
          ? 'شكرًا لتفقدك أحوالنا... لقد انتهى خطر القلعة.'
          : 'شكرًا لإيصال وشاحي إلى هانا... ما زلت أراقب رماد حي كاغاريبي بحذر.'
      );
      return;
    }
    showDlg(n.n, 'أنا ميكو، أخت هانا. جئت أبحث عن قلادة والدينا وسط الرماد، لكن الحرس حاصر الأنقاض.', [
      [
        'أقنعها بالعودة إلى هانا في القرية الآن',
        () => {
          sv.choices = { ...sv.choices, ruins: 'return_miko' };
          sv.found = true;
          setQ('ruins', qs('ruins') || 1, 3);
          unlockLore(sv, 'lore_miko');
          unlockLore(sv, 'char_hana_miko');
          addWorldEvent(sv, 'miko_return', 'إقناع ميكو بالعودة', 'وافقت ميكو على ترك الأنقاض والعودة إلى أختها هانا في قرية أوكيبا.');
          ctx.relocateMiko();
          persist();
          sound(1100, 0.4);
          showDlg(n.n, 'معك حق... هانا تحتاجني أكثر من هذه الجدران. سأسبقك إلى قرية أوكيبا!', [['وداعًا', closeDlg]]);
        },
      ],
      [
        'احترم بقاءها وخُذ وشاحها لتطمئن هانا',
        () => {
          sv.choices = { ...sv.choices, ruins: 'stay_miko' };
          sv.found = true;
          setQ('ruins', qs('ruins') || 1, 3);
          unlockLore(sv, 'lore_miko');
          unlockLore(sv, 'char_hana_miko');
          addWorldEvent(sv, 'miko_stay', 'بقاء ميكو في الأنقاض', 'احترمت قرار ميكو بالبقاء وأخذت وشاحها لطمأنة هانا.');
          persist();
          sound(800, 0.3);
          showDlg(n.n, 'خذ هذا الوشاح وأخبر أختي أنني بخير، سألحق بها حين أتم نذري.', [['متابعة', closeDlg]]);
        },
      ],
      ['اسأل عن القصة والمكان', () => openNpcMenu(n, n.hi)],
    ]);
  }

  function openNpcMenu(n: NpcDef, text: string) {
    const npcIndex = NPCS.findIndex((x) => x.id === n.id);
    if (n.loreId && unlockLore(sv, n.loreId)) {
      persist();
    }
    if (sv.sick.includes(npcIndex)) {
      showDlg(n.n, '*سعال*... تعفّن التنين أنهكني. لا أستطيع مساعدتك حتى يُعالج عند تمثال النحات بدمعة التنين.', [['وداعًا', closeDlg]]);
      return;
    }

    const opts: [string, () => void, boolean?][] = [];
    const st = n.q ? qs(n.q) : 0;
    const q = n.q ? QUESTS[n.q] : undefined;

    if ((n.id === 'takeda' || n.id === 'tsune') && qs('citadel_oath') === 0) {
      setQ('citadel_oath', 1, 1);
      addWorldEvent(sv, 'q_start_citadel_oath', 'بدء مهمة: عهد تيتسوموري والحصن', 'اكسر قبضة الحامية بتصفية ثلاثة قادة إقليميين على الطرق المؤدية إلى الحصن.');
      persist();
    }

    if (q && !st) {
      opts.push([
        `[مهمة] ${q.name}`,
        () =>
          showDlg(n.n, n.offer || '', [
            [
              'أقبل المهمة',
              () => {
                if (n.q === 'blade') {
                  sv.dualBase = dualKills();
                  sv.bladeStealthHit = false;
                }
                setQ(n.q!, 1, 1);
                ctx.setTrackId(n.q!);
                addWorldEvent(sv, `q_start_${n.q}`, `بدء مهمة: ${q.name}`, `توليت مهمة ${q.name} من ${n.n}.`);
                persist();
                openNpcMenu(n, 'كن حذرًا في طريقك. أضفت تفاصيل المهمة إلى سجلك.');
              },
            ],
            ['ليس الآن', () => openNpcMenu(n, n.hi)],
          ]),
      ]);
    }

    if (n.id === 'enshin' && st === 1 && sv.boss) {
      opts.push([
        'أتممت المهمة: حسم مصير الختم ومملكة كاغيتسورو',
        () => {
          const sec = checkSecretEndingProgress(sv);
          const choices: [string, () => void, boolean?][] = [
            [
              'أعد ختم النور (ينجلي الضباب وتعم السكينة +300 Sen)',
              () => {
                sv.choices = { ...sv.choices, main_end: 'seal_light' };
                sv.endingReached = 'seal_light';
                sv.coin += 300;
                sv.iron += 6;
                sv.xp += 300;
                sv.qResult = { ...sv.qResult, main: 'أعدت ختم النور إلى كاغيتسورو وانقشع الضباب.' };
                setQ('main', 2, 3);
                setQ('sovereign_seals', 2, 2);
                unlockLore(sv, 'lore_ending_light');
                ctx.maxHpHeal();
                ctx.syncAtmosphere();
                addWorldEvent(sv, 'end_light', 'فجر كاغيتسورو: ختم النور', 'قررت إعادة ختم النور بمساعدة الراهب إنشين فانقشع الضباب.');
                persist();
                sound(1400, 0.8);
                showDlg(n.n, 'لتبارك السماء سيفك! انقشع الضباب وعاد الصفاء إلى مملكة كاغيتسورو.', [
                  ['إتمام الرحلة', () => { closeDlg(); ctx.onEnding?.('seal_light'); }],
                ]);
              },
            ],
            [
              'رث نصل الظلام (قوة مظلمة +1 فولاذ قمر، +10 أرواح)',
              () => {
                sv.choices = { ...sv.choices, main_end: 'shadow_lord' };
                sv.endingReached = 'shadow_lord';
                sv.shadowLord = true;
                sv.mat += 1;
                sv.coin += 450;
                sv.xp += 350;
                sv.qResult = { ...sv.qResult, main: 'ورثت نصل الظلام لتفرض هيمنتك على تسوكيشيرو.' };
                setQ('main', 2, 3);
                setQ('sovereign_seals', 2, 2);
                unlockLore(sv, 'lore_ending_shadow');
                ctx.addSpirit(10);
                ctx.syncAtmosphere();
                addWorldEvent(sv, 'end_shadow', 'طريق الظلال: وريث النصل', 'امتصصت إرث الشوغون كاغي وأصبحت سيد الظلام الجديد.');
                persist();
                sound(320, 0.9);
                showDlg(n.n, 'اخترت طريق القوة الصامتة... فليحكم سيفك هذه المملكة بحذر.', [
                  ['إتمام الرحلة', () => { closeDlg(); ctx.onEnding?.('shadow_lord'); }],
                ]);
              },
            ],
          ];
          if (sec.unlocked) {
            choices.push([
              '★ اقطع لعنة التنين الأسود (النهاية الحقيقية · الفجر الأبدي)',
              () => {
                sv.choices = { ...sv.choices, main_end: 'dragon_severance' };
                sv.endingReached = 'dragon_severance';
                sv.coin += 600;
                sv.mat += 2;
                sv.xp += 500;
                gain('amber', 1);
                ctx.addSpirit(12);
                sv.qResult = { ...sv.qResult, main: 'قطعتَ ميثاق التنين الأسود وحرّرت مملكة كاغيتسورو إلى الأبد.' };
                setQ('main', 2, 3);
                setQ('dragon_truth', 2, 3);
                setQ('sovereign_seals', 2, 2);
                unlockLore(sv, 'lore_true_ending');
                ctx.maxHpHeal();
                ctx.syncAtmosphere();
                addWorldEvent(sv, 'end_true', 'النهاية الحقيقية: الفجر الأبدي', 'اجتمعت أختام الأقاليم وألواح الميثاق وجرس كاسومي فقطعت لعنة التنين للأبد.');
                persist();
                sound(1600, 1.0);
                showDlg(n.n, 'يا للروعة... لم تجدّد الختم ولم ترث الظلام، بل قطعتَ جذور الكسوف إلى الأبد!', [
                  ['مشهد الفجر الأبدي', () => { closeDlg(); ctx.onEnding?.('dragon_severance'); }],
                ]);
              },
            ]);
          } else {
            choices.push([
              `[مسار سري مقفل] ينقصك: ${sec.missingLabels[0] || 'أسرار المملكة'}`,
              () =>
                showDlg(
                  n.n,
                  `يهمس الميثاق بوجود طريقٍ ثالث يقطع لعنة التنين للأبد. ما زال ينقصك:\n• ${sec.missingLabels.join('\n• ')}`,
                  [['رجوع', () => openNpcMenu(n, n.hi)]]
                ),
            ]);
          }
          const promptNote = sec.unlocked
            ? 'لقد اكتملت لديك الأختام وألواح الحقيقة وبركة جرس كاسومي! أي المصائر الثلاثة تختار؟'
            : 'لقد هوى الشوغون كاغي. الآن تقف أمام المفترق الأخير لمملكة كاغيتسورو: كيف ستنهي اللعنة؟';
          showDlg(n.n, promptNote, choices);
        },
      ]);
    } else if (n.id === 'hana' && st === 1 && (sv.found || sv.choices.ruins)) {
      opts.push([
        'أتممت المهمة: أخبار أختك ميكو',
        () => {
          const ch = sv.choices.ruins;
          if (ch === 'return_miko') {
            sv.coin += 180;
            sv.xp += 120;
            sv.gl += 1;
            apply();
            sv.qResult = { ...sv.qResult, ruins: 'أقنعت ميكو بالعودة حيّة إلى أختها هانا.' };
            setQ('ruins', 2, 3);
            addWorldEvent(sv, 'hana_reunion', 'لمّ شمل هانا وميكو', 'عادت ميكو إلى القرية وكافأتك هانا ببذرة قرعة إضافية.');
            persist();
            sound(1300, 0.6);
            openNpcMenu(n, 'ميكو عادت حيّة! لا أصدق عيني! خذ هذه البذرة المباركة للقرعة + 180 Sen.');
          } else if (ch === 'stay_miko') {
            sv.coin += 250;
            sv.iron += 3;
            sv.xp += 150;
            gain('sake', 1);
            sv.qResult = { ...sv.qResult, ruins: 'أوصلت وشاح ميكو واحترمت بقاءها في الأنقاض.' };
            setQ('ruins', 2, 3);
            persist();
            sound(1200, 0.5);
            openNpcMenu(n, 'إذن هي حية وبأمان تحرس ذكرى والدينا... شكرًا لصدقك. خذ 250 Sen وشراب المحارب.');
          } else {
            sv.choices = { ...sv.choices, ruins: 'scarf_only' };
            sv.coin += 120;
            sv.iron += 2;
            sv.xp += 80;
            sv.qResult = { ...sv.qResult, ruins: 'وجدت الوشاح الممزق فقط دون لقاء ميكو.' };
            setQ('ruins', 2, 3);
            persist();
            sound(1000, 0.4);
            openNpcMenu(n, 'هذا وشاحها... سأحتفظ به وأصلي لعودتها. خذ 120 Sen و2 حديد.');
          }
        },
      ]);
    } else if (n.id === 'ayame' && st === 1 && sv.claimed.includes('mnk')) {
      opts.push([
        'أتممت المهمة: استعدت صدى جرس كاسومي',
        () =>
          showDlg(n.n, 'عاد الجرس الفضي إلى المعبد. هل نطهّره بنور كاسومي أم تكسر ختمه الأسود؟ (تحذير: كسر الختم الأسود يغلق طريق النهاية الحقيقية نهائيًا.)', [
            [
              'طهّر الجرس (+20 صحة قصوى دائمة، دمعة تنين، 2 تعويذة حجر)',
              () => {
                sv.choices = { ...sv.choices, moon_bell: 'purify' };
                sv.bellPurify = true;
                sv.coin += 200;
                sv.xp += 160;
                gain('tear', 1);
                gain('ward', 2);
                sv.qResult = { ...sv.qResult, moon_bell: 'طهّرت جرس معبد كاسومي ونلت بركة التوازن.' };
                setQ('moon_bell', 2, 3);
                apply();
                addWorldEvent(sv, 'bell_purify', 'تطهير معبد كاسومي', 'طهّرت جرس كاسومي الفضي وعادت السكينة للمعبد.');
                persist();
                sound(1350, 0.6);
                if (checkSecretEndingProgress(sv).unlocked) ctx.onTriggerCutscene?.('cut_true_dawn_ready');
                openNpcMenu(n, 'باركك الصفاء! ازدادت صحتك القصوى وحصلت على دمعة تنين.');
              },
            ],
            [
              'اكسر الختم الأسود (+5 أرواح، +3 بارود، قوة ظلام — يغلق النهاية الحقيقية!)',
              () =>
                showDlg(
                  n.n,
                  'تحذير أخير: كسر الختم الأسود لجرس كاسومي قرار لا رجعة فيه، وسيُغلق طريق النهاية الحقيقية (الفجر الأبدي) في هذا الحفظ نهائيًا. هل أنت متأكد؟',
                  [
                    [
                      'نعم، اكسر الختم الأسود رغم إغلاق النهاية الحقيقية',
                      () => {
                        sv.choices = { ...sv.choices, moon_bell: 'dark_seal' };
                        sv.bellDark = true;
                        sv.coin += 260;
                        sv.xp += 200;
                        gain('powder', 3);
                        ctx.addSpirit(5);
                        sv.qResult = { ...sv.qResult, moon_bell: 'كسرت الختم الأسود لجرس كاسومي لاكتساب قوة إضافية.' };
                        setQ('moon_bell', 2, 3);
                        addWorldEvent(sv, 'bell_dark', 'تحرير ظل الجرس', 'استخرجت الطاقة المظلمة من جرس كاسومي لتعزيز أدواتك.');
                        persist();
                        sound(420, 0.6);
                        openNpcMenu(n, 'طاقة مخيفة تتدفق إلى ذراعك الاصطناعية... استخدمها بحذر.');
                      },
                    ],
                    ['تراجع لاختيار تطهير الجرس', () => openNpcMenu(n, n.hi)],
                  ]
                ),
            ],
          ]),
      ]);
    } else if (n.id === 'kenji' && st === 1 && sv.oni) {
      opts.push([
        'أتممت المهمة: سقط العملاق غورو',
        () =>
          showDlg(n.n, 'ارتاح العملاق أخيرًا من جنون التعفّن. كيف تريد مكافأتك؟', [
            [
              'خذ عدة الصياد (300 Sen، 3 خشب حديدي، 2 قنبلة دخان)',
              () => {
                sv.choices = { ...sv.choices, giant_hunt: 'spear_gift' };
                sv.coin += 300;
                sv.xp += 180;
                gain('wood', 3);
                gain('bomb', 2);
                sv.qResult = { ...sv.qResult, giant_hunt: 'تلقيت عدة الصياد ومكافأة Sen وخشب حديدي.' };
                setQ('giant_hunt', 2, 3);
                persist();
                sound(1200, 0.5);
                openNpcMenu(n, 'استفد من هذه العدة في مطاردتك الكبرى.');
              },
            ],
            [
              'كرّم روح غورو (تثبيت إضافي للتوازن، 4 حديد، 250 خبرة)',
              () => {
                sv.choices = { ...sv.choices, giant_hunt: 'totem_spirit' };
                sv.totemBless = true;
                sv.iron += 4;
                sv.xp += 250;
                sv.qResult = { ...sv.qResult, giant_hunt: 'كرّمت روح العملاق غورو ونلت بركة الثبات.' };
                setQ('giant_hunt', 2, 3);
                addWorldEvent(sv, 'goro_honor', 'تكريم روح غورو', 'كرّمت روح العملاق غورو فنلت ثباتًا إضافيًا.');
                persist();
                sound(900, 0.6);
                openNpcMenu(n, 'ستظل روح الغابة تحمي توازنك في المعارك.');
              },
            ],
          ]),
      ]);
    } else if (n.id === 'sadao' && st === 1 && sv.storyItems.includes('guard_ledger') && sv.claimed.includes('cap')) {
      opts.push([
        'سلّم سجل الحرس السري إلى ساداو',
        () => {
          sv.choices = { ...sv.choices, spy_network: 'sadao' };
          sv.coin += 350;
          sv.xp += 200;
          gain('bomb', 3);
          gain('silk', 3);
          sv.qResult = { ...sv.qResult, spy_network: 'سلّمت سجل الحرس السري إلى المنبوذ ساداو.' };
          setQ('spy_network', 2, 3);
          addWorldEvent(sv, 'ledger_sadao', 'صفقة ساداو', 'سلّمت وثائق الحرس السرية لساداو مقابل مال وأدوات تسلل.');
          persist();
          sound(1200, 0.5);
          openNpcMenu(n, 'صفقة رابحة! بهذه الوثائق لن تقوم للحرس قائمة. خذ 350 Sen و3 قنابل و3 حرير.');
        },
      ]);
    } else if (n.id === 'takeda' && qs('spy_network') === 1 && sv.storyItems.includes('guard_ledger') && sv.claimed.includes('cap')) {
      opts.push([
        'سلّم سجل الحرس السري إلى تاكيدا (طريق بديل)',
        () => {
          sv.choices = { ...sv.choices, spy_network: 'takeda' };
          sv.iron += 5;
          sv.mat += 1;
          sv.xp += 240;
          sv.qResult = { ...sv.qResult, spy_network: 'سلّمت سجل الحرس إلى تاكيدا لتبرئة المنشقين.' };
          setQ('spy_network', 2, 3);
          addWorldEvent(sv, 'ledger_takeda', 'عدالة تاكيدا', 'فضلت تسليم سجل الحرس لتاكيدا الجريح فكافأك بفولاذ القمر.');
          persist();
          sound(1350, 0.6);
          openNpcMenu(n, 'هذا الدليل يبرئ جنودي المخلصين! خذ 5 حديد وقطعة فولاذ القمر.');
        },
      ]);
    } else if (n.id === 'rin' && st === 1 && dualKills() > (sv.dualBase || 0)) {
      opts.push([
        'أتممت المهمة: سقط ذو السيفين',
        () => {
          const stealthy = sv.bladeStealthHit;
          sv.choices = { ...sv.choices, blade: stealthy ? 'shinobi_way' : 'honor_duel' };
          if (stealthy) {
            sv.coin += 150;
            sv.xp += 150;
            gain('kunai', 4);
            gain('silk', 2);
            sv.qResult = { ...sv.qResult, blade: 'أنهيتها بأسلوب الشينوبي (خناجر رمي + حرير).' };
          } else {
            sv.coin += 240;
            sv.iron += 3;
            sv.xp += 160;
            gain('sake', 1);
            sv.qResult = { ...sv.qResult, blade: 'حسمتها بمبارزة ساموراي شريفة (+Sen وحديد).' };
          }
          setQ('blade', 2, 3);
          persist();
          sound(1300, 0.5);
          openNpcMenu(
            n,
            stealthy
              ? 'أسلوب شينوبي بارع! تفضل 4 خناجر رمي، 2 حرير، و150 Sen.'
              : 'مبارزة تليق بالساموراي! خذ 240 Sen، 3 حديد، وشراب المحارب.'
          );
        },
      ]);
    } else if (n.id === 'takeda' && st === 1 && sv.door) {
      opts.push([
        'أتممت المهمة: فتحت البوابة الداخلية لحصن تيتسوموري',
        () => {
          sv.coin += 120;
          sv.iron += 2;
          sv.xp += 120;
          sv.qResult = { ...sv.qResult, gate: 'فُتحت البوابة الداخلية لحصن تيتسوموري ليعبر المحاصرون.' };
          setQ('gate', 2, 2);
          persist();
          sound(1250, 0.5);
          openNpcMenu(n, 'سمعت صرير البوابة الحديدية! شكرًا لك: خذ 120 Sen و2 حديد و120 خبرة.');
        },
      ]);
    }

    if ((n.id === 'takeda' || n.id === 'tsune') && qs('citadel_oath') !== 2) {
      const capDone = ['mb_gate', 'mb_east', 'mb_north', 'cap'].filter((id) => sv.claimed.includes(id)).length;
      if (capDone >= 3) {
        opts.push([
          'أتممت المهمة: تأمين طرق حصن تيتسوموري',
          () => {
            sv.coin += 320;
            sv.iron += 4;
            sv.xp += 220;
            gain('powder', 2);
            sv.qResult = { ...sv.qResult, citadel_oath: 'أُسقط ثلاثة من قادة الحامية وأُمّنت طرق حصن تيتسوموري.' };
            setQ('citadel_oath', 2, 2);
            addWorldEvent(sv, 'citadel_oath_done', 'تحرير طرق تيتسوموري', 'أُبلغ تاكيدا وتسونه بتأمين طرق الحصن بعد سقوط قادة الحامية.');
            persist();
            sound(1250, 0.55);
            openNpcMenu(n, 'أحسنت! انفتح طريق الإمداد بين أوكيبا وتيتسوموري. خذ 320 Sen و4 حديد و2 بارود.');
          },
        ]);
      }
    }

    if (n.id === 'takeda' && qs('gate') === 2 && sv.choices.takeda_aid !== 'helped') {
      opts.push([
        'قدّم لتاكيدا كرة أرز ليساعده على الشفاء',
        () => {
          sv.choices = { ...sv.choices, takeda_aid: 'helped' };
          gain('rice', -1);
          sv.xp += 60;
          addWorldEvent(sv, 'takeda_rice', 'عطف على تاكيدا', 'شاركت كرة أرز مع تاكيدا، وأوصى الحداد تسونه بمكافأتك.');
          persist();
          sound(950, 0.4);
          openNpcMenu(n, 'شكرًا لك يا أخي... أخبر الحداد تسونه بأنك ساعدتني وسيكافئك.');
        },
        qty('rice') < 1,
      ]);
    }

    if (n.id === 'miko') {
      opts.push(['تحدث عن عودتها لأختها هانا', () => handleMikoDialogue(n)]);
    }

    if (n.gift && !sv.npcGift.includes(n.gift.id) && n.gift.cond(sv)) {
      const g = n.gift;
      opts.push([
        `استلم هدية: ${g.label}`,
        () => {
          sv.npcGift = [...sv.npcGift, g.id];
          if (g.id === 'tsune_takeda_reward') {
            sv.iron += 2;
            gain('bomb', 1);
          } else if (g.id === 'ayame_ward') {
            gain('ward', 1);
          } else if (g.id === 'kenji_kunai') {
            gain('kunai', 2);
          } else if (g.id === 'sadao_salt') {
            gain('salt', 1);
          } else if (g.id === 'haruki_sake') {
            gain('sake', 1);
          }
          persist();
          sound(1100, 0.4);
          openNpcMenu(n, `تفضل: ${g.label}.`);
        },
      ]);
    }

    if (n.shop) {
      opts.push(['اشترِ', () => renderShop(n, false)], ['بِع', () => renderShop(n, true)]);
    }

    // Dedicated NPC Prosthetic Tool Quests (5 unlockable tools tied to authentic existing NPCs)
    for (const qId of TOOL_QUEST_IDS) {
      const toolIdx = QUEST_TO_TOOL_IDX[qId];
      const spec = getToolUnlockSpec(toolIdx);
      if (spec.npcId !== n.id) continue;
      const tqState = qs(qId);
      const qDef = QUESTS[qId];
      if (!qDef || tqState === 2 || isToolUnlocked(sv, toolIdx)) continue;
      if (tqState === 0) {
        opts.push([
          `مهمة أداة خاصة: ${qDef.name}`,
          () => {
            setQ(qId, 1, 1);
            persist();
            sound(980, 0.28);
            openNpcMenu(n, `${qDef.summary}\nالهدف الحالي: ${qDef.goal(sv)[0]}`);
          },
        ]);
      } else if (isToolQuestComplete(sv, qId as ToolQuestId)) {
        opts.push([
          `أتممت المهمة: استلم ${spec.name}`,
          () => {
            const res = completeToolQuest(sv, qId as ToolQuestId);
            if (res.ok) {
              if (qId === 'tool_axe') {
                sv.coin += 120;
                sv.iron += 2;
                sv.xp += 140;
              } else if (qId === 'tool_raven') {
                sv.coin += 180;
                gain('silk', 2);
                sv.xp += 180;
              } else if (qId === 'tool_sabimaru') {
                sv.coin += 200;
                sv.iron += 3;
                sv.xp += 200;
              } else if (qId === 'tool_spear') {
                sv.coin += 200;
                gain('wood', 2);
                sv.xp += 200;
              } else if (qId === 'tool_abduction') {
                sv.coin += 260;
                sv.mat += 1;
                sv.xp += 240;
              }
              addWorldEvent(sv, `unlock_tool_${toolIdx}`, `أداة ذراع جديدة: ${spec.name}`, res.message);
              apply();
              persist();
              sound(1360, 0.55);
              say(res.message, 2.6);
              openNpcMenu(n, `${res.message}`);
            } else {
              openNpcMenu(n, res.message);
            }
          },
        ]);
      } else {
        opts.push([
          `هدف «${spec.questName}»: ${qDef.goal(sv)[0]}`,
          () => openNpcMenu(n, `${qDef.summary}\nالهدف الحالي: ${qDef.goal(sv)[0]}`),
        ]);
      }
    }

    // Dedicated NPC Combat Art training & quest unlocks
    for (const artSpec of CombatArtsUnlockManager.getNpcOffers(n.id)) {
      if (isCombatArtUnlocked(sv, artSpec.artId)) continue;
      const chk = canCompleteNpcCombatArtTraining(sv, n.id, artSpec.artId);
      const label = chk.ready
        ? `[تدريب تقنية] تعلّم «${artSpec.name}» (جاهز!)`
        : `[تدريب تقنية] ${artSpec.name} (تقدم المتطلبات)`;
      opts.push([
        label,
        () => {
          if (!chk.ready) {
            openNpcMenu(n, `${artSpec.conditionText}\n${chk.reason}`);
            return;
          }
          const res = completeNpcCombatArtTraining(sv, n.id, artSpec.artId);
          if (res.ok) {
            addWorldEvent(sv, `unlock_art_${artSpec.artId}`, `تقنية قتال جديدة: ${artSpec.name}`, res.message);
            apply();
            persist();
            sound(1360, 0.55);
            say(res.message, 2.6);
            openNpcMenu(n, res.message);
          } else {
            openNpcMenu(n, res.message);
          }
        },
      ]);
    }

    if (n.id === 'sadao' && !isNinjutsuUnlocked(sv, 'puppeteer')) {
      const pupSt = getNinjutsuUIStatus(sv, 'puppeteer');
      opts.push([
        pupSt.canUnlock
          ? `[نينجوتسو] تعلّم «${pupSt.noticeTitle}» (جاهزة للفتح!)`
          : `[نينجوتسو] تقنية الدمية (${pupSt.state === 'in_progress' ? 'قيد التقدم' : 'مقفلة'})`,
        () => {
          if (!pupSt.canUnlock) {
            openNpcMenu(n, `${pupSt.noticeCondition}\n${pupSt.noticeStatus}`);
            return;
          }
          const res = unlockNinjutsu(sv, 'puppeteer', {
            sourceId: 'spy_network',
            sourceName: 'مهمة المنبوذ ساداو — أسرار الحرس الأحمر',
            autoEquip: !sv.ninjutsuCur,
          });
          if (res.ok) {
            addWorldEvent(sv, 'unlock_ninjutsu_puppeteer', 'تقنية نينجوتسو جديدة: تقنية الدمية', res.message);
            apply();
            persist();
            sound(1360, 0.55);
            say(res.message, 2.6);
            openNpcMenu(n, `لقد أثبتَّ براعتك في الاختراق وإسقاط رايدن. إليك سر «تقنية الدمية»: حوّل أعداءك إلى حلفاء من الظلال!`);
          } else {
            openNpcMenu(n, res.message);
          }
        },
      ]);
    }

    const foundSpot = SECRET_QUEST_SPOTS.find(
      (sp) => (sp.npcId === n.id || (n.id === 'miko' && sp.id === 'spot_hana_memorial')) && sv.visitedSpots.includes(sp.id)
    );
    if (foundSpot) {
      opts.push([`عن الموقع السري: ${foundSpot.name}`, () => openNpcMenu(n, foundSpot.npcLine)]);
    }

    const bossNote = getBossReaction(n);
    if (bossNote) {
      opts.push(['أخبار الزعماء والوادي', () => openNpcMenu(n, bossNote)]);
    }

    opts.push(['قصتك ومهمتك هنا', () => openNpcMenu(n, n.story)]);

    const wKey = `wi_${n.id}` as keyof NpcDef;
    const fKey = `fi_${n.id}` as keyof NpcDef;
    opts.push([
      'حدّثني عن المكان',
      () => {
        const idx = (((n as unknown as Record<string, number>)[wKey] ?? -1) + 1) % n.world.length;
        (n as unknown as Record<string, number>)[wKey] = idx;
        openNpcMenu(n, n.world[idx]);
      },
    ]);
    opts.push([
      'ماذا تعرف عن الأعداء؟',
      () => {
        const idx = (((n as unknown as Record<string, number>)[fKey] ?? -1) + 1) % n.foe.length;
        (n as unknown as Record<string, number>)[fKey] = idx;
        openNpcMenu(n, n.foe[idx]);
      },
    ]);
    opts.push(['وداعًا', closeDlg]);

    showDlg(`${n.n} — ${n.role}`, text, opts);
  }

  function renderQuestLog() {
    const body = $('qlogBody');
    const tabs = $('qlogTabs');
    tabs.innerHTML = (
      [
        ['all', 'الكل'],
        ['active', 'النشطة'],
        ['done', 'المكتملة'],
      ] as const
    )
      .map(([k, lbl]) => `<button data-qf="${k}" class="${qFilter === k ? 'on' : ''}">${lbl}</button>`)
      .join('');

    const entries = Object.values(QUESTS).filter((q) => {
      const st = qs(q.id);
      if (qFilter === 'active') return st === 1;
      if (qFilter === 'done') return st === 2;
      return true;
    });

    if (!entries.length) {
      body.innerHTML = '<article class="still"><b>لا توجد مهام في هذا القسم بعد</b><span>تحدث إلى سكان الوادي والرهبان لاكتشاف المهام.</span></article>';
      return;
    }

    body.innerHTML = entries
      .map((q) => {
        const st = qs(q.id);
        const stageIdx = Math.max(1, sv.qStage[q.id] || 1);
        const statusLabel = st === 2 ? 'مكتملة' : st === 1 ? `نشطة · المرحلة ${Math.min(stageIdx, q.stages.length)}/${q.stages.length}` : 'غير مبدوءة';
        const [goalText] = q.goal(sv);
        const resultText = sv.qResult[q.id];
        const stagesHtml =
          st === 0
            ? `<small>ابدأ المهمة بالتحدث إلى: ${escapeHtml(q.giver)} (${escapeHtml(q.region)})</small>`
            : `<ul class="qsteps">${q.stages
                .map((s, idx) => {
                  const done = st === 2 || idx + 1 < stageIdx;
                  const cur = st === 1 && idx + 1 === stageIdx;
                  return `<li class="${done ? 'done' : cur ? 'cur' : ''}">${done ? '✓' : cur ? '◆' : '○'} <b>${escapeHtml(s.title)}</b> — ${escapeHtml(s.desc)}</li>`;
                })
                .join('')}</ul>`;

        return `<article class="qcard ${st === 2 ? 'got' : ''}">
          <div class="qhead"><b>${escapeHtml(q.name)}</b><span>${escapeHtml(statusLabel)}</span></div>
          <small class="qmeta">${escapeHtml(q.giver)} · ${escapeHtml(q.region)}</small>
          <p class="qdesc">${escapeHtml(q.summary)}</p>
          ${st === 1 ? `<div class="qgoal">الهدف الحالي: ${escapeHtml(goalText)}</div>` : ''}
          ${resultText ? `<div class="qres">النتيجة والقرار: ${escapeHtml(resultText)}</div>` : ''}
          ${stagesHtml}
          ${st === 1 ? `<div class="qact"><button data-track="${escapeHtml(q.id)}">تتبّع على البوصلة</button></div>` : ''}
        </article>`;
      })
      .join('');
  }

  function renderLoreLog() {
    const body = $('loreBody');
    const tabs = $('loreTabs');
    const worldCount = LORE_ENTRIES.filter((l) => l.cat === 'world' && sv.lore.includes(l.id)).length;
    const worldTotal = LORE_ENTRIES.filter((l) => l.cat === 'world').length;
    const charCount = LORE_ENTRIES.filter((l) => l.cat === 'chars' && sv.lore.includes(l.id)).length;
    const charTotal = LORE_ENTRIES.filter((l) => l.cat === 'chars').length;

    tabs.innerHTML = (
      [
        ['world', `تاريخ العالم (${worldCount}/${worldTotal})`],
        ['chars', `الشخصيات (${charCount}/${charTotal})`],
        ['regions', `المناطق (${sv.regionDone.length}/${REGION_GOALS.length})`],
        ['events', `الأحداث (${sv.events.length})`],
      ] as const
    )
      .map(([k, lbl]) => `<button data-lt="${k}" class="${loreTab === k ? 'on' : ''}">${lbl}</button>`)
      .join('');

    if (loreTab === 'regions') {
      const visible = REGION_GOALS.filter((g) => !g.secret || sv.seen.includes(g.id));
      const hiddenSecretCount = REGION_GOALS.filter((g) => g.secret && !sv.seen.includes(g.id)).length;
      const mibuUnlocked = sv.keys.includes('key_mibu_breath');

      const summaryHeader = `<div class="qres" style="margin-bottom:10px">تماثيل النحّات: ${sv.shr.length}/${IDOL_DEFS.length} · مواقع المهام السرية: ${sv.visitedSpots.length}/${SECRET_QUEST_SPOTS.length} · تقنية تنفس ميبو: ${mibuUnlocked ? 'مفتوحة ∞' : 'غير مكتسبة (براري ميزوناري)'}</div>`;

      body.innerHTML =
        summaryHeader +
        visible
          .map((g) => {
            const p = getRegionProgress(sv, g);
            const visited = sv.seen.includes(g.id);
            const shDone = g.shrines.filter((i) => sv.shr.includes(i)).length;
            const boDone = g.bosses.filter((b) => sv.claimed.includes(b) || (b === 'boss' && sv.boss) || (b === 'oni' && sv.oni)).length;
            const chDone = g.chests.filter((c) => sv.chests.includes(c)).length;
            const itDone = g.items.filter((i) => sv.got.includes(i)).length;
            const stDone = g.storyItems.filter((s) => sv.storyItems.includes(s)).length;
            const grapCount = GRAPPLE_POINTS.filter((gpItem) => gpItem.regionId === g.id).length;
            const regionSpots = SECRET_QUEST_SPOTS.filter((sp) => sp.regionId === g.id);
            const regionIdols = g.shrines.map((idx) => IDOL_DEFS[idx]?.name).filter(Boolean);
            const exp = REGION_EXPLORATION[g.id];

            const parts: string[] = [
              `الزيارة: ${visited ? '✓' : '○'}`,
              ...(g.shrines.length ? [`التماثيل: ${shDone}/${g.shrines.length}`] : []),
              ...(g.bosses.length ? [`المواجهات: ${boDone}/${g.bosses.length}`] : []),
              ...(g.chests.length ? [`الصناديق: ${chDone}/${g.chests.length}`] : []),
              ...(g.items.length ? [`الأسرار: ${itDone}/${g.items.length}`] : []),
              ...(g.storyItems.length ? [`آثار القصة: ${stDone}/${g.storyItems.length}`] : []),
              ...(grapCount ? [`خطاف: ${grapCount}`] : []),
            ];

            const details: string[] = [];
            if (regionIdols.length) details.push(`<b>تماثيل النحّات:</b> ${regionIdols.join(' · ')}`);
            if (exp?.connectedTo.length) details.push(`<b>المناطق المتصلة:</b> ${exp.connectedTo.join(' · ')}`);
            if (exp?.shortcutsText.length) details.push(`<b>الممرات والاختصارات:</b> ${exp.shortcutsText.join(' · ')}`);
            if (exp?.mibuText) details.push(`<b>تقنية تنفس ميبو:</b> ${exp.mibuText}`);
            if (regionSpots.length) {
              const spotLabels = regionSpots.map((sp) =>
                sv.visitedSpots.includes(sp.id)
                  ? `${sp.name} (${sp.npcName}) ✓`
                  : `موقع سري مرتبط بمهمة ${sp.npcName}`
              );
              details.push(`<b>أسرار الشخصيات:</b> ${spotLabels.join(' · ')}`);
            }
            if (exp?.encountersText.length) details.push(`<b>المواجهات:</b> ${exp.encountersText.join(' · ')}`);
            if (exp?.secretsText.length) details.push(`<b>المقتنيات:</b> ${exp.secretsText.join(' · ')}`);

            const roleLine = REGION_LORE_ROLES[g.id];
            return `<article class="qcard ${p.complete ? 'got' : ''}">
              <div class="qhead"><b>${g.name}${g.secret ? ' ★ (سرية)' : ''}</b><span>${p.complete ? 'مكتملة 100٪ ✓' : `${p.done}/${p.total}`}</span></div>
              <small class="qmeta">${parts.join(' · ')}</small>
              ${roleLine ? `<p class="qdesc" style="color:#f0d9a3;margin:5px 0 3px"><b>دورها في القصة:</b> ${roleLine}</p>` : ''}
              ${details.length ? `<div class="qdesc" style="display:grid;gap:3px;margin:6px 0;font-size:12px;line-height:1.5">${details.map((line) => `<span>${line}</span>`).join('')}</div>` : ''}
              <div class="${p.complete ? 'qres' : 'qgoal'}">${p.complete ? 'تم استلام المكافأة: ' : 'مكافأة الاكتمال: '}${g.rewardText}</div>
            </article>`;
          })
          .join('') +
        (hiddenSecretCount
          ? `<article class="qcard"><div class="qhead"><b>مناطق سرية مخفية</b><span>${hiddenSecretCount} متبقية</span></div><p class="qdesc">توجد ${hiddenSecretCount} مناطق سرية لا تظهر على الخريطة قبل اكتشافها. ابحث عن الأختام والجسور الخفية ونقاط الخطاف والنفق المائي بتقنية تنفس ميبو.</p></article>`
          : '');
      return;
    }

    if (loreTab === 'events') {
      const endId = (sv.endingReached || sv.choices?.main_end) as EndingId | undefined;
      const endBanner = endId && ENDINGS[endId]
        ? `<div class="qres" style="margin-bottom:10px">النهاية المحقّقة: <b>${escapeHtml(ENDINGS[endId].title)}</b></div>`
        : '';
      const sec = checkSecretEndingProgress(sv);
      const secLine = `<div class="qgoal" style="margin-bottom:10px">حالة النهاية السرية: ${sec.unlocked ? 'مفتوحة الآن عند الراهب إنشين ★' : `أختام ${sec.seals}/${sec.sealsReq} · ألواح ${sec.tabletsFound.length}/3 · جرس كاسومي: ${sec.bellPurified ? 'مطهّر ✓' : 'غير مطهّر'}`}</div>`;
      const choicesList = Object.entries(sv.choices);
      const choiceHtml = choicesList.length
        ? `<div class="qres" style="margin-bottom:10px">القرارات المسجلة: ${choicesList
            .map(([k, v]) => `${escapeHtml(QUESTS[k]?.name || k)}: ${escapeHtml(v)}`)
            .join(' · ')}</div>`
        : '';
      if (!sv.events.length) {
        body.innerHTML = endBanner + secLine + choiceHtml + '<article class="still"><b>لا توجد أحداث مسجلة بعد</b><span>تقدّمك في المهام وهزيمة الزعماء والقرارات ستُحفظ هنا.</span></article>';
        return;
      }
      body.innerHTML =
        endBanner +
        secLine +
        choiceHtml +
        sv.events
          .map(
            (ev) => `<article class="qcard got">
            <div class="qhead"><b>${escapeHtml(ev.title)}</b><span>${escapeHtml(ev.time)}</span></div>
            <p class="qdesc">${escapeHtml(ev.detail)}</p>
          </article>`
          )
          .join('');
      return;
    }

    const list = LORE_ENTRIES.filter((l) => l.cat === loreTab);
    const factionsCard =
      loreTab === 'world'
        ? `<article class="qcard got"><div class="qhead"><b>قوى مملكة كاغيتسورو الثلاث</b><span>الأختام: ${countRegionalSeals(sv.keys || [])}/9</span></div><div class="qdesc" style="display:grid;gap:6px">${KINGDOM_FACTIONS.map((f) => `<span><b>${escapeHtml(f.name)}</b> (${escapeHtml(f.role)}) — ${escapeHtml(f.summary)}</span>`).join('')}</div></article>`
        : '';
    body.innerHTML =
      factionsCard +
      list
        .map((l) => {
          const open = sv.lore.includes(l.id);
          return `<article class="qcard ${open ? 'got' : ''}">
          <div class="qhead"><b>${open ? escapeHtml(l.title) : 'سجل مغلق ؟'}</b><span>${open ? escapeHtml(l.subtitle) : 'مقفل'}</span></div>
          <p class="qdesc">${open ? escapeHtml(l.text) : `تلميح الاكتشاف: ${escapeHtml(l.unlockHint)}`}</p>
        </article>`;
        })
        .join('');
  }

  function openQuestLog(v: boolean) {
    if (v) {
      closeAllPanels();
      setPaused(true);
      $('qlog').hidden = false;
      renderQuestLog();
    } else {
      $('qlog').hidden = true;
      setPaused(false);
    }
  }

  function openLoreLog(v: boolean) {
    if (v) {
      closeAllPanels();
      setPaused(true);
      $('lore').hidden = false;
      renderLoreLog();
    } else {
      $('lore').hidden = true;
      setPaused(false);
    }
  }

  $('qlog').onclick = (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.id === 'qlogClose') return openQuestLog(false);
    const qf = b.dataset.qf as 'all' | 'active' | 'done' | undefined;
    if (qf) {
      qFilter = qf;
      renderQuestLog();
    }
    const trackId = b.dataset.track;
    if (trackId) {
      ctx.setTrackId(trackId);
      say(`تتبّع: ${QUESTS[trackId].name}`, 1.2);
      openQuestLog(false);
    }
  };

  $('lore').onclick = (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.id === 'loreClose') return openLoreLog(false);
    const lt = b.dataset.lt as 'world' | 'chars' | 'events' | 'regions' | undefined;
    if (lt) {
      loreTab = lt;
      renderLoreLog();
    }
  };

  const unbindHandlers = () => {
    const qlogEl = $('qlog');
    const loreEl = $('lore');
    if (qlogEl) qlogEl.onclick = null;
    if (loreEl) loreEl.onclick = null;
  };

  return {
    openNpcMenu,
    openQuestLog,
    openLoreLog,
    closeDlg,
    setQ,
    qs,
    dualKills,
    unbindHandlers,
  };
}
