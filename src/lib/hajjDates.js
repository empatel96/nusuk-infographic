// Gregorian date of 8 Dhul-Hijjah (Day of Tarwiyah / first Mina day) per Hijri year.
// ponytail: hardcoded 3-year window. Extend yearly or swap for a Hijri lib when it gets annoying.
const MINA_START = {
  1447: '2026-05-26',
  1448: '2027-05-14',
  1449: '2028-05-05',
};

export const HAJJ_LABELS = ['Mina', 'Arafat', 'Eid', 'Mina', 'Mina', 'Mina'];

const DAY_MS = 86400000;

function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function hajjWindow(tripStartMs, tripEndMs) {
  if (tripStartMs == null || tripEndMs == null) return null;
  for (const iso of Object.values(MINA_START)) {
    const start = parseISO(iso);
    const end = start + 5 * DAY_MS;
    if (end >= tripStartMs && start <= tripEndMs) {
      return { startMs: start, labels: HAJJ_LABELS };
    }
  }
  return null;
}
