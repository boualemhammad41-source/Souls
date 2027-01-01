interface GameHudProps {
  isVisible: boolean;
  fsActive: boolean;
}

export function GameHud({ isVisible, fsActive }: GameHudProps) {
  return (
    <div id="hud" className={isVisible ? '' : 'hud-hidden'}>
      <div id="v" />
      <div id="place" />
      <div id="hint">
        اليسار للحركة · اليمين للكاميرا · Esc للإيقاف · O للمهام · Y للتاريخ · F2 للتدريب
      </div>
      <div id="stick">
        <i />
      </div>
      <div id="st">
        <i />
      </div>
      <div id="oxy" hidden>
        <span id="oxylbl">الأكسجين</span>
        <div className="bar">
          <i id="oxyfill" style={{ background: '#4cd8ff', margin: 0 }} />
        </div>
      </div>
      <div id="me">
        <div className="bar hp-bar">
          <i id="hp" style={{ background: '#c1382e', margin: 0 }} />
        </div>
        <div className="bar po-bar">
          <i id="po" style={{ background: '#e0a03c' }} />
        </div>
        <div id="spHud" aria-label="رموز الأرواح">
          <span className="sp-glyph">鬼</span>
          <div className="sp-track">
            <i id="spFill" />
          </div>
          <b id="spCount">15/15</b>
          <small id="spBank">+25</small>
        </div>
        <div id="pstat" hidden />
        <div id="nbuff" hidden />
      </div>
      <div id="en" hidden>
        <div id="nm" />
        <div className="bar hp-bar">
          <i id="ehp" style={{ background: '#c1382e' }} />
        </div>
        <div className="bar po-bar">
          <i id="epo" style={{ background: '#e0a03c' }} />
        </div>
        <div id="eres" />
        <div id="estat" hidden />
      </div>
      <div id="msg" />
      <div id="peril" hidden>
        <span id="pkanji">危</span>
        <b id="plbl" />
        <small id="phint" />
        <div className="pbar">
          <i id="pfill" />
        </div>
      </div>
      <div id="ctr" hidden />
      <div id="sec" />
      <div id="res" />

      {/* Contextual world prompts */}
      <button id="act" type="button" hidden />
      <button id="up" type="button" hidden />
      <button id="talk" type="button" hidden>
        تحدّث
      </button>
      <button id="relic" type="button" hidden>
        الكنوز والذكريات
      </button>
      <div id="det" hidden>
        <b>▲</b> <span />
        <div className="bar">
          <i />
        </div>
      </div>

      {/* Modals managed by engine/uiModals */}
      <div id="tree" hidden>
        <header>
          <b />
          <button id="close" type="button">
            إغلاق
          </button>
        </header>
        <nav />
        <main />
      </div>

      <div id="prosth" hidden>
        <header>
          <b />
          <button id="prosthClose" type="button">
            إغلاق
          </button>
        </header>
        <div id="prosthRes" />
        <nav id="prosthNav" />
        <main id="prosthBody" />
      </div>

      <div id="qlog" hidden>
        <header>
          <b>سجل المهام والقرارات</b>
          <button id="qlogClose" type="button">
            إغلاق
          </button>
        </header>
        <nav id="qlogTabs" />
        <main id="qlogBody" />
      </div>

      <div id="lore" hidden>
        <header>
          <b>سجل الأساطير والتاريخ</b>
          <button id="loreClose" type="button">
            إغلاق
          </button>
        </header>
        <nav id="loreTabs" />
        <main id="loreBody" />
      </div>

      <div id="dojoBar" hidden>
        <div className="dojo-bar-main">
          <b id="dojoBarTitle" />
          <span id="dojoBarMeta" />
        </div>
        <div id="dojoPatBtns" hidden>
          <button type="button" data-pat="free">عام</button>
          <button type="button" data-pat="parry">صدّ</button>
          <button type="button" data-pat="mikiri">طعنات</button>
          <button type="button" data-pat="sweep">مسح</button>
          <button type="button" data-pat="lightning">برق</button>
        </div>
        <div className="dojo-bar-act">
          <button id="dojoRetry" type="button">إعادة</button>
          <button id="dojoExit" type="button">خروج</button>
        </div>
      </div>

      <div id="dojo" hidden>
        <header>
          <b>قاعة التدريب والانعكاسات</b>
          <button id="dojoClose" type="button">
            إغلاق
          </button>
        </header>
        <nav id="dojoTabs" />
        <main id="dojoBody" />
      </div>

      <div id="trk" hidden>
        <b />
        <span />
        <div>
          <i>▲</i> <em />
        </div>
      </div>

      <div id="dlg" hidden>
        <b />
        <p />
        <nav />
      </div>

      <canvas id="mini" width="192" height="192" />
      <button
        id="mapLegendBtn"
        type="button"
        aria-label="دليل علامات الخريطة"
        title="دليل علامات الخريطة"
      >
        ؟
      </button>

      <div id="map" hidden>
        <header>
          <b>خريطة الوادي</b>
          <span>
            <button id="mapLegendBigBtn" type="button">
              دليل العلامات
            </button>{' '}
            <button id="pin" type="button">
              ضع علامة
            </button>{' '}
            <button id="mx" type="button">
              إغلاق
            </button>
          </span>
        </header>
        <canvas id="big" />
        <p />
        <button id="go" type="button" hidden>
          انتقل إلى المعبد
        </button>
      </div>

      <div id="mapLegend" hidden role="dialog" aria-modal="true" aria-labelledby="mapLegendTitle">
        <div className="mleg-card">
          <header className="mleg-header">
            <b id="mapLegendTitle">دليل علامات الخريطة</b>
            <button id="mapLegendClose" type="button">
              إغلاق
            </button>
          </header>
          <p className="mleg-sub">لكل علامة شكل ولون مستقل لتمييزها بسرعة على الخريطة المصغّرة والكاملة.</p>
          <nav id="mapLegendTabs" className="mleg-tabs" aria-label="تصفية العلامات" />
          <div id="mapLegendBody" className="mleg-grid" />
        </div>
      </div>

      <div id="loot" hidden>
        <h2 />
        <div />
        <nav />
      </div>

      {/* Clean Top-Right Utility Controls */}
      <div id="topUtils">
        <button id="fsBtn" className="util-btn" type="button" aria-label="ملء الشاشة" title="ملء الشاشة">
          {fsActive ? 'تصغير' : 'ملء الشاشة'}
        </button>
        <button id="sideToggle" className="util-btn" type="button" aria-label="القائمة السريعة">
          الأقسام
        </button>
        <button id="pauseBtn" className="util-btn util-accent" type="button" aria-label="إيقاف مؤقت">
          إيقاف
        </button>
      </div>

      {/* Collapsible Quick Dock (hidden cleanly until toggled) */}
      <div id="sideBtns">
        <button id="sk" type="button">
          الشخصية
        </button>
        <button id="bagb" type="button">
          الحقيبة
        </button>
        <button id="qlogb" type="button">
          المهام
        </button>
        <button id="loreb" type="button">
          التاريخ
        </button>
        <button id="artb" type="button">
          التقنيات
        </button>
        <button id="prosthBtn" type="button">
          الأدوات
        </button>
        <button id="dojob" type="button">
          التدريب
        </button>
      </div>

      {/* Keep hidden legacy nodes for engine bindings without cluttering UI */}
      <button id="q" className="top" type="button" hidden>
        الجودة
      </button>
      <button id="opt" className="top" type="button" hidden>
        الأزرار
      </button>
      <div id="panel" hidden>
        <label>
          الحجم <input id="sz" type="range" min="44" max="84" defaultValue="58" />
        </label>
        <label>
          الشفافية <input id="op" type="range" min="30" max="100" defaultValue="88" />
        </label>
        <button id="wipe" type="button">
          مسح التقدم
        </button>
      </div>

      {/* Death & Retry Overlay */}
      <div id="death" hidden>
        <h2>死</h2>
        <p />
        <nav />
      </div>

      {/* Ergonomic Bottom-Right Touch Action Cluster */}
      <button id="light" className="btn-primary" type="button" title="هجوم بسيف كوسابيمارو (J)">
        هجوم
      </button>
      <button id="heavy" className="btn-primary" type="button" title="ضربة ثقيلة / رد صاعقة / ضربة مضادة (K)">
        ثقيل
      </button>
      <button id="block" className="btn-primary" type="button" title="صدّ متتابع بكوسابيمارو (L)">
        صد
      </button>
      <button id="dodge" className="btn-move" type="button">
        مراوغة
      </button>
      <button id="jump" className="btn-move" type="button">
        قفز
      </button>
      <button id="sneak" className="btn-tact" type="button">
        انحناء
      </button>
      <button id="run" className="btn-tact" type="button">
        اندفاع
      </button>
      <button id="lock" className="btn-tact" type="button">
        قفل
      </button>
      <button id="kill" className="btn-ctx-kill" type="button" hidden>
        اغتيال
      </button>
      <button id="heal" className="btn-tact" type="button">
        قرعة
      </button>
      <button id="grap" className="btn-ctx" type="button" hidden>
        خطاف
      </button>
      <button id="tool" className="btn-tool" type="button" />
      <button id="swap" className="btn-tact" type="button">
        بدّل
      </button>
      <button id="art" className="btn-art" type="button" />
      <button id="artSwap" className="btn-tact" type="button" hidden>
        تقنية+
      </button>
      <button id="ninSwap" className="btn-nin" type="button" hidden title="تبديل تقنية النينجوتسو (6)" />
      <button id="item" className="btn-tact" type="button" />
    </div>
  );
}
