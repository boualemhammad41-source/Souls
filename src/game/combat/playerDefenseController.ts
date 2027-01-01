import type * as T from 'three';
import type { FoeMesh, MoveKey, CounterKind } from './combat';
import { ART_MOVES, type CombatArtId } from '../skills/combatArts';
import { tryRegisterSweepJump, type SimTimerScheduler } from './combatIntegrity';
import { getEnemyAttackStatus, type StatusKind, type StatusState } from './statusEffects';
import { onBossInterrupt, recordBossSwingOutcome } from '../enemies/bosses/bossCombatAI';
import { TAKESHI_ID, computeTakeshiSheathDeflectPoMul } from '../enemies/bosses/takeshiAI';
import { GORO_ID } from '../enemies/bosses/goroAI';
import { KUROGANE_ID } from '../enemies/bosses/kuroganeAI';
import { SUIGETSU_ID } from '../enemies/bosses/suigetsuAI';
import { KAIEN_ID } from '../enemies/bosses/kaienAI';
import { SHINOBU_ID, clampShinobuComboPoison } from '../enemies/bosses/shinobuAI';
import { HOMURA_ID, HOMURA_BLADE_COOL_DUR, stepHomuraBladeHeat } from '../enemies/bosses/homuraAI';
import { HAYATE_ID } from '../enemies/bosses/hayateAI';
import { OBORO_ID } from '../enemies/bosses/oboroAI';
import { KAGE_ID } from '../enemies/bosses/kageAI';
import type { ObservedPlayerAction } from '../enemies/stealthAndAI';
import type { ProstheticFormId } from '../skills/prosthetics';

export type UmbrellaBlockKind =
  | 'melee'
  | 'heavy'
  | 'peril1'
  | 'peril3'
  | 'peril4'
  | 'arrow'
  | 'orb'
  | 'flask'
  | 'slam'
  | 'slam_p2'
  | 'terror'
  | 'bolt'
  | 'cannon'
  | 'wind_blade'
  | 'wind_wave'
  | 'wind_ground'
  | 'ground_wave'
  | 'pistol';

export interface PlayerDefensePlayerState {
  hp: number;
  po: number;
  stun: number;
  dead: number;
  inv: number;
  calm: number;
  block: boolean;
  since: number;
  win: number;
  last: number;
  buffD: number;
  a: {
    k: MoveKey;
    t: number;
    prev: number;
    artId?: CombatArtId;
    artLv?: number;
    pierce?: number;
    noBounce?: boolean;
    hitSet?: Set<FoeMesh>;
  } | null;
  artSeq: unknown;
  artCharge: unknown;
  shadowFallReady: unknown;
  ninjutsuReady: unknown;
  sweepReady: { f: FoeMesh; t: number } | null;
  lastSweepAtk: object | null;
  mistStance: { t: number; dur: number; lv: number } | null;
  umbrella: {
    t: number;
    held: boolean;
    toggled: boolean;
    formId: ProstheticFormId;
    charges: number;
    spinCd: number;
  } | null;
  statuses: StatusState;
}

export interface PlayerDefenseControllerContext {
  P: T.Object3D;
  getPlayer: () => PlayerDefensePlayerState;
  simTimers: SimTimerScheduler;
  getHeight: () => number;
  getVy: () => number;
  setVy: (v: number) => void;
  getRoll: () => number;
  getShake: () => number;
  setShake: (v: number) => void;
  isSwimming: () => boolean;
  isDiving: () => boolean;
  hasSkill: (id: string) => boolean;
  hasRelic: (id: string) => boolean;
  say: (text: string, dur?: number) => void;
  sound: (freq: number, dur: number) => void;
  burst: (pt: T.Vector3, freq: number, pwr: number, col?: number) => void;
  spawnSlashWave: (pos: T.Vector3, scale: number, col: number, yOff?: number, tiltX?: number) => void;
  spawnLightningBolt: (from: T.Vector3, to: T.Vector3, col?: number) => void;
  addPo: (target: PlayerDefensePlayerState | FoeMesh['u'], n: number) => void;
  broke: (u: FoeMesh['u']) => void;
  die: (reason?: string) => void;
  face2: (f: FoeMesh) => void;
  isBlocked: (x: number, z: number, r: number, y?: number) => boolean;
  guardUp: () => void;
  closeUmbrella: (withPushback?: boolean) => void;
  hud: () => void;
  registerDeflectChain: (pt: T.Vector3, freqBase?: number) => number;
  opening: (f: FoeMesh, text: string, kind?: CounterKind) => void;
  catchLightning: (f: FoeMesh, a: { k: MoveKey; done?: boolean }, fromSakura?: boolean) => void;
  triggerMistRaven: (attacker: FoeMesh | null, pt: T.Vector3, isLightning?: boolean) => boolean;
  isBossPhaseTransitionActive: () => boolean;
  inflictPlayerStatus: (kind: StatusKind, amount: number, opts?: { azure?: boolean; bypassWet?: boolean }) => void;
  recordDrillEvent: (ev: 'parry' | 'mikiri' | 'sweep' | 'lightning' | 'art' | 'tool') => void;
  observeCombatPattern: (action: ObservedPlayerAction, focus?: FoeMesh | null, meta?: { toolId?: string; moveKey?: string }) => void;
}

