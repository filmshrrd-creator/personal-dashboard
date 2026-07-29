# Kairos Stage 2: Home Presence Panel + Quick-Capture Inbox Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the "Kairos" branded presence panel (ZoeyOS-style media-frame hero: mac-dot title bar, wordmark, live day-phase badge, time-aware greeting, today's-summary subcopy) to the top of the home page, plus a quick-capture inbox below it for frictionless jotting — implementing spec section 3 in full, on top of the Stage 1 shell.

**Architecture:** Both new UI pieces are additive markup/CSS/JS inside `index.html`'s existing structure — the current Day Ring / Up Next / To Do List stay exactly as they are, just pushed down. The hero panel reuses the Day Ring's existing phase computation (`updateDayRing()`) and the Up Next panel's existing due-soon computation (`renderFocus()`) rather than duplicating that logic. The inbox is a new `kairos:inbox` localStorage key following the same `storeGet`/`storeSet` pattern already used for goals, with one real "move to" destination for this stage (today's Goals — the only compatible existing destination; more destinations arrive as later stages add Calendar/Content Pipeline/School pages). `topbar.js`'s existing multi-bucket sync engine (built in Stage 1) picks up the new key with a one-line matcher addition — no new sync infrastructure needed.

**Tech Stack:** Vanilla HTML/CSS/JS (no build step), reuses Stage 1's design tokens and the existing Supabase sync engine in `topbar.js`.

## Global Constraints

- No test framework exists in this repo — every task's "test" step is a manual verification pass using the Browser pane tools, same as Stage 1.
- Do not modify the cloud sync engine's push/pull/realtime logic (`collectBucket`, `applyRemoteBucket`, `pushBucketNow`, `initCloudSync`, and related functions in `topbar.js`) — this stage's one sync-related change is adding `kairos:inbox` to the existing `SYNC_BUCKETS` array's `goals` bucket matcher (which sits just after the `// -------- Cloud sync (Supabase) --------` comment, before those functions), and that edit is explicitly in scope for Task 3; nothing else in that file should change.
- Reuse existing CSS classes where they already match the need: the inbox's text input and add button reuse `.gm-input`/`.gm-add` (already defined, used by the goal quick-add row) rather than introducing near-duplicate styles.
- The hero panel's greeting/badge/subcopy must derive from EXISTING computed state (`updateDayRing()`'s phase logic, `renderFocus()`'s due-items count, today's goals list) — do not introduce a second, separate day-phase or deadline computation.
- New design tokens needed for the media-frame hero treatment (glow shadow, mac-dot colors) are added as plain CSS values consistent with Stage 1's existing `--card-bg`/`--card-border`/`--r-lg` tokens — no renaming of existing tokens.

---

## File Structure

- Modify: `index.html` — new Kairos hero panel (replaces the plain `<h1 class="dash-title">` at the top of the page), new quick-capture inbox section (new, placed between the hero panel and the existing `.bento-row`), CSS for both, JS for both (hero greeting/badge/subcopy wiring, inbox data model + render + handlers)
- Modify: `topbar.js` — one-line addition to the `goals` bucket's key matcher so `kairos:inbox` syncs across devices like everything else in that bucket

---

### Task 1: Kairos hero presence panel

**Files:**
- Modify: `index.html` (HTML: replace the `<h1 class="dash-title">` line; CSS: new hero-panel rules; JS: `updateHeroGreeting()`, `updateHeroSub()`, and small additions inside `updateDayRing()` and `renderFocus()`)

