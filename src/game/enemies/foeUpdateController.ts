import type * as T from 'three';
import { V, clamp, turn, groundY } from '../world/world';
import {
  GUARD,
  BLOCK,
  LOW,
  Pose,
  MoveKey,
  FoeMesh,
  mix,
  poseAt,
  mir,
  hold,
  blade,
  gap,
  axis,
  CounterKind,
} from '../combat/combat';
import { tryRegisterSweepJump, type SimTimerScheduler } from '../combat/combatIntegrity';
import { computeAdaptation, shouldTacticalRetreat } from './stealthAndAI';
import { MAIN_BOSS_MAP, type MainBossTactics } from './mainBosses';
import type { MiniBossTactics } from './miniBosses';
import {
  type BossDecisionContext,
  getBossAIProfile,
  getBossPhaseTuning,
  tickBossCombatState,
  onBossInterrupt,
  recordBossSwingOutcome,
  chooseBossCombo,
  chooseBossComboBranch,
  computeBossRecoveryCooldown,
  canFireLegacyBossRanged,
} from './bosses/bossCombatAI';
import {
  TAKESHI_ID,
  TAKESHI_CRIMSON_TEMPEST_COOLDOWN,
  TAKESHI_PERIL_MIN_GAP,
  TAKESHI_PHASE2_MIKIRI_PO_BONUS,
  TAKESHI_OPENER_FEINT_DELAY,
  chooseTakeshiPhase2Opening,
  selectTakeshiSpecial,
  selectTakeshiPerilous,
  shouldTakeshiPunishHeal,
  chooseTakeshiRetreatReaction,
  computeTakeshiRecoveryScale,
  pickTakeshiWindBladeAxis,
  getTakeshiWindPiercerBridge,
  getTakeshiDoubleToolPursuit,
  shouldTakeshiFakeSheath,
  shouldTakeshiDelayOpener,
} from './bosses/takeshiAI';
import {
  GORO_ID,
  GORO_WRATH_COMBO_COOLDOWN,
  GORO_KANABO_EMBED_DUR,
  GORO_PERIL_MIN_GAP,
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
} from './bosses/goroAI';
import {
  KUROGANE_ID,
  KUROGANE_FIVEFOLD_COMBO_COOLDOWN,
  KUROGANE_SHIELD_BREAK_DUR,
  KUROGANE_PERIL_MIN_GAP,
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
} from './bosses/kuroganeAI';
import {
  SUIGETSU_ID,
  SUIGETSU_PERIL_MIN_GAP,
  SUIGETSU_OPENER_FEINT_DELAY,
  SUIGETSU_SPECIAL_LINK_MIN_GAP,
  SUIGETSU_POST_BLINK_SAFETY,
  SUIGETSU_P3_ORB_COUNT,
  selectSuigetsuSpecial,
  getSuigetsuBellChimeCount,
  pickSuigetsuBlinkDest,
  getSuigetsuDoubleToolPursuit,
  shouldSuigetsuDelayOpener,
} from './bosses/suigetsuAI';
import {
  KAIEN_ID,
  KAIEN_PERIL_MIN_GAP,
  KAIEN_OPENER_FEINT_DELAY,
  KAIEN_SPECIAL_LINK_MIN_GAP,
  KAIEN_TIDE_WAVE_RAD_MUL,
  KAIEN_TIDE_WAVE_SPD_MUL,
  selectKaienSpecial,
  getKaienDoubleToolPursuit,
  shouldKaienDelayOpener,
  stepKaienTideCycle,
} from './bosses/kaienAI';
import {
  SHINOBU_ID,
  SHINOBU_PERIL_MIN_GAP,
  SHINOBU_OPENER_FEINT_DELAY,
  SHINOBU_SPECIAL_LINK_MIN_GAP,
  SHINOBU_MAX_RHYTHM_SHIFTS,
  SHINOBU_VANISH_EXPOSE_WINDOW,
  selectShinobuSpecial,
  pickShinobuBlinkDest,
  getShinobuDoubleToolPursuit,
  shouldShinobuDelayOpener,
} from './bosses/shinobuAI';
import {
  HOMURA_ID,
  HOMURA_PERIL_MIN_GAP,
  HOMURA_OPENER_FEINT_DELAY,
  HOMURA_SPECIAL_LINK_MIN_GAP,
  HOMURA_BLADE_COOL_DUR,
  HOMURA_EMBER_ZONE_DUR,
  HOMURA_EMBER_ZONE_RAD,
  selectHomuraSpecial,
  getHomuraDoubleToolPursuit,
  shouldHomuraDelayOpener,
  stepHomuraBladeHeat,
  clampHomuraArenaPoint,
} from './bosses/homuraAI';
import {
  HAYATE_ID,
  HAYATE_PERIL_MIN_GAP,
  HAYATE_OPENER_FEINT_DELAY,
  HAYATE_SPECIAL_LINK_MIN_GAP,
  HAYATE_P3_BOLT_DELAY_DUR,
  HAYATE_ARENA_MARGIN,
  selectHayateSpecial,
  getHayateDoubleToolPursuit,
  shouldHayateDelayOpener,
  clampHayateArenaPoint,
} from './bosses/hayateAI';
import {
  OBORO_ID,
  OBORO_PERIL_MIN_GAP,
  OBORO_OPENER_FEINT_DELAY,
  OBORO_SPECIAL_LINK_MIN_GAP,
  OBORO_P3_ORB_COUNT,
  OBORO_REAPPEAR_EXPOSE_WINDOW,
  selectOboroSpecial,
  pickOboroBlinkDest,
  getOboroDoubleToolPursuit,
  shouldOboroDelayOpener,
} from './bosses/oboroAI';
import {
  KAGE_ID,
  KAGE_PERIL_MIN_GAP,
  KAGE_OPENER_FEINT_DELAY,
  KAGE_SPECIAL_LINK_MIN_GAP,
  KAGE_MAX_EDGE_COMBOS,
  selectKageSpecial,
  selectKageMemorySignature,
  getKageDoubleToolPursuit,
  shouldKageDelayOpener,
} from './bosses/kageAI';
import type { ArenaSession } from '../combat/arenaController';
import type { CombatArtId } from '../skills/combatArts';

