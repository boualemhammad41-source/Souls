export type MapMarkerId =
  | 'player'
  | 'idol'
  | 'npc'
  | 'quest'
  | 'main_boss'
  | 'boss'
  | 'post_boss'
  | 'elite'
  | 'rare'
  | 'enemy_chase'
  | 'defeated'
  | 'chest'
  | 'story_item'
  | 'secret_spot'
  | 'pin'
  | 'shortcut_land'
  | 'shortcut_water'
  | 'shortcut_locked'
  | 'grapple'
  | 'seal_gate';

export type MapMarkerShape =
  | 'arrow'
  | 'four_star'
  | 'circle'
  | 'star5'
  | 'crown'
  | 'shield'
  | 'burst'
  | 'tri_up'
  | 'hexagon'
  | 'tri_down'
  | 'x_mark'
  | 'square'
  | 'pentagon'
  | 'rose'
  | 'pin_drop'
  | 'gate'
  | 'droplet'
  | 'lock'
  | 'ring'
  | 'bar';

export type MapMarkerGroup = 'combat' | 'goals' | 'explore';

export interface MapMarkerDef {
  id: MapMarkerId;
  shape: MapMarkerShape;
  color: string;
  stroke: string;
  label: string;
  category: string;
  shapeName: string;
  colorName: string;
  group: MapMarkerGroup;
  scope: 'mini_and_big' | 'mini_only' | 'big_only' | 'zoom_only';
  desc: string;
}

