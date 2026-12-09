// Földrajzi párosítás: az ügyfél igényének területi köre és a szolgáltató működési területe.
//
// Adatforrás: lib/hu-geo.json – településnév → { c: megye, lat, lng }. Ebből jön a település–megye
// megfeleltetés és a légvonalbeli távolság. Ha egy település nem szerepel benne (vagy a fájl üres),
// a szűrés megengedő: inkább kapjon értesítést egy szolgáltató, mint hogy egy igény ajánlat nélkül maradjon.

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
  geoScope?: string | null; // NATIONAL | COUNTY | CITY | DISTANCE
  geoCounties?: string[] | null;
  geoCities?: string[] | null;
  maxDistanceKm?: number | null;
  officeLocation?: string | null; // távolságalapú keresés kiindulópontja
};

export type ProfessionalGeo = {
  operatingArea?: string | null; // NATIONAL | COUNTY | CITY
  operatingCounties?: string[] | null;
  operatingCities?: string[] | null;
  city?: string | null; // székhely
};

const sameCounty = (a: string, b: string) => normalizeCity(a) === normalizeCity(b);

// Igaz, ha a szolgáltató működési területe illeszkedik az igény területi köréhez.
export function geoMatches(req: RequestGeo, prof: ProfessionalGeo): boolean {
  // Online együttműködés vagy országos keresés: nincs területi szűrés.
  if (req.remoteAccepted === 'online') return true;
  const scope = req.geoScope || 'NATIONAL';
  if (scope === 'NATIONAL') return true;

  const area = prof.operatingArea || 'NATIONAL';
  const profCities = [prof.city, ...(area === 'CITY' ? prof.operatingCities ?? [] : [])].filter(
    (c): c is string => !!c && !!String(c).trim(),
  );
  const profCounties = area === 'COUNTY' ? prof.operatingCounties ?? [] : [];

  if (scope === 'DISTANCE') {
    // A szolgáltató székhelye és megadott működési települései közül a legközelebbi számít.
    const limit = req.maxDistanceKm ?? 0;
    if (!req.officeLocation || !limit) return true;
    let known = false;
    for (const c of profCities) {
      const d = distanceKm(req.officeLocation, c);
      if (d === null) continue;
      known = true;
      if (d <= limit) return true;
    }
    // Megyei működési terület: ha az ügyfél települése az egyik megyében van, illeszkedik.
    const originCounty = countyOf(req.officeLocation);
    if (originCounty && profCounties.some((pc) => sameCounty(pc, originCounty))) return true;
    // Ha egyik távolság sem számolható (ismeretlen település), ne zárjuk ki.
    return !known && !originCounty;
  }

  // Megyei és települési keresésnél az országos szolgáltató is illeszkedik.
  if (area === 'NATIONAL') return true;

  if (scope === 'COUNTY') {
    const wanted = req.geoCounties ?? [];
    if (!wanted.length) return true;
    if (profCounties.some((pc) => wanted.some((w) => sameCounty(w, pc)))) return true;
    let unknown = false;
    for (const c of profCities) {
      const county = countyOf(c);
      if (county === null) { unknown = true; continue; }
      if (wanted.some((w) => sameCounty(w, county))) return true;
    }
    return unknown;
  }

  if (scope === 'CITY') {
    const wanted = (req.geoCities ?? []).filter(Boolean);
    if (!wanted.length) return true;
    const wantedNorm = wanted.map((w) => countyOf(w) === 'Budapest' ? 'budapest' : normalizeCity(w));
    if (profCities.some((pc) => wantedNorm.includes(countyOf(pc) === 'Budapest' ? 'budapest' : normalizeCity(pc)))) return true;
    let unknown = false;
    for (const w of wanted) {
      const county = countyOf(w);
      if (county === null) { unknown = true; continue; }
      if (profCounties.some((pc) => sameCounty(pc, county))) return true;
    }
    return unknown && profCounties.length > 0;
  }

  return true;
}
