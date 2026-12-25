import { parseDate, nightsBetween } from './parse.js';

const slug = (s) => String(s || '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

const shortDate = (d) => {
  if (!d) return '';
  const [dd, mmm] = d.split('-');
  return dd && mmm ? `${dd}${mmm}`.toLowerCase() : '';
};

function roomStem(f) {
  if (!f.roomOptions) return '';
  const picks = [];
  for (const h of f.roomOptions) {
    for (const r of h.rooms) if (r.qty > 0) picks.push(`${slug(r.type)}${r.qty > 1 ? r.qty : ''}`);
  }
  return picks.join('-');
}

export function fileStem(booking) {
  const f = booking.fields;
  if (!f) return slug(booking.name) || 'booking';
  const parts = [
    slug(f.packageName) || slug(booking.name) || 'booking',
    f.pilgrimCount ? `${f.pilgrimCount}p` : '',
    [shortDate(f.outbound?.date), shortDate(f.return_?.date)].filter(Boolean).join('-'),
    roomStem(f),
  ].filter(Boolean);
  return parts.join('-');
}

export function buildSummaryText(f) {
  const a = parseDate(f.outbound?.date);
  const b = parseDate(f.return_?.date);
  const days = a && b ? Math.round((b.d - a.d) / 86400000) + 1 : 0;
  const range = a && b
    ? (a.mmm === b.mmm ? `${a.dd} - ${b.dd} ${a.mmm}` : `${a.dd} ${a.mmm} - ${b.dd} ${b.mmm}`)
    : '';
  const tail = days && range ? `${days} days (${range})` : (days ? `${days} days` : range);
  const roomFor = (i) => {
    const picks = f.roomOptions?.[i]?.rooms.filter((r) => r.qty > 0) || [];
    if (picks.length) return picks.map((r) => `${r.type}${r.qty > 1 ? ` x${r.qty}` : ''}`).join(', ');
    return f.hotels?.[i]?.roomLine?.split(' · ')[0] || '';
  };
  const hotelLines = f.hotels?.map((h, i) => {
    const n = nightsBetween(h.checkIn, h.checkOut);
    const room = roomFor(i);
    const bits = [room, n && `${n} nights`].filter(Boolean).join(', ');
    return h.hotel ? `• ${h.hotel}${bits ? ` — ${bits}` : ''}` : '';
  }).filter(Boolean).join('\n') || '';
  const people = `${f.pilgrimCount} ${f.pilgrimCount === 1 ? 'pilgrim' : 'pilgrims'}`;
  const total = `Total: SAR ${f.prices.total.sar} / £${f.prices.total.gbp}`;
  return [
    f.packageName && `*${f.packageName}*`,
    hotelLines,
    [tail, people, total].filter(Boolean).join('\n'),
  ].filter(Boolean).join('\n\n');
}
