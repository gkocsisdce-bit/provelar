import { NextResponse, type NextRequest } from 'next/server';

// Fejlesztés alatti védelem: ha a PREVIEW_PASSWORD be van állítva, az egész oldal csak
// felhasználónévvel és jelszóval érhető el (a böngésző felugró ablakban kéri), és a keresők
// nem indexelik. Kikapcsolás: a PREVIEW_PASSWORD törlése a beállításokból (deploy/preview.sh off).
//
// Kivétel: a belső ütemezett végpont (/api/cron/…), amelyet a szerver saját magának hív, és
// amelyet kívülről a webszerver amúgy is letilt.

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function proxy(request: NextRequest) {
  const password = process.env.PREVIEW_PASSWORD;
  if (!password) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith('/api/cron/')) return NextResponse.next();

  const user = process.env.PREVIEW_USER || 'provelar';
  const header = request.headers.get('authorization') || '';
  if (header.startsWith('Basic ')) {
    try {
      const decoded = atob(header.slice(6));
      const i = decoded.indexOf(':');
      if (i > 0 && safeEqual(decoded.slice(0, i), user) && safeEqual(decoded.slice(i + 1), password)) {
        const res = NextResponse.next();
        res.headers.set('X-Robots-Tag', 'noindex, nofollow');
        return res;
      }
    } catch {
      /* hibás fejléc */
    }
  }
  return new NextResponse('A ProVelar fejlesztés alatt áll.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="ProVelar - fejlesztes alatt", charset="UTF-8"',
      'X-Robots-Tag': 'noindex, nofollow',
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}
