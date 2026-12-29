// Nyilvános oldalak kapcsolója (a proxy.ts használja; Edge-kompatibilis, adatbázis nélkül).
// Bekapcsolás a szerveren: bash /opt/provelar/deploy/public-pages.sh on (alapból kikapcsolva).

export function publicPagesOn(): boolean {
  return process.env.PUBLIC_PAGES === 'on';
}

const PUBLIC_EXACT = new Set(['/', '/cikkek', '/szakertok', '/aszf', '/adatvedelem', '/impresszum', '/fuggetlenseg', '/hamarosan', '/leiratkozas']);
const PUBLIC_PREFIXES = ['/cikkek/', '/konyvelo', '/adotanacsado', '/ugyved', '/konyvvizsgalo', '/_next/'];
const PUBLIC_API = new Set(['/api/waitlist', '/api/waitlist/unsubscribe', '/api/auth/session', '/api/track/visit']);

/** Jelszó nélkül elérhető útvonal-e, ha a nyilvános oldalak be vannak kapcsolva. */
export function isPublicPath(pathname: string): boolean {
  if (PUBLIC_EXACT.has(pathname) || PUBLIC_API.has(pathname)) return true;
  if (pathname.startsWith('/api/')) return false;
  if (PUBLIC_PREFIXES.some((p) => (p.endsWith('/') ? pathname.startsWith(p) : pathname === p || pathname.startsWith(p + '/')))) return true;
  // Statikus fájlok (logó, ikonok, robots.txt, sitemap.xml, llms.txt, manifest).
  return /^\/[^/]+\.(png|svg|ico|jpg|jpeg|webp|txt|xml|webmanifest)$/i.test(pathname);
}

/** A portál belépési pontjai: nyilvános módban jelszó helyett a feliratkozó oldalra visznek. */
export function waitlistTarget(pathname: string, megye: string | null): string | null {
  const q = megye ? `&megye=${encodeURIComponent(megye)}` : '';
  if (pathname === '/igeny' || pathname.startsWith('/igeny/')) return `/hamarosan?kinek=ugyfel${q}`;
  if (pathname === '/szolgaltato-regisztracio' || pathname.startsWith('/szolgaltato-regisztracio/')) return `/hamarosan?kinek=szakember${q}`;
  if (pathname === '/signup' || pathname.startsWith('/signup/') || pathname === '/bejelentkezes') return '/hamarosan';
  return null;
}

