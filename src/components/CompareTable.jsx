import { Fragment, useState } from 'react';
import Preview from './Preview.jsx';
import Timeline from './Timeline.jsx';
import { recomputePrices } from '../lib/recompute.js';
import { nightsBetween, tripDays } from '../lib/parse.js';
import { tripRangeMs } from '../lib/timeline.js';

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
    view: { ...f, prices },
  };
}

export default function CompareTable({ bookings }) {
  const [openId, setOpenId] = useState(null);
  const rows = bookings.map(rowFor).filter(Boolean);
  if (rows.length === 0) return <p className="empty">No bookings generated yet.</p>;

  const ranges = rows.map((r) => tripRangeMs(r.view)).filter(Boolean);
  const sharedStart = ranges.length ? Math.min(...ranges.map((r) => r.startMs)) : null;
  const sharedEnd = ranges.length ? Math.max(...ranges.map((r) => r.endMs)) : null;

  return (
    <div className="cmp">
      <table className="cmp-table">
        <thead>
          <tr>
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
                  <td colSpan={9}>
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
      <p className="cmp-hint">Click a row to open its full preview.</p>

      {rows.length > 1 && sharedStart != null && (() => {
        const groups = new Map();
        rows.forEach((r) => {
          const key = r.pkg || r.name;
          if (!groups.has(key)) groups.set(key, r);
        });
        return (
          <div className="cmp-tl">
            <h3 className="cmp-tl-title">Timelines (aligned by date)</h3>
            {Array.from(groups.entries()).map(([pkg, r]) => (
              <div key={`tl-${r.id}`} className="cmp-tl-row">
                <div className="cmp-tl-name">
                  {pkg}
                  <span className="cmp-tl-days"> · {tripDays(r.view.outbound, r.view.return_)} days</span>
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
