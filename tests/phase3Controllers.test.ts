import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave } from '../src/game/narrative/narrative';
import { createModalController, MODAL_CLOSE_ORDER, MODAL_IDS } from '../src/game/ui/modalController';
import { createHudController } from '../src/game/ui/hudController';
import { createInputController } from '../src/game/core/inputController';
import type { GameSettings } from '../src/game/narrative/flowData';

function makeFakeEl(hidden = true) {
  const classes = new Set<string>();
  const styleProps = new Map<string, string>();
  const style = {
    borderColor: '',
    setProperty(k: string, v: string) {
      styleProps.set(k, v);
    },
    getPropertyValue(k: string) {
      return styleProps.get(k) ?? '';
    },
  };
  return {
    hidden,
    textContent: '',
    innerHTML: '',
    value: '',
    style,
    onclick: null as null | (() => unknown),
    oninput: null as null | (() => unknown),
    classList: {
      toggle(name: string, force?: boolean) {
        if (force === undefined) {
          if (classes.has(name)) {
            classes.delete(name);
            return false;
          }
          classes.add(name);
          return true;
        }
        if (force) classes.add(name);
        else classes.delete(name);
        return force;
      },
      contains(name: string) {
        return classes.has(name);
      },
    },
  };
}

function makeFakeElements(ids: string[]) {
  const map = new Map<string, ReturnType<typeof makeFakeEl>>();
  for (const id of ids) map.set(id, makeFakeEl(true));
  return {
    map,
    getEl: (id: string) => (map.get(id) ?? null) as unknown as HTMLElement | null,
  };
}

