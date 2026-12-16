export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { activatePendingRequests } from '@/lib/matching';
import { getAdminEmails } from '@/lib/admin-notify';
import { sendNotificationEmail } from '@/lib/notifications';
import { CATEGORY_MAP } from '@/lib/constants';
import { BRAND_NAME } from '@/lib/brand';
import { createLoginToken } from '@/lib/login-tokens';

const MAX_CODE_ATTEMPTS = 5;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = body?.email ? String(body.email).trim().toLowerCase() : '';
    const code = body?.code ? String(body.code).trim() : '';
    const token = body?.token ? String(body.token).trim() : '';

    if (!token && (!email || !code)) {
      return NextResponse.json({ error: 'Hiányzó adatok' }, { status: 400 });
    }

    const user = token
      ? await prisma.user.findFirst({ where: { emailVerifyToken: token } })
      : await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });

    if (!user) {
      return NextResponse.json({ error: 'Érvénytelen vagy lejárt megerősítés' }, { status: 400 });
    }

    if (user.emailVerified) {
      return NextResponse.json({ success: true, alreadyVerified: true, role: user.role, passwordSet: user.passwordSet });
    }

    const expired = user.emailVerifyExpires && user.emailVerifyExpires.getTime() < Date.now();
    if (expired) {
      return NextResponse.json({ error: 'A megerősítő kód/link lejárt. Kérjen újat.' }, { status: 400 });
    }

    if (token) {
      if (user.emailVerifyToken !== token) {
        return NextResponse.json({ error: 'Érvénytelen megerősítő link' }, { status: 400 });
      }
    } else {
      // Próbálkozási korlát: 6 jegyű kódnál enélkül a kód végigpróbálgatható.
      if (!user.emailVerifyCode || (user.emailVerifyAttempts ?? 0) >= MAX_CODE_ATTEMPTS) {
        return NextResponse.json({ error: 'Túl sok hibás próbálkozás. Kérjen új megerősítő kódot.' }, { status: 429 });
      }
      if (user.emailVerifyCode !== code) {
        const attempts = (user.emailVerifyAttempts ?? 0) + 1;
        await prisma.user.update({
          where: { id: user.id },
          // A korlát elérésekor a kód érvénytelenné válik, újat kell kérni.
          data: attempts >= MAX_CODE_ATTEMPTS
            ? { emailVerifyAttempts: attempts, emailVerifyCode: null }
            : { emailVerifyAttempts: attempts },
        });
        return NextResponse.json({ error: 'Hibás megerősítő kód' }, { status: 400 });
      }
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: new Date(),
        status: 'ACTIVE',
        emailVerifyCode: null,
        emailVerifyToken: null,
        emailVerifyExpires: null,
        emailVerifyAttempts: 0,
      },
    });

    await logAudit({
      action: 'EMAIL_VERIFIED',
      entityType: 'User',
      entityId: user.id,
      details: token ? 'Magic link' : 'Kód',
    });

    // A megerősítésre váró (DRAFT) megkeresések élesre állítása és kiküldése. Szolgáltató is indíthat
    // keresést („Szolgáltatót keresek” mód), ezért nem csak ügyfélnél.
    try { await activatePendingRequests(user.id); } catch (e) { console.error('activatePendingRequests failed:', e); }

    // Új szolgáltató: az admin értesítése, hogy jóváhagyásra vár.
    if (user.role === 'PROFESSIONAL') {
      try {
        const prof = await prisma.professional.findUnique({ where: { userId: user.id }, include: { categories: true } });
        const cats = (prof?.categories ?? []).map((c: any) => CATEGORY_MAP[c.category] ?? c.category).join(', ');
        for (const to of await getAdminEmails()) {
          await sendNotificationEmail({
            notificationId: process.env.NOTIF_ID_ADMIN_VALIDLS_SZKSGES || '',
            recipientEmail: to,
            subject: `Új szolgáltató vár jóváhagyásra – ${BRAND_NAME}`,
            body: `<p>Új szolgáltató regisztrált és megerősítette az e-mail-címét: <strong>${(prof?.companyName || user.name || '').replace(/</g, '&lt;')}</strong> (${user.email}).</p>${cats ? `<p>Szakterületek: ${cats}</p>` : ''}<p>Az engedélyeit az admin vezérlőpulton tudja ellenőrizni.</p>`,
          });
        }
      } catch (e) {
        console.error('Admin notification failed:', e);
      }
    }

    // Jelszó nélküli ügyfél: a megerősítés egyben belépés is (a link bizonyítja, hogy övé az e-mail-cím).
    const loginToken = user.passwordSet === false ? await createLoginToken(user.id, 15) : undefined;

    return NextResponse.json({ success: true, role: user.role, passwordSet: user.passwordSet, ...(loginToken ? { loginToken } : {}) });
  } catch (error: any) {
    console.error('verify-email error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
