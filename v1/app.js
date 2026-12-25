import { buildSvg, buildHtmlPreview } from './template.js';

// ---------- Nusuk HTML → fields ----------

const code3 = (city) => city.trim().slice(0, 3).toUpperCase();

const fmt = (n) =>
  n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function parsePrice(el) {
  if (!el) return 0;
  const raw = (el.dataset.price || el.dataset.vat || el.textContent || '').trim();
  return parseFloat(raw.replace(/,/g, '')) || 0;
}

function parseFlightLeg(leg) {
  const cities = [];
  const flightNos = [];
  let airline = '';

  const uls = leg.querySelectorAll('.airline-list');
  uls.forEach((ul, i) => {
    const dep = ul.querySelector('[aria-label="Departure City"]')?.textContent.trim();
    const arr = ul.querySelector('[aria-label="Arrival City"]')?.textContent.trim();
    if (i === 0 && dep) cities.push(dep);
    if (arr) cities.push(arr);
    const a = ul.querySelector('[aria-label="Airline"]')?.textContent.trim();
    const fn = ul.querySelector('[aria-label="Flight Number"]')?.textContent.trim();
    if (a && !airline) airline = a;
    if (fn) flightNos.push(fn);
  });

  // Fallback to summary when the collapsible section wasn't found.
  if (!cities.length) {
    const dep = leg.querySelector('[aria-label="Departure City"]')?.textContent.trim();
    const arr = leg.querySelector('[aria-label="Arrival City"]')?.textContent.trim();
    if (dep) cities.push(dep);
    if (arr) cities.push(arr);
  }
  if (!airline) {
    const p = leg.querySelector('p.m-0');
    if (p) {
      const m = p.textContent.match(/^(.+?)\s*-\s*(.+)$/);
      if (m) { airline = m[1].trim(); flightNos.push(m[2].trim()); }
    }
  }

  const depTime = leg.querySelector('[aria-label="Departure Time"]')?.textContent.trim() || '';
  const arrTimeEl = leg.querySelector('[aria-label^="Arrival Time"]');
  const arrTime = arrTimeEl ? arrTimeEl.textContent.replace(/\s+/g, ' ').trim() : '';

  const stopsText =
    leg.querySelector('[aria-label="FlightWithStops"]')?.textContent.trim() ||
    (leg.querySelector('[aria-label="DirectFlight"]') ? 'Direct' : '');

  let layover = '';
  const dur = leg.querySelector('[aria-label="WaitingDuration"]')?.textContent.trim();
  if (dur) {
    const [h, m] = dur.split(':');
    layover = `${h}h ${m}m`;
  }

  const heading = leg.querySelector('h3');
  const dateSpan = heading?.querySelectorAll('span')[1];
  const date = dateSpan?.textContent.trim() || '';

  const route = cities.join('  →  ');
  const airlineLine = [airline, flightNos.join(' · '), stopsText].filter(Boolean).join(' · ');

  return {
    date,
    route,
    airline: airlineLine,
    airlineName: airline,
    flightNos,
    stopsText,
    dep: { code: code3(cities[0] || ''), city: cities[0] || '', time: depTime },
    arr: { code: code3(cities[cities.length - 1] || ''), city: cities[cities.length - 1] || '', time: arrTime },
    layover,
  };
}

function parseFlights(doc) {
  const card = doc.querySelector('.flights-wrapper .dga-card');
  if (!card) return { outbound: null, return_: null };
  // Pick only the outbound/return wrappers — nested .flex-grow-1 inside each
  // (the Direct/Stop indicator) would otherwise shift the second leg.
  const legs = card.querySelectorAll('[role="region"][aria-labelledby*="-trip-"]');
  return {
    outbound: legs[0] ? parseFlightLeg(legs[0]) : null,
    return_: legs[1] ? parseFlightLeg(legs[1]) : null,
  };
}

