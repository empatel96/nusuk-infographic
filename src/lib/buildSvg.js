import { defaultPalette } from './theme.js';
import { tripDays } from './parse.js';
import { buildTimeline } from './timeline.js';

export { defaultPalette };

const SIDE = 60;
const WIDTH = 900;

function flightCard({ x, y, side, labelPrefix, date, route, airline, dep, arr, layover }, p) {
  const h = layover ? 140 : 120;
  const accent = side === 'start' ? p.primary : p.accent;
  const line = side === 'start' ? p.accent : p.primary;
  const timesLine = layover
    ? `<text x="330" y="18" font-size="13" fill="${p.muted}" text-anchor="middle">${layover} layover</text>
       <circle cx="330" cy="12" r="4" fill="${p.accent}"/>`
    : '';
  return `
    <g transform="translate(${x},${y})">
      <rect x="0" y="0" width="780" height="${h}" rx="14" fill="${p.card}" stroke="${p.primary}" stroke-width="1"/>
      <rect x="0" y="0" width="6" height="${h}" rx="3" fill="${accent}"/>
      <text x="26" y="30" class="label">${labelPrefix} · ${date}</text>
      <text x="26" y="58" class="vb">${route}</text>
      <text x="26" y="82" class="v">${airline}</text>
      <g transform="translate(26,100)">
        <text x="0"   y="18" class="k">${dep.time} ${dep.code}</text>
        ${timesLine}
        <text x="660" y="18" class="k" text-anchor="end">${arr.time} ${arr.code}</text>
        <line x1="90" y1="12" x2="590" y2="12" stroke="${line}" stroke-width="2" stroke-dasharray="4 4"/>
      </g>
    </g>`;
}

function hotelCard({ x, y, accent, label, hotel, roomLine }, p) {
  return `
    <g transform="translate(${x},${y})">
      <rect x="0" y="0" width="780" height="100" rx="14" fill="${p.card}" stroke="${p.primary}" stroke-width="1"/>
      <rect x="0" y="0" width="6" height="100" rx="3" fill="${accent}"/>
      <text x="26" y="28" class="label">${label}</text>
      <text x="26" y="54" class="vb">${hotel}</text>
      <text x="26" y="78" class="v">${roomLine}</text>
    </g>`;
}

function roomChip({ x, y, type, available, priceSar, priceGbp, selected }, p) {
  const w = 180, h = 62;
  const bg = selected ? p.chipSelectedBg : available ? p.card : p.chipDisabledBg;
  const border = selected ? p.accent : available ? p.primary : p.chipDisabledBorder;
  const typeColor = available ? p.primary : p.chipDisabledText;
  const priceColor = available ? p.ink : p.chipDisabledText;
  const star = selected
    ? `<text x="${w - 10}" y="18" font-size="12" fill="${p.accent}" text-anchor="end">★</text>`
    : '';
  const priceBlock = available
    ? `<text x="12" y="38" font-size="12" font-weight="600" fill="${priceColor}">SAR ${priceSar}</text>
       <text x="12" y="54" font-size="11" font-weight="500" fill="${p.text}">£${priceGbp}</text>
       <text x="${w - 10}" y="54" font-size="9" fill="${p.muted}" text-anchor="end">/ bed</text>`
    : `<text x="12" y="44" font-size="12" font-weight="600" fill="${priceColor}">Not available</text>`;
  return `
    <g transform="translate(${x},${y})">
      <rect x="0" y="0" width="${w}" height="${h}" rx="10" fill="${bg}" stroke="${border}" stroke-width="${selected ? 2 : 1}"/>
      <text x="12" y="20" font-size="13" font-weight="700" fill="${typeColor}">${type}</text>
      ${star}
      ${priceBlock}
    </g>`;
}

const CITY_BAND_FILL = {
  madinah: '#9ebd8a',
  aziziyah: '#b8a07a',
  makkah: '#d7cfbf',
};
const CITY_DAY_FILL = {
  madinah: '#e6efdd',
  aziziyah: '#efe3c9',
  makkah: '#faf6ec',
};

