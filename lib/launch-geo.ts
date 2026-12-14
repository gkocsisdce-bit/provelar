// A szolgáltató megyei lefedettsége (indulási kapu, megyei létszám). Adatbázis nélkül, tesztelhető.
import { HUNGARIAN_COUNTIES } from '@/lib/constants';
import { countyOf, normalizeCity } from '@/lib/geo';

const ALL_COUNTIES: string[] = [...HUNGARIAN_COUNTIES];

export type ProfGeo = { acceptsOnline?: boolean | null; inPersonRadiusKm?: number | null; city?: string | null };

function seatCounty(prof: ProfGeo): string | null {
  const c = countyOf(prof.city);
  return c ? ALL_COUNTIES.find((k) => normalizeCity(k) === normalizeCity(c)) ?? null : null;
}

/** Azok a megyék, ahonnan a szolgáltató kérést kaphat: online munkánál mind, egyébként a székhelye megyéje. */
export function countiesCoveredBy(prof: ProfGeo): string[] {
  if (prof.acceptsOnline !== false) return [...ALL_COUNTIES];
  const c = seatCounty(prof);
  return c ? [c] : [];
}

/**
 * A megye, ahol a szolgáltató „helyben” számít a megyei létszámba: a székhelye megyéje. Máshol legfeljebb
 * online, országos szolgáltatóként számít (könyvelőnél ez a megyei minimum egy részét töltheti be).
 */
export function localCountiesOf(prof: ProfGeo): string[] {
  const c = seatCounty(prof);
  return c ? [c] : [];
}

