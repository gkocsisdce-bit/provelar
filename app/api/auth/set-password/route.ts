export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { passwordPolicyError } from '@/lib/password-policy';
import { logAudit } from '@/lib/audit';

// Jelszó beállítása jelszó nélküli fiókhoz (belépve). Meglévő jelszót ezzel nem lehet felülírni.
export async function POST(request: Request) {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  if (!userId) return NextResponse.json({ error: 'Jelentkezzen be' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const err = passwordPolicyError(body?.password);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const r = await prisma.user.updateMany({
    where: { id: userId, passwordSet: false },
    data: { password: await bcrypt.hash(String(body.password), 12), passwordSet: true },
  });
  if (r.count !== 1) return NextResponse.json({ error: 'A fiókhoz már tartozik jelszó.' }, { status: 400 });
  await logAudit({ action: 'PASSWORD_SET', entityType: 'User', entityId: userId });
  return NextResponse.json({ success: true });
}
