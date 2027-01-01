import type { GameSettings } from '../game/narrative/flowData';

interface SettingsModalProps {
  settings: GameSettings;
  fsActive: boolean;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onToggleFullscreen: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  fsActive,
  onUpdate,
  onToggleFullscreen,
  onClose,
}: SettingsModalProps) {
  return (
    <section className="overlay-screen modal-backdrop" aria-label="إعدادات اللعبة">
      <div className="lacquer-modal settings-modal">
        <header>
          <h2>الإعدادات</h2>
          <button type="button" className="ghost-btn" onClick={onClose}>
            تم
          </button>
        </header>

        <div className="settings-list">
          <div className="setting-row">
            <label>جودة الرسوم</label>
            <div className="seg-group">
              {(['عالية', 'متوسطة', 'منخفضة'] as const).map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  className={settings.quality === idx ? 'on' : ''}
                  onClick={() => onUpdate({ quality: idx })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <label htmlFor="set-vol">
              مستوى الصوت <span className="tabular-nums">{settings.volume}٪</span>
            </label>
            <input
              id="set-vol"
              type="range"
              min={0}
              max={100}
              value={settings.volume}
              onChange={(e) => onUpdate({ volume: Number(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <label htmlFor="set-size">
              حجم أزرار اللمس <span className="tabular-nums">{settings.btnSize}px</span>
            </label>
            <input
              id="set-size"
              type="range"
              min={44}
              max={84}
              value={settings.btnSize}
              onChange={(e) => onUpdate({ btnSize: Number(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <label htmlFor="set-op">
              شفافية الأزرار <span className="tabular-nums">{settings.btnOpacity}٪</span>
            </label>
            <input
              id="set-op"
              type="range"
              min={30}
              max={100}
              value={settings.btnOpacity}
              onChange={(e) => onUpdate({ btnOpacity: Number(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <label>تلميحات التحكم</label>
            <button
              type="button"
              className={`ghost-btn ${settings.showHints ? 'on' : ''}`}
              onClick={() => onUpdate({ showHints: !settings.showHints })}
            >
              {settings.showHints ? 'ظاهرة' : 'مخفية'}
            </button>
          </div>

          <div className="setting-row">
            <label>وضع العرض</label>
            <button type="button" className="ghost-btn" onClick={onToggleFullscreen}>
              {fsActive ? 'إنهاء ملء الشاشة' : 'تفعيل ملء الشاشة'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
