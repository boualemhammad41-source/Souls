import * as T from 'three';
import type { ProstheticFormId } from '../skills/prosthetics';
import type { FoeMesh } from './combat';

export interface UmbrellaState {
  t: number;
  held: boolean;
  toggled: boolean;
  formId: ProstheticFormId;
  charges: number;
  spinCd: number;
}

export interface UmbrellaPlayerState {
  dead: number;
  since: number;
  win: number;
  last: number;
  umbrella: UmbrellaState | null;
  toolCombo: {
    i: number;
    t: number;
    aim: FoeMesh | null;
    azure?: boolean;
    charges?: number;
    formId?: ProstheticFormId;
    greatRaven?: boolean;
  } | null;
}

export interface UmbrellaControllerContext {
  pivot?: T.Object3D;
  getPlayer: () => UmbrellaPlayerState;
  getPlayerPos: () => T.Vector3;
  getForward: () => T.Vector3;
  getAimTarget: () => FoeMesh | null;
  isVisualBlocked: () => boolean;
  guardUp: () => void;
  strike: (kind: number) => void;
  hud: () => void;
  spawnSlashWave: (pt: T.Vector3, radius: number, col: number, alpha?: number, tilt?: number) => void;
  sound: (freq: number, duration: number) => void;
  nowSec?: () => number;
}

export interface UmbrellaController {
  dome: T.Group | null;
  openUmbrella: (formId: ProstheticFormId) => void;
  closeUmbrella: (keepCombo?: boolean) => void;
  executeProjectedForce: () => void;
  trySpinDeflect: () => boolean;
  releaseUmbrella: () => void;
  updateVisual: (dt: number) => void;
}

export function createUmbrellaController(ctx: UmbrellaControllerContext): UmbrellaController {
  let umbrellaDome: T.Group | null = null;
  let umbrellaMat: T.MeshStandardMaterial | null = null;
  let umbrellaRimMat: T.MeshStandardMaterial | null = null;

  if (ctx.pivot) {
    umbrellaMat = new T.MeshStandardMaterial({
      color: 0x687684,
      roughness: 0.45,
      metalness: 0.55,
      side: T.DoubleSide,
    });
    umbrellaRimMat = new T.MeshStandardMaterial({
      color: 0xc2d0dc,
      roughness: 0.35,
      metalness: 0.7,
      emissive: 0x16202b,
      emissiveIntensity: 0.6,
    });
    umbrellaDome = new T.Group();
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
    ctx.pivot.add(umbrellaDome);
  }

  const getNowSec = () => ctx.nowSec?.() ?? performance.now() / 1000;

  const openUmbrella = (formId: ProstheticFormId) => {
    const me = ctx.getPlayer();
    ctx.guardUp();
    me.since = 0;
    me.win = formId === 'umbrella_magnet' ? 0.36 : formId === 'umbrella_lilac' ? 0.32 : 0.25;
    me.last = getNowSec();
    me.umbrella = { t: 0, held: true, toggled: false, formId, charges: 0, spinCd: 0 };
    if (umbrellaMat && umbrellaRimMat) {
      const uCol = formId === 'umbrella_lilac' ? 0xc068ff : formId === 'umbrella_magnet' ? 0x5aa8ff : 0x8e9ca8;
      umbrellaMat.color.setHex(uCol);
      umbrellaRimMat.emissive.setHex(
        formId === 'umbrella_lilac' ? 0x561888 : formId === 'umbrella_magnet' ? 0x164488 : 0x16202b,
      );
    }
    ctx.sound(760, 0.12);
    ctx.hud();
  };

  const closeUmbrella = (keepCombo = true) => {
    const me = ctx.getPlayer();
    if (!me.umbrella) return;
    const u = me.umbrella;
    me.umbrella = null;
    if (keepCombo && u.charges > 0) {
      me.toolCombo = { i: 5, t: 0.95, aim: ctx.getAimTarget(), charges: u.charges, formId: u.formId };
    }
    ctx.hud();
  };

  const executeProjectedForce = () => {
    const me = ctx.getPlayer();
    if (!me.umbrella) return;
    const u = me.umbrella;
    me.umbrella = null;
    me.toolCombo = { i: 5, t: 0.9, aim: ctx.getAimTarget(), charges: u.charges, formId: u.formId };
    ctx.strike(0);
  };

  const trySpinDeflect = (): boolean => {
    const me = ctx.getPlayer();
    if (!me.umbrella || me.umbrella.spinCd > 0) return false;
    const fId = me.umbrella.formId;
    me.umbrella.spinCd = 0.36;
    me.since = 0;
    me.win = fId === 'umbrella_magnet' ? 0.38 : fId === 'umbrella_lilac' ? 0.35 : 0.28;
    me.last = getNowSec();
    const pPos = ctx.getPlayerPos();
    ctx.spawnSlashWave(
      pPos.clone().addScaledVector(ctx.getForward(), 0.7),
      1.65,
      fId === 'umbrella_lilac' ? 0xc068ff : fId === 'umbrella_magnet' ? 0x5aa8ff : 0x9ec0e0,
      1.05,
      Math.PI / 2,
    );
    ctx.sound(860, 0.08);
    return true;
  };

  const releaseUmbrella = () => {
    const me = ctx.getPlayer();
    if (!me.umbrella || !me.umbrella.held) return;
    me.umbrella.held = false;
    // Quick tap (< 0.24s) keeps the umbrella toggled open; holding >= 0.24s closes on release!
    if (me.umbrella.t >= 0.24) {
      closeUmbrella(true);
    } else {
      me.umbrella.toggled = true;
    }
  };

  const updateVisual = (dt: number) => {
    if (!umbrellaDome) return;
    const me = ctx.getPlayer();
    umbrellaDome.visible = !!(me.umbrella && !me.dead && !ctx.isVisualBlocked());
    if (umbrellaDome.visible && me.umbrella) {
      if (me.umbrella.spinCd > 0) {
        umbrellaDome.rotation.z += dt * 20;
      } else {
        umbrellaDome.rotation.z *= Math.exp(-dt * 14);
      }
    }
  };

  return {
    dome: umbrellaDome,
    openUmbrella,
    closeUmbrella,
    executeProjectedForce,
    trySpinDeflect,
    releaseUmbrella,
    updateVisual,
  };
}