export const MAP_MARKER_DEFS: readonly MapMarkerDef[] = [
  {
    id: 'player',
    shape: 'arrow',
    color: '#ffffff',
    stroke: '#05070a',
    label: 'اللاعب (أنت)',
    category: 'الموقع',
    shapeName: 'سهم اتجاهي',
    colorName: 'أبيض',
    group: 'goals',
    scope: 'mini_and_big',
    desc: 'موقعك الحالي واتجاه نظرك داخل الخريطة.',
  },
  {
    id: 'idol',
    shape: 'four_star',
    color: '#38bdf8',
    stroke: '#05070a',
    label: 'تمثال النحّات',
    category: 'حفظ وسفر',
    shapeName: 'نجمة رباعية',
    colorName: 'أزرق سماوي',
    group: 'goals',
    scope: 'mini_and_big',
    desc: 'نقطة راحة وحفظ وسفر سريع بعد اكتشافها (يتوهج بالأبيض عند تحديده).',
  },
  {
    id: 'npc',
    shape: 'circle',
    color: '#ffd4a3',
    stroke: '#05070a',
    label: 'شخصية / تاجر',
    category: 'تفاعل',
    shapeName: 'دائرة',
    colorName: 'خوخي فاتح',
    group: 'goals',
    scope: 'mini_and_big',
    desc: 'شخصيات قابلة للتحدث أو التجارة أو تقديم المهام بعد لقائها.',
  },
  {
    id: 'quest',
    shape: 'star5',
    color: '#fde047',
    stroke: '#05070a',
    label: 'هدف المهمة',
    category: 'مهمة',
    shapeName: 'نجمة خماسية',
    colorName: 'أصفر ذهبي',
    group: 'goals',
    scope: 'mini_and_big',
    desc: 'وجهتك الحالية للمهمة المتتبّعة.',
  },
  {
    id: 'main_boss',
    shape: 'crown',
    color: '#dc2626',
    stroke: '#f8fafc',
    label: 'زعيم رئيسي',
    category: 'زعيم إقليم',
    shapeName: 'تاج',
    colorName: 'أحمر قرمزي',
    group: 'combat',
    scope: 'mini_and_big',
    desc: 'زعيم الإقليم الأساسي الذي يحرس أحد أختام القصر.',
  },
  {
    id: 'boss',
    shape: 'shield',
    color: '#ff5a36',
    stroke: '#05070a',
    label: 'زعيم فرعي',
    category: 'زعيم',
    shapeName: 'درع',
    colorName: 'أحمر مرجاني',
    group: 'combat',
    scope: 'mini_and_big',
    desc: 'زعيم قوي فرعي يمنح مكافآت نادرة وترقيات.',
  },
  {
    id: 'post_boss',
    shape: 'burst',
    color: '#e879f9',
    stroke: '#05070a',
    label: 'تحدٍّ متقدّم',
    category: 'زعيم سري',
    shapeName: 'نجمة ثمانية',
    colorName: 'أرجواني وردي',
    group: 'combat',
    scope: 'mini_and_big',
    desc: 'خصم إضافي يظهر بعد هزيمة زعيم الإقليم المرتبط به.',
  },
  {
    id: 'elite',
    shape: 'tri_up',
    color: '#f59e0b',
    stroke: '#05070a',
    label: 'خصم نخبة',
    category: 'عدو قوي',
    shapeName: 'مثلث لأعلى',
    colorName: 'كهرماني برتقالي',
    group: 'combat',
    scope: 'mini_and_big',
    desc: 'مقاتل متمرس أقوى من الجنود العاديين.',
  },
  {
    id: 'rare',
    shape: 'hexagon',
    color: '#9333ea',
    stroke: '#f3e8ff',
    label: 'خصم نادر',
    category: 'عدو نادر',
    shapeName: 'سداسي',
    colorName: 'بنفسجي ملكي',
    group: 'combat',
    scope: 'mini_and_big',
    desc: 'عدو نادر يسقط غنائم وآثاراً مميزة.',
  },
  {
    id: 'enemy_chase',
    shape: 'tri_down',
    color: '#ff2e88',
    stroke: '#05070a',
    label: 'عدو مطارِد',
    category: 'تهديد مباشر',
    shapeName: 'مثلث لأسفل',
    colorName: 'وردي فاقع',
    group: 'combat',
    scope: 'mini_only',
    desc: 'عدو قريب رصدك ويطاردك حالياً (يظهر في الخريطة المصغّرة فقط).',
  },
  {
    id: 'defeated',
    shape: 'x_mark',
    color: '#64748b',
    stroke: '#05070a',
    label: 'خصم مميز مهزوم',
    category: 'مكتمل',
    shapeName: 'علامة ×',
    colorName: 'رمادي مزرق',
    group: 'combat',
    scope: 'mini_and_big',
    desc: 'زعيم أو خصم نادر/نخبة تم القضاء عليه بالفعل.',
  },
  {
    id: 'chest',
    shape: 'square',
    color: '#10b981',
    stroke: '#05070a',
    label: 'كنز مخفي',
    category: 'غنائم',
    shapeName: 'مربع بصليب',
    colorName: 'أخضر زمردي',
    group: 'goals',
    scope: 'mini_and_big',
    desc: 'صندوق كنز لم يُفتح بعد في منطقة مستكشفة.',
  },
  {
    id: 'story_item',
    shape: 'pentagon',
    color: '#a3e635',
    stroke: '#05070a',
    label: 'أثر قصة',
    category: 'قصة',
    shapeName: 'خماسي',
    colorName: 'أخضر ليموني',
    group: 'goals',
    scope: 'mini_and_big',
    desc: 'عنصر قصصي أو وثيقة قابلة للالتقاط.',
  },
  {
    id: 'secret_spot',
    shape: 'rose',
    color: '#f472b6',
    stroke: '#05070a',
    label: 'موقع سري',
    category: 'استكشاف',
    shapeName: 'معيّن مزدوج',
    colorName: 'وردي ساكورا',
    group: 'explore',
    scope: 'mini_and_big',
    desc: 'معلم سري اكتشفته يضيف نقاط خبرة ومعلومات.',
  },
  {
    id: 'pin',
    shape: 'pin_drop',
    color: '#2dd4bf',
    stroke: '#05070a',
    label: 'علامة اللاعب',
    category: 'علامة مخصصة',
    shapeName: 'دبوس موقع',
    colorName: 'فيروزي',
    group: 'explore',
    scope: 'mini_and_big',
    desc: 'علاماتك الشخصية التي تضعها عبر زر «ضع علامة».',
  },
  {
    id: 'shortcut_land',
    shape: 'gate',
    color: '#d4a359',
    stroke: '#05070a',
    label: 'ممر مختصر مفتوح',
    category: 'ممر',
    shapeName: 'بوابة',
    colorName: 'برونزي ذهبي',
    group: 'explore',
    scope: 'mini_and_big',
    desc: 'ممر أو باب مختصر مفتوح يربط بين منطقتين.',
  },
  {
    id: 'shortcut_locked',
    shape: 'lock',
    color: '#94a3b8',
    stroke: '#05070a',
    label: 'ممر مختصر مقفل',
    category: 'ممر مقفل',
    shapeName: 'قفل',
    colorName: 'فضي داكن',
    group: 'explore',
    scope: 'mini_and_big',
    desc: 'بوابة مختصرة تحتاج مفتاحاً أو فتحاً من الجهة الأخرى.',
  },
  {
    id: 'shortcut_water',
    shape: 'droplet',
    color: '#06b6d4',
    stroke: '#05070a',
    label: 'ممر مائي',
    category: 'سباحة وغوص',
    shapeName: 'قطرة ماء',
    colorName: 'سماوي مائي',
    group: 'explore',
    scope: 'mini_and_big',
    desc: 'اختصار مائي تحت السطح (قد يتطلب تقنية تنفس ميبو).',
  },
  {
    id: 'grapple',
    shape: 'ring',
    color: '#6ee7b7',
    stroke: '#05070a',
    label: 'نقطة خطاف',
    category: 'حركة',
    shapeName: 'حلقة مفرّغة',
    colorName: 'نعناعي فاتح',
    group: 'explore',
    scope: 'zoom_only',
    desc: 'نقطة تعلق بالخطاف تظهر عند تكبير الإقليم في الخريطة.',
  },
  {
    id: 'seal_gate',
    shape: 'bar',
    color: '#ff2a4b',
    stroke: '#05070a',
    label: 'حاجز القصر المختوم',
    category: 'بوابة رئيسية',
    shapeName: 'خط حاجز',
    colorName: 'أحمر ياقوتي',
    group: 'combat',
    scope: 'mini_and_big',
    desc: 'الحاجز المختوم المؤدي للقصر الإمبراطوري قبل جمع الأختام.',
  },
];

