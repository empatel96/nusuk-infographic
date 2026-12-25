// Renders the Hajj infographic SVG from a fields object, and an HTML preview
// mirror for the on-screen view. PNG downloads use the SVG; the preview is HTML.
// Layout is computed from the hotel count so 1–4 hotels all fit.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export function buildHtmlPreview(f) {
  const flightBlock = (label, l) => {
    if (!l) return '';
    const stops = l.stopsText || (l.layover ? '1 Stop' : 'Direct');
    const layover = l.layover ? ` · ${esc(l.layover)} layover` : '';
    return `
      <div class="pv-fl">
        <div class="pv-fl__row">
          <span class="pv-fl__label">${esc(label)}</span>
          <span class="pv-fl__date">${esc(l.date)}</span>
        </div>
        <div class="pv-fl__row pv-fl__row--main">
          <span class="pv-fl__route">${esc(l.route)}</span>
          <span class="pv-fl__airline">${esc(l.airline)}</span>
        </div>
        <div class="pv-fl__row pv-fl__row--sub">
          <span>${esc(l.dep.time)} ${esc(l.dep.code)} → ${esc(l.arr.time)} ${esc(l.arr.code)}</span>
          <span>${esc(stops)}${layover}</span>
        </div>
      </div>`;
  };

  const hotelRow = (h) => `
    <div class="pv-row">
      <span class="pv-row__key">${esc(h.label)}</span>
      <span class="pv-row__val">
        <strong>${esc(h.hotel)}</strong>
        <span class="pv-row__sub">${esc(h.roomLine)}</span>
      </span>
    </div>`;

  const roomOptionsBlock = () => {
    if (!Array.isArray(f.roomOptions) || !f.roomOptions.length) return '';
    const tables = f.roomOptions.map((h) => {
      const rows = h.rooms.map((r) => {
        const star = r.selected ? ' <span class="pv-ro__star">★</span>' : '';
        const cls = r.selected ? 'pv-ro__tr pv-ro__tr--on' : (r.available ? 'pv-ro__tr' : 'pv-ro__tr pv-ro__tr--off');
        const price = r.available
          ? `<td class="pv-ro__sar">${esc(r.priceSar)}</td><td class="pv-ro__gbp">£${esc(r.priceGbp)}</td>`
          : `<td class="pv-ro__sar">—</td><td class="pv-ro__gbp">Not available</td>`;
        return `
          <tr class="${cls}">
            <td class="pv-ro__type">${esc(r.type)}${star}</td>
            ${price}
          </tr>`;
      }).join('');
      return `
        <div class="pv-ro-hotel">
          <div class="pv-ro-hotel__head">
            <span class="pv-row__key">${esc(h.label)}</span>
            <strong>${esc(h.hotel)}</strong>
          </div>
          <table class="pv-ro__tbl">
            <thead>
              <tr>
                <th>Room</th><th>SAR / bed</th><th>GBP / bed</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    }).join('');
    return `
      <section class="pv-section">
        <h3 class="pv-section__title">Room Options</h3>
        ${tables}
      </section>`;
  };

  const prRow = (label, line, cls = '') => `
    <tr class="${cls}">
      <td class="pv-pr__label">${esc(label)}</td>
      <td class="pv-pr__sar">${esc(line.sar)}</td>
      <td class="pv-pr__gbp">£${esc(line.gbp)}</td>
    </tr>`;

  return `
    <div class="pv-root">
      <header class="pv-header">
        <div class="pv-header__title">Hajj Package Configuration</div>
        <div class="pv-header__sub">${esc(f.packageName)}</div>
        <div class="pv-header__meta">
          ${esc(f.pilgrimCount)} ${f.pilgrimCount === 1 ? 'person' : 'people'} &nbsp;·&nbsp; ${esc(f.tripRange)}
        </div>
      </header>

      <section class="pv-section">
        <h3 class="pv-section__title">Flights</h3>
        ${flightBlock('Outbound', f.outbound)}
        ${flightBlock('Return', f.return_)}
      </section>

      <section class="pv-section">
        <h3 class="pv-section__title">Accommodation</h3>
        ${f.hotels.map(hotelRow).join('')}
      </section>

      ${roomOptionsBlock()}

      <section class="pv-section">
        <h3 class="pv-section__title">Camp &amp; Transport</h3>
        <div class="pv-row">
          <span class="pv-row__key">Camp</span>
          <span class="pv-row__val"><strong>${esc(f.camp.name)}</strong> · ${esc(f.camp.items)} items</span>
        </div>
        <div class="pv-row">
          <span class="pv-row__key">Transport</span>
          <span class="pv-row__val">
            ${esc(f.transport.arrival)}
            <span class="pv-row__sub">${esc(f.transport.departure)}</span>
          </span>
        </div>
      </section>

      <section class="pv-section pv-section--pr">
        <h3 class="pv-section__title">Price Breakdown
          <span class="pv-pr__fx">FX · 1 SAR ≈ £${f.fxRate.toFixed(2)}</span>
        </h3>
        <table class="pv-pr__tbl">
          <thead>
            <tr><th></th><th>SAR</th><th>GBP</th></tr>
          </thead>
          <tbody>
            ${prRow('Package', f.prices.base)}
            ${prRow('Flights', f.prices.flights)}
            ${prRow('Transportation', f.prices.transport)}
            ${prRow('VAT', f.prices.vat)}
          </tbody>
          <tfoot>
            ${prRow('Total', f.prices.total, 'pv-pr__tr--total')}
            ${prRow(`Per person (÷ ${f.pilgrimCount})`, f.prices.perPerson, 'pv-pr__tr--per')}
          </tfoot>
        </table>
      </section>
    </div>`;
}

const SIDE = 60;
const WIDTH = 900;

function flightCard({ x, y, side, labelPrefix, date, route, airline, dep, arr, layover }) {
  const h = layover ? 140 : 120;
  const accent = side === 'start' ? '#0b6b4f' : '#c9a24a';
  const timesLine = layover
    ? `<text x="330" y="18" font-size="13" fill="#6a7570" text-anchor="middle">${layover} layover</text>
       <circle cx="330" cy="12" r="4" fill="#c9a24a"/>`
    : '';
  return `
    <g transform="translate(${x},${y})">
      <rect x="0" y="0" width="780" height="${h}" rx="14" fill="#ffffff" stroke="#0b6b4f" stroke-width="1"/>
      <rect x="0" y="0" width="6" height="${h}" rx="3" fill="${accent}"/>
      <text x="26" y="30" class="label">${labelPrefix} · ${date}</text>
      <text x="26" y="58" class="vb">${route}</text>
      <text x="26" y="82" class="v">${airline}</text>
      <g transform="translate(26,100)">
        <text x="0"   y="18" class="k">${dep.time} ${dep.code}</text>
        ${timesLine}
        <text x="660" y="18" class="k" text-anchor="end">${arr.time} ${arr.code}</text>
        <line x1="90" y1="12" x2="590" y2="12" stroke="${accent === '#0b6b4f' ? '#c9a24a' : '#0b6b4f'}" stroke-width="2" stroke-dasharray="4 4"/>
      </g>
    </g>`;
}

function roomChip({ x, y, type, available, priceSar, priceGbp, selected }) {
  const w = 180, h = 62;
  const bg = selected ? '#fff6e0' : available ? '#ffffff' : '#ece9df';
  const border = selected ? '#c9a24a' : available ? '#0b6b4f' : '#bfbaad';
  const typeColor = available ? '#0b6b4f' : '#8a8676';
  const priceColor = available ? '#1a2e2a' : '#8a8676';
  const star = selected
    ? `<text x="${w - 10}" y="18" font-size="12" fill="#c9a24a" text-anchor="end">★</text>`
    : '';
  const priceBlock = available
    ? `<text x="12" y="38" font-size="12" font-weight="600" fill="${priceColor}">SAR ${priceSar}</text>
       <text x="12" y="54" font-size="11" font-weight="500" fill="#334840">£${priceGbp}</text>
       <text x="${w - 10}" y="54" font-size="9" fill="#6a7570" text-anchor="end">/ bed</text>`
    : `<text x="12" y="44" font-size="12" font-weight="600" fill="${priceColor}">Not available</text>`;
  return `
    <g transform="translate(${x},${y})">
      <rect x="0" y="0" width="${w}" height="${h}" rx="10" fill="${bg}" stroke="${border}" stroke-width="${selected ? 2 : 1}"/>
      <text x="12" y="20" font-size="13" font-weight="700" fill="${typeColor}">${type}</text>
      ${star}
      ${priceBlock}
    </g>`;
}

function roomOptionsBlock(options, yStart) {
  const headerH = 50;
  const rowH = 102;
  const chipGap = 15;
  let svg = `<g transform="translate(0,${yStart})">
    <text x="60" y="30" class="section">🛏  Room Options</text>
    <line x1="60" y1="42" x2="840" y2="42" stroke="#0b6b4f" stroke-width="1.5" opacity="0.2"/>`;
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
      });
    });
  });
  svg += '</g>';
  return { svg, height: headerH + options.length * rowH + 20 };
}

function hotelCard({ x, y, accent, label, hotel, roomLine }) {
  return `
    <g transform="translate(${x},${y})">
      <rect x="0" y="0" width="780" height="100" rx="14" fill="#ffffff" stroke="#0b6b4f" stroke-width="1"/>
      <rect x="0" y="0" width="6" height="100" rx="3" fill="${accent}"/>
      <text x="26" y="28" class="label">${label}</text>
      <text x="26" y="54" class="vb">${hotel}</text>
      <text x="26" y="78" class="v">${roomLine}</text>
    </g>`;
}

export function buildSvg(f) {
  // ----- Flights (y starts at 230 header) -----
  const flightsSectionY = 230;
  const outboundH = f.outbound.layover ? 140 : 120;
  const returnY = 60 + outboundH + 20;
  const flightsBlockEnd = flightsSectionY + 60 + outboundH + 20 + (f.return_.layover ? 140 : 120) + 40;

  // ----- Hotels -----
  const hotelsSectionY = flightsBlockEnd;
  const hotelGap = 15;
  const hotelH = 100;
  const hotelsHeight = f.hotels.length * hotelH + (f.hotels.length - 1) * hotelGap + 60;

  // ----- Room Options (optional) -----
  const afterHotelsY = hotelsSectionY + hotelsHeight + 20;
  const roomOptions = Array.isArray(f.roomOptions) && f.roomOptions.length ? f.roomOptions : null;
  const roomBlock = roomOptions ? roomOptionsBlock(roomOptions, afterHotelsY) : null;
  const roomBlockHeight = roomBlock ? roomBlock.height + 20 : 0;

  // ----- Camp + Transport -----
  const campSectionY = afterHotelsY + roomBlockHeight;

  // ----- Price box -----
  const priceY = campSectionY + 240;
  const priceH = 285;

  // ----- Footer / total height -----
  const svgH = priceY + priceH + 45;

  // ----- Hotel cards -----
  const hotelAccents = ['#0b6b4f', '#c9a24a'];
  const hotelCardsSvg = f.hotels.map((h, i) =>
    hotelCard({
      x: SIDE,
      y: 60 + i * (hotelH + hotelGap),
      accent: hotelAccents[i % 2],
      label: h.label,
      hotel: h.hotel,
      roomLine: h.roomLine,
    })
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${svgH}" font-family="-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fbf7ee"/>
      <stop offset="1" stop-color="#f3ede0"/>
    </linearGradient>
    <linearGradient id="header" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b6b4f"/>
      <stop offset="1" stop-color="#0e8a62"/>
    </linearGradient>
    <style>
      .h1 { font-size: 44px; font-weight: 800; fill: #ffffff; letter-spacing: 0.5px; }
      .sub { font-size: 20px; font-weight: 500; fill: #e8f3ee; }
      .section { font-size: 24px; font-weight: 800; fill: #0b6b4f; letter-spacing: 0.3px; }
      .label { font-size: 13px; font-weight: 700; fill: #6a7570; text-transform: uppercase; letter-spacing: 1px; }
      .k { font-size: 15px; font-weight: 600; fill: #1a2e2a; }
      .v { font-size: 16px; font-weight: 500; fill: #334840; }
      .vb { font-size: 18px; font-weight: 700; fill: #1a2e2a; }
      .muted { font-size: 13px; fill: #6a7570; }
    </style>
  </defs>

  <rect width="${WIDTH}" height="${svgH}" fill="url(#bg)"/>

  <!-- Header -->
  <rect x="0" y="0" width="${WIDTH}" height="200" fill="url(#header)"/>
  <rect x="0" y="195" width="${WIDTH}" height="6" fill="#c9a24a"/>
  <text x="60" y="80" class="h1">Hajj Package Configuration</text>
  <text x="60" y="115" class="sub">${f.packageName}</text>
  <g transform="translate(60,135)">
    <rect x="0" y="0" width="200" height="42" rx="21" fill="#c9a24a"/>
    <text x="24" y="27" font-size="16" font-weight="800" fill="#1a2e2a">${f.pilgrimCount} ${f.pilgrimCount === 1 ? 'PERSON' : 'PEOPLE'}</text>
  </g>
  <g transform="translate(280,135)">
    <rect x="0" y="0" width="280" height="42" rx="21" fill="#0b4a37"/>
    <text x="24" y="27" font-size="15" font-weight="700" fill="#fbf7ee">${f.tripRange}</text>
  </g>

  <!-- Flights -->
  <g transform="translate(0,${flightsSectionY})">
    <text x="60" y="30" class="section">✈  Flights</text>
    <line x1="60" y1="42" x2="840" y2="42" stroke="#0b6b4f" stroke-width="1.5" opacity="0.2"/>
    ${flightCard({ x: SIDE, y: 60, side: 'start', labelPrefix: 'Outbound', ...f.outbound })}
    ${flightCard({ x: SIDE, y: returnY, side: 'end', labelPrefix: 'Return', ...f.return_ })}
  </g>

  <!-- Accommodation -->
  <g transform="translate(0,${hotelsSectionY})">
    <text x="60" y="30" class="section">🕌  Accommodation</text>
    <line x1="60" y1="42" x2="840" y2="42" stroke="#0b6b4f" stroke-width="1.5" opacity="0.2"/>
    ${hotelCardsSvg}
  </g>

  ${roomBlock ? roomBlock.svg : ''}

  <!-- Camp + Transport -->
  <g transform="translate(0,${campSectionY})">
    <text x="60" y="30" class="section">⛺  Mashair Camp &amp; Transport</text>
    <line x1="60" y1="42" x2="840" y2="42" stroke="#0b6b4f" stroke-width="1.5" opacity="0.2"/>
    <g transform="translate(60,60)">
      <rect x="0" y="0" width="375" height="110" rx="14" fill="#ffffff" stroke="#0b6b4f" stroke-width="1"/>
      <text x="22" y="30" class="label">Camp</text>
      <text x="22" y="60" class="vb">${f.camp.name}</text>
      <text x="22" y="84" class="v">${f.camp.items} items configured</text>
    </g>
    <g transform="translate(465,60)">
      <rect x="0" y="0" width="375" height="110" rx="14" fill="#ffffff" stroke="#0b6b4f" stroke-width="1"/>
      <text x="22" y="30" class="label">Transport</text>
      <text x="22" y="58" class="v">${f.transport.arrival}</text>
      <text x="22" y="82" class="v">${f.transport.departure}</text>
    </g>
  </g>

  <!-- Price breakdown -->
  <g transform="translate(0,${priceY})">
    <rect x="60" y="0" width="780" height="${priceH}" rx="16" fill="#0b4a37"/>
    <rect x="60" y="0" width="780" height="6" rx="3" fill="#c9a24a"/>
    <text x="84" y="40" font-size="20" font-weight="800" fill="#c9a24a" letter-spacing="1">PRICE BREAKDOWN</text>
    <text x="620" y="68" font-size="11" font-weight="700" fill="#c9a24a" text-anchor="end" letter-spacing="1.5">SAR</text>
    <text x="816" y="68" font-size="11" font-weight="700" fill="#c9a24a" text-anchor="end" letter-spacing="1.5">GBP · 1 SAR ≈ £${f.fxRate.toFixed(2)}</text>

    <text x="84"  y="98" font-size="15" fill="#e8f3ee">Package</text>
    <text x="620" y="98" font-size="15" font-weight="600" fill="#ffffff" text-anchor="end">${f.prices.base.sar}</text>
    <text x="816" y="98" font-size="15" font-weight="600" fill="#ffffff" text-anchor="end">£${f.prices.base.gbp}</text>

    <text x="84"  y="124" font-size="15" fill="#e8f3ee">Flights</text>
    <text x="620" y="124" font-size="15" font-weight="600" fill="#ffffff" text-anchor="end">${f.prices.flights.sar}</text>
    <text x="816" y="124" font-size="15" font-weight="600" fill="#ffffff" text-anchor="end">£${f.prices.flights.gbp}</text>

    <text x="84"  y="150" font-size="15" fill="#e8f3ee">Transportation</text>
    <text x="620" y="150" font-size="15" font-weight="600" fill="#ffffff" text-anchor="end">${f.prices.transport.sar}</text>
    <text x="816" y="150" font-size="15" font-weight="600" fill="#ffffff" text-anchor="end">£${f.prices.transport.gbp}</text>

    <text x="84"  y="176" font-size="15" fill="#e8f3ee">VAT</text>
    <text x="620" y="176" font-size="15" font-weight="600" fill="#ffffff" text-anchor="end">${f.prices.vat.sar}</text>
    <text x="816" y="176" font-size="15" font-weight="600" fill="#ffffff" text-anchor="end">£${f.prices.vat.gbp}</text>

    <line x1="84" y1="192" x2="816" y2="192" stroke="#c9a24a" stroke-width="1" opacity="0.5"/>

    <text x="84"  y="224" font-size="18" font-weight="800" fill="#c9a24a" letter-spacing="1.2">TOTAL</text>
    <text x="620" y="224" font-size="20" font-weight="800" fill="#ffffff" text-anchor="end">SAR ${f.prices.total.sar}</text>
    <text x="816" y="224" font-size="20" font-weight="800" fill="#ffffff" text-anchor="end">£${f.prices.total.gbp}</text>

    <text x="84"  y="262" font-size="13" font-weight="700" fill="#e8f3ee" letter-spacing="1.2">PER PERSON (÷ ${f.pilgrimCount})</text>
    <text x="620" y="262" font-size="15" font-weight="600" fill="#e8f3ee" text-anchor="end">SAR ${f.prices.perPerson.sar}</text>
    <text x="816" y="262" font-size="15" font-weight="600" fill="#e8f3ee" text-anchor="end">£${f.prices.perPerson.gbp}</text>
  </g>

  <text x="${WIDTH / 2}" y="${svgH - 15}" font-size="11" fill="#6a7570" text-anchor="middle" letter-spacing="2">NUSUK HAJJ · CONFIGURATION SUMMARY</text>
</svg>`;
}
