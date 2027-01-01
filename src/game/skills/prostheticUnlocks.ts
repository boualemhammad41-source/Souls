import type { SaveState } from '../narrative/narrative';
import { countRegionalSeals } from '../enemies/mainBosses';

const TOOL_BASE_FORMS: readonly string[] = [
  'hook_base',
  'shuriken_base',
  'axe_base',
  'flame_base',
  'cracker_base',
  'umbrella_base',
  'raven_base',
  'abduction_base',
  'whistle_base',
  'sabimaru_base',
  'spear_base',
];

const TOOL_ADV_FORMS: Record<number, readonly string[]> = {
  0: ['hook_pull', 'hook_ember'],
  1: ['shuriken_gouge', 'shuriken_phantom'],
  2: ['axe_lapis', 'axe_spark'],
  3: ['flame_okinaga', 'flame_azure'],
  4: ['cracker_long', 'cracker_purple'],
  5: ['umbrella_magnet', 'umbrella_lilac'],
  6: ['raven_aged', 'raven_great'],
  7: ['abduction_double', 'abduction_golden'],
  8: ['whistle_mountain', 'whistle_malcontent'],
  9: ['sabimaru_improved', 'sabimaru_lapis'],
  10: ['spear_cleave', 'spear_leaping'],
};

const TOOL_ID_LIST = [
  'hook',
  'shuriken',
  'axe',
  'flame',
  'cracker',
  'umbrella',
  'raven',
  'abduction',
  'whistle',
  'sabimaru',
  'spear',
] as const;

export type ToolUnlockMethod = 'core' | 'starter' | 'npc_quest' | 'merchant_ch3' | 'boss_reward';

export interface ToolUnlockMeta {
  toolIdx: number;
  toolId: string;
  method: ToolUnlockMethod;
  sourceId: string;
  sourceName: string;
  unlockedAt: number;
}

export interface ProstheticUnlockSpec {
  toolIdx: number;
  toolId: (typeof TOOL_ID_LIST)[number];
  name: string;
  method: ToolUnlockMethod;
  npcId?: string;
  npcName?: string;
  questId?: string;
  questName?: string;
  merchantId?: string;
  merchantName?: string;
  chapterReq?: number;
  price?: number;
  bossId?: string;
  bossName?: string;
  regionName?: string;
  lockMessage: string;
  shortTag: string;
}

export const STARTING_UNLOCKED_TOOLS: readonly number[] = [0, 1, 3, 4]; // hook (core), shuriken, flame, cracker
export const UMBRELLA_TOOL_IDX = 5;
export const UMBRELLA_PRICE = 450;
export const UMBRELLA_CHAPTER = 3;
export const UMBRELLA_MERCHANT_ID = 'tsune';
export const WHISTLE_TOOL_IDX = 8;
export const WHISTLE_BOSS_ID = 'mb_kasumi_bell';

export const TOOL_QUEST_IDS = [
  'tool_axe',
  'tool_raven',
  'tool_sabimaru',
  'tool_spear',
  'tool_abduction',
] as const;

export type ToolQuestId = (typeof TOOL_QUEST_IDS)[number];

