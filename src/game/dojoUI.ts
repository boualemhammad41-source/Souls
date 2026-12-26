import { SaveState } from './narrative';
import {
  TRAINING_DRILLS,
  REMATCH_BOSSES,
  GAUNTLETS,
  TrainingDrillDef,
  GauntletDef,
  ensureTraining,
  isBossUnlockedForRematch,
  isGauntletUnlocked,
  formatArenaTime,
  gradeForTime,
} from './training';

export type DojoTab = 'training' | 'rematch' | 'gauntlet' | 'records';

export interface DojoUIBridge {
  sv: SaveState;
  $: (id: string) => HTMLElement;
  setPaused: (v: boolean) => void;
  closeAllPanels: () => void;
  startFreeSpar: () => void;
  startDrill: (drill: TrainingDrillDef) => void;
  startRematch: (bossId: string) => void;
  startGauntlet: (gauntlet: GauntletDef) => void;
}

export function createDojoUI(ctx: DojoUIBridge) {
  const { sv, $, setPaused, closeAllPanels } = ctx;
  let activeTab: DojoTab = 'training';

  function openDojo(show: boolean, tab?: DojoTab) {
    if (tab) activeTab = tab;
    if (!show) {
      $('dojo').hidden = true;
      setPaused(false);
      return;
    }
    closeAllPanels();
    setPaused(true);
    $('dojo').hidden = false;
    render();
  }

  function render() {
    const tr = ensureTraining(sv);
    const nav = $('dojoTabs');
    const body = $('dojoBody');
    nav.innerHTML = '';
    body.innerHTML = '';

    const tabs: [DojoTab, string][] = [
      ['training', 'التدريب'],
      ['rematch', 'إعادة الزعماء'],
      ['gauntlet', 'سلسلة القوة'],
      ['records', 'السجلات'],
    ];

    for (const [key, label] of tabs) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.className = key === activeTab ? 'on' : '';
      b.onclick = () => {
        activeTab = key;
        render();
      };
      nav.append(b);
    }

    if (activeTab === 'training') {
      const intro = document.createElement('div');
      intro.className = 'dojo-note';
      intro.innerHTML = `<b>قاعة التدريب المعزولة عن القصة</b><span>لا تخسر هنا الصحة أو رموز الأرواح أو الأدوات. جميع الدروس تمنحك مكافآت خاصة عند إكمالها لأول مرة.</span>`;
      body.append(intro);

      const sparCard = document.createElement('article');
      sparCard.className = 'dojo-card spar';
      sparCard.innerHTML = `
        <div class="dojo-icon">木</div>
        <div class="dojo-info">
          <h3>مبارزة حرة مع المعلّم هانبي</h3>
          <p>تدرّب بحرية بلا حدود مع إمكانية تبديل نمط هجوم المعلّم فورًا (عام · طعنات · مسح · برق) وأرواح غير محدودة.</p>
          <small>الصدّ المثالي: ${tr.totalParries} · ميكيري: ${tr.totalMikiri} · كسر المسح: ${tr.totalSweeps} · ارتداد البرق: ${tr.totalReversals}</small>
        </div>
      `;
      const sparBtn = document.createElement('button');
      sparBtn.type = 'button';
      sparBtn.className = 'dojo-act';
      sparBtn.textContent = 'ابدأ المبارزة';
      sparBtn.onclick = () => {
        $('dojo').hidden = true;
        ctx.startFreeSpar();
      };
      sparCard.append(sparBtn);
      body.append(sparCard);

      for (const drill of TRAINING_DRILLS) {
        const done = tr.completedDrills.includes(drill.id);
        const best = tr.drillBest[drill.id];
        const card = document.createElement('article');
        card.className = `dojo-card ${done ? 'done' : ''}`;
        card.innerHTML = `
          <div class="dojo-icon">${drill.icon}</div>
          <div class="dojo-info">
            <h3>${drill.name} <span class="dojo-badge">${done ? 'مكتمل ✓' : drill.tag}</span></h3>
            <p>${drill.desc}</p>
            <small class="dojo-hint">${drill.hint}</small>
            <small class="dojo-rew">المكافأة: ${drill.reward.label}${done ? ' (تم الاستلام)' : ''}${best !== undefined ? ` · أفضل زمن: ${formatArenaTime(best)} (${gradeForTime(best, drill.targetSec)})` : ''}</small>
          </div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dojo-act';
        btn.textContent = done ? 'إعادة التدريب' : 'ابدأ الدرس';
        btn.onclick = () => {
          $('dojo').hidden = true;
          ctx.startDrill(drill);
        };
        card.append(btn);
        body.append(card);
      }
    } else if (activeTab === 'rematch') {
      const intro = document.createElement('div');
      intro.className = 'dojo-note';
      intro.innerHTML = `<b>إعادة مواجهة الزعماء (Boss Rematch)</b><span>أعد تحدي أي زعيم هزمته في القصة بكامل صحتك وأرواحك، دون أي أثر على تقدم القصة أو الموت الرئيسي.</span>`;
      body.append(intro);

      for (const boss of REMATCH_BOSSES) {
        const unlocked = isBossUnlockedForRematch(sv, boss.id);
        const best = tr.rematchBest[boss.id];
        const wins = tr.rematchWins[boss.id] || 0;
        const card = document.createElement('article');
        card.className = `dojo-card ${unlocked ? '' : 'locked'}`;
        card.innerHTML = `
          <div class="dojo-icon">${boss.icon}</div>
          <div class="dojo-info">
            <h3>${boss.name} <span class="dojo-badge">${unlocked ? (wins > 0 ? `انتصارات: ${wins}` : 'مفتوح') : 'مقفل'}</span></h3>
            <p>${boss.title}</p>
            <small class="dojo-rew">${
              unlocked
                ? best !== undefined
                  ? `أفضل زمن: ${formatArenaTime(best)} · التقييم: ${gradeForTime(best, boss.targetSec)}`
                  : `الزمن القياسي للتقييم S: أقل من ${formatArenaTime(boss.targetSec * 0.78)}`
                : 'اهزمه في القصة الرئيسية لفتح إعادة المواجهة.'
            }</small>
          </div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dojo-act';
        btn.disabled = !unlocked;
        btn.textContent = unlocked ? 'خوض المواجهة' : 'مقفل';
        btn.onclick = () => {
          $('dojo').hidden = true;
          ctx.startRematch(boss.id);
        };
        card.append(btn);
        body.append(card);
      }
    } else if (activeTab === 'gauntlet') {
      const intro = document.createElement('div');
      intro.className = 'dojo-note';
      intro.innerHTML = `<b>سلسلة القوة (Gauntlet of Strength)</b><span>معارك متتالية ضد عدة زعماء مع شفاء كامل واستعادة رموز الأرواح بين كل جولة. تُمنح مكافآت نادرة عند الفوز بالسلسلة!</span>`;
      body.append(intro);

      for (const g of GAUNTLETS) {
        const unlocked = isGauntletUnlocked(sv, g);
        const done = tr.claimedRewards.includes(g.id);
        const best = tr.gauntletBest[g.id];
        const wins = tr.gauntletWins[g.id] || 0;
        const bossNames = g.bosses
          .map((id) => {
            const def = REMATCH_BOSSES.find((b) => b.id === id);
            const ok = isBossUnlockedForRematch(sv, id);
            return `${ok ? '✓' : '🔒'} ${def?.name || id}`;
          })
          .join(' ← ');
        const card = document.createElement('article');
        card.className = `dojo-card ${done ? 'done' : unlocked ? '' : 'locked'}`;
        card.innerHTML = `
          <div class="dojo-icon">${g.icon}</div>
          <div class="dojo-info">
            <h3>${g.name} <span class="dojo-badge">${done ? `مكتملة (${wins})` : unlocked ? 'متاحة' : 'مقفلة'}</span></h3>
            <p>${g.subtitle}</p>
            <small class="dojo-hint">الترتيب: ${bossNames}</small>
            <small class="dojo-rew">المكافأة: ${g.reward.label}${done ? ' (تم الاستلام)' : ''}${best !== undefined ? ` · أفضل زمن: ${formatArenaTime(best)} (${gradeForTime(best, g.targetSec)})` : ''}</small>
          </div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dojo-act';
        btn.disabled = !unlocked;
        btn.textContent = unlocked ? (done ? 'إعادة السلسلة' : 'بدء السلسلة') : 'مقفلة';
        btn.onclick = () => {
          $('dojo').hidden = true;
          ctx.startGauntlet(g);
        };
        card.append(btn);
        body.append(card);
      }
    } else {
      const totalRematchWins = Object.values(tr.rematchWins).reduce((a, b) => a + b, 0);
      const totalGauntletWins = Object.values(tr.gauntletWins).reduce((a, b) => a + b, 0);
      const unlockedBosses = REMATCH_BOSSES.filter((b) => isBossUnlockedForRematch(sv, b.id)).length;

      const summary = document.createElement('div');
      summary.className = 'dojo-stats-grid';
      summary.innerHTML = `
        <div><b>${tr.completedDrills.length}/${TRAINING_DRILLS.length}</b><span>دروس مكتملة</span></div>
        <div><b>${unlockedBosses}/${REMATCH_BOSSES.length}</b><span>زعماء مفتوحون</span></div>
        <div><b>${totalRematchWins}</b><span>انتصارات الإعادة</span></div>
        <div><b>${totalGauntletWins}</b><span>سلاسل مكتملة</span></div>
        <div><b>${tr.totalParries}</b><span>صدّ مثالي</span></div>
        <div><b>${tr.totalMikiri}</b><span>ميكيري ناجح</span></div>
        <div><b>${tr.totalSweeps}</b><span>كسر مسح</span></div>
        <div><b>${tr.totalReversals}</b><span>ارتداد برق</span></div>
      `;
      body.append(summary);

      const h1 = document.createElement('h4');
      h1.className = 'dojo-sub';
      h1.textContent = 'أفضل أزمنة إعادة الزعماء والسلاسل';
      body.append(h1);

      let anyRecord = false;
      for (const g of GAUNTLETS) {
        const best = tr.gauntletBest[g.id];
        if (best !== undefined) {
          anyRecord = true;
          const row = document.createElement('div');
          row.className = 'dojo-rec-row';
          row.innerHTML = `<span><b>سلسلة:</b> ${g.name}</span><em>${formatArenaTime(best)} · تقييم ${gradeForTime(best, g.targetSec)}</em>`;
          body.append(row);
        }
      }
      for (const b of REMATCH_BOSSES) {
        const best = tr.rematchBest[b.id];
        if (best !== undefined) {
          anyRecord = true;
          const row = document.createElement('div');
          row.className = 'dojo-rec-row';
          row.innerHTML = `<span>${b.name}</span><em>${formatArenaTime(best)} · تقييم ${gradeForTime(best, b.targetSec)}</em>`;
          body.append(row);
        }
      }
      for (const d of TRAINING_DRILLS) {
        const best = tr.drillBest[d.id];
        if (best !== undefined) {
          anyRecord = true;
          const row = document.createElement('div');
          row.className = 'dojo-rec-row';
          row.innerHTML = `<span><b>تدريب:</b> ${d.name}</span><em>${formatArenaTime(best)} · تقييم ${gradeForTime(best, d.targetSec)}</em>`;
          body.append(row);
        }
      }
      if (!anyRecord) {
        const empty = document.createElement('p');
        empty.className = 'dojo-empty';
        empty.textContent = 'لا توجد أرقام قياسية مسجلة بعد. ابدأ درسًا أو مواجهة لبدء تسجيل نتائجك!';
        body.append(empty);
      }
    }
  }

  return {
    openDojo,
    render,
  };
}
