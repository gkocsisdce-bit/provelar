// Az ügyfélűrlap elérési mezői → a kérés területi feltételei (beküldés és előnézet ugyanígy). Adatbázis nélkül, tesztelhető.
import { requestSegment } from '@/lib/eligibility';
import { REGION_COUNTIES, regionOf } from '@/lib/regions';

/** Az ügyfél által választható legnagyobb távolságok (km); az „ANY” = nem számít. */
export const CLIENT_MAX_KM_OPTIONS = [10, 20, 30, 50] as const;

/** A legnagyobb távolság az űrlap értékéből: szám (km) vagy null (nem számít / nem értelmezhető). */
export function parseClientMaxKm(v: unknown): number | null {
  const n = parseInt(String(v ?? ''), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Az űrlap mezőiből a területi feltételek, a beküldéssel azonos módon.
 * Online: országos. Személyes: az ügyfél települése és a legnagyobb távolság (légvonal; „nem számít” = null).
 */
export function geoFromBody(body: any) {
  const inPerson = body?.remoteAccepted === 'in_person';
  // Az ügyfél a beküldés előtti kérdésre a régiót választotta (Gábor, 2026-12-16): személyes, a régió megyéiben székhellyel
  // rendelkező szakemberek kapják, a távolságot nem nézzük.
  const region = inPerson && body?.geoScopeChoice === 'REGION' ? regionOf(body?.launchCounty) : null;
  if (region) {
    return {
      remoteAccepted: 'in_person',
      geoScope: 'COUNTY',
      geoCounties: [...REGION_COUNTIES[region]],
      geoCities: [] as string[],
      maxDistanceKm: null,
      officeLocation: body?.officeLocation || null,
      clientSegment: requestSegment(body),
    };
  }
  return {
    remoteAccepted: inPerson ? 'in_person' : body?.remoteAccepted === 'online' ? 'online' : null,
    geoScope: inPerson ? 'DISTANCE' : 'NATIONAL',
    geoCounties: [] as string[],
    geoCities: [] as string[],
    maxDistanceKm: inPerson ? parseClientMaxKm(body?.maxDistanceKm) : null,
    officeLocation: body?.officeLocation || null,
    clientSegment: requestSegment(body),
  };
}