export const PROSTHETIC_UNLOCK_SPECS: Record<number, ProstheticUnlockSpec> = {
  0: {
    toolIdx: 0,
    toolId: 'hook',
    name: 'خطاف الاشتباك',
    method: 'core',
    shortTag: 'مجهّز أساسي',
    lockMessage: 'معدّة تنقل أساسية متاحة منذ بداية الرحلة.',
  },
  1: {
    toolIdx: 1,
    toolId: 'shuriken',
    name: 'شوريكن الشينوبي',
    method: 'starter',
    shortTag: 'أداة بداية',
    lockMessage: 'أداة بداية متاحة منذ بداية اللعبة.',
  },
  2: {
    toolIdx: 2,
    toolId: 'axe',
    name: 'الفأس المحمّل',
    method: 'npc_quest',
    npcId: 'kenji',
    npcName: 'الصياد كينجي',
    questId: 'tool_axe',
    questName: 'إرث الفأس الحديدي',
    regionName: 'وادي تاكيهارا / براري ميزوناري',
    shortTag: 'مهمة الصياد كينجي',
    lockMessage: 'أكمل المهمة الخاصة «إرث الفأس الحديدي» من الصياد كينجي لفتح هذه الأداة.',
  },
  3: {
    toolIdx: 3,
    toolId: 'flame',
    name: 'منفاخ اللهب',
    method: 'starter',
    shortTag: 'أداة بداية',
    lockMessage: 'أداة بداية متاحة منذ بداية اللعبة.',
  },
  4: {
    toolIdx: 4,
    toolId: 'cracker',
    name: 'مفرقعات الشينوبي',
    method: 'starter',
    shortTag: 'أداة بداية',
    lockMessage: 'أداة بداية متاحة منذ بداية اللعبة.',
  },
  5: {
    toolIdx: 5,
    toolId: 'umbrella',
    name: 'المظلة المحمّلة',
    method: 'merchant_ch3',
    merchantId: UMBRELLA_MERCHANT_ID,
    merchantName: 'الحدّاد تسونه',
    chapterReq: UMBRELLA_CHAPTER,
    price: UMBRELLA_PRICE,
    regionName: 'حصن تيتسوموري',
    shortTag: 'تاجر الفصل الثالث',
    lockMessage: `متاحة للشراء من الحدّاد تسونه في الفصل الثالث مقابل ${UMBRELLA_PRICE} Sen.`,
  },
  6: {
    toolIdx: 6,
    toolId: 'raven',
    name: 'غراب الضباب',
    method: 'npc_quest',
    npcId: 'rin',
    npcName: 'الكشّاف رين',
    questId: 'tool_raven',
    questName: 'ريش غراب الضباب',
    regionName: 'براري ميزوناري / وادي تاكيهارا',
    shortTag: 'مهمة الكشّاف رين',
    lockMessage: 'أكمل المهمة الخاصة «ريش غراب الضباب» من الكشّاف رين لفتح هذه الأداة.',
  },
  7: {
    toolIdx: 7,
    toolId: 'abduction',
    name: 'الاختطاف الإلهي',
    method: 'npc_quest',
    npcId: 'haruki',
    npcName: 'الناسك هاروكي',
    questId: 'tool_abduction',
    questName: 'مروحة الريح الإلهية',
    regionName: 'قمم يوكيتسومي',
    shortTag: 'مهمة الناسك هاروكي',
    lockMessage: 'أكمل المهمة الخاصة «مروحة الريح الإلهية» من الناسك هاروكي لفتح هذه الأداة.',
  },
  8: {
    toolIdx: 8,
    toolId: 'whistle',
    name: 'صفارة الإصبع',
    method: 'boss_reward',
    bossId: WHISTLE_BOSS_ID,
    bossName: 'كيوها — حارسة الجرس الفضي',
    regionName: 'معبد كاسومي',
    shortTag: 'مكافأة زعيم',
    lockMessage: 'اهزم كيوها — حارسة الجرس الفضي في معبد كاسومي للحصول على هذه الأداة.',
  },
  9: {
    toolIdx: 9,
    toolId: 'sabimaru',
    name: 'سابيمارو',
    method: 'npc_quest',
    npcId: 'sadao',
    npcName: 'المنبوذ ساداو',
    questId: 'tool_sabimaru',
    questName: 'نصل سابيمارو المسموم',
    regionName: 'حي كاغاريبي المحترق',
    shortTag: 'مهمة المنبوذ ساداو',
    lockMessage: 'أكمل المهمة الخاصة «نصل سابيمارو المسموم» من المنبوذ ساداو لفتح هذه الأداة.',
  },
  10: {
    toolIdx: 10,
    toolId: 'spear',
    name: 'الرمح المحمّل',
    method: 'npc_quest',
    npcId: 'takeda',
    npcName: 'تاكيدا الجريح',
    questId: 'tool_spear',
    questName: 'رمح حامية تيتسوموري',
    regionName: 'حصن تيتسوموري',
    shortTag: 'مهمة تاكيدا الجريح',
    lockMessage: 'أكمل المهمة الخاصة «رمح حامية تيتسوموري» من تاكيدا الجريح لفتح هذه الأداة.',
  },
};

