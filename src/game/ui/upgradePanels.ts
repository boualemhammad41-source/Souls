import { clamp, REG } from '../world/world';
import { SaveState, STORY_ITEMS, CHESTS, REGION_GOALS } from '../narrative/narrative';
import { BAG, TREE, NAMES, RARE_WORLD_RELICS } from '../skills/economy';
import { escapeHtml } from '../core/engineHelpers';
import {
  COMBAT_ARTS,
  COMBAT_ART_MAP,
  CombatArtId,
  CombatArtCategory,
  artLevel,
  artMaxSlots,
  artUpgradeNeed,
  slotUpgradeNeed,
} from '../skills/combatArts';
import { NINJUTSU_ARTS, NINJUTSU_MAP, NinjutsuId } from '../skills/ninjutsu';
import {
  isNinjutsuUnlocked,
  getUnlockedNinjutsu,
  getNinjutsuUIStatus,
  unlockNinjutsu,
  equipNinjutsu,
  sanitizeEquippedNinjutsu,
} from '../skills/ninjutsuUnlocks';
import {
  PROSTHETIC_TOOLS,
  PROSTHETIC_FORM_MAP,
  PROSTHETIC_SKILLS,
  BASE_TOOL_FORMS,
  getActiveToolForm,
  toolFormCost,
} from '../skills/prosthetics';
import { isToolUnlocked, getToolLockNote, getToolUnlockSpec } from '../skills/prostheticUnlocks';
import {
  CombatArtsUnlockManager,
  isCombatArtUnlocked,
  getUnlockedCombatArts,
  getCombatArtUIStatus,
  unlockCombatArtViaSkillTree,
  sanitizeCombatArtSlots,
} from '../skills/combatArtsUnlocks';
import {
  PassiveSkillsUnlockManager,
  getPassiveSkillUIStatus,
  purchasePassiveSkill,
} from '../skills/passiveSkillsUnlocks';
import { getStoryChapter } from '../skills/prostheticUnlocks';
import {
  EMBLEM_BANK_CAP,
  EMBLEM_PACK_PRICE,
  EMBLEM_PACK_SIZE,
  EMBLEM_UNIT_PRICE,
  canBuyEmblems,
  emblemRoom,
  fillCarriedPlan,
} from '../skills/emblems';

export interface UpgradePanelsContext {
  $: (id: string) => HTMLElement;
  sv: SaveState;
  me: {
    max: number;
    gmax: number;
    hp: number;
    ninjutsuReady: unknown;
  };
  itemsCount: number;
  getSpirit: () => number;
  getGourds: () => number;
  setGourds: (v: number) => void;
  getCurTool: () => number;
  setCurTool: (v: number) => void;
  isAtShrine: () => boolean;
  points: () => number;
  power: () => number;
  qty: (id: string) => number;
  beads: () => number;
  seeds: () => number;
  has: (id: string) => boolean;
  maxSp: () => number;
  canUp: (i: number) => boolean;
  payUp: (i: number) => void;
  needText: (i: number) => string;
  gain: (id: string, n: number) => void;
  gainEmblems: (n: number) => void;
  apply: () => void;
  persist: () => void;
  closeAllPanels: () => void;
  setPaused: (v: boolean) => void;
  hud: () => void;
  sound: (f: number, d: number) => void;
  say: (t: string, d?: number) => void;
}

