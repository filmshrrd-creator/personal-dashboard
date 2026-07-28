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
.topbar {
  position: sticky; top: 0; z-index: 40;
  display: flex; align-items: center; gap: 8px;
  padding: max(10px, env(safe-area-inset-top)) 14px 10px;
  /* Fully opaque so each page's body background can't bleed through
     and tint the bar a different color. Matches the dashboard's base
     dark background so the bar feels continuous with the page chrome. */
  background: #0a0a0b;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
}

/* Home is the only always-visible destination pill — everything else
   lives behind "More" so the primary bar reads as 3 things, not 6. */
.topbar-home {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 8px 12px;
  border-radius: 11px;
  text-decoration: none;
  color: #FAFAFA;
  font-size: 13px; font-weight: 700;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s;
}
.topbar-home:hover { background: rgba(255, 255, 255, 0.05); }
.topbar-home-dot {
  width: 7px; height: 7px; border-radius: 50%;
  background: #6ee7b7; flex-shrink: 0;
}

.topbar-pill-dot {
  width: 7px; height: 7px; border-radius: 50%;
  background: #6ee7b7; flex-shrink: 0;
}
.warn .topbar-pill-dot { background: #fbbf24; }
.miss .topbar-pill-dot {
  background: #ff8a8a;
  animation: topbar-miss-pulse 1.6s ease-in-out infinite;
}
@keyframes topbar-miss-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.5); }
  50%      { box-shadow: 0 0 0 5px rgba(239, 68, 68, 0); }
}

