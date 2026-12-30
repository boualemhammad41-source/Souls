import { useCallback, useEffect, useRef, useState } from 'react';
import { mountGame, GameHandle } from './game/engine';
import {
  listSaveSlots,
  getMostRecentSlot,
  createFreshSlotSave,
  deleteSlotSave,
  setActiveSlot,
  formatPlaytime,
  formatSavedDate,
  SaveSlotSummary,
} from './game/saveSlots';
import {
  loadSettings,
  saveSettings,
  GameSettings,
  STORY_INTRO_SCENES,
  ENDINGS,
  EndingId,
  BossWinPayload,
} from './game/flowData';
import { CUTSCENES } from './game/storyData';
import { isFullscreenActive, toggleFullscreen, onFullscreenChange } from './game/fullscreen';
import TITLE_BACKDROP from './assets/images/title_valley_backdrop_1798120168979.jpg';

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

  const [bossWin, setBossWin] = useState<BossWinPayload | null>(null);
  const [cutscene, setCutscene] = useState<{ id: string; idx: number } | null>(null);
  const [endingModal, setEndingModal] = useState<{ id: EndingId; summary: SaveSlotSummary } | null>(
    null
  );
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [aokibaState, setAokibaState] = useState<{ active: boolean; loading: boolean; error?: string | null }>({
    active: false,
    loading: false,
    error: null,
  });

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

    const handle = mountGame(el, {
      slotId,
      startInTitle: pendingStartAfterMount === 'none',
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
      onAokibaStateChange: (next) => setAokibaState(next),
    });
    gameRef.current = handle;
    setAokibaState({ active: false, loading: false, error: null });

    if (pendingStartAfterMount === 'play') {
      handle.startPlay(true);
      setScreen('playing');
      setPendingStartAfterMount('none');
    } else if (pendingStartAfterMount === 'intro') {
      setIntroIdx(0);
      setScreen('intro');
      setPendingStartAfterMount('none');
    }

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    const canvas = el.querySelector('canvas');
    canvas?.addEventListener('webglcontextlost', onLost);
    canvas?.addEventListener('webglcontextrestored', onRestored);

    return () => {
      canvas?.removeEventListener('webglcontextlost', onLost);
      canvas?.removeEventListener('webglcontextrestored', onRestored);
      setAokibaState({ active: false, loading: false, error: null });
      handle.dispose();
      if (gameRef.current === handle) gameRef.current = null;
    };
    // Intentionally remount only when sessionKey or slotId explicitly transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionKey, slotId]);

  // Allow Escape to close React overlays cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      if (settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (slotModal) {
        setSlotModal(null);
        setConfirmDelete(null);
        setConfirmOverwrite(null);
        return;
      }
      if (cutscene) {
        setCutscene(null);
        if (!bossWin && !endingModal && screen === 'playing') {
          gameRef.current?.setExternalPause(false);
        }
        return;
      }
      if (screen === 'paused') {
        gameRef.current?.setExternalPause(false);
        setScreen('playing');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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
    setTimeout(() => gameRef.current?.resyncCamera(), 120);
  }, [showToast]);

  const handleToggleAokiba = useCallback(async () => {
    if (!gameRef.current || aokibaState.loading) return;
    if (screen === 'paused') {
      gameRef.current.setExternalPause(false);
      setScreen('playing');
    }
    await gameRef.current.toggleAokibaMode();
  }, [aokibaState.loading, screen]);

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
      if (gameRef.current && screen === 'title') {
        setPendingStartAfterMount('intro');
        setSessionKey((k) => k + 1);
      } else {
        setPendingStartAfterMount('intro');
        setSessionKey((k) => k + 1);
      }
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

  const currentScene = STORY_INTRO_SCENES[introIdx];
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

      {/* Gameplay HUD */}
      <div id="hud" className={isHudVisible ? '' : 'hud-hidden'}>
        <div id="v" />
        <div id="place" />
        <div id="hint">
          اليسار للحركة · اليمين للكاميرا · Esc للإيقاف · O للمهام · Y للتاريخ · F2 للتدريب
        </div>
        <div id="stick">
          <i />
        </div>
        <div id="st">
          <i />
        </div>
        <div id="oxy" hidden>
          <span id="oxylbl">الأكسجين</span>
          <div className="bar">
            <i id="oxyfill" style={{ background: '#4cd8ff', margin: 0 }} />
          </div>
        </div>
        <div id="me">
          <div className="bar hp-bar">
            <i id="hp" style={{ background: '#c1382e', margin: 0 }} />
          </div>
          <div className="bar po-bar">
            <i id="po" style={{ background: '#e0a03c' }} />
          </div>
          <div id="spHud" aria-label="رموز الأرواح">
            <span className="sp-glyph">鬼</span>
            <div className="sp-track">
              <i id="spFill" />
            </div>
            <b id="spCount">15/15</b>
            <small id="spBank">+25</small>
          </div>
          <div id="pstat" hidden />
          <div id="nbuff" hidden />
        </div>
        <div id="en" hidden>
          <div id="nm" />
          <div className="bar hp-bar">
            <i id="ehp" style={{ background: '#c1382e' }} />
          </div>
          <div className="bar po-bar">
            <i id="epo" style={{ background: '#e0a03c' }} />
          </div>
          <div id="eres" />
          <div id="estat" hidden />
        </div>
        <div id="msg" />
        <div id="peril" hidden>
          <span id="pkanji">危</span>
          <b id="plbl" />
          <small id="phint" />
          <div className="pbar">
            <i id="pfill" />
          </div>
        </div>
        <div id="ctr" hidden />
        <div id="sec" />
        <div id="res" />

        {/* Contextual world prompts */}
        <button id="act" type="button" hidden />
        <button id="up" type="button" hidden />
        <button id="talk" type="button" hidden>
          تحدّث
        </button>
        <button id="relic" type="button" hidden>
          الكنوز والذكريات
        </button>
        <div id="det" hidden>
          <b>▲</b> <span />
          <div className="bar">
            <i />
          </div>
        </div>

        {/* Modals managed by engine/uiModals */}
        <div id="tree" hidden>
          <header>
            <b />
            <button id="close" type="button">
              إغلاق
            </button>
          </header>
          <nav />
          <main />
        </div>

        <div id="prosth" hidden>
          <header>
            <b />
            <button id="prosthClose" type="button">
              إغلاق
            </button>
          </header>
          <div id="prosthRes" />
          <nav id="prosthNav" />
          <main id="prosthBody" />
        </div>

        <div id="qlog" hidden>
          <header>
            <b>سجل المهام والقرارات</b>
            <button id="qlogClose" type="button">
              إغلاق
            </button>
          </header>
          <nav id="qlogTabs" />
          <main id="qlogBody" />
        </div>

        <div id="lore" hidden>
          <header>
            <b>سجل الأساطير والتاريخ</b>
            <button id="loreClose" type="button">
              إغلاق
            </button>
          </header>
          <nav id="loreTabs" />
          <main id="loreBody" />
        </div>

        <div id="dojoBar" hidden>
          <div className="dojo-bar-main">
            <b id="dojoBarTitle" />
            <span id="dojoBarMeta" />
          </div>
          <div id="dojoPatBtns" hidden>
            <button type="button" data-pat="free">عام</button>
            <button type="button" data-pat="parry">صدّ</button>
            <button type="button" data-pat="mikiri">طعنات</button>
            <button type="button" data-pat="sweep">مسح</button>
            <button type="button" data-pat="lightning">برق</button>
          </div>
          <div className="dojo-bar-act">
            <button id="dojoRetry" type="button">إعادة</button>
            <button id="dojoExit" type="button">خروج</button>
          </div>
        </div>

        <div id="dojo" hidden>
          <header>
            <b>قاعة التدريب والانعكاسات</b>
            <button id="dojoClose" type="button">
              إغلاق
            </button>
          </header>
          <nav id="dojoTabs" />
          <main id="dojoBody" />
        </div>

        <div id="trk" hidden>
          <b />
          <span />
          <div>
            <i>▲</i> <em />
          </div>
        </div>

        <div id="dlg" hidden>
          <b />
          <p />
          <nav />
        </div>

        <canvas id="mini" width="192" height="192" />

        <div id="map" hidden>
          <header>
            <b>خريطة الوادي</b>
            <span>
              <button id="pin" type="button">
                ضع علامة
              </button>{' '}
              <button id="mx" type="button">
                إغلاق
              </button>
            </span>
          </header>
          <canvas id="big" />
          <p />
          <button id="go" type="button" hidden>
            انتقل إلى المعبد
          </button>
        </div>

        <div id="loot" hidden>
          <h2 />
          <div />
          <nav />
        </div>

        {/* Clean Top-Right Utility Controls */}
        <div id="topUtils">
          {import.meta.env.DEV && (
            <button
              id="aokibaTestBtn"
              className={`util-btn ${aokibaState.active ? 'on' : ''}`}
              type="button"
              disabled={aokibaState.loading}
              onClick={handleToggleAokiba}
              title="تبديل تجريبي بين العالم الحالي ومنطقة Aokiba الجديدة (GLB/KTX2)"
            >
              {aokibaState.loading
                ? 'تحميل Aokiba...'
                : aokibaState.active
                  ? 'العودة للعالم'
                  : 'اختبار: Aokiba'}
            </button>
          )}
          <button id="fsBtn" className="util-btn" type="button" aria-label="ملء الشاشة" title="ملء الشاشة">
            {fsActive ? 'تصغير' : 'ملء الشاشة'}
          </button>
          <button id="sideToggle" className="util-btn" type="button" aria-label="القائمة السريعة">
            الأقسام
          </button>
          <button id="pauseBtn" className="util-btn util-accent" type="button" aria-label="إيقاف مؤقت">
            إيقاف
          </button>
        </div>

        {/* Collapsible Quick Dock (hidden cleanly until toggled) */}
        <div id="sideBtns">
          <button id="sk" type="button">
            الشخصية
          </button>
          <button id="bagb" type="button">
            الحقيبة
          </button>
          <button id="qlogb" type="button">
            المهام
          </button>
          <button id="loreb" type="button">
            التاريخ
          </button>
          <button id="artb" type="button">
            التقنيات
          </button>
          <button id="prosthBtn" type="button">
            الأدوات
          </button>
          <button id="dojob" type="button">
            التدريب
          </button>
        </div>

        {/* Keep hidden legacy nodes for engine bindings without cluttering UI */}
        <button id="q" className="top" type="button" hidden>
          الجودة
        </button>
        <button id="opt" className="top" type="button" hidden>
          الأزرار
        </button>
        <div id="panel" hidden>
          <label>
            الحجم <input id="sz" type="range" min="44" max="84" defaultValue="58" />
          </label>
          <label>
            الشفافية <input id="op" type="range" min="30" max="100" defaultValue="88" />
          </label>
          <button id="wipe" type="button">
            مسح التقدم
          </button>
        </div>

        {/* Death & Retry Overlay */}
        <div id="death" hidden>
          <h2>死</h2>
          <p />
          <nav />
        </div>

        {/* Ergonomic Bottom-Right Touch Action Cluster */}
        <button id="light" className="btn-primary" type="button" title="هجوم بسيف كوسابيمارو (J)">
          هجوم
        </button>
        <button id="heavy" className="btn-primary" type="button" title="ضربة ثقيلة / رد صاعقة / ضربة مضادة (K)">
          ثقيل
        </button>
        <button id="block" className="btn-primary" type="button" title="صدّ متتابع بكوسابيمارو (L)">
          صد
        </button>
        <button id="dodge" className="btn-move" type="button">
          مراوغة
        </button>
        <button id="jump" className="btn-move" type="button">
          قفز
        </button>
        <button id="sneak" className="btn-tact" type="button">
          انحناء
        </button>
        <button id="run" className="btn-tact" type="button">
          اندفاع
        </button>
        <button id="lock" className="btn-tact" type="button">
          قفل
        </button>
        <button id="kill" className="btn-ctx-kill" type="button" hidden>
          اغتيال
        </button>
        <button id="heal" className="btn-tact" type="button">
          قرعة
        </button>
        <button id="grap" className="btn-ctx" type="button" hidden>
          خطاف
        </button>
        <button id="tool" className="btn-tool" type="button" />
        <button id="swap" className="btn-tact" type="button">
          بدّل
        </button>
        <button id="art" className="btn-art" type="button" />
        <button id="artSwap" className="btn-tact" type="button" hidden>
          تقنية+
        </button>
        <button id="ninSwap" className="btn-nin" type="button" hidden title="تبديل تقنية النينجوتسو (6)" />
        <button id="item" className="btn-tact" type="button" />
      </div>

      {/* Title Screen */}
      {screen === 'title' && (
        <section className="overlay-screen title-screen" aria-label="الشاشة الرئيسية">
          {!backdropFailed && (
            <img
              src={TITLE_BACKDROP}
              alt=""
              aria-hidden="true"
              className="title-backdrop-img"
              referrerPolicy="no-referrer"
              onError={() => setBackdropFailed(true)}
            />
          )}
          <div className="title-scrim" />
          <div className="title-top-bar">
            <span className="title-meta-note">وادي يامي · أكشن وساموراي</span>
            <button type="button" className="ghost-btn" onClick={handleToggleFullscreen}>
              {fsActive ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            </button>
          </div>

          <div className="title-center">
            <div className="title-seal" aria-hidden="true">闇</div>
            <h1 className="title-heading">طريق الظلام</h1>
            <p className="title-lead">
              واديٌ يغطّيه الضباب، ونصلٌ يستيقظ لاستعادة الختم أو وراثة الظلال
            </p>

            <div className="title-actions">
              {latestSlot && (
                <button type="button" className="menu-btn menu-btn-primary" onClick={startContinue}>
                  <span>متابعة</span>
                  <small className="tabular-nums">
                    خانة {latestSlot.slot} · {latestSlot.regionName} · {latestSlot.progressPct}٪
                  </small>
                </button>
              )}
              <button
                type="button"
                className={`menu-btn ${latestSlot ? '' : 'menu-btn-primary'}`}
                onClick={handleNewGameClick}
              >
                <span>لعبة جديدة</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={() => {
                  refreshSlots();
                  setConfirmOverwrite(null);
                  setConfirmDelete(null);
                  setSlotModal('load');
                }}
              >
                <span>تحميل لعبة</span>
              </button>
              <button type="button" className="menu-btn" onClick={() => setSettingsOpen(true)}>
                <span>الإعدادات</span>
              </button>
            </div>
          </div>

          <div className="title-footer">
            <span>يدعم اللمس للهاتف ولوحة المفاتيح · حفظ تلقائي متعدد الخانات</span>
          </div>
        </section>
      )}

      {/* Skippable Story Intro */}
      {screen === 'intro' && (
        <section className="overlay-screen intro-screen" aria-label="مقدمة القصة">
          {!backdropFailed && (
            <img
              src={TITLE_BACKDROP}
              alt=""
              aria-hidden="true"
              className="intro-backdrop-img"
              referrerPolicy="no-referrer"
              onError={() => setBackdropFailed(true)}
            />
          )}
          <div className="intro-scrim" />
          <div className="intro-header">
            <span className="intro-chapter">{currentScene.chapter}</span>
            <button type="button" className="ghost-btn" onClick={finishIntro}>
              تخطي المقدمة
            </button>
          </div>

          <article key={currentScene.id} className="intro-card">
            <h2>{currentScene.title}</h2>
            <p>{currentScene.body}</p>
          </article>

          <div className="intro-footer">
            <div className="intro-progress" role="tablist" aria-label="مشاهد المقدمة">
              {STORY_INTRO_SCENES.map((sc, i) => (
                <button
                  key={sc.id}
                  type="button"
                  role="tab"
                  aria-selected={i === introIdx}
                  className={i === introIdx ? 'on' : ''}
                  aria-label={`المشهد ${i + 1}`}
                  onClick={() => setIntroIdx(i)}
                />
              ))}
            </div>
            <div className="intro-btns">
              {introIdx > 0 && (
                <button type="button" className="ghost-btn" onClick={() => setIntroIdx((i) => Math.max(0, i - 1))}>
                  السابق
                </button>
              )}
              {introIdx < STORY_INTRO_SCENES.length - 1 ? (
                <button type="button" className="menu-btn menu-btn-primary" onClick={() => setIntroIdx((i) => i + 1)}>
                  التالي
                </button>
              ) : (
                <button type="button" className="menu-btn menu-btn-primary" onClick={finishIntro}>
                  ابدأ الرحلة
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Pause Menu */}
      {screen === 'paused' && !settingsOpen && !slotModal && !bossWin && !endingModal && (
        <section className="overlay-screen modal-backdrop" aria-label="قائمة الإيقاف">
          <div className="lacquer-modal pause-modal">
            <header>
              <h2>إيقاف مؤقت</h2>
              <span className="quiet-meta tabular-nums">
                خانة الحفظ {slotId} · {gameRef.current?.getSummary().regionName ?? '—'}
              </span>
            </header>
            <div className="modal-stack">
              <button type="button" className="menu-btn menu-btn-primary" onClick={resumeFromPause}>
                استئناف اللعب
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={() => {
                  gameRef.current?.saveNow();
                  refreshSlots();
                }}
              >
                حفظ التقدم الآن
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={() => {
                  refreshSlots();
                  setConfirmOverwrite(null);
                  setConfirmDelete(null);
                  setSlotModal('load');
                }}
              >
                تحميل لعبة
              </button>
              <button type="button" className="menu-btn" onClick={() => setSettingsOpen(true)}>
                الإعدادات
              </button>
              <button type="button" className="menu-btn" onClick={handleToggleFullscreen}>
                {fsActive ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={() => {
                  gameRef.current?.returnToShrine();
                  setScreen('playing');
                }}
              >
                {aokibaState.active ? 'العودة لبداية Aokiba' : 'العودة إلى آخر تمثال'}
              </button>
              {import.meta.env.DEV && (
                <button
                  type="button"
                  className={`menu-btn ${aokibaState.active ? 'menu-btn-primary' : ''}`}
                  disabled={aokibaState.loading}
                  onClick={handleToggleAokiba}
                >
                  {aokibaState.loading
                    ? 'جاري تحميل Aokiba...'
                    : aokibaState.active
                      ? 'العودة إلى العالم الحالي'
                      : 'تبديل الاختبار: منطقة Aokiba الجديدة'}
                </button>
              )}
              <button type="button" className="menu-btn menu-btn-danger" onClick={returnToTitle}>
                القائمة الرئيسية
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Multi-Slot Save Picker Modal */}
      {slotModal && (
        <section className="overlay-screen modal-backdrop" aria-label="خانات الحفظ">
          <div className="lacquer-modal slots-modal">
            <header>
              <div>
                <h2>{slotModal === 'new' ? 'اختر خانة للعبة الجديدة' : 'تحميل لعبة محفوظة'}</h2>
                <span className="quiet-meta">
                  {slotModal === 'new'
                    ? 'اختر خانة فارغة أو استبدل حفظًا سابقًا لبدء مغامرة جديدة'
                    : 'اختر إحدى الخانات الثلاث لاستكمال رحلتك'}
                </span>
              </div>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => {
                  setSlotModal(null);
                  setConfirmOverwrite(null);
                  setConfirmDelete(null);
                }}
              >
                إغلاق
              </button>
            </header>

            <div className="slots-list">
              {slots.map((s) => (
                <div key={s.slot} className={`slot-row ${s.exists ? 'occupied' : 'empty'}`}>
                  <div className="slot-info">
                    <div className="slot-title">
                      <b>الخانة {s.slot}</b>
                      {s.exists && (
                        <span className="quiet-meta tabular-nums">
                          {s.regionName} · {s.progressPct}٪
                        </span>
                      )}
                    </div>
                    {s.exists ? (
                      <div className="slot-stats tabular-nums">
                        <span>الوقت: {formatPlaytime(s.playtimeSec)}</span>
                        <span>·</span>
                        <span>الزعماء: {s.bossesCount}/{s.totalBosses}</span>
                        <span>·</span>
                        <span>المهام: {s.questsDone}/{s.totalQuests}</span>
                        <span>·</span>
                        <span>الوفيات: {s.deaths}</span>
                        {s.ending && (
                          <>
                            <span>·</span>
                            <span className="slot-ending">
                              {ENDINGS[s.ending]?.labelShort ?? s.ending}
                            </span>
                          </>
                        )}
                        <div className="slot-date">آخر حفظ: {formatSavedDate(s.updatedAt)}</div>
                      </div>
                    ) : (
                      <div className="slot-stats">لا توجد بيانات محفوظة في هذه الخانة</div>
                    )}
                  </div>

                  <div className="slot-actions">
                    {slotModal === 'new' ? (
                      s.exists && confirmOverwrite === s.slot ? (
                        <>
                          <button
                            type="button"
                            className="menu-btn menu-btn-danger compact"
                            onClick={() => startNewInSlot(s.slot)}
                          >
                            تأكيد الاستبدال
                          </button>
                          <button type="button" className="ghost-btn compact" onClick={() => setConfirmOverwrite(null)}>
                            إلغاء
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="menu-btn menu-btn-primary compact"
                          onClick={() => (s.exists ? setConfirmOverwrite(s.slot) : startNewInSlot(s.slot))}
                        >
                          {s.exists ? 'استبدال' : 'ابدأ هنا'}
                        </button>
                      )
                    ) : (
                      <>
                        <button
                          type="button"
                          className="menu-btn menu-btn-primary compact"
                          disabled={!s.exists}
                          onClick={() => loadSlot(s.slot)}
                        >
                          تحميل
                        </button>
                        {s.exists &&
                          (confirmDelete === s.slot ? (
                            <button
                              type="button"
                              className="menu-btn menu-btn-danger compact"
                              onClick={() => removeSlot(s.slot)}
                            >
                              تأكيد الحذف
                            </button>
                          ) : (
                            <button type="button" className="ghost-btn compact" onClick={() => setConfirmDelete(s.slot)}>
                              حذف
                            </button>
                          ))}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Unified Settings Modal */}
      {settingsOpen && (
        <section className="overlay-screen modal-backdrop" aria-label="إعدادات اللعبة">
          <div className="lacquer-modal settings-modal">
            <header>
              <h2>الإعدادات</h2>
              <button type="button" className="ghost-btn" onClick={() => setSettingsOpen(false)}>
                تم
              </button>
            </header>

            <div className="settings-list">
              <div className="setting-row">
                <label>جودة الرسوم</label>
                <div className="seg-group">
                  {(['عالية', 'متوسطة', 'منخفضة'] as const).map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      className={settings.quality === idx ? 'on' : ''}
                      onClick={() => updateSettings({ quality: idx })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-row">
                <label htmlFor="set-vol">
                  مستوى الصوت <span className="tabular-nums">{settings.volume}٪</span>
                </label>
                <input
                  id="set-vol"
                  type="range"
                  min={0}
                  max={100}
                  value={settings.volume}
                  onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
                />
              </div>

              <div className="setting-row">
                <label htmlFor="set-size">
                  حجم أزرار اللمس <span className="tabular-nums">{settings.btnSize}px</span>
                </label>
                <input
                  id="set-size"
                  type="range"
                  min={44}
                  max={84}
                  value={settings.btnSize}
                  onChange={(e) => updateSettings({ btnSize: Number(e.target.value) })}
                />
              </div>

              <div className="setting-row">
                <label htmlFor="set-op">
                  شفافية الأزرار <span className="tabular-nums">{settings.btnOpacity}٪</span>
                </label>
                <input
                  id="set-op"
                  type="range"
                  min={30}
                  max={100}
                  value={settings.btnOpacity}
                  onChange={(e) => updateSettings({ btnOpacity: Number(e.target.value) })}
                />
              </div>

              <div className="setting-row">
                <label>تلميحات التحكم</label>
                <button
                  type="button"
                  className={`ghost-btn ${settings.showHints ? 'on' : ''}`}
                  onClick={() => updateSettings({ showHints: !settings.showHints })}
                >
                  {settings.showHints ? 'ظاهرة' : 'مخفية'}
                </button>
              </div>

              <div className="setting-row">
                <label>وضع العرض</label>
                <button type="button" className="ghost-btn" onClick={handleToggleFullscreen}>
                  {fsActive ? 'إنهاء ملء الشاشة' : 'تفعيل ملء الشاشة'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Boss Victory Overlay */}
      {bossWin && (
        <section className="overlay-screen modal-backdrop" aria-label="انتصار على الزعيم">
          <div className={`lacquer-modal boss-win-modal ${bossWin.isFinalBoss ? 'final' : ''}`}>
            <div className="boss-stamp" aria-hidden="true">{bossWin.stamp}</div>
            <h2>{bossWin.isFinalBoss ? 'سقط سيد القلعة' : 'تم القضاء على الزعيم'}</h2>
            <p className="boss-name">{bossWin.name}</p>

            <div className="reward-grid">
              {bossWin.cards.map(([glyph, title, desc], i) => (
                <div key={`${title}-${i}`} className="reward-item">
                  <span className="reward-glyph" aria-hidden="true">{glyph}</span>
                  <div>
                    <b>{title}</b>
                    <small>{desc}</small>
                  </div>
                </div>
              ))}
            </div>

            {bossWin.nextHint && <p className="boss-next-hint">{bossWin.nextHint}</p>}

            <button type="button" className="menu-btn menu-btn-primary" onClick={closeBossWin}>
              متابعة
            </button>
          </div>
        </section>
      )}

      {/* Short Skippable In-Game Cutscene Overlay */}
      {cutscene && CUTSCENES[cutscene.id] && !endingModal && !bossWin && (() => {
        const cs = CUTSCENES[cutscene.id];
        const slide = cs.slides[cutscene.idx] || cs.slides[0];
        const isLast = cutscene.idx >= cs.slides.length - 1;
        return (
          <section className={`overlay-screen cutscene-overlay tone-${cs.tone}`} aria-label="مشهد قصصي">
            <div className="intro-inner">
              <div className="intro-top">
                <span className="intro-chapter">{slide.chapter}</span>
                <button type="button" className="ghost-btn" onClick={closeCutscene}>
                  تخطي المشهد
                </button>
              </div>
              <article key={`${cs.id}-${cutscene.idx}`} className="intro-card">
                <h2>{slide.title}</h2>
                <p>{slide.body}</p>
              </article>
              <div className="intro-footer">
                <div className="intro-progress" aria-hidden="true">
                  {cs.slides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      className={i === cutscene.idx ? 'on' : ''}
                      onClick={() => setCutscene({ id: cs.id, idx: i })}
                    />
                  ))}
                </div>
                <div className="intro-btns">
                  {isLast ? (
                    <button type="button" className="menu-btn menu-btn-primary" onClick={closeCutscene}>
                      متابعة اللعب
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="menu-btn menu-btn-primary"
                      onClick={() => setCutscene({ id: cs.id, idx: cutscene.idx + 1 })}
                    >
                      التالي
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Ending / Final Victory Screen */}
      {endingModal && (
        <section
          className={`overlay-screen ending-screen ${ENDINGS[endingModal.id].cssClass}`}
          aria-label="نهاية اللعبة"
        >
          <div className="ending-inner">
            <div className="ending-stamp" aria-hidden="true">{ENDINGS[endingModal.id].stamp}</div>
            <h1 className="ending-title">{ENDINGS[endingModal.id].title}</h1>
            <p className="ending-sub">{ENDINGS[endingModal.id].subtitle}</p>
            <p className="ending-summary">{ENDINGS[endingModal.id].summary}</p>
            <div className="ending-epilogue">
              {ENDINGS[endingModal.id].epilogue.map((line, i) => (
                <span key={i}>• {line}</span>
              ))}
            </div>
            <div className="ending-rewards">{ENDINGS[endingModal.id].rewardLine}</div>

            <div className="ending-stats tabular-nums">
              <div>
                <b>{formatPlaytime(endingModal.summary.playtimeSec)}</b>
                <span>وقت اللعب</span>
              </div>
              <div>
                <b>{endingModal.summary.bossesCount}/{endingModal.summary.totalBosses}</b>
                <span>الزعماء</span>
              </div>
              <div>
                <b>{endingModal.summary.regionsCount}/{endingModal.summary.totalRegions}</b>
                <span>المناطق</span>
              </div>
              <div>
                <b>{endingModal.summary.questsDone}/{endingModal.summary.totalQuests}</b>
                <span>المهام</span>
              </div>
              <div>
                <b>{endingModal.summary.deaths}</b>
                <span>الوفيات</span>
              </div>
              <div>
                <b>{endingModal.summary.killsTotal}</b>
                <span>الهزائم</span>
              </div>
            </div>

            <div className="ending-actions">
              <button type="button" className="menu-btn menu-btn-primary" onClick={closeEndingFreeRoam}>
                مواصلة الاستكشاف
              </button>
              <button type="button" className="menu-btn" onClick={handleNewGameClick}>
                لعبة جديدة
              </button>
              <button type="button" className="menu-btn" onClick={returnToTitle}>
                القائمة الرئيسية
              </button>
            </div>
          </div>
        </section>
      )}

      {toast && (
        <div className="app-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
