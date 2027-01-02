export const dynamic = 'force-dynamic';

import { sanitizeSource } from '@/lib/traffic-source';
import { NextResponse } from 'next/server';
import { BLOCKED_PROVIDER_MESSAGE, isBlockedProvider } from '@/lib/provider-blocklist';
import { passwordPolicyError } from '@/lib/password-policy';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { logAudit } from '@/lib/audit';
import { generateCode, generateToken, appBaseUrl, buildVerificationEmail } from '@/lib/auth-tokens';
import { sendNotificationEmail } from '@/lib/notifications';
import { BRAND_NAME } from '@/lib/brand';
import { getCurrentMarket } from '@/lib/markets';
import crypto from 'crypto';
import { createLoginToken } from '@/lib/login-tokens';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone, role } = body;
    // Jelszó nélküli ügyfél-regisztráció (Gábor, 2026-12-16): az ajánlatkérő űrlap végén csak név és e-mail kell.
    // A jelszó véletlen, a belépés e-mailes linkkel megy, amíg az ügyfél jelszót nem állít be.
    const passwordless = body?.passwordless === true && role !== 'PROFESSIONAL';
    const password: string = passwordless ? crypto.randomBytes(24).toString('base64url') + 'Aa1!' : body.password;
    // Az e-mail-címet kisbetűsítve tároljuk: a megerősítés, az új kód és a jelszó-visszaállítás is így keres.
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';

    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Név, e-mail-cím és jelszó megadása kötelező' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Érvénytelen e-mail-cím' }, { status: 400 });
    }
    const pwError = passwordPolicyError(password);
    if (pwError) {
      return NextResponse.json({ error: pwError }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
    if (existing) {
      return NextResponse.json({ error: 'Ez az e-mail-cím már regisztrálva van' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const userRole = role === 'PROFESSIONAL' ? 'PROFESSIONAL' : 'CLIENT';
    if (userRole === 'PROFESSIONAL' && isBlockedProvider({ email })) {
      return NextResponse.json({ error: BLOCKED_PROVIDER_MESSAGE }, { status: 403 });
    }

    const code = generateCode();
    const verifyToken = generateToken();
    const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // A piac a regisztráció domainjéből jön (provelar.hu → HU).
    const market = await getCurrentMarket();

    const user = await prisma.user.create({
      data: {
        market: market.code,
        email,
        password: hashedPassword,
        passwordSet: !passwordless,
        name,
        phone: phone || null,
        role: userRole as any,
        status: 'PENDING_EMAIL',
        emailVerified: null,
        emailVerifyCode: code,
        emailVerifyToken: verifyToken,
        emailVerifyExpires: verifyExpires,
      },
    });

    const magicLink = `${appBaseUrl(market.code)}/email-megerosites?token=${verifyToken}`;
    await sendNotificationEmail({
      notificationId: process.env.NOTIF_ID_EMAIL_MEGERSTS || '',
      recipientEmail: email,
      subject: `Erősítse meg az e-mail-címét – ${BRAND_NAME}`,
      body: buildVerificationEmail(code, magicLink),
    });

    if (userRole === 'PROFESSIONAL') {
      await prisma.professional.create({
        data: {
          userId: user.id,
          country: market.code,
          languages: [market.language],
          status: 'PENDING_VALIDATION',
          signupSource: sanitizeSource(body?.source),
        },
      });
    }

    await logAudit({
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      details: `Role: ${userRole}`,
    });

    // Jelszó nélkül: rövid életű belépőtoken ugyanannak a böngészőnek, hogy a kérést rögtön el tudja küldeni
    // (a kérés a megszokott módon csak az e-mail megerősítése után megy ki).
    const loginToken = passwordless ? await createLoginToken(user.id, 15) : undefined;

    return NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      ...(loginToken ? { loginToken } : {}),
    });
  } catch (error: any) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Szerverhiba a regisztráció során' }, { status: 500 });
  }
}
