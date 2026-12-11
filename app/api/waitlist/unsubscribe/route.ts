export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const token = typeof body?.t === 'string' ? body.t : '';
  if (!token) return NextResponse.json({ error: 'Hiányzó azonosító' }, { status: 400 });
  // A leiratkozott címet nem őrizzük: töröljük a listáról.
  const r = await prisma.waitlist.deleteMany({ where: { unsubscribeToken: token } });
  return NextResponse.json({ success: true, removed: r.count });
}
