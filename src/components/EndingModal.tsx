import { ENDINGS, type EndingId } from '../game/narrative/flowData';
import { formatPlaytime, type SaveSlotSummary } from '../game/narrative/saveSlots';

interface EndingModalProps {
  endingId: EndingId;
  summary: SaveSlotSummary;
  onFreeRoam: () => void;
  onNewGame: () => void;
  onReturnTitle: () => void;
}

export function EndingModal({
  endingId,
  summary,
  onFreeRoam,
  onNewGame,
  onReturnTitle,
}: EndingModalProps) {
  const ending = ENDINGS[endingId];

  return (
    <section
      className={`overlay-screen ending-screen ${ending.cssClass}`}
      aria-label="نهاية اللعبة"
    >
      <div className="ending-inner">
        <div className="ending-stamp" aria-hidden="true">{ending.stamp}</div>
        <h1 className="ending-title">{ending.title}</h1>
        <p className="ending-sub">{ending.subtitle}</p>
        <p className="ending-summary">{ending.summary}</p>
        <div className="ending-epilogue">
          {ending.epilogue.map((line, i) => (
            <span key={i}>• {line}</span>
          ))}
        </div>
        <div className="ending-rewards">{ending.rewardLine}</div>

        <div className="ending-stats tabular-nums">
          <div>
            <b>{formatPlaytime(summary.playtimeSec)}</b>
            <span>وقت اللعب</span>
          </div>
          <div>
            <b>{summary.bossesCount}/{summary.totalBosses}</b>
            <span>الزعماء</span>
          </div>
          <div>
            <b>{summary.regionsCount}/{summary.totalRegions}</b>
            <span>المناطق</span>
          </div>
          <div>
            <b>{summary.questsDone}/{summary.totalQuests}</b>
            <span>المهام</span>
          </div>
          <div>
            <b>{summary.deaths}</b>
            <span>الوفيات</span>
          </div>
          <div>
            <b>{summary.killsTotal}</b>
            <span>الهزائم</span>
          </div>
        </div>

        <div className="ending-actions">
          <button type="button" className="menu-btn menu-btn-primary" onClick={onFreeRoam}>
            مواصلة الاستكشاف
          </button>
          <button type="button" className="menu-btn" onClick={onNewGame}>
            لعبة جديدة
          </button>
          <button type="button" className="menu-btn" onClick={onReturnTitle}>
            القائمة الرئيسية
          </button>
        </div>
      </div>
    </section>
  );
}