export const QUEST_TO_TOOL_IDX: Record<ToolQuestId, number> = {
  tool_axe: 2,
  tool_raven: 6,
  tool_sabimaru: 9,
  tool_spear: 10,
  tool_abduction: 7,
};

/**
 * Derive current story chapter purely from real Kagetsuro progression state.
 * 1: Opening / Aokiba & early Mizunari
 * 2: Regional expansion (first seal or 3+ regions explored or 2+ bosses defeated)
 * 3: Late campaign / Shinobi awakening (2+ seals, 4+ bosses, Yukitsume/Kokuen/Tsukishiro, or Mibu breath)
 * 4: Endgame (Shogun Kage defeated)
 */
export function getStoryChapter(sv: SaveState): 1 | 2 | 3 | 4 {
  if (sv.boss) return 4;
  const seals = countRegionalSeals(sv.keys || []);
  const claimedCount = (sv.claimed || []).length;
  const seen = sv.seen || [];
  if (
    seals >= 2 ||
    claimedCount >= 4 ||
    seen.includes('yukitsume_peaks') ||
    seen.includes('kokuen_depths') ||
    seen.includes('tsukishiro_dominion') ||
    (sv.keys || []).includes('key_mibu_breath') ||
    (sv.keys || []).includes('opened_tsukishiro_seal_gate')
  ) {
    return 3;
  }
  if (seals >= 1 || seen.length >= 3 || claimedCount >= 2 || sv.oni) {
    return 2;
  }
  return 1;
}

export function getToolUnlockSpec(toolIdx: number): ProstheticUnlockSpec {
  return PROSTHETIC_UNLOCK_SPECS[toolIdx] || PROSTHETIC_UNLOCK_SPECS[0];
}

function hasReliableLegacyOwnership(sv: SaveState, toolIdx: number): boolean {
  if (STARTING_UNLOCKED_TOOLS.includes(toolIdx)) return true;
  const spec = PROSTHETIC_UNLOCK_SPECS[toolIdx];
  if (!spec) return false;
  if (spec.questId && (sv.q?.[spec.questId] || 0) === 2) return true;
  if (toolIdx === UMBRELLA_TOOL_IDX && (sv.umbrellaPurchased || sv.buy?.umbrella_tool === 1)) return true;
  if (toolIdx === WHISTLE_TOOL_IDX && (sv.claimed || []).includes(WHISTLE_BOSS_ID)) return true;
  // Reliable investment proof in legacy save: player upgraded level > 1 or unlocked an advanced branch form
  if ((sv.lv?.[toolIdx] || 1) > 1) return true;
  const advList = TOOL_ADV_FORMS[toolIdx];
  if (advList && Array.isArray(sv.toolForms)) {
    if (advList.some((fid) => sv.toolForms.includes(fid))) return true;
  }
  return false;
}

/**
 * Safely hydrate & migrate prosthetic tool unlock state.
 * - For brand-new saves: grants ONLY core hook + 3 starting tools (shuriken, flame, cracker).
 * - For legacy saves without `unlockedTools`: grants the 3 starting tools + core hook, and
 *   preserves ONLY tools with reliable ownership evidence (never assumes all tools were owned).
 */
