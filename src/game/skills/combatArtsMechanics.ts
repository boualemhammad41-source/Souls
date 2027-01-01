import type { SaveState } from '../narrative/narrative';
import type { CombatArtDef, CombatArtId } from './combatArts';

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface DragonFangTargetInfo {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  dead: boolean;
  ally: boolean;
  type: string;
  isBoss?: boolean;
  isMainBoss?: boolean;
  isMiniBoss?: boolean;
  broken?: number;
  hurt?: number;
  shock?: number;
  peril?: number;
  phase?: number;
  armorTag?: boolean;
  isGuarding?: boolean;
  shieldUp?: boolean;
}

export type IsBlockedFn = (x: number, z: number, radius: number, y?: number) => boolean;

export interface DragonFangPrecheckResult {
  ok: boolean;
  reason?: string;
}

export interface WrapPermissionResult {
  allowed: boolean;
  reason?: string;
}

export interface WrapDestinationResult {
  ok: boolean;
  x: number;
  z: number;
  destAngle: number;
  radius: number;
  reason?: string;
}

export interface WrapStepResult {
  active: boolean;
  completed: boolean;
  aborted: boolean;
  reason?: string;
  x: number;
  z: number;
  faceRotY: number;
  nextProgress: number;
}

export const DRAGON_FANG_MAX_RANGE = 11.5;
export const DRAGON_FANG_WRAP_LOST_RANGE = 12.5;
export const DRAGON_FANG_MIN_BODY_RADIUS = 1.25;

export function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function canStartCombatArtEmblemCheck(opts: {
  sv: SaveState;
  def: CombatArtDef;
  unlocked: boolean;
  lv: number;
  h: number;
  spirit: number;
  stam: number;
  isTraining: boolean;
  dragonFangCheck?: DragonFangPrecheckResult;
}): { ok: boolean; reason?: string; costToSpend: number } {
  const { def, unlocked, lv, h, spirit, stam, isTraining, dragonFangCheck } = opts;
  if (!unlocked || lv <= 0) {
    return { ok: false, reason: 'هذه التقنية القتالية مقفلة ولم تُكتسب بعد', costToSpend: 0 };
  }
  if (h > 0.1 && def.air === 'ground') {
    return { ok: false, reason: `${def.name}: تتطلب الوقوف على الأرض`, costToSpend: 0 };
  }
  if (!isTraining && spirit < def.cost) {
    return { ok: false, reason: `رموز أرواح غير كافية (${spirit}/${def.cost} مطلوبة لـ${def.name})`, costToSpend: 0 };
  }
  if (stam < 6) {
    return { ok: false, reason: 'طاقة غير كافية لتنفيذ التقنية', costToSpend: 0 };
  }
  if (dragonFangCheck && !dragonFangCheck.ok) {
    return { ok: false, reason: dragonFangCheck.reason || 'لا يوجد هدف صالح لتنفيذ ناب التنين', costToSpend: 0 };
  }
  return { ok: true, costToSpend: isTraining ? 0 : def.cost };
}

export function validateDragonFangStart(
  playerPos: Vec3Like,
  target: DragonFangTargetInfo | null,
  isBlocked: IsBlockedFn,
  arenaBounds?: readonly [number, number, number, number] | null
): DragonFangPrecheckResult {
  if (!target || target.dead || target.ally) {
    return { ok: false, reason: 'ناب التنين يتطلب تحديد عدو قريب عبر Target Lock أو أمامك!' };
  }
  const dx = target.x - playerPos.x;
  const dz = target.z - playerPos.z;
  const dist = Math.hypot(dx, dz);
  if (dist > DRAGON_FANG_MAX_RANGE || Math.abs(target.y - playerPos.y) > 3.2) {
    return { ok: false, reason: 'الهدف خارج نطاق اندفاع ناب التنين!' };
  }
  const stopDist = Math.max(0.5, dist - Math.max(0.9, 0.75 * target.scale + 0.45));
  if (stopDist > 0.4 && dist > 0.1) {
    const ux = dx / dist;
    const uz = dz / dist;
    const steps = Math.max(2, Math.ceil(stopDist / 0.6));
    for (let i = 1; i <= steps; i++) {
      const s = (stopDist * i) / steps;
      const sx = playerPos.x + ux * s;
      const sz = playerPos.z + uz * s;
      if (arenaBounds && (sx < arenaBounds[0] + 0.5 || sx > arenaBounds[1] - 0.5 || sz < arenaBounds[2] + 0.5 || sz > arenaBounds[3] - 0.5)) {
        return { ok: false, reason: 'حاجز الساحة يمنع مسار الاندفاع!' };
      }
      if (isBlocked(sx, sz, 0.36, playerPos.y)) {
        return { ok: false, reason: 'عائق أو جدار يعترض مسار اندفاع ناب التنين!' };
      }
    }
  }
  return { ok: true };
}

