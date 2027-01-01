import type * as T from 'three';
import { STATUS_ORDER, createStatusState, type StatusState } from './statusEffects';
import {
  REMATCH_BOSSES,
  ensureTraining,
  formatArenaTime,
  gradeForTime,
  type GauntletDef,
  type RewardBundle,
  type TrainingDrillDef,
} from './training';

export type DojoPattern = 'free' | 'parry' | 'mikiri' | 'sweep' | 'lightning';

export interface StorySnapshot {
  x: number;
  y: number;
  z: number;
  rotY: number;
  yaw: number;
  pitch: number;
  hp: number;
  po: number;
  spirit: number;
  emblemBank: number;
  buffA: number;
  buffD: number;
  inv: number;
  statuses: StatusState;
}

export interface ArenaSession<TFoe> {
  mode: 'training' | 'rematch' | 'gauntlet';
  drill?: TrainingDrillDef;
  bossId?: string;
  gauntlet?: GauntletDef;
  roundIdx: number;
  progress: number;
  timer: number;
  pattern: DojoPattern;
  snapshot: StorySnapshot;
  foe: TFoe | null;
  respawnT: number;
  transitionT: number;
  ended: boolean;
}

export interface ArenaFoeLike extends T.Object3D {
  u: {
    st: string;
    alert: number;
    cd: number;
    hp: number;
    dead: boolean;
    aimLine?: T.Object3D | null;
    y: { hp: number };
  };
}

export interface ArenaControllerContext<TFoe extends ArenaFoeLike> {
  arenaX: number;
  arenaZ: number;
  arenaR: number;
  scene: T.Scene;
  player: T.Object3D;
  foes: TFoe[];
  sv: { emblemBank?: number; training?: unknown };
  $: (id: string) => HTMLElement;
  getSession: () => ArenaSession<TFoe> | null;
  setSession: (s: ArenaSession<TFoe> | null) => void;
  getTarget: () => TFoe | null;
  lock: (f: TFoe | null) => void;
  clearOwnerTimers: (owner: unknown) => void;
  clearSpecialHazards: () => void;
  clearArtWaves: () => void;
  spawnFoe: (type: string, x: number, z: number) => TFoe;
  grantRewardBundle: (r: RewardBundle) => void;
  persist: () => void;
  sound: (freq: number, dur: number) => void;
  say: (msg: string, dur?: number) => void;
  panel: (
    title: string,
    rows: [string, string, string][],
    btns: [string, () => void][]
  ) => void;
  closeAllPanels: () => void;
  setPaused: (v: boolean) => void;
  hud: () => void;
  openDojo: (open: boolean) => void;
  captureSnapshot: () => StorySnapshot;
  resetPlayerForArena: () => void;
  restoreSnapshot: (snap: StorySnapshot) => void;
  clampPlayerBoundary: () => void;
  maintainTrainingPlayer: () => void;
}

export function cloneStatuses(src: StatusState): StatusState {
  const out = createStatusState();
  for (const k of STATUS_ORDER) out[k] = { ...src[k] };
  return out;
}

