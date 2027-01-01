import type { BossWinPayload } from '../game/narrative/flowData';

interface BossWinModalProps {
  payload: BossWinPayload;
  onContinue: () => void;
}

export function BossWinModal({ payload, onContinue }: BossWinModalProps) {
  return (
    <section className="overlay-screen modal-backdrop" aria-label="انتصار على الزعيم">
      <div className={`lacquer-modal boss-win-modal ${payload.isFinalBoss ? 'final' : ''}`}>
        <div className="boss-stamp" aria-hidden="true">{payload.stamp}</div>
        <h2>{payload.isFinalBoss ? 'سقط سيد القلعة' : 'تم القضاء على الزعيم'}</h2>
        <p className="boss-name">{payload.name}</p>

        <div className="reward-grid">
          {payload.cards.map(([glyph, title, desc], i) => (
            <div key={`${title}-${i}`} className="reward-item">
              <span className="reward-glyph" aria-hidden="true">{glyph}</span>
              <div>
                <b>{title}</b>
                <small>{desc}</small>
              </div>
            </div>
          ))}
        </div>

        {payload.nextHint && <p className="boss-next-hint">{payload.nextHint}</p>}

        <button type="button" className="menu-btn menu-btn-primary" onClick={onContinue}>
          متابعة
        </button>
      </div>
    </section>
  );
}
