import { NextResponse, type NextRequest } from 'next/server';
import { publicPagesOn, isPublicPath, waitlistTarget } from '@/lib/public-pages';

// Fejlesztés alatti védelem: ha a PREVIEW_PASSWORD be van állítva, az egész oldal csak
// jelszóval érhető el, és a keresők nem indexelik. Kikapcsolás: a PREVIEW_PASSWORD törlése a
// beállításokból (deploy/preview.sh off).
//
// Kétféle belépés:
//   PREVIEW_MODE=basic (alapértelmezés) – a böngésző saját felugró ablaka (felhasználónév + jelszó)
//   PREVIEW_MODE=form                  – egyszerű belépő oldal; sikeres belépés után süti (30 nap)
// A süti mindkét módban elfogadott, így a két mód között váltani is lehet.
//
// Kivétel: a belső ütemezett végpont (/api/cron/…), amelyet a szerver saját magának hív, és
// amelyet kívülről a webszerver amúgy is letilt.

const COOKIE = 'pv_preview';
const LOGIN_PATH = '/__elonezet';

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** A süti értéke: a jelszó és a szerver titkos kulcsának lenyomata (a jelszó maga nincs benne). */
async function cookieValue(password: string): Promise<string> {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || '';
  const data = new TextEncoder().encode(`preview:${password}:${secret}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}

function withNoindex(res: NextResponse): NextResponse {
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function loginPage(next: string, error: boolean): NextResponse {
  const label = process.env.APP_ENV === 'staging' ? 'Tesztkörnyezet' : 'Fejlesztés alatt';
  const html = `<!doctype html><html lang="hu"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>Provelar – ${label}</title><link rel="icon" href="/favicon-v5.svg" type="image/svg+xml"><link rel="icon" href="/favicon-v5-32.png" sizes="32x32">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
background:#F4F5EF;color:#152324;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:16px}
form{width:100%;max-width:360px;background:#fff;border:1px solid #d9dcd3;border-radius:4px;padding:24px}
h1{font-size:20px;margin:0 0 4px}p{margin:0 0 16px;color:#4b5a5b;font-size:14px}
label{display:block;font-size:14px;margin-bottom:6px}
input{width:100%;font-size:16px;padding:10px 12px;border:1px solid #c5cabf;border-radius:4px}
button{margin-top:16px;width:100%;font-size:16px;padding:12px;border:0;border-radius:4px;background:#152324;color:#fff;cursor:pointer}
.err{color:#b42318;font-size:14px;margin-top:10px}
</style></head><body>
<form method="post" action="${LOGIN_PATH}">
<h1>Provelar – ${label}</h1><p>Az oldal jelenleg csak jelszóval érhető el.</p>
<input type="hidden" name="next" value="${escapeHtml(next)}">
<label for="pw">Jelszó</label><input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
${error ? '<div class="err">Hibás jelszó.</div>' : ''}
<button type="submit">Belépés</button></form></body></html>`;
  return withNoindex(
    new NextResponse(html, { status: 401, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }),
  );
}

function safeNext(raw: unknown): string {
  const s = typeof raw === 'string' ? raw : '/';
  // Csak a saját oldalon belüli útvonal (nyílt átirányítás ellen).
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s : '/';
}

// A jelvényt a szakemberek honlapjai töltik be, ezért jelszó nélkül is elérhető.
const PUBLIC_ASSETS = new Set(['/jelveny-vilagos.svg', '/jelveny-sotet.svg', '/email-logo-mark.png', '/favicon.ico', '/favicon-v5.svg', '/favicon-v5-32.png', '/apple-touch-icon-v4.png']);

export async function proxy(request: NextRequest) {
  const password = process.env.PREVIEW_PASSWORD;
  const { pathname, search } = request.nextUrl;
  if (!password) return NextResponse.next();
  if (pathname.startsWith('/api/cron/')) return NextResponse.next();
  // A külső figyelő jelszó nélkül éri el az állapotjelzőt (csak „ok” vagy „hiba” a válasz).
  if (pathname === '/api/health') return NextResponse.next();
  // A levelekben megjelenő logónak jelszó nélkül is elérhetőnek kell lennie (a levelezőprogram nem lép be).
  if (PUBLIC_ASSETS.has(pathname)) return NextResponse.next();

  const expected = await cookieValue(password);
  const mode = process.env.PREVIEW_MODE === 'form' ? 'form' : 'basic';

  // Belépő űrlap beküldése
  if (pathname === LOGIN_PATH && request.method === 'POST') {
    let given = '';
    let next = '/';
    try {
      const fd = await request.formData();
      given = String(fd.get('password') || '');
      next = safeNext(fd.get('next'));
    } catch {
      /* hibás űrlap */
    }
    if (!safeEqual(given, password)) {
      await new Promise((r) => setTimeout(r, 800)); // találgatás lassítása
      return loginPage(next, true);
    }
    const res = NextResponse.redirect(new URL(next, request.url), 303);
    res.cookies.set(COOKIE, expected, {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return withNoindex(res);
  }

  // Érvényes süti
  const cookie = request.cookies.get(COOKIE)?.value || '';
  if (cookie && safeEqual(cookie, expected)) return withNoindex(NextResponse.next());

  // Böngésző felugró ablakos belépés
  const user = process.env.PREVIEW_USER || 'provelar';
  const header = request.headers.get('authorization') || '';
  if (header.startsWith('Basic ')) {
    try {
      const decoded = atob(header.slice(6));
      const i = decoded.indexOf(':');
      if (i > 0 && safeEqual(decoded.slice(0, i), user) && safeEqual(decoded.slice(i + 1), password)) {
        return withNoindex(NextResponse.next());
      }
    } catch {
      /* hibás fejléc */
    }
  }

  // Nyilvános oldalak (PUBLIC_PAGES=on): a kezdőlap, a helyi oldalak, a cikkek és a jogi oldalak
  // jelszó nélkül is elérhetők, hogy a Google már az indulás előtt bejárhassa őket. A portál többi
  // része jelszó mögött marad; aki ajánlatot kérne, regisztrálna vagy belépne, a feliratkozó oldalra jut.
  // A csapat a /__elonezet oldalon léphet be (a süti után minden a megszokott módon működik).
  if (publicPagesOn()) {
    if (pathname === LOGIN_PATH) return loginPage('/', false);
    if (isPublicPath(pathname)) {
      const res = NextResponse.next();
      return process.env.APP_ENV === 'staging' ? withNoindex(res) : res;
    }
    const target = waitlistTarget(pathname, request.nextUrl.searchParams.get('megye'));
    if (target) return NextResponse.redirect(new URL(target, request.url), 307);
  }

  if (mode === 'form') {
    // API-hívásokra nem oldalt adunk vissza, csak egy egyszerű elutasítást.
    if (pathname.startsWith('/api/')) {
      return withNoindex(new NextResponse('Jelszó szükséges.', { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    }
    return loginPage(pathname === LOGIN_PATH ? '/' : pathname + search, false);
  }

  return withNoindex(
    new NextResponse('A Provelar fejlesztés alatt áll.', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="Provelar - fejlesztes alatt", charset="UTF-8"',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    }),
  );
}
