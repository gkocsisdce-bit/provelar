// Szakmánkénti nyitás (Gábor, 2026-12-15): egy nyitott megyén belül szakterületenként dől el, hogy lehet-e ajánlatot kérni.
// Tiszta függvények (nincs adatbázis), hogy a tesztek is használhassák.

export const LAUNCH_CATS = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'] as const;

export const LAUNCH_CAT_SINGULAR: Record<string, string> = {
  ACCOUNTANT: 'könyvelő',
  TAX_ADVISOR: 'adótanácsadó',
  AUDITOR: 'könyvvizsgáló',
  LAWYER: 'ügyvéd',
};

export type CatGateState = {
  openCounties: string[];
  /** Megyénként a nyitott megyén belül még zárt szakterületek. */
  closedCats: Record<string, string[]>;
};

/** Személyesen (és online is) kérhető szakterületek egy megyében. Zárt megyében üres. */
export function openCatsIn(s: CatGateState, county: string): string[] {
  if (!s.openCounties.includes(county)) return [];
  const closed = s.closedCats[county] ?? [];
  return LAUNCH_CATS.filter((c) => !closed.includes(c));
}

/** Online kérhető szakterületek: amelyek legalább egy nyitott megyében nyitva vannak (az online szakemberek országosan dolgoznak). */
export function onlineCats(s: CatGateState): string[] {
  return LAUNCH_CATS.filter((c) => s.openCounties.some((county) => !(s.closedCats[county] ?? []).includes(c)));
}

export type CatGateResult =
  | { ok: true }
  | { ok: false; reason: 'county' }
  | { ok: false; reason: 'cats'; cats: string[]; onlineWouldHelp: boolean };

/**
 * Mehet-e a kérés: minden kért szakterület nyitva van a megyében, vagy (online kérésnél) legalább egy nyitott megyében.
 */
export function checkCatGate(s: CatGateState, county: string, cats: string[], online: boolean): CatGateResult {
  const here = openCatsIn(s, county);
  const anywhere = onlineCats(s);
  const blocked = cats.filter((c) => !here.includes(c) && !(online && anywhere.includes(c)));
  if (!blocked.length) return { ok: true };
  if (!here.length && !online) return { ok: false, reason: 'county' };
  return { ok: false, reason: 'cats', cats: blocked, onlineWouldHelp: !online && blocked.every((c) => anywhere.includes(c)) };
}

/** Megnyitáskor alapból zárva maradó szakterületek: ahol a megye a minimum alatt van. */
export function closedByMinimum(cats: { cat: string; count: number; min: number }[]): string[] {
  return cats.filter((c) => c.count < c.min).map((c) => c.cat);
}

export function catListText(cats: string[]): string {
  return cats.map((c) => LAUNCH_CAT_SINGULAR[c] ?? c).join(', ');
}
