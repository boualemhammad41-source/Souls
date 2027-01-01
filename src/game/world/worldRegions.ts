import * as T from 'three';
import { MINI_BOSSES } from '../enemies/miniBosses';
import { MAIN_BOSSES } from '../enemies/mainBosses';
import { POST_BOSS_MINI_BOSSES } from '../enemies/postBossEncounters';

export interface RegionDef {
  id: string;
  n: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  c: string;
  d: string;
  secret?: boolean;
}

export interface WaterZone {
  id: string;
  name: string;
  x: number;
  z: number;
  rx: number;
  rz: number;
  y: number;
  depth: number;
  secret?: boolean;
}

export interface UnderwaterHazard {
  id: string;
  kind: 'geyser' | 'spikes';
  x: number;
  y: number;
  z: number;
  r: number;
  phase: number;
}

export interface ClimbZone {
  id: string;
  kind: 'ivy' | 'ladder';
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  botY: number;
  topY: number;
  nx: number;
  nz: number;
}

export const DOJO_ARENA = { x: 520, z: 0, r: 15.2 };

export const KAGETSURO_REGIONS: RegionDef[] = [
  {
    id: 'aokiba_hamlet',
    n: 'قرية أوكيبا',
    x0: -45,
    x1: 55,
    z0: 100,
    z1: 175,
    c: '#3c4a2e',
    d: 'مدخل مملكة كاغيتسورو الهادئ؛ حقول أرز مدرجة وجدول مائي وبيوت خشبية ذات أسطح قابلة للاستكشاف.',
  },
  {
    id: 'mizunari_wilds',
    n: 'براري ميزوناري',
    x0: -45,
    x1: 65,
    z0: 15,
    z1: 100,
    c: '#253f2d',
    d: 'غابة سرو قديمة كثيفة تتخللها الجسور والوديان الصخرية وكهف خفي في غربها.',
  },
  {
    id: 'tetsumori_citadel',
    n: 'حصن تيتسوموري',
    x0: 65,
    x1: 175,
    z0: 15,
    z1: 105,
    c: '#3f444b',
    d: 'قلعة عسكرية حصينة بأسوار حجرية وثكنات ومخازن وبوابة داخلية تفتح اختصارًا من الداخل.',
  },
  {
    id: 'kasumi_shrine',
    n: 'معبد كاسومي',
    x0: 35,
    x1: 175,
    z0: -95,
    z1: 15,
    c: '#4a3542',
    d: 'معبد جبلي مدرّج ببوابات التوريي وشلالات متدفقة وجسور معلقة وباغودا من أربع طبقات.',
  },
  {
    id: 'namikage_shore',
    n: 'ساحل ناميكاغي',
    x0: -205,
    x1: -125,
    z0: -45,
    z1: 155,
    c: '#214552',
    d: 'قرية صيد ساحلية بأرصفة خشبية وسفن راسية وجزر صخرية وكهف مد بحري وشعاب غارقة.',
  },
  {
    id: 'takehara_basin',
    n: 'وادي تاكيهارا',
    x0: -125,
    x1: -45,
    z0: 15,
    z1: 145,
    c: '#304e2a',
    d: 'وادي خيزران شاهق يخترقه نهر عميق وتنتشر في شماله أطلال مزار مهجور.',
  },
  {
    id: 'kagaribi_district',
    n: 'حي كاغاريبي المحترق',
    x0: -125,
    x1: 35,
    z0: -95,
    z1: 15,
    c: '#432e27',
    d: 'أحياء سكنية وأسواق متفحمة تعلوها ممرات الأسطح وتحتها شبكة مجارٍ تصل الساحل بالحصن.',
  },
  {
    id: 'yukitsume_peaks',
    n: 'قمم يوكيتسومي',
    x0: 45,
    x1: 175,
    z0: -195,
    z1: -95,
    c: '#495a69',
    d: 'مرتفعات ثلجية قاسية وجسور فوق الهوى وقرية جبلية معزولة تخفي نزولًا جليديًا وممرًا سريًا.',
  },
  {
    id: 'kokuen_depths',
    n: 'أعماق كوكوين',
    x0: -125,
    x1: 45,
    z0: -195,
    z1: -95,
    c: '#272434',
    d: 'مقابر ملكية من مستويين تحت الأرض تتصل بآليات حجرية تفتح الباب الثقيل نحو العاصمة.',
  },
  {
    id: 'tsukishiro_dominion',
    n: 'إمارة تسوكيشيرو الإمبراطورية',
    x0: -135,
    x1: 155,
    z0: -295,
    z1: -195,
    c: '#563932',
    d: 'أضخم أقاليم كاغيتسورو؛ حدائق وبحيرات وأحياء نبلاء وقصر إمبراطوري شاهق الطوابق.',
  },
];

export function regionAt(x: number, z: number): RegionDef {
  return (
    KAGETSURO_REGIONS.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) ||
    KAGETSURO_REGIONS[1]
  );
}

export const PATHS: [number, number, number, number][] = [
  // Main Kingdom Spine: Aokiba -> Mizunari -> Kasumi South -> Kagaribi -> Kokuen Entry -> Tsukishiro
  [0, 168, 0, 100],
  [0, 100, 0, 15],
  [0, 72, 74, 72], // Mizunari -> Tetsumori West Gate
  [74, 72, 112, 72],
  [112, 72, 112, 22],
  [0, 32, -48, 32], // Mizunari -> Takehara
  [-48, 32, -48, -95], // Takehara -> Kagaribi -> Kokuen North Stair
  [-48, 88, -142, 88], // Takehara -> Namikage Shore Pier
  [-142, 118, -142, -18], // Namikage road
  [-125, -18, -48, -18], // Coastal Cave -> Kagaribi plaza
  [0, 15, 48, 15], // Mizunari -> Kasumi Foot
  [48, 15, 84, -8],
  [84, -8, 84, -95], // Kasumi Pagoda -> Upper Shrine -> Yukitsume South
  [84, -95, 116, -136], // Yukitsume Peaks village ridge
  [-42, -195, -42, -222], // Kokuen Royal Door -> Tsukishiro Avenue
  [-42, -222, 0, -222],
  [0, -222, 0, -268], // Imperial Grand Avenue to Inner Palace Keep
  [-92, -222, 92, -222], // East-West Imperial Boulevard
];

export const BUSH: [number, number, number][] = [
  [-16, 140, 2.5],
  [14, 122, 2.5],
  [-8, 78, 2.7],
  [18, 44, 2.6],
  [-24, 48, 2.5],
  [86, 60, 2.5],
  [132, 46, 2.4],
  [68, -22, 2.6],
  [112, -52, 2.5],
  [-78, 92, 2.7],
  [-92, 48, 2.6],
  [-148, 86, 2.4],
  [-58, -32, 2.5],
  [-24, -66, 2.4],
  [92, -124, 2.5],
  [-48, -236, 2.6],
  [38, -236, 2.6],
];

export const WATER_ZONES: WaterZone[] = [
  { id: 'aokiba_stream', name: 'جدول أوكيبا', x: -24, z: 126, rx: 18, rz: 6.5, y: 0, depth: 2.2 },
  { id: 'mizunari_river', name: 'وادي نهر ميزوناري', x: 10, z: 50, rx: 12, rz: 10.5, y: 0, depth: 3.6 },
  { id: 'takehara_river', name: 'نهر تاكيهارا العميق', x: -84, z: 70, rx: 12, rz: 15, y: 0, depth: 3.8 },
  { id: 'kasumi_pond', name: 'حوض شلالات كاسومي', x: 130, z: -34, rx: 14, rz: 10, y: 3.0, depth: 4.2 },
  { id: 'namikage_sea', name: 'بحر ناميكاغي والشعاب المغمورة', x: -182, z: 62, rx: 22, rz: 74, y: 0, depth: 3.9 },
  { id: 'tsukishiro_lake_w', name: 'بحيرة الحدائق الإمبراطورية', x: -72, z: -260, rx: 18, rz: 14, y: 1.6, depth: 2.4 },
  { id: 'tsukishiro_lake_e', name: 'بركة الديوان الشرقية', x: 74, z: -260, rx: 16, rz: 12, y: 1.6, depth: 2.4 },
];

export const UW_HAZARDS: UnderwaterHazard[] = [
  { id: 'hz_mizunari_1', kind: 'spikes', x: 12, y: -3.2, z: 52, r: 1.5, phase: 0.2 },
  { id: 'hz_takehara_1', kind: 'geyser', x: -82, y: -3.3, z: 74, r: 1.6, phase: 0.7 },
  { id: 'hz_takehara_2', kind: 'spikes', x: -86, y: -3.2, z: 64, r: 1.4, phase: 1.6 },
  { id: 'hz_kasumi_1', kind: 'geyser', x: 128, y: -0.9, z: -32, r: 1.7, phase: 1.1 },
  { id: 'hz_namikage_1', kind: 'geyser', x: -178, y: -3.5, z: 96, r: 1.8, phase: 0.4 },
  { id: 'hz_namikage_2', kind: 'spikes', x: -185, y: -3.5, z: 92, r: 1.6, phase: 2.2 },
  { id: 'hz_namikage_3', kind: 'geyser', x: -175, y: -3.5, z: 56, r: 1.7, phase: 1.5 },
];

