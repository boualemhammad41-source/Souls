import * as T from 'three';
import { WorldCtx, REG, PATHS, SHR, WATER_ZONES, regionAt, turn } from './world';
import {
  NPCS,
  NpcDef,
  QUESTS,
  STORY_ITEMS,
  CHESTS,
  REGION_GOALS,
  getRegionProgress,
  SaveState,
  addWorldEvent,
  unlockLore,
} from '../narrative/narrative';
import {
  IDOL_DEFS,
  GRAPPLE_POINTS,
  SHORTCUT_DEFS,
  SECRET_QUEST_SPOTS,
  REGION_EXPLORATION,
} from './exploration';
import { FoeMesh, glyph } from '../combat/combat';
import { MAIN_BOSS_MAP, MAIN_BOSS_REQUIRED_SEALS, countRegionalSeals } from '../enemies/mainBosses';
import { POST_BOSS_MAP, isEncounterVisibleOnMap, isPostBossMiniBoss } from '../enemies/postBossEncounters';
import {
  drawMapMarker,
  MAP_MARKER_GROUPS,
  renderMapLegendHtml,
  type MapMarkerGroup,
  type MapMarkerId,
} from './mapMarkers';

export interface NpcInstance {
  def: NpcDef;
  g: T.Group;
  b: T.Group;
  sg: T.Sprite;
  x: number;
  y: number;
  z: number;
}

const FOG_CELL = 18;
const WORLD_X0 = -615;
const WORLD_Z0 = -885;
const WORLD_W = 1140;
const WORLD_H = 1410;

export function createNpcInstances(w: WorldCtx, sv: SaveState) {
  const GIVE = glyph('!', '#ffd23a');
  const DONE = glyph('✓', '#8fe06a');

  const instances: NpcInstance[] = NPCS.map((n) => {
    const startX = n.id === 'miko' && sv.choices.ruins === 'return_miko' ? -24 : n.x;
    const startZ = n.id === 'miko' && sv.choices.ruins === 'return_miko' ? 384 : n.z;
    const startY = n.y || 0;

    const g = w.grp(startX, startZ);
    g.position.y = startY;
    const b = new T.Group();
    g.add(b);
    w.cyl(b, 0.24, 0.48, 1.35, n.c, 0, 0.68, 0);
    w.add(b, new T.SphereGeometry(0.18, 10, 8), w.M(0x9a7458), 0, 1.55, 0);
    for (const i of [-0.33, 0.33]) {
      w.box(b, 0.14, 0.7, 0.18, n.c, i, 0.98, 0).rotation.z = i * 0.7;
    }
    w.cyl(b, 0, 0.42, 0.2, n.shop ? 0x6a5530 : 0x2a2118, 0, 1.76, 0, 10);
    if (n.sit) b.scale.y = 0.72;
    if (n.shop) {
      w.box(g, 1.8, 0.8, 0.8, 0x3b2414, 0, 0.4, 1);
      w.roof(g, 2.4, 1.6, 0.4, 2.3);
      for (const i of [-0.9, 0.9]) w.box(g, 0.08, 2.3, 0.08, 0x3b2414, i, 1.15, 1);
    }
    const sg = new T.Sprite(GIVE);
    sg.position.y = 2.45;
    sg.scale.set(0.7, 0.7, 1);
    g.add(sg);
    w.circles.push([startX, startZ, 0.55]);
    return { def: n, g, b, sg, x: startX, y: startY, z: startZ };
  });

  const relocateMiko = () => {
    const miko = instances.find((n) => n.def.id === 'miko');
    if (!miko) return;
    miko.x = -24;
    miko.y = 0;
    miko.z = 384;
    miko.g.position.set(-24, 0, 384);
  };

  const updateNpcInstances = (
    p: T.Vector3,
    t: number,
    qs: (id: string) => number
  ): NpcDef | null => {
    let nearNpc: NpcDef | null = null;
    for (const inst of instances) {
      const n = inst.def;
      const dx = p.x - inst.g.position.x;
      const dz = p.z - inst.g.position.z;
      const d = Math.hypot(dx, dz);
      if (n.walk && d > 4) {
        const z = inst.z + Math.sin(t * 0.35) * n.walk;
        inst.g.rotation.y = Math.cos(t * 0.35) > 0 ? 0 : Math.PI;
        inst.g.position.z = z;
      } else {
        inst.g.rotation.y = turn(
          inst.g.rotation.y,
          d < 7 ? Math.atan2(dx, dz) : n.look ? Math.sin(t * 0.5) * 1.8 : 0,
          0.05
        );
      }
      inst.b.position.y = Math.sin(t * (n.sit ? 1.4 : 2.2) + inst.x) * 0.015;
      if (d < 2.6 && Math.abs(p.y - inst.y) < 1.5) nearNpc = n;

      const q = n.q ? QUESTS[n.q] : null;
      const st = n.q ? qs(n.q) : 0;
      const readyReturn =
        (q && st === 1 && !!q.goal(sv)[3]) ||
        (n.id === 'takeda' && qs('spy_network') === 1 && sv.storyItems.includes('guard_ledger') && sv.claimed.includes('cap'));
      const offerable = !!q && !st;
      inst.sg.visible = offerable || !!readyReturn || (n.id === 'miko' && !sv.choices.ruins && qs('ruins') === 1);
      inst.sg.material = readyReturn ? DONE : GIVE;
    }
    return nearNpc;
  };

  return { instances, relocateMiko, updateNpcInstances };
}

