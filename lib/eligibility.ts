// Ki kaphat meg egy kérést? Egyetlen helyen, hogy az értesítés, a szolgáltató igénylistája és az
// ajánlattétel szerveroldali ellenőrzése mindig ugyanazt a szabályt kövesse.
//
// Szabályok:
//  1. Célország: a szolgáltató profiljának országa = a kérés célországa (kérésenként pontosan egy ország).
//  2. Szakterület: a kért szakterületek egyike a szolgáltatóé; közös könyvelés+adó kérésnél mindkettő kell.
//  3. Nyelv: a kérés nyelvét a szolgáltató bejelölte a fogadott nyelvek között.
//  4. Határon átnyúló kérés (a kérő piaca ≠ célország): csak annak, aki fogad külföldi kérést.
//  5. Terület: megye / település / légvonalbeli távolság a célországon belül (lib/geo).
//  6. A saját kérését senki nem kapja meg (ezt a hívó a felhasználó azonosítójával szűri).

import { geoMatches, type ProfessionalGeo, type RequestGeo } from '@/lib/geo';

export type EligibilityRequest = RequestGeo & {
  categories: string[];
  targetCountry?: string | null;
  originMarket?: string | null;
  language?: string | null;
};

export type EligibilityProfessional = ProfessionalGeo & {
  country?: string | null;
  languages?: string[] | null;
  acceptsForeignRequests?: boolean | null;
  categories?: { category: string }[] | string[] | null;
};

const DEFAULT_COUNTRY = 'HU';

export function professionalCategories(prof: EligibilityProfessional): string[] {
  return (prof.categories ?? []).map((c: any) => (typeof c === 'string' ? c : c.category));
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

export type IneligibleReason = 'country' | 'category' | 'language' | 'foreign' | 'area';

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
  return null;
}

export function isEligible(req: EligibilityRequest, prof: EligibilityProfessional): boolean {
  return ineligibilityReason(req, prof) === null;
}
