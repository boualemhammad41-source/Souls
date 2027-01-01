import * as T from 'three';
import {
  applyFoeHpDamageCore,
  ApplyFoeHpDamageOptions,
  resetSweepTracker,
  SimTimerScheduler,
  resolveAbductionProjectileAction,
} from './combat/combatIntegrity';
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
} from './narrative/narrative';
import { createWorld, V, clamp, SHR, BUSH, DOJO_ARENA, regionAt, waterAt, groundY, ClimbZone } from './world/world';
import {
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
  isPlayerInTallGrass,
  WallHugTarget,
} from './enemies/stealthAndAI';
import {
  EMBLEM_BANK_CAP,
  EMBLEM_PACK_PRICE,
  EMBLEM_PACK_SIZE,
  EMBLEM_REST_FLOOR,
  canBuyEmblems,
  emblemRoom,
  fillCarriedPlan,
} from './skills/emblems';
import {
  STATUS_ORDER,
  createStatusState,
  resetStatusState,
  cureStatus,
} from './combat/statusEffects';
import {
  GUARD,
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
  CounterKind,
  TY,
  YARI,
  NITO,
  MoveKey,
  FoeMesh,
  poseAt,
  mir,
  glyph,
  swordMesh,
  blade,
  createSamurai,
} from './combat/combat';
import { ALL_MINI_BOSSES, MINI_BOSS_MAP, buildMiniBossModel, isMiniBoss } from './enemies/miniBosses';
import {
  MAIN_BOSSES,
  MAIN_BOSS_MAP,
  MAIN_BOSS_REQUIRED_SEALS,
  buildMainBossModel,
  countRegionalSeals,
  isMainBoss,
} from './enemies/mainBosses';
import {
  POST_BOSS_MINI_BOSSES,
  POST_BOSS_MAP,
  isPostBossMiniBoss,
  isMainBossDefeated,
  isPostBossEncounterDefeated,
  canPostBossEncounterSpawn,
  recordMainBossDefeated,
  markPostBossDefeated,
} from './enemies/postBossEncounters';
import {
  BossObservedAction,
  BossDecisionContext,
  getBossAIProfile,
  createBossCombatState,
  resetBossCombatState,
  observeBossPlayerAction,
  onBossInterrupt,
  onBossPhaseChange,
  onBossTargetLost,
  evaluateBossDefense,
  chooseBossCombo,
} from './enemies/bosses/bossCombatAI';
import {
  TAKESHI_ID,
  TAKESHI_PHASE_TRANSITION_DUR,
  TAKESHI_SMOKE_BLIND_DUR,
} from './enemies/bosses/takeshiAI';
import {
  GORO_ID,
  GORO_PHASE_TRANSITION_DUR,
  GORO_SMOKE_BLIND_DUR,
  getGoroFirecrackerMultipliers,
} from './enemies/bosses/goroAI';
import {
  KUROGANE_ID,
  KUROGANE_SHIELD_BREAK_DUR,
  KUROGANE_SMOKE_BLIND_DUR,
  advanceKuroganeShieldCracks,
} from './enemies/bosses/kuroganeAI';
import {
  SUIGETSU_ID,
  SUIGETSU_SMOKE_BLIND_DUR,
  SUIGETSU_FIRECRACKER_STUN_MUL,
  SUIGETSU_FIRECRACKER_PO_MUL,
  SUIGETSU_LIGHTNING_REVERSAL_PO_MUL,
} from './enemies/bosses/suigetsuAI';
import {
  KAIEN_ID,
  KAIEN_SMOKE_BLIND_DUR,
} from './enemies/bosses/kaienAI';
import {
  SHINOBU_ID,
  SHINOBU_SMOKE_BLIND_DUR,
  SHINOBU_FIRECRACKER_EXPOSE_MUL,
} from './enemies/bosses/shinobuAI';
import {
  HOMURA_ID,
  HOMURA_SMOKE_BLIND_DUR,
  HOMURA_QUENCH_POS,
} from './enemies/bosses/homuraAI';
import {
  HAYATE_ID,
  HAYATE_SMOKE_BLIND_DUR,
  HAYATE_FIRECRACKER_STARTLE_MUL,
  HAYATE_P3_BOLT_REV_PO_MUL,
  HAYATE_ARENA_MARGIN,
  stepHayateThunderExchange,
} from './enemies/bosses/hayateAI';
import {
  OBORO_ID,
  OBORO_SMOKE_BLIND_DUR,
  OBORO_REAPPEAR_EXPOSE_WINDOW,
  OBORO_FIRECRACKER_PIN_MUL,
  OBORO_TORCH_SPOTS,
  OBORO_TORCH_LIGHT_RAD,
  getTorchShadowVector,
  shouldOboroDisableVanish,
} from './enemies/bosses/oboroAI';
import {
  KAGE_ID,
  KAGE_ARENA,
  KAGE_SMOKE_BLIND_DUR,
  stepKageEclipseLightning,
  getKageBarrierArena,
} from './enemies/bosses/kageAI';
import { BAG, STOCK, LOOT, NAMES, RARE_WORLD_RELICS, createEconomyHelpers } from './skills/economy';
import {
  COMBAT_ART_MAP,
  CombatArtId,
  ART_MOVES,
  artLevel,
} from './skills/combatArts';
import {
  CombatArtsUnlockManager,
  isCombatArtUnlocked,
  claimBossCombatArtReward,
  sanitizeCombatArtSlots,
} from './skills/combatArtsUnlocks';
import {
  DragonFangTargetInfo,
  canStartCombatArtEmblemCheck,
  validateDragonFangStart,
} from './skills/combatArtsMechanics';
import {
  NINJUTSU_MAP,
  NinjutsuId,
  hasNinjutsu,
  activeNinjutsu,
  BLOODSMOKE_RAD,
  BLOODSMOKE_DUR,
  PUPPETEER_DUR,
  BESTOWAL_DUR,
  BESTOWAL_DMG_MUL,
  BESTOWAL_LIFESTEAL,
  isPointInSmokeZone,
  lineCrossesSmokeZone,
} from './skills/ninjutsu';
import {
  isNinjutsuUnlocked,
  recordNinjutsuDeathblow,
  claimBossNinjutsuReward,
  checkSecretNinjutsuProgress,
  getNinjutsuUIStatus,
} from './skills/ninjutsuUnlocks';
import { createDomHelpers, disposeOwned, escapeHtml } from './core/engineHelpers';
import { createSpecialHazardsController } from './combat/specialHazards';
import { createUpgradePanelsController } from './ui/upgradePanels';
import {
  PROSTHETIC_TOOLS,
  PROSTHETIC_FOLLOWUPS,
  ProstheticFormId,
  getActiveToolForm,
  toolFormCost,
} from './skills/prosthetics';
import {
  isToolUnlocked,
  getToolLockNote,
  claimBossToolReward,
} from './skills/prostheticUnlocks';
import { createNpcInstances, createMapController } from './world/mapAndNpcs';
import { createNarrativeUI } from './ui/uiModals';
import {
  REMATCH_BOSSES,
  RewardBundle,
  ensureTraining,
  formatArenaTime,
  gradeForTime,
} from './combat/training';
import { createDojoUI } from './ui/dojoUI';
import {
  getActiveSlot,
  readSlotSave,
  writeSlotSave,
  deleteSlotSave,
  summarizeSave,
  SaveSlotSummary,
} from './narrative/saveSlots';
import { GameSettings, loadSettings, BossWinPayload, EndingId } from './narrative/flowData';
import { checkSecretEndingProgress } from './narrative/storyData';
import { createAudioController } from './core/audioController';
import { createVfxController } from './core/vfxController';
import {
  cloneStatuses,
  createArenaController,
  type ArenaSession as ArenaSessionBase,
  type DojoPattern,
  type StorySnapshot,
} from './combat/arenaController';
import { createModalController } from './ui/modalController';
import { createHudController } from './ui/hudController';
import { createInputController } from './core/inputController';
import { createStatusController } from './combat/statusController';
import { createUmbrellaController } from './combat/umbrellaController';
import { createCombatActionsController } from './combat/combatActionsController';
import { createPlayerDefenseController } from './combat/playerDefenseController';
import { createFoeUpdateController } from './enemies/foeUpdateController';
import { createExplorationController } from './world/explorationController';
import { createTickController } from './core/tickController';
import { createFrameLoopController } from './core/frameLoopController';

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
    blocked,
    findLedge,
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
    rope,
    leaves,
    lp,
    lg,
  } = w;

  const activeSlot = options.slotId ?? getActiveSlot();
  const sv: SaveState = readSlotSave(activeSlot) ?? defaultSave();
  syncNarrativeMigration(sv);
  ensureTraining(sv);
  sanitizeCombatArtSlots(sv);
  if (!sv.lastRegion) sv.lastRegion = 'قرية أوكيبا';

  let titleMode = Boolean(options.startInTitle);
  let externalPause = false;
  let settings: GameSettings = options.initialSettings ? { ...options.initialSettings } : loadSettings();
  const audio = createAudioController(settings.volume / 100);
  let destroyed = false;

  const persist = () => {
    try {
      sv.lastRegion = arenaSession ? sv.lastRegion || 'قرية أوكيبا' : regionAt(P.position.x, P.position.z).n;
    } catch {
      // before P is created
    }
    writeSlotSave(activeSlot, sv);
  };
  persist();

  const eco = createEconomyHelpers(sv);
  const { has, qty, gain, beads, seeds, power0, maxSp, points, needText, canUp, payUp, keyItemsList, dropsFor, aidChance } = eco;
  const hasMibu = () => sv.keys.includes('key_mibu_breath');

  const sam = createSamurai(w);
  const { P, pivot, torso, head, cape, L, A, kat, psw } = sam;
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

  // Sparks, Slash Wave & Lightning Bolt VFX
  const vfx = createVfxController({ scene: S, getPlayerYaw: () => P.rotation.y });
  const { emitParticles, spawnSlashWave, spawnLightningBolt } = vfx;

  let stop = 0;
  let shake = 0;
  let msgT = 0;
  const sound = audio.play;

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

  const burst = (v: T.Vector3, freq: number, pwr: number, col = 0xffd27a) => {
    emitParticles(v, col, 5);
    sound(freq, 0.18);
    stop = pwr;
    shake = pwr * 1.5;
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
  let simTime = 0;
  const tickOboroTorches = (dt: number) => {
    const pulse = 0.88 + Math.sin(simTime * 14) * 0.16;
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
    foe('sam', 0, 366, 0, 306),
    foe('dual', -228, 240, -228, 168),
    foe('spear', 264, 204, 312, 204),
    foe('sam', -36, -666, 36, -666),
    foe('boss', 0, -810, undefined, undefined, 3.6),
    foe('sam', -144, -84, -144, -144),
    foe('sam', 264, 144, 312, 144),
    foe('spear', 252, -54),
    foe('oni', -84, 84),
    foe('sam', 0, 204, 0, 126),
    foe('spear', -126, -426, undefined, undefined, -3.0),
    foe('cap', -198, -72),
    foe('mnk', 192, -36),
    // Existing 5 Legacy Regional Mini-Bosses repositioned along Kagetsuro roads/terraces
    foe('mb_gate', 36, 402),
    foe('mb_bamboo', -276, 204),
    foe('mb_east', 102, 144),
    foe('mb_temple', 330, -144, undefined, undefined, 3.0),
    foe('mb_north', 312, -426, undefined, undefined, 7.0),
    // Existing 6 Rare Strong Enemies
    foe('rare_village', -84, 342),
    foe('rare_ruins', -264, -192),
    foe('rare_bamboo_shrine', -318, 102),
    foe('rare_mist_peak', 402, -498, undefined, undefined, 7.0),
    foe('rare_crypt', -264, -486, undefined, undefined, -6.0),
    foe('rare_oni_hollow', -116, 66),
    // Underwater Enemies & Offshore Island Guardian
    foe('uw_kelpie', -252, 216, -246, 180, -2.8),
    foe('uw_kelpie', 384, -96, 402, -108, -0.5),
    foe('uw_spirit', -546, 276, -528, 228, -3.2),
    foe('rare_grotto', -564, 120, undefined, undefined, 0.8),
    // 8 Unconventional Combat Archetypes across the 10 Kagetsuro Regions
    foe('armored_knight', 396, 174, undefined, undefined, 3.2),
    foe('armored_knight', -168, -678, undefined, undefined, 1.6),
    foe('archer_sniper', 234, 186),
    foe('archer_sniper', -114, -168),
    foe('archer_sniper', 366, -372, undefined, undefined, 7.0),
    foe('beast_wolf', -48, 222, -78, 180),
    foe('beast_wolf', -222, 288, -258, 258),
    foe('venom_viper', -204, 126, -168, 108),
    foe('venom_viper', 72, 102, 108, 78),
    foe('terror_wraith', -108, -456, undefined, undefined, -3.0),
    foe('terror_wraith', -204, -372, undefined, undefined, -3.8),
    foe('storm_caller', 294, -84, undefined, undefined, 3.0),
    foe('storm_caller', 378, -456, undefined, undefined, 7.0),
    foe('colossus_golem', 426, 126, undefined, undefined, 3.2),
    foe('iron_dancer', -426, 192),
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
  let ledge: ReturnType<typeof findLedge> = null;
  let ledgeCd = 0;
  let climb: { def: ClimbZone; y: number } | null = null;
  let climbCd = 0;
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
  let paused = false;
  let near_: import('./narrative/narrative').NpcDef | null = null;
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

  const statusCtrl = createStatusController({
    getEl: (id) => document.getElementById(id),
    setHidden: (el, hidden) => setHidden(el, hidden),
    getPlayer: () => me,
    getPlayerPos: () => P.position,
    getFoes: () => foes,
    isSwimming: () => swim,
    isDiving: () => dive,
    isArenaSession: () => !!arenaSession,
    getQuenchBaseY: () => qBaseY,
    qty: (id) => qty(id),
    hasRelic: (id) => hasRelic(id),
    burst: (pt, freq, pwr, col) => burst(pt, freq, pwr, col),
    emitParticles: (pt, col, count) => emitParticles(pt, col, count),
    spawnSlashWave: (pt, radius, col, alpha, tilt) => spawnSlashWave(pt, radius, col, alpha, tilt),
    spawnLightningBolt: (from, to, col) => spawnLightningBolt(from, to, col),
    sound: (freq, duration) => sound(freq, duration),
    say: (text, dur) => say(text, dur),
    die: (reason) => die(reason),
    broke: (u) => broke(u),
    addPo: (u, n) => addPo(u, n),
    applyFoeHpDamage: (f, rawDmg, opts) => applyFoeHpDamage(f, rawDmg, opts),
    dmg: (f, hpDmg, poDmg, hitFx) => dmg(f, hpDmg, poDmg, hitFx),
  });
  const { renderStatusBar, inflictPlayerStatus, inflictFoeStatus, updateStatuses, resetStatusSigs, resetEnemyStatusSig } = statusCtrl;

  const combatActionsCtrl = createCombatActionsController({
    getEl: (id) => document.getElementById(id),
    getSave: () => sv,
    getPlayer: () => me,
    getCurTool: () => cur,
    setCurTool: (idx) => {
      cur = idx;
    },
    isToolActive: () => !!tool,
    getHeight: () => h,
    getRoll: () => roll,
    getHeal: () => heal,
    getStamina: () => stam,
    getSpirit: () => spirit,
    isMoving: () => !!move,
    isOnLedgeOrClimb: () => !!(ledge || climb),
    isPaused: () => paused,
    isExternalPause: () => externalPause,
    isTitleMode: () => titleMode,
    isTraining: () => arenaSession?.mode === 'training',
    hasSkill: (id) => has(id),
    hasRelic: (id) => hasRelic(id),
    getGuardQ: () => guardQ,
    setGuardQ: (val) => {
      guardQ = val;
    },
    getActiveArtId: () => activeArtId(),
    tryUmbrellaSpinDeflect: () => umbrellaCtrl.trySpinDeflect(),
    releaseUmbrella: () => umbrellaCtrl.releaseUmbrella(),
    faceNearestTarget: () => {
      const e = target || near();
      if (e && e.position.distanceTo(P.position) < 20) face2(e);
    },
    setSneak: (v) => setSneak(v),
    useCombatArt: (opts) => useCombatArt(opts),
    flashSpDeny: (id) => flashSpDeny(id),
    burstPlayer: (freq, pwr, col) => burst(P.position.clone().setY(P.position.y + 1.0), freq, pwr, col),
    hud: () => hud(),
    persist: () => persist(),
    sound: (freq, duration) => sound(freq, duration),
    say: (text, dur) => say(text, dur),
  });
  const { guardDown, guardUp, swapNinjutsu, swapCombatArt, pressCombatArt, releaseCombatArt, releaseTool, swap } = combatActionsCtrl;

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

  const look = new T.Vector3(15, 1.6, 444);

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
    resetNinjutsuBuffSig();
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
    resetStatusSigs();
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

  const modalCtrl = createModalController({
    getEl: (id) => document.getElementById(id),
    getSettings: () => settings,
    setSettings: (next) => {
      settings = next;
    },
    setVolume: (vol01) => audio.setVolume(vol01),
    getExternalPause: () => externalPause,
    getPaused: () => paused,
    setPaused: (v) => setPaused(v),
    isTitleMode: () => titleMode,
    onPauseRequest: options.onPauseRequest,
    onFullscreenChanged: options.onFullscreenChanged,
    onSay: (text, dur) => say(text, dur),
    onDeleteActiveSave: () => {
      deleteSlotSave(activeSlot);
    },
    onReturnTitle: options.onReturnTitle,
  });
  const { closeAllPanels, hasAnyModalOpen, closeTopModal, applyUiStyle, bindUtilityButtons } = modalCtrl;
  let unbindUtilityButtons = () => {};

  const hudCtrl = createHudController({
    getEl: (id) => document.getElementById(id),
    getSave: () => sv,
    getCurTool: () => cur,
    getToolActive: () => !!tool,
    getHeight: () => h,
    getSpirit: () => spirit,
    isTraining: () => arenaSession?.mode === 'training',
    getActiveArtId: () => activeArtId(),
    getPlayer: () => ({
      umbrella: me.umbrella,
      abductionReady: me.abductionReady,
      spearPull: me.spearPull,
      sabimaruCombo: me.sabimaruCombo,
      raven: me.raven,
      ninjutsuReady: me.ninjutsuReady,
      bestowalBlade: me.bestowalBlade,
      x: P.position.x,
      y: P.position.y,
      z: P.position.z,
    }),
    setRigVisibility: (fn) => RIG.forEach((g, i) => (g.visible = fn(i))),
    getSmokeZones: () => smokeZones,
    getFoes: () => foes,
    syncEmblemHud: () => syncEmblemHud(),
  });
  const { hud, renderNinjutsuBuffs, resetNinjutsuBuffSig } = hudCtrl;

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
    paused = v || externalPause;
    if (paused) clearTouchInput();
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
    onTriggerCutscene: (sceneId) => triggerCutscene(sceneId),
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

  type ArenaSession = ArenaSessionBase<FoeMesh>;

  let arenaSession: ArenaSession | null = null;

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

  const grantRewardBundle = (r: RewardBundle) => {
    if (r.coin) sv.coin += r.coin;
    if (r.emblemBank) sv.emblemBank = Math.min(99, (sv.emblemBank || 0) + r.emblemBank);
    if (r.items) {
      for (const [id, n] of r.items) gain(id, n);
    }
    persist();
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
    resetStatusSigs();
  };

  const snapCameraToPlayer = () => {
    const p = P.position;
    const lookY = 1.6 + p.y;
    look.set(p.x, lookY, p.z);
    cd = dist;
    const cp = Math.cos(pitch);
    const camX = p.x + Math.sin(yaw) * cp * cd;
    const camZ = p.z + Math.cos(yaw) * cp * cd;
    const camMinY = groundYAt(camX, camZ) + 0.35;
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
    resetNinjutsuBuffSig();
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

  const restorePlayerFromSnapshot = (snap: StorySnapshot) => {
    simTimers.clearAll();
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
    resetNinjutsuBuffSig();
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
  };

  const clampPlayerToArenaBoundary = () => {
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
  };

  const maintainTrainingPlayer = () => {
    if (me.hp < me.max) me.hp = me.max;
    if (spirit < maxSp()) {
      spirit = maxSp();
      sv.emblems = spirit;
    }
  };

  const {
    syncDojoBar,
    enterArena,
    exitArena,
    retryArena,
    recordDrillEvent,
    updateArena,
  } = createArenaController<FoeMesh>({
    arenaX: ARENA_X,
    arenaZ: ARENA_Z,
    arenaR: ARENA_R,
    scene: S,
    player: P,
    foes,
    sv,
    $,
    getSession: () => arenaSession,
    setSession: (s) => { arenaSession = s; },
    getTarget: () => target,
    lock,
    clearOwnerTimers: (owner) => simTimers.clearOwner(owner),
    clearSpecialHazards: () => clearSpecialHazards(),
    clearArtWaves,
    spawnFoe: (type, x, z) => foe(type, x, z, undefined, undefined, 0),
    grantRewardBundle,
    persist,
    sound,
    say,
    panel,
    closeAllPanels,
    setPaused,
    hud: () => hud(),
    openDojo: (open) => dojoUI.openDojo(open),
    captureSnapshot,
    resetPlayerForArena,
    restoreSnapshot: restorePlayerFromSnapshot,
    clampPlayerBoundary: clampPlayerToArenaBoundary,
    maintainTrainingPlayer,
  });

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

  w.applyAtmosphere(sv.boss, isLightEnding(), false, regionAt(SHR[sv.s]?.x || 15, SHR[sv.s]?.z || 444).id);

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
  const umbrellaCtrl = createUmbrellaController({
    pivot,
    getPlayer: () => me,
    getPlayerPos: () => P.position,
    getForward: () => fwd(),
    getAimTarget: () => target || near(),
    isVisualBlocked: () => roll >= 0 || !!ledge || !!climb || swim,
    guardUp: () => guardUp(),
    strike: (kind) => strike(kind),
    hud: () => hud(),
    spawnSlashWave: (pt, radius, col, alpha, tilt) => spawnSlashWave(pt, radius, col, alpha, tilt),
    sound: (freq, duration) => sound(freq, duration),
  });
  const { closeUmbrella, executeProjectedForce } = umbrellaCtrl;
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
    resetNinjutsuBuffSig();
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
      simTimers.clearOwner(u);
      if (u.bossAI) onBossInterrupt(u.bossAI, 'lightning_reversal');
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
          spawnBoltStrike(aimFoe, tx, floorAt(tx, tz, P.position.y), tz, 2.85, 0.78);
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
          spawnBoltStrike(aimFoe, tx, floorAt(tx, tz, P.position.y), tz, 2.85, 0.78);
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
    if (u.lives === 1 && u.y.phase3HpPct && u.phase === 2 && !u.phase3Trig) {
      // Prevent a Life-2 posture deathblow from skipping Phase 3 on 2-life bosses (Kurogane, Shinobu, Homura)
      u.hp = Math.max(1, Math.round(u.y.hp * u.y.phase3HpPct));
      u.po = 0;
      u.broken = 0;
      triggerMainBossPhase3(f);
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
      addWorldEvent(sv, 'defeat_cap', 'سقوط قائد الحرس رايدن', 'انهار دفاع حي كاغاريبي الشمالي.');
      if ((sv.q.spy_network || 0) === 1 && sv.storyItems.includes('guard_ledger')) {
        sv.qStage = { ...sv.qStage, spy_network: 3 };
      }
      say('ضربة قاضية: سقط قائد الحرس رايدن', 2.4);
    } else if (u.type === 'mnk') {
      unlockLore(sv, 'boss_raiden_jinkai');
      addWorldEvent(sv, 'defeat_mnk', 'سقوط الراهب جينكاي', 'استعدت صدى جرس معبد كاسومي.');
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

  const triggerMistRaven = (attacker: FoeMesh | null, _pt: T.Vector3, isLightning = false): boolean => {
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

  const { handleUmbrellaBlock, hitPlayer } = createPlayerDefenseController({
    P,
    getPlayer: () => me,
    simTimers,
    getHeight: () => h,
    getVy: () => vy,
    setVy: (v) => {
      vy = v;
    },
    getRoll: () => roll,
    getShake: () => shake,
    setShake: (v) => {
      shake = v;
    },
    isSwimming: () => swim,
    isDiving: () => dive,
    hasSkill: has,
    hasRelic,
    say,
    sound,
    burst,
    spawnSlashWave,
    spawnLightningBolt,
    addPo: (target, n) => addPo(target as typeof me | FoeMesh['u'], n),
    broke,
    die,
    face2,
    isBlocked: blocked,
    guardUp,
    closeUmbrella,
    hud,
    registerDeflectChain,
    opening,
    catchLightning,
    triggerMistRaven,
    isBossPhaseTransitionActive,
    inflictPlayerStatus,
    recordDrillEvent,
    observeCombatPattern,
  });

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
      simTimers.clearOwner(u);
      if (u.bossAI) onBossInterrupt(u.bossAI, 'iron_fortress_break');
      u.hurt = Math.max(u.hurt, 0.85);
      addPo(u, 28 * y.pm);
      burst(pt, 1400, 0.12, 0xff9a38);
      sound(260, 0.22);
      say('⚔ حطّمت وقفة الحصن الحديدي!', 1.15);
    }
    if (u.a && u.a.t < u.a.k.w && !k.counter && !sweepPunish && u.shock <= 0 && u.broken <= 0) {
      const ak = u.a.k;
      const spCfg: { match: boolean; col: number; fem?: boolean } | null =
        u.type === TAKESHI_ID && ak.isTakeshiSpecial
          ? { match: true, col: 0xff9ab6 }
          : u.type === GORO_ID && ak.isGoroSpecial
            ? { match: true, col: 0xffaa44 }
            : u.type === KUROGANE_ID && ak.isKuroganeSpecial
              ? { match: true, col: 0xff8030 }
              : u.type === SUIGETSU_ID && ak.isSuigetsuSpecial
                ? { match: true, col: 0xb858ff }
                : u.type === KAIEN_ID && ak.isKaienSpecial
                  ? { match: true, col: 0x42e0c4 }
                  : u.type === SHINOBU_ID && ak.isShinobuSpecial
                    ? { match: true, col: 0x52e86a, fem: true }
                    : u.type === HOMURA_ID && ak.isHomuraSpecial
                      ? { match: true, col: 0xff6218 }
                      : u.type === HAYATE_ID && ak.isHayateSpecial
                        ? { match: true, col: 0x7ae8ff }
                        : u.type === OBORO_ID && ak.isOboroSpecial
                          ? { match: true, col: 0xc864ff }
                          : u.type === KAGE_ID && ak.isKageSpecial
                            ? { match: true, col: 0xff4238 }
                            : null;
      if (spCfg) {
        // Protocol §6.9: During a boss Special windup, frontal light hits do NOT interrupt.
        // Only a backstab (!isFrontHit), heavy/Art/noBounce breaker, or Firecracker breaks the windup.
        const isHeavyBreaker = !!k.heavy || !!a.artId || !!a.noBounce;
        if (isFrontHit && !isHeavyBreaker) {
          applyFoeHpDamage(f, k.dm * power() * 0.45 * vulnMul * flameHitBonus, {
            applyVuln: false,
            afterHpChange: () => {
              addPo(u, k.po * y.pm * power() * 0.4);
              burst(pt, 1450, 0.05, spCfg.col);
              say(
                spCfg.fem
                  ? '⚔ تحضير هجمة خاصة! التفّ خلفها أو اضرب بثقيل لمقاطعتها!'
                  : '⚔ تحضير هجمة خاصة! التفّ خلفه أو اضرب بثقيل لمقاطعته!',
                0.9
              );
            },
          });
          return;
        }
        u.a = null;
        u.queue = [];
        if (u.type === GORO_ID) u.goroChargeYaw = undefined;
        simTimers.clearOwner(u);
        if (u.bossAI) onBossInterrupt(u.bossAI, 'special_interrupt');
        u.hurt = Math.max(u.hurt, 0.65);
        addPo(u, 22 * y.pm);
        burst(pt, 1750, 0.1, 0xffd258);
        say('⚔ قاطعت الهجمة الخاصة!', 1.0);
      }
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
        if (bDef.counterComboId && !u.a && !inRecovery && !kanaboPunish && u.po < 100 && !chipPhaseChanged) {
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

  function sense(f: FoeMesh, dt: number, d: number, _to: number) {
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
    getFloorY: (x, z, refY) => floorAt(x, z, refY ?? P.position.y),
    die,
  });

  const { updateFoe } = createFoeUpdateController({
    P,
    getPlayer: () => me,
    getFoes: () => foes,
    getArenaSession: () => arenaSession,
    getAntiAirVictim: () => antiAirVictim,
    getSimTime: () => simTime,
    simTimers,
    getHeight: () => h,
    getRoll: () => roll,
    setRoll: (r) => {
      roll = r;
    },
    getRollDir: () => ({ rx, rz }),
    getShake: () => shake,
    setShake: (v) => {
      shake = v;
    },
    signs: {
      DANGER,
      DANGER_SLAM,
      DANGER_SWEEP,
      DANGER_THRUST,
      THUNDER,
      ALERT,
      QUEST,
      ALLY_SIGN,
      ANTI_AIR_SIGN,
    },
    sense,
    hitPlayer,
    dmg,
    addPo: (target, n) => addPo(target as typeof me | FoeMesh['u'], n),
    broke,
    die,
    face2,
    opening,
    catchLightning,
    recordDrillEvent,
    setPhase,
    stepFoe,
    startAtk,
    sweep,
    busy,
    buildBossCtx,
    bossTac,
    hasShieldFor,
    hasSkill: has,
    isBlocked: blocked,
    floorAt: (x, z, refY) => floorAt(x, z, refY ?? P.position.y),
    lineCrossesSmoke,
    laterSim,
    tickOboroTorches,
    showOboroTorchShadowCues,
    setKageBarrierVisual,
    clampPlayerToKageBarrier,
    spawnShinobuShadowClones,
    spawnFoeShot,
    spawnFoeWave,
    spawnEmberZone,
    spawnBoltStrike,
    spawnSlashWave,
    spawnLightningBolt,
    burst,
    sound,
    say,
  });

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
        spawnVenomZone(cloudPt.x, floorAt(cloudPt.x, cloudPt.z, P.position.y), cloudPt.z, 2.7, 3.8);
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
      umbrellaCtrl.openUmbrella(form.id);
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
  const { getTreeTab, openTree, openProsth, bindUpgradeHandlers, unbindHandlers: unbindUpgradeHandlers } = createUpgradePanelsController({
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
        spawnSlashWave(P.position.clone().setZ(-751.2), 10.5, 0xff4238, 1.45);
        burst(P.position.clone().set(0, 5.2, -751.2), 1800, 0.24, 0xff7040);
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
        if (P.position.x > -135.5 && !sv.keys.includes('key_bamboo_seal')) {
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
  const hudUnbinders: Array<() => void> = [];
  const bindClick = (el: HTMLElement | null, handler: (e: MouseEvent) => void) => {
    if (!el) return;
    el.onclick = handler;
    hudUnbinders.push(() => {
      el.onclick = null;
    });
  };
  const canOpenHudPanel = () => !titleMode && !externalPause && !me.dead;
  const handleCrouchOrWallToggle = () => {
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
    hudUnbinders.push(() => {
      b.onpointerdown = null;
      b.onpointerup = null;
      b.onpointercancel = null;
      b.onlostpointercapture = null;
      b.classList.remove('pressed');
    });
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
  hudUnbinders.push(() => {
    cvs.onpointerdown = null;
    cvs.onpointermove = null;
    cvs.onpointerup = null;
    cvs.onpointercancel = null;
    cvs.onlostpointercapture = null;
  });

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
      handleCrouchOrWallToggle();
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

  bindClick($('pstat'), (e) => {
    const el = (e.target as HTMLElement).closest('[data-cure]') as HTMLElement | null;
    if (!el) return;
    const cureId = el.dataset.cure;
    if (cureId) consume(cureId);
  });

  bindClick($('bagb'), () => { if (canOpenHudPanel()) bag('use'); });
  bindClick($('sk'), () => { if (canOpenHudPanel()) openTree(Boolean($('tree').hidden)); });
  bindClick($('qlogb'), () => { if (canOpenHudPanel()) narUI.openQuestLog(Boolean($('qlog').hidden)); });
  bindClick($('loreb'), () => { if (canOpenHudPanel()) narUI.openLoreLog(Boolean($('lore').hidden)); });
  bindClick($('artb'), () => { if (canOpenHudPanel()) openTree(Boolean($('tree').hidden) || getTreeTab() !== 'التقنيات', 'التقنيات'); });
  bindClick($('prosthBtn'), () => { if (canOpenHudPanel()) openProsth(Boolean($('prosth').hidden)); });
  bindClick($('dojob'), () => {
    if (!canOpenHudPanel()) return;
    if (arenaSession) exitArena(true);
    else dojoUI.openDojo(Boolean($('dojo').hidden));
  });
  bindClick($('dojoClose'), () => dojoUI.openDojo(false));
  bindClick($('dojoRetry'), () => retryArena());
  bindClick($('dojoExit'), () => exitArena(false));
  bindClick($('dojoPatBtns'), (e) => {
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
  });
  bindClick($('trk'), () => {
    const actList = activeQuestIds();
    if (actList.length < 2) return;
    const idx = actList.indexOf(trackId || actList[0]);
    trackId = actList[(idx + 1) % actList.length];
  });

  applyUiStyle();
  unbindUtilityButtons = bindUtilityButtons();

  const scale = Math.min(devicePixelRatio, 1.4);
  const size = () => {
    R.setPixelRatio(scale * [1, 0.72, 0.5][q]);
    R.setSize(innerWidth, innerHeight);
    C.aspect = innerWidth / innerHeight;
    C.fov = C.aspect < 1 ? 72 : 58;
    C.updateProjectionMatrix();
  };
  const setQ = (n: number) => {
    q = n;
    moon.castShadow = !w.isSoftwareGl && q < 2;
    const sSize = q === 0 ? 1024 : 512;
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
  bindClick(qBtn, () => {
    manual = true;
    setQ((q + 1) % 3);
  });
  size();

  // Event listeners with clean teardown
  const inputCtrl = createInputController({
    getEl: (id) => document.getElementById(id),
    isTitleMode: () => titleMode,
    isPaused: () => paused,
    isExternalPause: () => externalPause,
    isDead: () => !!me.dead,
    hasAnyModalOpen,
    closeTopModal,
    setPaused: (v) => setPaused(v),
    onPauseRequest: options.onPauseRequest,
    adjustCameraDist: (delta) => {
      dist = clamp(dist + delta, 3, 10);
    },
    setKey: (code, down) => {
      keys[code] = down;
    },
    setJumpHeld: (held) => {
      jumpHeld = held;
    },
    queueJump: (sec) => {
      jumpQ = sec;
    },
    queueDodge: (sec) => {
      dodgeQ = sec;
    },
    setDiveHeld: (held) => {
      diveHeld = held;
    },
    openTree: (show, tab) => openTree(show, tab),
    getTreeTab: () => getTreeTab(),
    openProsth: (show, slot) => openProsth(show, slot),
    getCurTool: () => cur,
    setCurTool: (idx) => {
      cur = idx;
    },
    isToolActive: () => !!tool,
    openMap: (show) => mapCtrl.openMap(show),
    handleInventoryKey: () => {
      if (paused && !$('loot').hidden) {
        $('loot').hidden = true;
        setPaused(false);
      } else {
        bag('use');
      }
    },
    openQuestLog: (show) => narUI.openQuestLog(show),
    openLoreLog: (show) => narUI.openLoreLog(show),
    handleDojoKey: () => {
      if (arenaSession) exitArena(true);
      else dojoUI.openDojo(Boolean($('dojo').hidden));
    },
    toggleLock: () => toggleLock(),
    cycleLockTarget: () => {
      if (target) {
        const nxt = near(target, 1);
        if (nxt) lock(nxt);
      } else {
        toggleLock();
      }
    },
    drink: () => drink(),
    grapple: () => grapple(),
    interact: () => {
      if (act) useAct();
      else talk();
    },
    handleCrouchOrWallKey: handleCrouchOrWallToggle,
    useTool: () => useTool(),
    releaseTool: () => releaseTool(),
    pressCombatArt: () => pressCombatArt(),
    releaseCombatArt: () => releaseCombatArt(),
    swapCombatArt: () => swapCombatArt(),
    swapNinjutsu: () => swapNinjutsu(),
    swapTool: () => swap(),
    selectToolSlotFeedback: (idx) => {
      hud();
      sound(600, 0.06);
      const fm = getActiveToolForm(sv, idx);
      say(`${fm.name} (م${sv.lv[idx]} · ${toolFormCost(sv, fm)} أرواح)`, 0.8);
    },
    useQuickItem: () => consume(sv.quick),
    strike: (kind) => strike(kind),
    guardDown: () => guardDown(),
    guardUp: () => guardUp(),
    clearTouchInput: () => clearTouchInput(),
    suspendAudio: () => {
      audio.suspend();
    },
    unlockAudio: () => {
      audio.unlock();
    },
    persist: () => persist(),
    onResize: size,
  });
  inputCtrl.attach();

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

  const explorationCtrl = createExplorationController({
    $,
    setHidden,
    setText,
    P,
    sv,
    getPlayer: () => me,
    getFoes: () => foes,
    getArenaSession: () => arenaSession,
    getSimTime: () => simTime,
    getYaw: () => yaw,
    getRoll: () => roll,
    getDodgeQ: () => dodgeQ,
    getBase: () => base,
    setBase: (v) => {
      base = v;
    },
    getHeight: () => h,
    setHeight: (v) => {
      h = v;
    },
    getVy: () => vy,
    setVy: (v) => {
      vy = v;
    },
    getFallPeakY: () => fallPeakY,
    setFallPeakY: (v) => {
      fallPeakY = v;
    },
    getLand: () => land,
    setLand: (v) => {
      land = v;
    },
    setHeavyLand: (v) => {
      heavyLand = v;
    },
    setJumpStompDone: (v) => {
      jumpStompDone = v;
    },
    getShake: () => shake,
    setShake: (v) => {
      shake = v;
    },
    getMove: () => move,
    setMove: (m) => {
      move = m;
    },
    getLedge: () => ledge,
    getClimb: () => climb,
    isSwimming: () => swim,
    setSwimming: (v) => {
      swim = v;
    },
    setDiving: (v) => {
      dive = v;
    },
    getOxy: () => oxy,
    setOxy: (v) => {
      oxy = v;
    },
    getUwHazardCd: () => uwHazardCd,
    setUwHazardCd: (v) => {
      uwHazardCd = v;
    },
    getHeal: () => heal,
    setHeal: (v) => {
      heal = v;
    },
    getNearWall: () => nearWall,
    getTool: () => tool,
    setGp: (g) => {
      gp = g;
    },
    getAct: () => act,
    setAct: (a) => {
      act = a;
    },
    setNearNpc: (n) => {
      near_ = n;
    },
    getTrackId: () => trackId,
    w,
    collectedEmblemNodes,
    hasSkill: has,
    hasRelic,
    hasMibu,
    gain,
    gainEmblems,
    apply,
    hud,
    persist,
    sound,
    say,
    burst,
    emitParticles,
    spawnSlashWave,
    dmg,
    power,
    getAirDamageMul,
    inflictPlayerStatus,
    die,
    travel,
    triggerRegionCheck,
    triggerCutscene,
    activeQuestIds,
    getQuestState: narUI.qs,
    updateNpcInstances: (p, t, getQs) => npcMgr.updateNpcInstances(p, t, getQs),
  });

  const tickCtrl = createTickController({
    $,
    setHidden,
    setText,
    setPct,
    setCls,
    S,
    P,
    pivot,
    torso,
    kat,
    psw,
    pswBladeMat,
    bestowalAura,
    bestowalAuraMat,
    A,
    RIG,
    sv,
    getPlayer: () => me,
    getFoes: () => foes,
    getArenaSession: () => arenaSession,
    getSimTime: () => simTime,
    getHeight: () => h,
    setHeight: (v) => {
      h = v;
    },
    getVy: () => vy,
    setVy: (v) => {
      vy = v;
    },
    getRoll: () => roll,
    getYaw: () => yaw,
    getShake: () => shake,
    setShake: (v) => {
      shake = v;
    },
    setStam: (v) => {
      stam = v;
    },
    getTarget: () => target,
    getPrey: () => prey,
    setPrey: (f) => {
      prey = f;
    },
    getAntiAirVictim: () => antiAirVictim,
    setAntiAirVictim: (f) => {
      antiAirVictim = f;
    },
    getAct: () => act,
    getSpirit: () => spirit,
    getCurToolSlot: () => cur,
    getTool: () => tool,
    setTool: (t) => {
      tool = t;
    },
    getMove: () => move,
    getLedge: () => ledge,
    getClimb: () => climb,
    isSwimming: () => swim,
    isSneaking: () => sneak,
    isSprinting: () => sprint,
    getHeal: () => heal,
    getGuardQ: () => guardQ,
    setGuardQ: (v) => {
      guardQ = v;
    },
    getArtQ: () => artQ,
    setArtQ: (v) => {
      artQ = v;
    },
    getStrikeQ: () => strikeQ,
    setStrikeQ: (sq) => {
      strikeQ = sq;
    },
    getMsgT: () => msgT,
    setMsgT: (v) => {
      msgT = v;
    },
    shots,
    DUR,
    HIT,
    fl,
    fp3,
    fg,
    fireMat,
    glow,
    venomZones,
    updateUmbrellaVisual: (dt) => umbrellaCtrl.updateVisual(dt),
    closeUmbrella,
    guardDown,
    guardUp,
    useCombatArt,
    strike,
    effect,
    spawnArtWave,
    spawnSlashWave,
    spawnLightningBolt,
    igniteOboroTorchesNear,
    sweep,
    hitFoe,
    deathblow,
    dmg,
    addPo: (_target, n) => addPo(me, n),
    inflictPlayerStatus,
    inflictFoeStatus,
    die,
    respawn,
    face2,
    near,
    fwd,
    inFront,
    isBlocked: blocked,
    isHiddenFromFoes: hidden,
    isPuppeteerEligible,
    findPrey,
    findAntiAirTarget,
    toDragonFangTargetInfo,
    getDragonFangBounds,
    getAirDamageMul,
    bossTac,
    spendEmblems,
    syncEmblemHud,
    renderStatusBar,
    resetEnemyStatusSig,
    renderNinjutsuBuffs,
    recordDrillEvent,
    clampPlayerToKageBarrier,
    updateFoe,
    updateVfx: (dt) => vfx.update(dt),
    hasSkill: has,
    hasRelic,
    needText,
    qty,
    hud,
    sound,
    say,
    burst,
  });

  const frameLoop = createFrameLoopController({
    $,
    setHidden,
    setText,
    setPct,
    setCls,
    mountEl,
    R,
    S,
    C,
    moon,
    disc,
    leaves,
    lp,
    lg,
    P,
    pivot,
    torso,
    head,
    cape,
    kat,
    L,
    A,
    mark,
    look,
    pswBladeMat,
    w,
    coverWorldView,
    sv,
    keys,
    shots,
    pendingTimers,
    simTimers,
    getPlayer: () => me,
    getFoes: () => foes,
    getArenaSession: () => arenaSession,
    isDestroyed: () => destroyed,
    setDestroyed: (v) => {
      destroyed = v;
    },
    isTitleMode: () => titleMode,
    isPaused: () => paused,
    isExternalPause: () => externalPause,
    getStop: () => stop,
    setStop: (v) => {
      stop = v;
    },
    addSimTime: (dt) => {
      simTime += dt;
    },
    getJx: () => jx,
    getJy: () => jy,
    getYaw: () => yaw,
    setYaw: (v) => {
      yaw = v;
    },
    getPitch: () => pitch,
    setPitch: (v) => {
      pitch = v;
    },
    getDist: () => dist,
    getCd: () => cd,
    setCd: (v) => {
      cd = v;
    },
    getQuality: () => q,
    setQ,
    isManualQuality: () => manual,
    getTarget: () => target,
    lock,
    isSprinting: () => sprint,
    isSneaking: () => sneak,
    setSneak,
    isJumpHeld: () => jumpHeld,
    isDiveHeld: () => diveHeld,
    getRoll: () => roll,
    setRoll: (v) => {
      roll = v;
    },
    getRx: () => rx,
    setRx: (v) => {
      rx = v;
    },
    getRz: () => rz,
    setRz: (v) => {
      rz = v;
    },
    getCool: () => cool,
    setCool: (v) => {
      cool = v;
    },
    getVy: () => vy,
    setVy: (v) => {
      vy = v;
    },
    getVx: () => vx,
    setVx: (v) => {
      vx = v;
    },
    getVz: () => vz,
    setVz: (v) => {
      vz = v;
    },
    getHeight: () => h,
    setHeight: (v) => {
      h = v;
    },
    getBase: () => base,
    setBase: (v) => {
      base = v;
    },
    getLand: () => land,
    setLand: (v) => {
      land = v;
    },
    isHeavyLand: () => heavyLand,
    getStam: () => stam,
    setStam: (v) => {
      stam = v;
    },
    getRest: () => rest,
    setRest: (v) => {
      rest = v;
    },
    getJumpQ: () => jumpQ,
    setJumpQ: (v) => {
      jumpQ = v;
    },
    getDodgeQ: () => dodgeQ,
    setDodgeQ: (v) => {
      dodgeQ = v;
    },
    getHeal: () => heal,
    getMove: () => move,
    getTool: () => tool,
    setTool: (v) => {
      tool = v;
    },
    isSwimming: () => swim,
    setSwimming: (v) => {
      swim = v;
    },
    isDiving: () => dive,
    setDiving: (v) => {
      dive = v;
    },
    getOxy: () => oxy,
    setOxy: (v) => {
      oxy = v;
    },
    setFallPeakY: (v) => {
      fallPeakY = v;
    },
    isJumpStompDone: () => jumpStompDone,
    getWallJumpCd: () => wallJumpCd,
    setWallJumpCd: (v) => {
      wallJumpCd = v;
    },
    getNearWall: () => nearWall,
    setNearWall: (v) => {
      nearWall = v;
    },
    getNearHugWall: () => nearHugWall,
    setNearHugWall: (v) => {
      nearHugWall = v;
    },
    getWallHug: () => wallHug,
    getWallHugPull: () => wallHugPull,
    setWallHugPull: (v) => {
      wallHugPull = v;
    },
    getWallHugPeek: () => wallHugPeek,
    setWallHugPeek: (v) => {
      wallHugPeek = v;
    },
    getWallHugCd: () => wallHugCd,
    setWallHugCd: (v) => {
      wallHugCd = v;
    },
    getLedge: () => ledge,
    setLedge: (v) => {
      ledge = v;
    },
    getLedgeCd: () => ledgeCd,
    setLedgeCd: (v) => {
      ledgeCd = v;
    },
    getClimb: () => climb,
    setClimb: (v) => {
      climb = v;
    },
    getClimbCd: () => climbCd,
    setClimbCd: (v) => {
      climbCd = v;
    },
    wasCamUnderwater: () => wasCamUnderwater,
    setWasCamUnderwater: (v) => {
      wasCamUnderwater = v;
    },
    getShake: () => shake,
    setShake: (v) => {
      shake = v;
    },
    isLightEnding,
    hasSkill: has,
    hasRelic,
    hasMibu,
    qty,
    persist,
    hud,
    say,
    sound,
    burst,
    die,
    guardUp,
    closeUmbrella,
    detachWallHug,
    travel,
    doSweepKick,
    doHeadStomp,
    observeCombatPattern,
    observeBossAction,
    explore: explorationCtrl.explore,
    fightTick: tickCtrl.fightTick,
    updateArtWaves,
    updateSpecialFoes,
    updateArena,
    updateStatuses,
    stealthTick: tickCtrl.stealthTick,
    gearTick: tickCtrl.gearTick,
    questsTick: explorationCtrl.questsTick,
    mapTick: () => mapCtrl.mapTick(),
    clearSpecialHazards,
    clearArtWaves,
    disposeVfx: () => vfx.dispose(),
    disposeAudio: () => audio.dispose(),
    unbindUtilityButtons: () => {
      unbindUtilityButtons();
      unbindUpgradeHandlers();
      narUI.unbindHandlers();
      mapCtrl.unbindHandlers();
      while (hudUnbinders.length) hudUnbinders.pop()!();
    },
    disposeInput: () => inputCtrl.dispose(),
  });
  frameLoop.start();
  const dispose = frameLoop.dispose;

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
      frameLoop.resetPlaceBanner();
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
      if (arenaSession) {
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
  };
}
