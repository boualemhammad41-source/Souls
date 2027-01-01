import { ALL_MINI_BOSSES, MINI_BOSS_MAP } from '../enemies/miniBosses';
import { MAIN_BOSSES, MAIN_BOSS_MAP } from '../enemies/mainBosses';

export type StatusKind = 'burn' | 'poison' | 'terror' | 'lightning';

export const STATUS_ORDER: StatusKind[] = ['burn', 'poison', 'terror', 'lightning'];

export interface StatusSlot {
  buildup: number; // 0..100
  active: number; // remaining active seconds when triggered
  dur: number; // full active duration for progress bar
  tick: number; // periodic visual/damage timer
  azure?: boolean; // sacred azure flame flag for burn
  resistBuff: number; // seconds of cure-granted resistance buff (player)
}

export type StatusState = Record<StatusKind, StatusSlot>;

export interface StatusMeta {
  id: StatusKind;
  name: string;
  kanji: string;
  color: string;
  hex: number;
  bg: string;
  cureItem: string;
  cureName: string;
  activeDur: number; // base active duration (seconds)
  decayRate: number; // buildup decay per second when idle
  combatEffect: string;
  playerNote: string;
}

export const STATUS_META: Record<StatusKind, StatusMeta> = {
  burn: {
    id: 'burn',
    name: 'احتراق',
    kanji: '炎',
    color: '#ff7a22',
    hex: 0xff6a18,
    bg: 'rgba(66, 22, 6, 0.9)',
    cureItem: 'douse',
    cureName: 'مسحوق الإخماد',
    activeDur: 7.5,
    decayRate: 11,
    combatEffect: 'يستنزف الصحة، يبطئ استعادة التوازن 45٪، ويزيد الضرر المتلقى +15٪. الدحرجة أو الماء تخمده!',
    playerNote: 'تدحرج أو ادخل الماء أو استخدم مسحوق الإخماد',
  },
  poison: {
    id: 'poison',
    name: 'تسمم',
    kanji: '毒',
    color: '#72e048',
    hex: 0x58d430,
    bg: 'rgba(18, 46, 12, 0.9)',
    cureItem: 'antidote',
    cureName: 'ترياق المسحوق',
    activeDur: 13,
    decayRate: 8.5,
    combatEffect: 'يستنزف الصحة تدريجيًا، يخفض قوة الهجوم 15٪، السرعة 12٪، وكفاءة الشفاء 35٪.',
    playerNote: 'استخدم ترياق المسحوق لعلاج التسمم',
  },
  terror: {
    id: 'terror',
    name: 'رعب',
    kanji: '怖',
    color: '#cc78ff',
    hex: 0xb448ff,
    bg: 'rgba(38, 12, 54, 0.9)',
    cureItem: 'pacify',
    cureName: 'مُسكّن الرعب',
    activeDur: 0.4,
    decayRate: 9.5,
    combatEffect: 'عند الامتلاء 100٪ يُطلق ضربة قاتلة! وفوق 50٪ يرفع تراكم التوازن أسرع 25٪.',
    playerNote: 'استخدم مُسكّن الرعب فورًا قبل اكتمال الشريط!',
  },
  lightning: {
    id: 'lightning',
    name: 'صعق',
    kanji: '雷',
    color: '#5ce8ff',
    hex: 0x4ae4ff,
    bg: 'rgba(6, 32, 52, 0.9)',
    cureItem: 'eel_oil',
    cureName: 'زيت ثعبان البحر',
    activeDur: 4.5,
    decayRate: 12,
    combatEffect: 'شلل لحظي، يبطئ القتال 25٪، يضعف الصد ويزيد الضرر المتلقى +20٪. يشتد في الماء!',
    playerNote: 'استخدم زيت ثعبان البحر أو اقفز لردّ البرق',
  },
};