export interface PlayerDefenseController {
  handleUmbrellaBlock: (
    attacker: FoeMesh | null,
    kind: UmbrellaBlockKind,
    pt: T.Vector3,
    dmgVal: number
  ) => 'reflect' | 'absorb' | 'none';
  hitPlayer: (f: FoeMesh, a: { k: MoveKey; done?: boolean }, pt: T.Vector3) => void;
}

export function createPlayerDefenseController(ctx: PlayerDefenseControllerContext): PlayerDefenseController {
  const {
    P,
    getPlayer,
    simTimers,
    getHeight,
    getVy,
    setVy,
    getRoll,
    getShake,
    setShake,
    isSwimming,
    isDiving,
    hasSkill: has,
    hasRelic,
    say,
    sound,
    burst,
    spawnSlashWave,
    spawnLightningBolt,
    addPo,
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
  } = ctx;

  const handleUmbrellaBlock = (
    attacker: FoeMesh | null,
    kind: UmbrellaBlockKind,
    pt: T.Vector3,
    dmgVal: number
  ): 'reflect' | 'absorb' | 'none' => {
    const me = getPlayer();
    if (!me.umbrella || me.dead) return 'none';
    const umb = me.umbrella;
    const fId = umb.formId;
    const isLilac = fId === 'umbrella_lilac';
    const isMagnet = fId === 'umbrella_magnet';
    const deflecting = me.since < me.win;
    const poMul = isMagnet ? 0.45 : isLilac ? 0.55 : 0.72;
    const checkUmbrellaPostureBreak = () => {
      if (me.po >= 100) {
        closeUmbrella(false);
        me.po = 55;
        me.stun = 1.4;
        guardUp();
        say('انكسر توازنك');
      }
    };
    // Perilous Slam/Sweep/Thrust attacks cannot be blocked by any umbrella; only Lilac absorbs lightning/terror.
    if (kind === 'peril1' || kind === 'peril3') {
      return 'none';
    }
    if (kind === 'peril4' || kind === 'bolt') {
      if (!isLilac) return 'none';
      me.hp -= dmgVal * 0.16;
      addPo(me, 10);
      umb.charges = Math.min(3, umb.charges + 1);
      burst(pt, 1650, 0.1, 0xc068ff);
      sound(1120, 0.16);
      say('مظلة الليلك امتصّت الصاعقة! (شحنة +1)', 0.9);
      checkUmbrellaPostureBreak();
      hud();
      return 'absorb';
    }
    if (kind === 'terror' && !isLilac) {
      return 'none';
    }
    if (kind === 'orb' && !isLilac) {
      addPo(me, (deflecting ? 12 : 20) * poMul);
      inflictPlayerStatus('terror', deflecting ? 18 : 30);
      burst(pt, 780, 0.06, 0xa050d0);
      sound(420, 0.09);
      say('المظلة العادية لا تعكس الرعب — استخدم مظلة الليلك!', 0.9);
      checkUmbrellaPostureBreak();
      hud();
      return 'absorb';
    }
    if ((kind === 'terror' || kind === 'orb') && isLilac) {
      umb.charges = Math.min(3, umb.charges + 1);
      burst(pt, 1520, 0.09, 0xc068ff);
      if (deflecting) {
        const ch = registerDeflectChain(pt, 1980);
        say(`صدّ الليلك! عُكست طاقة الرعب ×${ch}`, 0.95);
        hud();
        return kind === 'orb' ? 'reflect' : 'absorb';
      }
      say('مظلة الليلك صدّت الرعب! (شحنة +1)', 0.85);
      hud();
      return 'absorb';
    }
    if (deflecting) {
      const ch = registerDeflectChain(pt, isLilac ? 1960 : isMagnet ? 1920 : 1860);
      umb.charges = Math.min(3, umb.charges + 1);
      if (attacker && !attacker.u.dead) {
        addPo(attacker.u, (kind === 'heavy' ? 36 : 24) * attacker.u.y.pm);
        if (attacker.u.po >= 100) broke(attacker.u);
      }
      say(`صدّ المظلة ×${ch}! (اضغط هجوم للقوة المُسقطة ★${umb.charges})`, 0.95);
      hud();
      return kind === 'arrow' || kind === 'orb' || kind === 'cannon' ? 'reflect' : 'absorb';
    }
    const basePo = kind === 'slam' || kind === 'cannon' ? 28 : kind === 'heavy' ? 22 : kind === 'arrow' ? 10 : 14;
    addPo(me, basePo * poMul);
    umb.charges = Math.min(3, umb.charges + 1);
    if (kind === 'flask') inflictPlayerStatus('poison', 10);
    burst(pt, 780, 0.06, isLilac ? 0xc068ff : isMagnet ? 0x5aa8ff : 0xc0ccd8);
    sound(540, 0.09);
    checkUmbrellaPostureBreak();
    hud();
    return 'absorb';
  };

  function hitPlayer(f: FoeMesh, a: { k: MoveKey; done?: boolean }, pt: T.Vector3) {
    const me = getPlayer();
    const h = getHeight();
    const roll = getRoll();
    if (me.dead || me.inv > 0 || isBossPhaseTransitionActive()) return;
    const u = f.u;
    const k = a.k;
    if (triggerMistRaven(f, pt, k.peril === 4)) {
      a.done = true;
      return;
    }
    const front = Math.cos(Math.atan2(f.position.x - P.position.x, f.position.z - P.position.z) - P.rotation.y) > 0.3;
    if (me.umbrella && !k.oboroGrab && (!k.peril || k.peril === 4) && (front || me.umbrella.formId !== 'umbrella_base')) {
      const uKind = k.peril === 4 ? 'peril4' : k.heavy ? 'heavy' : 'melee';
      if (handleUmbrellaBlock(f, uKind, pt, k.dm) !== 'none') {
        a.done = true;
        return;
      }
    }
    if (me.mistStance && !k.oboroGrab && !k.peril) {
      const lv = me.mistStance.lv;
      a.done = true;
      me.mistStance = null;
      me.calm = 0;
      me.po = Math.max(0, me.po - 25);
      addPo(u, (44 + lv * 10) * u.y.pm);
      u.a = null;
      u.queue = [];
      simTimers.clearOwner(u);
      if (u.bossAI) onBossInterrupt(u.bossAI, 'mist_stance');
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
    if (
      roll > 0.08 &&
      roll < 0.7 &&
      k.peril !== 4 &&
      !(
        (u.type === TAKESHI_ID ||
          u.type === GORO_ID ||
          u.type === KUROGANE_ID ||
          u.type === SUIGETSU_ID ||
          u.type === KAIEN_ID ||
          u.type === SHINOBU_ID ||
          u.type === HOMURA_ID ||
          u.type === HAYATE_ID ||
          u.type === OBORO_ID ||
          u.type === KAGE_ID) &&
        k.peril === 2
      )
    )
      return;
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
            simTimers.clearOwner(u);
            if (u.bossAI) onBossInterrupt(u.bossAI, 'homura_overheat');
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
        if (airDeflect) setVy(Math.max(getVy(), 2.2));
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
      addPo(
        me,
        (k.heavy ? 40 : 20) *
          (has('def1') ? 0.75 : 1) *
          (hasRelic('cap') ? 0.88 : 1) *
          (hasRelic('mboss_tetsumori') ? 0.82 : 1) *
          (me.statuses.lightning.active > 0 ? 1.25 : 1)
      );
      if (u.type === HOMURA_ID) {
        const hStep = stepHomuraBladeHeat(u.homuraBladeHeat || 0, 8);
        u.homuraBladeHeat = hStep.heat;
        if (hStep.overheated) {
          u.homuraCoolTimer = HOMURA_BLADE_COOL_DUR;
          u.hurt = Math.max(u.hurt, HOMURA_BLADE_COOL_DUR);
          u.a = null;
          u.queue = [];
          simTimers.clearOwner(u);
          if (u.bossAI) onBossInterrupt(u.bossAI, 'homura_overheat');
          burst(f.position.clone().setY(f.position.y + 1.2 * u.y.sc), 1600, 0.14, 0xff7020);
          sound(118, 0.34);
          say('🔥 امتلأت حرارة النصل! هومورا يغرس سيفه للتبريد (2ث) — هاجمه الآن!', 1.8);
        }
      }
      if (u.bossAI) recordBossSwingOutcome(u.bossAI, 'blocked');
      if (atkStatus) {
        const leakScale = atkStatus.kind === 'terror' || atkStatus.kind === 'lightning' ? 0.45 : 0.25;
        inflictPlayerStatus(atkStatus.kind, atkStatus.amount * leakScale);
      }
      burst(pt, 700, 0.05);
    } else if (k.peril === 4) {
      const wetBolt = isSwimming() || isDiving() ? 1.35 : 1;
      const lmRes = (has('lightning_master') ? 0.65 : 1) * (hasRelic('storm_caller') ? 0.75 : 1) * (hasRelic('mb_temple') ? 0.8 : 1);
      me.hp -= k.dm * 1.15 * foePoisonWeak * playerVulnMul * wetBolt * lmRes * (has('def2') ? 0.85 : 1) * (hasRelic('mb_gate') ? 0.92 : 1) * (me.buffD > 0 ? 0.7 : 1);
      addPo(me, 28 * lmRes);
      if (h > 0.15) setVy(Math.min(getVy(), -5.8));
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
        setVy(Math.min(getVy(), -5.5));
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
        setShake(Math.max(getShake(), 0.32));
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

  return {
    handleUmbrellaBlock,
    hitPlayer,
  };
}
