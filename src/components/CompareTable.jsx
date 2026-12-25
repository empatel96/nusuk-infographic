import { Fragment, useState } from 'react';
import Preview from './Preview.jsx';
import { recomputePrices } from '../lib/recompute.js';

const parseD = (s) => {
  if (!s) return null;
  const [dd, mmm, yyyy] = s.split('-');
  const d = new Date(`${mmm} ${dd} ${yyyy}`);
  return isNaN(d) ? null : { d, dd: parseInt(dd, 10), mmm, yyyy };
};
const nights = (ci, co) => {
  const a = parseD(ci), b = parseD(co);
  return a && b ? Math.round((b.d - a.d) / 86400000) : 0;
};

function rowFor(b) {
  const f = b.fields;
  if (!f) return null;
  const prices = recomputePrices(f);
  const hotels = f.hotels?.map((h) => `${h.hotel || h.label || '?'} · ${nights(h.checkIn, h.checkOut)}n`).join(', ') || '';
  return {
    id: b.id,
    name: b.name,
    pkg: f.packageName || '',
    range: f.tripRange || '',
    people: f.pilgrimCount,
    hotels,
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
                <td className="num">{r.sar}</td>
                <td className="num">£{r.gbp}</td>
                <td className="num">£{r.perGbp}</td>
              </tr>
              {openId === r.id && (
                <tr className="cmp-pv-row">
                  <td colSpan={8}>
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
    </div>
  );
}
