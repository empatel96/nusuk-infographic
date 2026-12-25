import { fmt, sumRoomingTotals } from './parse.js';

export function recomputePrices(fields) {
  const fx = fields.fxRate;
  const b = fields._baseline;
  const money = (sar) => ({ sar: fmt(sar), gbp: fmt(sar * fx) });

  const roomingCurrent = fields.roomOptions ? sumRoomingTotals(fields.roomOptions) : null;
  const roomingDExVat = roomingCurrent ? roomingCurrent.exVat - b.baselineRoomingExVat : 0;
  const roomingDVat = roomingCurrent ? roomingCurrent.vat - b.baselineRoomingVat : 0;

  const picked = fields.selectedFlightId
    ? fields.flightOptions?.find((o) => o.id === fields.selectedFlightId)
    : null;
  const flightsExVat = picked ? picked.priceExVat : b.flights;
  const flightsDVat = picked ? (picked.priceVat - b.baselineFlightVat) : 0;

  const newBase = b.basePackage + roomingDExVat;
  const newVat = b.vat + roomingDVat + flightsDVat;
  const newTotal = newBase + flightsExVat + b.transport + newVat;

  return {
    base: money(newBase),
    flights: money(flightsExVat),
    transport: money(b.transport),
    vat: money(newVat),
    total: money(newTotal),
    perPerson: money(newTotal / fields.pilgrimCount),
  };
}
