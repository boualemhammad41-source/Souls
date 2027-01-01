export interface InputControllerContext {
  getEl: (id: string) => HTMLElement | null;
  getWindow?: () => Pick<Window, 'addEventListener' | 'removeEventListener'>;
  getDocument?: () => {
    hidden: boolean;
    addEventListener: Document['addEventListener'];
    removeEventListener: Document['removeEventListener'];
  };
  isTitleMode: () => boolean;
  isPaused: () => boolean;
  isExternalPause: () => boolean;
  isDead: () => boolean;
  hasAnyModalOpen: () => boolean;
  closeTopModal: () => boolean;
  setPaused: (v: boolean) => void;
  onPauseRequest?: () => void;
  adjustCameraDist: (delta: number) => void;
  setKey: (code: string, down: number) => void;
  setJumpHeld: (held: boolean) => void;
  queueJump: (sec: number) => void;
  queueDodge: (sec: number) => void;
  setDiveHeld: (held: boolean) => void;
  openTree: (show: boolean, tab?: string) => void;
  getTreeTab: () => string;
  openProsth: (show: boolean, slot?: number) => void;
  getCurTool: () => number;
  setCurTool: (idx: number) => void;
  isToolActive: () => boolean;
  openMap: (show: boolean) => void;
  handleInventoryKey: () => void;
  openQuestLog: (show: boolean) => void;
  openLoreLog: (show: boolean) => void;
  handleDojoKey: () => void;
  toggleLock: () => void;
  cycleLockTarget: () => void;
  drink: () => void;
  grapple: () => void;
  interact: () => void;
  handleCrouchOrWallKey: () => void;
  useTool: () => void;
  releaseTool: () => void;
  pressCombatArt: () => void;
  releaseCombatArt: () => void;
  swapCombatArt: () => void;
  swapNinjutsu: () => void;
  swapTool: () => void;
  selectToolSlotFeedback: (idx: number) => void;
  useQuickItem: () => void;
  strike: (kind: number) => void;
  guardDown: () => void;
  guardUp: () => void;
  clearTouchInput: () => void;
  suspendAudio: () => void;
  unlockAudio: () => void;
  persist: () => void;
  onResize: () => void;
}

export interface InputController {
  attach: () => void;
  dispose: () => void;
  onWheel: (e: WheelEvent) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  onKeyUp: (e: KeyboardEvent) => void;
  onBlur: () => void;
  onVisibilityChange: () => void;
  onPointerDownGlobal: () => void;
}

