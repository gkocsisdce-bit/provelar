// Díjak és a havi elszámolás alapja (Gábor, 2026-12-14).
//
// - Minden szakterületnek saját havidíja van, kedvezmény nélkül. Az üzemeltető alanyi adómentes (Gábor, 2026-12-14),
//   ezért ÁFA nem kerül rá; ha ez változik, az OPERATOR_VAT_EXEMPT átállításával minden díjszöveg „+ ÁFA” lesz.
// - A szolgáltató szakterületenként abban a hónapban fizet, amelyben arra a szakterületre ajánlatkérés jutott el hozzá
//   (a saját beállításai alapján értesítettük). Ha egy hónapban nem kapott kérést, nem fizet.
// - Egy szakterület díja havonta legfeljebb egyszer; a kérések sorrendje nem számít.
// - Terhelés: az adott szakterület első ajánlata elküldése előtt, vagy ha nem adott ajánlatot, a hónap végén.
// - A díjmentes időszakban nincs terhelés (a díjtétel FREE).

// Listaár és alapítói ár szakterületenként (Gábor, 2026-12-16: a megítélés miatt magasabb listaárak). Nincs nyilvános díjtábla: a szolgáltató a regisztrációban
// a választott szakterületei mellett, és a vezérlőpulton látja a díjait.
export const LIST_PRICE_NET: Record<string, number> = {
  ACCOUNTANT: 5900, // korábban 4 900
  TAX_ADVISOR: 11900, // korábban 9 900
  AUDITOR: 18900, // korábban 14 900
  LAWYER: 22900, // korábban 18 900
};
export const FOUNDER_PRICE_NET: Record<string, number> = {
  ACCOUNTANT: 3900, // korábban 2 900
  TAX_ADVISOR: 7900,
  AUDITOR: 12900, // korábban 11 900
  LAWYER: 14900,
};
/** Alapítói árgarancia: a díjmentes időszak kezdetétől (első kérés) számított 2 évig, ha a tagság közben fennáll (Gábor, 2026-12-16; korábban 3 év). */
export const FOUNDER_PRICE_YEARS = 2;

/** @deprecated a listaár; a tényleges díjhoz a priceNetFor kell a szolgáltatóval. */
export const CATEGORY_PRICE_NET = LIST_PRICE_NET;

type PriceProf = { isFounder?: boolean | null; isEarly?: boolean | null; subscription?: { trialStartedAt?: Date | string | null; trialEnd?: Date | string | null } | null } | null | undefined;

/** Korai csatlakozó: az első díjköteles hónaptól (a díjmentes időszak végétől) ennyi hónapig alapítói díj. */
export const EARLY_PRICE_MONTHS = 6;

/** Az alapítói ár még érvényes-e (a garancia a díjmentes időszak kezdetétől FOUNDER_PRICE_YEARS évig tart; ha még nem indult, érvényes). */
export function founderPriceActive(prof: PriceProf, at: Date = new Date()): boolean {
  if (prof?.isEarly && !prof?.isFounder) {
    // Korai csatlakozó: a díjmentes időszak végétől 6 hónapig (ha még nem indult vagy tart, a kedvezmény még előtte van).
    const due = prof.subscription?.trialEnd ? new Date(prof.subscription.trialEnd) : null;
    if (!due) return true;
    const end = new Date(due);
    end.setMonth(end.getMonth() + EARLY_PRICE_MONTHS);
    return at.getTime() < end.getTime();
  }
  if (!prof?.isFounder) return false;
  const start = prof.subscription?.trialStartedAt ? new Date(prof.subscription.trialStartedAt) : null;
  if (!start) return true;
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + FOUNDER_PRICE_YEARS);
  return at.getTime() < end.getTime();
}

/** A szolgáltató tényleges díja az adott szakterületre (alapítói ár a garancia idején, egyébként listaár). */
export function priceNetFor(category: string, prof?: PriceProf, at: Date = new Date()): number {
  const founder = founderPriceActive(prof, at) ? FOUNDER_PRICE_NET[category] : undefined;
  return founder ?? LIST_PRICE_NET[category] ?? 0;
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

/** Félárú hónap (ajánlás, cikk): a díj fele, egész forintra kerekítve. */
export function halfPrice(net: number): number {
  return Math.round(net / 2);
}
