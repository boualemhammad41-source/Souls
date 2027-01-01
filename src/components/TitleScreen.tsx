import TITLE_BACKDROP from '../assets/images/title_valley_backdrop_1798120168979.jpg';
import type { SaveSlotSummary } from '../game/narrative/saveSlots';

interface TitleScreenProps {
  backdropFailed: boolean;
  onBackdropError: () => void;
  fsActive: boolean;
  onToggleFullscreen: () => void;
  latestSlot: SaveSlotSummary | null;
  onContinue: () => void;
  onNewGame: () => void;
  onOpenLoad: () => void;
  onOpenSettings: () => void;
}

export function TitleScreen({
  backdropFailed,
  onBackdropError,
  fsActive,
  onToggleFullscreen,
  latestSlot,
  onContinue,
  onNewGame,
  onOpenLoad,
  onOpenSettings,
}: TitleScreenProps) {
  return (
    <section className="overlay-screen title-screen" aria-label="الشاشة الرئيسية">
      {!backdropFailed && (
        <img
          src={TITLE_BACKDROP}
          alt=""
          aria-hidden="true"
          className="title-backdrop-img"
          referrerPolicy="no-referrer"
          onError={onBackdropError}
        />
      )}
      <div className="title-scrim" />
      <div className="title-top-bar">
        <span className="title-meta-note">وادي يامي · أكشن وساموراي</span>
        <button type="button" className="ghost-btn" onClick={onToggleFullscreen}>
          {fsActive ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
        </button>
      </div>

      <div className="title-center">
        <div className="title-seal" aria-hidden="true">闇</div>
        <h1 className="title-heading">طريق الظلام</h1>
        <p className="title-lead">
          واديٌ يغطّيه الضباب، ونصلٌ يستيقظ لاستعادة الختم أو وراثة الظلال
        </p>

        <div className="title-actions">
          {latestSlot && (
            <button type="button" className="menu-btn menu-btn-primary" onClick={onContinue}>
              <span>متابعة</span>
              <small className="tabular-nums">
                خانة {latestSlot.slot} · {latestSlot.regionName} · {latestSlot.progressPct}٪
              </small>
            </button>
          )}
          <button
            type="button"
            className={`menu-btn ${latestSlot ? '' : 'menu-btn-primary'}`}
            onClick={onNewGame}
          >
            <span>لعبة جديدة</span>
          </button>
          <button type="button" className="menu-btn" onClick={onOpenLoad}>
            <span>تحميل لعبة</span>
          </button>
          <button type="button" className="menu-btn" onClick={onOpenSettings}>
            <span>الإعدادات</span>
          </button>
        </div>
      </div>

      <div className="title-footer">
        <span>يدعم اللمس للهاتف ولوحة المفاتيح · حفظ تلقائي متعدد الخانات</span>
      </div>
    </section>
  );
}
