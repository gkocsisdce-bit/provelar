export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateToken, appBaseUrl, buildResetEmail } from '@/lib/auth-tokens';
import { sendNotificationEmail } from '@/lib/notifications';
import { logAudit } from '@/lib/audit';
import { BRAND_NAME } from '@/lib/brand';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = body?.email ? String(body.email).trim().toLowerCase() : '';
    if (!email) return NextResponse.json({ error: 'Hiányzó e-mail-cím' }, { status: 400 });

    const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
    if (user) {
      const resetToken = generateToken();
      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetToken,
          resetTokenExpires: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      const resetLink = `${appBaseUrl(user.market)}/jelszo-visszaallitas?token=${resetToken}`;
      await sendNotificationEmail({
        notificationId: process.env.NOTIF_ID_JELSZ_VISSZALLTS || '',
        recipientEmail: email,
        subject: `Jelszó visszaállítása – ${BRAND_NAME}`,
        body: buildResetEmail(resetLink),
      });
      await logAudit({
        action: 'PASSWORD_RESET_REQUESTED',
        entityType: 'User',
        entityId: user.id,
      });
    }

    // Mindig sikerültként válaszolunk (nem szívárogtatunk létező címeket)
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('forgot error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
