import type { SaveState } from '../narrative/narrative';

export type NinjutsuId = 'bloodsmoke' | 'puppeteer' | 'bestowal';

export interface NinjutsuDef {
  id: NinjutsuId;
  name: string;
  kanji: string;
  tag: string;
  desc: string;
  tactic: string;
  cost: number;
  unlockSp: number;
  bossSource?: string;
  bossName?: string;
  color: number;
  accent: string;
}

export const BLOODSMOKE_RAD = 8.5;
export const BLOODSMOKE_DUR = 7.5;
export const PUPPETEER_DUR = 22;
export const BESTOWAL_DUR = 12;
export const BESTOWAL_BLADE_LEN: [number, number] = [0.18, 1.85];
export const BESTOWAL_DMG_MUL = 1.28;
export const BESTOWAL_LIFESTEAL = 4;

export const NINJUTSU_ARTS: NinjutsuDef[] = [
  {
    id: 'bloodsmoke',
    name: 'سحابة الدخان الدموي',
    kanji: '血',
    tag: 'تخفٍ واغتيال متتابع',
    desc: 'تحوّل دماء الضحية بعد الضربة القاضية إلى سحابة دخان قرمزية كثيفة تعمي الأعداء المحيطين وتقطع خط رؤيتهم وتخفيك فورًا (7.5ث).',
    tactic: 'تفيد عند مواجهة مجموعات: اختفِ داخل الدخان ونفّذ اغتيالًا تسلليًا آخر على العدو التالي!',
    cost: 6,
    unlockSp: 2,
    bossSource: 'mb_bamboo',
    bossName: 'شبح الخيزران «كاجيرو»',
    color: 0xa61c2b,
    accent: '#ff6478',
  },
  {
    id: 'puppeteer',
    name: 'تقنية الدمية',
    kanji: '傀',
    tag: 'حليف مقاتل مؤقت',
    desc: 'تعيد إحياء عدو مؤهل مهزوم بضربة قاضية كدمية شينوبي تقاتل أعداءك لمدة 22 ثانية (لا تعمل على الزعماء أو العمالقة الحجرية).',
    tactic: 'تُشتّت الحراس والزعماء الفرعيين بفعالية وتمنحك فرصة حسم القتال من الخلف.',
    cost: 5,
    unlockSp: 2,
    bossSource: 'mnk',
    bossName: 'الراهب جينكاي',
    color: 0x46d8c0,
    accent: '#5ce8d2',
  },
  {
    id: 'bestowal',
    name: 'نصل الدم الموهوب',
    kanji: '纏',
    tag: 'مدى قرمزي وامتصاص حياة',
    desc: 'تكسو سيف كوسابيمارو بهالة دم قرمزية ممتدة لمدة 12 ثانية (+28٪ ضرر، مدى نصل أطول فعليًا، وامتصاص صحة عند كل ضربة).',
    tactic: 'تتآزر مع تقنيات السيف وتخترق دفاع الأعداء المحيطين مع موجات قرمزية كاسحة.',
    cost: 7,
    unlockSp: 3,
    bossSource: 'mb_north',
    bossName: 'جلّاد السفوح «هاراد»',
    color: 0xd82034,
    accent: '#ff485c',
  },
];

export const NINJUTSU_MAP: Record<NinjutsuId, NinjutsuDef> = NINJUTSU_ARTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<NinjutsuId, NinjutsuDef>
);

export const hasNinjutsu = (sv: SaveState, id: string): boolean =>
  Array.isArray(sv.ninjutsu) && sv.ninjutsu.includes(id);

export const activeNinjutsu = (sv: SaveState): NinjutsuId | null => {
  const cur = sv.ninjutsuCur;
  if (!cur || !hasNinjutsu(sv, cur)) return null;
  return cur as NinjutsuId;
};

export const unlockedNinjutsuList = (sv: SaveState): NinjutsuId[] =>
  NINJUTSU_ARTS.map((a) => a.id).filter((id) => hasNinjutsu(sv, id));

export const nextUnlockedNinjutsu = (sv: SaveState): NinjutsuId | null => {
  const list = unlockedNinjutsuList(sv);
  if (list.length === 0) return null;
  const cur = activeNinjutsu(sv);
  if (!cur) return list[0];
  const idx = list.indexOf(cur);
  return list[(idx + 1) % list.length];
};

export const spentNinjutsuPoints = (sv: SaveState): number => {
  const free = sv.free || [];
  let total = 0;
  for (const def of NINJUTSU_ARTS) {
    if (hasNinjutsu(sv, def.id) && !free.includes(`ninjutsu:${def.id}`)) {
      total += def.unlockSp;
    }
  }
  return total;
};

export interface SmokeZoneBounds {
  x: number;
  y: number;
  z: number;
  rad: number;
  life: number;
  maxLife: number;
}

export const isPointInSmokeZone = (
  px: number,
  py: number,
  pz: number,
  zones: readonly SmokeZoneBounds[]
): boolean => zones.some((z) => Math.hypot(px - z.x, pz - z.z) < z.rad && Math.abs(py - z.y) < 3.4);

export const lineCrossesSmokeZone = (
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
  zones: readonly SmokeZoneBounds[]
): boolean => {
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (Math.abs(a.y - z.y) > 4.0 && Math.abs(b.y - z.y) > 4.0) continue;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const abLen2 = abx * abx + abz * abz;
    const t = abLen2 > 1e-4 ? Math.max(0, Math.min(1, ((z.x - a.x) * abx + (z.z - a.z) * abz) / abLen2)) : 0;
    const cx = a.x + abx * t;
    const cz = a.z + abz * t;
    if (Math.hypot(cx - z.x, cz - z.z) < z.rad * 0.92) return true;
  }
  return false;
};

export const buildNinjutsuBuffsHtml = (
  bestowalBlade: number,
  activeSmoke: SmokeZoneBounds | null,
  activePuppet: { ally: number; allyMax: number } | null
): string => {
  const clampPct = (v: number) => Math.max(0, Math.min(100, v));
  const parts: string[] = [];
  if (bestowalBlade > 0) {
    const pct = clampPct((bestowalBlade / BESTOWAL_DUR) * 100);
    parts.push(
      `<div class="st-chip buff" style="color:#ff546c;background:rgba(68,10,20,0.82)"><b>纏</b><small>نصل الدم ${bestowalBlade.toFixed(1)}ث</small><em><i style="width:${pct.toFixed(0)}%;background:#ff485c"></i></em></div>`
    );
  }
  if (activeSmoke) {
    const pct = clampPct((activeSmoke.life / Math.max(0.1, activeSmoke.maxLife)) * 100);
    parts.push(
      `<div class="st-chip buff" style="color:#ff7888;background:rgba(58,10,18,0.82)"><b>血</b><small>دخان دموي ${activeSmoke.life.toFixed(1)}ث</small><em><i style="width:${pct.toFixed(0)}%;background:#c82438"></i></em></div>`
    );
  }
  if (activePuppet && activePuppet.ally > 0) {
    const pct = clampPct((activePuppet.ally / Math.max(0.1, activePuppet.allyMax || PUPPETEER_DUR)) * 100);
    parts.push(
      `<div class="st-chip buff" style="color:#5ce8d2;background:rgba(10,50,46,0.82)"><b>傀</b><small>دمية ${activePuppet.ally.toFixed(1)}ث</small><em><i style="width:${pct.toFixed(0)}%;background:#46d8c0"></i></em></div>`
    );
  }
  return parts.join('');
};