function parseHotels(doc) {
  const out = [];
  doc.querySelectorAll('h5').forEach((h5) => {
    const heading = h5.textContent.trim();
    if (!/Madinah Hotel|Makkah Hotel/i.test(heading)) return;
    const section = h5.closest('section');
    const card = section?.querySelector('.dga-card-content');
    if (!card) return;

    const roomType = card.querySelector('.dga-text-lg.dga-font-bold')?.textContent.trim() || '';
    const spans = card.querySelectorAll('.dga-text-primary span');
    const hotel = spans[0]?.textContent.trim().replace(/\s+/g, ' ') || '';
    const beds = spans[1]?.textContent.trim().replace(/\s+/g, ' ') || '';
    const checkIn = spans[2]?.textContent.trim().replace(/Check in\s*/i, '') || '';
    const checkOut = spans[3]?.textContent.trim().replace(/Check out\s*/i, '') || '';

    const nights = nightsBetween(checkIn, checkOut);
    out.push({
      label: `${heading.replace(/ Hotel.*/i, '')}${nights ? ` · ${nights} night${nights === 1 ? '' : 's'}` : ''}`,
      hotel,
      roomLine: `${roomType} · ${beds} · ${checkIn} → ${checkOut}`,
      checkIn,
      checkOut,
    });
  });
  return out;
}

function parseCamp(doc) {
  const card = doc.querySelector('#ground');
  if (!card) return { name: 'Camp', items: 0 };
  const name = card.querySelector('.dga-card-title')?.textContent.trim() || 'Camp';
  const itemsText = card.querySelector('.dga-text-neutral')?.textContent || '';
  const items = parseInt(itemsText.match(/\d+/)?.[0] || '0', 10);
  return { name, items };
}

function parseTransport(doc) {
  const headings = Array.from(doc.querySelectorAll('h5')).filter((h) =>
    /Arrival|Departure/i.test(h.textContent)
  );
  const rows = headings.map((h) => {
    const section = h.parentElement;
    const label = h.textContent.replace(/\s+/g, ' ').trim();
    // Scope route spans to this transport card only — both cards share
    // the outer .row, so a wider query would pick up the sibling card.
    const routeSpans = section.querySelectorAll('.col-6 span');
    const from = routeSpans[0]?.textContent.trim() || '';
    const to = routeSpans[1]?.textContent.trim() || '';
    // The h5 label often already ends with the from-city ("Arrival, Jeddah").
    // Drop the duplicate before appending the route.
    const cleanLabel = label.replace(/,\s*/, ' · ');
    const labelHasFrom = from && new RegExp(`\\b${from}\\b\\s*$`, 'i').test(cleanLabel);
    const arrow = from && to && from !== to ? ` → ${to}` : '';
    return labelHasFrom
      ? `${cleanLabel}${arrow}`
      : `${cleanLabel} · ${from}${arrow}`;
  });
  return {
    arrival: rows[0] || '',
    departure: rows[1] || '',
  };
}

function parsePilgrims(doc) {
  const rows = doc.querySelectorAll('table.dga-table-contained tbody tr');
  return rows.length || 1;
}

function parsePackageName(doc) {
  return doc.querySelector('#selected-package-name')?.textContent.trim() || 'Hajj Package';
}

function parseFlightOptions(doc, fxRate) {
  const cards = doc.querySelectorAll('.flights-wrapper .dga-card');
  const out = [];
  cards.forEach((card) => {
    const id = card.id.replace(/^card/, '');
    const legs = card.querySelectorAll('[role="region"][aria-labelledby*="-trip-"]');
    if (legs.length < 2) return;
    const outbound = parseFlightLeg(legs[0]);
    const return_ = parseFlightLeg(legs[1]);
    const chk = card.querySelector('input[type="checkbox"][data-flight-price]');
    const priceExVat = parseFloat(chk?.dataset.flightPrice || '') || 0;
    const priceVat = parseFloat(chk?.dataset.flightVat || '') || 0;
    const priceDisplay = card.querySelector('[id^="flight-price-"] .price_number')?.textContent.trim().replace(/\s+/g, '') || '';
    const priceSarTotal = priceExVat + priceVat;
    out.push({
      id,
      outbound,
      return_,
      priceExVat,
      priceVat,
      priceSar: priceDisplay || fmt(priceSarTotal),
      priceGbp: fmt(priceSarTotal * fxRate),
    });
  });
  return out;
}

