// Előfizetés tényleges érvényessége. A tárolt státuszt (TRIAL/ACTIVE) a lejárati dátummal
// együtt kell nézni, mert nincs ütemezett feladat, amely lejáratkor átírná a státuszt.

type SubLike = {
  status?: string | null;
  endDate?: Date | string | null;
  trialEnd?: Date | string | null;
  graceEndDate?: Date | string | null;
} | null | undefined;

export function isSubscriptionActive(sub: SubLike, now: Date = new Date()): boolean {
  // Aktív hónapos modell (Gábor, 2026-12-14): nincs lejáró előfizetés. A díjmentes időszak (TRIAL) után a szolgáltató
  // díjköteles, de továbbra is kap kérést; csak a díj nem fizetése (GRACE lejárta, EXPIRED) vagy lemondás (CANCELLED) zár ki.
  if (!sub) return false;
  const t = now.getTime();
  if (sub.status === 'TRIAL' || sub.status === 'ACTIVE') return true;
  if (sub.status === 'GRACE') return !!sub.graceEndDate && new Date(sub.graceEndDate).getTime() > t;
  return false;
}

/** Díjmentes időszakban van-e: a díjmentes időszak még nem indult el, vagy még tart. */
export function isInFreePeriod(sub: SubLike, now: Date = new Date()): boolean {
  if (!sub || sub.status !== 'TRIAL') return false;
  return !sub.trialEnd || new Date(sub.trialEnd).getTime() > now.getTime();
}

// A felületen megjelenítendő, effektív státusz (lejárt próbaidő → EXPIRED).
export function effectiveSubscriptionStatus(sub: SubLike, now: Date = new Date()): string | null {
  if (!sub) return null;
  if (sub.status === 'TRIAL' && !isInFreePeriod(sub, now)) return 'ACTIVE'; // a díjmentes időszak lejárt: díjköteles
  if (sub.status === 'GRACE' && !isSubscriptionActive(sub, now)) return 'EXPIRED';
  return sub.status ?? null;
}
