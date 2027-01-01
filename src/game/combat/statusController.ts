import * as T from 'three';
import {
  STATUS_META,
  STATUS_ORDER,
  applyStatusBuildup,
  getEnemyResist,
  type StatusKind,
  type StatusState,
} from './statusEffects';
import type { FoeMesh } from './combat';
import { clamp, V } from '../world/world';
import { GORO_ID } from '../enemies/bosses/goroAI';
import { HOMURA_QUENCH_POS, HOMURA_QUENCH_RAD } from '../enemies/bosses/homuraAI';
import { escapeHtml } from '../core/engineHelpers';
import type { ApplyFoeHpDamageOptions } from './combatIntegrity';

export interface StatusPlayerState {
  dead: number;
  inv: number;
  hp: number;
  stun: number;
  a: unknown;
  umbrella: { formId?: string } | null;
  statuses: StatusState;
}

export interface StatusControllerContext {
  getEl: (id: string) => HTMLElement | null;
  setHidden: (el: HTMLElement | null | undefined, hidden: boolean) => void;
  getPlayer: () => StatusPlayerState;
  getPlayerPos: () => T.Vector3;
  getFoes: () => FoeMesh[];
  isSwimming: () => boolean;
  isDiving: () => boolean;
  isArenaSession: () => boolean;
  getQuenchBaseY: () => number;
  qty: (id: string) => number;
  hasRelic: (id: string) => boolean;
  burst: (pt: T.Vector3, freq: number, pwr: number, col?: number) => void;
  emitParticles: (pt: T.Vector3, col: number, count: number) => void;
  spawnSlashWave: (pt: T.Vector3, radius: number, col: number, alpha?: number, tilt?: number) => void;
  spawnLightningBolt: (from: T.Vector3, to: T.Vector3, col: number) => void;
  sound: (freq: number, duration: number) => void;
  say: (text: string, dur: number) => void;
  die: (reason: string) => void;
  broke: (u: FoeMesh['u']) => void;
  addPo: (u: FoeMesh['u'], n: number) => void;
  applyFoeHpDamage: (f: FoeMesh, rawDmg: number, opts?: ApplyFoeHpDamageOptions) => void;
  dmg: (f: FoeMesh, hpDmg: number, poDmg: number, hitFx: boolean) => void;
  nowMs?: () => number;
}

export interface StatusController {
  renderStatusBar: (el: HTMLElement | null, st: StatusState, isPlayer: boolean) => void;
  inflictPlayerStatus: (kind: StatusKind, amount: number, opts?: { azure?: boolean; bypassWet?: boolean }) => void;
  inflictFoeStatus: (f: FoeMesh, kind: StatusKind, amount: number, opts?: { azure?: boolean; forceShock?: boolean }) => void;
  updateStatuses: (dt: number) => void;
  resetStatusSigs: () => void;
  resetEnemyStatusSig: () => void;
}

