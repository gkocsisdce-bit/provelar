// Piacok (országok) beállításai egy helyen.
//
// Egy kód és egy adatbázis szolgál ki minden piacot; a kérés domainjéből derül ki, melyik piac.
// Új ország felvétele: új bejegyzés ide (domain, nyelv, pénznem, szakmák), a szótár az adott
// nyelvre (lib/i18n), a településadat (lib/geo), valamint a jogi szövegek. A meglévő adatok a
// `market` mező miatt nem keverednek: szolgáltató, igény és próbaidős keret is piachoz tartozik.

export type MarketCode = 'HU';

export type MarketConfig = {
  code: MarketCode;
  /** Az éles webcím (protokollal, perjel nélkül). Környezeti változóval felülírható: SITE_URL_HU. */
  url: string;
  /** További domainek, amelyek ugyanerre a piacra mutatnak (pl. www.). */
  hosts: string[];
  /** BCP 47 nyelvi címke, pl. hu-HU – a <html lang> és a hreflang ebből jön. */
  locale: string;
  /** A felület alapnyelve (ISO 639-1). */
  language: string;
  /** Az ország hivatalos nyelvei: ezeken (vagy angolul) lehet ide kérést feladni. Pl. Svájc: de, fr, it. */
  languages: string[];
  country: string; // ISO 3166-1 alpha-2
  currency: string; // ISO 4217
  timeZone: string;
  /** Rövid magyarázó alcím a márkanév mellé (fejléc, címek, e-mailek). */
  tagline: string;
  /** A teljes logó a lábléchez (a magyar piacon magyar alcímmel; angol: /logo-light-bold.svg). */
  fullLogo: string;
  /** Az ebben a piacban elérhető szakterületek. */
  categories: string[];
  /** Próbaidős helyek szakterületenként és a próbaidő hossza. */
  trialQuotaPerCategory: number;
  trialMonths: number;
  /** Él-e már a piac (a sitemap és a hreflang csak élő piacokat sorol fel). */
  live: boolean;
  /**
   * Fogad-e más országból feladott kérést. Új ország „szigetüzemben” indul (false); akkor kapcsolható
   * be, ha már elég szolgáltató van. Amíg false, ide csak a saját piacáról lehet kérést feladni.
   */
  acceptsCrossBorder: boolean;
  /**
   * Hány ajánlattevővel léphet kapcsolatba az ügyfél egy igényen belül ingyenesen (összesen; az
   * elengedés nem ad vissza helyet). Környezeti változóval felülírható: CONTACT_LIMIT_HU=5.
   */
  contactLimitPerRequest: number;
};

const env = (key: string) => (typeof process !== 'undefined' ? process.env[key] : undefined);
const stripSlash = (u: string) => u.replace(/\/+$/, '');

export const MARKETS: Record<MarketCode, MarketConfig> = {
  HU: {
    code: 'HU',
    url: stripSlash(env('SITE_URL_HU') || 'https://provelar.hu'),
    hosts: ['provelar.hu', 'www.provelar.hu'],
    locale: 'hu-HU',
    language: 'hu',
    languages: ['hu'],
    country: 'HU',
    currency: 'HUF',
    timeZone: 'Europe/Budapest',
    tagline: 'könyvelő, adótanácsadó, könyvvizsgáló, ügyvéd egy helyen',
    fullLogo: '/logo-light-bold-hu.svg',
    categories: ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'],
    trialQuotaPerCategory: 20,
    trialMonths: 1,
    live: true,
    acceptsCrossBorder: false,
    contactLimitPerRequest: Number(env('CONTACT_LIMIT_HU') || 3),
  },
};

/** Nyelvek, amelyeken egy célországba kérés adható fel: az ország nyelvei és az angol. */
export function requestLanguagesFor(country: string | null | undefined): string[] {
  const m = getMarketConfig(country);
  return Array.from(new Set([...m.languages, 'en']));
}

export { LANGUAGE_OPTIONS } from '@/lib/languages';

/** Nemzetközi „ernyő” oldal (országválasztó). Amíg nincs kész, az alapértelmezett piacra mutat. */
export const INTERNATIONAL_URL = stripSlash(env('SITE_URL_INTERNATIONAL') || '');

export const DEFAULT_MARKET: MarketCode = (env('DEFAULT_MARKET') as MarketCode) in MARKETS
  ? (env('DEFAULT_MARKET') as MarketCode)
  : 'HU';

export function isMarketCode(code: unknown): code is MarketCode {
  return typeof code === 'string' && code in MARKETS;
}

export function getMarketConfig(code: string | null | undefined): MarketConfig {
  return isMarketCode(code) ? MARKETS[code] : MARKETS[DEFAULT_MARKET];
}

/** A kérés hostjából a piac. Ismeretlen host (pl. localhost, IP-cím) → alapértelmezett piac. */
export function marketFromHost(host: string | null | undefined): MarketConfig {
  const h = String(host || '').toLowerCase().split(',')[0].trim().replace(/:\d+$/, '');
  for (const m of Object.values(MARKETS)) {
    if (m.hosts.includes(h)) return m;
    try {
      if (new URL(m.url).hostname === h) return m;
    } catch {
      /* hibás SITE_URL – kihagyjuk */
    }
  }
  return MARKETS[DEFAULT_MARKET];
}

/** Szerveroldalon (oldal, route handler) az aktuális kérés piaca. */
export async function getCurrentMarket(): Promise<MarketConfig> {
  try {
    const { headers } = await import('next/headers');
    const h = await headers();
    return marketFromHost(h.get('x-forwarded-host') || h.get('host'));
  } catch {
    return MARKETS[DEFAULT_MARKET];
  }
}

/** Abszolút URL egy piacon belül, pl. marketUrl('HU', '/szolgaltato'). */
export function marketUrl(code: string | null | undefined, path = '/'): string {
  const m = getMarketConfig(code);
  return `${m.url}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * hreflang-hivatkozások egy oldalhoz az összes élő piacra. Csak akkor adjon meg útvonalat, ha az
 * oldal minden piacon ugyanazon az útvonalon érhető el; különben adja meg piaconként (paths).
 */
export function hreflangAlternates(path: string, paths?: Partial<Record<MarketCode, string>>) {
  const languages: Record<string, string> = {};
  for (const m of Object.values(MARKETS)) {
    if (!m.live) continue;
    languages[m.locale] = `${m.url}${paths?.[m.code] ?? path}`;
  }
  languages['x-default'] = INTERNATIONAL_URL
    ? `${INTERNATIONAL_URL}/`
    : `${MARKETS[DEFAULT_MARKET].url}${paths?.[DEFAULT_MARKET] ?? path}`;
  return languages;
}

/** Pénzösszeg a piac pénznemében és formátumában. */
export function formatMoney(amount: number, code: string | null | undefined): string {
  const m = getMarketConfig(code);
  return new Intl.NumberFormat(m.locale, { style: 'currency', currency: m.currency, maximumFractionDigits: 0 }).format(amount);
}
