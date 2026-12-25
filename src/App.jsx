import { useEffect, useMemo, useState } from 'react';
import { toFields, tripRangeFrom } from './lib/parse.js';
import { recomputePrices } from './lib/recompute.js';
import { buildSvg, svgToPng, downloadBlob } from './lib/buildSvg.js';
import Controls from './components/Controls.jsx';
import RoomPanel from './components/RoomPanel.jsx';
import FlightPanel from './components/FlightPanel.jsx';
import Preview from './components/Preview.jsx';
import Tabs from './components/Tabs.jsx';
import CompareTable from './components/CompareTable.jsx';
import Toast from './components/Toast.jsx';
import HelpModal from './components/HelpModal.jsx';

const STORAGE_KEY = 'nusuk-infographic:v1';
const flag = (name) => {
  const url = new URLSearchParams(location.search).get(name);
  if (url != null) {
    const on = url === 'true' || url === '1';
    localStorage.setItem(`nusuk:flags:${name}`, on ? 'true' : 'false');
    return on;
  }
  return localStorage.getItem(`nusuk:flags:${name}`) === 'true';
};
const SHOW_SVG_DOWNLOAD = flag('downloadSvg');
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
const emptyBooking = (name) => ({
  id: newId(), name, html: '', roomingHtml: '', flightHtml: '', fields: null,
});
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
function fileStem(booking) {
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

function migrate(saved) {
  if (saved?.bookings?.length) return saved;
  // Old shape: single booking at top level.
  if (saved?.html || saved?.fields) {
    return {
      bookings: [{
        id: newId(),
        name: saved.fields?.packageName || 'Booking 1',
        html: saved.html || '',
        roomingHtml: saved.roomingHtml || '',
        flightHtml: saved.flightHtml || '',
        fields: saved.fields || null,
      }],
      activeId: null,
      fx: saved.fx ?? 0.21,
      fxDate: saved.fxDate || '',
    };
  }
  return { bookings: [emptyBooking('Booking 1')], activeId: null, fx: 0.21, fxDate: '' };
}

const loadSaved = () => {
  try { return migrate(JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}); }
  catch { return migrate({}); }
};

