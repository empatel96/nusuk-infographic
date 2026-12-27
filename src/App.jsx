import { useEffect, useMemo, useState } from 'react';
import { toFields, tripRangeFrom } from './lib/parse.js';
import { recomputePrices } from './lib/recompute.js';
import { verifyAgainstCatalog } from './lib/verify.js';
import { buildSvg, svgToPng, downloadBlob } from './lib/buildSvg.js';
import { fileStem, buildSummaryText } from './lib/format.js';
import {
  STORAGE_KEY, SCHEMA_VERSION, emptyBooking, migrate, loadSaved,
  buildExportPayload, exportAllFilename, mergeImportedBookings, newId,
  encodeShare, decodeShare,
} from './lib/storage.js';
import Controls from './components/Controls.jsx';
import RoomPanel from './components/RoomPanel.jsx';
import FlightPanel from './components/FlightPanel.jsx';
import Preview from './components/Preview.jsx';
import Tabs from './components/Tabs.jsx';
import CompareTable from './components/CompareTable.jsx';
import Toast from './components/Toast.jsx';
import HelpModal from './components/HelpModal.jsx';
import ImportModal from './components/ImportModal.jsx';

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

export default function App() {
  const [initial] = useState(loadSaved);
  const [bookings, setBookings] = useState(initial.bookings);
  const [activeId, setActiveId] = useState(initial.activeId || initial.bookings[0].id);
  const [view, setView] = useState('edit');
  const [fx, setFx] = useState(initial.fx ?? 0.21);
  const [fxDate, setFxDate] = useState(initial.fxDate || '');
  const [status, setStatus] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: SCHEMA_VERSION, bookings, activeId, fx, fxDate,
    }));
  }, [bookings, activeId, fx, fxDate]);

  useEffect(() => {
    const m = location.hash.match(/#d=([^&]+)/);
    if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    decodeShare(m[1])
      .then((data) => queueImport(migrate(data)))
      .catch((e) => setStatus({ msg: `Shared link invalid: ${e.message}`, err: true }));
  }, []);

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

  async function onGenerate() {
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
      patchActive({ fields: f, html: '', roomingHtml: '', flightHtml: '' });
      const base = `Rendered. ${f.pilgrimCount} ${f.pilgrimCount === 1 ? 'person' : 'people'}, ${f.hotels.length} hotels${f.roomOptions ? `, ${f.roomOptions.length} room sets` : ''}${f.flightOptions ? `, ${f.flightOptions.length} flight options` : ''}.`;
      const warn = await verifyAgainstCatalog(f).catch(() => null);
      setStatus({ msg: warn ? `${base} ⚠ ${warn}` : base, err: false });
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
    navigator.clipboard.writeText(buildSummaryText(viewFields))
      .then(() => setStatus({ msg: 'Summary copied.' }))
      .catch((e) => setStatus({ msg: `Copy failed: ${e.message}`, err: true }));
  }

  function copyAllSummaries() {
    const parts = bookings
      .filter((b) => b.fields)
      .map((b) => buildSummaryText({ ...b.fields, prices: recomputePrices(b.fields) }));
    if (!parts.length) return;
    const text = parts.join('\n\n──────────\n\n');
    navigator.clipboard.writeText(text)
      .then(() => setStatus({ msg: `Copied ${parts.length} summaries.` }))
      .catch((e) => setStatus({ msg: `Copy failed: ${e.message}`, err: true }));
  }

  const asJsonBlob = (text) => new Blob([text], { type: 'application/json' });

  function exportAllJson() {
    const payload = buildExportPayload({ bookings, activeId: active.id, fx, fxDate });
    downloadBlob(asJsonBlob(payload), exportAllFilename(bookings.length));
  }
  function exportActiveJson() {
    const payload = buildExportPayload({ bookings: [active], activeId: active.id, fx, fxDate });
    downloadBlob(asJsonBlob(payload), `${fileStem(active)}.json`);
  }

  async function copyShareLink() {
    try {
      const encoded = await encodeShare({ bookings, activeId: active.id, fx, fxDate });
      let url;
      try {
        const res = await fetch('/api/share', { method: 'POST', body: encoded });
        if (!res.ok) throw new Error(`backend ${res.status}`);
        const { id } = await res.json();
        url = `${location.origin}/s/${id}`;
      } catch {
        url = `${location.origin}${location.pathname}#d=${encoded}`;
      }
      await navigator.clipboard.writeText(url);
      setStatus({ msg: `Share link copied. Paste it anywhere.` });
    } catch (e) {
      setStatus({ msg: `Share link failed: ${e.message}`, err: true });
    }
  }

  async function importJson(file) {
    try {
      const data = migrate(JSON.parse(await file.text()));
      queueImport(data);
    } catch (e) {
      setStatus({ msg: `Import failed: ${e.message}`, err: true });
    }
  }

  const isBlankBooking = (b) =>
    !b.fields && !b.html?.trim() && !b.roomingHtml?.trim() && !b.flightHtml?.trim();

  function queueImport(data) {
    if (bookings.length === 1 && isBlankBooking(bookings[0])) {
      applyImport('replace', data);
    } else {
      setPendingImport(data);
    }
  }

  function applyImport(mode, dataArg) {
    const data = dataArg || pendingImport;
    if (!data) return;
    let fresh;
    if (mode === 'replace') {
      fresh = data.bookings.map((b) => ({ ...b, id: newId() }));
      setBookings(fresh);
    } else {
      const res = mergeImportedBookings(bookings, data.bookings, active);
      setBookings(res.bookings);
      fresh = res.fresh;
    }
    setActiveId(fresh[0].id);
    if (data.fx != null) setFx(data.fx);
    setFxDate(data.fxDate || '');
    setStatus({ msg: `${mode === 'replace' ? 'Replaced with' : 'Added'} ${fresh.length} booking${fresh.length === 1 ? '' : 's'}.` });
    setPendingImport(null);
  }

  function addBooking() {
    const b = emptyBooking(`Booking ${bookings.length + 1}`);
    setBookings((bs) => [...bs, b]);
    setActiveId(b.id);
    setView('edit');
  }
  function duplicateBooking() {
    const taken = new Set(bookings.map((b) => b.name));
    let name = `${active.name} (copy)`;
    for (let i = 2; taken.has(name); i++) name = `${active.name} (copy ${i})`;
    const copy = { ...structuredClone(active), id: newId(), name };
    setBookings((bs) => [...bs, copy]);
    setActiveId(copy.id);
    setView('edit');
    setStatus({ msg: `Duplicated to "${name}".` });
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
        <label className="header-import" title="Load a backup file you exported earlier">
          <span>Import Data</span>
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
            onCopyAllSummaries={copyAllSummaries}
            multiBookingCount={bookings.filter((b) => b.fields).length}
            onExportAllJson={exportAllJson}
            onExportActiveJson={exportActiveJson}
            onCopyShareLink={copyShareLink}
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
            onDuplicate={duplicateBooking}
            canDuplicate={!!active.fields}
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
        {' · '}
        <a href="https://6b2ead142d217d0cc6ab4477--nusuk-package-previewer.netlify.app/">
          Previous version
        </a>
      </footer>
      <Toast status={status} onDismiss={() => setStatus('')} />
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <ImportModal
        open={!!pendingImport}
        count={pendingImport?.bookings.length || 0}
        existingCount={bookings.length}
        onChoose={applyImport}
        onCancel={() => setPendingImport(null)}
      />
    </div>
  );
}
