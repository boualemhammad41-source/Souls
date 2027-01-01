import type { SaveState } from '../narrative/narrative';
import { NINJUTSU_ARTS, NINJUTSU_MAP, type NinjutsuId } from './ninjutsu';

export type NinjutsuUnlockMethod = 'boss_deathblow' | 'npc_quest' | 'region_secret';
export type NinjutsuUIState = 'locked' | 'in_progress' | 'available' | 'unlocked';

export interface NinjutsuUnlockMeta {
  ninjutsuId: NinjutsuId;
  method: NinjutsuUnlockMethod;
  sourceId: string;
  sourceName: string;
  unlockedAt: number;
}

export interface NinjutsuProgressInfo {
  current: number;
  target: number;
  pct: number;
  label: string;
  hasProgress: boolean;
}

export interface NinjutsuUnlockSpec {
  id: NinjutsuId;
  name: string;
  kanji: string;
  shortDesc: string;
  effectText: string;
  method: NinjutsuUnlockMethod;
  sourceId: string;
  sourceName: string;
  conditionText: string;
  rationale: string;
}

export interface NinjutsuUIStatus {
  id: NinjutsuId;
  state: NinjutsuUIState;
  stateLabel: string;
  badgeText: string;
  canUnlock: boolean;
  progress: NinjutsuProgressInfo;
  noticeTitle: string;
  noticeShortDesc: string;
  noticeEffect: string;
  noticeCondition: string;
  noticeStatus: string;
}

export const NINJUTSU_IDS: readonly NinjutsuId[] = ['bloodsmoke', 'puppeteer', 'bestowal'];
export const BLOODSMOKE_REQUIRED_DEATHBLOWS = 3;

const STATE_LABELS: Record<NinjutsuUIState, string> = {
  unlocked: 'مكتسبة',
  available: 'متاحة للفتح',
  in_progress: 'شرط الفتح قيد التقدم',
  locked: 'مقفلة',
};

const STATE_BADGES: Record<NinjutsuUIState, string> = {
  unlocked: '✓ مكتسبة',
  available: '✦ متاحة للفتح',
  in_progress: '⏳ قيد التقدم',
  locked: '🔒 مقفلة',
};

export const NINJUTSU_UNLOCK_SPECS: Record<NinjutsuId, NinjutsuUnlockSpec> = {
  bloodsmoke: {
    id: 'bloodsmoke',
    name: NINJUTSU_MAP.bloodsmoke.name,
    kanji: NINJUTSU_MAP.bloodsmoke.kanji,
    shortDesc: 'تقنية نينجوتسو للتخفي والاغتيال المتتابع عبر سحابة دخان دموية.',
    effectText: NINJUTSU_MAP.bloodsmoke.desc,
    method: 'boss_deathblow',
    sourceId: 'mb_bamboo',
    sourceName: 'شبح الخيزران «كاجيرو» + إتقان الضربة القاضية',
    conditionText: `اهزم «شبح الخيزران — كاجيرو» في وادي تاكيهارا ونفّذ ${BLOODSMOKE_REQUIRED_DEATHBLOWS} ضربات قاضية/اغتيالات فعلية على الأعداء.`,
    rationale: 'تنبثق سحابة الدخان الدموي مباشرة من تنفيذ الضربة القاضية وترتبط بطبيعة كاجيرو الخفي في غابة الخيزران.',
  },
  puppeteer: {
    id: 'puppeteer',
    name: NINJUTSU_MAP.puppeteer.name,
    kanji: NINJUTSU_MAP.puppeteer.kanji,
    shortDesc: 'تقنية نينجوتسو تُعيد إحياء عدو مهزوم بضربة قاضية ليقاتل بجانبك مؤقتًا.',
    effectText: NINJUTSU_MAP.puppeteer.desc,
    method: 'npc_quest',
    sourceId: 'spy_network',
    sourceName: 'مهمة المنبوذ ساداو — أسرار الحرس الأحمر',
    conditionText: 'أتمم مهمة «أسرار الحرس الأحمر» (سرقة سجل الحرس السري وهزيمة قائد الحرس رايدن وتسليم السجل لساداو أو تاكيدا).',
    rationale: 'ساداو جاسوس منشق بارع في الاختراق وتجنيد الخصوم من الظلال؛ إكمال مهمته يكشف سر التلاعب بالعدو كدمية.',
  },
  bestowal: {
    id: 'bestowal',
    name: NINJUTSU_MAP.bestowal.name,
    kanji: NINJUTSU_MAP.bestowal.kanji,
    shortDesc: 'تقنية نينجوتسو تغلّف كوسابيمارو بهالة دم قرمزية تطيل المدى وتمتص الصحة.',
    effectText: NINJUTSU_MAP.bestowal.desc,
    method: 'region_secret',
    sourceId: 'kokuen_depths',
    sourceName: 'سر سراديب أعماق كوكوين الملكية',
    conditionText: 'ادخل «أعماق كوكوين»، فعّل آليتي الختم الشرقية والغربية داخل السراديب، وافتح «تابوت المقبرة الملكية».',
    rationale: 'ميثاق الدم القرمزي مخفي في أعمق سراديب كوكوين الملكية؛ كشف أختامها وتابوتها يفتح نصل الدم الموهوب.',
  },
};

