import { tripDays } from '../lib/parse.js';
import Timeline from './Timeline.jsx';

export default function Preview({ fields: f }) {
  const days = tripDays(f.outbound, f.return_);
  return (
    <div className="pv">
      <header className="pv-header">
        <div className="pv-title">Your Hajj Package</div>
        <div className="pv-sub">{f.packageName}</div>
        <div className="pv-meta">
          {days ? `${days} days · ` : ''}
          {f.pilgrimCount} {f.pilgrimCount === 1 ? 'traveller' : 'travellers'} · {f.tripRange}
        </div>
      </header>

      <Timeline fields={f} />

      <Section title="Flights">
        <FlightLine label="Outbound" leg={f.outbound} />
        <FlightLine label="Return" leg={f.return_} />
      </Section>

      <Section title="Accommodation">
        {f.hotels.map((h, i) => (
          <Row key={i} keyText={h.label}>
            <strong>{h.hotel}</strong>
            <span className="sub">{h.roomLine}</span>
          </Row>
        ))}
      </Section>

      {f.roomOptions && (
        <Section title="Room Options">
          {f.roomOptions.map((h, i) => {
            const sel = h.rooms.find((r) => r.selected && r.available);
            const selGbp = sel ? parseFloat(sel.priceGbp.replace(/,/g, '')) : null;
            return (
              <div className="pv-ro" key={i}>
                <div className="pv-ro-head">
                  <span className="key">{h.label}</span>
                  <strong>{h.hotel}</strong>
                </div>
                <ul className="pv-ro-rooms">
                  {h.rooms.map((r, j) => {
                    const cls = r.selected ? 'on' : r.available ? '' : 'off';
                    const gbp = r.available ? parseFloat(r.priceGbp.replace(/,/g, '')) : null;
                    const diff = selGbp != null && gbp != null && !r.selected ? Math.round(gbp - selGbp) : null;
                    return (
                      <li key={j} className={cls}>
                        <span className="type">
                          {r.type}
                          {r.selected && <span className="pill">Selected</span>}
                          {diff != null && diff !== 0 && (
                            <span className={`diff ${diff > 0 ? 'up' : 'down'}`}>
                              {diff > 0 ? '+' : '−'}£{Math.abs(diff)}
                            </span>
                          )}
                        </span>
                        {r.available ? (
                          <span className="price" title={`${r.priceSar} SAR per bed`}>
                            £{r.priceGbp}<small> /bed</small>
                          </span>
                        ) : (
                          <span className="na">Not available</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </Section>
      )}

      <Section title="Camp & Transport">
        <Row keyText="Camp">
          <strong>{f.camp.name}</strong>
          <span className="sub">Includes {f.camp.items} amenities</span>
        </Row>
        <Row keyText="Transport">
          {f.transport.arrival}
          <span className="sub">{f.transport.departure}</span>
        </Row>
      </Section>

      <section className="pv-section pv-pr-section">
        <h3 className="pv-section-title">Price</h3>
        <div className="pv-pr-headline">
          <div className="pv-pr-total">£{f.prices.total.gbp}</div>
          <div className="pv-pr-total-sar" title={`1 SAR ≈ £${f.fxRate.toFixed(2)}`}>
            {f.prices.total.sar} SAR
          </div>
        </div>
        <div className="pv-pr-per">
          Per person: £{f.prices.perPerson.gbp}
          <span className="sub"> ({f.pilgrimCount} {f.pilgrimCount === 1 ? 'traveller' : 'travellers'})</span>
        </div>
        <details className="pv-pr-details">
          <summary>What's included</summary>
          <ul className="pv-pr-list">
            <li><span>Package</span><span>£{f.prices.base.gbp}</span></li>
            <li><span>Flights</span><span>£{f.prices.flights.gbp}</span></li>
            <li><span>Transport</span><span>£{f.prices.transport.gbp}</span></li>
            <li><span>Taxes</span><span>£{f.prices.vat.gbp}</span></li>
          </ul>
        </details>
      </section>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="pv-section">
      <h3 className="pv-section-title">{title}</h3>
      {children}
    </section>
  );
}

function Row({ keyText, children }) {
  return (
    <div className="pv-row">
      <span className="key">{keyText}</span>
      <span className="val">{children}</span>
    </div>
  );
}

function FlightLine({ label, leg }) {
  if (!leg) return null;
  const stops = leg.stopsText || (leg.layover ? '1 Stop' : 'Direct');
  const layover = leg.layover ? ` · ${leg.layover} layover` : '';
  return (
    <div className="pv-fl">
      <div className="pv-fl-row">
        <span className="pv-fl-label">{label}</span>
        <span className="pv-fl-date">{leg.date}</span>
      </div>
      <div className="pv-fl-row main">
        <span className="pv-fl-route">{leg.route}</span>
        <span className="pv-fl-airline">{leg.airline}</span>
      </div>
      <div className="pv-fl-row sub">
        <span>{leg.dep.time} {leg.dep.code} → {leg.arr.time} {leg.arr.code}</span>
        <span>{stops}{layover}</span>
      </div>
    </div>
  );
}

