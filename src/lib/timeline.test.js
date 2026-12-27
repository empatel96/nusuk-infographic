// Run with: node src/lib/timeline.test.js
import assert from 'node:assert/strict';
import { buildTimeline } from './timeline.js';

// 18-day trip spanning 1448 AH Hajj. Hotels in order: Madinah, Aziziyah, Makkah.
const fields = {
  outbound: { date: '09-May-2027' },
  return_:  { date: '26-May-2027' },
  hotels: [
    { city: 'madinah',  cityName: 'Madinah',  checkIn: '09-May-2027', checkOut: '14-May-2027' },
    { city: 'aziziyah', cityName: 'Aziziyah', checkIn: '14-May-2027', checkOut: '22-May-2027' },
    { city: 'makkah',   cityName: 'Makkah',   checkIn: '22-May-2027', checkOut: '26-May-2027' },
  ],
};

const tl = buildTimeline(fields);
assert.ok(tl, 'timeline exists when a Hajj window falls inside the trip');
assert.equal(tl.days.length, 18, '18 days inclusive');
assert.equal(tl.days[0].iso, '2027-05-09');
assert.equal(tl.days[0].city, 'madinah');
assert.equal(tl.days[0].plane, 'arrive');
assert.equal(tl.days.at(-1).city, 'makkah');
assert.equal(tl.days.at(-1).plane, 'depart');

// 1448 AH: 8 Dhul-Hijjah = 2027-05-14 → Mina. 9 = Arafat. 10 = Eid.
assert.equal(tl.days.find((d) => d.iso === '2027-05-14').ritual, 'Mina');
assert.equal(tl.days.find((d) => d.iso === '2027-05-15').ritual, 'Arafat');
assert.equal(tl.days.find((d) => d.iso === '2027-05-16').ritual, 'Eid');

// Days outside the 6-day Hajj window get no ritual.
assert.equal(tl.days[0].ritual, null);

// Bands: Madinah, Aziziyah, Makkah in order. Last Makkah day (= checkOut) still shows Makkah
// because no later hotel claims it — see cityForDay fallback.
assert.equal(tl.bands.length, 3);
assert.deepEqual(tl.bands.map((b) => b.city), ['madinah', 'aziziyah', 'makkah']);
assert.deepEqual(tl.bands.map((b) => b.span), [5, 8, 5]);

// Missing year → null (no hardcoded Hajj date for 2035).
assert.equal(
  buildTimeline({
    outbound: { date: '01-Jun-2035' },
    return_:  { date: '15-Jun-2035' },
    hotels: [],
  }),
  null,
);

// Reverse order (Makkah first, then Madinah) still works.
const reversed = buildTimeline({
  outbound: { date: '09-May-2027' },
  return_:  { date: '26-May-2027' },
  hotels: [
    { city: 'makkah',  cityName: 'Makkah',  checkIn: '09-May-2027', checkOut: '14-May-2027' },
    { city: 'aziziyah', cityName: 'Aziziyah', checkIn: '14-May-2027', checkOut: '22-May-2027' },
    { city: 'madinah',  cityName: 'Madinah',  checkIn: '22-May-2027', checkOut: '26-May-2027' },
  ],
});
assert.equal(reversed.bands[0].city, 'makkah');
assert.equal(reversed.bands[2].city, 'madinah');

console.log('timeline.test.js OK');
