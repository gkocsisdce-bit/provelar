export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isKnownCounty, newUnsubscribeToken, waitlistConfirmEmail, providerWaitlistConfirmEmail } from '@/lib/launch';
import { sendNotificationEmail } from '@/lib/notifications';
import { marketUrl } from '@/lib/markets';
import { BRAND_NAME } from '@/lib/brand';
import { CATEGORY_MAP } from '@/lib/constants';

// Egyszerű visszaélés-védelem: IP-címenként óránként legfeljebb 10 feliratkozás.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 10;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    // Rejtett mező: ember nem tölti ki, robot igen.
    if (body?.website) return NextResponse.json({ success: true });
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'ismeretlen';
    if (limited(ip)) return NextResponse.json({ error: 'Túl sok próbálkozás. Kérjük, próbálja újra később.' }, { status: 429 });

    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
      return NextResponse.json({ error: 'Kérjük, adjon meg érvényes e-mail-címet.' }, { status: 400 });
    }
    if (!isKnownCounty(body?.county)) {
      return NextResponse.json({ error: 'Kérjük, válassza ki a megyét.' }, { status: 400 });
    }
    if (body?.consent !== true) {
      return NextResponse.json({ error: 'A feliratkozáshoz el kell fogadnia az értesítést.' }, { status: 400 });
    }
    const categories: string[] = Array.isArray(body?.categories)
      ? body.categories.filter((c: unknown) => typeof c === 'string' && CATEGORY_MAP[c as string]).slice(0, 4)
      : [];
    // Szakember a nyilvános feliratkozó oldalról: értesítés a szolgáltatói regisztráció megnyitásáról.
    const role = body?.role === 'szakember' ? 'szakember' : 'ugyfel';
    if (role === 'szakember' && !categories.length) {
      return NextResponse.json({ error: 'Kérjük, jelölje be a szakterületét.' }, { status: 400 });
    }

    const existing = await prisma.waitlist.findUnique({ where: { email } });
    const token = existing?.unsubscribeToken ?? newUnsubscribeToken();
    await prisma.waitlist.upsert({
      where: { email },
      update: { role, county: body.county, categories, consentAt: new Date(), unsubscribedAt: null, notifiedAt: null },
      create: { email, role, county: body.county, categories, unsubscribeToken: token },
    });
    const base = marketUrl('HU', '').replace(/\/$/, '');
    await sendNotificationEmail({
      recipientEmail: email,
      market: 'HU',
      subject: role === 'szakember' ? `Jelentkezését rögzítettük – ${BRAND_NAME}` : `Feliratkozását rögzítettük – ${BRAND_NAME}`,
      body: role === 'szakember'
        ? providerWaitlistConfirmEmail(body.county, `${base}/leiratkozas?t=${token}`)
        : waitlistConfirmEmail(body.county, `${base}/leiratkozas?t=${token}`),
    });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('waitlist error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
