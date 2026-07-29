# Kairos Stage 1: Visual Tokens + Sidebar Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current top pill-bar navigation and existing color palette across all six dashboard pages with the ZoeyOS-derived visual system and a persistent grouped sidebar (desktop) / bottom-sheet (mobile), with zero regression to existing functionality (progress counts, water quick-add, cloud sync).

**Architecture:** `topbar.js` (already the single shared script every page loads via `<script src="topbar.js" defer>`) is rewritten to self-inject a sidebar instead of a top bar. Each page's own `<style>` block gets its background/text/font/border CSS custom-property *values* swapped to the new palette — variable *names* are left untouched to avoid touching every usage site across large files. No new pages are created in this stage; the sidebar links only to pages that exist today.

**Tech Stack:** Vanilla HTML/CSS/JS (no build step), Google Fonts (Onest, JetBrains Mono) loaded via `<link>`, existing `localStorage` + Supabase sync engine in `topbar.js` (untouched).

## Global Constraints

- No test framework exists in this repo (static HTML/JS, no npm/build step) — every task's "test" step is a manual verification pass using the project's dev server (`.claude/launch.json` config `uni-dashboard`, port 4174) and the Browser pane tools, mirroring how prior work in this project was verified.
- Do not rename any existing CSS custom property — only change values — to avoid touching every usage site in files that can run 1000+ lines.
- Preserve all existing functionality exactly: goals/stack/water/uni progress counts, the water "+1" quick-add button, the "More"-panel-style grouping is replaced by the sidebar but every link it pointed to must still be reachable, and the cross-device Supabase sync engine in `topbar.js` must be untouched (do not modify anything between the `// -------- Cloud sync (Supabase) --------` comment and the `initCloudSync` function's closing brace).
- New brand colors: `--accent-label: #FF8C42` (labels/wordmark), and swap every file's existing brand "`--accent`"-style token to `#FF6D00`.
- New fonts: `"Onest"` (body/headline) and `"JetBrains Mono"` (labels/nav/eyebrows), loaded via:
  `<link rel="preconnect" href="https://fonts.googleapis.com">`
  `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`
  `<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">`

---

## File Structure

- Modify: `index.html` — `:root` token values, add font `<link>` tags
- Modify: `uni.html` — `:root` token values, add font `<link>` tags
- Modify: `health.html` — `:root` token values, add font `<link>` tags
- Modify: `gym.html` — `:root` token values, add font `<link>` tags
- Modify: `finance.html` — `:root` token values, add font `<link>` tags
- Modify: `po-water.html` — `:root` token values, add font `<link>` tags
- Modify: `topbar.js` — full CSS rewrite (sidebar + mobile bar), full HTML template rewrite (grouped nav), JS updates (group expand/collapse persistence, active-page highlighting, body padding class, rewired element IDs for progress counts)

---

### Task 1: Swap design tokens in `index.html`

**Files:**
- Modify: `index.html:10-40` (the `:root { ... }` block) and `index.html:3-8` (head, to add font links)

**Interfaces:**
- Consumes: nothing (first task)
- Produces: new `:root` values (`--bg: #000000`, `--card-bg: rgba(10,10,12,0.85)`, `--accent: #FF6D00`, `--accent-label: #FF8C42`, `--font` referencing "Onest", `--font-mono` referencing "JetBrains Mono", tightened `--r-lg/md/sm`) — later tasks (2 and topbar.js tasks) rely on this exact palette being consistent across all six pages.

- [ ] **Step 1: Add font preconnect + stylesheet links**

In `index.html`, find:
```html
<meta name="theme-color" content="#0a0a0c">
<link rel="manifest" href="manifest.json">
```

Replace with:
```html
<meta name="theme-color" content="#000000">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="manifest" href="manifest.json">
```

- [ ] **Step 2: Swap the `:root` token values**

Find the existing `:root` block:
```css
:root {
  --text-primary: #FAFAFA;
  --text-secondary: #B8B6B0;
  --text-tertiary: #76746E;
  --success: #6BE3A4;
  --warning: #F2C063;
  --danger: #FF6B6B;
  --accent: #E8896A;
  --font: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;

  --bg: #0a0a0c;
  --card-bg: rgba(255, 255, 255, 0.045);
  --card-bg-hover: rgba(255, 255, 255, 0.065);
  --card-border: rgba(255, 255, 255, 0.075);

  --r-lg: 20px;
  --r-md: 14px;
  --r-sm: 10px;
  --sp-2: 8px;
  --sp-3: 12px;
  --sp-4: 16px;
  --sp-5: 20px;
  --sp-6: 24px;
}
```

Replace with:
```css
:root {
  --text-primary: rgba(255, 255, 255, 0.92);
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-tertiary: rgba(255, 255, 255, 0.34);
  --success: #6BE3A4;
  --warning: #F2C063;
  --danger: #FF6B6B;
  --accent: #FF6D00;
  --accent-label: #FF8C42;
  --font: "Onest", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: "JetBrains Mono", "Fira Code", "Cascadia Code", "Courier New", monospace;

  --bg: #000000;
  --card-bg: rgba(10, 10, 12, 0.85);
  --card-bg-hover: rgba(20, 20, 24, 0.9);
  --card-border: rgba(255, 255, 255, 0.06);

  --r-lg: 14px;
  --r-md: 10px;
  --r-sm: 8px;
  --sp-2: 8px;
  --sp-3: 12px;
  --sp-4: 16px;
  --sp-5: 20px;
  --sp-6: 24px;
}
```

- [ ] **Step 3: Manual verification**

Start the dev server and load the page:
```bash
cd /Users/szelth/Downloads/my-dashboard
```
Use `mcp__Claude_Browser__preview_start` with `{"name": "uni-dashboard"}`, then `mcp__Claude_Browser__navigate` to `http://localhost:4174/index.html`, then `mcp__Claude_Browser__computer` `screenshot`.

Expected: page background is true black, headline/body text renders in a geometric sans (Onest — check `mcp__Claude_Browser__javascript_tool` with `getComputedStyle(document.body).fontFamily` includes `"Onest"`), no console errors via `mcp__Claude_Browser__read_console_messages` with `onlyErrors: true`.

- [ ] **Step 4: Commit**

```bash
cd /Users/szelth/Downloads/my-dashboard
git add index.html
git commit -m "Swap index.html to ZoeyOS-derived design tokens"
```

---

### Task 2: Swap design tokens in the remaining five pages

**Files:**
- Modify: `uni.html:6-34` (head + `:root`)
- Modify: `health.html:6-37` (head + `:root`)
- Modify: `gym.html:6-19` (head + `:root`)
- Modify: `finance.html:6-32` (head + `:root`)
- Modify: `po-water.html:19-32` (head + `:root`)

**Interfaces:**
- Consumes: the exact palette values established in Task 1 (`#000000` bg, `rgba(10,10,12,0.85)` card bg, `#FF6D00` accent, Onest/JetBrains Mono fonts)
- Produces: all six pages now share the same background/text/font/border palette. Task 3 (topbar.js sidebar) assumes every page it's injected into already has this palette active, so the sidebar's colors read correctly against the page background.

- [ ] **Step 1: `uni.html` — add font links and swap tokens**

Find:
```html
<meta name="theme-color" content="#0a0a0c">
<meta name="color-scheme" content="dark">
<link rel="manifest" href="manifest.json">
```
Replace with:
```html
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="dark">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="manifest" href="manifest.json">
```

Find:
```css
:root {
  --bg: #0a0a0c;
  --bg-card: rgba(255, 255, 255, 0.045);
  --bg-secondary: rgba(255, 255, 255, 0.035);
  --bg-input: rgba(0, 0, 0, 0.28);
  --bg-input-focus: rgba(0, 0, 0, 0.36);

  --border: rgba(255, 255, 255, 0.075);
  --border-soft: rgba(255, 255, 255, 0.04);
  --border-strong: rgba(255, 255, 255, 0.12);

  --text-primary: #FAFAFA;
  --text-secondary: #B8B6B0;
  --text-tertiary: #76746E;
  --text-quaternary: #4D4B47;

  --success: #6BE3A4;
  --warning: #F2C063;
  --danger: #FF6B6B;
  --info: #7DD3FC;

  --r-lg: 20px;
  --r-md: 14px;
  --r-sm: 10px;

  --font: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
}
```
Replace with:
```css
:root {
  --bg: #000000;
  --bg-card: rgba(10, 10, 12, 0.85);
  --bg-secondary: rgba(255, 255, 255, 0.035);
  --bg-input: rgba(0, 0, 0, 0.28);
  --bg-input-focus: rgba(0, 0, 0, 0.36);

  --border: rgba(255, 255, 255, 0.06);
  --border-soft: rgba(255, 255, 255, 0.04);
  --border-strong: rgba(255, 255, 255, 0.12);

  --text-primary: rgba(255, 255, 255, 0.92);
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-tertiary: rgba(255, 255, 255, 0.34);
  --text-quaternary: rgba(255, 255, 255, 0.2);

  --success: #6BE3A4;
  --warning: #F2C063;
  --danger: #FF6B6B;
  --info: #7DD3FC;
  --accent: #FF6D00;
  --accent-label: #FF8C42;

  --r-lg: 14px;
  --r-md: 10px;
  --r-sm: 8px;

  --font: "Onest", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: "JetBrains Mono", "Fira Code", "Cascadia Code", "Courier New", monospace;
}
```

- [ ] **Step 2: `health.html` — add font links and swap tokens**

Find:
```html
<meta name="theme-color" content="#0a0a0c">
<meta name="color-scheme" content="dark">
<link rel="manifest" href="manifest.json">
```
Replace with:
```html
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="dark">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="manifest" href="manifest.json">
```

Find:
```css
:root {
  --bg: #0a0a0c;
  --bg-card: rgba(255, 255, 255, 0.04);
  --bg-secondary: rgba(255, 255, 255, 0.035);
  --bg-input: rgba(0, 0, 0, 0.28);
  --bg-input-focus: rgba(0, 0, 0, 0.36);
  --bg-dropdown: rgba(15, 15, 18, 0.96);

  --border: rgba(255, 255, 255, 0.06);
  --border-soft: rgba(255, 255, 255, 0.04);
  --border-strong: rgba(255, 255, 255, 0.12);

  --text-primary: #FAFAFA;
  --text-secondary: #B8B6B0;
  --text-tertiary: #76746E;
  --text-quaternary: #4D4B47;

  --accent: #1D9E75;
  --accent-glow: rgba(29, 158, 117, 0.35);
  --warning: #FF8A4D;
  --warning-bg: rgba(163, 45, 45, 0.10);
  --tag-stack: #D8AB30;
  --tag-stack-bg: rgba(216, 171, 48, 0.15);

  --font: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
}
```
Replace with:
```css
:root {
  --bg: #000000;
  --bg-card: rgba(10, 10, 12, 0.85);
  --bg-secondary: rgba(255, 255, 255, 0.035);
  --bg-input: rgba(0, 0, 0, 0.28);
  --bg-input-focus: rgba(0, 0, 0, 0.36);
  --bg-dropdown: rgba(10, 10, 12, 0.96);

  --border: rgba(255, 255, 255, 0.06);
  --border-soft: rgba(255, 255, 255, 0.04);
  --border-strong: rgba(255, 255, 255, 0.12);

  --text-primary: rgba(255, 255, 255, 0.92);
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-tertiary: rgba(255, 255, 255, 0.34);
  --text-quaternary: rgba(255, 255, 255, 0.2);

  --accent: #1D9E75;
  --accent-glow: rgba(29, 158, 117, 0.35);
  --warning: #FF8A4D;
  --warning-bg: rgba(163, 45, 45, 0.10);
  --tag-stack: #D8AB30;
  --tag-stack-bg: rgba(216, 171, 48, 0.15);

  --font: "Onest", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: "JetBrains Mono", "Fira Code", "Cascadia Code", "Courier New", monospace;
}
```

Note: `--accent` on this page is a semantic "on track" green used for supplement-taken indicators, not the brand color — it is intentionally left as green per the Global Constraints note (Stage 1 targets shared shell + global background/typography, not per-page functional color semantics).

- [ ] **Step 3: `gym.html` — add font links and swap tokens**

Find:
```html
<meta name="theme-color" content="#0a0a0c">
<link rel="manifest" href="manifest.json">
```
Replace with:
```html
<meta name="theme-color" content="#000000">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="manifest" href="manifest.json">
```

Find:
```css
:root {
  --bg: #0a0a0b;
  --bg-card: #111113;
  --text-1: #ffffff;
  --text-2: rgba(255,255,255,0.6);
  --text-3: rgba(255,255,255,0.4);
  --text-4: rgba(255,255,255,0.25);
  --border: rgba(255,255,255,0.06);
  --border-strong: rgba(255,255,255,0.14);
  --accent: #ffffff;
  --good: #6ee7b7;
  --warn: #fbbf24;
  --bad: #ff8a8a;
  --font: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, SF Mono, Menlo, Consolas, monospace;
}
```
Replace with:
```css
:root {
  --bg: #000000;
  --bg-card: #0a0a0c;
  --text-1: rgba(255,255,255,0.92);
  --text-2: rgba(255,255,255,0.7);
  --text-3: rgba(255,255,255,0.4);
  --text-4: rgba(255,255,255,0.25);
  --border: rgba(255,255,255,0.06);
  --border-strong: rgba(255,255,255,0.14);
  --accent: #FF6D00;
  --good: #6ee7b7;
  --warn: #fbbf24;
  --bad: #ff8a8a;
  --font: "Onest", -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-mono: "JetBrains Mono", "Fira Code", "Cascadia Code", 'Courier New', monospace;
}
```

- [ ] **Step 4: `finance.html` — add font links and swap tokens**

Find:
```html
<meta name="theme-color" content="#0a0a0c">
<link rel="manifest" href="manifest.json">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
```
Replace with:
```html
<meta name="theme-color" content="#000000">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="manifest" href="manifest.json">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
```

Find:
```css
:root {
  --bg: #0A0A0B;
  --bg-deep: #050506;
  --bg-card: rgba(255, 255, 255, 0.04);
  --bg-secondary: rgba(255, 255, 255, 0.035);
  --glass-bg: rgba(255, 255, 255, 0.04);
  --glass-border: transparent;
  --glass-border-strong: transparent;
  --glass-shadow:
    0 1px 0 0 rgba(255, 255, 255, 0.06) inset,
    0 12px 40px rgba(0, 0, 0, 0.45),
    0 1px 2px rgba(0, 0, 0, 0.25);
  --text-primary: #FAFAFA;
  --text-secondary: #B8B6B0;
  --text-tertiary: #76746E;
  --text-quaternary: #4D4B47;
  --border: transparent;
  --border-soft: transparent;
  --accent: #E07658;
  --success: #6BE3A4;
  --warning: #F2C063;
  --danger: #FF6B6B;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --font: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  color-scheme: dark;
}
```
Replace with:
```css
:root {
  --bg: #000000;
  --bg-deep: #000000;
  --bg-card: rgba(10, 10, 12, 0.85);
  --bg-secondary: rgba(255, 255, 255, 0.035);
  --glass-bg: rgba(10, 10, 12, 0.85);
  --glass-border: transparent;
  --glass-border-strong: transparent;
  --glass-shadow:
    0 1px 0 0 rgba(255, 255, 255, 0.06) inset,
    0 12px 40px rgba(0, 0, 0, 0.45),
    0 1px 2px rgba(0, 0, 0, 0.25);
  --text-primary: rgba(255, 255, 255, 0.92);
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-tertiary: rgba(255, 255, 255, 0.34);
  --text-quaternary: rgba(255, 255, 255, 0.2);
  --border: transparent;
  --border-soft: transparent;
  --accent: #FF6D00;
  --accent-label: #FF8C42;
  --success: #6BE3A4;
  --warning: #F2C063;
  --danger: #FF6B6B;
  --radius-sm: 8px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --font: "Onest", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: "JetBrains Mono", "Fira Code", "Cascadia Code", "Courier New", monospace;
  color-scheme: dark;
}
```

- [ ] **Step 5: `po-water.html` — add font links and swap tokens**

Find:
```html
<meta name="theme-color" content="#0a0a0c">
<link rel="manifest" href="manifest.json">
```
Replace with:
```html
<meta name="theme-color" content="#000000">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="manifest" href="manifest.json">
```

Find:
```css
:root {
  --bg: #0a0a0b;
  --bg-card: #111113;
  --text-1: #ffffff;
  --text-2: rgba(255,255,255,0.6);
  --text-3: rgba(255,255,255,0.4);
  --text-4: rgba(255,255,255,0.25);
  --border: rgba(255,255,255,0.06);
  --border-strong: rgba(255,255,255,0.14);
  --good: #6ee7b7;
  --warn: #fbbf24;
  --bad: #ff8a8a;
  --info: #7DD3FC;
  --font: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, SF Mono, Menlo, Consolas, monospace;
}
```
Replace with:
```css
:root {
  --bg: #000000;
  --bg-card: #0a0a0c;
  --text-1: rgba(255,255,255,0.92);
  --text-2: rgba(255,255,255,0.7);
  --text-3: rgba(255,255,255,0.4);
  --text-4: rgba(255,255,255,0.25);
  --border: rgba(255,255,255,0.06);
  --border-strong: rgba(255,255,255,0.14);
  --good: #6ee7b7;
  --warn: #fbbf24;
  --bad: #ff8a8a;
  --info: #7DD3FC;
  --font: "Onest", -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-mono: "JetBrains Mono", "Fira Code", "Cascadia Code", 'Courier New', monospace;
}
```

- [ ] **Step 6: Manual verification**

For each of the five pages, use `mcp__Claude_Browser__navigate` to `http://localhost:4174/<page>.html` and `mcp__Claude_Browser__computer` `screenshot`. Expected: black background, no visually broken/unreadable text (e.g. dark-on-dark), no console errors.

- [ ] **Step 7: Commit**

```bash
cd /Users/szelth/Downloads/my-dashboard
git add uni.html health.html gym.html finance.html po-water.html
git commit -m "Swap remaining five pages to ZoeyOS-derived design tokens"
```

---

### Task 3: Rewrite `topbar.js` CSS — sidebar + mobile bar

**Files:**
- Modify: `topbar.js` (the `const css = \`...\`;` template literal, currently spanning from `// -------- CSS --------` to the closing `` ` `` before `// -------- HTML --------`)

**Interfaces:**
- Consumes: the palette established in Tasks 1–2 (all pages now define `--bg: #000000` etc. — but note `topbar.js`'s own CSS block does NOT reference page-level custom properties, it hardcodes its own colors, consistent with how the existing topbar CSS already hardcodes e.g. `#0a0a0b`, `#6ee7b7`, so this task hardcodes the new palette values directly rather than relying on `var(--x)`)
- Produces: CSS classes `.kairos-sidebar`, `.kairos-wordmark`, `.kairos-nav`, `.kairos-nav-item`, `.kairos-nav-group`, `.kairos-nav-caret`, `.kairos-nav-subitems`, `.kairos-nav-subitem`, `.kairos-nav-count`, `.kairos-sidebar-footer`, `.kairos-water-quickadd`, `.kairos-mobile-bar`, `.kairos-mobile-sheet`, `.kairos-mobile-sheet-row` — Task 4 (HTML) and Task 5 (JS) reference these exact class names. Body gets classes `.has-kairos-sidebar` (desktop padding) and `.has-kairos-bottom-nav` (mobile padding, replaces the old `.has-topbar-bottom-nav`).

- [ ] **Step 1: Replace the entire CSS template literal**

In `topbar.js`, find the whole block starting at:
```js
  // -------- CSS --------
  const css = `
```
and ending at the closing backtick immediately before:
```js
`;

  // -------- HTML --------
```

Replace the entire template literal content (everything between the backticks) with:

```css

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
.kairos-water-quickadd.flash { background: rgba(125, 211, 252, 0.28); }
.kairos-water-quickadd .kairos-pill-dot { width: 6px; height: 6px; border-radius: 50%; background: #7DD3FC; flex-shrink: 0; }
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

body.has-kairos-bottom-nav { padding-bottom: 76px; padding-left: 0; }

@media (max-width: 860px) {
  .kairos-sidebar { display: none; }
  .kairos-mobile-bar { display: flex; }
  body.has-kairos-sidebar { padding-left: 0; }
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
```

- [ ] **Step 2: Commit**

```bash
cd /Users/szelth/Downloads/my-dashboard
git add topbar.js
git commit -m "Rewrite topbar.js CSS: sidebar shell replaces top pill-bar"
```

Note: this commit intentionally leaves `topbar.js` non-functional (HTML template and JS still reference the old classes) — Tasks 4 and 5 complete it. This is acceptable mid-plan state since the plan is executed task-by-task before the final verification task.

---

### Task 4: Rewrite `topbar.js` HTML template — grouped sidebar markup

**Files:**
- Modify: `topbar.js` (the `const html = \`...\`;` template literal)

**Interfaces:**
- Consumes: CSS classes from Task 3
- Produces: DOM structure with `id="kairosSidebar"`, `id="kairosMobileBar"`, `id="kairosMobileSheet"`, `id="kairosMobileMenuBtn"`, nav items carrying `data-page="<file>.html"` — Task 5 (JS) queries these exact ids/attributes to wire active-state, group toggling, and progress counts. Existing progress-count element ids are preserved: `topbarGoalsCount`, `topbarStackCount`, `topbarWaterCount`, `topbarUniCount`, `topbarWaterAdd`.

- [ ] **Step 1: Replace the entire HTML template literal**

Find the block starting at:
```js
  // -------- HTML --------
```
and ending at the closing backtick immediately before:
```js
`;

  function injectStyleAndHTML() {
```

Replace the `const html = \`...\`;` content with:

```js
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
```

Note: two of the progress-count spans in the sidebar footer / mobile sheet duplicate the same info shown next to their nav items (`topbarWaterCountFooter`, `topbarGoalsCountMobile`, `topbarUniCountMobile`, `topbarStackCountMobile`) using distinct ids — Task 5 updates `render()` to populate all of them, not just the originals, since an id can only be used once per document.

- [ ] **Step 2: Commit**

```bash
cd /Users/szelth/Downloads/my-dashboard
git add topbar.js
git commit -m "Rewrite topbar.js HTML template: grouped sidebar + mobile sheet markup"
```

---

### Task 5: Rewrite `topbar.js` JS — injection, active-state, group toggling, rewired counts

**Files:**
- Modify: `topbar.js` (the `injectStyleAndHTML`, `render`, and `boot` functions, plus new functions for group toggling and active-page detection)

**Interfaces:**
- Consumes: DOM structure from Task 4, CSS classes from Task 3
- Produces: `boot()` now calls `injectStyleAndHTML()` (adds `has-kairos-sidebar`/`has-kairos-bottom-nav` body classes instead of the old `has-topbar-bottom-nav`), `markActivePage()`, `wireGroupToggles()`, `wireMobileSheet()`. `render()` populates every count span id from Task 4. This is the last task before the plan's own verification step; nothing later in this plan depends on names from this task, but Stage 2+ plans (Home panel, Calendar, etc.) will read `topbarGoalsCount` etc. exactly as before — those ids are unchanged, only new duplicate-id spans were added alongside them.

- [ ] **Step 1: Replace `injectStyleAndHTML` and the old `wireMorePanel`/mobile-menu wiring**

Find:
```js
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
```

Replace with:
```js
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
```

- [ ] **Step 2: Update `render()` to populate every duplicated count span**

Find:
```js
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
```

Replace with:
```js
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
```

Note: there is no plain `topbarWaterCount` id in the new markup (Task 4) — the only water count shown is `topbarWaterCountFooter` in the sidebar footer, so `render()` does not attempt to set it. The old per-pill `warn`/`miss` status coloring and the "More" alert badge (which read `classifyStatus`/`setPillStatus`) are intentionally dropped in this rewrite — the sidebar's `data-active` highlight is the only state styling for Stage 1. `classifyStatus` and `setPillStatus` become unused after this change; Step 2.5 below removes them.

- [ ] **Step 2.5: Remove now-unused `classifyStatus`/`setPillStatus` functions**

Find and delete this block entirely (it directly precedes the old `render()` you just replaced):
```js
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
```

Confirm no other reference to `classifyStatus` or `setPillStatus` remains in the file:
```bash
cd /Users/szelth/Downloads/my-dashboard
grep -n "classifyStatus\|setPillStatus" topbar.js
```
Expected: no output (empty).

- [ ] **Step 3: Update `boot()` to wire the new pieces and the mobile water button**

Find:
```js
  function boot() {
    injectStyleAndHTML();
    const btn = document.getElementById('topbarWaterAdd');
    if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); addWater(); });
    wireMorePanel();
    render();
    lockGestures();
    startModalLock();
    initCloudSync();
```

Replace with:
```js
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
```

(The rest of `boot()` — event listeners for `storage`, `dashboard-sync`, `focus`, `visibilitychange`, and `setInterval(render, 30 * 1000)` — is unchanged.)

- [ ] **Step 4: Update `addWater()`'s flash animation to target both buttons**

Find:
```js
    const btn = document.getElementById('topbarWaterAdd');
    if (btn) {
      btn.classList.add('flash');
      setTimeout(() => btn.classList.remove('flash'), 220);
    }
  }
```
(inside `addWater()`)

Replace with:
```js
    ['topbarWaterAdd', 'kairosMobileWaterAdd'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 220);
    });
  }
```

- [ ] **Step 5: Commit**

```bash
cd /Users/szelth/Downloads/my-dashboard
git add topbar.js
git commit -m "Wire sidebar injection, active-page state, group toggles, rewired counts"
```

---

### Task 6: Full manual verification pass (all six pages, desktop + mobile)

**Files:** none (verification only)

**Interfaces:**
- Consumes: everything from Tasks 1–5
- Produces: confirmation that Stage 1 is regression-free and ready to build Stage 2 (Home Kairos panel) on top of

- [ ] **Step 1: Start the dev server**

Use `mcp__Claude_Browser__preview_start` with `{"name": "uni-dashboard"}`.

- [ ] **Step 2: Desktop pass — sidebar renders and navigates correctly**

Use `mcp__Claude_Browser__resize_window` with `{"width": 1280, "height": 900}`, then for each of `index.html`, `uni.html`, `health.html`, `gym.html`, `finance.html`, `po-water.html`:
- `mcp__Claude_Browser__navigate` to `http://localhost:4174/<page>`
- `mcp__Claude_Browser__computer` `screenshot`

Expected each time: black background, left sidebar visible with KAIROS_ wordmark, School/Health groups expanded showing their sub-items, the current page's own nav item/sub-item highlighted in orange (`data-active="true"`), main content pushed right (not overlapping the sidebar), no console errors (`mcp__Claude_Browser__read_console_messages` with `onlyErrors: true`).

- [ ] **Step 3: Sidebar group collapse persists across reload**

On `index.html`: use `mcp__Claude_Browser__find` to locate the "HEALTH" group button, click it (should collapse), reload the page, screenshot — expected: Health group is still collapsed (persisted via `kairos:sidebar-groups` in localStorage).

- [ ] **Step 4: Progress counts still populate correctly**

Use `mcp__Claude_Browser__javascript_tool` on `index.html` to run:
```js
JSON.stringify({
  goals: document.getElementById('topbarGoalsCount').textContent,
  stack: document.getElementById('topbarStackCount').textContent,
  water: document.getElementById('topbarWaterCountFooter').textContent,
  uni: document.getElementById('topbarUniCount').textContent
})
```
Expected: real values like `"0/0"` or `"1/3"`, not `"—/—"` (which would indicate `render()` never ran).

- [ ] **Step 5: Water quick-add still works and still syncs**

On any page, use `mcp__Claude_Browser__computer` to click the sidebar's water quick-add button, then re-run the same `javascript_tool` check from Step 4 — the water count should have incremented. Confirm no console errors.

- [ ] **Step 6: Mobile pass — bottom bar + sheet**

Use `mcp__Claude_Browser__resize_window` with `{"width": 390, "height": 844}`, navigate to `index.html`, screenshot — expected: sidebar hidden, bottom bar visible with KAIROS_/water+1/Menu, page content not hidden behind the bar (`has-kairos-bottom-nav` padding applied). Click "Menu" — expected: sheet slides up listing Home/School/Health/Finance rows with counts, each row navigates correctly when clicked.

- [ ] **Step 7: Cloud sync regression check**

Use `mcp__Claude_Browser__javascript_tool` on `index.html` to confirm the sync engine is still intact and untouched:
```js
JSON.stringify({ hasSupabase: !!window.supabase })
```
Expected: `{"hasSupabase":true}`. Add a goal via the existing UI, wait ~1s, and verify (via a `curl` to the Supabase REST endpoint, same pattern used earlier in this project) that the push still lands — this confirms Task 3–5's rewrite of `injectStyleAndHTML`/`boot` didn't disturb `initCloudSync()`, which Global Constraints required to stay untouched.

- [ ] **Step 8: Clean up test data and stop the server**

Use `mcp__Claude_Browser__javascript_tool` to run `localStorage.clear()` on the test page, then `mcp__Claude_Browser__preview_stop` with the server id returned by Step 1.

- [ ] **Step 9: Final commit (if Step 3–7 required any fixes)**

If verification uncovered bugs, fix them, re-run the relevant verification step, then:
```bash
cd /Users/szelth/Downloads/my-dashboard
git add -A
git commit -m "Fix Stage 1 verification issues"
```

If no fixes were needed, this step is a no-op — the plan is complete as of Task 5's commit.

---

## Self-Review Notes

**Spec coverage:** This plan implements spec section 1 (Visual system) in full and spec section 2 (Navigation shell) in full, scoped to pages/links that exist today. Sections 3–7 (Home/Kairos panel, Calendar, new trackers, export/import, Google auth) are explicitly out of scope for Stage 1 and will each get their own plan, per the spec's own Risks section and this skill's scope-check rule.

**Placeholder scan:** No TBD/TODO; every CSS/JS/HTML block above is complete, copy-pasteable code, not a description of code.

**Type/name consistency:** `topbarGoalsCount`, `topbarStackCount`, `topbarWaterCount`, `topbarUniCount`, `topbarWaterAdd` (ids) are preserved exactly as they exist today so nothing outside `topbar.js` (e.g. any future page reading these ids) breaks. New ids (`topbarGoalsCountMobile`, `topbarStackCountMobile`, `topbarUniCountMobile`, `topbarWaterCountFooter`) are introduced consistently in both the Task 4 markup and the Task 5 `render()` rewrite.
