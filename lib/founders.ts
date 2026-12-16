import { prisma } from '@/lib/prisma';
import { ALL_COUNTIES } from '@/lib/launch';
import { countyOf, normalizeCity } from '@/lib/geo';
import { TARGET_CATS, TARGETS_KEY, groupOf, parseTargets } from '@/lib/launch-targets';
import { regionOf, type Region } from '@/lib/regions';
import { getMarketConfig } from '@/lib/markets';

// Díjmentes időszak az első értesített kéréstől (Gábor, 2026-12-14): alapítónak 3 hónap, másoknak 1 hónap (lib/markets).
export const FOUNDER_TRIAL_MONTHS = 3;
/** Amíg az ingyenes időszak nem indult el, az előfizetés lejárata ez a távoli dátum (aktívnak számít, kaphat megkeresést). */
export const TRIAL_NOT_STARTED_END = new Date('2099-12-31T23:00:00Z');

/** A szolgáltató székhelyének megyéje (az ALL_COUNTIES írásmódjával), vagy null. */
export function hqCountyOf(city: string | null | undefined): string | null {
  const c = countyOf(city ?? '');
  if (!c) return null;
  return ALL_COUNTIES.find((k) => normalizeCity(k) === normalizeCity(c)) ?? null;
}

/**
 * Alapító-e: a székhelye régiójában bármelyik szakterületén kevesebb korábban regisztrált (jóváhagyott) szolgáltató van,
 * mint a regionális cél. A sorrendet a regisztráció időpontja dönti el, nem a jóváhagyásé.
 */
export async function decideFounder(prof: { id: string; city: string | null; createdAt: Date; categories: { category: string; acceptingRequests?: boolean }[] }) {
  const t = await decideTier(prof);
  return { isFounder: t.tier === 'FOUNDER', county: t.county, region: t.region };
}

/**
 * Sorrend a székhely régiójában, szakterületenként (a regisztráció időpontja szerint): a regionális célon belül alapító;
 * utána ugyanannyi hely korai csatlakozó (Gábor, 2026-12-14; régiók: 2026-12-16). Csak a jóváhagyáskor kérést váró szakterületek számítanak;
 * ha bármelyik szakterületén alapító, akkor alapító, különben ha bármelyiken korai, akkor korai.
 */
export async function decideTier(prof: { id: string; city: string | null; createdAt: Date; categories: { category: string; acceptingRequests?: boolean }[] }) {
  const county = hqCountyOf(prof.city);
  const region = regionOf(county);
  if (!county || !region) return { tier: null as 'FOUNDER' | 'EARLY' | null, county: null as string | null, region: null as Region | null };
  const row = await prisma.appSetting.findUnique({ where: { key: TARGETS_KEY } });
  const goal = parseTargets(row?.value)[groupOf(county)].goal;
  // Csak azok a szakterületek számítanak, amelyekre a jóváhagyáskor kérést vár (Gábor, 2026-12-14).
  const cats = prof.categories.filter((c) => c.acceptingRequests !== false).map((c) => c.category).filter((c) => (TARGET_CATS as readonly string[]).includes(c));
  if (!cats.length) return { tier: null, county, region };
  const earlier = await prisma.professional.findMany({
    where: { id: { not: prof.id }, status: 'VALIDATED', createdAt: { lt: prof.createdAt }, categories: { some: { category: { in: cats }, acceptingRequests: true } } },
    select: { city: true, categories: { where: { acceptingRequests: true }, select: { category: true } } },
  });
  const sameRegion = earlier.filter((p) => regionOf(hqCountyOf(p.city)) === region);
  const before = (cat: string) => sameRegion.filter((p) => p.categories.some((c) => c.category === cat)).length;
  const g = (cat: string) => goal[TARGET_CATS.indexOf(cat as any)];
  if (cats.some((cat) => before(cat) < g(cat))) return { tier: 'FOUNDER' as const, county, region };
  if (cats.some((cat) => before(cat) < 2 * g(cat))) return { tier: 'EARLY' as const, county, region };
  return { tier: null, county, region };
}

export function trialMonthsFor(isFounder: boolean, country: string): number {
  return isFounder ? FOUNDER_TRIAL_MONTHS : getMarketConfig(country).trialMonths;
}
