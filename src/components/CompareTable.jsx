import { Fragment, useState } from 'react';
import Preview from './Preview.jsx';
import Timeline from './Timeline.jsx';
import { recomputePrices } from '../lib/recompute.js';
import { nightsBetween, tripDays } from '../lib/parse.js';
import { tripRangeMs, buildTimeline } from '../lib/timeline.js';
import { downloadBlob } from '../lib/buildSvg.js';

const CITY_SHORT = { makkah: 'MAK', madinah: 'MED', aziziyah: 'AZZ' };
function dayCell(d) {
  if (d.outOfTrip) return '';
  const city = CITY_SHORT[d.city] || (d.city ? d.city.slice(0, 3).toUpperCase() : '-');
  if (d.plane === 'arrive') return `> ${city}`;
  if (d.plane === 'depart') return `${city} <`;
  return city;
}

const csvCell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function exportCsv(rows, filename) {
  const slotCount = Math.max(
    ...rows.map((r) => Math.max(r.view.roomOptions?.length || 0, r.view.hotels?.length || 0)),
    0,
  );
  const header = [
    'Booking', 'Package', 'Dates', 'Days', 'People',
    ...Array.from({ length: slotCount }, (_, i) => [`Hotel ${i + 1}`, `Rooms ${i + 1}`]).flat(),
    'Flights £', 'Total SAR', 'Total £', '£/person',
  ];
  const lines = [header.map(csvCell).join(',')];
  rows.forEach((r) => {
    const slotCells = [];
    for (let i = 0; i < slotCount; i++) {
      slotCells.push(hotelFor(r, i));
      const rm = roomsFor(r, i);
      const altStr = rm.others.map((o) => o.label).join(' · ');
      slotCells.push([rm.picked, altStr && `alt: ${altStr}`].filter(Boolean).join(' | '));
    }
    lines.push([
      r.name, r.pkg, r.range,
      tripDays(r.view.outbound, r.view.return_), r.people,
      ...slotCells,
      r.view.prices.flights.gbp, r.sar, r.gbp, r.perGbp,
    ].map(csvCell).join(','));
  });

  const ranges = rows.map((r) => tripRangeMs(r.view)).filter(Boolean);
  if (ranges.length) {
    const startMs = Math.min(...ranges.map((r) => r.startMs));
    const endMs = Math.max(...ranges.map((r) => r.endMs));
    const sample = buildTimeline(rows[0].view, startMs, endMs);
    if (sample) {
      lines.push('');
      lines.push(['Timeline', ...sample.days.map((d) => `${d.dayNum} ${d.month}`)].map(csvCell).join(','));
      rows.forEach((r) => {
        const tl = buildTimeline(r.view, startMs, endMs);
        if (!tl) return;
        lines.push([r.name, ...tl.days.map(dayCell)].map(csvCell).join(','));
      });
    }
  }
  downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv' }), filename);
}

function rowFor(b) {
  const f = b.fields;
  if (!f) return null;
  const prices = recomputePrices(f);
  const hotels = f.hotels?.map((h) => `${h.hotel || h.label || '?'} · ${nightsBetween(h.checkIn, h.checkOut)}n`).join(', ') || '';
  const rooms = Array.isArray(f.roomOptions)
    ? f.roomOptions.map((h) => h.rooms.find((r) => r.qty > 0)?.type || '—').join(', ')
    : '—';
  return {
    id: b.id,
    name: b.name,
    pkg: f.packageName || '',
    range: f.tripRange || '',
    people: f.pilgrimCount,
    hotels,
    rooms,
    sar: prices.total.sar,
    gbp: prices.total.gbp,
    perGbp: prices.perPerson.gbp,
    gbpNum: parseFloat(String(prices.total.gbp).replace(/,/g, '')) || 0,
    perGbpNum: parseFloat(String(prices.perPerson.gbp).replace(/,/g, '')) || 0,
    view: { ...f, prices },
  };
}

