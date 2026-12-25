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

export function buildExportPayload({ bookings, activeId, fx, fxDate }) {
  return JSON.stringify({ version: 2, bookings, activeId, fx, fxDate }, null, 2);
}

export function exportAllFilename(count) {
  const today = new Date().toISOString().slice(0, 10);
  return `hajj-all-${count}bookings-${today}.json`;
}

// Merges imported bookings into the existing list with fresh ids and unique names.
// If the active booking is empty, it gets replaced instead of kept alongside.
export function mergeImportedBookings(existing, incoming, active) {
  const activeIsEmpty = !active.html.trim() && !active.fields;
  const base = activeIsEmpty ? existing.filter((b) => b.id !== active.id) : existing;
  const taken = new Set(base.map((b) => b.name));
  const uniqueName = (name) => {
    if (!taken.has(name)) { taken.add(name); return name; }
    for (let i = 2; ; i++) {
      const n = `${name} (${i})`;
      if (!taken.has(n)) { taken.add(n); return n; }
    }
  };
  const fresh = incoming.map((b) => ({
    ...b,
    id: newId(),
    name: uniqueName(b.name || b.fields?.packageName || 'Imported'),
  }));
  return { bookings: [...base, ...fresh], fresh };
}