export const createStatusState = (): StatusState => ({
  burn: { buildup: 0, active: 0, dur: STATUS_META.burn.activeDur, tick: 0, azure: false, resistBuff: 0 },
  poison: { buildup: 0, active: 0, dur: STATUS_META.poison.activeDur, tick: 0, resistBuff: 0 },
  terror: { buildup: 0, active: 0, dur: STATUS_META.terror.activeDur, tick: 0, resistBuff: 0 },
  lightning: { buildup: 0, active: 0, dur: STATUS_META.lightning.activeDur, tick: 0, resistBuff: 0 },
});

export const resetStatusState = (st: StatusState, keepBuffs = false): void => {
  for (const k of STATUS_ORDER) {
    const s = st[k];
    s.buildup = 0;
    s.active = 0;
    s.tick = 0;
    s.azure = false;
    if (!keepBuffs) s.resistBuff = 0;
  }
};

// Resistance multipliers per enemy archetype (>1 = weak, 1 = normal, <1 = resistant, 0 = immune)
export type ResistProfile = Record<StatusKind, number>;

const DEFAULT_RESIST: ResistProfile = { burn: 1, poison: 1, terror: 1, lightning: 1 };

export const ENEMY_RESIST: Record<string, ResistProfile> = {
  // Armored humans: conduct lightning, susceptible to poison
  sam: { burn: 0.85, poison: 1.25, terror: 0.9, lightning: 1.35 },
  cap: { burn: 0.75, poison: 1.1, terror: 0.65, lightning: 1.3 },
  mb_gate: { burn: 0.8, poison: 1.15, terror: 0.7, lightning: 1.3 },
  mb_east: { burn: 0.9, poison: 1.2, terror: 0.75, lightning: 1.35 },
  rare_village: { burn: 0.9, poison: 0.95, terror: 0.65, lightning: 1.25 },
  rare_ruins: { burn: 0.5, poison: 1.1, terror: 0.75, lightning: 1.2 }, // Ash hunter resists fire

  // Spearmen
  spear: { burn: 1.0, poison: 1.2, terror: 1.1, lightning: 1.3 },

  // Nimble shinobi / assassins: trained vs poison, weak to terror & lightning
  dual: { burn: 1.05, poison: 0.45, terror: 1.35, lightning: 1.05 },
  mb_bamboo: { burn: 1.0, poison: 0.4, terror: 1.15, lightning: 1.1 },
  rare_bamboo_shrine: { burn: 0.95, poison: 0.35, terror: 0.9, lightning: 1.15 },
  rare_mist_peak: { burn: 0.9, poison: 0.45, terror: 0.85, lightning: 1.25 },

  // Beasts / Ogres: terrified of fire, weak to poison, tough vs lightning
  oni: { burn: 1.65, poison: 1.3, terror: 0.65, lightning: 0.65 },
  mb_north: { burn: 1.55, poison: 1.2, terror: 0.55, lightning: 0.6 },
  rare_oni_hollow: { burn: 1.7, poison: 1.15, terror: 0.6, lightning: 0.65 },

  // Monks & Spirits: immune to terror, resist poison & normal fire (azure flame overrides!)
  mnk: { burn: 0.5, poison: 0.25, terror: 0.0, lightning: 0.6 },
  rare_crypt: { burn: 0.45, poison: 0.2, terror: 0.0, lightning: 0.55 },

  // Lightning Hermit: nearly immune to lightning
  mb_temple: { burn: 1.0, poison: 0.85, terror: 0.4, lightning: 0.15 },

  // Main Boss: balanced high resistance
  boss: { burn: 0.7, poison: 0.65, terror: 0.35, lightning: 0.6 },

  // Underwater / Aquatic: fire nearly useless submerged, lightning devastating in water!
  uw_kelpie: { burn: 0.15, poison: 1.2, terror: 0.9, lightning: 1.75 },
  uw_spirit: { burn: 0.15, poison: 0.2, terror: 0.0, lightning: 1.8 },
  rare_grotto: { burn: 0.25, poison: 0.65, terror: 0.25, lightning: 1.65 },

  // 8 New Unconventional Enemy Archetypes
  armored_knight: { burn: 0.4, poison: 0.85, terror: 0.55, lightning: 1.55 },
  archer_sniper: { burn: 1.3, poison: 0.7, terror: 1.25, lightning: 1.1 },
  beast_wolf: { burn: 1.75, poison: 1.2, terror: 0.85, lightning: 0.9 },
  venom_viper: { burn: 1.45, poison: 0.1, terror: 1.15, lightning: 1.1 },
  terror_wraith: { burn: 0.55, poison: 0.15, terror: 0.0, lightning: 0.75 },
  storm_caller: { burn: 1.0, poison: 1.3, terror: 0.65, lightning: 0.1 },
  colossus_golem: { burn: 0.35, poison: 0.1, terror: 0.0, lightning: 1.35 },
  iron_dancer: { burn: 1.0, poison: 0.6, terror: 0.75, lightning: 1.2 },
  training_dummy: { burn: 1.0, poison: 1.0, terror: 0.5, lightning: 1.2 },
};

