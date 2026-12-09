export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { logAudit } from '@/lib/audit';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = body?.token ? String(body.token).trim() : '';
    const password = body?.password ? String(body.password) : '';

    if (!token || !password) {
      return NextResponse.json({ error: 'Hiányzó adatok' }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: 'A jelszó legalább 8 karakter legyen' }, { status: 400 });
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
        resetToken: null,
        resetTokenExpires: null,
      },
    });

    await logAudit({
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: user.id,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('reset error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