const sCurve = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

export function waterAt(x: number, z: number): WaterZone | null {
  for (const w of WATER_ZONES) {
    const d = ((x - w.x) / w.rx) ** 2 + ((z - w.z) / w.rz) ** 2;
    if (d <= 1.0) return w;
  }
  return null;
}

/**
 * Continuous multi-elevation terrain field covering all 10 interconnected regions of Kagetsuro.
 * Transitions between elevation tiers use smooth ramps/stairs along corridors so traversal never hits vertical cliffs.
 */
export function groundY(x: number, z: number): number {
  let y = 0;

  // 1. Tetsumori Citadel upper parade plateau (x: 112..175, z: 15..105 -> +3.2m, leaving lower inner wall around z:32..95, x<118)
  if (x >= 102 && x <= 176 && z >= 14 && z <= 106) {
    // North upper terrace overlooking Kasumi gate (z <= 32, x >= 104)
    if (z <= 32) {
      const tx = sCurve((x - 102) / 6);
      const tz = sCurve((36 - z) / 8);
      y = Math.max(y, 3.2 * Math.min(tx, tz));
    }
    // Main eastern parade ground (x >= 120, ramps smoothly x: 114..124)
    if (x >= 114) {
      const tx = sCurve((x - 114) / 10);
      y = Math.max(y, 3.2 * tx);
    }
  }

  // 2. Kasumi Shrine tiered terraces (x: 35..175, z: -95..15)
  if (x >= 35 && x <= 176 && z >= -96 && z <= 15) {
    // Middle Sanctuary Terrace (+3.0m) starting z <= -22 -> full 3.0m by z <= -32
    if (z <= -22) {
      const tz = sCurve((-22 - z) / 10);
      const tx = sCurve((x - 35) / 10);
      y = Math.max(y, 3.0 * Math.min(tx, tz));
    }
    // Upper Bell Terrace (+5.5m) starting z <= -62 -> full 5.5m by z <= -72
    if (z <= -62) {
      const tz = sCurve((-62 - z) / 10);
      const tx = sCurve((x - 38) / 10);
      y = Math.max(y, 3.0 + 2.5 * Math.min(tx, tz));
    }
  }

  // 3. Yukitsume Peaks (+7.0m mountain plateau across x: 45..175, z: -195..-95)
  if (x >= 45 && x <= 176 && z >= -196 && z <= -86) {
    // Smooth climb from Kasumi upper terrace (+5.5m) at z=-86 to +7.0m at z=-98
    const southBlend = z > -98 ? sCurve((-86 - z) / 12) : 1;
    // West Glacial Fissure Cave descent into Kokuen Depths (-3.0m) across x: 35..66, z: -148..-128
    if (x < 68 && z >= -150 && z <= -126) {
      const fissure = sCurve((x - 36) / 30);
      const side = Math.min(sCurve((z + 150) / 5), sCurve((-126 - z) / 5));
      const targetPeak = 5.5 + 1.5 * southBlend;
      const glacialVal = -3.0 + (targetPeak + 3.0) * fissure;
      y = targetPeak * (1 - side) + glacialVal * side;
    } else if (x >= 56) {
      const tx = sCurve((x - 56) / 8);
      y = Math.max(y, (5.5 + 1.5 * southBlend) * tx);
    } else {
      y = Math.max(y, 5.5 + 1.5 * southBlend);
    }
  }

  // 4. Kokuen Depths (subterranean tomb halls y=-3.0m & deep western crypt y=-6.0m)
  if (x >= -126 && x <= 46 && z >= -208 && z <= -90) {
    // Descent ramp from Kagaribi north gate (-48, -95) across z: -90..-106
    const entryRamp = z > -106 ? sCurve((-90 - z) / 16) : z < -194 ? sCurve((-208 - z) / -14) : 1;
    // Note: for z < -194 (exiting north to Tsukishiro avenue z=-195..-208): rises -3.0 -> 0.0
    const northExitRamp = z < -194 ? sCurve((z + 208) / 14) : 1;
    const westCryptBlend = x < -62 ? sCurve((-62 - x) / 14) : 0;
    const floorDepth = -3.0 * Math.min(entryRamp, northExitRamp) - 3.0 * westCryptBlend * Math.min(entryRamp, northExitRamp);
    // Keep Yukitsume Glacial Fissure east overlap (x >= 35, z in -150..-126) continuous
    if (!(x >= 36 && z >= -150 && z <= -126)) {
      y = Math.min(y, floorDepth);
    }
  }

  // 5. Tsukishiro Imperial Dominion (x: -135..155, z: -295..-195)
  if (x >= -136 && x <= 156 && z >= -296 && z <= -195) {
    // Elevated West & East Wards (+1.6m) outside central avenue (-44..44)
    if (x < -42) {
      const tx = sCurve((-42 - x) / 8);
      y = Math.max(y, 1.6 * tx);
    } else if (x > 42) {
      const tx = sCurve((x - 42) / 8);
      y = Math.max(y, 1.6 * tx);
      // East ice-bridge landing terrace (x: 108..130, z: -214..-195) ramps down smoothly +7.0 -> +1.6
      if (x >= 108 && x <= 130 && z >= -214) {
        const tz = sCurve((z + 214) / 18);
        y = Math.max(y, 1.6 + 5.4 * tz);
      }
    }
    // Inner Imperial Palace Courtyard & Keep Base (+3.6m, x: -38..38, z: -295..-244)
    if (x >= -38 && x <= 38 && z <= -244) {
      const tz = sCurve((-244 - z) / 8);
      const tx = Math.min(sCurve((x + 38) / 5), sCurve((38 - x) / 5));
      y = Math.max(y, 3.6 * Math.min(tz, tx));
    }
  }

  // 6. Subterranean Ash-Aqueduct Trench Corridor connecting Kagaribi (26, 8) to Tetsumori (72, 8)
  if (x >= 18 && x <= 80 && z >= 4 && z <= 12) {
    const mid = x >= 28 && x <= 70 ? 1 : x < 28 ? sCurve((x - 18) / 10) : sCurve((80 - x) / 10);
    const side = Math.min(sCurve((z - 3.5) / 1.8), sCurve((12.5 - z) / 1.8));
    y = Math.min(y, -2.2 * mid * side);
  }

  // 7. Namikage Western Coastline & Reef Seabed
  if (x < -150 && z >= -45 && z <= 155) {
    const shore = sCurve((-150 - x) / 22);
    y = Math.min(y, -3.9 * shore);
  }

  // 8. Water Zone smooth seabed depressions
  for (const w of WATER_ZONES) {
    if (w.id === 'namikage_sea') continue; // Already shaped by coastline profile
    const q = ((x - w.x) / w.rx) ** 2 + ((z - w.z) / w.rz) ** 2;
    if (q < 1.05) {
      const t = sCurve((1.05 - q) / 0.55);
      const bed = w.y - w.depth * t;
      if (bed < y) y = bed;
    }
  }

  // 9. Keep Aokiba rice terraces gently stepped east of stream (stay clear of Main Boss court x>=28,z<=126)
  if (x >= 14 && x <= 44 && z >= 127 && z <= 152) {
    const terrace = Math.floor((x - 14) / 10) * 0.28;
    const edge = Math.min(sCurve((x - 14) / 3), sCurve((44 - x) / 3), sCurve((z - 127) / 3), sCurve((152 - z) / 3));
    y += terrace * edge * 0.45;
  }

  return y;
}

/**
 * Returns per-vertex biome RGB color [0..1] for the single unified world ground mesh.
 */
export function terrainColorAt(x: number, z: number, y: number): [number, number, number] {
  if (y < -0.8 && regionAt(x, z).id !== 'kokuen_depths') {
    return [0.16, 0.24, 0.26]; // wet riverbed / sea sand
  }
  const r = regionAt(x, z).id;
  switch (r) {
    case 'aokiba_hamlet':
      return [0.23, 0.30, 0.17]; // warm village turf & moss
    case 'mizunari_wilds':
      return [0.14, 0.23, 0.15]; // deep cypress needle floor
    case 'tetsumori_citadel':
      return [0.24, 0.25, 0.28]; // packed fortress slate gravel
    case 'kasumi_shrine':
      return y > 4.2 ? [0.34, 0.35, 0.38] : [0.24, 0.26, 0.22]; // sacred stone terraces & moss
    case 'namikage_shore':
      return x < -154 ? [0.22, 0.28, 0.29] : [0.46, 0.41, 0.30]; // sandy beach & wet reef
    case 'takehara_basin':
      return [0.19, 0.31, 0.16]; // lush bamboo moss
    case 'kagaribi_district':
      return [0.19, 0.16, 0.15]; // scorched ash & charred soil
    case 'yukitsume_peaks':
      return [0.76, 0.81, 0.87]; // frosted alpine snow
    case 'kokuen_depths':
      return [0.15, 0.14, 0.19]; // ancient tomb slate
    case 'tsukishiro_dominion':
      return Math.abs(x) < 38 ? [0.30, 0.28, 0.27] : [0.23, 0.27, 0.22]; // imperial courtyard gravel & garden turf
    default:
      return [0.20, 0.24, 0.18];
  }
}

