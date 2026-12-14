// Díjak és a havi elszámolás alapja (Gábor, 2026-12-14).
//
// - Minden szakterületnek saját havidíja van, kedvezmény nélkül. Az üzemeltető alanyi adómentes (Gábor, 2026-12-14),
//   ezért ÁFA nem kerül rá; ha ez változik, az OPERATOR_VAT_EXEMPT átállításával minden díjszöveg „+ ÁFA” lesz.
// - A szolgáltató szakterületenként abban a hónapban fizet, amelyben arra a szakterületre ajánlatkérés jutott el hozzá
//   (a saját beállításai alapján értesítettük). Ha egy hónapban nem kapott kérést, nem fizet.
// - Egy szakterület díja havonta legfeljebb egyszer; a kérések sorrendje nem számít.
// - Terhelés: az adott szakterület első ajánlata elküldése előtt, vagy ha nem adott ajánlatot, a hónap végén.
// - A díjmentes időszakban nincs terhelés (a díjtétel FREE).

export const CATEGORY_PRICE_NET: Record<string, number> = {
  ACCOUNTANT: 2900,
  TAX_ADVISOR: 7900,
  AUDITOR: 11900,
  LAWYER: 14900,
};

export function priceNetFor(category: string): number {
  return CATEGORY_PRICE_NET[category] ?? 0;
}

/** A hónap kulcsa (ÉÉÉÉ-HH) budapesti idő szerint. */
export function monthKey(d: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit' }).formatToParts(d);
  const y = parts.find((p) => p.type === 'year')?.value ?? '0000';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  return `${y}-${m}`;
}

/** Alanyi adómentes üzemeltető: a díjra nem kerül ÁFA. */
export const OPERATOR_VAT_EXEMPT = true;

/** Díj szövegesen, az ÁFA-helyzetnek megfelelően: „2 900 Ft” vagy „2 900 Ft + ÁFA”. */
export function priceText(n: number): string {
  return OPERATOR_VAT_EXEMPT ? formatFt(n) : `${formatFt(n)} + ÁFA`;
}

export function formatFt(n: number): string {
  return `${n.toLocaleString('hu-HU').replace(/ /g, ' ')} Ft`;
}

/** A szolgáltató személyes körzetének választható értékei (km, légvonal a székhelytől); 0 = nem vállal személyes munkát. */
export const PROVIDER_RADIUS_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: 'Nem vállalok személyes munkát' },
  { value: 10, label: '10 km-ig' },
  { value: 20, label: '20 km-ig' },
  { value: 30, label: '30 km-ig' },
  { value: 50, label: '50 km-ig' },
  { value: 75, label: '75 km-ig' },
  { value: 100, label: '100 km-ig' },
  { value: 150, label: '150 km-ig' },
  { value: 999, label: 'Bárhol az országban' },
];

export function cleanRadius(v: unknown): number | null {
  const n = typeof v === 'number' ? v : parseInt(String(v ?? ''), 10);
  return PROVIDER_RADIUS_OPTIONS.some((o) => o.value === n) ? n : null;
}

/** Az előző hónap kulcsa (ÉÉÉÉ-HH) a megadott hónaphoz képest. */
export function prevMonthKey(month: string): string {
  const [y, m] = month.split('-').map((x) => parseInt(x, 10));
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

const MONTH_NAMES = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
/** „2026. december” */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-');
  return `${y}. ${MONTH_NAMES[parseInt(m, 10) - 1] ?? m}`;
}

/** Be van-e kötve a tényleges terhelés (Stripe). Addig a díjtételek csak nyilvántartásban vannak. */
export const BILLING_LIVE = false;