function matchFlightOption(options, baselineOutbound) {
  if (!options?.length || !baselineOutbound?.flightNos?.length) return null;
  const target = baselineOutbound.flightNos[0];
  return options.find((o) => o.outbound.flightNos[0] === target)?.id || null;
}

function parseRoomOptions(doc, fxRate) {
  const wrappers = [
    { id: 'divMadinahWrapper', label: 'Madinah', totalId: 'total_quantity_madinah' },
    { id: 'divMakkahWrapper', label: 'Makkah 1', totalId: 'total_quantity_makkah' },
    { id: 'divMakkahShiftingWrapper', label: 'Makkah 2', totalId: 'total_quantity_makkahshifting' },
  ];
  const out = [];
  wrappers.forEach(({ id, label, totalId }, hotelIdx) => {
    const wrapper = doc.getElementById(id);
    if (!wrapper) return;
    const section = wrapper.parentElement;
    const hotel = section?.querySelector('h1')?.textContent.replace(/\s+/g, ' ').trim() || label;
    const totalEl = doc.getElementById(totalId);
    const maxApplicants = parseInt(totalEl?.dataset.maxApplicants || '0', 10) || 0;
    const rooms = [];
    wrapper.querySelectorAll('.dga-card').forEach((card, roomIdx) => {
      const type = card.querySelector('h5.dga-text-lg.dga-font-bold')?.textContent.trim() || '';
      if (!type) return;
      const statusText = card.querySelector('.dga-tag-text')?.textContent.trim() || '';
      const available = /available$/i.test(statusText) && !/not/i.test(statusText);
      const priceText = card.querySelector('.saudi_price_container .price_number')?.textContent.trim().replace(/\s+/g, '') || '0.00';
      const priceSarNum = parseFloat(priceText.replace(/,/g, '')) || 0;
      const qc = card.querySelector('.quantity-controls');
      const dataPrice = parseFloat(qc?.dataset.price || '') || 0;
      const dataVat = parseFloat(qc?.dataset.vat || '') || 0;
      const addBtn = card.querySelector('.add-quantity');
      const maxLimit = parseInt(addBtn?.dataset.maxLimit || '0', 10) || 0;
      const qty = parseInt(card.querySelector('.quantity-val')?.textContent.trim() || '0', 10);
      rooms.push({
        type: type.replace(/^Room\s+/i, ''),
        available,
        priceSar: priceText,
        priceGbp: fmt(priceSarNum * fxRate),
        pricePerBedSar: priceSarNum,
        dataPrice,
        dataVat,
        maxLimit,
        qty,
        selected: qty > 0,
        hotelIdx,
        roomIdx,
      });
    });
    if (rooms.length) out.push({ label, hotel, rooms, maxApplicants, hotelIdx });
  });
  return out;
}

function parsePrices(doc) {
  return {
    base: parsePrice(doc.querySelector('#hajjPackagePrice')),
    additional: parsePrice(doc.querySelector('#hajjAdditionalServicesPrice')),
    adahi: parsePrice(doc.querySelector('#hajjAdahiServicesPrice')),
    flights: parsePrice(doc.querySelector('#hajjFlightPrice')),
    transport: parsePrice(doc.querySelector('#transportationPrice')),
    vat: parsePrice(doc.querySelector('#totalVat')),
    total: parsePrice(doc.querySelector('#packageTotalPrice')),
  };
}

function nightsBetween(a, b) {
  const pa = Date.parse(a.replace(/-/g, ' '));
  const pb = Date.parse(b.replace(/-/g, ' '));
  if (isNaN(pa) || isNaN(pb)) return 0;
  return Math.round((pb - pa) / 86400000);
}

