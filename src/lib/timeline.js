import { parseDate } from './parse.js';
import { hajjWindow } from './hajjDates.js';

const DAY_MS = 86400000;
const WEEKDAY = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Parse "DD-MMM-YYYY" to UTC midnight ms. Avoids DST slippage in day math.
function toUTC(dmyY) {
  const p = parseDate(dmyY);
  if (!p) return null;
  const monthIdx = MONTH.indexOf(p.mmm.toUpperCase().slice(0, 3));
  if (monthIdx < 0) return null;
  return Date.UTC(parseInt(p.yyyy, 10), monthIdx, p.dd);
}

function cityForDay(dayMs, hotels) {
  // Pass 1: dayMs in [checkIn, checkOut). Pass 2: dayMs === checkOut (returning/departing day),
  // only used if no later hotel starts that day — so handoff days belong to the new stay.
  let fallback = null;
  for (const h of hotels) {
    const ci = toUTC(h.checkIn);
    const co = toUTC(h.checkOut);
    if (ci == null || co == null) continue;
    if (dayMs >= ci && dayMs < co) return { key: h.city || null, name: h.cityName || '' };
    if (dayMs === co) fallback = { key: h.city || null, name: h.cityName || '' };
  }
  return fallback;
}

export function tripRangeMs(fields) {
  const startMs = toUTC(fields?.outbound?.date);
  const endMs = toUTC(fields?.return_?.date);
  if (startMs == null || endMs == null) return null;
  return { startMs, endMs };
}

export function buildTimeline(fields, rangeStartMs, rangeEndMs) {
  const start = toUTC(fields?.outbound?.date);
  const end = toUTC(fields?.return_?.date);
  if (start == null || end == null) return null;

  const win = hajjWindow(start, end);
  if (!win) return null;

  const rStart = rangeStartMs ?? start;
  const rEnd = rangeEndMs ?? end;

  const days = [];
  for (let t = rStart; t <= rEnd; t += DAY_MS) {
    const d = new Date(t);
    const inTrip = t >= start && t <= end;
    const city = inTrip ? cityForDay(t, fields.hotels || []) : null;
    const idx = Math.round((t - win.startMs) / DAY_MS);
    const ritual = inTrip && idx >= 0 && idx < win.labels.length ? win.labels[idx] : null;
    days.push({
      iso: d.toISOString().slice(0, 10),
      weekday: WEEKDAY[d.getUTCDay()],
      dayNum: d.getUTCDate(),
      month: MONTH[d.getUTCMonth()],
      city: city?.key || null,
      cityName: city?.name || '',
      ritual,
      plane: inTrip ? (t === start ? 'arrive' : t === end ? 'depart' : null) : null,
      outOfTrip: !inTrip,
    });
  }

  const bands = [];
  days.forEach((d, i) => {
    if (d.outOfTrip) return;
    const last = bands[bands.length - 1];
    if (last && last.city === d.city && last.startCol + last.span === i + 1) last.span += 1;
    else bands.push({ city: d.city, cityName: d.cityName, startCol: i + 1, span: 1 });
  });

  return { days, bands };
}
