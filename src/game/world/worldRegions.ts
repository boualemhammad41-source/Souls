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

export const DOJO_ARENA = { x: 1500, z: 0, r: 15.2 };

export const KAGETSURO_REGIONS: RegionDef[] = [
  {
    id: 'aokiba_hamlet',
    n: 'قرية أوكيبا',
    x0: -135,
    x1: 165,
    z0: 300,
    z1: 525,
    c: '#3c4a2e',
    d: 'مدخل مملكة كاغيتسورو الهادئ؛ حقول أرز مدرجة وجدول مائي وبيوت خشبية ذات أسطح قابلة للاستكشاف.',
  },
  {
    id: 'mizunari_wilds',
    n: 'براري ميزوناري',
    x0: -135,
    x1: 195,
    z0: 45,
    z1: 300,
    c: '#253f2d',
    d: 'غابة سرو قديمة كثيفة تتخللها الجسور والوديان الصخرية وكهف خفي في غربها.',
  },
  {
    id: 'tetsumori_citadel',
    n: 'حصن تيتسوموري',
    x0: 195,
    x1: 525,
    z0: 45,
    z1: 315,
    c: '#3f444b',
    d: 'قلعة عسكرية حصينة بأسوار حجرية وثكنات ومخازن وبوابة داخلية تفتح اختصارًا من الداخل.',
  },
  {
    id: 'kasumi_shrine',
    n: 'معبد كاسومي',
    x0: 105,
    x1: 525,
    z0: -285,
    z1: 45,
    c: '#4a3542',
    d: 'معبد جبلي مدرّج ببوابات التوريي وشلالات متدفقة وجسور معلقة وباغودا من أربع طبقات.',
  },
  {
    id: 'namikage_shore',
    n: 'ساحل ناميكاغي',
    x0: -615,
    x1: -375,
    z0: -135,
    z1: 465,
    c: '#214552',
    d: 'قرية صيد ساحلية بأرصفة خشبية وسفن راسية وجزر صخرية وكهف مد بحري وشعاب غارقة.',
  },
  {
    id: 'takehara_basin',
    n: 'وادي تاكيهارا',
    x0: -375,
    x1: -135,
    z0: 45,
    z1: 435,
    c: '#304e2a',
    d: 'وادي خيزران شاهق يخترقه نهر عميق وتنتشر في شماله أطلال مزار مهجور.',
  },
  {
    id: 'kagaribi_district',
    n: 'حي كاغاريبي المحترق',
    x0: -375,
    x1: 105,
    z0: -285,
    z1: 45,
    c: '#432e27',
    d: 'أحياء سكنية وأسواق متفحمة تعلوها ممرات الأسطح وتحتها شبكة مجارٍ تصل الساحل بالحصن.',
  },
  {
    id: 'yukitsume_peaks',
    n: 'قمم يوكيتسومي',
    x0: 135,
    x1: 525,
    z0: -585,
    z1: -285,
    c: '#495a69',
    d: 'مرتفعات ثلجية قاسية وجسور فوق الهوى وقرية جبلية معزولة تخفي نزولًا جليديًا وممرًا سريًا.',
  },
  {
    id: 'kokuen_depths',
    n: 'أعماق كوكوين',
    x0: -375,
    x1: 135,
    z0: -585,
    z1: -285,
    c: '#272434',
    d: 'مقابر ملكية من مستويين تحت الأرض تتصل بآليات حجرية تفتح الباب الثقيل نحو العاصمة.',
  },
  {
    id: 'tsukishiro_dominion',
    n: 'إمارة تسوكيشيرو الإمبراطورية',
    x0: -405,
    x1: 465,
    z0: -885,
    z1: -585,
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
  [0, 504, 0, 300],
  [0, 300, 0, 45],
  [0, 216, 222, 216], // Mizunari -> Tetsumori West Gate
  [222, 216, 336, 216],
  [336, 216, 336, 66],
  [0, 96, -144, 96], // Mizunari -> Takehara
  [-144, 96, -144, -285], // Takehara -> Kagaribi -> Kokuen North Stair
  [-144, 264, -426, 264], // Takehara -> Namikage Shore Pier
  [-426, 354, -426, -54], // Namikage road
  [-375, -54, -144, -54], // Coastal Cave -> Kagaribi plaza
  [0, 45, 144, 45], // Mizunari -> Kasumi Foot
  [144, 45, 252, -24],
  [252, -24, 252, -285], // Kasumi Pagoda -> Upper Shrine -> Yukitsume South
  [252, -285, 348, -408], // Yukitsume Peaks village ridge
  [-126, -585, -126, -666], // Kokuen Royal Door -> Tsukishiro Avenue
  [-126, -666, 0, -666],
  [0, -666, 0, -804], // Imperial Grand Avenue to Inner Palace Keep
  [-276, -666, 276, -666], // East-West Imperial Boulevard
];

export const BUSH: [number, number, number][] = [
  [-48, 420, 3.2],
  [42, 366, 3.2],
  [-24, 234, 3.4],
  [54, 132, 3.3],
  [-72, 144, 3.2],
  [258, 180, 3.2],
  [396, 138, 3.1],
  [204, -66, 3.3],
  [336, -156, 3.2],
  [-234, 276, 3.4],
  [-276, 144, 3.3],
  [-444, 258, 3.1],
  [-174, -96, 3.2],
  [-72, -198, 3.1],
  [276, -372, 3.2],
  [-144, -708, 3.3],
  [114, -708, 3.3],
];

export const WATER_ZONES: WaterZone[] = [
  { id: 'aokiba_stream', name: 'جدول أوكيبا', x: -72, z: 378, rx: 28, rz: 15, y: 0, depth: 2.2 },
  { id: 'mizunari_river', name: 'وادي نهر ميزوناري', x: 30, z: 150, rx: 26, rz: 24, y: 0, depth: 3.6 },
  { id: 'takehara_river', name: 'نهر تاكيهارا العميق', x: -252, z: 210, rx: 24, rz: 38, y: 0, depth: 3.8 },
  { id: 'kasumi_pond', name: 'حوض شلالات كاسومي', x: 390, z: -102, rx: 32, rz: 24, y: 3.0, depth: 4.2 },
  { id: 'namikage_sea', name: 'بحر ناميكاغي والشعاب المغمورة', x: -546, z: 186, rx: 66, rz: 222, y: 0, depth: 3.9 },
  { id: 'tsukishiro_lake_w', name: 'بحيرة الحدائق الإمبراطورية', x: -216, z: -780, rx: 46, rz: 36, y: 1.6, depth: 2.4 },
  { id: 'tsukishiro_lake_e', name: 'بركة الديوان الشرقية', x: 222, z: -780, rx: 42, rz: 32, y: 1.6, depth: 2.4 },
];

export const UW_HAZARDS: UnderwaterHazard[] = [
  { id: 'hz_mizunari_1', kind: 'spikes', x: 34, y: -3.2, z: 154, r: 1.5, phase: 0.2 },
  { id: 'hz_takehara_1', kind: 'geyser', x: -248, y: -3.3, z: 222, r: 1.6, phase: 0.7 },
  { id: 'hz_takehara_2', kind: 'spikes', x: -256, y: -3.2, z: 192, r: 1.4, phase: 1.6 },
  { id: 'hz_kasumi_1', kind: 'geyser', x: 384, y: -0.9, z: -96, r: 1.7, phase: 1.1 },
  { id: 'hz_namikage_1', kind: 'geyser', x: -534, y: -3.5, z: 288, r: 1.8, phase: 0.4 },
  { id: 'hz_namikage_2', kind: 'spikes', x: -555, y: -3.5, z: 276, r: 1.6, phase: 2.2 },
  { id: 'hz_namikage_3', kind: 'geyser', x: -525, y: -3.5, z: 168, r: 1.7, phase: 1.5 },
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

  // 1. Tetsumori Citadel upper parade plateau (x: 336..525, z: 45..315 -> +3.2m, leaving lower inner wall around z:96..285, x<354)
  if (x >= 306 && x <= 528 && z >= 42 && z <= 318) {
    // North upper terrace overlooking Kasumi gate (z <= 96, x >= 312)
    if (z <= 96) {
      const tx = sCurve((x - 306) / 18);
      const tz = sCurve((108 - z) / 24);
      y = Math.max(y, 3.2 * Math.min(tx, tz));
    }
    // Main eastern parade ground (x >= 360, ramps smoothly x: 342..372)
    if (x >= 342) {
      const tx = sCurve((x - 342) / 30);
      y = Math.max(y, 3.2 * tx);
    }
  }

  // 2. Kasumi Shrine tiered terraces (x: 105..525, z: -285..45)
  if (x >= 105 && x <= 528 && z >= -288 && z <= 45) {
    // Middle Sanctuary Terrace (+3.0m) starting z <= -66 -> full 3.0m by z <= -96
    if (z <= -66) {
      const tz = sCurve((-66 - z) / 30);
      const tx = sCurve((x - 105) / 30);
      y = Math.max(y, 3.0 * Math.min(tx, tz));
    }
    // Upper Bell Terrace (+5.5m) starting z <= -186 -> full 5.5m by z <= -216
    if (z <= -186) {
      const tz = sCurve((-186 - z) / 30);
      const tx = sCurve((x - 114) / 30);
      y = Math.max(y, 3.0 + 2.5 * Math.min(tx, tz));
    }
  }

  // 3. Yukitsume Peaks (+7.0m mountain plateau across x: 135..525, z: -585..-285)
  if (x >= 135 && x <= 528 && z >= -588 && z <= -258) {
    // Smooth climb from Kasumi upper terrace (+5.5m) at z=-258 to +7.0m at z=-294
    const southBlend = z > -294 ? sCurve((-258 - z) / 36) : 1;
    // West Glacial Fissure Cave descent into Kokuen Depths (-3.0m) across x: 105..198, z: -444..-384
    if (x < 204 && z >= -450 && z <= -378) {
      const fissure = sCurve((x - 108) / 90);
      const side = Math.min(sCurve((z + 450) / 15), sCurve((-378 - z) / 15));
      const targetPeak = 5.5 + 1.5 * southBlend;
      const glacialVal = -3.0 + (targetPeak + 3.0) * fissure;
      y = targetPeak * (1 - side) + glacialVal * side;
    } else if (x >= 168) {
      const tx = sCurve((x - 168) / 24);
      y = Math.max(y, (5.5 + 1.5 * southBlend) * tx);
    } else {
      y = Math.max(y, 5.5 + 1.5 * southBlend);
    }
  }

  // 4. Kokuen Depths (subterranean tomb halls y=-3.0m & deep western crypt y=-6.0m)
  if (x >= -378 && x <= 138 && z >= -624 && z <= -270) {
    // Descent ramp from Kagaribi north gate (-144, -285) across z: -270..-318
    const entryRamp = z > -318 ? sCurve((-270 - z) / 48) : z < -582 ? sCurve((-624 - z) / -42) : 1;
    // Note: for z < -582 (exiting north to Tsukishiro avenue z=-585..-624): rises -3.0 -> 0.0
    const northExitRamp = z < -582 ? sCurve((z + 624) / 42) : 1;
    const westCryptBlend = x < -186 ? sCurve((-186 - x) / 42) : 0;
    const floorDepth = -3.0 * Math.min(entryRamp, northExitRamp) - 3.0 * westCryptBlend * Math.min(entryRamp, northExitRamp);
    // Keep Yukitsume Glacial Fissure east overlap (x >= 108, z in -450..-378) continuous
    if (!(x >= 108 && z >= -450 && z <= -378)) {
      y = Math.min(y, floorDepth);
    }
  }

  // 5. Tsukishiro Imperial Dominion (x: -405..465, z: -885..-585)
  if (x >= -408 && x <= 468 && z >= -888 && z <= -585) {
    // Elevated West & East Wards (+1.6m) outside central avenue (-132..132)
    if (x < -126) {
      const tx = sCurve((-126 - x) / 24);
      y = Math.max(y, 1.6 * tx);
    } else if (x > 126) {
      const tx = sCurve((x - 126) / 24);
      y = Math.max(y, 1.6 * tx);
      // East ice-bridge landing terrace (x: 324..390, z: -642..-585) ramps down smoothly +7.0 -> +1.6
      if (x >= 324 && x <= 390 && z >= -642) {
        const tz = sCurve((z + 642) / 54);
        y = Math.max(y, 1.6 + 5.4 * tz);
      }
    }
    // Inner Imperial Palace Courtyard & Keep Base (+3.6m, x: -114..114, z: -885..-732)
    if (x >= -114 && x <= 114 && z <= -732) {
      const tz = sCurve((-732 - z) / 18);
      const tx = Math.min(sCurve((x + 114) / 15), sCurve((114 - x) / 15));
      y = Math.max(y, 3.6 * Math.min(tz, tx));
    }
  }

  // 6. Subterranean Ash-Aqueduct Trench Corridor connecting Kagaribi (84, 24) to Tetsumori (210, 24)
  if (x >= 72 && x <= 222 && z >= 14.5 && z <= 33.5) {
    const mid = x >= 84 && x <= 210 ? 1 : x < 84 ? sCurve((x - 72) / 12) : sCurve((222 - x) / 12);
    const side = Math.min(sCurve((z - 14.5) / 2.2), sCurve((33.5 - z) / 2.2));
    y = Math.min(y, -2.2 * mid * side);
  }

  // 7. Namikage Western Coastline & Reef Seabed
  if (x < -450 && z >= -135 && z <= 465) {
    const shore = sCurve((-450 - x) / 50);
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

  // 9. Keep Aokiba rice terraces gently stepped east of stream (stay clear of Main Boss court x>=84, z<=378)
  if (x >= 42 && x <= 132 && z >= 381 && z <= 456) {
    const terrace = Math.floor((x - 42) / 30) * 0.28;
    const edge = Math.min(sCurve((x - 42) / 9), sCurve((132 - x) / 9), sCurve((z - 381) / 9), sCurve((456 - z) / 9));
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
      return x < -462 ? [0.22, 0.28, 0.29] : [0.46, 0.41, 0.30]; // sandy beach & wet reef
    case 'takehara_basin':
      return [0.19, 0.31, 0.16]; // lush bamboo moss
    case 'kagaribi_district':
      return [0.19, 0.16, 0.15]; // scorched ash & charred soil
    case 'yukitsume_peaks':
      return [0.76, 0.81, 0.87]; // frosted alpine snow
    case 'kokuen_depths':
      return [0.15, 0.14, 0.19]; // ancient tomb slate
    case 'tsukishiro_dominion':
      return Math.abs(x) < 114 ? [0.30, 0.28, 0.27] : [0.23, 0.27, 0.22]; // imperial courtyard gravel & garden turf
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
  aokiba_hamlet: { fogHex: 0x1b2736, fogDensity: 0.007, moonIntensity: 1.05, hemiSky: 0x8eaad0, hemiGround: 0x242015 },
  mizunari_wilds: { fogHex: 0x132227, fogDensity: 0.01, moonIntensity: 0.92, hemiSky: 0x6f949a, hemiGround: 0x141d16 },
  tetsumori_citadel: { fogHex: 0x1a1f29, fogDensity: 0.008, moonIntensity: 1.02, hemiSky: 0x8594ae, hemiGround: 0x1e1d20 },
  kasumi_shrine: { fogHex: 0x222638, fogDensity: 0.0085, moonIntensity: 1.08, hemiSky: 0x9aa2cb, hemiGround: 0x221c22 },
  namikage_shore: { fogHex: 0x162b38, fogDensity: 0.007, moonIntensity: 1.06, hemiSky: 0x7cb6cf, hemiGround: 0x1a2224 },
  takehara_basin: { fogHex: 0x152721, fogDensity: 0.0095, moonIntensity: 0.96, hemiSky: 0x77a386, hemiGround: 0x172017 },
  kagaribi_district: { fogHex: 0x241918, fogDensity: 0.01, moonIntensity: 0.92, hemiSky: 0x9c7668, hemiGround: 0x241410 },
  yukitsume_peaks: { fogHex: 0x29394a, fogDensity: 0.009, moonIntensity: 1.22, hemiSky: 0xc2d8f0, hemiGround: 0x3b4856 },
  kokuen_depths: { fogHex: 0x100f18, fogDensity: 0.014, moonIntensity: 0.65, hemiSky: 0x5d5b7a, hemiGround: 0x100e16 },
  tsukishiro_dominion: { fogHex: 0x212334, fogDensity: 0.006, moonIntensity: 1.18, hemiSky: 0xaab4d8, hemiGround: 0x252026 },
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
    groundMap: mk('#d8dcd4', ['#c6ccc2', '#e4e7df', '#b8bfb4', '#d2d5cc'], 168, 204),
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
  // 1. AOKIBA HAMLET (قرية أوكيبا: X -135..165, Z 300..525)
  // ═══════════════════════════════════════════════════════════════════════
  torii('aokiba_hamlet', 0, 456, 0, 1.05);
  torii('aokiba_hamlet', 0, 306, 0, 0.92);
  house('aokiba_hamlet', -48, 402, 0, true, false); // enterable farmhouse
  house('aokiba_hamlet', -54, 354, 1.57, false, false);
  house('aokiba_hamlet', 54, 408, -1.57, false, false);
  house('aokiba_hamlet', 54, 366, 0, true, false); // enterable mill-house
  // Watchtower in NE Aokiba + ladder
  blockIn('aokiba_hamlet', 72, 76, 318, 322, 0, 5.8, 0x3c2c1c);
  addClimbIn('aokiba_hamlet', 'aokiba_tower_ladder', 'ladder', 71.7, 72.3, 319, 321, 0, 5.8, -1, 0);
  // Two wooden bridges over Aokiba stream (x: -72, z: 378)
  bridge('aokiba_hamlet', -72, 378, 62, 4.0, 0, 0x624022, 0x3e2a18);
  bridge('aokiba_hamlet', -64, 372, 36, 3.8, Math.PI / 2, 0x624022, 0x3e2a18);
  // Stone-flagged eastern arena courtyard border
  for (const [lx, lz] of [[114, 444], [138, 444], [114, 486], [138, 486]]) {
    lantern('aokiba_hamlet', lx, lz, true);
  }
  lantern('aokiba_hamlet', -9.6, 444, true);
  lantern('aokiba_hamlet', 9.6, 408, true);
  lantern('aokiba_hamlet', -24, 336, true);
  // Rice terrace wooden dividers
  for (let i = 0; i < 3; i++) {
    const g = grpIn('aokiba_hamlet', 60 + i * 30, 414);
    box(g, 0.3, 0.45, 52, 0x4b3c24, 0, 0.22, 0);
  }
  // White/pink Sakura greeting trees
  for (const [sx, sz] of [[-24, 450], [27, 444], [-36, 342], [33, 336]]) {
    const g = grpIn('aokiba_hamlet', sx, sz);
    cyl(g, 0.22, 0.42, 3.2, 0x2b1f17, 0, 1.6, 0);
    for (let k = 0; k < 5; k++) {
      add(g, new T.IcosahedronGeometry(1.1 + rnd() * 0.45), M(0xc87488, 0x220d14), rnd() * 2.8 - 1.4, 3.4 + rnd() * 1.1, rnd() * 2.8 - 1.4, false);
    }
    circles.push([sx, sz, 0.5]);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 2. MIZUNARI WILDS (براري ميزوناري: X -135..195, Z 45..300)
  // ═══════════════════════════════════════════════════════════════════════
  // Wooden bridges crossing Mizunari river (x: 30, z: 150, rx: 26, rz: 24)
  bridge('mizunari_wilds', 30, 168, 58, 4.2, 0, 0x56391e, 0x3b2714);
  bridge('mizunari_wilds', 30, 132, 58, 4.2, 0, 0x56391e, 0x3b2714);
  // Hollow log bridge & parkour boulders
  blockIn('mizunari_wilds', -84, -76, 174, 184, 0, 2.2, 0x3a2a1c);
  blockIn('mizunari_wilds', -78, -70, 120, 128, 0, 3.0, 0x3f4346);
  // Hidden Western Cypress Cavern at (-132, 0, 66)
  blockIn('mizunari_wilds', -140, -126, 59, 63, 0, 4.6, 0x2d3236);
  blockIn('mizunari_wilds', -140, -126, 69, 73, 0, 4.6, 0x2d3236);
  blockIn('mizunari_wilds', -140, -137, 63, 69, 0, 4.6, 0x2d3236);
  box(regionGroups.get('mizunari_wilds')!, 14, 1.4, 14, 0x262b30, -133, 5.1, 66);
  ceilings.push([-140, -126, 59, 73, 4.4, 5.8]);
  lantern('mizunari_wilds', -123, 66, true, 0, 0x70e0ff);
  lantern('mizunari_wilds', 12, 174, true);
  lantern('mizunari_wilds', 84, 216, true);

  // ═══════════════════════════════════════════════════════════════════════
  // 3. TETSUMORI CITADEL (حصن تيتسوموري: X 195..525, Z 45..315)
  // ═══════════════════════════════════════════════════════════════════════
  // Outer west curtain wall with main gatehouse at (222, 174)
  blockIn('tetsumori_citadel', 218, 226, 45, 162, 0, 5.6, 0x32363b);
  blockIn('tetsumori_citadel', 218, 226, 186, 312, 0, 5.6, 0x32363b);
  const tetGate = grpIn('tetsumori_citadel', 222, 174);
  roof(tetGate, 12, 26, 3.0, 5.8, 0x15181e);
  ceilings.push([216, 228, 162, 186, 5.2, 6.2]);
  addClimbIn('tetsumori_citadel', 'tetsumori_w_ladder', 'ladder', 217.3, 217.9, 138, 140, 0, 5.6, -1, 0);
  // Inner citadel wall at x=336 with one-way gate at z=114
  blockIn('tetsumori_citadel', 334.5, 337.5, 124, 312, 0, 4.6, 0x363b42);
  blockIn('tetsumori_citadel', 334.5, 337.5, 45, 104, 0, 4.6, 0x363b42);
  const door = blockIn('tetsumori_citadel', 335.2, 336.8, 104, 124, 0, 4.6, 0x6a2c1c);
  const openDoor = () => {
    door.m.visible = false;
    const i = plats.indexOf(door.p);
    if (i >= 0) plats.splice(i, 1);
  };
  // North-East Watchtower (318, 84) & East Keep Tower (468, 108)
  blockIn('tetsumori_citadel', 315, 321, 81, 87, 0, 7.4, 0x30343a);
  addClimbIn('tetsumori_citadel', 'tetsumori_watch_ladder', 'ladder', 314.4, 315, 83, 85, 0, 7.4, -1, 0);
  blockIn('tetsumori_citadel', 462, 474, 102, 114, 3.2, 8.2, 0x2c3036);
  // Barracks & Storehouses (walkable interiors + climbable roofs)
  house('tetsumori_citadel', 276, 252, 0, true, false);
  house('tetsumori_citadel', 414, 204, 1.57, false, false);
  house('tetsumori_citadel', 426, 264, 0, true, false);
  // Locked mountain pass gate north to Kasumi Shrine at (336, 3.2, 45)
  blockIn('tetsumori_citadel', 195, 324, 44.2, 45.8, 3.2, 7.2, 0x363b42);
  blockIn('tetsumori_citadel', 348, 525, 44.2, 45.8, 3.2, 7.2, 0x363b42);
  const gateTetsumoriKasumi = blockIn('tetsumori_citadel', 324, 348, 44.4, 45.6, 3.2, 7.2, 0x6c4a26, 0x281808);
  const openGateTetsumoriKasumi = () => {
    gateTetsumoriKasumi.m.visible = false;
    const i = plats.indexOf(gateTetsumoriKasumi.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('tetsumori_citadel', 234, 168, true);
  lantern('tetsumori_citadel', 354, 72, true);
  lantern('tetsumori_citadel', 408, 144, true);

  // ═══════════════════════════════════════════════════════════════════════
  // 4. KASUMI SHRINE (معبد كاسومي: X 105..525, Z -285..45)
  // ═══════════════════════════════════════════════════════════════════════
  torii('kasumi_shrine', 174, -30, -0.45, 1.0);
  torii('kasumi_shrine', 216, -60, -0.45, 0.95);
  torii('kasumi_shrine', 252, -90, 0, 0.95);
  // 4-Tier Sacred Pagoda at (312, 3.0, -114) — also mirrored in skylineGroup
  const pg = grpIn('kasumi_shrine', 312, -114, -1.57);
  box(pg, 13, 0.8, 13, 0x3d403f, 0, 0.4, 0);
  for (let i = 0; i < 4; i++) {
    const w = 8.4 - i * 1.4;
    const py = 0.8 + i * 3.3;
    box(pg, w, 2.3, w, 0x61221b, 0, py + 1.15, 0);
    box(pg, w * 0.3, 1.4, 0.1, 0xd09050, 0, py + 1.0, w / 2 + 0.02, 0x955a22);
    roof(pg, w + 3.2, w + 3.2, 1.3, py + 2.25, 0x161b22);
  }
  cyl(pg, 0.09, 0.16, 3.2, 0x9e8246, 0, 15.8, 0);
  plats.push([305.5, 318.5, -120.5, -107.5, 6.8]);
  plats.push([307.2, 316.8, -118.8, -109.2, 10.2]);
  addClimbIn('kasumi_shrine', 'kasumi_pagoda_ivy', 'ivy', 305.2, 305.8, -116, -112, 3.0, 6.8, -1, 0);
  // Waterfall curtains & Cave behind falls (414, -204)
  const fallsG = grpIn('kasumi_shrine', 390, -156);
  box(fallsG, 18, 10.5, 0.7, 0x72c8ee, 0, 5.2, 0, 0x1f6488);
  // Two Hanging Bridges across gorge (z=-192)
  bridge('kasumi_shrine', 222, -192, 46, 3.4, Math.PI / 2, 0x5c3a20, 0x805e3a);
  bridge('kasumi_shrine', 336, -192, 46, 3.4, Math.PI / 2, 0x5c3a20, 0x805e3a);
  // Bell Terrace Pavilion & Zen Garden
  const bellG = grpIn('kasumi_shrine', 252, -252);
  for (const [bx, bz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) cyl(bellG, 0.25, 0.3, 4.6, 0x5b241a, bx, 2.3, bz);
  roof(bellG, 10, 10, 2.2, 4.6, 0x181c22);
  cyl(bellG, 0.7, 0.9, 1.5, 0x454a42, 0, 3.2, 0);
  lantern('kasumi_shrine', 150, -18, true);
  lantern('kasumi_shrine', 282, -162, true);

  // ═══════════════════════════════════════════════════════════════════════
  // 5. NAMIKAGE SHORE (ساحل ناميكاغي: X -615..-375, Z -135..465)
  // ═══════════════════════════════════════════════════════════════════════
  house('namikage_shore', -414, 384, -1.57, false, false);
  house('namikage_shore', -420, 306, 0, true, false);
  // Wooden Piers extending over sea + walkable Docked Merchant Ship + 2 Offshore Islets
  blockIn('namikage_shore', -494, -444, 342, 366, -0.5, 0.55, 0x5a3b20); // main harbor pier
  blockIn('namikage_shore', -498, -444, 222, 238, -0.5, 0.55, 0x5a3b20); // south pier
  // Walkable Merchant Ship moored next to main pier
  const shipG = grpIn('namikage_shore', -504, 366);
  shipG.position.y = 0.2;
  box(shipG, 7.5, 1.6, 15, 0x4d3018, 0, 0.8, 0);
  cyl(shipG, 0.16, 0.22, 6.2, 0x3b2412, 0, 4.4, 0);
  box(shipG, 4.8, 3.2, 0.15, 0xd8cbb2, 0, 4.8, 0.2);
  plats.push([-507.8, -500.2, 358.5, 373.5, 1.8]);
  // Two Offshore Rock Islets + Bridges & Tide-Shrine Main Boss Sea Arena (-546, 0.8, 216)
  blockIn('namikage_shore', -582, -546, 306, 342, -4.0, 0.8, 0x364044);
  blockIn('namikage_shore', -582, -546, 102, 138, -4.0, 0.8, 0x364044);
  blockIn('namikage_shore', -576, -522, 194, 242, -4.0, 0.8, 0x334048); // Main Boss Kaien offshore arena
  blockIn('namikage_shore', -524, -496, 225, 234, -0.5, 0.65, 0x5a3b20); // Solid plank bridge from South Pier to Kaien Arena
  bridge('namikage_shore', -522, 324, 58, 3.2, 0, 0x583a20, 0x3b2714);
  // Coastal Tide Cave Gateway to Kagaribi Sewer Tunnel at (-375, 0, -54)
  blockIn('namikage_shore', -376.5, -373.5, -135, -60, 0, 4.8, 0x2a3238);
  blockIn('namikage_shore', -376.5, -373.5, -48, 45, 0, 4.8, 0x2a3238);
  const scNamikageKagaribi = blockIn('namikage_shore', -376, -374, -60, -48, 0, 4.2, 0x2e4a58, 0x0b202a);
  const openScNamikageKagaribi = () => {
    scNamikageKagaribi.m.visible = false;
    const i = plats.indexOf(scNamikageKagaribi.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('namikage_shore', -438, 354, true, 0, 0x7ae2ff);
  lantern('namikage_shore', -390, -54, true);

  // ═══════════════════════════════════════════════════════════════════════
  // 6. TAKEHARA BASIN (وادي تاكيهارا: X -375..-135, Z 45..435)
  // ═══════════════════════════════════════════════════════════════════════
  bridge('takehara_basin', -252, 258, 56, 4.0, 0, 0x583d22, 0x3d2a16);
  bridge('takehara_basin', -252, 162, 56, 4.0, 0, 0x583d22, 0x3d2a16);
  // Abandoned Bamboo Shrine Ruins NW (-306, 102)
  torii('takehara_basin', -288, 132, 0, 0.85, 0x344a32);
  house('takehara_basin', -306, 102, 0.2, false, true);
  // Secret Root Passage between Aokiba Hamlet & Takehara Basin (-135, 0, 354)
  blockIn('takehara_basin', -136, -134, 300, 348, 0, 4.2, 0x293b24);
  blockIn('takehara_basin', -136, -134, 360, 435, 0, 4.2, 0x293b24);
  const scAokibaTakehara = blockIn('takehara_basin', -135.8, -134.2, 348, 360, 0, 4.2, 0x285a34, 0x0b2814);
  const openScAokibaTakehara = () => {
    scAokibaTakehara.m.visible = false;
    const i = plats.indexOf(scAokibaTakehara.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('takehara_basin', -252, 246, true);
  lantern('takehara_basin', -294, 126, true);

  // ═══════════════════════════════════════════════════════════════════════
  // 7. KAGARIBI DISTRICT (حي كاغاريبي المحترق: X -375..105, Z -285..45)
  // ═══════════════════════════════════════════════════════════════════════
  house('kagaribi_district', -228, -48, 0, false, true);
  house('kagaribi_district', -282, -108, 1.57, true, true);
  house('kagaribi_district', -192, -156, -1.57, false, true);
  house('kagaribi_district', -96, -96, 0, true, true);
  house('kagaribi_district', -258, -210, 0, false, true);
  // Elevated Wooden Catwalks beside burnt house (-96, -96)
  blockIn('kagaribi_district', -112, -96, -156, -150, 3.2, 3.55, 0x3b2a1c);
  blockIn('kagaribi_district', -108, -96, -156, -96, 3.2, 3.55, 0x3b2a1c);
  addClimbIn('kagaribi_district', 'kagaribi_catwalk_ladder', 'ladder', -108.4, -107.8, -132, -130, 0, 3.55, -1, 0);
  // Ash-Aqueduct Viaduct Roof & Tunnel connecting Kagaribi (84, 24) <-> Tetsumori (210, 24)
  const aqG = regionGroups.get('kagaribi_district')!;
  box(aqG, 132, 1.6, 18, 0x2e3238, 147, 4.4, 24);
  for (let ax = 88; ax <= 206; ax += 18) {
    box(aqG, 1.8, 6.2, 1.8, 0x25282e, ax, 0.8, 15.5);
    box(aqG, 1.8, 6.2, 1.8, 0x25282e, ax, 0.8, 32.5);
  }
  ceilings.push([84, 210, 15, 33, 3.6, 5.2]);
  const scTetsumoriKagaribi = blockIn('kagaribi_district', 105.6, 110.4, 16, 32, -2.2, 3.5, 0x4b2818, 0x160a04);
  const openScTetsumoriKagaribi = () => {
    scTetsumoriKagaribi.m.visible = false;
    const i = plats.indexOf(scTetsumoriKagaribi.p);
    if (i >= 0) plats.splice(i, 1);
  };
  // North Tomb Gate to Kokuen Depths at (-144, 0, -285)
  blockIn('kagaribi_district', -374, -152, -286, -284, 0, 5.2, 0x2d2a34);
  blockIn('kagaribi_district', -136, 104, -286, -284, 0, 5.2, 0x2d2a34);
  const scKagaribiKokuen = blockIn('kagaribi_district', -152, -136, -285.8, -284.2, 0, 4.8, 0x4b2622, 0x1a0908);
  const openScKagaribiKokuen = () => {
    scKagaribiKokuen.m.visible = false;
    const i = plats.indexOf(scKagaribiKokuen.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('kagaribi_district', -114, -66, true, 0, 0xff6b30);
  lantern('kagaribi_district', -216, -138, true, 0, 0xff6b30);
  lantern('kagaribi_district', -144, -270, true, 0, 0x70b8ff);

  // ═══════════════════════════════════════════════════════════════════════
  // 8. YUKITSUME PEAKS (قمم يوكيتسومي: X 135..525, Z -585..-285)
  // ═══════════════════════════════════════════════════════════════════════
  // Two Alpine Chasm Rope Bridges
  bridge('yukitsume_peaks', 288, -354, 48, 3.4, 0, 0x5c422c, 0x8594a2);
  bridge('yukitsume_peaks', 372, -474, 48, 3.4, Math.PI / 2, 0x5c422c, 0x8594a2);
  // Isolated Mountain Village at +7.0m
  house('yukitsume_peaks', 396, -426, 0, false, false);
  house('yukitsume_peaks', 444, -384, -1.57, true, false);
  // Secret Ice-Bridge Pass north to Tsukishiro Dominion (354, 7.0, -585)
  blockIn('yukitsume_peaks', 135, 344, -586, -584, 7.0, 12.0, 0x40505e);
  blockIn('yukitsume_peaks', 364, 525, -586, -584, 7.0, 12.0, 0x40505e);
  const iceBridge = box(regionGroups.get('yukitsume_peaks')!, 20, 0.55, 16, 0x8ad8ff, 354, 6.8, -585, 0x266c90);
  iceBridge.visible = false;
  const iceBlock = blockIn('yukitsume_peaks', 344, 364, -586.2, -583.8, 7.0, 11.5, 0x628098, 0x1e384a);
  const activateYukitsumePass = () => {
    iceBridge.visible = true;
    iceBlock.m.visible = false;
    const i = plats.indexOf(iceBlock.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('yukitsume_peaks', 354, -408, true, 0, 0x90e0ff);
  lantern('yukitsume_peaks', 336, -564, true, 0, 0x90e0ff);

  // ═══════════════════════════════════════════════════════════════════════
  // 9. KOKUEN DEPTHS (أعماق كوكوين: X -375..135, Z -585..-285)
  // ═══════════════════════════════════════════════════════════════════════
  // Subterranean high vaulted ceiling (leaves 7.5m..10.5m headroom so camera never clips!)
  const kokG = regionGroups.get('kokuen_depths')!;
  box(kokG, 504, 2.2, 276, 0x1a1822, -120, 5.8, -444);
  ceilings.push([-372, 132, -582, -306, 4.7, 6.9]);
  // Royal Hall Columns (clear of Oboro's [-55..-27, -459..-429] arena)
  for (const [px, pz] of [[-162, -384], [-90, -384], [-162, -486], [-90, -486], [-258, -408], [-258, -492], [30, -408]]) {
    const py = groundY(px, pz);
    const pgCol = grpIn('kokuen_depths', px, pz);
    pgCol.position.y = py;
    box(pgCol, 2.2, 4.7 - py, 2.2, 0x2f2c3c, 0, (4.7 - py) / 2, 0);
    circles.push([px, pz, 1.3]);
  }
  // Dual Stone Seal Switches (East & West) + Heavy Royal Door to Tsukishiro (-126, -3.0, -585)
  const sealEastG = grpIn('kokuen_depths', 54, -414);
  const sealEastGem = add(sealEastG, new T.OctahedronGeometry(0.45), M(0x526478, 0x141d28), 0, 1.15, 0, false);
  box(sealEastG, 1.1, 0.9, 1.1, 0x353242, 0, 0.45, 0);
  const activateSealEast = () => {
    sealEastGem.material = M(0x5ae0ff, 0x1b8ac4);
  };

  const sealWestG = grpIn('kokuen_depths', -258, -444);
  const sealWestGem = add(sealWestG, new T.OctahedronGeometry(0.45), M(0x526478, 0x141d28), 0, 1.15, 0, false);
  box(sealWestG, 1.1, 0.9, 1.1, 0x353242, 0, 0.45, 0);
  const activateSealWest = () => {
    sealWestGem.material = M(0x5ae0ff, 0x1b8ac4);
  };

  blockIn('kokuen_depths', -375, -136, -586, -584, -6, 4.8, 0x292634);
  blockIn('kokuen_depths', -116, 135, -586, -584, -6, 4.8, 0x292634);
  const kokuenRoyalDoor = blockIn('kokuen_depths', -136, -116, -585.8, -584.2, -3.2, 4.5, 0x4b242c, 0x1e0810);
  const openKokuenRoyalDoor = () => {
    kokuenRoyalDoor.m.visible = false;
    const i = plats.indexOf(kokuenRoyalDoor.p);
    if (i >= 0) plats.splice(i, 1);
  };
  lantern('kokuen_depths', -114, -366, true, 0, 0x5ae0ff);
  lantern('kokuen_depths', 48, -414, true, 0, 0x5ae0ff);
  lantern('kokuen_depths', -258, -444, true, 0, 0x5ae0ff);

  // ═══════════════════════════════════════════════════════════════════════
  // 10. TSUKISHIRO DOMINION (إمارة تسوكيشيرو: X -405..465, Z -885..-585)
  // ═══════════════════════════════════════════════════════════════════════
  // Grand Imperial Gatehouse (z=-642) & Noble West / Admin East Wards
  for (const gx of [-75, 75]) {
    blockIn('tsukishiro_dominion', gx - 48, gx + 48, -643.5, -640.5, 0, 5.2, 0x35373d);
  }
  const impGate = grpIn('tsukishiro_dominion', 0, -642);
  roof(impGate, 54, 14, 3.6, 6.8, 0x141820);
  ceilings.push([-27, 27, -649, -635, 6.0, 7.0]);
  house('tsukishiro_dominion', -192, -702, 1.57, true, false);
  house('tsukishiro_dominion', -252, -708, 0, false, false);
  house('tsukishiro_dominion', 192, -696, -1.57, true, false);
  house('tsukishiro_dominion', 264, -708, 0, false, false);
  // Crimson Imperial Garden Bridges over lakes
  bridge('tsukishiro_dominion', -216, -780, 96, 4.0, 0, 0x7c2018, 0xa8382c);
  bridge('tsukishiro_dominion', 222, -780, 88, 4.0, 0, 0x7c2018, 0xa8382c);
  // White Ancient Sakura Sanctuary in Imperial Gardens (-306, 1.6, -798)
  const wSak = grpIn('tsukishiro_dominion', -306, -798);
  cyl(wSak, 0.35, 0.55, 4.2, 0x3a2c24, 0, 2.1, 0);
  for (let i = 0; i < 6; i++) {
    add(wSak, new T.IcosahedronGeometry(1.5 + rnd() * 0.5), M(0xf2e8ee, 0x483842), rnd() * 3.4 - 1.7, 4.4 + rnd() * 1.3, rnd() * 3.4 - 1.7, false);
  }
  // Inner Palace Walls & Sacred Dragon Seal Barrier (z=-751.2) & Monumental Multi-Tier Tenshu Keep at (0, 3.6, -852)
  for (const wx of [-76, 76]) {
    blockIn('tsukishiro_dominion', wx - 40, wx + 40, -752.7, -749.7, 3.6, 8.2, 0x2f3238);
  }
  const tsukishiroSealGate = blockIn('tsukishiro_dominion', -36, 36, -752.0, -750.4, 3.6, 8.4, 0x621c22, 0xb82430);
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
  keepG.position.set(0, 3.6, -852);
  skylineGroup.add(keepG); // always visible on northern horizon
  cyl(keepG, 12, 16, 6.5, 0x2e3136, 0, 3.25, 0, 4).rotation.y = Math.PI / 4;
  for (let i = 0; i < 4; i++) {
    const w = 16 - i * 3.2;
    const py = 6.5 + i * 4.4;
    box(keepG, w, 3.0, w * 0.78, 0x9b9990, 0, py + 1.5, 0);
    for (let j = -1; j < 2; j++) box(keepG, 0.9, 1.0, 0.1, 0xc98a45, (j * w) / 4, py + 1.6, w * 0.39 + 0.02, 0x7a4a1c);
    roof(keepG, w + 4, w * 0.78 + 4, 2.0, py + 2.9, 0x151920);
  }
  plats.push([-11, 11, -863, -841, 10.1]);
  lantern('tsukishiro_dominion', -54, -666, true);
  lantern('tsukishiro_dominion', 54, -750, true);
  lantern('tsukishiro_dominion', -210, -732, true);

  // Also add distant Pagoda upper crown silhouette to skylineGroup
  const skyPagoda = new T.Group();
  skyPagoda.position.set(312, 10.0, -114);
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

  for (let i = 0; i < 9000; i++) {
    const r = KAGETSURO_REGIONS[i % KAGETSURO_REGIONS.length];
    const x = r.x0 + 6 + rnd() * (r.x1 - r.x0 - 12);
    const z = r.z0 + 6 + rnd() * (r.z1 - r.z0 - 12);
    if (nearPath(x, z) || inWater(x, z) || inBossArena(x, z)) continue;
    const gy = groundY(x, z);
    if (gy < -0.5 && r.id !== 'kokuen_depths') continue;

    if (r.id === 'takehara_basin') {
      if (perRegTrees[r.id].bam.length < 520) {
        const h = 0.8 + rnd() * 0.65;
        perRegTrees[r.id].bam.push([x, gy + 4.2 * h, z, 1, h, rnd() * 6]);
        if (i % 5 === 0) circles.push([x, z, 0.25]);
      }
      continue;
    }
    if (r.id === 'kokuen_depths' || r.id === 'tetsumori_citadel' || r.id === 'kagaribi_district') {
      if (perRegTrees[r.id].rock.length < 90) {
        const s = 0.4 + rnd() * 0.7;
        perRegTrees[r.id].rock.push([x, gy + s * 0.35, z, s, s * 0.75, rnd() * 6]);
        circles.push([x, z, s * 0.75]);
      }
      continue;
    }
    // Trees in forests, hills, shrine, shores, gardens
    if (perRegTrees[r.id].tr.length < 240 && !(r.id === 'tsukishiro_dominion' && Math.abs(x) < 126)) {
      const s = 0.75 + rnd() * 0.75;
      perRegTrees[r.id].tr.push([x, gy + 2 * s, z, s, s, 0]);
      perRegTrees[r.id].l1.push([x, gy + 5 * s, z, s, s, rnd() * 6]);
      perRegTrees[r.id].l2.push([x, gy + 7.1 * s, z, s * 0.68, s * 0.8, rnd() * 6]);
      circles.push([x, z, 0.42 * s]);
    } else if (perRegTrees[r.id].grass.length < 750) {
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
    const margin = 290;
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
