export const STORAGE_KEY = 'nusuk-infographic:v1';

export const newId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

export const emptyBooking = (name) => ({
  id: newId(), name, html: '', roomingHtml: '', flightHtml: '', fields: null,
});

export function migrate(saved) {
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

export const loadSaved = () => {
  try { return migrate(JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}); }
  catch { return migrate({}); }
};