function tripRangeFrom(outbound, return_) {
  const fmtDate = (s) => {
    // s is "04-May-2027"
    const [dd, mmm, yyyy] = s.split('-');
    return `${dd} ${mmm.toUpperCase()} ${yyyy}`;
  };
  if (!outbound?.date || !return_?.date) return '';
  const [ , , yOut] = outbound.date.split('-');
  const [ , , yRet] = return_.date.split('-');
  const sameYear = yOut === yRet;
  const left = sameYear ? fmtDate(outbound.date).replace(` ${yOut}`, '') : fmtDate(outbound.date);
  return `${left} → ${fmtDate(return_.date)}`;
}

function sumRoomingTotals(roomOptions) {
  let exVat = 0, vat = 0;
  roomOptions?.forEach((h) => h.rooms.forEach((r) => {
    exVat += r.dataPrice * r.qty;
    vat += r.dataVat * r.qty;
  }));
  return { exVat, vat };
}

function recomputePrices(fields) {
  const fx = fields.fxRate;
  const b = fields._baseline;
  const money = (sar) => ({ sar: fmt(sar), gbp: fmt(sar * fx) });

  const roomingCurrent = fields.roomOptions ? sumRoomingTotals(fields.roomOptions) : null;
  const roomingDExVat = roomingCurrent ? roomingCurrent.exVat - b.baselineRoomingExVat : 0;
  const roomingDVat = roomingCurrent ? roomingCurrent.vat - b.baselineRoomingVat : 0;

  const picked = fields.selectedFlightId
    ? fields.flightOptions?.find((o) => o.id === fields.selectedFlightId)
    : null;
  const flightsExVat = picked ? picked.priceExVat : b.flights;
  const flightsDVat = picked ? (picked.priceVat - b.baselineFlightVat) : 0;

  const newBase = b.basePackage + roomingDExVat;
  const newVat = b.vat + roomingDVat + flightsDVat;
  const newTotal = newBase + flightsExVat + b.transport + newVat;

  fields.prices = {
    base: money(newBase),
    flights: money(flightsExVat),
    transport: money(b.transport),
    vat: money(newVat),
    total: money(newTotal),
    perPerson: money(newTotal / fields.pilgrimCount),
  };
}

function toFields(doc, fxRate, roomingDoc, flightDoc) {
  const prices = parsePrices(doc);
  const flights = parseFlights(doc);
  const hotels = parseHotels(doc);
  const pilgrimCount = parsePilgrims(doc);
  const roomOptions = roomingDoc ? parseRoomOptions(roomingDoc, fxRate) : null;
  const baselineRooming = sumRoomingTotals(roomOptions);
  const flightOptions = flightDoc ? parseFlightOptions(flightDoc, fxRate) : null;
  const selectedFlightId = matchFlightOption(flightOptions, flights.outbound);
  const baselineFlightVat = selectedFlightId
    ? (flightOptions.find((o) => o.id === selectedFlightId)?.priceVat || 0)
    : 0;

  return {
    packageName: parsePackageName(doc),
    pilgrimCount,
    tripRange: tripRangeFrom(flights.outbound, flights.return_),
    outbound: flights.outbound,
    return_: flights.return_,
    hotels,
    camp: parseCamp(doc),
    transport: parseTransport(doc),
    fxRate,
    roomOptions,
    flightOptions,
    selectedFlightId,
    _baseline: {
      basePackage: prices.base,
      flights: prices.flights,
      transport: prices.transport,
      vat: prices.vat,
      total: prices.total,
      baselineRoomingExVat: baselineRooming.exVat,
      baselineRoomingVat: baselineRooming.vat,
      baselineFlightVat,
    },
  };
}

