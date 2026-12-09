// Előfizetés tényleges érvényessége. A tárolt státuszt (TRIAL/ACTIVE) a lejárati dátummal
// együtt kell nézni, mert nincs ütemezett feladat, amely lejáratkor átírná a státuszt.

type SubLike = {
  status?: string | null;
  endDate?: Date | string | null;
  trialEnd?: Date | string | null;
  graceEndDate?: Date | string | null;
} | null | undefined;

export function isSubscriptionActive(sub: SubLike, now: Date = new Date()): boolean {
  if (!sub) return false;
  const t = now.getTime();
  const before = (d: Date | string | null | undefined) => !d || new Date(d).getTime() > t;
  if (sub.status === 'TRIAL') return before(sub.trialEnd ?? sub.endDate);
  if (sub.status === 'ACTIVE') return before(sub.endDate);
  if (sub.status === 'GRACE') return !!sub.graceEndDate && before(sub.graceEndDate);
  return false;
}

// A felületen megjelenítendő, effektív státusz (lejárt próbaidő → EXPIRED).
export function effectiveSubscriptionStatus(sub: SubLike, now: Date = new Date()): string | null {
  if (!sub) return null;
  if ((sub.status === 'TRIAL' || sub.status === 'ACTIVE' || sub.status === 'GRACE') && !isSubscriptionActive(sub, now)) {
    return 'EXPIRED';
  }
  return sub.status ?? null;
}
