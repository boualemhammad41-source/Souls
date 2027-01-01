import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createInputController } from '../src/game/core/inputController';
import { createModalController } from '../src/game/ui/modalController';
import { DEFAULT_SETTINGS } from '../src/game/narrative/flowData';

const rootDir = path.resolve(import.meta.dirname, '..');
const readText = (rel: string) => fs.readFileSync(path.join(rootDir, rel), 'utf8');

function makeSimpleEl(id: string, hidden = true) {
  const cls = new Set<string>();
  return {
    id,
    hidden,
    textContent: '',
    value: '',
    onclick: null as null | ((e?: unknown) => unknown),
    oninput: null as null | (() => void),
    classList: {
      toggle: (c: string, force?: boolean) => {
        const next = force === undefined ? !cls.has(c) : force;
        if (next) cls.add(c);
        else cls.delete(c);
        return next;
      },
      add: (c: string) => cls.add(c),
      remove: (c: string) => cls.delete(c),
      contains: (c: string) => cls.has(c),
    },
  };
}

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...collectFiles(abs));
    else if (/\.(ts|tsx)$/.test(ent.name)) out.push(abs);
  }
  return out;
}

describe('Code Audit Fixes & Consistency Verification', () => {
  it('ignores Escape in inputController when already handled (defaultPrevented) and uses capture-phase Escape in App.tsx', () => {
    let pauseRequests = 0;
    let closeRequests = 0;
    const ctrl = createInputController({
      getEl: () => null,
      isTitleMode: () => false,
      isPaused: () => false,
      isExternalPause: () => false,
      isDead: () => false,
      hasAnyModalOpen: () => false,
      closeTopModal: () => {
        closeRequests++;
        return true;
      },
      setPaused: () => {},
      onPauseRequest: () => {
        pauseRequests++;
      },
      adjustCameraDist: () => {},
      setKey: () => {},
      setJumpHeld: () => {},
      queueJump: () => {},
      queueDodge: () => {},
      setDiveHeld: () => {},
      openTree: () => {},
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
      clearTouchInput: () => {},
      suspendAudio: () => {},
      unlockAudio: () => {},
      persist: () => {},
      onResize: () => {},
    });

    ctrl.onKeyDown({ code: 'Escape', repeat: false, defaultPrevented: true } as unknown as KeyboardEvent);
    assert.equal(pauseRequests, 0);
    assert.equal(closeRequests, 0);

    ctrl.onKeyDown({ code: 'Escape', repeat: false, defaultPrevented: false } as unknown as KeyboardEvent);
    assert.equal(pauseRequests, 1);

    const appSrc = readText('src/App.tsx');
    assert.match(appSrc, /window\.addEventListener\('keydown',\s*onKey,\s*true\)/);
    assert.match(appSrc, /e\.code !== 'Escape' \|\| e\.repeat/);
    assert.match(appSrc, /e\.stopImmediatePropagation\(\)/);
  });

  it('resets wipe confirmation text and flag on panel close and utility unbind', () => {
    const els = new Map([
      ['panel', makeSimpleEl('panel', false)],
      ['opt', makeSimpleEl('opt', false)],
      ['wipe', makeSimpleEl('wipe', false)],
    ]);
    els.get('wipe')!.textContent = 'مسح التقدم';
    let deleted = 0;

    const modalCtrl = createModalController({
      getEl: (id) => (els.get(id) as unknown as HTMLElement) ?? null,
      getRootStyle: () => ({ setProperty: () => {} }),
      getSettings: () => ({ ...DEFAULT_SETTINGS }),
      setSettings: () => {},
      setVolume: () => {},
      getExternalPause: () => false,
      getPaused: () => false,
      setPaused: () => {},
      isTitleMode: () => false,
      onSay: () => {},
      onDeleteActiveSave: () => {
        deleted++;
      },
    });

    const unbind = modalCtrl.bindUtilityButtons();
    const wipe = els.get('wipe')!;
    const opt = els.get('opt')!;

    // First click arms confirmation
    wipe.onclick?.();
    assert.equal(wipe.textContent, 'اضغط ثانية للتأكيد');
    assert.equal(deleted, 0);

    // Closing panel resets confirmation instead of deleting on next click
    assert.equal(modalCtrl.closeTopModal(), true);
    assert.equal(wipe.textContent, 'مسح التقدم');
    wipe.onclick?.();
    assert.equal(wipe.textContent, 'اضغط ثانية للتأكيد');
    assert.equal(deleted, 0);

    // Toggling opt closed also resets confirmation
    els.get('panel')!.hidden = false;
    opt.onclick?.();
    assert.equal(els.get('panel')!.hidden, true);
    assert.equal(wipe.textContent, 'مسح التقدم');

    // Re-arm and unbind clears handlers and resets text
    wipe.onclick?.();
    assert.equal(wipe.textContent, 'اضغط ثانية للتأكيد');
    unbind();
    assert.equal(wipe.textContent, 'مسح التقدم');
    assert.equal(wipe.onclick, null);
    assert.equal(opt.onclick, null);
  });

  it('has zero value-level circular dependencies across src/', () => {
    const files = collectFiles(path.join(rootDir, 'src'));
    const graph = new Map<string, string[]>();
    for (const file of files) {
      const txt = fs.readFileSync(file, 'utf8');
      const stripped = txt.replace(/^import\s+type\s+[\s\S]*?from\s+['"][^'"]+['"]\s*;?/gm, '');
      const deps: string[] = [];
      for (const m of stripped.matchAll(/(?:from|import\s*\()\s*['"](\.[^'"]+)['"]/g)) {
        const base = path.resolve(path.dirname(file), m[1]);
        const target = [base, `${base}.ts`, `${base}.tsx`].find(
          (c) => fs.existsSync(c) && fs.statSync(c).isFile()
        );
        if (target) deps.push(path.relative(rootDir, target).split(path.sep).join('/'));
      }
      graph.set(path.relative(rootDir, file).split(path.sep).join('/'), [...new Set(deps)]);
    }

    const cycles: string[] = [];
    const visited = new Set<string>();
    const onStack = new Set<string>();
    const stack: string[] = [];
    const dfs = (u: string) => {
      visited.add(u);
      onStack.add(u);
      stack.push(u);
      for (const v of graph.get(u) || []) {
        if (!visited.has(v)) dfs(v);
        else if (onStack.has(v)) cycles.push([...stack.slice(stack.indexOf(v)), v].join(' -> '));
      }
      stack.pop();
      onStack.delete(u);
    };
    for (const k of graph.keys()) if (!visited.has(k)) dfs(k);
    assert.deepEqual(cycles, []);
  });

  it('enforces externalPause, guards HUD side buttons, deduplicates crouch/wall toggle, and unbinds persistent DOM handlers', () => {
    const engineSrc = readText('src/game/engine.ts');
    assert.match(engineSrc, /paused = v \|\| externalPause;/);
    assert.match(engineSrc, /const canOpenHudPanel = \(\) => !titleMode && !externalPause && !me\.dead;/);
    assert.match(engineSrc, /handleCrouchOrWallKey:\s*handleCrouchOrWallToggle/);
    assert.match(engineSrc, /unbindUpgradeHandlers\(\);/);
    assert.match(engineSrc, /narUI\.unbindHandlers\(\);/);
    assert.match(engineSrc, /mapCtrl\.unbindHandlers\(\);/);
    assert.match(engineSrc, /while \(hudUnbinders\.length\) hudUnbinders\.pop\(\)!\(\);/);

    assert.match(readText('src/game/ui/uiModals.ts'), /unbindHandlers/);
    assert.match(readText('src/game/ui/upgradePanels.ts'), /unbindHandlers/);
    assert.match(readText('src/game/world/mapAndNpcs.ts'), /unbindHandlers/);
  });
});