for (const mb of ALL_MINI_BOSSES) {
  ENEMY_RESIST[mb.id] = mb.resist;
}
for (const mb of MAIN_BOSSES) {
  ENEMY_RESIST[mb.id] = mb.resist;
}

export function getEnemyResist(type: string, kind: StatusKind, azure = false): number {
  const base = (ENEMY_RESIST[type] || DEFAULT_RESIST)[kind];
  if (kind === 'burn' && azure) {
    // Sacred Azure Flame bypasses spiritual/boss fire resistance
    if (type === 'terror_wraith') return 2.0;
    if (type === 'mnk' || type === 'rare_crypt' || type === 'uw_spirit') return 1.8;
    if (type === 'boss') return 1.25;
    return Math.max(base, 1.15);
  }
  return base;
}

export function applyStatusBuildup(
  st: StatusState,
  kind: StatusKind,
  amount: number,
  resistMul: number,
  opts?: { azure?: boolean; isBoss?: boolean; durMul?: number }
): { triggered: boolean; immune: boolean } {
  if (resistMul <= 0) return { triggered: false, immune: true };
  const s = st[kind];
  const buffMul = s.resistBuff > 0 ? (kind === 'terror' ? 0.35 : 0.42) : 1;
  const delta = amount * resistMul * buffMul;
  if (delta <= 0) return { triggered: false, immune: false };

  if (kind === 'burn' && opts?.azure) s.azure = true;

  // Refresh active burn/poison/lightning slightly if already afflicted
  if (s.active > 0 && kind !== 'terror') {
    const ext = Math.min(s.dur * 0.45, delta * 0.05);
    s.active = Math.min(s.dur, s.active + ext);
    return { triggered: false, immune: false };
  }

  s.buildup = Math.min(100, s.buildup + delta);
  if (s.buildup >= 100) {
    s.buildup = 0;
    const bossDurMul = opts?.isBoss ? 0.75 : 1;
    const d = STATUS_META[kind].activeDur * (opts?.durMul ?? 1) * bossDurMul;
    s.dur = d;
    s.active = d;
    s.tick = 0.05;
    return { triggered: true, immune: false };
  }
  return { triggered: false, immune: false };
}

export function cureStatus(st: StatusState, kind: StatusKind, buffSeconds = 25): void {
  const s = st[kind];
  s.buildup = 0;
  s.active = 0;
  s.tick = 0;
  s.azure = false;
  s.resistBuff = Math.max(s.resistBuff, buffSeconds);
}

