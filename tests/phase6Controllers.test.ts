import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createExplorationController, type ExplorationPlayerState } from '../src/game/world/explorationController';
import { createTickController, type TickPlayerState, type TickShot, type TickToolState } from '../src/game/core/tickController';
import { createFrameLoopController, type FrameLoopPlayerState } from '../src/game/core/frameLoopController';
import { GUARD, type FoeMesh } from '../src/game/combat/combat';
import { defaultSave, type SaveState } from '../src/game/narrative/narrative';
import { createStatusState } from '../src/game/combat/statusEffects';
import { SimTimerScheduler } from '../src/game/combat/combatIntegrity';
import type { CoverWorldView } from '../src/game/enemies/stealthAndAI';

type FakeEl = {
  hidden: boolean;
  textContent: string;
  innerHTML: string;
  style: {
    opacity: string;
    color: string;
    visibility: string;
    transform: string;
    background: string;
    width: string;
    setProperty: (k: string, v: string) => void;
    removeProperty: (k: string) => void;
    props: Record<string, string>;
  };
  classList: {
    set: Set<string>;
    add: (...c: string[]) => void;
    remove: (...c: string[]) => void;
    toggle: (c: string, force?: boolean) => boolean;
    contains: (c: string) => boolean;
  };
  children: FakeEl[];
  firstChild: FakeEl | null;
  firstElementChild: FakeEl | null;
  querySelector: (sel: string) => FakeEl | null;
  append: (...nodes: FakeEl[]) => void;
};

function makeFakeEl(): FakeEl {
  const classSet = new Set<string>();
  const styleProps: Record<string, string> = {};
  const childA = {
    hidden: false,
    textContent: '',
    innerHTML: '',
    style: {
      opacity: '',
      color: '',
      visibility: '',
      transform: '',
      background: '',
      width: '',
      props: {},
      setProperty() {},
      removeProperty() {},
    },
    classList: {
      set: new Set<string>(),
      add() {},
      remove() {},
      toggle() {
        return false;
      },
      contains() {
        return false;
      },
    },
    children: [],
    firstChild: null,
    firstElementChild: null,
    querySelector: () => null,
    append() {},
  } as FakeEl;
  const childB = { ...childA, children: [], style: { ...childA.style, props: {} } } as FakeEl;
  const childBarInner = { ...childA, children: [], style: { ...childA.style, props: {} } } as FakeEl;
  const childC = { ...childA, firstElementChild: childBarInner, children: [childBarInner], style: { ...childA.style, props: {} } } as FakeEl;
  const qMap: Record<string, FakeEl> = {
    b: childA,
    span: childB,
    i: { ...childA, style: { ...childA.style, props: {} } },
    em: { ...childA, style: { ...childA.style, props: {} } },
  };
  return {
    hidden: false,
    textContent: '',
    innerHTML: '',
    style: {
      opacity: '',
      color: '',
      visibility: '',
      transform: '',
      background: '',
      width: '',
      props: styleProps,
      setProperty: (k: string, v: string) => {
        styleProps[k] = v;
      },
      removeProperty: (k: string) => {
        delete styleProps[k];
      },
    },
    classList: {
      set: classSet,
      add: (...cs: string[]) => cs.forEach((c) => classSet.add(c)),
      remove: (...cs: string[]) => cs.forEach((c) => classSet.delete(c)),
      toggle: (c: string, force?: boolean) => {
        const next = force === undefined ? !classSet.has(c) : force;
        if (next) classSet.add(c);
        else classSet.delete(c);
        return next;
      },
      contains: (c: string) => classSet.has(c),
    },
    children: [childA, childB, childC],
    firstChild: childA,
    firstElementChild: childA,
    querySelector: (sel: string) => qMap[sel] || null,
    append(...nodes: FakeEl[]) {
      this.children.push(...nodes);
    },
  };
}

function makeDomRegistry() {
  const map = new Map<string, FakeEl>();
  const $ = (id: string) => {
    let el = map.get(id);
    if (!el) {
      el = makeFakeEl();
      map.set(id, el);
    }
    return el as unknown as HTMLElement;
  };
  const getFake = (id: string) => {
    $(id);
    return map.get(id)!;
  };
  const setHidden = (el: HTMLElement | null, hidden: boolean) => {
    if (el) (el as unknown as FakeEl).hidden = hidden;
  };
  const setText = (el: HTMLElement | null, text: string) => {
    if (el) (el as unknown as FakeEl).textContent = text;
  };
  const setPct = (el: HTMLElement | null, pct: number) => {
    if (el) (el as unknown as FakeEl).style.width = `${Math.max(0, Math.min(100, pct))}%`;
  };
  const setCls = (el: HTMLElement | null, cls: string, on: boolean) => {
    if (el) (el as unknown as FakeEl).classList.toggle(cls, on);
  };
  return { $, getFake, setHidden, setText, setPct, setCls };
}

function makeTestFoe(id: string, x = 0, y = 0, z = 0): FoeMesh {
  const g = new THREE.Group() as unknown as FoeMesh;
  g.position.set(x, y, z);
  g.scale.set(1, 1, 1);
  g.u = {
    type: id,
    y: {
      n: id,
      hp: 100,
      po: 1,
      pm: 1,
      sp: 3,
      dmg: 10,
      col: 0xffffff,
      lives: 1,
      boss: false,
      miniBoss: false,
      mainBoss: false,
      elite: false,
      rare: false,
      antiAir: false,
      k: [],
    },
    hp: 100,
    po: 0,
    lives: 1,
    phase: 1,
    dead: false,
    st: 'patrol',
    alert: 0,
    hurt: 0,
    broken: 0,
    shock: 0,
    flinch: 0,
    guards: 0,
    reach: 2,
    a: null,
    queue: [],
    statuses: createStatusState(),
  } as unknown as FoeMesh['u'];
  return g;
}