export function canWrapBehindTarget(foe: DragonFangTargetInfo): WrapPermissionResult {
  if (foe.dead || foe.ally) {
    return { allowed: false, reason: 'فُقد الهدف قبل بدء الالتفاف.' };
  }
  if (foe.type === 'oni' || foe.type === 'colossus_golem') {
    return { allowed: false, reason: 'حجم هذا الزعيم وصلابته يمنعان الالتفاف خلفه!' };
  }
  const isBossTier = !!(foe.isBoss || foe.isMainBoss || foe.isMiniBoss);
  const vulnerableOpening = (foe.broken || 0) > 0 || (foe.shock || 0) > 0 || (foe.hurt || 0) > 0;
  if (isBossTier) {
    if ((foe.peril || 0) > 0) {
      return { allowed: false, reason: 'الهجوم الخطر للزعيم يمنع الالتفاف خلفه!' };
    }
    if ((foe.phase || 1) >= 2 && !vulnerableOpening) {
      return { allowed: false, reason: 'قوة الزعيم في هذه المرحلة تقاوم الالتفاف!' };
    }
    if (foe.armorTag && !vulnerableOpening) {
      return { allowed: false, reason: 'صلابة هذا الزعيم تمنع الالتفاف دون إرباكه!' };
    }
    if (foe.isGuarding && !vulnerableOpening) {
      return { allowed: false, reason: 'دفاع الزعيم متماسك — اكسر توازنه قبل الالتفاف!' };
    }
  }
  return { allowed: true };
}

function insideBounds(x: number, z: number, bounds?: readonly [number, number, number, number] | null): boolean {
  if (!bounds) return true;
  return x >= bounds[0] + 0.65 && x <= bounds[1] - 0.65 && z >= bounds[2] + 0.65 && z <= bounds[3] - 0.65;
}

export function computeWrapDestination(
  playerPos: Vec3Like,
  foe: DragonFangTargetInfo,
  isBlocked: IsBlockedFn,
  arenaBounds?: readonly [number, number, number, number] | null
): WrapDestinationResult {
  const minR = Math.max(DRAGON_FANG_MIN_BODY_RADIUS, 0.92 * foe.scale + 0.48);
  const desiredR = Math.max(minR + 0.25, 1.35 * foe.scale + 0.55);
  const baseBackAngle = normalizeAngle(foe.rotY + Math.PI);
  const startAngle = normalizeAngle(Math.atan2(playerPos.x - foe.x, playerPos.z - foe.z));

  const angleOffsets = [0, 0.28, -0.28, 0.52, -0.52];
  const radiusCandidates = [desiredR, Math.max(minR, desiredR - 0.28)];

  for (const r of radiusCandidates) {
    for (const off of angleOffsets) {
      const destAngle = normalizeAngle(baseBackAngle + off);
      const dx = foe.x + Math.sin(destAngle) * r;
      const dz = foe.z + Math.cos(destAngle) * r;
      if (!insideBounds(dx, dz, arenaBounds)) continue;
      if (isBlocked(dx, dz, 0.42, playerPos.y)) continue;

      // Also ensure at least one flank side (+1 or -1) has an unobstructed curved arc
      const diffBase = normalizeAngle(destAngle - startAngle);
      const preferredSign = diffBase >= 0 ? 1 : -1;
      let arcClear = false;
      for (const sgn of [preferredSign, -preferredSign]) {
        const rawDelta = normalizeAngle(destAngle - startAngle);
        const signedDelta =
          sgn > 0
            ? rawDelta >= 0
              ? rawDelta
              : rawDelta + Math.PI * 2
            : rawDelta <= 0
              ? rawDelta
              : rawDelta - Math.PI * 2;
        if (Math.abs(signedDelta) > Math.PI * 1.45) continue;

        let clear = true;
        const startDist = Math.max(minR, Math.hypot(playerPos.x - foe.x, playerPos.z - foe.z));
        for (let st = 1; st <= 4; st++) {
          const u = st / 5;
          const ang = startAngle + signedDelta * u;
          const arcR = startDist + (r - startDist) * u + Math.sin(u * Math.PI) * 0.25;
          const ax = foe.x + Math.sin(ang) * arcR;
          const az = foe.z + Math.cos(ang) * arcR;
          if (!insideBounds(ax, az, arenaBounds) || isBlocked(ax, az, 0.38, playerPos.y)) {
            clear = false;
            break;
          }
        }
        if (clear) {
          arcClear = true;
          break;
        }
      }

      if (arcClear) {
        return { ok: true, x: dx, z: dz, destAngle, radius: r };
      }
    }
  }

  return {
    ok: false,
    x: playerPos.x,
    z: playerPos.z,
    destAngle: startAngle,
    radius: desiredR,
    reason: 'لا توجد مساحة آمنة خلف العدو للالتفاف!',
  };
}

