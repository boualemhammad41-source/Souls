import type { SaveState } from '../narrative/narrative';
import {
  COMBAT_ART_MAP,
  artLevel,
  type CombatArtId,
} from '../skills/combatArts';
import { isCombatArtUnlocked, sanitizeCombatArtSlots } from '../skills/combatArtsUnlocks';
import {
  NINJUTSU_MAP,
  nextUnlockedNinjutsu,
  unlockedNinjutsuList,
} from '../skills/ninjutsu';
import { equipNinjutsu } from '../skills/ninjutsuUnlocks';
import { getActiveToolForm, toolFormCost } from '../skills/prosthetics';
import { getUnlockedToolIndices } from '../skills/prostheticUnlocks';

export interface CombatActionAttackState {
  k: { kill?: boolean; w: number; a: number };
  t: number;
  artId?: CombatArtId;
  artLv?: number;
  stage?: number;
  chainWindow?: number;
  chainNext?: boolean;
  charged?: boolean;
}

export interface CombatActionPlayerState {
  dead: number;
  stun: number;
  block: boolean;
  since: number;
  win: number;
  last: number;
  a: CombatActionAttackState | null;
  artSeq: unknown;
  artCharge: { id: 'dragon_flash' | 'praying_exorcism'; t: number; maxT: number; chargedOnce: boolean; lv: number } | null;
  mistStance: unknown;
  lightning: unknown;
  umbrella: unknown;
  raven: unknown;
  ninjutsuReady: unknown;
}

export interface CombatActionsControllerContext {
  getEl: (id: string) => HTMLElement | null;
  getSave: () => SaveState;
  getPlayer: () => CombatActionPlayerState;
  getCurTool: () => number;
  setCurTool: (idx: number) => void;
  isToolActive: () => boolean;
  getHeight: () => number;
  getRoll: () => number;
  getHeal: () => number;
  getStamina: () => number;
  getSpirit: () => number;
  isMoving: () => boolean;
  isOnLedgeOrClimb: () => boolean;
  isPaused: () => boolean;
  isExternalPause: () => boolean;
  isTitleMode: () => boolean;
  isTraining: () => boolean;
  hasSkill: (id: string) => boolean;
  hasRelic: (id: string) => boolean;
  getGuardQ: () => number;
  setGuardQ: (val: number) => void;
  getActiveArtId: () => CombatArtId;
  tryUmbrellaSpinDeflect: () => boolean;
  releaseUmbrella: () => void;
  faceNearestTarget: () => void;
  setSneak: (v: boolean) => void;
  useCombatArt: (opts?: { charged?: boolean; fromCharge?: boolean }) => void;
  flashSpDeny: (id: string) => void;
  burstPlayer: (freq: number, pwr: number, col: number) => void;
  hud: () => void;
  persist: () => void;
  sound: (freq: number, duration: number) => void;
  say: (text: string, dur: number) => void;
  nowMs?: () => number;
}

export interface CombatActionsController {
  guardDown: () => void;
  guardUp: () => void;
  swapNinjutsu: () => void;
  swapCombatArt: () => void;
  pressCombatArt: () => void;
  releaseCombatArt: () => void;
  releaseTool: () => void;
  swap: () => void;
}