export interface AtmospherePreset {
  fogHex: number;
  fogDensity: number;
  moonIntensity: number;
  hemiSky: number;
  hemiGround: number;
}

export const REGION_ATMOSPHERE: Record<string, AtmospherePreset> = {
  aokiba_hamlet: { fogHex: 0x1b2736, fogDensity: 0.011, moonIntensity: 1.05, hemiSky: 0x8eaad0, hemiGround: 0x242015 },
  mizunari_wilds: { fogHex: 0x132227, fogDensity: 0.016, moonIntensity: 0.92, hemiSky: 0x6f949a, hemiGround: 0x141d16 },
  tetsumori_citadel: { fogHex: 0x1a1f29, fogDensity: 0.012, moonIntensity: 1.02, hemiSky: 0x8594ae, hemiGround: 0x1e1d20 },
  kasumi_shrine: { fogHex: 0x222638, fogDensity: 0.013, moonIntensity: 1.08, hemiSky: 0x9aa2cb, hemiGround: 0x221c22 },
  namikage_shore: { fogHex: 0x162b38, fogDensity: 0.011, moonIntensity: 1.06, hemiSky: 0x7cb6cf, hemiGround: 0x1a2224 },
  takehara_basin: { fogHex: 0x152721, fogDensity: 0.015, moonIntensity: 0.96, hemiSky: 0x77a386, hemiGround: 0x172017 },
  kagaribi_district: { fogHex: 0x241918, fogDensity: 0.016, moonIntensity: 0.92, hemiSky: 0x9c7668, hemiGround: 0x241410 },
  yukitsume_peaks: { fogHex: 0x29394a, fogDensity: 0.014, moonIntensity: 1.22, hemiSky: 0xc2d8f0, hemiGround: 0x3b4856 },
  kokuen_depths: { fogHex: 0x100f18, fogDensity: 0.022, moonIntensity: 0.65, hemiSky: 0x5d5b7a, hemiGround: 0x100e16 },
  tsukishiro_dominion: { fogHex: 0x212334, fogDensity: 0.009, moonIntensity: 1.18, hemiSky: 0xaab4d8, hemiGround: 0x252026 },
};

export interface WorldTextures {
  groundMap: T.CanvasTexture;
  stoneMap: T.CanvasTexture;
  woodMap: T.CanvasTexture;
}

export function createWorldTextures(rnd: () => number): WorldTextures {
  const mk = (baseHex: string, specks: string[], repeatX: number, repeatY: number) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const c2 = cv.getContext('2d')!;
    c2.fillStyle = baseHex;
    c2.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1600; i++) {
      c2.fillStyle = specks[i % specks.length];
      c2.fillRect(rnd() * 128, rnd() * 128, 1.5 + rnd() * 3, 1.5 + rnd() * 3);
    }
    const tx = new T.CanvasTexture(cv);
    tx.colorSpace = T.SRGBColorSpace;
    tx.wrapS = tx.wrapT = T.RepeatWrapping;
    tx.repeat.set(repeatX, repeatY);
    return tx;
  };

  return {
    groundMap: mk('#d8dcd4', ['#c6ccc2', '#e4e7df', '#b8bfb4', '#d2d5cc'], 56, 68),
    stoneMap: mk('#8a8e94', ['#75797f', '#9a9ea4', '#666a70', '#a6aaaf'], 2, 2),
    woodMap: mk('#6a4a2e', ['#563a22', '#7a5838', '#4a301b', '#82603e'], 2, 2),
  };
}

export interface KagetsuroBuilders {
  S: T.Scene;
  M: (c: number, e?: number) => T.MeshStandardMaterial;
  ML: (c: number, e?: number) => T.MeshLambertMaterial;
  BG: T.BoxGeometry;
  add: (p: T.Object3D, g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, sh?: boolean) => T.Mesh;
  box: (p: T.Object3D, w: number, h: number, d: number, c: number, x: number, y: number, z: number, e?: number) => T.Mesh;
  cyl: (p: T.Object3D, a: number, b: number, h: number, c: number, x: number, y: number, z: number, n?: number) => T.Mesh;
  roof: (p: T.Object3D, w: number, d: number, h: number, y: number, c?: number) => void;
  rnd: () => number;
  circles: [number, number, number][];
  rects: [number, number, number, number][];
  plats: [number, number, number, number, number][];
  ceilings: [number, number, number, number, number, number][];
  climbs: ClimbZone[];
  litLanterns: { x: number; y: number; z: number; color: number; intensity: number; dist: number; decay: number }[];
  textures: WorldTextures;
}

