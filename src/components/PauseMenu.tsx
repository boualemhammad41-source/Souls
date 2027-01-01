interface PauseMenuProps {
  slotId: number;
  regionName: string;
  fsActive: boolean;
  onResume: () => void;
  onSaveNow: () => void;
  onOpenLoad: () => void;
  onOpenSettings: () => void;
  onToggleFullscreen: () => void;
  onReturnToShrine: () => void;
  onReturnTitle: () => void;
}

export function PauseMenu({
  slotId,
  regionName,
  fsActive,
  onResume,
  onSaveNow,
  onOpenLoad,
  onOpenSettings,
  onToggleFullscreen,
  onReturnToShrine,
  onReturnTitle,
}: PauseMenuProps) {
  return (
    <section className="overlay-screen modal-backdrop" aria-label="قائمة الإيقاف">
      <div className="lacquer-modal pause-modal">
        <header>
          <h2>إيقاف مؤقت</h2>
          <span className="quiet-meta tabular-nums">
            خانة الحفظ {slotId} · {regionName}
          </span>
        </header>
        <div className="modal-stack">
          <button type="button" className="menu-btn menu-btn-primary" onClick={onResume}>
            استئناف اللعب
          </button>
          <button type="button" className="menu-btn" onClick={onSaveNow}>
            حفظ التقدم الآن
          </button>
          <button type="button" className="menu-btn" onClick={onOpenLoad}>
            تحميل لعبة
          </button>
          <button type="button" className="menu-btn" onClick={onOpenSettings}>
            الإعدادات
          </button>
          <button type="button" className="menu-btn" onClick={onToggleFullscreen}>
            {fsActive ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
          </button>
          <button type="button" className="menu-btn" onClick={onReturnToShrine}>
            العودة إلى آخر تمثال
          </button>
          <button type="button" className="menu-btn menu-btn-danger" onClick={onReturnTitle}>
            القائمة الرئيسية
          </button>
        </div>
      </div>
    </section>
  );
}