export function timelineBlock(f, yStart, p, opts = {}) {
  const { title = '🗓  Trip Timeline', rangeStartMs, rangeEndMs, rightMeta = '' } = opts;
  const tl = buildTimeline(f, rangeStartMs, rangeEndMs);
  if (!tl) return { svg: '', height: 0 };

  const padX = 60;
  const usableW = WIDTH - padX * 2;
  const gap = 2;
  const colW = (usableW - gap * (tl.days.length - 1)) / tl.days.length;
  const titleH = 42;
  const bandH = 26;
  const dayH = 108;
  const totalH = titleH + bandH + 4 + dayH + 10;

  const bandsSvg = tl.bands.map((b) => {
    const x = padX + (b.startCol - 1) * (colW + gap);
    const w = b.span * colW + (b.span - 1) * gap;
    const fill = CITY_BAND_FILL[b.city] || '#e6dfcd';
    const textFill = b.city === 'aziziyah' ? '#ffffff' : p.ink;
    return `
      <g transform="translate(${x},${titleH})">
        <path d="M0,4 Q0,0 4,0 L${w - 4},0 Q${w},0 ${w},4 L${w},${bandH} L0,${bandH} Z" fill="${fill}"/>
        <text x="${w / 2}" y="${bandH - 8}" font-size="13" font-weight="800" fill="${textFill}" text-anchor="middle" letter-spacing="2">${(b.cityName || '').toUpperCase()}</text>
      </g>`;
  }).join('');

  const daysSvg = tl.days.map((d, i) => {
    const x = padX + i * (colW + gap);
    const yDay = titleH + bandH + 4;
    const fill = CITY_DAY_FILL[d.city] || '#f1efe9';
    const txtMuted = d.city ? p.muted : p.muted;
    const txtInk = d.city ? p.ink : p.muted;

    let bottom = '';
    if (d.ritual) {
      const rW = Math.min(18, colW - 10);
      const rX = (colW - rW) / 2;
      const rY = 54;
      const rH = dayH - rY - 8;
      bottom = `
        <rect x="${rX}" y="${rY}" width="${rW}" height="${rH}" rx="3" fill="#b8a07a"/>
        <text x="${colW / 2}" y="${rY + rH / 2 + 4}" font-size="11" font-weight="800" fill="#ffffff" text-anchor="middle" letter-spacing="1" transform="rotate(-90, ${colW / 2}, ${rY + rH / 2 + 4})">${d.ritual.toUpperCase()}</text>`;
    } else if (d.plane) {
      const glyph = d.plane === 'arrive' ? '🛬' : '🛫';
      bottom = `<text x="${colW / 2}" y="${dayH - 14}" font-size="24" text-anchor="middle">${glyph}</text>`;
    }

    return `
      <g transform="translate(${x},${yDay})">
        <path d="M0,0 L${colW},0 L${colW},${dayH - 4} Q${colW},${dayH} ${colW - 4},${dayH} L4,${dayH} Q0,${dayH} 0,${dayH - 4} Z" fill="${fill}"/>
        <text x="${colW / 2}" y="16" font-size="11" font-weight="800" fill="${txtMuted}" text-anchor="middle" letter-spacing="0.5">${d.weekday}</text>
        <text x="${colW / 2}" y="38" font-size="20" font-weight="800" fill="${txtInk}" text-anchor="middle">${d.dayNum}</text>
        <text x="${colW / 2}" y="52" font-size="10" font-weight="700" fill="${txtMuted}" text-anchor="middle" letter-spacing="0.5">${d.month}</text>
        ${bottom}
      </g>`;
  }).join('');

  return {
    svg: `
      <g transform="translate(0,${yStart})">
        <text x="60" y="30" class="section">${title}</text>
        ${rightMeta ? `<text x="840" y="30" font-size="14" font-weight="700" fill="${p.primary}" text-anchor="end">${rightMeta}</text>` : ''}
        <line x1="60" y1="42" x2="840" y2="42" stroke="${p.primary}" stroke-width="1.5" opacity="0.2"/>
        ${bandsSvg}
        ${daysSvg}
      </g>`,
    height: totalH,
  };
}