export interface FoeUpdatePlayerState {
  hp: number;
  po: number;
  stun: number;
  dead: number;
  blockTime: number;
  buffD: number;
  a: {
    k: MoveKey;
    t: number;
    prev: number;
    done?: boolean;
    artId?: CombatArtId;
    noBounce?: boolean;
  } | null;
  artSeq: unknown;
  artCharge: unknown;
  actAnim: { kind: 'mikiri' | 'sweep_kick' | 'anti_air' | 'head_stomp' | 'ninjutsu'; t: number; dur: number; target: FoeMesh } | null;
  sweepReady: { f: FoeMesh; t: number } | null;
  lastSweepAtk: object | null;
}

export interface FoeSignMaterials {
  DANGER: T.SpriteMaterial;
  DANGER_SLAM: T.SpriteMaterial;
  DANGER_SWEEP: T.SpriteMaterial;
  DANGER_THRUST: T.SpriteMaterial;
  THUNDER: T.SpriteMaterial;
  ALERT: T.SpriteMaterial;
  QUEST: T.SpriteMaterial;
  ALLY_SIGN: T.SpriteMaterial;
  ANTI_AIR_SIGN: T.SpriteMaterial;
}

export interface FoeUpdateControllerContext {
  P: T.Object3D;
  getPlayer: () => FoeUpdatePlayerState;
  getFoes: () => FoeMesh[];
  getArenaSession: () => ArenaSession<FoeMesh> | null;
  getAntiAirVictim: () => FoeMesh | null;
  getSimTime: () => number;
  simTimers: SimTimerScheduler;
  getHeight: () => number;
  getRoll: () => number;
  setRoll: (r: number) => void;
  getRollDir: () => { rx: number; rz: number };
  getShake: () => number;
  setShake: (v: number) => void;
  signs: FoeSignMaterials;
  sense: (f: FoeMesh, dt: number, d: number, to: number) => void;
  hitPlayer: (f: FoeMesh, a: { k: MoveKey; done?: boolean }, pt: T.Vector3) => void;
  dmg: (f: FoeMesh, hp: number, po: number, stop_: boolean, opts?: { fromAlly?: boolean; allowBroken?: boolean }) => void;
  addPo: (target: FoeUpdatePlayerState | FoeMesh['u'], n: number) => void;
  broke: (u: FoeMesh['u']) => void;
  die: (reason?: string) => void;
  face2: (f: FoeMesh) => void;
  opening: (f: FoeMesh, text: string, kind?: CounterKind) => void;
  catchLightning: (f: FoeMesh, a: { k: MoveKey; done?: boolean }, fromSakura?: boolean) => void;
  recordDrillEvent: (ev: 'parry' | 'mikiri' | 'sweep' | 'lightning' | 'art' | 'tool') => void;
  setPhase: (f: FoeMesh) => void;
  stepFoe: (f: FoeMesh, ang: number, distStep: number) => void;
  startAtk: (k: MoveKey) => { k: MoveKey; t: number; prev: number };
  sweep: (
    root: T.Object3D,
    a: { k: MoveKey; t: number; prev: number; done?: boolean },
    fn: (seg: [T.Vector3, T.Vector3]) => void,
    len?: [number, number],
    sw2?: T.Object3D | null
  ) => void;
  busy: (f: FoeMesh) => boolean;
  buildBossCtx: (f: FoeMesh, d: number, to: number) => BossDecisionContext;
  bossTac: (type: string) => MiniBossTactics | MainBossTactics | undefined;
  hasShieldFor: (u: FoeMesh['u']) => boolean;
  hasSkill: (id: string) => boolean;
  isBlocked: (x: number, z: number, r: number, y?: number) => boolean;
  floorAt: (x: number, z: number, refY?: number) => number;
  lineCrossesSmoke: (a: T.Vector3, b: T.Vector3) => boolean;
  laterSim: (fn: () => void, delaySec: number, owner?: unknown) => unknown;
  tickOboroTorches: (dt: number) => void;
  showOboroTorchShadowCues: (destX: number, destZ: number) => void;
  setKageBarrierVisual: (active: boolean) => void;
  clampPlayerToKageBarrier: () => void;
  spawnShinobuShadowClones: (cx: number, by: number, cz: number, targetX: number, targetZ: number) => void;
  spawnFoeShot: (
    kind: 'arrow' | 'orb' | 'flask' | 'cannon' | 'wind_blade' | 'wind_wave' | 'ground_wave' | 'pistol',
    src: FoeMesh,
    from: T.Vector3,
    vel: T.Vector3,
    dmgVal: number,
    life?: number,
    grav?: number,
    opts?: { axis?: 'horiz' | 'vert'; visual?: 'tessen' }
  ) => void;
  spawnFoeWave: (
    x: number,
    y: number,
    z: number,
    maxRad: number,
    spd: number,
    kind: 'slam' | 'slam_p2' | 'terror' | 'wind_ground',
    src?: FoeMesh | null
  ) => void;
  spawnEmberZone: (x: number, y: number, z: number, rad?: number, maxLife?: number) => void;
  spawnBoltStrike: (src: FoeMesh, x: number, y: number, z: number, rad?: number, dur?: number) => void;
  spawnSlashWave: (pos: T.Vector3, scale: number, col: number, yOff?: number, tiltX?: number) => void;
  spawnLightningBolt: (from: T.Vector3, to: T.Vector3, col?: number) => void;
  burst: (pt: T.Vector3, freq: number, pwr: number, col?: number) => void;
  sound: (freq: number, dur: number) => void;
  say: (text: string, dur?: number) => void;
}

