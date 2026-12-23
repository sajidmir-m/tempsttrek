import type { SupabaseClient } from '@supabase/supabase-js';

const FIRST_TRIP_NUMBER = 1111;
const MAX_ATTEMPTS = 8;
const UNIQUE_VIOLATION = '23505';

/** Highest TT number in use. Checked one digit length at a time because the column is text (TT9999 sorts after TT10000). */
async function highestTripNumber(db: SupabaseClient): Promise<number> {
  let highest = FIRST_TRIP_NUMBER - 1;
  for (let digits = String(FIRST_TRIP_NUMBER).length; ; digits++) {
    const { data, error } = await db
      .from('crm_itineraries')
      .select('itinerary_number')
      .filter('itinerary_number', 'match', `^TT[1-9][0-9]{${digits - 1}}$`)
      .order('itinerary_number', { ascending: false })
      .limit(1);
    if (error) throw error;
    const top = data?.[0]?.itinerary_number as string | undefined;
    if (!top) return highest;
    highest = Math.max(highest, Number(top.slice(2)));
  }
}

/**
 * Give an itinerary the next TT number if it has none. Does nothing once a number exists,
 * so it is safe on every save and alongside the database default in 20261222_itinerary_trip_id.sql.
 */
export async function ensureTripId(
  db: SupabaseClient,
  itineraryId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { data: row, error: readError } = await db
      .from('crm_itineraries')
      .select('itinerary_number')
      .eq('id', itineraryId)
      .maybeSingle();
    if (readError) throw readError;
    if (row?.itinerary_number) return { ok: true };

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const next = `TT${(await highestTripNumber(db)) + 1}`;
      const { error } = await db
        .from('crm_itineraries')
        .update({ itinerary_number: next })
        .eq('id', itineraryId)
        .is('itinerary_number', null);
      if (!error) return { ok: true };
      // Another save took this number first: look up the next one and try again.
      if (error.code !== UNIQUE_VIOLATION) throw error;
    }
    return { ok: false, error: 'Too many itineraries are being saved at once.' };
  } catch (e) {
    const message = (e as { message?: unknown } | null)?.message;
    return { ok: false, error: typeof message === 'string' ? message : String(e) };
  }
}
