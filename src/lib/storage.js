export const STORAGE_KEY = 'nusuk-infographic:v2';
export const SCHEMA_VERSION = 3;

export const newId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

export const emptyBooking = (name) => ({
  id: newId(), name, html: '', roomingHtml: '', flightHtml: '', fields: null,
});

const CITY_BY_LABEL = {
  madinah: { key: 'madinah', name: 'Madinah' },
  makkah: { key: 'makkah', name: 'Makkah' },
  aziziyah: { key: 'aziziyah', name: 'Aziziyah' },
};

function addHotelCity(hotel) {
  if (hotel.city) return hotel;
  const first = String(hotel.label || '').trim().split(/[\s·]+/)[0]?.toLowerCase() || '';
  const info = CITY_BY_LABEL[first];
  if (!info) return hotel;
  return { ...hotel, city: info.key, cityName: info.name };
}

function upgradeToV3(bookings) {
  return bookings.map((b) => {
    if (!b.fields?.hotels) return b;
    return { ...b, fields: { ...b.fields, hotels: b.fields.hotels.map(addHotelCity) } };
  });
}

export function migrate(saved) {
  if (saved?.bookings?.length) {
    const version = saved.version || 2;
    const bookings = version < 3 ? upgradeToV3(saved.bookings) : saved.bookings;
    return { ...saved, bookings, version: SCHEMA_VERSION };
  }
  // Old shape: single booking at top level.
  if (saved?.html || saved?.fields) {
    return {
      version: SCHEMA_VERSION,
      bookings: upgradeToV3([{
        id: newId(),
        name: saved.fields?.packageName || 'Booking 1',
        html: saved.html || '',
        roomingHtml: saved.roomingHtml || '',
        flightHtml: saved.flightHtml || '',
        fields: saved.fields || null,
      }]),
      activeId: null,
      fx: saved.fx ?? 0.21,
      fxDate: saved.fxDate || '',
    };
  }
  return {
    version: SCHEMA_VERSION,
    bookings: [emptyBooking('Booking 1')],
    activeId: null, fx: 0.21, fxDate: '',
  };
}

export const loadSaved = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('nusuk-infographic:v1');
    return migrate(JSON.parse(raw) || {});
  }
  catch { return migrate({}); }
};

// Drops the original pasted HTML when the booking is already parsed into fields.
// That HTML is only needed to re-run parsing; once fields exist, it's dead weight
// and shrinks exports ~70x — big enough to fit in a chat message instead of a file.
export function buildExportPayload({ bookings, activeId, fx, fxDate }) {
  const slim = bookings.map((b) =>
    b.fields ? { ...b, html: '', roomingHtml: '', flightHtml: '' } : b
  );
  return JSON.stringify({ version: SCHEMA_VERSION, bookings: slim, activeId, fx, fxDate }, null, 2);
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