export function ensureProstheticUnlocks(sv: SaveState): void {
  const isNewFormat = Array.isArray(sv.unlockedTools);
  const set = new Set<number>(STARTING_UNLOCKED_TOOLS);
  const meta: Record<number, ToolUnlockMeta> =
    sv.toolUnlockMeta && typeof sv.toolUnlockMeta === 'object' ? { ...sv.toolUnlockMeta } : {};

  if (isNewFormat) {
    for (const raw of sv.unlockedTools!) {
      const idx = Number(raw);
      if (Number.isInteger(idx) && idx >= 0 && idx < TOOL_BASE_FORMS.length) {
        set.add(idx);
      }
    }
  } else {
    for (let i = 0; i < TOOL_BASE_FORMS.length; i++) {
      if (hasReliableLegacyOwnership(sv, i)) set.add(i);
    }
  }

  // Reconcile completed quest / purchase / boss flags idempotently without ever losing unlocked items
  for (const qId of TOOL_QUEST_IDS) {
    if ((sv.q?.[qId] || 0) === 2) {
      set.add(QUEST_TO_TOOL_IDX[qId]);
    }
  }
  if (sv.umbrellaPurchased || sv.buy?.umbrella_tool === 1) {
    set.add(UMBRELLA_TOOL_IDX);
    sv.umbrellaPurchased = true;
  }
  if ((sv.claimed || []).includes(WHISTLE_BOSS_ID)) {
    set.add(WHISTLE_TOOL_IDX);
  }

  sv.unlockedTools = Array.from(set).sort((a, b) => a - b);

  const now = Date.now();
  for (const idx of sv.unlockedTools) {
    if (!meta[idx]) {
      const spec = getToolUnlockSpec(idx);
      meta[idx] = {
        toolIdx: idx,
        toolId: spec.toolId,
        method: spec.method,
        sourceId: spec.questId || spec.bossId || spec.merchantId || spec.method,
        sourceName: spec.npcName || spec.bossName || spec.merchantName || spec.shortTag,
        unlockedAt: now,
      };
    }
  }
  sv.toolUnlockMeta = meta;

  // Ensure base forms exist for every unlocked tool without wiping existing forms
  const forms = new Set<string>(Array.isArray(sv.toolForms) ? sv.toolForms : []);
  for (const idx of sv.unlockedTools) {
    const base = TOOL_BASE_FORMS[idx];
    if (base) forms.add(base);
  }
  // Keep base form strings for all tools in toolActiveForm array so indices never shift
  if (!Array.isArray(sv.toolActiveForm) || sv.toolActiveForm.length < TOOL_BASE_FORMS.length) {
    const nextAct = [...TOOL_BASE_FORMS];
    if (Array.isArray(sv.toolActiveForm)) {
      for (let i = 0; i < Math.min(sv.toolActiveForm.length, nextAct.length); i++) {
        if (sv.toolActiveForm[i]) nextAct[i] = sv.toolActiveForm[i];
      }
    }
    sv.toolActiveForm = nextAct;
  }
  sv.toolForms = Array.from(forms);
}

export function isToolUnlocked(sv: SaveState, toolIdx: number): boolean {
  if (STARTING_UNLOCKED_TOOLS.includes(toolIdx)) return true;
  if (!Array.isArray(sv.unlockedTools)) return hasReliableLegacyOwnership(sv, toolIdx);
  return sv.unlockedTools.includes(toolIdx);
}

export function getUnlockedToolIndices(sv: SaveState): number[] {
  const list = Array.isArray(sv.unlockedTools) ? sv.unlockedTools : [...STARTING_UNLOCKED_TOOLS];
  return Array.from(new Set([...STARTING_UNLOCKED_TOOLS, ...list]))
    .filter((i) => i >= 0 && i < TOOL_BASE_FORMS.length)
    .sort((a, b) => a - b);
}

export function getToolLockNote(
  sv: SaveState,
  toolIdx: number
): { name: string; status: 'Locked'; statusAr: 'مقفلة'; reason: string } {
  const spec = getToolUnlockSpec(toolIdx);
  let reason = spec.lockMessage;
  if (toolIdx === UMBRELLA_TOOL_IDX) {
    const ch = getStoryChapter(sv);
    if (ch >= UMBRELLA_CHAPTER && !isToolUnlocked(sv, toolIdx)) {
      reason = `متاحة الآن للشراء لدى الحدّاد تسونه مقابل ${UMBRELLA_PRICE} Sen.`;
    }
  }
  return {
    name: spec.name,
    status: 'Locked',
    statusAr: 'مقفلة',
    reason,
  };
}