export function createMapController(opts: {
  w: WorldCtx;
  sv: SaveState;
  $: (id: string) => HTMLElement;
  foes: FoeMesh[];
  npcInstances: NpcInstance[];
  P: T.Group;
  persist: () => void;
  say: (t: string, d?: number) => void;
  closeAllPanels: () => void;
  setPaused: (v: boolean) => void;
  respawn: () => void;
  onMilestoneChange: () => void;
  getAct: () => { i?: number; door?: number; chestId?: string; lockGate?: string; shortcut?: string } | null;
  getMeDead: () => number;
  getTrackId: () => string | null;
  isArenaActive: () => boolean;
}) {
  const { w, sv, $, foes, npcInstances, P, persist, say, closeAllPanels, setPaused, respawn, onMilestoneChange, getAct, getMeDead, getTrackId, isArenaActive } = opts;
  let pinning = false;
  let zoomMode = false;
  let focusRegId: string | null = null;
  let sel = -1;
  let frame = 0;
  let K_ = 1.4;
  let viewX0 = WORLD_X0;
  let viewZ0 = WORLD_Z0;
  let lastFogPx = 1e9;
  let lastFogPz = 1e9;

  if (!Array.isArray(sv.exploredCells)) sv.exploredCells = [];
  const exploredSet = new Set<string>(sv.exploredCells);

  const cellId = (cx: number, cz: number) => `${cx},${cz}`;
  const isCellSeen = (x: number, z: number) => {
    const cx = Math.floor(x / FOG_CELL);
    const cz = Math.floor(z / FOG_CELL);
    return exploredSet.has(cellId(cx, cz));
  };

  const revealAround = (px: number, pz: number, radius = 28) => {
    const rCells = Math.ceil(radius / FOG_CELL);
    const baseCx = Math.floor(px / FOG_CELL);
    const baseCz = Math.floor(pz / FOG_CELL);
    let added = false;
    for (let dx = -rCells; dx <= rCells; dx++) {
      for (let dz = -rCells; dz <= rCells; dz++) {
        const wx = (baseCx + dx + 0.5) * FOG_CELL;
        const wz = (baseCz + dz + 0.5) * FOG_CELL;
        if ((wx - px) ** 2 + (wz - pz) ** 2 <= radius * radius) {
          const key = cellId(baseCx + dx, baseCz + dz);
          if (!exploredSet.has(key)) {
            exploredSet.add(key);
            sv.exploredCells!.push(key);
            added = true;
          }
        }
      }
    }
    return added;
  };
  // Seed initial hamlet entry visibility so first open shows Aokiba Hamlet gate
  revealAround(15, 444, 48);

  const seen = (id: string) => sv.seen.includes(id);
  const seenAt = (x: number, z: number) => seen(regionAt(x, z).id) && isCellSeen(x, z);

  // Inject Kingdom vs Region Zoom toggle button cleanly inside #map header without altering App.tsx
  const mapHeader = $('map').querySelector('header');
  let modeBtn = document.getElementById('mapMode') as HTMLButtonElement | null;
  if (!modeBtn && mapHeader) {
    modeBtn = document.createElement('button');
    modeBtn.id = 'mapMode';
    modeBtn.type = 'button';
    modeBtn.textContent = 'تكبير الإقليم';
    const mxBtn = $('mx');
    const host = mxBtn?.parentNode || mapHeader;
    host.insertBefore(modeBtn, mxBtn?.parentNode === host ? mxBtn : null);
    host.insertBefore(document.createTextNode(' '), mxBtn?.parentNode === host ? mxBtn : null);
  }
  const syncModeBtn = () => {
    if (!modeBtn) return;
    modeBtn.classList.toggle('on', zoomMode);
    modeBtn.textContent = zoomMode ? 'خريطة المملكة' : 'تكبير الإقليم';
  };
  if (modeBtn) {
    modeBtn.onclick = () => {
      zoomMode = !zoomMode;
      focusRegId = zoomMode ? regionAt(P.position.x, P.position.z).id : null;
      syncModeBtn();
      drawBig();
    };
  }

  let legendFilter: 'all' | MapMarkerGroup = 'all';
  const legendEl = typeof document !== 'undefined' ? document.getElementById('mapLegend') : null;
  const legendBody = typeof document !== 'undefined' ? document.getElementById('mapLegendBody') : null;
  const legendTabs = typeof document !== 'undefined' ? document.getElementById('mapLegendTabs') : null;
  const legendMiniBtn = typeof document !== 'undefined' ? document.getElementById('mapLegendBtn') : null;
  const legendBigBtn = typeof document !== 'undefined' ? document.getElementById('mapLegendBigBtn') : null;
  const legendCloseBtn = typeof document !== 'undefined' ? document.getElementById('mapLegendClose') : null;

  const renderLegend = () => {
    if (legendTabs) {
      legendTabs.innerHTML = '';
      for (const grp of MAP_MARKER_GROUPS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = grp.id === legendFilter ? 'on' : '';
        btn.textContent = grp.label;
        btn.onclick = () => {
          legendFilter = grp.id;
          renderLegend();
        };
        legendTabs.appendChild(btn);
      }
    }
    if (legendBody) {
      legendBody.innerHTML = renderMapLegendHtml(legendFilter);
    }
  };

  const openLegend = (v: boolean) => {
    if (!legendEl) return;
    if (v) {
      if (getMeDead()) return;
      if ($('map').hidden) {
        closeAllPanels();
      }
      renderLegend();
      legendEl.hidden = false;
      setPaused(true);
    } else {
      legendEl.hidden = true;
      if ($('map').hidden) {
        setPaused(false);
      }
    }
  };

  const onLegendKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Escape' && !e.repeat && legendEl && !legendEl.hidden) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openLegend(false);
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onLegendKeyDown, true);
  }
  if (legendMiniBtn) {
    legendMiniBtn.onclick = (e) => {
      e.stopPropagation();
      openLegend(true);
    };
  }
  if (legendBigBtn) {
    legendBigBtn.onclick = () => openLegend(true);
  }
  if (legendCloseBtn) {
    legendCloseBtn.onclick = () => openLegend(false);
  }
  if (legendEl) {
    legendEl.onclick = (e) => {
      if (e.target === legendEl) openLegend(false);
    };
  }

  const paint = (
    c: CanvasRenderingContext2D,
    W: number,
    H: number,
    X: (x: number) => number,
    Y: (z: number) => number,
    k: number,
    labels: boolean
  ) => {
    c.fillStyle = '#080b10';
    c.fillRect(0, 0, W, H);
    const box_ = (x0: number, x1: number, z0: number, z1: number) => {
      const sx0 = X(x0);
      const sx1 = X(x1);
      const sy0 = Y(z0);
      const sy1 = Y(z1);
      if (sx1 < -2 || sx0 > W + 2 || sy1 < -2 || sy0 > H + 2) return;
      c.rect(sx0, sy0, sx1 - sx0, sy1 - sy0);
    };

    // Clip visible world geometry strictly to explored Fog-of-War cells
    c.save();
    c.beginPath();
    for (const key of exploredSet) {
      const [cxStr, czStr] = key.split(',');
      const cx = Number(cxStr);
      const cz = Number(czStr);
      box_(cx * FOG_CELL, (cx + 1) * FOG_CELL, cz * FOG_CELL, (cz + 1) * FOG_CELL);
    }
    c.clip();

    for (const r of REG) {
      if (!seen(r.id)) continue;
      const sx0 = X(r.x0);
      const sx1 = X(r.x1);
      const sy0 = Y(r.z0);
      const sy1 = Y(r.z1);
      if (sx1 < -2 || sx0 > W + 2 || sy1 < -2 || sy0 > H + 2) continue;
      c.fillStyle = r.c;
      c.fillRect(sx0, sy0, sx1 - sx0 + 1, sy1 - sy0 + 1);
      c.strokeStyle = '#c9a45a38';
      c.lineWidth = 1;
      c.strokeRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
    }

    c.strokeStyle = '#a89f8c';
    c.lineWidth = Math.max(1.8, 2.2 * k);
    c.beginPath();
    for (const [a, b, d, e] of PATHS) {
      const xa = X(a);
      const yb = Y(b);
      const xd = X(d);
      const ye = Y(e);
      if ((xa < -12 && xd < -12) || (xa > W + 12 && xd > W + 12) || (yb < -12 && ye < -12) || (yb > H + 12 && ye > H + 12)) continue;
      c.moveTo(xa, yb);
      c.lineTo(xd, ye);
    }
    c.stroke();

    for (const wz of WATER_ZONES) {
      const wx = X(wz.x);
      const wy = Y(wz.z);
      const rx = wz.rx * k;
      const rz = wz.rz * k;
      if (wx + rx < 0 || wx - rx > W || wy + rz < 0 || wy - rz > H) continue;
      c.fillStyle = '#184b68';
      c.beginPath();
      c.ellipse(wx, wy, rx, rz, 0, 0, Math.PI * 2);
      c.fill();
      if (labels) {
        c.strokeStyle = sv.keys.includes('key_mibu_breath') ? '#6ef0ffaa' : '#58a8c855';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(wx, wy, 3.2, 0, Math.PI * 2);
        c.stroke();
      }
    }

    c.fillStyle = '#15110e';
    c.beginPath();
    for (let idx = 0; idx < w.rects.length; idx++) {
      const r = w.rects[idx];
      box_(r[0], r[1], r[2], r[3]);
    }
    for (let idx = 0; idx < w.plats.length; idx++) {
      const r = w.plats[idx];
      box_(r[0], r[1], r[2], r[3]);
    }
    c.fill();
    c.restore();

    if (labels) {
      // Subtle atmospheric fog border ring over unexplored territory
      c.strokeStyle = '#ffffff0d';
      c.lineWidth = 1;
      for (const r of REG) {
        c.strokeRect(X(r.x0), Y(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k);
      }
    }

    const s_ = labels ? (zoomMode ? 6.0 : 4.8) : 6.6;

    SHORTCUT_DEFS.forEach((sc) => {
      if (!seenAt(sc.x, sc.z) && !seenAt(sc.toX, sc.toZ)) return;
      const unlocked =
        sc.id === 'door_tetsumori_inner'
          ? sv.door
          : sc.unlockKey
            ? sv.keys.includes(sc.unlockKey)
            : sc.id === 'sc_namikage_mibu'
              ? sv.keys.includes('key_mibu_breath')
              : true;
      if (labels) {
        c.save();
        c.setLineDash([4, 3]);
        c.strokeStyle = sc.kind === 'underwater' ? '#06b6d4aa' : unlocked ? '#d4a359cc' : '#94a3b888';
        c.lineWidth = unlocked ? 1.8 : 1.2;
        c.beginPath();
        c.moveTo(X(sc.x), Y(sc.z));
        c.lineTo(X(sc.toX), Y(sc.toZ));
        c.stroke();
        c.restore();
      }
      const scMarker: MapMarkerId = sc.kind === 'underwater' ? 'shortcut_water' : unlocked ? 'shortcut_land' : 'shortcut_locked';
      drawMapMarker(c, scMarker, X(sc.x), Y(sc.z), Math.max(3.6, s_ * 0.8));
    });

    if (labels && zoomMode) {
      GRAPPLE_POINTS.forEach((gpItem) => {
        if (!seenAt(gpItem.x, gpItem.z)) return;
        drawMapMarker(c, 'grapple', X(gpItem.x), Y(gpItem.z), 4.0);
      });
    }

    SECRET_QUEST_SPOTS.forEach((sp) => {
      if (!sv.visitedSpots.includes(sp.id) || !seenAt(sp.x, sp.z)) return;
      drawMapMarker(c, 'secret_spot', X(sp.x), Y(sp.z), Math.max(3.8, s_ * 0.86));
    });

    SHR.forEach((h_, i) => {
      if (sv.shr.includes(i)) {
        drawMapMarker(c, 'idol', X(h_.x), Y(h_.z), s_, { selected: i === sel });
      }
    });
    CHESTS.forEach((ch) => {
      if (!sv.chests.includes(ch.id) && seenAt(ch.x, ch.z)) {
        drawMapMarker(c, 'chest', X(ch.x), Y(ch.z), Math.max(3.6, s_ * 0.84));
      }
    });
    STORY_ITEMS.forEach((it) => {
      if (it.worldPickup && !sv.storyItems.includes(it.id) && seenAt(it.x, it.z)) {
        drawMapMarker(c, 'story_item', X(it.x), Y(it.z), Math.max(3.4, s_ * 0.82));
      }
    });
    if (!sv.keys.includes('opened_tsukishiro_seal_gate') && seenAt(0, -750)) {
      c.save();
      c.strokeStyle = '#ff2a4b';
      c.lineWidth = labels ? 3.5 : 2.5;
      c.beginPath();
      c.moveTo(X(-36), Y(-751.2));
      c.lineTo(X(36), Y(-751.2));
      c.stroke();
      c.restore();
      drawMapMarker(c, 'seal_gate', X(0), Y(-751.2), labels ? s_ * 1.15 : 6.4);
    }
    foes.forEach((f) => {
      const u = f.u;
      const [x, z] = u.home;
      if ((u.y.boss || u.y.elite || u.y.rare) && isEncounterVisibleOnMap(sv, u.type) && seenAt(x, z)) {
        const done = sv.claimed.includes(u.type) || (u.type === 'boss' && sv.boss) || (u.type === 'oni' && sv.oni);
        const markerId: MapMarkerId = done
          ? 'defeated'
          : u.y.mainBoss
            ? 'main_boss'
            : isPostBossMiniBoss(u.type)
              ? 'post_boss'
              : u.y.boss
                ? 'boss'
                : u.y.rare
                  ? 'rare'
                  : 'elite';
        const markerR = u.y.mainBoss ? s_ + 2.4 : isPostBossMiniBoss(u.type) || u.y.boss ? s_ + 1.3 : s_ + 0.4;
        drawMapMarker(c, markerId, X(x), Y(z), done ? Math.max(3.8, s_ * 0.88) : markerR);
      } else if (!labels && !u.dead && f.visible && u.st === 'chase') {
        drawMapMarker(c, 'enemy_chase', X(f.position.x), Y(f.position.z), 5.6);
      }
    });
    npcInstances.forEach((inst, i) => {
      if (sv.met.includes(i)) drawMapMarker(c, 'npc', X(inst.x), Y(inst.z), Math.max(3.6, s_ * 0.84));
    });

    const tId = getTrackId();
    if (tId && QUESTS[tId]) {
      const [, qx, qz] = QUESTS[tId].goal(sv);
      if (seenAt(qx, qz)) drawMapMarker(c, 'quest', X(qx), Y(qz), s_ + 0.8);
    }

    for (const [x, z] of sv.marks) drawMapMarker(c, 'pin', X(x), Y(z), Math.max(3.8, s_ * 0.9));

    // Player indicator arrow
    drawMapMarker(c, 'player', X(P.position.x), Y(P.position.z), labels ? 6.4 : 7.4, {
      rotation: Math.PI - P.rotation.y,
    });

    if (labels) {
      c.font = zoomMode ? 'bold 14px serif' : 'bold 11px serif';
      c.textAlign = 'center';
      c.shadowColor = '#000';
      c.shadowBlur = 4;
      for (const r of REG) {
        c.fillStyle = seen(r.id) ? '#f0e9da' : '#4a525e';
        c.fillText(seen(r.id) ? r.n : '؟؟؟', X((r.x0 + r.x1) / 2), Y((r.z0 + r.z1) / 2));
      }
      c.shadowBlur = 0;
    }
  };

  const drawBig = () => {
    const cv_ = $('big') as HTMLCanvasElement;
    let spanX = WORLD_W;
    let spanZ = WORLD_H;
    viewX0 = WORLD_X0;
    viewZ0 = WORLD_Z0;

    if (zoomMode) {
      const targetReg = (focusRegId && REG.find((r) => r.id === focusRegId)) || regionAt(P.position.x, P.position.z);
      const pad = 36;
      spanX = targetReg.x1 - targetReg.x0 + pad * 2;
      spanZ = targetReg.z1 - targetReg.z0 + pad * 2;
      viewX0 = targetReg.x0 - pad;
      viewZ0 = targetReg.z0 - pad;
    }

    const maxW = Math.min(innerWidth - 22, 560);
    const maxH = innerHeight * 0.68;
    const width = Math.min(maxW, (maxH * spanX) / spanZ);
    K_ = width / spanX;
    const height = spanZ * K_;
    const d = Math.min(devicePixelRatio, 2);
    cv_.width = width * d;
    cv_.height = height * d;
    cv_.style.width = width + 'px';
    cv_.style.height = height + 'px';
    const c = cv_.getContext('2d')!;
    c.scale(d, d);
    paint(c, width, height, (x) => (x - viewX0) * K_, (z) => (z - viewZ0) * K_, K_, true);
  };

  const info = (t: string) => {
    $('map').querySelector('p')!.textContent = t;
  };

  const openMap = (v: boolean) => {
    if (v) {
      if (getMeDead()) return;
      if (isArenaActive()) {
        say('الخريطة غير متاحة أثناء قاعة التدريب', 1.2);
        return;
      }
      closeAllPanels();
      if (legendEl) legendEl.hidden = true;
      setPaused(true);
      $('map').hidden = false;
      sel = -1;
      pinning = false;
      $('pin').classList.remove('on');
      $('go').hidden = true;
      focusRegId = zoomMode ? regionAt(P.position.x, P.position.z).id : null;
      syncModeBtn();
      drawBig();
      const pubTotal = REG.length;
      const pubSeen = REG.filter((r) => seen(r.id)).length;
      info(
        `أقاليم كاغيتسورو: ${pubSeen}/${pubTotal} · مكتملة: ${sv.regionDone.length}/${REG.length} · زر "تكبير الإقليم" لفحص الأزقة والجسور · الضباب يكشف بالاستكشاف`
      );
    } else {
      if (legendEl) legendEl.hidden = true;
      $('map').hidden = true;
      setPaused(false);
    }
  };

  $('big').onclick = (e) => {
    const b = $('big').getBoundingClientRect();
    const x = (e.clientX - b.left) / K_ + viewX0;
    const z = (e.clientY - b.top) / K_ + viewZ0;
    const hitRadius = zoomMode ? 9 : 22;
    const by = (a: number, c: number) => Math.hypot(a - x, c - z) < hitRadius;
    sel = -1;
    $('go').hidden = true;
    if (pinning) {
      const i = sv.marks.findIndex((m) => by(m[0], m[1]));
      if (i >= 0) sv.marks.splice(i, 1);
      else {
        sv.marks.push([Math.round(x), Math.round(z)]);
        if (sv.marks.length > 12) sv.marks.shift();
      }
      persist();
      info('العلامات: ' + sv.marks.length + '. انقر على علامة لحذفها.');
    } else {
      const i = SHR.findIndex((h_, idx) => sv.shr.includes(idx) && by(h_.x, h_.z));
      const npc = npcInstances.find((inst, idx) => sv.met.includes(idx) && by(inst.x, inst.z));
      const bo = foes.find(
        (f) =>
          (f.u.y.boss || f.u.y.elite || f.u.y.rare) &&
          isEncounterVisibleOnMap(sv, f.u.type) &&
          seenAt(f.u.home[0], f.u.home[1]) &&
          by(f.u.home[0], f.u.home[1])
      );
      const ch = CHESTS.find((c) => !sv.chests.includes(c.id) && seenAt(c.x, c.z) && by(c.x, c.z));
      const stIt = STORY_ITEMS.find((it) => it.worldPickup && !sv.storyItems.includes(it.id) && seenAt(it.x, it.z) && by(it.x, it.z));
      const spotHit = SECRET_QUEST_SPOTS.find((sp) => sv.visitedSpots.includes(sp.id) && seenAt(sp.x, sp.z) && by(sp.x, sp.z));
      const scHit = SHORTCUT_DEFS.find((sc) => (seenAt(sc.x, sc.z) || seenAt(sc.toX, sc.toZ)) && by(sc.x, sc.z));
      const gpHit = zoomMode
        ? GRAPPLE_POINTS.find((gpItem) => seenAt(gpItem.x, gpItem.z) && Math.hypot(gpItem.x - x, gpItem.z - z) < 8)
        : null;
      const r = regionAt(x, z);
      if (i >= 0) {
        sel = i;
        $('go').hidden = false;
        const idDef = IDOL_DEFS[i];
        info(`${idDef?.name || 'تمثال النحّات'} (${regionAt(SHR[i].x, SHR[i].z).n}): ${idDef?.desc || 'الانتقال يريحك ويعيد الأعداء العاديين.'}`);
      } else if (bo) {
        const done = sv.claimed.includes(bo.u.type) || (bo.u.type === 'boss' && sv.boss) || (bo.u.type === 'oni' && sv.oni);
        const mainDef = MAIN_BOSS_MAP[bo.u.type];
        const pbDef = POST_BOSS_MAP[bo.u.type];
        info(
          mainDef
            ? `زعيم رئيسي — ${bo.u.y.n} (${done ? `مهزوم ✓ · ${mainDef.sealName}` : `يحمل: ${mainDef.sealName}`})`
            : pbDef
              ? `تحدٍّ متقدّم — ${bo.u.y.n} (${done ? 'مهزوم ✓' : `ظهر بعد سقوط ${pbDef.unlockAfterMainBossName}`})`
              : bo.u.y.n + (done ? ' (مهزوم ✓)' : '')
        );
      } else if (!sv.keys.includes('opened_tsukishiro_seal_gate') && seenAt(0, -750) && Math.abs(x) < 38 && Math.abs(z + 751.2) < 18) {
        const sc = countRegionalSeals(sv.keys || []);
        info(`حاجز القصر الإمبراطوري (مختوم): اجمع ${MAIN_BOSS_REQUIRED_SEALS} أختام من زعماء الأقاليم (${sc}/${MAIN_BOSS_REQUIRED_SEALS}).`);
      } else if (ch) {
        info('كنز مخفي: ' + ch.name);
      } else if (npc) {
        info(npc.def.n + ' — ' + npc.def.role);
      } else if (spotHit) {
        info(`موقع سري (${spotHit.npcName}): ${spotHit.name} — ${spotHit.discoveryText}`);
      } else if (scHit) {
        const unlocked =
          scHit.id === 'door_tetsumori_inner'
            ? sv.door
            : scHit.unlockKey
              ? sv.keys.includes(scHit.unlockKey)
              : scHit.id === 'sc_namikage_mibu'
                ? sv.keys.includes('key_mibu_breath')
                : true;
        info(`${scHit.name} (${unlocked ? 'مفتوح ✓' : 'مقفل'}): ${scHit.desc}`);
      } else if (stIt) {
        info('أثر قصة: ' + stIt.title);
      } else if (gpHit) {
        info(`نقطة خطاف: ${gpHit.label} (${regionAt(gpHit.x, gpHit.z).n})`);
      } else if (seen(r.id)) {
        if (!zoomMode) {
          focusRegId = r.id;
        }
        const g = REGION_GOALS.find((rg) => rg.id === r.id);
        const prog = g ? getRegionProgress(sv, g) : null;
        const exp = REGION_EXPLORATION[r.id];
        info(
          `${r.n}: ${r.d}` +
            (prog ? ` (${prog.complete ? 'مكتملة 100٪ ✓' : `استكشاف ${prog.done}/${prog.total}`} · المكافأة: ${g!.rewardText})` : '') +
            (exp?.connectedTo.length ? ` · يتصل بـ: ${exp.connectedTo.join('، ')}` : '')
        );
      } else {
        info('إقليم غير مستكشف — سِرْ نحوه لكشف الضباب.');
      }
    }
    drawBig();
  };

  $('go').onclick = () => {
    if (sel < 0) return;
    const act = getAct();
    if (!(act && act.i !== undefined)) {
      info('السفر السريع من عند تمثال النحّات فقط.');
      return;
    }
    if (foes.some((f) => !f.u.dead && f.u.st === 'chase')) {
      info('لا يمكن الانتقال والأعداء يطاردونك.');
      return;
    }
    sv.s = sel;
    persist();
    openMap(false);
    respawn();
    say('انتقلت إلى تمثال النحّات', 1.5);
  };

  $('pin').onclick = () => {
    pinning = !pinning;
    $('pin').classList.toggle('on', pinning);
  };
  $('mx').onclick = () => openMap(false);
  $('mini').onclick = () => openMap(true);

  const relicEl = $('relic');
  const miniCanvas = $('mini') as HTMLCanvasElement;
  const miniCtx = miniCanvas.getContext('2d')!;

  const mapTick = () => {
    const act = getAct();
    const showRelic = !isArenaActive() && Boolean(act && act.i !== undefined && !getMeDead());
    if (relicEl.hidden === showRelic) relicEl.hidden = !showRelic;
    if (isArenaActive()) return;
    const p = P.position;
    const r = regionAt(p.x, p.z);
    let changed = false;
    if ((p.x - lastFogPx) ** 2 + (p.z - lastFogPz) ** 2 > 144) {
      lastFogPx = p.x;
      lastFogPz = p.z;
      if (revealAround(p.x, p.z, 44)) changed = true;
    }
    const add_ = <TVal>(list: TVal[], v: TVal) => {
      if (!list.includes(v)) {
        list.push(v);
        changed = true;
        return true;
      }
      return false;
    };
    if (add_(sv.seen, r.id)) {
      sv.xp += 30;
      sv.lastRegion = r.n;
      say(`إقليم جديد: ${r.n} (+30 خبرة)`, 3.2);
      addWorldEvent(sv, `reg_${r.id}`, `اكتشاف إقليم: ${r.n}`, r.d);
    }
    for (let i = 0; i < SHR.length; i++) {
      const h_ = SHR[i];
      if ((p.x - h_.x) ** 2 + (p.z - h_.z) ** 2 < 42.25 && add_(sv.shr, i)) {
        say(`اكتشفت ${IDOL_DEFS[i]?.name || 'تمثال نحّات'}: يمكنك الانتقال إليه من الخريطة`, 2.8);
      }
    }
    for (let i = 0; i < npcInstances.length; i++) {
      const inst = npcInstances[i];
      if ((p.x - inst.x) ** 2 + (p.z - inst.z) ** 2 < 64 && Math.abs(p.y - inst.y) < 2) {
        if (add_(sv.met, i) && inst.def.loreId) {
          unlockLore(sv, inst.def.loreId);
        }
      }
    }
    if (changed) {
      persist();
      onMilestoneChange();
    }
    if (frame++ % 6 === 0) {
      paint(miniCtx, 192, 192, (x) => 96 + (x - p.x) * 1.5, (z) => 96 + (z - p.z) * 1.5, 1.5, false);
    }
  };

  const unbindHandlers = () => {
    if (modeBtn) modeBtn.onclick = null;
    if (legendMiniBtn) legendMiniBtn.onclick = null;
    if (legendBigBtn) legendBigBtn.onclick = null;
    if (legendCloseBtn) legendCloseBtn.onclick = null;
    if (legendEl) legendEl.onclick = null;
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onLegendKeyDown, true);
    }
    const bigEl = $('big');
    const goEl = $('go');
    const pinEl = $('pin');
    const mxEl = $('mx');
    const miniEl = $('mini');
    if (bigEl) bigEl.onclick = null;
    if (goEl) goEl.onclick = null;
    if (pinEl) pinEl.onclick = null;
    if (mxEl) mxEl.onclick = null;
    if (miniEl) miniEl.onclick = null;
  };

  return { openMap, mapTick, unbindHandlers };
}
