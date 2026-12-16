// Regionális nyitási minimum és regionális cél (= alapítói helyek száma) szakterületenként (Gábor, 2026-12-16).
// Régiók: lib/regions.ts (Budapest, Pest megye, Nyugat, Dél, Kelet).
// Sorrend mindenhol: könyvelő, adótanácsadó, könyvvizsgáló, ügyvéd.
// Az admin felületen felülírhatók (AppSetting TARGETS_KEY). Új kulcs, hogy a régi, megyei beállítás ne keveredjen bele.
import { REGIONS, REGION_LABEL, regionOf, type Region } from '@/lib/regions';

export const TARGETS_KEY = 'launchTargetsRegions';
export const TARGET_CATS = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'] as const;
export type TargetCat = (typeof TARGET_CATS)[number];
export type TargetRow = { min: number[]; goal: number[] };
export type TargetGroup = Region;
export type LaunchTargets = Record<TargetGroup, TargetRow>;

// Cél = alapítói helyek: összesen 152 (Budapest 40, Pest 16, a három vidéki régió 32-32).
export const DEFAULT_TARGETS: LaunchTargets = {
  Budapest: { min: [9, 3, 3, 6], goal: [15, 5, 5, 15] },
  Pest: { min: [5, 2, 1, 3], goal: [5, 3, 3, 5] },
  Nyugat: { min: [6, 2, 2, 4], goal: [10, 6, 6, 10] },
  Del: { min: [6, 2, 2, 4], goal: [10, 6, 6, 10] },
  Kelet: { min: [6, 2, 2, 4], goal: [10, 6, 6, 10] },
};

export const TARGET_GROUP_LABEL: Record<TargetGroup, string> = REGION_LABEL;

/** A megye régiója; ismeretlen megyénél (nem fordulhat elő) Budapest. */
export function groupOf(county: string): TargetGroup {
  return regionOf(county) ?? 'Budapest';
}

/** Hány könyvelői helyet tölthet be online, országosan dolgozó könyvelő: a regionális minimum harmada. */
export function onlineAccountantAllowance(region: TargetGroup, t: LaunchTargets): number {
  return Math.floor(t[region].min[0] / 3);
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

/** Egy régió állapota: local = a régióban székhellyel rendelkező szakemberek szakterületenként, nationalAccountants = csak országos (online) könyvelők. */
export function regionTargetStatus(
  region: TargetGroup,
  local: Record<string, number>,
  nationalAccountants: number,
  t: LaunchTargets,
  catLabel: (c: string) => string,
): CountyTargetStatus {
  const row = t[region];
  const allowance = onlineAccountantAllowance(region, t);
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

/** Összes alapítói hely (a célok összege). */
export function totalFounderSlots(t: LaunchTargets): number {
  return REGIONS.reduce((s, r) => s + t[r].goal.reduce((a, b) => a + b, 0), 0);
}
