export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

// Admin-only: set the "launch date" used to scope visitor counts.
export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
    }

    const body = await req.json();
    const raw = (body?.launchDate ?? '').toString().trim();

    if (!raw) {
      // Clear the launch date → counts fall back to all-time.
      await prisma.siteSetting.deleteMany({ where: { key: 'launchDate' } });
      return NextResponse.json({ ok: true, launchDate: null });
    }

    const parsed = new Date(raw);
    if (isNaN(parsed.getTime())) {
      return NextResponse.json({ error: 'Érvénytelen dátum' }, { status: 400 });
    }

    const value = parsed.toISOString();
    await prisma.siteSetting.upsert({
      where: { key: 'launchDate' },
      update: { value },
      create: { key: 'launchDate', value },
    });

    return NextResponse.json({ ok: true, launchDate: value });
  } catch (error) {
    console.error('Admin settings error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