// ---------- Downloads ----------

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function svgToPng(svgString, scale = 1) {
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

// ---------- Wire up ----------

const $ = (id) => document.getElementById(id);
let currentSvg = '';

function setStatus(msg, isError = false) {
  const el = $('status');
  el.textContent = msg;
  el.classList.toggle('error', isError);
}

let state = null;

function buildControlsHtml(fields) {
  if (!fields.roomOptions) return '';
  const rows = fields.roomOptions.map((h) => {
    const hotelTotal = h.rooms.reduce((s, r) => s + r.dataPrice * r.qty, 0);
    const chips = h.rooms.map((r) => {
      const canSub = r.qty > 0;
      const hotelBedsUsed = h.rooms.reduce((s, x) => s + x.qty, 0);
      const canAdd = r.available && r.qty < r.maxLimit && hotelBedsUsed < h.maxApplicants;
      const priceBlock = r.available
        ? `<div class="rc-chip__price">SAR ${r.priceSar}</div>
           <div class="rc-chip__price rc-chip__price--gbp">£${r.priceGbp} <span class="rc-chip__per">/ bed</span></div>`
        : `<div class="rc-chip__price">Not available</div>`;
      return `
        <div class="rc-chip ${r.available ? '' : 'rc-chip--off'} ${r.qty > 0 ? 'rc-chip--on' : ''}">
          <div class="rc-chip__head">
            <span class="rc-chip__type">${r.type}</span>
            ${r.qty > 0 ? '<span class="rc-chip__star">★</span>' : ''}
          </div>
          ${priceBlock}
          ${r.available ? `
            <div class="rc-chip__ctrl">
              <button type="button" class="rc-btn" data-delta="-1" data-hotel="${r.hotelIdx}" data-room="${r.roomIdx}" ${canSub ? '' : 'disabled'}>−</button>
              <span class="rc-chip__qty">${r.qty}</span>
              <button type="button" class="rc-btn" data-delta="1" data-hotel="${r.hotelIdx}" data-room="${r.roomIdx}" ${canAdd ? '' : 'disabled'}>+</button>
            </div>` : ''}
        </div>`;
    }).join('');
    const bedsUsed = h.rooms.reduce((s, r) => s + r.qty, 0);
    return `
      <div class="rc-hotel">
        <div class="rc-hotel__head">
          <div><span class="rc-hotel__label">${h.label}</span> <span class="rc-hotel__name">${h.hotel}</span></div>
          <div class="rc-hotel__beds">${bedsUsed} / ${h.maxApplicants} beds · SAR ${fmt(hotelTotal)}</div>
        </div>
        <div class="rc-chips">${chips}</div>
      </div>`;
  }).join('');
  return `<div class="rc-panel"><h3>Room configuration</h3>${rows}</div>`;
}

function flightLegHtml(label, leg) {
  const airlineLine = [leg.airlineName, (leg.flightNos || []).join(' · ')]
    .filter(Boolean)
    .join(' · ');
  const stops = leg.stopsText || 'Direct';
  return `
    <div class="fc-leg">
      <div class="fc-leg__top">
        <span class="fc-leg__label">${label} · ${leg.date}</span>
        <span class="fc-leg__stops">${stops}</span>
      </div>
      <div class="fc-leg__airline">${airlineLine}</div>
      <div class="fc-leg__route">
        <span>${leg.dep.city} ${leg.dep.time}</span>
        <span class="fc-leg__arrow">→</span>
        <span>${leg.arr.city} ${leg.arr.time}</span>
      </div>
    </div>`;
}

function buildFlightControlsHtml(fields) {
  if (!fields.flightOptions?.length) return '';
  const cards = fields.flightOptions.map((o) => {
    const isSel = o.id === fields.selectedFlightId;
    return `
      <button type="button" class="fc-card ${isSel ? 'fc-card--on' : ''}" data-flight="${o.id}">
        ${isSel ? '<span class="fc-card__star">★</span>' : ''}
        ${flightLegHtml('Out', o.outbound)}
        ${flightLegHtml('Return', o.return_)}
        <div class="fc-card__price">
          <span class="fc-card__sar">SAR ${o.priceSar}</span>
          <span class="fc-card__gbp">£${o.priceGbp}</span>
        </div>
      </button>`;
  }).join('');
  return `<div class="rc-panel"><h3>Flight options</h3>${cards}</div>`;
}

function wireControls() {
  document.querySelectorAll('#roomControls .rc-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const delta = parseInt(btn.dataset.delta, 10);
      const h = parseInt(btn.dataset.hotel, 10);
      const r = parseInt(btn.dataset.room, 10);
      const room = state.fields.roomOptions[h].rooms[r];
      const hotel = state.fields.roomOptions[h];
      const bedsUsed = hotel.rooms.reduce((s, x) => s + x.qty, 0);
      if (delta > 0) {
        if (!room.available || room.qty >= room.maxLimit || bedsUsed >= hotel.maxApplicants) return;
      } else {
        if (room.qty <= 0) return;
      }
      room.qty += delta;
      room.selected = room.qty > 0;
      rebuild();
    });
  });

  document.querySelectorAll('#roomControls .fc-card').forEach((card) => {
    card.addEventListener('click', () => {
      const id = card.dataset.flight;
      if (!id || id === state.fields.selectedFlightId) return;
      const picked = state.fields.flightOptions.find((o) => o.id === id);
      if (!picked) return;
      state.fields.selectedFlightId = id;
      state.fields.outbound = picked.outbound;
      state.fields.return_ = picked.return_;
      state.fields.tripRange = tripRangeFrom(picked.outbound, picked.return_);
      rebuild();
    });
  });
}

