export interface AudioController {
  play: (freq: number, duration: number) => void;
  setVolume: (vol01: number) => void;
  unlock: () => void;
  suspend: () => void;
  dispose: () => void;
}

export function createAudioController(initialVol01: number): AudioController {
  let ac: AudioContext | null = null;
  let volume = initialVol01;

  const play = (freq: number, duration: number) => {
    if (!ac || (typeof document !== 'undefined' && document.hidden) || volume <= 0.005) return;
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(freq, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(freq * 0.4, ac.currentTime + duration);
    g.gain.setValueAtTime(0.07 * volume, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    o.connect(g);
    g.connect(ac.destination);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
    o.start();
    o.stop(ac.currentTime + duration);
  };

  const setVolume = (vol01: number) => {
    volume = vol01;
  };

  const unlock = () => {
    if (!ac) {
      try {
        ac = new AudioContext();
      } catch {
        // ignore
      }
    } else if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
  };

  const suspend = () => {
    if (ac && ac.state === 'running') {
      ac.suspend().catch(() => {});
    }
  };

  const dispose = () => {
    if (ac) {
      ac.close().catch(() => {});
      ac = null;
    }
  };

  return { play, setVolume, unlock, suspend, dispose };
}