export function createInputController(ctx: InputControllerContext): InputController {
  let attached = false;

  const isElHidden = (id: string): boolean => {
    const el = ctx.getEl(id);
    return !el || Boolean(el.hidden);
  };

  const onWheel = (e: WheelEvent) => {
    if (
      ctx.isPaused() ||
      ctx.isExternalPause() ||
      ctx.isTitleMode() ||
      ctx.hasAnyModalOpen() ||
      !isElHidden('panel')
    ) {
      return;
    }
    ctx.adjustCameraDist(e.deltaY * 0.005);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (ctx.isTitleMode()) return;
    if (!e.repeat && e.code === 'Escape') {
      if (e.defaultPrevented) return;
      if (ctx.isDead()) return;
      if (ctx.hasAnyModalOpen() || !isElHidden('panel')) {
        ctx.closeTopModal();
        return;
      }
      ctx.onPauseRequest?.();
      return;
    }
    if (ctx.isExternalPause()) return;
    if (!e.repeat && !ctx.isDead()) {
      if (e.code === 'KeyB') {
        ctx.openTree(isElHidden('tree') || ctx.getTreeTab() !== 'التقنيات', 'التقنيات');
        return;
      }
      if (e.code === 'KeyU') {
        ctx.openProsth(isElHidden('prosth'), ctx.getCurTool() + 1);
        return;
      }
      if (e.code === 'KeyP') {
        ctx.openTree(isElHidden('tree'));
        return;
      }
      if (e.code === 'KeyM') {
        ctx.openMap(isElHidden('map'));
        return;
      }
      if (e.code === 'KeyI') {
        ctx.handleInventoryKey();
        return;
      }
      if (e.code === 'KeyO') {
        ctx.openQuestLog(isElHidden('qlog'));
        return;
      }
      if (e.code === 'KeyY') {
        ctx.openLoreLog(isElHidden('lore'));
        return;
      }
      if (e.code === 'F2') {
        e.preventDefault();
        ctx.handleDojoKey();
        return;
      }
    }
    if (ctx.isPaused()) return;
    ctx.setKey(e.code, 1);
    if (e.repeat) return;
    if (e.code === 'Space') {
      e.preventDefault();
      ctx.queueJump(0.16);
      ctx.setJumpHeld(true);
    }
    if (e.code === 'KeyE') ctx.queueDodge(0.2);
    if (e.code === 'KeyQ') ctx.toggleLock();
    if (e.code === 'Tab') {
      e.preventDefault();
      ctx.cycleLockTarget();
    }
    if (e.code === 'KeyR') ctx.drink();
    if (e.code === 'KeyG') ctx.grapple();
    if (e.code === 'KeyF') ctx.interact();
    if (e.code === 'KeyC') {
      ctx.setDiveHeld(true);
      ctx.handleCrouchOrWallKey();
    }
    if (e.code === 'KeyT') ctx.useTool();
    if (e.code === 'KeyH' && !e.repeat) ctx.pressCombatArt();
    if (e.code === 'KeyN') ctx.swapCombatArt();
    if (e.code === 'Digit6') ctx.swapNinjutsu();
    if (e.code === 'KeyX') ctx.swapTool();
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code) && !ctx.isToolActive()) {
      const nextIdx = Number(e.code.slice(5)) - 1;
      ctx.setCurTool(nextIdx);
      ctx.selectToolSlotFeedback(nextIdx);
    }
    if (e.code === 'KeyZ') ctx.useQuickItem();
    if (e.code === 'KeyJ') ctx.strike(0);
    if (e.code === 'KeyK') ctx.strike(3);
    if (e.code === 'KeyL') ctx.guardDown();
  };

  const onKeyUp = (e: KeyboardEvent) => {
    ctx.setKey(e.code, 0);
    if (e.code === 'Space') ctx.setJumpHeld(false);
    if (e.code === 'KeyC') ctx.setDiveHeld(false);
    if (e.code === 'KeyT') ctx.releaseTool();
    if (e.code === 'KeyH') ctx.releaseCombatArt();
    if (e.code === 'KeyL') ctx.guardUp();
  };

  const onBlur = () => {
    ctx.clearTouchInput();
  };

  const onVisibilityChange = () => {
    const doc = ctx.getDocument?.() ?? (typeof document !== 'undefined' ? document : null);
    if (doc?.hidden) {
      ctx.clearTouchInput();
      ctx.suspendAudio();
      if (!ctx.isTitleMode()) {
        ctx.persist();
        if (!ctx.isDead() && !ctx.isExternalPause() && !ctx.isPaused()) {
          if (ctx.onPauseRequest) ctx.onPauseRequest();
          else ctx.setPaused(true);
        }
      }
    }
  };

  const onPointerDownGlobal = () => {
    ctx.unlockAudio();
  };

  const attach = () => {
    if (attached) return;
    const win = ctx.getWindow?.() ?? (typeof window !== 'undefined' ? window : null);
    const doc = ctx.getDocument?.() ?? (typeof document !== 'undefined' ? document : null);
    if (!win || !doc) return;
    attached = true;
    win.addEventListener('resize', ctx.onResize);
    win.addEventListener('wheel', onWheel);
    win.addEventListener('keydown', onKeyDown);
    win.addEventListener('keyup', onKeyUp);
    win.addEventListener('blur', onBlur);
    doc.addEventListener('visibilitychange', onVisibilityChange);
    win.addEventListener('pointerdown', onPointerDownGlobal, true);
  };

  const dispose = () => {
    if (!attached) return;
    const win = ctx.getWindow?.() ?? (typeof window !== 'undefined' ? window : null);
    const doc = ctx.getDocument?.() ?? (typeof document !== 'undefined' ? document : null);
    attached = false;
    if (!win || !doc) return;
    win.removeEventListener('resize', ctx.onResize);
    win.removeEventListener('wheel', onWheel);
    win.removeEventListener('keydown', onKeyDown);
    win.removeEventListener('keyup', onKeyUp);
    win.removeEventListener('blur', onBlur);
    doc.removeEventListener('visibilitychange', onVisibilityChange);
    win.removeEventListener('pointerdown', onPointerDownGlobal, true);
  };

  return {
    attach,
    dispose,
    onWheel,
    onKeyDown,
    onKeyUp,
    onBlur,
    onVisibilityChange,
    onPointerDownGlobal,
  };
}
