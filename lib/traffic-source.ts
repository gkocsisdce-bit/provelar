// Forráskövetés (Gábor, 2026-12-31): honnan érkezett a látogató, aki ajánlatot kér vagy szolgáltatóként regisztrál.
// Csak a forrás neve (pl. „google”, „mkvk.hu”, „hirlevel / email”) – azonosító, IP-cím vagy teljes cím nélkül.
// A böngészőben a munkamenet végéig (sessionStorage) őrizzük, az első oldalbetöltéskor rögzítve.

export const SOURCE_KEY = 'pv_source';

const SEARCH = [/(^|\.)google\./, /(^|\.)bing\.com$/, /(^|\.)duckduckgo\.com$/, /(^|\.)yahoo\./, /(^|\.)ecosia\.org$/];
const SEARCH_NAMES = ['google', 'bing', 'duckduckgo', 'yahoo', 'ecosia'];
const SOCIAL: [RegExp, string][] = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|m\.facebook\.com|l\.facebook\.com)$/, 'facebook'],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'linkedin'],
  [/(^|\.)(instagram\.com)$/, 'instagram'],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, 'x'],
  [/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com)$/, 'ai-asszisztens'],
];

function clean(s: string, max = 40): string {
  return s.toLowerCase().normalize('NFKD').replace(/[^\w.\- ]+/g, '').trim().slice(0, max);
}

/** A forrás neve egy oldalbetöltésből. Üres = belső navigáció (nem írjuk felül a már rögzítettet). */
export function sourceFrom(referrer: string, search: string, ownHost: string): string {
  const q = new URLSearchParams(search);
  const utm = q.get('utm_source');
  if (utm) {
    const parts = [utm, q.get('utm_medium'), q.get('utm_campaign')].filter(Boolean).map((x) => clean(String(x), 30));
    return parts.join(' / ').slice(0, 80);
  }
  if (q.get('ajanlo')) return 'kollégameghívó';
  if (q.get('meghivo')) return 'ügyfélmeghívó';
  if (!referrer) return 'közvetlen';
  let host = '';
  try { host = new URL(referrer).hostname.replace(/^www\./, ''); } catch { return 'közvetlen'; }
  const own = ownHost.replace(/^www\./, '');
  if (!host || host === own || host.endsWith('.' + own) || own.endsWith('.' + host)) return '';
  for (let i = 0; i < SEARCH.length; i++) if (SEARCH[i].test(host)) return SEARCH_NAMES[i];
  for (const [re, name] of SOCIAL) if (re.test(host)) return name;
  return clean(host, 60);
}

/** Szerveroldali ellenőrzés: csak rövid, egyszerű szöveget fogadunk el. */
export function sanitizeSource(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim().slice(0, 80);
  return /^[\p{L}\p{N} ./\-_]{1,80}$/u.test(s) ? s : null;
}

/** A böngészőben eltárolt forrás (kliensoldalon). */
export function readStoredSource(): string | undefined {
  try { return sessionStorage.getItem(SOURCE_KEY) || undefined; } catch { return undefined; }
}
