import { SaveState, defaultSave, syncNarrativeMigration, QUESTS } from './narrative';
import { ensureTraining } from '../combat/training';
import { REG } from '../world/world';
import { ALL_MINI_BOSSES } from '../enemies/miniBosses';
import { MAIN_BOSSES } from '../enemies/mainBosses';
import { EndingId } from './storyData';

export const SAVE_SLOT_COUNT = 3;
const LEGACY_KEY = 'yami';
const SLOT_KEY_PREFIX = 'yami_slot_';
const ACTIVE_SLOT_KEY = 'yami_active_slot';
const ALL_TRACKED_BOSSES = Array.from(
  new Set([
    'mb_gate',
    'mb_bamboo',
    'mb_east',
    'mb_temple',
    'mb_north',
    'cap',
    'mnk',
    'oni',
    'boss',
    ...ALL_MINI_BOSSES.map((m) => m.id),
    ...MAIN_BOSSES.map((m) => m.id),
  ])
);

export interface SaveSlotSummary {
  slot: number;
  exists: boolean;
  updatedAt: number;
  playtimeSec: number;
  regionName: string;
  coin: number;
  deaths: number;
  bossDefeated: boolean;
  ending: EndingId | null;
  bossesCount: number;
  totalBosses: number;
  questsDone: number;
  totalQuests: number;
  regionsCount: number;
  totalRegions: number;
  progressPct: number;
  vit: number;
  atk: number;
  killsTotal: number;
}

export function getSlotKey(slot: number): string {
  const s = Math.min(SAVE_SLOT_COUNT, Math.max(1, Math.floor(slot)));
  return `${SLOT_KEY_PREFIX}${s}`;
}

export function migrateLegacySave(): void {
  try {
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (!legacy) return;
    const slot1Key = getSlotKey(1);
    if (!localStorage.getItem(slot1Key)) {
      localStorage.setItem(slot1Key, legacy);
    }
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getActiveSlot(): number {
  migrateLegacySave();
  try {
    const raw = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
    if (Number.isInteger(raw) && raw >= 1 && raw <= SAVE_SLOT_COUNT) return raw;
  } catch {
    // ignore
  }
  // Prefer most recently updated existing slot if none explicitly active
  const latest = getMostRecentSlot();
  return latest ?? 1;
}

export function setActiveSlot(slot: number): void {
  const s = Math.min(SAVE_SLOT_COUNT, Math.max(1, Math.floor(slot)));
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(s));
  } catch {
    // ignore
  }
}

export function hydrateSave(raw: string | null): SaveState {
  const sv = defaultSave();
  if (!raw) return sv;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveState> | null;
    if (parsed && typeof parsed === 'object') {
      const baseSv = defaultSave();
      Object.assign(sv, parsed);
      if (!Array.isArray(parsed.unlockedTools)) {
        delete sv.unlockedTools;
        delete sv.toolUnlockMeta;
      }
      if (!Array.isArray(parsed.unlockedArts)) {
        delete sv.unlockedArts;
        delete sv.artUnlockMeta;
        delete sv.artPurchased;
      }
      if (!Array.isArray(parsed.unlockedSkillBranches)) {
        delete sv.unlockedSkillBranches;
        delete sv.passiveUnlockMeta;
        delete sv.passiveGateReady;
      }
      if (!Array.isArray(parsed.unlockedNinjutsu)) {
        delete sv.unlockedNinjutsu;
        delete sv.ninjutsuUnlockMeta;
      }
      sv.inv = { ...baseSv.inv, ...(parsed.inv && typeof parsed.inv === 'object' ? parsed.inv : {}) };
      sv.q = { ...baseSv.q, ...(parsed.q && typeof parsed.q === 'object' ? parsed.q : {}) };
      sv.qStage = { ...baseSv.qStage, ...(parsed.qStage && typeof parsed.qStage === 'object' ? parsed.qStage : {}) };
      sv.choices = { ...baseSv.choices, ...(parsed.choices && typeof parsed.choices === 'object' ? parsed.choices : {}) };
      sv.buy = { ...baseSv.buy, ...(parsed.buy && typeof parsed.buy === 'object' ? parsed.buy : {}) };
      sv.kills = { ...baseSv.kills, ...(parsed.kills && typeof parsed.kills === 'object' ? parsed.kills : {}) };
      sv.artsLv = { ...baseSv.artsLv, ...(parsed.artsLv && typeof parsed.artsLv === 'object' ? parsed.artsLv : {}) };
      if (!Array.isArray(sv.lv) || sv.lv.length < 5) sv.lv = [...baseSv.lv];
      else if (sv.lv.length < baseSv.lv.length) {
        sv.lv = [...sv.lv, ...baseSv.lv.slice(sv.lv.length)];
      }
      if (!Array.isArray(sv.exploredCells)) sv.exploredCells = [];
      if (!Array.isArray(sv.defeatedMainBosses)) sv.defeatedMainBosses = [];
      if (!Array.isArray(sv.unlockedPostBosses)) sv.unlockedPostBosses = [];
      if (!Array.isArray(sv.defeatedPostBosses)) sv.defeatedPostBosses = [];
      if (!Number.isFinite(sv.coin) || sv.coin < 0) sv.coin = 0;
      if (!Number.isFinite(sv.iron) || sv.iron < 0) sv.iron = 0;
      if (!Number.isFinite(sv.playtimeSec) || (sv.playtimeSec ?? 0) < 0) sv.playtimeSec = 0;
    }
  } catch {
    // ignore corrupted JSON
  }
  syncNarrativeMigration(sv);
  ensureTraining(sv);
  return sv;
}

