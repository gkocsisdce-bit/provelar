// Indulási régiók (Gábor, 2026-12-16): Budapest és Pest megye külön, a többi 18 megye három, egyenként hat megyés régióban.
// A régió dönti el a nyitást és az alapítói / korai helyeket; az ajánlatkérések kiosztása továbbra is a szakember
// szolgáltatási területe (online, illetve személyes távolság) szerint megy. Tiszta modul, adatbázis nélkül.

export const REGIONS = ['Budapest', 'Pest', 'Nyugat', 'Del', 'Kelet'] as const;
export type Region = (typeof REGIONS)[number];

export const REGION_LABEL: Record<Region, string> = {
  Budapest: 'Budapest',
  Pest: 'Pest megye',
  Nyugat: 'Nyugat régió',
  Del: 'Dél régió',
  Kelet: 'Kelet régió',
};

export const REGION_COUNTIES: Record<Region, string[]> = {
  Budapest: ['Budapest'],
  Pest: ['Pest'],
  Nyugat: ['Győr-Moson-Sopron', 'Vas', 'Zala', 'Veszprém', 'Komárom-Esztergom', 'Fejér'],
  Del: ['Baranya', 'Somogy', 'Tolna', 'Bács-Kiskun', 'Csongrád-Csanád', 'Békés'],
  Kelet: ['Borsod-Abaúj-Zemplén', 'Heves', 'Nógrád', 'Hajdú-Bihar', 'Szabolcs-Szatmár-Bereg', 'Jász-Nagykun-Szolnok'],
};

/** A megye régiója (a HUNGARIAN_COUNTIES írásmódjával megadott megyére), vagy null. */
export function regionOf(county: string | null | undefined): Region | null {
  if (!county) return null;
  return REGIONS.find((r) => REGION_COUNTIES[r].includes(county)) ?? null;
}

/** „a Dél régió”, „Budapest”, „Pest megye” – mondatba illeszthető alak névelővel. */
export function regionPhrase(r: Region): string {
  return r === 'Budapest' ? 'Budapest' : `${r === 'Pest' ? 'Pest megye' : `a ${REGION_LABEL[r]}`}`;
}

/** Melléknévi alak az alapítói szövegekhez: „budapesti”, „Pest megyei”, „Dél régiós”. */
export function regionAdjective(r: Region): string {
  if (r === 'Budapest') return 'budapesti';
  if (r === 'Pest') return 'Pest megyei';
  return `${REGION_LABEL[r]}s`;
}
