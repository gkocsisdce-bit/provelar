// Ki kaphat meg egy kérést? Egyetlen helyen, hogy az értesítés, a szolgáltató igénylistája és az
// ajánlattétel szerveroldali ellenőrzése mindig ugyanazt a szabályt kövesse.
//
// Szabályok:
//  1. Célország: a szolgáltató profiljának országa = a kérés célországa (kérésenként pontosan egy ország).
//  2. Szakterület: a kért szakterületek egyike a szolgáltatóé ÉS arra kérést vár („Ezekre várok ajánlatkérést”);
//     közös könyvelés+adó kérésnél mindkettő kell.
//  3. Nyelv: a kérés nyelvét a szolgáltató bejelölte a fogadott nyelvek között.
//  4. Határon átnyúló kérés (a kérő piaca ≠ célország): csak annak, aki fogad külföldi kérést.
//  5. Elérés (lib/geo): online kérés → aki vállal online munkát; személyes kérés → légvonalbeli távolság a székhelytől,
//     az ügyfél és a szolgáltató korlátja is számít; ismeretlen településnél nem küldünk.
//  6. A saját kérését senki nem kapja meg (ezt a hívó a felhasználó azonosítójával szűri).
//  7. Ügyfélkör: ha a kérés ügyfélköre ismert, csak az kapja meg, aki ezt az ügyfélkört bejelölte (Gábor, 2026-12-14:
//     a prémium szakemberekhez ne jussanak el kis ügyek, ha nem vállalják). Ismeretlen ügyfélkörnél nincs szűrés.
//  8. Ügyvédi ügytípus: ha az ügyvéd megjelölte, milyen ügytípusokat vállal, csak az ezekbe eső ügyvédi kéréseket kapja
//     (Gábor, 2026-12-14). Ha nem jelölt semmit, vagy a kérés régi, ismeretlen ügytípusú, nincs szűrés.

import { geoMatches, type ProfessionalGeo, type RequestGeo } from '@/lib/geo';
import { isLawyerSubKey, normalizeLawyerSub } from '@/lib/lawyer-tree';

export type EligibilityRequest = RequestGeo & {
  categories: string[];
  targetCountry?: string | null;
  originMarket?: string | null;
  language?: string | null;
  clientSegment?: string | null;
  legalSubAreas?: string[] | null;
};

export type EligibilityProfessional = ProfessionalGeo & {
  country?: string | null;
  languages?: string[] | null;
  acceptsForeignRequests?: boolean | null;
  categories?: { category: string; acceptingRequests?: boolean | null }[] | string[] | null;
  clientSegments?: string[] | null;
  lawyerSubAreas?: string[] | null;
};

const DEFAULT_COUNTRY = 'HU';

/** A szakterületek, amelyekre a szolgáltató most kérést vár (a kikapcsolt jogosultság nem számít). */
export function professionalCategories(prof: EligibilityProfessional): string[] {
  return (prof.categories ?? [])
    .filter((c: any) => typeof c === 'string' || c.acceptingRequests !== false)
    .map((c: any) => (typeof c === 'string' ? c : c.category));
}

/** Melyik kért szakterületeket fedi le a szolgáltató (az értesítő levélhez is). */
export function matchingCategories(req: EligibilityRequest, prof: EligibilityProfessional): string[] {
  const profCats = professionalCategories(prof);
  const reqCats = req.categories ?? [];
  const joint = reqCats.includes('ACCOUNTANT') && reqCats.includes('TAX_ADVISOR');
  if (joint) {
    return profCats.includes('ACCOUNTANT') && profCats.includes('TAX_ADVISOR') ? reqCats.filter((c) => profCats.includes(c)) : [];
  }
  return reqCats.filter((c) => profCats.includes(c));
}

export type IneligibleReason = 'country' | 'category' | 'language' | 'foreign' | 'area' | 'segment' | 'legalArea';

/** Null, ha a szolgáltató megkaphatja a kérést; különben az első nem teljesülő feltétel. */
export function ineligibilityReason(req: EligibilityRequest, prof: EligibilityProfessional): IneligibleReason | null {
  const target = req.targetCountry || DEFAULT_COUNTRY;
  if ((prof.country || DEFAULT_COUNTRY) !== target) return 'country';
  if (matchingCategories(req, prof).length === 0) return 'category';
  const lang = (req.language || '').toLowerCase();
  const profLangs = (prof.languages ?? []).map((l) => l.toLowerCase());
  if (lang && profLangs.length > 0 && !profLangs.includes(lang)) return 'language';
  const origin = req.originMarket || target;
  if (origin !== target && !prof.acceptsForeignRequests) return 'foreign';
  if (!geoMatches(req, prof)) return 'area';
  const segs = prof.clientSegments ?? [];
  if (req.clientSegment && segs.length > 0 && !segs.includes(req.clientSegment)) return 'segment';
  const taken = prof.lawyerSubAreas ?? [];
  const reqSubs = (req.legalSubAreas ?? []).filter(isLawyerSubKey).map(normalizeLawyerSub);
  if ((req.categories ?? []).includes('LAWYER') && taken.length > 0 && reqSubs.length > 0 && !reqSubs.some((k) => taken.includes(k))) return 'legalArea';
  return null;
}

export function isEligible(req: EligibilityRequest, prof: EligibilityProfessional): boolean {
  return ineligibilityReason(req, prof) === null;
}

/**
 * A kérés ügyfélköre az űrlap válaszaiból (a szolgáltatói profil CLIENT_SEGMENTS értékei).
 * Csak akkor ad értéket, ha egyértelmű; különben null (nincs szűrés).
 */
export function requestSegment(body: any): string | null {
  if (!body) return null;
  if (body.entityType === 'INDIVIDUAL' || body.clientType === 'INDIVIDUAL') return 'INDIVIDUAL';
  const form = String(body.companyForm ?? '');
  if (/Alapítvány|Egyesület/.test(form) || body.clientType === 'NONPROFIT') return 'NONPROFIT';
  const d = body.details && typeof body.details === 'object' ? body.details : {};
  const taxCode = String(d.taxFormCode ?? '');
  if (form === 'Egyéni vállalkozó' || body.clientType === 'SOLE_PROP' || ['KATA', 'ATALANYADO', 'VALLALKOZOI_SZJA'].includes(taxCode)) return 'MICRO';
  const emp = parseInt(String(body.employeeCount ?? ''), 10);
  const band = String(d.clientHeadcount ?? '');
  const n = Number.isFinite(emp) && emp > 0 ? emp
    : band === '1-9' ? 5 : band === '10-49' ? 20 : band === '50-249' ? 100 : band === '250+' ? 300 : NaN;
  if (Number.isFinite(n)) return n >= 250 ? 'LARGE' : n >= 10 ? 'SME' : 'MICRO';
  return null;
}

/** A kiküldési napló indulása (admin Statisztika is ezt írja): csak ez előtti kéréseknél dönt a közös szabály kiküldés helyett. */
export const DELIVERY_LOG_START = new Date('2026-12-14T00:00:00+01:00').getTime();
