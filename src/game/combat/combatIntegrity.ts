/**
 * Phase 1 Critical Combat Integrity Helpers (C1–C4).
 * Pure, testable primitives shared by engine.ts and specialHazards.ts:
 * - C1: Centralized foe HP damage, phase transitions, and break/death guards.
 * - C2: Per-attack-instance Sweep jump deduplication and lifecycle reset.
 * - C3: Pause-aware simulation timer scheduler with owner/global cancellation.
 * - C4: Divine Abduction projectile action resolution (dissipate pistol/ground_wave).
 */

export interface FoeDamageState {
  hp: number;
  po: number;
  broken: number;
  dead: boolean;
  phase: number;
  phase2Trig?: boolean;
  phase3Trig?: boolean;
  vuln?: number;
  y: {
    hp: number;
    phase2HpPct?: number;
    phase3HpPct?: number;
  };
}

export interface ApplyFoeHpDamageOptions {
  /** Whether to apply u.vuln (1.35x) and ally-on-broken (1.45x). Default true. Set false if caller already multiplied vulnMul. */
  applyVuln?: boolean;
  /** If true (and not fromAlly), broken targets may take chip HP clamped at >= 1 and extend broken duration. */
  allowBroken?: boolean;
  /** Ally damage bypasses broken guard and executes deathblow if HP reaches <= 0. */
  fromAlly?: boolean;
  /** Whether to check phase2HpPct / phase3HpPct transitions after HP reduction. Default true. */
  checkPhase?: boolean;
  /** Whether to trigger broke / ally deathblow checks after damage and phase checks. Default true. */
  checkBreak?: boolean;
  /** Callback executed after HP reduction and phase transition check, before break/death check (e.g. addPo, stagger, FX). */
  afterHpChange?: () => void;
  onPhase2?: () => void;
  onPhase3?: () => void;
  onBreak?: () => void;
  onAllyKill?: () => void;
}

export interface ApplyFoeHpDamageResult {
  applied: boolean;
  damageDealt: number;
  vMul: number;
  triggeredPhase: 2 | 3 | null;
  triggeredBreak: boolean;
  triggeredAllyKill: boolean;
}

export function applyFoeHpDamageCore(
  u: FoeDamageState,
  rawHp: number,
  opts: ApplyFoeHpDamageOptions = {}
): ApplyFoeHpDamageResult {
  const fromAlly = !!opts.fromAlly;
  const allowBroken = !!opts.allowBroken;
  const applyVuln = opts.applyVuln !== false;
  const checkPhase = opts.checkPhase !== false;
  const checkBreak = opts.checkBreak !== false;

  if (u.dead || (u.broken > 0 && !fromAlly && !allowBroken)) {
    return {
      applied: false,
      damageDealt: 0,
      vMul: 1,
      triggeredPhase: null,
      triggeredBreak: false,
      triggeredAllyKill: false,
    };
  }

  const vMul = applyVuln
    ? ((u.vuln || 0) > 0 ? 1.35 : 1) * (fromAlly && u.broken > 0 ? 1.45 : 1)
    : 1;
  const damageDealt = rawHp * vMul;

  if (u.broken > 0 && allowBroken && !fromAlly) {
    u.hp = Math.max(1, u.hp - damageDealt);
    u.broken = Math.max(u.broken, 2.6);
    return {
      applied: true,
      damageDealt,
      vMul,
      triggeredPhase: null,
      triggeredBreak: false,
      triggeredAllyKill: false,
    };
  }

  u.hp -= damageDealt;

  let triggeredPhase: 2 | 3 | null = null;
  if (checkPhase) {
    if (u.y.phase2HpPct && u.phase === 1 && !u.phase2Trig && u.hp > 0 && u.hp <= u.y.hp * u.y.phase2HpPct) {
      triggeredPhase = 2;
      opts.onPhase2?.();
    } else if (u.y.phase3HpPct && u.phase === 2 && !u.phase3Trig && u.hp > 0 && u.hp <= u.y.hp * u.y.phase3HpPct) {
      triggeredPhase = 3;
      opts.onPhase3?.();
    }
  }

  opts.afterHpChange?.();

  let triggeredBreak = false;
  let triggeredAllyKill = false;
  if (checkBreak) {
    if (fromAlly && u.hp <= 0) {
      triggeredAllyKill = true;
      opts.onAllyKill?.();
    } else if (u.hp <= 0 || (u.broken <= 0 && u.po >= 100)) {
      triggeredBreak = true;
      opts.onBreak?.();
    }
  }

  return {
    applied: true,
    damageDealt,
    vMul,
    triggeredPhase,
    triggeredBreak,
    triggeredAllyKill,
  };
}

