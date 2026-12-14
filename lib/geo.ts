// Földrajzi párosítás: az ügyfél igényének területi köre és a szolgáltató működési területe.
//
// Adatforrás: lib/hu-geo.json – településnév → { c: megye, lat, lng }. Ebből jön a település–megye
// megfeleltetés és a légvonalbeli távolság (a települések középpontja között).
//
// Szabály (Gábor, 2026-12-14 – „kifogástalan algoritmus”):
//  - Online kérés: országosan megkapja minden szolgáltató, aki vállal online munkát.
//  - Személyes kérés: csak légvonalbeli távolság számít, megyék nélkül. A szolgáltató akkor kapja meg, ha a székhelye
//    és az ügyfél települése közötti távolság belefér az ügyfél által megadott legnagyobb távolságba (ha megadta)
//    ÉS a szolgáltató személyes körzetébe is.
//  - Bizonytalan adat (ismeretlen település) esetén nem küldünk: ami nem dönthető el biztosan, nem számít illeszkedésnek.

import geoData from './hu-geo.json';

type GeoEntry = { c: string; lat: number; lng: number };
const GEO = geoData as Record<string, GeoEntry>;

export function normalizeCity(name: string | null | undefined): string {
  return String(name ?? '')
    .trim()
    .toLocaleLowerCase('hu-HU')
    .replace(/\s*\d+\.?\s*ker(ület)?\.?$/u, '') // „Budapest XI. ker.” → budapest
    .replace(/\s+\d+\.$/u, '') // postahivatali sorszám: „Debrecen 1.” → debrecen
    .replace(/\s+/g, ' ');
}

function lookup(city: string | null | undefined): GeoEntry | null {
  const key = normalizeCity(city);
  if (!key) return null;
  if (GEO[key]) return GEO[key];
  if (key.startsWith('budapest')) return GEO['budapest'] ?? null;
  return null;
}

export function countyOf(city: string | null | undefined): string | null {
  return lookup(city)?.c ?? null;
}

// Légvonalbeli távolság km-ben (haversine). Null, ha valamelyik település ismeretlen.
export function distanceKm(a: string | null | undefined, b: string | null | undefined): number | null {
  const p = lookup(a);
  const q = lookup(b);
  if (!p || !q) return null;
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(q.lat - p.lat);
  const dLng = toRad(q.lng - p.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(p.lat)) * Math.cos(toRad(q.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type RequestGeo = {
  remoteAccepted?: string | null; // 'online' | 'in_person'
  geoScope?: string | null; // új kéréseknél: online → NATIONAL, személyes → DISTANCE; COUNTY/CITY csak régi kéréseknél
  geoCounties?: string[] | null;
  geoCities?: string[] | null;
  maxDistanceKm?: number | null; // null = az ügyfélnek nem számít a távolság
  officeLocation?: string | null; // az ügyfél települése (a távolság kiindulópontja)
};

export type ProfessionalGeo = {
  acceptsOnline?: boolean | null;
  inPersonRadiusKm?: number | null; // 0 = személyes munkát nem vállal
  city?: string | null; // székhely
};

export type Reach = {
  ok: boolean;
  mode: 'online' | 'in_person';
  distanceKm: number | null;
  clientMaxKm: number | null;
  providerRadiusKm: number | null;
  clientCity: string | null;
  providerCity: string | null;
};

const sameCounty = (a: string, b: string) => normalizeCity(a) === normalizeCity(b);

/** Elér-e a kérés a szolgáltatóhoz, és milyen adatok alapján (ez kerül a „Miért kapta” indoklásba). */
export function reachOf(req: RequestGeo, prof: ProfessionalGeo): Reach {
  const providerCity = prof.city ? String(prof.city).trim() || null : null;
  // Online kérés (és a régi, formát nem rögzítő kérés): országos.
  if (req.remoteAccepted !== 'in_person') {
    return {
      ok: prof.acceptsOnline !== false,
      mode: 'online', distanceKm: null, clientMaxKm: null, providerRadiusKm: null, clientCity: null, providerCity,
    };
  }
  const radius = Math.max(0, prof.inPersonRadiusKm ?? 0);
  const scope = req.geoScope || 'DISTANCE';
  const base = { mode: 'in_person' as const, providerRadiusKm: radius, providerCity };
  if (radius <= 0 || !providerCity || !lookup(providerCity)) {
    return { ...base, ok: false, distanceKm: null, clientMaxKm: req.maxDistanceKm ?? null, clientCity: req.officeLocation ?? null };
  }

  // Régi kérés: megyék megadásával. A székhely megyéje dönt (ez is biztos adat).
  if (scope === 'COUNTY') {
    const county = countyOf(providerCity);
    const ok = !!county && (req.geoCounties ?? []).some((w) => sameCounty(w, county));
    return { ...base, ok, distanceKm: null, clientMaxKm: null, clientCity: null };
  }
  // Régi kérés: települések megadásával. A legközelebbi megadott település távolsága számít.
  if (scope === 'CITY') {
    let best: { d: number; c: string } | null = null;
    for (const c of req.geoCities ?? []) {
      const d = distanceKm(c, providerCity);
      if (d !== null && (!best || d < best.d)) best = { d, c };
    }
    return { ...base, ok: !!best && best.d <= radius, distanceKm: best?.d ?? null, clientMaxKm: null, clientCity: best?.c ?? null };
  }

  const clientMaxKm = req.maxDistanceKm && req.maxDistanceKm > 0 ? req.maxDistanceKm : null;
  const clientCity = req.officeLocation ? String(req.officeLocation).trim() || null : null;
  const d = clientCity ? distanceKm(clientCity, providerCity) : null;
  if (d === null) return { ...base, ok: false, distanceKm: null, clientMaxKm, clientCity };
  const ok = d <= radius && (clientMaxKm === null || d <= clientMaxKm);
  return { ...base, ok, distanceKm: d, clientMaxKm, clientCity };
}

// Igaz, ha a kérés a fenti szabály szerint eljut a szolgáltatóhoz.
export function geoMatches(req: RequestGeo, prof: ProfessionalGeo): boolean {
  return reachOf(req, prof).ok;
}

/** Ismert-e a település (a távolság csak ismert településekre számolható). */
export function isKnownCity(city: string | null | undefined): boolean {
  return !!lookup(city);
}