export function createCombatActionsController(ctx: CombatActionsControllerContext): CombatActionsController {
  let lastAirGuardMsg = 0;

  const getNowMs = () => ctx.nowMs?.() ?? performance.now();

  const guardUp = () => {
    ctx.setGuardQ(0);
    ctx.getPlayer().block = false;
    ctx.getEl('block')?.classList.remove('on');
  };

  const guardDown = () => {
    const me = ctx.getPlayer();
    if (ctx.isPaused() || ctx.isExternalPause() || ctx.isTitleMode() || me.dead) return;
    const h = ctx.getHeight();
    if (h > 0.12 && !ctx.hasSkill('mid_air_deflect')) {
      const nowMs = getNowMs();
      if (nowMs - lastAirGuardMsg > 1200) {
        lastAirGuardMsg = nowMs;
        ctx.say('تحتاج مهارة «الصدّ الجوي» للصدّ أثناء القفز', 0.95);
      }
      return;
    }
    const move = ctx.isMoving();
    const heal = ctx.getHeal();
    const roll = ctx.getRoll();
    const canAirCancel = !!(
      h > 0.12 &&
      ctx.hasSkill('mid_air_deflect') &&
      me.a &&
      !me.a.k.kill &&
      me.a.t >= me.a.k.w + me.a.k.a * 0.4
    );
    if (me.stun > 0 || move || heal > 0 || roll >= 0 || (me.a && !me.a.k.kill && !canAirCancel)) {
      if (me.stun <= 0.18 && !move && heal <= 0.18 && (roll < 0 || roll >= 0.78)) {
        ctx.setGuardQ(0.15);
      }
      return;
    }
    if (canAirCancel) {
      me.a = null;
      me.artSeq = null;
    }
    ctx.setGuardQ(0);
    const n = getNowMs() / 1000;
    const baseWin = (ctx.hasSkill('par1') ? 0.28 : 0.21) + (ctx.hasRelic('iron_dancer') ? 0.03 : 0);
    // Only consecutive successful deflects (which reset me.last = -9 in hitPlayer) retain full window;
    // rapid empty taps within 0.48s receive the shrunk anti-spam window.
    me.win = n - me.last < 0.48 ? 0.07 : baseWin;
    me.last = n;
    me.since = 0;
    if (ctx.tryUmbrellaSpinDeflect()) {
      return;
    }
    me.block = true;
    ctx.getEl('block')?.classList.add('on');
  };

  const swapNinjutsu = () => {
    if (ctx.isPaused()) return;
    const me = ctx.getPlayer();
    if (me.ninjutsuReady) {
      ctx.say('لا يمكن تبديل النينجوتسو أثناء نافذة التفعيل!', 0.9);
      return;
    }
    const sv = ctx.getSave();
    const list = unlockedNinjutsuList(sv);
    if (!list.length) {
      ctx.say('افتح تقنية نينجوتسو من قائمة التقنيات أو بهزيمة الزعماء', 1.1);
      return;
    }
    const next = nextUnlockedNinjutsu(sv);
    if (!next || !equipNinjutsu(sv, next).ok) return;
    ctx.persist();
    ctx.hud();
    const def = NINJUTSU_MAP[next];
    ctx.sound(820, 0.09);
    ctx.say(`${def.kanji} نينجوتسو: ${def.name} (⚡${def.cost})`, 1.1);
  };

  const swapCombatArt = () => {
    if (ctx.isPaused()) return;
    const sv = ctx.getSave();
    const slots = sanitizeCombatArtSlots(sv);
    if (slots.length < 2) return;
    sv.artCur = ((sv.artCur || 0) + 1) % slots.length;
    ctx.persist();
    ctx.hud();
    const def = COMBAT_ART_MAP[ctx.getActiveArtId()];
    ctx.sound(740, 0.08);
    ctx.say(`تقنية السيف: ${def.name} (م${artLevel(sv, def.id)})`, 1.1);
  };

  const pressCombatArt = () => {
    const me = ctx.getPlayer();
    if (
      me.dead ||
      ctx.isMoving() ||
      ctx.isOnLedgeOrClimb() ||
      me.mistStance ||
      me.lightning ||
      ctx.isPaused() ||
      ctx.isExternalPause() ||
      ctx.isTitleMode()
    ) {
      return;
    }
    if (me.artCharge) return;
    if (me.a && me.a.artId && !me.a.k.kill) {
      const aid = me.a.artId;
      if (aid === 'praying_strikes' && (me.a.stage || 0) === 0 && me.a.t >= (me.a.chainWindow || 0.05)) {
        me.a.chainNext = true;
        return;
      }
      if (aid === 'praying_exorcism') {
        const st = me.a.stage || 0;
        if (st === 0 && me.a.t >= (me.a.chainWindow || 0.05)) {
          me.a.chainNext = true;
          return;
        }
        if (st === 1 && me.a.t >= (me.a.chainWindow || 0.05)) {
          me.artCharge = { id: 'praying_exorcism', t: 0, maxT: 0.55, chargedOnce: false, lv: me.a.artLv || 1 };
          me.a.chainNext = true;
          return;
        }
      }
      if (aid === 'spiral_cloud' && (me.a.stage || 0) < 2) {
        const nextStage = (me.a.stage || 0) + 1;
        if (ctx.isTraining() || ctx.getSpirit() >= 1) {
          me.a.chainNext = true;
          ctx.say(`متابعة ممر السحاب · مرحلة ${nextStage + 1}`, 0.55);
        } else {
          ctx.flashSpDeny('art');
          ctx.say('تحتاج 1 رمز روح لمتابعة ممر السحاب!', 0.75);
        }
        return;
      }
    }
    const sv = ctx.getSave();
    const id = ctx.getActiveArtId();
    if (!isCombatArtUnlocked(sv, id) || artLevel(sv, id) <= 0) {
      ctx.say('هذه التقنية القتالية مقفلة ولم تُكتسب بعد', 1.1);
      return;
    }
    const def = COMBAT_ART_MAP[id];
    const lv = Math.max(1, artLevel(sv, id));
    if (
      id === 'dragon_flash' &&
      def &&
      !me.a &&
      !ctx.isToolActive() &&
      me.stun <= 0 &&
      ctx.getHeal() <= 0 &&
      ctx.getRoll() < 0
    ) {
      if (ctx.getHeight() > 0.1) {
        ctx.say(`${def.name}: تتطلب الوقوف على الأرض`, 0.9);
        return;
      }
      const spirit = ctx.getSpirit();
      if (!ctx.isTraining() && spirit < def.cost) {
        ctx.flashSpDeny('art');
        ctx.say(`رموز أرواح غير كافية (${spirit}/${def.cost} مطلوبة لـ${def.name})`, 1.1);
        return;
      }
      if (ctx.getStamina() < 6) return;
      ctx.faceNearestTarget();
      ctx.setSneak(false);
      guardUp();
      me.artCharge = { id: 'dragon_flash', t: 0, maxT: 0.9, chargedOnce: false, lv };
      ctx.burstPlayer(1020, 0.02, 0x7ef2ff);
      return;
    }
    ctx.useCombatArt();
  };

  const releaseCombatArt = () => {
    const me = ctx.getPlayer();
    if (!me.artCharge) return;
    const ch = me.artCharge;
    const sv = ctx.getSave();
    if (!isCombatArtUnlocked(sv, ch.id) || artLevel(sv, ch.id) <= 0) {
      me.artCharge = null;
      return;
    }
    me.artCharge = null;
    const artEl = ctx.getEl('art');
    artEl?.classList.remove('charging');
    artEl?.style.removeProperty('--charge');
    if (ch.id === 'dragon_flash') {
      if (
        !me.dead &&
        me.stun <= 0 &&
        !ctx.isMoving() &&
        !ctx.isOnLedgeOrClimb() &&
        !ctx.isToolActive() &&
        ctx.getRoll() < 0 &&
        !me.a
      ) {
        ctx.useCombatArt({ charged: ch.t >= 0.45, fromCharge: true });
      }
    } else if (ch.id === 'praying_exorcism') {
      if (me.a && me.a.artId === 'praying_exorcism') {
        me.a.charged = ch.t >= 0.25;
        me.a.chainNext = true;
      }
    }
  };

  const releaseTool = () => {
    ctx.releaseUmbrella();
  };

  const swap = () => {
    const me = ctx.getPlayer();
    if (ctx.isToolActive() || me.umbrella || me.raven || ctx.isPaused()) return;
    const sv = ctx.getSave();
    const unlocked = getUnlockedToolIndices(sv);
    if (!unlocked.length) return;
    const cur = ctx.getCurTool();
    const pos = unlocked.indexOf(cur);
    const nextIdx = unlocked[(pos + 1) % unlocked.length];
    ctx.setCurTool(nextIdx);
    ctx.hud();
    ctx.sound(600, 0.06);
    const form = getActiveToolForm(sv, nextIdx);
    ctx.say(`${form.name} (م${sv.lv[nextIdx]} · ${toolFormCost(sv, form)} أرواح)`, 0.9);
  };

  return {
    guardDown,
    guardUp,
    swapNinjutsu,
    swapCombatArt,
    pressCombatArt,
    releaseCombatArt,
    releaseTool,
    swap,
  };
}
