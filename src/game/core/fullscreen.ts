type DocWithVendorFS = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type ElWithVendorFS = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function isFullscreenActive(): boolean {
  const doc = document as DocWithVendorFS;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export function isFullscreenSupported(): boolean {
  const el = document.documentElement as ElWithVendorFS;
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

export async function toggleFullscreen(): Promise<{ active: boolean; blocked: boolean }> {
  const doc = document as DocWithVendorFS;
  const el = document.documentElement as ElWithVendorFS;
  try {
    if (isFullscreenActive()) {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      return { active: false, blocked: false };
    }
    if (el.requestFullscreen) {
      await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      return { active: true, blocked: false };
    }
    if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
      return { active: true, blocked: false };
    }
    return { active: false, blocked: true };
  } catch {
    return { active: isFullscreenActive(), blocked: true };
  }
}

export function onFullscreenChange(cb: (active: boolean) => void): () => void {
  const handler = () => cb(isFullscreenActive());
  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
  return () => {
    document.removeEventListener('fullscreenchange', handler);
    document.removeEventListener('webkitfullscreenchange', handler);
  };
}