function rebuild() {
  recomputePrices(state.fields);
  currentSvg = buildSvg(state.fields);
  $('preview').innerHTML = buildHtmlPreview(state.fields);
  $('roomControls').innerHTML =
    buildControlsHtml(state.fields) + buildFlightControlsHtml(state.fields);
  wireControls();
}

$('generate').addEventListener('click', () => {
  const html = $('html').value.trim();
  if (!html) { setStatus('Paste the booking page HTML first.', true); return; }
  const roomingHtml = $('roomingHtml').value.trim();
  const flightHtml = $('flightHtml').value.trim();
  const fx = parseFloat($('fx').value) || 0.21;
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const roomingDoc = roomingHtml ? parser.parseFromString(roomingHtml, 'text/html') : null;
    const flightDoc = flightHtml ? parser.parseFromString(flightHtml, 'text/html') : null;
    const fields = toFields(doc, fx, roomingDoc, flightDoc);
    if (!fields.outbound || !fields.hotels.length) {
      setStatus('Could not find flights or hotels — is this the right page?', true);
      return;
    }
    state = { fields };
    rebuild();
    document.querySelector('.downloads').hidden = false;
    const roomBit = fields.roomOptions ? `, ${fields.roomOptions.length} room sets` : '';
    const flightBit = fields.flightOptions ? `, ${fields.flightOptions.length} flight options` : '';
    setStatus(`Rendered. ${fields.pilgrimCount} ${fields.pilgrimCount === 1 ? 'person' : 'people'}, ${fields.hotels.length} hotel${fields.hotels.length === 1 ? '' : 's'}${roomBit}${flightBit}.`);
  } catch (err) {
    console.error(err);
    setStatus(`Failed: ${err.message}`, true);
  }
});

$('dlSvg').addEventListener('click', () => {
  if (!currentSvg) return;
  downloadBlob(new Blob([currentSvg], { type: 'image/svg+xml' }), 'hajj-config.svg');
});

$('dlPng').addEventListener('click', async () => {
  if (!currentSvg) return;
  try {
    setStatus('Rendering PNG…');
    const blob = await svgToPng(currentSvg, 2);
    downloadBlob(blob, 'hajj-config.png');
    setStatus('PNG downloaded.');
  } catch (err) {
    setStatus(`PNG failed: ${err.message}`, true);
  }
});
