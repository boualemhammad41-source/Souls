import type { GameSettings } from '../narrative/flowData';
import { toggleFullscreen } from '../core/fullscreen';

export const MODAL_IDS = ['tree', 'prosth', 'loot', 'map', 'dlg', 'qlog', 'lore', 'dojo'] as const;
export const MODAL_CLOSE_ORDER = ['dojo', 'prosth', 'tree', 'qlog', 'lore', 'map', 'dlg', 'loot'] as const;

export interface ModalControllerContext {
  getEl: (id: string) => HTMLElement | null;
  getRootStyle?: () => { setProperty: (name: string, value: string) => void } | null;
  getSettings: () => GameSettings;
  setSettings: (next: GameSettings) => void;
  setVolume: (vol01: number) => void;
  getExternalPause: () => boolean;
  getPaused: () => boolean;
  setPaused: (v: boolean) => void;
  isTitleMode: () => boolean;
  onPauseRequest?: () => void;
  onFullscreenChanged?: (active: boolean, blocked: boolean) => void;
  onSay: (text: string, dur: number) => void;
  onDeleteActiveSave: () => void;
  onReturnTitle?: () => void;
}

export interface ModalController {
  closeAllPanels: () => void;
  hasAnyModalOpen: () => boolean;
  closeTopModal: () => boolean;
  applyUiStyle: () => void;
  bindUtilityButtons: () => () => void;
}

export function createModalController(ctx: ModalControllerContext): ModalController {
  let wiping = false;
  const resetWipeConfirm = () => {
    wiping = false;
    const wipeBtn = ctx.getEl('wipe') as HTMLButtonElement | null;
    if (wipeBtn) wipeBtn.textContent = 'مسح التقدم';
  };

  const setHidden = (id: string, hidden: boolean) => {
    const el = ctx.getEl(id);
    if (el) el.hidden = hidden;
  };

  const isVisible = (id: string): boolean => {
    const el = ctx.getEl(id);
    return !!el && !el.hidden;
  };

  const closeAllPanels = () => {
    for (const id of MODAL_IDS) {
      setHidden(id, true);
    }
  };

  const hasAnyModalOpen = () => MODAL_IDS.some((id) => isVisible(id));

  const closeTopModal = (): boolean => {
    for (const id of MODAL_CLOSE_ORDER) {
      if (isVisible(id)) {
        setHidden(id, true);
        ctx.setPaused(ctx.getExternalPause());
        return true;
      }
    }
    if (isVisible('panel')) {
      setHidden('panel', true);
      resetWipeConfirm();
      return true;
    }
    return false;
  };

  const applyUiStyle = () => {
    const settings = ctx.getSettings();
    const r =
      ctx.getRootStyle?.() ??
      (typeof document !== 'undefined' ? document.documentElement.style : null);
    if (r) {
      const btnScale = Math.max(0.65, Math.min(1.5, settings.btnSize / 58));
      r.setProperty('--btn-scale', btnScale.toFixed(3));
      r.setProperty('--o', String(settings.btnOpacity / 100));
    }
    const szEl = ctx.getEl('sz') as HTMLInputElement | null;
    const opEl = ctx.getEl('op') as HTMLInputElement | null;
    if (szEl) szEl.value = String(settings.btnSize);
    if (opEl) opEl.value = String(settings.btnOpacity);
    setHidden('hint', !settings.showHints);
    ctx.setVolume(settings.volume / 100);
  };

  const bindUtilityButtons = () => {
    const szIn = ctx.getEl('sz') as HTMLInputElement | null;
    const opIn = ctx.getEl('op') as HTMLInputElement | null;
    const onUiInput = () => {
      if (!szIn || !opIn) return;
      ctx.setSettings({
        ...ctx.getSettings(),
        btnSize: Number(szIn.value),
        btnOpacity: Number(opIn.value),
      });
      applyUiStyle();
    };
    if (szIn && opIn) {
      szIn.oninput = onUiInput;
      opIn.oninput = onUiInput;
    }

    const optBtn = ctx.getEl('opt') as HTMLButtonElement | null;
    if (optBtn) {
      optBtn.onclick = () => {
        const panel = ctx.getEl('panel');
        if (panel) {
          panel.hidden = !panel.hidden;
          if (panel.hidden) resetWipeConfirm();
        }
      };
    }

    const pauseBtn = ctx.getEl('pauseBtn') as HTMLButtonElement | null;
    if (pauseBtn) {
      pauseBtn.onclick = () => {
        if (ctx.isTitleMode()) return;
        if (ctx.onPauseRequest) ctx.onPauseRequest();
        else ctx.setPaused(!ctx.getPaused());
      };
    }

    const fsBtn = ctx.getEl('fsBtn') as HTMLButtonElement | null;
    if (fsBtn) {
      fsBtn.onclick = async () => {
        const res = await toggleFullscreen();
        ctx.onFullscreenChanged?.(res.active, res.blocked);
        if (res.blocked) ctx.onSay('قد يمنع المتصفح ملء الشاشة تلقائيًا هنا', 2.4);
      };
    }

    const sideToggle = ctx.getEl('sideToggle') as HTMLButtonElement | null;
    if (sideToggle) {
      sideToggle.onclick = () => {
        const dock = ctx.getEl('sideBtns');
        if (!dock) return;
        const open = dock.classList.toggle('open');
        sideToggle.classList.toggle('on', open);
      };
    }

    const wipeBtn = ctx.getEl('wipe') as HTMLButtonElement | null;
    if (wipeBtn) {
      wipeBtn.onclick = () => {
        if (!wiping) {
          wiping = true;
          wipeBtn.textContent = 'اضغط ثانية للتأكيد';
          return;
        }
        ctx.onDeleteActiveSave();
        ctx.onReturnTitle?.();
      };
    }

    return () => {
      resetWipeConfirm();
      if (szIn) szIn.oninput = null;
      if (opIn) opIn.oninput = null;
      if (optBtn) optBtn.onclick = null;
      if (pauseBtn) pauseBtn.onclick = null;
      if (fsBtn) fsBtn.onclick = null;
      if (sideToggle) sideToggle.onclick = null;
      if (wipeBtn) wipeBtn.onclick = null;
    };
  };

  return {
    closeAllPanels,
    hasAnyModalOpen,
    closeTopModal,
    applyUiStyle,
    bindUtilityButtons,
  };
}
