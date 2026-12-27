[![Netlify Status](https://api.netlify.com/api/v1/badges/52fef03c-778b-4872-963d-d4effff9a37b/deploy-status)](https://app.netlify.com/projects/nusuk-package-previewer/deploys)

# Nusuk Hajj → Infographic

Paste HTML from a Nusuk Hajj booking, get a shareable infographic (PNG) and a text summary.

Deployed on Netlify. See `netlify.toml`.

## Run

```
npm install
npm run dev       # http://localhost:5173
npm run build     # outputs to dist/
npm run preview   # serve the built dist/
```

No tests, no linter, no typechecker. Vite + React.

## The two apps

- **Root (`src/`)** — v2, React + Vite. This is the active app.
- **`v1/`** — original vanilla-JS prototype. Static, no build. Kept for reference.

## What you paste

Three HTML inputs, pasted from three Nusuk pages:

| Input    | Where it comes from                                             | Required |
|----------|-----------------------------------------------------------------|----------|
| Booking  | `hajj.nusuk.sa/...` checkout page                               | yes      |
| Rooming  | `hajj.nusuk.sa/package/.../booking/rooms/configure/...`         | optional |
| Flights  | `hajj.nusuk.sa/package/.../booking/.../flights/configure`       | optional |

A bookmarklet in the app copies the current page's HTML to the clipboard.

## Data flow

```
pasted HTML ──parse.js──▶ fields ──recompute.js──▶ prices
                            │                         │
                            └──────▶ viewFields ◀─────┘
                                       │
                          ┌────────────┴────────────┐
                          ▼                         ▼
                    Preview.jsx (DOM)       buildSvg.js (SVG → PNG)
```

- **`src/lib/parse.js`** — DOM parsers for the three Nusuk pages. Entry point: `toFields(doc, fxRate, roomingDoc?, flightDoc?)`. Returns `fields` plus a `_baseline` snapshot used by recompute.
- **`src/lib/recompute.js`** — `recomputePrices(fields)` returns the money block. Works from the baseline captured at parse time plus diffs from user edits (room qty, picked flight). It does not resum everything. Touch with care.
- **`src/lib/buildSvg.js`** — builds the SVG string from `viewFields`, converts to PNG via canvas.
- **`src/App.jsx`** — all state lives here. `bookings[]` (each has its own pasted HTML + parsed fields), `activeId`, shared `fx` rate.

## Structure

```
src/
  App.jsx                 — layout + state
  main.jsx                — entry
  components/
    Controls.jsx          — textareas, FX, Generate, downloads, backups
    RoomPanel.jsx         — room chip grid with +/- controls
    FlightPanel.jsx       — flight option cards
    Preview.jsx           — on-screen preview
    Tabs.jsx              — booking tabs (multi-booking)
    CompareTable.jsx      — side-by-side compare view
    Toast.jsx             — status messages
    HelpModal.jsx         — in-app help
  lib/
    parse.js              — DOM parsers (parseDate, nightsBetween, toFields, ...)
    recompute.js          — price breakdown from fields + baselines
    buildSvg.js           — SVG builder + PNG export
  styles/app.css          — one stylesheet, scoped by class name
```

## Persistence

One `localStorage` key: `nusuk-infographic:v1`. Shape:

```
{ version, bookings, activeId, fx, fxDate }
```

`migrate(saved)` in `App.jsx` handles the old single-booking shape. Keep it when evolving the schema — existing users have saved data.

FX rate auto-fetches from `api.frankfurter.dev` (SAR→GBP) on mount, falls back to 0.21. User can override in the UI.

## Feature flags

Via `?flagName=1` in the URL, persisted to `localStorage` under `nusuk:flags:*`. Current flag: `downloadSvg`.

## Scroll layout (don't break this)

`html`/`body` are locked at `100dvh` with `overflow: hidden`. The left aside and right section each have their own `overflow-y: auto`. No sticky, no `max-height: calc(...)`. Below 900px the columns stack and the page scrolls normally. New layout should follow this pattern or everything regresses.