function isBossClaimed(sv: SaveState, bossId: string): boolean {
  return Array.isArray(sv.claimed) && sv.claimed.includes(bossId);
}

export function isNinjutsuId(id: string): id is NinjutsuId {
  return NINJUTSU_IDS.includes(id as NinjutsuId);
}

export function isNinjutsuUnlocked(sv: SaveState, id: string): boolean {
  if (!isNinjutsuId(id)) return false;
  const inNin = Array.isArray(sv.ninjutsu) && sv.ninjutsu.includes(id);
  const inTracked = Array.isArray(sv.unlockedNinjutsu) && sv.unlockedNinjutsu.includes(id);
  return inNin || inTracked;
}

export function getUnlockedNinjutsu(sv: SaveState): NinjutsuId[] {
  return NINJUTSU_IDS.filter((id) => isNinjutsuUnlocked(sv, id));
}

export function getLockedNinjutsu(sv: SaveState): NinjutsuId[] {
  return NINJUTSU_IDS.filter((id) => !isNinjutsuUnlocked(sv, id));
}

export function sanitizeEquippedNinjutsu(sv: SaveState): NinjutsuId | null {
  const unlocked = getUnlockedNinjutsu(sv);
  const cur = sv.ninjutsuCur;
  if (cur && isNinjutsuId(cur) && unlocked.includes(cur)) {
    return cur;
  }
  const fallback = unlocked[0] ?? null;
  sv.ninjutsuCur = fallback;
  return fallback;
}

function evaluateCondition(sv: SaveState, id: NinjutsuId): {
  met: boolean;
  progress: NinjutsuProgressInfo;
  statusLine: string;
} {
  if (id === 'bloodsmoke') {
    const bossDone = isBossClaimed(sv, 'mb_bamboo');
    const dbCount = Math.max(0, Math.floor(sv.ninjutsuDeathblows || 0));
    const dbCapped = Math.min(BLOODSMOKE_REQUIRED_DEATHBLOWS, dbCount);
    const totalTarget = 1 + BLOODSMOKE_REQUIRED_DEATHBLOWS;
    const current = (bossDone ? 1 : 0) + dbCapped;
    const pct = Math.round((current / totalTarget) * 100);
    const met = bossDone && dbCount >= BLOODSMOKE_REQUIRED_DEATHBLOWS;
    const statusLine = met
      ? 'تحققت الشروط بالكامل: هُزم كاجيرو ونُفّذت الضربات القاضية المطلوبة.'
      : `كاجيرو: ${bossDone ? 'مهزوم ✓' : 'غير مهزوم'} · الضربات القاضية: ${dbCapped}/${BLOODSMOKE_REQUIRED_DEATHBLOWS}`;
    return {
      met,
      progress: {
        current,
        target: totalTarget,
        pct,
        label: statusLine,
        hasProgress: current > 0 || !met,
      },
      statusLine,
    };
  }

  if (id === 'puppeteer') {
    const qState = sv.q?.spy_network || 0;
    const hasLedger = Array.isArray(sv.storyItems) && sv.storyItems.includes('guard_ledger');
    const capDone = isBossClaimed(sv, 'cap');
    const met = qState === 2;
    const doneSteps = met ? 4 : (qState >= 1 ? 1 : 0) + (hasLedger ? 1 : 0) + (capDone ? 1 : 0);
    const target = 4;
    const pct = Math.round((doneSteps / target) * 100);
    const statusLine = met
      ? 'اكتملت مهمة «أسرار الحرس الأحمر»؛ تقنية الدمية جاهزة للفتح.'
      : `المهمة: ${qState === 1 ? 'نشطة' : 'غير مبدوءة'} · سجل الحرس: ${hasLedger ? '✓' : '○'} · رايدن: ${capDone ? '✓' : '○'}`;
    return {
      met,
      progress: {
        current: doneSteps,
        target,
        pct,
        label: statusLine,
        hasProgress: true,
      },
      statusLine,
    };
  }

  // bestowal: kokuen_depths secret exploration
  const seenKokuen = Array.isArray(sv.seen) && sv.seen.includes('kokuen_depths');
  const eastSeal = Array.isArray(sv.keys) && sv.keys.includes('seal_kokuen_east');
  const westSeal = Array.isArray(sv.keys) && sv.keys.includes('seal_kokuen_west');
  const secretChest = Array.isArray(sv.chests) && sv.chests.includes('chest_secret_crypt');
  const current = (seenKokuen ? 1 : 0) + (eastSeal ? 1 : 0) + (westSeal ? 1 : 0) + (secretChest ? 1 : 0);
  const target = 4;
  const met = current === target;
  const pct = Math.round((current / target) * 100);
  const statusLine = met
    ? 'انكشف سر أعماق كوكوين بالكامل؛ نصل الدم الموهوب جاهز للفتح.'
    : `دخول كوكوين: ${seenKokuen ? '✓' : '○'} · الختم الشرقي: ${eastSeal ? '✓' : '○'} · الختم الغربي: ${westSeal ? '✓' : '○'} · تابوت المقبرة: ${secretChest ? '✓' : '○'}`;
  return {
    met,
    progress: {
      current,
      target,
      pct,
      label: statusLine,
      hasProgress: true,
    },
    statusLine,
  };
}

