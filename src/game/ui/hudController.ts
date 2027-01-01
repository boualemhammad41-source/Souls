import type { SaveState } from '../narrative/narrative';
import {
  COMBAT_ARTS,
  COMBAT_ART_MAP,
  type CombatArtId,
} from '../skills/combatArts';
import {
  NINJUTSU_MAP,
  PUPPETEER_DUR,
  activeNinjutsu,
  buildNinjutsuBuffsHtml,
  unlockedNinjutsuList,
  type SmokeZoneBounds,
} from '../skills/ninjutsu';
import { getActiveToolForm, toolFormCost } from '../skills/prosthetics';

export interface HudPlayerSnapshot {
  umbrella: { charges?: number; formId?: string } | null;
  abductionReady: unknown;
  spearPull: unknown;
  sabimaruCombo: { stage: number } | null;
  raven: unknown;
  ninjutsuReady: unknown;
  bestowalBlade: number;
  x: number;
  y: number;
  z: number;
}

export interface HudFoeEntry {
  u: {
    dead: boolean;
    ally?: number;
    allyMax?: number;
  };
}

export interface HudControllerContext {
  getEl: (id: string) => HTMLElement | null;
  getSave: () => SaveState;
  getCurTool: () => number;
  getToolActive: () => boolean;
  getHeight: () => number;
  getSpirit: () => number;
  isTraining: () => boolean;
  getActiveArtId: () => CombatArtId;
  getPlayer: () => HudPlayerSnapshot;
  setRigVisibility: (fn: (index: number) => boolean) => void;
  getSmokeZones: () => SmokeZoneBounds[];
  getFoes: () => HudFoeEntry[];
  syncEmblemHud: () => void;
}

export interface HudController {
  hud: () => void;
  renderNinjutsuBuffs: () => void;
  resetNinjutsuBuffSig: () => void;
}

export function createHudController(ctx: HudControllerContext): HudController {
  let nBuffSig = '';

  const hud = () => {
    const sv = ctx.getSave();
    const cur = ctx.getCurTool();
    const tool = ctx.getToolActive();
    const h = ctx.getHeight();
    const spirit = ctx.getSpirit();
    const me = ctx.getPlayer();
    const form = getActiveToolForm(sv, cur);
    const tCost = toolFormCost(sv, form);
    const isTrain = ctx.isTraining();

    const toolEl = ctx.getEl('tool');
    if (toolEl) {
      toolEl.textContent = me.umbrella
        ? `إغلاق المظلة${me.umbrella.charges ? ` ★${me.umbrella.charges}` : ''}`
        : me.abductionReady && cur === 7
          ? 'دوامة ثانية!'
          : me.spearPull && cur === 10
            ? 'سحب الرمح!'
            : me.sabimaruCombo && cur === 9
              ? `سابي ×${me.sabimaruCombo.stage + 1}`
              : `${form.shortName} ⚡${tCost}`;
      toolEl.classList.toggle('air', h > 0.1);
      toolEl.classList.toggle(
        'no-sp',
        !isTrain &&
          spirit < tCost &&
          !me.umbrella &&
          !(me.abductionReady && cur === 7) &&
          !(me.spearPull && cur === 10) &&
          !(me.sabimaruCombo && cur === 9),
      );
      toolEl.classList.toggle('umbrella-open', !!me.umbrella);
      toolEl.classList.toggle('lilac', me.umbrella?.formId === 'umbrella_lilac');
      toolEl.classList.toggle('raven-ready', !!me.raven);
      toolEl.classList.toggle(
        'tool-chain',
        !!((me.abductionReady && cur === 7) || (me.spearPull && cur === 10) || (me.sabimaruCombo && cur === 9)),
      );
    }

    ctx.setRigVisibility(
      (i) => i === cur && (i !== 2 || tool) && (i !== 5 || !me.umbrella) && (i !== 10 || tool || cur === 10),
    );

    const aId = ctx.getActiveArtId();
    const aDef = COMBAT_ART_MAP[aId] || COMBAT_ARTS[0];
    const slots = sv.artSlots && sv.artSlots.length ? sv.artSlots : ['whirlwind'];
    const artLabel = aDef.shortName || aDef.name.split(' ')[0];
    const artCostTxt = aDef.stageCost ? ` ⚡${aDef.stageCost}×3` : aDef.cost ? ` ⚡${aDef.cost}` : '';

    const artEl = ctx.getEl('art');
    if (artEl) {
      artEl.textContent = artLabel + artCostTxt;
      artEl.classList.toggle('air', aDef.air !== 'ground' && h > 0.1);
      artEl.classList.toggle('no-sp', !isTrain && spirit < aDef.cost);
    }

    const artSwapEl = ctx.getEl('artSwap');
    if (artSwapEl) {
      artSwapEl.hidden = slots.length <= 1;
      artSwapEl.textContent =
        slots.length > 1 ? `تقنية ${Math.min(sv.artCur || 0, slots.length - 1) + 1}/${slots.length}` : 'تقنية+';
    }

    const ninEl = ctx.getEl('ninSwap');
    if (ninEl) {
      const ninList = unlockedNinjutsuList(sv);
      const ninId = activeNinjutsu(sv);
      const ninDef = ninId ? NINJUTSU_MAP[ninId] : null;
      ninEl.hidden = ninList.length === 0;
      if (ninDef) {
        ninEl.textContent = `${ninDef.kanji} ${ninDef.cost}`;
        ninEl.style.borderColor = ninDef.accent;
        ninEl.classList.toggle('ready', !!me.ninjutsuReady);
        ninEl.classList.toggle('no-sp', !isTrain && spirit < ninDef.cost);
      }
    }

    ctx.syncEmblemHud();
  };

  const renderNinjutsuBuffs = () => {
    const el = ctx.getEl('nbuff');
    if (!el) return;
    const me = ctx.getPlayer();
    const smokeZones = ctx.getSmokeZones();
    let bestSmoke: SmokeZoneBounds | null = null;
    for (let i = 0; i < smokeZones.length; i++) {
      const z = smokeZones[i];
      if (Math.hypot(me.x - z.x, me.z - z.z) < z.rad && Math.abs(me.y - z.y) < 3.4) {
        if (!bestSmoke || z.life > bestSmoke.life) bestSmoke = z;
      }
    }
    let activePuppet: { ally: number; allyMax: number } | null = null;
    const foes = ctx.getFoes();
    for (let i = 0; i < foes.length; i++) {
      const u = foes[i].u;
      if (!u.dead && u.ally && u.ally > 0) {
        activePuppet = { ally: u.ally, allyMax: u.allyMax || PUPPETEER_DUR };
        break;
      }
    }
    const html = buildNinjutsuBuffsHtml(me.bestowalBlade, bestSmoke, activePuppet);
    if (html !== nBuffSig) {
      nBuffSig = html;
      el.innerHTML = html;
      el.hidden = !html;
    }
  };

  const resetNinjutsuBuffSig = () => {
    nBuffSig = '';
    const el = ctx.getEl('nbuff');
    if (el) el.hidden = true;
  };

  return {
    hud,
    renderNinjutsuBuffs,
    resetNinjutsuBuffSig,
  };
}