describe('Phase 3 controllers', () => {
  it('modalController manages panel visibility, close precedence, UI styles, and utility buttons', () => {
    const els = makeFakeElements([
      ...MODAL_IDS,
      'panel',
      'sz',
      'op',
      'hint',
      'opt',
      'pauseBtn',
      'sideToggle',
      'sideBtns',
      'wipe',
    ]);
    let settings: GameSettings = {
      btnSize: 58,
      btnOpacity: 80,
      showHints: false,
      volume: 60,
      quality: 0,
    };
    let volume = -1;
    let paused = false;
    let externalPause = true;
    const pausedCalls: boolean[] = [];
    let deletes = 0;
    let returns = 0;
    const props = new Map<string, string>();

    const ctrl = createModalController({
      getEl: els.getEl,
      getRootStyle: () => ({
        setProperty: (k, v) => {
          props.set(k, v);
        },
      }),
      getSettings: () => settings,
      setSettings: (next) => {
        settings = next;
      },
      setVolume: (v) => {
        volume = v;
      },
      getExternalPause: () => externalPause,
      getPaused: () => paused,
      setPaused: (v) => {
        paused = v;
        pausedCalls.push(v);
      },
      isTitleMode: () => false,
      onSay: () => {},
      onDeleteActiveSave: () => {
        deletes++;
      },
      onReturnTitle: () => {
        returns++;
      },
    });

    assert.equal(ctrl.hasAnyModalOpen(), false);
    assert.equal(ctrl.closeTopModal(), false);

    // Open multiple modals and verify exact close precedence
    els.map.get('tree')!.hidden = false;
    els.map.get('dojo')!.hidden = false;
    els.map.get('panel')!.hidden = false;
    assert.equal(ctrl.hasAnyModalOpen(), true);
    assert.deepEqual([...MODAL_CLOSE_ORDER], ['dojo', 'prosth', 'tree', 'qlog', 'lore', 'map', 'dlg', 'loot']);

    assert.equal(ctrl.closeTopModal(), true);
    assert.equal(els.map.get('dojo')!.hidden, true);
    assert.equal(pausedCalls.at(-1), true, 'closing modal preserves externalPause');

    externalPause = false;
    assert.equal(ctrl.closeTopModal(), true);
    assert.equal(els.map.get('tree')!.hidden, true);
    assert.equal(pausedCalls.at(-1), false);

    // Only panel left -> closes panel without calling setPaused
    const callsBeforePanel = pausedCalls.length;
    assert.equal(ctrl.closeTopModal(), true);
    assert.equal(els.map.get('panel')!.hidden, true);
    assert.equal(pausedCalls.length, callsBeforePanel);

    // closeAllPanels hides all 8 modals
    for (const id of MODAL_IDS) els.map.get(id)!.hidden = false;
    ctrl.closeAllPanels();
    for (const id of MODAL_IDS) assert.equal(els.map.get(id)!.hidden, true);

    // applyUiStyle clamps btnScale, sets CSS vars, updates inputs, hint, and volume
    settings = { ...settings, btnSize: 120, btnOpacity: 45, showHints: true, volume: 25 };
    ctrl.applyUiStyle();
    assert.equal(props.get('--btn-scale'), '1.500');
    assert.equal(props.get('--o'), '0.45');
    assert.equal(els.map.get('sz')!.value, '120');
    assert.equal(els.map.get('op')!.value, '45');
    assert.equal(els.map.get('hint')!.hidden, false);
    assert.equal(volume, 0.25);

    // bindUtilityButtons double-click wipe confirmation and unbind cleanup
    const unbind = ctrl.bindUtilityButtons();
    const wipeEl = els.map.get('wipe')!;
    wipeEl.onclick?.();
    assert.equal(deletes, 0);
    assert.equal(wipeEl.textContent, 'اضغط ثانية للتأكيد');
    wipeEl.onclick?.();
    assert.equal(deletes, 1);
    assert.equal(returns, 1);
    unbind();
    assert.equal(wipeEl.onclick, null);
  });

  it('hudController syncs tool/art/ninjutsu state and caches ninjutsu buff HTML', () => {
    const els = makeFakeElements(['tool', 'art', 'artSwap', 'ninSwap', 'nbuff']);
    const sv = defaultSave();
    sv.artSlots = ['whirlwind', 'ichimonji'];
    sv.artCur = 1;
    let spirit = 0;
    let bestowalBlade = 0;
    let smokeZones: Array<{ x: number; y: number; z: number; rad: number; life: number; maxLife: number }> = [];
    let rigVis: boolean[] = [];
    let emblemsSynced = 0;

    const ctrl = createHudController({
      getEl: els.getEl,
      getSave: () => sv,
      getCurTool: () => 5,
      getToolActive: () => false,
      getHeight: () => 0.5,
      getSpirit: () => spirit,
      isTraining: () => false,
      getActiveArtId: () => 'whirlwind',
      getPlayer: () => ({
        umbrella: { charges: 2, formId: 'umbrella_lilac' },
        abductionReady: null,
        spearPull: null,
        sabimaruCombo: null,
        raven: true,
        ninjutsuReady: null,
        bestowalBlade,
        x: 0,
        y: 0,
        z: 0,
      }),
      setRigVisibility: (fn) => {
        rigVis = [0, 1, 2, 5, 10].map((i) => fn(i));
      },
      getSmokeZones: () => smokeZones,
      getFoes: () => [{ u: { dead: false, ally: 4, allyMax: 10 } }],
      syncEmblemHud: () => {
        emblemsSynced++;
      },
    });

    ctrl.hud();
    assert.equal(els.map.get('tool')!.textContent, 'إغلاق المظلة ★2');
    assert.equal(els.map.get('tool')!.classList.contains('umbrella-open'), true);
    assert.equal(els.map.get('tool')!.classList.contains('lilac'), true);
    assert.equal(els.map.get('tool')!.classList.contains('raven-ready'), true);
    assert.equal(els.map.get('tool')!.classList.contains('no-sp'), false);
    assert.equal(els.map.get('artSwap')!.hidden, false);
    assert.equal(els.map.get('artSwap')!.textContent, 'تقنية 2/2');
    assert.equal(rigVis[3], false, 'umbrella rig hidden while open');
    assert.equal(emblemsSynced, 1);

    // Buff bar caching & reset
    bestowalBlade = 5;
    smokeZones = [{ x: 0, y: 0, z: 0, rad: 6, life: 3, maxLife: 8 }];
    ctrl.renderNinjutsuBuffs();
    const firstHtml = els.map.get('nbuff')!.innerHTML;
    assert.ok(firstHtml.length > 0);
    assert.equal(els.map.get('nbuff')!.hidden, false);

    ctrl.resetNinjutsuBuffSig();
    assert.equal(els.map.get('nbuff')!.hidden, true);
    // After reset, rendering the same HTML again must unhide and rewrite innerHTML
    els.map.get('nbuff')!.innerHTML = '';
    ctrl.renderNinjutsuBuffs();
    assert.equal(els.map.get('nbuff')!.hidden, false);
    assert.equal(els.map.get('nbuff')!.innerHTML, firstHtml);
  });

  it('inputController pairs listeners 1:1 and enforces wheel, dead-hotkey, escape, and visibility guards', () => {
    const els = makeFakeElements(['panel', 'tree', 'prosth', 'map', 'qlog', 'lore', 'dojo']);
    const winAdds: Array<[string, unknown, unknown]> = [];
    const winRemoves: Array<[string, unknown, unknown]> = [];
    const docAdds: Array<[string, unknown, unknown]> = [];
    const docRemoves: Array<[string, unknown, unknown]> = [];
    const fakeDoc = {
      hidden: false,
      addEventListener: (t: string, fn: unknown, opt?: unknown) => docAdds.push([t, fn, opt]),
      removeEventListener: (t: string, fn: unknown, opt?: unknown) => docRemoves.push([t, fn, opt]),
    };

    let paused = false;
    let externalPause = false;
    let titleMode = false;
    let dead = false;
    let modalOpen = false;
    let camDelta = 0;
    let pauseReqs = 0;
    let closeCalls = 0;
    let treeCalls = 0;
    let clears = 0;
    let suspends = 0;
    let unlocks = 0;
    let persists = 0;
    const onResize = () => {};

    const ctrl = createInputController({
      getEl: els.getEl,
      getWindow: () => ({
        addEventListener: (t: string, fn: unknown, opt?: unknown) => winAdds.push([t, fn, opt]),
        removeEventListener: (t: string, fn: unknown, opt?: unknown) => winRemoves.push([t, fn, opt]),
      }) as unknown as Pick<Window, 'addEventListener' | 'removeEventListener'>,
      getDocument: () => fakeDoc as unknown as {
        hidden: boolean;
        addEventListener: Document['addEventListener'];
        removeEventListener: Document['removeEventListener'];
      },
      isTitleMode: () => titleMode,
      isPaused: () => paused,
      isExternalPause: () => externalPause,
      isDead: () => dead,
      hasAnyModalOpen: () => modalOpen,
      closeTopModal: () => {
        closeCalls++;
        modalOpen = false;
        return true;
      },
      setPaused: (v) => {
        paused = v;
      },
      onPauseRequest: () => {
        pauseReqs++;
      },
      adjustCameraDist: (d) => {
        camDelta += d;
      },
      setKey: () => {},
      setJumpHeld: () => {},
      queueJump: () => {},
      queueDodge: () => {},
      setDiveHeld: () => {},
      openTree: () => {
        treeCalls++;
      },
      getTreeTab: () => '',
      openProsth: () => {},
      getCurTool: () => 0,
      setCurTool: () => {},
      isToolActive: () => false,
      openMap: () => {},
      handleInventoryKey: () => {},
      openQuestLog: () => {},
      openLoreLog: () => {},
      handleDojoKey: () => {},
      toggleLock: () => {},
      cycleLockTarget: () => {},
      drink: () => {},
      grapple: () => {},
      interact: () => {},
      handleCrouchOrWallKey: () => {},
      useTool: () => {},
      releaseTool: () => {},
      pressCombatArt: () => {},
      releaseCombatArt: () => {},
      swapCombatArt: () => {},
      swapNinjutsu: () => {},
      swapTool: () => {},
      selectToolSlotFeedback: () => {},
      useQuickItem: () => {},
      strike: () => {},
      guardDown: () => {},
      guardUp: () => {},
      clearTouchInput: () => {
        clears++;
      },
      suspendAudio: () => {
        suspends++;
      },
      unlockAudio: () => {
        unlocks++;
      },
      persist: () => {
        persists++;
      },
      onResize,
    });

    // Idempotent attach & exact 1:1 dispose
    ctrl.attach();
    ctrl.attach();
    assert.equal(winAdds.length, 6);
    assert.equal(docAdds.length, 1);
    assert.equal(winAdds[0][0], 'resize');
    assert.equal(winAdds[0][1], onResize);
    assert.equal(winAdds[5][0], 'pointerdown');
    assert.equal(winAdds[5][2], true);

    ctrl.dispose();
    ctrl.dispose();
    assert.equal(winRemoves.length, 6);
    assert.equal(docRemoves.length, 1);
    for (let i = 0; i < winAdds.length; i++) {
      assert.deepEqual(winRemoves[i], winAdds[i]);
    }
    assert.deepEqual(docRemoves[0], docAdds[0]);

    // Wheel blocked when paused, externalPause, title, modal, or panel open
    const wheelEv = { deltaY: 100 } as WheelEvent;
    ctrl.onWheel(wheelEv);
    assert.equal(camDelta, 0.5);
    paused = true;
    ctrl.onWheel(wheelEv);
    paused = false;
    externalPause = true;
    ctrl.onWheel(wheelEv);
    externalPause = false;
    titleMode = true;
    ctrl.onWheel(wheelEv);
    titleMode = false;
    modalOpen = true;
    ctrl.onWheel(wheelEv);
    modalOpen = false;
    els.map.get('panel')!.hidden = false;
    ctrl.onWheel(wheelEv);
    els.map.get('panel')!.hidden = true;
    assert.equal(camDelta, 0.5);

    // Dead blocks modal hotkeys & Escape
    dead = true;
    ctrl.onKeyDown({ code: 'KeyB', repeat: false, preventDefault() {} } as KeyboardEvent);
    ctrl.onKeyDown({ code: 'Escape', repeat: false, preventDefault() {} } as KeyboardEvent);
    assert.equal(treeCalls, 0);
    assert.equal(pauseReqs, 0);
    assert.equal(closeCalls, 0);

    // Escape closes top modal before requesting pause
    dead = false;
    modalOpen = true;
    ctrl.onKeyDown({ code: 'Escape', repeat: false, preventDefault() {} } as KeyboardEvent);
    assert.equal(closeCalls, 1);
    assert.equal(pauseReqs, 0);
    ctrl.onKeyDown({ code: 'Escape', repeat: false, preventDefault() {} } as KeyboardEvent);
    assert.equal(pauseReqs, 1);

    // Visibility hide clears touch, suspends audio, persists, pauses
    fakeDoc.hidden = true;
    ctrl.onVisibilityChange();
    assert.equal(clears, 1);
    assert.equal(suspends, 1);
    assert.equal(persists, 1);
    assert.equal(pauseReqs, 2);

    // Global pointerdown unlocks audio
    ctrl.onPointerDownGlobal();
    assert.equal(unlocks, 1);
  });
});