export function getNinjutsuUIStatus(sv: SaveState, id: NinjutsuId): NinjutsuUIStatus {
  const spec = NINJUTSU_UNLOCK_SPECS[id];
  const unlocked = isNinjutsuUnlocked(sv, id);
  const ev = evaluateCondition(sv, id);

  let state: NinjutsuUIState;
  if (unlocked) {
    state = 'unlocked';
  } else if (ev.met) {
    state = 'available';
  } else if (ev.progress.current > 0) {
    state = 'in_progress';
  } else {
    state = 'locked';
  }

  return {
    id,
    state,
    stateLabel: STATE_LABELS[state],
    badgeText: STATE_BADGES[state],
    canUnlock: state === 'available',
    progress: unlocked ? { current: 1, target: 1, pct: 100, label: 'مكتسبة ومفعّلة في القائمة', hasProgress: false } : ev.progress,
    noticeTitle: `${spec.kanji} ${spec.name}`,
    noticeShortDesc: spec.shortDesc,
    noticeEffect: spec.effectText,
    noticeCondition: spec.conditionText,
    noticeStatus: unlocked ? `مكتسبة · المصدر: ${sv.ninjutsuUnlockMeta?.[id]?.sourceName || spec.sourceName}` : ev.statusLine,
  };
}

export function canUnlockNinjutsu(sv: SaveState, id: NinjutsuId): {
  ok: boolean;
  state: NinjutsuUIState;
  reason: string;
} {
  if (!isNinjutsuId(id)) {
    return { ok: false, state: 'locked', reason: 'تقنية نينجوتسو غير معروفة.' };
  }
  if (isNinjutsuUnlocked(sv, id)) {
    return { ok: false, state: 'unlocked', reason: 'تمتلك هذه التقنية بالفعل.' };
  }
  const st = getNinjutsuUIStatus(sv, id);
  if (!st.canUnlock) {
    return { ok: false, state: st.state, reason: st.noticeStatus };
  }
  return { ok: true, state: 'available', reason: 'الشروط مستوفاة وجاهزة للفتح.' };
}

