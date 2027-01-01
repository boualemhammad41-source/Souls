import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameHandle } from './game/engine';
import {
  listSaveSlots,
  getMostRecentSlot,
  createFreshSlotSave,
  deleteSlotSave,
  setActiveSlot,
  type SaveSlotSummary,
} from './game/narrative/saveSlots';
import {
  loadSettings,
  saveSettings,
  type GameSettings,
  type EndingId,
  type BossWinPayload,
} from './game/narrative/flowData';
import { CUTSCENES } from './game/narrative/storyData';
import { isFullscreenActive, toggleFullscreen, onFullscreenChange } from './game/core/fullscreen';
import { GameHud } from './components/GameHud';
import { TitleScreen } from './components/TitleScreen';
import { IntroOverlay } from './components/IntroOverlay';
import { PauseMenu } from './components/PauseMenu';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { SettingsModal } from './components/SettingsModal';
import { BossWinModal } from './components/BossWinModal';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { EndingModal } from './components/EndingModal';

type ScreenMode = 'title' | 'intro' | 'playing' | 'paused';
type SlotModalMode = 'load' | 'new' | null;

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<GameHandle | null>(null);

  const [contextLost, setContextLost] = useState(false);
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [slotId, setSlotId] = useState<number>(() => getMostRecentSlot() ?? 1);
  const [sessionKey, setSessionKey] = useState(0);
  const [pendingStartAfterMount, setPendingStartAfterMount] = useState<'none' | 'play' | 'intro'>('none');

  const [slots, setSlots] = useState<SaveSlotSummary[]>(() => listSaveSlots());
  const [slotModal, setSlotModal] = useState<SlotModalMode>(null);
  const [confirmOverwrite, setConfirmOverwrite] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const [introIdx, setIntroIdx] = useState(0);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fsActive, setFsActive] = useState<boolean>(() => isFullscreenActive());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [bossWin, setBossWin] = useState<BossWinPayload | null>(null);
  const [cutscene, setCutscene] = useState<{ id: string; idx: number } | null>(null);
  const [endingModal, setEndingModal] = useState<{ id: EndingId; summary: SaveSlotSummary } | null>(
    null
  );
  const [backdropFailed, setBackdropFailed] = useState(false);

  const refreshSlots = useCallback(() => {
    setSlots(listSaveSlots());
  }, []);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    const off = onFullscreenChange((active) => setFsActive(active));
    return () => {
      off();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (resyncTimerRef.current) clearTimeout(resyncTimerRef.current);
    };
  }, []);

  const openPause = useCallback(() => {
    setScreen((prev) => {
      if (prev !== 'playing') return prev;
      gameRef.current?.setExternalPause(true);
      refreshSlots();
      return 'paused';
    });
  }, [refreshSlots]);

  const returnToTitle = useCallback(() => {
    gameRef.current?.saveNow();
    setBossWin(null);
    setCutscene(null);
    setEndingModal(null);
    setSlotModal(null);
    setSettingsOpen(false);
    setScreen('title');
    refreshSlots();
    setPendingStartAfterMount('none');
    setSessionKey((k) => k + 1);
  }, [refreshSlots]);

  // Mount / remount Three.js engine when switching save slots or returning to title
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let cancelled = false;
    let handle: GameHandle | null = null;
    let canvas: HTMLCanvasElement | null = null;
    const startMode = pendingStartAfterMount;

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);

    import('./game/engine')
      .then(({ mountGame }) => {
        if (cancelled) return;
        handle = mountGame(el, {
          slotId,
          startInTitle: startMode === 'none',
          initialSettings: loadSettings(),
          onBossWin: (payload) => {
            setBossWin(payload);
          },
          onCutscene: (sceneId) => {
            if (CUTSCENES[sceneId]) setCutscene({ id: sceneId, idx: 0 });
          },
          onEnding: (id, summary) => {
            setEndingModal({ id, summary });
            refreshSlots();
          },
          onPauseRequest: () => openPause(),
          onLoadRequest: () => {
            refreshSlots();
            setConfirmOverwrite(null);
            setConfirmDelete(null);
            setSlotModal('load');
          },
          onReturnTitle: () => returnToTitle(),
          onToast: (txt) => showToast(txt),
          onFullscreenChanged: (active, blocked) => {
            setFsActive(active);
            if (blocked) showToast('قد يمنع المتصفح ملء الشاشة التلقائي هنا');
          },
        });
        gameRef.current = handle;

        if (startMode === 'play') {
          handle.startPlay(true);
          setScreen('playing');
          setPendingStartAfterMount('none');
        } else if (startMode === 'intro') {
          setIntroIdx(0);
          setScreen('intro');
          setPendingStartAfterMount('none');
        }

        canvas = el.querySelector('canvas');
        canvas?.addEventListener('webglcontextlost', onLost);
        canvas?.addEventListener('webglcontextrestored', onRestored);
      })
      .catch(() => {
        if (!cancelled) showToast('تعذّر تحميل محرك اللعبة، يرجى إعادة تحميل الصفحة');
      });

    return () => {
      cancelled = true;
      canvas?.removeEventListener('webglcontextlost', onLost);
      canvas?.removeEventListener('webglcontextrestored', onRestored);
      if (handle) {
        handle.dispose();
        if (gameRef.current === handle) gameRef.current = null;
      }
    };
    // Intentionally remount only when sessionKey or slotId explicitly transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionKey, slotId]);

  // Allow Escape to close React overlays cleanly before engine keydown listener runs
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || e.repeat) return;
      if (settingsOpen) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setSettingsOpen(false);
        return;
      }
      if (slotModal) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setSlotModal(null);
        setConfirmDelete(null);
        setConfirmOverwrite(null);
        return;
      }
      if (cutscene) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setCutscene(null);
        if (!bossWin && !endingModal && screen === 'playing') {
          gameRef.current?.setExternalPause(false);
        }
        return;
      }
      if (screen === 'paused') {
        e.preventDefault();
        e.stopImmediatePropagation();
        gameRef.current?.setExternalPause(false);
        setScreen('playing');
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [settingsOpen, slotModal, cutscene, bossWin, endingModal, screen]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      gameRef.current?.applySettings(next);
      return next;
    });
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const res = await toggleFullscreen();
    setFsActive(res.active);
    if (res.blocked) showToast('يمكنك تفعيل ملء الشاشة من قائمة المتصفح أو إضافة التطبيق للشاشة الرئيسية');
    if (resyncTimerRef.current) clearTimeout(resyncTimerRef.current);
    resyncTimerRef.current = setTimeout(() => {
      resyncTimerRef.current = null;
      gameRef.current?.resyncCamera();
    }, 120);
  }, [showToast]);

  const latestSlot = slots
    .filter((s) => s.exists)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null;

  const startContinue = () => {
    if (!latestSlot) return;
    setActiveSlot(latestSlot.slot);
    if (latestSlot.slot === slotId && gameRef.current && screen === 'title') {
      gameRef.current.startPlay(true);
      setScreen('playing');
    } else {
      setSlotId(latestSlot.slot);
      setPendingStartAfterMount('play');
      setSessionKey((k) => k + 1);
    }
  };

  const handleNewGameClick = () => {
    refreshSlots();
    setConfirmOverwrite(null);
    setConfirmDelete(null);
    const hasAny = listSaveSlots().some((s) => s.exists);
    if (!hasAny) {
      createFreshSlotSave(1);
      refreshSlots();
      setSlotId(1);
      setPendingStartAfterMount('intro');
      setSessionKey((k) => k + 1);
      return;
    }
    setSlotModal('new');
  };

  const startNewInSlot = (targetSlot: number) => {
    createFreshSlotSave(targetSlot);
    refreshSlots();
    setSlotModal(null);
    setConfirmOverwrite(null);
    setBossWin(null);
    setEndingModal(null);
    setSlotId(targetSlot);
    setPendingStartAfterMount('intro');
    setSessionKey((k) => k + 1);
  };

  const loadSlot = (targetSlot: number) => {
    setActiveSlot(targetSlot);
    setSlotModal(null);
    setConfirmDelete(null);
    setBossWin(null);
    setEndingModal(null);
    setSlotId(targetSlot);
    setPendingStartAfterMount('play');
    setSessionKey((k) => k + 1);
    showToast(`تم تحميل الخانة ${targetSlot}`);
  };

  const removeSlot = (targetSlot: number) => {
    deleteSlotSave(targetSlot);
    setConfirmDelete(null);
    refreshSlots();
    showToast(`تم حذف الخانة ${targetSlot}`);
  };

  const finishIntro = () => {
    gameRef.current?.startPlay(true);
    setScreen('playing');
    refreshSlots();
  };

  const resumeFromPause = () => {
    setSettingsOpen(false);
    setSlotModal(null);
    gameRef.current?.setExternalPause(false);
    setScreen('playing');
  };

  const closeBossWin = () => {
    setBossWin(null);
    if (!cutscene && !endingModal && screen === 'playing') {
      gameRef.current?.setExternalPause(false);
    }
  };

  const closeCutscene = () => {
    setCutscene(null);
    if (!bossWin && !endingModal && screen === 'playing') {
      gameRef.current?.setExternalPause(false);
    }
  };

  const closeEndingFreeRoam = () => {
    setEndingModal(null);
    gameRef.current?.setExternalPause(false);
    setScreen('playing');
    showToast('يمكنك الآن متابعة الاستكشاف وقاعة التدريب');
  };

  const isHudVisible = screen === 'playing' || screen === 'paused';

  return (
    <div className="game-shell" dir="rtl">
      <div id="game-mount" ref={mountRef} />

      {contextLost && (
        <div className="ctx-lost">
          توقف عرض الرسوم ثلاثية الأبعاد مؤقتًا. أعد تحميل الصفحة لاستئناف اللعب.
        </div>
      )}

      <div id="uw" hidden />
      <div id="stfx" hidden />

      <GameHud isVisible={isHudVisible} fsActive={fsActive} />

      {screen === 'title' && (
        <TitleScreen
          backdropFailed={backdropFailed}
          onBackdropError={() => setBackdropFailed(true)}
          fsActive={fsActive}
          onToggleFullscreen={handleToggleFullscreen}
          latestSlot={latestSlot}
          onContinue={startContinue}
          onNewGame={handleNewGameClick}
          onOpenLoad={() => {
            refreshSlots();
            setConfirmOverwrite(null);
            setConfirmDelete(null);
            setSlotModal('load');
          }}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen === 'intro' && (
        <IntroOverlay
          backdropFailed={backdropFailed}
          onBackdropError={() => setBackdropFailed(true)}
          introIdx={introIdx}
          onSelectIndex={setIntroIdx}
          onFinish={finishIntro}
        />
      )}

      {screen === 'paused' && !settingsOpen && !slotModal && !bossWin && !endingModal && (
        <PauseMenu
          slotId={slotId}
          regionName={gameRef.current?.getSummary().regionName ?? '—'}
          fsActive={fsActive}
          onResume={resumeFromPause}
          onSaveNow={() => {
            gameRef.current?.saveNow();
            refreshSlots();
          }}
          onOpenLoad={() => {
            refreshSlots();
            setConfirmOverwrite(null);
            setConfirmDelete(null);
            setSlotModal('load');
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleFullscreen={handleToggleFullscreen}
          onReturnToShrine={() => {
            gameRef.current?.returnToShrine();
            setScreen('playing');
          }}
          onReturnTitle={returnToTitle}
        />
      )}

      {slotModal && (
        <SaveSlotsModal
          mode={slotModal}
          slots={slots}
          confirmOverwrite={confirmOverwrite}
          confirmDelete={confirmDelete}
          onClose={() => {
            setSlotModal(null);
            setConfirmOverwrite(null);
            setConfirmDelete(null);
          }}
          onRequestOverwrite={setConfirmOverwrite}
          onRequestDelete={setConfirmDelete}
          onStartNewInSlot={startNewInSlot}
          onLoadSlot={loadSlot}
          onRemoveSlot={removeSlot}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          fsActive={fsActive}
          onUpdate={updateSettings}
          onToggleFullscreen={handleToggleFullscreen}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {bossWin && <BossWinModal payload={bossWin} onContinue={closeBossWin} />}

      {cutscene && !endingModal && !bossWin && (
        <CutsceneOverlay
          cutsceneId={cutscene.id}
          slideIndex={cutscene.idx}
          onSelectIndex={(idx) => setCutscene({ id: cutscene.id, idx })}
          onClose={closeCutscene}
        />
      )}

      {endingModal && (
        <EndingModal
          endingId={endingModal.id}
          summary={endingModal.summary}
          onFreeRoam={closeEndingFreeRoam}
          onNewGame={handleNewGameClick}
          onReturnTitle={returnToTitle}
        />
      )}

      {toast && (
        <div className="app-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