export function buildKagetsuroRegions(b: KagetsuroBuilders) {
  const { S, M, ML, add, box, cyl, roof, rnd, circles, rects, plats, ceilings, climbs, litLanterns } = b;

  const regionGroups = new Map<string, T.Group>();
  for (const r of KAGETSURO_REGIONS) {
    const rg = new T.Group();
    rg.name = `region_${r.id}`;
    S.add(rg);
    regionGroups.set(r.id, rg);
  }
  // Distant skyline silhouettes always stay visible across kingdom
  const skylineGroup = new T.Group();
  skylineGroup.name = 'skyline_landmarks';
  S.add(skylineGroup);

  const grpIn = (regId: string, x: number, z: number, r = 0) => {
    const g = new T.Group();
    g.position.set(x, groundY(x, z), z);
    g.rotation.y = r;
    (regionGroups.get(regId) || S).add(g);
    return g;
  };

  const blockIn = (regId: string, x0: number, x1: number, z0: number, z1: number, baseY: number, topY: number, c: number, e = 0) => {
    const target = regionGroups.get(regId) || S;
    const h = Math.max(0.2, topY - baseY);
    const m = box(target, x1 - x0, h, z1 - z0, c, (x0 + x1) / 2, baseY + h / 2, (z0 + z1) / 2, e);
    const p: [number, number, number, number, number] = [x0, x1, z0, z1, topY];
    plats.push(p);
    return { p, m };
  };

  const solid = (x: number, z: number, w: number, d: number) => rects.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);

  const addClimbIn = (
    regId: string,
    id: string,
    kind: 'ivy' | 'ladder',
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    botY: number,
    topY: number,
    nx: number,
    nz: number
  ) => {
    climbs.push({ id, kind, x0, x1, z0, z1, botY, topY, nx, nz });
    const target = regionGroups.get(regId) || S;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const h = topY - botY;
    if (kind === 'ladder') {
      const alongX = Math.abs(nx) < 0.5;
      for (const off of [-0.45, 0.45]) {
        box(target, 0.09, h, 0.09, 0x5c3a1e, cx + (alongX ? off : nx * 0.08), botY + h / 2, cz + (alongX ? nz * 0.08 : off));
      }
      const rungs = Math.max(3, Math.floor(h / 0.55));
      for (let i = 0; i < rungs; i++) {
        const ry = botY + 0.35 + (i * (h - 0.5)) / Math.max(1, rungs - 1);
        box(target, alongX ? 1.0 : 0.07, 0.07, alongX ? 0.07 : 1.0, 0x7a502c, cx + nx * 0.1, ry, cz + nz * 0.1);
      }
    } else {
      const alongX = Math.abs(nx) < 0.5;
      const span = alongX ? Math.max(1.2, x1 - x0) : Math.max(1.2, z1 - z0);
      const count = Math.max(4, Math.floor(span * 2.5));
      for (let i = 0; i < count; i++) {
        const frac = (i + 0.5) / count - 0.5;
        const px = cx + nx * 0.12 + (alongX ? frac * span : 0);
        const pz = cz + nz * 0.12 + (alongX ? 0 : frac * span);
        box(target, 0.12, h * (0.85 + rnd() * 0.15), 0.14, 0x2e5a2b, px, botY + h / 2, pz, 0x0a1c08).castShadow = false;
      }
    }
  };

  const torii = (regId: string, x: number, z: number, rot = 0, scale = 1, col = 0x7a1f16) => {
    const g = grpIn(regId, x, z, rot);
    g.scale.setScalar(scale);
    for (const px of [-3, 3]) {
      cyl(g, 0.28, 0.34, 6, col, px, 3, 0);
      const wx = x + Math.cos(rot) * px * scale;
      const wz = z - Math.sin(rot) * px * scale;
      circles.push([wx, wz, 0.42 * scale]);
    }
    box(g, 9.2, 0.45, 0.72, 0x17110f, 0, 6.2, 0);
    box(g, 8.4, 0.35, 0.5, col, 0, 5.8, 0);
    box(g, 7, 0.3, 0.35, col, 0, 4.8, 0);
  };

  const lantern = (regId: string, x: number, z: number, lit: boolean, yOff = 0, color = 0xff8a30) => {
    const g = grpIn(regId, x, z);
    const y = groundY(x, z) + yOff;
    g.position.y = y;
    cyl(g, 0.18, 0.3, 1.2, 0x55585a, 0, 0.6, 0);
    box(g, 0.5, 0.45, 0.5, lit ? 0xffb060 : 0x454a52, 0, 1.4, 0, lit ? 0xd07020 : 0);
    roof(g, 0.9, 0.9, 0.35, 1.65, 0x55585a);
    circles.push([x, z, 0.4]);
    if (lit) litLanterns.push({ x, y: y + 2, z, color, intensity: 1.5, dist: 14, decay: 2 });
  };

  // House builder: supports solid roofs OR enterable interior rooms (walk-in houses!)
  const house = (regId: string, x: number, z: number, rot = 0, enterable = false, burnt = false) => {
    const y = groundY(x, z);
    const g = grpIn(regId, x, z, rot);
    const wallCol = burnt ? 0x2a231e : 0x5a5145;
    const beamCol = burnt ? 0x14100d : 0x21170f;
    const roofCol = burnt ? 0x191514 : 0x161b22;
    box(g, 6.2, 0.3, 5.2, 0x3a3a38, 0, 0.15, 0);
    if (enterable && Math.abs(rot) < 0.05) {
      // Walkable doorway facing +z with interior tatami floor
      box(g, 5.4, 2.8, 0.28, wallCol, 0, 1.6, -2.1); // back wall
      box(g, 0.28, 2.8, 4.4, wallCol, -2.56, 1.6, 0); // west wall
      box(g, 0.28, 2.8, 4.4, wallCol, 2.56, 1.6, 0); // east wall
      box(g, 1.8, 2.8, 0.28, wallCol, -1.8, 1.6, 2.1); // front left
      box(g, 1.8, 2.8, 0.28, wallCol, 1.8, 1.6, 2.1); // front right
      box(g, 2.0, 0.7, 0.28, beamCol, 0, 2.65, 2.1); // door lintel
      box(g, 5.0, 0.12, 4.0, 0x867a52, 0, 0.32, 0); // interior tatami floor
      roof(g, 7, 6, burnt ? 1.5 : 2.1, 3.05, roofCol);
      solid(x, z - 2.1, 5.4, 0.35);
      solid(x - 2.56, z, 0.35, 4.4);
      solid(x + 2.56, z, 0.35, 4.4);
      solid(x - 1.8, z + 2.1, 1.8, 0.35);
      solid(x + 1.8, z + 2.1, 1.8, 0.35);
      ceilings.push([x - 3.1, x + 3.1, z - 2.6, z + 2.6, y + 2.85, y + 3.4]);
    } else {
      box(g, 5.4, 2.8, 4.4, wallCol, 0, 1.6, 0);
      for (const i of [-2.7, -0.9, 0.9, 2.7]) box(g, 0.18, 2.9, 4.5, beamCol, i, 1.6, 0);
      box(g, 1.3, 2, 0.1, 0x140e0a, 0, 1.2, 2.23);
      if (!burnt) {
        for (const i of [-1.8, 1.8]) box(g, 1, 0.9, 0.08, 0xc98a45, i, 1.7, 2.26, 0x8a5420);
      }
      roof(g, 7, 6, burnt ? 1.4 : 2.1, 3.05, roofCol);
      const s = Math.abs(Math.sin(rot)) > 0.7;
      plats.push([x - (s ? 2.5 : 3), x + (s ? 2.5 : 3), z - (s ? 3 : 2.5), z + (s ? 3 : 2.5), y + 3.35]);
    }
  };

  const bridge = (regId: string, cx: number, cz: number, lenX: number, widthZ: number, rotY = 0, col = 0x5c3a20, railCol = 0x7a1f16) => {
    const g = grpIn(regId, cx, cz, rotY);
    const base = Math.max(0, groundY(cx + lenX * 0.52, cz), groundY(cx - lenX * 0.52, cz));
    g.position.y = base + 0.18;
    box(g, lenX, 0.34, widthZ, col, 0, 0, 0);
    box(g, lenX, 0.65, 0.18, railCol, 0, 0.45, -widthZ / 2 + 0.1);
    box(g, lenX, 0.65, 0.18, railCol, 0, 0.45, widthZ / 2 - 0.1);
    if (Math.abs(rotY) < 0.2) {
      ceilings.push([cx - lenX / 2, cx + lenX / 2, cz - widthZ / 2, cz + widthZ / 2, base - 0.1, base + 0.35]);
    } else {
      ceilings.push([cx - widthZ / 2, cx + widthZ / 2, cz - lenX / 2, cz + lenX / 2, base - 0.1, base + 0.35]);
    }
  };

  const instIn = (regId: string, geo: T.BufferGeometry, mat: T.Material, list: number[][], sh: boolean) => {
    if (!list.length) return;
    const o = new T.InstancedMesh(geo, mat, list.length);
    const d = new T.Object3D();
    list.forEach(([x, y, z, sx, sy, r], i) => {
      d.position.set(x, y, z);
      d.scale.set(sx, sy, sx);
      d.rotation.set(0, r, 0);
      d.updateMatrix();
      o.setMatrixAt(i, d.matrix);
    });
    o.castShadow = sh;
    o.frustumCulled = false;
    (regionGroups.get(regId) || S).add(o);
  };

  const nearPath = (x: number, z: number) =>
    PATHS.some(([x1, z1, x2, z2]) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2)) : 0;
      return (x - (x1 + t * dx)) ** 2 + (z - (z1 + t * dz)) ** 2 < 28;
    });

  // ═══════════════════════════════════════════════════════════════════════
  // 1. AOKIBA HAMLET (قرية أوكيبا: X -45..55, Z 100..175)
  // ═══════════════════════════════════════════════════════════════════════
  torii('aokiba_hamlet', 0, 152, 0, 1.05);
  torii('aokiba_hamlet', 0, 102, 0, 0.92);
  house('aokiba_hamlet', -16, 134, 0, true, false); // enterable farmhouse
  house('aokiba_hamlet', -18, 118, 1.57, false, false);
  house('aokiba_hamlet', 18, 136, -1.57, false, false);
  house('aokiba_hamlet', 18, 122, 0, true, false); // enterable mill-house
  // Watchtower in NE Aokiba + ladder
  blockIn('aokiba_hamlet', 24, 28, 106, 110, 0, 5.8, 0x3c2c1c);
  addClimbIn('aokiba_hamlet', 'aokiba_tower_ladder', 'ladder', 23.7, 24.3, 107, 109, 0, 5.8, -1, 0);
  // Two wooden bridges over Aokiba stream (x: -24, z: 126) & north stream crossing
  bridge('aokiba_hamlet', -4, 126, 9, 3.8, 0, 0x624022, 0x3e2a18);
  bridge('aokiba_hamlet', -10, 108, 10, 3.6, Math.PI / 2, 0x624022, 0x3e2a18);
  // Stone-flagged eastern arena courtyard border (left empty for future boss phase)
  for (const [lx, lz] of [[38, 148], [46, 148], [38, 162], [46, 162]]) {
    lantern('aokiba_hamlet', lx, lz, true);
  }
  lantern('aokiba_hamlet', -3.2, 148, true);
  lantern('aokiba_hamlet', 3.2, 136, true);
  lantern('aokiba_hamlet', -8, 112, true);
  // Rice terrace wooden dividers (north of Takeshi's Main Boss Sakura Court)
  for (let i = 0; i < 3; i++) {
    const g = grpIn('aokiba_hamlet', 20 + i * 10, 138);
    box(g, 0.3, 0.45, 22, 0x4b3c24, 0, 0.22, 0);
  }
  // White/pink Sakura greeting trees
  for (const [sx, sz] of [[-8, 150], [9, 148], [-12, 114], [11, 112]]) {
    const g = grpIn('aokiba_hamlet', sx, sz);
    cyl(g, 0.22, 0.42, 3.2, 0x2b1f17, 0, 1.6, 0);
    for (let k = 0; k < 5; k++) {
      add(g, new T.IcosahedronGeometry(1.1 + rnd() * 0.45), M(0xc87488, 0x220d14), rnd() * 2.8 - 1.4, 3.4 + rnd() * 1.1, rnd() * 2.8 - 1.4, false);
    }
    circles.push([sx, sz, 0.5]);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 2. MIZUNARI WILDS (براري ميزوناري: X -45..65, Z 15..100)
  // ═══════════════════════════════════════════════════════════════════════
  // Wooden bridges crossing Mizunari river (x: 10, z: 50)
  bridge('mizunari_wilds', 10, 58, 16, 4.0, 0, 0x56391e, 0x3b2714);
  bridge('mizunari_wilds', 10, 42, 16, 4.0, 0, 0x56391e, 0x3b2714);
  // Hollow log bridge & parkour boulders
  blockIn('mizunari_wilds', -28, -22, 58, 66, 0, 2.2, 0x3a2a1c);
  blockIn('mizunari_wilds', -26, -20, 40, 46, 0, 3.0, 0x3f4346);
  // Hidden Western Cypress Cavern at (-44, 0, 22)
  blockIn('mizunari_wilds', -52, -38, 15, 19, 0, 4.6, 0x2d3236);
  blockIn('mizunari_wilds', -52, -38, 25, 29, 0, 4.6, 0x2d3236);
  blockIn('mizunari_wilds', -52, -49, 19, 25, 0, 4.6, 0x2d3236);
  box(regionGroups.get('mizunari_wilds')!, 14, 1.4, 14, 0x262b30, -45, 5.1, 22);
  ceilings.push([-52, -38, 15, 29, 4.4, 5.8]);
  lantern('mizunari_wilds', -41, 22, true, 0, 0x70e0ff);
  lantern('mizunari_wilds', 4, 58, true);
  lantern('mizunari_wilds', 28, 72, true);

  // ═══════════════════════════════════════════════════════════════════════
  // 3. TETSUMORI CITADEL (حصن تيتسوموري: X 65..175, Z 15..105)
  // ═══════════════════════════════════════════════════════════════════════
  // Outer west curtain wall with main gatehouse at (74..82, 58)
  blockIn('tetsumori_citadel', 72, 76, 15, 52, 0, 5.6, 0x32363b);
  blockIn('tetsumori_citadel', 72, 76, 64, 102, 0, 5.6, 0x32363b);
  const tetGate = grpIn('tetsumori_citadel', 74, 58);
  roof(tetGate, 10, 14, 2.8, 5.8, 0x15181e);
  ceilings.push([71, 77, 52, 64, 5.2, 6.2]);
  addClimbIn('tetsumori_citadel', 'tetsumori_w_ladder', 'ladder', 71.3, 71.9, 46, 48, 0, 5.6, -1, 0);
  // Inner citadel wall at x=112 with one-way gate at z=38
  blockIn('tetsumori_citadel', 110.5, 113.5, 42, 92, 0, 4.6, 0x363b42);
  blockIn('tetsumori_citadel', 110.5, 113.5, 24, 34, 0, 4.6, 0x363b42);
  const door = blockIn('tetsumori_citadel', 111.2, 112.8, 34, 42, 0, 4.6, 0x6a2c1c);
  const openDoor = () => {
    door.m.visible = false;
    const i = plats.indexOf(door.p);
    if (i >= 0) plats.splice(i, 1);
  };
  // North-East Watchtower (106, 28) & East Keep Tower (156, 36)
  blockIn('tetsumori_citadel', 103, 109, 25, 31, 0, 7.4, 0x30343a);
  addClimbIn('tetsumori_citadel', 'tetsumori_watch_ladder', 'ladder', 102.4, 103, 27, 29, 0, 7.4, -1, 0);
  blockIn('tetsumori_citadel', 152, 162, 32, 42, 3.2, 8.2, 0x2c3036);
  // Barracks & Storehouses (walkable interiors + climbable roofs)
  house('tetsumori_citadel', 92, 84, 0, true, false);
  house('tetsumori_citadel', 138, 68, 1.57, false, false);
  house('tetsumori_citadel', 142, 88, 0, true, false);
  // Locked mountain pass gate north to Kasumi Shrine at (112, 3.2, 15)
  blockIn('tetsumori_citadel', 96, 108, 14.2, 15.8, 3.2, 7.2, 0x363b42);
  blockIn('tetsumori_citadel', 116, 134, 14.2, 15.8, 3.2, 7.2, 0x363b42);
  const gateTetsumoriKasumi = blockIn('tetsumori_citadel', 108, 116, 14.4, 15.6, 3.2, 7.2, 0x6c4a26, 0x281808);
  const openGateTetsumoriKasumi = () => {
    gateTetsumoriKasumi.m.visible = false;
    const i = plats.indexOf(gateTetsumoriKasumi.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('tetsumori_citadel', 78, 56, true);
  lantern('tetsumori_citadel', 118, 24, true);
  lantern('tetsumori_citadel', 136, 48, true);

  // ═══════════════════════════════════════════════════════════════════════
  // 4. KASUMI SHRINE (معبد كاسومي: X 35..175, Z -95..15)
  // ═══════════════════════════════════════════════════════════════════════
  torii('kasumi_shrine', 58, -10, -0.45, 1.0);
  torii('kasumi_shrine', 72, -20, -0.45, 0.95);
  torii('kasumi_shrine', 84, -30, 0, 0.95);
  // 4-Tier Sacred Pagoda at (104, 3.0, -38) — also mirrored in skylineGroup
  const pg = grpIn('kasumi_shrine', 104, -38, -1.57);
  box(pg, 13, 0.8, 13, 0x3d403f, 0, 0.4, 0);
  for (let i = 0; i < 4; i++) {
    const w = 8.4 - i * 1.4;
    const py = 0.8 + i * 3.3;
    box(pg, w, 2.3, w, 0x61221b, 0, py + 1.15, 0);
    box(pg, w * 0.3, 1.4, 0.1, 0xd09050, 0, py + 1.0, w / 2 + 0.02, 0x955a22);
    roof(pg, w + 3.2, w + 3.2, 1.3, py + 2.25, 0x161b22);
  }
  cyl(pg, 0.09, 0.16, 3.2, 0x9e8246, 0, 15.8, 0);
  plats.push([97.5, 110.5, -44.5, -31.5, 6.8]);
  plats.push([99.2, 108.8, -42.8, -33.2, 10.2]);
  addClimbIn('kasumi_shrine', 'kasumi_pagoda_ivy', 'ivy', 97.2, 97.8, -40, -36, 3.0, 6.8, -1, 0);
  // Waterfall curtains & Cave behind falls (138, -68)
  const fallsG = grpIn('kasumi_shrine', 130, -52);
  box(fallsG, 8, 8.5, 0.5, 0x72c8ee, 0, 4.2, 0, 0x1f6488);
  // Two Hanging Bridges across gorge (z=-66)
  bridge('kasumi_shrine', 74, -64, 18, 3.2, Math.PI / 2, 0x5c3a20, 0x805e3a);
  bridge('kasumi_shrine', 112, -64, 18, 3.2, Math.PI / 2, 0x5c3a20, 0x805e3a);
  // Bell Terrace Pavilion & Zen Garden rocks
  const bellG = grpIn('kasumi_shrine', 84, -84);
  for (const [bx, bz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) cyl(bellG, 0.25, 0.3, 4.6, 0x5b241a, bx, 2.3, bz);
  roof(bellG, 10, 10, 2.2, 4.6, 0x181c22);
  cyl(bellG, 0.7, 0.9, 1.5, 0x454a42, 0, 3.2, 0);
  lantern('kasumi_shrine', 50, -6, true);
  lantern('kasumi_shrine', 94, -54, true);

  // ═══════════════════════════════════════════════════════════════════════
  // 5. NAMIKAGE SHORE (ساحل ناميكاغي: X -205..-125, Z -45..155)
  // ═══════════════════════════════════════════════════════════════════════
  house('namikage_shore', -138, 128, -1.57, false, false);
  house('namikage_shore', -140, 102, 0, true, false);
  // Wooden Piers extending over sea + walkable Docked Merchant Ship + 2 Offshore Islets
  blockIn('namikage_shore', -164, -148, 114, 122, -0.5, 0.55, 0x5a3b20); // main harbor pier
  blockIn('namikage_shore', -166, -150, 74, 80, -0.5, 0.55, 0x5a3b20); // south pier
  // Walkable Merchant Ship moored next to main pier
  const shipG = grpIn('namikage_shore', -168, 122);
  shipG.position.y = 0.2;
  box(shipG, 7.5, 1.6, 15, 0x4d3018, 0, 0.8, 0);
  cyl(shipG, 0.16, 0.22, 6.2, 0x3b2412, 0, 4.4, 0);
  box(shipG, 4.8, 3.2, 0.15, 0xd8cbb2, 0, 4.8, 0.2);
  plats.push([-171.8, -164.2, 114.5, 129.5, 1.8]);
  // Two Offshore Rock Islets + Bridges & Tide-Shrine Main Boss Sea Arena (-182, 0.8, 72)
  blockIn('namikage_shore', -194, -180, 102, 114, -4.0, 0.8, 0x364044);
  blockIn('namikage_shore', -194, -178, 34, 48, -4.0, 0.8, 0x364044);
  blockIn('namikage_shore', -194, -170, 60, 84, -4.0, 0.8, 0x334048); // Main Boss Kaien offshore arena
  blockIn('namikage_shore', -171, -165, 74.5, 79.5, -0.5, 0.65, 0x5a3b20); // Solid plank bridge from South Pier
  bridge('namikage_shore', -172, 108, 16, 2.8, 0, 0x583a20, 0x3b2714);
  // Coastal Tide Cave Gateway to Kagaribi Sewer Tunnel at (-125, 0, -18)
  blockIn('namikage_shore', -126.5, -123.5, -45, -21, 0, 4.8, 0x2a3238);
  blockIn('namikage_shore', -126.5, -123.5, -15, 15, 0, 4.8, 0x2a3238);
  const scNamikageKagaribi = blockIn('namikage_shore', -126, -124, -21, -15, 0, 4.2, 0x2e4a58, 0x0b202a);
  const openScNamikageKagaribi = () => {
    scNamikageKagaribi.m.visible = false;
    const i = plats.indexOf(scNamikageKagaribi.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('namikage_shore', -146, 118, true, 0, 0x7ae2ff);
  lantern('namikage_shore', -130, -18, true);

  // ═══════════════════════════════════════════════════════════════════════
  // 6. TAKEHARA BASIN (وادي تاكيهارا: X -125..-45, Z 15..145)
  // ═══════════════════════════════════════════════════════════════════════
  bridge('takehara_basin', -84, 86, 24, 3.6, 0, 0x583d22, 0x3d2a16);
  bridge('takehara_basin', -84, 54, 24, 3.6, 0, 0x583d22, 0x3d2a16);
  // Abandoned Bamboo Shrine Ruins NW (-102, 34)
  torii('takehara_basin', -96, 44, 0, 0.85, 0x344a32);
  house('takehara_basin', -102, 34, 0.2, false, true);
  // Secret Root Passage between Aokiba Hamlet & Takehara Basin (-45, 0, 118)
  blockIn('takehara_basin', -46, -44, 100, 115, 0, 4.2, 0x293b24);
  blockIn('takehara_basin', -46, -44, 121, 145, 0, 4.2, 0x293b24);
  const scAokibaTakehara = blockIn('takehara_basin', -45.8, -44.2, 115, 121, 0, 4.2, 0x285a34, 0x0b2814);
  const openScAokibaTakehara = () => {
    scAokibaTakehara.m.visible = false;
    const i = plats.indexOf(scAokibaTakehara.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('takehara_basin', -84, 82, true);
  lantern('takehara_basin', -98, 42, true);

  // ═══════════════════════════════════════════════════════════════════════
  // 7. KAGARIBI DISTRICT (حي كاغاريبي المحترق: X -125..35, Z -95..15)
  // ═══════════════════════════════════════════════════════════════════════
  house('kagaribi_district', -76, -16, 0, false, true);
  house('kagaribi_district', -94, -36, 1.57, true, true);
  house('kagaribi_district', -64, -52, -1.57, false, true);
  house('kagaribi_district', -32, -32, 0, true, true);
  house('kagaribi_district', -86, -70, 0, false, true);
  // Elevated Wooden Catwalks connecting burnt roofs
  blockIn('kagaribi_district', -70, -34, -54, -50, 3.2, 3.55, 0x3b2a1c);
  blockIn('kagaribi_district', -36, -32, -52, -32, 3.2, 3.55, 0x3b2a1c);
  addClimbIn('kagaribi_district', 'kagaribi_catwalk_ladder', 'ladder', -36.4, -35.8, -44, -42, 0, 3.55, -1, 0);
  // Ash-Aqueduct Viaduct Roof & Tunnel connecting Kagaribi (28,8) <-> Tetsumori (70,8)
  const aqG = regionGroups.get('kagaribi_district')!;
  box(aqG, 44, 1.6, 11, 0x2e3238, 49, 4.4, 8);
  for (let ax = 30; ax <= 68; ax += 9) {
    box(aqG, 1.4, 6.2, 1.4, 0x25282e, ax, 0.8, 3.0);
    box(aqG, 1.4, 6.2, 1.4, 0x25282e, ax, 0.8, 13.0);
  }
  ceilings.push([28, 70, 3, 13, 3.6, 5.2]);
  const scTetsumoriKagaribi = blockIn('kagaribi_district', 35.2, 36.8, 4, 12, -2.2, 3.5, 0x4b2818, 0x160a04);
  const openScTetsumoriKagaribi = () => {
    scTetsumoriKagaribi.m.visible = false;
    const i = plats.indexOf(scTetsumoriKagaribi.p);
    if (i >= 0) plats.splice(i, 1);
  };
  // North Tomb Gate to Kokuen Depths at (-48, 0, -95)
  blockIn('kagaribi_district', -124, -52, -96, -94, 0, 5.2, 0x2d2a34);
  blockIn('kagaribi_district', -44, 34, -96, -94, 0, 5.2, 0x2d2a34);
  const scKagaribiKokuen = blockIn('kagaribi_district', -52, -44, -95.8, -94.2, 0, 4.8, 0x4b2622, 0x1a0908);
  const openScKagaribiKokuen = () => {
    scKagaribiKokuen.m.visible = false;
    const i = plats.indexOf(scKagaribiKokuen.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('kagaribi_district', -38, -22, true, 0, 0xff6b30);
  lantern('kagaribi_district', -72, -46, true, 0, 0xff6b30);
  lantern('kagaribi_district', -48, -90, true, 0, 0x70b8ff);

  // ═══════════════════════════════════════════════════════════════════════
  // 8. YUKITSUME PEAKS (قمم يوكيتسومي: X 45..175, Z -195..-95)
  // ═══════════════════════════════════════════════════════════════════════
  // Two Alpine Chasm Rope Bridges
  bridge('yukitsume_peaks', 96, -118, 24, 3.2, 0, 0x5c422c, 0x8594a2);
  bridge('yukitsume_peaks', 124, -158, 24, 3.2, Math.PI / 2, 0x5c422c, 0x8594a2);
  // Isolated Mountain Village at +7.0m
  house('yukitsume_peaks', 132, -142, 0, false, false);
  house('yukitsume_peaks', 148, -128, -1.57, true, false);
  // Secret Ice-Bridge Pass north to Tsukishiro Dominion (118, 7.0, -195)
  blockIn('yukitsume_peaks', 45, 113, -196, -194, 7.0, 12.0, 0x40505e);
  blockIn('yukitsume_peaks', 123, 175, -196, -194, 7.0, 12.0, 0x40505e);
  const iceBridge = box(regionGroups.get('yukitsume_peaks')!, 10, 0.55, 8, 0x8ad8ff, 118, 6.8, -195, 0x266c90);
  iceBridge.visible = false;
  const iceBlock = blockIn('yukitsume_peaks', 113, 123, -196.2, -193.8, 7.0, 11.5, 0x628098, 0x1e384a);
  const activateYukitsumePass = () => {
    iceBridge.visible = true;
    iceBlock.m.visible = false;
    const i = plats.indexOf(iceBlock.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('yukitsume_peaks', 118, -136, true, 0, 0x90e0ff);
  lantern('yukitsume_peaks', 112, -188, true, 0, 0x90e0ff);

  // ═══════════════════════════════════════════════════════════════════════
  // 9. KOKUEN DEPTHS (أعماق كوكوين: X -125..45, Z -195..-95)
  // ═══════════════════════════════════════════════════════════════════════
  // Subterranean high vaulted ceiling (leaves 7.5m..10.5m headroom so camera never clips!)
  const kokG = regionGroups.get('kokuen_depths')!;
  box(kokG, 168, 2.2, 92, 0x1a1822, -40, 5.8, -148);
  ceilings.push([-124, 44, -194, -102, 4.7, 6.9]);
  // Royal Hall Columns
  for (const [px, pz] of [[-54, -128], [-30, -128], [-54, -162], [-30, -162], [-86, -136], [-86, -164], [10, -136]]) {
    const py = groundY(px, pz);
    const pgCol = grpIn('kokuen_depths', px, pz);
    pgCol.position.y = py;
    box(pgCol, 2.2, 4.7 - py, 2.2, 0x2f2c3c, 0, (4.7 - py) / 2, 0);
    circles.push([px, pz, 1.3]);
  }
  // Dual Stone Seal Switches (East & West) + Heavy Royal Door to Tsukishiro (-42, -3.0, -195)
  const sealEastG = grpIn('kokuen_depths', 18, -138);
  const sealEastGem = add(sealEastG, new T.OctahedronGeometry(0.45), M(0x526478, 0x141d28), 0, 1.15, 0, false);
  box(sealEastG, 1.1, 0.9, 1.1, 0x353242, 0, 0.45, 0);
  const activateSealEast = () => {
    sealEastGem.material = M(0x5ae0ff, 0x1b8ac4);
  };

  const sealWestG = grpIn('kokuen_depths', -86, -148);
  const sealWestGem = add(sealWestG, new T.OctahedronGeometry(0.45), M(0x526478, 0x141d28), 0, 1.15, 0, false);
  box(sealWestG, 1.1, 0.9, 1.1, 0x353242, 0, 0.45, 0);
  const activateSealWest = () => {
    sealWestGem.material = M(0x5ae0ff, 0x1b8ac4);
  };

  blockIn('kokuen_depths', -125, -47, -196, -194, -6, 4.8, 0x292634);
  blockIn('kokuen_depths', -37, 45, -196, -194, -6, 4.8, 0x292634);
  const kokuenRoyalDoor = blockIn('kokuen_depths', -47, -37, -195.8, -194.2, -3.2, 4.5, 0x4b242c, 0x1e0810);
  const openKokuenRoyalDoor = () => {
    kokuenRoyalDoor.m.visible = false;
    const i = plats.indexOf(kokuenRoyalDoor.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('kokuen_depths', -38, -122, true, 0, 0x5ae0ff);
  lantern('kokuen_depths', 16, -138, true, 0, 0x5ae0ff);
  lantern('kokuen_depths', -86, -148, true, 0, 0x5ae0ff);

  // ═══════════════════════════════════════════════════════════════════════
  // 10. TSUKISHIRO DOMINION (إمارة تسوكيشيرو: X -135..155, Z -295..-195)
  // ═══════════════════════════════════════════════════════════════════════
  // Grand Imperial Gatehouse (z=-214) & Noble West / Admin East Wards
  for (const gx of [-25, 25]) {
    blockIn('tsukishiro_dominion', gx - 16, gx + 16, -215.5, -212.5, 0, 5.2, 0x35373d);
  }
  const impGate = grpIn('tsukishiro_dominion', 0, -214);
  roof(impGate, 18, 6.5, 2.8, 6.8, 0x141820);
  ceilings.push([-9, 9, -217, -211, 6.0, 7.0]);
  house('tsukishiro_dominion', -64, -234, 1.57, true, false);
  house('tsukishiro_dominion', -84, -236, 0, false, false);
  house('tsukishiro_dominion', 64, -232, -1.57, true, false);
  house('tsukishiro_dominion', 88, -236, 0, false, false);
  // Crimson Imperial Garden Bridges over lakes
  bridge('tsukishiro_dominion', -72, -260, 26, 3.6, 0, 0x7c2018, 0xa8382c);
  bridge('tsukishiro_dominion', 74, -260, 24, 3.6, 0, 0x7c2018, 0xa8382c);
  // White Ancient Sakura Sanctuary in Imperial Gardens (-102, 1.6, -266)
  const wSak = grpIn('tsukishiro_dominion', -102, -266);
  cyl(wSak, 0.35, 0.55, 4.2, 0x3a2c24, 0, 2.1, 0);
  for (let i = 0; i < 6; i++) {
    add(wSak, new T.IcosahedronGeometry(1.5 + rnd() * 0.5), M(0xf2e8ee, 0x483842), rnd() * 3.4 - 1.7, 4.4 + rnd() * 1.3, rnd() * 3.4 - 1.7, false);
  }
  // Inner Palace Walls & Sacred Dragon Seal Barrier (z=-250.5) & Monumental Multi-Tier Tenshu Keep at (0, 3.6, -284)
  for (const wx of [-30, 30]) {
    blockIn('tsukishiro_dominion', wx - 10, wx + 10, -252, -249, 3.6, 8.2, 0x2f3238);
  }
  const tsukishiroSealGate = blockIn('tsukishiro_dominion', -20, 20, -251.2, -249.6, 3.6, 8.4, 0x621c22, 0xb82430);
  tsukishiroSealGate.m.material = new T.MeshStandardMaterial({
    color: 0x7e1e26,
    emissive: 0xd82834,
    emissiveIntensity: 0.72,
    transparent: true,
    opacity: 0.78,
    roughness: 0.3,
  });
  const openTsukishiroSealGate = () => {
    tsukishiroSealGate.m.visible = false;
    const i = plats.indexOf(tsukishiroSealGate.p);
    if (i >= 0) plats.splice(i, 1);
  };
  const keepG = new T.Group();
  keepG.position.set(0, 3.6, -284);
  skylineGroup.add(keepG); // always visible on northern horizon
  cyl(keepG, 12, 16, 6.5, 0x2e3136, 0, 3.25, 0, 4).rotation.y = Math.PI / 4;
  for (let i = 0; i < 4; i++) {
    const w = 16 - i * 3.2;
    const py = 6.5 + i * 4.4;
    box(keepG, w, 3.0, w * 0.78, 0x9b9990, 0, py + 1.5, 0);
    for (let j = -1; j < 2; j++) box(keepG, 0.9, 1.0, 0.1, 0xc98a45, (j * w) / 4, py + 1.6, w * 0.39 + 0.02, 0x7a4a1c);
    roof(keepG, w + 4, w * 0.78 + 4, 2.0, py + 2.9, 0x151920);
  }
  plats.push([-11, 11, -295, -273, 10.1]);
  lantern('tsukishiro_dominion', -18, -222, true);
  lantern('tsukishiro_dominion', 18, -250, true);
  lantern('tsukishiro_dominion', -70, -244, true);

  // Also add distant Pagoda upper crown silhouette to skylineGroup
  const skyPagoda = new T.Group();
  skyPagoda.position.set(104, 10.0, -38);
  roof(skyPagoda, 7.6, 7.6, 1.5, 0, 0x161b22);
  skylineGroup.add(skyPagoda);

  // ═══════════════════════════════════════════════════════════════════════
  // 20 MINI-BOSS ARENAS (open duel circles + distinct perimeter markers)
  // ═══════════════════════════════════════════════════════════════════════
  for (const mb of MINI_BOSSES) {
    const ag = grpIn(mb.regionId, mb.x, mb.z);
    ag.position.y = mb.homeY;
    const hw = Math.min(11, Math.max(7.5, (mb.arena[1] - mb.arena[0]) * 0.44));
    const hd = Math.min(11, Math.max(7.5, (mb.arena[3] - mb.arena[2]) * 0.44));
    const ringMat = new T.MeshBasicMaterial({
      color: mb.arenaAccent,
      transparent: true,
      opacity: 0.28,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const ring = new T.Mesh(new T.RingGeometry(Math.min(hw, hd) * 0.72, Math.min(hw, hd) * 0.76, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    ag.add(ring);
    const corners: [number, number][] = [
      [-hw, -hd],
      [hw, -hd],
      [-hw, hd],
      [hw, hd],
    ];
    corners.forEach(([cx, cz], idx) => {
      const col = idx % 2 === 0 ? mb.arenaCol : 0x35373d;
      cyl(ag, 0.26, 0.36, 2.2, col, cx, 1.1, cz, 6);
      box(ag, 0.76, 0.24, 0.76, mb.arenaCol, cx, 2.25, cz);
      if (idx === 0 || idx === 3) {
        box(ag, 0.32, 0.34, 0.32, mb.arenaAccent, cx, 2.55, cz, mb.arenaAccent);
      }
      plats.push([mb.x + cx - 0.38, mb.x + cx + 0.38, mb.z + cz - 0.38, mb.z + cz + 0.38, mb.homeY + 2.37]);
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 10 MAIN BOSS CEREMONIAL ARENAS (open sanctuaries + grapple pillars)
  // ═══════════════════════════════════════════════════════════════════════
  for (const mb of MAIN_BOSSES) {
    const ag = grpIn(mb.regionId, mb.x, mb.z);
    ag.position.y = mb.homeY;
    const hw = Math.max(9.5, (mb.arena[1] - mb.arena[0]) * 0.45);
    const hd = Math.max(9.5, (mb.arena[3] - mb.arena[2]) * 0.45);
    const rad = Math.min(hw, hd);
    const outerRingMat = new T.MeshBasicMaterial({
      color: mb.arenaAccent,
      transparent: true,
      opacity: 0.38,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const outerRing = new T.Mesh(new T.RingGeometry(rad * 0.86, rad * 0.92, 40), outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.09;
    ag.add(outerRing);
    const innerRing = new T.Mesh(
      new T.RingGeometry(rad * 0.48, rad * 0.51, 32),
      new T.MeshBasicMaterial({ color: mb.arenaAccent, transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.08;
    ag.add(innerRing);
    // 4 Diagonal ceremonial stone lanterns (cardinal N/S/E/W entrances stay clear)
    for (const [cx, cz] of [
      [-hw * 0.85, -hd * 0.85],
      [hw * 0.85, -hd * 0.85],
      [-hw * 0.85, hd * 0.85],
      [hw * 0.85, hd * 0.85],
    ]) {
      cyl(ag, 0.34, 0.46, 2.8, mb.arenaCol, cx, 1.4, cz, 8);
      box(ag, 0.95, 0.3, 0.95, 0x262930, cx, 2.9, cz);
      box(ag, 0.42, 0.46, 0.42, mb.arenaAccent, cx, 3.3, cz, mb.arenaAccent);
      plats.push([mb.x + cx - 0.47, mb.x + cx + 0.47, mb.z + cz - 0.47, mb.z + cz + 0.47, mb.homeY + 3.05]);
    }
    // Physical timber/stone anchor posts beneath arena Grapple Spots
    for (const gp of mb.grappleSpots) {
      const gx = gp.x - mb.x;
      const gz = gp.z - mb.z;
      const postH = Math.max(2.4, gp.y - mb.homeY);
      const capTopY = mb.homeY + postH - 0.01;
      cyl(ag, 0.2, 0.28, postH, 0x3b2a1e, gx, postH / 2, gz, 6);
      box(ag, 0.72, 0.18, 0.72, mb.arenaCol, gx, postH - 0.1, gz, mb.arenaAccent);
      plats.push([gp.x - 0.42, gp.x + 0.42, gp.z - 0.42, gp.z + 0.42, capTopY]);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // INSTANCED NATURE PROPS PER REGION (low draw calls + frustum streaming)
  // ═══════════════════════════════════════════════════════════════════════
  const trunkGeo = new T.CylinderGeometry(0.22, 0.38, 4, 6);
  const pineGeo1 = new T.ConeGeometry(2.3, 4.2, 7);
  const pineGeo2 = new T.ConeGeometry(2.3, 3.6, 7);
  const bamGeo = new T.CylinderGeometry(0.1, 0.14, 8.5, 5);
  const rockGeo = new T.DodecahedronGeometry(1);
  const grassGeo = new T.ConeGeometry(0.16, 0.55, 3);

  const perRegTrees: Record<string, { tr: number[][]; l1: number[][]; l2: number[][]; rock: number[][]; grass: number[][]; bam: number[][] }> = {};
  for (const r of KAGETSURO_REGIONS) perRegTrees[r.id] = { tr: [], l1: [], l2: [], rock: [], grass: [], bam: [] };

  const inWater = (x: number, z: number) =>
    WATER_ZONES.some((w) => ((x - w.x) / (w.rx + 2)) ** 2 + ((z - w.z) / (w.rz + 2)) ** 2 < 1.15);

  const inBossArena = (x: number, z: number) =>
    MINI_BOSSES.some(
      (mb) => x >= mb.arena[0] - 2 && x <= mb.arena[1] + 2 && z >= mb.arena[2] - 2 && z <= mb.arena[3] + 2
    ) ||
    POST_BOSS_MINI_BOSSES.some(
      (mb) => x >= mb.arena[0] - 2 && x <= mb.arena[1] + 2 && z >= mb.arena[2] - 2 && z <= mb.arena[3] + 2
    ) ||
    MAIN_BOSSES.some(
      (mb) => x >= mb.arena[0] - 3 && x <= mb.arena[1] + 3 && z >= mb.arena[2] - 3 && z <= mb.arena[3] + 3
    );

  for (let i = 0; i < 2400; i++) {
    const r = KAGETSURO_REGIONS[i % KAGETSURO_REGIONS.length];
    const x = r.x0 + 4 + rnd() * (r.x1 - r.x0 - 8);
    const z = r.z0 + 4 + rnd() * (r.z1 - r.z0 - 8);
    if (nearPath(x, z) || inWater(x, z) || inBossArena(x, z)) continue;
    const gy = groundY(x, z);
    if (gy < -0.5 && r.id !== 'kokuen_depths') continue;

    if (r.id === 'takehara_basin') {
      if (perRegTrees[r.id].bam.length < 180) {
        const h = 0.8 + rnd() * 0.65;
        perRegTrees[r.id].bam.push([x, gy + 4.2 * h, z, 1, h, rnd() * 6]);
        if (i % 5 === 0) circles.push([x, z, 0.25]);
      }
      continue;
    }
    if (r.id === 'kokuen_depths' || r.id === 'tetsumori_citadel' || r.id === 'kagaribi_district') {
      if (perRegTrees[r.id].rock.length < 28) {
        const s = 0.4 + rnd() * 0.7;
        perRegTrees[r.id].rock.push([x, gy + s * 0.35, z, s, s * 0.75, rnd() * 6]);
        circles.push([x, z, s * 0.75]);
      }
      continue;
    }
    // Trees in forests, hills, shrine, shores, gardens
    if (perRegTrees[r.id].tr.length < 75 && !(r.id === 'tsukishiro_dominion' && Math.abs(x) < 42)) {
      const s = 0.75 + rnd() * 0.75;
      perRegTrees[r.id].tr.push([x, gy + 2 * s, z, s, s, 0]);
      perRegTrees[r.id].l1.push([x, gy + 5 * s, z, s, s, rnd() * 6]);
      perRegTrees[r.id].l2.push([x, gy + 7.1 * s, z, s * 0.68, s * 0.8, rnd() * 6]);
      circles.push([x, z, 0.42 * s]);
    } else if (perRegTrees[r.id].grass.length < 280) {
      perRegTrees[r.id].grass.push([x, gy + 0.22, z, 0.7 + rnd() * 0.6, 0.6 + rnd() * 0.8, rnd() * 6]);
    }
  }

  const trunkMat = M(0x2b1f17);
  const rockMat = M(0x3a3f42);
  const leafMatMap: Record<string, [T.Material, T.Material]> = {
    yukitsume_peaks: [M(0x4b626e), ML(0xdbe6f0)], // Frosted alpine snow pines
    namikage_shore: [M(0x1f3a2e), ML(0x2b4a3a)],
    kagaribi_district: [M(0x221d1a), ML(0x2e2622)],
    default: [M(0x17291f), ML(0x1d3226)],
  };

  for (const r of KAGETSURO_REGIONS) {
    const bSet = perRegTrees[r.id];
    const [m1, m2] = leafMatMap[r.id] || leafMatMap.default;
    instIn(r.id, trunkGeo, trunkMat, bSet.tr, true);
    instIn(r.id, pineGeo1, m1, bSet.l1, true);
    instIn(r.id, pineGeo2, m2, bSet.l2, false);
    instIn(r.id, bamGeo, ML(0x3f5a32), bSet.bam, false);
    instIn(r.id, rockGeo, rockMat, bSet.rock, true);
    instIn(r.id, grassGeo, ML(r.id === 'yukitsume_peaks' ? 0x8ea2b4 : 0x3c4a2a), bSet.grass, false);
  }

  // Tall Stealth Bushes (all world stealth patches)
  const bushList: number[][] = [];
  for (const [bx, bz, rad] of BUSH) {
    const by = groundY(bx, bz);
    for (let i = 0; i < rad * rad * 18; i++) {
      const a = rnd() * 6.28;
      const d = Math.sqrt(rnd()) * rad;
      bushList.push([bx + Math.cos(a) * d, by + 0.55, bz + Math.sin(a) * d, 0.8 + rnd() * 0.5, 0.8 + rnd() * 0.5, rnd() * 6]);
    }
  }
  const bushInst = new T.InstancedMesh(new T.ConeGeometry(0.14, 1.3, 3), ML(0x6d7438), bushList.length);
  const bd = new T.Object3D();
  bushList.forEach(([x, y, z, sx, sy, rot], i) => {
    bd.position.set(x, y, z);
    bd.scale.set(sx, sy, sx);
    bd.rotation.set(0, rot, 0);
    bd.updateMatrix();
    bushInst.setMatrixAt(i, bd.matrix);
  });
  bushInst.frustumCulled = false;
  S.add(bushInst);

  // Region streaming: keep neighboring regions visible, cull far ones to maximize FPS on mobile
  const updateRegionStreaming = (px: number, pz: number) => {
    const margin = 155;
    for (const r of KAGETSURO_REGIONS) {
      const g = regionGroups.get(r.id);
      if (!g) continue;
      const cx = Math.max(r.x0, Math.min(px, r.x1));
      const cz = Math.max(r.z0, Math.min(pz, r.z1));
      const visible = (px - cx) ** 2 + (pz - cz) ** 2 <= margin * margin;
      if (g.visible !== visible) g.visible = visible;
    }
  };

  return {
    regionGroups,
    skylineGroup,
    updateRegionStreaming,
    openScAokibaTakehara,
    openDoor,
    openGateTetsumoriKasumi,
    openScTetsumoriKagaribi,
    openScNamikageKagaribi,
    openScKagaribiKokuen,
    openKokuenRoyalDoor,
    openTsukishiroSealGate,
    activateYukitsumePass,
    activateSealEast,
    activateSealWest,
  };
}
