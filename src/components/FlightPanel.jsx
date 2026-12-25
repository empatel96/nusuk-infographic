export default function FlightPanel({ options, selectedId, onPick }) {
  return (
    <section className="panel">
      <h3>Flight options</h3>
      {options.map((o) => {
        const sel = o.id === selectedId;
        return (
          <button
            type="button"
            className={`fcard${sel ? ' fcard--on' : ''}`}
            key={o.id}
            onClick={() => onPick(o.id)}
          >
            {sel && <span className="fcard-star">★</span>}
            <Leg label="Out" leg={o.outbound} />
            <Leg label="Return" leg={o.return_} />
            <div className="fcard-price">
              <span className="fcard-sar">SAR {o.priceSar}</span>
              <span className="fcard-gbp">£{o.priceGbp}</span>
            </div>
          </button>
        );
      })}
    </section>
  );
}

function Leg({ label, leg }) {
  const airlineLine = [leg.airlineName, (leg.flightNos || []).join(' · ')].filter(Boolean).join(' · ');
  const stops = leg.stopsText || 'Direct';
  return (
    <div className="fleg">
      <div className="fleg-top">
        <span className="fleg-label">{label} · {leg.date}</span>
        <span className="fleg-stops">{stops}</span>
      </div>
      <div className="fleg-airline">{airlineLine}</div>
      <div className="fleg-route">
        <span>{leg.dep.city} {leg.dep.time}</span>
        <span className="fleg-arrow">→</span>
        <span>{leg.arr.city} {leg.arr.time}</span>
      </div>
    </div>
  );
}
