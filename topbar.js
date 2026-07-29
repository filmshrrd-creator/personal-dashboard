// =============================================================
// Persistent dashboard top bar + cross-device cloud sync.
// Drop this on any page with:
//     <script src="topbar.js" defer></script>
// It self-injects HTML + CSS, reads progress from the same
// localStorage keys the dashboard's tabs already use, and — since
// this is the one script every page shares — it also owns the
// Supabase sync engine for goals, uni applications, and the daily
// stack/water tracker so a change on one device shows up on every
// other device within about a second. See SYNC_BUCKETS below for
// which localStorage keys belong to which synced group.
// =============================================================
(function () {
  'use strict';

  // -------- Supabase config (same project as the rest of the dashboard) --------
  // For your audience's standalone, replace these with placeholders
  // and have them paste their own values, just like the other pages.
  const SUPABASE_URL = 'https://hrofljasvihernlsuqwm.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_Tv3TanR_-N0b3GFdbbgdzQ_14w9kqTl';

  // -------- CSS --------
  const css = `

*, *::before, *::after { box-sizing: border-box; }

.kairos-sidebar {
  position: fixed; top: 0; left: 0; bottom: 0; z-index: 50;
  width: 240px;
  display: flex; flex-direction: column;
  padding: 20px 14px;
  background: rgba(10, 10, 12, 0.94);
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  overflow-y: auto;
  font-family: "Onest", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}
.kairos-wordmark {
  font-family: "JetBrains Mono", "Fira Code", "Cascadia Code", "Courier New", monospace;
  font-size: 15px; font-weight: 700;
  letter-spacing: 0.04em;
  color: #FF8C42;
  padding: 6px 10px 20px;
  -webkit-tap-highlight-color: transparent;
  text-decoration: none;
  display: block;
}
.kairos-wordmark-underscore { color: rgba(255, 140, 66, 0.5); }

.kairos-nav { display: flex; flex-direction: column; gap: 2px; flex: 1; }

.kairos-nav-item, .kairos-nav-group {
  display: flex; align-items: center; gap: 8px;
  width: 100%;
  padding: 9px 10px;
  border: none; background: none; cursor: pointer;
  font-family: "JetBrains Mono", "Fira Code", "Cascadia Code", "Courier New", monospace;
  font-size: 11.5px; font-weight: 700;
  letter-spacing: 0.12em; text-transform: uppercase;
  color: rgba(255, 255, 255, 0.5);
  text-decoration: none;
  border-radius: 8px;
  transition: background 0.15s, color 0.15s;
  -webkit-tap-highlight-color: transparent;
}
.kairos-nav-item:hover, .kairos-nav-group:hover {
  background: rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.85);
}
.kairos-nav-item[data-active="true"] {
  background: rgba(255, 109, 0, 0.10);
  color: #FF6D00;
}
.kairos-nav-dot {
  width: 5px; height: 5px; border-radius: 50%;
  background: currentColor; opacity: 0.6; flex-shrink: 0;
}
.kairos-nav-item[data-active="true"] .kairos-nav-dot { opacity: 1; }
.kairos-nav-count {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  opacity: 0.8;
}

.kairos-nav-caret {
  display: inline-block;
  font-size: 9px;
  transition: transform 0.15s;
  flex-shrink: 0;
}
.kairos-nav-group[aria-expanded="true"] .kairos-nav-caret { transform: rotate(90deg); }

.kairos-nav-subitems {
  display: flex; flex-direction: column; gap: 1px;
  padding-left: 20px;
  overflow: hidden;
  max-height: 0;
  transition: max-height 0.2s ease;
}
.kairos-nav-subitems.open { max-height: 240px; }
.kairos-nav-subitem {
  display: flex; align-items: center; gap: 8px;
  padding: 7px 10px;
  font-family: "Onest", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 12.5px; font-weight: 500;
  color: rgba(255, 255, 255, 0.45);
  text-decoration: none;
  border-radius: 7px;
  transition: background 0.15s, color 0.15s;
}
.kairos-nav-subitem:hover { background: rgba(255, 255, 255, 0.04); color: rgba(255, 255, 255, 0.8); }
.kairos-nav-subitem[data-active="true"] { color: #FF6D00; background: rgba(255, 109, 0, 0.08); }
.kairos-nav-subitem .kairos-nav-count { font-family: "JetBrains Mono", monospace; font-size: 10.5px; }

.kairos-sidebar-footer { padding-top: 12px; margin-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.06); }
.kairos-water-quickadd {
  display: flex; align-items: center; gap: 8px;
  width: 100%;
  padding: 9px 10px;
  border: 1px solid rgba(125, 211, 252, 0.16);
  background: rgba(125, 211, 252, 0.06);
  border-radius: 8px;
  cursor: pointer;
  font-family: "JetBrains Mono", monospace;
  font-size: 11.5px; font-weight: 700;
  letter-spacing: 0.1em; text-transform: uppercase;
  color: rgba(255, 255, 255, 0.75);
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s;
}
.kairos-water-quickadd:hover { background: rgba(125, 211, 252, 0.12); }
.kairos-water-quickadd.flash, .kairos-mobile-water.flash { background: rgba(125, 211, 252, 0.28); }
.kairos-water-quickadd .kairos-pill-dot, .kairos-mobile-water .kairos-pill-dot { width: 6px; height: 6px; border-radius: 50%; background: #7DD3FC; flex-shrink: 0; }
.kairos-water-plus {
  margin-left: auto;
  width: 18px; height: 18px;
  display: flex; align-items: center; justify-content: center;
  border-radius: 5px;
  background: rgba(125, 211, 252, 0.18);
  font-size: 13px; font-weight: 700;
  color: #fff;
}

body.has-kairos-sidebar { padding-left: 240px; }

/* -------- Mobile: bottom bar + slide-up sheet, replaces the sidebar -------- */
.kairos-mobile-bar {
  display: none;
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 50;
  align-items: center; justify-content: space-between;
  padding: 10px 16px max(10px, env(safe-area-inset-bottom));
  background: rgba(10, 10, 12, 0.96);
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(20px);
  font-family: "JetBrains Mono", monospace;
}
.kairos-mobile-home {
  display: flex; align-items: center; gap: 8px;
  min-height: 44px; padding: 6px 10px;
  color: #FF8C42;
  font-size: 12px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase;
  text-decoration: none;
}
.kairos-mobile-water {
  display: flex; align-items: center; gap: 6px;
  min-height: 44px; padding: 6px 12px;
  border: 1px solid rgba(125, 211, 252, 0.16);
  background: rgba(125, 211, 252, 0.08);
  border-radius: 10px;
  color: #fff; font-size: 12px; font-weight: 700;
  cursor: pointer;
}
.kairos-mobile-menu-btn {
  display: flex; align-items: center; gap: 6px;
  min-height: 44px; padding: 6px 14px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 10px;
  color: #fff; font-size: 12px; font-weight: 700;
  letter-spacing: 0.08em; text-transform: uppercase;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.kairos-mobile-sheet {
  display: none;
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 60;
  max-height: 75vh; overflow-y: auto;
  padding: 10px 10px max(20px, env(safe-area-inset-bottom));
  background: rgba(10, 10, 12, 0.98);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px 18px 0 0;
  backdrop-filter: blur(24px);
}
.kairos-mobile-sheet.open { display: block; }
.kairos-mobile-sheet-heading {
  font-family: "JetBrains Mono", monospace;
  font-size: 10.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;
  color: rgba(255, 255, 255, 0.35);
  padding: 14px 12px 6px;
}
.kairos-mobile-sheet-row {
  display: flex; align-items: center; gap: 10px;
  min-height: 46px; padding: 8px 12px;
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  font-family: "Onest", sans-serif;
  font-size: 14px; font-weight: 500;
  border-radius: 9px;
}
.kairos-mobile-sheet-row:hover { background: rgba(255, 255, 255, 0.05); }
.kairos-mobile-sheet-row[data-active="true"] { color: #FF6D00; background: rgba(255, 109, 0, 0.08); }
.kairos-mobile-sheet-row .kairos-nav-count {
  margin-left: auto; font-family: "JetBrains Mono", monospace; font-size: 11px; opacity: 0.7;
}

@media (max-width: 860px) {
  .kairos-sidebar { display: none; }
  .kairos-mobile-bar { display: flex; }
  body.has-kairos-sidebar { padding-left: 0; }
  body.has-kairos-bottom-nav { padding-bottom: 76px; }
}

/* -------- Global mobile lockdown (unchanged behavior from before) -------- */
html, body { -webkit-text-size-adjust: 100%; }
@media (max-width: 768px) {
  html { touch-action: pan-y; }
  ::-webkit-scrollbar { width: 0; height: 0; display: none; }
  html, body { scrollbar-width: none; -ms-overflow-style: none; }
}
.modal-bg, .modal, .po-modal-bg, .po-modal, .wt-overlay, .wt-viewer {
  overscroll-behavior: contain;
}
body.topbar-modal-open { overflow: hidden; touch-action: none; }
@media (max-width: 480px) {
  .modal-bg, .po-modal-bg {
    padding: 0 !important;
    align-items: stretch !important;
    justify-content: stretch !important;
  }
  .modal, .po-modal {
    width: 100% !important;
    max-width: 100% !important;
    max-height: 100vh !important;
    height: 100vh !important;
    border-radius: 0 !important;
    padding-top: max(20px, env(safe-area-inset-top)) !important;
    padding-bottom: max(28px, env(safe-area-inset-bottom)) !important;
    overflow-y: auto !important;
    overscroll-behavior: contain;
  }
}
`;

  // -------- HTML --------
  // Persistent sidebar (desktop) + bottom bar/sheet (mobile). Both are
  // injected on every page since this script is shared; only pages that
  // exist today are linked — future stages add more sub-items here.
  const html = `
<aside class="kairos-sidebar" id="kairosSidebar" aria-label="Kairos navigation">
  <a href="index.html" class="kairos-wordmark">KAIROS<span class="kairos-wordmark-underscore">_</span></a>
  <nav class="kairos-nav">
    <a href="index.html" class="kairos-nav-item" data-page="index.html">
      <span class="kairos-nav-dot"></span> HOME
      <span class="kairos-nav-count" id="topbarGoalsCount">—/—</span>
    </a>

    <button type="button" class="kairos-nav-group" data-group="school" aria-expanded="true">
      <span class="kairos-nav-caret">▸</span> SCHOOL
    </button>
    <div class="kairos-nav-subitems open" data-group-panel="school">
      <a href="uni.html" class="kairos-nav-subitem" data-page="uni.html">
        Uni Applications
        <span class="kairos-nav-count" id="topbarUniCount">—/—</span>
      </a>
    </div>

    <button type="button" class="kairos-nav-group" data-group="health" aria-expanded="true">
      <span class="kairos-nav-caret">▸</span> HEALTH
    </button>
    <div class="kairos-nav-subitems open" data-group-panel="health">
      <a href="health.html" class="kairos-nav-subitem" data-page="health.html">
        Daily Stack
        <span class="kairos-nav-count" id="topbarStackCount">—/—</span>
      </a>
      <a href="po-water.html" class="kairos-nav-subitem" data-page="po-water.html">Water</a>
      <a href="gym.html" class="kairos-nav-subitem" data-page="gym.html">Gym</a>
    </div>

    <a href="finance.html" class="kairos-nav-item" data-page="finance.html">
      <span class="kairos-nav-dot"></span> FINANCE
    </a>
  </nav>
  <div class="kairos-sidebar-footer">
    <button type="button" class="kairos-water-quickadd" id="topbarWaterAdd" aria-label="Log one drink">
      <span class="kairos-pill-dot"></span> Water <span id="topbarWaterCountFooter">—/—</span>
      <span class="kairos-water-plus">+</span>
    </button>
  </div>
</aside>

<header class="kairos-mobile-bar" id="kairosMobileBar">
  <a href="index.html" class="kairos-mobile-home">KAIROS_</a>
  <button type="button" class="kairos-mobile-water" id="kairosMobileWaterAdd" aria-label="Log one drink">
    <span class="kairos-pill-dot"></span> +1
  </button>
  <button type="button" class="kairos-mobile-menu-btn" id="kairosMobileMenuBtn" aria-haspopup="true" aria-expanded="false">
    Menu
  </button>
</header>

<div class="kairos-mobile-sheet" id="kairosMobileSheet" role="menu">
  <a href="index.html" class="kairos-mobile-sheet-row" data-page="index.html">
    Home <span class="kairos-nav-count" id="topbarGoalsCountMobile">—/—</span>
  </a>
  <div class="kairos-mobile-sheet-heading">School</div>
  <a href="uni.html" class="kairos-mobile-sheet-row" data-page="uni.html">
    Uni Applications <span class="kairos-nav-count" id="topbarUniCountMobile">—/—</span>
  </a>
  <div class="kairos-mobile-sheet-heading">Health</div>
  <a href="health.html" class="kairos-mobile-sheet-row" data-page="health.html">
    Daily Stack <span class="kairos-nav-count" id="topbarStackCountMobile">—/—</span>
  </a>
  <a href="po-water.html" class="kairos-mobile-sheet-row" data-page="po-water.html">Water</a>
  <a href="gym.html" class="kairos-mobile-sheet-row" data-page="gym.html">Gym</a>
  <div class="kairos-mobile-sheet-heading">Finance</div>
  <a href="finance.html" class="kairos-mobile-sheet-row" data-page="finance.html">Finance</a>
</div>
`;

  function injectStyleAndHTML() {
    if (document.getElementById('kairosSidebar')) return; // already injected
    const style = document.createElement('style');
    style.id = 'topbar-style';
    style.textContent = css;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.innerHTML = html.trim();
    // html contains multiple top-level nodes (sidebar, mobile bar, mobile
    // sheet) — insert each at the very start of body, preserving order.
    Array.from(wrap.children).reverse().forEach((node) => {
      document.body.insertBefore(node, document.body.firstChild);
    });
    document.body.classList.add('has-kairos-sidebar', 'has-kairos-bottom-nav');
  }

  function markActivePage() {
    let path = window.location.pathname.split('/').pop();
    if (!path) path = 'index.html';
    document.querySelectorAll('[data-page]').forEach((el) => {
      el.dataset.active = el.getAttribute('data-page') === path ? 'true' : 'false';
    });
  }

  function wireGroupToggles() {
    document.querySelectorAll('.kairos-nav-group').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-group');
        const panel = document.querySelector('.kairos-nav-subitems[data-group-panel="' + key + '"]');
        const willOpen = !panel.classList.contains('open');
        panel.classList.toggle('open', willOpen);
        btn.setAttribute('aria-expanded', String(willOpen));
        try {
          const state = JSON.parse(localStorage.getItem('kairos:sidebar-groups') || '{}');
          state[key] = willOpen;
          localStorage.setItem('kairos:sidebar-groups', JSON.stringify(state));
        } catch (e) {}
      });
    });
    // Restore persisted open/closed state (defaults to open, matching the
    // markup's initial `open`/aria-expanded="true").
    try {
      const state = JSON.parse(localStorage.getItem('kairos:sidebar-groups') || '{}');
      Object.keys(state).forEach((key) => {
        const btn = document.querySelector('.kairos-nav-group[data-group="' + key + '"]');
        const panel = document.querySelector('.kairos-nav-subitems[data-group-panel="' + key + '"]');
        if (!btn || !panel) return;
        panel.classList.toggle('open', state[key]);
        btn.setAttribute('aria-expanded', String(state[key]));
      });
    } catch (e) {}
  }

  function wireMobileSheet() {
    const menuBtn = document.getElementById('kairosMobileMenuBtn');
    const sheet = document.getElementById('kairosMobileSheet');
    if (!menuBtn || !sheet) return;

    function close() {
      sheet.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
    function toggle() {
      const willOpen = !sheet.classList.contains('open');
      sheet.classList.toggle('open', willOpen);
      menuBtn.setAttribute('aria-expanded', String(willOpen));
    }

    menuBtn.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
    document.addEventListener('click', (e) => {
      if (!sheet.contains(e.target) && e.target !== menuBtn) close();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  // -------- Active-date helpers (match the goals page 6 AM rollover) --------
  function activeDateKey() {
    const now = new Date();
    const d = new Date(now);
    if (now.getHours() < 6) d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }
  function calendarDateKey() {
    const d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  // -------- Read progress from localStorage --------
  function getGoalsProgress() {
    const key = 'goals:' + activeDateKey();
    let goals = [];
    try { goals = JSON.parse(localStorage.getItem(key)) || []; } catch (e) {}
    const total = Array.isArray(goals) ? goals.length : 0;
    const done = total ? goals.filter(g => g && g.done).length : 0;
    return { done, total };
  }

  function getStackProgress() {
    let items = [];
    try { items = JSON.parse(localStorage.getItem('stack:items')) || []; } catch (e) {}
    let taken = {};
    try { taken = JSON.parse(localStorage.getItem('stack:taken:' + activeDateKey())) || {}; } catch (e) {}
    const total = Array.isArray(items) ? items.length : 0;
    const done = total ? items.filter(i => i && taken[i.id]).length : 0;
    return { done, total };
  }

  function getWaterProgress() {
    let state = null;
    try { state = JSON.parse(localStorage.getItem('po_water_v1')); } catch (e) {}
    if (!state) return { done: 0, total: 0 };
    const todayKey = calendarDateKey();
    const done = (state.logs || {})[todayKey] || 0;
    const p = state.profile || { weightKg: 75 };
    const wKg = state.weightUnit === 'lb' ? (p.weightKg || 0) / 2.20462 : (p.weightKg || 0);
    const base = wKg * 35;
    const exercise = (p.activityHrsPerWeek || 0) / 7 * 500;
    const caffeine = Math.max(0, (state.caffeineMgPerDay || 0) - 200) * 1.5;
    const subs = (state.substances || []).reduce((s, x) => {
      const dose = (x && x.dose != null ? x.dose : (x && x.defaultDose)) || 0;
      return s + Math.max(0, dose * ((x && x.mlPerUnit) || 0));
    }, 0);
    let adjust = 0;
    if (p.sex === 'm') adjust += 200;
    if ((p.age || 0) >= 50) adjust += 100;
    const totalMl = base + exercise + caffeine + subs + adjust;
    let unitVol;
    if (state.unit === 'glass') unitVol = state.glassMl || 250;
    else if (state.unit === 'oz') unitVol = 30;
    else if (state.unit === 'ml') unitVol = 1;
    else unitVol = state.bottleMl || 500;
    const total = Math.max(1, Math.ceil(totalMl / unitVol));
    return { done, total };
  }

  function getUniProgress() {
    let apps = [];
    try { apps = JSON.parse(localStorage.getItem('uni:apps')) || []; } catch (e) {}
    const total = Array.isArray(apps) ? apps.length : 0;
    const SUBMITTED_STATUSES = ['applied', 'interview', 'offer', 'accepted', 'rejected'];
    const done = total ? apps.filter(a => a && SUBMITTED_STATUSES.indexOf(a.status) >= 0).length : 0;
    return { done, total };
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function render() {
    if (!document.getElementById('kairosSidebar')) return; // not injected yet

    const g = getGoalsProgress();
    const s = getStackProgress();
    const w = getWaterProgress();
    const u = getUniProgress();

    const goalsText = g.total ? g.done + '/' + g.total : '0/0';
    const stackText = s.total ? s.done + '/' + s.total : '0/0';
    const waterText = w.total ? w.done + '/' + w.total : '0/0';
    const uniText = u.total ? u.done + '/' + u.total : '0/0';

    setText('topbarGoalsCount', goalsText);
    setText('topbarGoalsCountMobile', goalsText);
    setText('topbarStackCount', stackText);
    setText('topbarStackCountMobile', stackText);
    setText('topbarWaterCountFooter', waterText);
    setText('topbarUniCount', uniText);
    setText('topbarUniCountMobile', uniText);
  }

  // -------- Water +1 (works from any page) --------
  function defaultWaterState() {
    return {
      unit: 'bottle', bottleMl: 500, glassMl: 250, weightUnit: 'kg',
      profile: { weightKg: 75, age: 25, sex: 'm', activityHrsPerWeek: 5 },
      caffeineMgPerDay: 200, substances: [], logs: {}
    };
  }

  function addWater() {
    let state = null;
    try { state = JSON.parse(localStorage.getItem('po_water_v1')); } catch (e) {}
    if (!state || typeof state !== 'object') state = defaultWaterState();
    state.logs = state.logs || {};
    const k = calendarDateKey();
    state.logs[k] = (state.logs[k] || 0) + 1;
    // Goes through the wrapped localStorage.setItem below, which
    // schedules a cloud push automatically — no bespoke push call needed.
    try { localStorage.setItem('po_water_v1', JSON.stringify(state)); } catch (e) {}
    render();

    ['topbarWaterAdd', 'kairosMobileWaterAdd'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 220);
    });
  }

  // -------- Cloud sync (Supabase) --------
  // Mirrors groups of localStorage keys ("buckets") to one row each in
  // the public.app_state table so every device stays in sync within
  // about a second. Falls back to local-only, silently, if credentials
  // are left as placeholders or the network is unreachable — nothing
  // here can ever block a write to localStorage itself.
  const SYNC_BUCKETS = [
    { key: 'goals',  match: k => k.indexOf('goals:') === 0 || k === 'goal_streak_v1' || k === 'kairos:inbox' },
    { key: 'uni',    match: k => k === 'uni:apps' || k === 'uni:dates' },
    { key: 'health', match: k => k.indexOf('stack:taken:') === 0 ||
        k === 'stack:items' || k === 'stack:version' || k === 'stack:low' || k === 'po_water_v1' },
  ];
  function bucketFor(storageKey) {
    for (const b of SYNC_BUCKETS) { if (b.match(storageKey)) return b.key; }
    return null;
  }

  let syncClient = null;
  const pushTimers = {};
  const lastSyncedJson = {};
  let suppressSync = false;
  const pendingRemote = {};

  function isUserEditing() {
    const ae = document.activeElement;
    if (!ae) return false;
    const tag = ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (ae.getAttribute && ae.getAttribute('contenteditable') === 'true') return true;
    return false;
  }

  function collectBucket(bucketKey) {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && bucketFor(k) === bucketKey) {
        const v = localStorage.getItem(k);
        if (v == null) continue;
        try { out[k] = JSON.parse(v); } catch (e) {}
      }
    }
    return out;
  }

  // Wrap setItem/removeItem ONCE, globally — every page loads this
  // script first, so any write from any page's own code (or from the
  // water button above) is caught here without that page needing to
  // know sync exists.
  const origSetItem = localStorage.setItem.bind(localStorage);
  const origRemoveItem = localStorage.removeItem.bind(localStorage);
  localStorage.setItem = function (k, v) {
    origSetItem(k, v);
    if (!suppressSync) {
      try { const b = bucketFor(k); if (b) schedulePush(b); } catch (e) {}
    }
  };
  localStorage.removeItem = function (k) {
    origRemoveItem(k);
    if (!suppressSync) {
      try { const b = bucketFor(k); if (b) schedulePush(b); } catch (e) {}
    }
  };

  function applyRemoteBucket(bucketKey, remote) {
    if (!remote || typeof remote !== 'object') return false;
    suppressSync = true;
    let changed = false;
    try {
      for (const k of Object.keys(remote)) {
        const incoming = JSON.stringify(remote[k]);
        if (localStorage.getItem(k) !== incoming) { origSetItem(k, incoming); changed = true; }
      }
      // Anything locally in this bucket that the remote no longer has
      // (e.g. deleted on another device) gets removed here too.
      const localKeysInBucket = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && bucketFor(k) === bucketKey) localKeysInBucket.push(k);
      }
      for (const k of localKeysInBucket) {
        if (!(k in remote)) { origRemoveItem(k); changed = true; }
      }
    } finally {
      suppressSync = false;
    }
    if (changed) {
      // Pages listen for this to re-run their own render/reload logic —
      // topbar.js doesn't know each page's internals, so it just announces.
      window.dispatchEvent(new CustomEvent('dashboard-sync', { detail: { bucket: bucketKey } }));
    }
    return changed;
  }

  function maybeApplyRemote(bucketKey, remote) {
    // Don't yank a field out from under someone mid-edit — queue it.
    if (isUserEditing()) { pendingRemote[bucketKey] = remote; return; }
    applyRemoteBucket(bucketKey, remote);
  }

  function applyPendingIfReady() {
    if (isUserEditing()) return;
    for (const bucketKey of Object.keys(pendingRemote)) {
      const r = pendingRemote[bucketKey];
      delete pendingRemote[bucketKey];
      applyRemoteBucket(bucketKey, r);
    }
  }

  async function pushBucketNow(bucketKey) {
    if (!syncClient) return;
    const state = collectBucket(bucketKey);
    const json = JSON.stringify(state);
    if (json === lastSyncedJson[bucketKey]) return;
    try {
      const { error } = await syncClient.from('app_state').upsert(
        { key: bucketKey, data: state, updated_at: new Date().toISOString() },
        { onConflict: 'key' }
      );
      if (!error) lastSyncedJson[bucketKey] = json;
    } catch (e) {}
  }

  function schedulePush(bucketKey) {
    if (suppressSync) return;
    clearTimeout(pushTimers[bucketKey]);
    pushTimers[bucketKey] = setTimeout(() => pushBucketNow(bucketKey), 250);
  }

  // Backup push on unload via fetch keepalive so a fast navigation away
  // doesn't lose the latest change before the debounced push fires.
  function flushPushOnUnload() {
    if (!syncClient) return;
    for (const b of SYNC_BUCKETS) {
      const state = collectBucket(b.key);
      const json = JSON.stringify(state);
      if (json === lastSyncedJson[b.key]) continue;
      try {
        fetch(SUPABASE_URL + '/rest/v1/app_state?on_conflict=key', {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_KEY,
            'Authorization': 'Bearer ' + SUPABASE_KEY,
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates',
          },
          body: JSON.stringify({ key: b.key, data: state, updated_at: new Date().toISOString() }),
          keepalive: true,
        }).catch(() => {});
        lastSyncedJson[b.key] = json;
      } catch (e) {}
    }
  }

  // Initial sync: connect, pull each bucket's current remote state (or
  // push local state up if the bucket is empty remotely), then subscribe
  // to realtime updates so other devices' changes appear within ~1s.
  async function initCloudSync() {
    if (!window.supabase || !SUPABASE_URL || !SUPABASE_KEY) return;
    if (SUPABASE_URL.indexOf('PASTE-') === 0 || SUPABASE_KEY.indexOf('PASTE-') === 0) return;
    syncClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    for (const b of SYNC_BUCKETS) {
      try {
        const { data, error } = await syncClient
          .from('app_state').select('data').eq('key', b.key).maybeSingle();
        if (!error && data && data.data && Object.keys(data.data).length > 0) {
          lastSyncedJson[b.key] = JSON.stringify(data.data);
          maybeApplyRemote(b.key, data.data);
        } else if (Object.keys(collectBucket(b.key)).length > 0) {
          schedulePush(b.key);
        }
      } catch (e) {}

      syncClient.channel('app_state_' + b.key)
        .on('postgres_changes', {
          event: '*', schema: 'public', table: 'app_state', filter: 'key=eq.' + b.key,
        }, (payload) => {
          if (!payload.new || !payload.new.data) return;
          const incoming = JSON.stringify(payload.new.data);
          if (incoming === lastSyncedJson[b.key]) return; // echo of our own push
          lastSyncedJson[b.key] = incoming;
          maybeApplyRemote(b.key, payload.new.data);
        })
        .subscribe();
    }

    document.addEventListener('focusout', () => { setTimeout(applyPendingIfReady, 0); }, true);
    window.addEventListener('pagehide', flushPushOnUnload);
    window.addEventListener('beforeunload', flushPushOnUnload);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flushPushOnUnload(); });
  }

  // -------- Mobile lockdown helpers --------
  // Belt-and-suspenders zoom prevention — iOS Safari sometimes ignores
  // user-scalable=no, so we also kill the gesture events directly.
  function blockGesture(e) { e.preventDefault(); }
  function lockGestures() {
    document.addEventListener('gesturestart', blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    document.addEventListener('gestureend', blockGesture, { passive: false });
    // Also kill the iOS double-tap-to-zoom on any tap.
    let lastTouch = 0;
    document.addEventListener('touchend', (e) => {
      const now = Date.now();
      if (now - lastTouch <= 300) e.preventDefault();
      lastTouch = now;
    }, { passive: false });
  }

  // Watch every known modal-bg / overlay class — when any one of them
  // gets `.show` or `.is-open`, lock the body scroll. When the last
  // one closes, unlock.
  function startModalLock() {
    const MODAL_SELECTORS = [
      '.modal-bg', '.po-modal-bg', '.wt-overlay', '.wt-viewer', '.wt-cam'
    ];
    function anyOpen() {
      for (const sel of MODAL_SELECTORS) {
        const els = document.querySelectorAll(sel);
        for (const el of els) {
          if (el.classList.contains('show') || el.classList.contains('is-open')) {
            return true;
          }
        }
      }
      return false;
    }
    function sync() {
      document.body.classList.toggle('topbar-modal-open', anyOpen());
    }
    const observer = new MutationObserver(sync);
    // Observe class changes anywhere in body — modal toggles are rare so
    // a global subtree observer is cheap.
    observer.observe(document.body, {
      attributes: true, attributeFilter: ['class'], subtree: true
    });
    sync();
  }

  // -------- Boot --------
  function boot() {
    injectStyleAndHTML();
    const btn = document.getElementById('topbarWaterAdd');
    if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); addWater(); });
    const mobileBtn = document.getElementById('kairosMobileWaterAdd');
    if (mobileBtn) mobileBtn.addEventListener('click', (e) => { e.preventDefault(); addWater(); });
    markActivePage();
    wireGroupToggles();
    wireMobileSheet();
    render();
    lockGestures();
    startModalLock();
    initCloudSync();

    // Re-render when localStorage changes from another tab/window, when a
    // cloud sync just landed, or when the page becomes visible again.
    window.addEventListener('storage', render);
    window.addEventListener('dashboard-sync', render);
    window.addEventListener('focus', render);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

    // Periodic refresh so counts stay current after midnight rollover etc.
    setInterval(render, 30 * 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
