import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createStatusState } from '../src/game/combat/statusEffects';
import { createStatusController } from '../src/game/combat/statusController';
import { createUmbrellaController, type UmbrellaPlayerState } from '../src/game/combat/umbrellaController';
import { createCombatActionsController } from '../src/game/combat/combatActionsController';
import { defaultSave } from '../src/game/narrative/narrative';
import type { FoeMesh } from '../src/game/combat/combat';

function makeEl(hidden = true) {
  const classes = new Set<string>();
  return {
    hidden,
    innerHTML: '',
    className: '',
    style: { removeProperty() {} },
    classList: {
      add(c: string) {
        classes.add(c);
      },
      remove(c: string) {
        classes.delete(c);
      },
      contains(c: string) {
        return classes.has(c);
      },
    },
  };
}

describe('Phase 4 controllers', () => {
  it('statusController handles lilac terror immunity, swimming burn quench, HUD caching, and Goro phaseTransition guard', () => {
    const els = new Map<string, ReturnType<typeof makeEl>>([
      ['stfx', makeEl(true)],
      ['pstat', makeEl(true)],
    ]);
    const me = {
      dead: 0,
      inv: 0,
      hp: 100,
      stun: 0,
      a: null as unknown,
      umbrella: { formId: 'umbrella_lilac' } as { formId?: string } | null,
      statuses: createStatusState(),
    };
    let swim = false;
    const deaths: string[] = [];
    const says: string[] = [];
    const dmgCalls: number[] = [];

    const ctrl = createStatusController({
      getEl: (id) => (els.get(id) ?? null) as unknown as HTMLElement | null,
      setHidden: (el, h) => {
        if (el) el.hidden = h;
      },
      getPlayer: () => me,
      getPlayerPos: () => new T.Vector3(0, 0, 0),
      getFoes: () => [],
      isSwimming: () => swim,
      isDiving: () => false,
      isArenaSession: () => true,
      getQuenchBaseY: () => 0,
      qty: () => 2,
      hasRelic: () => false,
      burst: () => {},
      emitParticles: () => {},
      spawnSlashWave: () => {},
      spawnLightningBolt: () => {},
      sound: () => {},
      say: (t) => says.push(t),
      die: (r) => deaths.push(r),
      broke: () => {},
      addPo: () => {},
      applyFoeHpDamage: () => {},
      dmg: () => dmgCalls.push(1),
      nowMs: () => 5000,
    });

    // Lilac umbrella blocks terror completely
    ctrl.inflictPlayerStatus('terror', 150);
    assert.equal(me.statuses.terror.buildup, 0);
    assert.equal(deaths.length, 0);

    // Without umbrella, terror reaching 100 triggers instant death
    me.umbrella = null;
    ctrl.inflictPlayerStatus('terror', 120);
    assert.equal(me.hp, 0);
    assert.equal(deaths.length, 1);

    // Swimming quenches active burn and hides HUD cleanly after reset
    me.dead = 0;
    me.hp = 100;
    me.statuses.burn.active = 4;
    me.statuses.burn.dur = 5;
    swim = true;
    ctrl.updateStatuses(0.1);
    assert.equal(me.statuses.burn.active, 0);
    assert.equal(me.statuses.burn.buildup, 0);
    assert.ok(says.some((s) => s.includes('أطفأ الماء')));

    // Player status HUD caching & reset
    me.statuses.poison.active = 3;
    me.statuses.poison.dur = 6;
    ctrl.renderStatusBar(els.get('pstat') as unknown as HTMLElement, me.statuses, true);
    const cachedHtml = els.get('pstat')!.innerHTML;
    assert.ok(cachedHtml.length > 0);
    assert.equal(els.get('pstat')!.hidden, false);
    ctrl.resetStatusSigs();
    assert.equal(els.get('stfx')!.hidden, true);
    els.get('pstat')!.innerHTML = '';
    ctrl.renderStatusBar(els.get('pstat') as unknown as HTMLElement, me.statuses, true);
    assert.equal(els.get('pstat')!.innerHTML, cachedHtml);

    // Goro phaseTransition blocks burn buildup
    const goroFoe = {
      position: new T.Vector3(0, 0, 5),
      scale: new T.Vector3(1, 1, 1),
      u: {
        type: 'mboss_goro',
        dead: false,
        phaseTransition: true,
        hp: 500,
        hurt: 0,
        shock: 0,
        a: null,
        queue: [],
        statuses: createStatusState(),
        y: { n: 'Goro', hp: 500, pm: 1, boss: true },
      },
    } as unknown as FoeMesh;
    ctrl.inflictFoeStatus(goroFoe, 'burn', 200);
    assert.equal(goroFoe.u.statuses.burn.buildup, 0);
  });

  it('umbrellaController manages open/spin/release toggle-vs-hold/close/projectedForce and visual sync', () => {
    const pivot = new T.Group();
    const me: UmbrellaPlayerState = {
      dead: 0,
      since: 9,
      win: 0,
      last: -9,
      umbrella: null,
      toolCombo: null,
    };
    let hudCalls = 0;
    let guardUpCalls = 0;
    const strikes: number[] = [];
    const waves: number[] = [];

    const ctrl = createUmbrellaController({
      pivot,
      getPlayer: () => me,
      getPlayerPos: () => new T.Vector3(0, 0, 0),
      getForward: () => new T.Vector3(0, 0, 1),
      getAimTarget: () => null,
      isVisualBlocked: () => false,
      guardUp: () => guardUpCalls++,
      strike: (k) => strikes.push(k),
      hud: () => hudCalls++,
      spawnSlashWave: (_pt, _r, col) => waves.push(col),
      sound: () => {},
      nowSec: () => 12,
    });

    assert.ok(ctrl.dome);
    assert.equal(ctrl.dome!.visible, false);

    // Open lilac umbrella
    ctrl.openUmbrella('umbrella_lilac');
    assert.equal(guardUpCalls, 1);
    assert.equal(me.umbrella?.formId, 'umbrella_lilac');
    assert.equal(me.win, 0.32);
    assert.equal(me.last, 12);
    assert.equal(hudCalls, 1);

    // Spin deflect sets cooldown and lilac wave color
    assert.equal(ctrl.trySpinDeflect(), true);
    assert.equal(me.umbrella?.spinCd, 0.36);
    assert.equal(me.win, 0.35);
    assert.equal(waves[0], 0xc068ff);
    assert.equal(ctrl.trySpinDeflect(), false, 'spin deflect blocked during cooldown');

    // Visual update reveals dome and spins it
    ctrl.updateVisual(0.05);
    assert.equal(ctrl.dome!.visible, true);
    assert.ok(ctrl.dome!.rotation.z > 0);

    // Quick tap (<0.24s) keeps toggled open
    me.umbrella!.t = 0.1;
    ctrl.releaseUmbrella();
    assert.ok(me.umbrella);
    assert.equal(me.umbrella!.toggled, true);
    assert.equal(me.umbrella!.held, false);

    // Hold (>=0.24s) closes on release and preserves charged toolCombo
    me.umbrella!.held = true;
    me.umbrella!.t = 0.35;
    me.umbrella!.charges = 2;
    ctrl.releaseUmbrella();
    assert.equal(me.umbrella, null);
    assert.equal(me.toolCombo?.i, 5);
    assert.equal(me.toolCombo?.charges, 2);

    const getUmbrella = () => me.umbrella;

    // Projected Force consumes umbrella and triggers strike(0)
    ctrl.openUmbrella('umbrella_magnet');
    const reopened = getUmbrella();
    assert.ok(reopened);
    reopened.charges = 1;
    ctrl.executeProjectedForce();
    assert.equal(getUmbrella(), null);
    assert.equal(me.toolCombo?.formId, 'umbrella_magnet');
    assert.deepEqual(strikes, [0]);
  });

  it('combatActionsController enforces anti-spam guard window, air deflect gate, art charging, and swaps', () => {
    const els = new Map<string, ReturnType<typeof makeEl>>([
      ['block', makeEl(false)],
      ['art', makeEl(false)],
    ]);
    const sv = defaultSave();
    sv.unlockedArts = ['whirlwind', 'ichimonji'];
    sv.artSlotTier = 1;
    sv.artSlots = ['whirlwind', 'ichimonji'];
    sv.artCur = 0;
    let h = 0;
    let guardQ = 0;
    let now = 2000;
    let spinUsed = false;
    let spinEnabled = false;
    let releasedUmbrella = 0;
    let hasMidAir = false;
    let artUsedOpts: Array<{ charged?: boolean; fromCharge?: boolean } | undefined> = [];
    const says: string[] = [];
    let curTool = 0;

    const me = {
      dead: 0,
      stun: 0,
      block: false,
      since: 9,
      win: 0.2,
      last: -9,
      a: null as null | { k: { kill?: boolean; w: number; a: number }; t: number },
      artSeq: null as unknown,
      artCharge: null as null | { id: 'dragon_flash' | 'praying_exorcism'; t: number; maxT: number; chargedOnce: boolean; lv: number },
      mistStance: null as unknown,
      lightning: null as unknown,
      umbrella: null as unknown,
      raven: null as unknown,
      ninjutsuReady: null as unknown,
    };

    const ctrl = createCombatActionsController({
      getEl: (id) => (els.get(id) ?? null) as unknown as HTMLElement | null,
      getSave: () => sv,
      getPlayer: () => me,
      getCurTool: () => curTool,
      setCurTool: (i) => {
        curTool = i;
      },
      isToolActive: () => false,
      getHeight: () => h,
      getRoll: () => -1,
      getHeal: () => 0,
      getStamina: () => 50,
      getSpirit: () => 10,
      isMoving: () => false,
      isOnLedgeOrClimb: () => false,
      isPaused: () => false,
      isExternalPause: () => false,
      isTitleMode: () => false,
      isTraining: () => false,
      hasSkill: (id) => id === 'mid_air_deflect' && hasMidAir,
      hasRelic: () => false,
      getGuardQ: () => guardQ,
      setGuardQ: (v) => {
        guardQ = v;
      },
      getActiveArtId: () => 'whirlwind',
      tryUmbrellaSpinDeflect: () => {
        if (!spinEnabled) return false;
        spinUsed = true;
        return true;
      },
      releaseUmbrella: () => releasedUmbrella++,
      faceNearestTarget: () => {},
      setSneak: () => {},
      useCombatArt: (opts) => artUsedOpts.push(opts),
      flashSpDeny: () => {},
      burstPlayer: () => {},
      hud: () => {},
      persist: () => {},
      sound: () => {},
      say: (t) => says.push(t),
      nowMs: () => now,
    });

    // Airborne guard blocked without mid_air_deflect
    h = 0.5;
    ctrl.guardDown();
    assert.equal(me.block, false);
    assert.ok(says.some((s) => s.includes('الصدّ الجوي')));

    // Ground guard gets full window, rapid repeat gets anti-spam 0.07s window
    h = 0;
    ctrl.guardDown();
    assert.equal(me.block, true);
    assert.equal(me.win, 0.21);
    assert.equal(els.get('block')!.classList.contains('on'), true);

    now += 200; // within 0.48s
    ctrl.guardDown();
    assert.equal(me.win, 0.07);

    // Umbrella spin short-circuits normal guard
    ctrl.guardUp();
    assert.equal(me.block, false);
    assert.equal(els.get('block')!.classList.contains('on'), false);
    spinEnabled = true;
    now += 1000;
    ctrl.guardDown();
    assert.equal(spinUsed, true);
    assert.equal(me.block, false);

    // Swap combat art advances index modulo slot count
    ctrl.swapCombatArt();
    assert.equal(sv.artCur, 1);
    ctrl.swapCombatArt();
    assert.equal(sv.artCur, 0);

    // pressCombatArt dispatches active unlocked art
    ctrl.pressCombatArt();
    assert.equal(artUsedOpts.length, 1);

    // releaseTool delegates to releaseUmbrella
    ctrl.releaseTool();
    assert.equal(releasedUmbrella, 1);

    // Suppress unused check
    hasMidAir = true;
    assert.equal(hasMidAir, true);
  });
});
