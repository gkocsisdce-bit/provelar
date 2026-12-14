// Beküldés előtti előnézet: a kérés hány (sávosan) szolgáltatóhoz jutna el.
// Ugyanazt az alkalmassági szabályt használja, mint a valódi kiküldés (lib/eligibility), és ugyanúgy
// bontja a kérést szakterület-csoportokra, mint a beküldés (app/api/service-requests).
import { prisma } from '@/lib/prisma';
import { isEligible, requestSegment, type EligibilityRequest } from '@/lib/eligibility';
import { isSubscriptionActive } from '@/lib/subscription';

export type Band = 'none' | 'few' | 'ok';
export const FEW_LIMIT = 3; // 0 = nincs, 1–2 = kevés, 3+ = rendben

export function bandOf(n: number): Band {
  return n === 0 ? 'none' : n < FEW_LIMIT ? 'few' : 'ok';
}

/** A kért szakterületek csoportjai, ahogy a beküldés is szétbontja (könyvelés+adó közös kérés). */
export function requestGroups(cats: string[]): string[][] {
  const groups: string[][] = [];
  const acc = cats.includes('ACCOUNTANT');
  const tax = cats.includes('TAX_ADVISOR');
  if (acc && tax) groups.push(['ACCOUNTANT', 'TAX_ADVISOR']);
  else if (acc) groups.push(['ACCOUNTANT']);
  else if (tax) groups.push(['TAX_ADVISOR']);
  if (cats.includes('AUDITOR')) groups.push(['AUDITOR']);
  if (cats.includes('LAWYER')) groups.push(['LAWYER']);
  return groups;
}

/** Az űrlap mezőiből a területi feltételek, a beküldéssel azonos módon. */
export function geoFromBody(body: any) {
  const online = body?.remoteAccepted === 'online';
  return {
    remoteAccepted: body?.remoteAccepted || null,
    geoScope: online ? 'NATIONAL' : body?.geoScope || 'NATIONAL',
    geoCounties: online ? [] : Array.isArray(body?.geoCounties) ? body.geoCounties : [],
    geoCities: online
      ? []
      : typeof body?.geoCities === 'string'
        ? body.geoCities.split(',').map((c: string) => c.trim()).filter(Boolean)
        : Array.isArray(body?.geoCities) ? body.geoCities : [],
    maxDistanceKm: !online && body?.geoScope === 'DISTANCE' && body?.maxDistanceKm ? parseInt(body.maxDistanceKm) || null : null,
    officeLocation: body?.officeLocation || null,
    clientSegment: requestSegment(body),
  };
}

async function eligibleProfessionals(excludeUserId?: string | null) {
  const pros = await prisma.professional.findMany({
    where: {
      status: 'VALIDATED',
      country: 'HU',
      user: { emailVerified: { not: null } },
      ...(excludeUserId ? { userId: { not: excludeUserId } } : {}),
    },
    include: { categories: true, subscription: true },
  });
  // Aki nem tud ajánlatot adni (nincs érvényes előfizetés/próbaidő), az nem számít.
  return pros.filter((p) => isSubscriptionActive(p.subscription));
}

export async function previewMatches(body: any, excludeUserId?: string | null) {
  const cats: string[] = Array.isArray(body?.categories) ? body.categories : [];
  const groups = requestGroups(cats);
  if (!groups.length) return { groups: [] as { categories: string[]; band: Band }[] };
  const geo = geoFromBody(body);
  const pros = await eligibleProfessionals(excludeUserId);
  return {
    groups: groups.map((g) => {
      const req: EligibilityRequest = { ...geo, categories: g, targetCountry: 'HU', originMarket: 'HU', language: 'hu', legalSubAreas: g.includes('LAWYER') && Array.isArray(body?.legalSubAreas) ? body.legalSubAreas : [] };
      const n = pros.filter((p) => isEligible(req, p)).length;
      return { categories: g, band: bandOf(n), count: n };
    }),
  };
}
