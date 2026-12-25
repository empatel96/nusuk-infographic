# Nusuk Hajj → Infographic

Paste the HTML of a Nusuk Hajj booking configuration page, get a cream-and-green SVG/PNG summary.

## Use

Open `index.html` in a browser. Right-click the Nusuk configuration page → View Page Source → copy all. Paste into the textarea, set the GBP-per-SAR rate, hit **Generate**. Download SVG or PNG.

## Run locally

Any static server. Example:
```
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

### Vercel
```
vercel --prod
```
Pick "Other" at the framework prompt.

### Netlify
Drag the folder onto <https://app.netlify.com/drop>, or:
```
netlify deploy --prod --dir .
```

Both are free for a static site this small.

## Files

- `index.html` — form
- `app.js` — parser, template wiring, downloads
- `template.js` — SVG template
- `styles.css` — form styling

No build step. No backend. No dependencies.