export function createStatusController(ctx: StatusControllerContext): StatusController {
  let pStatSig = '';
  let eStatSig = '';
  let lastImmuneMsg = 0;

  const getNowMs = () => ctx.nowMs?.() ?? performance.now();

  const renderStatusBar = (el: HTMLElement | null, st: StatusState, isPlayer: boolean) => {
    if (!el) return;
    const htmlParts: string[] = [];
    for (const k of STATUS_ORDER) {
      const s = st[k];
      const meta = STATUS_META[k];
      const active = s.active > 0;
      const building = !active && s.buildup > 1;
      const hasBuff = isPlayer && !active && !building && s.resistBuff > 0;
      if (!active && !building && !hasBuff) continue;
      const pct = active
        ? clamp((s.active / Math.max(0.1, s.dur)) * 100, 0, 100)
        : hasBuff
          ? clamp((s.resistBuff / 25) * 100, 0, 100)
          : clamp(s.buildup, 0, 100);
      const label = active
        ? `${k === 'burn' && s.azure ? 'لهب مقدس' : meta.name} ${s.active.toFixed(1)}ث`
        : hasBuff
          ? `مقاومة ${meta.name} ${Math.ceil(s.resistBuff)}ث`
          : `${meta.name} ${Math.round(s.buildup)}%`;
      const canCure = isPlayer && (active || s.buildup >= 15) && ctx.qty(meta.cureItem) > 0;
      const col = k === 'burn' && s.azure ? '#62e8ff' : meta.color;
      htmlParts.push(
        `<div class="st-chip${active ? ' afflicted' : ''}${hasBuff ? ' buff' : ''}${canCure ? ' curable' : ''}" style="color:${col};background:${meta.bg}"${
          isPlayer ? ` data-cure="${escapeHtml(meta.cureItem)}"` : ''
        }><b>${escapeHtml(meta.kanji)}</b><small>${escapeHtml(label)}</small>${
          canCure ? `<button type="button" data-cure="${escapeHtml(meta.cureItem)}">علاج ${ctx.qty(meta.cureItem)}</button>` : ''
        }<em><i style="width:${pct.toFixed(0)}%;background:${col}"></i></em></div>`,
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
  };

  const inflictPlayerStatus = (
    kind: StatusKind,
    amount: number,
    opts?: { azure?: boolean; bypassWet?: boolean },
  ) => {
    const me = ctx.getPlayer();
    if (me.dead || me.inv > 0) return;
    if (kind === 'terror' && me.umbrella?.formId === 'umbrella_lilac') return;
    if (kind === 'burn' && ctx.isSwimming() && !opts?.bypassWet) {
      return;
    }
    const wetMul = kind === 'lightning' && (ctx.isSwimming() || ctx.isDiving()) ? 1.35 : 1;
    const hasRelic = ctx.hasRelic;
    const relicRes =
      (kind === 'terror'
        ? (hasRelic('terror_wraith') ? 0.7 : 1) * (hasRelic('mb_temple') ? 0.8 : 1) * (hasRelic('mboss_kokuen') ? 0.75 : 1)
        : 1) *
      (kind === 'lightning' ? (hasRelic('storm_caller') ? 0.75 : 1) * (hasRelic('mb_temple') ? 0.8 : 1) : 1) *
      (kind === 'poison' ? (hasRelic('mboss_namikage') ? 0.8 : 1) * (hasRelic('mboss_takehara') ? 0.7 : 1) : 1) *
      (kind === 'burn' ? (hasRelic('mboss_kagaribi') ? 0.75 : 1) : 1);
    const res = applyStatusBuildup(me.statuses, kind, amount * wetMul * relicRes, 1, { azure: opts?.azure });
    if (res.triggered) {
      const meta = STATUS_META[kind];
      const pPos = ctx.getPlayerPos();
      ctx.burst(
        pPos.clone().setY(pPos.y + 1.2),
        kind === 'lightning' ? 2100 : kind === 'terror' ? 95 : 220,
        0.1,
        meta.hex,
      );
      if (kind === 'terror') {
        ctx.say('怖 ابتلعك الرعب المميت!', 2.6);
        ctx.spawnSlashWave(pPos, 3.8, 0xc874ff, 1.0);
        ctx.sound(55, 0.8);
        me.hp = 0;
        ctx.die('ابتلعك الرعب القاتل (استخدم مُسكّن الرعب قبل امتلاء الشريط)');
        return;
      }
      if (kind === 'lightning') {
        me.stun = Math.max(me.stun, 0.8);
        me.a = null;
        ctx.spawnLightningBolt(pPos.clone().setY(pPos.y + 3.2), pPos.clone().setY(pPos.y + 0.9), 0x5ce8ff);
        ctx.say(`⚡ أُصبت بالصعق! (${meta.playerNote})`, 2.0);
      } else if (kind === 'burn') {
        ctx.say(`炎 أُصبت بالاحتراق! (${meta.playerNote})`, 2.0);
      } else if (kind === 'poison') {
        ctx.say(`毒 أُصبت بالتسمم! (${meta.playerNote})`, 2.0);
      }
    }
  };

  const inflictFoeStatus = (
    f: FoeMesh,
    kind: StatusKind,
    amount: number,
    opts?: { azure?: boolean; forceShock?: boolean },
  ) => {
    const u = f.u;
    if (u.dead) return;
    // Protocol §17.7: Prevent burning Goro during his Phase 2 transition cutscene
    if (u.type === GORO_ID && kind === 'burn' && u.phaseTransition) return;
    const isAzure = !!opts?.azure;
    const resist = opts?.forceShock
      ? Math.max(1, getEnemyResist(u.type, kind, isAzure))
      : getEnemyResist(u.type, kind, isAzure);
    if (resist <= 0) {
      const now = getNowMs();
      if (now - lastImmuneMsg > 1200) {
        lastImmuneMsg = now;
        ctx.say(`${u.y.n}: مناعة ضد ${STATUS_META[kind].name}!`, 1.0);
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
      ctx.burst(pt, kind === 'lightning' ? 2000 : kind === 'terror' ? 130 : 280, 0.1, STATUS_META[kind].hex);
      if (kind === 'burn') {
        u.burn = Math.max(u.burn || 0, u.statuses.burn.active);
        u.burnAzure = isAzure;
        const isBeast = u.type === 'oni' || u.type === 'mb_north' || u.type === 'rare_oni_hollow';
        if (isBeast || isAzure) {
          u.hurt = Math.max(u.hurt, isBeast ? 1.2 : 0.75);
          u.a = null;
          u.queue = [];
        }
        ctx.say(`炎 ${isAzure ? 'احتراق مقدس' : 'احتراق'} أصاب ${u.y.n}!`, 1.2);
      } else if (kind === 'poison') {
        ctx.say(`毒 تسمّم ${u.y.n}! ضعف هجومه -18٪`, 1.2);
      } else if (kind === 'terror') {
        ctx.spawnSlashWave(f.position, 3.0, 0xcc78ff, 1.0);
        ctx.sound(85, 0.5);
        if (!u.y.boss && u.hp <= u.y.hp * 0.45) {
          u.hp = 1;
          ctx.broke(u);
          ctx.say(`怖 صدمة الرعب سحقت روح ${u.y.n}!`, 1.6);
        } else {
          ctx.applyFoeHpDamage(f, u.y.hp * (u.y.boss ? 0.18 : 0.35), {
            applyVuln: false,
            allowBroken: true,
            afterHpChange: () => {
              ctx.addPo(u, (u.y.boss ? 42 : 65) * u.y.pm);
              u.hurt = Math.max(u.hurt, 1.1);
            },
          });
          ctx.say(`怖 الرعب زلزل روح ${u.y.n}!`, 1.4);
        }
      } else if (kind === 'lightning') {
        u.shock = Math.max(u.shock, u.y.boss ? 2.2 : 3.2);
        u.hurt = Math.max(u.hurt, 1.4);
        u.staggerKind = 'shock';
        u.a = null;
        u.queue = [];
        ctx.spawnLightningBolt(pt.clone().add(V(0, 2.2, 0)), pt, 0x5ce8ff);
        ctx.say(`⚡ ${u.y.n} مصعوق بالكامل! ضرر +25٪`, 1.3);
      }
    }
  };

  const updateStatuses = (dt: number) => {
    const me = ctx.getPlayer();
    const pPos = ctx.getPlayerPos();
    const swim = ctx.isSwimming();
    if (swim && me.statuses.burn.active > 0) {
      me.statuses.burn.active = 0;
      me.statuses.burn.buildup = 0;
      ctx.say('أطفأ الماء الاحتراق عنك!', 1.2);
      ctx.burst(pPos.clone().setY(pPos.y + 1.1), 400, 0.04, 0x9ce8ff);
    } else if (
      !ctx.isArenaSession() &&
      (me.statuses.burn.active > 0 || me.statuses.burn.buildup > 0) &&
      Math.hypot(pPos.x - HOMURA_QUENCH_POS[0], pPos.z - HOMURA_QUENCH_POS[2]) < HOMURA_QUENCH_RAD &&
      Math.abs(pPos.y - ctx.getQuenchBaseY()) < 1.6
    ) {
      me.statuses.burn.active = 0;
      me.statuses.burn.buildup = 0;
      ctx.say('💧 أطفأ حوض تبريد الحداد الاحتراق عنك!', 1.2);
      ctx.burst(pPos.clone().setY(pPos.y + 1.0), 540, 0.06, 0x72dcff);
      ctx.sound(460, 0.12);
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
              ctx.emitParticles(pPos.clone().setY(pPos.y + 1.1), s.azure ? 0x62e8ff : 0xff6a18, 3.2);
            }
          } else if (k === 'poison') {
            me.hp -= 2.8 * dt;
            if (s.tick <= 0) {
              s.tick = 0.45;
              ctx.emitParticles(pPos.clone().setY(pPos.y + 1.0), 0x6ee040, 2.5);
            }
          } else if (k === 'lightning') {
            me.hp -= 1.2 * dt;
            if (s.tick <= 0) {
              s.tick = 0.35;
              const bp = pPos.clone().setY(pPos.y + 1.2);
              ctx.spawnLightningBolt(
                bp,
                bp.clone().add(V((Math.random() - 0.5) * 0.8, 0.6, (Math.random() - 0.5) * 0.8)),
                0x5ce8ff,
              );
            }
          }
          if (me.hp <= 0) {
            ctx.die(
              k === 'burn'
                ? 'استُنزفت صحتك بفعل الاحتراق'
                : k === 'poison'
                  ? 'استُنزفت صحتك بفعل التسمم'
                  : 'قضى عليك الصعق الكهربائي',
            );
            break;
          }
        }
      } else if (s.buildup > 0) {
        const decay = STATUS_META[k].decayRate * (k === 'burn' && swim ? 3 : 1);
        s.buildup = Math.max(0, s.buildup - decay * dt);
      }
    }

    const stfxEl = ctx.getEl('stfx');
    let edgeKind: StatusKind | '' = '';
    if (me.statuses.terror.buildup >= 50) edgeKind = 'terror';
    else if (me.statuses.lightning.active > 0) edgeKind = 'lightning';
    else if (me.statuses.burn.active > 0) edgeKind = 'burn';
    else if (me.statuses.poison.active > 0) edgeKind = 'poison';
    ctx.setHidden(stfxEl, !edgeKind);
    if (stfxEl && stfxEl.className !== edgeKind) stfxEl.className = edgeKind;

    renderStatusBar(ctx.getEl('pstat'), me.statuses, true);

    for (const f of ctx.getFoes()) {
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
            ctx.dmg(f, (u.y.boss ? 2.6 : isBeast ? 7.2 : 4.8) * bRate * dt, (isAzure ? 6 : 1.5) * dt, false);
            u.burn = s.active;
            if (s.tick <= 0) {
              s.tick = 0.25;
              ctx.emitParticles(
                f.position.clone().setY(f.position.y + 1.15 * f.scale.y),
                isAzure ? 0x62e8ff : 0xff6a18,
                3.2,
              );
            }
          } else if (k === 'poison') {
            const pDmg = (u.y.boss ? 2.2 : 3.4) + u.y.hp * 0.012;
            ctx.dmg(f, pDmg * dt, 1.8 * dt, false);
            if (s.tick <= 0) {
              s.tick = 0.45;
              ctx.emitParticles(f.position.clone().setY(f.position.y + 1.15 * f.scale.y), 0x6ee040, 2.5);
            }
          } else if (k === 'lightning') {
            ctx.dmg(f, (u.y.boss ? 1.8 : 2.8) * dt, 2.5 * dt, false);
            if (s.tick <= 0) {
              s.tick = 0.35;
              const bp = f.position.clone().setY(f.position.y + 1.2 * f.scale.y);
              ctx.spawnLightningBolt(
                bp,
                bp.clone().add(V((Math.random() - 0.5) * 0.9, 0.65, (Math.random() - 0.5) * 0.9)),
                0x5ce8ff,
              );
            }
          }
        } else if (s.buildup > 0) {
          s.buildup = Math.max(0, s.buildup - STATUS_META[k].decayRate * 0.55 * dt);
        }
      }
    }
  };

  const resetStatusSigs = () => {
    pStatSig = '';
    eStatSig = '';
    const el = ctx.getEl('stfx');
    if (el) el.hidden = true;
  };

  const resetEnemyStatusSig = () => {
    eStatSig = '';
  };

  return {
    renderStatusBar,
    inflictPlayerStatus,
    inflictFoeStatus,
    updateStatuses,
    resetStatusSigs,
    resetEnemyStatusSig,
  };
}