export function createArenaController<TFoe extends ArenaFoeLike>(ctx: ArenaControllerContext<TFoe>) {
  const {
    arenaX,
    arenaZ,
    scene,
    foes,
    sv,
    $,
    getSession,
    setSession,
    getTarget,
    lock,
    clearOwnerTimers,
    clearSpecialHazards,
    clearArtWaves,
    spawnFoe,
    grantRewardBundle,
    persist,
    sound,
    say,
    panel,
    closeAllPanels,
    setPaused,
    hud,
    openDojo,
    captureSnapshot,
    resetPlayerForArena,
    restoreSnapshot,
    clampPlayerBoundary,
    maintainTrainingPlayer,
  } = ctx;

  let lastDojoBarSig = '';

  const removeArenaFoe = () => {
    const arenaSession = getSession();
    if (!arenaSession?.foe) return;
    const af = arenaSession.foe;
    clearOwnerTimers(af.u);
    const idx = foes.indexOf(af);
    if (idx >= 0) foes.splice(idx, 1);
    if (af.u.aimLine) scene.remove(af.u.aimLine);
    if (getTarget() === af) lock(null);
    scene.remove(af);
    arenaSession.foe = null;
  };

  const spawnArenaFoe = (type: string) => {
    const arenaSession = getSession();
    if (!arenaSession) return;
    removeArenaFoe();
    clearSpecialHazards();
    clearArtWaves();
    const f = spawnFoe(type, arenaX, arenaZ - 5.2);
    f.u.st = 'chase';
    f.u.alert = 1;
    f.u.cd = 0.7;
    f.rotation.y = 0;
    foes.push(f);
    arenaSession.foe = f;
    lock(f);
  };

  const syncDojoBar = () => {
    const bar = $('dojoBar');
    const arenaSession = getSession();
    if (!arenaSession) {
      if (lastDojoBarSig !== 'hidden') {
        lastDojoBarSig = 'hidden';
        bar.hidden = true;
      }
      return;
    }
    let titleText = '';
    let metaText = '';
    let showPat = false;
    if (arenaSession.mode === 'training') {
      if (arenaSession.drill) {
        titleText = `تدريب: ${arenaSession.drill.name}`;
        metaText = `${arenaSession.progress} / ${arenaSession.drill.goal} · ${formatArenaTime(arenaSession.timer)} · موارد مجانية`;
      } else {
        titleText = 'مبارزة حرة: المعلّم هانبي';
        metaText = `${formatArenaTime(arenaSession.timer)} · صحة وأرواح لا تُستنزف`;
        showPat = true;
      }
    } else if (arenaSession.mode === 'rematch') {
      const bDef = REMATCH_BOSSES.find((b) => b.id === arenaSession.bossId);
      titleText = `إعادة الزعيم: ${bDef?.name || ''}`;
      metaText = `الزمن: ${formatArenaTime(arenaSession.timer)} · معزول عن القصة`;
    } else if (arenaSession.gauntlet) {
      const g = arenaSession.gauntlet;
      const curId = g.bosses[arenaSession.roundIdx];
      const bDef = REMATCH_BOSSES.find((b) => b.id === curId);
      titleText = `${g.name} (${arenaSession.roundIdx + 1}/${g.bosses.length})`;
      metaText = `${bDef?.name || ''} · ${formatArenaTime(arenaSession.timer)}`;
    }
    const sig = `${titleText}|${metaText}|${showPat ? arenaSession.pattern : 'none'}`;
    if (sig === lastDojoBarSig) return;
    lastDojoBarSig = sig;
    bar.hidden = false;
    $('dojoBarTitle').textContent = titleText;
    $('dojoBarMeta').textContent = metaText;
    const patWrap = $('dojoPatBtns');
    patWrap.hidden = !showPat;
    if (showPat) {
      patWrap.querySelectorAll('button').forEach((b) => {
        const bt = b as HTMLButtonElement;
        bt.classList.toggle('on', bt.dataset.pat === arenaSession.pattern);
      });
    }
  };

  const enterArena = (
    mode: ArenaSession<TFoe>['mode'],
    opts: { drill?: TrainingDrillDef; bossId?: string; gauntlet?: GauntletDef }
  ) => {
    closeAllPanels();
    $('death').hidden = true;
    setPaused(false);
    const existing = getSession();
    const snap = existing ? existing.snapshot : captureSnapshot();
    if (existing) removeArenaFoe();
    setSession({
      mode,
      drill: opts.drill,
      bossId: opts.bossId,
      gauntlet: opts.gauntlet,
      roundIdx: 0,
      progress: 0,
      timer: 0,
      pattern: opts.drill ? opts.drill.pattern : 'free',
      snapshot: snap,
      foe: null,
      respawnT: 0,
      transitionT: 0,
      ended: false,
    });
    resetPlayerForArena();
    if (mode === 'training') {
      spawnArenaFoe('training_dummy');
      say(opts.drill ? `${opts.drill.name}: ${opts.drill.hint}` : 'مبارزة حرة مع هانبي! لا تخسر الصحة ولا الأرواح', 3.2);
    } else if (mode === 'rematch' && opts.bossId) {
      spawnArenaFoe(opts.bossId);
      const bDef = REMATCH_BOSSES.find((b) => b.id === opts.bossId);
      say(`إعادة المواجهة: ${bDef?.name || ''}`, 2.4);
    } else if (mode === 'gauntlet' && opts.gauntlet) {
      spawnArenaFoe(opts.gauntlet.bosses[0]);
      say(`سلسلة القوة — الجولة 1/${opts.gauntlet.bosses.length}`, 2.4);
    }
    syncDojoBar();
    hud();
  };

  const exitArena = (openMenu = false) => {
    const arenaSession = getSession();
    if (!arenaSession) {
      if (openMenu) openDojo(true);
      return;
    }
    const snap = arenaSession.snapshot;
    removeArenaFoe();
    clearSpecialHazards();
    clearArtWaves();
    setSession(null);
    restoreSnapshot(snap);
    syncDojoBar();
    hud();
    if (openMenu) openDojo(true);
    else setPaused(false);
  };

  const retryArena = () => {
    const arenaSession = getSession();
    if (!arenaSession) return;
    enterArena(arenaSession.mode, {
      drill: arenaSession.drill,
      bossId: arenaSession.bossId,
      gauntlet: arenaSession.gauntlet,
    });
  };

  const completeDrill = (drill: TrainingDrillDef, elapsed: number) => {
    const arenaSession = getSession();
    if (!arenaSession || arenaSession.ended) return;
    arenaSession.ended = true;
    const tr = ensureTraining(sv as Parameters<typeof ensureTraining>[0]);
    const first = !tr.completedDrills.includes(drill.id);
    if (first) tr.completedDrills.push(drill.id);
    if (tr.drillBest[drill.id] === undefined || elapsed < tr.drillBest[drill.id]) {
      tr.drillBest[drill.id] = elapsed;
    }
    let rewNote = 'تم تحديث الرقم القياسي إن كان أسرع!';
    if (!tr.claimedRewards.includes(drill.id)) {
      tr.claimedRewards.push(drill.id);
      grantRewardBundle(drill.reward);
      rewNote = `مكافأة الإكمال: ${drill.reward.label}`;
    } else {
      persist();
    }
    const grade = gradeForTime(elapsed, drill.targetSec);
    sound(1320, 0.45);
    panel(
      `اكتمل التدريب: ${drill.name}`,
      [
        [drill.icon, `الزمن: ${formatArenaTime(elapsed)}`, `التقييم: ${grade} (الهدف ${formatArenaTime(drill.targetSec * 0.78)})`],
        ['賞', first ? 'إنجاز جديد!' : 'إعادة متقنة', rewNote],
      ],
      [
        ['إعادة الدرس', () => { $('loot').hidden = true; retryArena(); }],
        ['قاعة التدريب', () => { $('loot').hidden = true; exitArena(true); }],
        ['العودة للعالم', () => { $('loot').hidden = true; exitArena(false); }],
      ]
    );
  };

  const recordDrillEvent = (kind: 'parry' | 'mikiri' | 'sweep' | 'lightning' | 'art' | 'tool') => {
    const arenaSession = getSession();
    if (!arenaSession || arenaSession.mode !== 'training' || arenaSession.ended) return;
    const tr = ensureTraining(sv as Parameters<typeof ensureTraining>[0]);
    if (kind === 'parry') tr.totalParries++;
    else if (kind === 'mikiri') tr.totalMikiri++;
    else if (kind === 'sweep') tr.totalSweeps++;
    else if (kind === 'lightning') tr.totalReversals++;
    persist();
    const d = arenaSession.drill;
    if (!d) return;
    const match =
      (kind === 'parry' && d.id === 'parry_basics') ||
      (kind === 'mikiri' && d.id === 'mikiri_drill') ||
      (kind === 'sweep' && d.id === 'sweep_drill') ||
      (kind === 'lightning' && d.id === 'lightning_drill') ||
      (kind === 'art' && d.id === 'art_lesson') ||
      (kind === 'tool' && d.id === 'tool_lesson');
    if (match) {
      arenaSession.progress++;
      sound(1180, 0.14);
      say(`${d.name}: ${arenaSession.progress}/${d.goal}`, 0.95);
      syncDojoBar();
      if (arenaSession.progress >= d.goal) {
        completeDrill(d, arenaSession.timer);
      }
    }
  };

  const updateArena = (dt: number) => {
    const arenaSession = getSession();
    if (!arenaSession) return;
    if (!arenaSession.ended) arenaSession.timer += dt;
    clampPlayerBoundary();
    if (arenaSession.mode === 'training') {
      maintainTrainingPlayer();
      if (arenaSession.foe && arenaSession.foe.u.hp < 40 && !arenaSession.foe.u.dead) {
        arenaSession.foe.u.hp = arenaSession.foe.u.y.hp;
      }
      if (arenaSession.respawnT > 0) {
        arenaSession.respawnT -= dt;
        if (arenaSession.respawnT <= 0) {
          spawnArenaFoe('training_dummy');
          say('عاد المعلّم هانبي للاستعداد!', 1.0);
        }
      }
    }
    if (arenaSession.mode === 'gauntlet' && arenaSession.transitionT > 0 && arenaSession.gauntlet) {
      arenaSession.transitionT -= dt;
      if (arenaSession.transitionT <= 0) {
        const nextId = arenaSession.gauntlet.bosses[arenaSession.roundIdx];
        resetPlayerForArena();
        spawnArenaFoe(nextId);
        const bDef = REMATCH_BOSSES.find((b) => b.id === nextId);
        say(`الجولة ${arenaSession.roundIdx + 1}/${arenaSession.gauntlet.bosses.length}: ${bDef?.name || ''}`, 2.5);
      }
    }
    syncDojoBar();
  };

  return {
    removeArenaFoe,
    spawnArenaFoe,
    syncDojoBar,
    enterArena,
    exitArena,
    retryArena,
    completeDrill,
    recordDrillEvent,
    updateArena,
  };
}