/** Idempotently unlock a prosthetic tool and record acquisition metadata. */
export function unlockProstheticTool(
  sv: SaveState,
  toolIdx: number,
  sourceOverride?: { sourceId?: string; sourceName?: string }
): boolean {
  ensureProstheticUnlocks(sv);
  if (toolIdx < 0 || toolIdx >= TOOL_BASE_FORMS.length) return false;
  if (sv.unlockedTools!.includes(toolIdx)) return false;

  const spec = getToolUnlockSpec(toolIdx);
  sv.unlockedTools = [...sv.unlockedTools!, toolIdx].sort((a, b) => a - b);
  const baseForm = TOOL_BASE_FORMS[toolIdx];
  if (baseForm && !sv.toolForms.includes(baseForm)) {
    sv.toolForms = [...sv.toolForms, baseForm];
  }
  sv.toolUnlockMeta = {
    ...(sv.toolUnlockMeta || {}),
    [toolIdx]: {
      toolIdx,
      toolId: spec.toolId,
      method: spec.method,
      sourceId: sourceOverride?.sourceId || spec.questId || spec.bossId || spec.merchantId || spec.method,
      sourceName: sourceOverride?.sourceName || spec.npcName || spec.bossName || spec.merchantName || spec.shortTag,
      unlockedAt: Date.now(),
    },
  };
  return true;
}

export function canPurchaseUmbrella(sv: SaveState): {
  ok: boolean;
  alreadyOwned: boolean;
  chapter: number;
  price: number;
  reason?: string;
} {
  ensureProstheticUnlocks(sv);
  const chapter = getStoryChapter(sv);
  const alreadyOwned = isToolUnlocked(sv, UMBRELLA_TOOL_IDX);
  if (alreadyOwned) {
    return { ok: false, alreadyOwned: true, chapter, price: UMBRELLA_PRICE, reason: 'تم امتلاك المظلة المحمّلة بالفعل.' };
  }
  if (chapter < UMBRELLA_CHAPTER) {
    return {
      ok: false,
      alreadyOwned: false,
      chapter,
      price: UMBRELLA_PRICE,
      reason: `تُتاح المظلة المحمّلة للشراء في الفصل الثالث (فصلك الحالي: ${chapter}).`,
    };
  }
  if (sv.coin < UMBRELLA_PRICE) {
    return {
      ok: false,
      alreadyOwned: false,
      chapter,
      price: UMBRELLA_PRICE,
      reason: `تحتاج إلى ${UMBRELLA_PRICE} Sen لشراء المظلة المحمّلة.`,
    };
  }
  return { ok: true, alreadyOwned: false, chapter, price: UMBRELLA_PRICE };
}

/** Purchase Loaded Umbrella from Smith Tsune in Chapter 3 safely (never double-charges). */
export function purchaseUmbrella(sv: SaveState): { ok: boolean; message: string } {
  const check = canPurchaseUmbrella(sv);
  if (!check.ok) {
    return { ok: false, message: check.reason || 'لا يمكن شراء المظلة المحمّلة الآن.' };
  }
  sv.coin -= UMBRELLA_PRICE;
  sv.buy = { ...(sv.buy || {}), umbrella_tool: 1 };
  sv.umbrellaPurchased = true;
  unlockProstheticTool(sv, UMBRELLA_TOOL_IDX, { sourceId: UMBRELLA_MERCHANT_ID, sourceName: 'الحدّاد تسونه' });
  return {
    ok: true,
    message: `تم شراء وفتح أداة «المظلة المحمّلة» من الحدّاد تسونه مقابل ${UMBRELLA_PRICE} Sen!`,
  };
}

