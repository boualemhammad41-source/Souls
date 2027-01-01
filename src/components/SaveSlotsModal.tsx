import { ENDINGS } from '../game/narrative/flowData';
import { formatPlaytime, formatSavedDate, type SaveSlotSummary } from '../game/narrative/saveSlots';

interface SaveSlotsModalProps {
  mode: 'load' | 'new';
  slots: SaveSlotSummary[];
  confirmOverwrite: number | null;
  confirmDelete: number | null;
  onClose: () => void;
  onRequestOverwrite: (slot: number | null) => void;
  onRequestDelete: (slot: number | null) => void;
  onStartNewInSlot: (slot: number) => void;
  onLoadSlot: (slot: number) => void;
  onRemoveSlot: (slot: number) => void;
}

export function SaveSlotsModal({
  mode,
  slots,
  confirmOverwrite,
  confirmDelete,
  onClose,
  onRequestOverwrite,
  onRequestDelete,
  onStartNewInSlot,
  onLoadSlot,
  onRemoveSlot,
}: SaveSlotsModalProps) {
  return (
    <section className="overlay-screen modal-backdrop" aria-label="خانات الحفظ">
      <div className="lacquer-modal slots-modal">
        <header>
          <div>
            <h2>{mode === 'new' ? 'اختر خانة للعبة الجديدة' : 'تحميل لعبة محفوظة'}</h2>
            <span className="quiet-meta">
              {mode === 'new'
                ? 'اختر خانة فارغة أو استبدل حفظًا سابقًا لبدء مغامرة جديدة'
                : 'اختر إحدى الخانات الثلاث لاستكمال رحلتك'}
            </span>
          </div>
          <button type="button" className="ghost-btn" onClick={onClose}>
            إغلاق
          </button>
        </header>

        <div className="slots-list">
          {slots.map((s) => (
            <div key={s.slot} className={`slot-row ${s.exists ? 'occupied' : 'empty'}`}>
              <div className="slot-info">
                <div className="slot-title">
                  <b>الخانة {s.slot}</b>
                  {s.exists && (
                    <span className="quiet-meta tabular-nums">
                      {s.regionName} · {s.progressPct}٪
                    </span>
                  )}
                </div>
                {s.exists ? (
                  <div className="slot-stats tabular-nums">
                    <span>الوقت: {formatPlaytime(s.playtimeSec)}</span>
                    <span>·</span>
                    <span>الزعماء: {s.bossesCount}/{s.totalBosses}</span>
                    <span>·</span>
                    <span>المهام: {s.questsDone}/{s.totalQuests}</span>
                    <span>·</span>
                    <span>الوفيات: {s.deaths}</span>
                    {s.ending && (
                      <>
                        <span>·</span>
                        <span className="slot-ending">
                          {ENDINGS[s.ending]?.labelShort ?? s.ending}
                        </span>
                      </>
                    )}
                    <div className="slot-date">آخر حفظ: {formatSavedDate(s.updatedAt)}</div>
                  </div>
                ) : (
                  <div className="slot-stats">لا توجد بيانات محفوظة في هذه الخانة</div>
                )}
              </div>

              <div className="slot-actions">
                {mode === 'new' ? (
                  s.exists && confirmOverwrite === s.slot ? (
                    <>
                      <button
                        type="button"
                        className="menu-btn menu-btn-danger compact"
                        onClick={() => onStartNewInSlot(s.slot)}
                      >
                        تأكيد الاستبدال
                      </button>
                      <button
                        type="button"
                        className="ghost-btn compact"
                        onClick={() => onRequestOverwrite(null)}
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="menu-btn menu-btn-primary compact"
                      onClick={() => (s.exists ? onRequestOverwrite(s.slot) : onStartNewInSlot(s.slot))}
                    >
                      {s.exists ? 'استبدال' : 'ابدأ هنا'}
                    </button>
                  )
                ) : (
                  <>
                    <button
                      type="button"
                      className="menu-btn menu-btn-primary compact"
                      disabled={!s.exists}
                      onClick={() => onLoadSlot(s.slot)}
                    >
                      تحميل
                    </button>
                    {s.exists &&
                      (confirmDelete === s.slot ? (
                        <button
                          type="button"
                          className="menu-btn menu-btn-danger compact"
                          onClick={() => onRemoveSlot(s.slot)}
                        >
                          تأكيد الحذف
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="ghost-btn compact"
                          onClick={() => onRequestDelete(s.slot)}
                        >
                          حذف
                        </button>
                      ))}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