export default function App() {
  const saved = loadSaved();
  const [bookings, setBookings] = useState(saved.bookings);
  const [activeId, setActiveId] = useState(saved.activeId || saved.bookings[0].id);
  const [view, setView] = useState('edit');
  const [fx, setFx] = useState(saved.fx ?? 0.21);
  const [fxDate, setFxDate] = useState(saved.fxDate || '');
  const [status, setStatus] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 2, bookings, activeId, fx, fxDate,
    }));
  }, [bookings, activeId, fx, fxDate]);

  useEffect(() => {
    fetch('https://api.frankfurter.dev/v2/rate/sar/gbp')
      .then((r) => r.json())
      .then((d) => { if (d?.rate) { setFx(d.rate); setFxDate(d.date || ''); } })
      .catch(() => {});
  }, []);

  const active = bookings.find((b) => b.id === activeId) || bookings[0];
  const patchActive = (patch) => setBookings((bs) =>
    bs.map((b) => b.id === active.id ? { ...b, ...(typeof patch === 'function' ? patch(b) : patch) } : b)
  );
  const patchActiveFields = (fn) => setBookings((bs) =>
    bs.map((b) => b.id === active.id ? { ...b, fields: fn(b.fields) } : b)
  );

  const prices = useMemo(() => active.fields ? recomputePrices(active.fields) : null, [active.fields]);
  const viewFields = useMemo(
    () => (active.fields && prices ? { ...active.fields, prices } : null),
    [active.fields, prices]
  );

  function onGenerate() {
    if (!active.html.trim()) { setStatus({ msg: 'Paste the booking page HTML first.', err: true }); return; }
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(active.html, 'text/html');
      const roomingDoc = active.roomingHtml.trim() ? parser.parseFromString(active.roomingHtml, 'text/html') : null;
      const flightDoc = active.flightHtml.trim() ? parser.parseFromString(active.flightHtml, 'text/html') : null;
      const f = toFields(doc, parseFloat(fx) || 0.21, roomingDoc, flightDoc);
      if (!f.outbound || !f.hotels.length) {
        setStatus({ msg: 'Could not find flights or hotels — is this the right page?', err: true });
        return;
      }
      patchActive({ fields: f });
      setStatus({ msg: `Rendered. ${f.pilgrimCount} ${f.pilgrimCount === 1 ? 'person' : 'people'}, ${f.hotels.length} hotels${f.roomOptions ? `, ${f.roomOptions.length} room sets` : ''}${f.flightOptions ? `, ${f.flightOptions.length} flight options` : ''}.` });
    } catch (e) {
      setStatus({ msg: `Failed: ${e.message}`, err: true });
    }
  }

  function updateRoomQty(hotelIdx, roomIdx, delta) {
    patchActiveFields((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      const room = next.roomOptions[hotelIdx].rooms[roomIdx];
      const hotel = next.roomOptions[hotelIdx];
      const used = hotel.rooms.reduce((s, r) => s + r.qty, 0);
      if (delta > 0 && (!room.available || room.qty >= room.maxLimit || used >= hotel.maxApplicants)) return prev;
      if (delta < 0 && room.qty <= 0) return prev;
      room.qty += delta;
      room.selected = room.qty > 0;
      return next;
    });
  }

  function pickFlight(id) {
    patchActiveFields((prev) => {
      if (!prev) return prev;
      const picked = prev.flightOptions?.find((o) => o.id === id);
      if (!picked) return prev;
      return {
        ...prev,
        selectedFlightId: id,
        outbound: picked.outbound,
        return_: picked.return_,
        tripRange: tripRangeFrom(picked.outbound, picked.return_),
      };
    });
  }

  async function downloadPng() {
    if (!viewFields) return;
    setStatus({ msg: 'Rendering PNG…' });
    try {
      const svg = buildSvg(viewFields);
      const blob = await svgToPng(svg, 2);
      downloadBlob(blob, `${fileStem(active)}.png`);
      setStatus({ msg: 'PNG downloaded.' });
    } catch (e) {
      setStatus({ msg: `PNG failed: ${e.message}`, err: true });
    }
  }

  function downloadSvg() {
    if (!viewFields) return;
    const svg = buildSvg(viewFields);
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${fileStem(active)}.svg`);
  }

  function copySummary() {
    if (!viewFields) return;
    const f = viewFields;
    const parseD = (s) => {
      if (!s) return null;
      const [dd, mmm, yyyy] = s.split('-');
      const d = new Date(`${mmm} ${dd} ${yyyy}`);
      return isNaN(d) ? null : { d, dd: parseInt(dd, 10), mmm, yyyy };
    };
    const a = parseD(f.outbound?.date);
    const b = parseD(f.return_?.date);
    const days = a && b ? Math.round((b.d - a.d) / 86400000) + 1 : 0;
    const range = a && b
      ? (a.mmm === b.mmm ? `${a.dd} - ${b.dd} ${a.mmm}` : `${a.dd} ${a.mmm} - ${b.dd} ${b.mmm}`)
      : '';
    const tail = days && range ? `${days} days (${range})` : (days ? `${days} days` : range);
    const nightsFor = (h) => {
      const ci = parseD(h.checkIn), co = parseD(h.checkOut);
      return ci && co ? Math.round((co.d - ci.d) / 86400000) : 0;
    };
    const roomFor = (i) => {
      const picks = f.roomOptions?.[i]?.rooms.filter((r) => r.qty > 0) || [];
      if (picks.length) return picks.map((r) => `${r.type}${r.qty > 1 ? ` x${r.qty}` : ''}`).join(', ');
      return f.hotels?.[i]?.roomLine?.split(' · ')[0] || '';
    };
    const hotelLines = f.hotels?.map((h, i) => {
      const n = nightsFor(h);
      const room = roomFor(i);
      const bits = [room, n && `${n} nights`].filter(Boolean).join(', ');
      return h.hotel ? `• ${h.hotel}${bits ? ` — ${bits}` : ''}` : '';
    }).filter(Boolean).join('\n') || '';
    const people = `${f.pilgrimCount} ${f.pilgrimCount === 1 ? 'pilgrim' : 'pilgrims'}`;
    const total = `Total: SAR ${f.prices.total.sar} / £${f.prices.total.gbp}`;
    const text = [
      f.packageName && `*${f.packageName}*`,
      hotelLines,
      [tail, people, total].filter(Boolean).join('\n'),
    ].filter(Boolean).join('\n\n');
    navigator.clipboard.writeText(text)
      .then(() => setStatus({ msg: 'Summary copied.' }))
      .catch((e) => setStatus({ msg: `Copy failed: ${e.message}`, err: true }));
  }

  function exportAllJson() {
    const data = { version: 2, bookings, activeId: active.id, fx, fxDate };
    const today = new Date().toISOString().slice(0, 10);
    downloadBlob(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      `hajj-all-${bookings.length}bookings-${today}.json`,
    );
  }
  function exportActiveJson() {
    const data = { version: 2, bookings: [active], activeId: active.id, fx, fxDate };
    downloadBlob(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      `${fileStem(active)}.json`,
    );
  }

  async function importJson(file) {
    try {
      const raw = JSON.parse(await file.text());
      const data = migrate(raw);
      const activeIsEmpty = !active.html.trim() && !active.fields;
      const baseList = activeIsEmpty ? bookings.filter((b) => b.id !== active.id) : bookings;
      const taken = new Set(baseList.map((b) => b.name));
      const uniqueName = (name) => {
        if (!taken.has(name)) { taken.add(name); return name; }
        for (let i = 2; ; i++) {
          const n = `${name} (${i})`;
          if (!taken.has(n)) { taken.add(n); return n; }
        }
      };
      // Fresh ids so they don't collide with existing ones. Unique names too.
      const incoming = data.bookings.map((b) => ({
        ...b,
        id: newId(),
        name: uniqueName(b.name || b.fields?.packageName || 'Imported'),
      }));
      setBookings([...baseList, ...incoming]);
      setActiveId(incoming[0].id);
      if (data.fx != null) setFx(data.fx);
      setFxDate(data.fxDate || '');
      setStatus({ msg: `Imported ${incoming.length} booking${incoming.length === 1 ? '' : 's'}.` });
    } catch (e) {
      setStatus({ msg: `Import failed: ${e.message}`, err: true });
    }
  }

  function addBooking() {
    const b = emptyBooking(`Booking ${bookings.length + 1}`);
    setBookings((bs) => [...bs, b]);
    setActiveId(b.id);
    setView('edit');
  }
  function removeBooking(id) {
    setBookings((bs) => {
      const next = bs.filter((b) => b.id !== id);
      if (next.length === 0) return [emptyBooking('Booking 1')];
      return next;
    });
    if (id === activeId) {
      const remaining = bookings.filter((b) => b.id !== id);
      setActiveId(remaining[0]?.id || bookings[0].id);
    }
  }
  function renameBooking(id, name) {
    setBookings((bs) => bs.map((b) => b.id === id ? { ...b, name } : b));
  }
  function selectBooking(id) { setActiveId(id); setView('edit'); }
  function toggleCompare() { setView((v) => v === 'compare' ? 'edit' : 'compare'); }
  function clearAll() {
    if (!confirm('Clear all bookings and inputs? This cannot be undone.')) return;
    const fresh = emptyBooking('Booking 1');
    setBookings([fresh]);
    setActiveId(fresh.id);
    setView('edit');
    setStatus({ msg: 'Cleared.' });
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header-text">
          <h1>Nusuk Hajj → Infographic</h1>
          <p>Paste the booking page HTML, get an image.</p>
        </div>
        <button type="button" className="header-help" onClick={() => setHelpOpen(true)}>
          Help
        </button>
        <label className="header-import">
          <span>Import Backup</span>
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importJson(f);
              e.target.value = '';
            }}
          />
        </label>
      </header>

      <main className="app-main">
        <aside className="app-left">
          <Controls
            html={active.html} setHtml={(v) => patchActive({ html: v })}
            roomingHtml={active.roomingHtml} setRoomingHtml={(v) => patchActive({ roomingHtml: v })}
            flightHtml={active.flightHtml} setFlightHtml={(v) => patchActive({ flightHtml: v })}
            fx={fx} setFx={setFx} fxDate={fxDate}
            onGenerate={onGenerate}
            canDownload={!!viewFields}
            onDownloadPng={downloadPng}
            onDownloadSvg={downloadSvg}
            showSvg={SHOW_SVG_DOWNLOAD}
            onCopySummary={copySummary}
            onExportAllJson={exportAllJson}
            onExportActiveJson={exportActiveJson}
            onClearAll={clearAll}
            hasActiveData={!!active.fields}
            hasData={bookings.some((b) => b.fields)}
          />
          {view === 'edit' && viewFields?.roomOptions && (
            <RoomPanel options={viewFields.roomOptions} onChange={updateRoomQty} />
          )}
          {view === 'edit' && viewFields?.flightOptions && (
            <FlightPanel
              options={viewFields.flightOptions}
              selectedId={viewFields.selectedFlightId}
              onPick={pickFlight}
            />
          )}
        </aside>

        <section className="app-right">
          <Tabs
            bookings={bookings}
            activeId={activeId}
            view={view}
            onSelect={selectBooking}
            onAdd={addBooking}
            onRemove={removeBooking}
            onRename={renameBooking}
            onToggleCompare={toggleCompare}
          />
          {view === 'compare'
            ? <CompareTable bookings={bookings} />
            : viewFields
              ? <Preview fields={viewFields} />
              : <p className="empty">Preview appears here.</p>}
        </section>
      </main>
      <footer className="app-footer">
        Built by <a href="https://github.com/empatel96" target="_blank" rel="noreferrer">Muhammed Patel</a>
      </footer>
      <Toast status={status} onDismiss={() => setStatus('')} />
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