function grantNinjutsu(
  sv: SaveState,
  id: NinjutsuId,
  opts?: {
    sourceId?: string;
    sourceName?: string;
    autoEquip?: boolean;
  }
): { granted: boolean; spec: NinjutsuUnlockSpec } {
  const spec = NINJUTSU_UNLOCK_SPECS[id];
  if (isNinjutsuUnlocked(sv, id)) {
    return { granted: false, spec };
  }

  const nextList = Array.from(new Set([...(sv.unlockedNinjutsu || []), ...(sv.ninjutsu || []), id])).filter(isNinjutsuId);
  sv.unlockedNinjutsu = NINJUTSU_IDS.filter((n) => nextList.includes(n));
  sv.ninjutsu = [...sv.unlockedNinjutsu];

  const freeKey = `ninjutsu:${id}`;
  if (!Array.isArray(sv.free)) sv.free = [];
  if (!sv.free.includes(freeKey)) {
    sv.free = [...sv.free, freeKey];
  }

  const meta = { ...(sv.ninjutsuUnlockMeta || {}) };
  if (!meta[id]) {
    meta[id] = {
      ninjutsuId: id,
      method: spec.method,
      sourceId: opts?.sourceId || spec.sourceId,
      sourceName: opts?.sourceName || spec.sourceName,
      unlockedAt: Date.now(),
    };
  }
  sv.ninjutsuUnlockMeta = meta;

  if (opts?.autoEquip || !sv.ninjutsuCur) {
    sv.ninjutsuCur = id;
  }
  sanitizeEquippedNinjutsu(sv);
  return { granted: true, spec };
}

export function unlockNinjutsu(
  sv: SaveState,
  id: NinjutsuId,
  opts?: { sourceId?: string; sourceName?: string; autoEquip?: boolean }
): {
  ok: boolean;
  granted: boolean;
  message: string;
  status: NinjutsuUIStatus;
} {
  const chk = canUnlockNinjutsu(sv, id);
  const spec = NINJUTSU_UNLOCK_SPECS[id];
  if (!chk.ok) {
    return {
      ok: false,
      granted: false,
      message: chk.reason,
      status: getNinjutsuUIStatus(sv, id),
    };
  }
  const res = grantNinjutsu(sv, id, { autoEquip: opts?.autoEquip ?? !sv.ninjutsuCur, ...opts });
  return {
    ok: res.granted,
    granted: res.granted,
    message: res.granted ? `تم اكتساب تقنية النينجوتسو: «${spec.name}»!` : 'التقنية مكتسبة بالفعل.',
    status: getNinjutsuUIStatus(sv, id),
  };
}

export function equipNinjutsu(sv: SaveState, id: NinjutsuId): { ok: boolean; message: string } {
  if (!isNinjutsuId(id) || !isNinjutsuUnlocked(sv, id)) {
    return { ok: false, message: 'لا يمكن تجهيز تقنية نينجوتسو مقفلة قبل اكتسابها!' };
  }
  sv.ninjutsuCur = id;
  sanitizeEquippedNinjutsu(sv);
  const def = NINJUTSU_MAP[id];
  return { ok: true, message: `تم تجهيز ${def.kanji} ${def.name}` };
}

export function recordNinjutsuDeathblow(sv: SaveState): {
  count: number;
  newlyAvailable: NinjutsuId[];
} {
  const prevAvailable = getNinjutsuUIStatus(sv, 'bloodsmoke').canUnlock;
  const next = Math.max(0, Math.floor(sv.ninjutsuDeathblows || 0)) + 1;
  sv.ninjutsuDeathblows = next;
  const nowAvailable = getNinjutsuUIStatus(sv, 'bloodsmoke').canUnlock;
  const newlyAvailable: NinjutsuId[] = !prevAvailable && nowAvailable ? ['bloodsmoke'] : [];
  return { count: next, newlyAvailable };
}

export function claimBossNinjutsuReward(
  sv: SaveState,
  bossId: string
): { unlocked: boolean; ninjutsuId?: NinjutsuId; inProgress?: boolean } {
  if (bossId !== 'mb_bamboo') return { unlocked: false };
  if (isNinjutsuUnlocked(sv, 'bloodsmoke')) return { unlocked: false };

  // Require real mb_bamboo defeat claim & required real Deathblows
  const ev = evaluateCondition(sv, 'bloodsmoke');
  if (ev.met) {
    const gr = grantNinjutsu(sv, 'bloodsmoke', {
      sourceId: 'mb_bamboo',
      sourceName: 'شبح الخيزران «كاجيرو»',
      autoEquip: !sv.ninjutsuCur,
    });
    return { unlocked: gr.granted, ninjutsuId: 'bloodsmoke' };
  }
  return { unlocked: false, ninjutsuId: 'bloodsmoke', inProgress: isBossClaimed(sv, 'mb_bamboo') };
}