export function readSlotSave(slot: number): SaveState | null {
  migrateLegacySave();
  try {
    const raw = localStorage.getItem(getSlotKey(slot));
    if (!raw) return null;
    return hydrateSave(raw);
  } catch {
    return null;
  }
}

export function writeSlotSave(slot: number, sv: SaveState): void {
  try {
    sv.updatedAt = Date.now();
    localStorage.setItem(getSlotKey(slot), JSON.stringify(sv));
    setActiveSlot(slot);
  } catch {
    // ignore quota errors
  }
}

export function createFreshSlotSave(slot: number): SaveState {
  const sv = defaultSave();
  sv.introSeen = false;
  sv.playtimeSec = 0;
  sv.updatedAt = Date.now();
  sv.lastRegion = 'قرية أوكيبا';
  syncNarrativeMigration(sv);
  ensureTraining(sv);
  writeSlotSave(slot, sv);
  return sv;
}

export function deleteSlotSave(slot: number): void {
  try {
    localStorage.removeItem(getSlotKey(slot));
  } catch {
    // ignore
  }
}

export function summarizeSave(slot: number, sv: SaveState | null): SaveSlotSummary {
  const totalQuests = Object.keys(QUESTS).length;
  const totalRegions = REG.length;
  if (!sv) {
    return {
      slot,
      exists: false,
      updatedAt: 0,
      playtimeSec: 0,
      regionName: 'خانة فارغة',
      coin: 0,
      deaths: 0,
      bossDefeated: false,
      ending: null,
      bossesCount: 0,
      totalBosses: ALL_TRACKED_BOSSES.length,
      questsDone: 0,
      totalQuests,
      regionsCount: 0,
      totalRegions,
      progressPct: 0,
      vit: 0,
      atk: 0,
      killsTotal: 0,
    };
  }
  const bossesCount = ALL_TRACKED_BOSSES.filter(
    (id) =>
      sv.claimed.includes(id) ||
      (id === 'boss' && sv.boss) ||
      (id === 'oni' && sv.oni) ||
      Boolean(sv.defeatedMainBosses?.includes(id)) ||
      Boolean(sv.defeatedPostBosses?.includes(id))
  ).length;
  const questsDone = Object.keys(QUESTS).filter((id) => (sv.q[id] || 0) === 2).length;
  const regionsCount = Math.min(totalRegions, new Set(sv.seen || []).size);
  const endKey = sv.endingReached || sv.choices?.main_end;
  const ending: EndingId | null =
    endKey === 'seal_light' || endKey === 'shadow_lord' || endKey === 'dragon_severance'
      ? endKey
      : null;

  const bossWeight = (bossesCount / ALL_TRACKED_BOSSES.length) * 50;
  const questWeight = (questsDone / Math.max(1, totalQuests)) * 30;
  const regionWeight = (regionsCount / Math.max(1, totalRegions)) * 20;
  const progressPct = Math.min(100, Math.round(bossWeight + questWeight + regionWeight));

  const killsTotal = Object.values(sv.kills || {}).reduce((a, b) => a + (Number(b) || 0), 0);

  return {
    slot,
    exists: true,
    updatedAt: sv.updatedAt || Date.now(),
    playtimeSec: Math.max(0, Math.floor(sv.playtimeSec || 0)),
    regionName: sv.lastRegion || 'قرية أوكيبا',
    coin: Math.floor(sv.coin || 0),
    deaths: Math.floor(sv.deaths || 0),
    bossDefeated: Boolean(sv.boss),
    ending,
    bossesCount,
    totalBosses: ALL_TRACKED_BOSSES.length,
    questsDone,
    totalQuests,
    regionsCount,
    totalRegions,
    progressPct,
    vit: sv.vit || 0,
    atk: (sv.atk || 0) + (sv.mem?.length || 0),
    killsTotal,
  };
}

export function listSaveSlots(): SaveSlotSummary[] {
  migrateLegacySave();
  return Array.from({ length: SAVE_SLOT_COUNT }, (_, i) => {
    const slot = i + 1;
    return summarizeSave(slot, readSlotSave(slot));
  });
}

export function getMostRecentSlot(): number | null {
  migrateLegacySave();
  let bestSlot: number | null = null;
  let bestTime = -1;
  for (let slot = 1; slot <= SAVE_SLOT_COUNT; slot++) {
    const sv = readSlotSave(slot);
    if (!sv) continue;
    const t = sv.updatedAt || 1;
    if (t > bestTime) {
      bestTime = t;
      bestSlot = slot;
    }
  }
  return bestSlot;
}

export function formatPlaytime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}س ${String(m).padStart(2, '0')}د`;
  if (m > 0) return `${m}د ${String(r).padStart(2, '0')}ث`;
  return `${r}ث`;
}

export function formatSavedDate(ts: number): string {
  if (!ts) return '—';
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '—';
  }
}
