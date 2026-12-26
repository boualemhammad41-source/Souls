import { clamp, REG } from './world';
import { SaveState, STORY_ITEMS, CHESTS, REGION_GOALS } from './narrative';
import { BAG, LOOT, TREE, NAMES, RARE_WORLD_RELICS } from './economy';
import {
  COMBAT_ARTS,
  COMBAT_ART_MAP,
  CombatArtId,
  CombatArtCategory,
  artLevel,
  artMaxSlots,
  artUpgradeNeed,
  slotUpgradeNeed,
} from './combatArts';
import { NINJUTSU_ARTS, NINJUTSU_MAP, NinjutsuId, hasNinjutsu, activeNinjutsu } from './ninjutsu';
import {
  PROSTHETIC_TOOLS,
  PROSTHETIC_FORM_MAP,
  PROSTHETIC_SKILLS,
  BASE_TOOL_FORMS,
  getActiveToolForm,
  toolFormCost,
} from './prosthetics';
import {
  EMBLEM_BANK_CAP,
  EMBLEM_PACK_PRICE,
  EMBLEM_PACK_SIZE,
  EMBLEM_UNIT_PRICE,
  canBuyEmblems,
  emblemRoom,
  fillCarriedPlan,
} from './emblems';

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
  let prosthTab = 0; // 0: المهارات + نظرة عامة، 1..5: أداة محددة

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
      const slots = sv.artSlots || ['whirlwind'];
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
        const eqDef = eqId ? COMBAT_ART_MAP[eqId] : null;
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

      const listHtml = visibleArts.map((def) => {
        const lv = artLevel(sv, def.id);
        const lockedReqArt = !!(lv === 0 && def.req && artLevel(sv, def.req) <= 0);
        const lockedReqSkill = !!(lv === 0 && def.reqSkill && !has(def.reqSkill));
        const lockedReq = lockedReqArt || lockedReqSkill;
        const reqParts: string[] = [];
        if (lockedReqArt && def.req) reqParts.push(`تقنية: ${COMBAT_ART_MAP[def.req].name}`);
        if (lockedReqSkill && def.reqSkillName) reqParts.push(`مهارة: ${def.reqSkillName}`);
        const need = artUpgradeNeed(def.id, lv);
        const canAct = !lockedReq && lv < def.maxLv && sp >= need.sp && sv.coin >= need.sen && sv.iron >= need.iron;
        const costLabel = def.stageCost
          ? `${def.stageCost} روح/مرحلة (حتى 3)`
          : def.cost
            ? `${def.cost} أرواح`
            : 'مجانية (0 أرواح)';
        const airLabel = def.air === 'air' ? 'هوائية/قفز' : def.air === 'both' ? 'أرض + جو' : 'أرضية';
        const catLabel = def.category === 'sword' ? 'سيف كوسابيمارو' : def.category === 'shinobi' ? 'فنون الشينوبي' : 'قتال جوي';
        const actLabel =
          lv === 0
            ? lockedReq
              ? 'مقفلة بالمهارة'
              : `فتح (${need.sp} نقطة)`
            : lv >= def.maxLv
              ? 'أقصى مستوى'
              : `تطوير م${lv + 1} (${need.sp} ن، ${need.sen} Sen، ${need.iron} حديد)`;
        const equipBtns =
          lv > 0
            ? Array.from({ length: maxSl }, (_, si) => {
                const isHere = slots[si] === def.id;
                return `<button data-equip="${def.id}:${si}" ${isHere ? 'disabled' : ''}>${isHere ? `بخانة ${si + 1}` : `تجهيز #${si + 1}`}</button>`;
              }).join('')
            : '';
        const bossSource = Object.entries(LOOT).find(([, l]) => l.artUnlock === def.id)?.[0];
        const bossTag = bossSource
          ? (sv.free || []).includes(`art:${def.id}`)
            ? ' · مكتسبة من زعيم'
            : ` · أو من هزيمة ${bossSource === 'boss' ? 'الشوغون كاغي' : bossSource === 'cap' ? 'قائد الحرس رايدن' : bossSource === 'mnk' ? 'الراهب جينكاي' : bossSource === 'mb_bamboo' ? 'سيد الخيزران' : 'راهب المعبد'}`
          : '';
        return `<article class="${lv > 0 ? 'got' : ''}">
          <div>
            <b>${def.name} ${lv > 0 ? `(مستوى ${lv}/${def.maxLv})` : '(مقفلة)'}</b>
            <small>${catLabel} · ${def.tag} · ${costLabel} · ${airLabel}${bossTag}</small>
            <small>${def.desc}</small>
            <small style="color:#e0b868">${def.tactic}${reqParts.length ? ` · تتطلب فتح: ${reqParts.join(' + ')}` : ''}</small>
          </div>
          <div class="art-acts">
            <button data-artup="${def.id}" ${lv >= def.maxLv || !canAct ? 'disabled' : ''}>${actLabel}</button>
            ${equipBtns}
          </div>
        </article>`;
      }).join('');

      const activeNin = activeNinjutsu(sv);
      const ninHtml = NINJUTSU_ARTS.map((def) => {
        const got = hasNinjutsu(sv, def.id);
        const isEq = activeNin === def.id;
        const canBuy = !got && sp >= def.unlockSp;
        const bossAcquired = (sv.free || []).includes(`ninjutsu:${def.id}`);
        const statusTxt = got ? (bossAcquired ? 'مكتسبة من زعيم' : 'مكتسبة') : 'مقفلة';
        return `<article class="${got ? 'got' : ''}">
          <div>
            <b>${def.kanji} ${def.name} (${statusTxt})</b>
            <small>نينجوتسو · ${def.tag} · ${def.cost} أرواح · أو بهزيمة ${def.bossName}</small>
            <small>${def.desc}</small>
          </div>
          <div class="art-acts">
            ${
              got
                ? `<button data-nineq="${def.id}" ${isEq ? 'disabled' : ''}>${isEq ? 'مفعّلة الآن' : 'تفعيل'}</button>`
                : `<button data-ninup="${def.id}" ${canBuy ? '' : 'disabled'}>فتح (${def.unlockSp} نقطة)</button>`
            }
          </div>
        </article>`;
      }).join('');

      const ninHead = `<div class="art-slots" style="margin-top:12px"><div class="art-slot active" style="grid-column:1/-1"><b>فنون النينجوتسو (بعد الضربة القاضية · منفصلة عن فنون السيف والأدوات)</b><small>${activeNin ? `المجهّزة: ${NINJUTSU_MAP[activeNin].kanji} ${NINJUTSU_MAP[activeNin].name} (⚡${NINJUTSU_MAP[activeNin].cost})` : 'لا توجد تقنية نينجوتسو مفعّلة بعد'}</small></div></div>`;
      html = `<div class="art-slots">${slotHtml}</div><div class="art-cats">${catBtns}</div>` + listHtml + ninHead + ninHtml;
    } else {
      html = (TREE[tab] || TREE.الساموراي)
        .map(([id, n, d, c, req]) => {
          const got = has(id);
          const locked = !!(req && !has(req));
          const reqName = req ? Object.values(TREE).flat().find((x) => x[0] === req)?.[1] || req : '';
          return row(n, d + (locked ? '. يتطلب: ' + reqName : ''), got ? 'مكتسبة' : c + ' نقطة', got || locked || sp < c, got, id);
        })
        .join('');
    }
    el.querySelector('main')!.innerHTML = html;
  }

  function openTree(v: boolean, forceTab?: string) {
    if (v) {
      if (forceTab) tab = forceTab;
      if (!['الإحصائيات', 'الساموراي', 'الشينوبي', 'التقنيات'].includes(tab)) tab = 'الإحصائيات';
      closeAllPanels();
      setPaused(true);
      $('tree').hidden = false;
      drawTree();
    } else {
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
      .map((lbl, idx) => `<button data-ptab="${idx}" class="${prosthTab === idx ? 'on' : ''}">${lbl}</button>`)
      .join('');

    const renderToolCard = (toolIdx: number) => {
      const def = PROSTHETIC_TOOLS[toolIdx];
      const lv = sv.lv[toolIdx];
      const activeForm = getActiveToolForm(sv, toolIdx);
      const useCost = toolFormCost(sv, activeForm);
      const upCostLabel = lv < 4 ? needText(toolIdx) : 'مكتمل (مستوى 4 الأسطوري)';
      const canUpgradeBase = canUp(toolIdx);

      const branches = def.forms
        .map((fm) => {
          const unlocked = (sv.toolForms || []).includes(fm.id);
          const isActive = activeForm.id === fm.id;
          const uCost = toolFormCost(sv, fm);
          const req = fm.unlockNeed;
          let actHtml = '';
          if (unlocked) {
            actHtml = `<button data-puse="${toolIdx}:${fm.id}" ${isActive ? 'disabled' : ''}>${isActive ? 'مُفعّل حاليًا' : 'تفعيل هذا الشكل'}</button>`;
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
            actHtml = `<button data-punlock="${fm.id}" ${canUnlock ? '' : 'disabled'}>${label}</button>`;
          }
          return `<div class="p-node ${unlocked ? 'unlocked' : ''} ${isActive ? 'active' : ''}">
            <div>
              <b>${fm.name}</b>
              <div class="p-costs"><span class="p-cost">الاستخدام: ${uCost} أرواح</span></div>
              <small>${fm.desc}</small>
              <small style="color:#ffb8a8">كسر دفاع: ${fm.breakRole}</small>
              <small style="color:#8ae6ff">في القفز: ${fm.airRole}</small>
            </div>
            ${actHtml}
          </div>`;
        })
        .join('');

      return `<div class="p-tree-card">
        <div class="p-tree-head">
          <div>
            <b>${def.name} · مستوى ${lv}/4 (${activeForm.name})</b>
            <span class="p-tree-meta">${def.role}</span>
            <div class="p-costs">
              <span class="p-cost">تكلفة الاستخدام الحالي: ⚡${useCost} أرواح${has('arm2') && activeForm.cost > useCost ? ` (توفير من ${activeForm.cost})` : ''}</span>
              <span class="p-cost">تكلفة الترقية: ${upCostLabel}</span>
              <span class="p-cost break">فعّالة ضد: ${def.weakFoesLabel}</span>
              <span class="p-cost combo">دمج الكاتانا (${def.katanaComboName}): ${def.katanaComboDesc}</span>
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

    let bodyHtml = '';
    if (prosthTab === 0) {
      const skillsHtml = PROSTHETIC_SKILLS.map(([id, n, d, c, req]) => {
        const got = has(id);
        const locked = !!(req && !has(req));
        const reqName = req ? PROSTHETIC_SKILLS.find((x) => x[0] === req)?.[1] || req : '';
        return `<div class="p-skill-row ${got ? 'got' : ''}">
          <div><b>${n}</b><small>${d}${locked ? ` (يتطلب: ${reqName})` : ''}</small></div>
          <button data-pskill="${id}" ${got || locked || sp < c ? 'disabled' : ''}>${got ? 'مكتسبة' : `${c} نقطة`}</button>
        </div>`;
      }).join('');
      const overview = PROSTHETIC_TOOLS.map((t) => renderToolCard(t.idx)).join('');
      bodyHtml = `<div class="p-tree-card"><b>قدرات الذراع الاصطناعية المشتركة</b>${skillsHtml}</div>${overview}`;
    } else {
      bodyHtml = renderToolCard(prosthTab - 1);
    }
    $('prosthBody').innerHTML = bodyHtml;
  }

  function openProsth(v: boolean, focusTab?: number) {
    if (v) {
      if (focusTab !== undefined) prosthTab = clamp(focusTab, 0, PROSTHETIC_TOOLS.length);
      closeAllPanels();
      setPaused(true);
      $('prosth').hidden = false;
      drawProsth();
    } else {
      $('prosth').hidden = true;
      setPaused(false);
      hud();
    }
  }

  function bindUpgradeHandlers() {
    $('prosth').onclick = (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b || b.disabled) return;
      if (b.id === 'prosthClose') return openProsth(false);
      const { ptab, buyemb, pskill, pbaseup, pequip, punlock, puse } = b.dataset;
      if (ptab !== undefined) prosthTab = Number(ptab) || 0;
      else if (buyemb) {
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
        if (canUp(i)) {
          payUp(i);
          persist();
          sound(1050, 0.35);
        }
      } else if (pequip !== undefined) {
        setCurTool(Number(pequip) || 0);
        sound(650, 0.1);
      } else if (punlock) {
        const fm = PROSTHETIC_FORM_MAP[punlock];
        const req = fm?.unlockNeed;
        if (fm && req && !(sv.toolForms || []).includes(fm.id)) {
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
        const actArr = [...(sv.toolActiveForm && sv.toolActiveForm.length >= BASE_TOOL_FORMS.length ? sv.toolActiveForm : BASE_TOOL_FORMS)];
        actArr[idx] = fid;
        sv.toolActiveForm = actArr;
        setCurTool(idx);
        persist();
        sound(760, 0.14);
      }
      hud();
      drawProsth();
    };

    $('tree').onclick = (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b || b.disabled) return;
      const { t, k, artup, equip, slotup, slotsel, artcat, ninup, nineq } = b.dataset;
      if (b.id === 'close') return openTree(false);
      if (t) tab = t;
      else if (artcat) artCat = artcat as 'all' | CombatArtCategory;
      else if (ninup) {
        const def = NINJUTSU_MAP[ninup as NinjutsuId];
        if (def && !hasNinjutsu(sv, def.id) && points() >= def.unlockSp) {
          sv.ninjutsu = [...(sv.ninjutsu || []), def.id];
          sv.ninjutsuCur = def.id;
          persist();
          sound(1120, 0.35);
        }
      } else if (nineq) {
        const def = NINJUTSU_MAP[nineq as NinjutsuId];
        if (def && hasNinjutsu(sv, def.id)) {
          if (me.ninjutsuReady) {
            say('لا يمكن تبديل النينجوتسو أثناء نافذة التفعيل!', 0.9);
          } else {
            sv.ninjutsuCur = def.id;
            persist();
            sound(760, 0.14);
          }
        }
      } else if (slotup) {
        const tier = sv.artSlotTier || 0;
        if (tier < 2) {
          const need = slotUpgradeNeed(tier);
          sv.coin -= need.sen;
          sv.artSlotTier = tier + 1;
          const unlockedIds = COMBAT_ARTS.filter((a) => artLevel(sv, a.id) > 0).map((a) => a.id);
          const curSlots = Array.from(new Set((sv.artSlots || ['whirlwind']).filter(Boolean)));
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
        const curLv = artLevel(sv, id);
        const need = artUpgradeNeed(id, curLv);
        sv.coin -= need.sen;
        sv.iron -= need.iron;
        sv.artsLv = { ...sv.artsLv, [id]: curLv + 1 };
        if (curLv === 0 && !sv.artSlots.includes(id) && sv.artSlots.length < artMaxSlots(sv)) {
          sv.artSlots = [...sv.artSlots, id];
          sv.artCur = sv.artSlots.length - 1;
        }
        persist();
        sound(1050, 0.35);
      } else if (equip) {
        const [id, sIdxStr] = equip.split(':');
        const maxSl = artMaxSlots(sv);
        const sIdx = clamp(Number(sIdxStr) || 0, 0, Math.max(0, maxSl - 1));
        const next = Array.from(new Set((sv.artSlots || ['whirlwind']).filter(Boolean)));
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
        else sv.sk = [...sv.sk, k];
        apply();
        if (k === 'vit' || k === 'neck') me.hp = me.max;
        persist();
        sound(900, 0.3);
      }
      hud();
      drawTree();
    };
  }

  return {
    getTreeTab: () => tab,
    drawTree,
    openTree,
    drawProsth,
    openProsth,
    bindUpgradeHandlers,
  };
}
