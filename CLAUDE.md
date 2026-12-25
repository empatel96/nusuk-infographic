# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```
npm install       # first time
npm run dev       # http://localhost:5173
npm run build     # outputs to dist/
npm run preview   # serve the built dist/
```

No tests, no linter, no typechecker. Vite + React, that's it.

Deploys to Netlify via `netlify.toml` (publish `dist`, SPA redirect wired).

## Two apps in one repo

- **Root (`/`, `src/`)** — v2. React + Vite. This is the active app.
- **`v1/`** — original vanilla-JS prototype. Static, no build step. Kept for reference; don't change unless asked.

## Architecture

The app takes HTML pasted from three Nusuk booking pages (booking config, rooming, flight list), parses it, lets the user tweak rooms/flights, and renders an infographic (preview + SVG/PNG download).

**Data flow:**

```
pasted HTML  ──parse.js──▶  fields  ──recompute.js──▶  prices
                             │                          │
                             └──────▶ viewFields ◀──────┘
                                        │
                           ┌────────────┴────────────┐
                           ▼                         ▼
                     Preview.jsx (DOM)       buildSvg.js (SVG → PNG)
```

- **`src/lib/parse.js`** — DOM parsers for the three Nusuk pages. Entry point is `toFields(doc, fxRate, roomingDoc?, flightDoc?)`. Returns a `fields` object plus a `_baseline` snapshot used by recompute.
- **`src/lib/recompute.js`** — `recomputePrices(fields)` returns the money block. Key idea: it works from the **baseline** captured at parse time plus **diffs** from user edits (room qty changes, picked flight). It does not resum everything. Touch with care.
- **`src/lib/buildSvg.js`** — builds the SVG string from `viewFields`, converts to PNG via canvas.
- **`src/App.jsx`** — all state lives here. `bookings[]` (each has its own pasted HTML + parsed fields), `activeId`, shared `fx` rate.

## State and persistence

- One `localStorage` key: `nusuk-infographic:v1`. Shape is `{ version, bookings, activeId, fx, fxDate }`.
- `migrate(saved)` in `App.jsx` handles the old single-booking shape. Keep it when evolving the schema — people have existing data.
- FX rate auto-fetches from `api.frankfurter.dev` (SAR→GBP) on mount, falls back to 0.21.
- Feature flags via `?flagName=1` in the URL, persisted to `localStorage` under `nusuk:flags:*`. Current flag: `downloadSvg`.

## Scroll layout (don't break this)

`html`/`body` are locked at `100dvh` with `overflow: hidden`. The left aside and right section each have their own `overflow-y: auto`. No sticky, no `max-height: calc(...)`. Below 900px the columns stack and the page scrolls normally. If you add layout, follow this pattern or everything regresses.

## Favicon

Inline SVG emoji in `index.html` (`<link rel="icon" href="data:image/svg+xml,...">`). No file to ship.