function fmtDelta(n) {
  if (!n) return '—';
  const sign = n > 0 ? '+' : '−';
  return `${sign}£${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function hotelFor(r, slotIdx) {
  const opt = r.view.roomOptions?.[slotIdx];
  if (opt?.hotel) return opt.hotel;
  return r.view.hotels?.[slotIdx]?.hotel || '—';
}

const roomPrice = (rm) => (rm.dataPrice || 0) + (rm.dataVat || 0);

function roomsFor(r, slotIdx) {
  const opt = r.view.roomOptions?.[slotIdx];
  if (!opt) return { picked: '—', others: [] };
  const picked = opt.rooms.filter((rm) => rm.qty > 0);
  const others = opt.rooms.filter((rm) => rm.qty === 0 && rm.available);
  const baseline = picked.length ? Math.min(...picked.map(roomPrice)) : null;
  return {
    picked: picked.length ? picked.map((rm) => `${rm.qty}× ${rm.type} £${rm.priceGbp}`).join(', ') : '—',
    others: others.map((rm) => {
      const d = baseline != null ? roomPrice(rm) - baseline : 0;
      return {
        label: `${rm.type} £${rm.priceGbp}`,
        cls: d < 0 ? 'cmp-cheap' : d > 0 ? 'cmp-dear' : '',
      };
    }),
  };
}

function ComparisonPanel({ rows }) {
  const minGbp = Math.min(...rows.map((r) => r.gbpNum));
  const minPer = Math.min(...rows.map((r) => r.perGbpNum));
  const ranges = rows.map((r) => tripRangeMs(r.view)).filter(Boolean);
  const startMs = ranges.length ? Math.min(...ranges.map((r) => r.startMs)) : null;
  const endMs = ranges.length ? Math.max(...ranges.map((r) => r.endMs)) : null;
  const slotCount = Math.max(
    ...rows.map((r) => Math.max(r.view.roomOptions?.length || 0, r.view.hotels?.length || 0)),
    0,
  );
  const slotLabel = (i) => {
    for (const r of rows) {
      const lbl = r.view.roomOptions?.[i]?.label;
      if (lbl) return /^(.+?)\s+(\d+)$/.test(lbl)
        ? lbl.replace(/^(.+?)\s+(\d+)$/, '$1 Hotel $2')
        : `${lbl} Hotel`;
    }
    return `Hotel ${i + 1}`;
  };
  return (
    <div className="cmp-panel">
      <div className="cmp-panel-head">
        <h3 className="cmp-tl-title">Side-by-side ({rows.length})</h3>
        <button type="button" className="cmp-csv" onClick={() => exportCsv(rows, `compare-${rows.length}.csv`)}>
          Export selected CSV
        </button>
      </div>
      <div className="cmp-scroll">
      <table className="cmp-table cmp-side">
        <thead>
          <tr>
            <th>Field</th>
            {rows.map((r) => <th key={r.id}>{r.name}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr><td>Package</td>{rows.map((r) => <td key={r.id}>{r.pkg || '—'}</td>)}</tr>
          <tr><td>Dates</td>{rows.map((r) => <td key={r.id}>{r.range || '—'}</td>)}</tr>
          <tr><td>Days</td>{rows.map((r) => <td key={r.id}>{tripDays(r.view.outbound, r.view.return_)}</td>)}</tr>
          <tr><td>People</td>{rows.map((r) => <td key={r.id}>{r.people}</td>)}</tr>
          {Array.from({ length: slotCount }, (_, i) => (
            <tr key={i}>
              <td>{slotLabel(i)}</td>
              {rows.map((r) => {
                const rm = roomsFor(r, i);
                return (
                  <td key={r.id}>
                    <div>{hotelFor(r, i)}</div>
                    <div className="cmp-sub">{rm.picked}</div>
                    {rm.others.length > 0 && (
                      <div className="cmp-sub cmp-alt">
                        Alt:{' '}
                        {rm.others.map((o, j) => (
                          <span key={j} className={o.cls}>
                            {j > 0 && ' · '}
                            {o.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr>
            <td>Flights</td>
            {rows.map((r) => <td key={r.id} className="num">£{r.view.prices.flights.gbp}</td>)}
          </tr>
          <tr>
            <td>Total SAR</td>
            {rows.map((r) => <td key={r.id} className="num">{r.sar}</td>)}
          </tr>
          <tr>
            <td>Total £</td>
            {rows.map((r) => (
              <td key={r.id} className={`num ${r.gbpNum === minGbp ? 'cmp-best' : ''}`}>
                £{r.gbp}
                {r.gbpNum !== minGbp && <span className="cmp-diff"> {fmtDelta(r.gbpNum - minGbp)}</span>}
              </td>
            ))}
          </tr>
          <tr>
            <td>£/person</td>
            {rows.map((r) => (
              <td key={r.id} className={`num ${r.perGbpNum === minPer ? 'cmp-best' : ''}`}>
                £{r.perGbp}
                {r.perGbpNum !== minPer && <span className="cmp-diff"> {fmtDelta(r.perGbpNum - minPer)}</span>}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      </div>
      {startMs != null && (() => {
        const groups = new Map();
        rows.forEach((r) => {
          const key = r.pkg || r.name;
          if (!groups.has(key)) groups.set(key, r);
        });
        return (
          <div className="cmp-tl cmp-tl--panel">
            <h3 className="cmp-tl-title">Timelines</h3>
            {Array.from(groups.values()).map((r) => (
              <div key={`sel-tl-${r.id}`} className="cmp-tl-row">
                <div className="cmp-tl-name">
                  {r.name}
                  {r.pkg && r.pkg !== r.name && <span className="cmp-tl-days"> · {r.pkg}</span>}
                  <span className="cmp-tl-days"> · {tripDays(r.view.outbound, r.view.return_)} days</span>
                </div>
                <Timeline fields={r.view} rangeStart={startMs} rangeEnd={endMs} />
              </div>
            ))}
          </div>
        );
      })()}
    </div>
  );
}

export default function CompareTable({ bookings }) {
  const [openId, setOpenId] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const rows = bookings.map(rowFor).filter(Boolean);
  if (rows.length === 0) return <p className="empty">No bookings generated yet.</p>;

  const toggleSelect = (id) => setSelectedIds((s) => {
    const next = new Set(s);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });
  const selectedRows = rows.filter((r) => selectedIds.has(r.id));

  const ranges = rows.map((r) => tripRangeMs(r.view)).filter(Boolean);
  const sharedStart = ranges.length ? Math.min(...ranges.map((r) => r.startMs)) : null;
  const sharedEnd = ranges.length ? Math.max(...ranges.map((r) => r.endMs)) : null;

  return (
    <div className="cmp">
      <div className="cmp-panel-head">
        <h3 className="cmp-tl-title">All bookings ({rows.length})</h3>
        <button type="button" className="cmp-csv" onClick={() => exportCsv(rows, `bookings-${rows.length}.csv`)}>
          Export all CSV
        </button>
      </div>
      <div className="cmp-scroll">
      <table className="cmp-table">
        <thead>
          <tr>
            <th aria-label="Select" />
            <th>Booking</th>
            <th>Package</th>
            <th>Dates</th>
            <th>People</th>
            <th>Hotels</th>
            <th>Rooms</th>
            <th className="num">Total SAR</th>
            <th className="num">Total £</th>
            <th className="num">£/person</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <Fragment key={r.id}>
              <tr
                className={`cmp-row ${openId === r.id ? 'cmp-row--on' : ''}`}
                onClick={() => setOpenId(openId === r.id ? null : r.id)}
              >
                <td onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(r.id)}
                    onChange={() => toggleSelect(r.id)}
                    aria-label={`Compare ${r.name}`}
                  />
                </td>
                <td><strong>{r.name}</strong></td>
                <td>{r.pkg}</td>
                <td>{r.range}</td>
                <td>{r.people}</td>
                <td>{r.hotels}</td>
                <td>{r.rooms}</td>
                <td className="num">{r.sar}</td>
                <td className="num">£{r.gbp}</td>
                <td className="num">£{r.perGbp}</td>
              </tr>
              {openId === r.id && (
                <tr className="cmp-pv-row">
                  <td colSpan={10}>
                    <div className="cmp-pv">
                      <Preview fields={r.view} />
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      </div>
      <p className="cmp-hint">
        Click a row to open its preview. Tick two or more to compare side-by-side.
      </p>

      {selectedRows.length >= 2 && <ComparisonPanel rows={selectedRows} />}

      {selectedRows.length < 2 && rows.length > 1 && sharedStart != null && (() => {
        const groups = new Map();
        rows.forEach((r) => {
          const key = r.pkg || r.name;
          if (!groups.has(key)) groups.set(key, r);
        });
        return (
          <div className="cmp-tl">
            <h3 className="cmp-tl-title">Timelines (by date)</h3>
            {Array.from(groups.entries()).map(([pkg, r]) => (
              <div key={`tl-${r.id}`} className="cmp-tl-row">
                <div className="cmp-tl-name">
                  {pkg}
                  <span className="cmp-tl-days"> · {tripDays(r.view.outbound, r.view.return_) } days</span>
                </div>
                <Timeline fields={r.view} rangeStart={sharedStart} rangeEnd={sharedEnd} />
              </div>
            ))}
          </div>
        );
      })()}
    </div>
  );
}