.topbar-water-wrap {
  flex: 0 0 auto;
  display: flex;
}
.topbar-water-pill {
  min-width: 0;
  display: inline-flex; align-items: center; gap: 7px;
  padding: 8px 10px;
  background: rgba(125, 211, 252, 0.07);
  border: 1px solid rgba(125, 211, 252, 0.14);
  border-right: none;
  border-radius: 11px 0 0 11px;
  text-decoration: none;
  color: #FAFAFA;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s;
}
.topbar-water-pill:hover { background: rgba(125, 211, 252, 0.12); }
.topbar-water-pill .topbar-pill-dot { background: #7DD3FC; }
.topbar-pill-count {
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  font-size: 12px; font-weight: 700;
  color: #FAFAFA;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.topbar-water-add {
  flex: 0 0 auto;
  min-width: 44px; min-height: 44px;
  border: 1px solid rgba(125, 211, 252, 0.14);
  background: linear-gradient(180deg, rgba(125, 211, 252, 0.22), rgba(110, 231, 183, 0.22));
  color: #FFFFFF;
  font-family: inherit; font-size: 17px; font-weight: 700;
  cursor: pointer;
  border-radius: 0 11px 11px 0;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s, transform 0.10s;
}
.topbar-water-add:hover {
  background: linear-gradient(180deg, rgba(125, 211, 252, 0.34), rgba(110, 231, 183, 0.34));
}
.topbar-water-add:active { transform: scale(0.94); }
.topbar-water-add.flash {
  background: linear-gradient(180deg, rgba(125, 211, 252, 0.65), rgba(110, 231, 183, 0.65));
}

/* -------- More: everything else, tucked behind one trigger -------- */
.topbar-more-wrap { margin-left: auto; position: relative; flex: 0 0 auto; }
.topbar-more-btn {
  display: inline-flex; align-items: center; gap: 5px;
  min-height: 40px;
  padding: 8px 13px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 11px;
  color: #FAFAFA;
  font-family: inherit; font-size: 12.5px; font-weight: 700;
  letter-spacing: 0.02em;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s, border-color 0.15s;
}
.topbar-more-btn:hover { background: rgba(255, 255, 255, 0.07); }
.topbar-more-btn .topbar-more-caret { font-size: 9px; opacity: 0.6; transition: transform 0.15s; }
.topbar-more-btn[aria-expanded="true"] .topbar-more-caret { transform: rotate(180deg); }
.topbar-more-btn .topbar-more-badge {
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  font-size: 10.5px; font-weight: 700; color: #F2C063;
  background: rgba(242, 192, 99, 0.14);
  border-radius: 999px; padding: 1px 6px;
  display: none;
}
.topbar-more-btn.has-alert .topbar-more-badge { display: inline-block; }

.topbar-more-panel {
  position: absolute; top: calc(100% + 8px); right: 0;
  width: 240px;
  background: rgba(14, 14, 16, 0.98);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 6px;
  box-shadow: 0 20px 50px rgba(0,0,0,0.55);
  backdrop-filter: blur(20px);
  display: none;
  flex-direction: column;
  gap: 2px;
}
.topbar-more-panel.open { display: flex; }
.topbar-more-row {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 11px;
  border-radius: 9px;
  text-decoration: none;
  color: #FAFAFA;
  font-size: 13px; font-weight: 600;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.12s;
}
.topbar-more-row:hover { background: rgba(255, 255, 255, 0.06); }
.topbar-more-row-label { flex: 1; min-width: 0; }
.topbar-more-row-count {
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  font-size: 11px; font-weight: 700; color: rgba(255,255,255,0.55);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 480px) {
  /* Bottom tab bar on phones: fixed, thumb-reachable, large tap targets.
     Body gets bottom padding (below) so page content never sits under it. */
  .topbar {
    position: fixed; top: auto; bottom: 0; left: 0; right: 0;
    padding: 8px 12px max(8px, env(safe-area-inset-bottom));
    border-top: 1px solid rgba(255, 255, 255, 0.06);
    border-bottom: none;
    justify-content: space-between;
  }
  .topbar-home { padding: 6px 10px; min-height: 44px; }
  .topbar-water-pill { padding: 6px 9px; min-height: 44px; }
  .topbar-more-btn { min-height: 44px; }
  .topbar-more-panel { top: auto; bottom: calc(100% + 8px); right: 0; }
  body.has-topbar-bottom-nav { padding-bottom: 76px; }
}

/* === Global mobile lockdown ===
   1) Hide the right-side scrollbar on phones (iOS uses overlay scrollbars anyway).
   2) Stop iOS auto-text-size-adjust.
   3) touch-action: pan-y prevents pinch-zoom while still allowing vertical scroll.
   4) overscroll-behavior on every common modal class stops scroll chaining —
      scrolling inside a settings popup won't drag the page behind it.
   5) When body has .topbar-modal-open, the page can't scroll at all (locked).
*/
html, body {
  -webkit-text-size-adjust: 100%;
}
@media (max-width: 768px) {
  html { touch-action: pan-y; }
  ::-webkit-scrollbar { width: 0; height: 0; display: none; }
  html, body { scrollbar-width: none; -ms-overflow-style: none; }
}
.modal-bg, .modal, .po-modal-bg, .po-modal, .wt-overlay, .wt-viewer {
  overscroll-behavior: contain;
}
body.topbar-modal-open {
  overflow: hidden;
  touch-action: none;
}
/* On phones, blow the modals up to full screen and let them be the only
   scrolling element. Way less "is this scrolling the page or the modal?"
   confusion. */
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
  // Only Home + Water (the one frequent, fast action) sit in the primary
  // bar. Everything else (Goals detail, Stack, Gym, Finance, Uni) lives
  // behind "More" — progressive disclosure so the bar reads as 3 things
  // instead of 6 competing pills.
  const html = `
<header class="topbar" id="topbar" role="navigation" aria-label="Dashboard navigation">
  <a href="index.html" class="topbar-home" id="topbarHome">
    <span class="topbar-home-dot"></span>
    <span>Dashboard</span>
  </a>
  <div class="topbar-water-wrap">
    <a href="health.html#water" class="topbar-water-pill" id="topbarWater">
      <span class="topbar-pill-dot"></span>
      <span class="topbar-pill-count" id="topbarWaterCount">—/—</span>
    </a>
    <button class="topbar-water-add" id="topbarWaterAdd" aria-label="Log one drink" type="button">+</button>
  </div>
  <div class="topbar-more-wrap">
    <button class="topbar-more-btn" id="topbarMoreBtn" type="button" aria-haspopup="true" aria-expanded="false">
      <span>More</span>
      <span class="topbar-more-badge" id="topbarMoreBadge"></span>
      <span class="topbar-more-caret">▾</span>
    </button>
    <div class="topbar-more-panel" id="topbarMorePanel" role="menu">
      <a href="index.html" class="topbar-more-row" id="topbarGoals" role="menuitem">
        <span class="topbar-pill-dot"></span>
        <span class="topbar-more-row-label">Goals</span>
        <span class="topbar-more-row-count" id="topbarGoalsCount">—/—</span>
      </a>
      <a href="health.html" class="topbar-more-row" id="topbarStack" role="menuitem">
        <span class="topbar-pill-dot"></span>
        <span class="topbar-more-row-label">Daily Stack</span>
        <span class="topbar-more-row-count" id="topbarStackCount">—/—</span>
      </a>
      <a href="gym.html" class="topbar-more-row" id="topbarGym" role="menuitem">
        <span class="topbar-pill-dot"></span>
        <span class="topbar-more-row-label">Gym</span>
      </a>
      <a href="finance.html" class="topbar-more-row" id="topbarFinance" role="menuitem">
        <span class="topbar-pill-dot"></span>
        <span class="topbar-more-row-label">Finance</span>
      </a>
      <a href="uni.html" class="topbar-more-row" id="topbarUni" role="menuitem">
        <span class="topbar-pill-dot"></span>
        <span class="topbar-more-row-label">Uni Applications</span>
        <span class="topbar-more-row-count" id="topbarUniCount">—/—</span>
      </a>
    </div>
  </div>
</header>
`;

  function injectStyleAndHTML() {
    if (document.getElementById('topbar')) return; // already injected
    const style = document.createElement('style');
    style.id = 'topbar-style';
    style.textContent = css;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.innerHTML = html.trim();
    document.body.insertBefore(wrap.firstChild, document.body.firstChild);
    document.body.classList.add('has-topbar-bottom-nav');
  }

  function wireMorePanel() {
    const btn = document.getElementById('topbarMoreBtn');
    const panel = document.getElementById('topbarMorePanel');
    if (!btn || !panel) return;

    function close() {
      panel.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }
    function toggle() {
      const willOpen = !panel.classList.contains('open');
      panel.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
    }

    btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
    document.addEventListener('click', (e) => {
      if (!panel.contains(e.target) && e.target !== btn) close();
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

  function classifyStatus(done, total) {
    if (total === 0) return 'idle';
    if (done >= total) return 'good';
    if (done >= total * 0.5) return 'warn';
    // Past 6pm and still under half → flag as missed
    const h = new Date().getHours();
    if (h >= 18 && done < total * 0.5) return 'miss';
    return 'warn';
  }

  function setPillStatus(pillEl, status) {
    pillEl.classList.remove('good', 'warn', 'miss');
    if (status === 'warn' || status === 'miss') pillEl.classList.add(status);
  }

  function render() {
    const goalsEl = document.getElementById('topbarGoals');
    const stackEl = document.getElementById('topbarStack');
    const waterEl = document.getElementById('topbarWater');
    const uniEl = document.getElementById('topbarUni');
    if (!goalsEl) return; // not injected yet

    const g = getGoalsProgress();
    const s = getStackProgress();
    const w = getWaterProgress();
    const u = getUniProgress();

    document.getElementById('topbarGoalsCount').textContent =
      g.total ? g.done + '/' + g.total : '0/0';
    document.getElementById('topbarStackCount').textContent =
      s.total ? s.done + '/' + s.total : '0/0';
    document.getElementById('topbarWaterCount').textContent =
      w.total ? w.done + '/' + w.total : '0/0';
    document.getElementById('topbarUniCount').textContent =
      u.total ? u.done + '/' + u.total : '0/0';

    setPillStatus(goalsEl, classifyStatus(g.done, g.total));
    setPillStatus(stackEl, classifyStatus(s.done, s.total));
    setPillStatus(waterEl, classifyStatus(w.done, w.total));
    if (uniEl) uniEl.classList.remove('good', 'warn', 'miss');

    // Surface a hint on the collapsed "More" trigger when something behind
    // it needs attention, so tucking items away doesn't hide urgency too.
    const moreBtn = document.getElementById('topbarMoreBtn');
    const moreBadge = document.getElementById('topbarMoreBadge');
    if (moreBtn && moreBadge) {
      const gStatus = classifyStatus(g.done, g.total);
      const sStatus = classifyStatus(s.done, s.total);
      const missed = [g, s].reduce((n, x) => n + Math.max(0, x.total - x.done), 0);
      const alert = gStatus === 'miss' || sStatus === 'miss';
      moreBtn.classList.toggle('has-alert', alert);
      moreBadge.textContent = missed > 0 ? String(missed) : '';
    }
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

    const btn = document.getElementById('topbarWaterAdd');
    if (btn) {
      btn.classList.add('flash');
      setTimeout(() => btn.classList.remove('flash'), 220);
    }
  }

  // -------- Cloud sync (Supabase) --------
  // Mirrors groups of localStorage keys ("buckets") to one row each in
  // the public.app_state table so every device stays in sync within
  // about a second. Falls back to local-only, silently, if credentials
  // are left as placeholders or the network is unreachable — nothing
  // here can ever block a write to localStorage itself.
  const SYNC_BUCKETS = [
    { key: 'goals',  match: k => k.indexOf('goals:') === 0 || k === 'goal_streak_v1' },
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
    wireMorePanel();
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
