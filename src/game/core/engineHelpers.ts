import * as T from 'three';
import { clamp } from '../world/world';

export interface DomHelpers {
  $: (id: string) => HTMLElement;
  setHidden: (el: HTMLElement | null | undefined, hVal: boolean) => void;
  setText: (el: HTMLElement | null | undefined, txt: string) => void;
  setCls: (el: HTMLElement | null | undefined, cls: string, on: boolean) => void;
  setPct: (el: HTMLElement | null | undefined, pct: number) => void;
}

export function createDomHelpers(): DomHelpers {
  const domCache = new Map<string, HTMLElement>();
  const pctCache = new WeakMap<HTMLElement, string>();

  const $ = (id: string): HTMLElement => {
    let el = domCache.get(id);
    if (!el || !el.isConnected) {
      el = document.getElementById(id) || undefined;
      if (el) domCache.set(id, el);
    }
    return el!;
  };

  const setHidden = (el: HTMLElement | null | undefined, hVal: boolean) => {
    if (el && el.hidden !== hVal) el.hidden = hVal;
  };

  const setText = (el: HTMLElement | null | undefined, txt: string) => {
    if (el && el.textContent !== txt) el.textContent = txt;
  };

  const setCls = (el: HTMLElement | null | undefined, cls: string, on: boolean) => {
    if (el && el.classList.contains(cls) !== on) el.classList.toggle(cls, on);
  };

  const setPct = (el: HTMLElement | null | undefined, pct: number) => {
    if (!el) return;
    const v = clamp(pct, 0, 100).toFixed(1) + '%';
    if (pctCache.get(el) !== v) {
      pctCache.set(el, v);
      el.style.width = v;
    }
  };

  return { $, setHidden, setText, setCls, setPct };
}

export function disposeOwned(obj: T.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as T.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const matsArr = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of matsArr) {
        if (mat.userData?.ownedMat) mat.dispose();
      }
    }
  });
}

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
}

