export const fmt = (n) =>
  Number(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const code3 = (city) => city.trim().slice(0, 3).toUpperCase();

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
  const legs = card.querySelectorAll('[role="region"][aria-labelledby*="-trip-"]');
  return {
    outbound: legs[0] ? parseFlightLeg(legs[0]) : null,
    return_: legs[1] ? parseFlightLeg(legs[1]) : null,
  };
}

export function parseFlightOptions(doc, fxRate) {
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
    const total = priceExVat + priceVat;
    out.push({
      id,
      outbound,
      return_,
      priceExVat,
      priceVat,
      priceSar: priceDisplay || fmt(total),
      priceGbp: fmt(total * fxRate),
    });
  });
  return out;
}

export function matchFlightOption(options, baselineOutbound) {
  if (!options?.length || !baselineOutbound?.flightNos?.length) return null;
  const target = baselineOutbound.flightNos[0];
  return options.find((o) => o.outbound.flightNos[0] === target)?.id || null;
}

export function parseRoomOptions(doc, fxRate) {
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

export function parseDate(s) {
  if (!s) return null;
  const [dd, mmm, yyyy] = s.split('-');
  const d = new Date(`${mmm} ${dd} ${yyyy}`);
  return isNaN(d) ? null : { d, dd: parseInt(dd, 10), mmm, yyyy };
}

export function nightsBetween(a, b) {
  const pa = parseDate(a), pb = parseDate(b);
  if (!pa || !pb) return 0;
  return Math.round((pb.d - pa.d) / 86400000);
}

export function tripDays(outbound, return_) {
  const n = nightsBetween(outbound?.date, return_?.date);
  return n ? n + 1 : 0;
}

const HOTEL_BY_LABEL = {
  'Madinah Hotel': { key: 'madinah', name: 'Madinah' },
  'Makkah Hotel 1': { key: 'makkah', name: 'Makkah' },
  'Makkah Hotel 2': { key: 'aziziyah', name: 'Aziziyah' },
};

function parseHotels(doc) {
  const out = [];
  doc.querySelectorAll('h5').forEach((heading) => {
    const match = HOTEL_BY_LABEL[heading.textContent.trim()];
    if (!match) return;
    const { key: city, name: cityName } = match;
    const section = heading.closest('section');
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
      label: `${cityName}${nights ? ` · ${nights} night${nights === 1 ? '' : 's'}` : ''}`,
      city,
      cityName,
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
    const routeSpans = section.querySelectorAll('.col-6 span');
    const from = routeSpans[0]?.textContent.trim() || '';
    const to = routeSpans[1]?.textContent.trim() || '';
    const cleanLabel = label.replace(/,\s*/, ' · ');
    const labelHasFrom = from && new RegExp(`\\b${from}\\b\\s*$`, 'i').test(cleanLabel);
    const arrow = from && to && from !== to ? ` → ${to}` : '';
    return labelHasFrom ? `${cleanLabel}${arrow}` : `${cleanLabel} · ${from}${arrow}`;
  });
  return { arrival: rows[0] || '', departure: rows[1] || '' };
}

function parsePilgrims(doc) {
  const rows = doc.querySelectorAll('table.dga-table-contained tbody tr');
  return rows.length || 1;
}

function parsePackageName(doc) {
  return doc.querySelector('#selected-package-name')?.textContent.trim() || 'Hajj Package';
}

function parsePrices(doc) {
  return {
    base: parsePrice(doc.querySelector('#hajjPackagePrice')),
    flights: parsePrice(doc.querySelector('#hajjFlightPrice')),
    transport: parsePrice(doc.querySelector('#transportationPrice')),
    vat: parsePrice(doc.querySelector('#totalVat')),
    total: parsePrice(doc.querySelector('#packageTotalPrice')),
  };
}

function tripRangeFrom(outbound, return_) {
  const fmtDate = (s) => {
    const [dd, mmm, yyyy] = s.split('-');
    return `${dd} ${mmm.toUpperCase()} ${yyyy}`;
  };
  if (!outbound?.date || !return_?.date) return '';
  const [, , yOut] = outbound.date.split('-');
  const [, , yRet] = return_.date.split('-');
  const sameYear = yOut === yRet;
  const left = sameYear ? fmtDate(outbound.date).replace(` ${yOut}`, '') : fmtDate(outbound.date);
  return `${left} → ${fmtDate(return_.date)}`;
}

export function sumRoomingTotals(roomOptions) {
  let exVat = 0, vat = 0;
  roomOptions?.forEach((h) => h.rooms.forEach((r) => {
    exVat += r.dataPrice * r.qty;
    vat += r.dataVat * r.qty;
  }));
  return { exVat, vat };
}

export function toFields(doc, fxRate, roomingDoc, flightDoc) {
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

export { tripRangeFrom };
