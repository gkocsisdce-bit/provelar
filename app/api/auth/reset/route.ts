export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { passwordPolicyError } from '@/lib/password-policy';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { logAudit } from '@/lib/audit';
import { sendNotificationEmail } from '@/lib/notifications';
import { appBaseUrl, buildPasswordChangedEmail } from '@/lib/auth-tokens';
import { BRAND_NAME } from '@/lib/brand';
import { OPERATOR } from '@/lib/legal';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = body?.token ? String(body.token).trim() : '';
    const password = body?.password ? String(body.password) : '';

    if (!token || !password) {
      return NextResponse.json({ error: 'Hiányzó adatok' }, { status: 400 });
    }
    const pwError = passwordPolicyError(password);
    if (pwError) {
      return NextResponse.json({ error: pwError }, { status: 400 });
    }

    const user = await prisma.user.findFirst({ where: { resetToken: token } });
    if (!user || !user.resetTokenExpires || user.resetTokenExpires.getTime() < Date.now()) {
      return NextResponse.json({ error: 'A visszaállító link érvénytelen vagy lejárt' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordSet: true,
        resetToken: null,
        resetTokenExpires: null,
      },
    });

    await logAudit({
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: user.id,
    });

    // Biztonsági értesítés a jelszó megváltozásáról (ha nem a tulajdonos volt, azonnal észreveszi).
    try {
      const when = new Date().toLocaleString('hu-HU', { timeZone: 'Europe/Budapest', dateStyle: 'long', timeStyle: 'short' });
      await sendNotificationEmail({
        notificationId: '',
        recipientEmail: user.email,
        market: user.market,
        subject: `Jelszava megváltozott – ${BRAND_NAME}`,
        body: buildPasswordChangedEmail(when, `${appBaseUrl(user.market)}/elfelejtett-jelszo`, OPERATOR.email),
      });
    } catch (e) {
      console.error('password-changed mail error:', e);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('reset error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
