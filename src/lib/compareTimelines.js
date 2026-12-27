import { defaultPalette, timelineBlock } from './buildSvg.js';
import { hajjWindow } from './hajjDates.js';

const WIDTH = 900;
const DAY = 86400000;
const MONTH = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function isoToDmy(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}-${MONTH[parseInt(m, 10) - 1]}-${y}`;
}

function msToDmy(ms) {
  const d = new Date(ms);
  return `${String(d.getUTCDate()).padStart(2, '0')}-${MONTH[d.getUTCMonth()]}-${d.getUTCFullYear()}`;
}

function toUTCFromIso(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

// ponytail: packages-list.json has no per-city night split, so we fabricate
// a standard Hajj phasing (Madinah → Makkah → Aziziyah/Mina → Makkah).
// Replace with real hotel check-in/out data when it's available.
function defaultHotels(startMs, endMs, shifting = true, startsIn = 'madinah') {
  const win = hajjWindow(startMs, endMs);
  if (!win) return [];
  const minaStart = win.startMs;
  const minaEnd = minaStart + win.labels.length * DAY;
  const tripEndExclusive = endMs + DAY;
  const preMinaDays = Math.max(0, Math.round((minaStart - startMs) / DAY));
  const postMinaDays = Math.max(0, Math.round((tripEndExclusive - minaEnd) / DAY));
  const budget = startsIn === 'makkah' ? postMinaDays : preMinaDays;
  const madinahNights = Math.min(3, Math.floor(budget / 2));

  const mk = (city, cityName, inMs, outMs) =>
    ({ city, cityName, checkIn: msToDmy(inMs), checkOut: msToDmy(outMs) });

  const hotels = [];

  if (startsIn === 'madinah') {
    const madinahOut = startMs + madinahNights * DAY;
    if (madinahNights > 0) hotels.push(mk('madinah', 'Madinah', startMs, madinahOut));
    if (shifting) {
      if (minaStart > madinahOut) hotels.push(mk('makkah', 'Makkah', madinahOut, minaStart));
      hotels.push(mk('aziziyah', 'Aziziyah', minaStart, minaEnd));
      if (tripEndExclusive > minaEnd) hotels.push(mk('makkah', 'Makkah', minaEnd, tripEndExclusive));
    } else {
      hotels.push(mk('makkah', 'Makkah', madinahOut, tripEndExclusive));
    }
  } else {
    // starts in Makkah, Madinah at the end
    const madinahIn = tripEndExclusive - madinahNights * DAY;
    if (shifting) {
      if (minaStart > startMs) hotels.push(mk('makkah', 'Makkah', startMs, minaStart));
      hotels.push(mk('aziziyah', 'Aziziyah', minaStart, minaEnd));
      if (madinahIn > minaEnd) hotels.push(mk('makkah', 'Makkah', minaEnd, madinahIn));
    } else {
      hotels.push(mk('makkah', 'Makkah', startMs, madinahIn));
    }
    if (madinahNights > 0) hotels.push(mk('madinah', 'Madinah', madinahIn, tripEndExclusive));
  }
  return hotels;
}

// items: [{ title, startDate, endDate }]  (ISO strings)
export function buildCompareSvg(items, paletteOverride) {
  const p = { ...defaultPalette, ...(paletteOverride || {}) };

  const rangeStartMs = Math.min(...items.map((x) => toUTCFromIso(x.startDate)));
  const rangeEndMs = Math.max(...items.map((x) => toUTCFromIso(x.endDate)));

  const topPad = 70;
  const rowGap = 24;
  let y = topPad;
  const blocks = [];

  for (const item of items) {
    const startMs = toUTCFromIso(item.startDate);
    const endMs = toUTCFromIso(item.endDate);
    const f = {
      outbound: { date: isoToDmy(item.startDate) },
      return_: { date: isoToDmy(item.endDate) },
      hotels: item.hotels || defaultHotels(startMs, endMs, item.shifting !== false, item.startsIn || 'madinah'),
    };
    const b = timelineBlock(f, y, p, { title: item.title, rangeStartMs, rangeEndMs, rightMeta: item.rightMeta || '' });
    blocks.push(b.svg);
    y += b.height + rowGap;
  }

  const svgH = y + 20;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${svgH}" font-family="-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.bgFrom}"/>
      <stop offset="1" stop-color="${p.bgTo}"/>
    </linearGradient>
    <style>
      .section { font-size: 20px; font-weight: 800; fill: ${p.primary}; letter-spacing: 0.3px; }
    </style>
  </defs>
  <rect width="${WIDTH}" height="${svgH}" fill="url(#bg)"/>
  <text x="60" y="42" font-size="24" font-weight="800" fill="${p.primary}" letter-spacing="0.5">Package Day Comparison</text>
  ${blocks.join('\n')}
</svg>`;
}