export function checkSecretNinjutsuProgress(sv: SaveState): {
  available: NinjutsuId[];
} {
  const available: NinjutsuId[] = [];
  for (const id of NINJUTSU_IDS) {
    const st = getNinjutsuUIStatus(sv, id);
    if (st.state === 'available') available.push(id);
  }
  return { available };
}

export function ensureNinjutsuUnlocks(sv: SaveState): void {
  const isLegacySave = !Array.isArray(sv.unlockedNinjutsu);
  const tracked = new Set<NinjutsuId>();

  if (Array.isArray(sv.unlockedNinjutsu)) {
    for (const id of sv.unlockedNinjutsu) {
      if (isNinjutsuId(id)) tracked.add(id);
    }
  }
  if (Array.isArray(sv.ninjutsu)) {
    for (const id of sv.ninjutsu) {
      if (isNinjutsuId(id)) tracked.add(id);
    }
  }

  const meta = { ...(sv.ninjutsuUnlockMeta && typeof sv.ninjutsuUnlockMeta === 'object' ? sv.ninjutsuUnlockMeta : {}) };
  if (!Array.isArray(sv.free)) sv.free = [];

  if (isLegacySave) {
    // Legacy save compatibility: preserve any boss-earned Ninjutsu from pre-47C saves without granting unearned ones
    const legacyBossPairs: [string, NinjutsuId, string][] = [
      ['mb_bamboo', 'bloodsmoke', 'شبح الخيزران «كاجيرو» (ترحيل حفظ سابق)'],
      ['mnk', 'puppeteer', 'الراهب جينكاي (ترحيل حفظ سابق)'],
      ['mb_north', 'bestowal', 'جلّاد السفوح «هاراد» (ترحيل حفظ سابق)'],
    ];
    for (const [bossKey, nId, srcLabel] of legacyBossPairs) {
      if (isBossClaimed(sv, bossKey) && !tracked.has(nId)) {
        tracked.add(nId);
        if (!sv.free.includes(`ninjutsu:${nId}`)) {
          sv.free = [...sv.free, `ninjutsu:${nId}`];
        }
        if (!meta[nId]) {
          meta[nId] = {
            ninjutsuId: nId,
            method: NINJUTSU_UNLOCK_SPECS[nId].method,
            sourceId: bossKey,
            sourceName: srcLabel,
            unlockedAt: Date.now(),
          };
        }
      }
    }
  }

  for (const id of tracked) {
    if (!meta[id]) {
      const spec = NINJUTSU_UNLOCK_SPECS[id];
      const wasBossFree = sv.free.includes(`ninjutsu:${id}`);
      meta[id] = {
        ninjutsuId: id,
        method: spec.method,
        sourceId: spec.sourceId,
        sourceName: wasBossFree ? spec.sourceName : 'حفظ سابق',
        unlockedAt: Date.now(),
      };
    }
  }

  sv.unlockedNinjutsu = NINJUTSU_IDS.filter((id) => tracked.has(id));
  sv.ninjutsu = [...sv.unlockedNinjutsu];
  sv.ninjutsuUnlockMeta = meta;
  if (typeof sv.ninjutsuDeathblows !== 'number' || sv.ninjutsuDeathblows < 0) {
    sv.ninjutsuDeathblows = 0;
  } else {
    sv.ninjutsuDeathblows = Math.floor(sv.ninjutsuDeathblows);
  }
  sanitizeEquippedNinjutsu(sv);
}

export const NinjutsuUnlockManager = {
  IDS: NINJUTSU_IDS,
  SPECS: NINJUTSU_UNLOCK_SPECS,
  ARTS: NINJUTSU_ARTS,
  isNinjutsuId,
  isUnlocked: isNinjutsuUnlocked,
  getUnlocked: getUnlockedNinjutsu,
  getLocked: getLockedNinjutsu,
  sanitizeEquipped: sanitizeEquippedNinjutsu,
  getUIStatus: getNinjutsuUIStatus,
  canUnlock: canUnlockNinjutsu,
  unlock: unlockNinjutsu,
  equip: equipNinjutsu,
  recordDeathblow: recordNinjutsuDeathblow,
  claimBossReward: claimBossNinjutsuReward,
  checkSecretProgress: checkSecretNinjutsuProgress,
  ensure: ensureNinjutsuUnlocks,
};