**Interfaces:**
- Consumes: nothing new — reuses `updateDayRing()`'s existing phase strings, `renderFocus()`'s existing `items` array, `getGoals(todayKey())` (all already defined in this file)
- Produces: DOM ids `kairosHeroBadge`, `kairosHeroGreeting`, `kairosHeroSub` — Task 2 does not depend on these (it's a separate section), but keep them exact since they're referenced from three different functions within this same task.

- [ ] **Step 1: Add hero panel CSS**

Find in `index.html`:
```css
/* ===== Component 1: page title ===== */
.dash-title {
```

Replace with:
```css
/* ===== Kairos presence panel (ZoeyOS-style media-frame hero) ===== */
.kairos-hero {
  position: relative;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--r-lg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: 0 20px 50px rgba(0,0,0,0.5), 0 0 40px rgba(255, 109, 0, 0.06);
  margin-bottom: var(--sp-5);
  overflow: hidden;
}
.kairos-hero-titlebar {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--card-border);
}
.kairos-hero-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.kairos-hero-dot-accent { background: var(--accent); box-shadow: 0 0 6px rgba(255,109,0,0.6); }
.kairos-hero-dot-dim { background: rgba(255,255,255,0.15); }
.kairos-hero-wordmark {
  font-family: var(--font-mono);
  font-size: 11px; font-weight: 700;
  letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--accent-label);
  margin-left: 4px;
}
.kairos-hero-badge {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 10px; font-weight: 700;
  letter-spacing: 0.1em; text-transform: uppercase;
  color: var(--text-tertiary);
  background: rgba(255,255,255,0.05);
  border-radius: 999px;
  padding: 3px 9px;
}
.kairos-hero-body { padding: 20px var(--sp-5) 22px; }
.kairos-hero-greeting {
  margin: 0 0 6px;
  font-size: 26px; font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}
.kairos-hero-name { color: var(--accent); }
.kairos-hero-sub {
  margin: 0;
  font-size: 13px;
  color: var(--text-tertiary);
  font-family: var(--font-mono);
}
@media (max-width: 480px) {
  .kairos-hero-greeting { font-size: 21px; }
  .kairos-hero-body { padding: 16px var(--sp-4) 18px; }
}

/* ===== Component 1: page title ===== */
.dash-title {
```

- [ ] **Step 2: Replace the page title markup with the hero panel**

Find in `index.html`:
```html
  <h1 class="dash-title">My Dashboard</h1>
```

Replace with:
```html
  <div class="kairos-hero">
    <div class="kairos-hero-titlebar">
      <span class="kairos-hero-dot kairos-hero-dot-accent"></span>
      <span class="kairos-hero-dot kairos-hero-dot-dim"></span>
      <span class="kairos-hero-dot kairos-hero-dot-dim"></span>
      <span class="kairos-hero-wordmark">KAIROS_</span>
      <span class="kairos-hero-badge" id="kairosHeroBadge">—</span>
    </div>
    <div class="kairos-hero-body">
      <h1 class="kairos-hero-greeting" id="kairosHeroGreeting">Hello. — <span class="kairos-hero-name">Kairos</span></h1>
      <p class="kairos-hero-sub" id="kairosHeroSub">Loading…</p>
    </div>
  </div>
```

- [ ] **Step 3: Wire the day-phase badge into `updateDayRing()`**

Find in `index.html`:
```js
  function updateDayRing() {
    const now = new Date();
    const hours = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
    const percentEl   = document.getElementById('dayRingPercent');
    const phaseEl     = document.getElementById('dayRingPhase');
    const clockEl     = document.getElementById('dayRingClock');
    const statusEl    = document.getElementById('dayRingStatus');
    const remainingEl = document.getElementById('dayRingRemaining');

    clockEl.textContent = formatClock(now);

    if (hours < WAKE_HOUR) {
      fillEl.setAttribute('stroke-dashoffset', C);
      fillEl.style.stroke = '#4D4B47';
      percentEl.textContent = '—';
      phaseEl.textContent   = 'SLEEPING';
      statusEl.textContent  = '😴 Still sleeping';
      const minsUntil = (WAKE_HOUR - hours) * 60;
      remainingEl.textContent = formatRemaining(minsUntil) + ' until wake-up';
      return;
    }

    if (hours >= SLEEP_HOUR) {
      fillEl.setAttribute('stroke-dashoffset', 0);
      fillEl.style.stroke = '#E25D7A';
      percentEl.textContent = '100%';
      phaseEl.textContent   = 'PAST BEDTIME';
      statusEl.textContent  = '⚠️ Past bedtime';
      remainingEl.textContent = 'Sleep!';
      return;
    }

    const span = SLEEP_HOUR - WAKE_HOUR;
    const percent = (hours - WAKE_HOUR) / span * 100;
    fillEl.setAttribute('stroke-dashoffset', C * (1 - percent / 100));
    fillEl.style.stroke = rgb(paletteAt(percent));
    percentEl.textContent = Math.floor(percent) + '%';

    let phase, status;
    if (percent < 25)      { phase = 'MORNING';   status = '☀️ Morning — fresh start'; }
    else if (percent < 50) { phase = 'MIDDAY';    status = '⚡ Midday — keep moving'; }
    else if (percent < 75) { phase = 'AFTERNOON'; status = '🔥 Afternoon — push it'; }
    else if (percent < 90) { phase = 'EVENING';   status = '⏳ Evening — wrap up'; }
    else                   { phase = 'BEDTIME';   status = '🌙 Bedtime soon'; }
    phaseEl.textContent  = phase;
    statusEl.textContent = status;

    const minsLeft = (SLEEP_HOUR - hours) * 60;
    remainingEl.textContent = formatRemaining(minsLeft) + ' awake time left';
  }
```

Replace with:
```js
  function updateDayRing() {
    const now = new Date();
    const hours = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
    const percentEl   = document.getElementById('dayRingPercent');
    const phaseEl     = document.getElementById('dayRingPhase');
    const clockEl     = document.getElementById('dayRingClock');
    const statusEl    = document.getElementById('dayRingStatus');
    const remainingEl = document.getElementById('dayRingRemaining');
    const heroBadgeEl = document.getElementById('kairosHeroBadge');

    clockEl.textContent = formatClock(now);

    if (hours < WAKE_HOUR) {
      fillEl.setAttribute('stroke-dashoffset', C);
      fillEl.style.stroke = '#4D4B47';
      percentEl.textContent = '—';
      phaseEl.textContent   = 'SLEEPING';
      statusEl.textContent  = '😴 Still sleeping';
      if (heroBadgeEl) heroBadgeEl.textContent = 'SLEEPING';
      const minsUntil = (WAKE_HOUR - hours) * 60;
      remainingEl.textContent = formatRemaining(minsUntil) + ' until wake-up';
      return;
    }

    if (hours >= SLEEP_HOUR) {
      fillEl.setAttribute('stroke-dashoffset', 0);
      fillEl.style.stroke = '#E25D7A';
      percentEl.textContent = '100%';
      phaseEl.textContent   = 'PAST BEDTIME';
      statusEl.textContent  = '⚠️ Past bedtime';
      if (heroBadgeEl) heroBadgeEl.textContent = 'PAST BEDTIME';
      remainingEl.textContent = 'Sleep!';
      return;
    }

    const span = SLEEP_HOUR - WAKE_HOUR;
    const percent = (hours - WAKE_HOUR) / span * 100;
    fillEl.setAttribute('stroke-dashoffset', C * (1 - percent / 100));
    fillEl.style.stroke = rgb(paletteAt(percent));
    percentEl.textContent = Math.floor(percent) + '%';

    let phase, status;
    if (percent < 25)      { phase = 'MORNING';   status = '☀️ Morning — fresh start'; }
    else if (percent < 50) { phase = 'MIDDAY';    status = '⚡ Midday — keep moving'; }
    else if (percent < 75) { phase = 'AFTERNOON'; status = '🔥 Afternoon — push it'; }
    else if (percent < 90) { phase = 'EVENING';   status = '⏳ Evening — wrap up'; }
    else                   { phase = 'BEDTIME';   status = '🌙 Bedtime soon'; }
    phaseEl.textContent  = phase;
    statusEl.textContent = status;
    if (heroBadgeEl) heroBadgeEl.textContent = phase;

    const minsLeft = (SLEEP_HOUR - hours) * 60;
    remainingEl.textContent = formatRemaining(minsLeft) + ' awake time left';
  }

  function updateHeroGreeting() {
    const el = document.getElementById('kairosHeroGreeting');
    if (!el) return;
    const h = new Date().getHours();
    let greeting;
    if (h < 5)       greeting = 'Still up.';
    else if (h < 12) greeting = 'Good morning.';
    else if (h < 17) greeting = 'Good afternoon.';
    else if (h < 21) greeting = 'Good evening.';
    else             greeting = 'Good night.';
    el.innerHTML = greeting + ' — <span class="kairos-hero-name">Kairos</span>';
  }
```

- [ ] **Step 4: Wire the summary subcopy into `renderFocus()`**

Find in `index.html`:
```js
    items.sort((a, b) => a.days - b.days);
    const top = items.slice(0, FOCUS_MAX_ITEMS);

    // Always keep the panel visible (even empty) so the bento row next to
    // the Day Ring stays balanced instead of collapsing to one column.
    if (top.length === 0) {
```

Replace with:
```js
    items.sort((a, b) => a.days - b.days);
    const top = items.slice(0, FOCUS_MAX_ITEMS);
    updateHeroSub(items.length);

    // Always keep the panel visible (even empty) so the bento row next to
    // the Day Ring stays balanced instead of collapsing to one column.
    if (top.length === 0) {
```

Then find (the closing of `renderFocus`, to add the new function directly after it):
```js
      row.appendChild(count);
      row.appendChild(icon);
      row.appendChild(info);
      row.appendChild(chevron);
      list.appendChild(row);
    });
  }
```

Replace with:
```js
      row.appendChild(count);
      row.appendChild(icon);
      row.appendChild(info);
      row.appendChild(chevron);
      list.appendChild(row);
    });
  }

  function updateHeroSub(dueThisWeek) {
    const el = document.getElementById('kairosHeroSub');
    if (!el) return;
    const goals = getGoals(todayKey());
    const pending = goals.filter(g => !g.done).length;
    const parts = [pending === 1 ? '1 goal left' : pending + ' goals left'];
    if (dueThisWeek > 0) {
      parts.push(dueThisWeek === 1 ? '1 thing due this week' : dueThisWeek + ' things due this week');
    }
    el.textContent = parts.join(' · ');
  }
```

- [ ] **Step 5: Call `updateHeroGreeting()` once at boot**

Find in `index.html`:
```js
  // ---------- Boot ----------
  rollover();
  processStreak();
  loadToday();
  loadTomorrow();
  renderStreak();
  renderFocus();
  updateDayRing();
  setInterval(updateDayRing, 60 * 1000);
```

Replace with:
```js
  // ---------- Boot ----------
  rollover();
  processStreak();
  loadToday();
  loadTomorrow();
  renderStreak();
  renderFocus();
  updateDayRing();
  updateHeroGreeting();
  setInterval(updateDayRing, 60 * 1000);
  setInterval(updateHeroGreeting, 60 * 1000);
```

- [ ] **Step 6: Manual verification**

Use `mcp__Claude_Browser__preview_start` with `{"name": "uni-dashboard"}`, then `mcp__Claude_Browser__navigate` to `http://localhost:4174/index.html`, then `mcp__Claude_Browser__computer` `screenshot`.

Expected: a dark glass panel at the top with a titlebar (orange dot + two dim dots, "KAIROS_" wordmark, a badge showing the current day-phase e.g. "AFTERNOON"), a greeting line ("Good afternoon. — Kairos" with "Kairos" in orange), and a subcopy line reading something like "0 goals left" (or with a real count if goals exist). Check `mcp__Claude_Browser__read_console_messages` with `onlyErrors: true` — expect none. Use `mcp__Claude_Browser__javascript_tool` to confirm `document.getElementById('kairosHeroBadge').textContent` matches `document.getElementById('dayRingPhase').textContent` (both driven by the same `updateDayRing()` call, must never disagree).

- [ ] **Step 7: Commit**

```bash
cd /Users/szelth/Downloads/my-dashboard
git add index.html
git commit -m "Add Kairos hero presence panel to home page"
```

---

### Task 2: Quick-capture inbox

**Files:**
- Modify: `index.html` (HTML: new inbox section between the hero panel and `.bento-row`; CSS: inbox card/list/row rules; JS: `kairos:inbox` data model, render, add/move/delete handlers)

**Interfaces:**
- Consumes: `storeGet`/`storeSet` (existing), `getGoals`/`setGoals`/`todayKey` (existing), `.gm-input`/`.gm-add` (existing CSS classes, reused as-is)
- Produces: localStorage key `kairos:inbox` (array of `{id, text, createdAt}`) — Task 3 (topbar.js) reads this key name to add it to the sync engine's bucket matcher; must match exactly.

This task must run AFTER Task 1 (both edit `index.html`; Task 1's hero-panel edit and this task's inbox edit are both mechanical find/replace against known surrounding text, but running them out of order or in parallel risks one overwriting the other's insertion point). Task 3 (topbar.js) is a different file and can run in parallel with either.

- [ ] **Step 1: Add inbox CSS**

Find in `index.html`:
```css
/* ===== Component 2: Goal Ticker ===== */
.ticker-row {
```

Replace with:
```css
/* ===== Quick-capture inbox ===== */
.kairos-inbox-card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--r-lg);
  padding: var(--sp-4);
  margin-bottom: var(--sp-5);
  backdrop-filter: blur(24px) saturate(1.2);
  -webkit-backdrop-filter: blur(24px) saturate(1.2);
  box-shadow: 0 12px 40px rgba(0,0,0,0.45);
}
.kairos-inbox-input-row { display: flex; gap: 8px; }
.kairos-inbox-list { list-style: none; margin: var(--sp-3) 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.kairos-inbox-item {
  display: flex; align-items: center; gap: 8px;
  padding: 9px 10px;
  background: rgba(255,255,255,0.03);
  border: 1px solid var(--card-border);
  border-radius: var(--r-md);
}
.kairos-inbox-item-text { flex: 1; min-width: 0; font-size: 13.5px; color: var(--text-primary); overflow-wrap: anywhere; }
.kairos-inbox-move {
  font-family: var(--font-mono);
  font-size: 10.5px; font-weight: 700;
  letter-spacing: 0.06em; text-transform: uppercase;
  background: rgba(0,0,0,0.28); color: var(--text-secondary);
  border: 1px solid var(--card-border); border-radius: 999px;
  padding: 4px 8px;
}
.kairos-inbox-delete {
  background: none; border: none; cursor: pointer;
  color: var(--text-tertiary); font-size: 15px; opacity: 0.6; line-height: 1;
  padding: 2px 4px;
}
.kairos-inbox-delete:hover { opacity: 1; color: var(--danger); }
.kairos-inbox-empty { font-size: 12px; color: var(--text-tertiary); font-style: italic; padding: 10px 2px 0; }

/* ===== Component 2: Goal Ticker ===== */
.ticker-row {
```

- [ ] **Step 2: Add inbox HTML section**

Find in `index.html`:
```html
  <div class="ticker-row">
```

Replace with:
```html
  <div class="section" style="margin-top:0;">
    <div class="section-title">Inbox</div>
    <div class="kairos-inbox-card">
      <div class="kairos-inbox-input-row">
        <input type="text" id="inboxInput" class="gm-input" placeholder="Jot something down…" autocomplete="off">
        <button type="button" id="inboxAddBtn" class="gm-add">+ Add</button>
      </div>
      <ul class="kairos-inbox-list" id="inboxList"></ul>
      <div class="kairos-inbox-empty" id="inboxEmpty">Nothing in your inbox — jot a thought above.</div>
    </div>
  </div>

  <div class="ticker-row">
```

- [ ] **Step 3: Add the inbox data model and render/handler JS**

Find in `index.html` (the line right after `setGoals`'s definition):
```js
  function setGoals(key, list) { storeSet(key, list); }
```

Replace with:
```js
  function setGoals(key, list) { storeSet(key, list); }

  // ---------- Quick-capture inbox ----------
  function getInbox() {
    const list = storeGet('kairos:inbox');
    return Array.isArray(list) ? list : [];
  }
  function setInbox(list) { storeSet('kairos:inbox', list); }

  function renderInbox() {
    const listEl = document.getElementById('inboxList');
    const emptyEl = document.getElementById('inboxEmpty');
    const items = getInbox();
    listEl.innerHTML = '';
    emptyEl.style.display = items.length ? 'none' : 'block';

    items.forEach(item => {
      const li = document.createElement('li');
      li.className = 'kairos-inbox-item';

      const text = document.createElement('span');
      text.className = 'kairos-inbox-item-text';
      text.textContent = item.text;

      const move = document.createElement('select');
      move.className = 'kairos-inbox-move';
      move.innerHTML = '<option value="">Move to…</option><option value="goals">Today\'s Goals</option>';
      move.addEventListener('change', () => {
        if (move.value === 'goals') {
          const goals = getGoals(todayKey());
          goals.push({ text: item.text, done: false });
          setGoals(todayKey(), goals);
          setInbox(getInbox().filter(i => i.id !== item.id));
          loadToday();
          renderInbox();
        }
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'kairos-inbox-delete';
      del.setAttribute('aria-label', 'Delete');
      del.textContent = '×';
      del.addEventListener('click', () => {
        setInbox(getInbox().filter(i => i.id !== item.id));
        renderInbox();
      });

      li.appendChild(text);
      li.appendChild(move);
      li.appendChild(del);
      listEl.appendChild(li);
    });
  }

  function addInboxItem() {
    const input = document.getElementById('inboxInput');
    const text = input.value.trim();
    if (!text) return;
    const items = getInbox();
    items.push({ id: 'inbox_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), text, createdAt: Date.now() });
    setInbox(items);
    input.value = '';
    renderInbox();
  }
```

- [ ] **Step 4: Wire the add button/input and call `renderInbox()` at boot**

Find in `index.html`:
```js
  // ---------- Boot ----------
  rollover();
  processStreak();
  loadToday();
  loadTomorrow();
  renderStreak();
  renderFocus();
  updateDayRing();
  updateHeroGreeting();
  setInterval(updateDayRing, 60 * 1000);
  setInterval(updateHeroGreeting, 60 * 1000);
```

Replace with:
```js
  document.getElementById('inboxAddBtn').addEventListener('click', addInboxItem);
  document.getElementById('inboxInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addInboxItem();
  });

  // ---------- Boot ----------
  rollover();
  processStreak();
  loadToday();
  loadTomorrow();
  renderStreak();
  renderFocus();
  renderInbox();
  updateDayRing();
  updateHeroGreeting();
  setInterval(updateDayRing, 60 * 1000);
  setInterval(updateHeroGreeting, 60 * 1000);
```

- [ ] **Step 5: Also refresh the inbox on cross-device sync**

Find in `index.html`:
```js
  window.addEventListener('dashboard-sync', (e) => {
    if (e.detail && (e.detail.bucket === 'goals' || e.detail.bucket === 'uni')) {
      loadToday(); loadTomorrow(); renderStreak(); renderFocus();
    }
  });
```

Replace with:
```js
  window.addEventListener('dashboard-sync', (e) => {
    if (e.detail && (e.detail.bucket === 'goals' || e.detail.bucket === 'uni')) {
      loadToday(); loadTomorrow(); renderStreak(); renderFocus(); renderInbox();
    }
  });
```

- [ ] **Step 6: Manual verification**

Reload `http://localhost:4174/index.html`. Type a thought into the inbox input and click "+ Add" (or press Enter) — confirm it appears as a row with a "Move to…" dropdown and a "×" delete button. Select "Today's Goals" from the dropdown — confirm the item disappears from the inbox AND appears in the To Do List below with the exact same text, unchecked. Add another item and click "×" — confirm it's removed. Reload the page — confirm any remaining inbox item persists (localStorage). Check `mcp__Claude_Browser__read_console_messages` with `onlyErrors: true` — expect none.

- [ ] **Step 7: Commit**

```bash
cd /Users/szelth/Downloads/my-dashboard
git add index.html
git commit -m "Add quick-capture inbox to home page"
```

---

### Task 3: Sync the inbox across devices

**Files:**
- Modify: `topbar.js` (one line inside the existing `SYNC_BUCKETS` array)

**Interfaces:**
- Consumes: the `kairos:inbox` key name from Task 2 (must match exactly — this task can be written and even implemented before Task 2 lands, since it only adds a key-name string to a matcher function, but its manual verification step needs Task 2's UI to actually exercise it)
- Produces: nothing new consumed by other tasks — this is the last piece of the sync wiring for this stage.

This task touches a different file than Tasks 1–2 and can be implemented in parallel with them. Its own verification (Step 2 below) does need `index.html`'s inbox UI to exist, so if run fully in parallel, hold verification until Task 2 has landed.

- [ ] **Step 1: Add the inbox key to the `goals` bucket's matcher**

Find in `topbar.js`:
```js
  const SYNC_BUCKETS = [
    { key: 'goals',  match: k => k.indexOf('goals:') === 0 || k === 'goal_streak_v1' },
```

Replace with:
```js
  const SYNC_BUCKETS = [
    { key: 'goals',  match: k => k.indexOf('goals:') === 0 || k === 'goal_streak_v1' || k === 'kairos:inbox' },
```

- [ ] **Step 2: Manual verification (after Task 2 has landed)**

`node --check topbar.js` — expect no output. Load `index.html`, add an inbox item, wait ~1s, then (via `curl` to the Supabase REST endpoint, same pattern used earlier in this project) confirm the `goals` bucket's row now contains a `kairos:inbox` key with the item. Clean up test data afterward (delete the item via the UI, or `localStorage.clear()` plus an empty-object push to the `goals` row if needed).

- [ ] **Step 3: Commit**

```bash
cd /Users/szelth/Downloads/my-dashboard
git add topbar.js
git -c user.email="285905103+filmshrrd-creator@users.noreply.github.com" -c user.name="filmshrrd-creator" commit -m "Sync quick-capture inbox across devices"
```

---

## Self-Review Notes

**Spec coverage:** Implements spec section 3 in full — the media-frame hero (mac-dots, wordmark, badge, greeting, subcopy) and the quick-capture inbox with a "move to…" action. The spec's own phrasing ("assigns it to Goals, Content Pipeline, School, etc.") lists multiple future destinations; this plan implements only "Goals" since Content Pipeline/School sub-pages don't exist yet (Stage 1 only built Uni Applications under School, no Work group) — the `<select>` is left easy to extend with more `<option>`s in a later stage without restructuring.

**Placeholder scan:** No TBD/TODO; every step has complete, copy-pasteable code.

**Type/name consistency:** `kairos:inbox` (the storage key) is identical across Task 2 (writer) and Task 3 (sync matcher). `kairosHeroBadge`/`kairosHeroGreeting`/`kairosHeroSub` (element ids) are each defined once in Task 1's HTML and referenced only within Task 1's own JS steps — no cross-task id dependency to verify.
