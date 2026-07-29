# Kairos Stage 3: Calendar (Sidebar Widget + Full Page) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement spec section 4 (Calendar) in full: a compact month-grid widget in the sidebar (matching ZoeyOS's "calendar open option" from the reference screenshot) that links to a new full `calendar.html` page, both pulling in uni deadlines and test dates automatically, plus letting the user add their own events.

**Architecture:** Two independent pieces sharing one new localStorage key (`calendar:events`, an array of `{id, date, title, notes}`) and one shared (duplicated per-file, matching this codebase's existing convention of not sharing JS modules across pages) "events by date" computation that reads `uni:apps`, `uni:dates`, and `calendar:events`. The sidebar widget lives in `topbar.js` (the shared shell every page already injects). The full page is a new `calendar.html`, built from the same head/token/card boilerplate every other page already uses. Both are added to `topbar.js`'s existing multi-bucket sync engine under a new `calendar` bucket.

**Tech Stack:** Vanilla HTML/CSS/JS (no build step), reuses Stage 1/2 tokens and the existing Supabase sync engine.

## Global Constraints

- No test framework exists — every task's "test" step is manual/browser-based.
- Do not modify the cloud sync engine's push/pull/realtime logic in `topbar.js` (`collectBucket`, `applyRemoteBucket`, `pushBucketNow`, `initCloudSync`) — the only sync-related change is adding one new bucket entry to the existing `SYNC_BUCKETS` array.
- `calendar:events` is the exact localStorage key for manually-added events — used identically in `topbar.js` (read-only, for the widget's dots) and `calendar.html` (read/write).
- The sidebar widget and the full page each independently compute "which dates have events" by reading `uni:apps` (deadline field, open-status applications only), `uni:dates` (test/interview dates), and `calendar:events` — this mirrors the existing duplication pattern already in the codebase (e.g. `daysUntil()` is defined separately in `index.html` and `uni.html` rather than shared), so continue that pattern here rather than introducing a new shared-module mechanism.
- `calendar.html` is built from the same boilerplate every other page uses (font links, `:root` tokens, body background layers, `.card`/`.section`/`.form-grid`/`.btn-primary`/`.empty-state`/`.icon-btn` classes) — copy it from `uni.html` rather than re-deriving it, so the new page matches the rest of the app pixel-for-pixel in its shared chassis.

---

## File Structure

- Create: `calendar.html` — full calendar page (month grid + agenda + add-event form)
- Modify: `topbar.js` — sidebar CALENDAR nav group with an inline mini month-grid widget; one new entry in `SYNC_BUCKETS`

Task 1 (`calendar.html`) and Task 2 (`topbar.js`) touch different files and can be implemented in parallel. Task 3 (verification) depends on both.

---

### Task 1: Full calendar page (`calendar.html`)

**Files:**
- Create: `calendar.html`

**Interfaces:**
- Consumes: nothing from Task 2 to build (this task is self-contained); at verification time it depends on Task 2 having added `calendar.html` to the sidebar nav (cosmetic — the page works fine loaded directly even before that lands) and the `calendar` sync bucket (for cross-device sync of events — the page works fully locally without it).
- Produces: the `calendar:events` localStorage key (array of `{id, date, title, notes}`) — Task 2's sidebar widget reads this same key (read-only) to show event dots. Supports an optional `?d=YYYY-MM-DD` query parameter to preselect a day, which Task 2's widget links to when a date is clicked.

- [ ] **Step 1: Create the page from the existing shared boilerplate**

```bash
cd /Users/szelth/Downloads/my-dashboard
sed -n '1,267p' uni.html > calendar.html
```

This copies the `<head>` (fonts, manifest, `topbar.js`/Supabase script tags, `:root` tokens) and the shared body/card/form/button CSS classes verbatim from `uni.html`, up through and including `.btn-primary:active`.

- [ ] **Step 2: Fix the page title and add calendar-specific CSS**

Find in `calendar.html` (the `<title>` tag, copied from `uni.html`):
```html
<title>Uni Applications — Dashboard</title>
```
Replace with:
```html
<title>Calendar — Dashboard</title>
```

At the very end of `calendar.html` (after the `.btn-primary:active` rule copied in Step 1, which is currently the last line of the file), append:
```css

/* ---- Calendar page ---- */
.cal-page-nav {
  display: flex; align-items: center; gap: 10px;
  margin-bottom: 12px;
}
.cal-page-month {
  font-family: var(--font-mono);
  font-size: 13px; font-weight: 700;
  letter-spacing: 0.06em; text-transform: uppercase;
  color: var(--text-primary);
  flex: 1;
}
.cal-today-btn {
  font-family: var(--font-mono);
  font-size: 10.5px; font-weight: 700;
  letter-spacing: 0.06em; text-transform: uppercase;
  background: rgba(255,255,255,0.04); color: var(--text-secondary);
  border: 1px solid var(--border-strong); border-radius: 999px;
  padding: 6px 12px; cursor: pointer;
}
.cal-today-btn:hover { color: var(--text-primary); }
.cal-page-dow {
  display: grid; grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-family: var(--font-mono); font-size: 10.5px; font-weight: 700;
  letter-spacing: 0.06em; text-transform: uppercase;
  color: var(--text-tertiary);
  padding-bottom: 8px;
}
.cal-page-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.cal-page-cell {
  min-height: 64px;
  padding: 6px;
  border-radius: var(--r-sm);
  border: 1px solid transparent;
  background: rgba(255,255,255,0.02);
  cursor: pointer;
  display: flex; flex-direction: column; gap: 3px;
  text-align: left;
}
.cal-page-cell:hover { background: rgba(255,255,255,0.05); }
.cal-page-cell-blank { visibility: hidden; pointer-events: none; }
.cal-page-cell-num {
  font-family: var(--font-mono); font-size: 11px; font-weight: 700;
  color: var(--text-secondary);
}
.cal-page-cell.today .cal-page-cell-num { color: var(--accent); }
.cal-page-cell.selected { border-color: var(--accent); background: rgba(255,109,0,0.08); }
.cal-page-cell-event {
  font-size: 9.5px; color: var(--text-tertiary);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  padding: 1px 4px; border-radius: 4px;
  background: rgba(255,255,255,0.04);
}
.cal-page-cell-event.uni { color: #FF8C42; }
.cal-page-cell-event.test { color: var(--warning); }
.cal-page-cell-event.event { color: var(--info); }
@media (max-width: 640px) {
  .cal-page-cell { min-height: 44px; }
  .cal-page-cell-event { display: none; }
  .cal-page-cell.has-events .cal-page-cell-num::after {
    content: ''; display: inline-block; width: 4px; height: 4px;
    border-radius: 50%; background: var(--accent); margin-left: 4px;
  }
}

.cal-agenda-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.cal-agenda-row {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 12px;
  background: var(--bg-secondary);
  border-radius: var(--r-md); border: 1px solid var(--border);
}
.cal-agenda-icon { font-size: 14px; flex-shrink: 0; }
.cal-agenda-body { flex: 1; min-width: 0; }
.cal-agenda-title { font-size: 13.5px; font-weight: 600; color: var(--text-primary); }
.cal-agenda-sub { font-size: 11px; color: var(--text-tertiary); margin-top: 1px; }
.cal-agenda-row a.cal-agenda-title { color: var(--text-primary); text-decoration: none; }
.cal-agenda-row a.cal-agenda-title:hover { text-decoration: underline; }
.cal-agenda-delete {
  background: none; border: none; cursor: pointer;
  color: var(--text-tertiary); font-size: 15px; opacity: 0.6; line-height: 1;
  padding: 2px 4px; flex-shrink: 0;
}
.cal-agenda-delete:hover { opacity: 1; color: var(--danger); }
```

- [ ] **Step 3: Add the page body (HTML)**

Append to the end of `calendar.html`:
```html
</style>
</head>
<body>
<main>
  <h1 class="dash-title">Calendar</h1>
  <p class="dash-sub">Everything with a date — uni deadlines, test dates, and your own events.</p>

  <div class="section">
    <div class="cal-page-nav">
      <button type="button" id="calPrevBtn" class="icon-btn" aria-label="Previous month">‹</button>
      <div class="cal-page-month" id="calMonthLabel">—</div>
      <button type="button" id="calNextBtn" class="icon-btn" aria-label="Next month">›</button>
      <button type="button" id="calTodayBtn" class="cal-today-btn">Today</button>
    </div>
    <div class="card">
      <div class="cal-page-dow">
        <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
      </div>
      <div class="cal-page-grid" id="calPageGrid"></div>
    </div>
  </div>

  <div class="section">
    <div class="section-title" id="calAgendaTitle">Agenda</div>
    <div class="card">
      <ul class="cal-agenda-list" id="calAgendaList"></ul>
      <div class="empty-state" id="calAgendaEmpty" style="display:none;">Nothing on this day.</div>
    </div>
    <div class="card">
      <label class="field-label">Add an event on this day</label>
      <div class="form-grid">
        <input class="field full" id="calEventTitle" placeholder="Event title" autocomplete="off" />
        <textarea class="field full" id="calEventNotes" placeholder="Notes (optional)"></textarea>
      </div>
      <button class="btn-primary" id="calEventAddBtn">+ Add event</button>
    </div>
  </div>
</main>

<script>
(function () {
  'use strict';

  function storeGet(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  function storeSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateKey(y, m, d) { return y + '-' + pad2(m + 1) + '-' + pad2(d); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  const OPEN_UNI_STATUSES = ['researching', 'preparing', 'applied', 'interview'];
  const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function getEventsByDate() {
    const map = {};
    function push(dateStr, type, label, extra) {
      if (!dateStr) return;
      if (!map[dateStr]) map[dateStr] = [];
      map[dateStr].push(Object.assign({ type, label }, extra || {}));
    }
    const apps = storeGet('uni:apps') || [];
    apps.forEach(a => {
      if (a && a.deadline && OPEN_UNI_STATUSES.indexOf(a.status) >= 0) {
        push(a.deadline, 'uni', a.name + ' — application due', { sub: 'Uni application' });
      }
    });
    const dates = storeGet('uni:dates') || [];
    dates.forEach(d => {
      if (d && d.date) {
        const linkedApp = apps.find(a => a.id === d.uniId);
        push(d.date, 'test', d.label, { sub: linkedApp ? linkedApp.name : 'Test / interview date' });
      }
    });
    const events = storeGet('calendar:events') || [];
    events.forEach(e => {
      if (e && e.date) push(e.date, 'event', e.title, { sub: e.notes || 'Event', id: e.id });
    });
    return map;
  }

  let viewDate = new Date();
  let selectedDate = null;

  function parseDateParam() {
    const params = new URLSearchParams(window.location.search);
    const d = params.get('d');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
    return null;
  }

  function todayKeyStr() {
    const n = new Date();
    return dateKey(n.getFullYear(), n.getMonth(), n.getDate());
  }

  function renderPageGrid() {
    const grid = document.getElementById('calPageGrid');
    const label = document.getElementById('calMonthLabel');
    const y = viewDate.getFullYear();
    const m = viewDate.getMonth();
    label.textContent = MONTH_NAMES[m] + ' ' + y;

    const firstDow = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const today = todayKeyStr();
    const eventsByDate = getEventsByDate();

    grid.innerHTML = '';
    for (let i = 0; i < firstDow; i++) {
      const blank = document.createElement('div');
      blank.className = 'cal-page-cell cal-page-cell-blank';
      grid.appendChild(blank);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = dateKey(y, m, d);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cal-page-cell';
      if (key === today) cell.classList.add('today');
      if (key === selectedDate) cell.classList.add('selected');
      const dayEvents = eventsByDate[key] || [];
      if (dayEvents.length) cell.classList.add('has-events');

      const num = document.createElement('div');
      num.className = 'cal-page-cell-num';
      num.textContent = String(d);
      cell.appendChild(num);

      dayEvents.slice(0, 3).forEach(ev => {
        const tag = document.createElement('div');
        tag.className = 'cal-page-cell-event ' + ev.type;
        tag.textContent = ev.label;
        cell.appendChild(tag);
      });

      cell.addEventListener('click', () => {
        selectedDate = key;
        renderPageGrid();
        renderAgenda();
      });
      grid.appendChild(cell);
    }
  }

  function renderAgenda() {
    const titleEl = document.getElementById('calAgendaTitle');
    const listEl = document.getElementById('calAgendaList');
    const emptyEl = document.getElementById('calAgendaEmpty');
    if (!selectedDate) { titleEl.textContent = 'Agenda'; listEl.innerHTML = ''; emptyEl.style.display = 'block'; return; }

    const d = new Date(selectedDate + 'T00:00:00');
    const wk = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
    titleEl.textContent = 'Agenda — ' + wk + ', ' + MONTH_NAMES[d.getMonth()] + ' ' + d.getDate();

    const eventsByDate = getEventsByDate();
    const items = eventsByDate[selectedDate] || [];
    listEl.innerHTML = '';
    emptyEl.style.display = items.length ? 'none' : 'block';

    items.forEach(item => {
      const li = document.createElement('li');
      li.className = 'cal-agenda-row';

      const icon = document.createElement('div');
      icon.className = 'cal-agenda-icon';
      icon.textContent = item.type === 'uni' ? '🎓' : item.type === 'test' ? '📝' : '📌';

      const body = document.createElement('div');
      body.className = 'cal-agenda-body';
      if (item.type === 'uni' || item.type === 'test') {
        body.innerHTML = '<a href="uni.html" class="cal-agenda-title"></a><div class="cal-agenda-sub"></div>';
      } else {
        body.innerHTML = '<div class="cal-agenda-title"></div><div class="cal-agenda-sub"></div>';
      }
      body.querySelector('.cal-agenda-title').textContent = item.label;
      body.querySelector('.cal-agenda-sub').textContent = item.sub || '';

      li.appendChild(icon);
      li.appendChild(body);

      if (item.type === 'event') {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'cal-agenda-delete';
        del.setAttribute('aria-label', 'Delete');
        del.textContent = '×';
        del.addEventListener('click', () => {
          const events = (storeGet('calendar:events') || []).filter(e => e.id !== item.id);
          storeSet('calendar:events', events);
          renderPageGrid();
          renderAgenda();
        });
        li.appendChild(del);
      }
      listEl.appendChild(li);
    });
  }

  function addEvent() {
    if (!selectedDate) return;
    const titleInput = document.getElementById('calEventTitle');
    const notesInput = document.getElementById('calEventNotes');
    const title = titleInput.value.trim();
    if (!title) return;
    const events = storeGet('calendar:events') || [];
    events.push({ id: uid(), date: selectedDate, title: title, notes: notesInput.value.trim() });
    storeSet('calendar:events', events);
    titleInput.value = '';
    notesInput.value = '';
    renderPageGrid();
    renderAgenda();
  }

  document.addEventListener('DOMContentLoaded', function () {
    const paramDate = parseDateParam();
    selectedDate = paramDate || todayKeyStr();
    const sd = new Date(selectedDate + 'T00:00:00');
    viewDate = new Date(sd.getFullYear(), sd.getMonth(), 1);

    document.getElementById('calPrevBtn').addEventListener('click', () => {
      viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
      renderPageGrid();
    });
    document.getElementById('calNextBtn').addEventListener('click', () => {
      viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
      renderPageGrid();
    });
    document.getElementById('calTodayBtn').addEventListener('click', () => {
      selectedDate = todayKeyStr();
      const sd2 = new Date(selectedDate + 'T00:00:00');
      viewDate = new Date(sd2.getFullYear(), sd2.getMonth(), 1);
      renderPageGrid();
      renderAgenda();
    });
    document.getElementById('calEventAddBtn').addEventListener('click', addEvent);

    renderPageGrid();
    renderAgenda();

    window.addEventListener('dashboard-sync', function (e) {
      if (e.detail && (e.detail.bucket === 'uni' || e.detail.bucket === 'calendar')) {
        renderPageGrid();
        renderAgenda();
      }
    });
  });
})();
</script>
</body>
</html>
```

- [ ] **Step 4: Manual verification**

Use `mcp__Claude_Browser__navigate` to load `calendar.html` directly (via a local static server if `file://` navigation hangs — `python3 -m http.server <port>` in the project root, stop it when done). Confirm: the current month renders with today highlighted, clicking a day selects it (border highlight) and updates the "Agenda —" heading, typing a title and clicking "+ Add event" adds it to the agenda list AND shows a small dot/tag on that day in the grid, clicking "×" removes it, reloading the page with `?d=2026-01-15` in the URL preselects that date. Check `mcp__Claude_Browser__read_console_messages` with `onlyErrors: true` — expect none.

- [ ] **Step 5: Commit**

```bash
cd /Users/szelth/Downloads/my-dashboard
git add calendar.html
git -c user.email="285905103+filmshrrd-creator@users.noreply.github.com" -c user.name="Harry" commit -m "Add full calendar page"
```

---

### Task 2: Sidebar calendar widget + sync

**Files:**
- Modify: `topbar.js` (CSS: new widget rules; HTML: new CALENDAR nav group inserted into the sidebar/mobile-sheet templates; JS: widget render/nav functions, `SYNC_BUCKETS` addition)

**Interfaces:**
- Consumes: nothing from Task 1 to build (self-contained); links to `calendar.html?d=YYYY-MM-DD`, which Task 1 must support (it does, per Task 1 Step 3's `parseDateParam()`).
- Produces: a `calendar` sync bucket matching `calendar:events` — Task 1's page relies on this for cross-device sync (works fully locally without it, but stays local-only until this lands).

This task can run in parallel with Task 1 (different file). Its own manual verification of "clicking a widget date opens the right page" needs Task 1 to have landed — if run fully in parallel, do the CSS/HTML/JS work and the standalone checks now, and hold the cross-task click-through check until Task 1 is done.

- [ ] **Step 1: Add calendar widget CSS**

Find in `topbar.js`:
```css
.kairos-nav-subitems.open { max-height: 240px; }
```
Replace with:
```css
.kairos-nav-subitems.open { max-height: 240px; }
.kairos-nav-subitems[data-group-panel="calendar"].open { max-height: 320px; }
.kairos-cal-open-link { font-weight: 700; }
.kairos-cal-widget { padding: 4px 6px 6px; }
.kairos-cal-widget-nav {
  display: flex; align-items: center; justify-content: space-between;
  padding: 4px 4px 6px;
}
.kairos-cal-nav-btn {
  background: none; border: none; cursor: pointer;
  color: rgba(255,255,255,0.5); font-size: 13px; padding: 2px 6px;
}
.kairos-cal-nav-btn:hover { color: #fff; }
.kairos-cal-widget-month {
  font-family: "JetBrains Mono", monospace;
  font-size: 10px; font-weight: 700;
  letter-spacing: 0.06em; text-transform: uppercase;
  color: rgba(255,255,255,0.75);
}
.kairos-cal-dow {
  display: grid; grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-family: "JetBrains Mono", monospace; font-size: 8px;
  color: rgba(255,255,255,0.3);
  padding-bottom: 3px;
}
.kairos-cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; }
.kairos-cal-cell {
  position: relative;
  display: flex; align-items: center; justify-content: center;
  aspect-ratio: 1;
  font-size: 9.5px; color: rgba(255,255,255,0.55);
  text-decoration: none; border-radius: 5px;
}
.kairos-cal-cell:hover { background: rgba(255,255,255,0.06); color: #fff; }
.kairos-cal-cell-blank { pointer-events: none; }
.kairos-cal-cell.today { background: rgba(255,109,0,0.14); color: #FF6D00; font-weight: 700; }
.kairos-cal-cell.has-events::after {
  content: ''; position: absolute; bottom: 1px;
  width: 3px; height: 3px; border-radius: 50%; background: #FF6D00;
}
```

- [ ] **Step 2: Add the CALENDAR nav group to the sidebar and mobile sheet HTML**

Find in `topbar.js`:
```html
    <a href="index.html" class="kairos-nav-item" data-page="index.html">
      <span class="kairos-nav-dot"></span> HOME
      <span class="kairos-nav-count" id="topbarGoalsCount">—/—</span>
    </a>

    <button type="button" class="kairos-nav-group" data-group="school" aria-expanded="true">
```
Replace with:
```html
    <a href="index.html" class="kairos-nav-item" data-page="index.html">
      <span class="kairos-nav-dot"></span> HOME
      <span class="kairos-nav-count" id="topbarGoalsCount">—/—</span>
    </a>

    <button type="button" class="kairos-nav-group" data-group="calendar" aria-expanded="false">
      <span class="kairos-nav-caret">▸</span> CALENDAR
    </button>
    <div class="kairos-nav-subitems" data-group-panel="calendar">
      <a href="calendar.html" class="kairos-nav-subitem kairos-cal-open-link" data-page="calendar.html">Open full calendar</a>
      <div class="kairos-cal-widget" id="kairosCalWidget">
        <div class="kairos-cal-widget-nav">
          <button type="button" class="kairos-cal-nav-btn" id="kairosCalPrev" aria-label="Previous month">‹</button>
          <span class="kairos-cal-widget-month" id="kairosCalMonthLabel">—</span>
          <button type="button" class="kairos-cal-nav-btn" id="kairosCalNext" aria-label="Next month">›</button>
        </div>
        <div class="kairos-cal-dow">
          <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
        </div>
        <div class="kairos-cal-grid" id="kairosCalGrid"></div>
      </div>
    </div>

    <button type="button" class="kairos-nav-group" data-group="school" aria-expanded="true">
```

Find in `topbar.js`:
```html
<div class="kairos-mobile-sheet" id="kairosMobileSheet" role="menu">
  <a href="index.html" class="kairos-mobile-sheet-row" data-page="index.html">
    Home <span class="kairos-nav-count" id="topbarGoalsCountMobile">—/—</span>
  </a>
  <div class="kairos-mobile-sheet-heading">School</div>
```
Replace with:
```html
<div class="kairos-mobile-sheet" id="kairosMobileSheet" role="menu">
  <a href="index.html" class="kairos-mobile-sheet-row" data-page="index.html">
    Home <span class="kairos-nav-count" id="topbarGoalsCountMobile">—/—</span>
  </a>
  <a href="calendar.html" class="kairos-mobile-sheet-row" data-page="calendar.html">Calendar</a>
  <div class="kairos-mobile-sheet-heading">School</div>
```

Note: the mobile sheet intentionally gets a plain link (no inline mini-grid — there's no room in a phone-width sheet row); the sidebar gets the full expandable widget. Both point at the same `calendar.html`.

- [ ] **Step 3: Add the widget's render/navigation JS and the new sync bucket**

Find in `topbar.js`:
```js
  function render() {
    if (!document.getElementById('kairosSidebar')) return; // not injected yet

    const g = getGoalsProgress();
```
Replace with:
```js
  // -------- Sidebar calendar widget --------
  let kairosCalViewDate = new Date();

  function calDateKey(y, m, d) { return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }

  function getCalendarEventDates() {
    const set = {};
    function mark(dateStr) { if (dateStr) set[dateStr] = true; }
    let apps = [];
    try { apps = JSON.parse(localStorage.getItem('uni:apps')) || []; } catch (e) {}
    const OPEN = ['researching', 'preparing', 'applied', 'interview'];
    apps.forEach(a => { if (a && a.deadline && OPEN.indexOf(a.status) >= 0) mark(a.deadline); });
    let dates = [];
    try { dates = JSON.parse(localStorage.getItem('uni:dates')) || []; } catch (e) {}
    dates.forEach(d => { if (d && d.date) mark(d.date); });
    let events = [];
    try { events = JSON.parse(localStorage.getItem('calendar:events')) || []; } catch (e) {}
    events.forEach(e => { if (e && e.date) mark(e.date); });
    return set;
  }

  function renderCalWidget() {
    const grid = document.getElementById('kairosCalGrid');
    const label = document.getElementById('kairosCalMonthLabel');
    if (!grid || !label) return;
    const y = kairosCalViewDate.getFullYear();
    const m = kairosCalViewDate.getMonth();
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    label.textContent = monthNames[m] + ' ' + y;

    const firstDow = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const now = new Date();
    const todayKey = calDateKey(now.getFullYear(), now.getMonth(), now.getDate());
    const eventDates = getCalendarEventDates();

    grid.innerHTML = '';
    for (let i = 0; i < firstDow; i++) {
      const blank = document.createElement('span');
      blank.className = 'kairos-cal-cell kairos-cal-cell-blank';
      grid.appendChild(blank);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = calDateKey(y, m, d);
      const cell = document.createElement('a');
      cell.href = 'calendar.html?d=' + key;
      cell.className = 'kairos-cal-cell';
      if (key === todayKey) cell.classList.add('today');
      if (eventDates[key]) cell.classList.add('has-events');
      cell.textContent = String(d);
      grid.appendChild(cell);
    }
  }

  function wireCalWidget() {
    const prevBtn = document.getElementById('kairosCalPrev');
    const nextBtn = document.getElementById('kairosCalNext');
    if (prevBtn) prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      kairosCalViewDate = new Date(kairosCalViewDate.getFullYear(), kairosCalViewDate.getMonth() - 1, 1);
      renderCalWidget();
    });
    if (nextBtn) nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      kairosCalViewDate = new Date(kairosCalViewDate.getFullYear(), kairosCalViewDate.getMonth() + 1, 1);
      renderCalWidget();
    });
  }

  function render() {
    if (!document.getElementById('kairosSidebar')) return; // not injected yet
    renderCalWidget();

    const g = getGoalsProgress();
```

Find in `topbar.js`:
```js
  const SYNC_BUCKETS = [
    { key: 'goals',  match: k => k.indexOf('goals:') === 0 || k === 'goal_streak_v1' || k === 'kairos:inbox' },
    { key: 'uni',    match: k => k === 'uni:apps' || k === 'uni:dates' },
    { key: 'health', match: k => k.indexOf('stack:taken:') === 0 ||
        k === 'stack:items' || k === 'stack:version' || k === 'stack:low' || k === 'po_water_v1' },
  ];
```
Replace with:
```js
  const SYNC_BUCKETS = [
    { key: 'goals',    match: k => k.indexOf('goals:') === 0 || k === 'goal_streak_v1' || k === 'kairos:inbox' },
    { key: 'uni',      match: k => k === 'uni:apps' || k === 'uni:dates' },
    { key: 'health',   match: k => k.indexOf('stack:taken:') === 0 ||
        k === 'stack:items' || k === 'stack:version' || k === 'stack:low' || k === 'po_water_v1' },
    { key: 'calendar', match: k => k === 'calendar:events' },
  ];
```

- [ ] **Step 4: Wire the widget into boot**

Find in `topbar.js`:
```js
    markActivePage();
    wireGroupToggles();
    wireMobileSheet();
    render();
```
Replace with:
```js
    markActivePage();
    wireGroupToggles();
    wireMobileSheet();
    wireCalWidget();
    render();
```

- [ ] **Step 5: Manual verification**

`node --check topbar.js` — expect no output. Load any page (via local static server if `file://` hangs), expand the sidebar's "CALENDAR" group (it starts collapsed, unlike School/Health) — confirm a mini month-grid renders with today highlighted, ‹/› change the displayed month, and "Open full calendar" is a plain link. Add a test uni application with a near-future deadline via `uni.html`, return to any page, expand CALENDAR again — confirm that date now shows a small orange dot. Click a date in the widget — confirm it navigates to `calendar.html?d=<that date>`. Confirm no console errors. Confirm the group's open/closed state persists across reload (same `kairos:sidebar-groups` mechanism as School/Health — no new code needed for this, verify it just works).

- [ ] **Step 6: Commit**

```bash
cd /Users/szelth/Downloads/my-dashboard
git add topbar.js
git -c user.email="285905103+filmshrrd-creator@users.noreply.github.com" -c user.name="Harry" commit -m "Add sidebar calendar widget and sync bucket"
```

---

### Task 3: Cross-task integration verification

**Files:** none (verification only)

**Interfaces:**
- Consumes: both Task 1 and Task 2, fully landed.

- [ ] **Step 1: Widget → full page hand-off**

Load any page, expand the sidebar CALENDAR widget, click a date that has an event (from Task 2's Step 5 test data, or add one directly in `calendar.html`) — confirm `calendar.html` loads with that exact date selected (highlighted cell, correct "Agenda —" heading, correct events listed).

- [ ] **Step 2: Cross-device sync check**

Add an event via `calendar.html`'s "+ Add event" form, wait ~1s, then (via `curl` to the Supabase REST endpoint, same pattern used in prior stages) confirm the `calendar` bucket's row now contains a `calendar:events` key with the new event. Clean up the test event afterward via the UI's "×" delete button.

- [ ] **Step 3: Regression check**

Confirm the existing sidebar groups (School, Health) still expand/collapse correctly and the existing pages (Home, Uni Applications, Daily Stack, Water, Gym, Finance) all still load and navigate correctly — the CALENDAR group insertion sits between Home and School in the HTML, so a misplaced find/replace could have broken the surrounding markup.

- [ ] **Step 4: Fix and commit if needed**

If any check fails, fix it, re-verify, then:
```bash
cd /Users/szelth/Downloads/my-dashboard
git add -A
git -c user.email="285905103+filmshrrd-creator@users.noreply.github.com" -c user.name="Harry" commit -m "Fix Stage 3 integration issues"
```
If nothing needed fixing, this step is a no-op.

---

## Self-Review Notes

**Spec coverage:** Implements spec section 4 (Calendar) in full, plus the sidebar widget requested directly by the user as a way to surface it (an addition beyond the original spec text, confirmed with the user before writing this plan).

**Placeholder scan:** No TBD/TODO; every step has complete code, including the full new `calendar.html` page contents.

**Type/name consistency:** `calendar:events` (storage key) is identical in Task 1 (read/write) and Task 2 (read-only, sync matcher). The `?d=YYYY-MM-DD` query parameter is produced by Task 2's widget links and consumed by Task 1's `parseDateParam()`. `dashboard-sync` event's `bucket === 'calendar'` check is added in Task 1's listener and matches the bucket key Task 2 defines in `SYNC_BUCKETS`.