export interface FoeUpdateController {
  updateFoe: (f: FoeMesh, dt: number) => void;
}

export function createFoeUpdateController(ctx: FoeUpdateControllerContext): FoeUpdateController {
  const {
    P,
    getPlayer,
    getFoes,
    getArenaSession,
    getAntiAirVictim,
    getSimTime,
    simTimers,
    getHeight,
    getRoll,
    setRoll,
    getRollDir,
    getShake,
    setShake,
    signs,
    sense,
    hitPlayer,
    dmg,
    addPo,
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
    floorAt,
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
  } = ctx;

  const {
    DANGER,
    DANGER_SLAM,
    DANGER_SWEEP,
    DANGER_THRUST,
    THUNDER,
    ALERT,
    QUEST,
    ALLY_SIGN,
    ANTI_AIR_SIGN,
  } = signs;

  const farPatrolAcc = new WeakMap<FoeMesh, number>();

  function updateFoe(f: FoeMesh, dt: number) {
    if (!f.visible) return;
    const me = getPlayer();
    const foes = getFoes();
    const arenaSession = getArenaSession();
    const antiAirVictim = getAntiAirVictim();
    const simTime = getSimTime();
    const h = getHeight();
    let roll = getRoll();
    const { rx, rz } = getRollDir();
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
      u.sign.scale.setScalar(0.85 + Math.sin(simTime * 10) * 0.08);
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
          const openingChoice = chooseTakeshiPhase2Opening(openCtx);
          if (openingChoice.isSpecial && openingChoice.specialId) {
            if (!u.specialCooldowns) u.specialCooldowns = {};
            u.specialCooldowns[openingChoice.specialId] =
              openingChoice.specialId === 'sp_crimson_wind_blade' ? 5.8 : 6.2;
            u.lastSpecialId = openingChoice.specialId;
          }
          u.lastWasPerilous = openingChoice.moves.some((m) => !!m.peril);
          u.a = startAtk(openingChoice.moves[0]);
          u.queue = openingChoice.moves.slice(1);
          if (u.bossAI) {
            u.bossAI.activeComboId = openingChoice.isSpecial ? null : openingChoice.id;
            u.bossAI.lastComboId = openingChoice.id;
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
            setShake(Math.max(getShake(), 0.36));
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
          const openingChoice = chooseGoroPhase2Opening(openCtx);
          if (openingChoice.isSpecial && openingChoice.specialId) {
            if (!u.specialCooldowns) u.specialCooldowns = {};
            u.specialCooldowns[openingChoice.specialId] =
              openingChoice.specialId === 'sp_colossus_charge' ? 6.8 : 7.2;
            u.lastSpecialId = openingChoice.specialId;
          }
          u.lastWasPerilous = openingChoice.moves.some((m) => !!m.peril);
          u.a = startAtk(openingChoice.moves[0]);
          u.queue = openingChoice.moves.slice(1);
          if (u.bossAI) {
            u.bossAI.activeComboId = openingChoice.isSpecial ? null : openingChoice.id;
            u.bossAI.lastComboId = openingChoice.id;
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
      // Enforce strict weapon separation: pistolMesh is ONLY visible during an active, unblocked pistolShot in Phase 3
      const pistolWaveBlocked = (u.kuroganeWavePistolCd || 0) > 0;
      const firingPistolNow = !!(
        u.phase >= 3 &&
        u.a &&
        u.a.k.pistolShot &&
        !pistolWaveBlocked &&
        u.hurt <= 0 &&
        u.broken <= 0 &&
        u.shock <= 0
      );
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
        mat.emissiveIntensity = 2.6 + Math.sin(simTime * 25) * 0.8;
      } else {
        mat.emissive.setHex(0x8a2200);
        mat.emissiveIntensity = 0.7;
      }
    }
    if (u.haloMesh) u.haloMesh.rotation.z += dt * (u.st === 'chase' ? 2.4 : 0.8);
    if (u.beadsGroup) u.beadsGroup.rotation.y += dt * (u.aimKind === 'bolt' ? 7.5 : 1.9);
    if (u.aimLine) u.aimLine.visible = false;
    if ((u.jumpY && u.jumpY > 0) || (u.jumpVy && u.jumpVy !== 0)) {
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
              const sv = V(Math.sin(baseYaw + off), (aimVec.y / (d || 1)) * 0.4, Math.cos(baseYaw + off))
                .normalize()
                .multiplyScalar(12.5);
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
                const curvedDir = baseDir
                  .clone()
                  .applyAxisAngle(upAxis, yawOffsets[oi] ?? 0)
                  .multiplyScalar(7.6);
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
              const curvedDir = aimVec
                .clone()
                .normalize()
                .applyAxisAngle(V(0, 1, 0), curveYaw)
                .multiplyScalar(7.4);
              spawnFoeShot('orb', f, from, curvedDir, 15, 4.2, 0);
              sound(310, 0.24);
              u.specialCd = mbCd ? cdBase : 3.6 + Math.random() * 1.1;
            } else if (u.type === SUIGETSU_ID && u.phase >= 3) {
              // Protocol §7.3: Phase 3 fires 3 staggered spirit orbs with slight lateral spread
              const baseDir = aimVec.clone().normalize();
              const yawOffsets = [-0.14, 0, 0.14];
              const upAxis = V(0, 1, 0);
              for (let oi = 0; oi < SUIGETSU_P3_ORB_COUNT; oi++) {
                const spreadDir = baseDir
                  .clone()
                  .applyAxisAngle(upAxis, yawOffsets[oi] ?? 0)
                  .multiplyScalar(7.2);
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
            spawnBoltStrike(f, P.position.x, floorAt(P.position.x, P.position.z, P.position.y), P.position.z, 2.75, boltDur);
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
            spawnFoeWave(fp.x, fp.y, fp.z, 6.2, 7.6, 'wind_ground', f);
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
            spawnFoeWave(fp.x, fp.y, fp.z, isP2 ? 8.8 : 6.8, isP2 ? 8.6 : 7.4, isP2 ? 'slam_p2' : 'slam', f);
            burst(V(fp.x, fp.y + 0.4, fp.z), isP2 ? 120 : 88, isP2 ? 0.22 : 0.17, isP2 ? 0xff4c18 : 0xff7020);
            setShake(Math.max(getShake(), isP2 ? 0.36 : 0.26));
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
            setShake(Math.max(getShake(), 0.24));
            sound(185, 0.24);
          }
        }
        if (k.ironFortress && activeAtk.t < k.w + k.a && u.phase === 1) {
          u.kuroganeIronFortress = Math.max(u.kuroganeIronFortress || 0, 0.25);
        }
        if (k.pistolShot && u.phase >= 3 && activeAtk.prev < k.w + 0.02 && activeAtk.t >= k.w + 0.02) {
          activeAtk.done = true;
          const waveBlocked = u.type === KUROGANE_ID && (u.kuroganeWavePistolCd || 0) > 0;
          const smokeBlocked = lineCrossesSmoke(fp, P.position);
          const fromP = V(fp.x, fp.y + 1.32 * y.sc, fp.z);
          if (!smokeBlocked && !waveBlocked) {
            const aimP = V(P.position.x - fromP.x, P.position.y + 1.08 - fromP.y, P.position.z - fromP.z);
            const dP = Math.hypot(aimP.x, aimP.z) || 1;
            const dirP = V(aimP.x / dP, clamp(aimP.y / dP, -0.22, 0.22), aimP.z / dP).normalize();
            // Linear, non-homing deflectable pistol shot — deflecting NEVER raises Kurogane's posture!
            spawnFoeShot('pistol', f, fromP, dirP.multiplyScalar(23.5), k.pistolDmg ?? k.dm, 1.35, 0);
            burst(fromP.clone().addScaledVector(dirP, 0.55), 1150, 0.08, 0xffd070);
            setShake(Math.max(getShake(), 0.16));
            sound(185, 0.14);
          } else if (smokeBlocked && !waveBlocked) {
            // Visible smoke-blocked misfire cue instead of a silent blank shot
            burst(fromP, 520, 0.05, 0x9aa4b0);
            sound(680, 0.06);
          }
        }
        if (k.flameWave && activeAtk.prev < k.w + 0.04 && activeAtk.t >= k.w + 0.04) {
          if (u.type === KUROGANE_ID) {
            u.kuroganeWavePistolCd = KUROGANE_WAVE_PISTOL_MIN_GAP;
          }
          if (k.flameWave === 'circular') {
            spawnFoeWave(fp.x, fp.y, fp.z, 7.6, 8.0, 'slam', f);
            burst(V(fp.x, fp.y + 0.4, fp.z), 120, 0.2, 0xff6e24);
            setShake(Math.max(getShake(), 0.3));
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
            setShake(Math.max(getShake(), 0.26));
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
          spawnFoeWave(fp.x, fp.y, fp.z, 9.5, 8.2, 'slam', f);
          burst(V(fp.x, fp.y + 0.4, fp.z), 90, 0.22, 0xff7020);
          setShake(0.36);
          u.ventOpen = 3.2;
          say('⚠ عملاق البرونز! اقفز فوق الموجة ثم اضرب صدره الساخن!', 1.2);
        } else if (bossTac(u.type)?.slamWave && k.peril === 1 && activeAtk.prev < k.w + 0.05 && activeAtk.t >= k.w + 0.05) {
          const isTideHigh = u.type === KAIEN_ID && (u.kaienTideActiveT || 0) > 0;
          const wRad = isTideHigh ? 8.8 * KAIEN_TIDE_WAVE_RAD_MUL : 8.8;
          const wSpd = isTideHigh ? 7.8 * KAIEN_TIDE_WAVE_SPD_MUL : 7.8;
          spawnFoeWave(fp.x, fp.y, fp.z, wRad, wSpd, 'slam', f);
          burst(V(fp.x, fp.y + 0.4, fp.z), isTideHigh ? 140 : 80, isTideHigh ? 0.22 : 0.18, isTideHigh ? 0x42e0c4 : 0xff7020);
          setShake(Math.max(getShake(), isTideHigh ? 0.34 : 0.28));
          if (u.type === HOMURA_ID && k.homuraEruption) {
            const pTarget = clampHomuraArenaPoint(P.position.x, P.position.z, arenaSession ? undefined : u.y.arena, 2.2);
            const offsets: [number, number][] = [
              [pTarget.x, pTarget.z],
              [pTarget.x + 3.2, pTarget.z - 2.6],
              [pTarget.x - 3.2, pTarget.z + 2.6],
            ];
            for (const [ox, oz] of offsets) {
              const cp = clampHomuraArenaPoint(ox, oz, arenaSession ? undefined : u.y.arena, 2.0);
              spawnEmberZone(cp.x, floorAt(cp.x, cp.z, fp.y), cp.z, HOMURA_EMBER_ZONE_RAD, HOMURA_EMBER_ZONE_DUR);
            }
            say('🌋 ثوران الأرض! تفادَ بقع الجمر المشتعلة!', 1.25);
          }
        } else if (bossTac(u.type)?.terrorWave && (k.peril === 1 || k.peril === 2) && activeAtk.prev < k.w + 0.05 && activeAtk.t >= k.w + 0.05) {
          spawnFoeWave(fp.x, fp.y, fp.z, 7.6, 5.8, 'terror', f);
          burst(V(fp.x, fp.y + 0.5, fp.z), 180, 0.15, 0xb858ff);
          sound(220, 0.26);
        }
        if (u.type === KAGE_ID && k.kageBarrierCast && activeAtk.prev < k.w + 0.04 && activeAtk.t >= k.w + 0.04 && !u.kageBarrierActive) {
          u.kageBarrierActive = true;
          setKageBarrierVisual(true);
          clampPlayerToKageBarrier();
          spawnFoeWave(fp.x, fp.y, fp.z, 9.2, 8.0, 'slam', f);
          burst(V(fp.x, fp.y + 0.6, fp.z), 1600, 0.16, 0xff2c38);
          setShake(Math.max(getShake(), 0.34));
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
          setRoll(-1);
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
              setShake(Math.max(getShake(), 0.24));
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
              simTimers.clearOwner(u);
              if (u.bossAI) onBossInterrupt(u.bossAI, 'homura_overheat');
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
            spawnFoeWave(fp.x, fp.y, fp.z, 7.6, 5.4, 'terror', f);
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
          u.aimKind = mbTac!.rangedKind;
          u.aimT = 0;
          u.aimDur = mbTac!.rangedKind === 'snipe' ? 1.0 : mbTac!.rangedKind === 'cannon' ? 1.05 : 0.62;
          if (mbTac!.rangedKind === 'cannon') say(`⚠ ${u.y.n} يُلقّم المدفع! اقفز أو صدّ القذيفة!`, 1.0);
          else if (mbTac!.rangedKind === 'snipe') say(`⚠ ${u.y.n} يسحب القوس العظيم!`, 0.95);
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
    u.sign.scale.setScalar(isAA ? 1.15 + Math.sin(simTime * 30) * 0.18 : danger || u.aimKind ? 0.85 + Math.sin(simTime * 25) * 0.15 : 0.8);
    u.ph += mv * dt * (u.type === 'beast_wolf' ? 3.4 : 2.6);
    if (u.type === 'beast_wolf') {
      u.legs.forEach((l, i) => {
        const phase = i === 0 || i === 3 ? 0 : Math.PI;
        l.rotation.x = u.jumpY ? (i < 2 ? -0.9 : 0.9) : mv ? Math.sin(u.ph + phase) * 0.85 : 0;
      });
      if (u.tailMesh) u.tailMesh.rotation.y = Math.sin(simTime * 10) * (u.st === 'chase' ? 0.3 : 0.12);
      if (u.headMesh) u.headMesh.rotation.x = u.jumpY ? -0.35 : 0;
    } else if (u.type !== 'terror_wraith') {
      u.legs.forEach((l, i) => (l.rotation.x = mv ? Math.sin(u.ph + i * 3.14) * 0.6 : 0));
    }
    if (y.aquatic) {
      const seaFloor = groundY(fp.x, fp.z) + 0.25;
      const targetUy = u.st === 'chase' ? clamp(P.position.y, seaFloor, -1.25) : u.homeY + Math.sin(simTime * 2 + fp.x) * 0.25;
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

  return {
    updateFoe,
  };
}