function roomOptionsBlock(options, yStart, p) {
  const headerH = 50;
  const rowH = 102;
  const chipGap = 15;
  let svg = `<g transform="translate(0,${yStart})">
    <text x="60" y="30" class="section">🛏  Room Options</text>
    <line x1="60" y1="42" x2="840" y2="42" stroke="${p.primary}" stroke-width="1.5" opacity="0.2"/>`;
  options.forEach((h, i) => {
    const hy = headerH + i * rowH;
    svg += `
    <text x="60" y="${hy + 16}" class="label">${h.label}</text>
    <text x="155" y="${hy + 16}" class="k">${h.hotel}</text>`;
    h.rooms.forEach((r, j) => {
      svg += roomChip({
        x: 60 + j * (180 + chipGap),
        y: hy + 28,
        type: r.type,
        available: r.available,
        priceSar: r.priceSar,
        priceGbp: r.priceGbp,
        selected: r.selected,
      }, p);
    });
  });
  svg += '</g>';
  return { svg, height: headerH + options.length * rowH + 20 };
}

export function buildSvg(f, paletteOverride) {
  const p = { ...defaultPalette, ...(paletteOverride || {}) };

  const timelineY = 220;
  const timeline = timelineBlock(f, timelineY, p);

  const flightsSectionY = timelineY + timeline.height + (timeline.height ? 20 : 10);
  const outboundH = f.outbound.layover ? 140 : 120;
  const returnY = 60 + outboundH + 20;
  const flightsBlockEnd = flightsSectionY + 60 + outboundH + 20 + (f.return_.layover ? 140 : 120) + 40;

  const hotelsSectionY = flightsBlockEnd;
  const hotelGap = 15;
  const hotelH = 100;
  const hotelsHeight = f.hotels.length * hotelH + (f.hotels.length - 1) * hotelGap + 60;

  const afterHotelsY = hotelsSectionY + hotelsHeight + 20;
  const roomOptions = Array.isArray(f.roomOptions) && f.roomOptions.length ? f.roomOptions : null;
  const roomBlock = roomOptions ? roomOptionsBlock(roomOptions, afterHotelsY, p) : null;
  const roomBlockHeight = roomBlock ? roomBlock.height + 20 : 0;

  const campSectionY = afterHotelsY + roomBlockHeight;
  const priceY = campSectionY + 240;
  const priceH = 285;
  const svgH = priceY + priceH + 45;

  const hotelAccents = [p.primary, p.accent];
  const hotelCardsSvg = f.hotels.map((h, i) =>
    hotelCard({
      x: SIDE,
      y: 60 + i * (hotelH + hotelGap),
      accent: hotelAccents[i % 2],
      label: h.label,
      hotel: h.hotel,
      roomLine: h.roomLine,
    }, p)
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${svgH}" font-family="-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.bgFrom}"/>
      <stop offset="1" stop-color="${p.bgTo}"/>
    </linearGradient>
    <linearGradient id="header" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.primary}"/>
      <stop offset="1" stop-color="${p.primaryEdge}"/>
    </linearGradient>
    <style>
      .h1 { font-size: 44px; font-weight: 800; fill: ${p.headerText}; letter-spacing: 0.5px; }
      .sub { font-size: 20px; font-weight: 500; fill: ${p.headerSub}; }
      .section { font-size: 24px; font-weight: 800; fill: ${p.primary}; letter-spacing: 0.3px; }
      .label { font-size: 13px; font-weight: 700; fill: ${p.label}; text-transform: uppercase; letter-spacing: 1px; }
      .k { font-size: 15px; font-weight: 600; fill: ${p.ink}; }
      .v { font-size: 16px; font-weight: 500; fill: ${p.text}; }
      .vb { font-size: 18px; font-weight: 700; fill: ${p.ink}; }
      .muted { font-size: 13px; fill: ${p.muted}; }
    </style>
  </defs>

  <rect width="${WIDTH}" height="${svgH}" fill="url(#bg)"/>

  <rect x="0" y="0" width="${WIDTH}" height="200" fill="url(#header)"/>
  <rect x="0" y="195" width="${WIDTH}" height="6" fill="${p.accent}"/>
  <text x="60" y="80" class="h1">Hajj Package Configuration</text>
  <text x="60" y="115" class="sub">${f.packageName}</text>
  <g transform="translate(60,135)">
    <rect x="0" y="0" width="200" height="42" rx="21" fill="${p.accent}"/>
    <text x="24" y="27" font-size="16" font-weight="800" fill="${p.priceChipText}">${f.pilgrimCount} ${f.pilgrimCount === 1 ? 'PERSON' : 'PEOPLE'}</text>
  </g>
  <g transform="translate(280,135)">
    <rect x="0" y="0" width="280" height="42" rx="21" fill="${p.primaryDark}"/>
    <text x="24" y="27" font-size="15" font-weight="700" fill="${p.priceChipLabel}">${f.tripRange}</text>
  </g>
  ${tripDays(f.outbound, f.return_) ? `
  <g transform="translate(580,135)">
    <rect x="0" y="0" width="140" height="42" rx="21" fill="${p.accent}"/>
    <text x="24" y="27" font-size="16" font-weight="800" fill="${p.priceChipText}">${tripDays(f.outbound, f.return_)} DAYS</text>
  </g>` : ''}

  ${timeline.svg}

  <g transform="translate(0,${flightsSectionY})">
    <text x="60" y="30" class="section">✈  Flights</text>
    <line x1="60" y1="42" x2="840" y2="42" stroke="${p.primary}" stroke-width="1.5" opacity="0.2"/>
    ${flightCard({ x: SIDE, y: 60, side: 'start', labelPrefix: 'Outbound', ...f.outbound }, p)}
    ${flightCard({ x: SIDE, y: returnY, side: 'end', labelPrefix: 'Return', ...f.return_ }, p)}
  </g>

  <g transform="translate(0,${hotelsSectionY})">
    <text x="60" y="30" class="section">🕌  Accommodation</text>
    <line x1="60" y1="42" x2="840" y2="42" stroke="${p.primary}" stroke-width="1.5" opacity="0.2"/>
    ${hotelCardsSvg}
  </g>

  ${roomBlock ? roomBlock.svg : ''}

  <g transform="translate(0,${campSectionY})">
    <text x="60" y="30" class="section">⛺  Mashair Camp &amp; Transport</text>
    <line x1="60" y1="42" x2="840" y2="42" stroke="${p.primary}" stroke-width="1.5" opacity="0.2"/>
    <g transform="translate(60,60)">
      <rect x="0" y="0" width="375" height="110" rx="14" fill="${p.card}" stroke="${p.primary}" stroke-width="1"/>
      <text x="22" y="30" class="label">Camp</text>
      <text x="22" y="60" class="vb">${f.camp.name}</text>
      <text x="22" y="84" class="v">Includes ${f.camp.items} amenities</text>
    </g>
    <g transform="translate(465,60)">
      <rect x="0" y="0" width="375" height="110" rx="14" fill="${p.card}" stroke="${p.primary}" stroke-width="1"/>
      <text x="22" y="30" class="label">Transport</text>
      <text x="22" y="58" class="v">${f.transport.arrival}</text>
      <text x="22" y="82" class="v">${f.transport.departure}</text>
    </g>
  </g>

  <g transform="translate(0,${priceY})">
    <rect x="60" y="0" width="780" height="${priceH}" rx="16" fill="${p.primaryDark}"/>
    <rect x="60" y="0" width="780" height="6" rx="3" fill="${p.accent}"/>
    <text x="84" y="40" font-size="20" font-weight="800" fill="${p.accent}" letter-spacing="1">PRICE BREAKDOWN</text>
    <text x="620" y="68" font-size="11" font-weight="700" fill="${p.accent}" text-anchor="end" letter-spacing="1.5">SAR</text>
    <text x="816" y="68" font-size="11" font-weight="700" fill="${p.accent}" text-anchor="end" letter-spacing="1.5">GBP · 1 SAR ≈ £${f.fxRate.toFixed(2)}</text>

    <text x="84"  y="98" font-size="15" fill="${p.headerSub}">Package</text>
    <text x="620" y="98" font-size="15" font-weight="600" fill="${p.headerText}" text-anchor="end">${f.prices.base.sar}</text>
    <text x="816" y="98" font-size="15" font-weight="600" fill="${p.headerText}" text-anchor="end">£${f.prices.base.gbp}</text>

    <text x="84"  y="124" font-size="15" fill="${p.headerSub}">Flights</text>
    <text x="620" y="124" font-size="15" font-weight="600" fill="${p.headerText}" text-anchor="end">${f.prices.flights.sar}</text>
    <text x="816" y="124" font-size="15" font-weight="600" fill="${p.headerText}" text-anchor="end">£${f.prices.flights.gbp}</text>

    <text x="84"  y="150" font-size="15" fill="${p.headerSub}">Transportation</text>
    <text x="620" y="150" font-size="15" font-weight="600" fill="${p.headerText}" text-anchor="end">${f.prices.transport.sar}</text>
    <text x="816" y="150" font-size="15" font-weight="600" fill="${p.headerText}" text-anchor="end">£${f.prices.transport.gbp}</text>

    <text x="84"  y="176" font-size="15" fill="${p.headerSub}">VAT</text>
    <text x="620" y="176" font-size="15" font-weight="600" fill="${p.headerText}" text-anchor="end">${f.prices.vat.sar}</text>
    <text x="816" y="176" font-size="15" font-weight="600" fill="${p.headerText}" text-anchor="end">£${f.prices.vat.gbp}</text>

    <line x1="84" y1="192" x2="816" y2="192" stroke="${p.accent}" stroke-width="1" opacity="0.5"/>

    <text x="84"  y="224" font-size="18" font-weight="800" fill="${p.accent}" letter-spacing="1.2">TOTAL</text>
    <text x="620" y="224" font-size="20" font-weight="800" fill="${p.headerText}" text-anchor="end">SAR ${f.prices.total.sar}</text>
    <text x="816" y="224" font-size="20" font-weight="800" fill="${p.headerText}" text-anchor="end">£${f.prices.total.gbp}</text>

    <text x="84"  y="262" font-size="13" font-weight="700" fill="${p.headerSub}" letter-spacing="1.2">PER PERSON (÷ ${f.pilgrimCount})</text>
    <text x="620" y="262" font-size="15" font-weight="600" fill="${p.headerSub}" text-anchor="end">SAR ${f.prices.perPerson.sar}</text>
    <text x="816" y="262" font-size="15" font-weight="600" fill="${p.headerSub}" text-anchor="end">£${f.prices.perPerson.gbp}</text>
  </g>

  <text x="${WIDTH / 2}" y="${svgH - 15}" font-size="11" fill="${p.muted}" text-anchor="middle" letter-spacing="2">NUSUK HAJJ · CONFIGURATION SUMMARY</text>
</svg>`;
}

export function svgToPng(svgString, scale = 2) {
  return new Promise((resolve, reject) => {
    const match = svgString.match(/viewBox="0 0 (\d+) (\d+)"/);
    const [w, h] = match ? [parseInt(match[1], 10), parseInt(match[2], 10)] : [900, 1500];
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
    };
    img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