export const MAP_MARKER_MAP: Record<MapMarkerId, MapMarkerDef> = Object.fromEntries(
  MAP_MARKER_DEFS.map((d) => [d.id, d])
) as Record<MapMarkerId, MapMarkerDef>;

export const MAP_MARKER_GROUPS: ReadonlyArray<{ id: 'all' | MapMarkerGroup; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'combat', label: 'الأعداء والزعماء' },
  { id: 'goals', label: 'المعالم والمهام' },
  { id: 'explore', label: 'الممرات والاستكشاف' },
];

function starPathPoints(cx: number, cy: number, outerR: number, innerR: number, points: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const rad = i % 2 === 0 ? outerR : innerR;
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  return pts;
}

function polygonPoints(cx: number, cy: number, r: number, sides: number, offsetAngle = -Math.PI / 2): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < sides; i++) {
    const a = offsetAngle + (i * Math.PI * 2) / sides;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function tracePoints(c: CanvasRenderingContext2D, pts: Array<[number, number]>) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
}

export function drawMapMarker(
  c: CanvasRenderingContext2D,
  id: MapMarkerId,
  x: number,
  y: number,
  r: number,
  opts?: { selected?: boolean; rotation?: number }
) {
  const def = MAP_MARKER_MAP[id];
  const fill = opts?.selected ? '#ffffff' : def.color;
  const stroke = opts?.selected ? def.color : def.stroke;

  c.save();
  c.translate(x, y);
  if (opts?.rotation) c.rotate(opts.rotation);
  c.fillStyle = fill;
  c.strokeStyle = stroke;
  c.lineWidth = Math.max(1.2, Math.min(2.2, r * 0.28));
  c.lineJoin = 'round';
  c.lineCap = 'round';

  switch (def.shape) {
    case 'arrow': {
      c.beginPath();
      c.moveTo(0, -r * 1.45);
      c.lineTo(r * 0.98, r * 0.95);
      c.lineTo(0, r * 0.48);
      c.lineTo(-r * 0.98, r * 0.95);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    }
    case 'four_star': {
      tracePoints(c, starPathPoints(0, 0, r * 1.38, r * 0.46, 4));
      c.fill();
      c.stroke();
      break;
    }
    case 'circle': {
      c.beginPath();
      c.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#05070a';
      c.beginPath();
      c.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      c.fill();
      break;
    }
    case 'star5': {
      tracePoints(c, starPathPoints(0, 0, r * 1.32, r * 0.56, 5));
      c.fill();
      c.stroke();
      break;
    }
    case 'crown': {
      c.beginPath();
      c.moveTo(-r * 1.15, r * 0.72);
      c.lineTo(-r * 1.05, -r * 0.72);
      c.lineTo(-r * 0.45, -r * 0.08);
      c.lineTo(0, -r * 1.15);
      c.lineTo(r * 0.45, -r * 0.08);
      c.lineTo(r * 1.05, -r * 0.72);
      c.lineTo(r * 1.15, r * 0.72);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    }
    case 'shield': {
      c.beginPath();
      c.moveTo(0, -r * 1.15);
      c.lineTo(r * 0.98, -r * 0.65);
      c.lineTo(r * 0.88, r * 0.2);
      c.lineTo(0, r * 1.18);
      c.lineTo(-r * 0.88, r * 0.2);
      c.lineTo(-r * 0.98, -r * 0.65);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    }
    case 'burst': {
      tracePoints(c, starPathPoints(0, 0, r * 1.35, r * 0.62, 8));
      c.fill();
      c.stroke();
      break;
    }
    case 'tri_up': {
      c.beginPath();
      c.moveTo(0, -r * 1.2);
      c.lineTo(r * 1.08, r * 0.88);
      c.lineTo(-r * 1.08, r * 0.88);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    }
    case 'hexagon': {
      tracePoints(c, polygonPoints(0, 0, r * 1.12, 6, 0));
      c.fill();
      c.stroke();
      break;
    }
    case 'tri_down': {
      c.beginPath();
      c.moveTo(-r * 1.06, -r * 0.85);
      c.lineTo(r * 1.06, -r * 0.85);
      c.lineTo(0, r * 1.18);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    }
    case 'x_mark': {
      const s = r * 0.78;
      c.strokeStyle = def.stroke;
      c.lineWidth = Math.max(3.2, r * 0.62);
      c.beginPath();
      c.moveTo(-s, -s);
      c.lineTo(s, s);
      c.moveTo(s, -s);
      c.lineTo(-s, s);
      c.stroke();
      c.strokeStyle = fill;
      c.lineWidth = Math.max(1.8, r * 0.34);
      c.beginPath();
      c.moveTo(-s, -s);
      c.lineTo(s, s);
      c.moveTo(s, -s);
      c.lineTo(-s, s);
      c.stroke();
      break;
    }
    case 'square': {
      const s = r * 0.9;
      c.beginPath();
      c.rect(-s, -s, s * 2, s * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = '#05070a';
      c.lineWidth = Math.max(1, r * 0.22);
      c.beginPath();
      c.moveTo(-s, 0);
      c.lineTo(s, 0);
      c.stroke();
      break;
    }
    case 'pentagon': {
      tracePoints(c, polygonPoints(0, 0, r * 1.1, 5));
      c.fill();
      c.stroke();
      break;
    }
    case 'rose': {
      // Double stacked diamond / lotus marker
      tracePoints(c, [
        [0, -r * 1.25],
        [r * 1.1, 0],
        [0, r * 1.25],
        [-r * 1.1, 0],
      ]);
      c.fill();
      c.stroke();
      c.fillStyle = '#fdf2f8';
      c.beginPath();
      c.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      c.fill();
      break;
    }
    case 'pin_drop': {
      c.beginPath();
      c.moveTo(0, r * 1.28);
      c.bezierCurveTo(-r * 1.05, r * 0.25, -r * 1.05, -r * 1.1, 0, -r * 1.1);
      c.bezierCurveTo(r * 1.05, -r * 1.1, r * 1.05, r * 0.25, 0, r * 1.28);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#05070a';
      c.beginPath();
      c.arc(0, -r * 0.22, r * 0.34, 0, Math.PI * 2);
      c.fill();
      break;
    }
    case 'gate': {
      const s = r * 0.92;
      c.beginPath();
      c.moveTo(-s, s * 0.9);
      c.lineTo(-s, -s * 0.9);
      c.lineTo(s, -s * 0.9);
      c.lineTo(s, s * 0.9);
      c.lineTo(s * 0.36, s * 0.9);
      c.lineTo(s * 0.36, -s * 0.08);
      c.lineTo(-s * 0.36, -s * 0.08);
      c.lineTo(-s * 0.36, s * 0.9);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    }
    case 'droplet': {
      c.beginPath();
      c.moveTo(0, -r * 1.28);
      c.bezierCurveTo(r * 1.05, -r * 0.1, r * 1.02, r * 1.05, 0, r * 1.08);
      c.bezierCurveTo(-r * 1.02, r * 1.05, -r * 1.05, -r * 0.1, 0, -r * 1.28);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    }
    case 'lock': {
      // Shackle arch
      c.strokeStyle = def.stroke;
      c.lineWidth = Math.max(2.6, r * 0.56);
      c.beginPath();
      c.arc(0, -r * 0.28, r * 0.5, Math.PI, 0);
      c.stroke();
      c.strokeStyle = fill;
      c.lineWidth = Math.max(1.4, r * 0.28);
      c.beginPath();
      c.arc(0, -r * 0.28, r * 0.5, Math.PI, 0);
      c.stroke();
      // Body
      c.fillStyle = fill;
      c.strokeStyle = def.stroke;
      c.lineWidth = Math.max(1.2, r * 0.24);
      c.beginPath();
      c.rect(-r * 0.78, -r * 0.22, r * 1.56, r * 1.18);
      c.fill();
      c.stroke();
      break;
    }
    case 'ring': {
      c.strokeStyle = def.stroke;
      c.lineWidth = Math.max(3.1, r * 0.65);
      c.beginPath();
      c.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = fill;
      c.lineWidth = Math.max(1.8, r * 0.34);
      c.beginPath();
      c.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      c.stroke();
      break;
    }
    case 'bar': {
      c.beginPath();
      c.rect(-r * 1.28, -r * 0.34, r * 2.56, r * 0.68);
      c.fill();
      c.stroke();
      break;
    }
  }

  c.restore();
}

function ptsToSvg(pts: Array<[number, number]>): string {
  return pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
}

export function renderMarkerSvg(id: MapMarkerId, size = 24): string {
  const def = MAP_MARKER_MAP[id];
  const r = 7.4;
  const sw = 1.6;
  let body = '';

  switch (def.shape) {
    case 'arrow':
      body = `<polygon points="0,${(-r * 1.38).toFixed(1)} ${(r * 0.96).toFixed(1)},${(r * 0.92).toFixed(1)} 0,${(r * 0.46).toFixed(1)} ${(-r * 0.96).toFixed(1)},${(r * 0.92).toFixed(1)}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'four_star':
      body = `<polygon points="${ptsToSvg(starPathPoints(0, 0, r * 1.35, r * 0.46, 4))}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'circle':
      body = `<circle cx="0" cy="0" r="${(r * 0.92).toFixed(1)}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}"/><circle cx="0" cy="0" r="${(r * 0.28).toFixed(1)}" fill="#05070a"/>`;
      break;
    case 'star5':
      body = `<polygon points="${ptsToSvg(starPathPoints(0, 0, r * 1.32, r * 0.56, 5))}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'crown':
      body = `<polygon points="${(-r * 1.12).toFixed(1)},${(r * 0.7).toFixed(1)} ${(-r * 1.02).toFixed(1)},${(-r * 0.7).toFixed(1)} ${(-r * 0.44).toFixed(1)},${(-r * 0.08).toFixed(1)} 0,${(-r * 1.12).toFixed(1)} ${(r * 0.44).toFixed(1)},${(-r * 0.08).toFixed(1)} ${(r * 1.02).toFixed(1)},${(-r * 0.7).toFixed(1)} ${(r * 1.12).toFixed(1)},${(r * 0.7).toFixed(1)}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'shield':
      body = `<polygon points="0,${(-r * 1.15).toFixed(1)} ${(r * 0.98).toFixed(1)},${(-r * 0.65).toFixed(1)} ${(r * 0.88).toFixed(1)},${(r * 0.2).toFixed(1)} 0,${(r * 1.18).toFixed(1)} ${(-r * 0.88).toFixed(1)},${(r * 0.2).toFixed(1)} ${(-r * 0.98).toFixed(1)},${(-r * 0.65).toFixed(1)}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'burst':
      body = `<polygon points="${ptsToSvg(starPathPoints(0, 0, r * 1.32, r * 0.62, 8))}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'tri_up':
      body = `<polygon points="0,${(-r * 1.18).toFixed(1)} ${(r * 1.08).toFixed(1)},${(r * 0.86).toFixed(1)} ${(-r * 1.08).toFixed(1)},${(r * 0.86).toFixed(1)}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'hexagon':
      body = `<polygon points="${ptsToSvg(polygonPoints(0, 0, r * 1.12, 6, 0))}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'tri_down':
      body = `<polygon points="${(-r * 1.06).toFixed(1)},${(-r * 0.85).toFixed(1)} ${(r * 1.06).toFixed(1)},${(-r * 0.85).toFixed(1)} 0,${(r * 1.18).toFixed(1)}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'x_mark': {
      const s = (r * 0.78).toFixed(1);
      body = `<path d="M-${s},-${s} L${s},${s} M${s},-${s} L-${s},${s}" stroke="${def.stroke}" stroke-width="4.4" stroke-linecap="round"/><path d="M-${s},-${s} L${s},${s} M${s},-${s} L-${s},${s}" stroke="${def.color}" stroke-width="2.4" stroke-linecap="round"/>`;
      break;
    }
    case 'square': {
      const s = r * 0.9;
      body = `<rect x="${(-s).toFixed(1)}" y="${(-s).toFixed(1)}" width="${(s * 2).toFixed(1)}" height="${(s * 2).toFixed(1)}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}"/><line x1="${(-s).toFixed(1)}" y1="0" x2="${s.toFixed(1)}" y2="0" stroke="#05070a" stroke-width="1.5"/>`;
      break;
    }
    case 'pentagon':
      body = `<polygon points="${ptsToSvg(polygonPoints(0, 0, r * 1.1, 5))}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'rose':
      body = `<polygon points="0,${(-r * 1.24).toFixed(1)} ${(r * 1.08).toFixed(1)},0 0,${(r * 1.24).toFixed(1)} ${(-r * 1.08).toFixed(1)},0" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/><circle cx="0" cy="0" r="${(r * 0.34).toFixed(1)}" fill="#fdf2f8"/>`;
      break;
    case 'pin_drop':
      body = `<path d="M0,${(r * 1.24).toFixed(1)} C${(-r * 1.04).toFixed(1)},${(r * 0.24).toFixed(1)} ${(-r * 1.04).toFixed(1)},${(-r * 1.08).toFixed(1)} 0,${(-r * 1.08).toFixed(1)} C${(r * 1.04).toFixed(1)},${(-r * 1.08).toFixed(1)} ${(r * 1.04).toFixed(1)},${(r * 0.24).toFixed(1)} 0,${(r * 1.24).toFixed(1)} Z" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/><circle cx="0" cy="${(-r * 0.2).toFixed(1)}" r="${(r * 0.34).toFixed(1)}" fill="#05070a"/>`;
      break;
    case 'gate': {
      const s = r * 0.92;
      body = `<polygon points="${(-s).toFixed(1)},${(s * 0.9).toFixed(1)} ${(-s).toFixed(1)},${(-s * 0.9).toFixed(1)} ${s.toFixed(1)},${(-s * 0.9).toFixed(1)} ${s.toFixed(1)},${(s * 0.9).toFixed(1)} ${(s * 0.36).toFixed(1)},${(s * 0.9).toFixed(1)} ${(s * 0.36).toFixed(1)},${(-s * 0.08).toFixed(1)} ${(-s * 0.36).toFixed(1)},${(-s * 0.08).toFixed(1)} ${(-s * 0.36).toFixed(1)},${(s * 0.9).toFixed(1)}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    }
    case 'droplet':
      body = `<path d="M0,${(-r * 1.26).toFixed(1)} C${(r * 1.04).toFixed(1)},${(-r * 0.1).toFixed(1)} ${(r * 1.0).toFixed(1)},${(r * 1.04).toFixed(1)} 0,${(r * 1.06).toFixed(1)} C${(-r * 1.0).toFixed(1)},${(r * 1.04).toFixed(1)} ${(-r * 1.04).toFixed(1)},${(-r * 0.1).toFixed(1)} 0,${(-r * 1.26).toFixed(1)} Z" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'lock':
      body = `<path d="M${(-r * 0.5).toFixed(1)},${(-r * 0.2).toFixed(1)} A${(r * 0.5).toFixed(1)},${(r * 0.5).toFixed(1)} 0 0 1 ${(r * 0.5).toFixed(1)},${(-r * 0.2).toFixed(1)}" fill="none" stroke="${def.stroke}" stroke-width="3.6"/><path d="M${(-r * 0.5).toFixed(1)},${(-r * 0.2).toFixed(1)} A${(r * 0.5).toFixed(1)},${(r * 0.5).toFixed(1)} 0 0 1 ${(r * 0.5).toFixed(1)},${(-r * 0.2).toFixed(1)}" fill="none" stroke="${def.color}" stroke-width="1.8"/><rect x="${(-r * 0.78).toFixed(1)}" y="${(-r * 0.22).toFixed(1)}" width="${(r * 1.56).toFixed(1)}" height="${(r * 1.18).toFixed(1)}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}"/>`;
      break;
    case 'ring':
      body = `<circle cx="0" cy="0" r="${(r * 0.85).toFixed(1)}" fill="none" stroke="${def.stroke}" stroke-width="4.2"/><circle cx="0" cy="0" r="${(r * 0.85).toFixed(1)}" fill="none" stroke="${def.color}" stroke-width="2.4"/>`;
      break;
    case 'bar':
      body = `<rect x="${(-r * 1.25).toFixed(1)}" y="${(-r * 0.34).toFixed(1)}" width="${(r * 2.5).toFixed(1)}" height="${(r * 0.68).toFixed(1)}" fill="${def.color}" stroke="${def.stroke}" stroke-width="${sw}"/>`;
      break;
  }

  return `<svg viewBox="-12 -12 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function renderMapLegendHtml(filter: 'all' | MapMarkerGroup = 'all'): string {
  const items = filter === 'all' ? MAP_MARKER_DEFS : MAP_MARKER_DEFS.filter((d) => d.group === filter);
  return items
    .map((d) => {
      const scopeHint =
        d.scope === 'mini_only'
          ? 'المصغّرة فقط'
          : d.scope === 'zoom_only'
            ? 'عند التكبير'
            : d.scope === 'big_only'
              ? 'الكاملة فقط'
              : 'المصغّرة والكاملة';
      return `<article class="mleg-item" data-marker="${d.id}">
        <span class="mleg-swatch">${renderMarkerSvg(d.id, 24)}</span>
        <div class="mleg-info">
          <div class="mleg-title"><b>${d.label}</b></div>
          <div class="mleg-meta">${d.category} · ${d.shapeName} · ${d.colorName} · ${scopeHint}</div>
          <p class="mleg-desc">${d.desc}</p>
        </div>
      </article>`;
    })
    .join('');
}
