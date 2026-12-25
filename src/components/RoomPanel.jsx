import { fmt } from '../lib/parse.js';

export default function RoomPanel({ options, onChange }) {
  return (
    <section className="panel">
      <h3>Room configuration</h3>
      {options.map((h, hi) => {
        const used = h.rooms.reduce((s, r) => s + r.qty, 0);
        const hotelTotal = h.rooms.reduce((s, r) => s + r.dataPrice * r.qty, 0);
        return (
          <div className="rp-hotel" key={hi}>
            <div className="rp-head">
              <span className="rp-label">{h.label}</span>
              <span className="rp-name">{h.hotel}</span>
              <span className="rp-meta">{used}/{h.maxApplicants} beds · SAR {fmt(hotelTotal)}</span>
            </div>
            <div className="rp-chips">
              {h.rooms.map((r, ri) => {
                const canSub = r.qty > 0;
                const canAdd = r.available && r.qty < r.maxLimit && used < h.maxApplicants;
                const cls = `chip${r.available ? '' : ' chip--off'}${r.qty > 0 ? ' chip--on' : ''}`;
                return (
                  <div className={cls} key={ri}>
                    <div className="chip-head">
                      <span>{r.type}</span>
                      {r.qty > 0 && <span className="chip-star">★</span>}
                    </div>
                    {r.available
                      ? (
                        <>
                          <div className="chip-price">SAR {r.priceSar}</div>
                          <div className="chip-gbp">£{r.priceGbp} <span className="chip-per">/ bed</span></div>
                          <div className="chip-ctrl">
                            <button type="button" disabled={!canSub} onClick={() => onChange(hi, ri, -1)}>−</button>
                            <span className="chip-qty">{r.qty}</span>
                            <button type="button" disabled={!canAdd} onClick={() => onChange(hi, ri, +1)}>+</button>
                          </div>
                        </>
                      )
                      : <div className="chip-price">Not available</div>}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
