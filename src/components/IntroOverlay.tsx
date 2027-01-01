import TITLE_BACKDROP from '../assets/images/title_valley_backdrop_1798120168979.jpg';
import { STORY_INTRO_SCENES } from '../game/narrative/flowData';

interface IntroOverlayProps {
  backdropFailed: boolean;
  onBackdropError: () => void;
  introIdx: number;
  onSelectIndex: (idx: number) => void;
  onFinish: () => void;
}

export function IntroOverlay({
  backdropFailed,
  onBackdropError,
  introIdx,
  onSelectIndex,
  onFinish,
}: IntroOverlayProps) {
  const currentScene = STORY_INTRO_SCENES[introIdx];

  return (
    <section className="overlay-screen intro-screen" aria-label="مقدمة القصة">
      {!backdropFailed && (
        <img
          src={TITLE_BACKDROP}
          alt=""
          aria-hidden="true"
          className="intro-backdrop-img"
          referrerPolicy="no-referrer"
          onError={onBackdropError}
        />
      )}
      <div className="intro-scrim" />
      <div className="intro-header">
        <span className="intro-chapter">{currentScene.chapter}</span>
        <button type="button" className="ghost-btn" onClick={onFinish}>
          تخطي المقدمة
        </button>
      </div>

      <article key={currentScene.id} className="intro-card">
        <h2>{currentScene.title}</h2>
        <p>{currentScene.body}</p>
      </article>

      <div className="intro-footer">
        <div className="intro-progress" role="tablist" aria-label="مشاهد المقدمة">
          {STORY_INTRO_SCENES.map((sc, i) => (
            <button
              key={sc.id}
              type="button"
              role="tab"
              aria-selected={i === introIdx}
              className={i === introIdx ? 'on' : ''}
              aria-label={`المشهد ${i + 1}`}
              onClick={() => onSelectIndex(i)}
            />
          ))}
        </div>
        <div className="intro-btns">
          {introIdx > 0 && (
            <button
              type="button"
              className="ghost-btn"
              onClick={() => onSelectIndex(Math.max(0, introIdx - 1))}
            >
              السابق
            </button>
          )}
          {introIdx < STORY_INTRO_SCENES.length - 1 ? (
            <button
              type="button"
              className="menu-btn menu-btn-primary"
              onClick={() => onSelectIndex(introIdx + 1)}
            >
              التالي
            </button>
          ) : (
            <button type="button" className="menu-btn menu-btn-primary" onClick={onFinish}>
              ابدأ الرحلة
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
