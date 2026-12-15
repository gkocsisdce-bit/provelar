import { cache } from 'react';
import { prisma } from '@/lib/prisma';
import { countiesCoveredBy, localCountiesOf } from '@/lib/launch-geo';

// Élő portáladat a helyi aloldalakra: hány ellenőrzött szakember fogad kérést az adott megyéből.

type Pro = { cats: string[]; covered: string[]; local: string[] };

const loadPros = cache(async (): Promise<Pro[]> => {
  const rows = await prisma.professional.findMany({
    where: { status: 'VALIDATED', country: 'HU', user: { emailVerified: { not: null } } },
    select: {
      acceptsOnline: true, inPersonRadiusKm: true, city: true,
      categories: { where: { acceptingRequests: true }, select: { category: true } },
    },
  });
  return rows.map((p) => ({
    cats: p.categories.map((c) => c.category as string),
    covered: countiesCoveredBy(p),
    local: localCountiesOf(p),
  }));
});

/** total: a megyéből kérést fogadók (online szolgáltatók is); local: közülük a megyei székhelyűek. */
export async function providerCounts(category: string, county: string): Promise<{ total: number; local: number }> {
  const pros = (await loadPros()).filter((p) => p.cats.includes(category) && p.covered.includes(county));
  return { total: pros.length, local: pros.filter((p) => p.local.includes(county)).length };
}

/** Az élő mondat csak 3 szakembertől jelenik meg, hogy ne hasson üresnek az oldal. */
export const LIVE_MIN = 3;
