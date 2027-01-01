import type * as T from 'three';
import { V, ease, clamp, SHR, type WorldCtx } from './world';
import type { FoeMesh } from '../combat/combat';
import { COMBAT_ART_MAP, type CombatArtId } from '../skills/combatArts';
import { resetSweepTracker } from '../combat/combatIntegrity';
import type { StatusKind, StatusState } from '../combat/statusEffects';
import type { ArenaSession } from '../combat/arenaController';
import { RARE_WORLD_RELICS } from '../skills/economy';
import { IDOL_DEFS } from './exploration';
import { claimScrollCombatArtReward } from '../skills/combatArtsUnlocks';
import { MAIN_BOSS_REQUIRED_SEALS, countRegionalSeals } from '../enemies/mainBosses';
import { checkSecretEndingProgress } from '../narrative/storyData';
import {
  QUESTS,
  type SaveState,
  type NpcDef,
  unlockLore,
  addWorldEvent,
} from '../narrative/narrative';

export interface ExplorationMoveState {
  a: T.Vector3;
  b: T.Vector3;
  t: number;
  d: number;
  arc: number;
}

export interface ExplorationActState {
  i?: number;
  door?: number;
  chestId?: string;
  lockGate?: string;
  shortcut?: string;
}

export interface ExplorationPlayerState {
  hp: number;
  max: number;
  stun: number;
  dead: number;
  inv: number;
  block: boolean;
  airStep: number;
  a: {
    artId?: CombatArtId;
    plungeSlam?: boolean;
    shadowFall?: boolean;
    plungeDm?: number;
    plungePo?: number;
    aoe?: number;
    hitSet?: Set<FoeMesh>;
  } | null;
  sweepReady: { f: FoeMesh; t: number } | null;
  lastSweepAtk: object | null;
  shadowFallReady: unknown;
  lightning: unknown;
  statuses: StatusState;
}

export interface ExplorationControllerContext {
  $: (id: string) => HTMLElement;
  setHidden: (el: HTMLElement | null, hidden: boolean) => void;
  setText: (el: HTMLElement | null, text: string) => void;
  P: T.Object3D;
  sv: SaveState;
  getPlayer: () => ExplorationPlayerState;
  getFoes: () => FoeMesh[];
  getArenaSession: () => ArenaSession<FoeMesh> | null;
  getSimTime: () => number;
  getYaw: () => number;
  getRoll: () => number;
  getDodgeQ: () => number;
  getBase: () => number;
  setBase: (v: number) => void;
  getHeight: () => number;
  setHeight: (v: number) => void;
  getVy: () => number;
  setVy: (v: number) => void;
  getFallPeakY: () => number;
  setFallPeakY: (v: number) => void;
  getLand: () => number;
  setLand: (v: number) => void;
  setHeavyLand: (v: boolean) => void;
  setJumpStompDone: (v: boolean) => void;
  getShake: () => number;
  setShake: (v: number) => void;
  getMove: () => ExplorationMoveState | null;
  setMove: (m: ExplorationMoveState | null) => void;
  getLedge: () => unknown;
  getClimb: () => unknown;
  isSwimming: () => boolean;
  setSwimming: (v: boolean) => void;
  setDiving: (v: boolean) => void;
  getOxy: () => number;
  setOxy: (v: number) => void;
  getUwHazardCd: () => number;
  setUwHazardCd: (v: number) => void;
  getHeal: () => number;
  setHeal: (v: number) => void;
  getNearWall: () => { nx: number; nz: number } | null;
  getTool: () => { airSlam?: boolean } | null;
  setGp: (gp: { x: number; y: number; z: number } | null) => void;
  getAct: () => ExplorationActState | null;
  setAct: (act: ExplorationActState | null) => void;
  setNearNpc: (npc: NpcDef | null) => void;
  getTrackId: () => string | null;
  w: Pick<
    WorldCtx,
    | 'ITEMS'
    | 'CHEST_PICKUPS'
    | 'STORY_PICKUPS'
    | 'EMBLEM_PICKUPS'
    | 'QUEST_SPOT_MARKERS'
    | 'GRAP'
    | 'rope'
    | 'waterMeshes'
    | 'hazardMeshes'
    | 'plats'
    | 'floorAt'
    | 'waterAtAt'
  > & { blocked?: WorldCtx['blocked'] };
  collectedEmblemNodes: Set<string>;
  hasSkill: (id: string) => boolean;
  hasRelic: (id: string) => boolean;
  hasMibu: () => boolean;
  gain: (id: string, n: number) => void;
  gainEmblems: (n: number) => void;
  apply: () => void;
  hud: () => void;
  persist: () => void;
  sound: (freq: number, dur: number) => void;
  say: (text: string, dur?: number) => void;
  burst: (pt: T.Vector3, freq: number, pwr: number, col?: number) => void;
  emitParticles: (pt: T.Vector3, col: number, count?: number) => void;
  spawnSlashWave: (pos: T.Vector3, scale: number, col: number, yOff?: number, tiltX?: number) => void;
  dmg: (f: FoeMesh, hp: number, po: number, stop_: boolean) => void;
  power: () => number;
  getAirDamageMul: (isAir: boolean, kind: 'katana' | 'art' | 'tool') => number;
  inflictPlayerStatus: (kind: StatusKind, amount: number, opts?: { azure?: boolean; bypassWet?: boolean }) => void;
  die: (reason?: string) => void;
  travel: (x: number, y: number, z: number, d: number, arc: number) => void;
  triggerRegionCheck: () => void;
  triggerCutscene: (sceneId: string) => void;
  activeQuestIds: () => string[];
  getQuestState: (id: string) => number;
  updateNpcInstances: (p: T.Vector3, t: number, getQuestState: (id: string) => number) => NpcDef | null;
}

