import { CUTSCENES } from '../game/narrative/storyData';

interface CutsceneOverlayProps {
  cutsceneId: string;
  slideIndex: number;
  onSelectIndex: (idx: number) => void;
  onClose: () => void;
}

export function CutsceneOverlay({
  cutsceneId,
  slideIndex,
  onSelectIndex,
  onClose,
}: CutsceneOverlayProps) {
  const cs = CUTSCENES[cutsceneId];
  if (!cs) return null;

  const slide = cs.slides[slideIndex] || cs.slides[0];
  const isLast = slideIndex >= cs.slides.length - 1;

  return (
    <section className={`overlay-screen cutscene-overlay tone-${cs.tone}`} aria-label="مشهد قصصي">
      <div className="intro-inner">
        <div className="intro-top">
          <span className="intro-chapter">{slide.chapter}</span>
          <button type="button" className="ghost-btn" onClick={onClose}>
            تخطي المشهد
          </button>
        </div>
        <article key={`${cs.id}-${slideIndex}`} className="intro-card">
          <h2>{slide.title}</h2>
          <p>{slide.body}</p>
        </article>
        <div className="intro-footer">
          <div className="intro-progress" aria-hidden="true">
            {cs.slides.map((_, i) => (
              <button
                key={i}
                type="button"
                className={i === slideIndex ? 'on' : ''}
                onClick={() => onSelectIndex(i)}
              />
            ))}
          </div>
          <div className="intro-btns">
            {isLast ? (
              <button type="button" className="menu-btn menu-btn-primary" onClick={onClose}>
                متابعة اللعب
              </button>
            ) : (
              <button
                type="button"
                className="menu-btn menu-btn-primary"
                onClick={() => onSelectIndex(slideIndex + 1)}
              >
                التالي
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
