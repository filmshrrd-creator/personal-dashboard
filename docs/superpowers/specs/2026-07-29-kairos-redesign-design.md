# Kairos redesign — design spec

**Date:** 2026-07-29
**Status:** Approved by user, ready for implementation planning

## Summary

Rebrand and restructure the personal dashboard ("My Dashboard") into **Kairos** — a
ZoeyOS-inspired, single-home planner covering school, health, work/content, and
finance, with real per-account cloud sync (Google sign-in) replacing the current
shared-key sync. This is one large, coherent project; it should be broken into an
ordered, shippable implementation plan rather than built as one change.

## Background / why

The user is a college student who wants one place — checked daily, on phone or
laptop — that shows goals, university applications, class schedule, lecture
recordings, health trackers, and content-creation work (freelance/creative posting
for Tempo, a Yuna Instagram account, and Gaia Longevity). They pointed at
[zoeyos.com/what-is-zoey-os](https://zoeyos.com/what-is-zoey-os/) as the aesthetic
and organizing metaphor to follow: a named AI presence ("Kairos"), a dark
cinematic visual system, and a persistent sidebar of life areas.

The current app (6 static HTML pages + a shared `topbar.js`, `localStorage` +
Supabase mirror) already has the right bones — card-based trackers, a working
cross-device sync engine, per-page localStorage keys — so this is a redesign and
extension of that foundation, not a rewrite.

## Non-goals (explicitly out of scope for this spec)

- Voice input, AI chat assistant / LLM-driven actions ("Jarvis brain") — a
  separate future phase.
- Real Google Classroom OAuth integration — needs a real backend; "Assignments"
  stays a placeholder card under School until that phase.
- Storing actual lecture audio/transcripts — Granola integration is a labeled
  link list only.
- Global (Cmd+K) search, browser notifications, GPA tracker, Pomodoro timer —
  good future ideas, deliberately deferred.

## 1. Visual system

Replace the current design tokens (used across `index.html`, `uni.html`,
`topbar.js`, and the rest) with a ZoeyOS-derived system. Exact values were pulled
from zoeyos.com's computed styles, not guessed:

- **Background:** `#000000` (true black; current cards' near-black `#0a0a0c` becomes
  the panel tint, not the page background)
- **Fonts:** "Onest" (headlines/body; load via Google Fonts, fallback to the
  existing `-apple-system` stack) and **"JetBrains Mono"** (all labels, nav,
  eyebrows, buttons — bold, uppercase, wide letter-spacing ~0.12–0.22em)
- **Accent colors:** `#FF8C42` (labels/wordmark), `#FF6D00` (headline highlights,
  buttons, active nav state) — replaces the current single `#E8896A`
- **Text opacity:** white at 92% / 70% / 34% for primary / secondary / dim
- **Cards/panels:** `rgba(10,10,12,0.85)` background, `blur(12px)`, 1px solid
  `rgba(255,255,255,0.06)` border, 8–14px radius (tighter than the current
  14–20px scale), shadow = soft black shadow + faint orange glow
- **Buttons:** small uppercase mono text, near-black fill, 1px orange-tinted
  border at 25% opacity, 8px radius

This token set replaces the existing `:root` variables in every page; component
structure (bento grids, stat tiles, list rows) stays, just restyled.

## 2. Navigation shell — persistent sidebar

Replaces the current top pill-bar + "More" dropdown (`topbar.js`) with a
persistent left sidebar on desktop, collapsing to the existing bottom-tab-bar +
slide-up sheet pattern on mobile (same grouping, different presentation — the
mobile work already built isn't thrown away).

```
KAIROS_

● HOME
● CALENDAR
▸ SCHOOL
    Uni Applications
    Class Schedule
    Lecture Recordings
    Assignments (soon)
▸ HEALTH
    Daily Stack
    Sleep
    Water
    Gym
▸ WORK
    Content Pipeline
● FINANCE
```

Groups (School/Health/Work) are collapsible/expandable, VS Code activity-bar
style. Active page is highlighted in accent orange. This is a bigger change than
a style swap — it's a new shared shell component that every page renders through,
still self-injected via a shared script (the `topbar.js` pattern), not a SPA
rewrite (pages stay separate HTML files with full navigation between them).

## 3. Home — the Kairos presence panel

New hero block at the top of the home page, styled as ZoeyOS's signature
"media-frame": mac-dot title bar, "KAIROS" wordmark, a live status badge showing
current day-phase (reuses the existing Day Ring phase logic, e.g. "AFTERNOON"), a
greeting headline ("Good afternoon. — **Kairos**" with the name in accent orange),
and a subcopy line summarizing today (e.g. "3 goals left · 2 things due this
week"). The existing Day Ring, Up Next, and To Do List stay directly below it,
restyled with the new tokens but structurally unchanged — this is additive, not a
replacement of working functionality.

Also on Home: a **quick-capture inbox** — a single fast text input for jotting a
thought/task without deciding upfront where it belongs (a Goal? School? Work?).
Captured items land in a small "unsorted" list with a "move to..." action per
item (assigns it to Goals, Content Pipeline, School, etc., or deletes it). This
is the friction-free capture step that makes a planner get used daily.

## 4. Calendar (new page: `calendar.html`)

Month-grid view. Automatically pulls in (read-only, computed):
- Uni application deadlines and test/interview dates (existing `uni:apps` /
  `uni:dates`)
- Class schedule blocks (new, recurring weekly)
- Content Pipeline due-dates (new)

Plus manually-added calendar-only events (`calendar:events` key). Day cells show
event-density dots; clicking a day opens an agenda list for that day. This
becomes the fuller companion to the Up Next list on Home, not a replacement for
it.

## 5. New trackers

All follow the existing tracker pattern established by `uni.html`: a card list +
an add-form, localStorage-backed, synced via the existing multi-bucket sync
engine in `topbar.js` (each gets added to `SYNC_BUCKETS`).

### Sleep (new page: `sleep.html`)
Log bedtime / wake time, computed hours slept, history list, weekly-average stat
tile. Same visual pattern as Daily Stack / Water.

### Class Schedule (new page: `schedule.html`)
Weekly recurring blocks: course name, day(s) of week, start/end time, location.
Feeds the Calendar as recurring events.

### Lecture Recordings (new page: `recordings.html`)
Labeled link list — class name, date, tags, a link to the recording in Granola.
No audio/transcript storage; this is an organized index, not a media host.

### Content Pipeline (new page: `content.html`, under Work)
Reuses the Uni Applications pattern directly (status-staged list + deadline +
notes), relabeled for content work: idea → drafting → scheduled → posted, with a
"channel" field (Tempo / Yuna IG / Gaia Longevity) instead of "course," and a due
date instead of an application deadline.

## 6. Data export / import

Given how much now lives in this app, a safety net: a settings area (or a card
on Home) with **"Export all data"** (serializes every synced localStorage key to
a downloadable JSON file) and **"Import"** (restores from that file). This is
independent of the Google sign-in work below — it's a local safety net that
exists regardless of cloud sync state.

## 7. Authentication — Google sign-in via Supabase Auth

Replaces the current sync model (a single shared `app_state` row per bucket,
protected only by an API key sitting in a private GitHub repo) with real
per-account data:

- Add Supabase Auth with the Google OAuth provider (one-time setup in the
  Supabase dashboard + a Google Cloud OAuth client — user will need to do the
  Google Cloud portion themselves, same pattern as the earlier Supabase table
  setup).
- Add a `user_id` column to `app_state` (or move to a new per-user table); RLS
  policies change from `using (true) with check (true)` to
  `using (auth.uid() = user_id)`.
- Add a sign-in screen/button (shown when there's no active session) gating
  access to synced data — local-only use without signing in should still work
  (falls back to localStorage-only, same as today when Supabase credentials are
  placeholders).
- `topbar.js`'s sync engine gets the current `auth.uid()` attached to every
  read/write instead of using fixed bucket-key strings alone.
- This also closes the security gap noted earlier (open read/write to anyone
  with the key) — properly, not just by hiding the repo.

## Architecture notes

- Still no backend server — Supabase (Postgres + Auth + Realtime) remains the
  only external dependency, consistent with the existing setup.
- New pages follow the exact file/structure conventions already established
  (`<style>` in `<head>`, vanilla JS IIFE at the bottom, shared `topbar.js` for
  the sidebar shell and sync).
- Existing pages (`gym.html`, `finance.html`, `health.html`, `po-water.html`,
  `uni.html`, `index.html`) get the new visual tokens and the new sidebar shell,
  but their internal logic is untouched except where noted (Home's new hero
  panel + quick-capture inbox).

## Risks / open questions for the implementation plan

- This is a large project. The implementation plan should sequence it into
  shippable stages (e.g.: 1. visual tokens + sidebar shell, 2. Home Kairos panel
  + quick-capture inbox, 3. Calendar, 4. new trackers, 5. export/import, 6. Google
  auth) rather than one giant change.
- Google OAuth setup requires the user to create credentials in Google Cloud
  Console — needs clear, walked-through instructions, same as the Supabase table
  setup earlier in this project.
- Moving from a fully-open RLS policy to `auth.uid()`-scoped policies means
  existing synced data (under the old fixed bucket keys) needs a one-time
  migration path to the signed-in user's `user_id` once they first log in.