// Which status effects a specific enemy type naturally inflicts on hit / peril attacks
export function getEnemyAttackStatus(
  enemyType: string,
  perilKind?: number,
  phase = 1
): { kind: StatusKind; amount: number } | null {
  const mainAtk = MAIN_BOSS_MAP[enemyType]?.atkStatus;
  if (mainAtk) {
    if (perilKind === 4) {
      if (phase >= 3 && mainAtk.phase3?.kind === 'lightning') return mainAtk.phase3;
      if (phase >= 2 && mainAtk.phase2?.kind === 'lightning') return mainAtk.phase2;
      if (mainAtk.peril?.kind === 'lightning') return mainAtk.peril;
      return { kind: 'lightning', amount: 85 };
    }
    if (phase >= 3 && mainAtk.phase3) return mainAtk.phase3;
    if (phase >= 2 && mainAtk.phase2) return mainAtk.phase2;
    if (perilKind && mainAtk.peril) return mainAtk.peril;
    if (!perilKind && mainAtk.normal) return mainAtk.normal;
    if (perilKind && mainAtk.normal) return { kind: mainAtk.normal.kind, amount: Math.round(mainAtk.normal.amount * 1.4) };
    return null;
  }
  const mbAtk = MINI_BOSS_MAP[enemyType]?.atkStatus;
  if (mbAtk) {
    if (perilKind === 4) {
      if (mbAtk.peril?.kind === 'lightning') return mbAtk.peril;
      return { kind: 'lightning', amount: 85 };
    }
    if (perilKind && mbAtk.peril) return mbAtk.peril;
    if (!perilKind && mbAtk.normal) return mbAtk.normal;
    if (perilKind && mbAtk.normal) return { kind: mbAtk.normal.kind, amount: Math.round(mbAtk.normal.amount * 1.4) };
    return null;
  }
  switch (enemyType) {
    case 'rare_ruins':
    case 'mb_gate':
      return perilKind === 4 ? { kind: 'lightning', amount: 85 } : { kind: 'burn', amount: perilKind ? 55 : 28 };
    case 'oni':
    case 'rare_oni_hollow':
      return perilKind === 4
        ? { kind: 'lightning', amount: 85 }
        : perilKind === 1
          ? { kind: 'burn', amount: 42 }
          : { kind: 'poison', amount: 26 };
    case 'dual':
    case 'mb_bamboo':
    case 'rare_bamboo_shrine':
    case 'uw_kelpie':
      return perilKind === 4 ? { kind: 'lightning', amount: 85 } : { kind: 'poison', amount: perilKind ? 48 : 24 };
    case 'mnk':
    case 'rare_crypt':
    case 'uw_spirit':
      return perilKind === 4 ? { kind: 'lightning', amount: 85 } : { kind: 'terror', amount: perilKind ? 46 : 24 };
    case 'rare_grotto':
      return perilKind === 4
        ? { kind: 'lightning', amount: 85 }
        : perilKind === 2
          ? { kind: 'poison', amount: 36 }
          : { kind: 'terror', amount: 34 };
    case 'mb_temple':
      return perilKind === 4
        ? { kind: 'lightning', amount: 95 }
        : perilKind === 3
          ? { kind: 'lightning', amount: 38 }
          : null;
    case 'rare_mist_peak':
      return perilKind === 4 ? { kind: 'lightning', amount: 85 } : { kind: 'terror', amount: perilKind ? 42 : 22 };
    case 'venom_viper':
      return perilKind === 4 ? { kind: 'lightning', amount: 85 } : { kind: 'poison', amount: perilKind ? 58 : 34 };
    case 'terror_wraith':
      return perilKind === 4 ? { kind: 'lightning', amount: 85 } : { kind: 'terror', amount: perilKind ? 55 : 32 };
    case 'storm_caller':
      return { kind: 'lightning', amount: perilKind === 4 ? 95 : 44 };
    case 'colossus_golem':
      return perilKind === 4 ? { kind: 'lightning', amount: 85 } : perilKind === 1 ? { kind: 'burn', amount: 46 } : null;
    case 'iron_dancer':
      return perilKind === 4 ? { kind: 'lightning', amount: 85 } : perilKind === 2 ? { kind: 'poison', amount: 28 } : null;
    default:
      return perilKind === 4 ? { kind: 'lightning', amount: 85 } : null;
  }
}

export function getEnemyAuraNote(enemyType: string): string {
  const r = ENEMY_RESIST[enemyType] || DEFAULT_RESIST;
  const weak = STATUS_ORDER.filter((k) => r[k] >= 1.25).map((k) => STATUS_META[k].kanji);
  const imm = STATUS_ORDER.filter((k) => r[k] <= 0).map((k) => STATUS_META[k].kanji);
  const parts: string[] = [];
  if (weak.length) parts.push(`ضعف:${weak.join('')}`);
  if (imm.length) parts.push(`مناعة:${imm.join('')}`);
  return parts.join(' · ');
}