export function stepDragonFangWrap(params: {
  progress: number;
  dur: number;
  dt: number;
  startAngle: number;
  startRadius: number;
  sideSign: 1 | -1;
  playerPos: Vec3Like;
  foe: DragonFangTargetInfo | null;
  lockStillMatches: boolean;
  isBlocked: IsBlockedFn;
  arenaBounds?: readonly [number, number, number, number] | null;
}): WrapStepResult {
  const { progress, dur, dt, startAngle, startRadius, sideSign, playerPos, foe, lockStillMatches, isBlocked, arenaBounds } = params;
  if (!foe || foe.dead || foe.ally || !lockStillMatches) {
    return {
      active: false,
      completed: false,
      aborted: true,
      reason: 'فُقد الهدف أثناء الالتفاف!',
      x: playerPos.x,
      z: playerPos.z,
      faceRotY: foe ? Math.atan2(foe.x - playerPos.x, foe.z - playerPos.z) : 0,
      nextProgress: progress,
    };
  }
  const distToFoe = Math.hypot(foe.x - playerPos.x, foe.z - playerPos.z);
  if (distToFoe > DRAGON_FANG_WRAP_LOST_RANGE || Math.abs(foe.y - playerPos.y) > 3.5) {
    return {
      active: false,
      completed: false,
      aborted: true,
      reason: 'ابتعد العدو عن نطاق الالتفاف!',
      x: playerPos.x,
      z: playerPos.z,
      faceRotY: Math.atan2(foe.x - playerPos.x, foe.z - playerPos.z),
      nextProgress: progress,
    };
  }
  const perm = canWrapBehindTarget(foe);
  if (!perm.allowed) {
    return {
      active: false,
      completed: false,
      aborted: true,
      reason: perm.reason,
      x: playerPos.x,
      z: playerPos.z,
      faceRotY: Math.atan2(foe.x - playerPos.x, foe.z - playerPos.z),
      nextProgress: progress,
    };
  }

  const nextProgress = Math.min(1, progress + dt / Math.max(0.08, dur));
  const easeT = nextProgress < 0.5 ? 2 * nextProgress * nextProgress : 1 - (-2 * nextProgress + 2) ** 2 / 2;

  const minR = Math.max(DRAGON_FANG_MIN_BODY_RADIUS, 0.92 * foe.scale + 0.48);
  const destInfo = computeWrapDestination(playerPos, foe, isBlocked, arenaBounds);
  if (!destInfo.ok) {
    return {
      active: false,
      completed: false,
      aborted: true,
      reason: destInfo.reason,
      x: playerPos.x,
      z: playerPos.z,
      faceRotY: Math.atan2(foe.x - playerPos.x, foe.z - playerPos.z),
      nextProgress: progress,
    };
  }

  const rawDelta = normalizeAngle(destInfo.destAngle - startAngle);
  const signedDelta =
    sideSign > 0
      ? rawDelta >= 0
        ? rawDelta
        : rawDelta + Math.PI * 2
      : rawDelta <= 0
        ? rawDelta
        : rawDelta - Math.PI * 2;
  // Cap arc delta to avoid weird multi-turn spinning if enemy rotated rapidly
  const clampedDelta = Math.max(-Math.PI * 1.35, Math.min(Math.PI * 1.35, signedDelta));

  const ang = startAngle + clampedDelta * easeT;
  const r0 = Math.max(minR, startRadius);
  const curR = Math.max(minR, r0 + (destInfo.radius - r0) * easeT + Math.sin(easeT * Math.PI) * 0.28);
  const nx = foe.x + Math.sin(ang) * curR;
  const nz = foe.z + Math.cos(ang) * curR;

  if (!insideBounds(nx, nz, arenaBounds) || isBlocked(nx, nz, 0.38, playerPos.y)) {
    return {
      active: false,
      completed: false,
      aborted: true,
      reason: 'عائق يمنع إكمال الالتفاف خلف العدو!',
      x: playerPos.x,
      z: playerPos.z,
      faceRotY: Math.atan2(foe.x - playerPos.x, foe.z - playerPos.z),
      nextProgress: progress,
    };
  }

  const faceRotY = Math.atan2(foe.x - nx, foe.z - nz);
  return {
    active: nextProgress < 1,
    completed: nextProgress >= 1,
    aborted: false,
    x: nx,
    z: nz,
    faceRotY,
    nextProgress,
  };
}

export function isNewOriginalCombatArt(id: CombatArtId): boolean {
  return id === 'crescent_reaper' || id === 'heaven_splitter' || id === 'dragon_fang';
}
