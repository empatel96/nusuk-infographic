import { buildTimeline } from '../lib/timeline.js';

export default function Timeline({ fields, rangeStart, rangeEnd }) {
  const tl = buildTimeline(fields, rangeStart, rangeEnd);
  if (!tl) return null;

  const cols = `repeat(${tl.days.length}, minmax(26px, 1fr))`;

  return (
    <section className="pv-section pv-tl">
      <h3 className="pv-section-title">Trip Timeline</h3>
      <div className="pv-tl-scroll">
        <div className="pv-tl-grid" style={{ gridTemplateColumns: cols }}>
          {tl.bands.map((b, i) => (
            <div
              key={`b${i}`}
              className={`pv-tl-band c-${b.city || 'none'}`}
              style={{ gridColumn: `${b.startCol} / span ${b.span}`, gridRow: 1 }}
            >
              {b.cityName || '—'}
            </div>
          ))}
          {tl.days.map((d, i) => (
            <div
              key={d.iso}
              className={`pv-tl-day c-${d.city || 'none'}${d.outOfTrip ? ' out' : ''}`}
              style={{ gridColumn: `${i + 1}`, gridRow: 2 }}
            >
              <div className="w">{d.weekday}</div>
              <div className="d">{d.dayNum}</div>
              <div className="m">{d.month}</div>
              {d.ritual && <div className="r">{d.ritual}</div>}
              {d.plane && <div className="p">{d.plane === 'arrive' ? '🛬' : '🛫'}</div>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