describe('Phase 6 Controllers: explorationController, tickController & frameLoopController', () => {
  describe('explorationController', () => {
    function buildExplorationHarness(sv: SaveState = defaultSave()) {
      const dom = makeDomRegistry();
      const P = new THREE.Object3D();
      const me: ExplorationPlayerState = {
        hp: 100,
        max: 100,
        stun: 0,
        dead: 0,
        inv: 0,
        block: false,
        airStep: 0,
        a: null,
        sweepReady: null,
        lastSweepAtk: null,
        shadowFallReady: null,
        lightning: null,
        statuses: createStatusState(),
      };
      const ropeGeo = new THREE.BufferGeometry();
      ropeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const rope = new THREE.Line(ropeGeo, new THREE.LineBasicMaterial());
      rope.visible = false;

      let base = 0;
      let h = 0;
      let vy = 0;
      let fallPeakY = 0;
      let land = 0;
      let heavyLand = false;
      let jumpStompDone = false;
      let shake = 0;
      let move: { a: THREE.Vector3; b: THREE.Vector3; t: number; d: number; arc: number } | null = null;
      let swim = false;
      let oxy = 100;
      let uwHazardCd = 0;
      let heal = 0;
      let gp: { x: number; y: number; z: number } | null = null;
      let act: { i?: number } | null = null;
      let floorVal = 0;
      let blockedFn: ((x: number, z: number, r: number, y?: number) => boolean) | undefined = undefined;
      let waterZone: { y: number } | null = null;
      const bursts: number[] = [];
      const says: string[] = [];
      let died = 0;
      let gainedEmblems = 0;
      let persisted = 0;

      const items: Parameters<typeof createExplorationController>[0]['w']['ITEMS'] = [];
      const emblemPickups: Parameters<typeof createExplorationController>[0]['w']['EMBLEM_PICKUPS'] = [];
      const questSpots: Parameters<typeof createExplorationController>[0]['w']['QUEST_SPOT_MARKERS'] = [];

      const ctrl = createExplorationController({
        $: dom.$,
        setHidden: dom.setHidden,
        setText: dom.setText,
        P,
        sv,
        getPlayer: () => me,
        getFoes: () => [],
        getArenaSession: () => null,
        getSimTime: () => 1,
        getYaw: () => 0,
        getRoll: () => -1,
        getDodgeQ: () => 0,
        getBase: () => base,
        setBase: (v) => (base = v),
        getHeight: () => h,
        setHeight: (v) => (h = v),
        getVy: () => vy,
        setVy: (v) => (vy = v),
        getFallPeakY: () => fallPeakY,
        setFallPeakY: (v) => (fallPeakY = v),
        getLand: () => land,
        setLand: (v) => (land = v),
        setHeavyLand: (v) => (heavyLand = v),
        setJumpStompDone: (v) => (jumpStompDone = v),
        getShake: () => shake,
        setShake: (v) => (shake = v),
        getMove: () => move,
        setMove: (m) => (move = m),
        getLedge: () => null,
        getClimb: () => null,
        isSwimming: () => swim,
        setSwimming: (v) => (swim = v),
        setDiving: () => {},
        getOxy: () => oxy,
        setOxy: (v) => (oxy = v),
        getUwHazardCd: () => uwHazardCd,
        setUwHazardCd: (v) => (uwHazardCd = v),
        getHeal: () => heal,
        setHeal: (v) => (heal = v),
        getNearWall: () => null,
        getTool: () => null,
        setGp: (g) => (gp = g),
        getAct: () => act,
        setAct: (a) => (act = a),
        setNearNpc: () => {},
        getTrackId: () => 'main',
        w: {
          ITEMS: items,
          CHEST_PICKUPS: [],
          STORY_PICKUPS: [],
          EMBLEM_PICKUPS: emblemPickups,
          QUEST_SPOT_MARKERS: questSpots,
          GRAP: [],
          rope,
          waterMeshes: [],
          hazardMeshes: [],
          plats: [],
          floorAt: () => floorVal,
          waterAtAt: () => waterZone as ReturnType<Parameters<typeof createExplorationController>[0]['w']['waterAtAt']>,
          blocked: (x, z, r, y) => (blockedFn ? blockedFn(x, z, r, y) : false),
        },
        collectedEmblemNodes: new Set(),
        hasSkill: () => false,
        hasRelic: () => false,
        hasMibu: () => false,
        gain: () => {},
        gainEmblems: (n) => (gainedEmblems += n),
        apply: () => {},
        hud: () => {},
        persist: () => persisted++,
        sound: () => {},
        say: (txt) => says.push(txt),
        burst: (_p, freq) => bursts.push(freq),
        emitParticles: () => {},
        spawnSlashWave: () => {},
        dmg: () => {},
        power: () => 1,
        getAirDamageMul: () => 1,
        inflictPlayerStatus: () => {},
        die: () => died++,
        travel: () => {},
        triggerRegionCheck: () => {},
        triggerCutscene: () => {},
        activeQuestIds: () => (sv.q.main === 1 ? ['main'] : []),
        getQuestState: (id) => sv.q[id] || 0,
        updateNpcInstances: () => null,
      });

      return {
        ctrl,
        dom,
        P,
        me,
        rope,
        items,
        emblemPickups,
        questSpots,
        says,
        bursts,
        setMove: (m: typeof move) => (move = m),
        getMove: () => move,
        setHeight: (v: number) => (h = v),
        getHeight: () => h,
        setVy: (v: number) => (vy = v),
        setFallPeakY: (v: number) => (fallPeakY = v),
        isSwimming: () => swim,
        isHeavyLand: () => heavyLand,
        getLand: () => land,
        setWaterZone: (wz: { y: number } | null) => (waterZone = wz),
        setFloorVal: (v: number) => (floorVal = v),
        setBlockedFn: (fn: typeof blockedFn) => (blockedFn = fn),
        setHeal: (v: number) => (heal = v),
        getDied: () => died,
        getGainedEmblems: () => gainedEmblems,
        getPersisted: () => persisted,
        getJumpStompDone: () => jumpStompDone,
        getGp: () => gp,
      };
    }

    it('completes grapple move interpolation cleanly and lands with rope hidden', () => {
      const h = buildExplorationHarness();
      h.rope.visible = true;
      h.setMove({ a: new THREE.Vector3(0, 0, 0), b: new THREE.Vector3(10, 6, 0), t: 0.9, d: 0.5, arc: 2 });
      h.ctrl.explore(0.1, 0, 0);
      assert.equal(h.getMove(), null);
      assert.equal(h.rope.visible, false);
      assert.equal(h.P.position.x, 10);
      assert.equal(h.P.position.y, 6);
      assert.equal(h.getLand(), 0.18);
      assert.equal(h.isHeavyLand(), false);
    });

    it('repositions player out of a blocked wall or building if travel ends inside collision', () => {
      const h = buildExplorationHarness();
      h.setFloorVal(3.4);
      h.setBlockedFn((x, z) => x >= 9.4 && x <= 10.6 && z >= -0.6 && z <= 0.6);
      h.setMove({ a: new THREE.Vector3(4, 0, 0), b: new THREE.Vector3(10, 3.4, 0), t: 0.9, d: 0.5, arc: 2 });
      h.ctrl.explore(0.1, 0, 0);
      assert.equal(h.getMove(), null);
      assert.ok(h.P.position.x < 9.4 || h.P.position.x > 10.6 || h.P.position.z < -0.6 || h.P.position.z > 0.6);
    });

    it('enters water safely when landing into a deep water zone', () => {
      const h = buildExplorationHarness();
      h.setFloorVal(-2);
      h.setWaterZone({ y: 0 });
      h.setHeight(0.2);
      h.setVy(-16);
      h.ctrl.explore(0.1, 0, 0);
      assert.equal(h.isSwimming(), true);
      assert.equal(h.getHeight(), 0);
      assert.equal(h.bursts[0], 310);
      assert.equal(h.me.hp, 100);
    });

    it('applies fall damage on steep drop and caught-lightning self-shock on landing', () => {
      const h1 = buildExplorationHarness();
      h1.setFallPeakY(12);
      h1.setHeight(0.05);
      h1.setVy(-5);
      h1.ctrl.explore(0.05, 0, 0);
      assert.equal(h1.isHeavyLand(), true);
      assert.ok(h1.me.hp < 100);

      const h2 = buildExplorationHarness();
      h2.me.lightning = { t: 0.2, dur: 1.5, src: null };
      h2.setHeight(0.05);
      h2.setVy(-4);
      h2.ctrl.explore(0.05, 0, 0);
      assert.equal(h2.me.lightning, null);
      assert.equal(h2.me.hp, 80);
      assert.equal(h2.me.stun, 0.65);
    });

    it('applies gourd heal with 0.65x poison penalty and collects world pickups', () => {
      const sv = defaultSave();
      const h = buildExplorationHarness(sv);
      h.me.hp = 20;
      h.me.statuses.poison.active = 5;
      h.setHeal(0.45);
      h.items.push({ m: new THREE.Mesh(), x: 78, y: 0, z: 26, i: 77, k: 'b' });
      h.P.position.set(78, 0, 26);
      h.emblemPickups.push({
        def: { id: 'ep1', x: 78, y: 0, z: 26, qty: 3, label: 'شظية' } as Parameters<typeof createExplorationController>[0]['w']['EMBLEM_PICKUPS'][number]['def'],
        g: new THREE.Group(),
        core: new THREE.Mesh(),
        halo: new THREE.Mesh(),
      });
      h.questSpots.push({
        def: { id: 'sp1', x: 78, y: 0, z: 26, xp: 50, coin: 20, emblems: 2, name: 'مزار', discoveryText: 'كشف', npcName: 'راوي' } as Parameters<typeof createExplorationController>[0]['w']['QUEST_SPOT_MARKERS'][number]['def'],
        g: new THREE.Group(),
        orb: new THREE.Mesh(),
        ring: new THREE.Mesh(),
      });
      h.ctrl.explore(0.1, 0, 0);
      // 50 * 0.65 = 32.5 -> 33 added to 20 = 53
      assert.equal(h.me.hp, 53);
      assert.ok(sv.got.includes(77));
      assert.ok(sv.visitedSpots.includes('sp1'));
      assert.equal(h.getGainedEmblems(), 5);
      assert.ok(h.getPersisted() >= 2);
    });

    it('triggers imperial court arrival and updates quest tracker HUD in questsTick()', () => {
      const sv = defaultSave();
      sv.q = { ...sv.q, main: 1 };
      const h = buildExplorationHarness(sv);
      h.P.position.set(0, 3.5, -260);
      h.ctrl.questsTick(1.2);
      assert.equal(sv.arr, true);
      assert.equal(h.dom.getFake('trk').hidden, false);
      assert.ok(h.dom.getFake('trk').querySelector('b')!.textContent.length > 0);
      assert.ok(h.dom.getFake('trk').querySelector('i')!.style.transform.startsWith('rotate('));
    });
  });

  describe('tickController', () => {
    function buildTickHarness() {
      const dom = makeDomRegistry();
      const S = new THREE.Scene();
      const P = new THREE.Object3D();
      const pivot = new THREE.Group();
      const torso = new THREE.Group();
      const kat = new THREE.Object3D();
      const psw = new THREE.Object3D();
      const pswBladeMat = new THREE.MeshStandardMaterial();
      const bestowalAuraMat = new THREE.MeshBasicMaterial();
      const bestowalAura = new THREE.Mesh(new THREE.BoxGeometry(), bestowalAuraMat);
      const A = [0, 1].map(() => ({ s: new THREE.Group(), e: new THREE.Group() }));
      const RIG = Array.from({ length: 12 }, () => new THREE.Object3D());
      const sv = defaultSave();
      const me: TickPlayerState = {
        hp: 100,
        max: 100,
        po: 20,
        cur: GUARD.slice(),
        stun: 0,
        dead: 0,
        calm: 0,
        chain: 0,
        airChain: 0,
        counter: 0,
        counterKind: 'parry',
        cf: null,
        block: false,
        blockTime: 0,
        since: 0,
        bestowalBlade: 0,
        flameBlade: 0,
        flameAzure: false,
        buffD: 0,
        deflectChain: 0,
        deflectChainT: 0,
        a: null,
        artSeq: null,
        artCharge: null,
        dragonFangState: null,
        shadowFallReady: null,
        ninjutsuReady: null,
        sweepReady: null,
        lastSweepAtk: null,
        mistStance: null,
        umbrella: null,
        raven: null,
        abductionReady: null,
        sabimaruCombo: null,
        spearPull: null,
        toolCombo: null,
        actAnim: null,
        lightning: null,
        statuses: createStatusState(),
      };
      const foes: FoeMesh[] = [];
      const shots: TickShot[] = [];
      const venomZones: { m: THREE.Object3D; x: number; y: number; z: number; rad: number }[] = [];
      const fl = Array.from({ length: 8 }, (_, idx) => ({ t: 0, v: new THREE.Vector3(), i: idx }));
      const fp3 = new Float32Array(24);
      const fg = new THREE.BufferGeometry();
      fg.setAttribute('position', new THREE.BufferAttribute(fp3, 3));
      const fireMat = new THREE.PointsMaterial();
      const glow = new THREE.PointLight();

      let h = 0;
      let vy = 0;
      let shake = 0;
      let stam = 100;
      let tool: TickToolState | null = null;
      let guardQ = 0;
      let artQ = 0;
      let strikeQ: { i: number; t: number } | null = null;
      let msgT = 1;
      let prey: FoeMesh | null = null;
      let antiAirVictim: FoeMesh | null = null;
      const dmgCalls: { hp: number; po: number }[] = [];
      const statusCalls: string[] = [];
      let respawned = 0;
      let preyCandidate: FoeMesh | null = null;

      const ctrl = createTickController({
        $: dom.$,
        setHidden: dom.setHidden,
        setText: dom.setText,
        setPct: dom.setPct,
        setCls: dom.setCls,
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
        getArenaSession: () => null,
        getSimTime: () => 2.5,
        getHeight: () => h,
        setHeight: (v) => (h = v),
        getVy: () => vy,
        setVy: (v) => (vy = v),
        getRoll: () => -1,
        getYaw: () => 0,
        getShake: () => shake,
        setShake: (v) => (shake = v),
        setStam: (v) => (stam = v),
        getTarget: () => null,
        getPrey: () => prey,
        setPrey: (f) => (prey = f),
        getAntiAirVictim: () => antiAirVictim,
        setAntiAirVictim: (f) => (antiAirVictim = f),
        getAct: () => null,
        getSpirit: () => 5,
        getCurToolSlot: () => 3,
        getTool: () => tool,
        setTool: (t) => (tool = t),
        getMove: () => null,
        getLedge: () => null,
        getClimb: () => null,
        isSwimming: () => false,
        isSneaking: () => true,
        isSprinting: () => false,
        getHeal: () => 0,
        getGuardQ: () => guardQ,
        setGuardQ: (v) => (guardQ = v),
        getArtQ: () => artQ,
        setArtQ: (v) => (artQ = v),
        getStrikeQ: () => strikeQ,
        setStrikeQ: (sq) => (strikeQ = sq),
        getMsgT: () => msgT,
        setMsgT: (v) => (msgT = v),
        shots,
        DUR: Array(11).fill(1.2),
        HIT: Array(11).fill(0.2),
        fl,
        fp3,
        fg,
        fireMat,
        glow,
        venomZones,
        updateUmbrellaVisual: () => {},
        closeUmbrella: () => {},
        guardDown: () => {},
        guardUp: () => {},
        useCombatArt: () => false,
        strike: () => {},
        effect: () => {},
        spawnArtWave: () => {},
        spawnSlashWave: () => {},
        spawnLightningBolt: () => {},
        igniteOboroTorchesNear: () => {},
        sweep: () => {},
        hitFoe: () => {},
        deathblow: () => {},
        dmg: (_f, hp, po) => dmgCalls.push({ hp, po }),
        addPo: (target, n) => (target.po += n),
        inflictPlayerStatus: (k) => statusCalls.push(`p:${k}`),
        inflictFoeStatus: (_f, k) => statusCalls.push(`f:${k}`),
        die: () => {},
        respawn: () => respawned++,
        face2: () => {},
        near: () => null,
        fwd: () => new THREE.Vector3(0, 0, 1),
        inFront: () => false,
        isBlocked: () => false,
        isHiddenFromFoes: () => false,
        isPuppeteerEligible: () => false,
        findPrey: () => preyCandidate,
        findAntiAirTarget: () => null,
        toDragonFangTargetInfo: () => ({ x: 0, y: 0, z: 0, rotY: 0, scale: 1, dead: false, ally: false, type: 'sam' }),
        getDragonFangBounds: () => null,
        getAirDamageMul: () => 1,
        bossTac: () => undefined,
        spendEmblems: () => {},
        syncEmblemHud: () => {},
        renderStatusBar: () => {},
        resetEnemyStatusSig: () => {},
        renderNinjutsuBuffs: () => {},
        recordDrillEvent: () => {},
        clampPlayerToKageBarrier: () => {},
        updateFoe: () => {},
        updateVfx: () => {},
        hasSkill: () => false,
        hasRelic: () => false,
        needText: () => '',
        qty: () => 0,
        hud: () => {},
        sound: () => {},
        say: () => {},
        burst: () => {},
      });

      return {
        ctrl,
        dom,
        S,
        P,
        pivot,
        me,
        foes,
        shots,
        venomZones,
        dmgCalls,
        statusCalls,
        setTool: (t: TickToolState | null) => (tool = t),
        setHeight: (v: number) => (h = v),
        getVy: () => vy,
        setVy: (v: number) => (vy = v),
        getRespawned: () => respawned,
        getStam: () => stam,
        setPreyCandidate: (f: FoeMesh | null) => (preyCandidate = f),
      };
    }

    it('inflicts BUG-006 self-shock, triggers mistStance finisher, and applies dead pose in fightTick()', () => {
      const h = buildTickHarness();
      h.me.lightning = { t: 1.45, dur: 1.5, src: null };
      h.me.mistStance = { t: 0.45, dur: 0.5, lv: 2 };
      h.ctrl.fightTick(0.1);
      assert.equal(h.me.lightning, null);
      assert.equal(h.me.hp, 78);
      assert.ok(h.statusCalls.includes('p:lightning'));
      assert.equal(h.me.mistStance, null);
      assert.equal(h.me.a?.artId, 'mist_guard');

      h.me.dead = 0.5;
      h.ctrl.fightTick(0.1);
      assert.equal(h.pivot.rotation.x, -1.5);
      assert.equal(h.pivot.position.y, 0.35);
      h.ctrl.fightTick(0.5);
      assert.equal(h.me.dead, 0);
      assert.equal(h.getRespawned(), 1);
      assert.equal(h.getStam(), 100);
    });

    it('preserves sakura_dance higher ascent vy when air clamping runs', () => {
      const h = buildTickHarness();
      h.setHeight(1.2);
      h.setVy(3.2);
      h.me.a = {
        k: { w: 0.1, a: 0.2, r: 0.1, from: GUARD.slice(), to: GUARD.slice(), dm: 10, po: 10, lunge: 0 },
        t: 0,
        prev: 0,
        artId: 'sakura_dance',
        spinCount: 2,
      };
      h.ctrl.fightTick(0.05);
      assert.equal(h.getVy(), 3.2);
    });

    it('updates assassination prompt and caches detection arrow styling in stealthTick()', () => {
      const h = buildTickHarness();
      const foe = makeTestFoe('sam', 0, 0, 4);
      foe.u.st = 'sus';
      foe.u.alert = 0.6;
      h.foes.push(foe);
      h.setPreyCandidate(foe);

      h.ctrl.stealthTick();
      assert.equal(h.dom.getFake('kill').hidden, false);
      assert.equal(h.dom.getFake('kill').textContent, 'اغتيال');
      assert.equal(h.dom.getFake('det').style.color, '#ffd23a');
      assert.equal(h.dom.getFake('det').children[0].style.visibility, 'visible');
      assert.ok(h.dom.getFake('det').children[0].style.transform.startsWith('rotate('));
    });

    it('ignites venomZones on Flame Vent spray and interrupts sniper aim on shuriken hit in gearTick()', () => {
      const h = buildTickHarness();
      const vzMesh = new THREE.Mesh();
      h.S.add(vzMesh);
      h.venomZones.push({ m: vzMesh, x: 0, y: 0, z: 2, rad: 2 });
      const sniper = makeTestFoe('archer_sniper', 0, 0, 3);
      sniper.u.aimKind = 'snipe';
      const line = new THREE.Object3D();
      sniper.u.aimLine = line as unknown as FoeMesh['u']['aimLine'];
      h.foes.push(sniper);

      h.setTool({ i: 3, t: 0.4, aim: null, done: false });
      const shurikenMesh = new THREE.Mesh(new THREE.BoxGeometry());
      shurikenMesh.position.set(0, 1, 3);
      h.S.add(shurikenMesh);
      h.shots.push({ m: shurikenMesh, v: new THREE.Vector3(0, 0, 0), life: 1, d: 15, po: 10 });

      h.ctrl.gearTick(0.05);
      assert.equal(h.venomZones.length, 0);
      assert.equal(sniper.u.aimKind, undefined);
      assert.equal(line.visible, false);
      assert.equal(h.shots.length, 0);
      assert.equal(h.dmgCalls.length, 2);
    });
  });

  describe('frameLoopController', () => {
    function buildLoopHarness(opts: { paused?: boolean; titleMode?: boolean } = {}) {
      const dom = makeDomRegistry();
      const mountState = {
        children: [] as unknown[],
        removeChild(node: unknown) {
          this.children = this.children.filter((c) => c !== node);
        },
      };
      const mountEl = mountState as unknown as HTMLElement;
      const domElement = { parentNode: mountEl } as unknown as HTMLCanvasElement;
      mountState.children.push(domElement);

      const S = new THREE.Scene();
      const meshMat = new THREE.MeshStandardMaterial({ map: new THREE.Texture() });
      const sharedGeo = new THREE.BoxGeometry();
      const childMesh = new THREE.Mesh(sharedGeo, meshMat);
      S.add(childMesh);

      const C = new THREE.PerspectiveCamera();
      const moon = new THREE.DirectionalLight();
      let shadowDisposed = 0;
      (moon.shadow as unknown as { map: { dispose: () => void } | null }).map = {
        dispose: () => shadowDisposed++,
      };
      const disc = new THREE.Object3D();
      const leaves = new THREE.Object3D();
      const lp = new Float32Array(900);
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
      const P = new THREE.Object3D();
      const pivot = new THREE.Group();
      const torso = new THREE.Group();
      const head = new THREE.Object3D();
      const cape = new THREE.Object3D();
      const kat = new THREE.Object3D();
      const L = [0, 1].map(() => ({ h: new THREE.Object3D(), k: new THREE.Object3D() }));
      const A = [0, 1].map(() => ({ s: new THREE.Object3D(), e: new THREE.Object3D() }));
      const mark = new THREE.Object3D();
      const look = new THREE.Vector3();
      const pswBladeMat = new THREE.MeshStandardMaterial();
      const simTimers = new SimTimerScheduler();
      const pendingTimers = new Set<ReturnType<typeof setTimeout>>();
      const calls = { render: 0, explore: 0, fightTick: 0, vfx: 0, audio: 0, unbind: 0, input: 0, world: 0, renderer: 0, raf: 0, cRaf: 0 };
      let destroyed = false;
      let stopped = 0;

      const me: FrameLoopPlayerState = {
        hp: 100,
        max: 100,
        dead: 0,
        stun: 0,
        block: false,
        inv: 0,
        buffA: 0,
        buffD: 0,
        a: null,
        artSeq: null,
        artCharge: null,
        actAnim: null,
        umbrella: null,
        sweepReady: null,
        lightning: null,
        mistStance: null,
        statuses: { poison: { active: 0 }, burn: { active: 0 }, lightning: { active: 0 } },
      };

      const sv = defaultSave();
      const coverWorldView: CoverWorldView = {
        rects: [],
        circles: [],
        plats: [],
        bushes: [],
        smokeZones: [],
      };

      const ctrl = createFrameLoopController({
        $: dom.$,
        setHidden: dom.setHidden,
        setText: dom.setText,
        setPct: dom.setPct,
        setCls: dom.setCls,
        mountEl,
        R: { render: () => calls.render++, dispose: () => calls.renderer++, domElement },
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
        w: {
          ceilings: [],
          floorAt: () => 0,
          groundYAt: () => 0,
          waterAtAt: () => null,
          blocked: () => false,
          wallHit: () => null,
          findClimb: () => null,
          findLedge: () => null,
          updateLights: () => {},
          updateRegionStreaming: () => {},
          applyAtmosphere: () => {},
          disposeWorld: () => calls.world++,
        },
        coverWorldView,
        sv,
        keys: {},
        shots: [],
        pendingTimers,
        simTimers,
        getPlayer: () => me,
        getFoes: () => [],
        getArenaSession: () => null,
        isDestroyed: () => destroyed,
        setDestroyed: (v) => (destroyed = v),
        isTitleMode: () => Boolean(opts.titleMode),
        isPaused: () => Boolean(opts.paused),
        isExternalPause: () => false,
        getStop: () => stopped,
        setStop: (v) => (stopped = v),
        addSimTime: () => {},
        getJx: () => 0,
        getJy: () => 0,
        getYaw: () => 0,
        setYaw: () => {},
        getPitch: () => 0.2,
        setPitch: () => {},
        getDist: () => 6,
        getCd: () => 6,
        setCd: () => {},
        getQuality: () => 0,
        setQ: () => {},
        isManualQuality: () => false,
        getTarget: () => null,
        lock: () => {},
        isSprinting: () => false,
        isSneaking: () => false,
        setSneak: () => {},
        isJumpHeld: () => false,
        isDiveHeld: () => false,
        getRoll: () => -1,
        setRoll: () => {},
        getRx: () => 0,
        setRx: () => {},
        getRz: () => 0,
        setRz: () => {},
        getCool: () => 0,
        setCool: () => {},
        getVy: () => 0,
        setVy: () => {},
        getVx: () => 0,
        setVx: () => {},
        getVz: () => 0,
        setVz: () => {},
        getHeight: () => 0,
        setHeight: () => {},
        getBase: () => 0,
        setBase: () => {},
        getLand: () => 0,
        setLand: () => {},
        isHeavyLand: () => false,
        getStam: () => 100,
        setStam: () => {},
        getRest: () => 0,
        setRest: () => {},
        getJumpQ: () => 0,
        setJumpQ: () => {},
        getDodgeQ: () => 0,
        setDodgeQ: () => {},
        getHeal: () => 0,
        getMove: () => null,
        getTool: () => null,
        setTool: () => {},
        isSwimming: () => false,
        setSwimming: () => {},
        isDiving: () => false,
        setDiving: () => {},
        getOxy: () => 100,
        setOxy: () => {},
        setFallPeakY: () => {},
        isJumpStompDone: () => false,
        getWallJumpCd: () => 0,
        setWallJumpCd: () => {},
        getNearWall: () => null,
        setNearWall: () => {},
        getNearHugWall: () => null,
        setNearHugWall: () => {},
        getWallHug: () => null,
        getWallHugPull: () => 0,
        setWallHugPull: () => {},
        getWallHugPeek: () => 0,
        setWallHugPeek: () => {},
        getWallHugCd: () => 0,
        setWallHugCd: () => {},
        getLedge: () => null,
        setLedge: () => {},
        getLedgeCd: () => 0,
        setLedgeCd: () => {},
        getClimb: () => null,
        setClimb: () => {},
        getClimbCd: () => 0,
        setClimbCd: () => {},
        wasCamUnderwater: () => false,
        setWasCamUnderwater: () => {},
        getShake: () => 0,
        setShake: () => {},
        isLightEnding: () => false,
        hasSkill: () => false,
        hasRelic: () => false,
        hasMibu: () => false,
        qty: () => 0,
        persist: () => {},
        hud: () => {},
        say: () => {},
        sound: () => {},
        burst: () => {},
        die: () => {},
        guardUp: () => {},
        closeUmbrella: () => {},
        detachWallHug: () => {},
        travel: () => {},
        doSweepKick: () => {},
        doHeadStomp: () => {},
        observeCombatPattern: () => {},
        observeBossAction: () => {},
        explore: () => calls.explore++,
        fightTick: () => calls.fightTick++,
        updateArtWaves: () => {},
        updateSpecialFoes: () => {},
        updateArena: () => {},
        updateStatuses: () => {},
        stealthTick: () => {},
        gearTick: () => {},
        questsTick: () => {},
        mapTick: () => {},
        clearSpecialHazards: () => {},
        clearArtWaves: () => {},
        disposeVfx: () => calls.vfx++,
        disposeAudio: () => calls.audio++,
        unbindUtilityButtons: () => calls.unbind++,
        disposeInput: () => calls.input++,
        now: () => 1000,
        requestFrame: () => {
          calls.raf++;
          return 77;
        },
        cancelFrame: () => {
          calls.cRaf++;
        },
      });

      return { ctrl, dom, calls, moon, mountEl, pendingTimers, simTimers, getShadowDisposed: () => shadowDisposed, isDestroyed: () => destroyed };
    }

    it('returns early when paused and orbits camera during title mode', () => {
      const pausedHarness = buildLoopHarness({ paused: true });
      pausedHarness.ctrl.loop(1016);
      assert.equal(pausedHarness.calls.raf, 1);
      assert.equal(pausedHarness.calls.render, 0);
      assert.equal(pausedHarness.calls.explore, 0);

      const titleHarness = buildLoopHarness({ titleMode: true });
      titleHarness.ctrl.loop(2000);
      assert.equal(titleHarness.calls.render, 1);
      assert.equal(titleHarness.calls.explore, 0);
    });

    it('runs active gameplay pipeline and resets region banner on resetPlaceBanner()', () => {
      const h = buildLoopHarness();
      const prevDoc = (globalThis as { document?: unknown }).document;
      (globalThis as { document?: unknown }).document = {
        createElement: () => makeFakeEl(),
      };
      try {
        h.ctrl.start();
        assert.equal(h.calls.raf, 1);
        h.ctrl.loop(1016);
        assert.equal(h.calls.explore, 1);
        assert.equal(h.calls.fightTick, 1);
        assert.equal(h.calls.render, 1);
        const placeEl = h.dom.getFake('place');
        const initialBannerCount = placeEl.children.length;
        assert.equal(placeEl.style.opacity, '1');
        h.ctrl.resetPlaceBanner();
        h.ctrl.loop(1032);
        assert.equal(h.calls.explore, 2);
        assert.ok(placeEl.children.length > initialBannerCount);
      } finally {
        if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document;
        else (globalThis as { document?: unknown }).document = prevDoc;
      }
    });

    it('cancels RAF, clears timers, deduplicates Three.js disposal, and unmounts renderer on dispose()', () => {
      const h = buildLoopHarness();
      h.pendingTimers.add(setTimeout(() => {}, 10000));
      h.simTimers.schedule(() => {}, 5);
      h.ctrl.start();
      h.ctrl.dispose();

      assert.equal(h.isDestroyed(), true);
      assert.equal(h.calls.cRaf, 1);
      assert.equal(h.pendingTimers.size, 0);
      assert.equal(h.getShadowDisposed(), 1);
      assert.equal(h.moon.shadow.map, null);
      assert.equal(h.calls.vfx, 1);
      assert.equal(h.calls.audio, 1);
      assert.equal(h.calls.unbind, 1);
      assert.equal(h.calls.input, 1);
      assert.equal(h.calls.world, 1);
      assert.equal(h.calls.renderer, 1);
      assert.equal((h.mountEl as unknown as { children: unknown[] }).children.length, 0);
    });

    it('preserves cleared ledge state after pressing climb (تسلق) on a ledge', () => {
      const dom = makeDomRegistry();
      const P = new THREE.Object3D();
      const mountEl = { children: [], removeChild() {} } as unknown as HTMLElement;
      const domElement = { parentNode: mountEl } as unknown as HTMLCanvasElement;
      const lg = new THREE.BufferGeometry();
      const lp = new Float32Array(900);
      lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
      const moon = new THREE.DirectionalLight();
      const me: FrameLoopPlayerState = {
        hp: 100,
        max: 100,
        dead: 0,
        stun: 0,
        block: false,
        inv: 0,
        buffA: 0,
        buffD: 0,
        a: null,
        artSeq: null,
        artCharge: null,
        actAnim: null,
        umbrella: null,
        sweepReady: null,
        lightning: null,
        mistStance: null,
        statuses: { poison: { active: 0 }, burn: { active: 0 }, lightning: { active: 0 } },
      };
      let ledge: { px: number; pz: number; nx: number; nz: number; tx: number; tz: number; along: number; minAlong: number; maxAlong: number; topY: number } | null = {
        px: 0,
        pz: -0.42,
        nx: 0,
        nz: -1,
        tx: 1,
        tz: 0,
        along: 0,
        minAlong: -2,
        maxAlong: 2,
        topY: 3.0,
      };
      let climb: { def: { id: string; x0: number; x1: number; z0: number; z1: number; botY: number; topY: number; nx: number; nz: number; kind: 'ladder' | 'ivy' }; y: number } | null = null;
      let move: { a: THREE.Vector3; b: THREE.Vector3; t: number; d: number; arc: number } | null = null;
      let jumpQ = 0.16;
      let swim = false;
      let dive = false;
      let roll = -1;
      let climbCd = 0;
      const travelCalls: Array<[number, number, number, number, number]> = [];
      const ctrl = createFrameLoopController({
        $: dom.$,
        setHidden: dom.setHidden,
        setText: dom.setText,
        setPct: dom.setPct,
        setCls: dom.setCls,
        mountEl,
        R: { render: () => {}, dispose: () => {}, domElement },
        S: new THREE.Scene(),
        C: new THREE.PerspectiveCamera(),
        moon,
        disc: new THREE.Object3D(),
        leaves: new THREE.Object3D(),
        lp,
        lg,
        P,
        pivot: new THREE.Group(),
        torso: new THREE.Group(),
        head: new THREE.Object3D(),
        cape: new THREE.Object3D(),
        kat: new THREE.Object3D(),
        L: [0, 1].map(() => ({ h: new THREE.Object3D(), k: new THREE.Object3D() })),
        A: [0, 1].map(() => ({ s: new THREE.Object3D(), e: new THREE.Object3D() })),
        mark: new THREE.Object3D(),
        look: new THREE.Vector3(),
        pswBladeMat: new THREE.MeshStandardMaterial(),
        w: {
          ceilings: [],
          floorAt: () => 0,
          groundYAt: () => 0,
          waterAtAt: () => null,
          blocked: () => false,
          wallHit: () => null,
          findClimb: () => null,
          findLedge: () => null,
          updateLights: () => {},
          updateRegionStreaming: () => {},
          applyAtmosphere: () => {},
          disposeWorld: () => {},
        },
        coverWorldView: { rects: [], circles: [], plats: [], bushes: [], smokeZones: [] },
        sv: defaultSave(),
        keys: {},
        shots: [],
        pendingTimers: new Set(),
        simTimers: new SimTimerScheduler(),
        getPlayer: () => me,
        getFoes: () => [],
        getArenaSession: () => null,
        isDestroyed: () => false,
        setDestroyed: () => {},
        isTitleMode: () => false,
        isPaused: () => false,
        isExternalPause: () => false,
        getStop: () => 0,
        setStop: () => {},
        addSimTime: () => {},
        getJx: () => 0,
        getJy: () => 0,
        getYaw: () => 0,
        setYaw: () => {},
        getPitch: () => 0.2,
        setPitch: () => {},
        getDist: () => 6,
        getCd: () => 6,
        setCd: () => {},
        getQuality: () => 0,
        setQ: () => {},
        isManualQuality: () => false,
        getTarget: () => null,
        lock: () => {},
        isSprinting: () => false,
        isSneaking: () => false,
        setSneak: () => {},
        isJumpHeld: () => false,
        isDiveHeld: () => false,
        getRoll: () => roll,
        setRoll: (v) => (roll = v),
        getRx: () => 0,
        setRx: () => {},
        getRz: () => 0,
        setRz: () => {},
        getCool: () => 0,
        setCool: () => {},
        getVy: () => 0,
        setVy: () => {},
        getVx: () => 0,
        setVx: () => {},
        getVz: () => 0,
        setVz: () => {},
        getHeight: () => 0,
        setHeight: () => {},
        getBase: () => 0,
        setBase: () => {},
        getLand: () => 0,
        setLand: () => {},
        isHeavyLand: () => false,
        getStam: () => 100,
        setStam: () => {},
        getRest: () => 0,
        setRest: () => {},
        getJumpQ: () => jumpQ,
        setJumpQ: (v) => (jumpQ = v),
        getDodgeQ: () => 0,
        setDodgeQ: () => {},
        getHeal: () => 0,
        getMove: () => move,
        getTool: () => null,
        setTool: () => {},
        isSwimming: () => swim,
        setSwimming: (v) => (swim = v),
        isDiving: () => dive,
        setDiving: (v) => (dive = v),
        getOxy: () => 100,
        setOxy: () => {},
        setFallPeakY: () => {},
        isJumpStompDone: () => false,
        getWallJumpCd: () => 0,
        setWallJumpCd: () => {},
        getNearWall: () => null,
        setNearWall: () => {},
        getNearHugWall: () => null,
        setNearHugWall: () => {},
        getWallHug: () => null,
        getWallHugPull: () => 0,
        setWallHugPull: () => {},
        getWallHugPeek: () => 0,
        setWallHugPeek: () => {},
        getWallHugCd: () => 0,
        setWallHugCd: () => {},
        getLedge: () => ledge,
        setLedge: (v) => (ledge = v),
        getLedgeCd: () => 0,
        setLedgeCd: () => {},
        getClimb: () => climb,
        setClimb: (v) => (climb = v),
        getClimbCd: () => climbCd,
        setClimbCd: (v) => (climbCd = v),
        wasCamUnderwater: () => false,
        setWasCamUnderwater: () => {},
        getShake: () => 0,
        setShake: () => {},
        isLightEnding: () => false,
        hasSkill: () => false,
        hasRelic: () => false,
        hasMibu: () => false,
        qty: () => 0,
        persist: () => {},
        hud: () => {},
        say: () => {},
        sound: () => {},
        burst: () => {},
        die: () => {},
        guardUp: () => {},
        closeUmbrella: () => {},
        detachWallHug: () => {},
        travel: (x, y, z, d, arc) => {
          travelCalls.push([x, y, z, d, arc]);
          move = { a: P.position.clone(), b: new THREE.Vector3(x, y, z), t: 0, d, arc };
          ledge = null;
          climb = null;
          swim = dive = false;
          roll = -1;
        },
        doSweepKick: () => {},
        doHeadStomp: () => {},
        observeCombatPattern: () => {},
        observeBossAction: () => {},
        explore: () => {},
        fightTick: () => {},
        updateArtWaves: () => {},
        updateSpecialFoes: () => {},
        updateArena: () => {},
        updateStatuses: () => {},
        stealthTick: () => {},
        gearTick: () => {},
        questsTick: () => {},
        mapTick: () => {},
        clearSpecialHazards: () => {},
        clearArtWaves: () => {},
        disposeVfx: () => {},
        disposeAudio: () => {},
        unbindUtilityButtons: () => {},
        disposeInput: () => {},
        now: () => 1000,
        requestFrame: () => 1,
        cancelFrame: () => {},
      });

      const prevDoc = (globalThis as { document?: unknown }).document;
      (globalThis as { document?: unknown }).document = { createElement: () => makeFakeEl() };
      try {
        // Test 1: Ledge mantle via تسلق (jumpQ > 0) keeps ledge === null after loop()
        ctrl.loop(1016);
        assert.equal(travelCalls.length, 1);
        assert.deepEqual(travelCalls[0], [0, 3.0, -0.42 + 0.95, 0.36, 0.35]);
        assert.equal(ledge, null);
        assert.equal(move !== null, true);
        assert.equal(dom.getFake('jump').textContent, 'قفز');

        // Test 2: Ladder/ivy top-out keeps climb === null and sets climbCd > 0.36
        move = null;
        climb = {
          def: { id: 'lad_test', x0: -0.5, x1: 0.5, z0: 0, z1: 0.2, botY: 0, topY: 4.0, nx: 0, nz: -1, kind: 'ladder' },
          y: 3.95,
        };
        ctrl.loop(1032); // upDir = 0 -> still on ladder
        assert.equal(travelCalls.length, 1);
        assert.ok(climb !== null);

        const climbCtrl = createFrameLoopController({
          $: dom.$,
          setHidden: dom.setHidden,
          setText: dom.setText,
          setPct: dom.setPct,
          setCls: dom.setCls,
          mountEl,
          R: { render: () => {}, dispose: () => {}, domElement },
          S: new THREE.Scene(),
          C: new THREE.PerspectiveCamera(),
          moon,
          disc: new THREE.Object3D(),
          leaves: new THREE.Object3D(),
          lp,
          lg,
          P,
          pivot: new THREE.Group(),
          torso: new THREE.Group(),
          head: new THREE.Object3D(),
          cape: new THREE.Object3D(),
          kat: new THREE.Object3D(),
          L: [0, 1].map(() => ({ h: new THREE.Object3D(), k: new THREE.Object3D() })),
          A: [0, 1].map(() => ({ s: new THREE.Object3D(), e: new THREE.Object3D() })),
          mark: new THREE.Object3D(),
          look: new THREE.Vector3(),
          pswBladeMat: new THREE.MeshStandardMaterial(),
          w: {
            ceilings: [],
            floorAt: () => 0,
            groundYAt: () => 0,
            waterAtAt: () => null,
            blocked: () => false,
            wallHit: () => null,
            findClimb: () => null,
            findLedge: () => null,
            updateLights: () => {},
            updateRegionStreaming: () => {},
            applyAtmosphere: () => {},
            disposeWorld: () => {},
          },
          coverWorldView: { rects: [], circles: [], plats: [], bushes: [], smokeZones: [] },
          sv: defaultSave(),
          keys: { KeyW: 1 },
          shots: [],
          pendingTimers: new Set(),
          simTimers: new SimTimerScheduler(),
          getPlayer: () => me,
          getFoes: () => [],
          getArenaSession: () => null,
          isDestroyed: () => false,
          setDestroyed: () => {},
          isTitleMode: () => false,
          isPaused: () => false,
          isExternalPause: () => false,
          getStop: () => 0,
          setStop: () => {},
          addSimTime: () => {},
          getJx: () => 0,
          getJy: () => 0,
          getYaw: () => 0,
          setYaw: () => {},
          getPitch: () => 0.2,
          setPitch: () => {},
          getDist: () => 6,
          getCd: () => 6,
          setCd: () => {},
          getQuality: () => 0,
          setQ: () => {},
          isManualQuality: () => false,
          getTarget: () => null,
          lock: () => {},
          isSprinting: () => false,
          isSneaking: () => false,
          setSneak: () => {},
          isJumpHeld: () => false,
          isDiveHeld: () => false,
          getRoll: () => roll,
          setRoll: (v) => (roll = v),
          getRx: () => 0,
          setRx: () => {},
          getRz: () => 0,
          setRz: () => {},
          getCool: () => 0,
          setCool: () => {},
          getVy: () => 0,
          setVy: () => {},
          getVx: () => 0,
          setVx: () => {},
          getVz: () => 0,
          setVz: () => {},
          getHeight: () => 0,
          setHeight: () => {},
          getBase: () => 0,
          setBase: () => {},
          getLand: () => 0,
          setLand: () => {},
          isHeavyLand: () => false,
          getStam: () => 100,
          setStam: () => {},
          getRest: () => 0,
          setRest: () => {},
          getJumpQ: () => 0,
          setJumpQ: () => {},
          getDodgeQ: () => 0,
          setDodgeQ: () => {},
          getHeal: () => 0,
          getMove: () => move,
          getTool: () => null,
          setTool: () => {},
          isSwimming: () => swim,
          setSwimming: (v) => (swim = v),
          isDiving: () => dive,
          setDiving: (v) => (dive = v),
          getOxy: () => 100,
          setOxy: () => {},
          setFallPeakY: () => {},
          isJumpStompDone: () => false,
          getWallJumpCd: () => 0,
          setWallJumpCd: () => {},
          getNearWall: () => null,
          setNearWall: () => {},
          getNearHugWall: () => null,
          setNearHugWall: () => {},
          getWallHug: () => null,
          getWallHugPull: () => 0,
          setWallHugPull: () => {},
          getWallHugPeek: () => 0,
          setWallHugPeek: () => {},
          getWallHugCd: () => 0,
          setWallHugCd: () => {},
          getLedge: () => ledge,
          setLedge: (v) => (ledge = v),
          getLedgeCd: () => 0,
          setLedgeCd: () => {},
          getClimb: () => climb,
          setClimb: (v) => (climb = v),
          getClimbCd: () => climbCd,
          setClimbCd: (v) => (climbCd = v),
          wasCamUnderwater: () => false,
          setWasCamUnderwater: () => {},
          getShake: () => 0,
          setShake: () => {},
          isLightEnding: () => false,
          hasSkill: () => false,
          hasRelic: () => false,
          hasMibu: () => false,
          qty: () => 0,
          persist: () => {},
          hud: () => {},
          say: () => {},
          sound: () => {},
          burst: () => {},
          die: () => {},
          guardUp: () => {},
          closeUmbrella: () => {},
          detachWallHug: () => {},
          travel: (x, y, z, d, arc) => {
            travelCalls.push([x, y, z, d, arc]);
            move = { a: P.position.clone(), b: new THREE.Vector3(x, y, z), t: 0, d, arc };
            ledge = null;
            climb = null;
            swim = dive = false;
            roll = -1;
          },
          doSweepKick: () => {},
          doHeadStomp: () => {},
          observeCombatPattern: () => {},
          observeBossAction: () => {},
          explore: () => {},
          fightTick: () => {},
          updateArtWaves: () => {},
          updateSpecialFoes: () => {},
          updateArena: () => {},
          updateStatuses: () => {},
          stealthTick: () => {},
          gearTick: () => {},
          questsTick: () => {},
          mapTick: () => {},
          clearSpecialHazards: () => {},
          clearArtWaves: () => {},
          disposeVfx: () => {},
          disposeAudio: () => {},
          unbindUtilityButtons: () => {},
          disposeInput: () => {},
          now: () => 1000,
          requestFrame: () => 1,
          cancelFrame: () => {},
        });
        climbCtrl.loop(1016);
        assert.equal(travelCalls.length, 2);
        assert.equal(climb, null);
        assert.ok(climbCd > 0.36);
      } finally {
        if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document;
        else (globalThis as { document?: unknown }).document = prevDoc;
      }
    });
  });
});