export interface SweepTrackerState {
  lastSweepAtk: object | null;
}

/**
 * Deduplicates sweep jump registration per active attack instance rather than MoveKey,
 * so consecutive sweeps reusing the same MoveKey object register as separate sweeps.
 */
export function tryRegisterSweepJump(state: SweepTrackerState, atkInstance: object): boolean {
  if (state.lastSweepAtk === atkInstance) return false;
  state.lastSweepAtk = atkInstance;
  return true;
}

export function resetSweepTracker(state: SweepTrackerState): void {
  state.lastSweepAtk = null;
}

export interface SimTimerEntry {
  fn: () => void;
  remaining: number;
  owner?: unknown;
  cancelled?: boolean;
}

/**
 * Single pause-compatible simulation timer scheduler driven by the game loop's dt.
 * Timers freeze while paused and advance strictly by simulation dt on resume (no burst).
 */
export class SimTimerScheduler {
  private entries: SimTimerEntry[] = [];
  private activeDue: SimTimerEntry[] = [];

  schedule(fn: () => void, delaySec: number, owner?: unknown): SimTimerEntry {
    const entry: SimTimerEntry = {
      fn,
      remaining: Math.max(0, delaySec),
      owner,
    };
    this.entries.push(entry);
    return entry;
  }

  cancel(entry: SimTimerEntry): void {
    entry.cancelled = true;
    const idx = this.entries.indexOf(entry);
    if (idx >= 0) this.entries.splice(idx, 1);
  }

  clearOwner(owner: unknown): void {
    if (owner === undefined) return;
    for (let i = this.entries.length - 1; i >= 0; i--) {
      if (this.entries[i].owner === owner) {
        this.entries[i].cancelled = true;
        this.entries.splice(i, 1);
      }
    }
    for (const e of this.activeDue) {
      if (e.owner === owner) e.cancelled = true;
    }
  }

  clearAll(): void {
    for (const e of this.entries) e.cancelled = true;
    this.entries.length = 0;
    for (const e of this.activeDue) e.cancelled = true;
  }

  pendingCount(): number {
    return this.entries.length;
  }

  step(dt: number, paused = false): void {
    if (paused || dt <= 0 || this.entries.length === 0) return;
    const due: SimTimerEntry[] = [];
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const e = this.entries[i];
      e.remaining -= dt;
      if (e.remaining <= 0) {
        due.push(e);
        this.entries.splice(i, 1);
      }
    }
    due.reverse();
    const prevDue = this.activeDue;
    this.activeDue = [...prevDue, ...due];
    try {
      for (const e of due) {
        if (!e.cancelled) e.fn();
      }
    } finally {
      this.activeDue = prevDue;
    }
  }
}

/**
 * Determines how Divine Abduction interacts with an enemy projectile.
 * Kurogane's 'pistol' bullets and 'ground_wave' shockwaves must dissipate cleanly
 * and never reflect back to inflict posture or HP damage.
 */
export function resolveAbductionProjectileAction(kind: string): 'dissipate' | 'reflect' {
  if (kind === 'pistol' || kind === 'ground_wave') return 'dissipate';
  return 'reflect';
}