/** Check real completion objectives for each of the 5 NPC prosthetic tool quests. */
export function isToolQuestComplete(sv: SaveState, questId: ToolQuestId): boolean {
  const kills = sv.kills || {};
  const claimed = sv.claimed || [];
  const seen = sv.seen || [];
  const totalKills = Object.values(kills).reduce((a, b) => a + (Number(b) || 0), 0);

  switch (questId) {
    case 'tool_axe':
      return (
        seen.includes('mizunari_wilds') &&
        (sv.storyItems?.includes('goro_carving') || sv.oni || claimed.includes('mb_mizunari_boar')) &&
        (sv.oni || claimed.includes('mb_mizunari_boar') || totalKills >= 3)
      );
    case 'tool_raven':
      return (
        seen.includes('takehara_basin') &&
        (claimed.includes('mb_takehara_phantom') || claimed.includes('mb_bamboo') || (kills.dual || 0) >= 1)
      );
    case 'tool_sabimaru':
      return (
        seen.includes('kagaribi_district') &&
        Boolean(sv.storyItems?.includes('guard_ledger')) &&
        (claimed.includes('cap') || claimed.includes('mb_kagaribi_pyro') || (kills.venom_viper || 0) >= 1)
      );
    case 'tool_spear':
      return (
        Boolean(sv.door) &&
        (claimed.includes('mb_gate') ||
          claimed.includes('mb_tetsumori_general') ||
          claimed.includes('mb_tetsumori_cannon') ||
          (kills.spear || 0) >= 2)
      );
    case 'tool_abduction':
      return (
        seen.includes('yukitsume_peaks') &&
        (claimed.includes('mb_yukitsume_tengu') || claimed.includes('mb_yukitsume_frost') || claimed.includes('mnk'))
      );
  }
}

/** Safely complete an NPC prosthetic tool quest and grant its tool once. */
export function completeToolQuest(
  sv: SaveState,
  questId: ToolQuestId
): { ok: boolean; alreadyDone?: boolean; toolIdx?: number; toolName?: string; message: string } {
  ensureProstheticUnlocks(sv);
  const toolIdx = QUEST_TO_TOOL_IDX[questId];
  const spec = getToolUnlockSpec(toolIdx);

  if ((sv.q?.[questId] || 0) === 2) {
    return {
      ok: false,
      alreadyDone: true,
      toolIdx,
      toolName: spec.name,
      message: `أتممت مهمة «${spec.questName}» وحصلت على ${spec.name} مسبقاً.`,
    };
  }
  if (!isToolQuestComplete(sv, questId)) {
    return {
      ok: false,
      toolIdx,
      toolName: spec.name,
      message: `لم تكتمل جميع أهداف مهمة «${spec.questName}» بعد.`,
    };
  }

  const newlyUnlocked = unlockProstheticTool(sv, toolIdx, {
    sourceId: questId,
    sourceName: spec.npcName,
  });
  sv.q = { ...(sv.q || {}), [questId]: 2 };
  sv.qStage = { ...(sv.qStage || {}), [questId]: 2 };
  sv.qResult = { ...(sv.qResult || {}), [questId]: `حصلت على أداة «${spec.name}» من ${spec.npcName}.` };

  return {
    ok: true,
    toolIdx,
    toolName: spec.name,
    message: newlyUnlocked
      ? `تم فتح أداة جديدة: «${spec.name}»! يمكنك الآن تجهيزها وترقيتها.`
      : `أُتمّت مهمة «${spec.questName}» (الأداة «${spec.name}» مفتوحة بالفعل).`,
  };
}

/** Award Finger Whistle directly when `mb_kasumi_bell` defeat is actually registered in `sv.claimed`. */
export function claimBossToolReward(
  sv: SaveState,
  bossId: string
): { unlocked: boolean; toolIdx?: number; toolName?: string } {
  if (bossId !== WHISTLE_BOSS_ID) return { unlocked: false };
  if (!(sv.claimed || []).includes(WHISTLE_BOSS_ID)) return { unlocked: false };
  const alreadyUnlocked = Array.isArray(sv.unlockedTools) && sv.unlockedTools.includes(WHISTLE_TOOL_IDX);
  if (alreadyUnlocked) return { unlocked: false };
  ensureProstheticUnlocks(sv);
  const spec = getToolUnlockSpec(WHISTLE_TOOL_IDX);
  sv.toolUnlockMeta = {
    ...(sv.toolUnlockMeta || {}),
    [WHISTLE_TOOL_IDX]: {
      toolIdx: WHISTLE_TOOL_IDX,
      toolId: spec.toolId,
      method: spec.method,
      sourceId: WHISTLE_BOSS_ID,
      sourceName: 'كيوها — حارسة الجرس الفضي',
      unlockedAt: Date.now(),
    },
  };
  return { unlocked: true, toolIdx: WHISTLE_TOOL_IDX, toolName: spec.name };
}