export function createUpgradePanelsController(ctx: UpgradePanelsContext) {
  const {
    $,
    sv,
    me,
    itemsCount,
    getSpirit,
    getGourds,
    setGourds,
    getCurTool,
    setCurTool,
    isAtShrine,
    points,
    power,
    qty,
    beads,
    seeds,
    has,
    maxSp,
    canUp,
    payUp,
    needText,
    gain,
    gainEmblems,
    apply,
    persist,
    closeAllPanels,
    setPaused,
    hud,
    sound,
    say,
  } = ctx;

  let tab = 'الإحصائيات';
  let artCat: 'all' | CombatArtCategory = 'all';
  let prosthTab = 0; // 0: المهارات + نظرة عامة، 1..11: أداة محددة
  let lockNoteToolIdx: number | null = null;
  let lockNoteArtId: CombatArtId | null = null;
  let lockNoteSkillId: string | null = null;
  let lockNoteNinId: NinjutsuId | null = null;

  const row = (name: string, desc: string, label: string, off?: boolean, got?: boolean, key?: string) =>
    `<article class="${got ? 'got' : ''}"><div><b>${name}</b><small>${desc}</small></div>${
      key ? `<button data-k="${key}" ${off ? 'disabled' : ''}>${label}</button>` : `<span>${label}</span>`
    }</article>`;

  function drawTree() {
    const el = $('tree');
    const sp = points();
    const rest_ = isAtShrine();
    const note = rest_ ? '' : ' (عند معبد)';
    el.querySelector('b')!.textContent = 'نقاط المهارة ' + sp + ' · Sen ' + sv.coin;
    el.querySelector('nav')!.innerHTML = ['الإحصائيات', 'الساموراي', 'الشينوبي', 'التقنيات']
      .map((t) => `<button data-t="${t}" class="${t === tab ? 'on' : ''}">${t}</button>`)
      .join('');
    let html = '';
    if (tab === 'الإحصائيات') {
      const stat = (n: string, d: string, l: number, key: 'vit' | 'pos') =>
        row(n + ' (مستوى ' + l + '/5)', d, l < 5 ? 200 * (l + 1) + ' Sen' + note : 'مكتمل', !rest_ || l >= 5 || sv.coin < 200 * (l + 1), l >= 5, key);
      const hon = sv.honing || 0;
      const honCost = hon === 0 ? 'حديد 2، فولاذ القمر 1' : hon === 1 ? 'حديد 3، فولاذ القمر 1، جوهر القمر 1' : 'حديد 4، فولاذ القمر 1، كهرمان 1، جوهر القمر 1';
      const canHon = rest_ && hon < 3 && sv.iron >= hon + 2 && sv.mat >= 1 && (hon < 1 || qty('essence') >= 1) && (hon < 2 || qty('amber') >= 1);
      html =
        row('سيف كوسابيمارو (Kusabimaru)', 'سيفك الأساسي الوحيد. القوة من الذكريات (' + sv.atk + ') وصقل النصل (' + hon + '/3) والمهارات. ذكريات غير مستعملة: ' + sv.mem.length, Math.round(power() * 100) + '٪') +
        row('صقل كوسابيمارو (مستوى ' + hon + '/3)', 'يزيد ضرر سيف كوسابيمارو +8٪ لكل مستوى باستخدام المواد النادرة', hon < 3 ? honCost + note : 'مكتمل', !canHon, hon >= 3, 'hone') +
        stat('Vitality', 'الصحة القصوى ' + me.max + '، كل مستوى +10', sv.vit, 'vit') +
        stat('Posture', 'مقاومة كسر التوازن: كل مستوى +8٪', sv.pos, 'pos') +
        row('Prayer Necklace', 'خرز: ' + beads() + '/4 · عقود: ' + sv.neck + ' (صحة +30 وتوازن +25٪)', 'اصنع' + note, !rest_ || beads() < 4, false, 'neck') +
        row('Healing Gourd', 'الاستخدامات ' + me.gmax + ' · بذور معك: ' + seeds(), 'ازرع بذرة' + note, !rest_ || seeds() < 1, false, 'seed') +
        row('ذكريات وآثار الزعماء', `ذكريات غير مستعملة ${sv.mem.length} · آثار فريدة ${sv.uni.length} · آثار مخفية نادرة ${Object.keys(RARE_WORLD_RELICS).filter((idx) => sv.got.includes(Number(idx))).length}/${Object.keys(RARE_WORLD_RELICS).length}`, `هجوم +${sv.atk * 10}٪`) +
        row('الخبرة', 'كل 150 خبرة تمنح نقطة مهارة', String(sv.xp)) +
        row(
          'الاستكشاف والتاريخ',
          `مناطق ${sv.seen.length}/${REG.length} (مكتملة ${sv.regionDone.length}/${REGION_GOALS.length}) · صناديق ${sv.chests.length}/${CHESTS.length} · أسرار ${sv.got.length}/${itemsCount}`,
          `${sv.storyItems.length}/${STORY_ITEMS.length} آثار`
        );
    } else if (tab === 'التقنيات') {
      const maxSl = artMaxSlots(sv);
      const slots = sanitizeCombatArtSlots(sv);
      const curIdx = Math.min(sv.artCur || 0, Math.max(0, slots.length - 1));
      const slotHtml = Array.from({ length: 3 }, (_, idx) => {
        if (idx >= maxSl) {
          const need = slotUpgradeNeed(idx - 1);
          const canBuySlot = idx === maxSl && sp >= need.sp && sv.coin >= need.sen;
          return `<div class="art-slot"><b>الخانة ${idx + 1} (مقفلة)</b><small>جهّز تقنية إضافية في القتال</small>${
            idx === maxSl
              ? `<button data-slotup="1" ${canBuySlot ? '' : 'disabled'}>فتح (${need.sp} نقطة، ${need.sen} Sen)</button>`
              : `<small>افتح الخانة ${idx} أولًا</small>`
          }</div>`;
        }
        const eqId = slots[idx] as CombatArtId | undefined;
        const eqDef = eqId && isCombatArtUnlocked(sv, eqId) ? COMBAT_ART_MAP[eqId] : null;
        return `<div class="art-slot ${idx === curIdx ? 'active' : ''}"><b>الخانة ${idx + 1}${idx === curIdx ? ' · نشطة' : ''}</b><small>${
          eqDef ? `${eqDef.name} (م${artLevel(sv, eqDef.id)})` : 'فارغة'
        }</small><button data-slotsel="${idx}" ${!eqDef || idx === curIdx ? 'disabled' : ''}>${!eqDef ? 'فارغة' : idx === curIdx ? 'مفعّلة' : 'تنشيط'}</button></div>`;
      }).join('');

      const catBtns = (
        [
          ['all', 'الكل'],
          ['sword', 'تقنيات السيف'],
          ['shinobi', 'فنون الشينوبي'],
          ['air', 'تقنيات الجو'],
        ] as ['all' | CombatArtCategory, string][]
      )
        .map(([cid, clbl]) => `<button data-artcat="${cid}" class="${artCat === cid ? 'on' : ''}">${clbl}</button>`)
        .join('');

      const visibleArts = COMBAT_ARTS.filter((a) =>
        artCat === 'all' ? true : artCat === 'air' ? a.air === 'air' || a.air === 'both' : a.category === artCat
      );

      let artLockBannerHtml = '';
      if (lockNoteArtId && !isCombatArtUnlocked(sv, lockNoteArtId)) {
        const uiSt = getCombatArtUIStatus(sv, lockNoteArtId, has, sp);
        artLockBannerHtml = `<div class="art-lock-note state-${uiSt.state}" id="artLockNote" role="status">
          <div class="art-lock-note-body">
            <b>🔒 ${uiSt.noticeTitle} — ${uiSt.stateLabel}</b>
            <small>${uiSt.noticeDesc}</small>
            <small class="art-lock-cond">الشرط: ${uiSt.noticeCondition}</small>
            ${
              uiSt.progress.hasProgress
                ? `<small class="art-lock-prog-txt">${uiSt.noticeProgress}</small>
                   <div class="art-prog"><span style="width:${uiSt.progress.pct}%"></span></div>`
                : ''
            }
          </div>
          <button type="button" data-artclosenote="1" aria-label="إغلاق">×</button>
        </div>`;
      }

      const unlockedTotal = getUnlockedCombatArts(sv).length;
      const summaryLine = `<div class="art-summary-bar"><span>التقنيات المكتسبة: <b>${unlockedTotal}/${COMBAT_ARTS.length}</b></span><small>اضغط على أي تقنية مقفلة لمعرفة شرط فتحها وحالة التقدم</small></div>`;

      const listHtml = visibleArts
        .map((def) => {
          const unlocked = isCombatArtUnlocked(sv, def.id);
          const lv = unlocked ? Math.max(1, artLevel(sv, def.id)) : 0;
          const uiSt = getCombatArtUIStatus(sv, def.id, has, sp);
          const costLabel = def.stageCost
            ? `${def.stageCost} روح/مرحلة (حتى 3)`
            : def.cost
              ? `${def.cost} أرواح`
              : 'مجانية (0 أرواح)';
          const airLabel = def.air === 'air' ? 'هوائية/قفز' : def.air === 'both' ? 'أرض + جو' : 'أرضية';
          const catLabel = def.category === 'sword' ? 'سيف كوسابيمارو' : def.category === 'shinobi' ? 'فنون الشينوبي' : 'قتال جوي';

          let actsHtml = '';
          if (unlocked) {
            const need = artUpgradeNeed(def.id, lv);
            const canUpArt = lv < def.maxLv && sp >= need.sp && sv.coin >= need.sen && sv.iron >= need.iron;
            const upLabel =
              lv >= def.maxLv
                ? 'أقصى مستوى'
                : `تطوير م${lv + 1} (${need.sp} ن، ${need.sen} Sen، ${need.iron} حديد)`;
            const equipBtns = Array.from({ length: maxSl }, (_, si) => {
              const isHere = slots[si] === def.id;
              return `<button data-equip="${def.id}:${si}" ${isHere ? 'disabled' : ''}>${isHere ? `بخانة ${si + 1}` : `تجهيز #${si + 1}`}</button>`;
            }).join('');
            actsHtml = `<button data-artup="${def.id}" ${lv >= def.maxLv || !canUpArt ? 'disabled' : ''}>${upLabel}</button>${equipBtns}`;
          } else if (uiSt.canUnlockHere) {
            const spec = CombatArtsUnlockManager.SPECS[def.id];
            actsHtml = `<button data-artup="${def.id}" class="art-unlock-btn">فتح (${spec.unlockSp} نقطة)</button>
              <button type="button" data-artinfo="${def.id}" class="art-info-btn">تفاصيل</button>`;
          } else {
            actsHtml = `<button type="button" data-artinfo="${def.id}" class="art-info-btn">🔒 ${uiSt.state === 'available' ? 'جاهزة للاستلام' : 'شرط الفتح'}</button>`;
          }

          const cardStateCls = unlocked
            ? 'got art-card-unlocked'
            : `art-card-locked state-${uiSt.state}`;

          const levelsHtml = def.levelDescs
            ? `<div class="art-levels" style="margin-top:4px;display:flex;flex-direction:column;gap:2px">${def.levelDescs
                .map((txt, idx) => {
                  const lvlNum = idx + 1;
                  const activeLvl = unlocked && lv >= lvlNum;
                  const col = activeLvl ? '#9cf4b8' : '#9aa8b8';
                  const mark = activeLvl ? '✓' : '○';
                  return `<small style="color:${col}">${mark} ${txt}</small>`;
                })
                .join('')}</div>`
            : '';

          return `<article class="art-card ${cardStateCls}" ${unlocked ? '' : `data-artlockcard="${def.id}"`}>
            <div>
              <b>${unlocked ? def.name : `🔒 ${def.name}`} <span class="art-state-badge state-${uiSt.state}">${uiSt.badgeText}</span></b>
              <small>${catLabel} · ${def.tag} · ${costLabel} · ${airLabel}</small>
              <small>${def.desc}</small>
              ${levelsHtml}
              ${
                unlocked
                  ? `<small style="color:#e0b868">${def.tactic}</small>`
                  : `<small class="art-cond-hint">${uiSt.noticeCondition}</small>
                     ${
                       uiSt.progress.hasProgress && (uiSt.state === 'in_progress' || uiSt.state === 'available')
                         ? `<div class="art-prog-wrap"><small>${uiSt.noticeProgress}</small><div class="art-prog"><span style="width:${uiSt.progress.pct}%"></span></div></div>`
                         : ''
                     }`
              }
            </div>
            <div class="art-acts">
              ${actsHtml}
            </div>
          </article>`;
        })
        .join('');

      const activeNin = sanitizeEquippedNinjutsu(sv);
      const unlockedNinCount = getUnlockedNinjutsu(sv).length;

      let ninLockBannerHtml = '';
      if (lockNoteNinId && !isNinjutsuUnlocked(sv, lockNoteNinId)) {
        const nSt = getNinjutsuUIStatus(sv, lockNoteNinId);
        ninLockBannerHtml = `<div class="art-lock-note nin-lock-note state-${nSt.state}" id="ninLockNote" role="status">
          <div class="art-lock-note-body">
            <b>🔒 ${nSt.noticeTitle} — ${nSt.stateLabel}</b>
            <small>${nSt.noticeShortDesc}</small>
            <small>التأثير: ${nSt.noticeEffect}</small>
            <small class="art-lock-cond">شرط الحصول: ${nSt.noticeCondition}</small>
            <small class="art-lock-prog-txt">الحالة: ${nSt.noticeStatus}</small>
            <div class="art-prog"><span style="width:${nSt.progress.pct}%"></span></div>
          </div>
          <button type="button" data-ninclosenote="1" aria-label="إغلاق">×</button>
        </div>`;
      }

      const ninHtml = NINJUTSU_ARTS.map((def) => {
        const st = getNinjutsuUIStatus(sv, def.id);
        const got = st.state === 'unlocked';
        const isEq = got && activeNin === def.id;
        const meta = sv.ninjutsuUnlockMeta?.[def.id];
        const actHtml = got
          ? `<button data-nineq="${def.id}" ${isEq ? 'disabled' : ''}>${isEq ? 'مفعّلة الآن' : 'تفعيل'}</button>`
          : st.canUnlock
            ? `<button data-ninclaim="${def.id}" class="art-unlock-btn">فتح التقنية</button>
               <button type="button" data-nininfo="${def.id}" class="art-info-btn">تفاصيل</button>`
            : `<button type="button" data-nininfo="${def.id}" class="art-info-btn">🔒 ${st.state === 'in_progress' ? 'تقدّم الشرط' : 'شرط الفتح'}</button>`;
        const cardCls = got ? 'got nin-card-unlocked' : `nin-card-locked state-${st.state}`;
        return `<article class="nin-card ${cardCls}" ${got ? '' : `data-ninlockcard="${def.id}"`}>
          <div>
            <b>${got ? `${def.kanji} ${def.name}` : `🔒 ${def.kanji} ${def.name}`} <span class="art-state-badge nin-state-badge state-${st.state}">${st.badgeText}</span></b>
            <small>نينجوتسو · ${def.tag} · ${def.cost} أرواح</small>
            <small>${def.desc}</small>
            ${
              got
                ? `<small style="color:#e0b868">${meta ? `المصدر: ${meta.sourceName} · ` : ''}${def.tactic}</small>`
                : `<small class="art-cond-hint">${st.noticeCondition}</small>
                   <div class="art-prog-wrap"><small>${st.noticeStatus}</small><div class="art-prog"><span style="width:${st.progress.pct}%"></span></div></div>`
            }
          </div>
          <div class="art-acts">${actHtml}</div>
        </article>`;
      }).join('');

      const ninHead = `<div class="art-slots" style="margin-top:12px"><div class="art-slot active" style="grid-column:1/-1"><b>فنون النينجوتسو (${unlockedNinCount}/${NINJUTSU_ARTS.length} · بعد الضربة القاضية)</b><small>${activeNin ? `المجهّزة: ${NINJUTSU_MAP[activeNin].kanji} ${NINJUTSU_MAP[activeNin].name} (⚡${NINJUTSU_MAP[activeNin].cost})` : 'لا توجد تقنية نينجوتسو مفعّلة بعد · اضغط على أي تقنية مقفلة لمعرفة شرط فتحها'}</small></div></div>`;
      html =
        `<div class="art-slots">${slotHtml}</div><div class="art-cats">${catBtns}</div>` +
        summaryLine +
        artLockBannerHtml +
        listHtml +
        ninHead +
        ninLockBannerHtml +
        ninHtml;
    } else {
      const skillsList = TREE[tab] || TREE.الساموراي;
      const ownedInTab = skillsList.filter(([id]) => has(id)).length;
      const branchSummary = `<div class="art-summary-bar"><span>مهارات ${tab} المكتسبة: <b>${ownedInTab}/${skillsList.length}</b></span><small>الفصل الحالي ${getStoryChapter(sv)} · اضغط على أي مهارة مقفلة لمعرفة شروطها</small></div>`;

      let skillLockBannerHtml = '';
      if (lockNoteSkillId && PassiveSkillsUnlockManager.isSkillId(lockNoteSkillId) && !has(lockNoteSkillId)) {
        const st = getPassiveSkillUIStatus(sv, lockNoteSkillId, sp);
        skillLockBannerHtml = `<div class="art-lock-note sk-lock-note state-${st.state}" id="skillLockNote" role="status">
          <div class="art-lock-note-body">
            <b>🔒 ${st.noticeTitle} — ${st.stateLabel}</b>
            <small>التأثير: ${st.noticeEffect}</small>
            <small class="art-lock-cond">شرط الفتح: ${st.noticeCondition}</small>
            <small>المهارات السابقة: ${st.noticePrereq} · المطلوب: ${st.noticeSp}</small>
            ${
              st.progress.hasProgress
                ? `<small class="art-lock-prog-txt">التقدم: ${st.noticeProgress}</small>
                   <div class="art-prog"><span style="width:${st.progress.pct}%"></span></div>`
                : ''
            }
          </div>
          <button type="button" data-skclosenote="1" aria-label="إغلاق">×</button>
        </div>`;
      }

      const cardsHtml = skillsList
        .map(([id, n, d, c, req]) => {
          const st = getPassiveSkillUIStatus(sv, id, sp);
          const got = st.state === 'purchased';
          const reqName = req ? Object.values(TREE).flat().find((x) => x[0] === req)?.[1] || req : '';
          const actBtn = got
            ? `<button type="button" class="sk-done-btn" disabled>✓ مكتسبة</button>`
            : st.canPurchase
              ? `<button data-k="${id}" class="sk-buy-btn">شراء (${c} نقطة)</button>`
              : `<button type="button" data-skinfo="${id}" class="sk-lock-btn state-${st.state}">${st.buttonText}</button>`;
          return `<article class="skill-card ${got ? 'got' : ''} state-${escapeHtml(st.state)}" ${got ? '' : `data-sklockcard="${escapeHtml(id)}"`}>
            <div>
              <b>${got ? escapeHtml(n) : `🔒 ${escapeHtml(n)}`} <span class="skill-badge state-${escapeHtml(st.state)}">${escapeHtml(st.badgeText)}</span></b>
              <small>${escapeHtml(d)}${reqName ? ` · تتطلب: ${escapeHtml(reqName)}` : ''} · (${c} نقطة)</small>
              ${
                !got
                  ? `<small class="art-cond-hint">${escapeHtml(st.noticeCondition)}</small>
                     ${
                       st.progress.hasProgress && (st.state === 'in_progress' || st.state === 'locked')
                         ? `<div class="art-prog-wrap"><small>${escapeHtml(st.noticeProgress)}</small><div class="art-prog"><span style="width:${st.progress.pct}%"></span></div></div>`
                         : ''
                     }`
                  : ''
              }
            </div>
            <div class="art-acts">${actBtn}</div>
          </article>`;
        })
        .join('');
      html = branchSummary + skillLockBannerHtml + cardsHtml;
    }
    el.querySelector('main')!.innerHTML = html;
  }

  function openTree(v: boolean, forceTab?: string) {
    if (v) {
      if (forceTab) tab = forceTab;
      if (!['الإحصائيات', 'الساموراي', 'الشينوبي', 'التقنيات'].includes(tab)) tab = 'الإحصائيات';
      lockNoteSkillId = null;
      lockNoteArtId = null;
      lockNoteNinId = null;
      closeAllPanels();
      setPaused(true);
      $('tree').hidden = false;
      drawTree();
    } else {
      lockNoteSkillId = null;
      lockNoteArtId = null;
      lockNoteNinId = null;
      $('tree').hidden = true;
      setPaused(false);
      hud();
    }
  }

  // Independent Prosthetic Tools Upgrade Tree Modal
  function drawProsth() {
    const el = $('prosth');
    const sp = points();
    const spirit = getSpirit();
    const cur = getCurTool();
    el.querySelector('b')!.textContent = `شجرة تطوير الأدوات الاصطناعية · نقاط ${sp} · Sen ${sv.coin}`;
    const room = emblemRoom(spirit, maxSp(), sv.emblemBank || 0);
    const fill = fillCarriedPlan(spirit, maxSp(), sv.coin);
    const canBuy1 = canBuyEmblems(sv.coin, spirit, maxSp(), sv.emblemBank || 0, EMBLEM_UNIT_PRICE);
    const canBuy5 = canBuyEmblems(sv.coin, spirit, maxSp(), sv.emblemBank || 0, EMBLEM_PACK_PRICE);
    $('prosthRes').innerHTML =
      `<span>鬼 أرواح <b>${spirit}/${maxSp()}</b> (مخزن ${sv.emblemBank || 0}/${EMBLEM_BANK_CAP}) · حديد <b>${sv.iron}</b> · حرير <b>${qty('silk')}</b> · خشب <b>${qty('wood')}</b> · بارود <b>${qty('powder')}</b> · فولاذ <b>${sv.mat}</b></span>` +
      `<span class="emb-shop-btns">` +
      `<button data-buyemb="1" ${canBuy1 ? '' : 'disabled'}>+1 (${EMBLEM_UNIT_PRICE} Sen)</button>` +
      `<button data-buyemb="5" ${canBuy5 ? '' : 'disabled'}>+${EMBLEM_PACK_SIZE} (${EMBLEM_PACK_PRICE} Sen)</button>` +
      `<button data-buyemb="fill" ${fill.canBuy && room.carryRoom > 0 ? '' : 'disabled'}>ملء (${fill.qty} · ${fill.buyCost} Sen)</button>` +
      `</span>`;

    const navLabels = ['مهارات الذراع', ...NAMES];
    $('prosthNav').innerHTML = navLabels
      .map((lbl, idx) => {
        const isLockedTab = idx > 0 && !isToolUnlocked(sv, idx - 1);
        const cls = `${prosthTab === idx ? 'on' : ''} ${isLockedTab ? 'p-tab-lock' : ''}`.trim();
        return `<button data-ptab="${idx}" class="${cls}">${isLockedTab ? '🔒 ' : ''}${escapeHtml(lbl)}</button>`;
      })
      .join('');

    const renderLockBanner = (toolIdx: number | null) => {
      if (toolIdx === null || isToolUnlocked(sv, toolIdx)) return '';
      const note = getToolLockNote(sv, toolIdx);
      return `<div class="p-lock-note" id="prosthLockNote" role="status">
        <div>
          <b>🔒 ${escapeHtml(note.name)} — ${escapeHtml(note.statusAr)} (${escapeHtml(note.status)})</b>
          <small>${escapeHtml(note.reason)}</small>
        </div>
        <button type="button" data-pclosenote="1" aria-label="إغلاق الملاحظة">×</button>
      </div>`;
    };

    const renderToolCard = (toolIdx: number) => {
      const def = PROSTHETIC_TOOLS[toolIdx];
      const unlockedTool = isToolUnlocked(sv, toolIdx);
      const lockSpec = getToolUnlockSpec(toolIdx);
      const lv = sv.lv[toolIdx];
      const activeForm = getActiveToolForm(sv, toolIdx);
      const useCost = toolFormCost(sv, activeForm);
      const upCostLabel = lv < 4 ? needText(toolIdx) : 'مكتمل (مستوى 4 الأسطوري)';
      const canUpgradeBase = unlockedTool && canUp(toolIdx);

      if (!unlockedTool) {
        const lockNote = getToolLockNote(sv, toolIdx);
        return `<div class="p-tree-card p-locked" data-plockcard="${toolIdx}">
          <div class="p-tree-head">
            <div>
              <b>🔒 ${escapeHtml(def.name)} <span class="p-lock-badge">مقفلة · Locked</span></b>
              <span class="p-tree-meta">${escapeHtml(def.role)}</span>
              <div class="p-costs">
                <span class="p-cost">${escapeHtml(lockSpec.shortTag)}</span>
                <span class="p-cost break">شرط الفتح: ${escapeHtml(lockNote.reason)}</span>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;min-width:130px">
              <button type="button" data-plockinfo="${toolIdx}">عرض شرط الفتح</button>
              <button type="button" disabled>🔒 غير متاحة</button>
            </div>
          </div>
        </div>`;
      }

      const branches = def.forms
        .map((fm) => {
          const unlocked = (sv.toolForms || []).includes(fm.id);
          const isActive = activeForm.id === fm.id;
          const uCost = toolFormCost(sv, fm);
          const req = fm.unlockNeed;
          let actHtml = '';
          if (unlocked) {
            actHtml = `<button data-puse="${toolIdx}:${escapeHtml(fm.id)}" ${isActive ? 'disabled' : ''}>${isActive ? 'مُفعّل حاليًا' : 'تفعيل هذا الشكل'}</button>`;
          } else if (req) {
            const hasLv = lv >= req.toolLv;
            const hasReqForm = !req.reqForm || (sv.toolForms || []).includes(req.reqForm);
            const hasMat = !req.matId || qty(req.matId) >= (req.matQty || 1);
            const canUnlock = hasLv && hasReqForm && sp >= req.sp && sv.coin >= req.sen && hasMat;
            const matTxt = req.matId ? `، ${BAG[req.matId].name} ${req.matQty || 1}` : '';
            const reqName = req.reqForm ? PROSTHETIC_FORM_MAP[req.reqForm].shortName : '';
            const reqNote = !hasLv
              ? `يتطلب مستوى أداة ${req.toolLv}`
              : !hasReqForm
                ? `يتطلب ${reqName}`
                : '';
            const label = reqNote || `فتح (${req.sp} نقطة، ${req.sen} Sen${matTxt})`;
            actHtml = `<button data-punlock="${escapeHtml(fm.id)}" ${canUnlock ? '' : 'disabled'}>${escapeHtml(label)}</button>`;
          }
          return `<div class="p-node ${unlocked ? 'unlocked' : ''} ${isActive ? 'active' : ''}">
            <div>
              <b>${escapeHtml(fm.name)}</b>
              <div class="p-costs"><span class="p-cost">الاستخدام: ${uCost} أرواح</span></div>
              <small>${escapeHtml(fm.desc)}</small>
              <small style="color:#ffb8a8">كسر دفاع: ${escapeHtml(fm.breakRole)}</small>
              <small style="color:#8ae6ff">في القفز: ${escapeHtml(fm.airRole)}</small>
            </div>
            ${actHtml}
          </div>`;
        })
        .join('');

      return `<div class="p-tree-card">
        <div class="p-tree-head">
          <div>
            <b>${escapeHtml(def.name)} · مستوى ${lv}/4 (${escapeHtml(activeForm.name)})</b>
            <span class="p-tree-meta">${escapeHtml(def.role)}</span>
            <div class="p-costs">
              <span class="p-cost">تكلفة الاستخدام الحالي: ⚡${useCost} أرواح${has('arm2') && activeForm.cost > useCost ? ` (توفير من ${activeForm.cost})` : ''}</span>
              <span class="p-cost">تكلفة الترقية: ${escapeHtml(upCostLabel)}</span>
              <span class="p-cost break">فعّالة ضد: ${escapeHtml(def.weakFoesLabel)}</span>
              <span class="p-cost combo">دمج الكاتانا (${escapeHtml(def.katanaComboName)}): ${escapeHtml(def.katanaComboDesc)}</span>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;min-width:130px">
            <button data-pbaseup="${toolIdx}" ${lv >= 4 || !canUpgradeBase ? 'disabled' : ''}>${lv >= 4 ? 'أقصى مستوى' : `ترقية للمستوى ${lv + 1}`}</button>
            <button data-pequip="${toolIdx}" ${cur === toolIdx ? 'disabled' : ''}>${cur === toolIdx ? 'مجهّزة باليد' : 'تجهيز باليد'}</button>
          </div>
        </div>
        <div class="p-branches">${branches}</div>
      </div>`;
    };

    let bodyHtml = renderLockBanner(lockNoteToolIdx);
    if (prosthTab === 0) {
      const skillsHtml = PROSTHETIC_SKILLS.map(([id, n, d, c, req]) => {
        const got = has(id);
        const locked = !!(req && !has(req));
        const reqName = req ? PROSTHETIC_SKILLS.find((x) => x[0] === req)?.[1] || req : '';
        return `<div class="p-skill-row ${got ? 'got' : ''}">
          <div><b>${escapeHtml(n)}</b><small>${escapeHtml(d)}${locked ? ` (يتطلب: ${escapeHtml(reqName)})` : ''}</small></div>
          <button data-pskill="${escapeHtml(id)}" ${got || locked || sp < c ? 'disabled' : ''}>${got ? 'مكتسبة' : `${c} نقطة`}</button>
        </div>`;
      }).join('');
      const overview = PROSTHETIC_TOOLS.map((t) => renderToolCard(t.idx)).join('');
      bodyHtml += `<div class="p-tree-card"><b>قدرات الذراع الاصطناعية المشتركة</b>${skillsHtml}</div>${overview}`;
    } else {
      bodyHtml += renderToolCard(prosthTab - 1);
    }
    $('prosthBody').innerHTML = bodyHtml;
  }

  function openProsth(v: boolean, focusTab?: number) {
    if (v) {
      if (focusTab !== undefined) prosthTab = clamp(focusTab, 0, PROSTHETIC_TOOLS.length);
      lockNoteToolIdx = prosthTab > 0 && !isToolUnlocked(sv, prosthTab - 1) ? prosthTab - 1 : null;
      closeAllPanels();
      setPaused(true);
      $('prosth').hidden = false;
      drawProsth();
    } else {
      lockNoteToolIdx = null;
      $('prosth').hidden = true;
      setPaused(false);
      hud();
    }
  }

  function bindUpgradeHandlers() {
    $('prosth').onclick = (e) => {
      const target = e.target as HTMLElement;
      const b = target.closest('button');
      if (!b) {
        const lockedCard = target.closest('[data-plockcard]') as HTMLElement | null;
        if (lockedCard) {
          const idx = Number(lockedCard.dataset.plockcard);
          lockNoteToolIdx = Number.isInteger(idx) ? idx : null;
          sound(320, 0.08);
          drawProsth();
          return;
        }
        // Dismiss lock notice when tapping outside the notice box
        if (lockNoteToolIdx !== null && !target.closest('#prosthLockNote')) {
          lockNoteToolIdx = null;
          drawProsth();
        }
        return;
      }
      if (b.disabled) return;
      if (b.id === 'prosthClose') return openProsth(false);
      const { ptab, pclosenote, plockinfo, buyemb, pskill, pbaseup, pequip, punlock, puse } = b.dataset;
      if (pclosenote) {
        lockNoteToolIdx = null;
      } else if (plockinfo !== undefined) {
        const idx = Number(plockinfo);
        lockNoteToolIdx = Number.isInteger(idx) && !isToolUnlocked(sv, idx) ? idx : null;
        sound(320, 0.08);
      } else if (ptab !== undefined) {
        const nextTab = Number(ptab) || 0;
        if (nextTab > 0 && !isToolUnlocked(sv, nextTab - 1)) {
          // Keep overview visible if locked? Show dedicated locked tab card + compact notice without equipping!
          prosthTab = nextTab;
          lockNoteToolIdx = nextTab - 1;
          sound(320, 0.08);
        } else {
          prosthTab = nextTab;
          lockNoteToolIdx = null;
        }
      } else if (buyemb) {
        const spirit = getSpirit();
        if (buyemb === 'fill') {
          const fill = fillCarriedPlan(spirit, maxSp(), sv.coin);
          if (fill.canBuy) {
            sv.coin -= fill.buyCost;
            gainEmblems(fill.qty);
            sound(880, 0.2);
          }
        } else if (buyemb === '1') {
          if (canBuyEmblems(sv.coin, spirit, maxSp(), sv.emblemBank || 0, EMBLEM_UNIT_PRICE)) {
            sv.coin -= EMBLEM_UNIT_PRICE;
            gainEmblems(1);
            sound(820, 0.16);
          }
        } else if (canBuyEmblems(sv.coin, spirit, maxSp(), sv.emblemBank || 0, EMBLEM_PACK_PRICE)) {
          sv.coin -= EMBLEM_PACK_PRICE;
          gainEmblems(EMBLEM_PACK_SIZE);
          sound(840, 0.2);
        }
      } else if (pskill) {
        sv.sk = [...sv.sk, pskill];
        apply();
        persist();
        sound(950, 0.3);
      } else if (pbaseup !== undefined) {
        const i = Number(pbaseup);
        if (!isToolUnlocked(sv, i)) {
          lockNoteToolIdx = i;
          say(getToolLockNote(sv, i).reason, 1.8);
        } else if (canUp(i)) {
          payUp(i);
          persist();
          sound(1050, 0.35);
        }
      } else if (pequip !== undefined) {
        const i = Number(pequip) || 0;
        if (!isToolUnlocked(sv, i)) {
          lockNoteToolIdx = i;
          say(getToolLockNote(sv, i).reason, 1.8);
        } else {
          setCurTool(i);
          lockNoteToolIdx = null;
          sound(650, 0.1);
        }
      } else if (punlock) {
        const fm = PROSTHETIC_FORM_MAP[punlock];
        const req = fm?.unlockNeed;
        if (fm && !isToolUnlocked(sv, fm.toolIdx)) {
          lockNoteToolIdx = fm.toolIdx;
          say(getToolLockNote(sv, fm.toolIdx).reason, 1.8);
        } else if (fm && req && !(sv.toolForms || []).includes(fm.id)) {
          sv.coin -= req.sen;
          if (req.matId) gain(req.matId, -(req.matQty || 1));
          sv.toolForms = [...(sv.toolForms || []), fm.id];
          const actArr = [...(sv.toolActiveForm && sv.toolActiveForm.length >= BASE_TOOL_FORMS.length ? sv.toolActiveForm : BASE_TOOL_FORMS)];
          actArr[fm.toolIdx] = fm.id;
          sv.toolActiveForm = actArr;
          setCurTool(fm.toolIdx);
          persist();
          sound(1250, 0.4);
        }
      } else if (puse) {
        const [idxStr, fid] = puse.split(':');
        const idx = Number(idxStr) || 0;
        if (!isToolUnlocked(sv, idx)) {
          lockNoteToolIdx = idx;
          say(getToolLockNote(sv, idx).reason, 1.8);
        } else {
          const actArr = [...(sv.toolActiveForm && sv.toolActiveForm.length >= BASE_TOOL_FORMS.length ? sv.toolActiveForm : BASE_TOOL_FORMS)];
          actArr[idx] = fid;
          sv.toolActiveForm = actArr;
          setCurTool(idx);
          persist();
          sound(760, 0.14);
        }
      }
      hud();
      drawProsth();
    };

    $('tree').onclick = (e) => {
      const target = e.target as HTMLElement;
      const b = target.closest('button');
      if (!b) {
        const lockCard = target.closest('[data-artlockcard]') as HTMLElement | null;
        if (lockCard && lockCard.dataset.artlockcard) {
          lockNoteArtId = lockCard.dataset.artlockcard as CombatArtId;
          sound(420, 0.08);
          drawTree();
          return;
        }
        const skillLockCard = target.closest('[data-sklockcard]') as HTMLElement | null;
        if (skillLockCard && skillLockCard.dataset.sklockcard) {
          lockNoteSkillId = skillLockCard.dataset.sklockcard;
          sound(420, 0.08);
          drawTree();
          return;
        }
        const ninLockCard = target.closest('[data-ninlockcard]') as HTMLElement | null;
        if (ninLockCard && ninLockCard.dataset.ninlockcard) {
          lockNoteNinId = ninLockCard.dataset.ninlockcard as NinjutsuId;
          sound(420, 0.08);
          drawTree();
          return;
        }
        if (
          (lockNoteArtId && !target.closest('#artLockNote')) ||
          (lockNoteSkillId && !target.closest('#skillLockNote')) ||
          (lockNoteNinId && !target.closest('#ninLockNote'))
        ) {
          lockNoteArtId = null;
          lockNoteSkillId = null;
          lockNoteNinId = null;
          drawTree();
        }
        return;
      }
      if (b.disabled) return;
      const { t, k, artup, equip, slotup, slotsel, artcat, artinfo, artclosenote, skinfo, skclosenote, nininfo, ninclosenote, ninclaim, nineq } = b.dataset;
      if (b.id === 'close') return openTree(false);
      if (artclosenote) {
        lockNoteArtId = null;
        drawTree();
        return;
      }
      if (skclosenote) {
        lockNoteSkillId = null;
        drawTree();
        return;
      }
      if (ninclosenote) {
        lockNoteNinId = null;
        drawTree();
        return;
      }
      if (artinfo) {
        lockNoteArtId = artinfo as CombatArtId;
        sound(440, 0.09);
        drawTree();
        return;
      }
      if (skinfo) {
        lockNoteSkillId = skinfo;
        sound(440, 0.09);
        drawTree();
        return;
      }
      if (nininfo) {
        lockNoteNinId = nininfo as NinjutsuId;
        sound(440, 0.09);
        drawTree();
        return;
      }
      if (t) {
        tab = t;
        lockNoteArtId = null;
        lockNoteSkillId = null;
        lockNoteNinId = null;
      } else if (artcat) artCat = artcat as 'all' | CombatArtCategory;
      else if (ninclaim) {
        const nid = ninclaim as NinjutsuId;
        const res = unlockNinjutsu(sv, nid, { autoEquip: !sanitizeEquippedNinjutsu(sv) });
        if (!res.ok) {
          lockNoteNinId = nid;
          say(res.message, 1.8);
          sound(280, 0.12);
          drawTree();
          return;
        }
        lockNoteNinId = null;
        say(res.message, 2.2);
        persist();
        sound(1120, 0.35);
      } else if (nineq) {
        const nid = nineq as NinjutsuId;
        if (!isNinjutsuUnlocked(sv, nid)) {
          lockNoteNinId = nid;
          say('لا يمكن تجهيز تقنية نينجوتسو مقفلة قبل اكتسابها!', 1.5);
          sound(280, 0.12);
          drawTree();
          return;
        }
        if (me.ninjutsuReady) {
          say('لا يمكن تبديل النينجوتسو أثناء نافذة التفعيل!', 0.9);
        } else {
          const eqRes = equipNinjutsu(sv, nid);
          if (eqRes.ok) {
            persist();
            sound(760, 0.14);
          } else {
            say(eqRes.message, 1.5);
          }
        }
      } else if (slotup) {
        const tier = sv.artSlotTier || 0;
        if (tier < 2) {
          const need = slotUpgradeNeed(tier);
          sv.coin -= need.sen;
          sv.artSlotTier = tier + 1;
          const unlockedIds = getUnlockedCombatArts(sv);
          const curSlots = sanitizeCombatArtSlots(sv);
          const nextPick = unlockedIds.find((id) => !curSlots.includes(id));
          if (nextPick) {
            sv.artSlots = [...curSlots, nextPick];
            sv.artCur = sv.artSlots.length - 1;
          } else {
            sv.artSlots = curSlots;
            say('فُتحت خانة تقنية جديدة! افتح تقنية أخرى لتجهيزها بها', 1.4);
          }
          persist();
          sound(1100, 0.35);
        }
      } else if (slotsel !== undefined) {
        const s = Number(slotsel) || 0;
        if (s < (sv.artSlots || []).length) sv.artCur = s;
        persist();
        sound(740, 0.12);
      } else if (artup) {
        const id = artup as CombatArtId;
        if (!isCombatArtUnlocked(sv, id)) {
          const res = unlockCombatArtViaSkillTree(sv, id, points(), has);
          if (!res.ok) {
            lockNoteArtId = id;
            say(res.message, 1.8);
            sound(280, 0.12);
            drawTree();
            return;
          }
          lockNoteArtId = null;
          say(res.message, 2.0);
          persist();
          sound(1080, 0.38);
        } else {
          const curLv = artLevel(sv, id);
          const def = COMBAT_ART_MAP[id];
          if (!def || curLv >= def.maxLv) return;
          const need = artUpgradeNeed(id, curLv);
          if (points() < need.sp || sv.coin < need.sen || sv.iron < need.iron) return;
          sv.coin -= need.sen;
          sv.iron -= need.iron;
          sv.artsLv = { ...sv.artsLv, [id]: curLv + 1 };
          sanitizeCombatArtSlots(sv);
          persist();
          sound(1050, 0.35);
        }
      } else if (equip) {
        const [id, sIdxStr] = equip.split(':');
        if (!isCombatArtUnlocked(sv, id) || artLevel(sv, id) <= 0) {
          lockNoteArtId = id as CombatArtId;
          say('لا يمكن تجهيز تقنية مقفلة قبل اكتسابها!', 1.5);
          sound(280, 0.12);
          drawTree();
          return;
        }
        const maxSl = artMaxSlots(sv);
        const sIdx = clamp(Number(sIdxStr) || 0, 0, Math.max(0, maxSl - 1));
        const next = [...sanitizeCombatArtSlots(sv)];
        const prevIdx = next.indexOf(id);
        if (prevIdx !== -1 && prevIdx !== sIdx) {
          if (sIdx < next.length) {
            const swapped = next[sIdx];
            next[sIdx] = id;
            next[prevIdx] = swapped;
          } else {
            next.splice(prevIdx, 1);
            next.push(id);
          }
        } else if (prevIdx === -1) {
          if (sIdx < next.length) next[sIdx] = id;
          else next.push(id);
        }
        sv.artSlots = next.slice(0, maxSl);
        sv.artCur = Math.min(sIdx, Math.max(0, sv.artSlots.length - 1));
        persist();
        sound(760, 0.15);
      } else if (k) {
        if (k === 'vit' || k === 'pos') {
          sv.coin -= 200 * (sv[k] + 1);
          sv[k]++;
        } else if (k === 'hone') {
          const hon = sv.honing || 0;
          sv.iron -= hon + 2;
          sv.mat--;
          if (hon >= 1) gain('essence', -1);
          if (hon >= 2) gain('amber', -1);
          sv.honing = hon + 1;
        } else if (k === 'neck') sv.neck++;
        else if (k === 'seed') {
          sv.gl++;
          apply();
          setGourds(getGourds() + 1);
        } else if (/^t\d$/.test(k)) payUp(+k[1]);
        else if (PassiveSkillsUnlockManager.isSkillId(k)) {
          const res = purchasePassiveSkill(sv, k, points());
          if (!res.ok) {
            lockNoteSkillId = k;
            say(res.message, 1.8);
            sound(280, 0.12);
            drawTree();
            return;
          }
          lockNoteSkillId = null;
          say(res.message, 1.8);
        } else {
          sv.sk = [...sv.sk, k];
        }
        apply();
        if (k === 'vit' || k === 'neck') me.hp = me.max;
        persist();
        sound(900, 0.3);
      }
      hud();
      drawTree();
    };
  }

  const unbindHandlers = () => {
    const prosthEl = $('prosth');
    const treeEl = $('tree');
    if (prosthEl) prosthEl.onclick = null;
    if (treeEl) treeEl.onclick = null;
  };

  return {
    getTreeTab: () => tab,
    drawTree,
    openTree,
    drawProsth,
    openProsth,
    bindUpgradeHandlers,
    unbindHandlers,
  };
}
