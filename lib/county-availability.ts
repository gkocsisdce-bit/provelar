// Beküldés előtti ellenőrzés (Gábor, 2026-12-16): ha az ügyfél megyéjében egy kért szakterületen nincs személyes munkát vállaló
// szakember, az ügyfél választ: a régióból kér ajánlatot, vagy országosra (online) vált. Tiszta függvény, tesztelhető.
import { REGION_COUNTIES, regionOf, type Region } from '@/lib/regions';

export type AvailabilityProf = { county: string | null; cats: string[] };

export type Availability = {
  region: Region | null;
  /** A kért szakterületek közül, amelyekre a megyében nincs személyes szakember. */
  missingInCounty: string[];
  /** Ezek közül, amelyekre a régióban sincs. */
  missingInRegion: string[];
};

export function countyAvailability(county: string, cats: string[], profs: AvailabilityProf[]): Availability {
  const region = regionOf(county);
  const regionCounties = region ? REGION_COUNTIES[region] : [county];
  const has = (cat: string, where: (c: string | null) => boolean) => profs.some((p) => where(p.county) && p.cats.includes(cat));
  const missingInCounty = cats.filter((cat) => !has(cat, (c) => c === county));
  const missingInRegion = missingInCounty.filter((cat) => !has(cat, (c) => !!c && regionCounties.includes(c)));
  return { region, missingInCounty, missingInRegion };
}
