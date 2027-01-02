export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateCode, generateToken, appBaseUrl, buildVerificationEmail } from '@/lib/auth-tokens';
import { sendNotificationEmail } from '@/lib/notifications';
import { BRAND_NAME } from '@/lib/brand';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = body?.email ? String(body.email).trim().toLowerCase() : '';
    if (!email) return NextResponse.json({ error: 'Hiányzó e-mail-cím' }, { status: 400 });

    const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
    // Mindig sikerültként válaszolunk, hogy ne szívárogtassunk létező címeket
    // Visszaélés ellen: percenként legfeljebb egy új kód (a lejárat a kiküldéstől számított 24 óra).
    const sentRecently = !!user?.emailVerifyExpires
      && user.emailVerifyExpires.getTime() - Date.now() > 24 * 60 * 60 * 1000 - 60 * 1000;
    if (user && !user.emailVerified && !sentRecently) {
      const code = generateCode();
      const verifyToken = generateToken();
      await prisma.user.update({
        where: { id: user.id },
        data: {
          emailVerifyCode: code,
          emailVerifyToken: verifyToken,
          emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
          emailVerifyAttempts: 0,
        },
      });
      const magicLink = `${appBaseUrl(user.market)}/email-megerosites?token=${verifyToken}`;
      await sendNotificationEmail({
        notificationId: process.env.NOTIF_ID_EMAIL_MEGERSTS || '',
        recipientEmail: email,
        subject: `Erősítse meg az e-mail-címét – ${BRAND_NAME}`,
        body: buildVerificationEmail(code, magicLink),
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('resend-verification error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
