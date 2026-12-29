// Kérésenkénti címzettkorlát és sorrend (Gábor, 2026-12-15).
//
// Egy kérés legfeljebb N illeszkedő szolgáltatóhoz jut el (alapból 12, szakmánként állítható az adminban). Ha többen
// illeszkednek, ez a sorrend dönt:
//  1. közelség – személyes kérésnél távolsági sávok (0–10, 10–25, 25–50, 50–100, 100+ km), online kérésnél az ügyféllel
//     azonos megyében lévők előbb;
//  2. pontos illeszkedés – aki kifejezetten bejelölte az ügyfélkört, illetve (ügyvédnél) az ügytípust, megelőzi azt, aki
//     mindent vállal;
//  3. forgó elosztás – azonos szinten az, aki ezen a szakterületen régebben kapott kérést (vagy még soha);
//  4. aktivitás – döntetlennél kis előny annak, aki az utóbbi 90 napban ajánlatot is adott a kapott kéréseire.
// Ami nem számít: díj, alapítói státusz, bármi megvásárolható.
// Második kör: ha 48 órán belül 3-nál kevesebb ajánlat érkezik, a következő N szolgáltató kapja meg (egyszer).

import { countyOf, normalizeCity, reachOf } from '@/lib/geo';
import { isLawyerSubKey, normalizeLawyerSub } from '@/lib/lawyer-tree';

export const DEFAULT_CAP = 12;
export const SECOND_ROUND_HOURS = 48;
export const SECOND_ROUND_MIN_OFFERS = 3;
const BANDS = [10, 25, 50, 100];

export type CapSettings = Record<string, number>;

export function parseCaps(raw: string | null | undefined): CapSettings {
  const out: CapSettings = { ACCOUNTANT: DEFAULT_CAP, TAX_ADVISOR: DEFAULT_CAP, AUDITOR: DEFAULT_CAP, LAWYER: DEFAULT_CAP };
  try {
    const j = raw ? JSON.parse(raw) : null;
    for (const k of Object.keys(out)) {
      const n = Number(j?.[k]);
      // Az ÁSZF legfeljebb 12 címzettet ígér (Gábor, 2026-12-29): az admin csökkentheti, de 12 fölé nem emelheti.
      if (Number.isInteger(n) && n >= 1) out[k] = Math.min(n, DEFAULT_CAP);
    }
  } catch {
    /* alapértékek */
  }
  return out;
}

/** A kérés korlátja: a kérés szakterületeinek legkisebb korlátja (közös könyvelés+adó kérésnél a szigorúbb). */
export function capFor(categories: string[], caps: CapSettings): number {
  const vals = categories.map((c) => caps[c]).filter((n): n is number => typeof n === 'number');
  return vals.length ? Math.min(...vals) : DEFAULT_CAP;
}

export type ProviderStats = {
  /** Utolsó kiküldés ideje a szolgáltatónak (ms), a kérés szakterületein; nincs = soha. */
  lastDeliveryAt?: number | null;
  /** Ajánlatadási arány az utóbbi 90 napban (0–1); nincs adat = null. */
  offerRate?: number | null;
};

export type RankKey = [number, number, number, number];

/** A rangsor kulcsa (kisebb = előrébb). */
export function rankKey(req: any, prof: any, stats: ProviderStats | undefined): RankKey {
  const r = reachOf(req, prof);
  let proximity: number;
  if (r.mode === 'in_person') {
    const d = r.distanceKm ?? Infinity;
    const i = BANDS.findIndex((b) => d <= b);
    proximity = i === -1 ? BANDS.length : i;
  } else {
    const clientCounty = req.clientCounty || countyOf(req.officeLocation);
    const provCounty = countyOf(prof.city);
    proximity = clientCounty && provCounty && normalizeCity(clientCounty) === normalizeCity(provCounty) ? 0 : 1;
  }
  let generic = 0;
  const segs: string[] = prof.clientSegments ?? [];
  if (req.clientSegment && !segs.includes(req.clientSegment)) generic++;
  if ((req.categories ?? []).includes('LAWYER')) {
    const reqSubs = (req.legalSubAreas ?? []).filter(isLawyerSubKey).map(normalizeLawyerSub);
    const taken: string[] = prof.lawyerSubAreas ?? [];
    if (!(reqSubs.length && taken.some((k) => reqSubs.includes(k)))) generic++;
  }
  const last = stats?.lastDeliveryAt ?? -Infinity;
  const activity = -(stats?.offerRate ?? 0);
  return [proximity, generic, last, activity];
}

function cmp(a: RankKey, b: RankKey): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}

/** Az illeszkedő szolgáltatók sorrendje; ebből az első N kapja meg a kérést. Döntetlennél stabil (azonosító szerint). */
export function rankRecipients<T extends { id: string }>(req: any, eligible: T[], stats: Map<string, ProviderStats>): T[] {
  return eligible
    .map((p) => ({ p, k: rankKey(req, p, stats.get(p.id)) }))
    .sort((x, y) => cmp(x.k, y.k) || (x.p.id < y.p.id ? -1 : x.p.id > y.p.id ? 1 : 0))
    .map((x) => x.p);
}
