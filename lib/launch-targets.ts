// Megyei nyitási minimum és megyei cél (= alapítói helyek száma) szakterületenként.
// Sorrend mindenhol: könyvelő, adótanácsadó, könyvvizsgáló, ügyvéd.
// Az alapértékek Gábor döntése (2026-12-13); az admin felületen felülírhatók (AppSetting 'launchTargets').

export const TARGET_CATS = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'] as const;
export type TargetCat = (typeof TARGET_CATS)[number];
export type TargetRow = { min: number[]; goal: number[] };
export type TargetGroup = 'Budapest' | 'Pest' | 'default';
export type LaunchTargets = Record<TargetGroup, TargetRow>;

export const DEFAULT_TARGETS: LaunchTargets = {
  Budapest: { min: [9, 3, 3, 6], goal: [15, 9, 6, 15] },
  Pest: { min: [5, 2, 1, 3], goal: [10, 6, 4, 10] },
  default: { min: [3, 1, 1, 2], goal: [5, 3, 2, 5] },
};

export const TARGET_GROUP_LABEL: Record<TargetGroup, string> = {
  Budapest: 'Budapest',
  Pest: 'Pest megye',
  default: 'A többi megye (egyenként)',
};

export function groupOf(county: string): TargetGroup {
  return county === 'Budapest' ? 'Budapest' : county === 'Pest' ? 'Pest' : 'default';
}

/** Hány könyvelői helyet tölthet be online, országosan dolgozó könyvelő: vidéken 1, Budapesten és Pest megyében a minimum harmada. */
export function onlineAccountantAllowance(county: string, t: LaunchTargets): number {
  const g = groupOf(county);
  const min = t[g].min[0];
  return g === 'default' ? Math.min(1, min) : Math.floor(min / 3);
}

function validRow(r: any): r is TargetRow {
  const ok = (a: any) => Array.isArray(a) && a.length === 4 && a.every((n) => Number.isInteger(n) && n >= 0 && n <= 999);
  return !!r && ok(r.min) && ok(r.goal) && r.min.every((n: number, i: number) => n <= r.goal[i]);
}

/** A tárolt értékek ellenőrzése; hibás vagy hiányzó csoportnál az alapérték marad. */
export function parseTargets(raw: string | null | undefined): LaunchTargets {
  const out: LaunchTargets = JSON.parse(JSON.stringify(DEFAULT_TARGETS));
  if (!raw) return out;
  try {
    const j = JSON.parse(raw);
    (Object.keys(out) as TargetGroup[]).forEach((g) => {
      if (validRow(j?.[g])) out[g] = { min: j[g].min, goal: j[g].goal };
    });
  } catch {
    /* alapértékek */
  }
  return out;
}

export function validateTargets(t: any): string | null {
  for (const g of Object.keys(DEFAULT_TARGETS) as TargetGroup[]) {
    if (!validRow(t?.[g])) return `${TARGET_GROUP_LABEL[g]}: négy egész szám kell (0–999), és a minimum nem lehet nagyobb a célnál.`;
  }
  return null;
}

export type CatStatus = { cat: TargetCat; count: number; min: number; goal: number };
export type CountyTargetStatus = { level: 'below' | 'min' | 'goal'; cats: CatStatus[]; missingForMin: string[] };

/** Egy megye állapota: local = helyi szakemberek szakterületenként, nationalAccountants = csak országos (online) könyvelők. */
export function countyTargetStatus(
  county: string,
  local: Record<string, number>,
  nationalAccountants: number,
  t: LaunchTargets,
  catLabel: (c: string) => string,
): CountyTargetStatus {
  const row = t[groupOf(county)];
  const allowance = onlineAccountantAllowance(county, t);
  const cats: CatStatus[] = TARGET_CATS.map((cat, i) => ({
    cat,
    count: (local[cat] ?? 0) + (cat === 'ACCOUNTANT' ? Math.min(nationalAccountants, allowance) : 0),
    min: row.min[i],
    goal: row.goal[i],
  }));
  const missingForMin = cats.filter((c) => c.count < c.min).map((c) => `${c.min - c.count} ${catLabel(c.cat).toLowerCase()}`);
  const level = cats.every((c) => c.count >= c.goal) ? 'goal' : missingForMin.length === 0 ? 'min' : 'below';
  return { level, cats, missingForMin };
}