export interface ExplorationController {
  explore: (dt: number, m: number, dir: number) => void;
  questsTick: (t: number) => void;
}

export function createExplorationController(ctx: ExplorationControllerContext): ExplorationController {
  const {
    $,
    setHidden,
    setText,
    P,
    sv,
    getPlayer,
    getFoes,
    getArenaSession,
    getSimTime,
    getYaw,
    getRoll,
    getDodgeQ,
    getBase,
    setBase,
    getHeight,
    setHeight,
    getVy,
    setVy,
    getFallPeakY,
    setFallPeakY,
    setLand,
    setHeavyLand,
    setJumpStompDone,
    getShake,
    setShake,
    getMove,
    setMove,
    getLedge,
    getClimb,
    isSwimming,
    setSwimming,
    setDiving,
    getOxy,
    setOxy,
    getUwHazardCd,
    setUwHazardCd,
    getHeal,
    setHeal,
    getNearWall,
    getTool,
    setGp,
    getAct,
    setAct,
    setNearNpc,
    getTrackId,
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
    getQuestState,
    updateNpcInstances,
  } = ctx;

  function explore(dt: number, m: number, dir: number) {
    const me = getPlayer();
    const foes = getFoes();
    const arenaSession = getArenaSession();
    const simTime = getSimTime();
    const yaw = getYaw();
    const roll = getRoll();
    const dodgeQ = getDodgeQ();
    const move = getMove();
    const ledge = getLedge();
    const climb = getClimb();
    let swim = isSwimming();
    let h = getHeight();
    let vy = getVy();
    let base = getBase();
    let fallPeakY = getFallPeakY();
    const nearWall = getNearWall();
    const tool = getTool();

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
      if (w.rope.visible) {
        const a = w.rope.geometry.attributes.position as T.BufferAttribute;
        a.setXYZ(0, p.x, p.y + 1.4, p.z);
        a.needsUpdate = true;
      }
      if (t >= 1) {
        if (w.blocked && w.blocked(p.x, p.z, 0.35, p.y)) {
          const gySnap = w.floorAt(p.x, p.z, p.y + 0.8);
          if (gySnap > p.y - 0.1 && gySnap <= p.y + 0.8 && !w.blocked(p.x, p.z, 0.35, gySnap)) {
            p.y = gySnap;
          } else {
            const backDir = Math.atan2(v.a.x - v.b.x, v.a.z - v.b.z);
            let freed = false;
            for (const dist of [0.45, 0.9, 1.35, 1.8]) {
              for (let k = 0; k < 8; k++) {
                const ang = backDir + (k * Math.PI) / 4;
                const cx = v.b.x + Math.sin(ang) * dist;
                const cz = v.b.z + Math.cos(ang) * dist;
                const cy = w.floorAt(cx, cz, v.b.y + 0.5);
                const tryY = Math.abs(cy - v.b.y) <= 0.6 ? cy : v.b.y;
                if (!w.blocked(cx, cz, 0.35, tryY)) {
                  p.set(cx, tryY, cz);
                  freed = true;
                  break;
                }
              }
              if (freed) break;
            }
          }
        }
        base = p.y;
        fallPeakY = base;
        setMove(null);
        w.rope.visible = false;
        setLand(0.18);
        setHeavyLand(false);
      }
    } else if (!ledge && !climb && !swim) {
      const gy = w.floorAt(p.x, p.z, base + h);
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
        const wzLand = w.waterAtAt(p.x, p.z);
        if (wzLand && base + h < wzLand.y - 0.95) {
          // Splash into water with zero fall damage
          h = 0;
          swim = true;
          setSwimming(true);
          setDiving(false);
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
          setJumpStompDone(false);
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
            setShake(Math.max(getShake(), isAxe || (me.a?.plungePo || 0) >= 44 ? 0.32 : 0.22));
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
            setHeavyLand(true);
            setLand(0.55);
            burst(p.clone(), 160, 0.08, 0xc2b298);
            if (dropH > 7.5 && !me.inv) {
              let fDmg = Math.round((dropH - 7.0) * 6.5);
              if (roll >= 0 || me.block || dodgeQ > 0) fDmg = Math.round(fDmg * 0.45);
              me.hp -= fDmg;
              say(`سقوط عنيف من ارتفاع عالٍ! -${fDmg}`, 1.2);
              if (me.hp <= 0) die();
            }
          } else {
            setHeavyLand(false);
            setLand(0.18);
          }
        }
      } else {
        fallPeakY = base;
        const wzWalk = w.waterAtAt(p.x, p.z);
        if (wzWalk && base < wzWalk.y - 1.0) {
          swim = true;
          setSwimming(true);
          setDiving(false);
          p.y = wzWalk.y - 1.08;
          burst(V(p.x, wzWalk.y + 0.05, p.z), 280, 0.03, 0x6ce8ff);
        }
      }
      if (!swim) p.y = base + h;
      if (h && m && !swim) {
        const x = p.x + Math.sin(dir) * 0.7;
        const z = p.z + Math.cos(dir) * 0.7;
        const b = w.plats.find((pl) => x > pl[0] && x < pl[1] && z > pl[2] && z < pl[3] && pl[4] - p.y > 0.35 && pl[4] - p.y < 1.7);
        if (b) {
          P.rotation.y = dir;
          travel(x, b[4], z, 0.45, 0.25);
        }
      }
    }

    setHeight(h);
    setVy(vy);
    setBase(base);
    setFallPeakY(fallPeakY);

    // Water surface ripple & underwater hazards simulation
    if (!arenaSession) {
      const tNow = simTime;
      for (let idx = 0; idx < w.waterMeshes.length; idx++) {
        const wm = w.waterMeshes[idx];
        wm.mesh.position.y = wm.wz.y - 0.04 + Math.sin(tNow * 2.1 + idx * 1.4) * 0.025;
      }
      let uwHazardCd = Math.max(0, getUwHazardCd() - dt);
      for (let idx = 0; idx < w.hazardMeshes.length; idx++) {
        const { def, core } = w.hazardMeshes[idx];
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
            if (!hasMibu()) setOxy(Math.max(0, getOxy() - 15));
            setVy(Math.max(getVy(), 5.2));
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
            if (!hasMibu()) setOxy(Math.max(0, getOxy() - 10));
            uwHazardCd = 1.0;
            burst(p.clone().setY(p.y + 0.7), 160, 0.08, 0xc864ff);
            inflictPlayerStatus('poison', 62);
            say('أشواك بحرية سامة! -10', 1.0);
            if (me.hp <= 0) die();
          }
        }
      }
      setUwHazardCd(uwHazardCd);
    }

    const healNow = getHeal();
    if (healNow > 0) {
      const before = healNow;
      let nextHeal = healNow - dt;
      if (me.stun > 0 && !getMove()) nextHeal = 0;
      else if (before > 0.4 && nextHeal <= 0.4) {
        const poisonHealMul = me.statuses.poison.active > 0 ? 0.65 : 1;
        const baseHeal = (has('heal1') ? 80 : 50) + (hasRelic('mnk') ? 15 : 0);
        me.hp = Math.min(me.max, me.hp + Math.round(baseHeal * poisonHealMul));
        if (poisonHealMul < 1) say('التسمم قلّل مفعول القرعة!', 0.9);
        sound(880, 0.3);
      }
      setHeal(nextHeal);
    }
    for (const o of w.ITEMS) {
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
    for (const ch of w.CHEST_PICKUPS) {
      if (ch.orb.visible) ch.orb.rotation.y += dt * 2.5;
    }
    for (const ep of w.EMBLEM_PICKUPS) {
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
    for (const sp of w.STORY_PICKUPS) {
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
    let gpHit: { x: number; y: number; z: number; m: T.Mesh } | null = null;
    let best = 1.1;
    for (const g of w.GRAP) {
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
    setGp(gpHit);
    if (gpHit) gpHit.m.scale.setScalar(1.5);
    setHidden($('grap'), !gpHit || !!getMove());

    for (const qm of w.QUEST_SPOT_MARKERS) {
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
    const chestHit = w.CHEST_PICKUPS.find(
      (c) => !sv.chests.includes(c.def.id) && (p.x - c.def.x) ** 2 + (p.z - c.def.z) ** 2 < 6.25 && Math.abs(p.y - c.def.y) < 2.2
    );
    const nearMountainGate =
      !sv.keys.includes('opened_gate_tetsumori_kasumi') &&
      Math.abs(p.x - 336) < 13.0 &&
      Math.abs(p.z - 45) < 4.5 &&
      Math.abs(p.y - 3.2) < 1.8;
    const nearIcePass =
      !sv.keys.includes('opened_sc_yukitsume_tsukishiro') &&
      Math.abs(p.x - 354) < 11.5 &&
      Math.abs(p.z + 585) < 4.8 &&
      Math.abs(p.y - 7.0) < 2.0;
    const nearKokuenGate =
      !sv.keys.includes('opened_sc_kagaribi_kokuen') && Math.abs(p.x + 144) < 9.5 && Math.abs(p.z + 285) < 4.5;
    const nearKokuenRoyalDoor =
      !sv.keys.includes('opened_kokuen_royal_door') &&
      Math.abs(p.x + 126) < 11.5 &&
      Math.abs(p.z + 585) < 4.8 &&
      Math.abs(p.y + 3.0) < 2.2;
    const nearTsukishiroSealGate =
      !sv.keys.includes('opened_tsukishiro_seal_gate') &&
      Math.abs(p.x) < 38.0 &&
      Math.abs(p.z + 751.2) < 4.8 &&
      Math.abs(p.y - 3.6) < 2.4;
    const nearScAokibaTakehara =
      !sv.keys.includes('opened_sc_aokiba_takehara') && Math.abs(p.x + 135) < 4.5 && Math.abs(p.z - 354) < 7.5;
    const nearScTetsumoriKagaribi =
      !sv.keys.includes('opened_sc_tetsumori_kagaribi') &&
      Math.abs(p.x - 108) < 5.0 &&
      Math.abs(p.z - 24) < 8.5 &&
      Math.abs(p.y + 2.2) < 2.0;
    const nearScNamikageKagaribi =
      !sv.keys.includes('opened_sc_namikage_kagaribi') && Math.abs(p.x + 375) < 4.8 && Math.abs(p.z + 54) < 7.5;
    const nearSealEast =
      !sv.keys.includes('seal_kokuen_east') && Math.hypot(p.x - 54, p.z + 414) < 3.6 && Math.abs(p.y + 3.0) < 1.8;
    const nearSealWest =
      !sv.keys.includes('seal_kokuen_west') && Math.hypot(p.x + 258, p.z + 444) < 3.6 && Math.abs(p.y + 6.0) < 1.8;

    const act: ExplorationActState | null =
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
                              : !sv.door && p.x > 336.8 && p.x < 341.0 && Math.abs(p.z - 114) < 10.5 && p.y < 1.5
                                ? { door: 1 }
                                : null;
    setAct(act);
    const currentAct = getAct();
    const actEl = $('act');
    setHidden(actEl, !currentAct);
    if (currentAct) {
      const sealCount = countRegionalSeals(sv.keys || []);
      const actLabel = currentAct.chestId
        ? 'افتح الصندوق'
        : currentAct.lockGate === 'mountain_pass'
          ? sv.keys.includes('key_mountain_pass')
            ? 'افتح الممر الجبلي'
            : 'يتطلب مفتاح الممر الجبلي'
          : currentAct.lockGate === 'cliff'
            ? sv.keys.includes('key_cliff_gem')
              ? 'فعّل الممر الجليدي'
              : 'يتطلب جوهرة الممر الجليدي'
            : currentAct.lockGate === 'crypt'
              ? sv.keys.includes('key_north_crypt')
                ? 'افتح سراديب كوكوين'
                : 'يتطلب مفتاح السراديب'
              : currentAct.lockGate === 'kokuen_royal'
                ? sv.keys.includes('seal_kokuen_east') && sv.keys.includes('seal_kokuen_west')
                  ? 'افتح الباب الملكي الثقيل'
                  : 'باب مختوم بآليتين'
                : currentAct.lockGate === 'tsukishiro_seal'
                  ? sealCount >= MAIN_BOSS_REQUIRED_SEALS
                    ? 'كسر ختم القصر الإمبراطوري'
                    : `مختوم: اجمع أختام زعماء (${sealCount}/${MAIN_BOSS_REQUIRED_SEALS})`
                  : currentAct.shortcut === 'seal_east'
                    ? 'فعّل الختم الشرقي'
                    : currentAct.shortcut === 'seal_west'
                      ? 'فعّل الختم الغربي'
                      : currentAct.shortcut === 'sc_aokiba_takehara'
                        ? 'افتح ممر الجذور السري'
                        : currentAct.shortcut === 'sc_tetsumori_kagaribi'
                          ? 'افتح نفق القناة الحديدية'
                          : currentAct.shortcut === 'sc_namikage_kagaribi'
                            ? 'افتح نفق الكهف الساحلي'
                            : currentAct.door
                              ? 'افتح بوابة الحصن الداخلية'
                              : IDOL_DEFS[currentAct.i!]?.name || 'تمثال النحّات';
      setText(actEl, actLabel);
    }
    if (!sv.door && !currentAct && p.x < 335.2 && p.x > 331.0 && Math.abs(p.z - 114) < 10.5 && p.y < 1.5) say('تُفتح من الجهة الأخرى', 0.3);
  }

  let trkB: HTMLElement | null = null;
  let trkSpan: HTMLElement | null = null;
  let trkI: HTMLElement | null = null;
  let trkEm: HTMLElement | null = null;
  let trkRotLast = '';
  function questsTick(t: number) {
    const p = P.position;
    if (!sv.arr && p.z < -754 && p.y >= 3.0 && Math.abs(p.x) < 60) {
      sv.arr = true;
      if ((sv.q.main || 0) === 1 && (sv.qStage.main || 1) < 2) sv.qStage = { ...sv.qStage, main: 2 };
      addWorldEvent(sv, 'enter_court', 'دخول القصر الإمبراطوري', 'عبرت بوابات إمارة تسوكيشيرو الإمبراطورية نحو القصر الداخلي.');
      persist();
      say('وصلت إلى فناء القصر الإمبراطوري في تسوكيشيرو', 2);
    }
    if (getQuestState('ruins') === 1 && !sv.found && (p.x + 192) ** 2 + (p.z + 138) ** 2 < 25) {
      sv.found = true;
      if ((sv.qStage.ruins || 1) < 2) sv.qStage = { ...sv.qStage, ruins: 2 };
      persist();
      say('وجدت وشاح ميكو وسط رماد حي كاغاريبي', 3);
    }

    const nearNpc = updateNpcInstances(p, t, getQuestState);
    setNearNpc(nearNpc);
    const talkEl = $('talk');
    setHidden(talkEl, !nearNpc);
    if (nearNpc) setText(talkEl, `تحدّث: ${nearNpc.n}`);

    const list = activeQuestIds();
    const el = $('trk');
    if (!list.length || getArenaSession()) {
      setHidden(el, true);
      return;
    }
    setHidden(el, false);
    const trackId = getTrackId();
    const chosenId = trackId && list.includes(trackId) ? trackId : list[0];
    const qObj = QUESTS[chosenId];
    const [text, qx, qz] = qObj.goal(sv);
    const title = qObj.name + (list.length > 1 ? ' ⇄' : '');
    const yaw = getYaw();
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

  return {
    explore,
    questsTick,
  };
}
