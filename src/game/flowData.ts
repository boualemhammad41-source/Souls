import { ENDINGS, EndingId, EndingInfo } from './storyData';

export type { EndingId, EndingInfo };
export { ENDINGS };

export interface GameSettings {
  quality: number; // 0 = high, 1 = medium, 2 = low
  btnSize: number; // 44..84
  btnOpacity: number; // 30..100
  volume: number; // 0..100
  showHints: boolean;
}

const SETTINGS_KEY = 'yami_settings';

export const DEFAULT_SETTINGS: GameSettings = {
  quality: 0,
  btnSize: 58,
  btnOpacity: 88,
  volume: 80,
  showHints: true,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<GameSettings>;
      return {
        quality: [0, 1, 2].includes(Number(p.quality)) ? Number(p.quality) : 0,
        btnSize: Number.isFinite(Number(p.btnSize)) ? Math.max(44, Math.min(84, Number(p.btnSize))) : 58,
        btnOpacity: Number.isFinite(Number(p.btnOpacity)) ? Math.max(30, Math.min(100, Number(p.btnOpacity))) : 88,
        volume: Number.isFinite(Number(p.volume)) ? Math.max(0, Math.min(100, Number(p.volume))) : 80,
        showHints: typeof p.showHints === 'boolean' ? p.showHints : true,
      };
    }
    // Migrate legacy 'ui' slider values if present
    const legacyUi = localStorage.getItem('ui');
    if (legacyUi) {
      const [sVal, oVal] = legacyUi.split(',').map(Number);
      if (Number.isFinite(sVal) && Number.isFinite(oVal)) {
        return {
          ...DEFAULT_SETTINGS,
          btnSize: Math.max(44, Math.min(84, sVal)),
          btnOpacity: Math.max(30, Math.min(100, oVal)),
        };
      }
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(s: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    localStorage.setItem('ui', `${s.btnSize},${s.btnOpacity}`);
  } catch {
    // ignore
  }
}

export interface IntroScene {
  id: string;
  chapter: string;
  title: string;
  body: string;
}

export const STORY_INTRO_SCENES: IntroScene[] = [
  {
    id: 'fog',
    chapter: 'الفصل الأول · كسوف كاغيتسورو',
    title: 'مملكة كاغيتسورو تحت لعنة التنين',
    body: 'منذ خمس سنوات، حين أبرم الشوغون كاغي ميثاقه مع التنين الأسود، ابتلع ضباب الكسوف أقاليم كاغيتسورو العشرة وخفتت أجراس معبد كاسومي.',
  },
  {
    id: 'guardians',
    chapter: 'الفصل الثاني · الأقاليم والأختام',
    title: 'الأبواب المختومة وزعماء الأقاليم',
    body: 'انشقت حامية القلعة وتفرّق زعماء الأقاليم بالأختام بين ميزوناري وتيتسوموري وناميكاغي وتاكيهارا وكوكوين ويوكيتسومي، يحجبون الطريق إلى إمارة تسوكيشيرو.',
  },
  {
    id: 'blade',
    chapter: 'الفصل الثالث · صحوة الشينوبي',
    title: 'ذراعٌ صناعية وأثرٌ لا يُمحى',
    body: 'أُعدت إلى الحياة عند قرية أوكيبا. بالصدّ والخطاف والسباحة العميقة وجمع أسرار الأقاليم، ستكشف حقيقة الميثاق قبل مواجهة الشوغون.',
  },
  {
    id: 'oath',
    chapter: 'الفصل الرابع · المصير الثلاثي',
    title: 'أعد الختم... أو ارث الظل... أو اقطع اللعنة',
    body: 'تقدّم من أوكيبا نحو قصر تسوكيشيرو، وحين يسقط الشوغون كاغي عُد إلى الراهب إنشين لتقرّر مصير مملكة كاغيتسورو.',
  },
];


export interface BossWinPayload {
  type: string;
  name: string;
  isFinalBoss: boolean;
  stamp: string;
  cards: [string, string, string][];
  nextHint?: string;
}
