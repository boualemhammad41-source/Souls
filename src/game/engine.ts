import * as T from 'three';
import {
  applyFoeHpDamageCore,
  ApplyFoeHpDamageOptions,
  tryRegisterSweepJump,
  resetSweepTracker,
  SimTimerScheduler,
  resolveAbductionProjectileAction,
} from './combatIntegrity';
import {
  SaveState,
  defaultSave,
  syncNarrativeMigration,
  QUESTS,
  CHESTS,
  PROGRESSION_KEYS,
  REGION_GOALS,
  checkRegionCompletions,
  unlockLore,
  addWorldEvent,
} from './narrative';
import { createWorld, V, ease, clamp, turn, SHR, BUSH, REG, DOJO_ARENA, regionAt, waterAt, groundY, ClimbZone } from './world';
import { AokibaRegion } from './aokibaRegion';
import { IDOL_DEFS } from './exploration';
import {
  ALERT_STATE_LABELS,
  CoverWorldView,
  AllyCandidate,
  ObservedPlayerAction,
  createEnemyVisionState,
  createPatternMemory,
  getArchetypeProfile,
  evaluateEnemyVision,
  stepAlertState,
  interruptCallout,
  dispatchReinforcements,
  observePlayerAction,
  decayPatternMemory,
  computeAdaptation,
  computeStaggerResponse,
  shouldTacticalRetreat,
  isPlayerInTallGrass,
  WallHugTarget,
  findWallHugTarget,
  stepWallHugMovement,
} from './stealthAndAI';
import {
  EMBLEM_BANK_CAP,
  EMBLEM_PACK_PRICE,
  EMBLEM_PACK_SIZE,
  EMBLEM_REST_FLOOR,
  canBuyEmblems,
  emblemRoom,
  fillCarriedPlan,
} from './emblems';
import {
  StatusKind,
  StatusState,
  STATUS_ORDER,
  STATUS_META,
  createStatusState,
  resetStatusState,
  getEnemyResist,
  applyStatusBuildup,
  cureStatus,
  getEnemyAttackStatus,
  getEnemyAuraNote,
} from './statusEffects';
import {
  GUARD,
  BLOCK,
  LOW,
  DEATH,
  FINAL,
  ATK,
  ANTI_AIR_DEATH,
  AIR_SLASH,
  AIR_SLASH_2,
  AIR_SLASH_3,
  PLUNGE_ATK,
  SPIN,
  RISE,
  DASH,
  COUNTER,
  COUNTER_MIKIRI,
  COUNTER_SWEEP,
  LIGHTNING_REV,
  LIGHTNING_CATCH,
  MIKIRI_HOLD,
  CounterKind,
  TY,
  YARI,
  NITO,
  MoveKey,
  Pose,
  FoeMesh,
  mix,
  poseAt,
  mir,
  glyph,
  swordMesh,
  hold,
  blade,
  gap,
  axis,
  createSamurai,
} from './combat';
import { ALL_MINI_BOSSES, MINI_BOSS_MAP, buildMiniBossModel, isMiniBoss } from './miniBosses';
import {
  MAIN_BOSSES,
  MAIN_BOSS_MAP,
  MAIN_BOSS_REQUIRED_SEALS,
  buildMainBossModel,
  countRegionalSeals,
  isMainBoss,
} from './mainBosses';
import {
  POST_BOSS_MINI_BOSSES,
  POST_BOSS_MAP,
  isPostBossMiniBoss,
  isMainBossDefeated,
  isPostBossEncounterDefeated,
  canPostBossEncounterSpawn,
  recordMainBossDefeated,
  markPostBossDefeated,
} from './postBossEncounters';
import {
  BossObservedAction,
  BossDecisionContext,
  getBossAIProfile,
  getBossPhaseTuning,
  createBossCombatState,
  resetBossCombatState,
  tickBossCombatState,
  observeBossPlayerAction,
  onBossInterrupt,
  onBossPhaseChange,
  onBossTargetLost,
  recordBossSwingOutcome,
  evaluateBossDefense,
  chooseBossCombo,
  chooseBossComboBranch,
  computeBossRecoveryCooldown,
  canFireLegacyBossRanged,
} from './bossCombatAI';
import {
  TAKESHI_ID,
  TAKESHI_PHASE_TRANSITION_DUR,
  TAKESHI_CRIMSON_TEMPEST_COOLDOWN,
  TAKESHI_PERIL_MIN_GAP,
  TAKESHI_PHASE2_MIKIRI_PO_BONUS,
  TAKESHI_OPENER_FEINT_DELAY,
  TAKESHI_SMOKE_BLIND_DUR,
  chooseTakeshiPhase2Opening,
  selectTakeshiSpecial,
  selectTakeshiPerilous,
  shouldTakeshiPunishHeal,
  chooseTakeshiRetreatReaction,
  computeTakeshiRecoveryScale,
  computeTakeshiSheathDeflectPoMul,
  pickTakeshiWindBladeAxis,
  getTakeshiWindPiercerBridge,
  getTakeshiDoubleToolPursuit,
  shouldTakeshiFakeSheath,
  shouldTakeshiDelayOpener,
} from './takeshiAI';
import {
  GORO_ID,
  GORO_PHASE_TRANSITION_DUR,
  GORO_WRATH_COMBO_COOLDOWN,
  GORO_KANABO_EMBED_DUR,
  GORO_PERIL_MIN_GAP,
  GORO_SMOKE_BLIND_DUR,
  GORO_OPENER_FEINT_DELAY,
  GORO_SPECIAL_LINK_MIN_GAP,
  chooseGoroPhase2Opening,
  selectGoroSpecial,
  selectGoroPerilous,
  shouldGoroPunishHeal,
  chooseGoroRetreatReaction,
  computeGoroRecoveryScale,
  isGoroGroundSlamMove,
  getGoroDoubleToolPursuit,
  shouldGoroDelayOpener,
  getGoroFirecrackerMultipliers,
} from './goroAI';
import {
  KUROGANE_ID,
  KUROGANE_FIVEFOLD_COMBO_COOLDOWN,
  KUROGANE_SHIELD_BREAK_DUR,
  KUROGANE_PERIL_MIN_GAP,
  KUROGANE_SMOKE_BLIND_DUR,
  KUROGANE_OPENER_FEINT_DELAY,
  KUROGANE_SPECIAL_LINK_MIN_GAP,
  KUROGANE_WAVE_PISTOL_MIN_GAP,
  KUROGANE_CLOSE_BASH_TRIG,
  selectKuroganeSpecial,
  selectKuroganeCounter,
  shouldKuroganePunishHeal,
  chooseKuroganeRetreatReaction,
  getKuroganePostureBand,
  computeKuroganeRecoveryScale,
  advanceKuroganeShieldCracks,
  getKuroganeShieldBashCombo,
  getKuroganeDoubleToolPursuit,
  shouldKuroganeDelayOpener,
} from './kuroganeAI';
import {
  SUIGETSU_ID,
  SUIGETSU_PERIL_MIN_GAP,
  SUIGETSU_SMOKE_BLIND_DUR,
  SUIGETSU_OPENER_FEINT_DELAY,
  SUIGETSU_SPECIAL_LINK_MIN_GAP,
  SUIGETSU_POST_BLINK_SAFETY,
  SUIGETSU_P3_ORB_COUNT,
  SUIGETSU_FIRECRACKER_STUN_MUL,
  SUIGETSU_FIRECRACKER_PO_MUL,
  SUIGETSU_LIGHTNING_REVERSAL_PO_MUL,
  selectSuigetsuSpecial,
  getSuigetsuBellChimeCount,
  pickSuigetsuBlinkDest,
  getSuigetsuDoubleToolPursuit,
  shouldSuigetsuDelayOpener,
} from './suigetsuAI';
import {
  KAIEN_ID,
  KAIEN_PERIL_MIN_GAP,
  KAIEN_SMOKE_BLIND_DUR,
  KAIEN_OPENER_FEINT_DELAY,
  KAIEN_SPECIAL_LINK_MIN_GAP,
  KAIEN_TIDE_WAVE_RAD_MUL,
  KAIEN_TIDE_WAVE_SPD_MUL,
  selectKaienSpecial,
  getKaienDoubleToolPursuit,
  shouldKaienDelayOpener,
  stepKaienTideCycle,
} from './kaienAI';
import {
  SHINOBU_ID,
  SHINOBU_PERIL_MIN_GAP,
  SHINOBU_SMOKE_BLIND_DUR,
  SHINOBU_OPENER_FEINT_DELAY,
  SHINOBU_SPECIAL_LINK_MIN_GAP,
  SHINOBU_MAX_RHYTHM_SHIFTS,
  SHINOBU_VANISH_EXPOSE_WINDOW,
  SHINOBU_FIRECRACKER_EXPOSE_MUL,
  selectShinobuSpecial,
  pickShinobuBlinkDest,
  getShinobuDoubleToolPursuit,
  shouldShinobuDelayOpener,
  clampShinobuComboPoison,
} from './shinobuAI';
import {
  HOMURA_ID,
  HOMURA_PERIL_MIN_GAP,
  HOMURA_SMOKE_BLIND_DUR,
  HOMURA_OPENER_FEINT_DELAY,
  HOMURA_SPECIAL_LINK_MIN_GAP,
  HOMURA_BLADE_COOL_DUR,
  HOMURA_EMBER_ZONE_DUR,
  HOMURA_EMBER_ZONE_RAD,
  HOMURA_QUENCH_POS,
  HOMURA_QUENCH_RAD,
  selectHomuraSpecial,
  getHomuraDoubleToolPursuit,
  shouldHomuraDelayOpener,
  stepHomuraBladeHeat,
  clampHomuraArenaPoint,
} from './homuraAI';
import {
  HAYATE_ID,
  HAYATE_PERIL_MIN_GAP,
  HAYATE_SMOKE_BLIND_DUR,
  HAYATE_OPENER_FEINT_DELAY,
  HAYATE_SPECIAL_LINK_MIN_GAP,
  HAYATE_FIRECRACKER_STARTLE_MUL,
  HAYATE_P3_BOLT_DELAY_DUR,
  HAYATE_P3_BOLT_REV_PO_MUL,
  HAYATE_ARENA_MARGIN,
  selectHayateSpecial,
  getHayateDoubleToolPursuit,
  shouldHayateDelayOpener,
  stepHayateThunderExchange,
  clampHayateArenaPoint,
} from './hayateAI';
import {
  OBORO_ID,
  OBORO_PERIL_MIN_GAP,
  OBORO_SMOKE_BLIND_DUR,
  OBORO_OPENER_FEINT_DELAY,
  OBORO_SPECIAL_LINK_MIN_GAP,
  OBORO_P3_ORB_COUNT,
  OBORO_REAPPEAR_EXPOSE_WINDOW,
  OBORO_FIRECRACKER_PIN_MUL,
  OBORO_TORCH_SPOTS,
  OBORO_TORCH_LIGHT_RAD,
  selectOboroSpecial,
  pickOboroBlinkDest,
  getTorchShadowVector,
  shouldOboroDisableVanish,
  getOboroDoubleToolPursuit,
  shouldOboroDelayOpener,
} from './oboroAI';
import {
  KAGE_ID,
  KAGE_ARENA,
  KAGE_PERIL_MIN_GAP,
  KAGE_SMOKE_BLIND_DUR,
  KAGE_OPENER_FEINT_DELAY,
  KAGE_SPECIAL_LINK_MIN_GAP,
  KAGE_MAX_EDGE_COMBOS,
  selectKageSpecial,
  selectKageMemorySignature,
  stepKageEclipseLightning,
  getKageBarrierArena,
  getKageDoubleToolPursuit,
  shouldKageDelayOpener,
} from './kageAI';
import { BAG, STOCK, LOOT, NAMES, RARE_WORLD_RELICS, createEconomyHelpers } from './economy';
import {
  COMBAT_ARTS,
  COMBAT_ART_MAP,
  CombatArtId,
  ART_MOVES,
  artLevel,
  artMaxSlots,
} from './combatArts';
import {
  CombatArtsUnlockManager,
  isCombatArtUnlocked,
  claimBossCombatArtReward,
  claimScrollCombatArtReward,
  sanitizeCombatArtSlots,
} from './combatArtsUnlocks';
import {
  DragonFangTargetInfo,
  DRAGON_FANG_MIN_BODY_RADIUS,
  normalizeAngle,
  canStartCombatArtEmblemCheck,
  validateDragonFangStart,
  canWrapBehindTarget,
  computeWrapDestination,
  stepDragonFangWrap,
} from './combatArtsMechanics';
import {
  NINJUTSU_MAP,
  NinjutsuId,
  hasNinjutsu,
  activeNinjutsu,
  unlockedNinjutsuList,
  nextUnlockedNinjutsu,
  BLOODSMOKE_RAD,
  BLOODSMOKE_DUR,
  PUPPETEER_DUR,
  BESTOWAL_DUR,
  BESTOWAL_BLADE_LEN,
  BESTOWAL_DMG_MUL,
  BESTOWAL_LIFESTEAL,
  isPointInSmokeZone,
  lineCrossesSmokeZone,
  buildNinjutsuBuffsHtml,
} from './ninjutsu';
import {
  isNinjutsuUnlocked,
  equipNinjutsu,
  recordNinjutsuDeathblow,
  claimBossNinjutsuReward,
  checkSecretNinjutsuProgress,
  getNinjutsuUIStatus,
} from './ninjutsuUnlocks';
import { createDomHelpers, disposeOwned, escapeHtml } from './engineHelpers';
import { createSpecialHazardsController, SmokeZone } from './specialHazards';
import { createUpgradePanelsController } from './upgradePanels';
import {
  PROSTHETIC_TOOLS,
  PROSTHETIC_FOLLOWUPS,
  ProstheticFormId,
  getActiveToolForm,
  toolFormCost,
} from './prosthetics';
import {
  isToolUnlocked,
  getUnlockedToolIndices,
  getToolLockNote,
  claimBossToolReward,
} from './prostheticUnlocks';
import { createNpcInstances, createMapController } from './mapAndNpcs';
import { createNarrativeUI } from './uiModals';
import {
  TRAINING_DRILLS,
  REMATCH_BOSSES,
  TrainingDrillDef,
  GauntletDef,
  RewardBundle,
  ensureTraining,
  formatArenaTime,
  gradeForTime,
} from './training';
import { createDojoUI } from './dojoUI';
import {
  getActiveSlot,
  readSlotSave,
  writeSlotSave,
  deleteSlotSave,
  summarizeSave,
  SaveSlotSummary,
} from './saveSlots';
import { GameSettings, loadSettings, BossWinPayload, EndingId } from './flowData';
import { checkSecretEndingProgress } from './storyData';
import { toggleFullscreen } from './fullscreen';

export interface MountGameOptions {
  slotId?: number;
  startInTitle?: boolean;
  initialSettings?: GameSettings;
  onBossWin?: (payload: BossWinPayload) => void;
  onEnding?: (ending: EndingId, summary: SaveSlotSummary) => void;
  onCutscene?: (sceneId: string) => void;
  onPauseRequest?: () => void;
  onLoadRequest?: () => void;
  onReturnTitle?: () => void;
  onToast?: (text: string) => void;
  onFullscreenChanged?: (active: boolean, blocked?: boolean) => void;
  onAokibaStateChange?: (state: { active: boolean; loading: boolean; error?: string | null }) => void;
}

export interface GameHandle {
  dispose: () => void;
  startPlay: (markIntroSeen?: boolean) => void;
  setExternalPause: (v: boolean) => void;
  saveNow: () => SaveSlotSummary;
  returnToShrine: () => void;
  applySettings: (s: GameSettings) => void;
  getSummary: () => SaveSlotSummary;
  hasAnyModalOpen: () => boolean;
  closeTopModal: () => boolean;
  resyncCamera: () => void;
  toggleAokibaMode: (enable?: boolean) => Promise<boolean>;
  isAokibaMode: () => boolean;
}

const MAJOR_BOSS_IDS = new Set([
  'boss',
  'oni',
  'cap',
  'mnk',
  'mb_gate',
  'mb_bamboo',
  'mb_east',
  'mb_temple',
  'mb_north',
  ...ALL_MINI_BOSSES.map((m) => m.id),
  ...MAIN_BOSSES.map((m) => m.id),
]);

export function mountGame(mountEl: HTMLElement, options: MountGameOptions = {}): GameHandle {
  const { $, setHidden, setText, setCls, setPct } = createDomHelpers();
  mountEl.innerHTML = '';
  const w = createWorld(mountEl);
  const {
    R,
    S,
    C,
    moon,
    disc,
    M,
    add,
    box,
    cyl,
    grp,
    floorAt,
    groundYAt,
    waterAtAt,
    blocked,
    wallHit,
    findClimb,
    findLedge,
    los,
    setAokibaRegion,
    getAokibaRegion,
    openDoor,
    openScAokibaTakehara,
    openGateTetsumoriKasumi,
    openScTetsumoriKagaribi,
    openScNamikageKagaribi,
    openScKagaribiKokuen,
    openKokuenRoyalDoor,
    openTsukishiroSealGate,
    activateYukitsumePass,
    activateSealEast,
    activateSealWest,
    updateRegionStreaming,
    ITEMS,
    CHEST_PICKUPS,
    STORY_PICKUPS,
    EMBLEM_PICKUPS,
    QUEST_SPOT_MARKERS,
    GRAP,
    rope,
    leaves,
    lp,
    lg,
    waterMeshes,
    hazardMeshes,
  } = w;

  const activeSlot = options.slotId ?? getActiveSlot();
  const sv: SaveState = readSlotSave(activeSlot) ?? defaultSave();
  syncNarrativeMigration(sv);
  ensureTraining(sv);
  sanitizeCombatArtSlots(sv);
  if (!sv.lastRegion) sv.lastRegion = 'قرية أوكيبا';

  let titleMode = Boolean(options.startInTitle);
  let externalPause = false;
  let aokibaTestMode = false;
  let aokibaLoading = false;
  let aokibaCancelToken = 0;
  let settings: GameSettings = options.initialSettings ? { ...options.initialSettings } : loadSettings();
  let soundVol = settings.volume / 100;
  let saveClock = 0;

  const persist = () => {
    if (aokibaTestMode) return;
    try {
      sv.lastRegion = arenaSession ? sv.lastRegion || 'قرية أوكيبا' : regionAt(P.position.x, P.position.z).n;
    } catch {
      // before P is created
    }
    writeSlotSave(activeSlot, sv);
  };
  persist();

  const eco = createEconomyHelpers(sv);
  const { has, qty, gain, beads, seeds, power0, maxSp, cost, points, needText, canUp, payUp, keyItemsList, dropsFor, aidChance } = eco;
  const hasMibu = () => sv.keys.includes('key_mibu_breath');

  const sam = createSamurai(w);
  const { P, pivot, torso, head, cape, L, A, kat, psw } = sam;
  S.add(P);
  const pswBladeMat = (psw.userData?.bladeMat as T.MeshStandardMaterial | undefined) || null;
  const bestowalAuraMat = new T.MeshBasicMaterial({
    color: 0xe61e36,
    transparent: true,
    opacity: 0.42,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const bestowalAura = new T.Mesh(new T.BoxGeometry(0.06, 0.125, 1.65), bestowalAuraMat);
  bestowalAura.position.set(0, 0, 1.02);
  bestowalAura.visible = false;
  psw.add(bestowalAura);
  let lastBladeFx = '';
  let nBuffSig = '';

  // Sparks & Audio
  const spp = new Float32Array(90);
  const spv: T.Vector3[] = [];
  const spg = new T.BufferGeometry();
  spg.setAttribute('position', new T.BufferAttribute(spp, 3));
  const spkMat = new T.PointsMaterial({ color: 0xffd27a, size: 0.08 });
  const spk = new T.Points(spg, spkMat);
  spk.frustumCulled = false;
  spk.visible = false;
  S.add(spk);

  // 3D Lightning Bolt VFX & Flash Light
  const boltPts = new Float32Array(30);
  const boltGeo = new T.BufferGeometry();
  boltGeo.setAttribute('position', new T.BufferAttribute(boltPts, 3));
  const boltMat = new T.LineBasicMaterial({ color: 0x7af4ff, transparent: true, opacity: 0.95 });
  const boltLine = new T.Line(boltGeo, boltMat);
  boltLine.frustumCulled = false;
  boltLine.visible = false;
  S.add(boltLine);
  const boltLight = new T.PointLight(0x5ae8ff, 0, 14, 1.8);
  S.add(boltLight);
  let boltT = 0;

  // 3D Combat Art Slash Wave Ring VFX
  const slashMat = new T.MeshBasicMaterial({
    color: 0xffc855,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const slashRing = new T.Mesh(new T.RingGeometry(0.55, 1.15, 28), slashMat);
  slashRing.rotation.x = -Math.PI / 2;
  slashRing.visible = false;
  S.add(slashRing);
  let slashT = 0;
  let slashDur = 0.28;
  let slashTargetScale = 2.8;

  let spt = 0;
  let stop = 0;
  let shake = 0;
  let msgT = 0;
  let ac: AudioContext | null = null;

  const sound = (f: number, d: number) => {
    if (!ac || (typeof document !== 'undefined' && document.hidden) || soundVol <= 0.005) return;
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(f, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(f * 0.4, ac.currentTime + d);
    g.gain.setValueAtTime(0.07 * soundVol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
    o.connect(g);
    g.connect(ac.destination);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
    o.start();
    o.stop(ac.currentTime + d);
  };

  const pendingTimers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      if (!destroyed) fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  };
  const simTimers = new SimTimerScheduler();
  const laterSim = (fn: () => void, delaySec: number, owner?: unknown) =>
    simTimers.schedule(() => {
      if (!destroyed) fn();
    }, delaySec, owner);


  const emitParticles = (v: T.Vector3, col = 0xffd27a, speed = 4) => {
    spkMat.color.setHex(col);
    for (let i = 0; i < 30; i++) {
      spp.set([v.x, v.y, v.z], i * 3);
      spv[i] = V(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).multiplyScalar(speed);
    }
    spt = 0.28;
    spk.visible = true;
  };

  const burst = (v: T.Vector3, freq: number, pwr: number, col = 0xffd27a) => {
    emitParticles(v, col, 5);
    sound(freq, 0.18);
    stop = pwr;
    shake = pwr * 1.5;
  };

  const spawnSlashWave = (pos: T.Vector3, scale: number, col: number, yOff = 1.05, tiltX = -Math.PI / 2) => {
    slashMat.color.setHex(col);
    slashMat.opacity = 0.85;
    slashRing.position.set(pos.x, pos.y + yOff, pos.z);
    slashRing.rotation.set(tiltX, 0, P.rotation.y);
    slashRing.scale.setScalar(0.35);
    slashRing.visible = true;
    slashTargetScale = scale;
    slashDur = 0.26;
    slashT = slashDur;
  };

  // Linear Piercing Wind Waves (Dragon Flash)
  type ArtWave = {
    m: T.Group;
    dirX: number;
    dirZ: number;
    spd: number;
    dist: number;
    maxDist: number;
    width: number;
    dmg: number;
    po: number;
    pierce: number;
    charged: boolean;
    hitSet: Set<FoeMesh>;
  };
  const shinobuShadowClones: { m: T.Group; t: number; dur: number }[] = [];
  const clearShinobuShadowClones = () => {
    while (shinobuShadowClones.length) {
      const cl = shinobuShadowClones.pop()!;
      S.remove(cl.m);
      disposeOwned(cl.m);
    }
  };
  const spawnShinobuShadowClones = (cx: number, by: number, cz: number, targetX: number, targetZ: number) => {
    clearShinobuShadowClones();
    const toTarget = Math.atan2(targetX - cx, targetZ - cz);
    [-2.5, 2.5].forEach((lat) => {
      const sx = cx + Math.cos(toTarget) * lat;
      const sz = cz - Math.sin(toTarget) * lat;
      const cg = new T.Group();
      const sMat = new T.MeshBasicMaterial({ color: 0x1b3e2b, transparent: true, opacity: 0.58, depthWrite: false });
      sMat.userData.ownedMat = true;
      const eMat = new T.MeshBasicMaterial({ color: 0x3cff80, transparent: true, opacity: 0.72, depthWrite: false });
      eMat.userData.ownedMat = true;
      const torsoM = new T.Mesh(new T.BoxGeometry(0.46, 0.78, 0.26), sMat);
      torsoM.position.set(0, 1.15, 0);
      cg.add(torsoM);
      const headM = new T.Mesh(new T.BoxGeometry(0.24, 0.26, 0.24), sMat);
      headM.position.set(0, 1.72, 0);
      cg.add(headM);
      const legsM = new T.Mesh(new T.BoxGeometry(0.36, 0.76, 0.22), sMat);
      legsM.position.set(0, 0.4, 0);
      cg.add(legsM);
      const bladeM = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 1.05), eMat);
      bladeM.position.set(0.28, 1.15, 0.45);
      cg.add(bladeM);
      cg.position.set(sx, groundY(sx, sz), sz);
      cg.rotation.y = Math.atan2(targetX - sx, targetZ - sz);
      S.add(cg);
      shinobuShadowClones.push({ m: cg, t: 0, dur: 0.85 });
      burst(V(sx, cg.position.y + 1.05, sz), 280, 0.05, 0x3cff80);
    });
    // Real Shinobu stays grounded at by + gives distinct footstep audio + bright emerald flash
    void by;
  };
  // §20.3 Homura Arena Blacksmith Water Quench Trough (extinguishes burn cleanly during fight)
  const homuraQuenchGroup = new T.Group();
  const qBaseY = groundY(HOMURA_QUENCH_POS[0], HOMURA_QUENCH_POS[2]);
  const qRim = new T.Mesh(new T.BoxGeometry(2.6, 0.42, 2.2), M(0x3a322d, 0x0e0a08));
  qRim.position.set(0, 0.21, 0);
  const qWaterMat = new T.MeshBasicMaterial({ color: 0x4cc4ff, transparent: true, opacity: 0.78 });
  qWaterMat.userData.ownedMat = true;
  const qWater = new T.Mesh(new T.PlaneGeometry(2.1, 1.7), qWaterMat);
  qWater.rotation.x = -Math.PI / 2;
  qWater.position.set(0, 0.44, 0);
  homuraQuenchGroup.add(qRim, qWater);
  homuraQuenchGroup.position.set(HOMURA_QUENCH_POS[0], qBaseY, HOMURA_QUENCH_POS[2]);
  S.add(homuraQuenchGroup);

  // §1 & §17.7 Oboro Vault Torches + Signature «الظل الصادق» Shadow Cues in Kokuen Depths
  const oboroTorches = OBORO_TORCH_SPOTS.map((spot) => {
    const ty = groundY(spot.x, spot.z);
    const tg = new T.Group();
    const base = new T.Mesh(new T.CylinderGeometry(0.28, 0.36, 1.05, 8), M(0x2b2538, 0x0b0812));
    base.position.y = 0.525;
    const bowl = new T.Mesh(new T.CylinderGeometry(0.42, 0.24, 0.26, 8), M(0x3a324d, 0x160f22));
    bowl.position.y = 1.15;
    const emberMat = new T.MeshBasicMaterial({ color: 0xff7e28, transparent: true, opacity: 0.9 });
    emberMat.userData.ownedMat = true;
    const flame = new T.Mesh(new T.ConeGeometry(0.26, 0.68, 7), emberMat);
    flame.position.y = 1.56;
    flame.visible = false;
    const shadowMat = new T.MeshBasicMaterial({ color: 0xc864ff, transparent: true, opacity: 0.68, side: T.DoubleSide, depthWrite: false });
    shadowMat.userData.ownedMat = true;
    const shadowBeam = new T.Mesh(new T.PlaneGeometry(0.55, 4.4), shadowMat);
    shadowBeam.rotation.x = -Math.PI / 2;
    shadowBeam.position.set(0, 0.14, 2.2);
    const shadowPivot = new T.Group();
    shadowPivot.add(shadowBeam);
    shadowPivot.visible = false;
    tg.add(base, bowl, flame, shadowPivot);
    tg.position.set(spot.x, ty, spot.z);
    S.add(tg);
    return { spot, ty, tg, flame, shadowPivot, shadowMat, lit: false, cueT: 0 };
  });
  const countLitOboroTorches = (): number => oboroTorches.reduce((acc, t) => acc + (t.lit ? 1 : 0), 0);
  const resetOboroTorches = () => {
    for (const tc of oboroTorches) {
      tc.lit = false;
      tc.cueT = 0;
      tc.flame.visible = false;
      tc.shadowPivot.visible = false;
    }
  };
  const showOboroTorchShadowCues = (destX: number, destZ: number) => {
    for (const tc of oboroTorches) {
      const svVec = getTorchShadowVector(tc.spot.x, tc.spot.z, destX, destZ);
      tc.shadowPivot.rotation.y = svVec.yaw;
      tc.shadowPivot.visible = true;
      tc.cueT = 1.45;
    }
  };
  const tickOboroTorches = (dt: number) => {
    const pulse = 0.88 + Math.sin(performance.now() * 0.014) * 0.16;
    for (const tc of oboroTorches) {
      if (tc.lit) {
        tc.flame.visible = true;
        tc.flame.scale.set(1, pulse, 1);
      }
      if (tc.cueT > 0) {
        tc.cueT = Math.max(0, tc.cueT - dt);
        tc.shadowPivot.visible = tc.cueT > 0;
        tc.shadowMat.opacity = Math.min(0.75, tc.cueT * 0.65);
      }
    }
  };
  const igniteOboroTorchesNear = (cx: number, cy: number, cz: number, rad: number) => {
    let newlyLit = 0;
    for (const tc of oboroTorches) {
      if (tc.lit) continue;
      if (Math.hypot(tc.spot.x - cx, tc.spot.z - cz) <= rad + OBORO_TORCH_LIGHT_RAD * 0.45 && Math.abs(tc.ty - cy) < 3.4) {
        tc.lit = true;
        tc.flame.visible = true;
        newlyLit++;
        burst(V(tc.spot.x, tc.ty + 1.45, tc.spot.z), 680, 0.1, 0xff9238);
        sound(640, 0.16);
      }
    }
    if (newlyLit > 0) {
      const totalLit = countLitOboroTorches();
      const oboro = foes.find((ff) => ff.u.type === OBORO_ID && !ff.u.dead);
      if (oboro) {
        oboro.u.oboroTorchesLit = totalLit;
        if (shouldOboroDisableVanish(oboro.u.phase, totalLit) && !oboro.u.oboroVanishDisabled) {
          oboro.u.oboroVanishDisabled = true;
          oboro.u.oboroJustReappearedT = OBORO_REAPPEAR_EXPOSE_WINDOW;
          oboro.u.hurt = Math.max(oboro.u.hurt, 1.0);
          addPo(oboro.u, 22 * oboro.u.y.pm);
          burst(oboro.position.clone().setY(oboro.position.y + 1.2), 1400, 0.12, 0xffaa48);
          say('🔥 أُشعل مشعلان في السرداب! الضوء يكشف أوبورو ويعطّل اختفاءه!', 2.2);
          if (oboro.u.po >= 100) broke(oboro.u);
        } else {
          say(`🔥 اشتعل مشعل السرداب (${totalLit}/2 لإبطال اختفاء المرحلة 3)!`, 1.35);
        }
      } else {
        say(`🔥 اشتعل مشعل السرداب (${totalLit}/4)!`, 1.15);
      }
    }
  };

  // Shogun Kage Phase 3 «حاجز القصر» Crimson Palace Barrier Perimeter
  const kageBarrierGroup = new T.Group();
  const kageBarrierBounds = getKageBarrierArena(KAGE_ARENA, true);
  const kageBarrierMat = new T.MeshBasicMaterial({
    color: 0xff2c38,
    transparent: true,
    opacity: 0.34,
    side: T.DoubleSide,
    depthWrite: false,
  });
  kageBarrierMat.userData.ownedMat = true;
  const kBW = kageBarrierBounds[1] - kageBarrierBounds[0];
  const kBD = kageBarrierBounds[3] - kageBarrierBounds[2];
  const kBCx = (kageBarrierBounds[0] + kageBarrierBounds[1]) * 0.5;
  const kBCz = (kageBarrierBounds[2] + kageBarrierBounds[3]) * 0.5;
  const kBarrierY = 3.6 + 1.35;
  const mkBarrierWall = (wLen: number, dLen: number, wx: number, wz: number) => {
    const m = new T.Mesh(new T.BoxGeometry(wLen, 2.7, dLen), kageBarrierMat);
    m.position.set(wx, kBarrierY, wz);
    kageBarrierGroup.add(m);
  };
  mkBarrierWall(kBW, 0.14, kBCx, kageBarrierBounds[2]);
  mkBarrierWall(kBW, 0.14, kBCx, kageBarrierBounds[3]);
  mkBarrierWall(0.14, kBD, kageBarrierBounds[0], kBCz);
  mkBarrierWall(0.14, kBD, kageBarrierBounds[1], kBCz);
  kageBarrierGroup.visible = false;
  S.add(kageBarrierGroup);
  const setKageBarrierVisual = (active: boolean) => {
    kageBarrierGroup.visible = active;
  };
  const clampPlayerToKageBarrier = () => {
    if (arenaSession) return;
    const kage = foes.find(
      (ff) => ff.u.type === KAGE_ID && !ff.u.dead && ff.u.phase >= 3 && ff.u.kageBarrierActive && ff.u.st === 'chase'
    );
    if (!kage) return;
    if (
      Math.abs(P.position.y - 3.6) < 4.8 &&
      P.position.x >= KAGE_ARENA[0] - 0.5 &&
      P.position.x <= KAGE_ARENA[1] + 0.5 &&
      P.position.z >= KAGE_ARENA[2] - 0.5 &&
      P.position.z <= KAGE_ARENA[3] + 0.5
    ) {
      const b = getKageBarrierArena(KAGE_ARENA, true);
      P.position.x = clamp(P.position.x, b[0] + 0.45, b[1] - 0.45);
      P.position.z = clamp(P.position.z, b[2] + 0.45, b[3] - 0.45);
    }
  };

  const artWaves: ArtWave[] = [];
  const clearArtWaves = () => {
    clearShinobuShadowClones();
    while (artWaves.length) {
      const wv = artWaves.pop()!;
      S.remove(wv.m);
      disposeOwned(wv.m);
    }
  };
  const spawnArtWave = (charged: boolean, lv: number, delayOffset = 0) => {
    const yawDir = P.rotation.y;
    const dx = Math.sin(yawDir);
    const dz = Math.cos(yawDir);
    const width = charged ? 2.9 + (lv - 1) * 0.3 : 1.9 + (lv - 1) * 0.2;
    const grp = new T.Group();
    const arcGeo = new T.TorusGeometry(width * 0.55, charged ? 0.14 : 0.085, 6, 18, Math.PI * 0.92);
    const arcMat = new T.MeshBasicMaterial({
      color: charged ? 0x9cf8ff : 0x5cd8f0,
      transparent: true,
      opacity: charged ? 0.92 : 0.78,
      depthWrite: false,
    });
    arcMat.userData.ownedMat = true;
    const arc = new T.Mesh(arcGeo, arcMat);
    arc.rotation.z = Math.PI * 0.04;
    arc.rotation.x = Math.PI / 2;
    grp.add(arc);
    const coreGeo = new T.RingGeometry(width * 0.2, width * 0.62, 18, 1, 0, Math.PI);
    const coreMat = new T.MeshBasicMaterial({
      color: charged ? 0xe6ffff : 0x7ce6ff,
      transparent: true,
      opacity: charged ? 0.5 : 0.34,
      side: T.DoubleSide,
      depthWrite: false,
    });
    coreMat.userData.ownedMat = true;
    const core = new T.Mesh(coreGeo, coreMat);
    core.rotation.x = -Math.PI / 2;
    core.rotation.z = -Math.PI / 2;
    grp.add(core);
    const startX = P.position.x + dx * (1.2 - delayOffset);
    const startZ = P.position.z + dz * (1.2 - delayOffset);
    grp.position.set(startX, P.position.y + 1.15, startZ);
    grp.rotation.y = yawDir;
    S.add(grp);
    artWaves.push({
      m: grp,
      dirX: dx,
      dirZ: dz,
      spd: charged ? 27 : 22,
      dist: 0,
      maxDist: charged ? 20 + (lv - 1) * 2 : 12.5 + (lv - 1) * 1.2,
      width,
      dmg: charged ? 44 + lv * 11 : 25 + lv * 6,
      po: charged ? 54 + lv * 10 : 30 + lv * 7,
      pierce: charged ? 0.85 : 0.6,
      charged,
      hitSet: new Set(),
    });
  };
  const updateArtWaves = (dt: number) => {
    for (let si = shinobuShadowClones.length - 1; si >= 0; si--) {
      const cl = shinobuShadowClones[si];
      cl.t += dt;
      const frac = Math.min(1, cl.t / cl.dur);
      cl.m.children.forEach((ch) => {
        const mat = (ch as T.Mesh).material as T.MeshBasicMaterial;
        if (mat) mat.opacity = Math.max(0, (1 - frac) * 0.58);
      });
      if (cl.t >= cl.dur) {
        S.remove(cl.m);
        disposeOwned(cl.m);
        shinobuShadowClones.splice(si, 1);
      }
    }
    for (let i = artWaves.length - 1; i >= 0; i--) {
      const wv = artWaves[i];
      const step = wv.spd * dt;
      const nx = wv.m.position.x + wv.dirX * step;
      const nz = wv.m.position.z + wv.dirZ * step;
      wv.dist += step;
      let done = wv.dist >= wv.maxDist;
      if (blocked(nx, nz, 0.28, wv.m.position.y)) {
        burst(wv.m.position.clone(), wv.charged ? 320 : 520, wv.charged ? 0.08 : 0.04, 0x8ef2ff);
        done = true;
      } else {
        wv.m.position.x = nx;
        wv.m.position.z = nz;
        const gy = groundY(nx, nz);
        if (wv.m.position.y < gy + 0.9) wv.m.position.y = gy + 0.9;
        const grow = 1 + (wv.dist / wv.maxDist) * (wv.charged ? 0.55 : 0.3);
        wv.m.scale.set(grow, 1, 1);
        const fade = Math.max(0, 1 - Math.max(0, wv.dist / wv.maxDist - 0.65) / 0.35);
        wv.m.children.forEach((c) => {
          const mat = (c as T.Mesh).material as T.MeshBasicMaterial;
          if (mat) mat.opacity = fade * (wv.charged ? 0.8 : 0.6);
        });
        for (let fi = 0; fi < foes.length; fi++) {
          const f = foes[fi];
          if (f.u.dead || (f.u.ally && f.u.ally > 0) || wv.hitSet.has(f)) continue;
          const dx = f.position.x - wv.m.position.x;
          const dz = f.position.z - wv.m.position.z;
          const perp = Math.abs(dx * wv.dirZ - dz * wv.dirX);
          const along = dx * wv.dirX + dz * wv.dirZ;
          if (perp < wv.width * 0.65 + 0.5 * f.scale.x && Math.abs(along) < 1.35 && Math.abs(f.position.y + 1.0 - wv.m.position.y) < 2.6) {
            wv.hitSet.add(f);
            const u = f.u;
            const isGuarding = !(u.broken > 0 || u.hurt > 0 || u.shock > 0 || (u.a && u.a.t < u.a.k.w + u.a.k.a));
            const mul = (isGuarding ? wv.pierce : 1) * power();
            dmg(f, wv.dmg * mul, wv.po * u.y.pm * mul, !isGuarding);
            u.flinch = Math.max(u.flinch, wv.charged ? 0.45 : 0.25);
            if (wv.charged && !u.y.boss) {
              u.a = null;
              u.queue = [];
              u.hurt = Math.max(u.hurt, 0.55);
            }
            burst(f.position.clone().setY(f.position.y + 1.2 * f.scale.y), wv.charged ? 260 : 580, wv.charged ? 0.08 : 0.04, 0x8ef2ff);
          }
        }
      }
      if (done) {
        S.remove(wv.m);
        disposeOwned(wv.m);
        artWaves.splice(i, 1);
      }
    }
  };

  const spawnLightningBolt = (from: T.Vector3, to: T.Vector3, col = 0x7af4ff) => {
    boltMat.color.setHex(col);
    boltLight.color.setHex(col);
    for (let i = 0; i < 10; i++) {
      const k = i / 9;
      const jitter = i === 0 || i === 9 ? 0 : 0.45;
      boltPts[i * 3] = from.x + (to.x - from.x) * k + (Math.random() - 0.5) * jitter;
      boltPts[i * 3 + 1] = from.y + (to.y - from.y) * k + (Math.random() - 0.5) * jitter * 0.7;
      boltPts[i * 3 + 2] = from.z + (to.z - from.z) * k + (Math.random() - 0.5) * jitter;
    }
    boltGeo.attributes.position.needsUpdate = true;
    boltLine.visible = true;
    boltT = 0.32;
    boltLight.position.copy(from).lerp(to, 0.5);
    boltLight.intensity = 4.5;
  };

  const say = (t: string, d = 0.9) => {
    $('msg').textContent = t;
    msgT = d;
  };

  // Player combat state
  const me = {
    hp: 100,
    max: 100,
    gmax: 3,
    po: 0,
    a: null as {
      k: MoveKey;
      t: number;
      prev: number;
      next?: number;
      done?: boolean;
      victim?: FoeMesh;
      stealthChunk?: boolean;
      ninjutsuConsumed?: boolean;
      antiAir?: boolean;
      fromAir?: boolean;
      plungeSlam?: boolean;
      shadowFall?: boolean;
      artId?: CombatArtId;
      artLv?: number;
      pierce?: number;
      noBounce?: boolean;
      aoe?: number;
      aoeCone?: number;
      shockwave?: boolean;
      fxDone?: boolean;
      hitSet?: Set<FoeMesh>;
      sheathe?: boolean;
      bareHand?: boolean;
      backLunge?: number;
      flipDir?: 1 | -1;
      spinCount?: number;
      stage?: number;
      chainNext?: boolean;
      chainWindow?: number;
      spawnWave?: { charged: boolean; lv: number; spawned?: boolean };
      charged?: boolean;
      stepTag?: string;
      plungeDm?: number;
      plungePo?: number;
      isWrapStep?: boolean;
      ascensionUp?: boolean;
      artTarget?: FoeMesh | null;
      noHit?: boolean;
    } | null,
    stun: 0,
    block: false,
    blockTime: 0,
    since: 9,
    win: 0.2,
    last: -9,
    deflectSuccessAt: -9,
    deflectChain: 0,
    deflectChainT: 0,
    calm: 9,
    dead: 0,
    cur: GUARD.slice(),
    chain: 0,
    step: 0,
    airStep: 0,
    airChain: 0,
    lastSweepAtk: null as object | null,
    counter: 0,
    counterKind: 'parry' as CounterKind,
    cf: null as FoeMesh | null,
    actAnim: null as { kind: 'mikiri' | 'sweep_kick' | 'anti_air' | 'head_stomp' | 'ninjutsu'; t: number; dur: number; target: FoeMesh } | null,
    sweepReady: null as { f: FoeMesh; t: number } | null,
    shadowFallReady: null as { t: number; lv: number } | null,
    lightning: null as { t: number; dur: number; src: FoeMesh | null; fromSakura?: boolean } | null,
    artCharge: null as { id: 'dragon_flash' | 'praying_exorcism'; t: number; maxT: number; chargedOnce: boolean; lv: number } | null,
    artSeq: null as {
      id: CombatArtId;
      lv: number;
      queue: {
        k: MoveKey;
        pierce?: number;
        noBounce?: boolean;
        aoe?: number;
        aoeCone?: number;
        shockwave?: boolean;
        fromAir?: boolean;
        plungeSlam?: boolean;
        shadowFall?: boolean;
        sheathe?: boolean;
        bareHand?: boolean;
        backLunge?: number;
        flipDir?: 1 | -1;
        spinCount?: number;
        stage?: number;
        chainWindow?: number;
        stepTag?: string;
        plungeDm?: number;
        plungePo?: number;
        isWrapStep?: boolean;
        ascensionUp?: boolean;
        artTarget?: FoeMesh | null;
        noHit?: boolean;
      }[];
    } | null,
    dragonFangState: null as {
      target: FoeMesh;
      hadLock: boolean;
      wrap: {
        active: boolean;
        progress: number;
        dur: number;
        startAngle: number;
        startRadius: number;
        sideSign: 1 | -1;
      } | null;
    } | null,
    mistStance: null as { t: number; dur: number; lv: number } | null,
    toolCombo: null as { i: number; t: number; aim: FoeMesh | null; azure?: boolean; charges?: number; formId?: ProstheticFormId; greatRaven?: boolean } | null,
    umbrella: null as { t: number; held: boolean; toggled: boolean; formId: ProstheticFormId; charges: number; spinCd: number } | null,
    raven: null as { t: number; dur: number; formId: ProstheticFormId; lv: number } | null,
    abductionReady: null as { t: number; formId: ProstheticFormId; lv: number } | null,
    sabimaruCombo: null as { stage: number; t: number; formId: ProstheticFormId; lv: number } | null,
    spearPull: null as { t: number; aim: FoeMesh | null; formId: ProstheticFormId; lv: number } | null,
    ninjutsuReady: null as { f: FoeMesh; t: number; nid: NinjutsuId; eligible: NinjutsuId[] } | null,
    bestowalBlade: 0,
    flameBlade: 0,
    flameAzure: false,
    buffA: 0,
    buffD: 0,
    inv: 0,
    statuses: createStatusState(),
  };
  const AIR_COMBO: MoveKey[] = [AIR_SLASH, AIR_SLASH_2, AIR_SLASH_3];
  const getAirDamageMul = (isAir: boolean, kind: 'katana' | 'art' | 'tool'): number => {
    if (!isAir) return 1;
    let mul = 1;
    if (has('air_master')) mul *= 1.25;
    if (hasRelic('rare_mist_peak')) mul *= 1.15;
    if (hasRelic('mboss_yukitsume')) mul *= 1.15;
    if (kind === 'tool' && has('arm_air')) mul *= 1.25;
    return mul;
  };
  const power = () => power0() * (me.buffA > 0 ? 1.2 : 1) * (me.statuses.poison.active > 0 ? 0.85 : 1);

  // Enemies
  const DANGER = glyph('危', '#ff2a1a');
  const DANGER_SLAM = glyph('危', '#ffaa00');
  const DANGER_SWEEP = glyph('危', '#ff7a1a');
  const DANGER_THRUST = glyph('危', '#ff1a3a');
  const THUNDER = glyph('雷', '#5ce8ff');
  const ALERT = glyph('!', '#ff7a2a');
  const QUEST = glyph('?', '#ffd23a');
  const ALLY_SIGN = glyph('傀', '#46d8c0');
  const ANTI_AIR_SIGN = glyph('忍', '#ff2828');
  const SKY_BOLT_MOVE: MoveKey = { ...LIGHTNING_REV, peril: 4 };

  const foe = (type: string, x: number, z: number, x2?: number, z2?: number, homeY = 0): FoeMesh => {
    const y = TY[type];
    const wpn = y.weapon || type;
    const g = grp(x, z) as FoeMesh;
    const b = new T.Group();
    g.add(b);
    g.scale.setScalar(y.sc);
    let legs: T.Group[] = [];
    let arms: { s: T.Group; e: T.Group }[] = [];
    let sw: T.Group;
    let sw2: T.Group | null = null;
    let shieldMesh: T.Object3D | undefined;
    let bowMesh: T.Object3D | undefined;
    let coreMesh: T.Mesh | undefined;
    let haloMesh: T.Object3D | undefined;
    let tailMesh: T.Object3D | undefined;
    let headMesh: T.Object3D | undefined;
    let beadsGroup: T.Group | undefined;
    let aimLine: T.Line | undefined;
    const mbDef = MINI_BOSS_MAP[type];

    if (mbDef) {
      const built = buildMiniBossModel(w, S, mbDef, b, g);
      legs = built.legs;
      arms = built.arms;
      sw = built.sw;
      sw2 = built.sw2;
      shieldMesh = built.shieldMesh;
      bowMesh = built.bowMesh;
      haloMesh = built.haloMesh;
      beadsGroup = built.beadsGroup;
      aimLine = built.aimLine;
    } else if (type === 'beast_wolf') {
      // Quadruped shadow wolf silhouette (no humanoid arms/swords)
      const bodyG = box(b, 0.56, 0.48, 1.18, y.col, 0, 0.78, 0);
      bodyG.castShadow = true;
      box(b, 0.62, 0.44, 0.48, 0x1a1716, 0, 0.88, 0.36); // shaggy ruff
      for (let m = 0; m < 3; m++) {
        box(b, 0.14, 0.18, 0.24, 0x121010, 0, 1.09 - m * 0.04, 0.32 - m * 0.3).rotation.x = -0.35;
      }
      const head = new T.Group();
      head.position.set(0, 0.98, 0.66);
      b.add(head);
      headMesh = head;
      box(head, 0.36, 0.3, 0.38, y.col, 0, 0, 0.05);
      box(head, 0.2, 0.16, 0.32, 0x1c1816, 0, -0.05, 0.32); // snout
      box(head, 0.16, 0.06, 0.24, 0x8a2222, 0, -0.14, 0.28); // lower jaw
      for (const s of [-1, 1]) {
        const ear = add(head, new T.ConeGeometry(0.07, 0.22, 4), M(0x161212), s * 0.13, 0.21, -0.02);
        ear.rotation.z = -s * 0.18;
        box(head, 0.055, 0.04, 0.03, 0xffaa22, s * 0.1, 0.06, 0.23, 0xff6a00); // amber eyes
      }
      const tail = new T.Group();
      tail.position.set(0, 0.92, -0.58);
      b.add(tail);
      tailMesh = tail;
      box(tail, 0.13, 0.13, 0.56, 0x171414, 0, 0.08, -0.24).rotation.x = 0.45;
      const legOffsets: [number, number][] = [
        [-0.22, 0.44],
        [0.22, 0.44],
        [-0.22, -0.44],
        [0.22, -0.44],
      ];
      legs = legOffsets.map(([lx, lz]) => {
        const l = new T.Group();
        l.position.set(lx, 0.68, lz);
        b.add(l);
        cyl(l, 0.09, 0.055, 0.68, 0x171414, 0, -0.34, 0);
        box(l, 0.11, 0.07, 0.18, 0x100e0e, 0, -0.65, 0.05);
        return l;
      });
      sw = new T.Group();
      g.add(sw);
      sw.visible = false;
    } else if (type === 'terror_wraith') {
      // Floating spectral wraith (legless tattered cloak + halo ring + pale mask)
      cyl(b, 0.16, 0.58, 1.55, y.col, 0, 1.15, 0, 8);
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + 0.4;
        const tat = box(b, 0.2, 0.55, 0.05, 0x1a0e2c, Math.sin(ang) * 0.4, 0.48, Math.cos(ang) * 0.4, 0x120620);
        tat.rotation.set(0.2 * Math.cos(ang), ang, 0.2 * Math.sin(ang));
      }
      const head = new T.Group();
      head.position.set(0, 1.98, 0);
      b.add(head);
      headMesh = head;
      add(head, new T.SphereGeometry(0.19, 9, 7), M(0xd8d2e6, 0x3b1f5c), 0, 0, 0); // porcelain mask
      cyl(head, 0.16, 0.29, 0.34, 0x1e1030, 0, 0.08, -0.05, 8); // hood
      for (const e of [-0.07, 0.07]) box(head, 0.045, 0.055, 0.02, 0xd868ff, e, 0.02, 0.18, 0xaa20ff);
      const halo = new T.Mesh(
        new T.TorusGeometry(0.46, 0.032, 6, 20),
        new T.MeshStandardMaterial({ color: 0xc864ff, emissive: 0x8a1fe8, emissiveIntensity: 1.6 })
      );
      halo.position.set(0, 2.02, -0.22);
      b.add(halo);
      haloMesh = halo;
      arms = [-0.42, 0.42].map((i) => {
        const sh = new T.Group();
        sh.position.set(i, 1.68, 0);
        b.add(sh);
        cyl(sh, 0.11, 0.16, 0.48, 0x241338, 0, -0.22, 0);
        const e = new T.Group();
        e.position.y = -0.4;
        sh.add(e);
        box(e, 0.06, 0.36, 0.06, 0xd0c6e0, 0, -0.18, 0, 0x3a1860);
        return { s: sh, e };
      });
      sw = new T.Group();
      g.add(sw);
      box(sw, 0.04, 0.04, 1.5, 0x26143a, 0, 0, 0.4, 0x140822);
      box(sw, 0.025, 0.18, 0.65, 0xc868ff, 0, 0.08, 1.15, 0x7c1de0);
    } else if (type === 'colossus_golem') {
      // Massive bronze & stone golem with glowing overheating chest core
      legs = [-0.26, 0.26].map((i) => {
        const l = new T.Group();
        l.position.set(i, 0.96, 0);
        b.add(l);
        box(l, 0.3, 0.52, 0.34, 0x3c342b, 0, -0.26, 0);
        box(l, 0.34, 0.46, 0.42, 0x524535, 0, -0.72, 0.03);
        return l;
      });
      box(b, 0.94, 0.88, 0.58, y.col, 0, 1.42, 0);
      box(b, 0.82, 0.32, 0.62, 0x6c5434, 0, 1.72, 0.02); // bronze chest yoke
      const core = new T.Mesh(
        new T.CylinderGeometry(0.18, 0.18, 0.12, 10),
        new T.MeshStandardMaterial({ color: 0xff6a1a, emissive: 0xaa2a00, emissiveIntensity: 0.9, roughness: 0.3 })
      );
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 1.42, 0.3);
      b.add(core);
      coreMesh = core;
      for (const s of [-1, 1]) {
        box(b, 0.34, 0.32, 0.44, 0x5c4a34, s * 0.6, 1.78, 0);
        add(b, new T.ConeGeometry(0.08, 0.38, 5), M(0x9a7a44), s * 0.22, 2.28, 0.04).rotation.z = -s * 0.35;
      }
      box(b, 0.4, 0.36, 0.38, 0x463a2e, 0, 2.02, 0.02); // bronze horned head
      for (const e of [-0.1, 0.1]) box(b, 0.07, 0.04, 0.03, 0xff8a22, e, 2.02, 0.21, 0xff4400);
      arms = [-0.62, 0.62].map((i) => {
        const sh = new T.Group();
        sh.position.set(i, 1.66, 0);
        b.add(sh);
        box(sh, 0.28, 0.48, 0.28, 0x4a3f32, 0, -0.22, 0);
        const e = new T.Group();
        e.position.y = -0.44;
        sh.add(e);
        box(e, 0.3, 0.46, 0.32, 0x624d34, 0, -0.22, 0);
        return { s: sh, e };
      });
      sw = new T.Group();
      g.add(sw);
      box(sw, 0.1, 0.1, 2.2, 0x2e2218, 0, 0, 0.9);
      cyl(sw, 0.32, 0.46, 0.72, 0x6c5436, 0, 0, 1.9, 8).rotation.x = Math.PI / 2;
    } else {
      // Standard & custom humanoid silhouettes
      legs = [-0.17, 0.17].map((i) => {
        const l = new T.Group();
        l.position.set(i, 0.95, 0);
        b.add(l);
        cyl(l, 0.15, 0.09, 0.95, 0x17131a, 0, -0.47, 0);
        return l;
      });
      box(b, type === 'armored_knight' ? 0.68 : 0.58, 0.75, type === 'armored_knight' ? 0.44 : 0.36, y.col, 0, 1.38, 0);
      add(b, new T.SphereGeometry(0.17, 8, 6), M(type === 'venom_viper' ? 0x2c3228 : 0x4a3a30), 0, 1.93, 0);

      if (type === 'boss') {
        for (const i of [-1, 1]) {
          box(b, 0.04, 0.45, 0.04, 0xa8884a, i * 0.16, 2.3, 0).rotation.z = -i * 0.55;
          box(b, 0.3, 0.18, 0.46, y.col, i * 0.42, 1.75, 0);
        }
        cyl(b, 0.2, 0.26, 0.16, 0x14161c, 0, 2.08, 0);
      } else if (type === 'armored_knight') {
        cyl(b, 0.2, 0.27, 0.24, 0x4b535e, 0, 2.06, 0, 10); // kettle helm
        box(b, 0.28, 0.12, 0.08, 0x2c323b, 0, 1.94, 0.16); // iron visor
        for (const i of [-1, 1]) box(b, 0.26, 0.22, 0.42, 0x525a66, i * 0.46, 1.74, 0); // pauldrons
        box(b, 0.52, 0.14, 0.48, 0x2f353d, 0, 1.04, 0); // waist tasset
      } else if (type === 'archer_sniper') {
        cyl(b, 0.08, 0.28, 0.32, 0x222c1d, 0, 2.1, -0.02, 8); // hunter hood
        cyl(b, 0.09, 0.08, 0.62, 0x5a4428, -0.22, 1.54, -0.24, 6).rotation.z = -0.35; // quiver
        for (const k of [-0.04, 0, 0.04]) box(b, 0.02, 0.18, 0.02, 0xd8c8a0, -0.31 + k, 1.88, -0.24);
      } else if (type === 'venom_viper') {
        cyl(b, 0.12, 0.28, 0.28, 0x162b1c, 0, 2.09, 0, 8); // alchemist hood
        add(b, new T.ConeGeometry(0.075, 0.32, 5), M(0x3a4a34), 0, 1.9, 0.28).rotation.x = Math.PI / 2; // plague beak
        for (const s of [-1, 1]) {
          cyl(b, 0.08, 0.08, 0.38, 0x35e862, s * 0.16, 1.44, -0.25, 8); // emerald venom tanks
          box(b, 0.07, 0.07, 0.03, 0x4cff78, s * 0.075, 1.96, 0.15, 0x169a34);
        }
      } else if (type === 'storm_caller') {
        cyl(b, 0, 0.56, 0.3, 0x24344e, 0, 2.18, 0, 10); // wide storm hat
        box(b, 0.05, 0.22, 0.05, 0x72f0ff, 0, 2.38, 0, 0x2aa8e0); // lightning finial
        const bg = new T.Group();
        bg.position.set(0, 1.55, 0);
        b.add(bg);
        beadsGroup = bg;
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI * 2) / 6;
          add(bg, new T.SphereGeometry(0.075, 6, 5), M(0x78f4ff, 0x2088cc), Math.cos(ang) * 0.72, Math.sin(ang * 2) * 0.16, Math.sin(ang) * 0.72);
        }
      } else if (type === 'iron_dancer') {
        cyl(b, 0, 0.58, 0.22, 0x1c0d12, 0, 2.14, 0, 12); // wide ronin kasa
        box(b, 0.14, 0.55, 0.04, 0xa82032, 0, 1.42, -0.24, 0x420810).rotation.x = 0.28; // crimson scarf
        for (const s of [-1, 1]) box(b, 0.24, 0.16, 0.34, 0x621c2c, s * 0.42, 1.72, 0);
      } else if (type === 'training_dummy') {
        // Immortal Training Partner Hanbei: indigo sparring gi, crimson sash, wooden practice wraps, golden headband
        box(b, 0.62, 0.14, 0.42, 0xb83028, 0, 1.05, 0); // crimson obi sash
        cyl(b, 0.19, 0.21, 0.08, 0xd8a848, 0, 2.02, 0, 10); // golden hachimaki
        box(b, 0.12, 0.42, 0.04, 0xd8a848, 0, 1.88, -0.22); // headband tails
        for (const s of [-1, 1]) box(b, 0.2, 0.12, 0.34, 0x6a5034, s * 0.38, 1.72, 0); // straw shoulder guards
      } else if (y.aquatic) {
        cyl(b, 0.2, 0.24, 0.16, 0x0e2a38, 0, 2.04, 0);
        box(b, 0.08, 0.55, 0.36, 0x2ae0f0, 0, 1.48, -0.26, 0x0d6880).rotation.x = -0.35;
        for (const s of [-1, 1]) box(b, 0.14, 0.28, 0.08, 0x2ae0f0, s * 0.22, 1.9, 0.05, 0x0b5870).rotation.z = s * 0.6;
      } else if (y.rare) {
        cyl(b, 0.2, 0.25, 0.15, 0x181224, 0, 2.06, 0);
        box(b, 0.05, 0.32, 0.05, 0xc864ff, 0, 2.25, 0.12, 0x6a1ea0);
      } else if (y.elite) {
        cyl(b, 0.2, 0.25, 0.15, 0x1a1414, 0, 2.06, 0);
        for (const i of [-1, 1]) box(b, 0.03, 0.28, 0.03, 0xd8a84a, i * 0.12, 2.22, 0.08).rotation.z = -i * 0.45;
      } else if (wpn === 'dual') {
        box(b, 0.38, 0.16, 0.38, 0x14161c, 0, 2.02, 0);
      } else {
        cyl(b, 0, wpn === 'spear' ? 0.4 : 0.55, wpn === 'spear' ? 0.45 : 0.25, 0x3a2c18, 0, 2.14, 0, 10);
      }

      const eyeCol =
        type === 'venom_viper'
          ? 0x52ff78
          : type === 'storm_caller'
            ? 0x6af0ff
            : type === 'iron_dancer'
              ? 0xffd24a
              : type === 'armored_knight'
                ? 0xff8028
                : y.aquatic
                  ? 0x52f2ff
                  : y.rare
                    ? 0xd070ff
                    : 0xff3020;
      const eyeEm =
        type === 'venom_viper'
          ? 0x18aa38
          : type === 'storm_caller'
            ? 0x1890cc
            : type === 'iron_dancer'
              ? 0xb87800
              : y.aquatic
                ? 0x18a0c8
                : y.rare
                  ? 0x8020c0
                  : 0xff2010;
      for (const e of [-0.06, 0.06]) box(b, 0.04, 0.03, 0.02, eyeCol, e, 1.94, 0.165, eyeEm);

      arms = [-0.4, 0.4].map((i) => {
        const sh = new T.Group();
        sh.position.set(i, 1.66, 0);
        b.add(sh);
        cyl(sh, 0.09, 0.07, 0.4, y.col, 0, -0.2, 0);
        const e = new T.Group();
        e.position.y = -0.38;
        sh.add(e);
        cyl(e, 0.07, 0.06, 0.36, 0x17131a, 0, -0.18, 0);
        return { s: sh, e };
      });

      if (type === 'armored_knight') {
        const shd = new T.Group();
        shd.position.set(-0.36, 1.28, 0.38);
        b.add(shd);
        box(shd, 0.56, 0.92, 0.1, 0x4b5563, 0, 0, 0);
        box(shd, 0.12, 0.94, 0.12, 0x9aa4b2, 0, 0, 0.01); // steel cross vertical
        box(shd, 0.58, 0.12, 0.12, 0x9aa4b2, 0, 0.12, 0.01); // steel cross horizontal
        shieldMesh = shd;
      }

      if (type === 'archer_sniper') {
        const bw = new T.Group();
        bw.position.set(-0.22, 1.46, 0.45);
        b.add(bw);
        add(bw, new T.TorusGeometry(0.55, 0.035, 6, 14, Math.PI), M(0x5b3b1e), 0, 0, 0).rotation.z = -Math.PI / 2;
        box(bw, 0.012, 1.1, 0.012, 0xe8e2d0, 0, 0, -0.02); // bowstring
        bowMesh = bw;
        const lineGeo = new T.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 1)]);
        const lineMat = new T.LineBasicMaterial({ color: 0xff3626, transparent: true, opacity: 0.78 });
        aimLine = new T.Line(lineGeo, lineMat);
        aimLine.visible = false;
        S.add(aimLine);
      }

      if (MAIN_BOSS_MAP[type] && !MAIN_BOSS_MAP[type].existingEnemy) {
        const builtMain = buildMainBossModel(w, S, MAIN_BOSS_MAP[type], b, g);
        sw = builtMain.sw;
        sw2 = builtMain.sw2;
        shieldMesh = builtMain.shieldMesh || undefined;
        haloMesh = builtMain.haloMesh || undefined;
        (g as unknown as { _mainKat?: T.Group; _mainYari?: T.Group | null })._mainKat = builtMain.kat;
        (g as unknown as { _mainKat?: T.Group; _mainYari?: T.Group | null })._mainYari = builtMain.yari;
      } else if (wpn === 'oni') {
        sw = new T.Group();
        g.add(sw);
        box(sw, 0.08, 0.08, 2, 0x3b2414, 0, 0, 0.8);
        box(sw, 0.55, 0.55, 0.6, 0x555d66, 0, 0, 1.75);
        for (const i of [-0.14, 0.14]) add(b, new T.ConeGeometry(0.06, 0.3, 5), M(0xd9c9a0), i, 2.2, 0.05);
      } else if (type === 'storm_caller') {
        sw = new T.Group();
        g.add(sw);
        box(sw, 0.06, 0.06, 2.4, 0x3c2c1a, 0, 0, 0.65);
        add(sw, new T.SphereGeometry(0.18, 8, 6), M(0x78f4ff, 0x2299e6), 0, 0, 2.05);
        add(sw, new T.TorusGeometry(0.28, 0.03, 6, 14), M(0xc8a44e, 0x4a3410), 0, 0, 2.05);
      } else if (wpn === 'spear') {
        sw = new T.Group();
        g.add(sw);
        box(sw, 0.05, 0.05, 2.6, 0x3b2414, 0, 0, 0.7);
        box(sw, 0.03, 0.11, 0.42, 0xc8d2dc, 0, 0, 2.2, 0x1a2028);
      } else if (type === 'armored_knight') {
        sw = new T.Group();
        g.add(sw);
        box(sw, 0.07, 0.07, 0.34, 0x2a221c, 0, 0, 0);
        box(sw, 0.28, 0.06, 0.06, 0x8b95a4, 0, 0, 0.18);
        box(sw, 0.05, 0.12, 1.38, 0xb8c2ce, 0, 0, 0.88, 0x202832);
      } else if (type === 'venom_viper') {
        sw = swordMesh(w, g);
        sw2 = swordMesh(w, g);
        box(sw, 0.03, 0.08, 0.75, 0x4eff7a, 0, 0, 0.6, 0x10882e);
        box(sw2, 0.03, 0.08, 0.75, 0x4eff7a, 0, 0, 0.6, 0x10882e);
      } else if (type === 'iron_dancer') {
        sw = swordMesh(w, g);
        sw2 = swordMesh(w, g);
        box(sw, 0.03, 0.18, 0.22, 0xd8b054, 0, 0.1, 1.15, 0x5c3c08);
        box(sw2, 0.03, 0.18, 0.22, 0xd8b054, 0, 0.1, 1.15, 0x5c3c08);
      } else {
        sw = swordMesh(w, g);
      }
      if (!sw2 && (wpn === 'dual' || type === 'boss')) {
        sw2 = swordMesh(w, g);
      }
    }

    const sign = new T.Sprite(DANGER);
    sign.position.y = type === 'beast_wolf' ? 1.75 : 2.75;
    sign.scale.set(0.8, 0.8, 1);
    g.add(sign);
    g.u = {
      type,
      y,
      home: [x, z],
      homeY,
      way: x2 === undefined || z2 === undefined ? null : [x2, z2],
      b,
      legs,
      arms,
      sw,
      sw2,
      sign,
      cur: GUARD.slice(),
      cur2: mir(GUARD),
      hp: y.hp,
      po: 0,
      calm: 9,
      a: null,
      queue: [],
      cd: 1,
      broken: 0,
      dead: false,
      hurt: 0,
      guards: 0,
      ph: 0,
      st: 'patrol',
      alert: 0,
      lx: x,
      lz: z,
      seek: 0,
      lost: 0,
      leg: 1,
      hop: 0,
      lives: y.lives || 1,
      phase: 1,
      fall: 0,
      len: y.len,
      reach: y.reach,
      moves: y.moves,
      flinch: 0,
      side: 1,
      shock: 0,
      staggerKind: undefined,
      statuses: createStatusState(),
      shieldUp: type === 'armored_knight' || !!mbDef?.tactics.hasShield || !!MAIN_BOSS_MAP[type]?.tactics.hasShield,
      shieldBroken: 0,
      shieldMesh,
      bowMesh,
      coreMesh,
      haloMesh,
      tailMesh,
      headMesh,
      beadsGroup,
      specialCd: 1.4 + Math.random() * 1.4,
      aimT: 0,
      aimKind: undefined,
      aimDur: 0,
      aimLine,
      ventOpen: 0,
      jumpY: 0,
      jumpVy: 0,
      hoverPh: Math.random() * Math.PI * 2,
      blinkCd: 2.5,
      lastMoveIdx: -1,
      phase2Trig: false,
      phase3Trig: false,
      aiVision: createEnemyVisionState(x, z),
      aiMem: createPatternMemory(),
      aiProfile: getArchetypeProfile(type, y),
      bossAI: getBossAIProfile(type) ? createBossCombatState(type, 1) : undefined,
    };
    const mainBuilt = g as unknown as { _mainKat?: T.Group; _mainYari?: T.Group | null };
    if (mainBuilt._mainKat) {
      g.u.kat = mainBuilt._mainKat;
      g.u.yari = mainBuilt._mainYari || undefined;
    }
    if (type === 'boss') {
      const r = new T.Group();
      g.add(r);
      box(r, 0.06, 0.06, 2.7, 0x6a1a10, 0, 0, 0.7);
      box(r, 0.03, 0.14, 0.5, 0xc8d2dc, 0, 0, 2.3, 0x1a2028);
      g.u.kat = sw;
      g.u.yari = r;
    }
    if (type === KUROGANE_ID) {
      // Phase 3 flintlock pistol mesh — strictly hidden unless firing a pistolShot (never simultaneous with odachi)
      const pGrp = new T.Group();
      box(pGrp, 0.08, 0.11, 0.18, 0x3b2416, 0, -0.02, -0.04); // walnut grip
      box(pGrp, 0.065, 0.075, 0.42, 0x262a32, 0, 0.04, 0.2); // dark-iron barrel
      box(pGrp, 0.08, 0.05, 0.12, 0xc89a42, 0, 0.02, 0.06, 0x201505); // brass lockplate
      box(pGrp, 0.076, 0.082, 0.05, 0xc89a42, 0, 0.04, 0.39, 0x201505); // brass muzzle band
      pGrp.visible = false;
      g.add(pGrp);
      g.u.pistolMesh = pGrp;
      // Signature «تشقق الدرع»: 3 glowing amber/red fracture bars mounted on Phase 1 shieldMesh
      if (g.u.shieldMesh) {
        const crackDefs: [number, number, number, number, number][] = [
          [-0.14, 0.28, 0.46, 0.55, 0xffaa22],
          [0.14, 0.08, 0.48, -0.62, 0xff7020],
          [0.0, -0.14, 0.54, 0.22, 0xff2418],
        ];
        g.u.kuroganeCrackMeshes = crackDefs.map(([cx, cy, len, rotZ, col]) => {
          const cm = box(g.u.shieldMesh!, len, 0.045, 0.03, col, cx, cy, 0.155, col);
          cm.rotation.z = rotZ;
          cm.visible = false;
          return cm;
        });
      }
    }
    reset(g);
    return g;
  };

  function setPhase(g: FoeMesh) {
    const u = g.u;
    const y = u.y;
    const p = u.phase;
    u.len = y.len;
    u.reach = y.reach;
    u.moves = p >= 3 && y.moves3 ? y.moves3 : p >= 2 && y.moves2 ? y.moves2 : y.moves;
    u.flinch = 0;
    const mainDef = MAIN_BOSS_MAP[u.type];
    if (mainDef?.tactics.shieldOnlyPhase1) {
      u.shieldUp = p === 1 && (u.shieldBroken || 0) <= 0;
      if (u.shieldMesh) u.shieldMesh.visible = !!u.shieldUp;
      if (u.kuroganeCrackMeshes) {
        const cracks = u.kuroganeShieldCracks || 0;
        u.kuroganeCrackMeshes.forEach((cm, idx) => {
          cm.visible = p === 1 && !!u.shieldUp && idx < cracks;
        });
      }
      if (u.kat && u.yari) {
        u.kat.visible = p === 1;
        u.yari.visible = p >= 2;
        u.sw = p >= 2 ? u.yari : u.kat;
      }
      if (u.pistolMesh) u.pistolMesh.visible = false;
    }
    if (u.type === TAKESHI_ID) {
      // Phase 1: Iaido katana ONLY (hide off-hand blade). Phase 2: Dual blades drawn.
      u.sw.visible = true;
      if (u.sw2) u.sw2.visible = p >= 2;
      return;
    }
    if (u.type !== 'boss') return;
    u.kat!.visible = u.yari!.visible = false;
    u.sw = p === 2 ? u.yari! : u.kat!;
    u.sw.visible = true;
    u.sw2!.visible = p === 3;
    if (p === 2) {
      u.len = [0.8, 2.55];
      u.reach = 2.8;
      u.moves = YARI;
    }
    if (p === 3) {
      u.len = [0.18, 1.4];
      u.reach = 2.2;
      u.moves = NITO;
    }
  }

  function reset(g: FoeMesh) {
    const u = g.u;
    simTimers.clearOwner(u);
    Object.assign(u, {
      hp: u.y.hp,
      po: 0,
      calm: 9,
      a: null,
      queue: [],
      cur: GUARD.slice(),
      cur2: mir(GUARD),
      cd: 1,
      broken: 0,
      dead: false,
      hurt: 0,
      guards: 0,
      ph: 0,
      st: 'patrol',
      alert: 0,
      lx: u.home[0],
      lz: u.home[1],
      seek: 0,
      lost: 0,
      leg: 1,
      hop: 0,
      lives: u.y.lives || 1,
      phase: 1,
      fall: 0,
      shock: 0,
      staggerKind: undefined,
      shieldUp: u.type === 'armored_knight' || !!MINI_BOSS_MAP[u.type]?.tactics.hasShield || !!MAIN_BOSS_MAP[u.type]?.tactics.hasShield,
      shieldBroken: 0,
      specialCd: 1.4 + Math.random() * 1.4,
      aimT: 0,
      aimKind: undefined,
      aimDur: 0,
      ventOpen: 0,
      jumpY: 0,
      jumpVy: 0,
      blinkCd: 2.5,
      ally: 0,
      allyMax: 0,
      allyCd: 0,
      puppeteerUsed: false,
      puppeteerRise: 0,
      lastMoveIdx: -1,
      phase2Trig: false,
      phase3Trig: false,
    });
    u.aiVision = createEnemyVisionState(u.home[0], u.home[1]);
    u.aiMem = createPatternMemory();
    u.aiProfile = getArchetypeProfile(u.type, u.y);
    if (getBossAIProfile(u.type)) {
      if (u.bossAI) resetBossCombatState(u.bossAI, 1);
      else u.bossAI = createBossCombatState(u.type, 1);
    }
    u.phaseTransition = undefined;
    u.specialCooldowns = undefined;
    u.lastSpecialId = undefined;
    u.lastWasPerilous = false;
    u.takeshiExhaustedShown = false;
    u.takeshiPerilCd = 0;
    u.takeshiCombosSinceFeint = 0;
    u.takeshiLastHadFeint = false;
    u.takeshiFirecrackerPhase = undefined;
    u.takeshiSmokePhase = undefined;
    u.takeshiSmokeBlindT = 0;
    u.takeshiConsecTools = 0;
    u.takeshiConsecToolTimer = 0;
    u.takeshiDoubleThrustMikiri = false;
    u.takeshiPendingFakeSheath = 0;
    u.goroBlockOneHand = false;
    u.goroExhaustedShown = false;
    u.goroChargeYaw = undefined;
    u.goroPerilCd = 0;
    u.goroKanaboEmbedT = 0;
    u.goroSmokePhase = undefined;
    u.goroSmokeBlindT = 0;
    u.goroConsecTools = 0;
    u.goroConsecToolTimer = 0;
    u.goroLastHadFeint = false;
    u.goroPostComboSpecialCd = 0;
    u.kuroganeIronFortress = 0;
    u.kuroganeExhaustedTier = 0;
    u.kuroganeLastCounterId = undefined;
    u.kuroganeShieldCracks = 0;
    u.kuroganePerilCd = 0;
    u.kuroganeCloseHoldT = 0;
    u.kuroganeSmokePhase = undefined;
    u.kuroganeSmokeBlindT = 0;
    u.kuroganeConsecTools = 0;
    u.kuroganeConsecToolTimer = 0;
    u.kuroganeLastHadFeint = false;
    u.kuroganePostComboSpecialCd = 0;
    u.kuroganeWavePistolCd = 0;
    u.suigetsuPerilCd = 0;
    u.suigetsuSmokePhase = undefined;
    u.suigetsuSmokeBlindT = 0;
    u.suigetsuConsecTools = 0;
    u.suigetsuConsecToolTimer = 0;
    u.suigetsuLastHadFeint = false;
    u.suigetsuPostComboSpecialCd = 0;
    u.suigetsuPostBlinkCd = 0;
    u.suigetsuLightningReversed = false;
    u.kaienPerilCd = 0;
    u.kaienSmokePhase = undefined;
    u.kaienSmokeBlindT = 0;
    u.kaienConsecTools = 0;
    u.kaienConsecToolTimer = 0;
    u.kaienCombosSinceFeint = 0;
    u.kaienPostComboSpecialCd = 0;
    u.kaienTideTimer = 0;
    u.kaienTideActiveT = 0;
    u.kaienTideExhaustT = 0;
    u.kaienLastCounterId = undefined;
    u.shinobuPerilCd = 0;
    u.shinobuSmokePhase = undefined;
    u.shinobuSmokeBlindT = 0;
    u.shinobuConsecTools = 0;
    u.shinobuConsecToolTimer = 0;
    u.shinobuLastSlowTool = false;
    u.shinobuLastHadFeint = false;
    u.shinobuPostComboSpecialCd = 0;
    u.shinobuRhythmShiftsInCombo = 0;
    u.shinobuComboPoisonAccum = 0;
    u.shinobuJustVanishedT = 0;
    u.shinobuLastBlinked = false;
    u.shinobuLastCounterId = undefined;
    u.homuraPerilCd = 0;
    u.homuraSmokePhase = undefined;
    u.homuraSmokeBlindT = 0;
    u.homuraConsecTools = 0;
    u.homuraConsecToolTimer = 0;
    u.homuraLastHadFeint = false;
    u.homuraPostComboSpecialCd = 0;
    u.homuraBladeHeat = 0;
    u.homuraCoolTimer = 0;
    u.homuraLastCounterId = undefined;
    u.hayatePerilCd = 0;
    u.hayateSmokePhase = undefined;
    u.hayateSmokeBlindT = 0;
    u.hayateConsecTools = 0;
    u.hayateConsecToolTimer = 0;
    u.hayateLastHadFeint = false;
    u.hayatePostComboSpecialCd = 0;
    u.hayateLastCounterId = undefined;
    u.hayateThunderExchangePending = false;
    u.hayatePhase3BoltReversed = false;
    u.oboroPerilCd = 0;
    u.oboroSmokePhase = undefined;
    u.oboroSmokeBlindT = 0;
    u.oboroConsecTools = 0;
    u.oboroConsecToolTimer = 0;
    u.oboroLastHadFeint = false;
    u.oboroPostComboSpecialCd = 0;
    u.oboroLastCounterId = undefined;
    u.oboroJustReappearedT = 0;
    u.oboroTorchesLit = 0;
    u.oboroVanishDisabled = false;
    u.kagePerilCd = 0;
    u.kageSmokePhase = undefined;
    u.kageSmokeBlindT = 0;
    u.kageFirecrackerPhase = undefined;
    u.kageConsecTools = 0;
    u.kageConsecToolTimer = 0;
    u.kageLastHadFeint = false;
    u.kagePostComboSpecialCd = 0;
    u.kageLastCounterId = undefined;
    u.kageEdgeComboCount = 0;
    u.kageBarrierActive = false;
    u.kageEclipseLightningPending = false;
    u.kageMemoryUsedPhase = undefined;
    if (u.type === OBORO_ID) resetOboroTorches();
    if (u.type === KAGE_ID) setKageBarrierVisual(false);
    if (u.kuroganeCrackMeshes) u.kuroganeCrackMeshes.forEach((cm) => (cm.visible = false));
    if (u.pistolMesh) u.pistolMesh.visible = false;
    resetStatusState(u.statuses);
    g.position.set(u.home[0], u.homeY, u.home[1]);
    g.rotation.y = 0;
    u.b.rotation.x = 0;
    u.sw.visible = u.type !== 'beast_wolf';
    if (u.sw2) u.sw2.visible = true;
    if (u.shieldMesh) u.shieldMesh.visible = true;
    if (u.aimLine) u.aimLine.visible = false;
    if (u.coreMesh) {
      const mat = u.coreMesh.material as T.MeshStandardMaterial;
      mat.emissive.setHex(0xaa2a00);
      mat.emissiveIntensity = 0.9;
    }
    setPhase(g);
  }

  const foes: FoeMesh[] = [
    foe('sam', 0, 122, 0, 102),
    foe('dual', -76, 80, -76, 56),
    foe('spear', 88, 68, 104, 68),
    foe('sam', -12, -222, 12, -222),
    foe('boss', 0, -270, undefined, undefined, 3.6),
    foe('sam', -48, -28, -48, -48),
    foe('sam', 88, 48, 104, 48),
    foe('spear', 84, -18),
    foe('oni', -28, 28),
    foe('sam', 0, 68, 0, 42),
    foe('spear', -42, -142, undefined, undefined, -3.0),
    foe('cap', -66, -24),
    foe('mnk', 64, -12),
    // Existing 5 Legacy Regional Mini-Bosses repositioned along Kagetsuro roads/terraces
    foe('mb_gate', 12, 134),
    foe('mb_bamboo', -92, 68),
    foe('mb_east', 34, 48),
    foe('mb_temple', 110, -48, undefined, undefined, 3.0),
    foe('mb_north', 104, -142, undefined, undefined, 7.0),
    // Existing 6 Rare Strong Enemies
    foe('rare_village', -28, 114),
    foe('rare_ruins', -88, -64),
    foe('rare_bamboo_shrine', -104, 34),
    foe('rare_mist_peak', 134, -166, undefined, undefined, 7.0),
    foe('rare_crypt', -88, -162, undefined, undefined, -6.0),
    foe('rare_oni_hollow', -44, 24),
    // Underwater Enemies & Offshore Island Guardian
    foe('uw_kelpie', -84, 72, -82, 60, -2.8),
    foe('uw_kelpie', 128, -32, 134, -36, -0.5),
    foe('uw_spirit', -182, 92, -176, 76, -3.2),
    foe('rare_grotto', -186, 42, undefined, undefined, 0.8),
    // 8 Unconventional Combat Archetypes across the 10 Kagetsuro Regions
    foe('armored_knight', 132, 58, undefined, undefined, 3.2),
    foe('armored_knight', -56, -226, undefined, undefined, 1.6),
    foe('archer_sniper', 78, 62),
    foe('archer_sniper', -38, -56),
    foe('archer_sniper', 122, -124, undefined, undefined, 7.0),
    foe('beast_wolf', -16, 74, -26, 60),
    foe('beast_wolf', -74, 96, -86, 86),
    foe('venom_viper', -68, 42, -56, 36),
    foe('venom_viper', 24, 34, 36, 26),
    foe('terror_wraith', -36, -152, undefined, undefined, -3.0),
    foe('terror_wraith', -68, -124, undefined, undefined, -3.8),
    foe('storm_caller', 98, -28, undefined, undefined, 3.0),
    foe('storm_caller', 126, -152, undefined, undefined, 7.0),
    foe('colossus_golem', 142, 42, undefined, undefined, 3.2),
    foe('iron_dancer', -142, 64),
    // 20 Named Regional Mini-Bosses + 10 Post-Boss World Progression Mini-Bosses
    ...ALL_MINI_BOSSES.map((mb) => foe(mb.id, mb.x, mb.z, undefined, undefined, mb.homeY)),
    // 8 New Regional Main Bosses (oni & boss are already spawned above)
    ...MAIN_BOSSES.filter((mb) => !mb.existingEnemy).map((mb) => foe(mb.id, mb.x, mb.z, undefined, undefined, mb.homeY)),
  ];

  // Subtle combat rings for the 10 Post-Boss Mini-Bosses (stay hidden until their trigger Main Boss falls)
  const postBossArenaMeshes = new Map<string, T.Group>();
  for (const pb of POST_BOSS_MINI_BOSSES) {
    const ag = new T.Group();
    ag.position.set(pb.x, pb.homeY, pb.z);
    const hw = Math.min(10.5, Math.max(7.2, (pb.arena[1] - pb.arena[0]) * 0.42));
    const hd = Math.min(10.5, Math.max(7.2, (pb.arena[3] - pb.arena[2]) * 0.42));
    const rad = Math.min(hw, hd) * 0.75;
    const ring = new T.Mesh(
      new T.RingGeometry(rad * 0.92, rad, 32),
      new T.MeshBasicMaterial({
        color: pb.arenaAccent,
        transparent: true,
        opacity: 0.34,
        side: T.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    ag.add(ring);
    for (const [cx, cz] of [
      [-hw * 0.78, -hd * 0.78],
      [hw * 0.78, -hd * 0.78],
      [-hw * 0.78, hd * 0.78],
      [hw * 0.78, hd * 0.78],
    ]) {
      cyl(ag, 0.2, 0.28, 1.5, pb.arenaCol, cx, 0.75, cz, 6);
      box(ag, 0.3, 0.3, 0.3, pb.arenaAccent, cx, 1.65, cz, pb.arenaAccent);
    }
    ag.visible = false;
    S.add(ag);
    postBossArenaMeshes.set(pb.id, ag);
  }

  const syncWorldPostBossSpawns = (newlyUnlockedIds?: Set<string>) => {
    for (const f of foes) {
      if (!isPostBossMiniBoss(f.u.type)) continue;
      const canSpawn = canPostBossEncounterSpawn(sv, f.u.type);
      if (canSpawn) {
        if (!f.visible || f.u.dead) {
          reset(f);
          f.visible = true;
          f.u.dead = false;
          if (newlyUnlockedIds?.has(f.u.type)) {
            burst(
              f.position.clone().setY(f.position.y + 1.2),
              360,
              0.08,
              POST_BOSS_MAP[f.u.type]?.arenaAccent || 0xffaa38
            );
          }
        }
      } else {
        f.visible = false;
        f.u.dead = true;
        f.u.st = 'patrol';
        f.u.alert = 0;
        if (f.u.aimLine) f.u.aimLine.visible = false;
        f.u.sign.visible = false;
        if (target === f) lock(null);
      }
      const ag = postBossArenaMeshes.get(f.u.type);
      if (ag) ag.visible = canSpawn;
    }
  };

  // Control & runtime state
  let yaw = 0;
  let pitch = 0.28;
  let dist = 5.5;
  let cd = 5.5;
  let q = 0;
  let mid: number | null = null;
  let lid: number | null = null;
  let sx = 0;
  let sy = 0;
  let lx = 0;
  let ly = 0;
  let jx = 0;
  let jy = 0;
  let swipe = 0;
  let target: FoeMesh | null = null;
  let sprint = false;
  let jumpQ = 0;
  let dodgeQ = 0;
  let guardQ = 0;
  let artQ = 0;
  let strikeQ: { i: number; t: number } | null = null;
  let roll = -1;
  let rx = 0;
  let rz = 0;
  let cool = 0;
  let vy = 0;
  let h = 0;
  let land = 0;
  let stam = 100;
  let rest = 0;
  let base = 0;
  let move: { a: T.Vector3; b: T.Vector3; t: number; d: number; arc: number } | null = null;
  let heal = 0;
  let gourds = 3;
  let act: { i?: number; door?: number; chestId?: string; lockGate?: string; shortcut?: string } | null = null;
  let gp: { x: number; y: number; z: number } | null = null;
  let wiping = false;
  let sneak = false;
  let jumpHeld = false;
  let diveHeld = false;
  let swim = false;
  let dive = false;
  let oxy = 100;
  let fallPeakY = 0;
  let heavyLand = false;
  let wallJumpCd = 0;
  let nearWall: { nx: number; nz: number; topY: number; dist: number } | null = null;
  let nearHugWall: WallHugTarget | null = null;
  let wallHug: WallHugTarget | null = null;
  let wallHugPull = 0;
  let wallHugPeek = 0;
  let wallHugCd = 0;
  let wallCamShift = 0;
  let ledge: ReturnType<typeof findLedge> = null;
  let ledgeCd = 0;
  let climb: { def: ClimbZone; y: number } | null = null;
  let climbCd = 0;
  let climbPh = 0;
  let uwHazardCd = 0;
  let wasCamUnderwater = false;
  let prey: FoeMesh | null = null;
  let spirit = clamp(sv.emblems ?? maxSp(), 0, maxSp());
  const collectedEmblemNodes = new Set<string>();
  let cur = 0;
  let tool: {
    i: number;
    t: number;
    aim: FoeMesh | null;
    done: boolean;
    air?: boolean;
    formId?: ProstheticFormId;
    fast?: boolean;
    airSlam?: boolean;
    stage?: number;
    followUp?: boolean;
  } | null = null;
  let jumpStompDone = false;
  let antiAirVictim: FoeMesh | null = null;
  let lastAirGuardMsg = 0;
  let paused = false;
  let near_: import('./narrative').NpcDef | null = null;
  let trackId: string | null = null;
  let vx = 0;
  let vz = 0;

  const keys: Record<string, number> = {};
  const stick = $('stick');
  const cvs = R.domElement;

  const mark = new T.Mesh(
    new T.TorusGeometry(0.14, 0.03, 6, 20),
    new T.MeshBasicMaterial({ color: 0xffb050, depthTest: false, fog: false })
  );
  mark.renderOrder = 9;
  mark.visible = false;
  S.add(mark);

  const lock = (t: FoeMesh | null) => {
    target = t;
    mark.visible = !!t;
    $('lock').classList.toggle('on', !!t);
  };

  const near = (skip?: FoeMesh | null, dir?: number): FoeMesh | null => {
    let best: FoeMesh | null = null;
    let bs = 1e9;
    for (const f of foes) {
      const dx = f.position.x - P.position.x;
      const dz = f.position.z - P.position.z;
      const d = Math.hypot(dx, dz);
      if (f === skip || f.u.dead || (f.u.ally && f.u.ally > 0) || d > 22) continue;
      let a = Math.atan2(-dx, -dz) - yaw;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      if (dir && a * dir > 0) continue;
      const sc = d + Math.abs(a) * 8;
      if (sc < bs) {
        bs = sc;
        best = f;
      }
    }
    return best;
  };

  const face2 = (e: T.Object3D) => {
    P.rotation.y = Math.atan2(e.position.x - P.position.x, e.position.z - P.position.z);
  };

  const hasRelic = (id: string) => (sv.uni || []).includes(id);
  const bossTac = (type: string) => MINI_BOSS_MAP[type]?.tactics || MAIN_BOSS_MAP[type]?.tactics;
  const hasShieldFor = (u: FoeMesh['u']) => {
    if (u.type === 'armored_knight') return true;
    if (MINI_BOSS_MAP[u.type]?.tactics.hasShield) return true;
    const mbMain = MAIN_BOSS_MAP[u.type]?.tactics;
    return !!(mbMain?.hasShield && (!mbMain.shieldOnlyPhase1 || u.phase === 1));
  };

  const addPo = (o: typeof me | FoeMesh['u'], n: number) => {
    if (o === me) {
      n /= 1 + 0.25 * sv.neck + 0.08 * sv.pos + (hasRelic('oni') ? 0.18 : 0) + (sv.totemBless ? 0.1 : 0);
      if (me.statuses.terror.buildup >= 50) n *= 1.25;
      if (me.statuses.lightning.active > 0) n *= 1.2;
    } else {
      if (hasRelic('mb_east')) n *= 1.12;
      if (hasRelic('rare_oni_hollow')) n *= 1.12;
      const fu = o as FoeMesh['u'];
      if (fu.type === SUIGETSU_ID && fu.phase >= 3 && fu.suigetsuLightningReversed) {
        n *= SUIGETSU_LIGHTNING_REVERSAL_PO_MUL;
      } else if (fu.type === HAYATE_ID && fu.phase >= 3 && fu.hayatePhase3BoltReversed) {
        n *= HAYATE_P3_BOLT_REV_PO_MUL;
      }
    }
    o.po = Math.min(100, o.po + n);
    o.calm = 0;
  };

  let pStatSig = '';
  let eStatSig = '';
  let lastImmuneMsg = 0;

  function renderStatusBar(el: HTMLElement, st: StatusState, isPlayer: boolean) {
    const htmlParts: string[] = [];
    for (const k of STATUS_ORDER) {
      const s = st[k];
      const meta = STATUS_META[k];
      const active = s.active > 0;
      const building = !active && s.buildup > 1;
      const hasBuff = isPlayer && !active && !building && s.resistBuff > 0;
      if (!active && !building && !hasBuff) continue;
      const pct = active ? clamp((s.active / Math.max(0.1, s.dur)) * 100, 0, 100) : hasBuff ? clamp((s.resistBuff / 25) * 100, 0, 100) : clamp(s.buildup, 0, 100);
      const label = active
        ? `${k === 'burn' && s.azure ? 'لهب مقدس' : meta.name} ${s.active.toFixed(1)}ث`
        : hasBuff
          ? `مقاومة ${meta.name} ${Math.ceil(s.resistBuff)}ث`
          : `${meta.name} ${Math.round(s.buildup)}%`;
      const canCure = isPlayer && (active || s.buildup >= 15) && qty(meta.cureItem) > 0;
      const col = k === 'burn' && s.azure ? '#62e8ff' : meta.color;
      htmlParts.push(
        `<div class="st-chip${active ? ' afflicted' : ''}${hasBuff ? ' buff' : ''}${canCure ? ' curable' : ''}" style="color:${col};background:${meta.bg}"${
          isPlayer ? ` data-cure="${escapeHtml(meta.cureItem)}"` : ''
        }><b>${escapeHtml(meta.kanji)}</b><small>${escapeHtml(label)}</small>${
          canCure ? `<button type="button" data-cure="${escapeHtml(meta.cureItem)}">علاج ${qty(meta.cureItem)}</button>` : ''
        }<em><i style="width:${pct.toFixed(0)}%;background:${col}"></i></em></div>`
      );
    }
    const html = htmlParts.join('');
    if (isPlayer) {
      if (html !== pStatSig) {
        pStatSig = html;
        el.innerHTML = html;
        el.hidden = !html;
      }
    } else if (html !== eStatSig) {
      eStatSig = html;
      el.innerHTML = html;
      el.hidden = !html;
    }
  }

  function inflictPlayerStatus(kind: StatusKind, amount: number, opts?: { azure?: boolean; bypassWet?: boolean }) {
    if (me.dead || me.inv > 0) return;
    if (kind === 'terror' && me.umbrella?.formId === 'umbrella_lilac') return;
    if (kind === 'burn' && swim && !opts?.bypassWet) {
      return;
    }
    const wetMul = kind === 'lightning' && (swim || dive) ? 1.35 : 1;
    const relicRes =
      (kind === 'terror' ? (hasRelic('terror_wraith') ? 0.7 : 1) * (hasRelic('mb_temple') ? 0.8 : 1) * (hasRelic('mboss_kokuen') ? 0.75 : 1) : 1) *
      (kind === 'lightning' ? (hasRelic('storm_caller') ? 0.75 : 1) * (hasRelic('mb_temple') ? 0.8 : 1) : 1) *
      (kind === 'poison' ? (hasRelic('mboss_namikage') ? 0.8 : 1) * (hasRelic('mboss_takehara') ? 0.7 : 1) : 1) *
      (kind === 'burn' ? (hasRelic('mboss_kagaribi') ? 0.75 : 1) : 1);
    const res = applyStatusBuildup(me.statuses, kind, amount * wetMul * relicRes, 1, { azure: opts?.azure });
    if (res.triggered) {
      const meta = STATUS_META[kind];
      burst(P.position.clone().setY(P.position.y + 1.2), kind === 'lightning' ? 2100 : kind === 'terror' ? 95 : 220, 0.1, meta.hex);
      if (kind === 'terror') {
        say('怖 ابتلعك الرعب المميت!', 2.6);
        spawnSlashWave(P.position, 3.8, 0xc874ff, 1.0);
        sound(55, 0.8);
        me.hp = 0;
        die('ابتلعك الرعب القاتل (استخدم مُسكّن الرعب قبل امتلاء الشريط)');
        return;
      }
      if (kind === 'lightning') {
        me.stun = Math.max(me.stun, 0.8);
        me.a = null;
        spawnLightningBolt(P.position.clone().setY(P.position.y + 3.2), P.position.clone().setY(P.position.y + 0.9), 0x5ce8ff);
        say(`⚡ أُصبت بالصعق! (${meta.playerNote})`, 2.0);
      } else if (kind === 'burn') {
        say(`炎 أُصبت بالاحتراق! (${meta.playerNote})`, 2.0);
      } else if (kind === 'poison') {
        say(`毒 أُصبت بالتسمم! (${meta.playerNote})`, 2.0);
      }
    }
  }

  function inflictFoeStatus(f: FoeMesh, kind: StatusKind, amount: number, opts?: { azure?: boolean; forceShock?: boolean }) {
    const u = f.u;
    if (u.dead) return;
    // Protocol §17.7: Prevent burning Goro during his Phase 2 transition cutscene
    if (u.type === GORO_ID && kind === 'burn' && u.phaseTransition) return;
    const isAzure = !!opts?.azure;
    const resist = opts?.forceShock ? Math.max(1, getEnemyResist(u.type, kind, isAzure)) : getEnemyResist(u.type, kind, isAzure);
    if (resist <= 0) {
      const now = performance.now();
      if (now - lastImmuneMsg > 1200) {
        lastImmuneMsg = now;
        say(`${u.y.n}: مناعة ضد ${STATUS_META[kind].name}!`, 1.0);
      }
      return;
    }
    const res = applyStatusBuildup(u.statuses, kind, amount, resist, { azure: isAzure, isBoss: !!u.y.boss });
    if (kind === 'burn' && isAzure) {
      u.burnAzure = true;
      u.burn = Math.max(u.burn || 0, u.statuses.burn.active);
    }
    if (res.triggered) {
      const pt = f.position.clone().setY(f.position.y + 1.2 * f.scale.y);
      burst(pt, kind === 'lightning' ? 2000 : kind === 'terror' ? 130 : 280, 0.1, STATUS_META[kind].hex);
      if (kind === 'burn') {
        u.burn = Math.max(u.burn || 0, u.statuses.burn.active);
        u.burnAzure = isAzure;
        const isBeast = u.type === 'oni' || u.type === 'mb_north' || u.type === 'rare_oni_hollow';
        if (isBeast || isAzure) {
          u.hurt = Math.max(u.hurt, isBeast ? 1.2 : 0.75);
          u.a = null;
          u.queue = [];
        }
        say(`炎 ${isAzure ? 'احتراق مقدس' : 'احتراق'} أصاب ${u.y.n}!`, 1.2);
      } else if (kind === 'poison') {
        say(`毒 تسمّم ${u.y.n}! ضعف هجومه -18٪`, 1.2);
      } else if (kind === 'terror') {
        spawnSlashWave(f.position, 3.0, 0xcc78ff, 1.0);
        sound(85, 0.5);
        if (!u.y.boss && u.hp <= u.y.hp * 0.45) {
          u.hp = 1;
          broke(u);
          say(`怖 صدمة الرعب سحقت روح ${u.y.n}!`, 1.6);
        } else {
          applyFoeHpDamage(f, u.y.hp * (u.y.boss ? 0.18 : 0.35), {
            applyVuln: false,
            allowBroken: true,
            afterHpChange: () => {
              addPo(u, (u.y.boss ? 42 : 65) * u.y.pm);
              u.hurt = Math.max(u.hurt, 1.1);
            },
          });
          say(`怖 الرعب زلزل روح ${u.y.n}!`, 1.4);
        }
      } else if (kind === 'lightning') {
        u.shock = Math.max(u.shock, u.y.boss ? 2.2 : 3.2);
        u.hurt = Math.max(u.hurt, 1.4);
        u.staggerKind = 'shock';
        u.a = null;
        u.queue = [];
        spawnLightningBolt(pt.clone().add(V(0, 2.2, 0)), pt, 0x5ce8ff);
        say(`⚡ ${u.y.n} مصعوق بالكامل! ضرر +25٪`, 1.3);
      }
    }
  }

  function updateStatuses(dt: number) {
    // Tick player status effects
    const pPos = P.position;
    if (swim && me.statuses.burn.active > 0) {
      me.statuses.burn.active = 0;
      me.statuses.burn.buildup = 0;
      say('أطفأ الماء الاحتراق عنك!', 1.2);
      burst(pPos.clone().setY(pPos.y + 1.1), 400, 0.04, 0x9ce8ff);
    } else if (
      !arenaSession &&
      (me.statuses.burn.active > 0 || me.statuses.burn.buildup > 0) &&
      Math.hypot(pPos.x - HOMURA_QUENCH_POS[0], pPos.z - HOMURA_QUENCH_POS[2]) < HOMURA_QUENCH_RAD &&
      Math.abs(pPos.y - qBaseY) < 1.6
    ) {
      me.statuses.burn.active = 0;
      me.statuses.burn.buildup = 0;
      say('💧 أطفأ حوض تبريد الحداد الاحتراق عنك!', 1.2);
      burst(pPos.clone().setY(pPos.y + 1.0), 540, 0.06, 0x72dcff);
      sound(460, 0.12);
    }
    for (const k of STATUS_ORDER) {
      const s = me.statuses[k];
      if (s.resistBuff > 0) s.resistBuff = Math.max(0, s.resistBuff - dt);
      if (s.active > 0) {
        s.active = Math.max(0, s.active - dt);
        s.tick -= dt;
        if (!me.dead) {
          if (k === 'burn') {
            me.hp -= 5.2 * dt;
            if (s.tick <= 0) {
              s.tick = 0.28;
              emitParticles(pPos.clone().setY(pPos.y + 1.1), s.azure ? 0x62e8ff : 0xff6a18, 3.2);
            }
          } else if (k === 'poison') {
            me.hp -= 2.8 * dt;
            if (s.tick <= 0) {
              s.tick = 0.45;
              emitParticles(pPos.clone().setY(pPos.y + 1.0), 0x6ee040, 2.5);
            }
          } else if (k === 'lightning') {
            me.hp -= 1.2 * dt;
            if (s.tick <= 0) {
              s.tick = 0.35;
              const bp = pPos.clone().setY(pPos.y + 1.2);
              spawnLightningBolt(bp, bp.clone().add(V((Math.random() - 0.5) * 0.8, 0.6, (Math.random() - 0.5) * 0.8)), 0x5ce8ff);
            }
          }
          if (me.hp <= 0) {
            die(k === 'burn' ? 'استُنزفت صحتك بفعل الاحتراق' : k === 'poison' ? 'استُنزفت صحتك بفعل التسمم' : 'قضى عليك الصعق الكهربائي');
            break;
          }
        }
      } else if (s.buildup > 0) {
        const decay = STATUS_META[k].decayRate * (k === 'burn' && swim ? 3 : 1);
        s.buildup = Math.max(0, s.buildup - decay * dt);
      }
    }

    // Screen edge tint overlay driven by highest-priority active status (or terror buildup > 50%)
    const stfxEl = $('stfx');
    let edgeKind: StatusKind | '' = '';
    if (me.statuses.terror.buildup >= 50) edgeKind = 'terror';
    else if (me.statuses.lightning.active > 0) edgeKind = 'lightning';
    else if (me.statuses.burn.active > 0) edgeKind = 'burn';
    else if (me.statuses.poison.active > 0) edgeKind = 'poison';
    setHidden(stfxEl, !edgeKind);
    if (stfxEl && stfxEl.className !== edgeKind) stfxEl.className = edgeKind;

    renderStatusBar($('pstat'), me.statuses, true);

    // Tick enemy status effects
    for (const f of foes) {
      const u = f.u;
      if (u.dead) continue;
      for (const k of STATUS_ORDER) {
        const s = u.statuses[k];
        if (s.active > 0) {
          s.active = Math.max(0, s.active - dt);
          s.tick -= dt;
          if (k === 'burn') {
            const isAzure = !!s.azure;
            const bRate = isAzure ? 1.55 : 1;
            const isBeast = u.type === 'oni' || u.type === 'mb_north' || u.type === 'rare_oni_hollow';
            dmg(f, (u.y.boss ? 2.6 : isBeast ? 7.2 : 4.8) * bRate * dt, (isAzure ? 6 : 1.5) * dt, false);
            u.burn = s.active;
            if (s.tick <= 0) {
              s.tick = 0.25;
              emitParticles(f.position.clone().setY(f.position.y + 1.15 * f.scale.y), isAzure ? 0x62e8ff : 0xff6a18, 3.2);
            }
          } else if (k === 'poison') {
            const pDmg = (u.y.boss ? 2.2 : 3.4) + u.y.hp * 0.012;
            dmg(f, pDmg * dt, 1.8 * dt, false);
            if (s.tick <= 0) {
              s.tick = 0.45;
              emitParticles(f.position.clone().setY(f.position.y + 1.15 * f.scale.y), 0x6ee040, 2.5);
            }
          } else if (k === 'lightning') {
            dmg(f, (u.y.boss ? 1.8 : 2.8) * dt, 2.5 * dt, false);
            if (s.tick <= 0) {
              s.tick = 0.35;
              const bp = f.position.clone().setY(f.position.y + 1.2 * f.scale.y);
              spawnLightningBolt(bp, bp.clone().add(V((Math.random() - 0.5) * 0.9, 0.65, (Math.random() - 0.5) * 0.9)), 0x5ce8ff);
            }
          }
        } else if (s.buildup > 0) {
          s.buildup = Math.max(0, s.buildup - STATUS_META[k].decayRate * 0.55 * dt);
        }
      }
    }
  }

  const guardDown = () => {
    if (paused || externalPause || titleMode || me.dead) return;
    if (h > 0.12 && !has('mid_air_deflect')) {
      const nowMs = performance.now();
      if (nowMs - lastAirGuardMsg > 1200) {
        lastAirGuardMsg = nowMs;
        say('تحتاج مهارة «الصدّ الجوي» للصدّ أثناء القفز', 0.95);
      }
      return;
    }
    const canAirCancel = !!(h > 0.12 && has('mid_air_deflect') && me.a && !me.a.k.kill && me.a.t >= me.a.k.w + me.a.k.a * 0.4);
    if (me.stun > 0 || move || heal > 0 || roll >= 0 || (me.a && !me.a.k.kill && !canAirCancel)) {
      if (me.stun <= 0.18 && !move && heal <= 0.18 && (roll < 0 || roll >= 0.78)) {
        guardQ = 0.15;
      }
      return;
    }
    if (canAirCancel) {
      me.a = null;
      me.artSeq = null;
    }
    guardQ = 0;
    const n = performance.now() / 1000;
    const baseWin = (has('par1') ? 0.28 : 0.21) + (hasRelic('iron_dancer') ? 0.03 : 0);
    // Only consecutive successful deflects (which reset me.last = -9 in hitPlayer) retain full window;
    // rapid empty taps within 0.48s receive the shrunk anti-spam window.
    me.win = n - me.last < 0.48 ? 0.07 : baseWin;
    me.last = n;
    me.since = 0;
    if (me.umbrella && me.umbrella.spinCd <= 0) {
      const fId = me.umbrella.formId;
      me.umbrella.spinCd = 0.36;
      me.since = 0;
      me.win = fId === 'umbrella_magnet' ? 0.38 : fId === 'umbrella_lilac' ? 0.35 : 0.28;
      me.last = performance.now() / 1000;
      spawnSlashWave(P.position.clone().addScaledVector(fwd(), 0.7), 1.65, fId === 'umbrella_lilac' ? 0xc068ff : fId === 'umbrella_magnet' ? 0x5aa8ff : 0x9ec0e0, 1.05, Math.PI / 2);
      sound(860, 0.08);
      return;
    }
    me.block = true;
    $('block').classList.add('on');
  };
  const guardUp = () => {
    guardQ = 0;
    me.block = false;
    $('block').classList.remove('on');
  };

  const registerDeflectChain = (pt: T.Vector3, freqBase = 1860): number => {
    const nowSec = performance.now() / 1000;
    me.deflectSuccessAt = nowSec;
    me.deflectChain = me.deflectChainT > 0 ? me.deflectChain + 1 : 1;
    me.deflectChainT = has('chain_deflect') ? 4.4 : 3.2;
    const ch = me.deflectChain;
    const col = ch >= 4 ? 0xffe484 : ch >= 2 ? 0xffcb5c : 0xffd27a;
    burst(pt, Math.min(2800, freqBase + (ch - 1) * 140), Math.min(0.16, 0.095 + ch * 0.012), col);
    spawnSlashWave(P.position, Math.min(3.2, 1.5 + ch * 0.28), col, 1.08);
    if (ch >= 3) {
      me.po = Math.max(0, me.po - 10);
    }
    if (ch > 0 && ch % 4 === 0) {
      gainEmblems(1);
      say(`صدّ متتابع ×${ch}! (+1 روح وتهدئة توازن)`, 1.1);
    }
    return ch;
  };

  const setSneak = (v: boolean) => {
    sneak = v;
    $('sneak').classList.toggle('on', v);
  };
  const detachWallHug = (cd = 0.24) => {
    wallHug = null;
    wallHugPull = 0;
    wallHugPeek = 0;
    wallHugCd = cd;
  };

  const apply = () => {
    me.max =
      100 +
      10 * sv.vit +
      30 * sv.neck +
      (sv.buy.bead ? 20 : 0) +
      (sv.bellPurify ? 20 : 0) +
      (hasRelic('rare_village') ? 10 : 0);
    me.gmax = 3 + sv.gl;
    ITEMS.forEach((o) => (o.m.visible = !sv.got.includes(o.i)));
    STORY_PICKUPS.forEach((sp) => {
      sp.g.visible = !sv.storyItems.includes(sp.item.id);
    });
    CHEST_PICKUPS.forEach((ch) => {
      const opened = sv.chests.includes(ch.def.id);
      ch.lid.rotation.x = opened ? -1.15 : 0;
      ch.orb.visible = !opened;
    });
    QUEST_SPOT_MARKERS.forEach((qm) => {
      const visited = sv.visitedSpots.includes(qm.def.id);
      qm.orb.visible = !visited;
      qm.ring.visible = !visited;
    });
    $('sec').textContent = `الأسرار ${sv.got.length}/${ITEMS.length} · الصناديق ${sv.chests.length}/${CHESTS.length} · مواقع ${sv.visitedSpots.length}/${QUEST_SPOT_MARKERS.length} · المناطق ${sv.regionDone.length}/${REGION_GOALS.length}`;
    $('heal').textContent = 'قرعة ' + gourds;
  };

  const refill = () => {
    sv.res = 1;
    apply();
    me.hp = me.max;
    me.po = 0;
    stam = 100;
    gourds = me.gmax;
    apply();
    const needSp = Math.max(0, maxSp() - spirit);
    const drawBank = Math.min(needSp, sv.emblemBank || 0);
    sv.emblemBank = Math.max(0, (sv.emblemBank || 0) - drawBank);
    spirit = Math.min(maxSp(), spirit + drawBank);
    if (spirit < Math.min(maxSp(), EMBLEM_REST_FLOOR) && (sv.emblemBank || 0) <= 0) {
      spirit = Math.min(maxSp(), EMBLEM_REST_FLOOR);
    }
    sv.emblems = spirit;
    collectedEmblemNodes.clear();
    EMBLEM_PICKUPS.forEach((ep) => {
      ep.g.visible = true;
    });
    foes.forEach((f) => {
      reset(f);
      const bossDown =
        f.u.y.boss &&
        (((sv as unknown as Record<string, boolean>)[f.u.type] ||
          (f.u.y.mainBoss && isMainBossDefeated(sv, f.u.type))) &&
          !sv.revive.includes(f.u.type));
      const eliteDown = (f.u.y.elite || f.u.y.rare) && sv.claimed.includes(f.u.type);
      const postBossLocked = isPostBossMiniBoss(f.u.type) && !canPostBossEncounterSpawn(sv, f.u.type);
      f.visible = !(bossDown || eliteDown || postBossLocked);
      f.u.dead = !f.visible;
      if (isPostBossMiniBoss(f.u.type)) {
        const ag = postBossArenaMeshes.get(f.u.type);
        if (ag) ag.visible = f.visible;
      }
    });
    simTimers.clearAll();
    clearSpecialHazards();
    clearArtWaves();
    lock(null);
    persist();
  };

  const look = new T.Vector3(5, 1.6, 148);

  const respawn = () => {
    const s = SHR[sv.s] || SHR[0];
    P.position.set(s.x, s.y, s.z + 1.6);
    base = s.y;
    h = vy = 0;
    fallPeakY = s.y;
    heavyLand = false;
    swim = dive = false;
    oxy = 100;
    ledge = null;
    climb = null;
    nearWall = null;
    nearHugWall = null;
    detachWallHug(0);
    wallJumpCd = ledgeCd = climbCd = uwHazardCd = 0;
    move = null;
    heal = 0;
    rope.visible = false;
    look.set(s.x, s.y + 1.6, s.z + 1.6);
    cd = dist;
    updateRegionStreaming(s.x, s.z);
    w.applyAtmosphere(sv.boss, sv.choices.main_end === 'seal_light' || sv.choices.main_end === 'dragon_severance', false, regionAt(s.x, s.z).id);
    simTimers.clearAll();
    me.stun = 0;
    me.actAnim = null;
    me.sweepReady = null;
    resetSweepTracker(me);
    me.lightning = null;
    me.artSeq = null;
    me.artCharge = null;
    me.dragonFangState = null;
    me.mistStance = null;
    me.toolCombo = null;
    me.umbrella = null;
    me.raven = null;
    me.abductionReady = null;
    me.sabimaruCombo = null;
    me.spearPull = null;
    me.ninjutsuReady = null;
    me.bestowalBlade = 0;
    nBuffSig = '';
    $('nbuff').hidden = true;
    me.flameBlade = 0;
    me.flameAzure = false;
    me.counter = 0;
    me.deflectChain = 0;
    me.deflectChainT = 0;
    me.deflectSuccessAt = -9;
    me.blockTime = 0;
    guardQ = artQ = 0;
    strikeQ = null;
    resetStatusState(me.statuses);
    pStatSig = '';
    eStatSig = '';
    $('stfx').hidden = true;
    refill();
  };

  const travel = (x: number, y: number, z: number, d: number, arc: number) => {
    move = { a: P.position.clone(), b: V(x, y, z), t: 0, d, arc };
    ledge = null;
    climb = null;
    swim = dive = false;
    fallPeakY = y;
    heal = 0;
    me.a = null;
    me.artSeq = null;
    me.artCharge = null;
    me.dragonFangState = null;
    me.ninjutsuReady = null;
    if (me.umbrella || me.raven || me.sabimaruCombo || me.spearPull) {
      me.umbrella = null;
      me.raven = null;
      me.sabimaruCombo = null;
      me.spearPull = null;
      hud();
    }
    roll = -1;
    guardUp();
  };

  const closeAllPanels = () => {
    $('tree').hidden = true;
    $('prosth').hidden = true;
    $('loot').hidden = true;
    $('map').hidden = true;
    $('dlg').hidden = true;
    $('qlog').hidden = true;
    $('lore').hidden = true;
    $('dojo').hidden = true;
  };

  const clearTouchInput = () => {
    mid = lid = null;
    jx = jy = 0;
    swipe = 0;
    sprint = false;
    jumpHeld = false;
    diveHeld = false;
    guardQ = artQ = jumpQ = dodgeQ = 0;
    strikeQ = null;
    me.artCharge = null;
    const artElClr = $('art');
    artElClr?.classList.remove('charging', 'chain-ready');
    artElClr?.style.removeProperty('--charge');
    if (me.umbrella) {
      me.umbrella.held = false;
      me.umbrella.toggled = false;
      me.umbrella = null;
    }
    me.raven = null;
    me.sabimaruCombo = null;
    $('tool')?.classList.remove('umbrella-open', 'lilac', 'raven-ready', 'tool-chain');
    stick.style.display = 'none';
    const dot = stick.firstChild as HTMLElement | null;
    if (dot) dot.style.transform = '';
    $('run')?.classList.remove('on');
    document.querySelectorAll('#hud button.pressed').forEach((el) => el.classList.remove('pressed'));
    guardUp();
    for (const i in keys) keys[i] = 0;
  };

  const setPaused = (v: boolean) => {
    paused = v;
    if (v) clearTouchInput();
  };

  const activeQuestIds = () => Object.keys(QUESTS).filter((id) => (sv.q[id] || 0) === 1);

  const triggerRegionCheck = () => {
    const doneList = checkRegionCompletions(sv, gain);
    if (doneList.length) {
      apply();
      persist();
      sound(1450, 0.8);
      doneList.forEach((rg, idx) => {
        later(() => {
          say(`اكتمل استكشاف ${rg.name}! المكافأة: ${rg.rewardText}`, 4.5);
        }, idx * 2400);
      });
    }
  };

  const npcMgr = createNpcInstances(w, sv);
  const mapCtrl = createMapController({
    w,
    sv,
    $,
    foes,
    npcInstances: npcMgr.instances,
    P,
    persist,
    say,
    closeAllPanels,
    setPaused,
    respawn,
    onMilestoneChange: triggerRegionCheck,
    getAct: () => act,
    getMeDead: () => me.dead,
    getTrackId: () => {
      const actList = activeQuestIds();
      if (trackId && actList.includes(trackId)) return trackId;
      return actList[0] || null;
    },
    isArenaActive: () => Boolean(arenaSession),
  });

  const narUI = createNarrativeUI({
    sv,
    $,
    persist,
    say,
    sound,
    apply,
    gain,
    qty,
    BAG,
    STOCK,
    setPaused,
    closeAllPanels,
    setTrackId: (id) => {
      trackId = id;
    },
    relocateMiko: npcMgr.relocateMiko,
    syncAtmosphere: () => w.applyAtmosphere(sv.boss, isLightEnding(), false, regionAt(P.position.x, P.position.z).id),
    maxHpHeal: () => {
      me.hp = me.max;
    },
    addSpirit: (n) => {
      gainEmblems(n);
    },
    getSpiritInfo: () => ({ spirit, max: maxSp(), bank: sv.emblemBank || 0 }),
    onEnding: (ending) => {
      persist();
      externalPause = true;
      setPaused(true);
      options.onEnding?.(ending, summarizeSave(activeSlot, sv));
    },
  });

  function isLightEnding(): boolean {
    const end = sv.endingReached || sv.choices.main_end;
    return end === 'seal_light' || end === 'dragon_severance';
  }

  function triggerCutscene(sceneId: string) {
    if (titleMode || arenaSession) return;
    const seen = sv.seenCutscenes || [];
    if (seen.includes(sceneId)) return;
    sv.seenCutscenes = [...seen, sceneId];
    persist();
    if (options.onCutscene) {
      externalPause = true;
      setPaused(true);
      options.onCutscene(sceneId);
    }
  }

  function syncEmblemHud() {
    const cap = maxSp();
    const bank = sv.emblemBank || 0;
    const isTrain = arenaSession?.mode === 'training';
    const spEl = $('spHud');
    const fillEl = $('spFill') as HTMLElement | null;
    const cntEl = $('spCount');
    const bankEl = $('spBank');
    setPct(fillEl, cap > 0 ? (spirit / cap) * 100 : 0);
    setText(cntEl, isTrain ? '∞' : `${spirit}/${cap}`);
    setText(bankEl, isTrain ? 'تدريب' : `+${bank}`);
    setCls(spEl, 'low', !isTrain && spirit > 0 && spirit <= 4);
    setCls(spEl, 'empty', !isTrain && spirit <= 0);
  }

  function flashSpDeny(btnId: string) {
    sound(165, 0.14);
    for (const id of ['spHud', btnId]) {
      const el = $(id);
      if (!el) continue;
      el.classList.remove('sp-deny');
      void el.offsetWidth;
      el.classList.add('sp-deny');
      later(() => el.classList.remove('sp-deny'), 360);
    }
  }

  function gainEmblems(n: number) {
    if (n <= 0) return;
    const cap = maxSp();
    const room = Math.max(0, cap - spirit);
    const addNow = Math.min(room, n);
    spirit += addNow;
    const over = Math.max(0, n - addNow);
    if (over > 0) sv.emblemBank = Math.min(EMBLEM_BANK_CAP, (sv.emblemBank || 0) + over);
    sv.emblems = spirit;
    persist();
    hud();
  }

  function spendEmblems(n: number) {
    if (n <= 0) return;
    if (arenaSession?.mode === 'training') return; // infinite free emblems during training & lessons
    spirit = Math.max(0, spirit - n);
    sv.emblems = spirit;
    syncEmblemHud();
  }

  // ===== Isolated Training Dojo, Boss Rematch & Gauntlet of Strength Arena =====
  const ARENA_X = DOJO_ARENA.x;
  const ARENA_Z = DOJO_ARENA.z;
  const ARENA_R = DOJO_ARENA.r;
  const dojoGroup = new T.Group();
  dojoGroup.position.set(ARENA_X, 0, ARENA_Z);
  S.add(dojoGroup);
  // Circular dark-stone combat deck + warm boundary ring
  const dojoDeck = cyl(dojoGroup, 19.5, 20.5, 0.9, 0x1c222c, 0, -0.45, 0, 24);
  dojoDeck.castShadow = false;
  dojoDeck.receiveShadow = true;
  const arenaRing = new T.Mesh(
    new T.RingGeometry(ARENA_R - 0.18, ARENA_R + 0.18, 40),
    new T.MeshBasicMaterial({ color: 0xdca64e, side: T.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false })
  );
  arenaRing.rotation.x = -Math.PI / 2;
  arenaRing.position.y = 0.055;
  dojoGroup.add(arenaRing);
  const innerRing = new T.Mesh(
    new T.RingGeometry(3.8, 4.0, 32),
    new T.MeshBasicMaterial({ color: 0x8ea6c8, side: T.DoubleSide, transparent: true, opacity: 0.3, depthWrite: false })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.045;
  dojoGroup.add(innerRing);
  // 8 wooden corner pillars with glowing red paper lanterns
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const lx = Math.cos(a) * (ARENA_R + 1.2);
    const lz = Math.sin(a) * (ARENA_R + 1.2);
    cyl(dojoGroup, 0.24, 0.28, 3.8, 0x2b1d14, lx, 1.9, lz, 8);
    box(dojoGroup, 0.56, 0.18, 0.56, 0x1a1c22, lx, 3.9, lz);
    const lant = new T.Mesh(
      new T.SphereGeometry(0.28, 8, 6),
      new T.MeshStandardMaterial({ color: 0xff7040, emissive: 0xff3b10, emissiveIntensity: 1.8 })
    );
    lant.position.set(lx, 3.25, lz);
    dojoGroup.add(lant);
  }
  const dojoGlow = new T.PointLight(0xffb86c, 2.2, 34, 1.2);
  dojoGlow.position.set(0, 6.5, 0);
  dojoGroup.add(dojoGlow);
  // North torii gate backdrop
  cyl(dojoGroup, 0.35, 0.42, 6.4, 0x7c1c16, -4.2, 3.2, -ARENA_R - 1.5, 8);
  cyl(dojoGroup, 0.35, 0.42, 6.4, 0x7c1c16, 4.2, 3.2, -ARENA_R - 1.5, 8);
  box(dojoGroup, 11.4, 0.55, 0.7, 0x8e2018, 0, 6.2, -ARENA_R - 1.5);
  box(dojoGroup, 9.6, 0.36, 0.45, 0x1c181a, 0, 5.1, -ARENA_R - 1.5);

  type DojoPattern = 'free' | 'parry' | 'mikiri' | 'sweep' | 'lightning';
  interface StorySnapshot {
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
  interface ArenaSession {
    mode: 'training' | 'rematch' | 'gauntlet';
    drill?: TrainingDrillDef;
    bossId?: string;
    gauntlet?: GauntletDef;
    roundIdx: number;
    progress: number;
    timer: number;
    pattern: DojoPattern;
    snapshot: StorySnapshot;
    foe: FoeMesh | null;
    respawnT: number;
    transitionT: number;
    ended: boolean;
  }

  let arenaSession: ArenaSession | null = null;

  const cloneStatuses = (src: StatusState): StatusState => {
    const out = createStatusState();
    for (const k of STATUS_ORDER) out[k] = { ...src[k] };
    return out;
  };

  const captureSnapshot = (): StorySnapshot => ({
    x: P.position.x,
    y: P.position.y,
    z: P.position.z,
    rotY: P.rotation.y,
    yaw,
    pitch,
    hp: me.hp,
    po: me.po,
    spirit,
    emblemBank: sv.emblemBank || 0,
    buffA: me.buffA,
    buffD: me.buffD,
    inv: me.inv,
    statuses: cloneStatuses(me.statuses),
  });

  const removeArenaFoe = () => {
    if (!arenaSession?.foe) return;
    const af = arenaSession.foe;
    simTimers.clearOwner(af.u);
    const idx = foes.indexOf(af);
    if (idx >= 0) foes.splice(idx, 1);
    if (af.u.aimLine) S.remove(af.u.aimLine);
    if (target === af) lock(null);
    S.remove(af);
    arenaSession.foe = null;
  };

  const spawnArenaFoe = (type: string) => {
    if (!arenaSession) return;
    removeArenaFoe();
    clearSpecialHazards();
    clearArtWaves();
    const f = foe(type, ARENA_X, ARENA_Z - 5.2, undefined, undefined, 0);
    f.u.st = 'chase';
    f.u.alert = 1;
    f.u.cd = 0.7;
    f.rotation.y = 0;
    foes.push(f);
    arenaSession.foe = f;
    lock(f);
  };

  const grantRewardBundle = (r: RewardBundle) => {
    if (r.coin) sv.coin += r.coin;
    if (r.emblemBank) sv.emblemBank = Math.min(99, (sv.emblemBank || 0) + r.emblemBank);
    if (r.items) {
      for (const [id, n] of r.items) gain(id, n);
    }
    persist();
  };

  let lastDojoBarSig = '';
  const syncDojoBar = () => {
    const bar = $('dojoBar');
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
      const bDef = REMATCH_BOSSES.find((b) => b.id === arenaSession!.bossId);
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
        bt.classList.toggle('on', bt.dataset.pat === arenaSession!.pattern);
      });
    }
  };

  const clearMovementAndInput = () => {
    h = vy = vx = vz = 0;
    roll = -1;
    heal = 0;
    tool = null;
    move = null;
    swim = dive = false;
    ledge = climb = null;
    nearWall = null;
    nearHugWall = null;
    detachWallHug(0);
    wallJumpCd = ledgeCd = climbCd = uwHazardCd = 0;
    land = 0;
    heavyLand = false;
    oxy = 100;
    rope.visible = false;
    jumpQ = dodgeQ = guardQ = artQ = 0;
    strikeQ = null;
    jumpHeld = diveHeld = false;
    sprint = false;
    $('run').classList.remove('on');
    setSneak(false);
    guardUp();
    mid = lid = null;
    jx = jy = 0;
    stick.style.display = 'none';
    (stick.firstChild as HTMLElement).style.transform = '';
    for (const i in keys) keys[i] = 0;
    pivot.rotation.x = 0;
    pivot.rotation.y = 0;
    pivot.position.y = 1;
    wasCamUnderwater = false;
    $('uw').hidden = true;
    pStatSig = '';
    eStatSig = '';
    $('stfx').hidden = true;
  };

  const snapCameraToPlayer = () => {
    const p = P.position;
    const lookY = 1.6 + p.y;
    look.set(p.x, lookY, p.z);
    cd = dist;
    const cp = Math.cos(pitch);
    const camX = p.x + Math.sin(yaw) * cp * cd;
    const camZ = p.z + Math.cos(yaw) * cp * cd;
    const camMinY = groundYAt(camX, camZ, p.y + 2.2) + 0.35;
    C.position.set(camX, Math.max(camMinY, lookY + Math.sin(pitch) * cd), camZ);
    C.lookAt(look);
  };

  const resetPlayerForArena = () => {
    lock(null);
    clearMovementAndInput();
    P.position.set(ARENA_X, 0, ARENA_Z + 5.8);
    base = 0;
    fallPeakY = 0;
    me.dead = 0;
    me.hp = me.max;
    me.po = 0;
    me.stun = 0;
    me.a = null;
    me.artSeq = null;
    me.artCharge = null;
    me.dragonFangState = null;
    me.actAnim = null;
    me.mistStance = null;
    me.toolCombo = null;
    me.umbrella = null;
    me.raven = null;
    me.abductionReady = null;
    me.sabimaruCombo = null;
    me.spearPull = null;
    me.ninjutsuReady = null;
    me.bestowalBlade = 0;
    nBuffSig = '';
    $('nbuff').hidden = true;
    foes.forEach((f) => {
      if (f.u.ally && f.u.ally > 0) {
        f.u.ally = 0;
        f.u.allyMax = 0;
        f.u.puppeteerRise = 0;
        f.u.a = null;
        f.u.queue = [];
        f.u.dead = true;
        f.u.hp = 0;
        f.u.sw.visible = false;
        if (f.u.sw2) f.u.sw2.visible = false;
        f.u.sign.visible = false;
      }
    });
    simTimers.clearAll();
    me.flameBlade = 0;
    me.flameAzure = false;
    me.sweepReady = null;
    resetSweepTracker(me);
    me.lightning = null;
    me.counter = 0;
    me.deflectChain = 0;
    me.deflectChainT = 0;
    me.deflectSuccessAt = -9;
    me.blockTime = 0;
    me.inv = 0.8;
    resetStatusState(me.statuses);
    spirit = maxSp();
    sv.emblems = spirit;
    yaw = 0;
    pitch = 0.28;
    P.rotation.y = Math.PI;
    snapCameraToPlayer();
    w.applyAtmosphere(false, false, false);
  };

  const enterArena = (
    mode: ArenaSession['mode'],
    opts: { drill?: TrainingDrillDef; bossId?: string; gauntlet?: GauntletDef }
  ) => {
    closeAllPanels();
    $('death').hidden = true;
    setPaused(false);
    const snap = arenaSession ? arenaSession.snapshot : captureSnapshot();
    if (arenaSession) removeArenaFoe();
    arenaSession = {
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
    };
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
    if (!arenaSession) {
      if (openMenu) dojoUI.openDojo(true);
      return;
    }
    const snap = arenaSession.snapshot;
    removeArenaFoe();
    simTimers.clearAll();
    clearSpecialHazards();
    clearArtWaves();
    arenaSession = null;
    clearMovementAndInput();
    P.position.set(snap.x, snap.y, snap.z);
    P.rotation.y = snap.rotY;
    base = floorAt(snap.x, snap.z, snap.y);
    h = Math.max(0, snap.y - base);
    fallPeakY = snap.y;
    yaw = snap.yaw;
    pitch = snap.pitch;
    snapCameraToPlayer();
    me.hp = Math.max(1, Math.min(me.max, snap.hp));
    me.po = snap.po;
    me.buffA = snap.buffA;
    me.buffD = snap.buffD;
    me.inv = Math.max(snap.inv, 0.8);
    me.dead = 0;
    me.stun = 0;
    me.a = null;
    me.artSeq = null;
    me.artCharge = null;
    me.dragonFangState = null;
    me.actAnim = null;
    me.mistStance = null;
    me.toolCombo = null;
    me.umbrella = null;
    me.raven = null;
    me.abductionReady = null;
    me.sabimaruCombo = null;
    me.spearPull = null;
    me.ninjutsuReady = null;
    me.bestowalBlade = 0;
    nBuffSig = '';
    $('nbuff').hidden = true;
    me.flameBlade = 0;
    me.flameAzure = false;
    me.sweepReady = null;
    resetSweepTracker(me);
    me.lightning = null;
    me.counter = 0;
    me.deflectChain = 0;
    me.deflectChainT = 0;
    me.deflectSuccessAt = -9;
    me.blockTime = 0;
    for (const k of STATUS_ORDER) me.statuses[k] = { ...snap.statuses[k] };
    spirit = snap.spirit;
    sv.emblems = spirit;
    // Note: keep any newly awarded emblemBank gained from drills/gauntlets
    w.applyAtmosphere(sv.boss, isLightEnding(), false);
    syncWorldPostBossSpawns();
    $('death').hidden = true;
    $('loot').hidden = true;
    syncDojoBar();
    hud();
    if (openMenu) dojoUI.openDojo(true);
    else setPaused(false);
  };

  const retryArena = () => {
    if (!arenaSession) return;
    enterArena(arenaSession.mode, {
      drill: arenaSession.drill,
      bossId: arenaSession.bossId,
      gauntlet: arenaSession.gauntlet,
    });
  };

  const completeDrill = (drill: TrainingDrillDef, elapsed: number) => {
    if (!arenaSession || arenaSession.ended) return;
    arenaSession.ended = true;
    const tr = ensureTraining(sv);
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
    if (!arenaSession || arenaSession.mode !== 'training' || arenaSession.ended) return;
    const tr = ensureTraining(sv);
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
    if (!arenaSession) return;
    if (!arenaSession.ended) arenaSession.timer += dt;
    // Softly keep player inside the stone ring boundary and slide along edge
    const dx = P.position.x - ARENA_X;
    const dz = P.position.z - ARENA_Z;
    const distR = Math.hypot(dx, dz);
    if (distR > ARENA_R - 0.6) {
      const nx = dx / distR;
      const nz = dz / distR;
      P.position.x = ARENA_X + nx * (ARENA_R - 0.6);
      P.position.z = ARENA_Z + nz * (ARENA_R - 0.6);
      const vn = vx * nx + vz * nz;
      if (vn > 0) {
        vx -= vn * nx;
        vz -= vn * nz;
      }
    }
    // Keep training partner immortal & safe HP/emblems during training
    if (arenaSession.mode === 'training') {
      if (me.hp < me.max) me.hp = me.max;
      if (spirit < maxSp()) {
        spirit = maxSp();
        sv.emblems = spirit;
      }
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
    // Gauntlet next-boss transition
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

  const dojoUI = createDojoUI({
    sv,
    $,
    setPaused,
    closeAllPanels,
    startFreeSpar: () => enterArena('training', {}),
    startDrill: (drill) => enterArena('training', { drill }),
    startRematch: (bossId) => enterArena('rematch', { bossId }),
    startGauntlet: (gauntlet) => enterArena('gauntlet', { gauntlet }),
  });

  w.applyAtmosphere(sv.boss, isLightEnding(), false, regionAt(SHR[sv.s]?.x || 5, SHR[sv.s]?.z || 148).id);

  // Prosthetic Arm (11 tools: 5 original + 6 new)
  const DUR = [0.35, 0.45, 0.92, 1.3, 0.68, 0.35, 0.28, 0.56, 0.58, 0.32, 0.54];
  const HIT = [0.15, 0.2, 0.56, 0.2, 0.38, 0.1, 0.08, 0.26, 0.22, 0.11, 0.2];
  const fore = A[1].e;
  w.cyl(fore, 0.11, 0.1, 0.3, 0x555d66, 0, -0.18, 0);
  for (const y of [-0.05, -0.3]) w.cyl(fore, 0.125, 0.125, 0.05, 0xa8884a, 0, y, 0, 10);
  const RIG = NAMES.map(() => {
    const g = new T.Group();
    fore.add(g);
    return g;
  });
  box(RIG[0], 0.07, 0.22, 0.07, 0xa8884a, 0.1, -0.34, 0);
  add(RIG[0], new T.TorusGeometry(0.09, 0.025, 5, 10, 4.2), M(0xc8d2dc), 0.1, -0.52, 0);
  for (let i = 0; i < 3; i++) box(RIG[1], 0.2, 0.02, 0.05, 0xc8d2dc, 0.13, -0.2, 0).rotation.y = i * 1.05;
  box(RIG[2], 0.06, 1, 0.06, 0x3b2414, 0, -0.75, 0.08);
  box(RIG[2], 0.08, 0.34, 0.42, 0x8a949e, 0, -1.15, 0.25);
  cyl(RIG[3], 0.08, 0.06, 0.34, 0x6a2a18, 0.11, -0.3, 0);
  for (const x of [0.09, 0.17]) cyl(RIG[4], 0.035, 0.035, 0.22, 0xaa2a20, x, -0.28, 0.04);
  // [5] Loaded Umbrella (compact folded bracer + expandable player-mounted canopy dome)
  cyl(RIG[5], 0.055, 0.075, 0.36, 0x707a84, 0.09, -0.3, 0.05);
  const umbrellaMat = new T.MeshStandardMaterial({ color: 0x687684, roughness: 0.45, metalness: 0.55, side: T.DoubleSide });
  const umbrellaRimMat = new T.MeshStandardMaterial({ color: 0xc2d0dc, roughness: 0.35, metalness: 0.7, emissive: 0x16202b, emissiveIntensity: 0.6 });
  const umbrellaDome = new T.Group();
  umbrellaDome.position.set(0, 1.24, 0.62);
  umbrellaDome.rotation.x = Math.PI / 2;
  umbrellaDome.visible = false;
  const umbCanopy = new T.Mesh(new T.ConeGeometry(1.18, 0.42, 10, 1, true), umbrellaMat);
  umbCanopy.position.y = 0.12;
  const umbRim = new T.Mesh(new T.TorusGeometry(1.16, 0.045, 6, 16), umbrellaRimMat);
  umbRim.rotation.x = Math.PI / 2;
  umbRim.position.y = -0.08;
  const umbKnob = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.12, 8), umbrellaRimMat);
  umbKnob.position.y = 0.34;
  umbrellaDome.add(umbCanopy, umbRim, umbKnob);
  pivot.add(umbrellaDome);
  // [6] Mist Raven folded feather charm
  for (let i = 0; i < 3; i++) {
    const fth = box(RIG[6], 0.06, 0.28, 0.02, i === 1 ? 0x5c3e9c : 0x221a30, 0.09 + (i - 1) * 0.045, -0.32, 0.05);
    fth.rotation.z = (i - 1) * 0.22;
  }
  // [7] Divine Abduction golden fan
  const fanMesh = box(RIG[7], 0.46, 0.28, 0.03, 0xf0c954, 0.06, -0.34, 0.08);
  fanMesh.rotation.z = -0.25;
  box(RIG[7], 0.08, 0.22, 0.05, 0x6a4a18, 0.06, -0.24, 0.08);
  // [8] Finger Whistle ring
  add(RIG[8], new T.TorusGeometry(0.065, 0.02, 6, 10), M(0xd8c89e, 0x3b2c12), 0.09, -0.32, 0.04);
  // [9] Sabimaru short toxic kodachi blade
  box(RIG[9], 0.04, 0.62, 0.08, 0x52c4b0, 0.08, -0.52, 0.08);
  box(RIG[9], 0.07, 0.04, 0.12, 0x1b3a34, 0.08, -0.2, 0.08);
  // [10] Loaded Spear retractable lance
  const spearShaft = cyl(RIG[10], 0.032, 0.036, 1.35, 0x5a3e24, 0.04, -0.78, 0.12);
  const spearTip = new T.Mesh(new T.ConeGeometry(0.075, 0.46, 4), M(0xd4dce4, 0x2a3440));
  spearTip.rotation.x = Math.PI;
  spearTip.position.set(0.04, -1.62, 0.12);
  RIG[10].add(spearTip);
  void spearShaft;

  const shots: {
    m: T.Mesh;
    v: T.Vector3;
    life: number;
    d: number;
    po?: number;
    pierce?: number;
    homing?: FoeMesh | null;
    multiHit?: number;
    color?: number;
    hitSet?: Set<FoeMesh>;
  }[] = [];
  const FN = 60;
  const fp3 = new Float32Array(FN * 3);
  const fl = Array.from({ length: FN }, (_, idx) => ({ t: 0, v: V(0, 0, 0), i: idx }));
  let flameWasActive = false;
  const fg = new T.BufferGeometry();
  fg.setAttribute('position', new T.BufferAttribute(fp3, 3));
  const fireMat = new T.PointsMaterial({ color: 0xff7a1a, size: 0.32, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false });
  const fire = new T.Points(fg, fireMat);
  fire.frustumCulled = false;
  S.add(fire);
  const glow = new T.PointLight(0xff7a1a, 0, 9, 2);
  S.add(glow);

  const fwd = () => V(Math.sin(P.rotation.y), 0, Math.cos(P.rotation.y));
  const inFront = (f: FoeMesh, range: number, cosVal: number) => {
    const d = V(f.position.x - P.position.x, 0, f.position.z - P.position.z);
    const len = d.length();
    return !f.u.dead && !(f.u.ally && f.u.ally > 0) && len < range && Math.abs(f.position.y - P.position.y) < 3.4 && (len < 1 || d.divideScalar(len).dot(fwd()) > cosVal);
  };

  function activeArtId(): CombatArtId {
    const slots = sanitizeCombatArtSlots(sv);
    const idx = Math.min(sv.artCur || 0, slots.length - 1);
    const id = (slots[idx] || 'whirlwind') as CombatArtId;
    return isCombatArtUnlocked(sv, id) ? id : 'whirlwind';
  }

  function hud() {
    const form = getActiveToolForm(sv, cur);
    const tCost = toolFormCost(sv, form);
    const isTrain = arenaSession?.mode === 'training';
    $('tool').textContent = me.umbrella
      ? `إغلاق المظلة${me.umbrella.charges ? ` ★${me.umbrella.charges}` : ''}`
      : me.abductionReady && cur === 7
        ? 'دوامة ثانية!'
        : me.spearPull && cur === 10
          ? 'سحب الرمح!'
          : me.sabimaruCombo && cur === 9
            ? `سابي ×${me.sabimaruCombo.stage + 1}`
            : `${form.shortName} ⚡${tCost}`;
    $('tool').classList.toggle('air', h > 0.1);
    $('tool').classList.toggle('no-sp', !isTrain && spirit < tCost && !me.umbrella && !(me.abductionReady && cur === 7) && !(me.spearPull && cur === 10) && !(me.sabimaruCombo && cur === 9));
    $('tool').classList.toggle('umbrella-open', !!me.umbrella);
    $('tool').classList.toggle('lilac', me.umbrella?.formId === 'umbrella_lilac');
    $('tool').classList.toggle('raven-ready', !!me.raven);
    $('tool').classList.toggle('tool-chain', !!((me.abductionReady && cur === 7) || (me.spearPull && cur === 10) || (me.sabimaruCombo && cur === 9)));
    RIG.forEach((g, i) => (g.visible = i === cur && (i !== 2 || !!tool) && (i !== 5 || !me.umbrella) && (i !== 10 || !!tool || cur === 10)));
    const aId = activeArtId();
    const aDef = COMBAT_ART_MAP[aId] || COMBAT_ARTS[0];
    const slots = sv.artSlots && sv.artSlots.length ? sv.artSlots : ['whirlwind'];
    const artLabel = aDef.shortName || aDef.name.split(' ')[0];
    const artCostTxt = aDef.stageCost ? ` ⚡${aDef.stageCost}×3` : aDef.cost ? ` ⚡${aDef.cost}` : '';
    $('art').textContent = artLabel + artCostTxt;
    $('art').classList.toggle('air', aDef.air !== 'ground' && h > 0.1);
    $('art').classList.toggle('no-sp', !isTrain && spirit < aDef.cost);
    $('artSwap').hidden = slots.length <= 1;
    $('artSwap').textContent = slots.length > 1 ? `تقنية ${Math.min(sv.artCur || 0, slots.length - 1) + 1}/${slots.length}` : 'تقنية+';
    const ninEl = $('ninSwap');
    const ninList = unlockedNinjutsuList(sv);
    const ninId = activeNinjutsu(sv);
    const ninDef = ninId ? NINJUTSU_MAP[ninId] : null;
    ninEl.hidden = ninList.length === 0;
    if (ninDef) {
      ninEl.textContent = `${ninDef.kanji} ${ninDef.cost}`;
      ninEl.style.borderColor = ninDef.accent;
      ninEl.classList.toggle('ready', !!me.ninjutsuReady);
      ninEl.classList.toggle('no-sp', !isTrain && spirit < ninDef.cost);
    }
    syncEmblemHud();
  }

  function broke(u: FoeMesh['u'], silent = false) {
    simTimers.clearOwner(u);
    u.po = 100;
    u.hp = Math.max(1, u.hp);
    u.broken = 3;
    u.a = null;
    u.queue = [];
    if (u.bossAI) onBossInterrupt(u.bossAI, 'posture_break');
    if (u.aiVision && interruptCallout(u.aiVision) && !silent) {
      say('قطعت نداء الاستنفار!', 1.2);
    } else if (!silent) {
      say('اضغط هجوم: ضربة قاضية', 1.5);
    }
  }

  function triggerMiniBossPhase2(f: FoeMesh) {
    const u = f.u;
    const mb = MINI_BOSS_MAP[u.type];
    if (!mb || u.phase > 1 || u.phase2Trig || u.dead || u.hp <= 0) return;
    simTimers.clearOwner(u);
    u.phase = 2;
    u.phase2Trig = true;
    setPhase(f);
    u.a = null;
    u.queue = [];
    if (u.bossAI) onBossPhaseChange(u.bossAI, u.phase);
    u.hurt = Math.max(u.hurt, 0.72);
    u.cd = 0.75;
    const pt = f.position.clone().setY(f.position.y + 1.25 * f.scale.y);
    spawnSlashWave(f.position, 4.1, mb.tactics.phase2Color || 0xff7838, 1.15);
    burst(pt, 1450, 0.14, mb.tactics.phase2Color || 0xff7838);
    shake = Math.max(shake, 0.3);
    sound(120, 0.42);
    say(mb.tactics.phase2Msg, 2.5);
    const dPhase = Math.hypot(P.position.x - f.position.x, P.position.z - f.position.z);
    if (dPhase < 2.0) {
      const away = Math.atan2(P.position.x - f.position.x, P.position.z - f.position.z);
      const pushStep = 2.0 - dPhase;
      const px = P.position.x + Math.sin(away) * pushStep;
      const pz = P.position.z + Math.cos(away) * pushStep;
      if (!blocked(px, pz, 0.35, P.position.y)) {
        P.position.x = px;
        P.position.z = pz;
      }
    }
  }

  function triggerMainBossPhase3(f: FoeMesh) {
    const u = f.u;
    const mb = MAIN_BOSS_MAP[u.type];
    if (!mb || u.phase !== 2 || u.phase3Trig || u.dead || u.hp <= 0) return;
    simTimers.clearOwner(u);
    u.phase = 3;
    u.phase3Trig = true;
    setPhase(f);
    u.a = null;
    u.queue = [];
    if (u.type === KUROGANE_ID) {
      u.kuroganeIronFortress = 0;
      u.kuroganePerilCd = 0;
      u.kuroganeCloseHoldT = 0;
      u.kuroganeConsecTools = 0;
      u.kuroganeConsecToolTimer = 0;
      u.kuroganeLastHadFeint = false;
      u.kuroganePostComboSpecialCd = 0;
      u.kuroganeWavePistolCd = 0;
    } else if (u.type === SHINOBU_ID) {
      clearShinobuShadowClones();
      u.shinobuPerilCd = 0;
      u.shinobuConsecTools = 0;
      u.shinobuConsecToolTimer = 0;
      u.shinobuLastSlowTool = false;
      u.shinobuLastHadFeint = false;
      u.shinobuPostComboSpecialCd = 0;
      u.shinobuRhythmShiftsInCombo = 0;
      u.shinobuComboPoisonAccum = 0;
      u.shinobuJustVanishedT = 0;
      u.shinobuLastBlinked = false;
      u.shinobuLastCounterId = undefined;
    } else if (u.type === HOMURA_ID) {
      u.homuraPerilCd = 0;
      u.homuraConsecTools = 0;
      u.homuraConsecToolTimer = 0;
      u.homuraLastHadFeint = false;
      u.homuraPostComboSpecialCd = 0;
      u.homuraBladeHeat = 0;
      u.homuraCoolTimer = 0;
      u.homuraLastCounterId = undefined;
    } else if (u.type === HAYATE_ID) {
      u.hayatePerilCd = 0;
      u.hayateConsecTools = 0;
      u.hayateConsecToolTimer = 0;
      u.hayateLastHadFeint = false;
      u.hayatePostComboSpecialCd = 0;
      u.hayateLastCounterId = undefined;
      u.hayateThunderExchangePending = false;
    } else if (u.type === OBORO_ID) {
      u.oboroPerilCd = 0;
      u.oboroConsecTools = 0;
      u.oboroConsecToolTimer = 0;
      u.oboroLastHadFeint = false;
      u.oboroPostComboSpecialCd = 0;
      u.oboroLastCounterId = undefined;
      u.oboroJustReappearedT = 0;
      const litNow = countLitOboroTorches();
      u.oboroTorchesLit = litNow;
      if (shouldOboroDisableVanish(u.phase, litNow)) u.oboroVanishDisabled = true;
    } else if (u.type === KAGE_ID) {
      u.kagePerilCd = 0;
      u.kageConsecTools = 0;
      u.kageConsecToolTimer = 0;
      u.kageLastHadFeint = false;
      u.kagePostComboSpecialCd = 0;
      u.kageLastCounterId = undefined;
      u.kageEdgeComboCount = 0;
      u.kageEclipseLightningPending = false;
    }
    if (u.bossAI) onBossPhaseChange(u.bossAI, u.phase);
    u.hurt = Math.max(u.hurt, 0.82);
    u.cd = 0.85;
    const pt = f.position.clone().setY(f.position.y + 1.25 * f.scale.y);
    const pCol = mb.tactics.phase3Color || mb.tactics.phase2Color || 0xff4228;
    spawnSlashWave(f.position, 4.6, pCol, 1.32);
    spawnLightningBolt(pt.clone().add(V(0, 3.6, 0)), pt, pCol);
    burst(pt, 1650, 0.16, pCol);
    shake = Math.max(shake, 0.38);
    sound(92, 0.48);
    say(mb.tactics.phase3Msg || `${u.y.n} — المرحلة ٣!`, 2.8);
    const dPhase = Math.hypot(P.position.x - f.position.x, P.position.z - f.position.z);
    if (dPhase < 2.2) {
      const away = Math.atan2(P.position.x - f.position.x, P.position.z - f.position.z);
      const pushStep = 2.2 - dPhase;
      const px = P.position.x + Math.sin(away) * pushStep;
      const pz = P.position.z + Math.cos(away) * pushStep;
      if (!blocked(px, pz, 0.35, P.position.y)) {
        P.position.x = px;
        P.position.z = pz;
      }
    }
  }

  function applyFoeHpDamage(f: FoeMesh, rawHp: number, opts?: Omit<ApplyFoeHpDamageOptions, 'onPhase2' | 'onPhase3' | 'onBreak' | 'onAllyKill'>) {
    const u = f.u;
    const fromAlly = !!opts?.fromAlly;
    return applyFoeHpDamageCore(u, rawHp, {
      ...opts,
      onPhase2: () => triggerMiniBossPhase2(f),
      onPhase3: () => triggerMainBossPhase3(f),
      onAllyKill: () => deathblow(f, false, true),
      onBreak: () => broke(u, fromAlly && f.position.distanceTo(P.position) > 4.5),
    });
  }

  function dmg(f: FoeMesh, hp: number, po: number, stop_: boolean, opts?: { fromAlly?: boolean; allowBroken?: boolean }) {
    const u = f.u;
    const fromAlly = !!opts?.fromAlly;
    const allowBroken = !!opts?.allowBroken;
    if (u.dead || (u.broken > 0 && !fromAlly && !allowBroken)) return;
    if (u.type === 'dual' && !fromAlly) sv.bladeStealthHit = true;
    let computedVMul = 1;
    applyFoeHpDamage(f, hp, {
      fromAlly,
      allowBroken,
      afterHpChange: () => {
        computedVMul = ((u.vuln || 0) > 0 ? 1.35 : 1) * (fromAlly && u.broken > 0 ? 1.45 : 1);
        if (u.broken <= 0) addPo(u, po * u.y.pm * computedVMul);
        if (stop_ && !u.y.boss && !(u.y.miniBoss && u.a?.k.peril)) {
          u.a = null;
          u.queue = [];
          u.hurt = Math.max(u.hurt, 0.6);
          if (u.aiVision && interruptCallout(u.aiVision)) {
            say('قطعت نداء الاستنفار!', 1.1);
          }
        }
        if (!fromAlly && u.st !== 'chase' && !u.y.boss) {
          u.st = 'search';
          u.seek = 7;
          u.alert = 0.8;
          u.lx = P.position.x;
          u.lz = P.position.z;
          if (u.aiVision) {
            u.aiVision.alertState = 'searching';
            u.aiVision.suspicion = Math.max(u.aiVision.suspicion, 0.8);
            u.aiVision.investigateTimer = 7;
            u.aiVision.srcX = P.position.x;
            u.aiVision.srcZ = P.position.z;
          }
        }
      },
    });
  }

  // Panels: Loot, Relics, Idol, Death, Skill Tree, Bag
  function panel(title: string, cards: [string, string, string][], buttons: [string, () => void, boolean?][]) {
    closeAllPanels();
    setPaused(true);
    const el = $('loot');
    el.hidden = false;
    el.querySelector('h2')!.textContent = title;
    el.querySelector('div')!.innerHTML = cards
      .map(([ic, n, d], i) => `<article style="animation-delay:${i * 0.35}s"><i>${escapeHtml(ic)}</i><b>${escapeHtml(n)}</b><span>${escapeHtml(d)}</span></article>`)
      .join('');
    const nav = el.querySelector('nav')!;
    nav.innerHTML = '';
    for (const [label, fn, off] of [...buttons, ['متابعة', () => { el.hidden = true; setPaused(false); }]] as [string, () => void, boolean?][]) {
      const b = document.createElement('button');
      b.textContent = label;
      b.disabled = !!off;
      b.onclick = fn;
      nav.append(b);
    }
  }

  function relics(note?: string) {
    const b = beads();
    const dead = ['boss', 'oni'].filter((t) => (sv as unknown as Record<string, boolean>)[t] && !sv.revive.includes(t));
    const rareCount = Object.keys(RARE_WORLD_RELICS).filter((k) => sv.got.includes(Number(k))).length;
    const bossMems = sv.mem.filter((t) => LOOT[t]?.memKind !== 'battle');
    const battleMems = sv.mem.filter((t) => LOOT[t]?.memKind === 'battle');
    const cards: [string, string, string][] = [
      ['珠', 'خرز الصلاة: ' + b + '/4', 'العقود المصنوعة: ' + sv.neck + ' (كل عقد: صحة +30 وتوازن +25٪)'],
      ['壺', 'القرعة العلاجية: ' + me.gmax + ' استخدام', 'بذور القرعة المتاحة: ' + seeds()],
      ['魂', 'ذكريات الزعماء/المعارك', `زعماء ${bossMems.length} · معارك ${battleMems.length} · الهجوم +${sv.atk * 10}٪`],
      ['宝', 'الآثار المخفية النادرة: ' + rareCount + '/' + Object.keys(RARE_WORLD_RELICS).length, `الأسرار الكلية: ${sv.got.length}/${ITEMS.length}`],
      ...sv.uni.filter((t) => LOOT[t]?.uni).map((t): [string, string, string] => ['宝', LOOT[t].uni![0], LOOT[t].uni![1]]),
      ...Object.entries(RARE_WORLD_RELICS)
        .filter(([idx]) => sv.got.includes(Number(idx)))
        .map(([, meta]): [string, string, string] => ['星', meta.name, meta.desc]),
    ];
    panel(note || 'الكنوز والذكريات', cards, [
      ...sv.mem.map((t): [string, () => void] => {
        const r = LOOT[t];
        const tag = r?.memKind === 'battle' ? 'ذكرى معركة' : 'ذكرى زعيم';
        return [
          `استخدم ${r.mem} (${tag} · هجوم +10٪)`,
          () => {
            sv.mem.splice(sv.mem.indexOf(t), 1);
            sv.atk++;
            persist();
            sound(500, 0.8);
            relics(`ازدادت قوة كوسابيمارو (+10٪) من ${r.mem}`);
          },
        ];
      }),
      [
        'اصنع عقد الصلاة (4 خرزات: صحة +30 وتوازن أثبت)',
        () => {
          sv.neck++;
          apply();
          me.hp = me.max;
          persist();
          sound(900, 0.6);
          relics('صنعت عقد الصلاة');
        },
        b < 4,
      ],
      [
        'أعد تحدي الزعماء المهزومين',
        () => {
          sv.revive = [...sv.revive, ...dead];
          persist();
          refill();
          relics('عاد الزعماء إلى مواقعهم');
        },
        !dead.length,
      ],
    ]);
  }

  function reward(u: FoeMesh['u']) {
    const r = LOOT[u.type];
    const isFirstKill = r ? !sv.claimed.includes(u.type) : true;
    let embDropped = 0;
    dropsFor(
      u,
      say,
      persist,
      (n) => {
        embDropped += n;
        gainEmblems(n);
      },
      isFirstKill
    );
    if (!r) {
      triggerRegionCheck();
      return;
    }
    const first = !sv.claimed.includes(u.type) && !isPostBossEncounterDefeated(sv, u.type);
    const sen = first ? r.sen : Math.round(r.sen * 0.3);
    const iron = first ? r.iron : 1;
    const cards: [string, string, string][] = [];
    if (embDropped > 0) {
      cards.push(['鬼', `رموز أرواح ×${embDropped}`, `المحمول الآن ${spirit}/${maxSp()} (المخزن ${sv.emblemBank || 0}/${EMBLEM_BANK_CAP})`]);
    }
    if (first) {
      sv.claimed.push(u.type);
      if (r.bead) {
        gain('tear', 1);
        cards.push(['涙', 'دمعة التنين', 'علاج لتعفّن التنين']);
        cards.push(['珠', 'خرزة صلاة', 'معك الآن ' + beads() + ' من 4']);
      }
      if (r.seed) {
        cards.push(['種', 'بذرة قرعة', 'ازرعها عند معبد لزيادة سعة القرعة']);
      }
      if (r.keyItem && !sv.keys.includes(r.keyItem)) {
        sv.keys = [...sv.keys, r.keyItem];
        const kd = PROGRESSION_KEYS[r.keyItem];
        if (kd) {
          cards.push(['鍵', kd.name, kd.desc]);
          addWorldEvent(sv, `key_${r.keyItem}`, `مفتاح جديد: ${kd.name}`, kd.desc);
        }
      }
      if (r.rareMat) {
        const mq = r.matQty || 1;
        gain(r.rareMat, mq);
        cards.push(['琥', `${BAG[r.rareMat].name} ×${mq}`, BAG[r.rareMat].desc]);
      }
      if (r.extra) {
        for (const [eid, eq] of r.extra) {
          gain(eid, eq);
          cards.push(['物', `${BAG[eid].name} ×${eq}`, BAG[eid].desc]);
        }
      }
      if (r.mem) {
        sv.mem.push(u.type);
        const mTag = r.memKind === 'battle' ? 'ذكرى معركة' : 'ذكرى زعيم';
        cards.push(['魂', `${r.mem} (${mTag})`, `${r.memNote || 'استخدمها عند معبد لزيادة قوة الهجوم'} · +10٪ هجوم`]);
      }
      if (r.uni) {
        if (!sv.uni.includes(u.type)) sv.uni.push(u.type);
        cards.push(['宝', r.uni[0], r.uni[1]]);
      }
      const bossArtRes = claimBossCombatArtReward(sv, u.type);
      if (bossArtRes.unlocked && bossArtRes.artId) {
        const artDef = COMBAT_ART_MAP[bossArtRes.artId];
        if (artDef) {
          addWorldEvent(sv, `unlock_art_${artDef.id}`, `تقنية قتال جديدة: ${artDef.name}`, `اكتسبتها بانتصارك على ${u.y.n}.`);
          cards.push(['技', `تقنية مكتسبة: ${artDef.name}`, `${artDef.tag} · فُتحت مجانًا من انتصارك على ${u.y.n}`]);
        }
      } else if (r.artUnlock && !isCombatArtUnlocked(sv, r.artUnlock)) {
        const artDef = COMBAT_ART_MAP[r.artUnlock as CombatArtId];
        if (artDef) {
          const gr = CombatArtsUnlockManager.grant(sv, artDef.id, {
            source: 'boss',
            sourceId: u.type,
            sourceName: u.y.n,
            freeGrant: true,
            autoEquipIfRoom: true,
          });
          if (gr.granted) {
            addWorldEvent(sv, `unlock_art_${artDef.id}`, `تقنية قتال جديدة: ${artDef.name}`, `اكتسبتها بانتصارك على ${u.y.n}.`);
            cards.push(['技', `تقنية مكتسبة: ${artDef.name}`, `${artDef.tag} · فُتحت مجانًا من انتصارك على ${u.y.n}`]);
          }
        }
      }
      const bossNinRes = claimBossNinjutsuReward(sv, u.type);
      if (bossNinRes.unlocked && bossNinRes.ninjutsuId) {
        const nDef = NINJUTSU_MAP[bossNinRes.ninjutsuId];
        if (nDef) {
          addWorldEvent(sv, `unlock_ninjutsu_${nDef.id}`, `تقنية نينجوتسو جديدة: ${nDef.name}`, `اكتسبتها بانتصارك على ${u.y.n}.`);
          cards.push([nDef.kanji, `نينجوتسو مكتسب: ${nDef.name}`, `${nDef.tag} · فُتحت مجانًا من انتصارك على ${u.y.n}`]);
        }
      } else if (bossNinRes.inProgress && bossNinRes.ninjutsuId) {
        const nDef = NINJUTSU_MAP[bossNinRes.ninjutsuId];
        if (nDef) {
          const st = getNinjutsuUIStatus(sv, nDef.id);
          cards.push([nDef.kanji, `تقدّم نينجوتسو: ${nDef.name}`, `${st.noticeStatus} · افتحها من قائمة التقنيات عند استكمال الضربات القاضية`]);
        }
      }
      if (r.toolUnlock !== undefined) {
        const tr = claimBossToolReward(sv, u.type);
        if (tr.unlocked && tr.toolName) {
          addWorldEvent(sv, `unlock_tool_${tr.toolIdx}`, `أداة ذراع جديدة: ${tr.toolName}`, `فُتحت مكافأةً لهزيمة ${u.y.n}.`);
          cards.push(['笛', `أداة ذراع مكتسبة: ${tr.toolName}`, `مكافأة هزيمة ${u.y.n} · متاحة الآن للتجهيز والتطوير!`]);
          say(`تم فتح أداة جديدة: «${tr.toolName}»!`, 2.8);
        }
      }
      if (r.mat > 0) {
        sv.mat += r.mat;
        cards.push(['鉄', 'فولاذ القمر ×' + r.mat, 'مادة نادرة للأدوات وصقل النصل']);
      }
    }
    sv.coin += sen;
    sv.iron += iron;
    cards.push(['銭', 'Sen ' + sen, 'وحديد للأدوات ×' + iron]);
    apply();
    persist();
    triggerRegionCheck();
    laterSim(() => {
      if (me.dead || arenaSession) return;
      if (MAJOR_BOSS_IDS.has(u.type) && options.onBossWin) {
        const mbWin = MINI_BOSS_MAP[u.type];
        const mainWin = MAIN_BOSS_MAP[u.type];
        const sealTotal = countRegionalSeals(sv.keys || []);
        const nextHint =
          u.type === 'boss'
            ? 'عُد إلى الراهب إنشين في قرية أوكيبا لحسم مصير المملكة واختيار النهاية.'
            : mainWin
            ? sealTotal >= MAIN_BOSS_REQUIRED_SEALS && !sv.keys.includes('opened_tsukishiro_seal_gate')
              ? `اكتملت أختام الأقاليم (${sealTotal}/${MAIN_BOSS_REQUIRED_SEALS})! توجّه الآن إلى حاجز القصر الإمبراطوري في تسوكيشيرو لكسر الختم.`
              : `حزت «${mainWin.sealName}» (${Math.min(sealTotal, MAIN_BOSS_REQUIRED_SEALS)}/${MAIN_BOSS_REQUIRED_SEALS} لكسر حاجز تسوكيشيرو).`
            : u.type === 'mb_bamboo'
            ? 'يفتح ختم الخيزران ممر الجذور السري بين وادي تاكيهارا وقرية أوكيبا.'
            : u.type === 'mb_east'
            ? 'أيقظت تقنية تنفس ميبو! يمكنك الآن الغوص العميق واستكشاف نهر تاكيهارا وشعاب ساحل ناميكاغي المغمورة.'
            : u.type === 'mb_temple'
            ? 'تسمح جوهرة الممر الجليدي بتفعيل الجسر السري في شمال قمم يوكيتسومي نحو إمارة تسوكيشيرو.'
            : u.type === 'mb_north'
            ? 'يفتح مفتاح السراديب الشمالية مدخل مقابر كوكوين من حي كاغاريبي.'
            : mbWin
              ? `أُضيف ${mbWin.title} إلى سجل الإنجازات ومبارزات الدوجو (${mbWin.regionName}).`
              : undefined;
        const awakenedCards: [string, string, string][] = [...cards];
        if (MAIN_BOSS_MAP[u.type]) {
          for (const pb of POST_BOSS_MINI_BOSSES) {
            if (pb.unlockAfterMainBoss === u.type && !sv.claimed.includes(pb.id)) {
              awakenedCards.push([pb.icon, `تحدٍّ جديد: ${pb.name}`, `ظهر في إقليم ${pb.regionName} بعد انتصارك!`]);
            }
          }
        }
        externalPause = true;
        setPaused(true);
        awakenedCards.forEach((_, i) => later(() => sound(680 + i * 160, 0.28), i * 240));
        options.onBossWin({
          type: u.type,
          name: u.y.n,
          isFinalBoss: u.type === 'boss',
          stamp: u.type === 'boss' ? '制' : '撃',
          cards: awakenedCards,
          nextHint,
        });
        return;
      }
      panel((first ? 'غنائم ' : 'غنائم متكررة: ') + u.y.n, cards, []);
      cards.forEach((_, i) => later(() => sound(700 + i * 180, 0.25), i * 350));
    }, 1.25);
  }

  function death(title: string, text: string, btns: [string, () => void, boolean?][]) {
    const el = $('death');
    el.hidden = false;
    el.querySelector('p')!.textContent = title + '. ' + text;
    const nav = el.querySelector('nav')!;
    nav.innerHTML = '';
    for (const [l, fn, off] of btns) {
      const b = document.createElement('button');
      b.textContent = l;
      b.disabled = !!off;
      b.onclick = fn;
      nav.append(b);
    }
  }

  function penalty() {
    sv.pending = false;
    sv.deaths++;
    const aid = Math.random() < aidChance();
    let text: string;
    if (aid) text = 'العون الخفي حماك: لم تخسر شيئًا';
    else {
      const sen = Math.floor(sv.coin / 2);
      const xp = Math.ceil((sv.xp % 150) / 2);
      sv.coin -= sen;
      sv.xp -= xp;
      text = 'خسرت ' + sen + ' Sen و' + xp + ' خبرة';
    }
    if (sv.deaths % 3 === 0) {
      const healthy = [0, 1, 2, 3].filter((i) => !sv.sick.includes(i));
      if (healthy.length) {
        const i = healthy[(Math.random() * healthy.length) | 0];
        sv.sick = [...sv.sick, i];
        text += '. تعفّن التنين أصاب ' + eco.NPCS_REF[i].n;
      }
    }
    persist();
    return text;
  }

  function die(cause?: string) {
    if (me.dead) return;
    if (arenaSession) {
      if (arenaSession.mode === 'training') {
        me.hp = me.max;
        me.po = 0;
        resetStatusState(me.statuses);
        return;
      }
      arenaSession.ended = true;
      simTimers.clearAll();
      resetSweepTracker(me);
      me.dead = Infinity;
      me.hp = 0;
      guardUp();
      lock(null);
      closeAllPanels();
      setPaused(false);
      sound(90, 0.7);
      death(
        'انتهت المواجهة',
        'لم يتأثر تقدم القصة الرئيسي ولا مواردك ولا عدد الوفيات.',
        [
          ['إعادة المحاولة', () => { $('death').hidden = true; retryArena(); }],
          ['قاعة التدريب', () => { $('death').hidden = true; exitArena(true); }],
          ['العودة إلى العالم', () => { $('death').hidden = true; exitArena(false); }],
        ]
      );
      return;
    }
    simTimers.clearAll();
    me.hp = 0;
    me.a = null;
    me.actAnim = null;
    me.sweepReady = null;
    resetSweepTracker(me);
    me.lightning = null;
    me.artSeq = null;
    me.artCharge = null;
    me.shadowFallReady = null;
    antiAirVictim = null;
    jumpStompDone = false;
    me.mistStance = null;
    me.toolCombo = null;
    me.umbrella = null;
    me.raven = null;
    me.abductionReady = null;
    me.sabimaruCombo = null;
    me.spearPull = null;
    me.ninjutsuReady = null;
    me.bestowalBlade = 0;
    nBuffSig = '';
    $('nbuff').hidden = true;
    me.flameBlade = 0;
    me.counter = 0;
    guardQ = artQ = 0;
    strikeQ = null;
    me.deflectChain = 0;
    me.deflectChainT = 0;
    me.deflectSuccessAt = -9;
    resetStatusState(me.statuses);
    me.dead = Infinity;
    ledge = null;
    climb = null;
    nearHugWall = null;
    detachWallHug(0);
    swim = dive = false;
    tool = null;
    heal = 0;
    roll = -1;
    guardUp();
    lock(null);
    closeAllPanels();
    setPaused(false);
    const canRise = sv.res > 0;
    sv.pending = true;
    persist();
    sound(60, 1);
    death(cause || 'سقطت', 'فرصة العون الخفي عند الموت: ' + Math.round(aidChance() * 100) + '٪', [
      [
        canRise ? 'القيامة (مرة واحدة حتى تستريح)' : 'استُنفدت القيامة',
        () => {
          sv.res = 0;
          sv.pending = false;
          persist();
          $('death').hidden = true;
          me.dead = 0;
          me.hp = Math.round(me.max / 2);
          me.po = 0;
          me.stun = 0;
          me.inv = 2.5;
          resetStatusState(me.statuses);
          pivot.rotation.x = 0;
          say('قمت من الموت', 2);
        },
        !canRise,
      ],
      [
        'إعادة المحاولة عند آخر تمثال',
        () => {
          const t = penalty();
          death('مُتّ', t, [
            ['إعادة المحاولة', () => { $('death').hidden = true; me.dead = 0.1; }],
            ...(options.onLoadRequest
              ? ([['تحميل خانة حفظ', () => { options.onLoadRequest?.(); }]] as [string, () => void, boolean?][])
              : []),
            ...(options.onReturnTitle
              ? ([['القائمة الرئيسية', () => { $('death').hidden = true; options.onReturnTitle?.(); }]] as [string, () => void, boolean?][])
              : []),
          ]);
        },
      ],
      ...(options.onLoadRequest
        ? ([['تحميل خانة حفظ', () => { options.onLoadRequest?.(); }]] as [string, () => void, boolean?][])
        : []),
      ...(options.onReturnTitle
        ? ([['القائمة الرئيسية', () => { $('death').hidden = true; options.onReturnTitle?.(); }]] as [string, () => void, boolean?][])
        : []),
    ]);
  }
  if (sv.pending && !titleMode) say(penalty(), 6);

  function idol(note?: string) {
    const sick = sv.sick.map((i) => eco.NPCS_REF[i].n);
    const close = () => {
      $('loot').hidden = true;
      setPaused(false);
    };
    panel(
      note || 'تمثال النحّات',
      [
        ['佛', 'استرحت', 'حُفظ تقدمك، واستعدت صحتك وقرعتك ورموز الأرواح'],
        [
          '鬼',
          'رموز الأرواح: ' + spirit + '/' + maxSp(),
          'المخزن الاحتياطي عند النحّات: ' + (sv.emblemBank || 0) + '/' + EMBLEM_BANK_CAP,
        ],
        ['龍', 'تعفّن التنين', sick.length ? 'المصابون: ' + sick.join('، ') : 'لا مصابين'],
        ['銭', 'Sen ' + sv.coin, 'مرات الموت النهائي: ' + sv.deaths],
      ],
      [
        ['السفر السريع', () => { close(); mapCtrl.openMap(true); }],
        ['قاعة التدريب والانعكاسات', () => { close(); dojoUI.openDojo(true); }],
        ['تطوير المهارات', () => { close(); openTree(true); }],
        ['شجرة تطوير الأدوات', () => { close(); openProsth(true, cur + 1); }],
        (() => {
          const fill = fillCarriedPlan(spirit, maxSp(), sv.coin);
          return [
            fill.needed <= 0
              ? `المحمول ممتلئ (${spirit}/${maxSp()})`
              : `ملء المحمول (+${fill.qty} · ${fill.buyCost} Sen)`,
            () => {
              if (!fill.canBuy) return;
              sv.coin -= fill.buyCost;
              gainEmblems(fill.qty);
              sound(880, 0.22);
              idol(`تمت تعبئة ${fill.qty} رموز أرواح`);
            },
            !fill.canBuy,
          ] as [string, () => void, boolean?];
        })(),
        [
          emblemRoom(spirit, maxSp(), sv.emblemBank || 0).totalRoom <= 0
            ? 'المخزون ممتلئ'
            : `تعبئة +${EMBLEM_PACK_SIZE} أرواح (${EMBLEM_PACK_PRICE} Sen)`,
          () => {
            if (!canBuyEmblems(sv.coin, spirit, maxSp(), sv.emblemBank || 0, EMBLEM_PACK_PRICE)) return;
            sv.coin -= EMBLEM_PACK_PRICE;
            gainEmblems(EMBLEM_PACK_SIZE);
            sound(820, 0.25);
            idol(`تمت إضافة ${EMBLEM_PACK_SIZE} رموز أرواح`);
          },
          !canBuyEmblems(sv.coin, spirit, maxSp(), sv.emblemBank || 0, EMBLEM_PACK_PRICE),
        ],
        ['الذكريات والعقد', () => relics()],
        [
          `تزود بـ ${BAG.pacify.name} (${BAG.pacify.price} Sen · معك ${qty('pacify')})`,
          () => {
            if (sv.coin < BAG.pacify.price) return;
            sv.coin -= BAG.pacify.price;
            gain('pacify', 1);
            persist();
            sound(860, 0.18);
            idol(`حصلت على +1 ${BAG.pacify.name}`);
          },
          sv.coin < BAG.pacify.price,
        ],
        [
          'استعمل دمعة التنين (معك ' + qty('tear') + ')',
          () => {
            gain('tear', -1);
            sv.sick = [];
            persist();
            sound(900, 1);
            idol('شُفي الجميع');
          },
          !qty('tear') || !sick.length,
        ],
      ]
    );
  }

  // Stealth & Counter (height-aware across all 10 Kagetsuro regions + real cover + tall grass)
  const hidden = () => {
    const pGround = groundY(P.position.x, P.position.z);
    const pSpeedNow = Math.hypot(vx, vz);
    const inGrass =
      sneak &&
      pSpeedNow <= 3.2 &&
      isPlayerInTallGrass(P.position.x, P.position.y, P.position.z, BUSH, pGround);
    if (inGrass || isPointInSmokeZone(P.position.x, P.position.y, P.position.z, smokeZones)) {
      return true;
    }
    // Check solid environmental cover against nearest watching non-boss enemy
    let bestD = Infinity;
    let shielded = false;
    for (let i = 0; i < foes.length; i++) {
      const f = foes[i];
      const u = f.u;
      if (u.dead || u.y.boss || (u.ally && u.ally > 0) || !u.aiVision) continue;
      const dSq = f.position.distanceToSquared(P.position);
      if (dSq < 484 && dSq < bestD) {
        bestD = dSq;
        shielded = wallHug
          ? u.aiVision.lastConceal.behindSolidCover && u.aiVision.lastConceal.occlusion >= 0.65
          : u.aiVision.lastConceal.behindSolidCover && u.aiVision.lastConceal.occlusion >= 0.99;
      }
    }
    return (sneak || !!wallHug) && shielded;
  };
  const observeBossAction = (action: BossObservedAction, focus?: FoeMesh | null) => {
    for (let i = 0; i < foes.length; i++) {
      const f = foes[i];
      const u = f.u;
      if (u.dead || !u.bossAI || (u.ally && u.ally > 0)) continue;
      if (focus && f !== focus) continue;
      if (!focus && (u.st !== 'chase' || f.position.distanceToSquared(P.position) > 484)) continue;
      observeBossPlayerAction(u.bossAI, action);
    }
  };
  const observeCombatPattern = (action: ObservedPlayerAction, focus?: FoeMesh | null, meta?: { toolId?: string; moveKey?: string }) => {
    if (
      action === 'attack' ||
      action === 'heavy' ||
      action === 'deflect' ||
      action === 'combat_art' ||
      action === 'prosthetic' ||
      action === 'backstab'
    ) {
      observeBossAction(action, focus);
    } else if (action === 'dodge') {
      observeBossAction('retreat', focus);
    }
    for (let i = 0; i < foes.length; i++) {
      const f = foes[i];
      const u = f.u;
      if (u.dead || u.y.boss || u.y.miniBoss || u.y.mainBoss || (u.ally && u.ally > 0) || !u.aiMem) continue;
      if (focus && f !== focus) continue;
      if (!focus && (u.st !== 'chase' || f.position.distanceToSquared(P.position) > 256)) continue;
      observePlayerAction(u.aiMem, action, meta);
    }
  };
  const bossCtxScratch: BossDecisionContext = {
    distance: 0,
    reach: 2.2,
    facingCos: 1,
    hasLOS: true,
    playerAirborne: false,
    playerAttacking: false,
    playerGuarding: false,
    playerBlockTime: 0,
    playerRetreating: false,
    playerHealing: false,
    playerWhiffRecent: false,
    playerHpRatio: 1,
    playerPoRatio: 0,
    enemyHpRatio: 1,
    enemyPoRatio: 0,
    phase: 1,
    arenaSpaceBehind: 4,
    arenaSpaceFront: 4,
    nearArenaEdge: false,
  };
  const buildBossCtx = (f: FoeMesh, d: number, to: number): BossDecisionContext => {
    const u = f.u;
    const fp = f.position;
    const ar = u.y.arena;
    let spaceBehind = 6;
    let spaceFront = 6;
    let nearEdge = false;
    if (arenaSession && f === arenaSession.foe) {
      const distCenter = Math.hypot(fp.x - ARENA_X, fp.z - ARENA_Z);
      const rem = Math.max(0, ARENA_R - distCenter);
      spaceBehind = rem;
      spaceFront = rem;
      nearEdge = rem < 2.2;
    } else if (ar) {
      const dMinX = fp.x - ar[0];
      const dMaxX = ar[1] - fp.x;
      const dMinZ = fp.z - ar[2];
      const dMaxZ = ar[3] - fp.z;
      const minEdge = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
      nearEdge = minEdge < 2.2;
      const fx = Math.sin(f.rotation.y);
      const fz = Math.cos(f.rotation.y);
      spaceFront = Math.max(0, Math.min(fx > 0.1 ? dMaxX / fx : fx < -0.1 ? -dMinX / fx : 12, fz > 0.1 ? dMaxZ / fz : fz < -0.1 ? -dMinZ / fz : 12));
      spaceBehind = Math.max(0, Math.min(-fx > 0.1 ? -dMaxX / fx : -fx < -0.1 ? dMinX / fx : 12, -fz > 0.1 ? -dMaxZ / fz : -fz < -0.1 ? dMinZ / fz : 12));
    }
    const pSpeedOut = (vx * (P.position.x - fp.x) + vz * (P.position.z - fp.z)) / Math.max(0.5, d);
    bossCtxScratch.distance = d;
    bossCtxScratch.reach = u.reach;
    bossCtxScratch.facingCos = Math.cos(to - f.rotation.y);
    bossCtxScratch.hasLOS =
      !lineCrossesSmoke(fp, P.position) &&
      !(u.type === TAKESHI_ID && (u.takeshiSmokeBlindT || 0) > 0) &&
      !(u.type === GORO_ID && (u.goroSmokeBlindT || 0) > 0) &&
      !(u.type === KUROGANE_ID && (u.kuroganeSmokeBlindT || 0) > 0) &&
      !(u.type === SUIGETSU_ID && (u.suigetsuSmokeBlindT || 0) > 0) &&
      !(u.type === KAIEN_ID && (u.kaienSmokeBlindT || 0) > 0) &&
      !(u.type === SHINOBU_ID && (u.shinobuSmokeBlindT || 0) > 0) &&
      !(u.type === HOMURA_ID && (u.homuraSmokeBlindT || 0) > 0) &&
      !(u.type === HAYATE_ID && (u.hayateSmokeBlindT || 0) > 0) &&
      !(u.type === OBORO_ID && (u.oboroSmokeBlindT || 0) > 0) &&
      !(u.type === KAGE_ID && (u.kageSmokeBlindT || 0) > 0);
    bossCtxScratch.playerAirborne = h > 0.35;
    bossCtxScratch.playerAttacking = !!(me.a && !me.a.k.kill && me.a.t <= me.a.k.w + me.a.k.a);
    bossCtxScratch.playerGuarding = !!(me.block || me.umbrella);
    bossCtxScratch.playerBlockTime = me.blockTime;
    bossCtxScratch.playerRetreating = pSpeedOut > 1.8 && d > u.reach * 0.85;
    bossCtxScratch.playerHealing = heal > 0;
    bossCtxScratch.playerWhiffRecent = !!(me.a && !me.a.done && me.a.t > me.a.k.w + me.a.k.a);
    bossCtxScratch.playerHpRatio = clamp(me.hp / Math.max(1, me.max), 0, 1);
    bossCtxScratch.playerPoRatio = clamp(me.po / 100, 0, 1);
    bossCtxScratch.enemyHpRatio = clamp(u.hp / Math.max(1, u.y.hp), 0, 1);
    bossCtxScratch.enemyPoRatio = clamp(u.po / 100, 0, 1);
    bossCtxScratch.phase = u.phase;
    bossCtxScratch.arenaSpaceBehind = spaceBehind;
    bossCtxScratch.arenaSpaceFront = spaceFront;
    bossCtxScratch.nearArenaEdge = nearEdge;
    return bossCtxScratch;
  };
  const lineCrossesSmoke = (a: T.Vector3, b: T.Vector3): boolean => lineCrossesSmokeZone(a, b, smokeZones);
  const isPuppeteerEligible = (f: FoeMesh): boolean => {
    const u = f.u;
    if (!u || u.y.boss || u.y.puppeteerEligible === false || u.puppeteerUsed) return false;
    if (arenaSession && f === arenaSession.foe) return false;
    return true;
  };
  const isNinjutsuEligible = (f: FoeMesh, nid: NinjutsuId, isKillBlow: boolean): boolean => {
    if ((!hasNinjutsu(sv, nid) && !isNinjutsuUnlocked(sv, nid)) || f.u.y.boss) return false;
    if (arenaSession?.mode === 'training' && nid === 'puppeteer') return false;
    if (nid === 'puppeteer') return isKillBlow && isPuppeteerEligible(f);
    return true;
  };
  const renderNinjutsuBuffs = () => {
    const el = $('nbuff');
    if (!el) return;
    let bestSmoke: SmokeZone | null = null;
    for (let i = 0; i < smokeZones.length; i++) {
      const z = smokeZones[i];
      if (Math.hypot(P.position.x - z.x, P.position.z - z.z) < z.rad && Math.abs(P.position.y - z.y) < 3.4) {
        if (!bestSmoke || z.life > bestSmoke.life) bestSmoke = z;
      }
    }
    let activePuppet: { ally: number; allyMax: number } | null = null;
    for (let i = 0; i < foes.length; i++) {
      const u = foes[i].u;
      if (!u.dead && u.ally && u.ally > 0) {
        activePuppet = { ally: u.ally, allyMax: u.allyMax || PUPPETEER_DUR };
        break;
      }
    }
    const html = buildNinjutsuBuffsHtml(me.bestowalBlade, bestSmoke, activePuppet);
    if (html !== nBuffSig) {
      nBuffSig = html;
      el.innerHTML = html;
      el.hidden = !html;
    }
  };
  const noise0 = () => {
    const v = Math.hypot(vx, vz);
    return me.a && !me.a.k.kill ? 11 : roll >= 0 ? 7 : sneak ? (v > 0.3 ? 1 : 0) : land > 0 ? 6 : v > 6 ? 12 : v > 2.5 ? 6.5 : v > 0.3 ? 3 : 0;
  };
  const noise = () => noise0() * (has('quiet') ? 0.6 : 1) * (hasRelic('mb_bamboo') ? 0.8 : 1) * (hasRelic('mboss_takehara') ? 0.85 : 1);

  const opening = (f: FoeMesh, text: string, kind: CounterKind = 'parry') => {
    me.counter = 1.05;
    me.counterKind = kind;
    me.cf = f;
    say(text, 0.95);
  };

  const catchLightning = (f: FoeMesh, a: { k: MoveKey; done?: boolean }, fromSakura = false) => {
    a.done = true;
    const sakuraBoost = fromSakura || me.a?.artId === 'sakura_dance';
    me.lightning = { t: 0, dur: sakuraBoost ? 1.35 : 1.1, src: f, fromSakura: sakuraBoost };
    me.block = false;
    me.a = null;
    me.artSeq = null;
    me.artCharge = null;
    vy = Math.max(vy, sakuraBoost ? 4.4 : 2.8);
    if (sakuraBoost) h = Math.max(h, 0.35);
    spawnLightningBolt(f.position.clone().setY(f.position.y + 1.5), P.position.clone().setY(P.position.y + 1.4), sakuraBoost ? 0xffa6e8 : 0x80f6ff);
    burst(P.position.clone().setY(P.position.y + 1.4), 1950, 0.14, sakuraBoost ? 0xffb2e0 : 0x6af0ff);
    say(sakuraBoost ? '🌸⚡ رقصة الساكورا أمسكت بالبرق! اضغط هجوم لردّه بقوة +20%!' : '⚡ أمسكت بالبرق! اضغط هجوم في الجو لإعادته!', 1.25);
  };

  const releaseLightning = () => {
    if (!me.lightning || h <= 0.05 || me.dead) return false;
    const src = me.lightning.src;
    const fromSakura = !!me.lightning.fromSakura;
    const aimFoe =
      (src && !src.u.dead ? src : null) ||
      target ||
      foes.filter((f) => inFront(f, 20, -0.35)).sort((a, b) => a.position.distanceTo(P.position) - b.position.distanceTo(P.position))[0] ||
      null;
    me.lightning = null;
    me.a = { k: LIGHTNING_REV, t: 0, prev: 0 };
    if (aimFoe) face2(aimFoe);
    const startPos = P.position.clone().setY(P.position.y + 1.5);
    const endPos = aimFoe
      ? aimFoe.position.clone().setY(aimFoe.position.y + 1.2 * aimFoe.scale.y)
      : P.position.clone().addScaledVector(fwd(), 8).setY(P.position.y + 1.2);
    spawnLightningBolt(startPos, endPos, fromSakura ? 0xffa6e8 : 0x76f6ff);
    burst(endPos, 2200, 0.16, fromSakura ? 0xffb2e0 : 0x6ef4ff);
    sound(140, 0.35);
    if (aimFoe && !aimFoe.u.dead && aimFoe.position.distanceTo(P.position) < 21) {
      const u = aimFoe.u;
      const lmMul = (has('lightning_master') ? 1.4 : 1) * (hasRelic('storm_caller') ? 1.2 : 1) * (fromSakura ? 1.2 : 1);
      u.shock = 2.6 * (has('lightning_master') ? 1.3 : 1);
      u.hurt = 1.25;
      u.staggerKind = 'shock';
      if (u.shieldUp) {
        u.shieldBroken = Math.max(u.shieldBroken || 0, 5.5);
        u.shieldUp = false;
      }
      u.a = null;
      u.queue = [];
      u.st = 'chase';
      if (u.type === HAYATE_ID) {
        const ex = stepHayateThunderExchange(!!u.hayateThunderExchangePending, u.phase);
        u.hayateThunderExchangePending = ex.nextPending;
        if (ex.outcome === 'enemy_counter_bolt') {
          // 1st reversal: Hayate resists full shock and redirects a faster counter bolt onto the player
          u.shock = 0;
          u.hurt = 0.28;
          dmg(aimFoe, 24 * power() * lmMul, 22 * lmMul, false, { allowBroken: true });
          const tx = P.position.x;
          const tz = P.position.z;
          spawnBoltStrike(aimFoe, tx, groundY(tx, tz), tz, 2.85, 0.78);
          spawnLightningBolt(aimFoe.position.clone().setY(aimFoe.position.y + 1.6), P.position.clone().setY(P.position.y + 1.4), 0x80f6ff);
          opening(aimFoe, '⚡ هاياتي يردّ الصاعقة عليك بسرعة! اقفز ورُدّها ثانيةً!', 'lightning');
        } else {
          // 2nd reversal («تبادل الرعد»): shocks Hayate heavily and breaks posture for Deathblow
          if (ex.phase3BoltReversedGain) u.hayatePhase3BoltReversed = true;
          u.shock = 3.2 * (has('lightning_master') ? 1.3 : 1);
          u.hurt = 1.5;
          dmg(aimFoe, 72 * power() * lmMul, 75 * lmMul, false, { allowBroken: true });
          inflictFoeStatus(aimFoe, 'lightning', 140, { forceShock: true });
          if (u.po < 100 && !u.dead) {
            u.po = 100;
            broke(u);
          }
          opening(aimFoe, '⚡⚡ تبادل الرعد! انكسر اتزان هاياتي — نفّذ الضربة القاضية!', 'lightning');
        }
      } else if (u.type === KAGE_ID && u.phase >= 3) {
        const kEx = stepKageEclipseLightning(!!u.kageEclipseLightningPending, u.phase);
        u.kageEclipseLightningPending = kEx.nextPending;
        if (kEx.outcome === 'enemy_counter_bolt') {
          u.shock = 0;
          u.hurt = 0.28;
          dmg(aimFoe, 24 * power() * lmMul, 24 * lmMul, false, { allowBroken: true });
          const tx = P.position.x;
          const tz = P.position.z;
          spawnBoltStrike(aimFoe, tx, groundY(tx, tz), tz, 2.85, 0.78);
          spawnLightningBolt(aimFoe.position.clone().setY(aimFoe.position.y + 1.6), P.position.clone().setY(P.position.y + 1.4), 0xff5a68);
          opening(aimFoe, '⚡ خسوف الذكريات! كاغي يعكس صاعقة هاياتي عليك — اقفز ورُدّها ثانيةً!', 'lightning');
        } else {
          u.shock = 3.0 * (has('lightning_master') ? 1.3 : 1);
          u.hurt = 1.5;
          dmg(aimFoe, 72 * power() * lmMul, 75 * lmMul, false, { allowBroken: true });
          inflictFoeStatus(aimFoe, 'lightning', 140, { forceShock: true });
          if (u.po < 100 && !u.dead) {
            u.po = 100;
            broke(u);
          }
          opening(aimFoe, '⚡⚡ كسرت صاعقة الخسوف! انكسر اتزان الشوغون كاغي!', 'lightning');
        }
      } else {
        dmg(aimFoe, 68 * power() * lmMul, 65 * lmMul, false, { allowBroken: true });
        inflictFoeStatus(aimFoe, 'lightning', 140, { forceShock: true });
        if (u.type === SUIGETSU_ID) {
          u.suigetsuLightningReversed = true;
          opening(aimFoe, '⚡ ردّيت الصاعقة! ضعف اتزان سويغيتسو ×2 في المرحلة 3!', 'lightning');
        } else {
          opening(aimFoe, u.broken > 0 ? '⚡ ارتداد البرق على هدف مكشوف — نفّذ الضربة القاضية!' : fromSakura ? '🌸⚡ عكس برق الساكورا! العدو مصعوق — اهجم!' : '⚡ ارتداد البرق! العدو مصعوق — اهجم!', 'lightning');
        }
      }
      recordDrillEvent('lightning');
    } else {
      say(fromSakura ? '🌸⚡ أطلقت موجة برق الساكورا المرتد!' : '⚡ أطلقت موجة البرق المرتد!', 0.9);
    }
    return true;
  };

  const doSweepKick = (f: FoeMesh) => {
    if (!f || f.u.dead || me.dead) return false;
    me.sweepReady = null;
    resetSweepTracker(me);
    me.a = null;
    me.artSeq = null;
    roll = -1;
    face2(f);
    const u = f.u;
    const dx = P.position.x - f.position.x;
    const dz = P.position.z - f.position.z;
    const d = Math.hypot(dx, dz) || 1;
    if (d > 2.2) {
      const nx = f.position.x + (dx / d) * 1.45;
      const nz = f.position.z + (dz / d) * 1.45;
      if (!blocked(nx, nz, 0.35, P.position.y)) {
        P.position.x = nx;
        P.position.z = nz;
      }
    }
    vy = 4.9;
    h = Math.max(h, 0.58);
    jumpStompDone = true;
    me.actAnim = { kind: 'sweep_kick', t: 0, dur: 0.42, target: f };
    const mMul = (has('martial_root') ? 1.35 : 1) * getAirDamageMul(true, 'katana');
    u.hurt = Math.max(u.hurt, 1.0);
    u.staggerKind = 'sweep';
    u.a = null;
    u.queue = [];
    dmg(f, 18 * power() * mMul, 42 * mMul, false, { allowBroken: true });
    burst(f.position.clone().setY(f.position.y + 1.25 * f.scale.y), 1150, 0.12, 0xffd27a);
    opening(f, u.broken > 0 ? 'ركلة كاسحة على هدف مكشوف — نفّذ الضربة القاضية!' : 'ركلة كاسحة! اضغط هجوم للرد', 'sweep');
    recordDrillEvent('sweep');
    return true;
  };

  const doHeadStomp = (f: FoeMesh) => {
    if (!f || f.u.dead || me.dead || jumpStompDone) return false;
    jumpStompDone = true;
    me.a = null;
    me.artSeq = null;
    face2(f);
    vy = 5.4;
    h = Math.max(h, 0.65);
    me.actAnim = { kind: 'head_stomp', t: 0, dur: 0.32, target: f };
    const aMul = getAirDamageMul(true, 'katana');
    dmg(f, 8 * power() * aMul, 16 * aMul, false, { allowBroken: true });
    f.u.flinch = Math.max(f.u.flinch, 0.25);
    burst(f.position.clone().setY(f.position.y + 1.65 * f.scale.y), 980, 0.08, 0xe8edf5);
    say('ارتداد قفزي على الخصم! هاجم في الجو', 0.75);
    return true;
  };

  const findAntiAirTarget = (): FoeMesh | null => {
    if (!has('anti_air_deathblow') || h <= 0.35 || me.dead || me.stun > 0 || move || roll >= 0) return null;
    if (me.a && me.a.k.kill) return null;
    let best: FoeMesh | null = null;
    let bestD = 4.6;
    for (const f of foes) {
      const u = f.u;
      if (u.dead || u.y.boss || !u.y.antiAir || (u.ally && u.ally > 0)) continue;
      if ((u.jumpY || 0) <= 0.35) continue;
      const dXZ = Math.hypot(f.position.x - P.position.x, f.position.z - P.position.z);
      const dY = Math.abs(f.position.y - P.position.y);
      if (dXZ <= bestD && dY <= 2.4 && inFront(f, 4.6, -0.1)) {
        bestD = dXZ;
        best = f;
      }
    }
    return best;
  };

  const executeAntiAirDeathblow = (v: FoeMesh): boolean => {
    if (!v || v.u.dead || !v.u.y.antiAir || v.u.y.boss) return false;
    guardUp();
    setSneak(false);
    roll = -1;
    me.artSeq = null;
    me.sweepReady = null;
    resetSweepTracker(me);
    me.shadowFallReady = null;
    face2(v);
    v.u.a = null;
    v.u.queue = [];
    v.u.jumpVy = 0;
    v.u.broken = 3;
    const dx = P.position.x - v.position.x;
    const dz = P.position.z - v.position.z;
    const d = Math.hypot(dx, dz) || 1;
    travel(v.position.x + (dx / d) * 1.1, Math.max(0, v.position.y), v.position.z + (dz / d) * 1.1, 0.24, 0.25);
    vy = 1.6;
    me.actAnim = { kind: 'anti_air', t: 0, dur: 0.45, target: v };
    me.a = { k: ANTI_AIR_DEATH, t: 0, prev: 0, victim: v, antiAir: true, fromAir: true };
    antiAirVictim = null;
    spawnSlashWave(v.position.clone().setY(v.position.y + 1.2), 2.8, 0xff2828, 1.0);
    burst(v.position.clone().setY(v.position.y + 1.3), 180, 0.14, 0xff2828);
    sound(190, 0.24);
    say('忍 ضربة قاضية مضادة للجو!', 1.4);
    return true;
  };

  const triggerShadowfall = (lv: number): boolean => {
    me.shadowFallReady = null;
    guardUp();
    setSneak(false);
    const e = target || near();
    if (e && e.position.distanceTo(P.position) < 6.5) face2(e);
    vy = Math.min(vy, -9.2);
    me.a = {
      k: { ...ART_MOVES.shadowVault, dm: 30 + lv * 7, po: 40 + lv * 8 },
      t: 0,
      prev: 0,
      artId: 'shadowrush',
      artLv: lv,
      pierce: 0.6,
      noBounce: true,
      shockwave: true,
      fromAir: true,
      plungeSlam: true,
      shadowFall: true,
      hitSet: new Set(),
    };
    me.artSeq = null;
    spawnSlashWave(P.position, 2.3, 0x9cb4ff, 0.9);
    sound(760, 0.16);
    say('سقوط الظل (Shadowfall)!', 0.85);
    return true;
  };

  const counter = () => {
    const f = me.cf;
    const maxReach = has('shinobi_step') ? 5.6 : 4.5;
    if (!(me.counter > 0) || !f || f.u.dead || me.dead || me.stun > 0 || f.position.distanceTo(P.position) > maxReach) return false;
    me.counter = 0;
    me.actAnim = null;
    me.artSeq = null;
    guardUp();
    roll = -1;
    face2(f);
    if (has('riposte_fang')) me.po = Math.max(0, me.po - 12);
    const chainBonus = me.deflectChain >= 2 ? 1 + Math.min(0.45, (me.deflectChain - 1) * 0.15) : 1;
    const fangBonus = (has('riposte_fang') ? 1.3 : 1) * (hasRelic('mb_north') ? 1.15 : 1) * (hasRelic('rare_oni_hollow') ? 1.18 : 1);
    const baseMove =
      me.counterKind === 'mikiri'
        ? COUNTER_MIKIRI
        : me.counterKind === 'sweep'
          ? COUNTER_SWEEP
          : COUNTER;
    me.a = {
      k: {
        ...baseMove,
        dm: Math.round(baseMove.dm * fangBonus * chainBonus),
        po: Math.round(baseMove.po * fangBonus),
        lunge: f.position.distanceTo(P.position) > 1.7 ? (baseMove.lunge || 8) + (has('shinobi_step') ? 3 : 0) : 0,
      },
      t: 0,
      prev: 0,
      pierce: has('riposte_fang') ? 0.55 : 0.2,
      noBounce: true,
      hitSet: new Set(),
    };
    spawnSlashWave(P.position, 2.2, me.counterKind === 'mikiri' ? 0xff7040 : 0xffd86e, 1.1);
    sound(me.counterKind === 'mikiri' ? 1850 : me.counterKind === 'sweep' ? 1400 : 1600, 0.14);
    return true;
  };
  const busy = (f: FoeMesh) => foes.some((o) => o !== f && !o.u.dead && o.u.a && o.u.a.t < o.u.a.k.w && o.position.distanceTo(f.position) < 7);

  function findPrey(): FoeMesh | null {
    const p = P.position;
    return (
      foes.find((f) => {
        const u = f.u;
        if (u.dead || u.y.boss || (u.ally && u.ally > 0) || u.broken > 0) return false;
        const turned = (u.turnedBackT || 0) > 0;
        if (u.st === 'chase' && !turned) return false;
        const dx = p.x - f.position.x;
        const dz = p.z - f.position.z;
        const d = Math.hypot(dx, dz);
        const up = p.y - f.position.y;
        if (up > 1.2) return d < (up > 2 ? 4.5 : 2);
        return d < (turned ? 2.85 : 2.2) && Math.cos(Math.atan2(dx, dz) - f.rotation.y) < (turned ? -0.1 : -0.35);
      }) || null
    );
  }

  function swapNinjutsu() {
    if (paused) return;
    if (me.ninjutsuReady) {
      say('لا يمكن تبديل النينجوتسو أثناء نافذة التفعيل!', 0.9);
      return;
    }
    const list = unlockedNinjutsuList(sv);
    if (!list.length) {
      say('افتح تقنية نينجوتسو من قائمة التقنيات أو بهزيمة الزعماء', 1.1);
      return;
    }
    const next = nextUnlockedNinjutsu(sv);
    if (!next || !equipNinjutsu(sv, next).ok) return;
    persist();
    hud();
    const def = NINJUTSU_MAP[next];
    sound(820, 0.09);
    say(`${def.kanji} نينجوتسو: ${def.name} (⚡${def.cost})`, 1.1);
  }

  function executeNinjutsu(): boolean {
    const ready = me.ninjutsuReady;
    if (!ready || me.dead || me.stun > 0 || move || heal > 0 || roll >= 0) return false;
    const nid = ready.nid;
    if ((!hasNinjutsu(sv, nid) && !isNinjutsuUnlocked(sv, nid)) || !ready.eligible.includes(nid)) {
      me.ninjutsuReady = null;
      return false;
    }
    const f = ready.f;
    const def = NINJUTSU_MAP[nid];
    if (!f || !f.visible || f.position.distanceTo(P.position) > 6.5) {
      me.ninjutsuReady = null;
      return false;
    }
    if (nid === 'puppeteer' && (!f.u.dead || !isPuppeteerEligible(f))) {
      me.ninjutsuReady = null;
      say('هذا العدو غير مؤهل لتقنية الدمية!', 1.0);
      return false;
    }
    if (nid === 'bestowal' && me.bestowalBlade > BESTOWAL_DUR - 1.5) {
      me.ninjutsuReady = null;
      say('纏 نصل الدم الموهوب مفعّل بالكامل بالفعل!', 0.95);
      return false;
    }
    if (arenaSession?.mode !== 'training' && spirit < def.cost) {
      flashSpDeny('kill');
      say(`رموز أرواح غير كافية (${spirit}/${def.cost} مطلوبة لـ${def.name})`, 1.1);
      return false;
    }
    // Lock single consumption before charging resources
    me.ninjutsuReady = null;
    if (me.a && me.a.k.kill) me.a.ninjutsuConsumed = true;
    observeCombatPattern('ninjutsu', null, { moveKey: nid });
    spendEmblems(def.cost);
    guardUp();
    me.a = null;
    me.artSeq = null;
    me.actAnim = { kind: 'ninjutsu', t: 0, dur: 0.36, target: f };
    if (nid === 'bloodsmoke') {
      spawnSmokeZone(f.position.x, f.position.y, f.position.z, BLOODSMOKE_RAD, BLOODSMOKE_DUR);
      if (h <= 0.12 && !swim) setSneak(true);
      foes.forEach((o) => {
        if (o.u.dead || (o.u.ally && o.u.ally > 0) || o.position.distanceTo(f.position) >= BLOODSMOKE_RAD + 1.5) return;
        if (o.u.type === TAKESHI_ID) {
          // Protocol §19.7: Bloodsmoke breaks Takeshi's LOS for 1.5s, once per phase (never instant-kills)
          if (o.u.takeshiSmokePhase !== o.u.phase) {
            o.u.takeshiSmokePhase = o.u.phase;
            o.u.takeshiSmokeBlindT = TAKESHI_SMOKE_BLIND_DUR;
            o.u.a = null;
            o.u.queue = [];
            say('الدخان حجب رؤية تاكيشي لثانية ونصف!', 1.2);
          } else {
            say('تاكيشي يرى من خلال الدخان في هذه المرحلة!', 1.0);
          }
          return;
        }
        if (o.u.type === GORO_ID) {
          // Protocol §19.7: Bloodsmoke breaks Goro's LOS for 1.5s, once per phase (never instant-kills)
          if (o.u.goroSmokePhase !== o.u.phase) {
            o.u.goroSmokePhase = o.u.phase;
            o.u.goroSmokeBlindT = GORO_SMOKE_BLIND_DUR;
            o.u.a = null;
            o.u.queue = [];
            say('الدخان حجب رؤية غورو لثانية ونصف!', 1.2);
          } else {
            say('غورو يرى من خلال الدخان في هذه المرحلة!', 1.0);
          }
          return;
        }
        if (o.u.type === KUROGANE_ID) {
          // Protocol §19.7: Bloodsmoke breaks Kurogane's LOS for 1.5s, once per phase (never instant-kills)
          if (o.u.kuroganeSmokePhase !== o.u.phase) {
            o.u.kuroganeSmokePhase = o.u.phase;
            o.u.kuroganeSmokeBlindT = KUROGANE_SMOKE_BLIND_DUR;
            o.u.a = null;
            o.u.queue = [];
            say('الدخان حجب رؤية كوروغانيه لثانية ونصف!', 1.2);
          } else {
            say('كوروغانيه يرى من خلال الدخان في هذه المرحلة!', 1.0);
          }
          return;
        }
        if (o.u.type === SUIGETSU_ID) {
          // Protocol §19.7: Bloodsmoke breaks Suigetsu's LOS for 1.5s, once per phase (never instant-kills)
          if (o.u.suigetsuSmokePhase !== o.u.phase) {
            o.u.suigetsuSmokePhase = o.u.phase;
            o.u.suigetsuSmokeBlindT = SUIGETSU_SMOKE_BLIND_DUR;
            o.u.a = null;
            o.u.queue = [];
            say('الدخان حجب رؤية سويغيتسو لثانية ونصف!', 1.2);
          } else {
            say('سويغيتسو يرى من خلال الدخان في هذه المرحلة!', 1.0);
          }
          return;
        }
        if (o.u.type === KAIEN_ID) {
          // Protocol §19.7: Bloodsmoke breaks Kaien's LOS for 1.5s, once per phase (never instant-kills)
          if (o.u.kaienSmokePhase !== o.u.phase) {
            o.u.kaienSmokePhase = o.u.phase;
            o.u.kaienSmokeBlindT = KAIEN_SMOKE_BLIND_DUR;
            o.u.a = null;
            o.u.queue = [];
            say('الدخان حجب رؤية أميرال المدّ كايين لثانية ونصف!', 1.2);
          } else {
            say('أميرال المدّ كايين يرى من خلال الدخان في هذه المرحلة!', 1.0);
          }
          return;
        }
        if (o.u.type === SHINOBU_ID) {
          // Protocol §19.7: Bloodsmoke breaks Shinobu's LOS for 1.5s, once per phase (never instant-kills)
          if (o.u.shinobuSmokePhase !== o.u.phase) {
            o.u.shinobuSmokePhase = o.u.phase;
            o.u.shinobuSmokeBlindT = SHINOBU_SMOKE_BLIND_DUR;
            o.u.a = null;
            o.u.queue = [];
            say('الدخان حجب رؤية شينوبو لثانية ونصف!', 1.2);
          } else {
            say('شينوبو ترى من خلال الدخان في هذه المرحلة!', 1.0);
          }
          return;
        }
        if (o.u.type === HOMURA_ID) {
          // Protocol §19.7: Bloodsmoke breaks Homura's LOS for 1.5s, once per phase (never instant-kills)
          if (o.u.homuraSmokePhase !== o.u.phase) {
            o.u.homuraSmokePhase = o.u.phase;
            o.u.homuraSmokeBlindT = HOMURA_SMOKE_BLIND_DUR;
            o.u.a = null;
            o.u.aimKind = undefined;
            if (o.u.aimLine) o.u.aimLine.visible = false;
            o.u.queue = [];
            say('الدخان حجب رؤية هومورا لثانية ونصف!', 1.2);
          } else {
            say('هومورا يرى من خلال الدخان في هذه المرحلة!', 1.0);
          }
          return;
        }
        if (o.u.type === HAYATE_ID) {
          // Protocol §19.7: Bloodsmoke breaks Hayate's LOS for 1.5s, once per phase (never instant-kills)
          if (o.u.hayateSmokePhase !== o.u.phase) {
            o.u.hayateSmokePhase = o.u.phase;
            o.u.hayateSmokeBlindT = HAYATE_SMOKE_BLIND_DUR;
            o.u.a = null;
            o.u.aimKind = undefined;
            if (o.u.aimLine) o.u.aimLine.visible = false;
            o.u.queue = [];
            say('الدخان حجب رؤية هاياتي لثانية ونصف!', 1.2);
          } else {
            say('هاياتي يرى من خلال الدخان في هذه المرحلة!', 1.0);
          }
          return;
        }
        if (o.u.type === OBORO_ID) {
          // Protocol §19.7: Bloodsmoke breaks Oboro's LOS for 1.5s, once per phase (never instant-kills)
          if (o.u.oboroSmokePhase !== o.u.phase) {
            o.u.oboroSmokePhase = o.u.phase;
            o.u.oboroSmokeBlindT = OBORO_SMOKE_BLIND_DUR;
            o.u.a = null;
            o.u.aimKind = undefined;
            if (o.u.aimLine) o.u.aimLine.visible = false;
            o.u.queue = [];
            say('الدخان حجب رؤية أوبورو لثانية ونصف!', 1.2);
          } else {
            say('أوبورو يرى من خلال الدخان في هذه المرحلة!', 1.0);
          }
          return;
        }
        if (o.u.type === KAGE_ID) {
          // Protocol §19.7: Bloodsmoke breaks Kage's LOS for 1.5s, once per phase (never instant-kills)
          if (o.u.kageSmokePhase !== o.u.phase) {
            o.u.kageSmokePhase = o.u.phase;
            o.u.kageSmokeBlindT = KAGE_SMOKE_BLIND_DUR;
            o.u.a = null;
            o.u.aimKind = undefined;
            if (o.u.aimLine) o.u.aimLine.visible = false;
            o.u.queue = [];
            say('الدخان حجب رؤية الشوغون كاغي لثانية ونصف!', 1.2);
          } else {
            say('الشوغون كاغي يرى من خلال الدخان في هذه المرحلة!', 1.0);
          }
          return;
        }
        if (!o.u.y.boss) {
          o.u.st = 'sus';
          o.u.alert = 0.15;
          o.u.lost = 0;
          o.u.a = null;
          o.u.aimKind = undefined;
          o.u.queue = [];
          o.u.hurt = Math.max(o.u.hurt, 1.5);
        }
      });
      if (target && target.position.distanceTo(f.position) < BLOODSMOKE_RAD + 2.0) lock(null);
      sound(240, 0.45);
      say(`血 سحابة الدخان الدموي (${BLOODSMOKE_DUR}ث)! اختفيت داخل الدخان`, 2.0);
    } else if (nid === 'puppeteer') {
      setSneak(false);
      const u = f.u;
      u.dead = false;
      f.visible = true;
      u.puppeteerUsed = true;
      u.puppeteerRise = 0.65;
      u.b.rotation.x = -1.25;
      u.hp = Math.max(60, Math.round(u.y.hp * 0.85));
      u.po = 0;
      u.broken = 0;
      u.hurt = 0;
      u.shock = 0;
      u.staggerKind = undefined;
      u.a = null;
      u.aimKind = undefined;
      u.queue = [];
      u.ally = PUPPETEER_DUR;
      u.allyMax = PUPPETEER_DUR;
      u.allyCd = 0.5;
      u.st = 'chase';
      u.sw.visible = u.type !== 'beast_wolf';
      if (u.sw2) u.sw2.visible = true;
      u.sign.visible = true;
      u.sign.material = ALLY_SIGN;
      if (target === f) lock(null);
      spawnSlashWave(f.position, 2.8, 0x46d8c0, 0.95);
      burst(f.position.clone().setY(f.position.y + 1.2), 920, 0.14, 0x46d8c0);
      sound(520, 0.32);
      say(`傀 تقنية الدمية! سيقاتل معك حليفًا ${PUPPETEER_DUR} ثانية`, 2.2);
    } else if (nid === 'bestowal') {
      setSneak(false);
      me.bestowalBlade = BESTOWAL_DUR;
      spawnSlashWave(P.position, 3.2, 0xd82034, 1.1);
      burst(P.position.clone().setY(P.position.y + 1.2), 580, 0.15, 0xd82034);
      sound(320, 0.28);
      say(`纏 نصل الدم الموهوب! مدى أطول وامتصاص صحة ${BESTOWAL_DUR}ث`, 2.2);
    }
    hud();
    return true;
  }

  function assassinate() {
    if (antiAirVictim && executeAntiAirDeathblow(antiAirVictim)) return true;
    if (
      me.ninjutsuReady &&
      (!me.a || (me.a.k.kill && !me.a.ninjutsuConsumed && me.a.t >= me.a.k.w + 0.16)) &&
      executeNinjutsu()
    ) {
      return true;
    }
    const v = prey;
    if (!v || me.dead || move || me.a || heal > 0 || roll >= 0) return false;
    if (v.u.type === 'dual') sv.bladeStealthHit = true;
    const air = P.position.y - v.position.y > 1.2;
    const isStealthChunk = !!((v.u.y.elite || v.u.y.miniBoss) && (v.u.lives || 1) <= 1 && v.u.hp > v.u.y.hp * 0.55);
    setSneak(false);
    face2(v);
    v.u.broken = 3;
    v.u.a = null;
    if (air) travel(v.position.x, v.position.y, v.position.z, 0.35, 0.5);
    me.a = { k: DEATH, t: 0, prev: 0, victim: v, stealthChunk: isStealthChunk };
    prey = null;
    return true;
  }

  function swapCombatArt() {
    if (paused) return;
    const slots = sanitizeCombatArtSlots(sv);
    if (slots.length < 2) return;
    sv.artCur = ((sv.artCur || 0) + 1) % slots.length;
    persist();
    hud();
    const def = COMBAT_ART_MAP[activeArtId()];
    sound(740, 0.08);
    say(`تقنية السيف: ${def.name} (م${artLevel(sv, def.id)})`, 1.1);
  }

  const toDragonFangTargetInfo = (f: FoeMesh): DragonFangTargetInfo => {
    const y = f.u.y;
    const tac = bossTac(f.u.type);
    return {
      x: f.position.x,
      y: f.position.y,
      z: f.position.z,
      rotY: f.rotation.y,
      scale: f.scale.x || 1,
      dead: !!f.u.dead,
      ally: !!(f.u.ally && f.u.ally > 0),
      type: f.u.type,
      isBoss: !!y.boss,
      isMainBoss: !!y.mainBoss,
      isMiniBoss: !!y.miniBoss,
      broken: f.u.broken || 0,
      hurt: f.u.hurt || 0,
      shock: f.u.shock || 0,
      peril: f.u.a?.k.peril || 0,
      phase: f.u.phase || 1,
      armorTag: !!tac?.armorTag,
      isGuarding: !!(!f.u.a && !f.u.broken && !f.u.hurt && !f.u.shock && y.guard > 0),
      shieldUp: !!f.u.shieldUp && (f.u.shieldBroken || 0) <= 0,
    };
  };

  const getDragonFangBounds = (f: FoeMesh | null): readonly [number, number, number, number] | null =>
    arenaSession
      ? [ARENA_X - ARENA_R + 0.45, ARENA_X + ARENA_R - 0.45, ARENA_Z - ARENA_R + 0.45, ARENA_Z + ARENA_R - 0.45]
      : f?.u.y.arena || null;

  function useCombatArt(opts?: { charged?: boolean; fromCharge?: boolean }): boolean {
    if (me.dead || move || ledge || climb || me.mistStance || me.lightning || me.umbrella || me.dragonFangState?.wrap?.active || isBossPhaseTransitionActive()) return false;
    // Allow chaining directly into Shadowfall after Shadowrush vault even mid-air
    if (me.shadowFallReady && h > 0.1 && (!me.a || !me.a.k.kill) && me.stun <= 0 && roll < 0 && !tool && isCombatArtUnlocked(sv, 'shadowrush')) {
      return triggerShadowfall(me.shadowFallReady.lv);
    }
    const canAirArtCancel = !!(h > 0.1 && me.a && !me.a.k.kill && !me.a.artId && me.a.t >= me.a.k.w + me.a.k.a * 0.45);
    if (me.stun > 0 || heal > 0 || roll >= 0 || (me.a && !canAirArtCancel) || tool) {
      if (me.stun <= 0.18 && heal <= 0.18 && (roll < 0 || roll >= 0.78) && (!me.a || !me.a.k.kill)) {
        artQ = 0.15;
      }
      return false;
    }
    artQ = 0;
    const id = activeArtId();
    const unlocked = isCombatArtUnlocked(sv, id);
    const lv = Math.max(0, artLevel(sv, id));
    const def = COMBAT_ART_MAP[id];
    if (!def) return false;

    const e = target && !target.u.dead && !(target.u.ally && target.u.ally > 0) ? target : near();
    const dfCheck =
      id === 'dragon_fang'
        ? validateDragonFangStart(P.position, e ? toDragonFangTargetInfo(e) : null, blocked, getDragonFangBounds(e))
        : undefined;
    const startCheck = canStartCombatArtEmblemCheck({
      sv,
      def,
      unlocked,
      lv,
      h,
      spirit,
      stam,
      isTraining: arenaSession?.mode === 'training',
      dragonFangCheck: dfCheck,
    });
    if (!startCheck.ok) {
      if (id !== 'dragon_fang' && !startCheck.reason?.includes('طاقة')) {
        if (arenaSession?.mode !== 'training' && spirit < def.cost) flashSpDeny('art');
      } else if (arenaSession?.mode !== 'training' && spirit < def.cost) {
        flashSpDeny('art');
      }
      if (startCheck.reason && !startCheck.reason.includes('طاقة')) say(startCheck.reason, 1.1);
      return false;
    }
    if (canAirArtCancel) {
      me.a = null;
      me.artSeq = null;
    }
    me.dragonFangState = null;
    const isAirStart = h > 0.1;
    // Deduct Spirit Emblems once upon valid start (0 deducted if pre-check failed)
    spendEmblems(startCheck.costToSpend);
    stam = Math.max(0, stam - def.stamina);
    rest = 0.75;
    setSneak(false);
    guardUp();
    me.counter = 0;
    if (e && e.position.distanceTo(P.position) < (id === 'dragon_flash' ? 20 : id === 'nightjar_slash' || id === 'dragon_fang' ? 12 : 6.5)) face2(e);

    if (id === 'whirlwind') {
      if (isAirStart) vy = Math.max(vy, 2.0);
      const r = 2.9 + (lv - 1) * 0.35;
      const p = 0.45 + (lv - 1) * 0.1;
      me.a = {
        k: { ...ART_MOVES.whirlwind1, dm: 18 + lv * 4, po: 22 + lv * 5 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: p,
        aoe: r,
        fromAir: isAirStart,
        hitSet: new Set(),
      };
      me.artSeq =
        lv >= 2
          ? {
              id,
              lv,
              queue: [{ k: { ...ART_MOVES.whirlwind2, dm: 16 + lv * 4, po: 20 + lv * 4 }, pierce: p, noBounce: true, aoe: r, fromAir: isAirStart }],
            }
          : null;
      sound(520, 0.16);
      if (isAirStart) say('زوبعة الفجر الجوية!', 0.75);
    } else if (id === 'ichimonji') {
      const clearPo = 30 + (lv - 1) * 15;
      me.po = Math.max(0, me.po - clearPo);
      me.a = {
        k: { ...ART_MOVES.ichimonji1, dm: 24 + lv * 6, po: 46 + lv * 10 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.35 + (lv - 1) * 0.1,
        shockwave: true,
        hitSet: new Set(),
      };
      me.artSeq =
        lv >= 2
          ? {
              id,
              lv,
              queue: [
                {
                  k: { ...ART_MOVES.ichimonji2, dm: 22 + lv * 5, po: 40 + lv * 9 },
                  pierce: 0.45,
                  noBounce: true,
                  shockwave: true,
                },
              ],
            }
          : null;
      sound(260, 0.18);
    } else if (id === 'floating_passage') {
      const hits = 4 + lv; // 5 @ lv1, 6 @ lv2, 7 @ lv3
      const steps = Array.from({ length: hits - 1 }, (_, i) => ({
        k: { ...ART_MOVES.passageStep(i + 1), dm: 9 + lv * 2, po: 12 + lv * 3 },
        pierce: 0.25 + (lv - 1) * 0.08,
        noBounce: true,
      }));
      steps.push({
        k: { ...ART_MOVES.passageFinisher, dm: 18 + lv * 4, po: 24 + lv * 5 },
        pierce: 0.4,
        noBounce: true,
      });
      me.a = {
        k: { ...ART_MOVES.passageStep(0), dm: 9 + lv * 2, po: 12 + lv * 3 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.25 + (lv - 1) * 0.08,
        hitSet: new Set(),
      };
      me.artSeq = { id, lv, queue: steps };
      sound(920, 0.12);
    } else if (id === 'diving_swallow') {
      if (h <= 0.12) {
        vy = 5.6;
        h = 0.08;
      } else {
        vy = Math.max(vy, 2.2);
      }
      me.a = {
        k: { ...ART_MOVES.swallowPlunge, dm: 28 + lv * 7, po: 42 + lv * 8 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.45,
        aoe: 2.7 + (lv - 1) * 0.35,
        shockwave: true,
        fromAir: true,
        plungeSlam: true,
        hitSet: new Set(),
      };
      me.artSeq = null;
      sound(680, 0.18);
    } else if (id === 'senpou_kick') {
      if (h <= 0.12) {
        vy = 5.1;
        h = 0.08;
      } else {
        vy = Math.max(vy, 3.0);
      }
      const mBoost = has('martial_root') ? 1.25 : 1;
      me.a = {
        k: { ...ART_MOVES.senpouKick, dm: Math.round((18 + lv * 5) * mBoost), po: Math.round((48 + lv * 10) * mBoost) },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.55,
        aoe: 2.4,
        shockwave: true,
        fromAir: true,
        hitSet: new Set(),
      };
      const monkQueue: {
        k: MoveKey;
        pierce?: number;
        noBounce?: boolean;
        fromAir?: boolean;
        plungeSlam?: boolean;
      }[] = [];
      if (lv >= 2) {
        monkQueue.push({
          k: { ...ART_MOVES.senpouKick2, dm: Math.round((20 + lv * 5) * mBoost), po: Math.round((42 + lv * 8) * mBoost) },
          pierce: 0.52,
          noBounce: true,
          fromAir: true,
        });
      }
      if (lv >= 3) {
        monkQueue.push({
          k: { ...ART_MOVES.senpouSlash, dm: Math.round((26 + lv * 6) * mBoost), po: 38 + lv * 8 },
          pierce: 0.58,
          noBounce: true,
          fromAir: true,
          plungeSlam: true,
        });
      }
      me.artSeq = monkQueue.length ? { id, lv, queue: monkQueue } : null;
      spawnSlashWave(P.position, 2.0, 0xf4c85a, 0.9);
      sound(980, 0.15);
      if (lv >= 3) say('سلسلة الراهب الأعلى (High Monk)!', 0.8);
    } else if (id === 'shadowrush') {
      me.a = {
        k: { ...ART_MOVES.shadowThrust, dm: 30 + lv * 8, po: 40 + lv * 8 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.68,
        hitSet: new Set(),
      };
      me.artSeq =
        lv >= 2
          ? {
              id,
              lv,
              queue: [
                {
                  k: { ...ART_MOVES.shadowVault, dm: 28 + lv * 7, po: 36 + lv * 7 },
                  pierce: 0.58,
                  noBounce: true,
                  shockwave: true,
                  fromAir: true,
                  plungeSlam: true,
                  shadowFall: true,
                },
              ],
            }
          : null;
      spawnSlashWave(P.position, 1.8, 0x9cb4ff, 1.0);
      sound(1120, 0.14);
    } else if (id === 'mist_guard') {
      me.mistStance = { t: 0, dur: 0.65 + (lv - 1) * 0.12, lv };
      burst(P.position.clone().setY(P.position.y + 1.1), 620, 0.04, 0xb6c8ff);
      spawnSlashWave(P.position, 1.9, 0xb6c8ff, 0.9);
      say('وقفة الضباب المرتدّة!', 0.7);
    } else if (id === 'mortal_draw') {
      if (isAirStart) vy = Math.max(vy, 2.2);
      const r = 3.8 + (lv - 1) * 0.4;
      me.a = {
        k: { ...ART_MOVES.mortal1, dm: 42 + lv * 10, po: 50 + lv * 10 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.75,
        aoe: r,
        aoeCone: -0.2,
        fromAir: isAirStart,
        hitSet: new Set(),
      };
      me.artSeq =
        lv >= 2
          ? {
              id,
              lv,
              queue: [
                {
                  k: { ...ART_MOVES.mortal2, dm: 36 + lv * 9, po: 44 + lv * 9 },
                  pierce: 0.75,
                  noBounce: true,
                  aoe: r + 0.3,
                  aoeCone: -0.25,
                  fromAir: isAirStart,
                },
              ],
            }
          : null;
      sound(180, 0.25);
      if (isAirStart) say('السحب القاتل الجوي!', 0.9);
    } else if (id === 'ashina_cross') {
      const windFast = Math.max(0.28, ART_MOVES.ashinaCross1.w - (lv - 1) * 0.04);
      me.a = {
        k: { ...ART_MOVES.ashinaCross1, w: windFast, dm: 28 + lv * 7, po: 32 + lv * 7 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        sheathe: true,
        noBounce: true,
        pierce: 0.55 + (lv - 1) * 0.08,
        aoe: 3.1 + (lv - 1) * 0.25,
        aoeCone: 0.1,
        hitSet: new Set(),
      };
      me.artSeq = {
        id,
        lv,
        queue: [
          {
            k: { ...ART_MOVES.ashinaCross2, dm: 30 + lv * 8, po: 36 + lv * 8 },
            sheathe: true,
            noBounce: true,
            pierce: 0.55 + (lv - 1) * 0.08,
            aoe: 3.2 + (lv - 1) * 0.25,
            aoeCone: 0.1,
          },
        ],
      };
      burst(P.position.clone().setY(P.position.y + 1.0), 1400, 0.03, 0xdceeff);
      sound(1240, 0.1);
      say('صليب أشينا!', 0.7);
    } else if (id === 'one_mind') {
      const prepK = { ...ART_MOVES.oneMindPrep, dm: 12 + lv * 3, po: 16 + lv * 3 };
      const queue: NonNullable<typeof me.artSeq>['queue'] = Array.from({ length: 5 }, (_, idx) => ({
        k: { ...ART_MOVES.oneMindFlurry(idx), dm: 10 + lv * 3, po: 12 + lv * 3 },
        noBounce: true,
        pierce: 0.45 + (lv - 1) * 0.06,
        aoe: 3.3,
        aoeCone: -0.1,
      }));
      queue.push({
        k: { ...ART_MOVES.oneMindFinisher, dm: 38 + lv * 10, po: 46 + lv * 10 },
        sheathe: true,
        noBounce: true,
        pierce: 0.68,
        aoe: 3.9,
        aoeCone: -0.15,
        shockwave: true,
      });
      me.a = {
        k: prepK,
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        sheathe: true,
        noBounce: true,
        pierce: 0.48,
        aoe: 3.0,
        aoeCone: 0.1,
        hitSet: new Set(),
      };
      me.artSeq = { id, lv, queue };
      burst(P.position.clone().setY(P.position.y + 1.05), 1100, 0.04, 0xffdc6e);
      sound(1080, 0.12);
      say('العقل الواحد!', 0.9);
    } else if (id === 'dragon_flash') {
      const charged = !!opts?.charged;
      const moveK = charged
        ? { ...ART_MOVES.dragonFlashCharged, dm: 42 + lv * 10, po: 50 + lv * 10 }
        : { ...ART_MOVES.dragonFlashUncharged, dm: 26 + lv * 7, po: 30 + lv * 7 };
      me.a = {
        k: moveK,
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: charged ? 0.85 : 0.6,
        aoe: charged ? 4.2 : 3.2,
        aoeCone: 0.15,
        charged,
        spawnWave: { charged, lv },
        hitSet: new Set(),
      };
      me.artSeq = null;
      sound(charged ? 220 : 420, 0.22);
      say(charged ? 'ومضة التنين المشحونة!' : 'ومضة التنين!', 0.9);
    } else if (id === 'sakura_dance') {
      vy = h <= 0.12 ? 5.6 : Math.max(vy, 3.8);
      h = Math.max(h, 0.14);
      me.a = {
        k: { ...ART_MOVES.sakura1, dm: 15 + lv * 4, po: 18 + lv * 5 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.5,
        aoe: 3.1 + (lv - 1) * 0.25,
        fromAir: true,
        spinCount: 1,
        hitSet: new Set(),
      };
      me.artSeq = {
        id,
        lv,
        queue: [
          {
            k: { ...ART_MOVES.sakura2, dm: 17 + lv * 4, po: 22 + lv * 5 },
            noBounce: true,
            pierce: 0.55,
            aoe: 3.4 + (lv - 1) * 0.25,
            fromAir: true,
            spinCount: 2,
          },
          {
            k: { ...ART_MOVES.sakura3, dm: 24 + lv * 6, po: 28 + lv * 6 },
            noBounce: true,
            pierce: 0.62,
            aoe: 3.6 + (lv - 1) * 0.25,
            fromAir: true,
            spinCount: 3,
          },
        ],
      };
      spawnSlashWave(P.position, 2.5, 0xffa6d2, 1.0);
      burst(P.position.clone().setY(P.position.y + 1.2), 780, 0.04, 0xffa6d2);
      sound(860, 0.15);
      say('رقصة الساكورا!', 0.85);
    } else if (id === 'nightjar_slash') {
      vy = isAirStart ? Math.max(vy, 2.2) : 3.4;
      h = Math.max(h, 0.1);
      me.a = {
        k: { ...ART_MOVES.nightjarFwd, dm: 20 + lv * 5, po: 24 + lv * 6 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.45,
        aoe: 2.6,
        aoeCone: 0.15,
        fromAir: true,
        flipDir: 1,
        hitSet: new Set(),
      };
      me.artSeq = null;
      sound(640, 0.12);
    } else if (id === 'nightjar_reversal') {
      vy = isAirStart ? Math.max(vy, 2.0) : 3.8;
      h = Math.max(h, 0.12);
      me.a = {
        k: { ...ART_MOVES.nightjarRev, dm: 17 + lv * 4, po: 20 + lv * 5 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.4,
        aoe: 2.8,
        aoeCone: 0.1,
        fromAir: true,
        backLunge: 13.5,
        flipDir: -1,
        hitSet: new Set(),
      };
      me.artSeq = null;
      sound(760, 0.12);
    } else if (id === 'praying_strikes' || id === 'praying_exorcism') {
      const mBoost = has('martial_root') ? 1.2 : 1;
      me.a = {
        k: {
          ...ART_MOVES.prayingPalm,
          dm: Math.round((10 + lv * 3) * mBoost),
          po: Math.round((26 + lv * 6) * mBoost),
        },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        bareHand: true,
        noBounce: true,
        pierce: 0.42,
        stage: 0,
        chainWindow: 0.05,
        hitSet: new Set(),
      };
      me.artSeq = null;
      sound(480, 0.09);
    } else if (id === 'spiral_cloud') {
      const stageQueue = [1, 2].map((hitIdx) => ({
        k: { ...ART_MOVES.spiralStep(0, hitIdx), dm: 11 + lv * 3, po: 13 + lv * 4 },
        noBounce: true,
        pierce: 0.42,
        aoe: 3.0,
        stage: 0,
        spinCount: hitIdx + 1,
        chainWindow: 0.05,
      }));
      me.a = {
        k: { ...ART_MOVES.spiralStep(0, 0), dm: 11 + lv * 3, po: 13 + lv * 4 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.42,
        aoe: 2.9,
        stage: 0,
        spinCount: 1,
        chainWindow: 0.05,
        hitSet: new Set(),
      };
      me.artSeq = { id, lv, queue: stageQueue };
      sound(820, 0.12);
      say('ممر السحاب الحلزوني · مرحلة 1!', 0.75);
    } else if (id === 'crescent_reaper') {
      me.a = {
        k: { ...ART_MOVES.crescentLow, dm: 22, po: 28 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: true,
        pierce: 0.42 + (lv - 1) * 0.06,
        aoe: 3.4,
        aoeCone: -0.25,
        stepTag: 'crescent_low',
        hitSet: new Set(),
      };
      const crQueue: NonNullable<typeof me.artSeq>['queue'] = [];
      if (lv >= 2) {
        crQueue.push({
          k: { ...ART_MOVES.crescentHigh, dm: 25, po: 32 },
          noBounce: true,
          pierce: 0.48 + (lv - 1) * 0.06,
          aoe: 3.9,
          aoeCone: -0.35,
          stepTag: 'crescent_high',
        });
      }
      if (lv >= 3) {
        crQueue.push({
          k: { ...ART_MOVES.crescentSpin, dm: 31, po: 46 },
          noBounce: true,
          pierce: 0.62,
          aoe: 4.3,
          shockwave: true,
          spinCount: 1,
          stepTag: 'crescent_spin',
        });
      }
      me.artSeq = crQueue.length ? { id, lv, queue: crQueue } : null;
      sound(620, 0.14);
      say(lv >= 3 ? 'حاصد الهلال: الدوران الكامل!' : lv >= 2 ? 'حاصد الهلال: القوس المزدوج!' : 'حاصد الهلال!', 0.75);
    } else if (id === 'heaven_splitter') {
      const launchVy = lv === 1 ? (isAirStart ? Math.max(vy, 3.0) : 5.6) : lv === 2 ? (isAirStart ? Math.max(vy, 4.2) : 7.4) : isAirStart ? Math.max(vy, 4.8) : 8.0;
      vy = launchVy;
      h = Math.max(h, 0.14);
      if (lv === 1) {
        me.a = {
          k: { ...ART_MOVES.heavenPlunge, dm: 26, po: 44 },
          t: 0,
          prev: 0,
          artId: id,
          artLv: lv,
          noBounce: true,
          pierce: 0.5,
          aoe: 2.8,
          aoeCone: -0.15,
          fromAir: true,
          plungeSlam: true,
          plungeDm: 22,
          plungePo: 38,
          shockwave: true,
          stepTag: 'heaven_plunge',
          hitSet: new Set(),
        };
        me.artSeq = null;
      } else {
        me.a = {
          k: { ...ART_MOVES.heavenAir1, dm: lv === 3 ? 19 : 18, po: 22 },
          t: 0,
          prev: 0,
          artId: id,
          artLv: lv,
          noBounce: true,
          pierce: 0.45,
          aoe: 2.9,
          aoeCone: -0.1,
          fromAir: true,
          stepTag: 'heaven_air1',
          hitSet: new Set(),
        };
        const hsQueue: NonNullable<typeof me.artSeq>['queue'] = [];
        if (lv >= 3) {
          hsQueue.push({
            k: { ...ART_MOVES.heavenAir2, dm: 22, po: 26 },
            noBounce: true,
            pierce: 0.48,
            aoe: 3.0,
            aoeCone: -0.1,
            fromAir: true,
            stepTag: 'heaven_air2',
          });
        }
        hsQueue.push({
          k: { ...ART_MOVES.heavenPlunge, dm: lv >= 3 ? 33 : 29, po: lv >= 3 ? 58 : 50 },
          noBounce: true,
          pierce: lv >= 3 ? 0.64 : 0.56,
          aoe: lv >= 3 ? 3.5 : 3.2,
          aoeCone: -0.2,
          fromAir: true,
          plungeSlam: true,
          plungeDm: lv >= 3 ? 30 : 26,
          plungePo: lv >= 3 ? 52 : 44,
          shockwave: true,
          stepTag: 'heaven_plunge',
        });
        me.artSeq = { id, lv, queue: hsQueue };
      }
      spawnSlashWave(P.position, 2.2, 0x90e0ff, 0.9);
      sound(760, 0.16);
      say(lv >= 3 ? 'شاق السماء: سقوط الأعالي!' : lv >= 2 ? 'شاق السماء: ارتقاء السماء!' : 'شاق السماء!', 0.8);
    } else if (id === 'dragon_fang' && e) {
      me.dragonFangState = {
        target: e,
        hadLock: !!(target && target === e),
        wrap: null,
      };
      me.a = {
        k: { ...ART_MOVES.dragonFangThrust1, dm: 24 + (lv - 1) * 2, po: 30 + (lv - 1) * 2 },
        t: 0,
        prev: 0,
        artId: id,
        artLv: lv,
        noBounce: false,
        pierce: 0.25,
        stepTag: 'df_thrust1',
        artTarget: e,
        hitSet: new Set(),
      };
      if (lv >= 2) {
        const dfQueue: NonNullable<typeof me.artSeq>['queue'] = [
          {
            k: { ...ART_MOVES.dragonFangWrapMove },
            noBounce: false,
            noHit: true,
            isWrapStep: true,
            stepTag: 'df_wrap',
            artTarget: e,
          },
          {
            k: { ...ART_MOVES.dragonFangThrust2, dm: 28 + (lv - 2) * 3, po: 34 + (lv - 2) * 4 },
            noBounce: false,
            pierce: 0.35,
            stepTag: 'df_thrust2',
            artTarget: e,
          },
        ];
        if (lv >= 3) {
          dfQueue.push({
            k: { ...ART_MOVES.dragonFangAscension, dm: 34, po: 44 },
            noBounce: false,
            pierce: 0.4,
            shockwave: true,
            ascensionUp: true,
            stepTag: 'df_ascension',
            artTarget: e,
          });
        }
        me.artSeq = { id, lv, queue: dfQueue };
      } else {
        me.artSeq = null;
      }
      burst(P.position.clone().setY(P.position.y + 1.0), 960, 0.04, 0xff8a65);
      sound(980, 0.14);
      say(lv >= 3 ? 'ناب التنين: الصعود!' : lv >= 2 ? 'ناب التنين: الالتفاف!' : 'ناب التنين!', 0.8);
    }
    hud();
    return true;
  }

  function pressCombatArt() {
    if (me.dead || move || ledge || climb || me.mistStance || me.lightning || paused || externalPause || titleMode) return;
    // Prevent duplicate trigger if already charging
    if (me.artCharge) return;
    // Handle input-timed chaining during active chainable Combat Arts
    if (me.a && me.a.artId && !me.a.k.kill) {
      const aid = me.a.artId;
      if (aid === 'praying_strikes' && (me.a.stage || 0) === 0 && me.a.t >= (me.a.chainWindow || 0.05)) {
        me.a.chainNext = true;
        return;
      }
      if (aid === 'praying_exorcism') {
        const st = me.a.stage || 0;
        if (st === 0 && me.a.t >= (me.a.chainWindow || 0.05)) {
          me.a.chainNext = true;
          return;
        }
        if (st === 1 && me.a.t >= (me.a.chainWindow || 0.05)) {
          me.artCharge = { id: 'praying_exorcism', t: 0, maxT: 0.55, chargedOnce: false, lv: me.a.artLv || 1 };
          me.a.chainNext = true;
          return;
        }
      }
      if (aid === 'spiral_cloud' && (me.a.stage || 0) < 2) {
        const nextStage = (me.a.stage || 0) + 1;
        if (arenaSession?.mode === 'training' || spirit >= 1) {
          me.a.chainNext = true;
          say(`متابعة ممر السحاب · مرحلة ${nextStage + 1}`, 0.55);
        } else {
          flashSpDeny('art');
          say('تحتاج 1 رمز روح لمتابعة ممر السحاب!', 0.75);
        }
        return;
      }
    }
    const id = activeArtId();
    if (!isCombatArtUnlocked(sv, id) || artLevel(sv, id) <= 0) {
      say('هذه التقنية القتالية مقفلة ولم تُكتسب بعد', 1.1);
      return;
    }
    const def = COMBAT_ART_MAP[id];
    const lv = Math.max(1, artLevel(sv, id));
    if (id === 'dragon_flash' && def && !me.a && !tool && me.stun <= 0 && heal <= 0 && roll < 0) {
      if (h > 0.1) {
        say(`${def.name}: تتطلب الوقوف على الأرض`, 0.9);
        return;
      }
      if (arenaSession?.mode !== 'training' && spirit < def.cost) {
        flashSpDeny('art');
        say(`رموز أرواح غير كافية (${spirit}/${def.cost} مطلوبة لـ${def.name})`, 1.1);
        return;
      }
      if (stam < 6) return;
      const e = target || near();
      if (e && e.position.distanceTo(P.position) < 20) face2(e);
      setSneak(false);
      guardUp();
      me.artCharge = { id: 'dragon_flash', t: 0, maxT: 0.9, chargedOnce: false, lv };
      burst(P.position.clone().setY(P.position.y + 1.0), 1020, 0.02, 0x7ef2ff);
      return;
    }
    useCombatArt();
  }

  function releaseCombatArt() {
    if (!me.artCharge) return;
    const ch = me.artCharge;
    if (!isCombatArtUnlocked(sv, ch.id) || artLevel(sv, ch.id) <= 0) {
      me.artCharge = null;
      return;
    }
    me.artCharge = null;
    const artEl = $('art');
    artEl?.classList.remove('charging');
    artEl?.style.removeProperty('--charge');
    if (ch.id === 'dragon_flash') {
      if (!me.dead && me.stun <= 0 && !move && !ledge && !climb && !tool && roll < 0 && !me.a) {
        useCombatArt({ charged: ch.t >= 0.45, fromCharge: true });
      }
    } else if (ch.id === 'praying_exorcism') {
      if (me.a && me.a.artId === 'praying_exorcism') {
        me.a.charged = ch.t >= 0.25;
        me.a.chainNext = true;
      }
    }
  }

  const isBossPhaseTransitionActive = (): boolean =>
    foes.some((fo) => !fo.u.dead && (fo.u.type === TAKESHI_ID || fo.u.type === GORO_ID) && !!fo.u.phaseTransition);

  function strike(i: number) {
    if (isBossPhaseTransitionActive()) return;
    if (me.lightning && h > 0.05 && releaseLightning()) return;
    if (me.sweepReady && h > 0.12 && doSweepKick(me.sweepReady.f)) return;
    if (i === 0 && antiAirVictim && executeAntiAirDeathblow(antiAirVictim)) return;
    if (i === 0 && me.shadowFallReady && h > 0.1 && (!me.a || !me.a.k.kill) && me.stun <= 0 && roll < 0) {
      triggerShadowfall(me.shadowFallReady.lv);
      return;
    }
    if (assassinate()) return;
    if (i === 0 && counter()) return;
    if (i === 0 && me.umbrella) {
      executeProjectedForce();
      return;
    }
    if (i === 0 && me.toolCombo && (!tool || tool.done) && !me.dead && me.stun <= 0.06 && !me.a) {
      const cb = me.toolCombo;
      me.toolCombo = null;
      me.stun = 0;
      tool = null;
      torso.rotation.x = torso.rotation.y = 0;
      const moveK = PROSTHETIC_FOLLOWUPS[cb.i] || COUNTER;
      const baseMul = has('arm_link') ? 1.25 : 1;
      const umbMul = cb.i === 5 ? 1 + Math.min(3, cb.charges || 0) * 0.42 : 1;
      const ravMul = cb.i === 6 && cb.greatRaven ? 1.35 : 1;
      const mul = baseMul * umbMul * ravMul;
      const e = cb.aim && !cb.aim.u.dead ? cb.aim : target || near();
      if (e && e.position.distanceTo(P.position) < 10) face2(e);
      setSneak(false);
      if (cb.i === 3) {
        me.flameBlade = has('arm_link') ? 11 : 8;
        me.flameAzure = !!cb.azure;
        const col = cb.azure ? 0x62e8ff : 0xff7a1a;
        spawnSlashWave(P.position, 2.7, col, 0.9);
        burst(P.position.clone().setY(P.position.y + 1.2), 280, 0.08, col);
        say(cb.azure ? 'النصل المقدس اللازوردي!' : 'النصل الحي المشتعل!', 1.2);
      } else if (cb.i === 5) {
        const isLilac = cb.formId === 'umbrella_lilac';
        const col = isLilac ? 0xc068ff : cb.formId === 'umbrella_magnet' ? 0x5aa8ff : 0xb8d4f0;
        spawnSlashWave(P.position.clone().addScaledVector(fwd(), 1.8), 2.8 + (cb.charges || 0) * 0.45, col, 1.0);
        burst(P.position.clone().addScaledVector(fwd(), 1.4).setY(P.position.y + 1.2), 420, 0.12, col);
        foes.forEach((f) => {
          if (inFront(f, 4.6 + (cb.charges || 0) * 0.5, 0.15)) {
            const isSpirit = ['terror_wraith', 'uw_spirit', 'mnk', 'rare_crypt'].includes(f.u.type);
            const spMul = isLilac && isSpirit ? 1.8 : 1;
            dmg(f, (20 + (cb.charges || 0) * 14) * baseMul * spMul, (28 + (cb.charges || 0) * 14) * baseMul * spMul, true);
            if (isLilac) inflictFoeStatus(f, 'terror', 38);
          }
        });
        say(isLilac ? 'القوة المُسقطة الليلكية!' : `القوة المُسقطة${cb.charges ? ` ×${cb.charges}` : ''}!`, 1.05);
      } else {
        say(`دمج الكاتانا: ${PROSTHETIC_TOOLS[cb.i].katanaComboName}!`, 0.9);
      }
      me.a = {
        k: { ...moveK, dm: Math.round(moveK.dm * mul), po: Math.round(moveK.po * mul) },
        t: 0,
        prev: 0,
        fromAir: h > 0.1,
        noBounce: cb.i === 2 || cb.i === 4 || cb.i === 3 || cb.i === 5 || cb.i === 6,
        pierce: cb.i === 2 ? 0.85 : cb.i === 4 || cb.i === 5 ? 0.8 : cb.i === 6 ? 0.72 : 0.45,
        hitSet: new Set(),
      };
      sound(cb.i === 2 ? 120 : cb.i === 5 ? 240 : 320, 0.18);
      hud();
      return;
    }
    if (me.dead || move || ledge || climb || me.mistStance) return;
    if (heal > 0 || me.stun > 0 || roll >= 0) {
      if (me.stun <= 0.18 && heal <= 0.18 && (roll < 0 || roll >= 0.78)) {
        strikeQ = { i, t: 0.15 };
      }
      return;
    }
    strikeQ = null;
    const v = foes.find(
      (f) => !f.u.dead && !(f.u.ally && f.u.ally > 0) && f.u.broken > 0 && f.position.distanceTo(P.position) < 3.0
    );
    if (v) {
      if (me.a && me.a.k.kill) return;
      guardUp();
      face2(v);
      const last = (v.u.y.boss || v.u.y.miniBoss) && v.u.lives === 1;
      if (h > 0.1) {
        travel(v.position.x, v.position.y, v.position.z, 0.22, 0.15);
        h = 0;
        vy = 0;
        say('ضربة قاضية جوية!', 1.2);
      }
      me.a = { k: last ? FINAL : DEATH, t: 0, prev: 0, victim: v };
      v.u.broken = 3;
      return;
    }
    if (me.a) {
      const k = me.a.k;
      if (me.a.t > k.w + k.a * 0.45 && !k.kill && !me.a.artId) me.a.next = i;
      return;
    }
    guardUp();
    setSneak(false);
    if (h > 0.1) {
      const costAir = i === 3 ? 16 : 8;
      if (stam < costAir) return;
      stam -= costAir;
      rest = 0.7;
      if (i === 3) {
        vy = Math.min(vy, -10.0);
        me.a = { k: PLUNGE_ATK, t: 0, prev: 0, fromAir: true, plungeSlam: true, hitSet: new Set() };
        me.airStep = 0;
      } else {
        const aStep = me.airChain > 0 ? me.airStep % AIR_COMBO.length : 0;
        vy = Math.max(vy, aStep === 0 ? 2.1 : 1.6);
        me.a = { k: AIR_COMBO[aStep], t: 0, prev: 0, fromAir: true, hitSet: new Set() };
        me.airStep = (aStep + 1) % AIR_COMBO.length;
        me.airChain = 0.65;
        // Flow cleanly into grounded chain if player lands right after air combo
        me.step = Math.min(2, me.airStep);
        me.chain = 0.45;
      }
      const eAir = target || near();
      if (eAir && eAir.position.distanceTo(P.position) < 5.2) face2(eAir);
      sound(i === 3 ? 210 : 340 + me.airStep * 45, 0.1);
      return;
    }
    const costSt = i === 3 ? 20 : 9;
    if (stam < costSt) return;
    stam -= costSt;
    rest = 0.7;
    const seq = has('combo4') ? [...ATK.slice(0, 3), SPIN] : ATK.slice(0, 3);
    const c = me.chain > 0 ? me.step || 0 : 0;
    let k: MoveKey;
    if (i === 3) {
      k = sprint && has('dash') ? DASH : c >= 2 && has('rise') ? RISE : ATK[3];
      me.step = 0;
    } else {
      k = seq[c % seq.length];
      me.step = (c + 1) % seq.length;
    }
    me.a = { k, t: 0, prev: 0, hitSet: new Set() };
    const e = target || near();
    if (e && e.position.distanceTo(P.position) < 4) face2(e);
    sound(180, 0.1);
  }

  function deathblow(f: FoeMesh, isStealthChunk?: boolean, fromAlly?: boolean) {
    const u = f.u;
    if (u.aiVision) interruptCallout(u.aiVision);
    const boss = u.y.boss;
    if (!fromAlly && !(arenaSession && f === arenaSession.foe)) {
      const dbRes = recordNinjutsuDeathblow(sv);
      if (dbRes.newlyAvailable.includes('bloodsmoke')) {
        say('✦ تقنية نينجوتسو متاحة للفتح: سحابة الدخان الدموي (من قائمة التقنيات)!', 2.8);
      }
    }
    burst(f.position.clone().setY(f.position.y + 1.3), 90, 0.18);
    if (isStealthChunk && !boss) {
      observeCombatPattern('backstab', f);
      u.hp = Math.max(1, Math.round(u.hp - u.y.hp * 0.48));
      addPo(u, 55 * u.y.pm);
      u.broken = 0;
      u.hurt = 1.4;
      u.st = 'chase';
      if (u.aiVision) {
        u.aiVision.alertState = 'combat';
        u.aiVision.suspicion = 1;
      }
      u.cd = 1.0;
      say(`اغتيال تسللي أضعف ${u.y.n} (-48٪ صحة)!`, 2.0);
      const nidChunk = activeNinjutsu(sv);
      if (!fromAlly && nidChunk && isNinjutsuEligible(f, nidChunk, false) && !(me.a?.k.kill && me.a.ninjutsuConsumed)) {
        me.ninjutsuReady = { f, t: 1.8, nid: nidChunk, eligible: [nidChunk] };
      }
      return;
    }
      u.lives--;
    if (u.lives > 0) {
      u.hp = u.y.hp;
      u.po = 0;
      u.broken = 0;
      u.a = null;
      u.queue = [];
      u.hurt = 1.6;
      u.phase++;
      setPhase(f);
      if (u.bossAI) onBossPhaseChange(u.bossAI, u.phase);
      u.cd = 1.6;
      const phasePt = f.position.clone().setY(f.position.y + 1.2 * f.scale.y);
      if (u.type === 'boss') {
        const isFinalPhase = u.phase >= 3;
        u.kagePerilCd = 0;
        u.kageConsecTools = 0;
        u.kageConsecToolTimer = 0;
        u.kageLastHadFeint = false;
        u.kagePostComboSpecialCd = 0;
        u.kageLastCounterId = undefined;
        u.kageEdgeComboCount = 0;
        u.kageEclipseLightningPending = false;
        if (!isFinalPhase) {
          u.kageBarrierActive = false;
          setKageBarrierVisual(false);
        }
        spawnSlashWave(f.position, isFinalPhase ? 4.8 : 4.3, isFinalPhase ? 0xff4238 : 0xffaa38, isFinalPhase ? 1.4 : 1.25);
        spawnLightningBolt(phasePt.clone().add(V(0, 3.6, 0)), phasePt, 0x76f6ff);
        burst(phasePt, isFinalPhase ? 1600 : 1200, 0.14, isFinalPhase ? 0xff5438 : 0xffaa38);
        shake = Math.max(shake, isFinalPhase ? 0.45 : 0.35);
        sound(isFinalPhase ? 75 : 95, 0.5);
        say(
          isFinalPhase
            ? 'الشوغون كاغي: المرحلة 3 — النصلان والبرق!'
            : 'الشوغون كاغي: المرحلة 2 — رمح الصاعقة!',
          2.8
        );
      } else {
        const mainP = MAIN_BOSS_MAP[u.type];
        const mbP2 = MINI_BOSS_MAP[u.type];
        const isP3 = u.phase >= 3;
        const pCol = (isP3 ? mainP?.tactics.phase3Color : mainP?.tactics.phase2Color) || mbP2?.tactics.phase2Color || 0xff7840;
        const pMsg = (isP3 ? mainP?.tactics.phase3Msg : mainP?.tactics.phase2Msg) || mbP2?.tactics.phase2Msg || u.y.n + ': المرحلة ' + u.phase;
        if (u.type === TAKESHI_ID && u.phase === 2) {
          // Cinematic Phase 1 -> Phase 2 transition: kneel -> rise -> sheath iaido -> draw dual blades
          u.phaseTransition = { t: 0, dur: TAKESHI_PHASE_TRANSITION_DUR, targetPhase: 2, openingChosen: false };
          u.specialCooldowns = {};
          u.lastSpecialId = undefined;
          u.lastWasPerilous = false;
          u.takeshiExhaustedShown = false;
          u.hurt = 0;
          u.cd = 0;
          if (u.sw2) u.sw2.visible = false; // Drawn midway through the cinematic sequence
          spawnSlashWave(f.position, 3.8, 0xff6e96, 1.05);
          burst(phasePt, 1400, 0.12, 0xff6e96);
          shake = Math.max(shake, 0.28);
          sound(112, 0.42);
          say('تاكيشي يغمد الإيايدو ويسحب النصلين القرمزيين...', 2.2);
        } else if (u.type === GORO_ID && u.phase === 2) {
          // Cinematic Phase 1 -> Phase 2 transition: pause -> lean on kanabo (exhausted) -> conscious roar -> 2-grip stance
          u.phaseTransition = { t: 0, dur: GORO_PHASE_TRANSITION_DUR, targetPhase: 2, openingChosen: false };
          u.specialCooldowns = {};
          u.lastSpecialId = undefined;
          u.lastWasPerilous = false;
          u.goroExhaustedShown = false;
          u.goroBlockOneHand = false;
          u.goroChargeYaw = undefined;
          u.goroKanaboEmbedT = 0;
          u.goroPerilCd = 0;
          u.goroConsecTools = 0;
          u.goroConsecToolTimer = 0;
          u.goroLastHadFeint = false;
          u.goroPostComboSpecialCd = 0;
          u.hurt = 0;
          u.cd = 0;
          spawnSlashWave(f.position, 4.2, 0xff6228, 1.15);
          burst(phasePt, 1450, 0.13, 0xff6228);
          shake = Math.max(shake, 0.34);
          sound(96, 0.48);
          say('غورو يتكئ على هراوته منهكاً ثم يزأر بوعيٍ غاضب...', 2.3);
        } else {
          if (u.type === SUIGETSU_ID) {
            // Preserve suigetsuLightningReversed across Phase 2 -> Phase 3 so reversing his lightning rewards P3!
            u.suigetsuPerilCd = 0;
            u.suigetsuConsecTools = 0;
            u.suigetsuConsecToolTimer = 0;
            u.suigetsuLastHadFeint = false;
            u.suigetsuPostComboSpecialCd = 0;
            u.suigetsuPostBlinkCd = 0;
          }
          if (u.type === KAIEN_ID) {
            u.kaienPerilCd = 0;
            u.kaienConsecTools = 0;
            u.kaienConsecToolTimer = 0;
            u.kaienCombosSinceFeint = 0;
            u.kaienPostComboSpecialCd = 0;
            u.kaienTideTimer = 0;
            u.kaienTideActiveT = 0;
            u.kaienTideExhaustT = 0;
            u.kaienLastCounterId = undefined;
          }
          if (u.type === SHINOBU_ID) {
            clearShinobuShadowClones();
            u.shinobuPerilCd = 0;
            u.shinobuConsecTools = 0;
            u.shinobuConsecToolTimer = 0;
            u.shinobuLastSlowTool = false;
            u.shinobuLastHadFeint = false;
            u.shinobuPostComboSpecialCd = 0;
            u.shinobuRhythmShiftsInCombo = 0;
            u.shinobuComboPoisonAccum = 0;
            u.shinobuJustVanishedT = 0;
            u.shinobuLastBlinked = false;
            u.shinobuLastCounterId = undefined;
          }
          if (u.type === HOMURA_ID) {
            u.homuraPerilCd = 0;
            u.homuraConsecTools = 0;
            u.homuraConsecToolTimer = 0;
            u.homuraLastHadFeint = false;
            u.homuraPostComboSpecialCd = 0;
            u.homuraBladeHeat = 0;
            u.homuraCoolTimer = 0;
            u.homuraLastCounterId = undefined;
          }
          if (u.type === HAYATE_ID) {
            u.hayatePerilCd = 0;
            u.hayateConsecTools = 0;
            u.hayateConsecToolTimer = 0;
            u.hayateLastHadFeint = false;
            u.hayatePostComboSpecialCd = 0;
            u.hayateLastCounterId = undefined;
            u.hayateThunderExchangePending = false;
          }
          if (u.type === OBORO_ID) {
            u.oboroPerilCd = 0;
            u.oboroConsecTools = 0;
            u.oboroConsecToolTimer = 0;
            u.oboroLastHadFeint = false;
            u.oboroPostComboSpecialCd = 0;
            u.oboroLastCounterId = undefined;
            u.oboroJustReappearedT = 0;
            const litNow = countLitOboroTorches();
            u.oboroTorchesLit = litNow;
            if (shouldOboroDisableVanish(u.phase, litNow)) u.oboroVanishDisabled = true;
          }
          spawnSlashWave(f.position, isP3 ? 4.5 : 3.9, pCol, isP3 ? 1.3 : 1.15);
          burst(phasePt, isP3 ? 1600 : 1400, 0.13, pCol);
          if (isP3 && mainP) spawnLightningBolt(phasePt.clone().add(V(0, 3.6, 0)), phasePt, pCol);
          shake = Math.max(shake, isP3 ? 0.4 : 0.3);
          sound(isP3 ? 85 : 110, isP3 ? 0.48 : 0.38);
          say(pMsg, isP3 ? 2.8 : 2.5);
        }
      }
      // Safe brief spacing on phase transition so boss weapon switch doesn't instant-clip player
      const dPhase = Math.hypot(P.position.x - f.position.x, P.position.z - f.position.z);
      if (dPhase < 2.2) {
        const away = Math.atan2(P.position.x - f.position.x, P.position.z - f.position.z);
        const pushStep = 2.2 - dPhase;
        const px = P.position.x + Math.sin(away) * pushStep;
        const pz = P.position.z + Math.cos(away) * pushStep;
        if (!blocked(px, pz, 0.35, P.position.y)) {
          P.position.x = px;
          P.position.z = pz;
        }
      }
      const nidPhase = activeNinjutsu(sv);
      if (!boss && !fromAlly && nidPhase && isNinjutsuEligible(f, nidPhase, false) && !(me.a?.k.kill && me.a.ninjutsuConsumed)) {
        me.ninjutsuReady = { f, t: 1.8, nid: nidPhase, eligible: [nidPhase] };
      }
      return;
    }
    simTimers.clearOwner(u);
    u.dead = true;
    u.hp = 0;
    u.broken = 0;
    u.phaseTransition = undefined;
    if (u.bossAI) onBossInterrupt(u.bossAI, 'death');
    if (arenaSession && f === arenaSession.foe) {
      u.sw.visible = false;
      if (u.sw2) u.sw2.visible = false;
      if (u.yari) u.yari.visible = false;
      if (u.aimLine) u.aimLine.visible = false;
      u.sign.visible = false;
      lock(null);
      if (arenaSession.mode === 'training') {
        arenaSession.respawnT = 1.25;
        say('أحسنت! سينهض المعلّم هانبي بعد لحظة', 1.4);
      } else if (arenaSession.mode === 'rematch' && arenaSession.bossId) {
        arenaSession.ended = true;
        const bid = arenaSession.bossId;
        const tr = ensureTraining(sv);
        const elapsed = arenaSession.timer;
        tr.rematchWins[bid] = (tr.rematchWins[bid] || 0) + 1;
        const isBest = tr.rematchBest[bid] === undefined || elapsed < tr.rematchBest[bid];
        if (isBest) tr.rematchBest[bid] = elapsed;
        persist();
        const bDef = REMATCH_BOSSES.find((b) => b.id === bid);
        const grade = gradeForTime(elapsed, bDef?.targetSec || 60);
        sound(1180, 0.55);
        panel(
          `انتصار: ${bDef?.name || u.y.n}`,
          [
            [bDef?.icon || '勝', `الزمن: ${formatArenaTime(elapsed)}`, `التقييم: ${grade} ${isBest ? '· رقم قياسي جديد!' : ''}`],
            ['録', `مجموع الانتصارات: ${tr.rematchWins[bid]}`, 'مواجهة منفصلة: لم يتغير تقدم القصة'],
          ],
          [
            ['إعادة المواجهة', () => { $('loot').hidden = true; retryArena(); }],
            ['قاعة التدريب', () => { $('loot').hidden = true; exitArena(true); }],
            ['العودة إلى العالم', () => { $('loot').hidden = true; exitArena(false); }],
          ]
        );
      } else if (arenaSession.mode === 'gauntlet' && arenaSession.gauntlet) {
        const g = arenaSession.gauntlet;
        arenaSession.roundIdx++;
        if (arenaSession.roundIdx < g.bosses.length) {
          arenaSession.transitionT = 1.5;
          clearSpecialHazards();
          clearArtWaves();
          sound(980, 0.35);
          say(`اكتملت الجولة ${arenaSession.roundIdx}/${g.bosses.length}! استعادة الصحة والأرواح...`, 1.5);
        } else {
          arenaSession.ended = true;
          const tr = ensureTraining(sv);
          const elapsed = arenaSession.timer;
          tr.gauntletWins[g.id] = (tr.gauntletWins[g.id] || 0) + 1;
          const isBest = tr.gauntletBest[g.id] === undefined || elapsed < tr.gauntletBest[g.id];
          if (isBest) tr.gauntletBest[g.id] = elapsed;
          let rewNote = 'سجلت زمنًا جديدًا في سلسلة القوة!';
          if (!tr.claimedRewards.includes(g.id)) {
            tr.claimedRewards.push(g.id);
            grantRewardBundle(g.reward);
            rewNote = `المكافأة الخاصة: ${g.reward.label}`;
          } else {
            persist();
          }
          const grade = gradeForTime(elapsed, g.targetSec);
          sound(1450, 0.7);
          panel(
            `نصر ساحق: ${g.name}`,
            [
              [g.icon, `الزمن الإجمالي: ${formatArenaTime(elapsed)}`, `التقييم: ${grade} ${isBest ? '· رقم قياسي جديد!' : ''}`],
              ['賞', `مرات الفوز: ${tr.gauntletWins[g.id]}`, rewNote],
            ],
            [
              ['إعادة السلسلة', () => { $('loot').hidden = true; retryArena(); }],
              ['قاعة التدريب', () => { $('loot').hidden = true; exitArena(true); }],
              ['العودة إلى العالم', () => { $('loot').hidden = true; exitArena(false); }],
            ]
          );
        }
      }
      hud();
      return;
    }
    sv.iron += boss ? 5 : 1;
    gainEmblems(boss || u.y.elite || u.y.rare ? 4 : 2);
    const xpMap: Record<string, number> = {
      sam: 40,
      spear: 50,
      dual: 60,
      boss: 400,
      oni: 300,
      cap: 150,
      mnk: 150,
      mb_gate: 180,
      mb_bamboo: 240,
      mb_east: 220,
      mb_temple: 260,
      mb_north: 300,
      rare_village: 200,
      rare_ruins: 220,
      rare_bamboo_shrine: 280,
      rare_mist_peak: 300,
      rare_crypt: 360,
      rare_oni_hollow: 290,
      armored_knight: 210,
      archer_sniper: 85,
      beast_wolf: 90,
      venom_viper: 115,
      terror_wraith: 220,
      storm_caller: 230,
      colossus_golem: 340,
      iron_dancer: 260,
    };
    const xp = xpMap[u.type] || MAIN_BOSS_MAP[u.type]?.xp || MINI_BOSS_MAP[u.type]?.xp || 40;
    sv.xp += xp;
    sv.coin += xp;
    sv.kills = { ...sv.kills, [u.type]: (sv.kills[u.type] || 0) + 1 };
    if (!fromAlly) {
      const dbHeal = (has('heal3') ? 25 : 0) + (hasRelic('mboss_kokuen') ? Math.round(me.max * 0.08) : 0);
      if (dbHeal > 0) me.hp = Math.min(me.max, me.hp + dbHeal);
    }

    // Narrative & World Event integration on Boss/Mini-Boss/Rare defeats
    if (u.type === 'boss') {
      u.kageBarrierActive = false;
      setKageBarrierVisual(false);
      sv.boss = true;
      sv.revive = sv.revive.filter((t) => t !== 'boss');
      if (!sv.storyItems.includes('kage_crown')) sv.storyItems = [...sv.storyItems, 'kage_crown'];
      unlockLore(sv, 'lore_kage_fall');
      unlockLore(sv, 'boss_kage');
      addWorldEvent(sv, 'defeat_kage', 'سقوط الشوغون كاغي', 'هزمت الشوغون كاغي في فناء القلعة وانكشف ميثاق التنين الأسود.');
      if ((sv.q.main || 0) === 1) sv.qStage = { ...sv.qStage, main: 3 };
      if (checkSecretEndingProgress(sv).unlocked && (sv.q.dragon_truth || 0) === 1) {
        sv.qStage = { ...sv.qStage, dragon_truth: 3 };
      }
      w.applyAtmosphere(true, isLightEnding());
      stop = 1.2;
      shake = 0.5;
      sound(60, 1.2);
      say('سقط الشوغون كاغي! انقشع الضباب جزئيًا', 5);
      triggerCutscene('cut_kage_fall');
    } else if (u.type === 'oni') {
      sv.oni = true;
      sv.revive = sv.revive.filter((t) => t !== 'oni');
      unlockLore(sv, 'lore_goro');
      addWorldEvent(sv, 'defeat_oni', 'رحيل العملاق غورو', 'حرّرت العملاق غورو من لعنة الغابة.');
      if ((sv.q.giant_hunt || 0) === 1) sv.qStage = { ...sv.qStage, giant_hunt: 3 };
      stop = 0.9;
      shake = 0.4;
      sound(65, 1.0);
      say('سقط العملاق غورو', 4);
    } else if (u.type === 'cap') {
      unlockLore(sv, 'boss_raiden_jinkai');
      addWorldEvent(sv, 'defeat_cap', 'سقوط قائد الحرس رايدن', 'انهار دفاع القرية المهجورة الشمالي.');
      if ((sv.q.spy_network || 0) === 1 && sv.storyItems.includes('guard_ledger')) {
        sv.qStage = { ...sv.qStage, spy_network: 3 };
      }
      say('ضربة قاضية: سقط قائد الحرس رايدن', 2.4);
    } else if (u.type === 'mnk') {
      unlockLore(sv, 'boss_raiden_jinkai');
      addWorldEvent(sv, 'defeat_mnk', 'سقوط الراهب جينكاي', 'استعدت صدى جرس معبد القمر.');
      if ((sv.q.moon_bell || 0) === 1) sv.qStage = { ...sv.qStage, moon_bell: 3 };
      say('ضربة قاضية: سقط الراهب جينكاي', 2.4);
    } else if (isMainBoss(u.type) && !MAIN_BOSS_MAP[u.type].existingEnemy) {
      const mainDef = MAIN_BOSS_MAP[u.type];
      unlockLore(sv, `lore_main_${u.type}`);
      unlockLore(sv, 'boss_raiden_jinkai');
      addWorldEvent(
        sv,
        `defeat_${u.type}`,
        `إسقاط زعيم رئيسي: ${mainDef.name}`,
        `هزمت ${mainDef.name} في ${mainDef.regionName} وحزت ${mainDef.sealName}.`
      );
      stop = 0.85;
      shake = 0.42;
      sound(68, 0.9);
      say(`نصر أسطوري: سقط ${mainDef.name}!`, 3.6);
      unlockLore(sv, 'lore_seal_gate');
      if ((sv.q.sovereign_seals || 0) === 0) {
        sv.q = { ...sv.q, sovereign_seals: 1 };
        sv.qStage = { ...sv.qStage, sovereign_seals: 1 };
      }
      if (checkSecretEndingProgress(sv).unlocked) triggerCutscene('cut_true_dawn_ready');
    } else if (isMiniBoss(u.type)) {
      const mbDef = MINI_BOSS_MAP[u.type];
      unlockLore(sv, `lore_${u.type}`);
      unlockLore(sv, 'boss_raiden_jinkai');
      addWorldEvent(
        sv,
        `defeat_${u.type}`,
        `إسقاط: ${mbDef.title}`,
        `هزمت ${mbDef.name} في إقليم ${mbDef.regionName}.`
      );
      say(`نصر كبير: سقط ${mbDef.title}!`, 2.8);
    } else if (u.y.elite || u.y.rare) {
      unlockLore(sv, 'boss_raiden_jinkai');
      addWorldEvent(sv, `defeat_${u.type}`, `إسقاط: ${u.y.n}`, `هزمت ${u.y.n} وحصلت على مكافآته الفريدة.`);
      say('انتصار عظيم: سقط ' + u.y.n, 2.8);
    } else if (fromAlly) {
      say(`قضت الدمية على ${u.y.n} +${xp} خبرة`, 1.4);
    } else {
      say('ضربة قاضية +' + xp + ' خبرة', 1.4);
    }

    if (u.type === 'dual' && (sv.q.blade || 0) === 1) {
      sv.qStage = { ...sv.qStage, blade: 3 };
    }

    // Trigger post-boss Mini-Boss progression when a Main Boss falls
    if (isMainBoss(u.type)) {
      const newlyUnlockedPost = recordMainBossDefeated(sv, u.type);
      for (const pb of newlyUnlockedPost) {
        addWorldEvent(sv, `unlock_${pb.id}`, pb.unlockWorldEventTitle, pb.unlockWorldEventDetail);
      }
      if (newlyUnlockedPost.length > 0) {
        syncWorldPostBossSpawns(new Set(newlyUnlockedPost.map((pb) => pb.id)));
        laterSim(() => say(newlyUnlockedPost[0].awakeningBanner, 4.2), 1.8);
      }
    }

    persist();
    u.sw.visible = false;
    if (u.sw2) u.sw2.visible = false;
    if (u.yari) u.yari.visible = false;
    if (u.aimLine) u.aimLine.visible = false;
    u.sign.visible = false;
    const nidKill = activeNinjutsu(sv);
    if (!boss && !fromAlly && nidKill && isNinjutsuEligible(f, nidKill, true) && !(me.a?.k.kill && me.a.ninjutsuConsumed)) {
      me.ninjutsuReady = { f, t: 1.9, nid: nidKill, eligible: [nidKill] };
    }
    reward(u);
    if (isPostBossMiniBoss(u.type)) {
      markPostBossDefeated(sv, u.type);
      const ag = postBossArenaMeshes.get(u.type);
      if (ag) ag.visible = false;
      persist();
    }
    hud();
    if (target === f) lock(null);
  }

  const closeUmbrella = (keepCombo = true) => {
    if (!me.umbrella) return;
    const u = me.umbrella;
    me.umbrella = null;
    if (keepCombo && u.charges > 0) {
      me.toolCombo = { i: 5, t: 0.95, aim: target || near(), charges: u.charges, formId: u.formId };
    }
    hud();
  };

  const executeProjectedForce = () => {
    if (!me.umbrella) return;
    const u = me.umbrella;
    me.umbrella = null;
    me.toolCombo = { i: 5, t: 0.9, aim: target || near(), charges: u.charges, formId: u.formId };
    strike(0);
  };

  const triggerMistRaven = (attacker: FoeMesh | null, pt: T.Vector3, isLightning = false): boolean => {
    if (!me.raven) return false;
    const r = me.raven;
    if (isLightning && r.formId === 'raven_base') return false;
    me.raven = null;
    const isGreat = r.formId === 'raven_great';
    const origin = P.position.clone();
    // Choose vanish direction from player movement input; if none, blink straight UP for aerial counter!
    const mxIn = jx + (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0);
    const myIn = jy + (keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0);
    const hasDir = Math.hypot(mxIn, myIn) > 0.2;
    burst(origin.clone().setY(origin.y + 1.15), isGreat ? 380 : 1200, 0.14, isGreat ? 0xff5a30 : 0x6f5ea8);
    spawnSlashWave(origin.clone().setY(origin.y + 0.5), 2.5, isGreat ? 0xff5a30 : 0x7c5cd6, 0.8);
    sound(isGreat ? 180 : 480, 0.22);
    if (hasDir) {
      const moveAng = Math.atan2(mxIn * Math.cos(yaw) + myIn * Math.sin(yaw), -mxIn * Math.sin(yaw) + myIn * Math.cos(yaw));
      let bx = origin.x;
      let bz = origin.z;
      for (let stp = 1; stp <= 9; stp++) {
        const tx = origin.x + Math.sin(moveAng) * stp * 0.55;
        const tz = origin.z + Math.cos(moveAng) * stp * 0.55;
        if (arenaSession && Math.hypot(tx - ARENA_X, tz - ARENA_Z) > ARENA_R - 0.7) break;
        if (blocked(tx, tz, 0.35, origin.y)) break;
        bx = tx;
        bz = tz;
      }
      P.position.x = bx;
      P.position.z = bz;
      if (attacker && !attacker.u.dead) face2(attacker);
    } else {
      vy = 7.4;
      h = Math.max(h, 0.4);
      P.position.y += 1.65;
      if (attacker && !attacker.u.dead) face2(attacker);
    }
    me.inv = Math.max(me.inv, 0.52);
    me.stun = 0;
    me.a = null;
    me.artSeq = null;
    me.artCharge = null;
    me.toolCombo = { i: 6, t: 1.05, aim: attacker, greatRaven: isGreat };
    if (isGreat) {
      foes.forEach((f) => {
        if (!f.u.dead && !(f.u.ally && f.u.ally > 0) && f.position.distanceTo(origin) < 4.2) {
          dmg(f, 18 + r.lv * 5, 24 + r.lv * 6, true);
          inflictFoeStatus(f, 'burn', 72);
        }
      });
      say('🔥 غراب الضباب العظيم: اختفاء ناري!', 1.05);
    } else {
      say(hasDir ? 'غراب الضباب: اختفاء جانبي!' : 'غراب الضباب: صعود جوي! اضغط هجوم للرد', 1.0);
    }
    burst(P.position.clone().setY(P.position.y + 1.15), 1100, 0.08, isGreat ? 0xff7a30 : 0xa088ff);
    hud();
    return true;
  };

  const handleUmbrellaBlock = (
    attacker: FoeMesh | null,
    kind: 'melee' | 'heavy' | 'peril1' | 'peril3' | 'peril4' | 'arrow' | 'orb' | 'flask' | 'slam' | 'slam_p2' | 'terror' | 'bolt' | 'cannon' | 'wind_blade' | 'wind_wave' | 'wind_ground' | 'ground_wave' | 'pistol',
    pt: T.Vector3,
    dmgVal: number
  ): 'reflect' | 'absorb' | 'none' => {
    if (!me.umbrella || me.dead) return 'none';
    const umb = me.umbrella;
    const fId = umb.formId;
    const isLilac = fId === 'umbrella_lilac';
    const isMagnet = fId === 'umbrella_magnet';
    // Sweep peril attacks (kind handled in hitPlayer) cannot be umbrella-blocked.
    if (kind === 'peril4' || kind === 'bolt') {
      if (!isLilac) return 'none';
      me.hp -= dmgVal * 0.16;
      addPo(me, 10);
      umb.charges = Math.min(3, umb.charges + 1);
      burst(pt, 1650, 0.1, 0xc068ff);
      sound(1120, 0.16);
      say('مظلة الليلك امتصّت الصاعقة! (شحنة +1)', 0.9);
      hud();
      return 'absorb';
    }
    if ((kind === 'terror' || kind === 'orb') && isLilac) {
      umb.charges = Math.min(3, umb.charges + 1);
      burst(pt, 1520, 0.09, 0xc068ff);
      if (me.since < me.win) {
        const ch = registerDeflectChain(pt, 1980);
        say(`صدّ الليلك! عُكست طاقة الرعب ×${ch}`, 0.95);
        hud();
        return kind === 'orb' ? 'reflect' : 'absorb';
      }
      say('مظلة الليلك صدّت الرعب! (شحنة +1)', 0.85);
      hud();
      return 'absorb';
    }
    const deflecting = me.since < me.win;
    const poMul = isMagnet ? 0.45 : isLilac ? 0.55 : 0.72;
    if (deflecting) {
      const ch = registerDeflectChain(pt, isLilac ? 1960 : isMagnet ? 1920 : 1860);
      umb.charges = Math.min(3, umb.charges + 1);
      if (attacker && !attacker.u.dead) {
        addPo(attacker.u, (kind === 'heavy' || kind === 'peril1' || kind === 'peril3' ? 36 : 24) * attacker.u.y.pm);
        if (attacker.u.po >= 100) broke(attacker.u);
      }
      say(`صدّ المظلة ×${ch}! (اضغط هجوم للقوة المُسقطة ★${umb.charges})`, 0.95);
      hud();
      return kind === 'arrow' || kind === 'orb' || kind === 'cannon' ? 'reflect' : 'absorb';
    }
    const basePo = kind === 'peril1' || kind === 'slam' || kind === 'cannon' ? 28 : kind === 'heavy' || kind === 'peril3' ? 22 : kind === 'arrow' ? 10 : 14;
    addPo(me, basePo * poMul);
    me.po = Math.min(me.po, 99);
    umb.charges = Math.min(3, umb.charges + 1);
    if (kind === 'flask') inflictPlayerStatus('poison', 10);
    burst(pt, 780, 0.06, isLilac ? 0xc068ff : isMagnet ? 0x5aa8ff : 0xc0ccd8);
    sound(540, 0.09);
    if (kind === 'peril1' || kind === 'peril3') {
      say(`المظلة صدّت الهجوم الخطر! (★${umb.charges})`, 0.85);
    }
    hud();
    return 'absorb';
  };

  function hitPlayer(f: FoeMesh, a: { k: MoveKey; done?: boolean }, pt: T.Vector3) {
    if (me.dead || me.inv > 0 || isBossPhaseTransitionActive()) return;
    const u = f.u;
    const k = a.k;
    if (triggerMistRaven(f, pt, k.peril === 4)) {
      a.done = true;
      return;
    }
    const front = Math.cos(Math.atan2(f.position.x - P.position.x, f.position.z - P.position.z) - P.rotation.y) > 0.3;
    if (me.umbrella && !k.oboroGrab && k.peril !== 2 && (front || me.umbrella.formId !== 'umbrella_base')) {
      const uKind = k.peril === 4 ? 'peril4' : k.peril === 1 ? 'peril1' : k.peril === 3 ? 'peril3' : k.heavy ? 'heavy' : 'melee';
      if (handleUmbrellaBlock(f, uKind, pt, k.dm) !== 'none') {
        a.done = true;
        return;
      }
    }
    if (me.mistStance && !k.oboroGrab && k.peril !== 4) {
      const lv = me.mistStance.lv;
      a.done = true;
      me.mistStance = null;
      me.calm = 0;
      me.po = Math.max(0, me.po - 25);
      addPo(u, (44 + lv * 10) * u.y.pm);
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 1.0);
      face2(f);
      spawnSlashWave(P.position, 2.5, 0xb6c8ff, 1.1);
      burst(pt, 1850, 0.12, 0xb6c8ff);
      me.a = {
        k: { ...ART_MOVES.mistCounter, dm: 32 + lv * 8, po: 46 + lv * 8 },
        t: 0,
        prev: 0,
        artId: 'mist_guard',
        artLv: lv,
        pierce: 1,
        noBounce: true,
        hitSet: new Set(),
      };
      say('وقفة الضباب: صدّ مثالي وردّ قاطع!', 1.0);
      if (u.po >= 100) broke(u);
      return;
    }
    if (k.peril === 4 && (h > 0.25 || me.a?.artId === 'sakura_dance')) {
      catchLightning(f, a, me.a?.artId === 'sakura_dance');
      return;
    }
    if (roll > 0.08 && roll < 0.7 && k.peril !== 4 && !((u.type === TAKESHI_ID || u.type === GORO_ID || u.type === KUROGANE_ID || u.type === SUIGETSU_ID || u.type === KAIEN_ID || u.type === SHINOBU_ID || u.type === HOMURA_ID || u.type === HAYATE_ID || u.type === OBORO_ID || u.type === KAGE_ID) && k.peril === 2)) return;
    if (k.peril === 2 && h > 0.25) {
      a.done = true;
      if (tryRegisterSweepJump(me, a)) {
        me.sweepReady = { f, t: 0.9 };
        addPo(u, 18 * u.y.pm);
        say('قفزة موفقة! اضغط قفز أو هجوم للركل', 0.85);
      }
      return;
    }
    a.done = true;
    me.calm = 0;
    const foePoisonWeak = u.statuses.poison.active > 0 ? 0.82 : 1;
    const playerVulnMul = (me.statuses.burn.active > 0 ? 1.15 : 1) * (me.statuses.lightning.active > 0 ? 1.2 : 1);
    const atkStatus = getEnemyAttackStatus(u.type, k.peril, u.phase);
    const canAirBlock = h <= 0.12 || has('mid_air_deflect');
    if (!k.peril && me.block && canAirBlock && front && me.stun <= 0) {
      const airDeflect = h > 0.12;
      if (me.since < me.win) {
        const ch = registerDeflectChain(pt, airDeflect ? 1960 : 1880);
        const chainPoMul = 1 + Math.min(0.65, (ch - 1) * (has('chain_deflect') ? 0.22 : 0.16));
        const airPoMul = airDeflect && has('air_master') ? 1.1 : 1;
        const sheathPoMul = u.type === TAKESHI_ID || (u.type === KAGE_ID && k.sheathDraw) ? computeTakeshiSheathDeflectPoMul(k) : 1;
        addPo(
          u,
          (k.heavy ? 30 : 22) *
            u.y.pm *
            (has('par2') ? 1.35 : 1) *
            (hasRelic('mboss_kasumi') ? 1.15 : 1) *
            chainPoMul *
            airPoMul *
            sheathPoMul
        );
        if (u.type === TAKESHI_ID) {
          u.takeshiConsecTools = 0;
          u.takeshiConsecToolTimer = 0;
          if (sheathPoMul > 1) {
            burst(pt, 2500, 0.12, 0xffe488);
            sound(2160, 0.16);
          }
        } else if (u.type === GORO_ID) {
          u.goroConsecTools = 0;
          u.goroConsecToolTimer = 0;
        } else if (u.type === KUROGANE_ID) {
          u.kuroganeConsecTools = 0;
          u.kuroganeConsecToolTimer = 0;
        } else if (u.type === SUIGETSU_ID) {
          u.suigetsuConsecTools = 0;
          u.suigetsuConsecToolTimer = 0;
        } else if (u.type === KAIEN_ID) {
          u.kaienConsecTools = 0;
          u.kaienConsecToolTimer = 0;
        } else if (u.type === SHINOBU_ID) {
          u.shinobuConsecTools = 0;
          u.shinobuConsecToolTimer = 0;
          u.shinobuLastSlowTool = false;
        } else if (u.type === HOMURA_ID) {
          u.homuraConsecTools = 0;
          u.homuraConsecToolTimer = 0;
          // Deflecting Homura's strike heats his blade faster toward the 2s cooling window
          const hStep = stepHomuraBladeHeat(u.homuraBladeHeat || 0, 14);
          u.homuraBladeHeat = hStep.heat;
          if (hStep.overheated) {
            u.homuraCoolTimer = HOMURA_BLADE_COOL_DUR;
            u.hurt = Math.max(u.hurt, HOMURA_BLADE_COOL_DUR);
            u.a = null;
            u.queue = [];
            if (u.bossAI) u.bossAI.activeComboId = null;
            burst(f.position.clone().setY(f.position.y + 1.2 * u.y.sc), 1600, 0.14, 0xff7020);
            sound(118, 0.34);
            say('🔥 امتلأت حرارة النصل! هومورا يغرس سيفه للتبريد (2ث) — هاجمه الآن!', 1.8);
          }
        } else if (u.type === HAYATE_ID) {
          u.hayateConsecTools = 0;
          u.hayateConsecToolTimer = 0;
        } else if (u.type === OBORO_ID) {
          u.oboroConsecTools = 0;
          u.oboroConsecToolTimer = 0;
        } else if (u.type === KAGE_ID) {
          u.kageConsecTools = 0;
          u.kageConsecToolTimer = 0;
          if (sheathPoMul > 1) {
            burst(pt, 2500, 0.12, 0xffe488);
            sound(2160, 0.16);
          }
        }
        addPo(me, 3);
        me.po = Math.min(me.po, 99);
        if (airDeflect) vy = Math.max(vy, 2.2);
        opening(
          f,
          sheathPoMul > 1
            ? '✦ إيقاع الغمد! صدّ مثالي ×2 اتزان!'
            : airDeflect
              ? ch >= 2
                ? `صدّ جوي مثالي ×${ch}! اضغط هجوم للرد`
                : 'صدّ جوي مثالي! اضغط هجوم للرد'
              : ch >= 2
                ? `صدّ مثالي متتابع ×${ch}! اضغط هجوم للرد`
                : 'صدّ مثالي! اضغط هجوم للرد',
          'parry'
        );
        recordDrillEvent('parry');
        observeCombatPattern('deflect', f);
        if (u.bossAI) recordBossSwingOutcome(u.bossAI, 'deflected');
        me.last = -9;
        if (u.po >= 100) broke(u);
        return;
      }
      addPo(me, (k.heavy ? 40 : 20) * (has('def1') ? 0.75 : 1) * (hasRelic('cap') ? 0.88 : 1) * (hasRelic('mboss_tetsumori') ? 0.82 : 1) * (me.statuses.lightning.active > 0 ? 1.25 : 1));
      if (u.type === HOMURA_ID) {
        const hStep = stepHomuraBladeHeat(u.homuraBladeHeat || 0, 8);
        u.homuraBladeHeat = hStep.heat;
        if (hStep.overheated) {
          u.homuraCoolTimer = HOMURA_BLADE_COOL_DUR;
          u.hurt = Math.max(u.hurt, HOMURA_BLADE_COOL_DUR);
          u.a = null;
          u.queue = [];
          if (u.bossAI) u.bossAI.activeComboId = null;
          burst(f.position.clone().setY(f.position.y + 1.2 * u.y.sc), 1600, 0.14, 0xff7020);
          sound(118, 0.34);
          say('🔥 امتلأت حرارة النصل! هومورا يغرس سيفه للتبريد (2ث) — هاجمه الآن!', 1.8);
        }
      }
      if (u.bossAI) recordBossSwingOutcome(u.bossAI, 'blocked');
      if (atkStatus && (atkStatus.kind === 'terror' || atkStatus.kind === 'lightning')) {
        inflictPlayerStatus(atkStatus.kind, atkStatus.amount * 0.45);
      }
      burst(pt, 700, 0.05);
    } else if (k.peril === 4) {
      const wetBolt = swim || dive ? 1.35 : 1;
      const lmRes = (has('lightning_master') ? 0.65 : 1) * (hasRelic('storm_caller') ? 0.75 : 1) * (hasRelic('mb_temple') ? 0.8 : 1);
      me.hp -= k.dm * 1.15 * foePoisonWeak * playerVulnMul * wetBolt * lmRes * (has('def2') ? 0.85 : 1) * (hasRelic('mb_gate') ? 0.92 : 1) * (me.buffD > 0 ? 0.7 : 1);
      addPo(me, 28 * lmRes);
      if (h > 0.15) vy = Math.min(vy, -5.8);
      me.a = null;
      me.artSeq = null;
      me.artCharge = null;
      me.shadowFallReady = null;
      me.ninjutsuReady = null;
      me.stun = 0.85 * lmRes;
      spawnLightningBolt(f.position.clone().setY(f.position.y + 1.6), pt, 0x5ce8ff);
      burst(pt, 240, 0.12, 0x6af0ff);
      const lightningAmt = atkStatus?.kind === 'lightning' ? atkStatus.amount : 85;
      inflictPlayerStatus('lightning', lightningAmt * lmRes);
      say('⚡ صاعقة! اقفز واقطع في الجو لإعادتها!', 1.2);
    } else {
      me.hp -= k.dm * foePoisonWeak * playerVulnMul * (has('def2') ? 0.85 : 1) * (hasRelic('mb_gate') ? 0.92 : 1) * (me.buffD > 0 ? 0.7 : 1);
      addPo(me, 15);
      if (h > 0.15 && (k.heavy || k.peril === 1 || k.peril === 3)) {
        vy = Math.min(vy, -5.5);
      }
      me.a = null;
      me.artSeq = null;
      me.artCharge = null;
      me.shadowFallReady = null;
      me.ninjutsuReady = null;
      me.stun = 0.35;
      burst(pt, 110, 0.07);
      if (u.bossAI) recordBossSwingOutcome(u.bossAI, 'hit');
      if (atkStatus) {
        if (u.type === SHINOBU_ID && atkStatus.kind === 'poison') {
          const cappedPoison = clampShinobuComboPoison(u.shinobuComboPoisonAccum || 0, atkStatus.amount);
          u.shinobuComboPoisonAccum = cappedPoison.nextAccum;
          if (cappedPoison.applied > 0) inflictPlayerStatus('poison', cappedPoison.applied);
        } else {
          inflictPlayerStatus(atkStatus.kind, atkStatus.amount);
        }
      }
      if (k.oboroGrab) {
        me.stun = Math.max(me.stun, 0.52);
        shake = Math.max(shake, 0.32);
        burst(pt, 950, 0.14, 0xc864ff);
        sound(112, 0.28);
        say('💀 قبضة الحارس أوبورو أمسكت بك! راوغها لا تصدّها!', 1.15);
      }
      if (k.anchorPull) {
        // Pull hit player closer to Kaien safely inside arena (stopped at 2.0m)
        const dxP = f.position.x - P.position.x;
        const dzP = f.position.z - P.position.z;
        const dP = Math.hypot(dxP, dzP);
        if (dP > 2.2) {
          const pullDist = Math.min(3.4, dP - 2.0);
          const nx = P.position.x + (dxP / dP) * pullDist;
          const nz = P.position.z + (dzP / dP) * pullDist;
          if (!blocked(nx, nz, 0.35, P.position.y)) {
            P.position.x = nx;
            P.position.z = nz;
            say('⚓ سحبتك سلسلة المرساة نحو أميرال المدّ كايين!', 0.95);
          }
        }
      }
    }
    if (me.po >= 100) {
      me.po = 55;
      me.stun = 1.4;
      me.a = null;
      me.artSeq = null;
      me.artCharge = null;
      me.shadowFallReady = null;
      guardUp();
      say('انكسر توازنك');
    }
    if (me.hp <= 0) die();
  }

  function hitFoe(
    f: FoeMesh,
    a: { k: MoveKey; done?: boolean; artId?: CombatArtId; fromAir?: boolean; shadowFall?: boolean; pierce?: number; noBounce?: boolean; hitSet?: Set<FoeMesh> },
    pt: T.Vector3
  ) {
    const u = f.u;
    if (u.dead || (u.ally && u.ally > 0)) return;
    const y = u.y;
    const k = a.k;
    if (a.hitSet) {
      if (a.hitSet.has(f)) return;
      a.hitSet.add(f);
    } else {
      a.done = true;
    }
    const cleaveMul = a.hitSet && a.hitSet.size > 1 && !a.artId && !k.counter && !a.noBounce ? 0.82 : 1;
    u.calm = 0;
    u.st = 'chase';
    const whiff = u.a && !u.a.done && u.a.t > u.a.k.w + u.a.k.a;
    const sweepPunish =
      a.artId === 'senpou_kick' &&
      !!(u.a && u.a.k.peril === 2 && u.a.t >= u.a.k.w * 0.4 && u.a.t <= u.a.k.w + u.a.k.a + 0.15);
    const kanaboPunish = u.type === GORO_ID && (u.goroKanaboEmbedT || 0) > 0;
    const bonus = sweepPunish ? 1.35 : whiff || kanaboPunish ? 1.5 : k.counterKind === 'mikiri' ? 1.35 : k.counterKind === 'sweep' ? 1.25 : 1;
    const open =
      k.counter ||
      sweepPunish ||
      kanaboPunish ||
      u.broken > 0 ||
      u.hurt > 0 ||
      u.shock > 0 ||
      (u.a && u.a.t < u.a.k.w + u.a.k.a) ||
      (u.a && u.a.t > u.a.k.w + u.a.k.a + 0.1);
    const close = f.position.distanceTo(P.position) < 1.5;
    if (!open && u.type === 'dual' && !a.noBounce && Math.random() < 0.5) {
      u.hop = 0.3;
      return;
    }
    const vulnMul = ((u.vuln || 0) > 0 ? 1.35 : 1) * (u.shock > 0 || u.statuses.lightning.active > 0 ? 1.25 : 1);
    const isAirAtk = !!(a.fromAir || h > 0.18 || a.artId === 'diving_swallow' || a.shadowFall);
    const airMul = getAirDamageMul(isAirAtk, a.artId ? 'art' : 'katana');
    const heavyRelicMul = k.heavy && hasRelic('colossus_golem') ? 1.15 : 1;
    const bestowalMul = me.bestowalBlade > 0 ? BESTOWAL_DMG_MUL : 1;
    const flameHitBonus =
      (me.flameBlade > 0 ? (me.flameAzure ? 1.28 : 1.18) * (hasRelic('rare_ruins') ? 1.15 : 1) : 1) *
      bestowalMul *
      airMul *
      heavyRelicMul *
      cleaveMul;
    if (me.flameBlade > 0) {
      inflictFoeStatus(f, 'burn', 42, { azure: me.flameAzure });
    }
    if (me.bestowalBlade > 0) {
      me.hp = Math.min(me.max, me.hp + BESTOWAL_LIFESTEAL);
      spawnSlashWave(pt, 2.4, 0xd82034, 0.85);
      burst(pt, 620, 0.06, 0xd82034);
    }
    // Special Archetype Armor / Shield Checks
    const angToPlayer = Math.atan2(P.position.x - f.position.x, P.position.z - f.position.z);
    const isFrontHit = Math.cos(angToPlayer - f.rotation.y) > 0.25;
    if (
      u.type === KUROGANE_ID &&
      (u.kuroganeIronFortress || 0) > 0 &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Iron Fortress (Phase 1): blocks light strikes firmly; heavy strikes / Axe shatter stance & expose flank!
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.06, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, Math.max(2, k.po * y.pm * 0.12));
            addPo(me, 16);
            u.flinch = 0.04;
            burst(pt, 1900, 0.05, 0xd8e2ee);
            sound(420, 0.08);
            say('🛡 الحصن الحديدي صدّ الضربة الخفيفة — اضرب بهجوم ثقيل أو التفّ خلفه!', 1.0);
          },
        });
        return;
      }
      u.kuroganeIronFortress = 0;
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 0.85);
      addPo(u, 28 * y.pm);
      burst(pt, 1400, 0.12, 0xff9a38);
      sound(260, 0.22);
      say('⚔ حطّمت وقفة الحصن الحديدي!', 1.15);
    }
    if (
      u.type === TAKESHI_ID &&
      u.a &&
      u.a.k.isTakeshiSpecial &&
      u.a.t < u.a.k.w &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Protocol §6.9: During a Takeshi Special windup, frontal light hits do NOT interrupt him.
      // Only a backstab (!isFrontHit), heavy/Axe breaker, or Firecracker breaks his windup.
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * 0.4);
            burst(pt, 1450, 0.05, 0xff9ab6);
            say('⚔ تحضير هجمة خاصة! التفّ خلفه أو اضرب بثقيل لمقاطعته!', 0.9);
          },
        });
        return;
      }
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 0.65);
      addPo(u, 22 * y.pm);
      burst(pt, 1750, 0.1, 0xffd258);
      say('⚔ قاطعت الهجمة الخاصة!', 1.0);
    }
    if (
      u.type === GORO_ID &&
      u.a &&
      u.a.k.isGoroSpecial &&
      u.a.t < u.a.k.w &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Protocol §6.9: During a Goro Special windup, frontal light hits do NOT interrupt him.
      // Only a backstab (!isFrontHit), heavy/Axe breaker, or Firecracker breaks his windup.
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * 0.4);
            burst(pt, 1450, 0.05, 0xffaa44);
            say('⚔ تحضير هجمة خاصة! التفّ خلفه أو اضرب بثقيل لمقاطعته!', 0.9);
          },
        });
        return;
      }
      u.a = null;
      u.queue = [];
      u.goroChargeYaw = undefined;
      u.hurt = Math.max(u.hurt, 0.65);
      addPo(u, 22 * y.pm);
      burst(pt, 1750, 0.1, 0xffd258);
      say('⚔ قاطعت الهجمة الخاصة!', 1.0);
    }
    if (
      u.type === KUROGANE_ID &&
      u.a &&
      u.a.k.isKuroganeSpecial &&
      u.a.t < u.a.k.w &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Protocol §6.9: During a Kurogane Special windup, frontal light hits do NOT interrupt him.
      // Only a backstab (!isFrontHit), heavy/Axe breaker, or Firecracker breaks his windup.
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * 0.4);
            burst(pt, 1450, 0.05, 0xff8030);
            say('⚔ تحضير هجمة خاصة! التفّ خلفه أو اضرب بثقيل لمقاطعته!', 0.9);
          },
        });
        return;
      }
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 0.65);
      addPo(u, 22 * y.pm);
      burst(pt, 1750, 0.1, 0xffd258);
      say('⚔ قاطعت الهجمة الخاصة!', 1.0);
    }
    if (
      u.type === SUIGETSU_ID &&
      u.a &&
      u.a.k.isSuigetsuSpecial &&
      u.a.t < u.a.k.w &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Protocol §6.9: During a Suigetsu Special windup, frontal light hits do NOT interrupt him.
      // Only a backstab (!isFrontHit), heavy/Axe breaker, or Firecracker breaks his windup.
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * 0.4);
            burst(pt, 1450, 0.05, 0xb858ff);
            say('⚔ تحضير هجمة خاصة! التفّ خلفه أو اضرب بثقيل لمقاطعته!', 0.9);
          },
        });
        return;
      }
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 0.65);
      addPo(u, 22 * y.pm);
      burst(pt, 1750, 0.1, 0xffd258);
      say('⚔ قاطعت الهجمة الخاصة!', 1.0);
    }
    if (
      u.type === KAIEN_ID &&
      u.a &&
      u.a.k.isKaienSpecial &&
      u.a.t < u.a.k.w &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Protocol §6.9: During a Kaien Special windup, frontal light hits do NOT interrupt him.
      // Only a backstab (!isFrontHit), heavy/Axe breaker, or Firecracker breaks his windup.
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * 0.4);
            burst(pt, 1450, 0.05, 0x42e0c4);
            say('⚔ تحضير هجمة خاصة! التفّ خلفه أو اضرب بثقيل لمقاطعته!', 0.9);
          },
        });
        return;
      }
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 0.65);
      addPo(u, 22 * y.pm);
      burst(pt, 1750, 0.1, 0xffd258);
      say('⚔ قاطعت الهجمة الخاصة!', 1.0);
    }
    if (
      u.type === SHINOBU_ID &&
      u.a &&
      u.a.k.isShinobuSpecial &&
      u.a.t < u.a.k.w &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Protocol §6.9: During a Shinobu Special windup, frontal light hits do NOT interrupt her.
      // Only a backstab (!isFrontHit), heavy/Axe breaker, or Firecracker breaks her windup.
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * 0.4);
            burst(pt, 1450, 0.05, 0x52e86a);
            say('⚔ تحضير هجمة خاصة! التفّ خلفها أو اضرب بثقيل لمقاطعتها!', 0.9);
          },
        });
        return;
      }
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 0.65);
      addPo(u, 22 * y.pm);
      burst(pt, 1750, 0.1, 0xffd258);
      say('⚔ قاطعت الهجمة الخاصة!', 1.0);
    }
    if (
      u.type === HOMURA_ID &&
      u.a &&
      u.a.k.isHomuraSpecial &&
      u.a.t < u.a.k.w &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Protocol §6.9: During a Homura Special windup, frontal light hits do NOT interrupt him.
      // Only a backstab (!isFrontHit), heavy/Axe breaker, or Firecracker breaks his windup.
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * 0.4);
            burst(pt, 1450, 0.05, 0xff6218);
            say('⚔ تحضير هجمة خاصة! التفّ خلفه أو اضرب بثقيل لمقاطعته!', 0.9);
          },
        });
        return;
      }
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 0.65);
      addPo(u, 22 * y.pm);
      burst(pt, 1750, 0.1, 0xffd258);
      say('⚔ قاطعت الهجمة الخاصة!', 1.0);
    }
    if (
      u.type === HAYATE_ID &&
      u.a &&
      u.a.k.isHayateSpecial &&
      u.a.t < u.a.k.w &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Protocol §6.9: During a Hayate Special windup, frontal light hits do NOT interrupt him.
      // Only a backstab (!isFrontHit), heavy/Axe breaker, or Firecracker breaks his windup.
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * 0.4);
            burst(pt, 1450, 0.05, 0x7ae8ff);
            say('⚔ تحضير هجمة خاصة! التفّ خلفه أو اضرب بثقيل لمقاطعته!', 0.9);
          },
        });
        return;
      }
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 0.65);
      addPo(u, 22 * y.pm);
      burst(pt, 1750, 0.1, 0xffd258);
      say('⚔ قاطعت الهجمة الخاصة!', 1.0);
    }
    if (
      u.type === OBORO_ID &&
      u.a &&
      u.a.k.isOboroSpecial &&
      u.a.t < u.a.k.w &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Protocol §6.9: During an Oboro Special windup, frontal light hits do NOT interrupt him.
      // Only a backstab (!isFrontHit), heavy/Axe breaker, or Firecracker breaks his windup.
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * 0.4);
            burst(pt, 1450, 0.05, 0xc864ff);
            say('⚔ تحضير هجمة خاصة! التفّ خلفه أو اضرب بثقيل لمقاطعته!', 0.9);
          },
        });
        return;
      }
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 0.65);
      addPo(u, 22 * y.pm);
      burst(pt, 1750, 0.1, 0xffd258);
      say('⚔ قاطعت الهجمة الخاصة!', 1.0);
    }
    if (
      u.type === KAGE_ID &&
      u.a &&
      u.a.k.isKageSpecial &&
      u.a.t < u.a.k.w &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      // Protocol §6.9: During a Kage Special windup, frontal light hits do NOT interrupt him.
      // Only a backstab (!isFrontHit), heavy/Axe breaker, or Firecracker breaks his windup.
      const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
      if (!isHeavyBreaker) {
        applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * 0.4);
            burst(pt, 1450, 0.05, 0xff4238);
            say('⚔ تحضير هجمة خاصة! التفّ خلفه أو اضرب بثقيل لمقاطعته!', 0.9);
          },
        });
        return;
      }
      u.a = null;
      u.queue = [];
      u.hurt = Math.max(u.hurt, 0.65);
      addPo(u, 22 * y.pm);
      burst(pt, 1750, 0.1, 0xffd258);
      say('⚔ قاطعت الهجمة الخاصة!', 1.0);
    }
    if (
      hasShieldFor(u) &&
      u.shieldUp &&
      (u.shieldBroken || 0) <= 0 &&
      isFrontHit &&
      !k.counter &&
      !sweepPunish &&
      u.shock <= 0 &&
      u.broken <= 0
    ) {
      applyFoeHpDamage(f, k.dm * power() * 0.1, {
        applyVuln: false,
        afterHpChange: () => {
          addPo(u, k.po * y.pm * 0.14);
          u.guards = 0;
          u.flinch = 0.06;
          addPo(me, 12);
          burst(pt, 1800, 0.04, 0xcad6e6);
          say('🛡 درع حديدي! حطّمه بالفأس أو الصعق أو ميكيري!', 1.0);
        },
      });
      return;
    }
    let archMul = 1;
    if (u.type === 'colossus_golem') {
      if ((u.ventOpen || 0) > 0) {
        archMul = 2.2;
        say('🔥 إصابة قلب الصدر الساخن! ضرر ×2.2!', 0.9);
      } else if (isFrontHit && (u.vuln || 0) <= 0 && !k.counter && !sweepPunish && u.shock <= 0 && u.broken <= 0) {
        archMul = 0.35;
        say('درع حجري سميك! استخدم الفأس أو انتظر فتح الصدر!', 0.95);
      }
    }
    const isBossTier = !!(u.y.boss || u.y.mainBoss || u.y.miniBoss);
    const bossProfile = u.bossAI ? getBossAIProfile(u.type) : null;
    if (bossProfile && u.bossAI && !k.counter && !sweepPunish && !k.peril) {
      const inActiveSwing = !!(u.a && u.a.t >= u.a.k.w * 0.65 && u.a.t <= u.a.k.w + u.a.k.a);
      const inRecovery = !!(u.a && u.a.t > u.a.k.w + u.a.k.a);
      const bDef = evaluateBossDefense(bossProfile, u.bossAI, {
        isFrontHit,
        isCounter: !!k.counter,
        isSweepPunish: sweepPunish,
        isPerilous: !!k.peril,
        isNoBounce: !!a.noBounce,
        isHeavyPlayerAtk: !!k.heavy || !!a.artId,
        playerPower: power(),
        attackDmg: k.dm,
        playerArtId: a.artId,
        inActiveSwing,
        inRecovery: inRecovery || kanaboPunish || (u.type === HOMURA_ID && (u.homuraCoolTimer || 0) > 0),
        isBroken: u.broken > 0,
        isShocked: u.shock > 0,
        isHurt: u.hurt > 0 || kanaboPunish || (u.type === HOMURA_ID && (u.homuraCoolTimer || 0) > 0),
        hasLOS:
          !lineCrossesSmoke(f.position, P.position) &&
          !(u.type === TAKESHI_ID && (u.takeshiSmokeBlindT || 0) > 0) &&
          !(u.type === GORO_ID && (u.goroSmokeBlindT || 0) > 0) &&
          !(u.type === KUROGANE_ID && (u.kuroganeSmokeBlindT || 0) > 0) &&
          !(u.type === SUIGETSU_ID && (u.suigetsuSmokeBlindT || 0) > 0) &&
          !(u.type === KAIEN_ID && (u.kaienSmokeBlindT || 0) > 0) &&
          !(u.type === SHINOBU_ID && (u.shinobuSmokeBlindT || 0) > 0) &&
          !(u.type === HOMURA_ID && (u.homuraSmokeBlindT || 0) > 0) &&
          !(u.type === HAYATE_ID && (u.hayateSmokeBlindT || 0) > 0) &&
          !(u.type === OBORO_ID && (u.oboroSmokeBlindT || 0) > 0) &&
          !(u.type === KAGE_ID && (u.kageSmokeBlindT || 0) > 0),
        enemyPoRatio: u.po / 100,
        distance: f.position.distanceTo(P.position),
      });
      if (bDef.result === 'perfect_deflect') {
        // Distinct Perfect Deflect: zero HP damage, mutual posture exchange (strong player impact + smaller positive boss cost), distinct FX/SFX & counter chance
        addPo(me, bDef.playerPostureDelta);
        addPo(u, bDef.enemyPostureDelta);
        u.flinch = 0.08;
        u.a = null;
        u.queue = [];
        me.a = null;
        me.artSeq = null;
        me.artCharge = null;
        me.shadowFallReady = null;
        me.stun = Math.max(me.stun, bDef.stunPlayer);
        spawnSlashWave(pt, 2.05, 0xffd258, 0.06);
        burst(pt, 2100, 0.11, 0xfff0a0);
        sound(1680, 0.14);
        say('✦ صدّ مثالي من الخصم!', 0.72);
        if (bDef.counterComboId && u.po < 100) {
          if (u.type === KUROGANE_ID) u.kuroganeLastCounterId = bDef.counterComboId;
          if (u.type === SHINOBU_ID) {
            u.shinobuLastCounterId = bDef.counterComboId;
            u.shinobuComboPoisonAccum = 0;
            u.shinobuRhythmShiftsInCombo = 0;
          }
          if (u.type === HOMURA_ID) {
            u.homuraLastCounterId = bDef.counterComboId;
          }
          if (u.type === HAYATE_ID) {
            u.hayateLastCounterId = bDef.counterComboId;
          }
          if (u.type === OBORO_ID) {
            u.oboroLastCounterId = bDef.counterComboId;
          }
          if (u.type === KAGE_ID) {
            u.kageLastCounterId = bDef.counterComboId;
          }
          const bCtx = buildBossCtx(f, f.position.distanceTo(P.position), angToPlayer);
          const ctrChoice = chooseBossCombo(bossProfile, u.bossAI, bCtx, Math.random, bDef.counterComboId);
          u.a = startAtk(ctrChoice.firstMove);
          u.queue = ctrChoice.queuedMoves;
          u.cd = 0;
        } else if (bDef.reposition && u.po < 100) {
          u.hop = 0.24;
          u.cd = Math.min(u.cd, 0.28);
        }
        if (me.po >= 100) {
          me.po = 55;
          me.stun = 1.4;
          guardUp();
          say('انكسر توازنك');
        }
        if (u.hp <= 0 || u.po >= 100) broke(u);
        return;
      }
      if (bDef.result === 'normal_block') {
        if (u.type === GORO_ID) {
          // Phase 2 Normal Block: visually 1H vs light attacks, 2H vs heavy/art attacks. Phase 1 always 2H.
          u.goroBlockOneHand = u.phase >= 2 && !k.heavy && !a.artId;
        }
        // Distinct Normal Block: negates normal damage (small chip on piercing arts), mutual posture exchange (player rises + boss rises slightly — never zero!)
        const chipPhaseChanged =
          bDef.dmgMul > 0 &&
          applyFoeHpDamage(f, k.dm * power() * bDef.dmgMul * vulnMul * flameHitBonus * archMul, {
            applyVuln: false,
            checkBreak: false,
          }).triggeredPhase !== null;
        addPo(me, bDef.playerPostureDelta);
        addPo(u, bDef.enemyPostureDelta);
        u.flinch = 0.11;
        u.side = 1;
        if (!a.noBounce) {
          me.a = null;
          me.artSeq = null;
          me.artCharge = null;
          me.shadowFallReady = null;
          me.stun = Math.max(me.stun, bDef.stunPlayer);
        }
        burst(pt, 980, 0.06, 0xb8d4f0);
        sound(540, 0.08);
        say('صدّ الخصم', 0.55);
        if (bDef.counterComboId && !u.a && u.po < 100 && !chipPhaseChanged) {
          if (u.type === KUROGANE_ID) u.kuroganeLastCounterId = bDef.counterComboId;
          if (u.type === SHINOBU_ID) {
            u.shinobuLastCounterId = bDef.counterComboId;
            u.shinobuComboPoisonAccum = 0;
            u.shinobuRhythmShiftsInCombo = 0;
          }
          if (u.type === HOMURA_ID) {
            u.homuraLastCounterId = bDef.counterComboId;
          }
          if (u.type === HAYATE_ID) {
            u.hayateLastCounterId = bDef.counterComboId;
          }
          if (u.type === OBORO_ID) {
            u.oboroLastCounterId = bDef.counterComboId;
          }
          if (u.type === KAGE_ID) {
            u.kageLastCounterId = bDef.counterComboId;
          }
          const bCtx = buildBossCtx(f, f.position.distanceTo(P.position), angToPlayer);
          const ctrChoice = chooseBossCombo(bossProfile, u.bossAI, bCtx, Math.random, bDef.counterComboId);
          u.a = startAtk(ctrChoice.firstMove);
          u.queue = ctrChoice.queuedMoves;
          u.cd = 0;
        } else if (bDef.reposition && !u.a && u.po < 100 && !chipPhaseChanged) {
          u.hop = 0.24;
        }
        if (me.po >= 100) {
          me.po = 55;
          me.stun = 1.4;
          guardUp();
          say('انكسر توازنك');
        }
        if (u.hp <= 0 || (u.broken <= 0 && u.po >= 100)) broke(u);
        return;
      }
      // Valid hit landed — observe past attack pattern on boss AI (never input reading)
      observeBossPlayerAction(u.bossAI, !isFrontHit ? 'backstab' : a.artId ? 'combat_art' : k.heavy ? 'heavy' : 'attack');
      if (u.type === TAKESHI_ID) {
        u.takeshiConsecTools = 0;
        u.takeshiConsecToolTimer = 0;
      } else if (u.type === GORO_ID) {
        u.goroConsecTools = 0;
        u.goroConsecToolTimer = 0;
      } else if (u.type === KUROGANE_ID) {
        u.kuroganeConsecTools = 0;
        u.kuroganeConsecToolTimer = 0;
      } else if (u.type === SUIGETSU_ID) {
        u.suigetsuConsecTools = 0;
        u.suigetsuConsecToolTimer = 0;
      } else if (u.type === KAIEN_ID) {
        u.kaienConsecTools = 0;
        u.kaienConsecToolTimer = 0;
      } else if (u.type === SHINOBU_ID) {
        u.shinobuConsecTools = 0;
        u.shinobuConsecToolTimer = 0;
        u.shinobuLastSlowTool = false;
      } else if (u.type === HOMURA_ID) {
        u.homuraConsecTools = 0;
        u.homuraConsecToolTimer = 0;
      } else if (u.type === HAYATE_ID) {
        u.hayateConsecTools = 0;
        u.hayateConsecToolTimer = 0;
      } else if (u.type === OBORO_ID) {
        u.oboroConsecTools = 0;
        u.oboroConsecToolTimer = 0;
      } else if (u.type === KAGE_ID) {
        u.kageConsecTools = 0;
        u.kageConsecToolTimer = 0;
      }
    }
    const exposedFromBehind = !isBossTier && Math.cos(angToPlayer - f.rotation.y) < -0.25;
    if (!isBossTier && !open && !(u.type === 'spear' && close) && !exposedFromBehind) {
      if (a.noBounce) {
        const pierceRatio = Math.min(1, (a.pierce ?? 0.35) + (hasRelic('armored_knight') ? 0.12 : 0));
        applyFoeHpDamage(f, k.dm * power() * pierceRatio * vulnMul * flameHitBonus * archMul, {
          applyVuln: false,
          afterHpChange: () => {
            addPo(u, k.po * y.pm * power() * (pierceRatio + 0.2) * vulnMul * archMul);
            u.flinch = 0.15;
            u.side = 1;
            burst(pt, 1200, 0.05, a.artId ? COMBAT_ART_MAP[a.artId]?.color || 0xffc855 : me.flameBlade > 0 ? (me.flameAzure ? 0x62e8ff : 0xff7a1a) : 0xffc855);
          },
        });
        return;
      }
      u.guards++;
      u.flinch = 0.1;
      u.side = 1;
      addPo(u, (k.heavy ? 24 : 12) * y.pm * vulnMul);
      if (u.guards >= y.guard) {
        u.guards = 0;
        addPo(me, 30);
        me.a = null;
        me.artSeq = null;
        me.artCharge = null;
        me.shadowFallReady = null;
        me.stun = 0.45;
        burst(pt, 1500, 0.09);
        say('صدّك العدو', 0.6);
        u.cd = 0;
        if (me.po >= 100) {
          me.po = 55;
          me.stun = 1.4;
        }
      } else burst(pt, 800, 0.04);
    } else {
      applyFoeHpDamage(f, k.dm * power() * bonus * vulnMul * flameHitBonus * archMul, {
        applyVuln: false,
        afterHpChange: () => {
          addPo(u, k.po * y.pm * power() * bonus * vulnMul * archMul);
          u.flinch = k.heavy ? 0.45 : 0.22;
          u.side = Math.random() < 0.5 ? -1 : 1;
          if (sweepPunish) {
            addPo(u, 28 * y.pm * power());
            u.a = null;
            u.queue = [];
            u.hurt = Math.max(u.hurt, 0.9);
            u.staggerKind = 'sweep';
            recordDrillEvent('sweep');
            say('ركلة سينبو كسرت المسح الخطير!', 0.9);
          } else if (whiff) say('ثغرة!', 0.5);
          else if (k.counterKind === 'mikiri') say('طعنة ميكيري مضادة!', 0.7);
          else if (k.counterKind === 'sweep') say('شق كاسح مضاد!', 0.7);
          u.guards = 0;
          if (u.aiVision && (k.heavy || k.counter || a.artId) && !u.y.boss && interruptCallout(u.aiVision)) {
            say('قطعت نداء الاستنفار!', 1.1);
          }
          if (!u.y.boss && !u.y.miniBoss && !u.y.mainBoss && u.aiMem) {
            if (!isFrontHit) observeCombatPattern('backstab', f);
            else if (a.artId) observeCombatPattern('combat_art', f, { moveKey: a.artId });
            else if (k.heavy) observeCombatPattern('heavy', f, { moveKey: 'heavy' });
            else observeCombatPattern('attack', f, { moveKey: k.peril ? `p${k.peril}` : 'slash' });
          }
          if (!u.y.boss && !(u.y.miniBoss && u.a?.k.peril) && u.aiProfile) {
            const stResp = computeStaggerResponse(
              u.aiProfile,
              k.counterKind === 'mikiri' ? 'mikiri' : k.counter ? 'counter' : k.heavy ? 'heavy' : 'light'
            );
            if (stResp.interruptAttack) {
              u.a = null;
              u.queue = [];
            }
            if (stResp.duration > 0) {
              u.hurt = Math.max(u.hurt, stResp.duration);
            }
            if (stResp.knockback > 0) {
              stepFoe(f, angToPlayer + Math.PI, stResp.knockback);
            }
          } else if (k.heavy && !u.y.boss && !(u.y.miniBoss && u.a?.k.peril)) {
            u.a = null;
            u.queue = [];
            u.hurt = Math.max(u.hurt, 0.4);
          }
          const burstCol = a.artId
            ? COMBAT_ART_MAP[a.artId]?.color || 0xffd27a
            : k.counterKind === 'lightning'
              ? 0x6af0ff
              : k.counter
                ? 0xffc040
                : me.flameBlade > 0
                  ? me.flameAzure
                    ? 0x62e8ff
                    : 0xff7a1a
                  : archMul > 1.5
                    ? 0xff6218
                    : 0xffd27a;
          burst(pt, a.artId || k.counter || me.flameBlade > 0 ? 1600 : 140, k.counter || a.artId ? 0.09 : 0.06, burstCol);
          if (a.artId && f === arenaSession?.foe) recordDrillEvent('art');
        },
      });
      return;
    }
    if (a.artId && f === arenaSession?.foe) recordDrillEvent('art');
    if (u.hp <= 0 || (u.broken <= 0 && u.po >= 100)) broke(u);
  }

  const startAtk = (k: MoveKey) => ({ k, t: 0, prev: 0 });
  const stepFoe = (f: FoeMesh, ang: number, distStep: number) => {
    const nx = f.position.x + Math.sin(ang) * distStep;
    const nz = f.position.z + Math.cos(ang) * distStep;
    const ar = f.u.y.arena;
    const effectiveAr = ar && f.u.type === KAGE_ID && f.u.kageBarrierActive ? getKageBarrierArena(ar, true) : ar;
    if (
      effectiveAr &&
      !arenaSession &&
      (f.u.type === HAYATE_ID
        ? nx < effectiveAr[0] + HAYATE_ARENA_MARGIN || nx > effectiveAr[1] - HAYATE_ARENA_MARGIN || nz < effectiveAr[2] + HAYATE_ARENA_MARGIN || nz > effectiveAr[3] - HAYATE_ARENA_MARGIN
        : nx < effectiveAr[0] || nx > effectiveAr[1] || nz < effectiveAr[2] || nz > effectiveAr[3] - 1)
    )
      return;
    if (arenaSession && f === arenaSession.foe && Math.hypot(nx - ARENA_X, nz - ARENA_Z) > ARENA_R - 0.8) return;
    if (f.u.y.aquatic) {
      if (waterAt(nx, f.position.z) && groundY(nx, f.position.z) < -1.3 && !blocked(nx, f.position.z, 0.35, f.position.y)) {
        f.position.x = nx;
      }
      if (waterAt(f.position.x, nz) && groundY(f.position.x, nz) < -1.3 && !blocked(f.position.x, nz, 0.35, f.position.y)) {
        f.position.z = nz;
      }
      return;
    }
    if (!blocked(nx, f.position.z, 0.3, f.position.y)) f.position.x = nx;
    if (!blocked(f.position.x, nz, 0.3, f.position.y)) f.position.z = nz;
  };
  const sweep = (
    root: T.Object3D,
    a: { k: MoveKey; t: number; prev: number; done?: boolean },
    fn: (seg: [T.Vector3, T.Vector3]) => void,
    len?: [number, number],
    sw2?: T.Object3D | null
  ) => {
    const k = a.k;
    const twin = k.m === 2 && !!sw2?.visible;
    for (let i = 1; i <= 4 && !a.done; i++) {
      const t = a.prev + ((a.t - a.prev) * i) / 4;
      if (t >= k.w && t <= k.w + k.a + 0.02) {
        const p = poseAt(k, t);
        fn(blade(root, p, len));
        if (!a.done && twin) fn(blade(root, mir(p), len));
      }
    }
  };

  const coverWorldView: CoverWorldView = {
    rects: w.rects,
    circles: w.circles,
    plats: w.plats,
    bushes: BUSH,
    groundY,
  };
  const allyPool: AllyCandidate[] = [];

  function sense(f: FoeMesh, dt: number, d: number, to: number) {
    const u = f.u;
    if (u.ally && u.ally > 0) return;
    const p = P.position;
    if (arenaSession && f === arenaSession.foe) {
      u.st = 'chase';
      u.alert = 1;
      if (u.aiVision) {
        u.aiVision.alertState = 'combat';
        u.aiVision.suspicion = 1;
      }
      return;
    }
    // Preserve designed Main Boss arena encounters intact
    if (u.y.boss) {
      const ar = u.y.arena!;
      const inArenaY =
        u.type === HAYATE_ID || u.type === OBORO_ID || u.type === KAGE_ID ? Math.abs(p.y - u.homeY) < 4.8 : p.y < 2.5;
      if (!me.dead && p.x > ar[0] && p.x < ar[1] && p.z > ar[2] && p.z < ar[3] && inArenaY) {
        u.st = 'chase';
        if (u.type === 'boss') unlockLore(sv, 'boss_kage');
      } else if (d > 30) {
        u.st = 'patrol';
        if (u.bossAI) onBossTargetLost(u.bossAI);
      }
      return;
    }
    if (me.dead) {
      u.st = 'patrol';
      u.alert = 0;
      if (u.bossAI) onBossTargetLost(u.bossAI);
      if (u.aiVision) {
        u.aiVision.alertState = 'unaware';
        u.aiVision.suspicion = 0;
        u.aiVision.calloutTimer = 0;
        u.aiVision.calloutDone = false;
        u.aiVision.retreatTimer = 0;
      }
      return;
    }

    const vs = u.aiVision || (u.aiVision = createEnemyVisionState(u.home[0], u.home[1]));
    const prof = u.aiProfile || (u.aiProfile = getArchetypeProfile(u.type, u.y));
    const isMiniboss = !!u.y.miniBoss || !!u.y.mainBoss;

    // Performance throttling for non-active/distant enemies (keeps FPS high on Android)
    const senseStep = vs.alertState === 'combat' || vs.alertState === 'alerted' || d < 16 ? 0.08 : d < 32 ? 0.18 : 0.32;
    vs.senseAcc += dt;
    if (vs.senseAcc < senseStep && vs.calloutTimer <= 0) return;
    const effDt = vs.senseAcc;
    vs.senseAcc = 0;

    // Decay observed player-pattern memory gently
    if (u.aiMem && !isMiniboss) decayPatternMemory(u.aiMem, effDt);

    coverWorldView.smokeZones = smokeZones;
    const eRegion = regionAt(f.position.x, f.position.z).id;
    const pSpeedNow = Math.hypot(vx, vz);
    const inCombatAct = !!(me.a && !me.a.k.kill);

    // Real directional FOV + multi-height cover + tall grass + ambient lighting
    const vision = evaluateEnemyVision({
      ex: f.position.x,
      ey: f.position.y,
      ez: f.position.z,
      eYaw: f.rotation.y,
      eScale: u.y.sc,
      px: p.x,
      py: p.y,
      pz: p.z,
      pSpeed: pSpeedNow,
      sneak,
      inCombatAction: inCombatAct,
      regionId: eRegion,
      alertState: vs.alertState,
      profile: prof,
      world: coverWorldView,
      veilBonus: has('veil'),
      playerGroundY: groundY(p.x, p.z),
    });
    // Aquatic foes only spot submerged swimmers inside water
    if (u.y.aquatic && (!waterAt(p.x, p.z) || p.y >= -0.5)) {
      vision.canSee = false;
      vision.sightStrength = 0;
    }

    const noiseR = noise() * prof.hearingMul;
    const heardNoise = d < noiseR;

    // Check nearby dead ally corpses or allies under attack within same region (only when not already in combat)
    let sawDeadAlly = false;
    let deadAllyPos: { x: number; z: number } | undefined;
    let sawAllyAttacked = false;
    let allyAttackPos: { x: number; z: number } | undefined;
    if (vs.alertState !== 'combat' && vs.alertState !== 'alerted' && !isMiniboss && d < 28) {
      for (let oi = 0; oi < foes.length; oi++) {
        const o = foes[oi];
        if (o === f || o.u.y.boss || (o.u.ally && o.u.ally > 0)) continue;
        const odSq = o.position.distanceToSquared(f.position);
        if (odSq > 196) continue; // within 14m
        if (regionAt(o.position.x, o.position.z).id !== eRegion) continue;
        const angToAlly = Math.atan2(o.position.x - f.position.x, o.position.z - f.position.z);
        if (Math.cos(angToAlly - f.rotation.y) < prof.periphCos) continue;
        if (o.u.dead) {
          sawDeadAlly = true;
          deadAllyPos = { x: o.position.x, z: o.position.z };
          break;
        } else if (o.u.st === 'chase' && o.u.hurt > 0) {
          sawAllyAttacked = true;
          allyAttackPos = { x: o.position.x, z: o.position.z };
          break;
        }
      }
    }

    const tr = stepAlertState(vs, {
      dt: effDt,
      dist: d,
      vision,
      heardNoise,
      noiseRange: noiseR,
      sawDeadAlly,
      deadAllyPos,
      sawAllyAttacked,
      allyAttackPos,
      lured: (u.whistleLured || 0) > 0,
      lurePos: (u.whistleLured || 0) > 0 ? { x: u.lx, z: u.lz } : undefined,
      px: p.x,
      pz: p.z,
      homeX: u.home[0],
      homeZ: u.home[1],
      sneakRateMul: (sneak ? 0.65 : 1) * (has('veil') ? 0.7 : 1),
      isBoss: isMiniboss,
      profile: prof,
    });

    // Keep legacy fields synchronized so HUD, Ninjutsu, and existing combat work seamlessly
    u.alert = vs.suspicion;
    u.st = tr.legacyState;
    if (vision.canSee || heardNoise || sawDeadAlly || sawAllyAttacked) {
      u.lx = vs.srcX;
      u.lz = vs.srcZ;
    }

    if (tr.justSpotted) {
      u.lost = 0;
      u.cd = 0.5;
      say(
        !isMiniboss && vs.calloutTimer > 0
          ? `${u.y.n} رآك! يبدأ نداء الاستنفار — أوقفه!`
          : u.y.n + ': ' + u.y.tip,
        2
      );
      sound(vs.calloutTimer > 0 ? 520 : 420, 0.4);
    }

    if (tr.stateChanged && tr.nextState === 'searching') {
      u.seek = Math.max(6, vs.investigateTimer);
      u.a = null;
      u.queue = [];
    }

    // Completed interruptible warning callout -> alert finite, same-region nearby allies only
    if (tr.triggerReinforce && !isMiniboss) {
      allyPool.length = 0;
      for (let oi = 0; oi < foes.length; oi++) {
        const o = foes[oi];
        if (!o.u.aiVision) continue;
        allyPool.push({
          id: oi,
          x: o.position.x,
          z: o.position.z,
          regionId: regionAt(o.position.x, o.position.z).id,
          dead: o.u.dead,
          isBoss: !!o.u.y.boss || !!o.u.y.miniBoss || !!o.u.y.mainBoss,
          isAllyPuppet: !!(o.u.ally && o.u.ally > 0),
          alertState: o.u.aiVision.alertState,
          suspicion: o.u.aiVision.suspicion,
          srcX: o.u.aiVision.srcX,
          srcZ: o.u.aiVision.srcZ,
        });
      }
      const callerIdx = foes.indexOf(f);
      const called = dispatchReinforcements(
        { id: callerIdx, x: f.position.x, z: f.position.z, regionId: eRegion, srcX: vs.srcX, srcZ: vs.srcZ },
        prof,
        allyPool
      );
      if (called.length > 0) {
        for (let ci = 0; ci < called.length; ci++) {
          const idx = called[ci];
          const targetFoe = foes[idx];
          const allyRec = allyPool[idx];
          if (targetFoe?.u.aiVision && allyRec) {
            targetFoe.u.aiVision.alertState = allyRec.alertState;
            targetFoe.u.aiVision.suspicion = allyRec.suspicion;
            targetFoe.u.aiVision.srcX = allyRec.srcX;
            targetFoe.u.aiVision.srcZ = allyRec.srcZ;
            targetFoe.u.aiVision.investigateTimer = 7.5;
            targetFoe.u.st = 'search';
            targetFoe.u.seek = 7.5;
            targetFoe.u.alert = allyRec.suspicion;
            targetFoe.u.lx = allyRec.srcX;
            targetFoe.u.lz = allyRec.srcZ;
          }
        }
        sound(680, 0.35);
        say(`⚠ استدعى ${u.y.n} ${called.length} من التعزيزات القريبة!`, 1.8);
      }
    }

    // Mini-boss leash decay matches prior behavior
    if (isMiniboss && u.st === 'chase' && d > 24 && (!vision.canSee || d > 27)) {
      u.lost += effDt * 1.4;
      if (u.lost > 3.5) {
        u.st = 'search';
        vs.alertState = 'searching';
        vs.investigateTimer = 8;
        u.seek = 8;
      }
    } else if (vision.canSee) {
      u.lost = 0;
    }
  }

  // Special Projectiles, Venom Clouds, Bloodsmoke Clouds, Lightning Strikes & Shockwave Rings
  const {
    foeShots,
    smokeZones,
    venomZones,
    clearSpecialHazards,
    spawnFoeShot,
    spawnVenomZone,
    spawnEmberZone,
    spawnSmokeZone,
    spawnBoltStrike,
    spawnFoeWave,
    updateSpecialFoes,
  } = createSpecialHazardsController({
    S,
    P,
    foes,
    M,
    me,
    skyBoltMove: SKY_BOLT_MOVE,
    hasSkill: has,
    getHeight: () => h,
    getVy: () => vy,
    setVy: (v) => {
      vy = v;
    },
    getRoll: () => roll,
    isSwimming: () => swim,
    isSakuraDance: () => me.a?.artId === 'sakura_dance',
    fwd,
    burst,
    spawnSlashWave,
    spawnLightningBolt,
    sound,
    say,
    dmg,
    addFoePo: (foe, amt) => {
      if (foe.u.dead) return;
      addPo(foe.u, amt * foe.u.y.pm);
      if (foe.u.po >= 100) broke(foe.u);
    },
    addPlayerPo: (n) => addPo(me, n),
    inflictPlayerStatus,
    inflictFoeStatus,
    registerDeflectChain,
    catchLightning,
    onIncomingHit: (src, kind, pt, dmgVal) => {
      if (isBossPhaseTransitionActive()) return 'evade';
      if (triggerMistRaven(src, pt, kind === 'bolt')) return 'evade';
      return handleUmbrellaBlock(src, kind, pt, dmgVal);
    },
    isBlocked: (x, z, r, y) => blocked(x, z, r, y ?? 0),
    die,
  });

  const farPatrolAcc = new WeakMap<FoeMesh, number>();
  function updateFoe(f: FoeMesh, dt: number) {
    if (!f.visible) return;
    const u = f.u;
    const y = u.y;
    const fp = f.position;
    if (u.dead) {
      if (u.aimLine) u.aimLine.visible = false;
      u.b.rotation.x += (-1.55 - u.b.rotation.x) * dt * 4;
      const sinkY = y.aquatic ? groundY(fp.x, fp.z) + 0.2 : u.homeY + 0.2;
      fp.y += (sinkY - fp.y) * dt * 4;
      return;
    }
    if (u.ally && u.ally > 0) {
      if (u.aimLine) u.aimLine.visible = false;
      u.ally -= dt;
      u.allyCd = Math.max(0, (u.allyCd || 0) - dt);
      u.puppeteerRise = Math.max(0, (u.puppeteerRise || 0) - dt);
      u.cd -= dt;
      u.hurt -= dt;
      u.flinch -= dt;
      if (u.ally <= 0) {
        u.ally = 0;
        u.allyMax = 0;
        u.puppeteerRise = 0;
        u.a = null;
        u.queue = [];
        u.dead = true;
        u.hp = 0;
        u.sw.visible = false;
        if (u.sw2) u.sw2.visible = false;
        u.sign.visible = false;
        burst(fp.clone().setY(fp.y + 1.1 * y.sc), 420, 0.08, 0x46d8c0);
        // Refresh nearby non-boss enemies so no stale chase target lingers after puppet dissipates
        for (let oi = 0; oi < foes.length; oi++) {
          const o = foes[oi];
          if (o !== f && !o.u.dead && !o.u.y.boss && o.u.st === 'search' && Math.hypot(o.u.lx - fp.x, o.u.lz - fp.z) < 4.5) {
            o.u.seek = Math.min(o.u.seek, 2.5);
          }
        }
        return;
      }
      let preyFoe: FoeMesh | null = null;
      let bestD = 26;
      for (let oi = 0; oi < foes.length; oi++) {
        const o = foes[oi];
        if (o === f || o.u.dead || (o.u.ally && o.u.ally > 0)) continue;
        const od = o.position.distanceTo(fp);
        if (od < bestD) {
          bestD = od;
          preyFoe = o;
        }
      }
      let wantA: Pose = GUARD;
      let mvA = 0;
      const aAlly = u.a;
      if (preyFoe) {
        const toF = Math.atan2(preyFoe.position.x - fp.x, preyFoe.position.z - fp.z);
        if (!aAlly || aAlly.t < aAlly.k.w * 0.7) f.rotation.y = turn(f.rotation.y, toF, dt * 9);
        if (aAlly) {
          aAlly.prev = aAlly.t;
          aAlly.t += dt;
          wantA = poseAt(aAlly.k, aAlly.t);
          if (aAlly.k.lunge && aAlly.t > aAlly.k.w - 0.12 && aAlly.t < aAlly.k.w + aAlly.k.a && bestD > 1.1) {
            stepFoe(f, f.rotation.y, aAlly.k.lunge * dt);
          }
          sweep(
            f,
            aAlly,
            (seg) => {
              if (!preyFoe || preyFoe.u.dead) return;
              if (gap(seg, axis(preyFoe)) < 0.75 * preyFoe.scale.x) {
                aAlly.done = true;
                dmg(preyFoe, aAlly.k.dm * 1.15, (aAlly.k.po || 20) * 1.25, !preyFoe.u.y.boss, { fromAlly: true });
                burst(seg[0].clone().lerp(seg[1], 0.5), 480, 0.08, 0x46d8c0);
              }
            },
            u.len,
            u.sw2
          );
          if (aAlly.t > aAlly.k.w + aAlly.k.a + (u.queue.length ? 0.08 : aAlly.k.r * 0.7)) {
            if (u.queue.length) u.a = startAtk(u.queue.shift()!);
            else {
              u.a = null;
              u.cd = 0.45;
            }
          }
        } else if (bestD > u.reach) {
          mvA = y.spd * 1.25;
          stepFoe(f, f.rotation.y, mvA * dt);
        } else if (u.cd <= 0 && u.allyCd <= 0) {
          const nonPeril = u.moves.filter((seq) => !seq.some((m) => !!m.peril));
          const pool = nonPeril.length ? nonPeril : u.moves;
          const seq = pool[(Math.random() * pool.length) | 0];
          u.a = startAtk(seq[0]);
          u.queue = seq.slice(1);
          u.allyCd = 0.35;
        }
      } else {
        u.a = null;
        u.queue = [];
        const dp = Math.hypot(P.position.x - fp.x, P.position.z - fp.z);
        if (dp > 4.2) {
          f.rotation.y = turn(f.rotation.y, Math.atan2(P.position.x - fp.x, P.position.z - fp.z), dt * 6);
          mvA = y.spd;
          stepFoe(f, f.rotation.y, mvA * dt);
        }
      }
      u.sign.visible = true;
      u.sign.material = ALLY_SIGN;
      u.sign.scale.setScalar(0.85 + Math.sin(performance.now() * 0.01) * 0.08);
      u.ph += mvA * dt * (u.type === 'beast_wolf' ? 3.4 : 2.6);
      if (u.type === 'beast_wolf') {
        u.legs.forEach((l, i) => {
          const phase = i === 0 || i === 3 ? 0 : Math.PI;
          l.rotation.x = mvA ? Math.sin(u.ph + phase) * 0.85 : 0;
        });
      } else if (u.type !== 'terror_wraith') {
        u.legs.forEach((l, i) => (l.rotation.x = mvA ? Math.sin(u.ph + i * 3.14) * 0.6 : 0));
      }
      fp.y = u.type === 'terror_wraith' ? u.homeY + 0.42 + Math.sin((u.hoverPh || 0) + dt) * 0.22 : u.homeY;
      u.b.rotation.set((u.puppeteerRise || 0) > 0 ? -(u.puppeteerRise! / 0.65) * 1.15 : 0, 0, 0);
      if (u.arms.length > 0 && u.sw.visible) {
        if (u.sw2 && u.sw2.visible && u.arms.length > 1) {
          u.cur = u.a ? wantA : mix(u.cur, wantA, Math.min(1, dt * 14));
          u.cur2 = mix(u.cur2 || mir(GUARD), mir(wantA), Math.min(1, dt * 14));
          hold(f, u.sw, u.cur, [u.arms[0]], u.b);
          hold(f, u.sw2, u.cur2, [u.arms[1]], u.b);
        } else {
          u.cur = u.a ? wantA : mix(u.cur, wantA, Math.min(1, dt * 14));
          hold(f, u.sw, u.cur, u.arms, u.b);
        }
      }
      return;
    }
    const dx = P.position.x - fp.x;
    const dz = P.position.z - fp.z;
    const dSq = dx * dx + dz * dz;
    if (dSq > (u.y.mainBoss ? 4624 : 3844) && u.st === 'patrol' && u.type !== 'boss') {
      if (u.aimLine) u.aimLine.visible = false;
      return;
    }
    if (dSq > 1600 && u.st === 'patrol') {
      if (u.aimLine) u.aimLine.visible = false;
      if (!u.way) return;
      const accP = (farPatrolAcc.get(f) || 0) + dt;
      if (accP < 0.12) {
        farPatrolAcc.set(f, accP);
        return;
      }
      farPatrolAcc.set(f, 0);
      dt = accP;
    }
    const d = Math.sqrt(dSq);
    const to = Math.atan2(dx, dz);
    const rage = u.phase > 1;
    u.calm += dt;
    u.cd -= dt;
    u.hurt -= dt;
    u.hop -= dt;
    u.shock = Math.max(0, (u.shock || 0) - dt);
    u.vuln = Math.max(0, (u.vuln || 0) - dt);
    u.specialCd = Math.max(0, (u.specialCd || 0) - dt);
    u.blinkCd = Math.max(0, (u.blinkCd || 0) - dt);
    if (u.bossAI) tickBossCombatState(u.bossAI, dt);
    if (u.specialCooldowns) {
      for (const spKey of Object.keys(u.specialCooldowns)) {
        if (u.specialCooldowns[spKey] > 0) {
          u.specialCooldowns[spKey] = Math.max(0, u.specialCooldowns[spKey] - dt);
        }
      }
    }
    if (u.type === TAKESHI_ID) {
      if ((u.takeshiPerilCd || 0) > 0) u.takeshiPerilCd = Math.max(0, (u.takeshiPerilCd || 0) - dt);
      if ((u.takeshiSmokeBlindT || 0) > 0) u.takeshiSmokeBlindT = Math.max(0, (u.takeshiSmokeBlindT || 0) - dt);
      if ((u.takeshiConsecToolTimer || 0) > 0) {
        u.takeshiConsecToolTimer = Math.max(0, (u.takeshiConsecToolTimer || 0) - dt);
        if (u.takeshiConsecToolTimer <= 0) u.takeshiConsecTools = 0;
      }
      if ((u.takeshiPendingFakeSheath || 0) > 0 && !u.broken && !u.dead && u.hurt <= 0 && !u.phaseTransition) {
        u.takeshiPendingFakeSheath = Math.max(0, (u.takeshiPendingFakeSheath || 0) - dt);
        u.cur = mix(u.cur, LOW, Math.min(1, dt * 10));
        u.sign.visible = false;
        f.rotation.y = turn(f.rotation.y, to, dt * 5);
        if (u.arms.length > 0 && u.sw.visible) {
          hold(f, u.sw, u.cur, u.sw2 && u.sw2.visible ? [u.arms[0]] : u.arms, u.b);
          if (u.sw2 && u.sw2.visible && u.arms.length > 1) hold(f, u.sw2, u.cur2 || mir(GUARD), [u.arms[1]], u.b);
        }
        if (u.takeshiPendingFakeSheath <= 0) {
          u.cd = 0.28;
        }
        return;
      }
      if (u.po >= 72 && !u.takeshiExhaustedShown && !u.broken && !u.dead) {
        u.takeshiExhaustedShown = true;
        burst(fp.clone().setY(fp.y + 1.15 * y.sc), 420, 0.05, 0xff9ab6);
        say('تاكيشي يظهر عليه الإرهاق وتثاقل الوقفة!', 1.2);
      } else if (u.po < 55) {
        u.takeshiExhaustedShown = false;
      }
      if (u.phaseTransition) {
        const pt = u.phaseTransition;
        pt.t += dt;
        const prog = Math.min(1, pt.t / pt.dur);
        // 1) 0..0.29: kneel, 2) 0.29..0.52: rise, 3) 0.52..0.74: sheath iaido, 4) 0.74..1: draw dual blades
        if (prog < 0.29) {
          u.b.rotation.x = 0.58 * (prog / 0.29);
          fp.y = u.homeY - 0.28 * (prog / 0.29);
        } else if (prog < 0.52) {
          const k = (prog - 0.29) / 0.23;
          u.b.rotation.x = 0.58 * (1 - k);
          fp.y = u.homeY - 0.28 * (1 - k);
        } else if (prog < 0.74) {
          u.b.rotation.x = 0.05;
          fp.y = u.homeY;
          u.cur = mix(u.cur, LOW, Math.min(1, dt * 8));
        } else {
          if (u.sw2 && !u.sw2.visible) {
            u.sw2.visible = true;
            spawnSlashWave(fp, 4.1, 0xff6e96, 1.1);
            burst(fp.clone().setY(fp.y + 1.25 * y.sc), 1200, 0.1, 0xff6e96);
            sound(145, 0.34);
            say('تاكيشي — المرحلة ٢: عاصفة النصلين القرمزية!', 2.2);
          }
          u.b.rotation.x = 0;
          fp.y = u.homeY;
          u.cur = mix(u.cur, GUARD, Math.min(1, dt * 10));
          u.cur2 = mix(u.cur2 || mir(GUARD), mir(GUARD), Math.min(1, dt * 10));
        }
        f.rotation.y = turn(f.rotation.y, to, dt * 5);
        u.a = null;
        u.queue = [];
        u.sign.visible = false;
        if (u.arms.length > 0 && u.sw.visible) {
          hold(f, u.sw, u.cur, u.sw2 && u.sw2.visible ? [u.arms[0]] : u.arms, u.b);
          if (u.sw2 && u.sw2.visible && u.arms.length > 1) hold(f, u.sw2, u.cur2 || mir(GUARD), [u.arms[1]], u.b);
        }
        if (pt.t >= pt.dur) {
          u.phaseTransition = undefined;
          u.b.rotation.x = 0;
          fp.y = u.homeY;
          if (u.takeshiDoubleThrustMikiri) {
            u.po = Math.max(u.po, TAKESHI_PHASE2_MIKIRI_PO_BONUS);
            u.takeshiDoubleThrustMikiri = false;
            burst(fp.clone().setY(fp.y + 1.2 * y.sc), 1500, 0.09, 0xffe488);
            say(`✦ مكافأة ميكيري! تبدأ المرحلة الثانية بميزة +${TAKESHI_PHASE2_MIKIRI_PO_BONUS} اتزان!`, 1.8);
          }
          const openCtx = buildBossCtx(f, d, to);
          const opening = chooseTakeshiPhase2Opening(openCtx);
          if (opening.isSpecial && opening.specialId) {
            if (!u.specialCooldowns) u.specialCooldowns = {};
            u.specialCooldowns[opening.specialId] = opening.specialId === 'sp_crimson_wind_blade' ? 5.8 : 6.2;
            u.lastSpecialId = opening.specialId;
          }
          u.lastWasPerilous = opening.moves.some((m) => !!m.peril);
          u.a = startAtk(opening.moves[0]);
          u.queue = opening.moves.slice(1);
          if (u.bossAI) {
            u.bossAI.activeComboId = opening.isSpecial ? null : opening.id;
            u.bossAI.lastComboId = opening.id;
            u.bossAI.stepIdx = 0;
          }
        }
        return;
      }
    }
    if (u.type === GORO_ID) {
      if ((u.goroPerilCd || 0) > 0) u.goroPerilCd = Math.max(0, (u.goroPerilCd || 0) - dt);
      if ((u.goroSmokeBlindT || 0) > 0) u.goroSmokeBlindT = Math.max(0, (u.goroSmokeBlindT || 0) - dt);
      if ((u.goroPostComboSpecialCd || 0) > 0) u.goroPostComboSpecialCd = Math.max(0, (u.goroPostComboSpecialCd || 0) - dt);
      if ((u.goroConsecToolTimer || 0) > 0) {
        u.goroConsecToolTimer = Math.max(0, (u.goroConsecToolTimer || 0) - dt);
        if (u.goroConsecToolTimer <= 0) u.goroConsecTools = 0;
      }
      if ((u.goroKanaboEmbedT || 0) > 0 && !u.broken && !u.dead && u.hurt <= 0 && u.shock <= 0 && !u.phaseTransition) {
        u.goroKanaboEmbedT = Math.max(0, (u.goroKanaboEmbedT || 0) - dt);
        u.b.rotation.x = 0.34;
        fp.y = u.homeY - 0.14;
        u.cur = mix(u.cur, LOW, Math.min(1, dt * 10));
        u.sign.visible = false;
        f.rotation.y = turn(f.rotation.y, to, dt * 1.1);
        if (u.arms.length > 0 && u.sw.visible) {
          hold(f, u.sw, u.cur, u.arms, u.b);
        }
        if (u.goroKanaboEmbedT <= 0) {
          u.b.rotation.x = 0;
          fp.y = u.homeY;
          u.cd = 0.25;
        }
        return;
      }
      if (u.po >= 72 && !u.goroExhaustedShown && !u.broken && !u.dead) {
        u.goroExhaustedShown = true;
        burst(fp.clone().setY(fp.y + 1.2 * y.sc), 460, 0.06, 0xff8a30);
        say('غورو يلهث مثقلاً وتتهاوى وقفته!', 1.25);
      } else if (u.po < 55) {
        u.goroExhaustedShown = false;
      }
      if (u.phaseTransition) {
        const pt = u.phaseTransition;
        pt.t += dt;
        const prog = Math.min(1, pt.t / pt.dur);
        // 1) 0..0.28: pause & slump, 2) 0.28..0.58: lean exhausted on kanabo, 3) 0.58..0.82: raise head & conscious roar, 4) 0.82..1: ready 2-grip stance
        if (prog < 0.28) {
          const k = prog / 0.28;
          u.b.rotation.x = 0.26 * k;
          fp.y = u.homeY - 0.1 * k;
          u.cur = mix(u.cur, LOW, Math.min(1, dt * 6));
        } else if (prog < 0.58) {
          u.b.rotation.x = 0.44;
          fp.y = u.homeY - 0.22;
          u.cur = mix(u.cur, LOW, Math.min(1, dt * 8));
        } else if (prog < 0.82) {
          const k = (prog - 0.58) / 0.24;
          if (!pt.openingChosen) {
            pt.openingChosen = true;
            spawnSlashWave(fp, 4.4, 0xff6228, 1.2);
            burst(fp.clone().setY(fp.y + 1.35 * y.sc), 1300, 0.12, 0xff6228);
            shake = Math.max(shake, 0.36);
            sound(92, 0.46);
            say('العملاق غورو — المرحلة ٢: غضب العملاق الملعون!', 2.3);
          }
          u.b.rotation.x = 0.44 * (1 - k) - 0.18 * Math.sin(k * Math.PI);
          fp.y = u.homeY - 0.22 * (1 - k);
          u.cur = mix(u.cur, GUARD, Math.min(1, dt * 7));
        } else {
          u.b.rotation.x = 0;
          fp.y = u.homeY;
          u.cur = mix(u.cur, GUARD, Math.min(1, dt * 10));
        }
        f.rotation.y = turn(f.rotation.y, to, dt * 4);
        u.a = null;
        u.queue = [];
        u.sign.visible = false;
        if (u.arms.length > 0 && u.sw.visible) {
          hold(f, u.sw, u.cur, u.arms, u.b);
        }
        if (pt.t >= pt.dur) {
          u.phaseTransition = undefined;
          u.b.rotation.x = 0;
          fp.y = u.homeY;
          u.goroBlockOneHand = false;
          u.goroChargeYaw = undefined;
          const openCtx = buildBossCtx(f, d, to);
          const opening = chooseGoroPhase2Opening(openCtx);
          if (opening.isSpecial && opening.specialId) {
            if (!u.specialCooldowns) u.specialCooldowns = {};
            u.specialCooldowns[opening.specialId] = opening.specialId === 'sp_colossus_charge' ? 6.8 : 7.2;
            u.lastSpecialId = opening.specialId;
          }
          u.lastWasPerilous = opening.moves.some((m) => !!m.peril);
          u.a = startAtk(opening.moves[0]);
          u.queue = opening.moves.slice(1);
          if (u.bossAI) {
            u.bossAI.activeComboId = opening.isSpecial ? null : opening.id;
            u.bossAI.lastComboId = opening.id;
            u.bossAI.stepIdx = 0;
          }
        }
        return;
      }
    }
    if (u.type === KUROGANE_ID) {
      if ((u.kuroganeIronFortress || 0) > 0) {
        u.kuroganeIronFortress = Math.max(0, (u.kuroganeIronFortress || 0) - dt);
      }
      if ((u.kuroganePerilCd || 0) > 0) u.kuroganePerilCd = Math.max(0, (u.kuroganePerilCd || 0) - dt);
      if ((u.kuroganeSmokeBlindT || 0) > 0) u.kuroganeSmokeBlindT = Math.max(0, (u.kuroganeSmokeBlindT || 0) - dt);
      if ((u.kuroganePostComboSpecialCd || 0) > 0) {
        u.kuroganePostComboSpecialCd = Math.max(0, (u.kuroganePostComboSpecialCd || 0) - dt);
      }
      if ((u.kuroganeWavePistolCd || 0) > 0) {
        u.kuroganeWavePistolCd = Math.max(0, (u.kuroganeWavePistolCd || 0) - dt);
      }
      if ((u.kuroganeConsecToolTimer || 0) > 0) {
        u.kuroganeConsecToolTimer = Math.max(0, (u.kuroganeConsecToolTimer || 0) - dt);
        if (u.kuroganeConsecToolTimer <= 0) u.kuroganeConsecTools = 0;
      }
      // Protocol §6.3: Track time player hugs close behind Phase 1 shield for «دفعة الدرع»
      if (u.phase === 1 && u.shieldUp && (u.shieldBroken || 0) <= 0 && u.st === 'chase' && d <= 2.2 && !u.dead) {
        u.kuroganeCloseHoldT = (u.kuroganeCloseHoldT || 0) + dt;
      } else {
        u.kuroganeCloseHoldT = Math.max(0, (u.kuroganeCloseHoldT || 0) - dt * 1.4);
      }
      if (u.kuroganeCrackMeshes) {
        const cracks = u.kuroganeShieldCracks || 0;
        u.kuroganeCrackMeshes.forEach((cm, idx) => {
          cm.visible = u.phase === 1 && !!u.shieldUp && idx < cracks;
        });
      }
      // 4-Tier Posture State visual exhaustion cues (low / medium / high / near_break)
      const kBand = getKuroganePostureBand(u.po / 100);
      const kTier = kBand === 'near_break' ? 3 : kBand === 'high' ? 2 : kBand === 'medium' ? 1 : 0;
      if (kTier > (u.kuroganeExhaustedTier || 0) && !u.broken && !u.dead) {
        u.kuroganeExhaustedTier = kTier;
        if (kTier === 3) {
          burst(fp.clone().setY(fp.y + 1.25 * y.sc), 620, 0.09, 0xff3b22);
          say('كوروغانيه على وشك الانهيار — فرصتك للضربة القاضية!', 1.25);
        } else if (kTier === 2) {
          burst(fp.clone().setY(fp.y + 1.2 * y.sc), 440, 0.06, 0xff8a30);
          say('كوروغانيه يُظهر إجهاداً واضحاً وتتباطأ ضرباته!', 1.1);
        }
      } else if (kTier === 0) {
        u.kuroganeExhaustedTier = 0;
      }
      // Enforce strict weapon separation: pistolMesh is ONLY visible during an active pistolShot in Phase 3
      const firingPistolNow = !!(u.phase >= 3 && u.a && u.a.k.pistolShot && u.hurt <= 0 && u.broken <= 0 && u.shock <= 0);
      if (u.pistolMesh && u.yari && u.phase >= 2) {
        u.pistolMesh.visible = firingPistolNow;
        u.yari.visible = !firingPistolNow;
        u.sw = firingPistolNow ? u.pistolMesh : u.yari;
      }
    }
    if (u.type === SUIGETSU_ID) {
      if ((u.suigetsuPerilCd || 0) > 0) u.suigetsuPerilCd = Math.max(0, (u.suigetsuPerilCd || 0) - dt);
      if ((u.suigetsuSmokeBlindT || 0) > 0) u.suigetsuSmokeBlindT = Math.max(0, (u.suigetsuSmokeBlindT || 0) - dt);
      if ((u.suigetsuPostComboSpecialCd || 0) > 0) {
        u.suigetsuPostComboSpecialCd = Math.max(0, (u.suigetsuPostComboSpecialCd || 0) - dt);
      }
      if ((u.suigetsuPostBlinkCd || 0) > 0) {
        u.suigetsuPostBlinkCd = Math.max(0, (u.suigetsuPostBlinkCd || 0) - dt);
      }
      if ((u.suigetsuConsecToolTimer || 0) > 0) {
        u.suigetsuConsecToolTimer = Math.max(0, (u.suigetsuConsecToolTimer || 0) - dt);
        if (u.suigetsuConsecToolTimer <= 0) u.suigetsuConsecTools = 0;
      }
    }
    if (u.type === KAIEN_ID) {
      if ((u.kaienPerilCd || 0) > 0) u.kaienPerilCd = Math.max(0, (u.kaienPerilCd || 0) - dt);
      if ((u.kaienSmokeBlindT || 0) > 0) u.kaienSmokeBlindT = Math.max(0, (u.kaienSmokeBlindT || 0) - dt);
      if ((u.kaienPostComboSpecialCd || 0) > 0) {
        u.kaienPostComboSpecialCd = Math.max(0, (u.kaienPostComboSpecialCd || 0) - dt);
      }
      if ((u.kaienConsecToolTimer || 0) > 0) {
        u.kaienConsecToolTimer = Math.max(0, (u.kaienConsecToolTimer || 0) - dt);
        if (u.kaienConsecToolTimer <= 0) u.kaienConsecTools = 0;
      }
      // Signature «المدّ والجزر»: 20s cycle -> 6s high tide (wider waves) -> 4.5s panting exhaust (shorter defense)
      if (u.st === 'chase' && !u.dead) {
        const tide = stepKaienTideCycle(
          u.kaienTideTimer || 0,
          u.kaienTideActiveT || 0,
          u.kaienTideExhaustT || 0,
          dt
        );
        u.kaienTideTimer = tide.tideTimer;
        u.kaienTideActiveT = tide.tideActiveT;
        u.kaienTideExhaustT = tide.tideExhaustT;
        if (tide.enteredHighTide) {
          spawnSlashWave(V(fp.x, fp.y + 0.2, fp.z), 8.2, 0x42e0c4, 0.9);
          burst(V(fp.x, fp.y + 0.6, fp.z), 520, 0.12, 0x4ce2f0);
          sound(118, 0.42);
          say('🌊 ارتفع المدّ! موجات أميرال المدّ كايين أوسع الآن!', 1.6);
        } else if (tide.enteredExhaust) {
          u.hurt = Math.max(u.hurt, 0.78);
          if (u.bossAI) u.bossAI.defenseCd = Math.max(u.bossAI.defenseCd, 2.2);
          burst(V(fp.x, fp.y + 1.2 * y.sc, fp.z), 360, 0.08, 0x8ad8e4);
          say('أميرال المدّ كايين يلهث بعد انحسار المدّ — دفاعه أضعف!', 1.4);
        }
        if ((u.kaienTideExhaustT || 0) > 0 && u.bossAI) {
          u.bossAI.defenseCd = Math.max(u.bossAI.defenseCd, 0.65);
        }
      }
    }
    if (u.type === SHINOBU_ID) {
      if ((u.shinobuPerilCd || 0) > 0) u.shinobuPerilCd = Math.max(0, (u.shinobuPerilCd || 0) - dt);
      if ((u.shinobuSmokeBlindT || 0) > 0) u.shinobuSmokeBlindT = Math.max(0, (u.shinobuSmokeBlindT || 0) - dt);
      if ((u.shinobuPostComboSpecialCd || 0) > 0) {
        u.shinobuPostComboSpecialCd = Math.max(0, (u.shinobuPostComboSpecialCd || 0) - dt);
      }
      if ((u.shinobuJustVanishedT || 0) > 0) {
        u.shinobuJustVanishedT = Math.max(0, (u.shinobuJustVanishedT || 0) - dt);
      }
      if ((u.shinobuConsecToolTimer || 0) > 0) {
        u.shinobuConsecToolTimer = Math.max(0, (u.shinobuConsecToolTimer || 0) - dt);
        if (u.shinobuConsecToolTimer <= 0) {
          u.shinobuConsecTools = 0;
          u.shinobuLastSlowTool = false;
        }
      }
    }
    if (u.type === HOMURA_ID) {
      if ((u.homuraPerilCd || 0) > 0) u.homuraPerilCd = Math.max(0, (u.homuraPerilCd || 0) - dt);
      if ((u.homuraSmokeBlindT || 0) > 0) u.homuraSmokeBlindT = Math.max(0, (u.homuraSmokeBlindT || 0) - dt);
      if ((u.homuraPostComboSpecialCd || 0) > 0) {
        u.homuraPostComboSpecialCd = Math.max(0, (u.homuraPostComboSpecialCd || 0) - dt);
      }
      if ((u.homuraConsecToolTimer || 0) > 0) {
        u.homuraConsecToolTimer = Math.max(0, (u.homuraConsecToolTimer || 0) - dt);
        if (u.homuraConsecToolTimer <= 0) u.homuraConsecTools = 0;
      }
      if ((u.homuraCoolTimer || 0) > 0 && !u.broken && !u.dead && u.shock <= 0 && !u.phaseTransition) {
        u.homuraCoolTimer = Math.max(0, (u.homuraCoolTimer || 0) - dt);
        u.b.rotation.x = 0.36;
        fp.y = u.homeY - 0.14;
        u.cur = mix(u.cur, LOW, Math.min(1, dt * 10));
        u.sign.visible = false;
        u.a = null;
        u.queue = [];
        f.rotation.y = turn(f.rotation.y, to, dt * 1.2);
        if (Math.random() < dt * 7) {
          burst(V(fp.x, fp.y + 0.45, fp.z), 360, 0.05, 0xff8c42);
        }
        if (u.arms.length > 0 && u.sw.visible) {
          hold(f, u.sw, u.cur, u.arms, u.b);
        }
        if (u.homuraCoolTimer <= 0) {
          u.b.rotation.x = 0;
          fp.y = u.homeY;
          u.cd = 0.25;
        }
        return;
      }
    }
    if (u.type === HAYATE_ID) {
      if ((u.hayatePerilCd || 0) > 0) u.hayatePerilCd = Math.max(0, (u.hayatePerilCd || 0) - dt);
      if ((u.hayateSmokeBlindT || 0) > 0) u.hayateSmokeBlindT = Math.max(0, (u.hayateSmokeBlindT || 0) - dt);
      if ((u.hayatePostComboSpecialCd || 0) > 0) {
        u.hayatePostComboSpecialCd = Math.max(0, (u.hayatePostComboSpecialCd || 0) - dt);
      }
      if ((u.hayateConsecToolTimer || 0) > 0) {
        u.hayateConsecToolTimer = Math.max(0, (u.hayateConsecToolTimer || 0) - dt);
        if (u.hayateConsecToolTimer <= 0) u.hayateConsecTools = 0;
      }
    }
    if (u.type === OBORO_ID) {
      tickOboroTorches(dt);
      if ((u.oboroPerilCd || 0) > 0) u.oboroPerilCd = Math.max(0, (u.oboroPerilCd || 0) - dt);
      if ((u.oboroSmokeBlindT || 0) > 0) u.oboroSmokeBlindT = Math.max(0, (u.oboroSmokeBlindT || 0) - dt);
      if ((u.oboroPostComboSpecialCd || 0) > 0) {
        u.oboroPostComboSpecialCd = Math.max(0, (u.oboroPostComboSpecialCd || 0) - dt);
      }
      if ((u.oboroJustReappearedT || 0) > 0) {
        u.oboroJustReappearedT = Math.max(0, (u.oboroJustReappearedT || 0) - dt);
      }
      if ((u.oboroConsecToolTimer || 0) > 0) {
        u.oboroConsecToolTimer = Math.max(0, (u.oboroConsecToolTimer || 0) - dt);
        if (u.oboroConsecToolTimer <= 0) u.oboroConsecTools = 0;
      }
    }
    if (u.type === KAGE_ID) {
      if ((u.kagePerilCd || 0) > 0) u.kagePerilCd = Math.max(0, (u.kagePerilCd || 0) - dt);
      if ((u.kageSmokeBlindT || 0) > 0) u.kageSmokeBlindT = Math.max(0, (u.kageSmokeBlindT || 0) - dt);
      if ((u.kagePostComboSpecialCd || 0) > 0) {
        u.kagePostComboSpecialCd = Math.max(0, (u.kagePostComboSpecialCd || 0) - dt);
      }
      if ((u.kageConsecToolTimer || 0) > 0) {
        u.kageConsecToolTimer = Math.max(0, (u.kageConsecToolTimer || 0) - dt);
        if (u.kageConsecToolTimer <= 0) u.kageConsecTools = 0;
      }
    }
    u.hoverPh = (u.hoverPh || 0) + dt * 2.2;
    if ((u.shieldBroken || 0) > 0) {
      u.shieldBroken = Math.max(0, (u.shieldBroken || 0) - dt);
      if (u.shieldBroken <= 0) {
        u.shieldUp = hasShieldFor(u);
        if (u.type === KUROGANE_ID) {
          u.kuroganeShieldCracks = 0;
          if (u.kuroganeCrackMeshes) u.kuroganeCrackMeshes.forEach((cm) => (cm.visible = false));
        }
      }
    }
    if ((u.y.miniBoss || u.y.mainBoss) && u.st === 'patrol' && u.alert <= 0 && d > 34 && (u.hp < u.y.hp || u.phase > 1)) {
      u.hp = Math.min(u.y.hp, u.hp + dt * 14);
      if (u.phase > 1 && u.hp > (u.y.phase2HpPct || 0.55) * u.y.hp && u.lives >= (u.y.lives ?? 1)) {
        u.phase = 1;
        u.phase2Trig = false;
        u.phase3Trig = false;
        setPhase(f);
      }
    }
    if ((u.ventOpen || 0) > 0) {
      u.ventOpen = Math.max(0, (u.ventOpen || 0) - dt);
    }
    if (u.shieldMesh) u.shieldMesh.visible = !!u.shieldUp && (u.shieldBroken || 0) <= 0;
    if (u.coreMesh) {
      const mat = u.coreMesh.material as T.MeshStandardMaterial;
      if ((u.ventOpen || 0) > 0) {
        mat.emissive.setHex(0xff5a00);
        mat.emissiveIntensity = 2.6 + Math.sin(performance.now() * 0.025) * 0.8;
      } else {
        mat.emissive.setHex(0x8a2200);
        mat.emissiveIntensity = 0.7;
      }
    }
    if (u.haloMesh) u.haloMesh.rotation.z += dt * (u.st === 'chase' ? 2.4 : 0.8);
    if (u.beadsGroup) u.beadsGroup.rotation.y += dt * (u.aimKind === 'bolt' ? 7.5 : 1.9);
    if (u.aimLine) u.aimLine.visible = false;
    if (u.jumpY && u.jumpY > 0 || (u.jumpVy && u.jumpVy !== 0)) {
      u.jumpVy = (u.jumpVy || 0) - 18 * dt;
      u.jumpY = (u.jumpY || 0) + u.jumpVy * dt;
      if (u.jumpY <= 0) {
        u.jumpY = 0;
        u.jumpVy = 0;
      } else if (u.type === 'beast_wolf') {
        stepFoe(f, f.rotation.y, 11 * dt);
        if (d < 1.55 && Math.abs(P.position.y - fp.y) < 1.5 && roll < 0.08) {
          u.jumpY = 0;
          u.jumpVy = 0;
          me.hp -= 16 * (me.buffD > 0 ? 0.7 : 1);
          me.stun = Math.max(me.stun, 0.35);
          addPo(me, 18);
          burst(P.position.clone().setY(P.position.y + 1.0), 140, 0.07);
          if (me.hp <= 0) die();
        }
      } else if (u.y.antiAir && u.hurt <= 0 && !u.broken) {
        stepFoe(f, f.rotation.y, 6.2 * dt);
      }
      if (u.type === HAYATE_ID && !arenaSession && u.y.arena) {
        const clamped = clampHayateArenaPoint(fp.x, fp.z, u.y.arena, HAYATE_ARENA_MARGIN);
        fp.x = clamped.x;
        fp.z = clamped.z;
      }
    }
    if (u.hurt <= 0 && u.shock <= 0) u.staggerKind = undefined;
    if (u.calm > 1.5) {
      const poRecMul = (u.statuses.burn.active > 0 ? 0.55 : 1) * (u.statuses.poison.active > 0 ? 0.7 : 1);
      u.po = Math.max(0, u.po - (d > 6 ? 20 : 5) * (0.3 + (u.hp / y.hp) * 0.7) * poRecMul * dt);
    }
    sense(f, dt, d, to);
    let want: Pose = GUARD;
    let mv = 0;
    let a = u.a;
    if ((u.turnedBackT || 0) > 0) u.turnedBackT = Math.max(0, (u.turnedBackT || 0) - dt);
    if ((u.whistleLured || 0) > 0) u.whistleLured = Math.max(0, (u.whistleLured || 0) - dt);
    if ((u.feralT || 0) > 0) {
      u.feralT = Math.max(0, (u.feralT || 0) - dt);
      const otherFoe = foes
        .filter((o) => o !== f && !o.u.dead && !(o.u.ally && o.u.ally > 0) && o.position.distanceTo(fp) < 12)
        .sort((x, y2) => x.position.distanceTo(fp) - y2.position.distanceTo(fp))[0];
      if (otherFoe) {
        const od = otherFoe.position.distanceTo(fp);
        f.rotation.y = turn(f.rotation.y, Math.atan2(otherFoe.position.x - fp.x, otherFoe.position.z - fp.z), dt * 9);
        if (od > u.reach + 0.6) {
          stepFoe(f, f.rotation.y, y.spd * 1.35 * dt);
          mv = y.spd * 1.35;
        } else if (u.cd <= 0) {
          u.cd = 0.95;
          dmg(otherFoe, 16, 22, true);
          burst(otherFoe.position.clone().setY(otherFoe.position.y + 1.1), 620, 0.08, 0xffa64d);
          sound(280, 0.14);
        }
        u.ph += mv * dt * (u.type === 'beast_wolf' ? 3.4 : 2.6);
        u.legs.forEach((l, li) => {
          l.rotation.x = mv ? Math.sin(u.ph + li * 1.57) * 0.7 : 0;
        });
        return;
      }
    }
    if (u.broken > 0) {
      u.broken -= dt;
      u.aimKind = undefined;
      want = LOW;
      if (u.broken <= 0) {
        u.po = 45;
        u.cd = 0.8;
      }
    } else if ((u.turnedBackT || 0) > 0 && u.hurt > 0) {
      want = LOW;
      u.a = null;
      u.aimKind = undefined;
      u.queue = [];
    } else if (u.shock > 0) {
      want = LOW;
      u.a = null;
      u.aimKind = undefined;
      u.queue = [];
      if (u.type === GORO_ID && (u.phaseTransition || (u.goroKanaboEmbedT || 0) > 0)) {
        u.b.rotation.x = 0;
        fp.y = u.homeY;
        u.goroChargeYaw = undefined;
      }
      u.phaseTransition = undefined;
      u.kuroganeIronFortress = 0;
      u.goroKanaboEmbedT = 0;
      if (u.bossAI) onBossInterrupt(u.bossAI, 'shock');
      if (Math.random() < dt * 7) {
        const pt = fp.clone().setY(fp.y + 1.2 * y.sc);
        spawnLightningBolt(pt, pt.clone().add(V((Math.random() - 0.5) * 0.8, 0.7, (Math.random() - 0.5) * 0.8)), 0x6af0ff);
      }
    } else if (u.hop > 0) {
      mv = 1;
      stepFoe(f, f.rotation.y + Math.PI, 7 * dt);
    } else if (u.st !== 'chase') {
      u.a = null;
      u.aimKind = undefined;
      u.queue = [];
      if (u.type === GORO_ID && (u.phaseTransition || (u.goroKanaboEmbedT || 0) > 0)) {
        u.b.rotation.x = 0;
        fp.y = u.homeY;
        u.goroChargeYaw = undefined;
      }
      u.phaseTransition = undefined;
      u.kuroganeIronFortress = 0;
      u.goroKanaboEmbedT = 0;
      const vsNow = u.aiVision;
      const hunt = u.st !== 'patrol';
      const goal = hunt ? [u.lx, u.lz] : u.way && u.leg ? u.way : u.home;
      const gx = goal[0] - fp.x;
      const gz = goal[1] - fp.z;
      const v = u.st === 'search' ? 2.2 : vsNow?.alertState === 'investigating' ? 1.75 : 1.3;
      if (vsNow?.alertState === 'suspicious') f.rotation.y = turn(f.rotation.y, Math.atan2(gx, gz), dt * 2.5);
      else if (Math.hypot(gx, gz) > 0.8) {
        f.rotation.y = turn(f.rotation.y, Math.atan2(gx, gz), dt * 4);
        stepFoe(f, f.rotation.y, v * dt);
        mv = v;
      } else if (u.st === 'search') f.rotation.y += Math.sin(u.seek * 1.7) * dt * 2.5;
      else if (u.way) u.leg ^= 1;
      else f.rotation.y = turn(f.rotation.y, 0, dt * 3);
    } else {
      const adaptTurn =
        !u.y.boss && !u.y.miniBoss && !u.y.mainBoss && u.aiMem && u.aiProfile
          ? computeAdaptation(u.aiMem, u.aiProfile).antiBackstabTurnMul
          : 1;
      if (a && a.k.lockedCharge) {
        // Lock Colossus Charge direction before moving so Goro never tracks unfairly mid-charge
        if (u.goroChargeYaw === undefined && a.t < a.k.w * 0.65) {
          f.rotation.y = turn(f.rotation.y, to, dt * 6);
        } else if (u.goroChargeYaw === undefined) {
          u.goroChargeYaw = f.rotation.y;
        } else {
          f.rotation.y = u.goroChargeYaw;
        }
      } else {
        if (u.goroChargeYaw !== undefined) u.goroChargeYaw = undefined;
        if (!a || a.t < a.k.w * 0.7) f.rotation.y = turn(f.rotation.y, to, dt * 7 * adaptTurn);
      }
      // Handle ongoing special ranged/telegraph windups (archer, viper, wraith, storm caller)
      if (u.aimKind && u.hurt <= 0) {
        u.aimT = (u.aimT || 0) + dt;
        const dur = u.aimDur || 0.8;
        if (u.aimKind === 'snipe' && u.aimLine) {
          const from = V(fp.x, fp.y + 1.48 * y.sc, fp.z);
          const toP = V(P.position.x, P.position.y + 1.15, P.position.z);
          const attr = u.aimLine.geometry.attributes.position as T.BufferAttribute;
          attr.setXYZ(0, from.x, from.y, from.z);
          attr.setXYZ(1, toP.x, toP.y, toP.z);
          attr.needsUpdate = true;
          u.aimLine.visible = true;
          (u.aimLine.material as T.LineBasicMaterial).opacity = 0.35 + Math.sin(u.aimT * 28) * 0.3;
        }
        if (u.aimT >= dur) {
          const kind = u.aimKind;
          u.aimKind = undefined;
          u.aimT = 0;
          if (u.aimLine) u.aimLine.visible = false;
          const mbCd = bossTac(u.type)?.rangedCd;
          const cdBase = mbCd ? mbCd[0] + Math.random() * (mbCd[1] - mbCd[0]) : 0;
          const from = V(fp.x, fp.y + 1.45 * y.sc, fp.z);
          const aimVec = V(P.position.x - from.x, P.position.y + 1.1 - from.y, P.position.z - from.z);
          if (kind === 'snipe') {
            spawnFoeShot('arrow', f, from, aimVec.normalize().multiplyScalar(22), u.y.miniBoss ? 22 : 18, 2.2, 0);
            sound(1150, 0.08);
            u.specialCd = mbCd ? cdBase : 2.6 + Math.random() * 1.1;
          } else if (kind === 'cannon') {
            if (u.type === KAIEN_ID && u.phase >= 2) {
              // Protocol §7.7: Phase 2 cannonballs follow a lofted ballistic arc
              const grav = 11.5;
              const flight = Math.max(0.55, Math.min(1.45, d / 13.5));
              const vxC = aimVec.x / flight;
              const vzC = aimVec.z / flight;
              const vyC = (aimVec.y + 0.5 * grav * flight * flight) / flight;
              spawnFoeShot('cannon', f, from, V(vxC, vyC, vzC), 28, 2.8, grav);
            } else {
              spawnFoeShot('cannon', f, from, aimVec.normalize().multiplyScalar(19), 26, 2.4, 3.2);
            }
            burst(from, 520, 0.14, 0xff7020);
            sound(110, 0.28);
            u.specialCd = mbCd ? cdBase : 3.6 + Math.random() * 1.4;
          } else if (kind === 'tessen') {
            const baseYaw = Math.atan2(aimVec.x, aimVec.z);
            [-0.14, 0.14].forEach((off) => {
              const sv = V(Math.sin(baseYaw + off), aimVec.y / (d || 1) * 0.4, Math.cos(baseYaw + off)).normalize().multiplyScalar(12.5);
              spawnFoeShot('orb', f, from.clone(), sv, 13, 3.4, 0, { visual: 'tessen' });
            });
            sound(480, 0.18);
            u.specialCd = mbCd ? cdBase : 3.4 + Math.random() * 1.2;
          } else if (kind === 'venom') {
            const flight = Math.max(0.55, Math.min(1.1, d / 11));
            const vxF = aimVec.x / flight;
            const vzF = aimVec.z / flight;
            const vyF = (aimVec.y + 0.5 * 14 * flight * flight) / flight;
            spawnFoeShot('flask', f, from, V(vxF, vyF, vzF), 10, 2.2, 14);
            sound(620, 0.12);
            u.specialCd = mbCd ? cdBase : 4.6 + Math.random() * 1.6;
          } else if (kind === 'orb') {
            if (u.type === OBORO_ID && u.phase >= 3) {
              // Protocol §7.3 & §7.7: Phase 3 Oboro fires 3 curved spirit orbs
              const baseDir = aimVec.clone().normalize();
              const yawOffsets = [-0.24, 0, 0.24];
              const upAxis = V(0, 1, 0);
              for (let oi = 0; oi < OBORO_P3_ORB_COUNT; oi++) {
                const curvedDir = baseDir.clone().applyAxisAngle(upAxis, yawOffsets[oi] ?? 0).multiplyScalar(7.6);
                const delayMs = oi * 220;
                if (delayMs === 0) {
                  spawnFoeShot('orb', f, from.clone(), curvedDir, 15, 4.2, 0);
                  sound(310, 0.2);
                } else {
                  laterSim(() => {
                    if (!u.dead && u.hurt <= 0 && u.broken <= 0) {
                      const curFrom = f.position.clone().setY(f.position.y + 1.3 * f.scale.y);
                      spawnFoeShot('orb', f, curFrom, curvedDir, 15, 4.2, 0);
                      sound(310 + oi * 25, 0.18);
                    }
                  }, delayMs / 1000, u);
                }
              }
              u.specialCd = mbCd ? cdBase : 4.0 + Math.random() * 1.2;
            } else if (u.type === OBORO_ID) {
              // Protocol §7.7: Phase 1-2 single spirit orb launches with slight lateral curve offset
              const curveYaw = Math.random() < 0.5 ? -0.18 : 0.18;
              const curvedDir = aimVec.clone().normalize().applyAxisAngle(V(0, 1, 0), curveYaw).multiplyScalar(7.4);
              spawnFoeShot('orb', f, from, curvedDir, 15, 4.2, 0);
              sound(310, 0.24);
              u.specialCd = mbCd ? cdBase : 3.6 + Math.random() * 1.1;
            } else if (u.type === SUIGETSU_ID && u.phase >= 3) {
              // Protocol §7.3: Phase 3 fires 3 staggered spirit orbs with slight lateral spread
              const baseDir = aimVec.clone().normalize();
              const yawOffsets = [-0.14, 0, 0.14];
              const upAxis = V(0, 1, 0);
              for (let oi = 0; oi < SUIGETSU_P3_ORB_COUNT; oi++) {
                const spreadDir = baseDir.clone().applyAxisAngle(upAxis, yawOffsets[oi] ?? 0).multiplyScalar(7.2);
                const delayMs = oi * 240;
                if (delayMs === 0) {
                  spawnFoeShot('orb', f, from.clone(), spreadDir, 15, 4.2, 0);
                  sound(310, 0.2);
                } else {
                  laterSim(() => {
                    if (!u.dead && u.hurt <= 0 && u.broken <= 0) {
                      const curFrom = f.position.clone().setY(f.position.y + 1.3 * f.scale.y);
                      spawnFoeShot('orb', f, curFrom, spreadDir, 15, 4.2, 0);
                      sound(310 + oi * 25, 0.18);
                    }
                  }, delayMs / 1000, u);
                }
              }
              u.specialCd = mbCd ? cdBase : 4.2 + Math.random() * 1.2;
            } else {
              spawnFoeShot('orb', f, from, aimVec.normalize().multiplyScalar(7.2), u.y.miniBoss ? 17 : 14, 4.2, 0);
              sound(310, 0.25);
              u.specialCd = mbCd ? cdBase : 3.8 + Math.random() * 1.2;
            }
          } else if (kind === 'bolt') {
            const boltDur = u.type === HAYATE_ID && u.phase >= 3 ? HAYATE_P3_BOLT_DELAY_DUR : 0.95;
            spawnBoltStrike(f, P.position.x, groundY(P.position.x, P.position.z), P.position.z, 2.75, boltDur);
            u.specialCd = mbCd ? cdBase : 4.4 + Math.random() * 1.5;
          }
        }
      } else if (a) {
        const activeAtk = a;
        const k = activeAtk.k;
        activeAtk.prev = activeAtk.t;
        activeAtk.t += dt;
        want = poseAt(k, activeAtk.t);
        if (activeAtk.t < k.w && d > u.reach && !k.peril) stepFoe(f, f.rotation.y, 1.6 * dt);
        if (k.lunge && activeAtk.t > k.w - 0.12 && activeAtk.t < k.w + k.a && d > 1.2) stepFoe(f, f.rotation.y, k.lunge * dt);
        // Takeshi composite hop, flank side-step, retreat half-step, and non-homing wind blades/waves
        if (k.hopUp && activeAtk.prev <= 0.01 && (u.jumpY || 0) <= 0) {
          u.jumpVy = k.hopUp;
          u.jumpY = 0.05;
        }
        if (k.sideStep && activeAtk.t > 0.04 && activeAtk.t < k.w * 0.92) {
          stepFoe(f, to + 1.57 * k.sideStep, 4.4 * dt);
        }
        if (k.stepBack && activeAtk.t > k.w * 0.25 && activeAtk.t < k.w + k.a * 0.65) {
          stepFoe(f, to + Math.PI, k.stepBack * 2.8 * dt);
        }
        if (k.windBlade && activeAtk.prev < k.w + 0.02 && activeAtk.t >= k.w + 0.02) {
          if (!lineCrossesSmoke(fp, P.position)) {
            const fromW = V(fp.x, fp.y + 1.25 * y.sc, fp.z);
            const aimW = V(P.position.x - fromW.x, P.position.y + 1.05 - fromW.y, P.position.z - fromW.z);
            const distW = Math.hypot(aimW.x, aimW.z) || 1;
            const dirW = V(aimW.x / distW, clamp(aimW.y / distW, -0.18, 0.18), aimW.z / distW).normalize();
            // Strictly non-homing air blade moving toward player position at release (horiz or vert)
            const wbAxis = u.type === TAKESHI_ID ? pickTakeshiWindBladeAxis(k) : 'horiz';
            spawnFoeShot('wind_blade', f, fromW, dirW.multiplyScalar(15.5), u.phase >= 2 ? 21 : 18, 1.35, 0, { axis: wbAxis });
            burst(fromW, 1250, 0.07, 0xff78a2);
            sound(560, 0.18);
          }
        }
        if (k.windWave && activeAtk.prev < k.w + 0.03 && activeAtk.t >= k.w + 0.03) {
          if (k.windWave === 'ground') {
            spawnFoeWave(fp.x, fp.y, fp.z, 6.2, 7.6, 'wind_ground');
            burst(V(fp.x, fp.y + 0.35, fp.z), 880, 0.12, 0xff78a2);
            sound(280, 0.22);
          } else {
            const fromWv = V(fp.x, fp.y + 1.15 * y.sc, fp.z);
            const fwdYaw = f.rotation.y;
            const dirWv = V(Math.sin(fwdYaw), 0, Math.cos(fwdYaw));
            const spdWv = k.hayateFanGust ? 15.0 : k.windWave === 'short' ? 12.2 : 14.2;
            const lifeWv = k.hayateFanGust ? 0.56 : k.windWave === 'short' ? 0.52 : 0.92;
            const gustDmg = k.hayateFanGust ? 0 : 22;
            // Strictly non-homing wind wave
            spawnFoeShot('wind_wave', f, fromWv, dirWv.multiplyScalar(spdWv), gustDmg, lifeWv, 0);
            burst(fromWv, 1080, 0.08, k.hayateFanGust ? 0x82f0ff : 0xff9ab6);
            sound(k.hayateFanGust ? 520 : 440, 0.2);
          }
        }
        if (k.groundWave && activeAtk.prev < k.w + 0.04 && activeAtk.t >= k.w + 0.04) {
          const effWave = k.groundWave === 'circular' && u.phase >= 2 ? 'circular_p2' : k.groundWave;
          if (effWave === 'circular' || effWave === 'circular_p2') {
            const isP2 = effWave === 'circular_p2';
            spawnFoeWave(fp.x, fp.y, fp.z, isP2 ? 8.8 : 6.8, isP2 ? 8.6 : 7.4, isP2 ? 'slam_p2' : 'slam');
            burst(V(fp.x, fp.y + 0.4, fp.z), isP2 ? 120 : 88, isP2 ? 0.22 : 0.17, isP2 ? 0xff4c18 : 0xff7020);
            shake = Math.max(shake, isP2 ? 0.36 : 0.26);
            sound(isP2 ? 128 : 155, 0.28);
          } else {
            // Linear, jumpable, non-homing forward shockwave (short or forward)
            const fromG = V(fp.x, fp.y + 0.12, fp.z);
            const fwdYaw = f.rotation.y;
            const dirG = V(Math.sin(fwdYaw), 0, Math.cos(fwdYaw));
            const spdG = effWave === 'short' ? 11.4 : 13.0;
            const lifeG = effWave === 'short' ? 0.48 : 0.78;
            spawnFoeShot('ground_wave', f, fromG, dirG.multiplyScalar(spdG), u.phase >= 2 ? 24 : 20, lifeG, 0);
            burst(fromG, 180, 0.12, 0xff8a30);
            shake = Math.max(shake, 0.24);
            sound(185, 0.24);
          }
        }
        if (k.ironFortress && activeAtk.t < k.w + k.a && u.phase === 1) {
          u.kuroganeIronFortress = Math.max(u.kuroganeIronFortress || 0, 0.25);
        }
        if (k.pistolShot && u.phase >= 3 && activeAtk.prev < k.w + 0.02 && activeAtk.t >= k.w + 0.02) {
          activeAtk.done = true;
          const waveBlocked = u.type === KUROGANE_ID && (u.kuroganeWavePistolCd || 0) > 0;
          if (!lineCrossesSmoke(fp, P.position) && !waveBlocked) {
            const fromP = V(fp.x, fp.y + 1.32 * y.sc, fp.z);
            const aimP = V(P.position.x - fromP.x, P.position.y + 1.08 - fromP.y, P.position.z - fromP.z);
            const dP = Math.hypot(aimP.x, aimP.z) || 1;
            const dirP = V(aimP.x / dP, clamp(aimP.y / dP, -0.22, 0.22), aimP.z / dP).normalize();
            // Linear, non-homing deflectable pistol shot — deflecting NEVER raises Kurogane's posture!
            spawnFoeShot('pistol', f, fromP, dirP.multiplyScalar(23.5), k.pistolDmg ?? k.dm, 1.35, 0);
            burst(fromP.clone().addScaledVector(dirP, 0.55), 1150, 0.08, 0xffd070);
            shake = Math.max(shake, 0.16);
            sound(185, 0.14);
          }
        }
        if (k.flameWave && activeAtk.prev < k.w + 0.04 && activeAtk.t >= k.w + 0.04) {
          if (u.type === KUROGANE_ID) {
            u.kuroganeWavePistolCd = KUROGANE_WAVE_PISTOL_MIN_GAP;
          }
          if (k.flameWave === 'circular') {
            spawnFoeWave(fp.x, fp.y, fp.z, 7.6, 8.0, 'slam');
            burst(V(fp.x, fp.y + 0.4, fp.z), 120, 0.2, 0xff6e24);
            shake = Math.max(shake, 0.3);
            sound(145, 0.28);
          } else {
            // Linear, jumpable, non-homing fiery ground fissure (short or forward)
            const fromF = V(fp.x, fp.y + 0.14, fp.z);
            const fwdYaw = f.rotation.y;
            const dirF = V(Math.sin(fwdYaw), 0, Math.cos(fwdYaw));
            const spdF = k.flameWave === 'short' ? 11.2 : 13.4;
            const lifeF = k.flameWave === 'short' ? 0.52 : 0.86;
            spawnFoeShot('ground_wave', f, fromF, dirF.multiplyScalar(spdF), u.phase >= 3 ? 28 : 24, lifeF, 0);
            burst(fromF, 210, 0.14, 0xff6e24);
            shake = Math.max(shake, 0.26);
            sound(175, 0.26);
          }
        }
        // Sheath Rhythm click + faint glint at iaido draw windup onset
        if (u.type === TAKESHI_ID && k.sheathDraw && activeAtk.prev <= 0.001) {
          sound(2400, 0.05);
          burst(fp.clone().setY(fp.y + 1.05 * y.sc), 2200, 0.05, 0xfff4d0);
        }
        // Telegraph audio & lightning charge sparks tuned per attack
        if (activeAtk.prev < k.w - 0.25 && activeAtk.t >= k.w - 0.25) {
          if (k.peril === 4) {
            sound(1750, 0.12);
            burst(fp.clone().setY(fp.y + 1.8 * y.sc), 1500, 0.04, 0x6af0ff);
          } else if (u.type === TAKESHI_ID && k.secondThrust) {
            sound(1120, 0.14);
            burst(fp.clone().setY(fp.y + 1.25 * y.sc), 2100, 0.09, 0xffe488);
            spawnSlashWave(fp.clone().setY(fp.y + 1.15 * y.sc), 1.9, 0xff1a3a, 0.1);
          } else if (k.peril === 3) sound(820, 0.09);
          else if (k.peril === 2) sound(u.type === TAKESHI_ID ? 520 : 420, 0.1);
          else if (k.peril === 1) sound(210, 0.12);
          else sound(1100, 0.08);
        }
        // Colossus Golem & Mini-Boss Ground Slam / Terror Shockwaves
        if (u.type === 'colossus_golem' && k.peril === 1 && activeAtk.prev < k.w + 0.05 && activeAtk.t >= k.w + 0.05) {
          spawnFoeWave(fp.x, fp.y, fp.z, 9.5, 8.2, 'slam');
          burst(V(fp.x, fp.y + 0.4, fp.z), 90, 0.22, 0xff7020);
          shake = 0.36;
          u.ventOpen = 3.2;
          say('⚠ عملاق البرونز! اقفز فوق الموجة ثم اضرب صدره الساخن!', 1.2);
        } else if (bossTac(u.type)?.slamWave && k.peril === 1 && activeAtk.prev < k.w + 0.05 && activeAtk.t >= k.w + 0.05) {
          const isTideHigh = u.type === KAIEN_ID && (u.kaienTideActiveT || 0) > 0;
          const wRad = isTideHigh ? 8.8 * KAIEN_TIDE_WAVE_RAD_MUL : 8.8;
          const wSpd = isTideHigh ? 7.8 * KAIEN_TIDE_WAVE_SPD_MUL : 7.8;
          spawnFoeWave(fp.x, fp.y, fp.z, wRad, wSpd, 'slam');
          burst(V(fp.x, fp.y + 0.4, fp.z), isTideHigh ? 140 : 80, isTideHigh ? 0.22 : 0.18, isTideHigh ? 0x42e0c4 : 0xff7020);
          shake = Math.max(shake, isTideHigh ? 0.34 : 0.28);
          if (u.type === HOMURA_ID && k.homuraEruption) {
            const pTarget = clampHomuraArenaPoint(P.position.x, P.position.z, arenaSession ? undefined : u.y.arena, 2.2);
            const offsets: [number, number][] = [
              [pTarget.x, pTarget.z],
              [pTarget.x + 3.2, pTarget.z - 2.6],
              [pTarget.x - 3.2, pTarget.z + 2.6],
            ];
            for (const [ox, oz] of offsets) {
              const cp = clampHomuraArenaPoint(ox, oz, arenaSession ? undefined : u.y.arena, 2.0);
              spawnEmberZone(cp.x, groundY(cp.x, cp.z), cp.z, HOMURA_EMBER_ZONE_RAD, HOMURA_EMBER_ZONE_DUR);
            }
            say('🌋 ثوران الأرض! تفادَ بقع الجمر المشتعلة!', 1.25);
          }
        } else if (bossTac(u.type)?.terrorWave && (k.peril === 1 || k.peril === 2) && activeAtk.prev < k.w + 0.05 && activeAtk.t >= k.w + 0.05) {
          spawnFoeWave(fp.x, fp.y, fp.z, 7.6, 5.8, 'terror');
          burst(V(fp.x, fp.y + 0.5, fp.z), 180, 0.15, 0xb858ff);
          sound(220, 0.26);
        }
        if (u.type === KAGE_ID && k.kageBarrierCast && activeAtk.prev < k.w + 0.04 && activeAtk.t >= k.w + 0.04 && !u.kageBarrierActive) {
          u.kageBarrierActive = true;
          setKageBarrierVisual(true);
          clampPlayerToKageBarrier();
          spawnFoeWave(fp.x, fp.y, fp.z, 9.2, 8.0, 'slam');
          burst(V(fp.x, fp.y + 0.6, fp.z), 1600, 0.16, 0xff2c38);
          shake = Math.max(shake, 0.34);
          sound(98, 0.42);
          say('⚔ حاجز القصر الإمبراطوري! تقلّصت ساحة القتال القرمزية!', 2.2);
        }
        if (k.peril === 4 && activeAtk.t < k.w && Math.random() < dt * 8) {
          const tip = blade(f, want, u.len)[1];
          spawnLightningBolt(fp.clone().setY(fp.y + 1.6 * y.sc), tip, 0x7af4ff);
        }
        // Perilous Attack Counter Windows (different timing per peril kind)
        // 3: Thrust -> Mikiri Counter window (tight reaction right around thrust onset)
        if (
          !activeAtk.done &&
          k.peril === 3 &&
          roll >= 0 &&
          roll < (has('mikiri_eye') ? 0.78 : 0.6) &&
          activeAtk.t >= k.w - (has('mikiri_eye') ? 0.36 : 0.28) &&
          activeAtk.t <= k.w + k.a + (has('mikiri_eye') ? 0.14 : 0.06) &&
          d < u.reach + (has('mikiri_eye') ? 2.15 : 1.65) &&
          (rx * dx + rz * dz) / (d || 1) < -0.35
        ) {
          activeAtk.done = true;
          roll = -1;
          face2(f);
          const nx = fp.x + (dx / (d || 1)) * 0.95 * y.sc;
          const nz = fp.z + (dz / (d || 1)) * 0.95 * y.sc;
          if (!blocked(nx, nz, 0.3, P.position.y)) {
            P.position.x = nx;
            P.position.z = nz;
          }
          me.a = null;
          me.artSeq = null;
          me.artCharge = null;
          me.actAnim = { kind: 'mikiri', t: 0, dur: 0.48, target: f };
          addPo(u, 45 * y.pm * (has('mikiri_eye') ? 1.35 : 1));
          if (u.type === TAKESHI_ID) {
            u.takeshiDoubleThrustMikiri = true;
            u.takeshiPerilCd = TAKESHI_PERIL_MIN_GAP;
          }
          if (u.shieldUp) {
            if (u.type === KUROGANE_ID) {
              const sc = advanceKuroganeShieldCracks(u.kuroganeShieldCracks || 0);
              u.kuroganeShieldCracks = sc.cracks;
              if (u.kuroganeCrackMeshes) {
                u.kuroganeCrackMeshes.forEach((cm, idx) => (cm.visible = u.phase === 1 && idx < sc.cracks));
              }
              if (sc.shattered) {
                u.shieldBroken = KUROGANE_SHIELD_BREAK_DUR;
                u.shieldUp = false;
                u.hurt = Math.max(u.hurt, 1.45);
                addPo(u, 22 * y.pm);
                say('💥 تحطم درع كوروغانيه (3/3) — 7 ثوانٍ مكشوف!', 1.35);
              } else {
                say(`تشقق الدرع (${sc.cracks}/3)!`, 1.0);
              }
            } else {
              u.shieldBroken = Math.max(u.shieldBroken || 0, 4.5);
              u.shieldUp = false;
            }
          }
          u.a = null;
          u.queue = [];
          u.hurt = 1.25;
          u.staggerKind = 'mikiri';
          burst(fp.clone().setY(fp.y + 0.9 * y.sc), 1850, 0.14, 0xff5a30);
          opening(
            f,
            u.type === TAKESHI_ID && k.secondThrust
              ? 'ميكيري مثالي على الطعنة الثانية! ميزة اتزان في المرحلة 2!'
              : 'ميكيري! دست السلاح — اضغط هجوم للطعن المضاد',
            'mikiri'
          );
          recordDrillEvent('mikiri');
          if (u.po >= 100) broke(u);
        }
        // 2: Sweep -> Jump clearance & Sweep Kick Counter window (deduplicated per attack instance)
        else if (!activeAtk.done && k.peril === 2 && h > 0.26 && activeAtk.t >= k.w - 0.14 && activeAtk.t <= k.w + k.a + 0.2 && d < u.reach + 1.45) {
          activeAtk.done = true;
          if (tryRegisterSweepJump(me, activeAtk)) {
            me.sweepReady = { f, t: 0.9 };
            addPo(u, 18 * y.pm);
            say('تجنبت المسح! اضغط قفز أو هجوم في الجو للركل', 0.9);
            if (u.po >= 100) broke(u);
          }
        }
        // 4: Lightning -> Mid-air Catch for Reversal
        else if (!activeAtk.done && k.peril === 4 && h > 0.28 && activeAtk.t >= k.w - 0.12 && activeAtk.t <= k.w + k.a + 0.1 && d < u.reach + 2.8) {
          catchLightning(f, activeAtk);
        }
        if (!k.pistolShot) {
          sweep(
            f,
            activeAtk,
            (seg) => {
              const m = me.a;
              if (!k.peril && m && !m.k.kill && !m.done && m.t >= m.k.w && m.t <= m.k.w + m.k.a && gap(seg, blade(P, poseAt(m.k, m.t))) < 0.22) {
                const clashPt = seg[0].clone().lerp(seg[1], 0.5);
                activeAtk.done = true;
                const isArtPower = !!(m.artId || m.noBounce);
                if (!isArtPower) {
                  m.done = true;
                  addPo(me, 8);
                  me.po = Math.min(me.po, 99);
                  const pushX = P.position.x + (dx / (d || 1)) * 0.24;
                  const pushZ = P.position.z + (dz / (d || 1)) * 0.24;
                  if (!blocked(pushX, pushZ, 0.35, P.position.y)) {
                    P.position.x = pushX;
                    P.position.z = pushZ;
                  }
                  say('اشتباك نصلين!', 0.6);
                } else {
                  u.flinch = Math.max(u.flinch, 0.18);
                  say('كسر اشتباك النصلين!', 0.65);
                }
                addPo(u, (isArtPower ? 20 : 16) * y.pm);
                stepFoe(f, to + Math.PI, isArtPower ? 0.42 : 0.28);
                spawnSlashWave(clashPt, 1.85, 0xfff0b0, 0.05);
                burst(clashPt, 2150, isArtPower ? 0.085 : 0.1, 0xfff2b8);
                laterSim(() => sound(1480, 0.08), 0.038, u);
                if (u.po >= 100) broke(u);
                return;
              }
              const hitRadius = k.peril === 2 ? 0.7 : k.peril === 4 ? 0.85 : 0.45;
              if (gap(seg, axis(P)) < hitRadius) hitPlayer(f, activeAtk, seg[0].clone().lerp(seg[1], 0.6));
            },
            u.len,
            u.sw2
          );
        }
        if (u.a === activeAtk && activeAtk.t > k.w + k.a + (u.queue.length ? 0.1 : k.r * (rage ? 0.6 : 1) * (activeAtk.done ? 1 : 1.7))) {
          const bossProfStep = u.bossAI ? getBossAIProfile(u.type) : null;
          if (bossProfStep && u.bossAI) {
            const swingOutcome = activeAtk.done
              ? u.bossAI.lastOutcome === 'none'
                ? 'hit'
                : u.bossAI.lastOutcome
              : 'whiff';
            recordBossSwingOutcome(u.bossAI, swingOutcome);
            const fallbackNext = u.queue.length ? u.queue[0] : null;
            const brRes = chooseBossComboBranch(
              bossProfStep,
              u.bossAI,
              u.bossAI.stepIdx,
              swingOutcome,
              buildBossCtx(f, d, to),
              fallbackNext
            );
            const goroWhiffedSlam =
              u.type === GORO_ID && swingOutcome === 'whiff' && isGoroGroundSlamMove(k);
            if (goroWhiffedSlam) {
              // Signature mechanic: «ثقل الكانابو» — whiffed ground slam embeds kanabo for 0.8s punish window!
              if (k.peril) u.goroPerilCd = GORO_PERIL_MIN_GAP;
              u.goroPostComboSpecialCd = GORO_SPECIAL_LINK_MIN_GAP;
              u.goroKanaboEmbedT = GORO_KANABO_EMBED_DUR;
              u.goroChargeYaw = undefined;
              u.queue = [];
              u.a = null;
              u.cd = 0;
              burst(V(fp.x, fp.y + 0.25, fp.z), 1200, 0.16, 0x9b8064);
              shake = Math.max(shake, 0.24);
              sound(108, 0.3);
              say('ثقل الكانابو! انغرزت الهراوة في الأرض — فرصة عقاب!', 1.15);
            } else if (
              brRes.move &&
              !(u.type === TAKESHI_ID && brRes.move.peril && !k.peril && (u.takeshiPerilCd || 0) > 0) &&
              !(u.type === GORO_ID && brRes.move.peril && (!!k.peril || (u.goroPerilCd || 0) > 0)) &&
              !(
                u.type === KUROGANE_ID &&
                brRes.move.peril &&
                (u.kuroganePerilCd || 0) > 0 &&
                brRes.branchId !== 'b_p1_thrust_follow_close'
              ) &&
              !(u.type === SUIGETSU_ID && brRes.move.peril && (u.suigetsuPerilCd || 0) > 0) &&
              !(u.type === KAIEN_ID && brRes.move.peril && (u.kaienPerilCd || 0) > 0) &&
              !(u.type === SHINOBU_ID && brRes.move.peril && (u.shinobuPerilCd || 0) > 0) &&
              !(u.type === HOMURA_ID && brRes.move.peril && (u.homuraPerilCd || 0) > 0) &&
              !(u.type === HAYATE_ID && brRes.move.peril && (u.hayatePerilCd || 0) > 0) &&
              !(u.type === OBORO_ID && brRes.move.peril && (u.oboroPerilCd || 0) > 0) &&
              !(u.type === KAGE_ID && brRes.move.peril && (u.kagePerilCd || 0) > 0) &&
              !(
                u.type === SHINOBU_ID &&
                brRes.branchId?.includes('delay') &&
                (u.shinobuRhythmShiftsInCombo || 0) >= SHINOBU_MAX_RHYTHM_SHIFTS
              )
            ) {
              if (u.type === GORO_ID && k.peril && !brRes.move.peril) {
                u.goroPerilCd = GORO_PERIL_MIN_GAP;
              }
              if (u.type === KUROGANE_ID && k.peril && !brRes.move.peril) {
                u.kuroganePerilCd = KUROGANE_PERIL_MIN_GAP;
              }
              if (u.type === SUIGETSU_ID && k.peril && !brRes.move.peril) {
                u.suigetsuPerilCd = SUIGETSU_PERIL_MIN_GAP;
              }
              if (u.type === KAIEN_ID && k.peril && !brRes.move.peril) {
                u.kaienPerilCd = KAIEN_PERIL_MIN_GAP;
              }
              if (u.type === SHINOBU_ID) {
                if (k.peril && !brRes.move.peril) u.shinobuPerilCd = SHINOBU_PERIL_MIN_GAP;
                if (brRes.branchId?.includes('delay')) {
                  u.shinobuRhythmShiftsInCombo = (u.shinobuRhythmShiftsInCombo || 0) + 1;
                }
              }
              if (u.type === HOMURA_ID && k.peril && !brRes.move.peril) {
                u.homuraPerilCd = HOMURA_PERIL_MIN_GAP;
              }
              if (u.type === HAYATE_ID && k.peril && !brRes.move.peril) {
                u.hayatePerilCd = HAYATE_PERIL_MIN_GAP;
              }
              if (u.type === OBORO_ID && k.peril && !brRes.move.peril) {
                u.oboroPerilCd = OBORO_PERIL_MIN_GAP;
              }
              if (u.type === KAGE_ID && k.peril && !brRes.move.peril) {
                u.kagePerilCd = KAGE_PERIL_MIN_GAP;
              }
              if (brRes.queuedOverride) {
                u.queue = brRes.queuedOverride.slice();
              } else if (u.queue.length) {
                u.queue.shift();
              }
              u.a = startAtk(brRes.move);
              if (u.type === OBORO_ID && brRes.move.oboroPhantomFeint) {
                spawnSlashWave(fp.clone().setY(fp.y + 1.2 * y.sc), 2.1, 0xc864ff, 0.25);
                burst(fp.clone().setY(fp.y + 1.2 * y.sc), 420, 0.06, 0xe080ff);
              }
              if (brRes.move.peril) {
                say(['', brRes.move.oboroGrab ? '💀 قبضة الحارس! راوغها لا تصدّها!' : 'خطر: ابتعد', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ هجوم برق: اقفز واقطع في الجو!'][brRes.move.peril], 0.95);
              }
            } else {
              if (u.type === TAKESHI_ID && k.peril) {
                u.takeshiPerilCd = TAKESHI_PERIL_MIN_GAP;
              }
              if (u.type === GORO_ID) {
                if (k.peril) u.goroPerilCd = GORO_PERIL_MIN_GAP;
                u.goroPostComboSpecialCd = GORO_SPECIAL_LINK_MIN_GAP;
              }
              if (u.type === KUROGANE_ID) {
                if (k.peril) u.kuroganePerilCd = KUROGANE_PERIL_MIN_GAP;
                u.kuroganePostComboSpecialCd = KUROGANE_SPECIAL_LINK_MIN_GAP;
                if (brRes.branchId === 'kurogane_ib_stop_shield' && u.phase === 1 && u.shieldUp) {
                  u.kuroganeIronFortress = 0.85;
                  say('🛡 كوروغانيه أوقف السلسلة ورفع درعه!', 0.95);
                }
              }
              if (u.type === SUIGETSU_ID) {
                if (k.peril) u.suigetsuPerilCd = SUIGETSU_PERIL_MIN_GAP;
                u.suigetsuPostComboSpecialCd = SUIGETSU_SPECIAL_LINK_MIN_GAP;
              }
              if (u.type === KAIEN_ID) {
                if (k.peril) u.kaienPerilCd = KAIEN_PERIL_MIN_GAP;
                u.kaienPostComboSpecialCd = KAIEN_SPECIAL_LINK_MIN_GAP;
              }
              if (u.type === SHINOBU_ID) {
                if (k.peril) u.shinobuPerilCd = SHINOBU_PERIL_MIN_GAP;
                u.shinobuPostComboSpecialCd = SHINOBU_SPECIAL_LINK_MIN_GAP;
              }
              if (u.type === HOMURA_ID) {
                if (k.peril) u.homuraPerilCd = HOMURA_PERIL_MIN_GAP;
                u.homuraPostComboSpecialCd = HOMURA_SPECIAL_LINK_MIN_GAP;
              }
              if (u.type === HAYATE_ID) {
                if (k.peril) u.hayatePerilCd = HAYATE_PERIL_MIN_GAP;
                u.hayatePostComboSpecialCd = HAYATE_SPECIAL_LINK_MIN_GAP;
              }
              if (u.type === OBORO_ID) {
                if (k.peril) u.oboroPerilCd = OBORO_PERIL_MIN_GAP;
                u.oboroPostComboSpecialCd = OBORO_SPECIAL_LINK_MIN_GAP;
              }
              if (u.type === KAGE_ID) {
                if (k.peril) u.kagePerilCd = KAGE_PERIL_MIN_GAP;
                u.kagePostComboSpecialCd = KAGE_SPECIAL_LINK_MIN_GAP;
              }
              u.queue = [];
              u.a = null;
              if (u.bossAI) {
                u.bossAI.activeComboId = null;
                u.bossAI.activeBranchId = null;
                u.bossAI.stepIdx = 0;
              }
              const recMul =
                u.type === TAKESHI_ID
                  ? Math.max(brRes.recoveryMul, computeTakeshiRecoveryScale([k], swingOutcome === 'whiff', u.po / 100))
                  : u.type === GORO_ID
                    ? Math.max(brRes.recoveryMul, computeGoroRecoveryScale([k], swingOutcome === 'whiff', u.po / 100))
                    : u.type === KUROGANE_ID
                      ? Math.max(brRes.recoveryMul, computeKuroganeRecoveryScale([k], swingOutcome === 'whiff', u.po / 100))
                      : brRes.recoveryMul;
              u.cd = computeBossRecoveryCooldown(bossProfStep, u.bossAI, recMul, swingOutcome);
              const mbSide = bossTac(u.type)?.sidestepChance;
              if (brRes.reposition || (mbSide && Math.random() < mbSide)) u.hop = 0.26;
            }
          } else if (u.queue.length) {
            const nextQueued = u.queue.shift()!;
            if (u.type === TAKESHI_ID && k.peril && !nextQueued.peril) {
              u.takeshiPerilCd = TAKESHI_PERIL_MIN_GAP;
            }
            if (u.type === GORO_ID && k.peril && !nextQueued.peril) {
              u.goroPerilCd = GORO_PERIL_MIN_GAP;
            }
            if (u.type === KUROGANE_ID && k.peril && !nextQueued.peril) {
              u.kuroganePerilCd = KUROGANE_PERIL_MIN_GAP;
            }
            if (u.type === SUIGETSU_ID && k.peril && !nextQueued.peril) {
              u.suigetsuPerilCd = SUIGETSU_PERIL_MIN_GAP;
            }
            if (u.type === KAIEN_ID && k.peril && !nextQueued.peril) {
              u.kaienPerilCd = KAIEN_PERIL_MIN_GAP;
            }
            if (u.type === SHINOBU_ID && k.peril && !nextQueued.peril) {
              u.shinobuPerilCd = SHINOBU_PERIL_MIN_GAP;
            }
            if (u.type === HOMURA_ID && k.peril && !nextQueued.peril) {
              u.homuraPerilCd = HOMURA_PERIL_MIN_GAP;
            }
            if (u.type === HAYATE_ID && k.peril && !nextQueued.peril) {
              u.hayatePerilCd = HAYATE_PERIL_MIN_GAP;
            }
            if (u.type === OBORO_ID && k.peril && !nextQueued.peril) {
              u.oboroPerilCd = OBORO_PERIL_MIN_GAP;
            }
            if (u.type === KAGE_ID && k.peril && !nextQueued.peril) {
              u.kagePerilCd = KAGE_PERIL_MIN_GAP;
            }
            u.a = startAtk(nextQueued);
          } else {
            if (u.type === TAKESHI_ID && k.peril) {
              u.takeshiPerilCd = TAKESHI_PERIL_MIN_GAP;
            }
            if (u.type === GORO_ID) {
              if (k.peril) u.goroPerilCd = GORO_PERIL_MIN_GAP;
              u.goroPostComboSpecialCd = GORO_SPECIAL_LINK_MIN_GAP;
            }
            if (u.type === KUROGANE_ID) {
              if (k.peril) u.kuroganePerilCd = KUROGANE_PERIL_MIN_GAP;
              u.kuroganePostComboSpecialCd = KUROGANE_SPECIAL_LINK_MIN_GAP;
            }
            if (u.type === SUIGETSU_ID) {
              if (k.peril) u.suigetsuPerilCd = SUIGETSU_PERIL_MIN_GAP;
              u.suigetsuPostComboSpecialCd = SUIGETSU_SPECIAL_LINK_MIN_GAP;
            }
            if (u.type === KAIEN_ID) {
              if (k.peril) u.kaienPerilCd = KAIEN_PERIL_MIN_GAP;
              u.kaienPostComboSpecialCd = KAIEN_SPECIAL_LINK_MIN_GAP;
            }
            if (u.type === SHINOBU_ID) {
              if (k.peril) u.shinobuPerilCd = SHINOBU_PERIL_MIN_GAP;
              u.shinobuPostComboSpecialCd = SHINOBU_SPECIAL_LINK_MIN_GAP;
            }
            if (u.type === HOMURA_ID) {
              if (k.peril) u.homuraPerilCd = HOMURA_PERIL_MIN_GAP;
              u.homuraPostComboSpecialCd = HOMURA_SPECIAL_LINK_MIN_GAP;
            }
            if (u.type === HAYATE_ID) {
              if (k.peril) u.hayatePerilCd = HAYATE_PERIL_MIN_GAP;
              u.hayatePostComboSpecialCd = HAYATE_SPECIAL_LINK_MIN_GAP;
            }
            if (u.type === OBORO_ID) {
              if (k.peril) u.oboroPerilCd = OBORO_PERIL_MIN_GAP;
              u.oboroPostComboSpecialCd = OBORO_SPECIAL_LINK_MIN_GAP;
            }
            if (u.type === KAGE_ID) {
              if (k.peril) u.kagePerilCd = KAGE_PERIL_MIN_GAP;
              u.kagePostComboSpecialCd = KAGE_SPECIAL_LINK_MIN_GAP;
            }
            u.a = null;
            u.cd = (rage ? 0.25 : 0.6) + Math.random() * 0.8;
            const mbSide = bossTac(u.type)?.sidestepChance;
            if ((u.type === 'iron_dancer' && Math.random() < 0.45) || (mbSide && Math.random() < mbSide)) u.hop = 0.26;
          }
          // Signature «حرارة النصل»: Homura fills Blade Heat on attacks; at 100 he plunges his greatsword for a 2s cool-down punish window
          if (u.type === HOMURA_ID && !u.dead && !u.broken && (u.homuraCoolTimer || 0) <= 0) {
            const hStep = stepHomuraBladeHeat(u.homuraBladeHeat || 0, k.heavy || k.peril ? 16 : 10);
            u.homuraBladeHeat = hStep.heat;
            if (hStep.overheated) {
              u.homuraCoolTimer = HOMURA_BLADE_COOL_DUR;
              u.hurt = Math.max(u.hurt, HOMURA_BLADE_COOL_DUR);
              u.a = null;
              u.queue = [];
              if (u.bossAI) u.bossAI.activeComboId = null;
              burst(fp.clone().setY(fp.y + 1.2 * y.sc), 1600, 0.14, 0xff7020);
              sound(118, 0.34);
              say('🔥 امتلأت حرارة النصل! هومورا يغرس سيفه للتبريد (2ث) — هاجمه الآن!', 1.8);
            }
          }
        }
      } else if (u.hurt <= 0) {
        const mbTac = bossTac(u.type);
        // Archetype Special Tactical Actions
        if (u.type === 'archer_sniper') {
          if (d < 5.5) {
            stepFoe(f, to + Math.PI, 3.3 * dt);
            mv = 3.3;
          } else if ((u.specialCd || 0) <= 0 && d <= 26) {
            u.aimKind = 'snipe';
            u.aimT = 0;
            u.aimDur = 1.15;
            say('⚠ قنّاص يصوّب عليك! راوغ أو صدّ السهم أو اسحبه بالخطاف!', 1.0);
          } else if (d > 14) {
            mv = y.spd * 0.85;
            stepFoe(f, f.rotation.y, mv * dt);
          }
        } else if (u.type === 'beast_wolf' && (u.specialCd || 0) <= 0 && d >= 3.2 && d <= 9.5 && (u.jumpY || 0) <= 0) {
          u.jumpVy = 6.2;
          u.jumpY = 0.05;
          u.specialCd = 3.4 + Math.random() * 1.4;
          sound(440, 0.16);
        } else if (
          u.y.antiAir &&
          !u.y.boss &&
          u.type !== 'beast_wolf' &&
          (u.specialCd || 0) <= 0 &&
          d >= 2.8 &&
          d <= 8.2 &&
          (u.jumpY || 0) <= 0 &&
          Math.random() < 0.032
        ) {
          u.jumpVy = u.type === 'mnk' || u.type === 'mb_temple' ? 6.4 : 5.7;
          u.jumpY = 0.05;
          u.specialCd = 4.6 + Math.random() * 2.2;
          burst(fp.clone().setY(fp.y + 0.2), 540, 0.04, 0xffe49c);
        } else if (u.type === 'venom_viper' && (u.specialCd || 0) <= 0 && d >= 3.0 && d <= 13) {
          u.aimKind = 'venom';
          u.aimT = 0;
          u.aimDur = 0.55;
        } else if (u.type === 'terror_wraith' && (u.blinkCd || 0) <= 0 && d < 12) {
          const sDir = Math.random() < 0.5 ? -1 : 1;
          const bx = fp.x + Math.cos(to) * sDir * 4.5;
          const bz = fp.z - Math.sin(to) * sDir * 4.5;
          if (!blocked(bx, bz, 0.45, fp.y)) {
            burst(fp.clone().setY(fp.y + 1.2), 340, 0.04, 0xc864ff);
            fp.x = bx;
            fp.z = bz;
            burst(fp.clone().setY(fp.y + 1.2), 340, 0.04, 0xc864ff);
          }
          u.blinkCd = 5.2 + Math.random() * 2;
        } else if (u.type === 'terror_wraith' && (u.specialCd || 0) <= 0 && d <= 18) {
          if (d < 6.8 && Math.random() < 0.55) {
            spawnFoeWave(fp.x, fp.y, fp.z, 7.6, 5.4, 'terror');
            sound(220, 0.35);
            u.specialCd = 4.8 + Math.random() * 1.4;
          } else {
            u.aimKind = 'orb';
            u.aimT = 0;
            u.aimDur = 0.6;
          }
        } else if (u.type === 'storm_caller' && (u.specialCd || 0) <= 0 && d >= 3.4 && d <= 20) {
          u.aimKind = 'bolt';
          u.aimT = 0;
          u.aimDur = 0.6;
          sound(1650, 0.12);
        } else if (
          MAIN_BOSS_MAP[u.type]?.tactics.blinkCd &&
          (u.blinkCd || 0) <= 0 &&
          d >= 3.2 &&
          d < 14 &&
          !(u.type === SHINOBU_ID && u.shinobuLastBlinked) &&
          !(u.type === OBORO_ID && u.oboroVanishDisabled)
        ) {
          const bRange = MAIN_BOSS_MAP[u.type].tactics.blinkCd!;
          const sDir: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
          let bx = fp.x + Math.cos(to) * sDir * 4.6;
          let bz = fp.z - Math.sin(to) * sDir * 4.6;
          let shinobuDirLabel = '';
          let oboroDirLabel = '';
          if (u.type === SUIGETSU_ID) {
            const safeDest = pickSuigetsuBlinkDest(
              fp.x,
              fp.z,
              P.position.x,
              P.position.z,
              P.rotation.y,
              arenaSession ? undefined : u.y.arena,
              sDir,
              4.6
            );
            bx = safeDest.x;
            bz = safeDest.z;
          } else if (u.type === SHINOBU_ID) {
            const safeDest = pickShinobuBlinkDest(
              fp.x,
              fp.z,
              P.position.x,
              P.position.z,
              P.rotation.y,
              arenaSession ? undefined : u.y.arena,
              sDir,
              4.6
            );
            bx = safeDest.x;
            bz = safeDest.z;
            shinobuDirLabel = safeDest.dirLabel;
          } else if (u.type === OBORO_ID) {
            const safeDest = pickOboroBlinkDest(
              fp.x,
              fp.z,
              P.position.x,
              P.position.z,
              P.rotation.y,
              arenaSession ? undefined : u.y.arena,
              sDir,
              (cx, cz) => blocked(cx, cz, 0.45, fp.y),
              4.6
            );
            bx = safeDest.x;
            bz = safeDest.z;
            oboroDirLabel = safeDest.dirLabel;
          }
          const ar = u.y.arena;
          const inAr = !ar || arenaSession || (bx >= ar[0] + 1 && bx <= ar[1] - 1 && bz >= ar[2] + 1 && bz <= ar[3] - 1);
          if (inAr && !blocked(bx, bz, 0.45, fp.y)) {
            const fxCol = u.type === SHINOBU_ID ? 0x52e86a : 0xb858ff;
            const oldX = fp.x;
            const oldZ = fp.z;
            burst(fp.clone().setY(fp.y + 1.2), 340, 0.05, fxCol);
            if (u.type === SHINOBU_ID) {
              // Signature «أثر الخيزران»: directional emerald bamboo-rustle trail toward destination
              for (let step = 1; step <= 4; step++) {
                const frac = step / 5;
                const tx = oldX + (bx - oldX) * frac;
                const tz = oldZ + (bz - oldZ) * frac;
                burst(V(tx, fp.y + 1.1 + step * 0.15, tz), 420, 0.07, 0x3cff80);
              }
            } else if (u.type === OBORO_ID) {
              // Signature «الظل الصادق»: Vault torch shadows point toward Oboro's real destination
              showOboroTorchShadowCues(bx, bz);
            }
            fp.x = bx;
            fp.z = bz;
            burst(fp.clone().setY(fp.y + 1.2), 340, 0.05, fxCol);
            if (u.type === SUIGETSU_ID) {
              u.suigetsuPostBlinkCd = SUIGETSU_POST_BLINK_SAFETY;
              u.cd = Math.max(u.cd, SUIGETSU_POST_BLINK_SAFETY);
              say('⚠ انتقال آني!', 0.9);
            } else if (u.type === SHINOBU_ID) {
              u.shinobuJustVanishedT = SHINOBU_VANISH_EXPOSE_WINDOW;
              u.shinobuLastBlinked = true;
              sound(680, 0.11);
              say(`🍃 اهتزّ الخيزران نحو ${shinobuDirLabel} — اختفت شينوبو!`, 1.05);
            } else if (u.type === OBORO_ID) {
              u.oboroJustReappearedT = OBORO_REAPPEAR_EXPOSE_WINDOW;
              sound(540, 0.12);
              say(`🕯 اتجهت ظلال المشاعل نحو ${oboroDirLabel} — ظهر أوبورو!`, 1.1);
            }
          }
          u.blinkCd = bRange[0] + Math.random() * (bRange[1] - bRange[0]);
        } else if (
          canFireLegacyBossRanged(u.type, mbTac?.rangedKind, {
            phase: u.phase,
            hasActiveAttack: !!u.a,
            queuedCount: u.queue.length,
            recoveryTimer: u.bossAI?.recoveryTimer || 0,
            specialCd: u.specialCd || 0,
            postBlinkCd: u.suigetsuPostBlinkCd || 0,
          }) &&
          d >= (mbTac?.rangedMinDist ?? 4.5) &&
          d <= (mbTac?.rangedMaxDist ?? 20)
        ) {
          if (u.type === SHINOBU_ID) u.shinobuLastBlinked = false;
          u.aimKind = mbTac.rangedKind;
          u.aimT = 0;
          u.aimDur = mbTac.rangedKind === 'snipe' ? 1.0 : mbTac.rangedKind === 'cannon' ? 1.05 : 0.62;
          if (mbTac.rangedKind === 'cannon') say(`⚠ ${u.y.n} يُلقّم المدفع! اقفز أو صدّ القذيفة!`, 1.0);
          else if (mbTac.rangedKind === 'snipe') say(`⚠ ${u.y.n} يسحب القوس العظيم!`, 0.95);
        } else if (
          u.type !== GORO_ID &&
          u.type !== KUROGANE_ID &&
          mbTac?.leapChance &&
          (u.specialCd || 0) <= 0 &&
          d >= 4.0 &&
          d <= 10.5 &&
          (u.jumpY || 0) <= 0 &&
          Math.random() < dt * mbTac.leapChance * 2.2
        ) {
          u.jumpVy = 6.3;
          u.jumpY = 0.05;
          u.specialCd = 3.8 + Math.random() * 1.4;
          sound(460, 0.14);
        } else if (u.aiVision && u.aiVision.retreatTimer > 0 && !u.y.boss && !u.y.miniBoss && !u.y.mainBoss) {
          // Tactical retreat: create spacing within home tether & recover posture defensively
          u.aiVision.retreatTimer -= dt;
          if (d < 6.8 && Math.hypot(fp.x - u.home[0], fp.z - u.home[1]) < (u.aiProfile?.retreatMaxDist ?? 10)) {
            stepFoe(f, to + Math.PI, y.spd * 0.85 * dt);
            mv = y.spd * 0.85;
          }
          u.po = Math.max(0, u.po - dt * 16);
          want = GUARD;
        } else if (u.type === 'spear' && d < 1.6 && u.cd > 0) {
          stepFoe(f, to + Math.PI, 2.2 * dt);
          mv = 2.2;
        } else if (d > u.reach) {
          const foeSlow = (u.statuses.poison.active > 0 ? 0.88 : 1) * (u.statuses.lightning.active > 0 ? 0.72 : 1);
          mv = y.spd * (rage ? 1.3 : 1) * foeSlow;
          stepFoe(f, f.rotation.y, mv * dt);
        } else if (u.cd <= 0 && !busy(f)) {
          const bossProfSel = u.bossAI ? getBossAIProfile(u.type) : null;
          if (u.type === TAKESHI_ID && bossProfSel && u.bossAI) {
            const bCtx = buildBossCtx(f, d, to);
            if (!u.specialCooldowns) u.specialCooldowns = {};
            // Protocol §19.5: 2 consecutive prosthetic tools trigger Pursuit combo
            if ((u.takeshiConsecTools || 0) >= 2 && bCtx.hasLOS && d <= u.reach + 5.2) {
              u.takeshiConsecTools = 0;
              u.takeshiConsecToolTimer = 0;
              const pursuit = getTakeshiDoubleToolPursuit(u.phase, u.reach);
              u.lastWasPerilous = false;
              u.takeshiLastHadFeint = false;
              u.takeshiCombosSinceFeint = (u.takeshiCombosSinceFeint || 0) + 1;
              u.bossAI.activeComboId = pursuit.id;
              u.bossAI.lastComboId = pursuit.id;
              u.bossAI.stepIdx = 0;
              u.a = startAtk(pursuit.moves[0]);
              u.queue = pursuit.moves.slice(1);
              say('تاكيشي يعاقب الأدوات المتكررة بسلسلة ملاحقة!', 1.0);
            } else {
              const hasObsHeal = bCtx.playerHealing && shouldTakeshiPunishHeal(d, bCtx.hasLOS, u.bossAI.counterCd, u.bossAI.recoveryTimer > 0);
              const retAct = bCtx.playerRetreating
                ? chooseTakeshiRetreatReaction(u.phase, d, bCtx.hasLOS, u.bossAI.obsRetreat, u.specialCooldowns, u.lastSpecialId)
                : 'none';
              if (hasObsHeal || retAct === 'wind_blade') {
                const spChoice =
                  retAct === 'wind_blade'
                    ? selectTakeshiSpecial(u.phase, d, bCtx.hasLOS, u.specialCooldowns, u.lastSpecialId)
                    : null;
                if (spChoice) {
                  u.specialCooldowns[spChoice.id] = spChoice.cooldown;
                  u.lastSpecialId = spChoice.id;
                  u.lastWasPerilous = false;
                  u.takeshiLastHadFeint = false;
                  u.takeshiCombosSinceFeint = (u.takeshiCombosSinceFeint || 0) + 1;
                  u.bossAI.activeComboId = null;
                  u.a = startAtk(spChoice.moves[0]);
                  u.queue = spChoice.moves.slice(1);
                } else {
                  const chosen = chooseBossCombo(bossProfSel, u.bossAI, bCtx);
                  u.lastWasPerilous = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                  u.takeshiLastHadFeint = false;
                  u.takeshiCombosSinceFeint = (u.takeshiCombosSinceFeint || 0) + 1;
                  u.a = startAtk(chosen.firstMove);
                  u.queue = chosen.queuedMoves;
                  if (hasObsHeal) u.bossAI.counterCd = 2.4;
                }
              } else {
                // Moderate special attack frequency (Phase 2 specials + shared Wind Blade)
                const trySpecial = Math.random() < (u.phase >= 2 ? 0.24 : 0.14);
                const spPicked = trySpecial
                  ? selectTakeshiSpecial(u.phase, d, bCtx.hasLOS, u.specialCooldowns, u.lastSpecialId)
                  : null;
                if (spPicked) {
                  u.specialCooldowns[spPicked.id] = spPicked.cooldown;
                  u.lastSpecialId = spPicked.id;
                  u.lastWasPerilous = false;
                  u.takeshiLastHadFeint = false;
                  u.takeshiCombosSinceFeint = (u.takeshiCombosSinceFeint || 0) + 1;
                  u.bossAI.activeComboId = null;
                  u.a = startAtk(spPicked.moves[0]);
                  u.queue = spPicked.moves.slice(1);
                } else {
                  const perilPicked = selectTakeshiPerilous(
                    u.phase,
                    !!u.lastWasPerilous,
                    bCtx.playerAirborne,
                    bCtx.playerGuarding,
                    u.bossAI.obsJump,
                    d,
                    u.reach,
                    Math.random,
                    u.takeshiPerilCd || 0
                  );
                  if (perilPicked) {
                    u.lastWasPerilous = true;
                    u.takeshiLastHadFeint = false;
                    u.takeshiCombosSinceFeint = (u.takeshiCombosSinceFeint || 0) + 1;
                    u.bossAI.activeComboId = null;
                    u.a = startAtk(perilPicked.moves[0]);
                    u.queue = perilPicked.moves.slice(1);
                    if (perilPicked.moves[0].peril) {
                      say(['', 'خطر: ابتعد', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][perilPicked.moves[0].peril], 0.95);
                    }
                  } else if (
                    shouldTakeshiFakeSheath(
                      u.takeshiCombosSinceFeint || 0,
                      !!u.takeshiLastHadFeint,
                      false
                    )
                  ) {
                    // Protocol §15.5: Empty-sheath bait (max 1 per 3 combos, never back-to-back, never with perilous)
                    u.takeshiPendingFakeSheath = 0.42;
                    u.takeshiCombosSinceFeint = 0;
                    u.takeshiLastHadFeint = true;
                    sound(2400, 0.045);
                    burst(fp.clone().setY(fp.y + 1.0 * y.sc), 2100, 0.04, 0xfff4d0);
                  } else if (
                    u.phase >= 2 &&
                    d > u.reach + 1.8 &&
                    d <= u.reach + 4.0 &&
                    u.bossAI.lastComboId !== 'takeshi_p1_wind_piercer' &&
                    Math.random() < 0.22
                  ) {
                    // Protocol §16.11: Shared Phase 2 bridge using Wind Piercer (keeps p2.comboIds at 6)
                    const bridge = getTakeshiWindPiercerBridge(u.reach);
                    u.lastWasPerilous = false;
                    u.takeshiLastHadFeint = false;
                    u.takeshiCombosSinceFeint = (u.takeshiCombosSinceFeint || 0) + 1;
                    u.bossAI.activeComboId = null;
                    u.bossAI.lastComboId = bridge.id;
                    u.a = startAtk(bridge.moves[0]);
                    u.queue = bridge.moves.slice(1);
                  } else {
                    const chosen = chooseBossCombo(
                      bossProfSel,
                      u.bossAI,
                      bCtx,
                      Math.random,
                      undefined,
                      (c) => !(c.id === 'takeshi_p2_crimson_tempest' && (u.specialCooldowns!.crimson_tempest || 0) > 0)
                    );
                    if (chosen.combo.id === 'takeshi_p2_crimson_tempest') {
                      u.specialCooldowns.crimson_tempest = TAKESHI_CRIMSON_TEMPEST_COOLDOWN;
                    }
                    const hasPeril = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                    const delayed = shouldTakeshiDelayOpener(hasPeril, !!u.takeshiLastHadFeint);
                    const firstMv = delayed
                      ? { ...chosen.firstMove, w: chosen.firstMove.w + TAKESHI_OPENER_FEINT_DELAY }
                      : chosen.firstMove;
                    if (delayed) {
                      u.takeshiCombosSinceFeint = 0;
                      u.takeshiLastHadFeint = true;
                    } else {
                      u.takeshiLastHadFeint = false;
                      u.takeshiCombosSinceFeint = (u.takeshiCombosSinceFeint || 0) + 1;
                    }
                    u.lastWasPerilous = hasPeril;
                    u.a = startAtk(firstMv);
                    u.queue = chosen.queuedMoves;
                  }
                }
              }
            }
          } else if (u.type === GORO_ID && bossProfSel && u.bossAI) {
            const bCtx = buildBossCtx(f, d, to);
            if (!u.specialCooldowns) u.specialCooldowns = {};
            // Protocol §19.5: 2 consecutive prosthetic tools trigger Pursuit combo
            if ((u.goroConsecTools || 0) >= 2 && bCtx.hasLOS && d <= u.reach + 5.2) {
              u.goroConsecTools = 0;
              u.goroConsecToolTimer = 0;
              const pursuit = getGoroDoubleToolPursuit(u.phase, u.reach);
              u.lastWasPerilous = false;
              u.goroLastHadFeint = false;
              u.goroChargeYaw = undefined;
              u.bossAI.activeComboId = pursuit.id;
              u.bossAI.lastComboId = pursuit.id;
              u.bossAI.stepIdx = 0;
              u.a = startAtk(pursuit.moves[0]);
              u.queue = pursuit.moves.slice(1);
              say('غورو يعاقب الأدوات المتكررة بسلسلة ملاحقة!', 1.0);
            } else {
              const hasObsHeal = bCtx.playerHealing && shouldGoroPunishHeal(d, bCtx.hasLOS, u.bossAI.counterCd, u.bossAI.recoveryTimer > 0);
              const retAct = bCtx.playerRetreating
                ? chooseGoroRetreatReaction(d, bCtx.hasLOS, u.bossAI.obsRetreat, u.specialCooldowns, u.lastSpecialId)
                : 'none';
              if (retAct === 'charge' && (u.goroPostComboSpecialCd || 0) <= 0) {
                const chChoice = selectGoroSpecial(u.phase, d, bCtx.hasLOS, u.specialCooldowns, u.lastSpecialId);
                if (chChoice && chChoice.id === 'sp_colossus_charge') {
                  u.specialCooldowns[chChoice.id] = chChoice.cooldown;
                  u.lastSpecialId = chChoice.id;
                  u.lastWasPerilous = false;
                  u.goroLastHadFeint = false;
                  u.bossAI.activeComboId = null;
                  u.goroChargeYaw = undefined;
                  u.a = startAtk(chChoice.moves[0]);
                  u.queue = chChoice.moves.slice(1);
                } else {
                  const chosen = chooseBossCombo(bossProfSel, u.bossAI, bCtx);
                  u.lastWasPerilous = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                  u.goroLastHadFeint = false;
                  u.a = startAtk(chosen.firstMove);
                  u.queue = chosen.queuedMoves;
                }
              } else if (hasObsHeal) {
                const chosen = chooseBossCombo(bossProfSel, u.bossAI, bCtx);
                u.lastWasPerilous = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                u.goroLastHadFeint = false;
                u.a = startAtk(chosen.firstMove);
                u.queue = chosen.queuedMoves;
                u.bossAI.counterCd = 2.6;
              } else {
                const trySpecial = (u.goroPostComboSpecialCd || 0) <= 0 && Math.random() < (u.phase >= 2 ? 0.22 : 0.16);
                const spPicked = trySpecial
                  ? selectGoroSpecial(u.phase, d, bCtx.hasLOS, u.specialCooldowns, u.lastSpecialId)
                  : null;
                if (spPicked) {
                  u.specialCooldowns[spPicked.id] = spPicked.cooldown;
                  u.lastSpecialId = spPicked.id;
                  u.lastWasPerilous = spPicked.moves.some((m) => !!m.peril);
                  u.goroLastHadFeint = false;
                  u.bossAI.activeComboId = null;
                  u.goroChargeYaw = undefined;
                  u.a = startAtk(spPicked.moves[0]);
                  u.queue = spPicked.moves.slice(1);
                  if (spPicked.moves[0].peril) {
                    say(['', 'خطر: ابتعد واقفز فوق الموجة!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][spPicked.moves[0].peril], 0.95);
                  }
                } else {
                  const perilPicked = selectGoroPerilous(
                    u.phase,
                    !!u.lastWasPerilous,
                    bCtx.playerAirborne,
                    bCtx.playerGuarding,
                    u.bossAI.obsJump,
                    d,
                    u.reach,
                    Math.random,
                    u.goroPerilCd || 0
                  );
                  if (perilPicked) {
                    u.lastWasPerilous = true;
                    u.goroLastHadFeint = false;
                    u.bossAI.activeComboId = null;
                    u.a = startAtk(perilPicked.moves[0]);
                    u.queue = perilPicked.moves.slice(1);
                    if (perilPicked.moves[0].peril) {
                      say(['', 'خطر: ابتعد!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][perilPicked.moves[0].peril], 0.95);
                    }
                  } else {
                    const chosen = chooseBossCombo(
                      bossProfSel,
                      u.bossAI,
                      bCtx,
                      Math.random,
                      undefined,
                      (c) => !(c.id === 'goro_p2_wrath_of_cursed_giant' && (u.specialCooldowns!.goro_wrath_combo || 0) > 0)
                    );
                    if (chosen.combo.id === 'goro_p2_wrath_of_cursed_giant') {
                      u.specialCooldowns.goro_wrath_combo = GORO_WRATH_COMBO_COOLDOWN;
                    }
                    const hasPeril = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                    const delayed = shouldGoroDelayOpener(hasPeril, !!u.goroLastHadFeint);
                    const firstMv = delayed
                      ? { ...chosen.firstMove, w: chosen.firstMove.w + GORO_OPENER_FEINT_DELAY, feintPause: GORO_OPENER_FEINT_DELAY }
                      : chosen.firstMove;
                    if (delayed) {
                      u.goroLastHadFeint = true;
                      sound(165, 0.09);
                    } else {
                      u.goroLastHadFeint = false;
                    }
                    u.lastWasPerilous = hasPeril;
                    u.a = startAtk(firstMv);
                    u.queue = chosen.queuedMoves;
                    if (chosen.firstMove.peril) {
                      say(['', 'خطر: ابتعد!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][chosen.firstMove.peril], 0.95);
                    }
                  }
                }
              }
            }
          } else if (u.type === KUROGANE_ID && bossProfSel && u.bossAI) {
            const bCtx = buildBossCtx(f, d, to);
            if (!u.specialCooldowns) u.specialCooldowns = {};
            const hasObsHeal = bCtx.playerHealing && shouldKuroganePunishHeal(d, bCtx.hasLOS, u.bossAI.counterCd, u.bossAI.recoveryTimer > 0);
            const retCtr = bCtx.playerRetreating
              ? chooseKuroganeRetreatReaction(u.phase, d, bCtx.hasLOS, u.bossAI.obsRetreat, u.kuroganeLastCounterId)
              : null;
            const whiffCtr = !retCtr && bCtx.playerWhiffRecent && u.bossAI.counterCd <= 0 && Math.random() < 0.48
              ? selectKuroganeCounter(u.phase, 'whiff', u.kuroganeLastCounterId, d, bCtx.hasLOS)
              : null;
            if ((u.kuroganeConsecTools || 0) >= 2 && bCtx.hasLOS && d <= u.reach + 5.2) {
              // Protocol §19.5: Two consecutive prosthetic tools trigger phase pursuit
              u.kuroganeConsecTools = 0;
              u.kuroganeConsecToolTimer = 0;
              const pursuit = getKuroganeDoubleToolPursuit(u.phase, u.reach);
              u.bossAI.activeComboId = pursuit.id;
              u.bossAI.stepIdx = 0;
              u.bossAI.counterCd = 2.4;
              u.lastWasPerilous = pursuit.moves.some((m) => !!m.peril);
              u.a = startAtk(pursuit.moves[0]);
              u.queue = pursuit.moves.slice(1);
              say('كوروغانيه يعاقب استخدام الأدوات المتكرر بملاحقة!', 1.0);
            } else if (
              u.phase === 1 &&
              u.shieldUp &&
              (u.shieldBroken || 0) <= 0 &&
              (u.kuroganeCloseHoldT || 0) >= KUROGANE_CLOSE_BASH_TRIG &&
              bCtx.hasLOS
            ) {
              // Protocol §6.3: «دفعة الدرع» — hugging close 2s triggers shield bash -> thrust pushback
              u.kuroganeCloseHoldT = 0;
              const bashCombo = getKuroganeShieldBashCombo();
              u.bossAI.activeComboId = bashCombo.id;
              u.bossAI.stepIdx = 0;
              u.lastWasPerilous = true;
              u.a = startAtk(bashCombo.moves[0]);
              u.queue = bashCombo.moves.slice(1);
              say('🛡 دفعة الدرع! ابتعد أو استعد لميكيري!', 1.05);
            } else if (retCtr) {
              u.kuroganeLastCounterId = retCtr.id;
              u.bossAI.activeComboId = retCtr.id;
              u.bossAI.stepIdx = 0;
              u.bossAI.counterCd = 2.6;
              u.lastWasPerilous = retCtr.moves.some((m) => !!m.peril);
              u.goroChargeYaw = undefined;
              u.a = startAtk(retCtr.moves[0]);
              u.queue = retCtr.moves.slice(1);
            } else if (whiffCtr) {
              u.kuroganeLastCounterId = whiffCtr.id;
              u.bossAI.activeComboId = whiffCtr.id;
              u.bossAI.stepIdx = 0;
              u.bossAI.counterCd = 2.4;
              u.lastWasPerilous = whiffCtr.moves.some((m) => !!m.peril);
              u.goroChargeYaw = undefined;
              u.a = startAtk(whiffCtr.moves[0]);
              u.queue = whiffCtr.moves.slice(1);
              if (whiffCtr.moves[0].peril === 3) say('طعنة خطيرة: اندفع نحوها (ميكيري)!', 0.95);
            } else if (hasObsHeal) {
              const chosen = chooseBossCombo(bossProfSel, u.bossAI, bCtx);
              u.lastWasPerilous = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
              u.a = startAtk(chosen.firstMove);
              u.queue = chosen.queuedMoves;
              u.bossAI.counterCd = 2.6;
            } else {
              const trySpecial =
                (u.kuroganePostComboSpecialCd || 0) <= 0 &&
                Math.random() < (u.phase >= 3 ? 0.24 : u.phase === 2 ? 0.2 : 0.16);
              const spPicked = trySpecial
                ? selectKuroganeSpecial(
                    u.phase,
                    d,
                    bCtx.hasLOS,
                    u.specialCooldowns,
                    u.lastSpecialId,
                    Math.random,
                    u.kuroganeWavePistolCd || 0
                  )
                : null;
              if (spPicked) {
                u.specialCooldowns[spPicked.id] = spPicked.cooldown;
                u.lastSpecialId = spPicked.id;
                u.lastWasPerilous = spPicked.moves.some((m) => !!m.peril);
                u.bossAI.activeComboId = null;
                u.goroChargeYaw = undefined;
                u.a = startAtk(spPicked.moves[0]);
                u.queue = spPicked.moves.slice(1);
                if (spPicked.moves[0].peril) {
                  say(['', 'خطر: ابتعد واقفز فوق الموجة!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][spPicked.moves[0].peril], 0.95);
                } else if (spPicked.id === 'sp_iron_fortress') {
                  say('🛡 كوروغانيه يتخذ وقفة الحصن الحديدي!', 1.0);
                }
              } else {
                const wavePistolBlocked = (u.kuroganeWavePistolCd || 0) > 0;
                const phaseTuneKuro = getBossPhaseTuning(bossProfSel, u.bossAI.phase);
                const phaseHasNonPistol = bossProfSel.combos.some(
                  (c) =>
                    phaseTuneKuro.comboIds.includes(c.id) &&
                    !(c.id === 'kurogane_p3_fivefold_gunfire' && (u.specialCooldowns!.kurogane_fivefold || 0) > 0) &&
                    !c.moves.some((m) => !!m.pistolShot)
                );
                const chosen = chooseBossCombo(
                  bossProfSel,
                  u.bossAI,
                  bCtx,
                  Math.random,
                  undefined,
                  (c) => {
                    if (c.id === 'kurogane_p3_fivefold_gunfire' && (u.specialCooldowns!.kurogane_fivefold || 0) > 0) {
                      return false;
                    }
                    if (wavePistolBlocked && phaseHasNonPistol && c.moves.some((m) => !!m.pistolShot)) {
                      return false;
                    }
                    return true;
                  }
                );
                if (chosen.combo.id === 'kurogane_p3_fivefold_gunfire') {
                  u.specialCooldowns.kurogane_fivefold = KUROGANE_FIVEFOLD_COMBO_COOLDOWN;
                }
                const hasPeril = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                const hasPistol = !!chosen.firstMove.pistolShot || chosen.queuedMoves.some((m) => !!m.pistolShot);
                const delayOpener = shouldKuroganeDelayOpener(hasPeril, hasPistol, !!u.kuroganeLastHadFeint);
                u.kuroganeLastHadFeint = delayOpener;
                const firstMove = delayOpener
                  ? { ...chosen.firstMove, w: chosen.firstMove.w + KUROGANE_OPENER_FEINT_DELAY, feintPause: KUROGANE_OPENER_FEINT_DELAY }
                  : chosen.firstMove;
                u.lastWasPerilous = hasPeril;
                u.a = startAtk(firstMove);
                u.queue = chosen.queuedMoves;
                if (chosen.firstMove.peril) {
                  say(['', 'خطر: ابتعد!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][chosen.firstMove.peril], 0.95);
                }
              }
            }
          } else if (u.type === SUIGETSU_ID && bossProfSel && u.bossAI) {
            // Protocol §12.10 / §15.8: enforce 0.4s post-blink safety delay before attacking
            if ((u.suigetsuPostBlinkCd || 0) > 0) {
              u.cd = Math.max(u.cd, u.suigetsuPostBlinkCd || 0);
            } else {
              const bCtx = buildBossCtx(f, d, to);
              if (!u.specialCooldowns) u.specialCooldowns = {};
              if ((u.suigetsuConsecTools || 0) >= 2 && bCtx.hasLOS && d <= u.reach + 5.2) {
                // Protocol §19.5: Two consecutive prosthetic tools trigger phase pursuit
                u.suigetsuConsecTools = 0;
                u.suigetsuConsecToolTimer = 0;
                const pursuit = getSuigetsuDoubleToolPursuit(u.phase, u.reach);
                u.bossAI.activeComboId = pursuit.id;
                u.bossAI.stepIdx = 0;
                u.bossAI.counterCd = 2.4;
                const chimes = getSuigetsuBellChimeCount(pursuit);
                if (chimes > 0) {
                  for (let ci = 0; ci < chimes; ci++) {
                    laterSim(() => {
                      sound(740, 0.14);
                      sound(1480, 0.08);
                    }, (ci * 115) / 1000, u);
                  }
                  burst(fp.clone().setY(fp.y + 1.4 * y.sc), 420, 0.06, 0xb858ff);
                  say(`🔔 دقّات الجرس (${chimes}) — استعد للصد!`, 1.05);
                } else {
                  say('سويغيتسو يعاقب استخدام الأدوات المتكرر بملاحقة!', 1.0);
                }
                u.lastWasPerilous = pursuit.moves.some((m) => !!m.peril);
                u.a = startAtk(pursuit.moves[0]);
                u.queue = pursuit.moves.slice(1);
              } else {
                const trySpecial =
                  (u.suigetsuPostComboSpecialCd || 0) <= 0 &&
                  Math.random() < (u.phase >= 3 ? 0.24 : u.phase === 2 ? 0.2 : 0.15);
                const spPicked = trySpecial
                  ? selectSuigetsuSpecial(u.phase, d, bCtx.hasLOS, u.specialCooldowns, u.lastSpecialId, Math.random)
                  : null;
                if (spPicked) {
                  u.specialCooldowns[spPicked.id] = spPicked.cooldown;
                  u.lastSpecialId = spPicked.id;
                  u.lastWasPerilous = spPicked.moves.some((m) => !!m.peril);
                  u.bossAI.activeComboId = null;
                  if (spPicked.id === 'sp_blink_strike') {
                    const sDir: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
                    const dest = pickSuigetsuBlinkDest(
                      fp.x,
                      fp.z,
                      P.position.x,
                      P.position.z,
                      P.rotation.y,
                      arenaSession ? undefined : u.y.arena,
                      sDir,
                      4.6
                    );
                    if (!blocked(dest.x, dest.z, 0.45, fp.y)) {
                      burst(fp.clone().setY(fp.y + 1.2), 340, 0.05, 0xb858ff);
                      fp.x = dest.x;
                      fp.z = dest.z;
                      burst(fp.clone().setY(fp.y + 1.2), 340, 0.05, 0xb858ff);
                    }
                    u.suigetsuPostBlinkCd = SUIGETSU_POST_BLINK_SAFETY;
                    u.cd = Math.max(u.cd, SUIGETSU_POST_BLINK_SAFETY + 0.05);
                    say('⚠ انتقال آني!', 0.95);
                    laterSim(() => {
                      if (!u.dead && u.st === 'chase' && u.hurt <= 0 && u.broken <= 0 && u.shock <= 0 && !u.a) {
                        u.a = startAtk(spPicked.moves[0]);
                        u.queue = spPicked.moves.slice(1);
                        say('طعنة خطيرة: اندفع نحوها (ميكيري)!', 0.95);
                      }
                    }, SUIGETSU_POST_BLINK_SAFETY, u);
                  } else {
                    u.a = startAtk(spPicked.moves[0]);
                    u.queue = spPicked.moves.slice(1);
                    if (spPicked.moves[0].peril) {
                      say(['', 'خطر: ابتعد عن موجة الرعب!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ صاعقة السماء: اقفز واقطع في الجو!'][spPicked.moves[0].peril], 0.95);
                    }
                  }
                } else {
                  const chosen = chooseBossCombo(
                    bossProfSel,
                    u.bossAI,
                    bCtx,
                    Math.random,
                    undefined,
                    (u.suigetsuPerilCd || 0) > 0 ? (c) => !c.moves[0]?.peril : undefined
                  );
                  const hasPeril = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                  const hasBolt = chosen.firstMove.peril === 4 || chosen.queuedMoves.some((m) => m.peril === 4);
                  const delayOpener = shouldSuigetsuDelayOpener(hasPeril, hasBolt, !!u.suigetsuLastHadFeint);
                  u.suigetsuLastHadFeint = delayOpener;
                  const firstMove = delayOpener
                    ? { ...chosen.firstMove, w: chosen.firstMove.w + SUIGETSU_OPENER_FEINT_DELAY, feintPause: SUIGETSU_OPENER_FEINT_DELAY }
                    : chosen.firstMove;
                  const chimes = getSuigetsuBellChimeCount(chosen.combo);
                  if (chimes > 0) {
                    for (let ci = 0; ci < chimes; ci++) {
                      laterSim(() => {
                        sound(740, 0.14);
                        sound(1480, 0.08);
                      }, (ci * 115) / 1000, u);
                    }
                    burst(fp.clone().setY(fp.y + 1.4 * y.sc), 420, 0.06, 0xb858ff);
                    say(`🔔 دقّات الجرس (${chimes}) — استعد للصد!`, 1.05);
                  } else if (chosen.firstMove.peril) {
                    say(['', 'خطر: ابتعد!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ هجوم برق: اقفز واقطع في الجو!'][chosen.firstMove.peril], 0.95);
                  }
                  u.lastWasPerilous = hasPeril;
                  u.a = startAtk(firstMove);
                  u.queue = chosen.queuedMoves;
                }
              }
            }
          } else if (u.type === KAIEN_ID && bossProfSel && u.bossAI) {
            const bCtx = buildBossCtx(f, d, to);
            if (!u.specialCooldowns) u.specialCooldowns = {};
            if ((u.kaienConsecTools || 0) >= 2 && bCtx.hasLOS && d <= u.reach + 5.2) {
              // Protocol §19.5: Two consecutive prosthetic tools trigger phase pursuit
              u.kaienConsecTools = 0;
              u.kaienConsecToolTimer = 0;
              const pursuit = getKaienDoubleToolPursuit(u.phase, u.reach);
              u.bossAI.activeComboId = pursuit.id;
              u.bossAI.stepIdx = 0;
              u.bossAI.counterCd = 2.4;
              u.lastWasPerilous = pursuit.moves.some((m) => !!m.peril);
              u.a = startAtk(pursuit.moves[0]);
              u.queue = pursuit.moves.slice(1);
              say('أميرال المدّ كايين يعاقب استخدام الأدوات المتكرر بملاحقة!', 1.0);
            } else {
              const trySpecial =
                (u.kaienPostComboSpecialCd || 0) <= 0 &&
                Math.random() < (u.phase >= 2 ? 0.22 : 0.16);
              const spPicked = trySpecial
                ? selectKaienSpecial(u.phase, d, bCtx.hasLOS, u.specialCooldowns, u.lastSpecialId, Math.random)
                : null;
              if (spPicked) {
                u.specialCooldowns[spPicked.id] = spPicked.cooldown;
                u.lastSpecialId = spPicked.id;
                u.lastWasPerilous = spPicked.moves.some((m) => !!m.peril);
                u.bossAI.activeComboId = null;
                if (spPicked.id === 'sp_fleet_cannon') {
                  u.aimKind = 'cannon';
                  u.aimT = 0;
                  u.aimDur = 1.05;
                  say('⚠ أميرال المدّ كايين يُلقّم مدفع الأسطول!', 1.05);
                } else {
                  u.a = startAtk(spPicked.moves[0]);
                  u.queue = spPicked.moves.slice(1);
                  if (spPicked.id === 'sp_anchor_pull') {
                    say('⚓ سحب المرساة! اقفز فوق السلسلة!', 1.05);
                  } else if (spPicked.moves[0].peril) {
                    say(['', 'خطر: ابتعد واقفز فوق الموجة!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][spPicked.moves[0].peril], 0.95);
                  }
                }
              } else {
                const chosen = chooseBossCombo(
                  bossProfSel,
                  u.bossAI,
                  bCtx,
                  Math.random,
                  undefined,
                  (u.kaienPerilCd || 0) > 0 ? (c) => !c.moves[0]?.peril : undefined
                );
                const hasPeril = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                const combosSince = u.kaienCombosSinceFeint || 0;
                const delayOpener = shouldKaienDelayOpener(hasPeril, combosSince);
                u.kaienCombosSinceFeint = delayOpener ? 0 : combosSince + 1;
                const firstMove = delayOpener
                  ? { ...chosen.firstMove, w: chosen.firstMove.w + KAIEN_OPENER_FEINT_DELAY, feintPause: KAIEN_OPENER_FEINT_DELAY }
                  : chosen.firstMove;
                u.lastWasPerilous = hasPeril;
                u.a = startAtk(firstMove);
                u.queue = chosen.queuedMoves;
                if (chosen.firstMove.peril) {
                  say(['', 'خطر: ابتعد واقفز فوق الموجة!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][chosen.firstMove.peril], 0.95);
                }
              }
            }
          } else if (u.type === SHINOBU_ID && bossProfSel && u.bossAI) {
            const bCtx = buildBossCtx(f, d, to);
            if (!u.specialCooldowns) u.specialCooldowns = {};
            u.shinobuComboPoisonAccum = 0;
            u.shinobuRhythmShiftsInCombo = 0;
            if ((u.shinobuConsecTools || 0) >= 2 && bCtx.hasLOS && d <= u.reach + 5.2) {
              // Protocol §19.5: Two consecutive prosthetic tools trigger pursuit (extra pressure on slow tools)
              const usedSlow = !!u.shinobuLastSlowTool;
              u.shinobuConsecTools = 0;
              u.shinobuConsecToolTimer = 0;
              u.shinobuLastSlowTool = false;
              u.shinobuLastBlinked = false;
              const pursuit = getShinobuDoubleToolPursuit(u.phase, u.reach, usedSlow);
              u.bossAI.activeComboId = pursuit.id;
              u.bossAI.stepIdx = 0;
              u.bossAI.counterCd = 2.2;
              u.lastWasPerilous = pursuit.moves.some((m) => !!m.peril);
              u.a = startAtk(pursuit.moves[0]);
              u.queue = pursuit.moves.slice(1);
              say(
                usedSlow
                  ? '⚡ شينوبو تعاقب الأدوات البطيئة بملاحقة خاطفة!'
                  : 'شينوبو تعاقب استخدام الأدوات المتكرر بملاحقة!',
                1.05
              );
            } else {
              const trySpecial =
                (u.shinobuPostComboSpecialCd || 0) <= 0 &&
                Math.random() < (u.phase >= 3 ? 0.28 : u.phase === 2 ? 0.24 : 0.18);
              const spPicked = trySpecial
                ? selectShinobuSpecial(
                    u.phase,
                    d,
                    bCtx.enemyPoRatio,
                    bCtx.hasLOS,
                    u.specialCooldowns,
                    u.lastSpecialId,
                    !!u.shinobuLastBlinked,
                    Math.random
                  )
                : null;
              if (spPicked) {
                u.specialCooldowns[spPicked.id] = spPicked.cooldown;
                u.lastSpecialId = spPicked.id;
                u.lastWasPerilous = spPicked.moves.some((m) => !!m.peril);
                u.bossAI.activeComboId = null;
                if (spPicked.id === 'sp_venom_flask') {
                  u.shinobuLastBlinked = false;
                  u.aimKind = 'venom';
                  u.aimT = 0;
                  u.aimDur = 0.58;
                  say('☣ شينوبو ترمي قارورة سمّ الضباب!', 0.95);
                } else if (spPicked.id === 'sp_mist_vanish') {
                  const sDir: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
                  const dest = pickShinobuBlinkDest(
                    fp.x,
                    fp.z,
                    P.position.x,
                    P.position.z,
                    P.rotation.y,
                    arenaSession ? undefined : u.y.arena,
                    sDir,
                    4.6
                  );
                  if (!blocked(dest.x, dest.z, 0.45, fp.y)) {
                    const oldX = fp.x;
                    const oldZ = fp.z;
                    burst(fp.clone().setY(fp.y + 1.2), 340, 0.05, 0x52e86a);
                    for (let step = 1; step <= 4; step++) {
                      const frac = step / 5;
                      burst(V(oldX + (dest.x - oldX) * frac, fp.y + 1.1 + step * 0.15, oldZ + (dest.z - oldZ) * frac), 420, 0.07, 0x3cff80);
                    }
                    fp.x = dest.x;
                    fp.z = dest.z;
                    burst(fp.clone().setY(fp.y + 1.2), 340, 0.05, 0x52e86a);
                  }
                  u.shinobuJustVanishedT = SHINOBU_VANISH_EXPOSE_WINDOW;
                  u.shinobuLastBlinked = true;
                  sound(680, 0.11);
                  say(`🍃 اهتزّ الخيزران نحو ${dest.dirLabel} — شينوبو تنقضّ بعد الاختفاء!`, 1.05);
                  u.a = startAtk(spPicked.moves[0]);
                  u.queue = spPicked.moves.slice(1);
                } else if (spPicked.id === 'sp_shadow_dance') {
                  // Protocol §6 & §17.7: 3 shadow silhouettes (2 decoys + 1 real with footstep sound)
                  u.shinobuLastBlinked = false;
                  spawnShinobuShadowClones(fp.x, fp.y, fp.z, P.position.x, P.position.z);
                  sound(320, 0.08);
                  laterSim(() => sound(240, 0.07), 0.115, u);
                  burst(fp.clone().setY(fp.y + 1.25 * y.sc), 480, 0.08, 0x3cff80);
                  say('👣 رقصة الألف ظل! اتبع صوت الخطوات لكشف شينوبو الحقيقية!', 1.25);
                  u.a = startAtk(spPicked.moves[0]);
                  u.queue = spPicked.moves.slice(1);
                }
              } else {
                u.shinobuLastBlinked = false;
                const chosen = chooseBossCombo(
                  bossProfSel,
                  u.bossAI,
                  bCtx,
                  Math.random,
                  undefined,
                  (u.shinobuPerilCd || 0) > 0 ? (c) => !c.moves[0]?.peril : undefined
                );
                const hasPeril = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                const delayOpener = shouldShinobuDelayOpener(hasPeril, !!u.shinobuLastHadFeint);
                u.shinobuLastHadFeint = delayOpener;
                if (delayOpener) u.shinobuRhythmShiftsInCombo = 1;
                const firstMove = delayOpener
                  ? { ...chosen.firstMove, w: chosen.firstMove.w + SHINOBU_OPENER_FEINT_DELAY, feintPause: SHINOBU_OPENER_FEINT_DELAY }
                  : chosen.firstMove;
                u.lastWasPerilous = hasPeril;
                u.a = startAtk(firstMove);
                u.queue = chosen.queuedMoves;
                if (chosen.firstMove.peril) {
                  say(['', 'خطر: ابتعد!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][chosen.firstMove.peril], 0.95);
                }
              }
            }
          } else if (u.type === HOMURA_ID && bossProfSel && u.bossAI) {
            const bCtx = buildBossCtx(f, d, to);
            if (!u.specialCooldowns) u.specialCooldowns = {};
            if ((u.homuraConsecTools || 0) >= 2 && bCtx.hasLOS && d <= u.reach + 5.6) {
              // Protocol §19.5: Two consecutive prosthetic tools trigger phase pursuit
              u.homuraConsecTools = 0;
              u.homuraConsecToolTimer = 0;
              const pursuit = getHomuraDoubleToolPursuit(u.phase, u.reach);
              u.bossAI.activeComboId = pursuit.id;
              u.bossAI.stepIdx = 0;
              u.bossAI.counterCd = 2.4;
              u.lastWasPerilous = pursuit.moves.some((m) => !!m.peril);
              u.a = startAtk(pursuit.moves[0]);
              u.queue = pursuit.moves.slice(1);
              say('🔥 هومورا يعاقب استخدام الأدوات المتكرر بملاحقة مشتعلة!', 1.0);
            } else {
              const trySpecial =
                (u.homuraPostComboSpecialCd || 0) <= 0 &&
                Math.random() < (u.phase >= 3 ? 0.24 : u.phase === 2 ? 0.2 : 0.16);
              const spPicked = trySpecial
                ? selectHomuraSpecial(u.phase, d, bCtx.hasLOS, u.specialCooldowns, u.lastSpecialId, Math.random)
                : null;
              if (spPicked) {
                u.specialCooldowns[spPicked.id] = spPicked.cooldown;
                u.lastSpecialId = spPicked.id;
                u.lastWasPerilous = spPicked.moves.some((m) => !!m.peril);
                u.bossAI.activeComboId = null;
                if (spPicked.id === 'sp_ember_shell') {
                  u.aimKind = 'cannon';
                  u.aimT = 0;
                  u.aimDur = 1.05;
                  say('⚠ هومورا يُلقّم مدفع الجمر! اقفز أو صدّ القذيفة!', 1.05);
                } else {
                  u.a = startAtk(spPicked.moves[0]);
                  u.queue = spPicked.moves.slice(1);
                  if (spPicked.id === 'sp_ground_eruption') {
                    say('🌋 هومورا يغرس سيف الجحيم! استعد للقفز والابتعاد!', 1.05);
                  } else if (spPicked.moves[0].peril) {
                    say(['', 'خطر: ابتعد واقفز فوق موجة الجمر!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][spPicked.moves[0].peril], 0.95);
                  }
                }
              } else {
                const chosen = chooseBossCombo(
                  bossProfSel,
                  u.bossAI,
                  bCtx,
                  Math.random,
                  undefined,
                  (u.homuraPerilCd || 0) > 0 ? (c) => !c.moves[0]?.peril : undefined
                );
                const hasPeril = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                const delayOpener = shouldHomuraDelayOpener(hasPeril, !!u.homuraLastHadFeint);
                u.homuraLastHadFeint = delayOpener;
                const firstMove = delayOpener
                  ? { ...chosen.firstMove, w: chosen.firstMove.w + HOMURA_OPENER_FEINT_DELAY, feintPause: HOMURA_OPENER_FEINT_DELAY }
                  : chosen.firstMove;
                u.lastWasPerilous = hasPeril;
                u.a = startAtk(firstMove);
                u.queue = chosen.queuedMoves;
                if (chosen.firstMove.peril) {
                  say(['', 'خطر: ابتعد واقفز فوق موجة الجمر!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', ''][chosen.firstMove.peril], 0.95);
                }
              }
            }
          } else if (u.type === HAYATE_ID && bossProfSel && u.bossAI) {
            const bCtx = buildBossCtx(f, d, to);
            if (!u.specialCooldowns) u.specialCooldowns = {};
            if ((u.hayateConsecTools || 0) >= 2 && bCtx.hasLOS && d <= u.reach + 5.8) {
              // Protocol §19.5: Two consecutive prosthetic tools trigger phase pursuit
              u.hayateConsecTools = 0;
              u.hayateConsecToolTimer = 0;
              const pursuit = getHayateDoubleToolPursuit(u.phase, u.reach);
              u.bossAI.activeComboId = pursuit.id;
              u.bossAI.stepIdx = 0;
              u.bossAI.counterCd = 2.4;
              u.lastWasPerilous = pursuit.moves.some((m) => !!m.peril);
              u.a = startAtk(pursuit.moves[0]);
              u.queue = pursuit.moves.slice(1);
              say('⚡ هاياتي يعاقب استخدام الأدوات المتكرر بسلسلة ملاحقة!', 1.0);
            } else {
              const trySpecial =
                (u.hayatePostComboSpecialCd || 0) <= 0 &&
                Math.random() < (u.phase >= 3 ? 0.25 : u.phase === 2 ? 0.21 : 0.17);
              const spPicked = trySpecial
                ? selectHayateSpecial(u.phase, d, bCtx.hasLOS, u.specialCooldowns, u.lastSpecialId, Math.random)
                : null;
              if (spPicked) {
                u.specialCooldowns[spPicked.id] = spPicked.cooldown;
                u.lastSpecialId = spPicked.id;
                u.lastWasPerilous = spPicked.moves.some((m) => !!m.peril);
                u.bossAI.activeComboId = null;
                u.a = startAtk(spPicked.moves[0]);
                u.queue = spPicked.moves.slice(1);
                if (spPicked.id === 'sp_fan_gust') {
                  say('🌪 هاياتي يلوّح بمروحة العاصفة — استعد لهبّة تدفعك!', 0.95);
                } else if (spPicked.moves[0].peril) {
                  say(['', 'خطر: ابتعد واقفز فوق موجة السحق!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ صاعقة السيف: اقفز واقطع في الجو لردّها!'][spPicked.moves[0].peril], 0.95);
                }
              } else {
                const chosen = chooseBossCombo(
                  bossProfSel,
                  u.bossAI,
                  bCtx,
                  Math.random,
                  undefined,
                  (u.hayatePerilCd || 0) > 0 ? (c) => !c.moves[0]?.peril : undefined
                );
                const hasPeril = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                const hasLightning = chosen.firstMove.peril === 4 || chosen.queuedMoves.some((m) => m.peril === 4);
                const delayOpener = shouldHayateDelayOpener(hasPeril, hasLightning, !!u.hayateLastHadFeint);
                u.hayateLastHadFeint = delayOpener;
                const firstMove = delayOpener
                  ? { ...chosen.firstMove, w: chosen.firstMove.w + HAYATE_OPENER_FEINT_DELAY, feintPause: HAYATE_OPENER_FEINT_DELAY }
                  : chosen.firstMove;
                u.lastWasPerilous = hasPeril;
                u.a = startAtk(firstMove);
                u.queue = chosen.queuedMoves;
                if (chosen.firstMove.peril) {
                  say(['', 'خطر: ابتعد', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ صاعقة السيف: اقفز واقطع في الجو!'][chosen.firstMove.peril], 0.95);
                }
              }
            }
          } else if (u.type === OBORO_ID && bossProfSel && u.bossAI) {
            const bCtx = buildBossCtx(f, d, to);
            if (!u.specialCooldowns) u.specialCooldowns = {};
            if ((u.oboroConsecTools || 0) >= 2 && bCtx.hasLOS && d <= u.reach + 5.8) {
              // Protocol §19.5: Two consecutive prosthetic tools trigger pursuit combo
              u.oboroConsecTools = 0;
              u.oboroConsecToolTimer = 0;
              const pursuit = getOboroDoubleToolPursuit(u.phase, u.reach);
              u.bossAI.activeComboId = pursuit.id;
              u.bossAI.stepIdx = 0;
              u.bossAI.counterCd = 2.4;
              u.lastWasPerilous = pursuit.moves.some((m) => !!m.peril);
              u.a = startAtk(pursuit.moves[0]);
              u.queue = pursuit.moves.slice(1);
              say('🕯 أوبورو يعاقب استخدام الأدوات المتكرر بملاحقة طيفية!', 1.05);
            } else {
              const trySpecial =
                (u.oboroPostComboSpecialCd || 0) <= 0 &&
                Math.random() < (u.phase >= 3 ? 0.25 : u.phase === 2 ? 0.21 : 0.18);
              const spPicked = trySpecial
                ? selectOboroSpecial(u.phase, d, bCtx.hasLOS, u.specialCooldowns, u.lastSpecialId, !!u.oboroVanishDisabled, Math.random)
                : null;
              if (spPicked) {
                u.specialCooldowns[spPicked.id] = spPicked.cooldown;
                u.lastSpecialId = spPicked.id;
                u.lastWasPerilous = spPicked.moves.some((m) => !!m.peril);
                u.bossAI.activeComboId = null;
                if (spPicked.id === 'sp_spectral_shift' && !u.oboroVanishDisabled) {
                  const sDir: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
                  const safeDest = pickOboroBlinkDest(
                    fp.x,
                    fp.z,
                    P.position.x,
                    P.position.z,
                    P.rotation.y,
                    arenaSession ? undefined : u.y.arena,
                    sDir,
                    (cx, cz) => blocked(cx, cz, 0.45, fp.y),
                    4.4
                  );
                  showOboroTorchShadowCues(safeDest.x, safeDest.z);
                  burst(fp.clone().setY(fp.y + 1.2), 340, 0.05, 0xb858ff);
                  fp.x = safeDest.x;
                  fp.z = safeDest.z;
                  burst(fp.clone().setY(fp.y + 1.2), 340, 0.05, 0xb858ff);
                  u.oboroJustReappearedT = OBORO_REAPPEAR_EXPOSE_WINDOW;
                  say(`🕯 انتقال طيفي! ظلال المشاعل تشير إلى ${safeDest.dirLabel}!`, 1.05);
                }
                u.a = startAtk(spPicked.moves[0]);
                u.queue = spPicked.moves.slice(1);
                if (spPicked.moves[0].oboroGrab) {
                  say('💀 قبضة الحارس أوبورو! راوغها بالمراوغة لا بالصد!', 1.05);
                } else if (spPicked.moves[0].peril) {
                  say(['', 'خطر: ابتعد واقفز فوق موجة الرعب!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ هجوم برق: اقفز واقطع في الجو!'][spPicked.moves[0].peril], 0.95);
                }
              } else {
                const chosen = chooseBossCombo(
                  bossProfSel,
                  u.bossAI,
                  bCtx,
                  Math.random,
                  undefined,
                  (u.oboroPerilCd || 0) > 0 ? (c) => !c.moves[0]?.peril : undefined
                );
                const hasPeril = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                const hasLightning = chosen.firstMove.peril === 4 || chosen.queuedMoves.some((m) => m.peril === 4);
                const delayOpener = shouldOboroDelayOpener(hasPeril, hasLightning, !!u.oboroLastHadFeint);
                u.oboroLastHadFeint = delayOpener;
                const firstMove = delayOpener
                  ? { ...chosen.firstMove, w: chosen.firstMove.w + OBORO_OPENER_FEINT_DELAY, feintPause: OBORO_OPENER_FEINT_DELAY, oboroPhantomFeint: true }
                  : chosen.firstMove;
                if (delayOpener) {
                  spawnSlashWave(fp.clone().setY(fp.y + 1.2 * y.sc), 2.0, 0xc864ff, 0.24);
                  burst(fp.clone().setY(fp.y + 1.2 * y.sc), 380, 0.05, 0xe080ff);
                }
                u.lastWasPerilous = hasPeril;
                u.a = startAtk(firstMove);
                u.queue = chosen.queuedMoves;
                if (chosen.firstMove.peril) {
                  say(['', 'خطر: ابتعد', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ هجوم برق: اقفز واقطع في الجو!'][chosen.firstMove.peril], 0.95);
                }
              }
            }
          } else if (u.type === KAGE_ID && bossProfSel && u.bossAI) {
            const bCtx = buildBossCtx(f, d, to);
            if (!u.specialCooldowns) u.specialCooldowns = {};
            // Protocol §12.10: Edge limit — after 2 consecutive combos near arena edge, hop away & reset
            if (bCtx.nearArenaEdge && (u.kageEdgeComboCount || 0) >= KAGE_MAX_EDGE_COMBOS) {
              u.kageEdgeComboCount = 0;
              u.hop = 0.34;
              u.cd = 0.85;
            } else {
              u.kageEdgeComboCount = bCtx.nearArenaEdge ? (u.kageEdgeComboCount || 0) + 1 : 0;
              if ((u.kageConsecTools || 0) >= 2 && bCtx.hasLOS && d <= u.reach + 5.8) {
                // Protocol §19.5: Two consecutive prosthetic tools trigger pursuit combo
                u.kageConsecTools = 0;
                u.kageConsecToolTimer = 0;
                const pursuit = getKageDoubleToolPursuit(u.phase, u.reach);
                u.bossAI.activeComboId = pursuit.id;
                u.bossAI.stepIdx = 0;
                u.bossAI.counterCd = 2.4;
                u.lastWasPerilous = pursuit.moves.some((m) => !!m.peril);
                u.a = startAtk(pursuit.moves[0]);
                u.queue = pursuit.moves.slice(1);
                say('⚔ الشوغون كاغي يعاقب استخدام الأدوات المتكرر باندفاع قاطع!', 1.05);
              } else {
                const memSig =
                  (u.kagePostComboSpecialCd || 0) <= 0 &&
                  u.kageMemoryUsedPhase !== u.phase &&
                  Math.random() < 0.38
                    ? selectKageMemorySignature(u.phase, u.kageMemoryUsedPhase, bCtx.hasLOS, d)
                    : null;
                if (memSig) {
                  u.kageMemoryUsedPhase = u.phase;
                  u.bossAI.activeComboId = null;
                  u.lastWasPerilous = !!memSig.move.peril;
                  if (memSig.move.hopUp) {
                    u.jumpVy = memSig.move.hopUp;
                    u.jumpY = 0.05;
                  }
                  u.a = startAtk(memSig.move);
                  u.queue = [];
                  spawnSlashWave(fp.clone().setY(fp.y + 1.2 * y.sc), 2.4, 0xffc850, 0.3);
                  burst(fp.clone().setY(fp.y + 1.25 * y.sc), 960, 0.09, 0xffc850);
                  say(`★ ${memSig.title}!`, 1.45);
                } else {
                  const trySpecial =
                    (u.kagePostComboSpecialCd || 0) <= 0 &&
                    Math.random() < (u.phase >= 3 ? 0.28 : u.phase === 2 ? 0.22 : 0.18);
                  const spPicked = trySpecial
                    ? selectKageSpecial(u.phase, d, bCtx.hasLOS, u.specialCooldowns, u.lastSpecialId, !!u.kageBarrierActive, Math.random)
                    : null;
                  if (spPicked) {
                    u.specialCooldowns[spPicked.id] = spPicked.cooldown;
                    u.lastSpecialId = spPicked.id;
                    u.lastWasPerilous = spPicked.moves.some((m) => !!m.peril);
                    u.bossAI.activeComboId = null;
                    u.a = startAtk(spPicked.moves[0]);
                    u.queue = spPicked.moves.slice(1);
                    if (spPicked.moves[0].peril) {
                      say(['', 'خطر: ابتعد واقفز فوق الموجة!', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ برق الخسوف: اقفز في الجو لردّه!'][spPicked.moves[0].peril], 0.95);
                    }
                  } else {
                    const chosen = chooseBossCombo(
                      bossProfSel,
                      u.bossAI,
                      bCtx,
                      Math.random,
                      undefined,
                      (u.kagePerilCd || 0) > 0 ? (c) => !c.moves[0]?.peril : undefined
                    );
                    const hasPeril = !!chosen.firstMove.peril || chosen.queuedMoves.some((m) => !!m.peril);
                    const hasLightning = chosen.firstMove.peril === 4 || chosen.queuedMoves.some((m) => m.peril === 4);
                    const delayOpener = shouldKageDelayOpener(hasPeril, hasLightning, !!u.kageLastHadFeint);
                    u.kageLastHadFeint = delayOpener;
                    const firstMove = delayOpener
                      ? { ...chosen.firstMove, w: chosen.firstMove.w + KAGE_OPENER_FEINT_DELAY, feintPause: KAGE_OPENER_FEINT_DELAY }
                      : chosen.firstMove;
                    u.lastWasPerilous = hasPeril;
                    if (firstMove.hopUp) {
                      u.jumpVy = firstMove.hopUp;
                      u.jumpY = 0.05;
                    }
                    u.a = startAtk(firstMove);
                    u.queue = chosen.queuedMoves;
                    if (chosen.firstMove.peril) {
                      say(['', 'خطر: ابتعد', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ برق الخسوف: اقفز في الجو لردّه!'][chosen.firstMove.peril], 0.95);
                    }
                  }
                }
              }
            }
          } else if (bossProfSel && u.bossAI) {
            const bCtx = buildBossCtx(f, d, to);
            const chosen = chooseBossCombo(bossProfSel, u.bossAI, bCtx);
            u.a = startAtk(chosen.firstMove);
            u.queue = chosen.queuedMoves;
            if (chosen.firstMove.peril) {
              say(['', 'خطر: ابتعد', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ هجوم برق: اقفز واقطع في الجو!'][chosen.firstMove.peril], 0.95);
            }
          } else {
            const set = u.moves;
            const perilSet = set.filter((seq) => seq.some((m) => !!m.peril));
            const wideSet = set.filter((seq) => seq.some((m) => m.peril === 2 || m.heavy));
            const boltSet = set.filter((seq) => seq.some((m) => m.peril === 4));
            const antiJumpSet = set.filter((seq) => seq.some((m) => m.peril === 4 || m.peril === 3 || m.peril === 1 || m.heavy));
            const isAdaptiveEligible = !u.y.boss && !u.y.miniBoss && !u.y.mainBoss && !!u.aiMem && !!u.aiProfile;
            const adapt = isAdaptiveEligible ? computeAdaptation(u.aiMem!, u.aiProfile!) : null;
            let c: MoveKey[];
            if (u.type === 'training_dummy' && arenaSession) {
              if (arenaSession.pattern === 'parry') c = [set[0], set[1]][(Math.random() * 2) | 0];
              else if (arenaSession.pattern === 'mikiri') c = set[2];
              else if (arenaSession.pattern === 'sweep') c = set[3];
              else if (arenaSession.pattern === 'lightning') c = set[4];
              else c = set[(Math.random() * set.length) | 0];
            } else if (h > 0.45 && antiJumpSet.length && d < u.reach + 2.8 && Math.random() < (u.y.boss ? 0.72 : 0.5)) {
              c = antiJumpSet[(Math.random() * antiJumpSet.length) | 0];
            } else if (boltSet.length && d > 1.7 && Math.random() < (rage ? 0.34 : 0.24)) {
              c = boltSet[(Math.random() * boltSet.length) | 0];
            } else if (perilSet.length && (me.blockTime > 0.55 || (adapt && Math.random() < adapt.counterBias)) && Math.random() < 0.68) {
              c = perilSet[(Math.random() * perilSet.length) | 0];
            } else if (adapt && wideSet.length && Math.random() < adapt.wideMoveBias) {
              c = wideSet[(Math.random() * wideSet.length) | 0];
            } else {
              const avail = set.length > 1 && u.lastMoveIdx !== undefined && u.lastMoveIdx >= 0 ? set.filter((_, idx) => idx !== u.lastMoveIdx) : set;
              c = avail[(Math.random() * avail.length) | 0];
            }
            u.lastMoveIdx = set.indexOf(c);
            // Slight bounded windup timing variation on adaptive non-boss foes against deflect spam
            const baseMove = adapt && adapt.timingMul > 1.02 && !c[0].peril ? { ...c[0], w: c[0].w * adapt.timingMul } : c[0];
            u.a = startAtk(baseMove);
            u.queue = c.slice(1);
            if (c[0].peril) {
              say(['', 'خطر: ابتعد', 'مسح خطير: اقفز ثم اركل!', 'طعنة خطيرة: اندفع نحوها (ميكيري)!', '⚡ هجوم برق: اقفز واقطع في الجو!'][c[0].peril], 0.95);
            }
          }
        } else if (u.type === 'dual' || u.type === 'iron_dancer' || u.type === 'venom_viper' || !!mbTac?.sidestepChance) {
          stepFoe(f, to + 1.57 * u.side, 1.8 * dt);
          mv = 1.8;
        } else if (
          u.aiProfile &&
          u.aiVision &&
          !u.y.boss &&
          !u.y.miniBoss &&
          !u.y.mainBoss &&
          shouldTacticalRetreat(u.aiProfile, {
            hpRatio: u.hp / y.hp,
            poRatio: u.po / 100,
            distToPlayer: d,
            distFromHome: Math.hypot(fp.x - u.home[0], fp.z - u.home[1]),
            alliesNearby: foes.filter((o) => o !== f && !o.u.dead && o.position.distanceToSquared(fp) < 144).length,
            retreatCd: u.aiVision.retreatCd,
            whiffedHeavy: false,
          })
        ) {
          u.aiVision.retreatTimer = 1.6;
          u.aiVision.retreatCd = 7.5;
        }
      }
    }
    a = u.a;
    const danger = a && a.k.peril && a.t < a.k.w + a.k.a;
    const isAA = antiAirVictim === f;
    u.sign.visible = !!(isAA || danger || u.aimKind || u.st !== 'patrol' || u.alert > 0.1);
    u.sign.material = isAA
      ? ANTI_AIR_SIGN
      : danger
        ? a!.k.peril === 4
          ? THUNDER
          : u.type === TAKESHI_ID || u.type === SHINOBU_ID
            ? a!.k.peril === 2
              ? DANGER_SWEEP
              : DANGER_THRUST
            : u.type === GORO_ID || u.type === KUROGANE_ID || u.type === SUIGETSU_ID || u.type === KAIEN_ID || u.type === HOMURA_ID || u.type === HAYATE_ID || u.type === OBORO_ID || u.type === KAGE_ID
              ? a!.k.peril === 1
                ? DANGER_SLAM
                : a!.k.peril === 2
                  ? DANGER_SWEEP
                  : DANGER_THRUST
              : DANGER
        : u.aimKind === 'bolt'
          ? THUNDER
          : u.aimKind
            ? DANGER
            : u.st === 'chase'
              ? ALERT
              : QUEST;
    u.sign.scale.setScalar(isAA ? 1.15 + Math.sin(performance.now() * 0.03) * 0.18 : danger || u.aimKind ? 0.85 + Math.sin(performance.now() * 0.025) * 0.15 : 0.8);
    u.ph += mv * dt * (u.type === 'beast_wolf' ? 3.4 : 2.6);
    if (u.type === 'beast_wolf') {
      u.legs.forEach((l, i) => {
        const phase = i === 0 || i === 3 ? 0 : Math.PI;
        l.rotation.x = u.jumpY ? (i < 2 ? -0.9 : 0.9) : mv ? Math.sin(u.ph + phase) * 0.85 : 0;
      });
      if (u.tailMesh) u.tailMesh.rotation.y = Math.sin(performance.now() * 0.01) * (u.st === 'chase' ? 0.3 : 0.12);
      if (u.headMesh) u.headMesh.rotation.x = u.jumpY ? -0.35 : 0;
    } else if (u.type !== 'terror_wraith') {
      u.legs.forEach((l, i) => (l.rotation.x = mv ? Math.sin(u.ph + i * 3.14) * 0.6 : 0));
    }
    if (y.aquatic) {
      const seaFloor = groundY(fp.x, fp.z) + 0.25;
      const targetUy = u.st === 'chase' ? clamp(P.position.y, seaFloor, -1.25) : u.homeY + Math.sin(performance.now() * 0.002 + fp.x) * 0.25;
      fp.y += (targetUy - fp.y) * Math.min(1, dt * 4);
    } else if (u.type === 'terror_wraith') {
      fp.y = u.homeY + 0.42 + Math.sin(u.hoverPh || 0) * 0.22 + (u.broken > 0 ? -0.45 : 0);
    } else {
      fp.y = u.homeY + (u.jumpY || 0) + (u.broken > 0 ? -0.4 * y.sc : 0);
    }
    u.flinch -= dt;
    const fl_ = Math.max(0, u.flinch);
    if (fl_ && !y.boss) stepFoe(f, to + Math.PI, fl_ * 6 * dt);
    if (u.shock > 0) {
      u.b.rotation.x = 0.28;
      u.b.rotation.z = Math.sin(u.shock * 45) * 0.16;
    } else if (u.broken > 0) {
      u.b.rotation.x = 0.45;
      u.b.rotation.z = 0;
    } else if (fl_) {
      u.b.rotation.x = -fl_ * 1.4;
      u.b.rotation.z = fl_ * u.side * 1.2 || 0;
    } else if (u.hurt > 0) {
      u.b.rotation.x = u.staggerKind === 'mikiri' ? 0.36 : u.staggerKind === 'sweep' ? -0.3 : -0.2 + Math.sin(u.hurt * 12) * 0.08;
      u.b.rotation.z = 0;
    } else {
      u.b.rotation.x = y.aquatic ? 0.35 : u.type === 'beast_wolf' && mv > 0 ? 0.1 : 0;
      u.b.rotation.z = 0;
    }
    if (u.bossAI && u.bossAI.defenseState !== 'none' && u.shock <= 0 && u.broken <= 0 && u.hurt <= 0) {
      want = u.bossAI.defenseState === 'perfect_deflect' ? BLOCK : GUARD;
    }
    if (dSq <= 1764 && u.arms.length > 0 && u.sw.visible) {
      const atkMode = a ? a.k.m || 0 : 0;
      const goroFeintPose =
        u.type === GORO_ID && a && a.t < a.k.w && (a.k.feintPause || 0) > 0
          ? [want[0], want[1] + 0.16, want[2], want[3], Math.min(2.85, want[4] + 0.22)]
          : want;
      if (u.sw2 && u.sw2.visible && u.arms.length > 1) {
        if (atkMode === 1) {
          u.cur = mix(u.cur, GUARD, Math.min(1, dt * 14));
          u.cur2 = want;
        } else if (atkMode === 2) {
          u.cur = want;
          u.cur2 = mir(want);
        } else {
          u.cur = a ? want : mix(u.cur, want, Math.min(1, dt * 14));
          u.cur2 = mix(u.cur2 || mir(GUARD), mir(want), Math.min(1, dt * 14));
        }
        hold(f, u.sw, u.cur, [u.arms[0]], u.b);
        hold(f, u.sw2, u.cur2, [u.arms[1]], u.b);
      } else if (
        u.type === GORO_ID &&
        u.phase >= 2 &&
        u.arms.length > 1 &&
        ((a && !!a.k.oneHand) || (!a && u.bossAI?.defenseState === 'blocking' && !!u.goroBlockOneHand))
      ) {
        // Goro Phase 2 visual 1H kanabo grip (fast strikes & light-attack Normal Block) with braced off-hand
        u.cur = a ? goroFeintPose : mix(u.cur, want, Math.min(1, dt * 14));
        hold(f, u.sw, u.cur, [u.arms[0]], u.b);
        u.arms[1].s.rotation.set(0.35, 0, -0.35);
        u.arms[1].e.rotation.set(-0.55, 0, 0);
      } else {
        u.cur = a ? goroFeintPose : mix(u.cur, want, Math.min(1, dt * 14));
        hold(f, u.sw, u.cur, u.arms, u.b);
      }
    }
    if (d < 0.85 * y.sc && roll < 0 && Math.abs(P.position.y - fp.y) < 1.5) {
      P.position.x = fp.x + (dx / (d || 1)) * 0.85 * y.sc;
      P.position.z = fp.z + (dz / (d || 1)) * 0.85 * y.sc;
    }
  }

  // Prosthetic tool actions (base & advanced forms + enemy defense-breaking + airborne + combo links)
  function effect(t: { i: number; aim: FoeMesh | null; air?: boolean; formId?: ProstheticFormId }) {
    const lv = sv.lv[t.i];
    const formId = t.formId || getActiveToolForm(sv, t.i).id;
    const darkMul = sv.bellDark ? 1.15 : 1;
    const ruinsMul = (hasRelic('rare_ruins') ? 1.15 : 1) * (hasRelic('mboss_kagaribi') ? 1.15 : 1);
    const airMul = getAirDamageMul(!!t.air, 'tool') * darkMul;
    const p = P.position;
    me.toolCombo = { i: t.i, t: t.i === 3 ? 0.95 : 0.78, aim: t.aim, azure: formId === 'flame_azure' };

    if (t.i === 0 && t.aim) {
      const a = t.aim.position;
      const u = t.aim.u;
      const isSpearFoe = u.type === 'spear' || u.type === 'mnk' || u.type === 'mb_temple' || u.type === 'archer_sniper' || u.type === 'iron_dancer';
      const brkMul = (isSpearFoe ? 1.6 : 1) * airMul;
      if ((formId === 'hook_pull' || u.type === 'archer_sniper' || u.type === 'iron_dancer') && !u.y.boss && u.type !== 'oni' && u.type !== 'mb_north' && u.type !== 'rare_oni_hollow' && u.type !== 'colossus_golem') {
        const pullTarget = p.clone().addScaledVector(fwd(), 1.5);
        const startX = a.x;
        const startZ = a.z;
        let finalX = startX;
        let finalZ = startZ;
        const ar = u.y.arena;
        for (let stp = 1; stp <= 8; stp++) {
          const frac = stp / 8;
          const tx = startX + (pullTarget.x - startX) * frac;
          const tz = startZ + (pullTarget.z - startZ) * frac;
          if (ar && !arenaSession && (tx < ar[0] + 0.4 || tx > ar[1] - 0.4 || tz < ar[2] + 0.4 || tz > ar[3] - 1)) break;
          if (arenaSession && t.aim === arenaSession.foe && Math.hypot(tx - ARENA_X, tz - ARENA_Z) > ARENA_R - 0.8) break;
          if (blocked(tx, tz, 0.35, u.homeY)) break;
          finalX = tx;
          finalZ = tz;
        }
        t.aim.position.set(finalX, Math.max(u.homeY, t.aim.position.y), finalZ);
        u.a = null;
        u.aimKind = undefined;
        if (u.aimLine) u.aimLine.visible = false;
        u.queue = [];
        u.guards = 0;
        u.hurt = Math.max(u.hurt, 0.95);
        dmg(t.aim, 8 * airMul, (18 + lv * 8) * brkMul, true);
        if (t.aim === arenaSession?.foe) recordDrillEvent('tool');
        spawnSlashWave(t.aim.position.clone(), 1.8, 0x7ad68a, 0.8);
        say(u.type === 'archer_sniper' ? 'سحبت القنّاص وأوقفت تصويبه!' : u.type === 'iron_dancer' ? 'سحبت سيد السلاسل وكسرت إيقاعه!' : isSpearFoe ? 'الخطاف سحب الرمّاح وكسر دفاعه!' : 'سحب الخصم بالخطاف!', 0.95);
      } else {
        const d = V(p.x - a.x, 0, p.z - a.z).normalize();
        travel(a.x + d.x * 1.35, Math.max(0, a.y), a.z + d.z * 1.35, 0.36, formId === 'hook_ember' ? 0.9 : 0.6);
        dmg(t.aim, (formId === 'hook_ember' ? 12 : 4) * airMul, (10 + lv * 8) * brkMul, isSpearFoe || formId === 'hook_ember');
        if (t.aim === arenaSession?.foe) recordDrillEvent('tool');
        if (formId === 'hook_ember') {
          spawnSlashWave(a, 2.8, 0xffa64d, 0.95);
          burst(a.clone().setY(a.y + 1.1), 320, 0.1, 0xffa64d);
          foes.forEach((f) => {
            if (!f.u.dead && !(f.u.ally && f.u.ally > 0) && f.position.distanceTo(a) < 3.0) {
              f.u.guards = 0;
              dmg(f, 10 * airMul, 22 * airMul, true);
              inflictFoeStatus(f, 'lightning', 58);
            }
          });
          say('صدمة الخطاف كسرت دفاع الخصوم!', 0.9);
        }
      }
      sound(500, 0.3);
    }

    if (t.i === 1) {
      const aim = t.aim && !t.aim.u.dead ? t.aim : near();
      const base_ = aim && aim.position.distanceTo(p) < 22 ? V(aim.position.x - p.x, aim.position.y + 1.1 * (aim.scale.y || 1) - (p.y + 1.4), aim.position.z - p.z).normalize() : fwd();
      if (formId === 'shuriken_phantom') {
        const cnt = 3 + Math.min(2, lv);
        for (let idx = 0; idx < cnt; idx++) {
          const spread = (idx - (cnt - 1) / 2) * 0.22;
          const m = add(S, new T.OctahedronGeometry(0.14), M(0xd08aff, 0x6224a8), p.x, p.y + 1.45, p.z, false);
          m.scale.y = 0.22;
          shots.push({
            m,
            v: base_.clone().applyAxisAngle(V(0, 1, 0), spread).multiplyScalar(22),
            life: 1.15,
            d: (7 + lv * 2.5) * airMul,
            po: (9 + lv * 3) * airMul,
            pierce: 0.7,
            homing: aim,
            color: 0xd08aff,
          });
        }
        sound(1750, 0.1);
      } else if (formId === 'shuriken_gouge') {
        const m = add(S, new T.TorusGeometry(0.16, 0.045, 5, 10), M(0x90d5ff, 0x266298), p.x, p.y + 1.4, p.z, false);
        m.rotation.x = Math.PI / 2;
        shots.push({
          m,
          v: base_.clone().multiplyScalar(24),
          life: 1.0,
          d: (10 + lv * 3.5) * airMul,
          po: (14 + lv * 4) * airMul,
          pierce: 0.75,
          multiHit: 2 + Math.floor(lv / 2),
          color: 0x90d5ff,
          hitSet: new Set(),
        });
        sound(1350, 0.12);
      } else {
        for (const off of lv > 2 ? [-0.14, 0, 0.14] : [0]) {
          const m = add(S, new T.OctahedronGeometry(0.13), M(0xc8d2dc, 0x333a44), p.x, p.y + 1.4, p.z, false);
          m.scale.y = 0.2;
          shots.push({
            m,
            v: base_.clone().applyAxisAngle(V(0, 1, 0), off).multiplyScalar(25),
            life: 0.85,
            d: (7 + lv * 3) * airMul,
            po: (8 + lv * 2.5) * airMul,
            color: 0xffd27a,
          });
        }
        sound(1500, 0.08);
      }
    }

    if (t.i === 2) {
      const range = formId === 'axe_lapis' ? 3.8 : formId === 'axe_spark' ? 4.0 : 3.0;
      const cosLim = formId === 'axe_spark' ? -0.35 : 0.25;
      const waveCol = formId === 'axe_lapis' ? 0x4ad8ff : formId === 'axe_spark' ? 0xff6228 : 0xe09848;
      const impactPos = p.clone().addScaledVector(fwd(), 1.3);
      spawnSlashWave(impactPos, range, waveCol, 0.4);
      let brokeShield = false;
      foes.forEach((f) => {
        if (!inFront(f, range, cosLim)) return;
        const u = f.u;
        const armorFoe = ['sam', 'cap', 'mb_gate', 'mb_east', 'boss', 'oni', 'mb_north', 'rare_oni_hollow', 'rare_village', 'rare_ruins', 'rare_crypt', 'armored_knight', 'colossus_golem'].includes(u.type) || !!bossTac(u.type)?.armorTag;
        u.guards = 0;
        if (hasShieldFor(u)) {
          if (u.type === KUROGANE_ID) {
            if (u.shieldUp) {
              const sc = advanceKuroganeShieldCracks(u.kuroganeShieldCracks || 0);
              u.kuroganeShieldCracks = sc.cracks;
              if (u.kuroganeCrackMeshes) {
                u.kuroganeCrackMeshes.forEach((cm, idx) => (cm.visible = u.phase === 1 && idx < sc.cracks));
              }
              if (sc.shattered) {
                u.shieldBroken = KUROGANE_SHIELD_BREAK_DUR;
                u.shieldUp = false;
                u.hurt = Math.max(u.hurt, 1.45);
                say('💥 الفأس حطّم درع كوروغانيه (3/3) — 7 ثوانٍ مكشوف!', 1.35);
              } else {
                u.hurt = Math.max(u.hurt, 0.55);
                say(`💥 الفأس شقّ درع كوروغانيه (${sc.cracks}/3)!`, 1.1);
              }
            }
          } else {
            u.shieldBroken = 7.0;
            u.shieldUp = false;
            u.hurt = Math.max(u.hurt, 1.45);
            say('💥 الفأس حطّم درع الخصم الحديدي!', 1.2);
          }
        } else if (u.type === 'colossus_golem') {
          u.vuln = Math.max(u.vuln || 0, 6.5);
          u.ventOpen = Math.max(u.ventOpen || 0, 2.5);
          say('💥 الفأس صدّع درع العملاق وكشف قلبه الساخن!', 1.25);
        }
        const formDmgMul = formId === 'axe_lapis' ? 1.45 : formId === 'axe_spark' ? 1.25 : 1;
        const formPoMul = (armorFoe ? 1.45 : 1.1) * (formId === 'axe_lapis' ? 1.35 : 1);
        dmg(f, (16 + lv * 7) * formDmgMul * airMul, (34 + lv * 14) * formPoMul * airMul, true);
        if (f === arenaSession?.foe) recordDrillEvent('tool');
        if (formId === 'axe_spark') {
          inflictFoeStatus(f, 'burn', 65 + lv * 10);
        }
        if (armorFoe) brokeShield = true;
        burst(f.position.clone().setY(f.position.y + 1.2), 260, 0.14, waveCol);
      });
      if (formId === 'axe_spark') {
        igniteOboroTorchesNear(impactPos.x, p.y, impactPos.z, range);
        for (let zi = venomZones.length - 1; zi >= 0; zi--) {
          const vz = venomZones[zi];
          if (Math.hypot(vz.x - impactPos.x, vz.z - impactPos.z) < vz.rad + 2.8) {
            burst(V(vz.x, vz.y + 0.8, vz.z), 120, 0.16, 0xff6220);
            spawnSlashWave(V(vz.x, vz.y, vz.z), 4.6, 0xff6220, 0.5);
            foes.forEach((ff) => {
              if (!ff.u.dead && !(ff.u.ally && ff.u.ally > 0) && Math.hypot(ff.position.x - vz.x, ff.position.z - vz.z) < 4.5) {
                dmg(ff, 26 * ruinsMul * darkMul, 28 * ruinsMul * darkMul, true);
                inflictFoeStatus(ff, 'burn', 55 * ruinsMul * darkMul);
              }
            });
            S.remove(vz.m);
            disposeOwned(vz.m);
            venomZones.splice(zi, 1);
            say('🔥 اشتعلت غيمة السم بانفجار ناري!', 1.2);
          }
        }
      }
      if (brokeShield) say('الفأس حطّم دفاع العدو!', 1.0);
      shake = formId === 'axe_base' ? 0.35 : 0.48;
      sound(85, 0.35);
    }

    if (t.i === 4) {
      const c = p.clone().addScaledVector(fwd(), 2.5);
      c.y += 1;
      const col = formId === 'cracker_purple' ? 0xc268ff : formId === 'cracker_long' ? 0xffa83c : 0xffd26a;
      const rad = (4 + lv) * (formId === 'cracker_long' ? 1.45 : formId === 'cracker_purple' ? 1.2 : 1);
      burst(c, 2400, 0.05, col);
      spawnSlashWave(c.clone().setY(p.y + 0.2), rad * 0.72, col, 0.6);
      shake = 0.22;
      sound(140, 0.25);
      let stunnedBeast = false;
      foes.forEach((f) => {
        const u = f.u;
        if (u.dead || (u.ally && u.ally > 0) || u.broken > 0 || f.position.distanceTo(c) > rad) return;
        if (u.type === TAKESHI_ID) {
          // Protocol §19.1: Firecrackers interrupt & open vulnerability ONCE per phase on Takeshi
          if (u.takeshiFirecrackerPhase === u.phase) {
            addPo(u, 6 * u.y.pm);
            say('تاكيشي تكيف مع المفرقعات في هذه المرحلة!', 1.0);
            return;
          }
          u.takeshiFirecrackerPhase = u.phase;
        }
        if (u.type === KAGE_ID) {
          // Protocol §19.1: Firecrackers interrupt & open vulnerability ONCE per phase on Kage
          if (u.kageFirecrackerPhase === u.phase) {
            addPo(u, 6 * u.y.pm);
            say('الشوغون كاغي تكيف مع المفرقعات في هذه المرحلة!', 1.0);
            return;
          }
          u.kageFirecrackerPhase = u.phase;
        }
        const kuroganeReloadInterrupt = u.type === KUROGANE_ID && !!(u.a?.k.pistolShot && u.a.t < u.a.k.w);
        const kaienReloadInterrupt = u.type === KAIEN_ID && u.aimKind === 'cannon';
        const homuraReloadInterrupt = u.type === HOMURA_ID && u.aimKind === 'cannon';
        const shinobuVanishReveal = u.type === SHINOBU_ID && (u.shinobuJustVanishedT || 0) > 0;
        const oboroVanishReveal = u.type === OBORO_ID && (u.oboroJustReappearedT || 0) > 0;
        const isBeast = u.type === 'oni' || u.type === 'mb_north' || u.type === 'rare_oni_hollow' || u.type === 'beast_wolf' || !!bossTac(u.type)?.beastTag;
        const goroFc = u.type === GORO_ID ? getGoroFirecrackerMultipliers(u.phase) : null;
        const isSuigetsuFc = u.type === SUIGETSU_ID;
        const isHayateFc = u.type === HAYATE_ID;
        const beastMult = goroFc
          ? goroFc.beastMul
          : isBeast
            ? 1.65
            : isSuigetsuFc
              ? SUIGETSU_FIRECRACKER_STUN_MUL
              : isHayateFc
                ? HAYATE_FIRECRACKER_STARTLE_MUL
                : shinobuVanishReveal
                  ? SHINOBU_FIRECRACKER_EXPOSE_MUL
                  : oboroVanishReveal
                    ? OBORO_FIRECRACKER_PIN_MUL
                    : 1;
        const poFcMul = goroFc ? goroFc.poMul : isSuigetsuFc ? SUIGETSU_FIRECRACKER_PO_MUL : 1;
        u.a = null;
        u.aimKind = undefined;
        if (u.aimLine) u.aimLine.visible = false;
        u.queue = [];
        u.guards = 0;
        simTimers.clearOwner(u);
        if (u.bossAI) onBossInterrupt(u.bossAI, 'firecracker');
        if (u.type === TAKESHI_ID) {
          u.takeshiPendingFakeSheath = 0;
        } else if (u.type === GORO_ID) {
          u.goroChargeYaw = undefined;
          if ((u.goroKanaboEmbedT || 0) > 0) {
            u.goroKanaboEmbedT = 0;
            u.b.rotation.x = 0;
            f.position.y = u.homeY;
          }
        } else if (u.type === KUROGANE_ID) {
          u.kuroganeIronFortress = 0;
        } else if (u.type === SHINOBU_ID) {
          clearShinobuShadowClones();
        }
        if (kuroganeReloadInterrupt) say('💥 المفرقعات قطعت تلقيم كوروغانيه!', 1.2);
        else if (kaienReloadInterrupt) {
          addPo(u, 16 * u.y.pm);
          say('💥 المفرقعات قطعت تلقيم مدفع أميرال المدّ كايين!', 1.2);
        } else if (homuraReloadInterrupt) {
          addPo(u, 18 * u.y.pm);
          say('💥 المفرقعات قطعت تلقيم مدفع هومورا!', 1.2);
        } else if (shinobuVanishReveal) {
          u.shinobuJustVanishedT = 0;
          addPo(u, 26 * u.y.pm);
          burst(f.position.clone().setY(f.position.y + 1.2), 1400, 0.12, 0x52e86a);
          say('💥 المفرقعات كشفت شينوبو بعد اختفائها وأوقفت هجومها!', 1.25);
        } else if (oboroVanishReveal) {
          u.oboroJustReappearedT = 0;
          addPo(u, 24 * u.y.pm);
          burst(f.position.clone().setY(f.position.y + 1.2), 1400, 0.12, 0xc864ff);
          say('💥 المفرقعات ثبّتت أوبورو فور ظهوره من الاختفاء!', 1.25);
        } else if (isHayateFc) say('💥 المفرقعات أفزعت هاياتي لحظةً قصيرة!', 0.95);
        else if (isSuigetsuFc) say('المفرقعات ضعيفة ضد الأرواح الطقسية!', 1.0);
        const stunDur = (u.y.boss ? 0.75 + lv * 0.3 : 1.7 + lv * 0.55) * (formId === 'cracker_long' ? 1.4 : 1) * beastMult;
        u.hurt = Math.max(
          u.hurt,
          u.type === 'beast_wolf'
            ? Math.max(2.4, stunDur)
            : kaienReloadInterrupt || homuraReloadInterrupt || shinobuVanishReveal || oboroVanishReveal
              ? Math.max(1.35, stunDur)
              : stunDur
        );
        if (f === arenaSession?.foe) recordDrillEvent('tool');
        if (formId === 'cracker_purple') {
          u.vuln = Math.max(u.vuln || 0, 6 + lv * 0.5);
          addPo(u, (u.type === 'terror_wraith' ? 42 : 24 + lv * 6) * u.y.pm * ruinsMul * darkMul * poFcMul);
          if (u.po >= 100) broke(u);
          if (u.type === 'terror_wraith') say('الدخان الأرجواني زعزع كيان الطيف!', 1.1);
        } else if (isBeast) {
          addPo(u, (u.type === 'beast_wolf' ? 38 : 22 + lv * 5) * u.y.pm * ruinsMul * darkMul * poFcMul);
          if (u.po >= 100) broke(u);
          stunnedBeast = true;
          if (u.type === GORO_ID && u.phase >= 2) {
            say('غورو في المرحلة 2 يقاوم المفرقعات أكثر!', 1.1);
          }
        }
        u.alert = Math.min(u.alert, 0.6);
        if (!u.y.boss) {
          u.st = 'search';
          u.seek = 6;
          u.lx = c.x;
          u.lz = c.z;
        }
      });
      if (formId === 'cracker_purple') say('الدخان الأرجواني أضعف دفاع الخصوم (+35٪ ضرر)!', 1.1);
      else if (stunnedBeast) say('المفرقعات أفزعت الوحش وكشفت ثغرته!', 1.0);
    }

    // [7] Divine Abduction — turns non-boss enemies 180° for backstab Deathblow, clears venom/shots, resists bosses
    if (t.i === 7) {
      const isDouble = formId === 'abduction_double' || formId === 'abduction_golden';
      const isGolden = formId === 'abduction_golden';
      const rad = isDouble ? 6.2 : 4.2;
      const col = isGolden ? 0xffe86e : isDouble ? 0xffd97a : 0xf0c954;
      const origin = p.clone().addScaledVector(fwd(), 1.3);
      spawnSlashWave(origin, rad * 0.85, col, 0.85);
      burst(origin.clone().setY(p.y + 1.1), 980, 0.14, col);
      sound(isGolden ? 1040 : 880, 0.24);
      shake = 0.18;
      // Disperse venom clouds & blow back incoming enemy projectiles
      for (let zi = venomZones.length - 1; zi >= 0; zi--) {
        const vz = venomZones[zi];
        if (Math.hypot(vz.x - origin.x, vz.z - origin.z) < rad + vz.rad) {
          S.remove(vz.m);
          disposeOwned(vz.m);
          venomZones.splice(zi, 1);
        }
      }
      for (let si = foeShots.length - 1; si >= 0; si--) {
        const sh = foeShots[si];
        if (!sh.reflected && sh.m.position.distanceTo(p) < rad + 1.5) {
          if (resolveAbductionProjectileAction(sh.kind) === 'dissipate') {
            burst(sh.m.position, sh.kind === 'pistol' ? 1400 : 320, 0.06, sh.kind === 'pistol' ? 0xffe488 : 0xff9a44);
            S.remove(sh.m);
            disposeOwned(sh.m);
            foeShots.splice(si, 1);
          } else {
            sh.reflected = true;
            sh.v.negate().multiplyScalar(1.3);
            sh.life = 1.6;
          }
        }
      }
      let turnedAny = false;
      let goldCount = 0;
      foes.forEach((f) => {
        const u = f.u;
        if (u.dead || (u.ally && u.ally > 0) || f.position.distanceTo(origin) > rad) return;
        if (!isDouble && Math.abs(f.position.y - p.y) > 3.2) return;
        const resistAbduct = u.y.boss || u.y.elite || u.y.miniBoss || ['oni', 'mb_north', 'rare_oni_hollow', 'colossus_golem', 'terror_wraith'].includes(u.type);
        if (resistAbduct) {
          u.flinch = Math.max(u.flinch, 0.25);
          addPo(u, (12 + lv * 4) * u.y.pm * airMul);
          if (u.po >= 100) broke(u);
          burst(f.position.clone().setY(f.position.y + 1.2), 620, 0.05, col);
          return;
        }
        // Eligible enemy: spin 180° away from player & expose back for immediate Backstab Deathblow!
        const awayAng = Math.atan2(f.position.x - p.x, f.position.z - p.z);
        f.rotation.y = awayAng;
        u.a = null;
        u.aimKind = undefined;
        if (u.aimLine) u.aimLine.visible = false;
        u.queue = [];
        u.guards = 0;
        u.hurt = Math.max(u.hurt, 1.55 + lv * 0.15);
        u.turnedBackT = 3.2;
        u.alert = Math.min(u.alert, 0.2);
        u.st = 'sus';
        turnedAny = true;
        if (f === arenaSession?.foe) recordDrillEvent('tool');
        burst(f.position.clone().setY(f.position.y + 1.15), 1180, 0.08, col);
        if (isGolden && !u.goldAbducted) {
          u.goldAbducted = true;
          const senGain = 24 + lv * 10;
          sv.coin += senGain;
          goldCount++;
          if (Math.random() < 0.45) gainEmblems(1);
        }
      });
      if (isDouble && !me.abductionReady) {
        me.abductionReady = { t: 5.5, formId, lv };
      } else {
        me.abductionReady = null;
      }
      if (goldCount > 0) {
        persist();
        say(`دوامة ذهبية! أدارت الخصوم وغنمت من ${goldCount} عدو`, 1.15);
      } else if (turnedAny) {
        say('الاختطاف الإلهي! أدار الخصم ظهره — اغتيال خلفي جاهز!', 1.15);
      } else {
        say('لفّت الرياح الساحة (الزعماء والوحوش يقاومون الاختطاف)', 0.95);
      }
    }

    // [8] Finger Whistle — lures unalerted enemies to sound source, maddens beasts, & stuns spirits/demons with Malcontent
    if (t.i === 8) {
      const isMountain = formId === 'whistle_mountain';
      const isMalcontent = formId === 'whistle_malcontent';
      const rad = isMountain || isMalcontent ? 28 : 18;
      const aimTarget = t.aim && !t.aim.u.dead ? t.aim : null;
      const soundOrigin = isMountain
        ? aimTarget
          ? aimTarget.position.clone()
          : p.clone().addScaledVector(fwd(), 10)
        : p.clone();
      const col = isMalcontent ? 0xffd24c : isMountain ? 0x8cdba2 : 0xc2d6a8;
      spawnSlashWave(soundOrigin.clone().setY(p.y + 0.35), isMalcontent ? 6.5 : 4.2, col, 0.95);
      burst(soundOrigin.clone().setY(p.y + 1.25), 1480, 0.08, col);
      sound(isMalcontent ? 660 : 1280, 0.24);
      laterSim(() => sound(isMalcontent ? 520 : 1520, 0.18), 0.095);
      let lured = 0;
      let frenzied = 0;
      let malStunned = 0;
      let malImmune = false;
      foes.forEach((f) => {
        const u = f.u;
        if (u.dead || (u.ally && u.ally > 0)) return;
        const distToSnd = f.position.distanceTo(soundOrigin);
        if (distToSnd > rad) return;
        const isBeast = ['beast_wolf', 'oni', 'mb_north', 'rare_oni_hollow'].includes(u.type) || !!bossTac(u.type)?.beastTag;
        const isMalEligible = ['terror_wraith', 'uw_spirit', 'mnk', 'rare_crypt', 'oni', 'mb_north', 'rare_oni_hollow', 'mb_temple', 'storm_caller', 'boss'].includes(u.type) || !!bossTac(u.type)?.malEligible;
        if (isMalcontent && isMalEligible && distToSnd < 11.5) {
          const uses = u.malcontentUses || 0;
          if (uses < 3) {
            u.malcontentUses = uses + 1;
            u.a = null;
            u.aimKind = undefined;
            if (u.aimLine) u.aimLine.visible = false;
            u.queue = [];
            u.guards = 0;
            const sDur = u.y.boss ? 2.4 : 3.2;
            u.hurt = Math.max(u.hurt, sDur);
            u.vuln = Math.max(u.vuln || 0, 4.5);
            addPo(u, (u.y.boss ? 24 : 36) * u.y.pm * airMul);
            if (u.po >= 100) broke(u);
            burst(f.position.clone().setY(f.position.y + 1.3), 1320, 0.1, 0xffd24c);
            malStunned++;
            if (f === arenaSession?.foe) recordDrillEvent('tool');
            return;
          } else {
            malImmune = true;
          }
        }
        if (isBeast && !u.y.boss && distToSnd < 16) {
          const hasOther = foes.some((o) => o !== f && !o.u.dead && !(o.u.ally && o.u.ally > 0) && o.position.distanceTo(f.position) < 12);
          if (hasOther) {
            u.feralT = isMountain ? 9.5 : 7.0;
            u.a = null;
            u.queue = [];
            frenzied++;
            burst(f.position.clone().setY(f.position.y + 1.1), 720, 0.09, 0xff8830);
            if (f === arenaSession?.foe) recordDrillEvent('tool');
            return;
          }
        }
        if (!u.y.boss && u.st !== 'chase') {
          u.st = 'search';
          u.seek = 9.0;
          u.alert = Math.max(u.alert, 0.7);
          u.whistleLured = 8.5;
          u.lx = soundOrigin.x;
          u.lz = soundOrigin.z;
          lured++;
        }
      });
      if (malStunned > 0) say(`صافرة السخط شلّت ${malStunned} من الأطياف/الوحوش!`, 1.25);
      else if (frenzied > 0) say(`الصفارة هيّجت ${frenzied} من الوحوش ضد رفاقها!`, 1.2);
      else if (lured > 0) say(isMountain ? `صدى الجبل استدرج ${lured} خصمًا نحو الصدى!` : `الصفارة جذبت ${lured} خصمًا لتفقد الصوت!`, 1.15);
      else if (malImmune) say('اعتاد العدو على رنين السخط (الحد الأقصى 3 مرات)', 1.0);
      else say('رنّت الصفارة دون أهداف قريبة متأثرة', 0.8);
    }

    // [9] Sabimaru — rapid multi-hit poison combo buildup
    if (t.i === 9) {
      const st = (t as { stage?: number }).stage || 0;
      const isImp = formId === 'sabimaru_improved' || formId === 'sabimaru_lapis';
      const isLapis = formId === 'sabimaru_lapis';
      const col = isLapis ? 0x4ae0ff : isImp ? 0x6ce8c6 : 0x52c4b0;
      const lungeStep = P.position.clone().addScaledVector(fwd(), 0.52);
      if (!blocked(lungeStep.x, lungeStep.z, 0.35, P.position.y)) {
        P.position.x = lungeStep.x;
        P.position.z = lungeStep.z;
      }
      spawnSlashWave(P.position.clone().addScaledVector(fwd(), 1.25), 2.0 + st * 0.1, col, 1.05, st % 2 ? 0.35 : -0.35);
      sound(1120 + st * 95, 0.08);
      let hitPoisonFoe = false;
      foes.forEach((f) => {
        if (!inFront(f, 3.05, 0.1)) return;
        const u = f.u;
        const isSpiritOrArmor = ['terror_wraith', 'uw_spirit', 'mnk', 'rare_crypt', 'armored_knight', 'sam'].includes(u.type) || !!bossTac(u.type)?.spiritTag || !!bossTac(u.type)?.armorTag;
        const dmgVal = (8 + lv * 2.2 + st * 1.4) * (isLapis && isSpiritOrArmor ? 1.3 : 1) * airMul;
        const poVal = (9 + lv * 2.5 + (st >= 4 ? 6 : 0)) * airMul;
        const poisonBuild = (isImp ? 30 : 22) + lv * 3 + (st === 5 ? 10 : 0);
        if (isLapis) u.guards = Math.max(0, u.guards - 1);
        const prevGuards = u.guards;
        dmg(f, dmgVal, poVal, true);
        if (isImp && prevGuards > 0 && !u.dead) {
          // Piercing partial damage & poison through guard via centralized damage path
          dmg(f, dmgVal * (isLapis ? 0.5 : 0.32), 0, false);
        }
        const wasPoisoned = u.statuses.poison.active > 0;
        inflictFoeStatus(f, 'poison', poisonBuild);
        if (!wasPoisoned && u.statuses.poison.active > 0) hitPoisonFoe = true;
        if (f === arenaSession?.foe) recordDrillEvent('tool');
        burst(f.position.clone().setY(f.position.y + 1.1), 1350, 0.05, col);
      });
      if (isLapis && st >= 4) {
        const cloudPt = P.position.clone().addScaledVector(fwd(), 1.9);
        spawnVenomZone(cloudPt.x, groundY(cloudPt.x, cloudPt.z), cloudPt.z, 2.7, 3.8);
      }
      const maxSt = t.air ? 1 : 5;
      if (st < maxSt) {
        me.sabimaruCombo = { stage: st + 1, t: 0.72, formId, lv };
      } else {
        me.sabimaruCombo = null;
      }
      if (hitPoisonFoe) say('تسمّم العدو بنصل سابيمارو!', 0.95);
    }

    // [10] Loaded Spear — long-range thrust + cleave + retract pull / armor strip
    if (t.i === 10) {
      const isPull = !!(t as { followUp?: boolean }).followUp;
      const isCleave = formId === 'spear_cleave' || formId === 'spear_leaping';
      const isFlame = formId === 'spear_leaping';
      const col = isFlame ? 0xff6e28 : isCleave ? 0x90d0ff : 0xd4dce4;
      const reachLen = isCleave && isPull ? 5.2 : 5.9;
      const coneCos = isCleave && isPull ? -0.5 : 0.48;
      if (!isPull && isFlame) {
        for (let stp = 1; stp <= 4; stp++) {
          const nx = p.x + Math.sin(P.rotation.y) * stp * 0.55;
          const nz = p.z + Math.cos(P.rotation.y) * stp * 0.55;
          if (blocked(nx, nz, 0.35, P.position.y)) break;
          P.position.x = nx;
          P.position.z = nz;
        }
      }
      spawnSlashWave(P.position.clone().addScaledVector(fwd(), isPull ? 1.8 : 2.9), isCleave && isPull ? 4.4 : 2.4, col, 1.0);
      sound(isPull ? 320 : 620, 0.18);
      let hitTarget: FoeMesh | null = null;
      let stripped = false;
      let pulled = false;
      foes.forEach((f) => {
        if (!inFront(f, reachLen, coneCos)) return;
        const u = f.u;
        if (!hitTarget) hitTarget = f;
        if (!isPull) {
          const dVal = (18 + lv * 5) * (isFlame ? 1.25 : 1) * airMul;
          const pVal = (26 + lv * 8) * airMul;
          dmg(f, dVal, pVal, true);
          if (isFlame) inflictFoeStatus(f, 'burn', 48 + lv * 8);
          burst(f.position.clone().setY(f.position.y + 1.15), 1180, 0.08, col);
        } else {
          // Retract / Pull or Strip Armor
          const heavyArmor = ['armored_knight', 'colossus_golem', 'sam', 'cap', 'mb_gate'].includes(u.type) || !!bossTac(u.type)?.armorTag;
          if (hasShieldFor(u) && (u.shieldBroken || 0) <= 0) {
            u.shieldBroken = 9.0;
            u.shieldUp = false;
            u.hurt = Math.max(u.hurt, 1.8);
            addPo(u, 48 * u.y.pm * airMul);
            stripped = true;
          } else if (u.type === 'colossus_golem') {
            u.ventOpen = Math.max(u.ventOpen || 0, 5.0);
            u.vuln = Math.max(u.vuln || 0, 6.0);
            addPo(u, 38 * u.y.pm * airMul);
            stripped = true;
          } else if (heavyArmor && !u.armorStripped) {
            u.armorStripped = true;
            u.vuln = Math.max(u.vuln || 0, 5.5);
            u.guards = 0;
            u.hurt = Math.max(u.hurt, 1.25);
            addPo(u, 36 * u.y.pm * airMul);
            stripped = true;
          }
          const canPullFoe = !u.y.boss && !bossTac(u.type)?.armorTag && !['oni', 'mb_north', 'rare_oni_hollow', 'colossus_golem'].includes(u.type);
          if (canPullFoe) {
            const wantPt = P.position.clone().addScaledVector(fwd(), 1.65);
            const sx = f.position.x;
            const sz = f.position.z;
            let fx = sx;
            let fz = sz;
            const ar = u.y.arena;
            for (let stp = 1; stp <= 8; stp++) {
              const frac = stp / 8;
              const tx = sx + (wantPt.x - sx) * frac;
              const tz = sz + (wantPt.z - sz) * frac;
              if (ar && !arenaSession && (tx < ar[0] + 0.4 || tx > ar[1] - 0.4 || tz < ar[2] + 0.4 || tz > ar[3] - 1)) break;
              if (arenaSession && f === arenaSession.foe && Math.hypot(tx - ARENA_X, tz - ARENA_Z) > ARENA_R - 0.8) break;
              if (blocked(tx, tz, 0.35, u.homeY)) break;
              fx = tx;
              fz = tz;
            }
            f.position.set(fx, Math.max(u.homeY, f.position.y), fz);
            u.a = null;
            u.queue = [];
            u.guards = 0;
            u.hurt = Math.max(u.hurt, 1.05);
            pulled = true;
          }
          dmg(f, (14 + lv * 4) * (isCleave ? 1.2 : 1) * airMul, (32 + lv * 9) * airMul, true);
          if (isFlame) inflictFoeStatus(f, 'burn', 52);
          burst(f.position.clone().setY(f.position.y + 1.15), 950, 0.1, col);
        }
        if (f === arenaSession?.foe) recordDrillEvent('tool');
      });
      if (!isPull && hitTarget) {
        me.spearPull = { t: 1.0, aim: hitTarget, formId, lv };
      } else {
        me.spearPull = null;
      }
      if (stripped) say('💥 انتزع الرمح الدرع وكسر الحماية!', 1.2);
      else if (pulled) say('سحب الرمح الخصم وألغى توازنه!', 0.95);
    }
  }

  function grapple() {
    if (!gp || move || me.dead || me.stun > 0) return;
    P.rotation.y = Math.atan2(gp.x - P.position.x, gp.z - P.position.z);
    travel(gp.x, gp.y, gp.z, 0.7, 2);
    rope.visible = true;
    const a = rope.geometry.attributes.position as T.BufferAttribute;
    a.setXYZ(1, gp.x, gp.y + 2, gp.z);
    a.needsUpdate = true;
    sound(500, 0.3);
  }

  function useTool() {
    if (me.dead || move || heal > 0 || roll >= 0 || isBossPhaseTransitionActive()) return;
    if (me.umbrella) {
      closeUmbrella(true);
      return;
    }
    if (!isToolUnlocked(sv, cur)) {
      const note = getToolLockNote(sv, cur);
      say(`🔒 ${note.name}: ${note.reason}`, 1.8);
      return;
    }
    const form = getActiveToolForm(sv, cur);
    // [7] Free second vortex for Double Divine Abduction / Golden Vortex
    if (cur === 7 && me.abductionReady && !tool && me.stun <= 0 && !me.a) {
      const ab = me.abductionReady;
      me.abductionReady = null;
      setSneak(false);
      tool = { i: 7, t: 0.06, aim: target || near(), done: false, air: h > 0.1, formId: ab.formId };
      hud();
      return;
    }
    // [10] Free Spear Pull / Retract follow-up after thrust
    if (cur === 10 && me.spearPull && (!tool || tool.done) && me.stun <= 0 && !me.a) {
      const sp = me.spearPull;
      me.spearPull = null;
      if (sp.aim && !sp.aim.u.dead) face2(sp.aim);
      tool = { i: 10, t: 0.05, aim: sp.aim, done: false, air: h > 0.1, formId: sp.formId, followUp: true };
      hud();
      return;
    }
    // [9] Chain Sabimaru rapid slashes (no double emblem drain per combo beat)
    if (cur === 9 && me.sabimaruCombo && (!tool || tool.done) && me.stun <= 0.1 && !me.a) {
      const sc = me.sabimaruCombo;
      const aim = target || near();
      if (aim && aim.position.distanceTo(P.position) < 6) face2(aim);
      tool = { i: 9, t: 0.02, aim, done: false, air: h > 0.1, formId: sc.formId, stage: sc.stage };
      hud();
      return;
    }
    const canCancelKatana = !!(me.a && !me.a.k.kill && me.a.t >= me.a.k.w * (h > 0.1 ? 0.75 : 0.85));
    const ravenStunGrace = cur === 6 && (form.id === 'raven_aged' || form.id === 'raven_great') && me.stun <= 0.45;
    if (tool || (me.a && !canCancelKatana) || (me.stun > 0 && !ravenStunGrace)) return;
    if (cur === 0 && gp) {
      grapple();
      return;
    }
    const tCost = toolFormCost(sv, form);
    const extraRange = form.id === 'hook_ember' ? 5 : 0;
    const aim =
      target ||
      foes
        .filter((f) => inFront(f, 15 + extraRange, -0.25))
        .sort((a, b) => a.position.distanceTo(P.position) - b.position.distanceTo(P.position))[0] ||
      null;
    if (cur === 0 && (!aim || aim.position.distanceTo(P.position) > 9 + sv.lv[0] * 2 + extraRange)) {
      say('لا هدف للخطاف', 0.7);
      return;
    }
    if (arenaSession?.mode !== 'training' && spirit < tCost) {
      flashSpDeny('tool');
      say(`رموز أرواح غير كافية (${spirit}/${tCost} مطلوبة لـ${form.shortName})`, 1.0);
      return;
    }
    const airborne = h > 0.1;
    if (airborne && !has('arm_air')) {
      if (stam < 8) return;
      stam -= 8;
    }
    if (canCancelKatana) {
      me.a = null;
      me.artSeq = null;
    }
    if (ravenStunGrace) me.stun = 0;
    spendEmblems(tCost);
    setSneak(false);
    observeCombatPattern('prosthetic', aim && aim.position.distanceToSquared(P.position) < 256 ? aim : null, { toolId: form.id });
    // Protocol §19.5: Track consecutive prosthetic tools against engaged Takeshi / Goro
    for (const fo of foes) {
      if (!fo.u.dead && fo.u.st === 'chase' && fo.position.distanceToSquared(P.position) < 256) {
        if (fo.u.type === TAKESHI_ID) {
          fo.u.takeshiConsecTools = (fo.u.takeshiConsecTools || 0) + 1;
          fo.u.takeshiConsecToolTimer = 6.0;
        } else if (fo.u.type === GORO_ID) {
          fo.u.goroConsecTools = (fo.u.goroConsecTools || 0) + 1;
          fo.u.goroConsecToolTimer = 6.0;
        } else if (fo.u.type === KUROGANE_ID) {
          fo.u.kuroganeConsecTools = (fo.u.kuroganeConsecTools || 0) + 1;
          fo.u.kuroganeConsecToolTimer = 6.0;
        } else if (fo.u.type === SUIGETSU_ID) {
          fo.u.suigetsuConsecTools = (fo.u.suigetsuConsecTools || 0) + 1;
          fo.u.suigetsuConsecToolTimer = 6.0;
        } else if (fo.u.type === KAIEN_ID) {
          fo.u.kaienConsecTools = (fo.u.kaienConsecTools || 0) + 1;
          fo.u.kaienConsecToolTimer = 6.0;
        } else if (fo.u.type === SHINOBU_ID) {
          fo.u.shinobuConsecTools = (fo.u.shinobuConsecTools || 0) + 1;
          fo.u.shinobuConsecToolTimer = 6.0;
          fo.u.shinobuLastSlowTool = form.id.startsWith('axe') || form.id.startsWith('flame') || form.id.startsWith('spear');
        } else if (fo.u.type === HOMURA_ID) {
          fo.u.homuraConsecTools = (fo.u.homuraConsecTools || 0) + 1;
          fo.u.homuraConsecToolTimer = 6.0;
        } else if (fo.u.type === HAYATE_ID) {
          fo.u.hayateConsecTools = (fo.u.hayateConsecTools || 0) + 1;
          fo.u.hayateConsecToolTimer = 6.0;
        } else if (fo.u.type === OBORO_ID) {
          fo.u.oboroConsecTools = (fo.u.oboroConsecTools || 0) + 1;
          fo.u.oboroConsecToolTimer = 6.0;
        } else if (fo.u.type === KAGE_ID) {
          fo.u.kageConsecTools = (fo.u.kageConsecTools || 0) + 1;
          fo.u.kageConsecToolTimer = 6.0;
        }
      }
    }
    // Experienced non-boss enemies may react defensively when they repeatedly observe the same tool
    if (aim && !aim.u.dead && !aim.u.y.boss && !aim.u.y.miniBoss && !aim.u.y.mainBoss && aim.u.aiMem && aim.u.aiProfile && aim.u.st === 'chase') {
      const toolAdapt = computeAdaptation(aim.u.aiMem, aim.u.aiProfile, { toolId: form.id });
      if (toolAdapt.toolReactChance > 0 && Math.random() < toolAdapt.toolReactChance) {
        aim.u.hop = Math.max(aim.u.hop, 0.24);
      }
    }
    if (aim) face2(aim);
    // [5] Loaded Umbrella opens immediately and supports hold/toggle + spin-deflect
    if (cur === 5) {
      guardUp();
      me.since = 0;
      me.win = form.id === 'umbrella_magnet' ? 0.36 : form.id === 'umbrella_lilac' ? 0.32 : 0.25;
      me.last = performance.now() / 1000;
      me.umbrella = { t: 0, held: true, toggled: false, formId: form.id, charges: 0, spinCd: 0 };
      const uCol = form.id === 'umbrella_lilac' ? 0xc068ff : form.id === 'umbrella_magnet' ? 0x5aa8ff : 0x8e9ca8;
      umbrellaMat.color.setHex(uCol);
      umbrellaRimMat.emissive.setHex(form.id === 'umbrella_lilac' ? 0x561888 : form.id === 'umbrella_magnet' ? 0x164488 : 0x16202b);
      sound(760, 0.12);
      hud();
      return;
    }
    // [6] Mist Raven enters vanish-ready stance
    if (cur === 6) {
      const dur = form.id === 'raven_base' ? 1.15 : 1.4;
      me.raven = { t: 0, dur, formId: form.id, lv: sv.lv[6] };
      burst(P.position.clone().setY(P.position.y + 1.1), 720, 0.05, form.color);
      sound(540, 0.1);
      say('غراب الضباب جاهز...', 0.7);
      hud();
      return;
    }
    if (airborne) {
      if (cur === 1) vy = Math.max(vy, 2.5);
      else if (cur === 2) vy = Math.min(vy, -10.5);
      else if (cur === 3) vy = Math.max(vy, 0.9);
      else if (cur === 4) vy = Math.max(vy, 1.9);
      else if (cur === 9) vy = Math.max(vy, 2.1);
      else if (cur === 10) vy = Math.max(vy, 1.6);
    }
    tool = {
      i: cur,
      t: canCancelKatana ? HIT[cur] * 0.35 : 0,
      aim,
      done: false,
      air: airborne,
      formId: form.id,
      fast: canCancelKatana,
      airSlam: airborne && cur === 2,
      stage: cur === 9 ? 0 : undefined,
    };
    hud();
  }

  function releaseTool() {
    if (!me.umbrella || !me.umbrella.held) return;
    me.umbrella.held = false;
    // Quick tap (< 0.24s) keeps the umbrella toggled open; holding >= 0.24s closes on release!
    if (me.umbrella.t >= 0.24) {
      closeUmbrella(true);
    } else {
      me.umbrella.toggled = true;
    }
  }

  function swap() {
    if (tool || me.umbrella || me.raven || paused) return;
    const unlocked = getUnlockedToolIndices(sv);
    if (!unlocked.length) return;
    const pos = unlocked.indexOf(cur);
    cur = unlocked[(pos + 1) % unlocked.length];
    hud();
    sound(600, 0.06);
    const form = getActiveToolForm(sv, cur);
    say(`${form.name} (م${sv.lv[cur]} · ${toolFormCost(sv, form)} أرواح)`, 0.9);
  }

  function upgrade() {
    openProsth(true, cur + 1);
  }

  function consume(id: string) {
    const isCure = id === 'douse' || id === 'antidote' || id === 'pacify' || id === 'eel_oil';
    if (me.dead || (me.stun > 0 && !(isCure && me.stun <= 0.95)) || move || tool) return false;
    if (qty(id) < 1) {
      say('نفد: ' + BAG[id].name, 0.8);
      return false;
    }
    if (id === 'rice') {
      if (me.hp >= me.max) return false;
      me.hp = Math.min(me.max, me.hp + 30);
    } else if (id === 'sake') me.buffA = 30;
    else if (id === 'ward') me.buffD = 30;
    else if (id === 'salt') me.po = 0;
    else if (id === 'douse') {
      cureStatus(me.statuses, 'burn', 25);
      burst(P.position.clone().setY(P.position.y + 1.1), 520, 0.04, 0xffaa60);
      say('أُطفئ الاحتراق + مقاومة نار 25ث', 1.6);
    } else if (id === 'antidote') {
      cureStatus(me.statuses, 'poison', 25);
      burst(P.position.clone().setY(P.position.y + 1.1), 620, 0.04, 0x8ef068);
      say('تم علاج التسمم + مقاومة سم 25ث', 1.6);
    } else if (id === 'pacify') {
      cureStatus(me.statuses, 'terror', 25);
      burst(P.position.clone().setY(P.position.y + 1.1), 820, 0.04, 0xd088ff);
      say('تم تهدئة الرعب + حماية 25ث', 1.6);
    } else if (id === 'eel_oil') {
      cureStatus(me.statuses, 'lightning', 25);
      me.stun = 0;
      burst(P.position.clone().setY(P.position.y + 1.1), 980, 0.04, 0x70f0ff);
      say('أُزيل الصعق + مقاومة برق 25ث', 1.6);
    } else if (id === 'venom_pot') {
      const c = P.position.clone().addScaledVector(fwd(), 2.8);
      spawnSlashWave(c, 3.8, 0x72e048, 0.45);
      burst(c.clone().setY(c.y + 1), 380, 0.06, 0x72e048);
      foes.forEach((f) => {
        if (!f.u.dead && !(f.u.ally && f.u.ally > 0) && f.position.distanceTo(c) < 4.5) inflictFoeStatus(f, 'poison', 72);
      });
      say('سحابة سم الشينوبي!', 1.1);
    } else if (id === 'terror_bell') {
      const c = P.position.clone();
      spawnSlashWave(c, 5.2, 0xcc78ff, 0.85);
      burst(c.clone().setY(c.y + 1.2), 140, 0.12, 0xcc78ff);
      sound(110, 0.6);
      foes.forEach((f) => {
        if (!f.u.dead && !(f.u.ally && f.u.ally > 0) && f.position.distanceTo(c) < 7.5) inflictFoeStatus(f, 'terror', 78);
      });
      say('رنّ جرس الرعب الملعون!', 1.2);
    } else if (id === 'bomb') effect({ i: 4, aim: null });
    else if (id === 'kunai') {
      const e = target || near();
      const p = P.position;
      if (e && e.position.distanceTo(p) < 18) face2(e);
      const m = add(S, new T.ConeGeometry(0.06, 0.4, 4), M(0xc8d2dc, 0x333a44), p.x, p.y + 1.4, p.z, false);
      m.rotation.set(Math.PI / 2, 0, -P.rotation.y);
      shots.push({
        m,
        v:
          e && e.position.distanceTo(p) < 18
            ? V(e.position.x - p.x, e.position.y + 1.1 * (e.scale.y || 1) - (p.y + 1.4), e.position.z - p.z).normalize().multiplyScalar(26)
            : fwd().multiplyScalar(26),
        life: 0.8,
        d: 14,
      });
    }
    if (arenaSession?.mode !== 'training') gain(id, -1);
    persist();
    sound(700, 0.2);
    return true;
  }

  function bag(cat: string) {
    closeAllPanels();
    setPaused(true);
    const el = $('loot');
    el.hidden = false;
    el.querySelector('h2')!.textContent = 'الحقيبة · Sen ' + sv.coin;
    const box2 = el.querySelector('div')!;
    const nav = el.querySelector('nav')!;
    box2.innerHTML = '';
    nav.innerHTML = '';
    const btn = (to: HTMLElement, label: string, fn: () => void, off?: boolean) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.disabled = !!off;
      b.onclick = fn;
      to.append(b);
    };
    const tabs = document.createElement('p');
    tabs.className = 'tabs';
    box2.append(tabs);
    for (const [c, l] of [['use', 'استهلاكية'], ['tool', 'قتالية'], ['mat', 'مواد'], ['key', 'مقتنيات القصة']]) {
      btn(tabs, (c === cat ? '● ' : '') + l, () => bag(c));
    }
    const card = (name: string, desc: string) => {
      const a = document.createElement('article');
      a.className = 'still';
      a.innerHTML = '<b></b><span></span>';
      a.querySelector('b')!.textContent = name;
      a.querySelector('span')!.textContent = desc;
      box2.append(a);
      return a;
    };
    let n = 0;
    if (cat === 'key') {
      for (const [t, d] of keyItemsList()) {
        card(t, 'قصة · ' + d);
        n++;
      }
    } else {
      for (const id in BAG) {
        const x = BAG[id];
        if (x.cat !== cat || !qty(id)) continue;
        n++;
        const a = card(x.name + ' ×' + qty(id), x.rar + ' · ' + x.desc);
        if (cat !== 'mat') {
          btn(a, 'استخدم', () => {
            el.hidden = true;
            setPaused(false);
            consume(id);
          });
          btn(
            a,
            sv.quick === id ? 'في الخانة السريعة' : 'للخانة السريعة',
            () => {
              sv.quick = id;
              persist();
              bag(cat);
            },
            sv.quick === id
          );
        }
      }
    }
    if (!n) card('لا شيء هنا بعد', 'اشترِ من التجار أو اغنم من الأعداء.');
    btn(nav, 'إغلاق', () => {
      el.hidden = true;
      setPaused(false);
    });
  }

  // Skill Tree & Prosthetic Tools Upgrade Tree Modals
  const { getTreeTab, openTree, openProsth, bindUpgradeHandlers } = createUpgradePanelsController({
    $,
    sv,
    me,
    itemsCount: ITEMS.length,
    getSpirit: () => spirit,
    getGourds: () => gourds,
    setGourds: (v) => {
      gourds = v;
    },
    getCurTool: () => cur,
    setCurTool: (v) => {
      if (isToolUnlocked(sv, v)) cur = v;
    },
    isAtShrine: () => !!(act && act.i !== undefined),
    points,
    power,
    qty,
    beads,
    seeds,
    has,
    maxSp,
    canUp,
    payUp,
    needText,
    gain,
    gainEmblems,
    apply,
    persist,
    closeAllPanels,
    setPaused,
    hud,
    sound,
    say,
  });
  bindUpgradeHandlers();

  // Actions
  const drink = () => {
    if (me.dead || me.a || me.stun > 0 || heal > 0 || move || roll >= 0 || !gourds || me.hp >= me.max) return;
    gourds--;
    heal = has('heal2') ? 0.65 : 1;
    observeBossAction('heal');
    apply();
  };

  const useAct = () => {
    if (!act || me.dead || move) return;
    if (act.chestId) {
      const ch = CHESTS.find((c) => c.id === act!.chestId);
      if (!ch || sv.chests.includes(ch.id)) return;
      sv.chests = [...sv.chests, ch.id];
      const cards: [string, string, string][] = [];
      for (const item of ch.loot) {
        if (item.id === 'coin') {
          sv.coin += item.qty;
          cards.push(['銭', `Sen ${item.qty}`, 'عملة المملكة']);
        } else if (item.id === 'emblem') {
          gainEmblems(item.qty);
          cards.push(['鬼', `رموز أرواح ×${item.qty}`, `المحمول الآن ${spirit}/${maxSp()} (المخزن ${sv.emblemBank || 0}/${EMBLEM_BANK_CAP})`]);
        } else if (item.id === 'bead') {
          cards.push(['珠', 'خرزة صلاة', `معك الآن ${beads()} من 4 لصنع عقد الصلاة`]);
        } else if (item.id === 'seed') {
          cards.push(['種', 'بذرة قرعة', `ازرعها عند تمثال النحّات (متاح ${seeds()})`]);
        } else {
          gain(item.id, item.qty);
          cards.push(['宝', `${BAG[item.id].name} ×${item.qty}`, BAG[item.id].desc]);
        }
      }
      if (ch.id === 'chest_road' && !sv.keys.includes('key_mountain_pass')) {
        sv.keys = [...sv.keys, 'key_mountain_pass'];
        cards.push(['鍵', PROGRESSION_KEYS.key_mountain_pass.name, PROGRESSION_KEYS.key_mountain_pass.desc]);
      }
      addWorldEvent(sv, `chest_${ch.id}`, `فتح كنز: ${ch.name}`, 'استخرجت كنزًا مخفيًّا محفوظًا في هذا الإقليم.');
      if (ch.id === 'chest_secret_crypt' && checkSecretNinjutsuProgress(sv).available.includes('bestowal')) {
        cards.push(['纏', 'سر نصل الدم الموهوب جاهز!', 'انكشف سر أعماق كوكوين: افتح تقنية «نصل الدم الموهوب» من قائمة التقنيات!']);
      }
      apply();
      persist();
      sound(1250, 0.5);
      panel(`كنز مخفي: ${ch.name}`, cards, []);
      triggerRegionCheck();
      return;
    }
    if (act.lockGate) {
      if (act.lockGate === 'mountain_pass') {
        if (!sv.keys.includes('key_mountain_pass')) {
          say(`مقفل: تحتاج ${PROGRESSION_KEYS.key_mountain_pass.name}`, 2);
          return;
        }
        sv.keys = [...sv.keys, 'opened_gate_tetsumori_kasumi'];
        openGateTetsumoriKasumi();
        addWorldEvent(sv, 'open_mountain_pass', 'فتح بوابة الممر الجبلي', 'فتحت البوابة العليا في حصن تيتسوموري نحو معبد كاسومي.');
        say('فُتحت بوابة الممر الجبلي نحو معبد كاسومي!', 3);
      } else if (act.lockGate === 'cliff') {
        if (!sv.keys.includes('key_cliff_gem')) {
          say(`مقفل: تحتاج ${PROGRESSION_KEYS.key_cliff_gem.name}`, 2);
          return;
        }
        sv.keys = [...sv.keys, 'opened_sc_yukitsume_tsukishiro'];
        activateYukitsumePass();
        addWorldEvent(sv, 'open_yukitsume_pass', 'تفعيل الممر الجليدي السري', 'أضاءت جوهرة الممر الجليدي الجسر السري من يوكيتسومي نحو إمارة تسوكيشيرو.');
        say('تكوّن الجسر الجليدي السري نحو إمارة تسوكيشيرو!', 3);
      } else if (act.lockGate === 'crypt') {
        if (!sv.keys.includes('key_north_crypt')) {
          say(`مقفل: تحتاج ${PROGRESSION_KEYS.key_north_crypt.name}`, 2);
          return;
        }
        sv.keys = [...sv.keys, 'opened_sc_kagaribi_kokuen'];
        openScKagaribiKokuen();
        addWorldEvent(sv, 'open_kokuen_gate', 'فتح مدخل السراديب الملكية', 'فتحت بوابة المقابر الشمالية من حي كاغاريبي نحو أعماق كوكوين.');
        say('فُتحت بوابة أعماق كوكوين!', 3);
      } else if (act.lockGate === 'kokuen_royal') {
        const eastOn = sv.keys.includes('seal_kokuen_east');
        const westOn = sv.keys.includes('seal_kokuen_west');
        if (!eastOn || !westOn) {
          say(`الباب الملكي مختوم: فعّل آليتي الختم في كوكوين (${Number(eastOn) + Number(westOn)}/2)`, 2.5);
          return;
        }
        sv.keys = [...sv.keys, 'opened_kokuen_royal_door'];
        openKokuenRoyalDoor();
        addWorldEvent(sv, 'open_kokuen_royal', 'فتح الباب الملكي الثقيل', 'انفرج الباب الحجري في شمال أعماق كوكوين صعودًا نحو إمارة تسوكيشيرو.');
        say('تحرّك الباب الحجري الثقيل وانفتح الطريق نحو تسوكيشيرو!', 3.2);
      } else if (act.lockGate === 'tsukishiro_seal') {
        const sealCount = countRegionalSeals(sv.keys || []);
        if (sealCount < MAIN_BOSS_REQUIRED_SEALS) {
          say(`حاجز التنين مختوم: لديك ${sealCount}/${MAIN_BOSS_REQUIRED_SEALS} من أختام زعماء الأقاليم الرئيسيين`, 3.0);
          return;
        }
        sv.keys = [...sv.keys, 'opened_tsukishiro_seal_gate'];
        if ((sv.q.sovereign_seals || 0) !== 2) {
          sv.q = { ...sv.q, sovereign_seals: 2 };
          sv.qStage = { ...sv.qStage, sovereign_seals: 2 };
          sv.qResult = { ...sv.qResult, sovereign_seals: 'حطّمت الحاجز القرمزي بأختام زعماء الأقاليم.' };
        }
        openTsukishiroSealGate();
        spawnSlashWave(P.position.clone().setZ(-250.4), 10.5, 0xff4238, 1.45);
        burst(P.position.clone().set(0, 5.2, -250.4), 1800, 0.24, 0xff7040);
        shake = 0.52;
        addWorldEvent(sv, 'open_tsukishiro_seal', 'كسر ختم القصر الإمبراطوري', 'حطّمت الحاجز القرمزي بفضل أختام زعماء الأقاليم وفتحت فناء الشوغون كاغي.');
        say('انكسر ختم التنين القرمزي! الطريق إلى الشوغون كاغي مفتوح الآن!', 3.6);
        triggerCutscene('cut_seal_gate');
      }
      sound(1100, 0.7);
      persist();
      return;
    }
    if (act.shortcut) {
      if (act.shortcut === 'sc_aokiba_takehara' && !sv.keys.includes('opened_sc_aokiba_takehara')) {
        if (P.position.x > -45.5 && !sv.keys.includes('key_bamboo_seal')) {
          say(`يُفتح من جهة وادي تاكيهارا أو بـ${PROGRESSION_KEYS.key_bamboo_seal.name}`, 2.2);
          return;
        }
        sv.keys = [...sv.keys, 'opened_sc_aokiba_takehara'];
        openScAokibaTakehara();
        addWorldEvent(sv, 'open_aokiba_takehara', 'فتح ممر الجذور السري', 'فتحت الممر السري بين وادي تاكيهارا وقرية أوكيبا.');
        say('فُتح ممر الجذور السري بين أوكيبا وتاكيهارا!', 2.6);
      } else if (act.shortcut === 'sc_tetsumori_kagaribi' && !sv.keys.includes('opened_sc_tetsumori_kagaribi')) {
        sv.keys = [...sv.keys, 'opened_sc_tetsumori_kagaribi'];
        openScTetsumoriKagaribi();
        addWorldEvent(sv, 'open_tetsumori_kagaribi', 'فتح نفق القناة الحديدية', 'أزلت الشبكة الحديدية ووصلت حي كاغاريبي بحصن تيتسوموري.');
        say('فُتح نفق القناة الواصل بين كاغاريبي وتيتسوموري!', 2.6);
      } else if (act.shortcut === 'sc_namikage_kagaribi' && !sv.keys.includes('opened_sc_namikage_kagaribi')) {
        sv.keys = [...sv.keys, 'opened_sc_namikage_kagaribi'];
        openScNamikageKagaribi();
        addWorldEvent(sv, 'open_namikage_kagaribi', 'فتح نفق الكهف الساحلي', 'فتحت الممر البحري بين ساحل ناميكاغي ومجاري حي كاغاريبي.');
        say('فُتح نفق الكهف الساحلي نحو حي كاغاريبي!', 2.6);
      } else if (act.shortcut === 'seal_east' && !sv.keys.includes('seal_kokuen_east')) {
        sv.keys = [...sv.keys, 'seal_kokuen_east'];
        activateSealEast();
        addWorldEvent(sv, 'seal_kokuen_e', 'تفعيل ختم كوكوين الشرقي', 'أضاءت آلية الختم الحجرية في القاعة الشرقية لمقابر كوكوين.');
        say('تفعّل الختم الملكي الشرقي (1/2)!', 2.8);
        if (checkSecretNinjutsuProgress(sv).available.includes('bestowal')) {
          say('✦ اكتمل سر أعماق كوكوين: تقنية «نصل الدم الموهوب» متاحة للفتح!', 3.2);
        }
      } else if (act.shortcut === 'seal_west' && !sv.keys.includes('seal_kokuen_west')) {
        sv.keys = [...sv.keys, 'seal_kokuen_west'];
        activateSealWest();
        addWorldEvent(sv, 'seal_kokuen_w', 'تفعيل ختم كوكوين الغربي', 'أضاءت آلية الختم العميقة في السراديب الغربية لمقابر كوكوين.');
        say('تفعّل الختم الملكي الغربي (2/2)!', 2.8);
        if (checkSecretNinjutsuProgress(sv).available.includes('bestowal')) {
          say('✦ اكتمل سر أعماق كوكوين: تقنية «نصل الدم الموهوب» متاحة للفتح!', 3.2);
        }
      }
      sound(1050, 0.55);
      persist();
      return;
    }
    if (act.door) {
      sv.door = true;
      openDoor();
      addWorldEvent(sv, 'open_door', 'فتح البوابة الداخلية لحصن تيتسوموري', 'فتحت البوابة الحديدية الداخلية لحصن تيتسوموري من الداخل.');
      if ((sv.q.gate || 0) === 1) sv.qStage = { ...sv.qStage, gate: 2 };
      say('فُتحت بوابة حصن تيتسوموري الداخلية', 2);
    } else if (act.i !== undefined) {
      sv.s = act.i;
      refill();
      sound(520, 0.8);
      idol();
    }
    persist();
  };

  const talk = () => {
    if (!near_ || me.dead || paused) return;
    closeAllPanels();
    setPaused(true);
    narUI.openNpcMenu(near_, near_.hi);
  };

  // Controls
  const toggleLock = () => {
    if (paused || externalPause || titleMode || me.dead) return;
    lock(target ? null : near());
  };
  const tap = (id: string, down: () => void, up?: () => void) => {
    const b = $(id);
    let activePid: number | null = null;
    const release = (e: PointerEvent) => {
      if (activePid === null || e.pointerId !== activePid) return;
      activePid = null;
      b.classList.remove('pressed');
      if (up) up();
    };
    b.onpointerdown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (paused || externalPause || titleMode) return;
      if (activePid !== null && activePid !== e.pointerId) return;
      activePid = e.pointerId;
      try {
        b.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture issues on synthetic events
      }
      b.classList.add('pressed');
      down();
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = release;
  };

  cvs.onpointerdown = (e) => {
    if (paused || externalPause || titleMode) return;
    try {
      cvs.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture issues on synthetic events or unsupported WebViews
    }
    $('hint').style.display = 'none';
    $('panel').hidden = true;
    if (e.pointerType === 'touch' && e.clientX < innerWidth / 2 && mid === null) {
      mid = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      stick.style.cssText = `display:block;left:${sx - 55}px;top:${sy - 55}px`;
    } else if (lid === null) {
      lid = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      swipe = 0;
    }
  };
  cvs.onpointermove = (e) => {
    if (e.pointerId === mid) {
      const x = (e.clientX - sx) / 55;
      const y = (e.clientY - sy) / 55;
      const l = Math.max(1, Math.hypot(x, y));
      jx = x / l;
      jy = y / l;
      (stick.firstChild as HTMLElement).style.transform = `translate(${jx * 40}px,${jy * 40}px)`;
    } else if (e.pointerId === lid) {
      const d = e.clientX - lx;
      pitch = clamp(pitch + (e.clientY - ly) * 0.005, -0.45, 1.15);
      lx = e.clientX;
      ly = e.clientY;
      if (!target) yaw -= d * 0.007;
      else {
        swipe += d;
        if (Math.abs(swipe) > 70) {
          const n = near(target, Math.sign(swipe));
          if (n) lock(n);
          swipe = 0;
        }
      }
    }
  };
  cvs.onpointerup = cvs.onpointercancel = cvs.onlostpointercapture = (e) => {
    if (e.pointerId === mid) {
      mid = null;
      jx = jy = 0;
      stick.style.display = 'none';
      (stick.firstChild as HTMLElement).style.transform = '';
    }
    if (e.pointerId === lid) lid = null;
  };

  tap(
    'jump',
    () => {
      jumpQ = 0.16;
      jumpHeld = true;
    },
    () => {
      jumpHeld = false;
    }
  );
  tap('dodge', () => (dodgeQ = 0.2));
  tap('lock', toggleLock);
  tap('run', () => { sprint = true; $('run').classList.add('on'); }, () => { sprint = false; $('run').classList.remove('on'); });
  tap('heal', drink);
  tap('grap', grapple);
  tap('act', useAct);
  tap(
    'sneak',
    () => {
      diveHeld = true;
      if (ledge) {
        ledge = null;
        ledgeCd = 0.4;
        vy = -1.8;
        base = floorAt(P.position.x, P.position.z, P.position.y);
        h = Math.max(0.01, P.position.y - base);
      } else if (climb) {
        climb = null;
        climbCd = 0.4;
        vy = -1.4;
        base = floorAt(P.position.x, P.position.z, P.position.y);
        h = Math.max(0.01, P.position.y - base);
      } else if (swim) {
        if (!hasMibu()) say('تحتاج تقنية تنفس ميبو للغوص العميق (من حارس غابة الشرق)', 2.0);
      } else if (wallHug) {
        detachWallHug(0.28);
        setSneak(false);
      } else if (nearHugWall && !h && !me.dead && !me.a && roll < 0) {
        wallHug = { ...nearHugWall };
        wallHugPull = 0;
        wallHugPeek = 0;
        setSneak(true);
        P.position.x = wallHug.anchorX;
        P.position.z = wallHug.anchorZ;
        vx = vz = 0;
        sound(210, 0.08);
      } else {
        setSneak(!sneak);
      }
    },
    () => {
      diveHeld = false;
    }
  );
  tap('kill', assassinate);
  tap('tool', useTool, releaseTool);
  tap('art', pressCombatArt, releaseCombatArt);
  tap('artSwap', swapCombatArt);
  tap('ninSwap', swapNinjutsu);
  tap('swap', swap);
  tap('up', upgrade);
  tap('talk', talk);
  tap('item', () => consume(sv.quick));
  tap('relic', () => { if (act && act.i !== undefined && !me.dead) relics(); });
  tap('light', () => strike(0));
  tap('heavy', () => strike(3));
  tap('block', guardDown, guardUp);

  $('pstat').onclick = (e) => {
    const el = (e.target as HTMLElement).closest('[data-cure]') as HTMLElement | null;
    if (!el) return;
    const cureId = el.dataset.cure;
    if (cureId) consume(cureId);
  };

  $('bagb').onclick = () => bag('use');
  $('sk').onclick = () => openTree(Boolean($('tree').hidden));
  $('qlogb').onclick = () => narUI.openQuestLog(Boolean($('qlog').hidden));
  $('loreb').onclick = () => narUI.openLoreLog(Boolean($('lore').hidden));
  $('artb').onclick = () => openTree(Boolean($('tree').hidden) || getTreeTab() !== 'التقنيات', 'التقنيات');
  $('prosthBtn').onclick = () => openProsth(Boolean($('prosth').hidden));
  $('dojob').onclick = () => (arenaSession ? exitArena(true) : dojoUI.openDojo(Boolean($('dojo').hidden)));
  $('dojoClose').onclick = () => dojoUI.openDojo(false);
  $('dojoRetry').onclick = () => retryArena();
  $('dojoExit').onclick = () => exitArena(false);
  $('dojoPatBtns').onclick = (e) => {
    const bt = (e.target as HTMLElement).closest('button[data-pat]') as HTMLButtonElement | null;
    if (!bt || !arenaSession) return;
    arenaSession.pattern = bt.dataset.pat as DojoPattern;
    if (arenaSession.foe) {
      arenaSession.foe.u.a = null;
      arenaSession.foe.u.queue = [];
      arenaSession.foe.u.cd = 0.25;
    }
    syncDojoBar();
    say(`نمط التدريب: ${bt.textContent}`, 0.85);
  };
  $('trk').onclick = () => {
    const actList = activeQuestIds();
    if (actList.length < 2) return;
    const idx = actList.indexOf(trackId || actList[0]);
    trackId = actList[(idx + 1) % actList.length];
  };

  const applyUiStyle = () => {
    const r = document.documentElement.style;
    const btnScale = Math.max(0.65, Math.min(1.5, settings.btnSize / 58));
    r.setProperty('--btn-scale', btnScale.toFixed(3));
    r.setProperty('--o', String(settings.btnOpacity / 100));
    const szEl = $('sz') as HTMLInputElement | null;
    const opEl = $('op') as HTMLInputElement | null;
    if (szEl) szEl.value = String(settings.btnSize);
    if (opEl) opEl.value = String(settings.btnOpacity);
    const hEl = $('hint');
    if (hEl) hEl.hidden = !settings.showHints;
    soundVol = settings.volume / 100;
  };
  applyUiStyle();
  const szIn = $('sz') as HTMLInputElement | null;
  const opIn = $('op') as HTMLInputElement | null;
  if (szIn && opIn) {
    szIn.oninput = opIn.oninput = () => {
      settings = { ...settings, btnSize: Number(szIn.value), btnOpacity: Number(opIn.value) };
      applyUiStyle();
    };
  }
  const optBtn = $('opt') as HTMLButtonElement | null;
  if (optBtn) optBtn.onclick = () => ($('panel').hidden = !$('panel').hidden);
  const pauseBtn = $('pauseBtn') as HTMLButtonElement | null;
  if (pauseBtn) {
    pauseBtn.onclick = () => {
      if (titleMode) return;
      if (options.onPauseRequest) options.onPauseRequest();
      else setPaused(!paused);
    };
  }
  const fsBtn = $('fsBtn') as HTMLButtonElement | null;
  if (fsBtn) {
    fsBtn.onclick = async () => {
      const res = await toggleFullscreen();
      options.onFullscreenChanged?.(res.active, res.blocked);
      if (res.blocked) say('قد يمنع المتصفح ملء الشاشة تلقائيًا هنا', 2.4);
    };
  }
  const sideToggle = $('sideToggle') as HTMLButtonElement | null;
  if (sideToggle) {
    sideToggle.onclick = () => {
      const dock = $('sideBtns');
      const open = dock.classList.toggle('open');
      sideToggle.classList.toggle('on', open);
    };
  }
  const wipeBtn = $('wipe') as HTMLButtonElement | null;
  if (wipeBtn) {
    wipeBtn.onclick = () => {
      if (!wiping) {
        wiping = true;
        wipeBtn.textContent = 'اضغط ثانية للتأكيد';
        return;
      }
      deleteSlotSave(activeSlot);
      options.onReturnTitle?.();
    };
  }

  const scale = Math.min(devicePixelRatio, 1.4);
  const size = () => {
    const modeScale = aokibaTestMode ? Math.min(devicePixelRatio, 1.0) : scale;
    R.setPixelRatio(modeScale * [1, 0.72, 0.5][q]);
    R.setSize(innerWidth, innerHeight);
    C.aspect = innerWidth / innerHeight;
    C.fov = C.aspect < 1 ? 72 : 58;
    C.updateProjectionMatrix();
  };
  const setQ = (n: number) => {
    q = n;
    moon.castShadow = !w.isSoftwareGl && q < 2;
    const sSize = aokibaTestMode ? 512 : q === 0 ? 1024 : 512;
    if (moon.shadow.mapSize.x !== sSize) {
      moon.shadow.mapSize.set(sSize, sSize);
      if (moon.shadow.map) {
        moon.shadow.map.dispose();
        (moon.shadow as unknown as { map: T.WebGLRenderTarget | null }).map = null;
      }
    }
    size();
    const qEl = $('q');
    if (qEl) qEl.textContent = 'الجودة: ' + ['عالية', 'متوسطة', 'منخفضة'][q];
  };
  let manual = settings.quality > 0;
  setQ(settings.quality);
  const qBtn = $('q') as HTMLButtonElement | null;
  if (qBtn) {
    qBtn.onclick = () => {
      manual = true;
      setQ((q + 1) % 3);
    };
  }
  size();

  const hasAnyModalOpen = () =>
    ['tree', 'prosth', 'loot', 'map', 'dlg', 'qlog', 'lore', 'dojo'].some((id) => !$(id).hidden);

  const closeTopModal = (): boolean => {
    const order = ['dojo', 'prosth', 'tree', 'qlog', 'lore', 'map', 'dlg', 'loot'];
    for (const id of order) {
      if (!$(id).hidden) {
        $(id).hidden = true;
        setPaused(externalPause);
        return true;
      }
    }
    if (!$('panel').hidden) {
      $('panel').hidden = true;
      return true;
    }
    return false;
  };

  // Event listeners with clean teardown
  const onWheel = (e: WheelEvent) => {
    if (paused || externalPause || titleMode || hasAnyModalOpen() || !$('panel').hidden) return;
    dist = clamp(dist + e.deltaY * 0.005, 3, 10);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (titleMode) return;
    if (!e.repeat && e.code === 'Escape') {
      if (me.dead) return;
      if (hasAnyModalOpen() || !$('panel').hidden) {
        closeTopModal();
        return;
      }
      options.onPauseRequest?.();
      return;
    }
    if (externalPause) return;
    if (!e.repeat && !me.dead) {
      if (e.code === 'KeyB') {
        openTree(Boolean($('tree').hidden) || getTreeTab() !== 'التقنيات', 'التقنيات');
        return;
      }
      if (e.code === 'KeyU') {
        openProsth(Boolean($('prosth').hidden), cur + 1);
        return;
      }
      if (e.code === 'KeyP') {
        openTree(Boolean($('tree').hidden));
        return;
      }
      if (e.code === 'KeyM') {
        mapCtrl.openMap(Boolean($('map').hidden));
        return;
      }
      if (e.code === 'KeyI') {
        paused && !$('loot').hidden ? (($('loot').hidden = true), setPaused(false)) : bag('use');
        return;
      }
      if (e.code === 'KeyO') {
        narUI.openQuestLog(Boolean($('qlog').hidden));
        return;
      }
      if (e.code === 'KeyY') {
        narUI.openLoreLog(Boolean($('lore').hidden));
        return;
      }
      if (e.code === 'F2') {
        e.preventDefault();
        arenaSession ? exitArena(true) : dojoUI.openDojo(Boolean($('dojo').hidden));
        return;
      }
    }
    if (paused) return;
    keys[e.code] = 1;
    if (e.repeat) return;
    if (e.code === 'Space') {
      e.preventDefault();
      jumpQ = 0.16;
      jumpHeld = true;
    }
    if (e.code === 'KeyE') dodgeQ = 0.2;
    if (e.code === 'KeyQ') toggleLock();
    if (e.code === 'Tab') {
      e.preventDefault();
      if (target) {
        const nxt = near(target, 1);
        if (nxt) lock(nxt);
      } else {
        toggleLock();
      }
    }
    if (e.code === 'KeyR') drink();
    if (e.code === 'KeyG') grapple();
    if (e.code === 'KeyF') {
      if (act) useAct();
      else talk();
    }
    if (e.code === 'KeyC') {
      diveHeld = true;
      if (ledge) {
        ledge = null;
        ledgeCd = 0.4;
        vy = -1.8;
        base = floorAt(P.position.x, P.position.z, P.position.y);
        h = Math.max(0.01, P.position.y - base);
      } else if (climb) {
        climb = null;
        climbCd = 0.4;
        vy = -1.4;
        base = floorAt(P.position.x, P.position.z, P.position.y);
        h = Math.max(0.01, P.position.y - base);
      } else if (swim) {
        if (!hasMibu()) say('تحتاج تقنية تنفس ميبو للغوص العميق (من حارس غابة الشرق)', 2.0);
      } else if (wallHug) {
        detachWallHug(0.28);
        setSneak(false);
      } else if (nearHugWall && !h && !me.dead && !me.a && roll < 0) {
        wallHug = { ...nearHugWall };
        wallHugPull = 0;
        wallHugPeek = 0;
        setSneak(true);
        P.position.x = wallHug.anchorX;
        P.position.z = wallHug.anchorZ;
        vx = vz = 0;
        sound(210, 0.08);
      } else {
        setSneak(!sneak);
      }
    }
    if (e.code === 'KeyT') useTool();
    if (e.code === 'KeyH' && !e.repeat) pressCombatArt();
    if (e.code === 'KeyN') swapCombatArt();
    if (e.code === 'Digit6') swapNinjutsu();
    if (e.code === 'KeyX') swap();
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code) && !tool) {
      cur = Number(e.code.slice(5)) - 1;
      hud();
      sound(600, 0.06);
      const fm = getActiveToolForm(sv, cur);
      say(`${fm.name} (م${sv.lv[cur]} · ${toolFormCost(sv, fm)} أرواح)`, 0.8);
    }
    if (e.code === 'KeyZ') consume(sv.quick);
    if (e.code === 'KeyJ') strike(0);
    if (e.code === 'KeyK') strike(3);
    if (e.code === 'KeyL') guardDown();
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.code] = 0;
    if (e.code === 'Space') jumpHeld = false;
    if (e.code === 'KeyC') diveHeld = false;
    if (e.code === 'KeyT') releaseTool();
    if (e.code === 'KeyH') releaseCombatArt();
    if (e.code === 'KeyL') guardUp();
  };
  const onBlur = () => {
    clearTouchInput();
  };
  const onVisibilityChange = () => {
    if (document.hidden) {
      clearTouchInput();
      if (ac && ac.state === 'running') {
        ac.suspend().catch(() => {});
      }
      if (!titleMode) {
        persist();
        if (!me.dead && !externalPause && !paused) {
          if (options.onPauseRequest) options.onPauseRequest();
          else setPaused(true);
        }
      }
    }
  };
  const onPointerDownGlobal = () => {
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

  window.addEventListener('resize', size);
  window.addEventListener('wheel', onWheel);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pointerdown', onPointerDownGlobal, true);

  if (sv.door) openDoor();
  if (sv.keys.includes('opened_sc_aokiba_takehara')) openScAokibaTakehara();
  if (sv.keys.includes('opened_gate_tetsumori_kasumi')) openGateTetsumoriKasumi();
  if (sv.keys.includes('opened_sc_tetsumori_kagaribi')) openScTetsumoriKagaribi();
  if (sv.keys.includes('opened_sc_namikage_kagaribi')) openScNamikageKagaribi();
  if (sv.keys.includes('opened_sc_kagaribi_kokuen')) openScKagaribiKokuen();
  if (sv.keys.includes('seal_kokuen_east')) activateSealEast();
  if (sv.keys.includes('seal_kokuen_west')) activateSealWest();
  if (sv.keys.includes('opened_kokuen_royal_door')) openKokuenRoyalDoor();
  if (sv.keys.includes('opened_sc_yukitsume_tsukishiro')) activateYukitsumePass();
  if (sv.boss || sv.arr) {
    if (!sv.keys.includes('opened_tsukishiro_seal_gate')) sv.keys = [...sv.keys, 'opened_tsukishiro_seal_gate'];
  }
  if (sv.keys.includes('opened_tsukishiro_seal_gate')) openTsukishiroSealGate();
  respawn();
  me.hp = me.max;
  gourds = me.gmax;
  apply();
  hud();

  // Main loop
  const LBL: Record<string, string> = {
    sus: ALERT_STATE_LABELS.suspicious,
    search: ALERT_STATE_LABELS.searching,
    chase: ALERT_STATE_LABELS.combat,
  };
  let place = '';
  let pt = 0;
  let last = performance.now();
  let ph = 0;
  let fr = 0;
  let acc = 0;
  const tmp = new T.Vector3();
  let rafId = 0;
  let destroyed = false;

  function explore(dt: number, m: number, dir: number) {
    const p = P.position;
    if (move) {
      const v = move;
      v.t += dt / v.d;
      const t = Math.min(1, v.t);
      p.lerpVectors(v.a, v.b, ease(t));
      p.y += Math.sin(t * Math.PI) * v.arc;
      h = vy = 0;
      fallPeakY = p.y;
      me.stun = 0.05;
      if (rope.visible) {
        const a = rope.geometry.attributes.position as T.BufferAttribute;
        a.setXYZ(0, p.x, p.y + 1.4, p.z);
        a.needsUpdate = true;
      }
      if (t >= 1) {
        base = v.b.y;
        fallPeakY = base;
        move = null;
        rope.visible = false;
        land = 0.18;
        heavyLand = false;
      }
    } else if (!ledge && !climb && !swim) {
      const gy = floorAt(p.x, p.z, base + h);
      if (h > 0 || base - gy > 0.35) h = Math.max(0.001, base + h - gy);
      base = gy;
      if (h) {
        fallPeakY = Math.max(fallPeakY, p.y);
        vy -= (me.lightning ? 11 : 18) * dt;
        // Wall slide friction while airborne against vertical wall
        if (nearWall && vy < -3.2 && m > 0.15 && -Math.sin(dir) * nearWall.nx - Math.cos(dir) * nearWall.nz > 0.1) {
          vy = Math.max(vy, -3.2);
        }
        h += vy * dt;
        const wzLand = waterAtAt(p.x, p.z);
        if (wzLand && base + h < wzLand.y - 0.95) {
          // Splash into water with zero fall damage
          h = 0;
          swim = true;
          dive = false;
          vy = clamp(vy * 0.4, -4, 0);
          p.y = Math.max(gy + 0.1, wzLand.y - 1.15);
          base = p.y;
          fallPeakY = p.y;
          burst(V(p.x, wzLand.y + 0.1, p.z), 310, 0.05, 0x6ce8ff);
        } else if (h <= 0) {
          h = 0;
          vy = 0;
          const dropH = fallPeakY - base;
          fallPeakY = base;
          me.sweepReady = null;
          resetSweepTracker(me);
          me.shadowFallReady = null;
          jumpStompDone = false;
          me.airStep = 0;
          if (me.a?.plungeSlam || tool?.airSlam) {
            const isShadow = !!me.a?.shadowFall;
            const isAxe = !!tool?.airSlam;
            const slamRad = isAxe ? 3.2 : isShadow ? 3.0 : me.a?.aoe ? Math.max(2.6, me.a.aoe) : 2.6;
            const slamCol = isAxe ? 0xff9848 : isShadow ? 0x9cb4ff : me.a?.artId ? COMBAT_ART_MAP[me.a.artId]?.color || 0x9ef078 : 0xffd27a;
            const slamMul = getAirDamageMul(true, isAxe ? 'tool' : me.a?.artId ? 'art' : 'katana');
            const baseSlamDm = isAxe ? 24 : me.a?.plungeDm ?? 18;
            const baseSlamPo = isAxe ? 44 : me.a?.plungePo ?? 30;
            spawnSlashWave(p.clone(), slamRad, slamCol, 0.35);
            burst(p.clone().setY(p.y + 0.3), 180, 0.14, slamCol);
            shake = Math.max(shake, isAxe || (me.a?.plungePo || 0) >= 44 ? 0.32 : 0.22);
            foes.forEach((f) => {
              if (f.u.dead || (f.u.ally && f.u.ally > 0)) return;
              if (me.a?.hitSet && me.a.hitSet.has(f)) return;
              if (Math.hypot(f.position.x - p.x, f.position.z - p.z) <= slamRad && Math.abs(f.position.y - p.y) < 2.4) {
                dmg(f, baseSlamDm * power() * slamMul, baseSlamPo * slamMul, true);
                f.u.flinch = Math.max(f.u.flinch, 0.35);
                if (me.a?.hitSet) me.a.hitSet.add(f);
              }
            });
            if (me.a) me.a.plungeSlam = false;
            if (tool) tool.airSlam = false;
          }
          if (me.lightning) {
            me.lightning = null;
            me.hp -= 20;
            me.stun = 0.65;
            burst(P.position.clone().setY(P.position.y + 1), 240, 0.1, 0x6af0ff);
            say('⚡ تأخرت! صُعقت عند الهبوط', 1.4);
            if (me.hp <= 0) die();
          } else if (dropH > 5.2) {
            heavyLand = true;
            land = 0.55;
            burst(p.clone(), 160, 0.08, 0xc2b298);
            if (dropH > 7.5 && !me.inv) {
              let fDmg = Math.round((dropH - 7.0) * 6.5);
              if (roll >= 0 || me.block || dodgeQ > 0) fDmg = Math.round(fDmg * 0.45);
              me.hp -= fDmg;
              say(`سقوط عنيف من ارتفاع عالٍ! -${fDmg}`, 1.2);
              if (me.hp <= 0) die();
            }
          } else {
            heavyLand = false;
            land = 0.18;
          }
        }
      } else {
        fallPeakY = base;
        const wzWalk = waterAtAt(p.x, p.z);
        if (wzWalk && base < wzWalk.y - 1.0) {
          swim = true;
          dive = false;
          p.y = wzWalk.y - 1.08;
          burst(V(p.x, wzWalk.y + 0.05, p.z), 280, 0.03, 0x6ce8ff);
        }
      }
      if (!swim) p.y = base + h;
      if (h && m && !swim && !aokibaTestMode) {
        const x = p.x + Math.sin(dir) * 0.7;
        const z = p.z + Math.cos(dir) * 0.7;
        const b = w.plats.find((pl) => x > pl[0] && x < pl[1] && z > pl[2] && z < pl[3] && pl[4] - p.y > 0.35 && pl[4] - p.y < 1.7);
        if (b) {
          P.rotation.y = dir;
          travel(x, b[4], z, 0.45, 0.25);
        }
      }
    }

    // Water surface ripple & underwater hazards simulation
    if (!arenaSession && !aokibaTestMode) {
      const tNow = performance.now() * 0.001;
      for (let idx = 0; idx < waterMeshes.length; idx++) {
        const wm = waterMeshes[idx];
        wm.mesh.position.y = wm.wz.y - 0.04 + Math.sin(tNow * 2.1 + idx * 1.4) * 0.025;
      }
      uwHazardCd = Math.max(0, uwHazardCd - dt);
      for (let idx = 0; idx < hazardMeshes.length; idx++) {
        const { def, core } = hazardMeshes[idx];
        const dSqHz = (p.x - def.x) ** 2 + (p.z - def.z) ** 2;
        if (dSqHz > 1600) continue;
        if (def.kind === 'geyser') {
          const cyc = (tNow + def.phase) % 3.6;
          const active = cyc > 2.8;
          const warn = cyc > 2.0 && !active;
          core.scale.set(active ? 1.5 : warn ? 1.18 : 1, active ? 3.2 + Math.sin(tNow * 25) * 0.6 : warn ? 1.4 : 1, active ? 1.5 : warn ? 1.18 : 1);
          if (active && dSqHz < 576 && Math.random() < dt * 6) {
            emitParticles(V(def.x, def.y + 1.2, def.z), 0xff8040, 3.8);
          }
          if (active && !me.dead && uwHazardCd <= 0 && dSqHz < def.r * def.r && p.y < def.y + 3.2) {
            me.hp -= 14;
            if (!hasMibu()) oxy = Math.max(0, oxy - 15);
            vy = Math.max(vy, 5.2);
            uwHazardCd = 1.1;
            burst(p.clone().setY(p.y + 0.8), 140, 0.1, 0xff6a28);
            inflictPlayerStatus('burn', 52, { bypassWet: true });
            say('تيار بركاني ساخن تحت الماء! -14', 1.1);
            if (me.hp <= 0) die();
          }
        } else {
          core.rotation.y += dt * 1.5;
          if (!me.dead && uwHazardCd <= 0 && dSqHz < (def.r * 0.78) ** 2 && Math.abs(p.y - def.y) < 1.35) {
            me.hp -= 10;
            if (!hasMibu()) oxy = Math.max(0, oxy - 10);
            uwHazardCd = 1.0;
            burst(p.clone().setY(p.y + 0.7), 160, 0.08, 0xc864ff);
            inflictPlayerStatus('poison', 62);
            say('أشواك بحرية سامة! -10', 1.0);
            if (me.hp <= 0) die();
          }
        }
      }
    }

    if (heal > 0) {
      const before = heal;
      heal -= dt;
      if (me.stun > 0 && !move) heal = 0;
      else if (before > 0.4 && heal <= 0.4) {
        const poisonHealMul = me.statuses.poison.active > 0 ? 0.65 : 1;
        const baseHeal = (has('heal1') ? 80 : 50) + (hasRelic('mnk') ? 15 : 0);
        me.hp = Math.min(me.max, me.hp + Math.round(baseHeal * poisonHealMul));
        if (poisonHealMul < 1) say('التسمم قلّل مفعول القرعة!', 0.9);
        sound(880, 0.3);
      }
    }
    if (!aokibaTestMode) {
      for (const o of ITEMS) {
        if (!o.m.visible) continue;
        o.m.rotation.y += dt * 2;
        if ((p.x - o.x) ** 2 + (p.z - o.z) ** 2 < 1.69 && Math.abs(p.y - o.y) < 1.2) {
          sv.got.push(o.i);
          apply();
          hud();
          persist();
          sound(o.k === 'r' ? 1480 : 1300, 0.6);
          if (o.k === 'r') {
            const meta = RARE_WORLD_RELICS[o.i];
            say(meta ? `أثر مخفي نادر: ${meta.name} (${meta.desc})` : 'أثر مخفي نادر!', 3.2);
          } else {
            say(o.k === 'b' ? 'سرّ: خرزة صلاة (4 تصنع العقد)' : 'سرّ: بذرة قرعة، استعملها عند معبد', 2.5);
          }
          triggerRegionCheck();
        }
      }
      for (const ch of CHEST_PICKUPS) {
        if (ch.orb.visible) ch.orb.rotation.y += dt * 2.5;
      }
      for (const ep of EMBLEM_PICKUPS) {
        if (!ep.g.visible) continue;
        ep.core.rotation.y += dt * 2.8;
        ep.halo.rotation.z += dt * 1.9;
        ep.g.position.y = ep.def.y + 0.85 + Math.sin(ep.core.rotation.y + ep.def.x) * 0.14;
        if (
          !arenaSession &&
          !collectedEmblemNodes.has(ep.def.id) &&
          (p.x - ep.def.x) ** 2 + (p.z - ep.def.z) ** 2 < 2.7225 &&
          Math.abs(p.y - ep.def.y) < 1.8
        ) {
          collectedEmblemNodes.add(ep.def.id);
          ep.g.visible = false;
          gainEmblems(ep.def.qty);
          sound(980, 0.25);
          say(`+${ep.def.qty} رموز أرواح · ${ep.def.label}`, 1.8);
        }
      }
      for (const sp of STORY_PICKUPS) {
        if (!sp.g.visible) continue;
        sp.g.rotation.y += dt * 1.4;
        const it = sp.item;
        if ((p.x - it.x) ** 2 + (p.z - it.z) ** 2 < 2.56 && Math.abs(p.y - it.y) < 1.9) {
          sv.storyItems = [...sv.storyItems, it.id];
          unlockLore(sv, it.loreId);
          addWorldEvent(sv, `item_${it.id}`, `أثر قصة: ${it.title}`, it.summary);
          if (it.id === 'miko_letter') {
            sv.found = true;
            if ((sv.q.ruins || 0) === 1 && (sv.qStage.ruins || 1) < 2) sv.qStage = { ...sv.qStage, ruins: 2 };
          }
          if (it.id === 'moon_tablet' && (sv.q.moon_bell || 0) === 1 && (sv.qStage.moon_bell || 1) < 2) {
            sv.qStage = { ...sv.qStage, moon_bell: 2 };
          }
          if (it.id === 'goro_carving' && (sv.q.giant_hunt || 0) === 1 && (sv.qStage.giant_hunt || 1) < 2) {
            sv.qStage = { ...sv.qStage, giant_hunt: 2 };
          }
          if (it.id === 'guard_ledger' && (sv.q.spy_network || 0) === 1) {
            sv.qStage = { ...sv.qStage, spy_network: sv.claimed.includes('cap') ? 3 : 2 };
          }
          if (it.id === 'bamboo_pact' && (sv.q.blade || 0) === 1 && (sv.qStage.blade || 1) < 2) {
            sv.qStage = { ...sv.qStage, blade: 2 };
          }
          if (['kage_altar_tablet', 'sunken_edict', 'tsune_blueprint'].includes(it.id)) {
            unlockLore(sv, 'lore_true_ending_hint');
            if ((sv.q.dragon_truth || 0) === 0) {
              sv.q = { ...sv.q, dragon_truth: 1 };
              sv.qStage = { ...sv.qStage, dragon_truth: 1 };
              addWorldEvent(sv, 'q_start_dragon_truth', 'بدء التحقيق السري: قطع ميثاق التنين', 'كشف أحد ألواح الميثاق عن نهاية سرية لتحرير مملكة كاغيتسورو.');
            }
            const tabsCount = ['kage_altar_tablet', 'sunken_edict', 'tsune_blueprint'].filter((id) => sv.storyItems.includes(id)).length;
            if (tabsCount >= 3 && (sv.qStage.dragon_truth || 1) < 2) {
              sv.qStage = { ...sv.qStage, dragon_truth: 2 };
            }
            if (it.id === 'kage_altar_tablet') triggerCutscene('cut_royal_covenant');
            if (checkSecretEndingProgress(sv).unlocked) triggerCutscene('cut_true_dawn_ready');
          }
          const scrollArtRes = claimScrollCombatArtReward(sv, it.id);
          if (scrollArtRes.unlocked && scrollArtRes.spec) {
            addWorldEvent(
              sv,
              `unlock_art_${scrollArtRes.spec.artId}`,
              `تقنية قتال جديدة: ${scrollArtRes.spec.name}`,
              `تعلّمت «${scrollArtRes.spec.name}» من ${it.title}.`
            );
            hud();
          }
          apply();
          persist();
          sound(1150, 0.5);
          say(
            scrollArtRes.unlocked && scrollArtRes.spec
              ? `أثر قصة وتقنية جديدة: ${scrollArtRes.spec.name}!`
              : `أثر قصة جديد: ${it.title} (أُضيف لسجل التاريخ)`,
            3
          );
          triggerRegionCheck();
        }
      }
    }

    const activeAokibaRegion = getAokibaRegion();
    const grapList: { x: number; y: number; z: number; m: T.Mesh }[] = activeAokibaRegion
      ? activeAokibaRegion.grapPoints
      : GRAP;
    let gpHit: { x: number; y: number; z: number; m: T.Mesh } | null = null;
    let best = 1.1;
    for (const g of grapList) {
      g.m.rotation.y += dt;
      const dSq = (g.x - p.x) ** 2 + (g.z - p.z) ** 2;
      if (dSq > 6.25 && dSq < 324 && g.y - p.y < 7) {
        let a = Math.atan2(p.x - g.x, p.z - g.z) - yaw;
        a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
        if (a < best) {
          best = a;
          gpHit = g;
        }
      }
      if (g.m.scale.x !== 1) g.m.scale.setScalar(1);
    }
    gp = gpHit;
    if (gpHit) gpHit.m.scale.setScalar(1.5);
    setHidden($('grap'), !gp || !!move);

    if (aokibaTestMode) {
      act = null;
      setHidden($('act'), true);
      return;
    }

    for (const qm of QUEST_SPOT_MARKERS) {
      if (qm.orb.visible) {
        qm.orb.rotation.y += dt * 2.1;
        qm.ring.rotation.z -= dt * 1.6;
        if (
          !arenaSession &&
          !sv.visitedSpots.includes(qm.def.id) &&
          (p.x - qm.def.x) ** 2 + (p.z - qm.def.z) ** 2 < 5.29 &&
          Math.abs(p.y - qm.def.y) < 2.0
        ) {
          sv.visitedSpots = [...sv.visitedSpots, qm.def.id];
          sv.xp += qm.def.xp;
          sv.coin += qm.def.coin;
          gainEmblems(qm.def.emblems);
          if (qm.def.itemId) gain(qm.def.itemId, qm.def.itemQty || 1);
          addWorldEvent(sv, `spot_${qm.def.id}`, `موقع مهمّة سري: ${qm.def.name}`, `${qm.def.discoveryText} (مرتبط بـ ${qm.def.npcName})`);
          apply();
          persist();
          sound(1260, 0.55);
          say(`موقع سري (${qm.def.npcName}): ${qm.def.name} · +${qm.def.xp} خبرة و+${qm.def.emblems} رموز`, 3.4);
          triggerRegionCheck();
        }
      }
    }

    const i = SHR.findIndex((s) => (p.x - s.x) ** 2 + (p.z - s.z) ** 2 < 6.25 && Math.abs(p.y - s.y) < 1);
    const chestHit = CHEST_PICKUPS.find(
      (c) => !sv.chests.includes(c.def.id) && (p.x - c.def.x) ** 2 + (p.z - c.def.z) ** 2 < 6.25 && Math.abs(p.y - c.def.y) < 2.2
    );
    const nearMountainGate =
      !sv.keys.includes('opened_gate_tetsumori_kasumi') && Math.hypot(p.x - 112, p.z - 15) < 3.4 && Math.abs(p.y - 3.2) < 1.6;
    const nearIcePass =
      !sv.keys.includes('opened_sc_yukitsume_tsukishiro') && Math.hypot(p.x - 118, p.z + 195) < 3.8 && Math.abs(p.y - 7.0) < 1.8;
    const nearKokuenGate =
      !sv.keys.includes('opened_sc_kagaribi_kokuen') && Math.hypot(p.x + 48, p.z + 95) < 3.6;
    const nearKokuenRoyalDoor =
      !sv.keys.includes('opened_kokuen_royal_door') && Math.hypot(p.x + 42, p.z + 195) < 4.2 && Math.abs(p.y + 3.0) < 2.0;
    const nearTsukishiroSealGate =
      !sv.keys.includes('opened_tsukishiro_seal_gate') &&
      Math.abs(p.x) < 20.5 &&
      Math.abs(p.z + 250.4) < 3.6 &&
      Math.abs(p.y - 3.6) < 2.2;
    const nearScAokibaTakehara =
      !sv.keys.includes('opened_sc_aokiba_takehara') && Math.hypot(p.x + 45, p.z - 118) < 3.2;
    const nearScTetsumoriKagaribi =
      !sv.keys.includes('opened_sc_tetsumori_kagaribi') && Math.hypot(p.x - 36, p.z - 8) < 3.6 && Math.abs(p.y + 2.2) < 1.8;
    const nearScNamikageKagaribi =
      !sv.keys.includes('opened_sc_namikage_kagaribi') && Math.hypot(p.x + 125, p.z + 18) < 3.6;
    const nearSealEast =
      !sv.keys.includes('seal_kokuen_east') && Math.hypot(p.x - 18, p.z + 138) < 3.2 && Math.abs(p.y + 3.0) < 1.8;
    const nearSealWest =
      !sv.keys.includes('seal_kokuen_west') && Math.hypot(p.x + 86, p.z + 148) < 3.2 && Math.abs(p.y + 6.0) < 1.8;

    act =
      i >= 0
        ? { i }
        : chestHit
          ? { chestId: chestHit.def.id }
          : nearMountainGate
            ? { lockGate: 'mountain_pass' }
            : nearIcePass
              ? { lockGate: 'cliff' }
              : nearKokuenGate
                ? { lockGate: 'crypt' }
                : nearKokuenRoyalDoor
                  ? { lockGate: 'kokuen_royal' }
                  : nearTsukishiroSealGate
                    ? { lockGate: 'tsukishiro_seal' }
                    : nearSealEast
                      ? { shortcut: 'seal_east' }
                      : nearSealWest
                        ? { shortcut: 'seal_west' }
                        : nearScAokibaTakehara
                          ? { shortcut: 'sc_aokiba_takehara' }
                          : nearScTetsumoriKagaribi
                            ? { shortcut: 'sc_tetsumori_kagaribi' }
                            : nearScNamikageKagaribi
                              ? { shortcut: 'sc_namikage_kagaribi' }
                              : !sv.door && p.x > 112.4 && Math.hypot(p.x - 112, p.z - 38) < 3.2 && p.y < 1.5
                                ? { door: 1 }
                                : null;
    const actEl = $('act');
    setHidden(actEl, !act);
    if (act) {
      const sealCount = countRegionalSeals(sv.keys || []);
      const actLabel = act.chestId
        ? 'افتح الصندوق'
        : act.lockGate === 'mountain_pass'
          ? sv.keys.includes('key_mountain_pass')
            ? 'افتح الممر الجبلي'
            : 'يتطلب مفتاح الممر الجبلي'
          : act.lockGate === 'cliff'
            ? sv.keys.includes('key_cliff_gem')
              ? 'فعّل الممر الجليدي'
              : 'يتطلب جوهرة الممر الجليدي'
            : act.lockGate === 'crypt'
              ? sv.keys.includes('key_north_crypt')
                ? 'افتح سراديب كوكوين'
                : 'يتطلب مفتاح السراديب'
              : act.lockGate === 'kokuen_royal'
                ? sv.keys.includes('seal_kokuen_east') && sv.keys.includes('seal_kokuen_west')
                  ? 'افتح الباب الملكي الثقيل'
                  : 'باب مختوم بآليتين'
                : act.lockGate === 'tsukishiro_seal'
                  ? sealCount >= MAIN_BOSS_REQUIRED_SEALS
                    ? 'كسر ختم القصر الإمبراطوري'
                    : `مختوم: اجمع أختام زعماء (${sealCount}/${MAIN_BOSS_REQUIRED_SEALS})`
                  : act.shortcut === 'seal_east'
                    ? 'فعّل الختم الشرقي'
                    : act.shortcut === 'seal_west'
                      ? 'فعّل الختم الغربي'
                      : act.shortcut === 'sc_aokiba_takehara'
                        ? 'افتح ممر الجذور السري'
                        : act.shortcut === 'sc_tetsumori_kagaribi'
                          ? 'افتح نفق القناة الحديدية'
                          : act.shortcut === 'sc_namikage_kagaribi'
                            ? 'افتح نفق الكهف الساحلي'
                            : act.door
                              ? 'افتح بوابة الحصن الداخلية'
                              : IDOL_DEFS[act.i!]?.name || 'تمثال النحّات';
      setText(actEl, actLabel);
    }
    if (!sv.door && !act && p.x < 111.5 && Math.hypot(p.x - 112, p.z - 38) < 2.8 && p.y < 1.5) say('تُفتح من الجهة الأخرى', 0.3);
  }

  function fightTick(dt: number) {
    me.since += dt;
    me.calm += dt;
    me.stun -= dt;
    me.chain -= dt;
    me.airChain = Math.max(0, me.airChain - dt);
    me.counter -= dt;
    if (h > 0.12 && me.block && !has('mid_air_deflect')) guardUp();
    if (me.shadowFallReady) {
      me.shadowFallReady.t -= dt;
      if (me.shadowFallReady.t <= 0 || h <= 0.05) me.shadowFallReady = null;
    }
    if (me.ninjutsuReady) {
      me.ninjutsuReady.t -= dt;
      const rf = me.ninjutsuReady.f;
      if (
        me.ninjutsuReady.t <= 0 ||
        !rf ||
        !rf.visible ||
        rf.position.distanceTo(P.position) > 6.5 ||
        (me.ninjutsuReady.nid === 'puppeteer' && !isPuppeteerEligible(rf))
      ) {
        me.ninjutsuReady = null;
      }
    }
    if (me.bestowalBlade > 0) {
      me.bestowalBlade = Math.max(0, me.bestowalBlade - dt);
      if (Math.random() < dt * 18) {
        const bp = P.position.clone().setY(P.position.y + 1.35).addScaledVector(fwd(), 0.95);
        burst(bp, 140, 0.035, 0xd82034);
      }
    }
    guardQ = Math.max(0, guardQ - dt);
    artQ = Math.max(0, artQ - dt);
    if (strikeQ) {
      strikeQ.t -= dt;
      if (strikeQ.t <= 0) strikeQ = null;
    }
    if (!me.dead && me.stun <= 0 && !move && heal <= 0 && roll < 0 && !me.a && !me.mistStance && (!tool || tool.done)) {
      if (guardQ > 0 && !me.block) {
        guardQ = 0;
        guardDown();
      } else if (artQ > 0) {
        artQ = 0;
        useCombatArt();
      } else if (strikeQ) {
        const sq = strikeQ;
        strikeQ = null;
        strike(sq.i);
      }
    }
    if (me.deflectChainT > 0) {
      me.deflectChainT = Math.max(0, me.deflectChainT - dt);
      if (me.deflectChainT <= 0) me.deflectChain = 0;
    }
    me.blockTime = me.block ? me.blockTime + dt : 0;
    if (me.umbrella) {
      if (me.dead || me.stun > 0 || move || ledge || climb || swim || roll >= 0) {
        closeUmbrella(false);
      } else {
        me.umbrella.t += dt;
        me.umbrella.spinCd = Math.max(0, me.umbrella.spinCd - dt);
      }
    }
    if (me.raven) {
      me.raven.t += dt;
      if (Math.random() < dt * 16) {
        const rp = P.position.clone().setY(P.position.y + 0.9 + Math.random() * 0.7);
        rp.x += (Math.random() - 0.5) * 0.65;
        rp.z += (Math.random() - 0.5) * 0.65;
        burst(rp, 140, 0.03, me.raven.formId === 'raven_great' ? 0xff6830 : 0x7c5cd6);
      }
      if (me.raven.t >= me.raven.dur) {
        me.raven = null;
        hud();
      }
    }
    if (me.abductionReady) {
      me.abductionReady.t -= dt;
      if (me.abductionReady.t <= 0) {
        me.abductionReady = null;
        hud();
      }
    }
    if (me.sabimaruCombo) {
      me.sabimaruCombo.t -= dt;
      if (me.sabimaruCombo.t <= 0) {
        me.sabimaruCombo = null;
        hud();
      }
    }
    if (me.spearPull) {
      me.spearPull.t -= dt;
      if (me.spearPull.t <= 0) {
        me.spearPull = null;
        hud();
      }
    }
    if (me.toolCombo) {
      me.toolCombo.t -= dt;
      if (me.toolCombo.t <= 0) me.toolCombo = null;
    }
    if (me.flameBlade > 0) {
      me.flameBlade = Math.max(0, me.flameBlade - dt);
      if (Math.random() < dt * 16) {
        const bp = P.position.clone().setY(P.position.y + 1.3).addScaledVector(fwd(), 0.7);
        burst(bp, 140, 0.03, me.flameAzure ? 0x62e8ff : 0xff7a1a);
      }
      if (me.flameBlade <= 0) me.flameAzure = false;
    }
    if (me.actAnim) {
      me.actAnim.t += dt;
      if (me.actAnim.t >= me.actAnim.dur) me.actAnim = null;
    }
    if (me.sweepReady) {
      me.sweepReady.t -= dt;
      if (me.sweepReady.t <= 0 || h <= 0.05) me.sweepReady = null;
    }
    if (h <= 0.05 && !me.sweepReady && me.lastSweepAtk) {
      resetSweepTracker(me);
    }
    if (me.lightning) {
      me.lightning.t += dt;
      if (Math.random() < dt * 12) {
        const bp = P.position.clone().setY(P.position.y + 1.8);
        spawnLightningBolt(bp, bp.clone().add(V((Math.random() - 0.5) * 0.7, 0.5, (Math.random() - 0.5) * 0.7)), 0x76f6ff);
      }
      if (me.lightning.t >= me.lightning.dur) me.lightning = null;
    }
    if (me.mistStance) {
      me.mistStance.t += dt;
      me.po = Math.max(0, me.po - 14 * dt);
      if (me.mistStance.t >= me.mistStance.dur) {
        const lv = me.mistStance.lv;
        me.mistStance = null;
        me.a = {
          k: { ...ART_MOVES.passageFinisher, dm: 18 + lv * 4, po: 22 + lv * 4 },
          t: 0,
          prev: 0,
          artId: 'mist_guard',
          artLv: lv,
          noBounce: true,
          pierce: 0.5,
          hitSet: new Set(),
        };
      }
    }
    if (me.dead) {
      me.dead -= dt;
      if (me.dead <= 0) {
        me.dead = 0;
        me.hp = 100;
        me.po = 0;
        me.stun = 0;
        stam = 100;
        respawn();
      }
    }
    let near1: FoeMesh | null = null;
    let ndSq = 9801;
    for (let idx = 0; idx < foes.length; idx++) {
      const f = foes[idx];
      if (f.u.dead || (f.u.ally && f.u.ally > 0)) continue;
      const dSq = (f.position.x - P.position.x) ** 2 + (f.position.z - P.position.z) ** 2 + (f.position.y - P.position.y) ** 2;
      if (dSq < ndSq) {
        ndSq = dSq;
        near1 = f;
      }
    }
    const nd = near1 ? Math.sqrt(ndSq) : 99;
    if (me.calm > 1.5 && !me.a) {
      const burnPoSlow = me.statuses.burn.active > 0 ? 0.55 : 1;
      const relicPoFast = hasRelic('rare_bamboo_shrine') ? 1.15 : 1;
      me.po = Math.max(0, me.po - (nd > 8 ? 30 : me.block ? 14 : 8) * burnPoSlow * relicPoFast * dt);
    }
    if (me.a) {
      const a = me.a;
      const k = a.k;
      a.prev = a.t;
      a.t += dt;
      if (k.kill) {
        if (!a.done && a.t >= k.w) {
          a.done = true;
          if (a.victim) deathblow(a.victim, a.stealthChunk);
        }
      } else {
        if (a.isWrapStep && me.dragonFangState?.wrap?.active) {
          const st = me.dragonFangState;
          const wr = st.wrap!;
          const targetFoe = st.target;
          const lockStillMatches = !st.hadLock || target === targetFoe;
          const stepRes = stepDragonFangWrap({
            progress: wr.progress,
            dur: wr.dur,
            dt,
            startAngle: wr.startAngle,
            startRadius: wr.startRadius,
            sideSign: wr.sideSign,
            playerPos: P.position,
            foe: targetFoe ? toDragonFangTargetInfo(targetFoe) : null,
            lockStillMatches,
            isBlocked: blocked,
            arenaBounds: getDragonFangBounds(targetFoe),
          });
          if (stepRes.aborted) {
            me.dragonFangState = null;
            me.artSeq = null;
            me.a = null;
            if (stepRes.reason) say(stepRes.reason, 1.2);
          } else {
            wr.progress = stepRes.nextProgress;
            wr.active = stepRes.active;
            P.position.x = stepRes.x;
            P.position.z = stepRes.z;
            P.rotation.y = stepRes.faceRotY;
            if (Math.random() < dt * 28) {
              burst(P.position.clone().setY(P.position.y + 0.9), 720, 0.02, 0xff8a65);
            }
            if (stepRes.completed) {
              wr.active = false;
              a.t = k.w + k.a;
            }
          }
        } else {
          if (k.lunge && a.t < k.w + k.a && nd > (a.artId === 'dragon_fang' ? 1.45 : 1.2)) {
            const nx = P.position.x + Math.sin(P.rotation.y) * k.lunge * dt;
            const nz = P.position.z + Math.cos(P.rotation.y) * k.lunge * dt;
            if (!blocked(nx, nz, 0.35, P.position.y)) {
              P.position.x = nx;
              P.position.z = nz;
            }
          }
          if (a.backLunge && a.t < k.w + k.a + k.r * 0.45) {
            const nx = P.position.x - Math.sin(P.rotation.y) * a.backLunge * dt;
            const nz = P.position.z - Math.cos(P.rotation.y) * a.backLunge * dt;
            if (!blocked(nx, nz, 0.35, P.position.y)) {
              P.position.x = nx;
              P.position.z = nz;
            }
          }
          if (a.t < k.w && nd < 3.2 && nd > 1.5 && !a.backLunge && !a.isWrapStep) {
            const nx = P.position.x + Math.sin(P.rotation.y) * 2 * dt;
            const nz = P.position.z + Math.cos(P.rotation.y) * 2 * dt;
            if (!blocked(nx, nz, 0.35)) {
              P.position.x = nx;
              P.position.z = nz;
            }
          }
        }
        if ((a.artId === 'diving_swallow' || a.shadowFall || a.stepTag === 'heaven_plunge') && a.t >= k.w * 0.55 && h > 0) {
          vy = Math.min(vy, a.stepTag === 'heaven_plunge' ? -10.5 : -9.8);
        }
        if ((a.stepTag === 'heaven_air1' || a.stepTag === 'heaven_air2') && h > 0.1) {
          vy = Math.max(vy, 1.4);
        }
        if (a.artId === 'sakura_dance' && h > 0.1) {
          // Keep player gracefully airborne throughout Sakura Dance so aerial follow-ups & lightning catch flow cleanly
          vy = Math.max(vy, a.spinCount === 3 ? -1.8 : 0.8);
        }
        if (a.spawnWave && !a.spawnWave.spawned && a.t >= k.w) {
          a.spawnWave.spawned = true;
          spawnArtWave(a.spawnWave.charged, a.spawnWave.lv, 0);
          if (a.spawnWave.charged) spawnArtWave(true, a.spawnWave.lv, -1.35);
          sound(a.spawnWave.charged ? 175 : 320, 0.24);
          shake = Math.max(shake, a.spawnWave.charged ? 0.32 : 0.18);
        }
        if (a.t >= k.w && !a.fxDone && a.artId) {
          a.fxDone = true;
          const col = COMBAT_ART_MAP[a.artId]?.color || 0xffc855;
          if (a.artId === 'whirlwind' || a.artId === 'mortal_draw') {
            spawnSlashWave(P.position, a.aoe || 2.9, col, 1.1);
            sound(a.artId === 'mortal_draw' ? 200 : 620, 0.16);
          } else if (a.artId === 'crescent_reaper') {
            const isSpin = a.stepTag === 'crescent_spin';
            const isHigh = a.stepTag === 'crescent_high';
            const wavePos = isSpin ? P.position : P.position.clone().addScaledVector(fwd(), isHigh ? 1.45 : 1.25);
            wavePos.y += isSpin ? 1.0 : isHigh ? 1.25 : 0.65;
            spawnSlashWave(wavePos, a.aoe || 3.4, isSpin ? 0xffa838 : col, isSpin ? 1.25 : 1.0);
            burst(wavePos, isSpin ? 340 : 880, isSpin ? 0.1 : 0.04, col);
            if (isSpin) shake = Math.max(shake, 0.24);
            sound(isSpin ? 240 : isHigh ? 760 : 620, isSpin ? 0.22 : 0.12);
          } else if (a.artId === 'heaven_splitter') {
            const isPlunge = a.stepTag === 'heaven_plunge';
            const fp = P.position.clone().addScaledVector(fwd(), isPlunge ? 1.35 : 1.2);
            spawnSlashWave(fp, a.aoe || (isPlunge ? 3.1 : 2.8), isPlunge ? 0xb4ecff : col, isPlunge ? 0.4 : 1.05);
            burst(fp.clone().setY(fp.y + (isPlunge ? 0.5 : 1.2)), isPlunge ? 240 : 860, isPlunge ? 0.09 : 0.035, col);
            sound(isPlunge ? 220 : a.stepTag === 'heaven_air2' ? 920 : 780, isPlunge ? 0.2 : 0.1);
          } else if (a.artId === 'dragon_fang') {
            if (!a.isWrapStep) {
              const isAsc = a.stepTag === 'df_ascension';
              const fp = P.position.clone().addScaledVector(fwd(), isAsc ? 1.25 : 1.35);
              spawnSlashWave(fp, isAsc ? 3.2 : 2.1, isAsc ? 0xffc470 : col, isAsc ? 1.2 : 0.95);
              burst(fp.clone().setY(fp.y + (isAsc ? 1.45 : 1.05)), isAsc ? 320 : 920, isAsc ? 0.09 : 0.035, isAsc ? 0xffc470 : col);
              sound(isAsc ? 420 : a.stepTag === 'df_thrust2' ? 1120 : 980, isAsc ? 0.2 : 0.12);
            }
          } else if (a.artId === 'ichimonji' || a.artId === 'diving_swallow' || a.shadowFall) {
            const fp = P.position.clone().addScaledVector(fwd(), 1.3);
            spawnSlashWave(fp, a.aoe || 2.4, col, 0.3);
            burst(fp.clone().setY(fp.y + 0.4), 190, 0.08, col);
          } else if (a.artId === 'ashina_cross') {
            const fp = P.position.clone().addScaledVector(fwd(), 1.45);
            spawnSlashWave(fp, 3.0, 0xdceeff, 1.15);
            burst(fp.clone().setY(fp.y + 1.1), 1650, 0.055, 0xe8f4ff);
            sound(1420, 0.11);
          } else if (a.artId === 'one_mind') {
            const isFin = !!a.shockwave;
            const fp = P.position.clone().addScaledVector(fwd(), isFin ? 1.7 : 1.25);
            spawnSlashWave(fp, isFin ? 3.8 : 2.3, 0xffdc6e, isFin ? 1.1 : 1.2);
            burst(fp.clone().setY(fp.y + 1.1), isFin ? 320 : 1280, isFin ? 0.1 : 0.028, 0xffdc6e);
            sound(isFin ? 280 : 1180 + Math.random() * 240, isFin ? 0.22 : 0.08);
          } else if (a.artId === 'sakura_dance') {
            spawnSlashWave(P.position, 2.9 + (a.spinCount || 1) * 0.25, 0xffa6d2, 1.15);
            burst(P.position.clone().setY(P.position.y + 1.2), 920, 0.035, 0xffb6d8);
            sound(760 + (a.spinCount || 1) * 140, 0.12);
          } else if (a.artId === 'nightjar_slash' || a.artId === 'nightjar_reversal') {
            const fp = P.position.clone().addScaledVector(fwd(), 1.1);
            spawnSlashWave(fp, 2.1, col, 1.0);
            burst(fp.clone().setY(fp.y + 0.9), 760, 0.03, col);
          } else if (a.artId === 'praying_strikes' || a.artId === 'praying_exorcism') {
            const fp = P.position.clone().addScaledVector(fwd(), 1.05);
            const isEx = !!a.shockwave;
            if (isEx) spawnSlashWave(fp, 3.2, 0xffc048, 1.0);
            burst(fp.clone().setY(fp.y + 1.15), isEx ? 240 : 620, isEx ? 0.095 : 0.035, col);
            sound(isEx ? 185 : 520, isEx ? 0.2 : 0.1);
          } else if (a.artId === 'spiral_cloud') {
            const isFin = (a.stage || 0) === 2 && (a.spinCount || 0) === 3;
            spawnSlashWave(P.position, isFin ? 3.9 : 2.6 + (a.stage || 0) * 0.3, 0x7ce6ff, 1.1);
            burst(P.position.clone().setY(P.position.y + 1.15), isFin ? 360 : 960, isFin ? 0.09 : 0.025, 0x9cf4ff);
            sound(isFin ? 260 : 880 + (a.stage || 0) * 160, isFin ? 0.2 : 0.08);
          }
        }
        if (a.noHit) {
          // Non-damaging maneuver step (e.g., Dragon Fang wrap-around dash)
        } else if (a.aoe && !a.done && a.t >= k.w && a.t <= k.w + k.a + 0.04) {
          const aoeBonus = me.bestowalBlade > 0 ? 0.65 : 0;
          foes.forEach((f) => {
            if (a.done || f.u.dead || (f.u.ally && f.u.ally > 0)) return;
            const dF = Math.hypot(f.position.x - P.position.x, f.position.z - P.position.z);
            const yRange = a.fromAir || h > 0.2 ? 3.2 : 2.6;
            if (dF > a.aoe! + aoeBonus + 0.5 * f.scale.x || Math.abs(f.position.y - P.position.y) > yRange) return;
            if (a.aoeCone !== undefined) {
              const dot = ((f.position.x - P.position.x) * Math.sin(P.rotation.y) + (f.position.z - P.position.z) * Math.cos(P.rotation.y)) / (dF || 1);
              if (dF > 1.2 && dot < a.aoeCone) return;
            }
            hitFoe(f, a, f.position.clone().setY(f.position.y + 1.1 * f.scale.y));
          });
        } else if (!a.done) {
          const hitPad = a.bareHand ? 0.85 : me.bestowalBlade > 0 ? 0.72 : 0.45;
          const pBladeLen: [number, number] | undefined = a.bareHand
            ? [0.12, 1.55]
            : me.bestowalBlade > 0
              ? BESTOWAL_BLADE_LEN
              : undefined;
          foes.forEach((f) => {
            if (!a.done && !f.u.dead && !(f.u.ally && f.u.ally > 0)) {
              sweep(
                P,
                a,
                (seg) => {
                  if (!a.done && gap(seg, axis(f)) < hitPad * f.scale.x) hitFoe(f, a, seg[0].clone().lerp(seg[1], 0.6));
                },
                pBladeLen
              );
            }
          });
          if (me.flameBlade > 0) {
            const pFwd = fwd();
            igniteOboroTorchesNear(P.position.x + pFwd.x * 1.4, P.position.y, P.position.z + pFwd.z * 1.4, 2.2);
          }
        }
      }
      if (me.a === a) {
        if (me.artSeq && a.artId !== me.artSeq.id) {
          me.artSeq = null;
        }
        const matchingArtSeq = !!(me.artSeq && me.artSeq.queue.length && a.artId === me.artSeq.id);
        const end = k.w + k.a + (matchingArtSeq ? 0.02 : k.r);
        if (matchingArtSeq && me.artSeq && a.t >= k.w + k.a) {
          const nxt = me.artSeq.queue.shift()!;
          if (me.artSeq.id === 'dragon_fang' && nxt.isWrapStep) {
            const st = me.dragonFangState;
            const targetFoe = st?.target || nxt.artTarget || null;
            const lockOk = st ? !st.hadLock || target === targetFoe : true;
            const info = targetFoe ? toDragonFangTargetInfo(targetFoe) : null;
            const perm = info ? canWrapBehindTarget(info) : { allowed: false, reason: 'فُقد الهدف!' };
            const dest = info && lockOk && perm.allowed
              ? computeWrapDestination(P.position, info, blocked, getDragonFangBounds(targetFoe))
              : null;
            if (!targetFoe || !info || !lockOk || !perm.allowed || !dest || !dest.ok) {
              const reason = !lockOk
                ? 'تم إلغاء قفل الهدف — توقف الالتفاف بأمان'
                : !perm.allowed
                  ? perm.reason
                  : dest?.reason || 'لا يمكن الالتفاف خلف الهدف الآن';
              me.dragonFangState = null;
              me.artSeq = null;
              me.a = null;
              if (reason) say(reason, 1.3);
            } else {
              const startAngle = normalizeAngle(Math.atan2(P.position.x - info.x, P.position.z - info.z));
              const startRadius = Math.max(DRAGON_FANG_MIN_BODY_RADIUS, Math.hypot(P.position.x - info.x, P.position.z - info.z));
              const rawDelta = normalizeAngle(dest.destAngle - startAngle);
              st!.wrap = {
                active: true,
                progress: 0,
                dur: nxt.k.w + nxt.k.a,
                startAngle,
                startRadius,
                sideSign: rawDelta >= 0 ? 1 : -1,
              };
              sound(720, 0.11);
              me.a = {
                k: nxt.k,
                t: 0,
                prev: 0,
                artId: me.artSeq.id,
                artLv: me.artSeq.lv,
                noBounce: false,
                noHit: true,
                isWrapStep: true,
                stepTag: nxt.stepTag,
                artTarget: targetFoe,
                hitSet: new Set(),
              };
            }
          } else {
            if (me.artSeq.id === 'dragon_fang') {
              if (me.dragonFangState) me.dragonFangState.wrap = null;
              if (nxt.ascensionUp) {
                vy = Math.max(vy, 3.2);
                h = Math.max(h, 0.08);
              }
              const dfT = me.dragonFangState?.target || nxt.artTarget;
              if (dfT && !dfT.u.dead) face2(dfT);
            } else if (me.artSeq.id === 'shadowrush') {
              vy = 6.2;
              h = Math.max(h, 0.14);
            } else if (me.artSeq.id === 'senpou_kick' && h > 0.05) {
              vy = Math.max(vy, 2.4);
            } else if (me.artSeq.id === 'sakura_dance') {
              vy = Math.max(vy, nxt.spinCount === 2 ? 3.2 : 1.6);
              h = Math.max(h, 0.25);
            } else if (me.artSeq.id === 'heaven_splitter') {
              if (nxt.stepTag === 'heaven_air2') {
                vy = Math.max(vy, 2.4);
                h = Math.max(h, 0.22);
              } else if (nxt.stepTag === 'heaven_plunge') {
                vy = Math.min(vy, -1.5);
                h = Math.max(h, 0.14);
              }
            }
            if (me.a !== null) {
              me.a = {
                k: nxt.k,
                t: 0,
                prev: 0,
                artId: me.artSeq.id,
                artLv: me.artSeq.lv,
                pierce: nxt.pierce,
                noBounce: nxt.noBounce,
                aoe: nxt.aoe,
                aoeCone: nxt.aoeCone,
                shockwave: nxt.shockwave,
                fromAir: nxt.fromAir,
                plungeSlam: nxt.plungeSlam,
                plungeDm: nxt.plungeDm,
                plungePo: nxt.plungePo,
                shadowFall: nxt.shadowFall,
                sheathe: nxt.sheathe,
                bareHand: nxt.bareHand,
                backLunge: nxt.backLunge,
                flipDir: nxt.flipDir,
                spinCount: nxt.spinCount,
                stage: nxt.stage,
                chainWindow: nxt.chainWindow,
                chainNext: a.chainNext,
                stepTag: nxt.stepTag,
                isWrapStep: nxt.isWrapStep,
                ascensionUp: nxt.ascensionUp,
                artTarget: nxt.artTarget,
                noHit: nxt.noHit,
                hitSet: new Set(),
              };
            }
            const e = target || near();
            if (e && e.position.distanceTo(P.position) < 4.5) face2(e);
          }
        } else if (
          a.chainNext &&
          a.t >= k.w + k.a &&
          (a.artId === 'praying_strikes' || a.artId === 'praying_exorcism' || a.artId === 'spiral_cloud')
        ) {
          const lv = a.artLv || 1;
          const mBoost = has('martial_root') ? 1.2 : 1;
          if ((a.artId === 'praying_strikes' || a.artId === 'praying_exorcism') && (a.stage || 0) === 0) {
            me.a = {
              k: { ...ART_MOVES.prayingElbow, dm: Math.round((13 + lv * 3) * mBoost), po: Math.round((32 + lv * 7) * mBoost) },
              t: 0,
              prev: 0,
              artId: a.artId,
              artLv: lv,
              bareHand: true,
              noBounce: true,
              pierce: 0.48,
              stage: 1,
              chainWindow: 0.05,
              hitSet: new Set(),
            };
            sound(560, 0.1);
            const e = target || near();
            if (e && e.position.distanceTo(P.position) < 5) face2(e);
          } else if (a.artId === 'praying_exorcism' && (a.stage || 0) === 1 && !me.artCharge) {
            const isChargedEx = !!a.charged;
            me.a = {
              k: {
                ...ART_MOVES.exorcismFinisher,
                dm: Math.round(((isChargedEx ? 30 : 22) + lv * 6) * mBoost),
                po: Math.round(((isChargedEx ? 62 : 48) + lv * 10) * mBoost),
              },
              t: 0,
              prev: 0,
              artId: 'praying_exorcism',
              artLv: lv,
              bareHand: true,
              noBounce: true,
              pierce: isChargedEx ? 0.65 : 0.55,
              aoe: isChargedEx ? 3.3 : 2.7,
              aoeCone: 0.05,
              shockwave: true,
              charged: isChargedEx,
              stage: 2,
              hitSet: new Set(),
            };
            sound(240, 0.18);
            say(isChargedEx ? 'ضربة الطرد المشحونة!' : 'ختام الطرد!', 0.75);
            const e = target || near();
            if (e && e.position.distanceTo(P.position) < 5.5) face2(e);
          } else if (a.artId === 'spiral_cloud' && (a.stage || 0) < 2 && !matchingArtSeq) {
            const nextStage = (a.stage || 0) + 1;
            if (arenaSession?.mode === 'training' || spirit >= 1) {
              spendEmblems(1);
              const qNext = [1, 2].map((hi) => ({
                k: { ...ART_MOVES.spiralStep(nextStage, hi), dm: 11 + nextStage * 3 + lv * 3, po: 13 + nextStage * 4 + lv * 4 },
                noBounce: true,
                pierce: 0.45 + nextStage * 0.08,
                aoe: 3.1 + nextStage * 0.25,
                stage: nextStage,
                spinCount: hi + 1,
                chainWindow: 0.05,
              }));
              me.a = {
                k: { ...ART_MOVES.spiralStep(nextStage, 0), dm: 11 + nextStage * 3 + lv * 3, po: 13 + nextStage * 4 + lv * 4 },
                t: 0,
                prev: 0,
                artId: 'spiral_cloud',
                artLv: lv,
                noBounce: true,
                pierce: 0.45 + nextStage * 0.08,
                aoe: 3.1 + nextStage * 0.25,
                stage: nextStage,
                spinCount: 1,
                chainWindow: 0.05,
                hitSet: new Set(),
              };
              me.artSeq = { id: 'spiral_cloud', lv, queue: qNext };
              sound(940 + nextStage * 120, 0.14);
              const e = target || near();
              if (e && e.position.distanceTo(P.position) < 5.5) face2(e);
              hud();
            } else {
              a.chainNext = false;
            }
          }
        } else if (a.artId === 'shadowrush' && !a.shadowFall && !me.artSeq && a.t >= k.w + k.a && h <= 0.15) {
          // Lv1 Shadowrush still vaults over enemy and opens manual Shadowfall window!
          vy = 6.0;
          h = Math.max(h, 0.14);
          me.shadowFallReady = { t: 1.0, lv: a.artLv || 1 };
          me.a = null;
          say('ارتداد فوق الخصم! اضغط هجوم لـ Shadowfall!', 0.9);
        } else if (a.next !== undefined && a.t > k.w + k.a + k.r * 0.35) {
          const n = a.next;
          me.a = null;
          me.artSeq = null;
          me.chain = 0.45;
          if (h > 0.1) me.airChain = 0.65;
          strike(n);
        } else if (a.t >= end) {
          const wasSheathe = !!(a.artId === 'ashina_cross' || a.artId === 'one_mind');
          me.a = null;
          me.artSeq = null;
          me.dragonFangState = null;
          me.chain = 0.35;
          if (wasSheathe) sound(1520, 0.06);
        }
      }
    }
    // Live hold-charge progression for Dragon Flash & Praying Strikes - Exorcism
    if (
      me.artCharge &&
      (me.dead ||
        me.stun > 0 ||
        move ||
        ledge ||
        climb ||
        tool ||
        (me.artCharge.id === 'praying_exorcism' && (!me.a || me.a.artId !== 'praying_exorcism')))
    ) {
      me.artCharge = null;
    }
    const artBtnEl = $('art');
    if (me.artCharge) {
      me.artCharge.t = Math.min(me.artCharge.maxT, me.artCharge.t + dt);
      const pct = Math.round((me.artCharge.t / (me.artCharge.id === 'dragon_flash' ? 0.45 : 0.25)) * 100);
      artBtnEl?.classList.add('charging');
      artBtnEl?.style.setProperty('--charge', `${Math.min(100, pct)}%`);
      if (me.artCharge.id === 'dragon_flash') {
        if (Math.random() < dt * 20) {
          burst(P.position.clone().setY(P.position.y + 0.9), 900, 0.02, 0x7ef2ff);
        }
        if (!me.artCharge.chargedOnce && me.artCharge.t >= 0.45) {
          me.artCharge.chargedOnce = true;
          spawnSlashWave(P.position, 2.4, 0x9cf8ff, 0.9);
          sound(1380, 0.14);
          say('ومضة التنين مشحونة بالكامل!', 0.6);
        }
      } else if (me.artCharge.id === 'praying_exorcism' && !me.artCharge.chargedOnce && me.artCharge.t >= 0.25) {
        me.artCharge.chargedOnce = true;
        burst(P.position.clone().setY(P.position.y + 1.1), 1180, 0.03, 0xffc048);
        sound(1120, 0.1);
      }
    } else {
      artBtnEl?.classList.remove('charging');
      artBtnEl?.style.removeProperty('--charge');
    }
    const chainReadyNow = !!(
      me.a &&
      ((me.a.artId === 'praying_strikes' && (me.a.stage || 0) === 0 && !me.a.chainNext) ||
        (me.a.artId === 'praying_exorcism' && (me.a.stage || 0) < 2 && !me.a.chainNext) ||
        (me.a.artId === 'spiral_cloud' && (me.a.stage || 0) < 2 && !me.a.chainNext))
    );
    artBtnEl?.classList.toggle('chain-ready', chainReadyNow);

    const isSheathedIai = !!(
      (me.artCharge && me.artCharge.id === 'dragon_flash') ||
      (me.a?.sheathe && (me.a.t < me.a.k.w || (me.a.t > me.a.k.w + me.a.k.a + 0.14 && !(me.artSeq && me.artSeq.queue.length))))
    );
    const isBareHandArt = !!(me.a && me.a.bareHand);
    const specialSword = !!(me.lightning || me.actAnim || me.mistStance || (me.a && (me.a.k.counterKind === 'lightning' || me.a.artId || me.a.noBounce)));
    const armed =
      !me.dead &&
      !ledge &&
      !climb &&
      !(sneak && !me.a) &&
      !isSheathedIai &&
      !isBareHandArt &&
      roll < 0 &&
      (!h || !!me.a || specialSword) &&
      (swim ? !!(me.a || me.block || specialSword) : !!(me.a || me.block || specialSword || (nd < 8 && !sprint)));
    kat.visible = (!armed && !swim && !ledge && !climb) || isSheathedIai || isBareHandArt;
    psw.visible = !!armed;
    umbrellaDome.visible = !!(me.umbrella && !me.dead && roll < 0 && !ledge && !climb && !swim);
    if (umbrellaDome.visible && me.umbrella) {
      if (me.umbrella.spinCd > 0) {
        umbrellaDome.rotation.z += dt * 20;
      } else {
        umbrellaDome.rotation.z *= Math.exp(-dt * 14);
      }
    }
    bestowalAura.visible = !!(armed && me.bestowalBlade > 0);
    if (bestowalAura.visible) {
      bestowalAuraMat.opacity = 0.28 + Math.sin(performance.now() * 0.018) * 0.14;
    }
    if (pswBladeMat && armed) {
      const fxKey = me.lightning
        ? 'lightning'
        : me.bestowalBlade > 0
          ? 'bestowal'
          : me.flameBlade > 0
            ? me.flameAzure
              ? 'azure'
              : 'flame'
            : me.deflectChain >= 2
              ? `chain_${Math.min(5, me.deflectChain)}`
              : 'steel';
      if (fxKey !== lastBladeFx) {
        lastBladeFx = fxKey;
        if (fxKey === 'lightning') {
          pswBladeMat.color.setHex(0xe2fdff);
          pswBladeMat.emissive.setHex(0x5ae8ff);
          pswBladeMat.emissiveIntensity = 1.55;
        } else if (fxKey === 'bestowal') {
          pswBladeMat.color.setHex(0xffd2d8);
          pswBladeMat.emissive.setHex(0xd82034);
          pswBladeMat.emissiveIntensity = 1.45;
        } else if (fxKey === 'azure') {
          pswBladeMat.color.setHex(0xd8fbff);
          pswBladeMat.emissive.setHex(0x38d8ff);
          pswBladeMat.emissiveIntensity = 1.35;
        } else if (fxKey === 'flame') {
          pswBladeMat.color.setHex(0xffe4c2);
          pswBladeMat.emissive.setHex(0xff6818);
          pswBladeMat.emissiveIntensity = 1.35;
        } else if (fxKey.startsWith('chain_')) {
          const ch = me.deflectChain;
          pswBladeMat.color.setHex(0xede6d0);
          pswBladeMat.emissive.setHex(0x8f6b24);
          pswBladeMat.emissiveIntensity = 0.7 + Math.min(0.65, ch * 0.14);
        } else {
          pswBladeMat.color.setHex(0xd0d9e2);
          pswBladeMat.emissive.setHex(0x1a2028);
          pswBladeMat.emissiveIntensity = 1;
        }
      }
    }
    if (armed) {
      me.cur = me.a
        ? poseAt(me.a.k, me.a.t)
        : me.lightning
          ? mix(me.cur, LIGHTNING_CATCH, Math.min(1, dt * 24))
          : me.actAnim || me.mistStance
            ? mix(me.cur, MIKIRI_HOLD, Math.min(1, dt * 24))
            : mix(me.cur, me.stun > 0 ? LOW : me.block ? BLOCK : GUARD, Math.min(1, dt * 28));
      torso.rotation.y = me.a ? clamp(me.cur[3] * 0.25, -0.5, 0.5) : 0;
      hold(P, psw, me.cur, A, torso);
    } else {
      torso.rotation.y = 0;
      A.forEach((a) => (a.s.rotation.y = a.e.rotation.y = 0));
    }
    if (me.dead) {
      pivot.rotation.x = -1.5;
      pivot.position.y = 0.35;
    }
    clampPlayerToKageBarrier();
    foes.forEach((f) => updateFoe(f, dt));
    if (slashT > 0) {
      slashT -= dt;
      const p = 1 - Math.max(0, slashT / slashDur);
      slashRing.scale.setScalar(0.35 + p * slashTargetScale);
      slashMat.opacity = Math.max(0, (1 - p) * 0.85);
      if (slashT <= 0) slashRing.visible = false;
    }
    if (boltT > 0) {
      boltT -= dt;
      boltLight.intensity = Math.max(0, (boltT / 0.32) * 4.5);
      if (boltT <= 0) {
        boltLine.visible = false;
        boltLight.intensity = 0;
      }
    }
    if (spt > 0) {
      spt -= dt;
      for (let i = 0; i < 30; i++) {
        spv[i].y -= 12 * dt;
        spp[i * 3] += spv[i].x * dt;
        spp[i * 3 + 1] += spv[i].y * dt;
        spp[i * 3 + 2] += spv[i].z * dt;
      }
      spg.attributes.position.needsUpdate = true;
      spk.visible = spt > 0;
    }
    msgT -= dt;
    if (msgT <= 0) setText($('msg'), '');

    // Perilous Attack HUD & Counter Windows (zero-allocation scan)
    let dangerFoe: FoeMesh | null = null;
    let dangerDSq = 144;
    for (let idx = 0; idx < foes.length; idx++) {
      const f = foes[idx];
      const u = f.u;
      if (u.dead || (u.ally && u.ally > 0) || !u.a || !u.a.k.peril || u.a.t >= u.a.k.w + u.a.k.a) continue;
      const dSq = (f.position.x - P.position.x) ** 2 + (f.position.z - P.position.z) ** 2 + (f.position.y - P.position.y) ** 2;
      if (dSq < dangerDSq) {
        dangerDSq = dSq;
        dangerFoe = f;
      }
    }
    const perilEl = $('peril');
    const pkind = dangerFoe?.u.a?.k.peril;
    if (dangerFoe && pkind) {
      const a = dangerFoe.u.a!;
      const tot = a.k.w + a.k.a;
      const pct = Math.max(0, Math.min(100, (1 - a.t / tot) * 100));
      setHidden(perilEl, false);
      setCls(perilEl, 'bolt', pkind === 4);
      setText($('pkanji'), pkind === 4 ? '雷' : '危');
      setText($('plbl'), ['', 'ضربة ساحقة لا تُصدّ', 'هجوم مسح أرضي', 'هجوم طعن خاطف', 'صاعقة برق مميتة'][pkind]);
      setText(
        $('phint'),
        [
          '',
          'ابتعد بالمراوغة (E / مراوغة)',
          'اقفز (Space) ثم اضغط قفز أو هجوم للركل!',
          'اندفع نحو العدو (E للأمام) — ميكيري',
          'اقفز (Space) ثم اضغط هجوم في الجو لإعادة البرق!',
        ][pkind]
      );
      setPct($('pfill'), pct);
    } else {
      setHidden(perilEl, true);
    }

    const ctrEl = $('ctr');
    const hasCounter = me.counter > 0 && me.cf && !me.cf.u.dead && me.cf.position.distanceToSquared(P.position) < 20.25;
    const readyNinId = me.ninjutsuReady ? me.ninjutsuReady.nid : null;
    const readyNinDef = readyNinId ? NINJUTSU_MAP[readyNinId] : null;
    if (me.lightning && h > 0.05) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', true);
      setText(ctrEl, '⚡ البرق مشحون! اضغط هجوم (J) قبل الهبوط لإعادته!');
    } else if (antiAirVictim) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', false);
      setText(ctrEl, `忍 ضربة قاضية جوية متاحة ضد ${antiAirVictim.u.y.n}! اضغط هجوم (J) أو اغتيال!`);
    } else if (me.shadowFallReady && h > 0.1) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', false);
      setText(ctrEl, 'سقوط الظل (Shadowfall) جاهز! اضغط هجوم (J) أو فن القتال!');
    } else if (me.sweepReady && h > 0.1) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', false);
      setText(ctrEl, 'ركلة كاسحة متاحة! اضغط قفز أو هجوم (Space / J)');
    } else if (me.ninjutsuReady && readyNinDef) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', false);
      setText(ctrEl, `⚡ نينجوتسو متاح (${readyNinDef.name} ⚡${readyNinDef.cost}): اضغط اغتيال أو هجوم (J)`);
    } else if (hasCounter) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', me.counterKind === 'lightning');
      const chTag = me.deflectChain >= 2 ? ` ×${me.deflectChain}` : '';
      setText(
        ctrEl,
        me.counterKind === 'mikiri'
          ? 'نجح ميكيري! اضغط هجوم (J) لطعنة كوسابيمارو مضادة'
          : me.counterKind === 'sweep'
            ? 'نجحت الركلة! اضغط هجوم (J) لضربة كوسابيمارو قاضية'
            : me.counterKind === 'lightning'
              ? 'العدو مصعوق! اضغط هجوم (J) للانقضاض'
              : `صدّ مثالي${chTag}! اضغط هجوم (J) للرد المضاد`
      );
    } else if (me.deflectChain >= 2 && me.deflectChainT > 0) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', false);
      setText(ctrEl, `سلسلة صدّ كوسابيمارو ×${me.deflectChain}`);
    } else if (me.toolCombo && (!tool || tool.done)) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', !!me.toolCombo.azure);
      setText(ctrEl, `دمج الأداة: اضغط هجوم (J) لـ«${PROSTHETIC_TOOLS[me.toolCombo.i].katanaComboName}»!`);
    } else if (me.umbrella) {
      setHidden(ctrEl, false);
      setCls(ctrEl, 'bolt', me.umbrella.formId === 'umbrella_lilac');
      setText(
        ctrEl,
        `المظلة مفتوحة — صد (L) للدوران · هجوم (J) للقوة المُسقطة${me.umbrella.charges ? ` ★${me.umbrella.charges}` : ''}`
      );
    } else {
      setHidden(ctrEl, true);
    }

    const lightEl = $('light');
    setCls(
      lightEl,
      'cta',
      !!(
        hasCounter ||
        antiAirVictim ||
        (me.shadowFallReady && h > 0.1) ||
        (me.sweepReady && h > 0.1) ||
        (me.toolCombo && (!tool || tool.done)) ||
        (me.umbrella && me.umbrella.charges > 0) ||
        (me.ninjutsuReady && readyNinDef)
      )
    );
    setCls(lightEl, 'cta-bolt', !!(me.lightning && h > 0.05));
    setCls($('dodge'), 'cta', !!(pkind === 3 || pkind === 1));
    const jumpEl = $('jump');
    setCls(jumpEl, 'cta', !!(pkind === 2 || (me.sweepReady && h > 0.1)));
    setCls(jumpEl, 'cta-bolt', !!(pkind === 4 && !me.lightning));
    const blockEl = $('block');
    setCls(blockEl, 'air', h > 0.12 && has('mid_air_deflect'));
    const curForm = getActiveToolForm(sv, cur);
    const isTrain = arenaSession?.mode === 'training';
    const toolEl = $('tool');
    setCls(toolEl, 'air', h > 0.1);
    setCls(
      toolEl,
      'no-sp',
      !isTrain &&
        spirit < toolFormCost(sv, curForm) &&
        !me.umbrella &&
        !(me.abductionReady && cur === 7) &&
        !(me.spearPull && cur === 10) &&
        !(me.sabimaruCombo && cur === 9)
    );
    const curArtDef = COMBAT_ART_MAP[activeArtId()];
    if (curArtDef) {
      const artEl = $('art');
      setCls(artEl, 'air', (curArtDef.air !== 'ground' || !!me.shadowFallReady) && h > 0.1);
      setCls(artEl, 'no-sp', !isTrain && spirit < curArtDef.cost && !(me.shadowFallReady && h > 0.1));
    }
    syncEmblemHud();

    const bs =
      foes.find((f) => (f.u.y.boss || f.u.y.mainBoss) && f.u.st === 'chase' && !f.u.dead && f.position.distanceToSquared(P.position) <= 2025) ||
      foes.find((f) => f.u.y.miniBoss && f.u.st === 'chase' && !f.u.dead && f.position.distanceToSquared(P.position) <= 1444);
    const e = target || bs || (nd < 11 ? near1 : null);
    setHidden($('en'), !e);
    if (e) {
      const lifeDots = e.u.y.boss || e.u.y.miniBoss ? ' ' + '◆'.repeat(e.u.lives) : '';
      const phaseTag = (e.u.y.miniBoss || e.u.y.mainBoss || e.u.type === 'boss') && e.u.phase > 1 ? ` · م${e.u.phase === 3 ? '٣' : '٢'}` : '';
      setText($('nm'), e.u.y.n + lifeDots + phaseTag);
      setPct($('ehp'), (e.u.hp / e.u.y.hp) * 100);
      setPct($('epo'), e.u.po);
      setText($('eres'), getEnemyAuraNote(e.u.type));
      renderStatusBar($('estat'), e.u.statuses, false);
    } else {
      setHidden($('estat'), true);
      eStatSig = '';
    }
    setPct($('hp'), (me.hp / me.max) * 100);
    setPct($('po'), me.po);
  }

  let detLastColor = '';
  let detLastVis = '';
  let detLastRot = '';
  function stealthTick() {
    prey = findPrey();
    antiAirVictim = findAntiAirTarget();
    const killEl = $('kill');
    const ninId = me.ninjutsuReady ? me.ninjutsuReady.nid : null;
    const ninDef = ninId ? NINJUTSU_MAP[ninId] : null;
    const canShowNinNow = !!(me.ninjutsuReady && ninDef && (!me.a || (me.a.k.kill && !me.a.ninjutsuConsumed && me.a.t >= me.a.k.w + 0.16)));
    const showNin = !!(canShowNinNow && (!prey || me.a?.k.kill) && !antiAirVictim);
    setHidden(killEl, !antiAirVictim && !prey && !showNin);
    setCls(killEl, 'nin', showNin);
    if (showNin && ninDef) {
      killEl.style.setProperty('--nin-accent', ninDef.accent);
      setText(killEl, `${ninDef.kanji} ${ninDef.name} ⚡${ninDef.cost}`);
    } else if (antiAirVictim) {
      setText(killEl, 'ضربة جوية 忍');
    } else if (prey) {
      setText(killEl, 'اغتيال');
    }
    renderNinjutsuBuffs();
    let top: FoeMesh | null = null;
    let score = 0;
    for (let idx = 0; idx < foes.length; idx++) {
      const f = foes[idx];
      const u = f.u;
      if (u.dead || u.y.boss || (u.ally && u.ally > 0)) continue;
      const baseV = u.st === 'chase' ? 3 : u.st === 'search' ? 2 : u.st === 'sus' ? 1 : 0;
      const v = baseV + u.alert;
      if (v > score) {
        score = v;
        top = f;
      }
    }
    const el = $('det');
    const hideDet = !top && !sneak;
    setHidden(el, hideDet);
    if (hideDet) return;
    const st = top ? top.u.st : 'patrol';
    setText(el.children[1] as HTMLElement, (LBL[st] || 'هادئ') + (hidden() ? ' · مختبئ' : ''));
    const col = st === 'chase' ? '#ff5a3a' : st === 'patrol' ? '#d9d3c4' : '#ffd23a';
    if (detLastColor !== col) {
      detLastColor = col;
      el.style.color = col;
    }
    const vis = top ? 'visible' : 'hidden';
    const arrowEl = el.children[0] as HTMLElement;
    if (detLastVis !== vis) {
      detLastVis = vis;
      arrowEl.style.visibility = vis;
    }
    if (top) {
      const rotStr = 'rotate(' + (yaw - Math.atan2(P.position.x - top.position.x, P.position.z - top.position.z)).toFixed(2) + 'rad)';
      if (detLastRot !== rotStr) {
        detLastRot = rotStr;
        arrowEl.style.transform = rotStr;
      }
    }
    const bar = el.children[2]?.firstElementChild as HTMLElement | null;
    if (bar) {
      setPct(bar, top ? (st === 'chase' ? 1 : top.u.alert) * 100 : 0);
      if (bar.style.background !== col) bar.style.background = col;
    }
  }

  function gearTick(dt: number) {
    if (tool) {
      const t = tool;
      if (me.dead || me.stun > 0.1 || roll >= 0) {
        tool = null;
        RIG[10].position.set(0, 0, 0);
        RIG[10].rotation.set(0, 0, 0);
        hud();
      } else {
        if (t.i !== 3 || t.t < 0.32) me.stun = 0.05;
        t.t += dt;
        const k = t.t / DUR[t.i];
        const qNorm = Math.min(1, t.t / HIT[t.i]);
        const L1 = A[1];
        const RArm = A[0];
        kat.visible = true;
        psw.visible = false;
        if (t.i === 0) {
          L1.s.rotation.set(-1.65 * qNorm, 0, 0);
          L1.e.rotation.set(0, 0, 0);
        }
        if (t.i === 1) {
          L1.s.rotation.set(-1.35, 0, qNorm < 1 ? -1.3 * qNorm : 0.7);
          L1.e.rotation.set(qNorm < 1 ? -1.6 : -0.1, 0, 0);
          torso.rotation.y = qNorm < 1 ? -0.5 : 0.35;
        }
        if (t.i === 2) {
          const up = t.t < 0.45 ? ease(t.t / 0.45) : 0;
          const x = t.t < 0.45 ? -3 * up : t.t < 0.65 ? -3 + (t.t - 0.45) * 12 : -0.6;
          for (const a of [L1, RArm]) {
            a.s.rotation.set(x, 0, 0);
            a.e.rotation.set(-0.3, 0, 0);
          }
          torso.rotation.x = t.t < 0.45 ? -0.35 * up : 0.55;
          kat.visible = false;
        }
        if (t.i === 3) {
          L1.s.rotation.set(-1.45 + Math.sin(t.t * 40) * 0.04, 0, -0.15);
          L1.e.rotation.set(-0.1, 0, 0);
          torso.rotation.y = -0.2;
        }
        if (t.i === 4) {
          L1.s.rotation.set(t.t < HIT[4] ? 0.9 * qNorm : -2.3, 0, 0);
          L1.e.rotation.set(-0.5, 0, 0);
        }
        if (t.i === 7) {
          L1.s.rotation.set(-1.28, 0, qNorm < 1 ? -1.45 * qNorm : 1.35);
          L1.e.rotation.set(-0.25, 0, 0);
          torso.rotation.y = Math.sin(k * Math.PI * 2) * 0.85;
        }
        if (t.i === 8) {
          const raise = Math.sin(Math.min(1, k * 1.45) * Math.PI * 0.5);
          L1.s.rotation.set(-1.75 * raise, 0, 0.52 * raise);
          L1.e.rotation.set(-1.65 * raise, 0, 0);
          torso.rotation.y = 0.14 * raise;
        }
        if (t.i === 9) {
          const sDir = (t.stage || 0) % 2 ? 1 : -1;
          L1.s.rotation.set(-1.38, 0, sDir * (-0.95 + qNorm * 2.15));
          L1.e.rotation.set(-0.35, 0, 0);
          torso.rotation.y = sDir * (qNorm - 0.5) * 0.65;
        }
        if (t.i === 10) {
          if (t.followUp) {
            L1.s.rotation.set(-1.38, 0, -1.05 + qNorm * 2.15);
            L1.e.rotation.set(-0.25, 0, 0);
            torso.rotation.y = (qNorm - 0.5) * 0.95;
            RIG[10].position.set(0, -0.45 * (1 - qNorm), 0);
            RIG[10].rotation.set(0, 0, (qNorm - 0.5) * 0.75);
          } else {
            const ext = Math.sin(Math.min(1, k * 1.15) * Math.PI);
            L1.s.rotation.set(-1.52, 0, -0.05);
            L1.e.rotation.set(-0.08, 0, 0);
            torso.rotation.y = -0.18 * ext;
            RIG[10].position.set(0, -ext * 0.85, 0);
            RIG[10].rotation.set(0, 0, 0);
          }
        }
        if (t.i === 3) {
          // Open Living Force combo window only after the flame jet has genuinely started spraying
          if (!t.done && t.t >= 0.36) {
            t.done = true;
            me.toolCombo = { i: 3, t: 0.95, aim: t.aim, azure: t.formId === 'flame_azure' };
          }
        } else if (!t.done && t.t >= HIT[t.i]) {
          t.done = true;
          effect(t);
        }
        if (t.i === 3 && t.t > 0.2 && t.t < 1.15) {
          const d = fwd();
          const lv = sv.lv[3];
          const fId = t.formId || getActiveToolForm(sv, 3).id;
          const isAzure = fId === 'flame_azure';
          const isOkinaga = fId === 'flame_okinaga';
          const ruinsMul = (hasRelic('rare_ruins') ? 1.15 : 1) * (hasRelic('mboss_kagaribi') ? 1.15 : 1);
          const darkMul = sv.bellDark ? 1.15 : 1;
          const airMul = getAirDamageMul(!!t.air, 'tool') * ruinsMul * darkMul;
          fireMat.color.setHex(isAzure ? 0x62e8ff : sv.bellDark && !isOkinaga ? 0xc052ff : isOkinaga ? 0xff9a34 : 0xff7a1a);
          glow.color.setHex(isAzure ? 0x62e8ff : sv.bellDark ? 0xa848ff : 0xff7a1a);
          let n = isOkinaga ? 4 : 3;
          for (const o of fl) {
            if (o.t <= 0 && n) {
              n--;
              o.t = isOkinaga ? 0.52 : 0.4;
              const spd = isOkinaga ? 13 : 11;
              o.v.set(d.x * spd + (Math.random() - 0.5) * 4.5, (t.air ? -2.2 : 0) + (Math.random() - 0.3) * 2, d.z * spd + (Math.random() - 0.5) * 4.5);
              fp3.set([P.position.x + d.x * 0.8, P.position.y + 1.35, P.position.z + d.z * 0.8], o.i * 3);
            }
          }
          const flameRange = (isOkinaga ? 4.8 : isAzure ? 4.4 : 3.7) + lv * 0.55;
          igniteOboroTorchesNear(P.position.x + d.x * (flameRange * 0.55), P.position.y, P.position.z + d.z * (flameRange * 0.55), flameRange * 0.65);
          foes.forEach((f) => {
            if (inFront(f, flameRange, isOkinaga ? 0.55 : 0.72)) {
              const u = f.u;
              const isBeast = u.type === 'oni' || u.type === 'mb_north' || u.type === 'rare_oni_hollow';
              const isSpiritFoe = u.type === 'mnk' || u.type === 'boss' || u.type === 'rare_crypt';
              const dmMul = (isBeast && !isAzure ? 1.55 : isSpiritFoe && isAzure ? 1.65 : 1) * airMul;
              const poRate = (isAzure ? 24 : 9) * dmMul;
              if (isAzure) u.guards = 0;
              dmg(f, (11 + lv * 6.5) * dmMul * dt, poRate * dt, isBeast || isAzure);
              if (f === arenaSession?.foe && Math.random() < dt * 4) recordDrillEvent('tool');
              inflictFoeStatus(f, 'burn', (isOkinaga ? 62 : isAzure ? 58 : 42) * ruinsMul * darkMul * dt, { azure: isAzure });
            }
          });
          // Ignite lingering venom clouds with Flame Vent for explosive blast!
          for (let zi = venomZones.length - 1; zi >= 0; zi--) {
            const vz = venomZones[zi];
            if (Math.hypot(vz.x - (P.position.x + d.x * 2.5), vz.z - (P.position.z + d.z * 2.5)) < vz.rad + 2.2) {
              burst(V(vz.x, vz.y + 0.8, vz.z), 120, 0.16, isAzure ? 0x62e8ff : 0xff6220);
              spawnSlashWave(V(vz.x, vz.y, vz.z), 4.6, isAzure ? 0x62e8ff : 0xff6220, 0.5);
              foes.forEach((ff) => {
                if (!ff.u.dead && !(ff.u.ally && ff.u.ally > 0) && Math.hypot(ff.position.x - vz.x, ff.position.z - vz.z) < 4.5) {
                  dmg(ff, 26 * ruinsMul * darkMul, 26 * ruinsMul * darkMul, true);
                  inflictFoeStatus(ff, 'burn', 55 * ruinsMul * darkMul, { azure: isAzure });
                }
              });
              S.remove(vz.m);
              disposeOwned(vz.m);
              venomZones.splice(zi, 1);
              say('🔥 اشتعلت غيمة السم بانفجار ناري!', 1.2);
            }
          }
          if (Math.random() < 0.2) sound(isAzure ? 160 : 70, 0.15);
        }
        if (k >= 1) {
          tool = null;
          RIG[10].position.set(0, 0, 0);
          RIG[10].rotation.set(0, 0, 0);
          torso.rotation.x = 0;
          hud();
        }
      }
    }
    glow.intensity = 0;
    let flameActive = false;
    for (let i = 0; i < fl.length; i++) {
      const o = fl[i];
      if (o.t > 0) {
        flameActive = true;
        o.t -= dt;
        fp3[i * 3] += o.v.x * dt;
        fp3[i * 3 + 1] += o.v.y * dt;
        fp3[i * 3 + 2] += o.v.z * dt;
        glow.intensity = 2;
        glow.position.set(fp3[i * 3], fp3[i * 3 + 1], fp3[i * 3 + 2]);
      } else if (fp3[i * 3 + 1] !== -20) {
        fp3[i * 3 + 1] = -20;
      }
    }
    if (flameActive || flameWasActive) {
      fg.attributes.position.needsUpdate = true;
      flameWasActive = flameActive;
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const o = shots[i];
      o.life -= dt;
      if (o.homing && !o.homing.u.dead) {
        const wantDir = tmp.set(
          o.homing.position.x - o.m.position.x,
          o.homing.position.y + 1.15 * (o.homing.scale.y || 1) - o.m.position.y,
          o.homing.position.z - o.m.position.z
        ).normalize();
        const spd = o.v.length() || 22;
        o.v.lerp(wantDir.multiplyScalar(spd), Math.min(1, dt * 11)).setLength(spd);
      }
      o.m.position.addScaledVector(o.v, dt);
      o.m.rotation.y += dt * 34;
      const m = o.m.position;
      const f = foes.find((fn) => {
        if (fn.u.dead || (fn.u.ally && fn.u.ally > 0) || (o.hitSet && o.hitSet.has(fn))) return false;
        const sc = fn.scale.x || 1;
        const xzPad = 0.72 * sc + 0.18;
        const centerY = fn.position.y + (fn.u.type === 'beast_wolf' ? 0.7 * sc : 1.1 * sc);
        const halfH = (fn.u.type === 'beast_wolf' ? 0.75 : 1.15) * sc;
        return Math.hypot(m.x - fn.position.x, m.z - fn.position.z) < xzPad && Math.abs(m.y - centerY) < halfH;
      });
      let killShot = false;
      if (f) {
        const isNimble = ['dual', 'mb_bamboo', 'rare_bamboo_shrine', 'rare_mist_peak', 'beast_wolf', 'archer_sniper', 'venom_viper', 'iron_dancer'].includes(f.u.type) || !!bossTac(f.u.type)?.nimbleTag;
        const poise = (o.po ?? 7) * (isNimble ? 1.65 : 1);
        const hpDm = o.d * (o.pierce ? 1 : isNimble ? 1.25 : 1);
        if (o.pierce && o.pierce >= 0.65) f.u.guards = 0;
        if (f.u.aimKind === 'snipe' || f.u.aimKind === 'venom') {
          f.u.aimKind = undefined;
          if (f.u.aimLine) f.u.aimLine.visible = false;
          f.u.hurt = Math.max(f.u.hurt, 0.85);
          say('الشوريكن قاطع هجوم العدو!', 0.9);
        } else if (f.u.type === SUIGETSU_ID) {
          // Protocol §19.1: Shuriken delays Suigetsu's blink and cancels orb channeling
          f.u.blinkCd = Math.max(f.u.blinkCd || 0, 2.2);
          if (f.u.aimKind === 'orb') {
            f.u.aimKind = undefined;
            if (f.u.aimLine) f.u.aimLine.visible = false;
            f.u.hurt = Math.max(f.u.hurt, 0.6);
            say('الشوريكن أوقف انتقال سويغيتسو!', 0.95);
          }
        }
        if (f.u.y.antiAir && (f.u.jumpY || 0) > (f.u.type === HAYATE_ID ? 0.08 : 0.25)) {
          f.u.jumpVy = -5.5;
          f.u.hurt = Math.max(f.u.hurt, 1.3);
          dmg(f, hpDm * 1.4, poise * 2.2, true);
          say(f.u.type === 'beast_wolf' ? '💥 أسقطت الذئب في الجو بالشوريكن!' : '💥 أسقطت العدو من الهواء بالشوريكن!', 1.0);
        } else {
          dmg(f, hpDm, poise, isNimble || f.u.type === 'spear' || !!o.pierce);
          if (isNimble && o.po) say('الشوريكن أوقف رشاقة الخصم!', 0.7);
        }
        if (f === arenaSession?.foe) recordDrillEvent('tool');
        if (o.color === 0xd08aff) inflictFoeStatus(f, 'terror', 26);
        burst(m, 1700, 0.04, o.color || 0xffd27a);
        if (o.multiHit && o.multiHit > 1) {
          o.multiHit--;
          if (!o.hitSet) o.hitSet = new Set();
          o.hitSet.add(f);
        } else {
          killShot = true;
        }
      }
      if (killShot || o.life < 0) {
        S.remove(o.m);
        o.m.geometry.dispose();
        shots.splice(i, 1);
      }
    }
    const at = !!(act && act.i !== undefined);
    const lv = sv.lv[cur];
    const activeForm = getActiveToolForm(sv, cur);
    const upEl = $('up');
    setHidden(upEl, !at);
    if (at) setText(upEl, `شجرة الأدوات · ${activeForm.shortName} (م${lv}/4 · ${lv < 4 ? needText(cur) : 'مكتمل'})`);
    setText($('res'), `حديد ${sv.iron}  فولاذ ${sv.mat}  كهرمان ${qty('amber')}  جوهر ${qty('essence')}  Sen ${sv.coin}  خبرة ${sv.xp}`);
  }

  let trkB: HTMLElement | null = null;
  let trkSpan: HTMLElement | null = null;
  let trkI: HTMLElement | null = null;
  let trkEm: HTMLElement | null = null;
  let trkRotLast = '';
  function questsTick(t: number) {
    const p = P.position;
    if (!sv.arr && p.z < -252 && p.y >= 3.0 && Math.abs(p.x) < 28) {
      sv.arr = true;
      if ((sv.q.main || 0) === 1 && (sv.qStage.main || 1) < 2) sv.qStage = { ...sv.qStage, main: 2 };
      addWorldEvent(sv, 'enter_court', 'دخول القصر الإمبراطوري', 'عبرت بوابات إمارة تسوكيشيرو الإمبراطورية نحو القصر الداخلي.');
      persist();
      say('وصلت إلى فناء القصر الإمبراطوري في تسوكيشيرو', 2);
    }
    if (narUI.qs('ruins') === 1 && !sv.found && (p.x + 64) ** 2 + (p.z + 44) ** 2 < 20) {
      sv.found = true;
      if ((sv.qStage.ruins || 1) < 2) sv.qStage = { ...sv.qStage, ruins: 2 };
      persist();
      say('وجدت وشاح ميكو وسط رماد حي كاغاريبي', 3);
    }

    near_ = npcMgr.updateNpcInstances(p, t, narUI.qs);
    const talkEl = $('talk');
    setHidden(talkEl, !near_);
    if (near_) setText(talkEl, `تحدّث: ${near_.n}`);

    const list = activeQuestIds();
    const el = $('trk');
    if (!list.length || arenaSession) {
      setHidden(el, true);
      return;
    }
    setHidden(el, false);
    const chosenId = trackId && list.includes(trackId) ? trackId : list[0];
    const qObj = QUESTS[chosenId];
    const [text, qx, qz] = qObj.goal(sv);
    const title = qObj.name + (list.length > 1 ? ' ⇄' : '');
    const rot = `rotate(${(yaw - Math.atan2(p.x - qx, p.z - qz)).toFixed(2)}rad)`;
    const distTxt = Math.round(Math.hypot(p.x - qx, p.z - qz)) + ' م';
    if (!trkB) {
      trkB = el.querySelector('b');
      trkSpan = el.querySelector('span');
      trkI = el.querySelector('i');
      trkEm = el.querySelector('em');
    }
    setText(trkB, title);
    setText(trkSpan, text);
    if (trkI && trkRotLast !== rot) {
      trkRotLast = rot;
      trkI.style.transform = rot;
    }
    setText(trkEm, distTxt);
  }

  let leafFrame = 0;
  let placeOpLast = '';
  function loop(now: number) {
    if (destroyed) return;
    rafId = requestAnimationFrame(loop);
    if (titleMode) {
      const realT = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = now / 1000;
      const ang = Math.sin(t * 0.14) * 0.55;
      const cx = Math.sin(ang) * 16.5;
      const cz = 158 + Math.cos(ang) * 11.5;
      C.position.set(cx, 5.4 + Math.sin(t * 0.25) * 0.45, cz);
      C.lookAt(0, 2.2, 136);
      moon.position.set(-25, 42, 174);
      moon.target.position.set(0, 0, 145);
      disc.position.set(-90, 95, -60);
      updateRegionStreaming(0, 145);
      w.updateLights(0, 145);
      if ((leafFrame++ & 1) === 0) {
        const sway = Math.sin(t) * realT * 0.9;
        const drop = realT * 1.2;
        for (let i = 0; i < 900; i += 3) {
          lp[i + 1] -= drop;
          lp[i] += (i & 1 ? sway : -sway);
          if (lp[i + 1] < 0) lp[i + 1] = 10;
        }
        lg.attributes.position.needsUpdate = true;
      }
      leaves.position.set(0, 0, 148);
      R.render(S, C);
      return;
    }
    if (paused || externalPause) {
      last = now;
      return;
    }
    const real = Math.max(0, (now - last) / 1000);
    const frameReal = Math.min(real, 0.16);
    const stopActive = (stop -= real) > 0;
    const dt = Math.min(frameReal, aokibaTestMode ? 0.15 : 0.05) * (stopActive ? 0.08 : 1);
    const t = now / 1000;
    last = now;
    if (real > 0 && real < 0.5 && !me.dead) {
      sv.playtimeSec = (sv.playtimeSec || 0) + real;
      saveClock += real;
      if (saveClock >= 15) {
        saveClock = 0;
        persist();
      }
    }
    const p = P.position;

    const mx = jx + (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0);
    const my = jy + (keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0);
    let m = Math.min(1, Math.hypot(mx, my));
    if (m < 0.12) m = 0;
    if (keys.KeyV) m *= 0.5;
    const dir = Math.atan2(mx * Math.cos(yaw) + my * Math.sin(yaw), -mx * Math.sin(yaw) + my * Math.cos(yaw));
    const fast = !!(sprint || keys.ShiftLeft) && m > 0 && roll < 0 && !me.a && !me.block && !me.umbrella;

    if (target && Math.hypot(target.position.x - p.x, target.position.z - p.z) > 24) lock(null);
    const face = target ? Math.atan2(target.position.x - p.x, target.position.z - p.z) : 0;
    cool -= dt;
    jumpQ -= dt;
    dodgeQ -= dt;
    land -= dt;
    rest -= dt;
    wallJumpCd -= dt;
    ledgeCd -= dt;
    climbCd -= dt;
    wallHugCd -= dt;
    const spend = (n: number) => {
      stam = Math.max(0, stam - n);
      rest = 0.6;
    };

    // Detect wall contacts, climbable ivy/ladders, and grabbable ledges
    nearWall = h > 0.25 && !swim && !ledge && !climb && !move && !me.dead ? wallHit(p.x, p.z, p.y, 0.58) : null;
    nearHugWall =
      !aokibaTestMode && !wallHug && wallHugCd <= 0 && !h && !swim && !ledge && !climb && !move && !me.dead && !me.a && roll < 0 && !tool
        ? findWallHugTarget(p.x, p.y, p.z, coverWorldView, 1.1, 0.42)
        : null;
    if (!move && !me.dead && !me.a && roll < 0) {
      if (!climb && !ledge && !swim && climbCd <= 0) {
        const cl = findClimb(p.x, p.z, p.y);
        if (cl && ((m > 0.2 && -Math.sin(dir) * cl.nx - Math.cos(dir) * cl.nz > 0.2) || (h > 0.15 && p.y < cl.topY - 0.3))) {
          climb = { def: cl, y: clamp(p.y, cl.botY + 0.05, cl.topY - 0.25) };
          h = vy = vx = vz = 0;
          setSneak(false);
          guardUp();
        }
      }
      if (!ledge && !climb && !swim && ledgeCd <= 0 && h > 0.1 && vy < 4.5) {
        const lgHit = findLedge(p.x, p.z, p.y);
        if (lgHit) {
          ledge = lgHit;
          h = vy = vx = vz = 0;
          setSneak(false);
          guardUp();
          p.set(lgHit.px, lgHit.topY - 1.55, lgHit.pz);
        }
      }
    }

    if (dodgeQ > 0 && !me.dead && me.stun <= 0 && (!me.a || me.a.t > me.a.k.w + me.a.k.a) && roll < 0 && !h && !climb && !swim && cool <= 0 && stam >= 10) {
      if (ledge) {
        ledge = null;
        ledgeCd = 0.4;
        vy = -1.6;
        base = floorAt(p.x, p.z, p.y);
        h = Math.max(0.01, p.y - base);
        dodgeQ = 0;
      } else {
        if (wallHug) detachWallHug(0.28);
        const thrustIncoming = foes.some((f) => !f.u.dead && f.u.a?.k.peril === 3 && f.position.distanceTo(P.position) < f.u.reach + 2);
        const a = m ? dir : thrustIncoming ? P.rotation.y : P.rotation.y + Math.PI;
        rx = Math.sin(a);
        rz = Math.cos(a);
        if (m || thrustIncoming) P.rotation.y = a;
        roll = 0;
        observeCombatPattern('dodge');
        if (tool && tool.i === 3 && tool.t >= 0.32) {
          tool = null;
          torso.rotation.x = torso.rotation.y = 0;
          hud();
        }
        me.a = null;
        me.artSeq = null;
        me.artCharge = null;
        closeUmbrella(false);
        dodgeQ = 0;
        if (me.statuses.burn.active > 0) {
          me.statuses.burn.active = Math.max(0, me.statuses.burn.active - 1.2);
          say('دحرجة خفّفت الاحتراق!', 0.75);
        }
        spend(hasRelic('mboss_aokiba') ? 18.7 : 22);
      }
    }
    if (jumpQ > 0 && h > 0.12 && me.sweepReady && !me.dead && !swim) {
      jumpQ = 0;
      doSweepKick(me.sweepReady.f);
    } else if (jumpQ > 0 && h > 0.28 && !jumpStompDone && !me.dead && !swim && !me.a && me.stun <= 0) {
      const stompFoe = foes.find(
        (fn) =>
          !fn.u.dead &&
          !(fn.u.ally && fn.u.ally > 0) &&
          Math.hypot(fn.position.x - p.x, fn.position.z - p.z) < 2.2 * fn.scale.x &&
          p.y >= fn.position.y + 0.3 &&
          p.y <= fn.position.y + 2.8 * fn.scale.y
      );
      if (stompFoe) {
        jumpQ = 0;
        doHeadStomp(stompFoe);
      }
    }
    // Wall Jump when airborne beside any vertical wall
    if (jumpQ > 0 && nearWall && wallJumpCd <= 0 && !me.a && !me.dead && me.stun <= 0 && stam >= 8) {
      vy = 6.9;
      vx = nearWall.nx * 7.2;
      vz = nearWall.nz * 7.2;
      P.rotation.y = Math.atan2(nearWall.nx, nearWall.nz);
      fallPeakY = p.y;
      wallJumpCd = 0.24;
      jumpQ = 0;
      spend(10);
      burst(V(p.x, p.y + 0.9, p.z), 520, 0.05, 0xd9d3c4);
      say('قفزة جدار!', 0.65);
    }
    if (jumpQ > 0 && !me.a && !me.dead && me.stun <= 0 && !h && !ledge && !climb && !swim && roll < 0 && stam >= 5) {
      if (wallHug) detachWallHug(0.28);
      vy = 6.2;
      h = 0.001;
      fallPeakY = p.y;
      jumpQ = 0;
      observeBossAction('jump');
      spend(12);
    }
    if (rest < 0) stam = Math.min(100, stam + 28 * dt);

    let want = m ? (fast ? 7.8 : m < 0.65 ? 1.9 : 4.6) : 0;
    if (me.statuses.poison.active > 0) want *= 0.88;
    if (me.statuses.lightning.active > 0) want *= 0.75;
    if (sneak) {
      if (fast || h || swim) setSneak(false);
      else want = Math.min(want, 2);
    }
    if (heal > 0) want = Math.min(want, 1.2);
    if (me.a || me.stun > 0 || me.dead) want = 0;
    else if (me.block || me.umbrella) want = Math.min(want, 2.0);

    if (wallHug && (move || me.dead || me.stun > 0 || me.a || tool || fast || h > 0.35 || swim || ledge || climb || roll >= 0)) {
      detachWallHug(0.22);
    }
    if (wallHug && !move) {
      // Sekiro-style back-to-wall cling, lateral slide along wall face, and corner peek
      P.rotation.y = turn(P.rotation.y, Math.atan2(wallHug.nx, wallHug.nz), dt * 18);
      const inX = m > 0.05 ? Math.sin(dir) * m : 0;
      const inZ = m > 0.05 ? Math.cos(dir) * m : 0;
      const res = stepWallHugMovement(wallHug, inX, inZ, dt, wallHugPull, 2.15);
      wallHugPull = res.pullTimer;
      wallHugPeek = res.cornerPeek;
      if (res.detach) {
        detachWallHug(0.28);
      } else {
        wallHug.along = res.along;
        wallHug.anchorX = res.x;
        wallHug.anchorZ = res.z;
        const canStep = !blocked(res.x, res.z, 0.24, p.y);
        if (canStep) {
          p.x += (res.x - p.x) * Math.min(1, dt * 18);
          p.z += (res.z - p.z) * Math.min(1, dt * 18);
        }
        vx = res.slideSpeed * (wallHug.axis === 'x' ? 1 : 0);
        vz = res.slideSpeed * (wallHug.axis === 'z' ? 1 : 0);
      }
    } else if (ledge && !move) {
      P.rotation.y = turn(P.rotation.y, Math.atan2(-ledge.nx, -ledge.nz), dt * 16);
      const shim = (Math.sin(dir) * ledge.tx + Math.cos(dir) * ledge.tz) * m;
      const intoWall = (Math.sin(dir) * -ledge.nx + Math.cos(dir) * -ledge.nz) * m;
      ledge.along = clamp(ledge.along + shim * 2.2 * dt, ledge.minAlong, ledge.maxAlong);
      const lxPos = ledge.tx !== 0 ? ledge.along : ledge.px;
      const lzPos = ledge.tz !== 0 ? ledge.along : ledge.pz;
      p.set(lxPos, ledge.topY - 1.55, lzPos);
      vx = shim * 2.2 * ledge.tx;
      vz = shim * 2.2 * ledge.tz;
      if (jumpQ > 0 || intoWall > 0.6) {
        jumpQ = 0;
        const dxTop = p.x - ledge.nx * 0.95;
        const dzTop = p.z - ledge.nz * 0.95;
        travel(dxTop, ledge.topY, dzTop, 0.36, 0.35);
        sound(320, 0.1);
      }
    } else if (climb && !move) {
      const cl = climb.def;
      P.rotation.y = turn(P.rotation.y, Math.atan2(-cl.nx, -cl.nz), dt * 16);
      const upDir = -my;
      const sideDir = mx;
      const vClimb = Math.abs(upDir) > 0.15 ? upDir * 3.1 : 0;
      climb.y = clamp(climb.y + vClimb * dt, cl.botY, cl.topY);
      climbPh += Math.abs(vClimb) * dt * 3.2;
      const alongX = Math.abs(cl.nx) < 0.5;
      const cxMid = clamp(p.x + (alongX ? sideDir * 1.4 * dt : 0), cl.x0 - 0.1, cl.x1 + 0.1);
      const czMid = clamp(p.z + (!alongX ? sideDir * 1.4 * dt : 0), cl.z0 - 0.1, cl.z1 + 0.1);
      p.set(
        alongX ? cxMid : (cl.x0 + cl.x1) / 2 + cl.nx * 0.35,
        climb.y,
        alongX ? (cl.z0 + cl.z1) / 2 + cl.nz * 0.35 : czMid
      );
      vx = vz = 0;
      if (climb.y >= cl.topY - 0.08 && upDir > 0.15) {
        travel(p.x - cl.nx * 0.95, cl.topY, p.z - cl.nz * 0.95, 0.36, 0.3);
        sound(320, 0.1);
      } else if (climb.y <= cl.botY + 0.08 && upDir < -0.15) {
        climb = null;
        climbCd = 0.35;
        base = floorAt(p.x, p.z, p.y);
        h = Math.max(0, p.y - base);
      } else if (jumpQ > 0) {
        jumpQ = 0;
        vy = 6.2;
        vx = cl.nx * 5.6;
        vz = cl.nz * 5.6;
        P.rotation.y = Math.atan2(cl.nx, cl.nz);
        base = floorAt(p.x, p.z, p.y);
        h = Math.max(0.01, p.y - base);
        fallPeakY = p.y;
        climb = null;
        climbCd = 0.35;
        spend(10);
        sound(420, 0.1);
      }
    } else if (swim && !move) {
      const wz = waterAtAt(p.x, p.z);
      const gy = floorAt(p.x, p.z, p.y);
      const swimSpd = m ? (fast ? 5.8 : 3.9) : 0;
      if (m && !me.a && !me.dead) {
        P.rotation.y = turn(P.rotation.y, target && !fast ? face : dir, dt * 8);
      } else if (target) {
        P.rotation.y = turn(P.rotation.y, face, dt * 8);
      }
      const kSw = Math.min(1, dt * 6);
      vx += (Math.sin(dir) * swimSpd - vx) * kSw;
      vz += (Math.cos(dir) * swimSpd - vz) * kSw;
      if (!blocked(p.x + vx * dt, p.z, 0.35, p.y)) p.x += vx * dt;
      else vx = 0;
      if (!blocked(p.x, p.z + vz * dt, 0.35, p.y)) p.z += vz * dt;
      else vz = 0;

      const wz2 = waterAtAt(p.x, p.z);
      const gy2 = floorAt(p.x, p.z, p.y);
      if (!wz2 || gy2 >= wz2.y - 0.72) {
        swim = dive = false;
        base = gy2;
        p.y = base;
        h = vy = 0;
      } else {
        const surfY = wz2.y - 1.1;
        let maxSwimY = wz2.y - 0.72;
        for (const c of w.ceilings) {
          if (p.x > c[0] - 0.35 && p.x < c[1] + 0.35 && p.z > c[2] - 0.35 && p.z < c[3] + 0.35) {
            maxSwimY = Math.min(maxSwimY, c[4] - 1.42);
          }
        }
        const nearShore = !waterAtAt(p.x + Math.sin(dir) * 1.15, p.z + Math.cos(dir) * 1.15);
        if ((jumpHeld || jumpQ > 0) && p.y >= surfY - 0.25 && (nearShore || gy2 > wz2.y - 1.4)) {
          jumpQ = 0;
          swim = dive = false;
          vy = 6.5;
          base = gy2;
          h = Math.max(0.15, wz2.y - 0.9 - base);
          p.y = base + h;
          vx = Math.sin(dir) * 4.5;
          vz = Math.cos(dir) * 4.5;
          burst(V(p.x, wz2.y, p.z), 360, 0.04, 0x6ce8ff);
        } else {
          if (jumpHeld || jumpQ > 0) {
            vy += (5.2 - vy) * Math.min(1, dt * 8);
            jumpQ = 0;
          } else if (diveHeld && hasMibu()) {
            vy += (-4.6 - vy) * Math.min(1, dt * 8);
          } else if (p.y > surfY - 0.28 || !hasMibu()) {
            vy += ((surfY - p.y) * 5 - vy) * Math.min(1, dt * 6);
          } else {
            vy *= Math.exp(-dt * 6);
          }
          const minDiveY = hasMibu() ? gy2 + 0.06 : surfY - 0.25;
          p.y = clamp(p.y + vy * dt, minDiveY, maxSwimY);
          base = p.y;
          h = 0;
          dive = hasMibu() && p.y < wz2.y - 1.38;
        }
      }
      if (dive) {
        if (hasMibu()) {
          oxy = 100;
        } else {
          oxy = Math.max(0, oxy - (has('quiet') ? 3.1 : 4.1) * (hasRelic('rare_grotto') ? 0.7 : 1) * dt);
          if (oxy <= 0 && !me.dead) {
            me.hp -= 10 * dt;
            if (Math.random() < dt * 2) say('نفد الأكسجين! اصعد فورًا!', 0.6);
            if (me.hp <= 0) die();
          }
        }
      } else {
        oxy = Math.min(100, oxy + 36 * dt);
      }
    } else {
      oxy = Math.min(100, oxy + 38 * dt);
      if (roll >= 0) {
        roll += dt / 0.55;
        const v = 10 * (1 - roll * 0.7);
        vx = rx * v;
        vz = rz * v;
        if (roll >= 1) {
          roll = -1;
          cool = 0.15;
          vx *= 0.4;
          vz *= 0.4;
        }
      } else {
        if (m && !me.a && !me.dead) {
          const f = target && !fast ? face : dir;
          P.rotation.y = turn(P.rotation.y, f, dt * (h ? 4 : fast ? 8 : 14));
        } else if (target) {
          P.rotation.y = turn(P.rotation.y, face, dt * 10);
        }
        if (land > 0) want *= heavyLand ? 0.28 : 0.5;
        const k = Math.min(1, dt * (h ? 2 : m ? 9 : 12));
        vx += (Math.sin(dir) * want - vx) * k;
        vz += (Math.cos(dir) * want - vz) * k;
      }
      const subN = dt > 0.045 ? Math.ceil(dt / 0.045) : 1;
      const subDt = dt / subN;
      for (let stepIdx = 0; stepIdx < subN; stepIdx++) {
        if (!blocked(p.x + vx * subDt, p.z, 0.35, p.y)) p.x += vx * subDt;
        else vx = 0;
        if (!blocked(p.x, p.z + vz * subDt, 0.35, p.y)) p.z += vz * subDt;
        else vz = 0;
        explore(subDt, m, dir);
      }
    }
    if ((wallHug && !move) || (ledge && !move) || (climb && !move) || (swim && !move)) {
      explore(dt, m, dir);
    }

    // Procedural animation
    const sp = Math.hypot(vx, vz);
    const c = Math.cos(P.rotation.y);
    const n = Math.sin(P.rotation.y);
    const fw = sp ? (vx * n + vz * c) / sp : 0;
    const side = sp ? (vx * c - vz * n) / sp : 0;
    ph += sp * dt * (swim ? 2.4 : sp > 6 ? 1.45 : sp > 3 ? 1.75 : 2.7);
    const amp = sp < 0.15 ? 0 : sp > 6 ? 1 : sp > 3 ? 0.75 : 0.42;
    const sn = Math.sin(ph);
    const cs = Math.cos(ph);
    const br = Math.sin(t * 2);
    const kAnim = 1 - Math.exp(-dt * (roll >= 0 ? 25 : 16));
    const to = (o: T.Object3D, x: number, z = 0) => {
      o.rotation.x += (x - o.rotation.x) * kAnim;
      o.rotation.z += (z - o.rotation.z) * kAnim;
    };
    let lean = sp > 6 ? 0.38 : sp * 0.025 * fw;
    let crouch = sp < 0.15 ? 0.04 + br * 0.008 : 0;
    let kx = 0.8;
    let legs = [0, 1].map((i) => {
      const s = i ? -sn : sn;
      const u = i ? -cs : cs;
      return [-s * amp * fw * 0.9, Math.max(0, u) * amp * 1.5 + 0.08, s * amp * side * 0.45];
    });
    let arms = [
      [-0.2 + sn * amp * 0.2, -0.35, -0.08],
      [-sn * amp * 0.7, -0.3 - amp * 0.5, 0.1],
    ];
    if (sp > 6) {
      arms[0] = [0.5 + sn * 0.15, -0.3, -0.2];
      kx = 2.3;
    }
    if (target && sp < 6) {
      arms = [[-0.6, -0.9, 0.15], [-0.65, -1, -0.35]];
      crouch += 0.07;
      legs[0][1] += 0.2;
      legs[1][1] += 0.2;
      legs[0][0] -= 0.2;
    }
    if (ledge) {
      const sw = sp > 0.2 ? Math.sin(t * 10) * 0.25 : 0;
      arms = [[-2.75 + sw, -0.25, -0.15], [-2.75 - sw, -0.25, 0.15]];
      legs = [[-0.25 + sw, 0.45, 0], [-0.25 - sw, 0.45, 0]];
      lean = 0.08;
      crouch = 0.08;
    } else if (climb) {
      const cSn = Math.sin(climbPh);
      arms = [[-2.1 + cSn * 0.7, -0.45, -0.1], [-2.1 - cSn * 0.7, -0.45, 0.1]];
      legs = [[-0.75 - cSn * 0.65, 1.15 + cSn * 0.5, 0], [-0.75 + cSn * 0.65, 1.15 - cSn * 0.5, 0]];
      lean = 0.14;
    } else if (swim) {
      const stP = t * (sp > 1 ? 6.5 : 3.2);
      const kick = Math.sin(stP * 1.5) * 0.55;
      const stroke = Math.sin(stP);
      legs = [[0.25 + kick, 0.35, 0], [0.25 - kick, 0.35, 0]];
      arms = [[-1.7 + stroke * 1.1, -0.4, -0.45 - Math.cos(stP) * 0.3], [-1.7 - stroke * 1.1, -0.4, 0.45 + Math.cos(stP) * 0.3]];
      lean = dive ? 0.35 : 0.22;
      crouch = 0.2;
    } else if (h) {
      if (vy < -7.5) {
        // High-altitude freefall pose
        const flail = Math.sin(t * 14) * 0.35;
        legs = [[-0.55 + flail, 1.1, -0.12], [-0.55 - flail, 1.1, 0.12]];
        arms = [[-2.15 + flail * 0.5, -0.25, -0.65], [-2.15 - flail * 0.5, -0.25, 0.65]];
        lean = -0.12;
      } else {
        legs = [[-0.9, 1.5, 0], [-0.2, 0.8, 0]];
        arms = [[-0.3, -0.5, -0.4], [-0.8, -0.6, 0.5]];
        lean = 0.15;
      }
    }
    if (land > 0 && !swim) {
      crouch = heavyLand ? 0.45 : 0.2;
      lean = heavyLand ? 0.68 : lean;
      legs = heavyLand ? [[-1.1, 1.7, 0], [-1.1, 1.7, 0]] : [[-0.6, 1.1, 0], [-0.6, 1.1, 0]];
    }
    if (roll >= 0) {
      legs = [[-1.7, 2.2, 0], [-1.5, 2, 0]];
      arms = [[-1, -1.4, 0], [-1, -1.4, 0]];
      lean = 0.8;
    }
    if (wallHug && !h && !swim && !climb && !ledge && roll < 0 && !me.a) {
      const peekLean = wallHugPeek * 0.16;
      crouch = 0.24;
      lean = -0.14;
      legs = [
        [-0.36 + sn * amp * 0.28, 0.72, -0.06],
        [-0.36 - sn * amp * 0.28, 0.72, 0.06],
      ];
      arms = [
        [-0.38, -0.68, -0.22 + peekLean],
        [0.18, -0.95, 0.28 + peekLean],
      ];
    } else if (sneak && !h && !swim && !climb && !ledge && roll < 0 && !me.a) {
      crouch = 0.38;
      lean = 0.5;
      legs.forEach((l) => {
        l[0] = l[0] * 0.6 - 0.95;
        l[1] = l[1] * 0.6 + 1.5;
      });
    }
    // Distinct Successful Counter Pose Overrides
    if (me.actAnim?.kind === 'mikiri') {
      const u = Math.min(1, me.actAnim.t / me.actAnim.dur);
      const stomp = u < 0.45 ? u / 0.45 : 1 - (u - 0.45) / 0.55;
      legs = [
        [-1.35 * stomp - 0.3, 1.8 - stomp * 1.1, 0],
        [0.45, 0.35, 0],
      ];
      lean = 0.55;
      crouch = 0.28 * (1 - stomp * 0.4);
    } else if (me.actAnim?.kind === 'sweep_kick') {
      const u = Math.min(1, me.actAnim.t / me.actAnim.dur);
      const kick = Math.sin(u * Math.PI);
      legs = [
        [-1.25, 2.2, 0],
        [-1.55 * kick - 0.3, 0.15, 0.2],
      ];
      lean = -0.35 * kick;
    } else if (me.lightning) {
      legs = [[-0.65, 1.2, 0], [-0.4, 1.0, 0]];
      lean = -0.18;
    } else if (me.a?.k.counterKind === 'mikiri') {
      legs = [[-0.85, 1.2, 0], [0.55, 0.4, 0]];
      lean = 0.52;
      crouch = 0.22;
    } else if (me.a?.k.counterKind === 'sweep') {
      legs = [[-0.5, 0.9, 0], [-0.5, 0.9, 0]];
      lean = 0.35;
    } else if (me.mistStance) {
      legs = [[-0.9, 1.65, 0], [-0.9, 1.65, 0]];
      lean = 0.42;
      crouch = 0.35;
    } else if (me.artCharge && me.artCharge.id === 'dragon_flash') {
      const chP = Math.min(1, me.artCharge.t / 0.45);
      legs = [[-0.92, 1.55, 0], [-0.45, 0.95, 0]];
      arms = [[-0.75, -1.15, 0.2], [0.22, -1.1, -0.45]];
      lean = 0.42 + chP * 0.16;
      crouch = 0.34 + chP * 0.08;
    } else if (me.a?.artId === 'ichimonji') {
      const wind = me.a.t < me.a.k.w;
      lean = wind ? -0.32 : 0.55;
      crouch = wind ? 0 : 0.25;
    } else if (me.a?.artId === 'mortal_draw') {
      const wind = me.a.t < me.a.k.w;
      lean = wind ? 0.48 : 0.15;
      crouch = wind ? 0.34 : 0.12;
    } else if (me.a?.artId === 'ashina_cross' || me.a?.artId === 'one_mind') {
      const wind = me.a.t < me.a.k.w;
      const sheatheBack = me.a.sheathe && me.a.t > me.a.k.w + me.a.k.a + 0.12;
      if (wind) {
        legs = [[-0.95, 1.6, 0], [-0.42, 0.9, 0]];
        arms = [[-0.85, -1.2, 0.18], [0.28, -1.15, -0.48]];
        lean = 0.52;
        crouch = 0.38;
      } else if (sheatheBack) {
        legs = [[-0.6, 1.15, 0], [-0.35, 0.85, 0]];
        arms = [[-0.5, -1.0, 0.2], [0.1, -0.8, -0.3]];
        lean = 0.28;
        crouch = 0.22;
      } else {
        lean = 0.36;
        crouch = 0.24;
      }
    } else if (me.a?.artId === 'dragon_flash') {
      const wind = me.a.t < me.a.k.w;
      lean = wind ? 0.46 : -0.14;
      crouch = wind ? 0.3 : 0.12;
    } else if (me.a?.artId === 'sakura_dance') {
      legs = [[-1.0, 1.75, 0], [-0.4, 0.9, 0]];
      lean = 0.24;
      crouch = 0;
    } else if (me.a?.artId === 'nightjar_slash') {
      legs = [[-1.15, 1.95, 0], [-0.55, 1.25, 0]];
      lean = 0.65;
    } else if (me.a?.artId === 'nightjar_reversal') {
      legs = [[-0.95, 1.65, 0], [-0.95, 1.65, 0]];
      lean = -0.58;
    } else if (me.a?.bareHand) {
      const prog = Math.min(1, me.a.t / (me.a.k.w + me.a.k.a));
      const strikeOut = Math.sin(prog * Math.PI);
      const st = me.a.stage || 0;
      if (st === 0) {
        arms = [[-1.55 * strikeOut - 0.3, -0.15, -0.1], [-0.5, -1.2, 0.25]];
        lean = 0.3 * strikeOut;
      } else if (st === 1) {
        arms = [[-0.65, -1.1, -0.25], [-1.35 * strikeOut - 0.2, -1.35, 0.42]];
        lean = 0.36 * strikeOut;
      } else {
        arms = [[-1.65 * strikeOut - 0.25, -0.1, 0.18], [-1.65 * strikeOut - 0.25, -0.1, -0.18]];
        lean = 0.56 * strikeOut;
      }
      legs = [[-0.85, 1.45, 0], [0.45, 0.55, 0]];
      crouch = 0.2;
    } else if (me.actAnim?.kind === 'anti_air') {
      const u = Math.min(1, me.actAnim.t / me.actAnim.dur);
      legs = [[-0.95, 1.75, 0], [-0.45, 0.9, 0]];
      lean = 0.72 * Math.sin(u * Math.PI);
    } else if (me.actAnim?.kind === 'head_stomp') {
      legs = [[-1.15, 2.0, 0], [-1.15, 2.0, 0]];
      lean = 0.32;
    } else if (me.actAnim?.kind === 'ninjutsu') {
      const u = Math.min(1, me.actAnim.t / me.actAnim.dur);
      const seal = Math.sin(u * Math.PI);
      arms = [[-1.15 * seal, -1.25 * seal, 0.25], [-1.15 * seal, -1.25 * seal, -0.25]];
      lean = 0.28 * seal;
      crouch = 0.16 * seal;
    } else if (me.a?.shadowFall) {
      legs = [[-1.1, 1.85, 0], [-0.35, 0.95, 0]];
      lean = 0.7;
    } else if (me.a?.artId === 'crescent_reaper') {
      const isLow = me.a.stepTag === 'crescent_low';
      const isSpin = me.a.stepTag === 'crescent_spin';
      legs = isLow ? [[-0.95, 1.65, 0], [-0.45, 0.95, 0]] : [[-0.75, 1.4, 0], [-0.35, 0.85, 0]];
      lean = isSpin ? 0.42 : isLow ? 0.36 : 0.22;
      crouch = isLow ? 0.28 : isSpin ? 0.16 : 0.08;
    } else if (me.a?.artId === 'heaven_splitter') {
      if (me.a.stepTag === 'heaven_plunge') {
        const wind = me.a.t < me.a.k.w;
        legs = [[-1.08, 1.85, 0], [-0.35, 0.92, 0]];
        lean = wind ? -0.25 : 0.68;
        crouch = wind ? 0 : 0.18;
      } else {
        legs = [[-0.85, 1.55, 0], [-0.4, 0.95, 0]];
        lean = 0.38;
        crouch = 0;
      }
    } else if (me.a?.artId === 'dragon_fang') {
      if (me.a.isWrapStep) {
        legs = [[-1.05, 1.75, 0], [-0.55, 1.05, 0]];
        arms = [[-0.55, -1.1, 0.22], [-0.62, -1.15, -0.24]];
        lean = 0.46;
        crouch = 0.34;
      } else if (me.a.ascensionUp) {
        const prog = Math.min(1, me.a.t / (me.a.k.w + me.a.k.a));
        legs = [[-0.78, 1.35, 0], [-0.28, 0.82, 0]];
        lean = -0.28 + prog * 0.42;
        crouch = 0.12 * (1 - prog);
      } else {
        legs = [[-0.95, 1.65, 0], [0.42, 0.45, 0]];
        lean = 0.52;
        crouch = 0.22;
      }
    } else if (me.a?.artId === 'diving_swallow') {
      legs = [[-1.1, 1.9, 0], [-0.3, 0.9, 0]];
      lean = 0.65;
    } else if (me.a?.artId === 'senpou_kick') {
      const u = Math.min(1, me.a.t / (me.a.k.w + me.a.k.a));
      const kick = Math.sin(u * Math.PI);
      legs = [
        [-1.1, 1.9, 0],
        [-1.6 * kick - 0.25, 0.2, 0.22],
      ];
      lean = -0.32 * kick;
    } else if (me.a?.fromAir && h > 0.08) {
      legs = [[-0.7, 1.4, 0], [-0.35, 0.9, 0]];
      lean = 0.38;
    }
    if (me.umbrella && !me.a && !tool && roll < 0 && !ledge && !climb && !swim) {
      const spinTwist = me.umbrella.spinCd > 0 ? Math.sin(me.umbrella.spinCd * 28) * 0.45 : 0;
      arms[1] = [-1.42, -0.35, -0.22 + spinTwist];
      crouch = Math.max(crouch, 0.14);
    }

    L.forEach((l, i) => {
      to(l.h, legs[i][0], legs[i][2]);
      to(l.k, legs[i][1]);
    });
    A.forEach((a, i) => {
      to(a.s, arms[i][0], arms[i][2]);
      to(a.e, arms[i][1]);
    });
    to(torso, lean, -side * sp * 0.012);
    to(kat, kx);
    to(head, -lean * 0.6);
    to(cape, sp * 0.09 + (h ? (vy < -7.5 ? 1.25 : 0.5) : swim ? 0.45 : 0));
    pivot.rotation.x =
      roll >= 0
        ? Math.min(1, roll) * Math.PI * 2
        : swim
          ? dive
            ? 1.08
            : 0.78
          : (me.a?.artId === 'diving_swallow' || me.a?.shadowFall || me.a?.stepTag === 'heaven_plunge') && me.a.t < me.a.k.w
            ? Math.min(1, me.a.t / me.a.k.w) * Math.PI * 2
            : me.a?.flipDir
              ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a + 0.08)) * Math.PI * 2 * me.a.flipDir
              : 0;
    pivot.rotation.y =
      me.a?.artId === 'whirlwind'
        ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2
        : me.a?.stepTag === 'crescent_spin'
          ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2
          : me.a?.artId === 'senpou_kick'
            ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2
            : me.a?.artId === 'sakura_dance'
              ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2 * (me.a.spinCount || 1)
              : me.a?.artId === 'spiral_cloud'
                ? Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2 * ((me.a.stage || 0) + 1) * (me.a.spinCount || 1)
                : me.a?.k.counterKind === 'lightning'
                  ? Math.sin(Math.min(1, me.a.t / (me.a.k.w + me.a.k.a)) * Math.PI * 2) * 0.9
                  : me.actAnim?.kind === 'sweep_kick'
                    ? Math.sin((me.actAnim.t / me.actAnim.dur) * Math.PI) * 0.65
                    : 0;
    const bob = swim ? Math.sin(t * 2.5) * 0.06 : Math.abs(cs) * amp * 0.08;
    pivot.position.y += ((roll >= 0 ? 0.55 : swim ? 0.72 + bob : 1 - crouch + bob) - pivot.position.y) * kAnim;

    if (aokibaTestMode) {
      getAokibaRegion()?.update(C);
    } else {
      fightTick(dt);
      simTimers.step(dt, false);
      updateArtWaves(dt);
      updateSpecialFoes(dt);
      updateArena(dt);
      updateStatuses(dt);
      stealthTick();
      gearTick(dt);
      questsTick(t);
    }
    mapCtrl.mapTick();

    // Oxygen / Mibu Breathing HUD & Contextual Touch Control Labels
    const oxyEl = $('oxy');
    const hideOxy = !(swim || oxy < 99.5);
    setHidden(oxyEl, hideOxy);
    if (!hideOxy) {
      setText($('oxylbl'), hasMibu() ? 'تنفس ميبو ∞' : 'السباحة (يتطلب تنفس ميبو للغوص)');
      setPct($('oxyfill'), oxy);
      setCls(oxyEl, 'low', !hasMibu() && oxy < 30);
    }
    const jumpBtn = $('jump');
    const sneakBtn = $('sneak');
    setCls(jumpBtn, 'swim', swim);
    setCls(jumpBtn, 'climb', !!(ledge || climb));
    setCls(jumpBtn, 'wall', !!nearWall && !swim && !ledge && !climb);
    setText(jumpBtn, swim ? 'اصعد' : ledge ? 'تسلق' : climb ? 'اقفز' : nearWall ? 'قفز جدار' : 'قفز');
    setCls(sneakBtn, 'swim', swim);
    setCls(sneakBtn, 'climb', !!(ledge || climb));
    setCls(sneakBtn, 'hug', !!wallHug);
    setCls(sneakBtn, 'hug-ready', !wallHug && !!nearHugWall && !swim && !ledge && !climb);
    setText(
      sneakBtn,
      swim
        ? hasMibu()
          ? 'غوص ∞'
          : 'غوص 🔒'
        : ledge || climb
          ? 'اترك'
          : wallHug
            ? 'اترك الجدار'
            : nearHugWall
              ? 'التصاق'
              : 'انحناء'
    );

    me.buffA -= dt;
    me.buffD -= dt;
    me.inv -= dt;
    const itemText = BAG[sv.quick].name + ' ' + qty(sv.quick) + (me.buffA > 0 ? ' ⚔' : '') + (me.buffD > 0 ? ' 🛡' : '');
    setText($('item'), itemText);

    // Camera
    if (target) {
      mark.position.set(target.position.x, 2.5 * target.scale.y, target.position.z);
      mark.quaternion.copy(C.quaternion);
      yaw = turn(yaw, face + Math.PI, dt * 6);
      pitch += (0.28 - pitch) * dt * 2;
    }
    const cp = Math.cos(pitch);
    const dx = Math.sin(yaw) * cp;
    const dy = Math.sin(pitch);
    const dz = Math.cos(yaw) * cp;
    let far = dist;
    const camStep = aokibaTestMode ? 0.85 : 0.5;
    for (let s = 1; s <= dist; s += camStep) {
      if (dy * s + 1.6 < 6 && blocked(p.x + dx * s, p.z + dz * s, 0.15, p.y + 1.25 + dy * s)) {
        far = Math.max(1.6, s - 0.4);
        break;
      }
    }
    cd += (far - cd) * Math.min(1, dt * (far < cd ? 18 : 4));
    const targetCamShift = wallHug && wallHug.kind === 'wall' ? wallHugPeek * 1.15 : 0;
    wallCamShift += (targetCamShift - wallCamShift) * Math.min(1, dt * 7);
    const camShiftX = wallHug ? (wallHug.axis === 'x' ? wallCamShift : 0) : 0;
    const camShiftZ = wallHug ? (wallHug.axis === 'z' ? wallCamShift : 0) : 0;
    const lookY = ledge ? ledge.topY - 0.45 : swim ? p.y + 1.15 : 1.6 + p.y - h * 0.5;
    look.lerp(tmp.set(p.x + camShiftX, lookY, p.z + camShiftZ), Math.min(1, dt * 18));
    const camX = look.x + dx * cd;
    const camZ = look.z + dz * cd;
    const camMinY = groundYAt(camX, camZ, p.y + 2.2) + 0.35;
    C.position.set(camX, Math.max(camMinY, look.y + dy * cd), camZ);
    shake = Math.max(0, shake - real * 0.8);
    C.position.x += (Math.random() - 0.5) * shake;
    C.position.y += (Math.random() - 0.5) * shake;
    C.lookAt(look);
    const regObj = arenaSession || aokibaTestMode ? null : regionAt(p.x, p.z);
    const camInWater =
      !aokibaTestMode && C.position.y < -0.05 && !!(waterAtAt(C.position.x, C.position.z) || waterAtAt(p.x, p.z));
    if (camInWater !== wasCamUnderwater) {
      wasCamUnderwater = camInWater;
      setHidden($('uw'), !camInWater);
      if (!aokibaTestMode) {
        w.applyAtmosphere(sv.boss, isLightEnding(), camInWater, regObj?.id || 'aokiba_hamlet');
      }
    }
    const fallBoost = h > 0.5 && vy < -7.5 ? clamp((-vy - 7.5) * 0.85, 0, 9) : 0;
    const fov = (C.aspect < 1 ? 72 : 58) + (fast ? 7 : 0) + fallBoost;
    if (Math.abs(fov - C.fov) > 0.01) {
      C.fov += (fov - C.fov) * Math.min(1, dt * 5);
      C.updateProjectionMatrix();
    }

    w.updateLights(p.x, p.z);
    if (!aokibaTestMode && (leafFrame & 15) === 0 && !arenaSession) updateRegionStreaming(p.x, p.z);
    moon.position.set(p.x - 25, 40, p.z + 18);
    moon.target.position.set(p.x, 0, p.z);
    disc.position.set(p.x - 90, 95, p.z - 220);

    if ((leafFrame++ & 1) === 0) {
      const sway = Math.sin(t) * dt * 0.9;
      const drop = dt * 1.2;
      for (let i = 0; i < 900; i += 3) {
        lp[i + 1] -= drop;
        lp[i] += (i & 1 ? sway : -sway);
        if (lp[i + 1] < 0) lp[i + 1] = 10;
      }
      lg.attributes.position.needsUpdate = true;
    }
    leaves.position.set(p.x, 0, p.z);

    setPct($('st').firstChild as HTMLElement | null, stam);
    const z = aokibaTestMode ? 'أوكيبا هاملت · وضع الاختبار (GLB)' : regObj ? regObj.n : 'قاعة التدريب';
    const placeEl = $('place');
    if (z !== place) {
      place = z;
      if (!aokibaTestMode && regObj && !camInWater) {
        w.applyAtmosphere(sv.boss, isLightEnding(), false, regObj.id);
      }
      placeEl.innerHTML = '';
      const bTitle = document.createElement('b');
      bTitle.textContent = z;
      placeEl.append(bTitle);
      if (aokibaTestMode) {
        const sub = document.createElement('small');
        sub.textContent = 'بيئة 01_Aokiba_Hamlet الأصلية (GLB + KTX2) للتجربة قبل الاعتماد';
        placeEl.append(sub);
      } else if (regObj && !titleMode) {
        const sub = document.createElement('small');
        sub.textContent = regObj.d;
        placeEl.append(sub);
        sv.lastRegion = regObj.n;
        if (regObj.id === 'aokiba_hamlet') unlockLore(sv, 'lore_kingdom_history');
        if (regObj.id === 'namikage_shore') unlockLore(sv, 'lore_namikage_fleet');
        if (regObj.id === 'yukitsume_peaks') unlockLore(sv, 'lore_yukitsume_oath');
        if (regObj.id === 'tsukishiro_dominion') unlockLore(sv, 'lore_seal_gate');
        if (regObj.id === 'mizunari_wilds' && (sv.q.sovereign_seals || 0) === 0) {
          sv.q = { ...sv.q, sovereign_seals: 1 };
          sv.qStage = { ...sv.qStage, sovereign_seals: 1 };
        }
        sound(540, 0.16);
      }
      pt = 3.6;
    }
    pt -= dt;
    const placeOp = pt > 0 ? '1' : '0';
    if (placeOpLast !== placeOp) {
      placeOpLast = placeOp;
      placeEl.style.opacity = placeOp;
    }

    R.render(S, C);
    if (real < 0.5) {
      fr++;
      acc += real;
    }
    if (acc > 3) {
      if (!manual && fr / acc < 28 && q < 2) setQ(q + 1);
      fr = acc = 0;
    }
  }

  rafId = requestAnimationFrame(loop);

  const aokibaEntityVisBackup = new Map<T.Object3D, boolean>();
  let proceduralSnapshot: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    cd: number;
  } | null = null;

  const setProceduralEntitiesVisible = (visible: boolean) => {
    if (!visible) {
      aokibaEntityVisBackup.clear();
      const stashHide = (obj: T.Object3D) => {
        aokibaEntityVisBackup.set(obj, obj.visible);
        obj.visible = false;
      };
      stashHide(dojoGroup);
      stashHide(homuraQuenchGroup);
      for (const tc of oboroTorches) stashHide(tc.tg);
      for (const npc of npcMgr.instances) stashHide(npc.g);
      for (const f of foes) stashHide(f);
      postBossArenaMeshes.forEach((ag) => stashHide(ag));
    } else {
      aokibaEntityVisBackup.forEach((wasVis, obj) => {
        obj.visible = wasVis;
      });
      aokibaEntityVisBackup.clear();
    }
  };

  const toggleAokibaMode = async (enable?: boolean): Promise<boolean> => {
    const target = enable ?? !aokibaTestMode;
    if (aokibaLoading || target === aokibaTestMode) return aokibaTestMode;
    if (arenaSession) {
      options.onToast?.('اخرج من قاعة التدريب أولاً قبل التبديل إلى منطقة الاختبار');
      return false;
    }

    if (target) {
      aokibaLoading = true;
      const myToken = ++aokibaCancelToken;
      options.onAokibaStateChange?.({ active: false, loading: true, error: null });
      try {
        const loaded = await AokibaRegion.load('/assets/regions/01_Aokiba_Hamlet/', R, {
          basisPath: '/basis/',
          shadowsEnabled: !w.isSoftwareGl,
        });
        if (destroyed || myToken !== aokibaCancelToken) {
          loaded.dispose();
          return false;
        }
        proceduralSnapshot = {
          x: P.position.x,
          y: P.position.y,
          z: P.position.z,
          yaw,
          pitch,
          cd,
        };
        setProceduralEntitiesVisible(false);
        aokibaTestMode = true;
        titleMode = false;
        setAokibaRegion(loaded);
        setQ(q);

        const spawn = loaded.getSpawnPoint();
        clearMovementAndInput();
        stop = 0;
        lock(null);
        P.visible = true;
        P.position.set(spawn.x, spawn.y, spawn.z);
        base = spawn.y;
        h = vy = vx = vz = 0;
        fallPeakY = spawn.y;
        heavyLand = false;
        swim = dive = false;
        ledge = climb = nearWall = nearHugWall = move = null;
        act = null;
        gp = null;
        setHidden($('act'), true);
        setHidden($('talk'), true);
        setHidden($('trk'), true);
        setHidden($('grap'), true);
        setHidden($('uw'), true);
        wasCamUnderwater = false;

        yaw = Math.atan2(spawn.x, spawn.z + 16);
        P.rotation.y = yaw + Math.PI;
        pitch = 0.22;
        cd = dist;
        look.set(spawn.x, spawn.y + 1.6, spawn.z);
        place = '';
        snapCameraToPlayer();
        options.onAokibaStateChange?.({ active: true, loading: false, error: null });
        say('تم تحميل منطقة Aokiba Hamlet (GLB + KTX2) للتجربة', 2.8);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'تعذّر تحميل أصول Aokiba';
        options.onAokibaStateChange?.({ active: false, loading: false, error: msg });
        options.onToast?.(`فشل تحميل Aokiba: ${msg}`);
        return false;
      } finally {
        aokibaLoading = false;
      }
    }

    // Returning cleanly from Aokiba test mode to the existing procedural world
    aokibaCancelToken++;
    aokibaTestMode = false;
    setAokibaRegion(null);
    setQ(q);
    setProceduralEntitiesVisible(true);
    clearMovementAndInput();
    lock(null);
    gp = null;
    act = null;
    setHidden($('grap'), true);
    setHidden($('uw'), true);
    wasCamUnderwater = false;

    if (proceduralSnapshot) {
      const snap = proceduralSnapshot;
      proceduralSnapshot = null;
      P.position.set(snap.x, snap.y, snap.z);
      base = floorAt(snap.x, snap.z, snap.y);
      h = Math.max(0, snap.y - base);
      vy = vx = vz = 0;
      fallPeakY = snap.y;
      yaw = snap.yaw;
      pitch = snap.pitch;
      cd = snap.cd;
      look.set(snap.x, snap.y + 1.6, snap.z);
      updateRegionStreaming(snap.x, snap.z);
      w.applyAtmosphere(sv.boss, isLightEnding(), false, regionAt(snap.x, snap.z).id);
    } else {
      respawn();
    }
    place = '';
    snapCameraToPlayer();
    options.onAokibaStateChange?.({ active: false, loading: false, error: null });
    say('تمت العودة إلى العالم الحالي وتفريغ ذاكرة Aokiba', 2.4);
    return false;
  };

  const dispose = () => {
    destroyed = true;
    aokibaCancelToken++;
    aokibaEntityVisBackup.clear();
    cancelAnimationFrame(rafId);
    pendingTimers.forEach((id) => clearTimeout(id));
    pendingTimers.clear();
    simTimers.clearAll();
    clearSpecialHazards();
    clearArtWaves();
    while (shots.length) {
      const sh = shots.pop()!;
      S.remove(sh.m);
      sh.m.geometry.dispose();
    }
    const geos = new Set<T.BufferGeometry>();
    const mats = new Set<T.Material>();
    S.traverse((child) => {
      const mesh = child as T.Mesh;
      if (mesh.geometry) geos.add(mesh.geometry);
      if (mesh.material) {
        const listM = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        listM.forEach((mt) => mats.add(mt));
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((mt) => {
      const std = mt as T.MeshStandardMaterial;
      if (std.map) std.map.dispose();
      mt.dispose();
    });
    pswBladeMat?.dispose();
    if (moon.shadow.map) {
      moon.shadow.map.dispose();
      (moon.shadow as unknown as { map: T.WebGLRenderTarget | null }).map = null;
    }
    if (ac) {
      ac.close().catch(() => {});
      ac = null;
    }
    window.removeEventListener('resize', size);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pointerdown', onPointerDownGlobal, true);
    w.disposeWorld();
    R.dispose();
    if (R.domElement.parentNode === mountEl) {
      mountEl.removeChild(R.domElement);
    }
  };

  return {
    dispose,
    startPlay: (markIntroSeen?: boolean) => {
      titleMode = false;
      externalPause = false;
      if (markIntroSeen) sv.introSeen = true;
      // Ensure main quest starts automatically on new runs so there are zero dead ends
      if (!sv.q.main) {
        sv.q = { ...sv.q, main: 1 };
        sv.qStage = { ...sv.qStage, main: 0 };
        trackId = 'main';
        addWorldEvent(sv, 'q_start_main', 'بدء الرحلة: ظل الشوغون', 'توجه شمالًا عبر قرية أوكيبا نحو أقاليم مملكة كاغيتسورو أو تحدّث إلى الراهب إنشين.');
      }
      if (sv.pending) say(penalty(), 6);
      persist();
      setPaused(false);
      // Snap chase camera cleanly behind player
      yaw = 0;
      pitch = 0.22;
      cd = dist;
      look.set(P.position.x, P.position.y + 1.6, P.position.z);
      place = '';
      size();
      hud();
      if (!sv.arr && sv.q.main === 1 && (sv.playtimeSec || 0) < 3) {
        say('توجّه شمالًا عبر قرية أوكيبا أو تحدّث إلى الراهب إنشين', 4);
      }
    },
    setExternalPause: (v: boolean) => {
      externalPause = v;
      setPaused(v || hasAnyModalOpen());
      if (v) persist();
    },
    saveNow: () => {
      persist();
      const s = summarizeSave(activeSlot, sv);
      options.onToast?.(`تم حفظ التقدم في الخانة ${activeSlot}`);
      return s;
    },
    returnToShrine: () => {
      externalPause = false;
      closeAllPanels();
      $('death').hidden = true;
      if (aokibaTestMode) {
        const activeAokiba = getAokibaRegion();
        if (activeAokiba) {
          const spawn = activeAokiba.getSpawnPoint();
          P.position.set(spawn.x, spawn.y, spawn.z);
          base = spawn.y;
          h = vy = vx = vz = 0;
          fallPeakY = spawn.y;
          snapCameraToPlayer();
          say('عدت إلى نقطة بداية Aokiba', 2);
        }
      } else if (arenaSession) {
        exitArena(false);
      } else {
        me.dead = 0;
        me.hp = me.max;
        me.po = 0;
        respawn();
        say('عدت إلى آخر تمثال', 2);
      }
      setPaused(false);
      persist();
    },
    applySettings: (next: GameSettings) => {
      const qualityChanged = next.quality !== settings.quality;
      settings = { ...next };
      if (qualityChanged) {
        manual = true;
        setQ(settings.quality);
      }
      applyUiStyle();
    },
    getSummary: () => summarizeSave(activeSlot, sv),
    hasAnyModalOpen,
    closeTopModal,
    resyncCamera: () => {
      size();
      look.set(P.position.x, P.position.y + 1.6, P.position.z);
    },
    toggleAokibaMode,
    isAokibaMode: () => aokibaTestMode,
  };
}
