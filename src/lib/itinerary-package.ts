import type { ItineraryPackageSummary } from '@/components/crm/types';

/** Starting lists for every new itinerary; staff can edit each line per booking. */
export const DEFAULT_ITINERARY_INCLUSIONS = [
  'Hotel stay',
  'PRIVATE SEDAN CAB FOR ENTIRE TRIP AS PER ITINERARY',
  '01 DOUBLE ROOM',
  'DAILY BREAKFAST AND DINNER AT HOTELS',
  'HOTELS ARE WITH CENTRAL HEATING AND HOT AC',
  'WELCOME DRINK ON ARRIVAL',
  '01 HOUR SHIKARA RIDE COMPLEMENTARY AT DAL LAKE SRINAGAR',
  'FREE WIFI AT HOTELS',
  'DRIVER ALLOWANCE, TOLLS, TAXES, FUEL & PARKING',
];

export const DEFAULT_ITINERARY_EXCLUSIONS = [
  'LUNCH',
  'GONDOLA TICKETS',
  'AIRFARE/ TRAINFARE',
  'ENTRY TICKETS',
  'UNION CABS FOR EVERY HILL STATION',
  'SNOW CHAINED VEHICLE',
  'SNOW ACTIVITIES/ PONY RIDE/ ATV RIDE',
];

/** Package rate divided by pax, or null when either is missing. */
export function autoPerPersonRate(quote: number | null | undefined, pax: number | null | undefined): number | null {
  const q = Number(quote);
  const p = Number(pax);
  return q > 0 && p > 0 ? Math.round(q / p) : null;
}

/** The rate typed by staff if there is one, otherwise the automatic rate. */
export function perPersonRate(
  quote: number | null | undefined,
  summary: ItineraryPackageSummary | undefined
): number | null {
  const manual = Number(summary?.per_person_price);
  return manual > 0 ? manual : autoPerPersonRate(quote, summary?.pax);
}

/** TT1111-style Trip ID; falls back to a short id for rows that have not been numbered yet. */
export function tripIdLabel(itineraryNumber: unknown, id: unknown): string {
  const n = typeof itineraryNumber === 'string' ? itineraryNumber.trim() : '';
  return n || String(id || '').slice(0, 8);
}
