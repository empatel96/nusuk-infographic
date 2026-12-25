# Nusuk Hajj → Infographic (v2)

React + Vite rewrite of the v1 vanilla-JS app. Same features, cleaner shell, no scroll gremlins.

## Run

```
cd v2
npm install
npm run dev
```

Opens on http://localhost:5173 by default.

## Build

```
npm run build
```

Outputs to `dist/`. Deploy that folder to Vercel or Netlify.

## Structure

```
src/
  App.jsx                 — layout + state
  main.jsx                — entry
  components/
    Controls.jsx          — textareas + FX + Generate + Downloads
    RoomPanel.jsx         — room chip grid with +/- controls
    FlightPanel.jsx       — flight option cards
    Preview.jsx           — financial-statement style preview
  lib/
    parse.js              — DOM parsers for all three Nusuk pages
    recompute.js          — price breakdown from fields + baselines
    buildSvg.js           — SVG builder + PNG export
  styles/app.css          — one stylesheet, scoped by class name
```

## Scroll handling

Document and body are locked at `100dvh` with `overflow: hidden`. The left aside and right section each have their own `overflow-y: auto`. No sticky, no `max-height: calc(...)`, no scroll gymnastics. Below 900px wide, the two columns stack and the page scrolls normally.
